// Turns one course Markdown page into a deck of cards. Pure: no file access, no DOM.
// Every word of the page ends up in exactly one card's `md` (or `ans` / `sources`),
// except the video script, which the video card replaces.
import { Lexer } from 'marked';
import config from '../../course.config.js';

const NOTE = new RegExp(`^(${config.noteHeading})$`, 'i');

const TARGET = 150; // words per reading card, roughly
const MAX = 190;
const MIN = 60;

export const words = (s) => (s.match(/[A-Za-z0-9][A-Za-z0-9'’.,%/-]*/g) || []).length;

function dedent(s) {
	const lines = s.split('\n');
	const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
	return lines.map((l) => l.slice(ind)).join('\n');
}

// Split one list token into pieces no bigger than MAX words, between items;
// a single huge item with a nested list is split into its lead line and its sub-items.
function listPieces(tok) {
	const out = [];
	for (const item of tok.items) {
		const raw = item.raw.replace(/\n+$/, '');
		const nested = item.tokens?.find((t) => t.type === 'list');
		if (words(raw) > MAX && nested) {
			const at = raw.indexOf(nested.raw.split('\n')[0].trimStart());
			const lead = raw.slice(0, at).replace(/\s+$/, '');
			out.push(lead);
			for (const sub of nested.items) out.push(dedent(sub.raw.replace(/\n+$/, '')));
		} else out.push(raw);
	}
	return out;
}

function chunk(md) {
	const pieces = [];
	for (const tok of Lexer.lex(md)) {
		if (tok.type === 'space') continue;
		if (tok.type === 'list' && words(tok.raw) > MAX) pieces.push(...listPieces(tok));
		else if (tok.type === 'table' && words(tok.raw) > MAX) {
			// long table: cut between rows, repeating the header on each card
			const [head, sep, ...rows] = tok.raw.replace(/\n+$/, '').split('\n');
			let part = [];
			for (const r of rows) {
				if (part.length && words(part.join(' ') + r) > TARGET) { pieces.push([head, sep, ...part].join('\n')); part = []; }
				part.push(r);
			}
			if (part.length) pieces.push([head, sep, ...part].join('\n'));
		}
		else pieces.push(tok.raw.replace(/\n+$/, ''));
	}
	const cards = [];
	let cur = [];
	let n = 0;
	for (const p of pieces) {
		const w = words(p);
		if (cur.length && n >= MIN && n + w > TARGET + 20) {
			cards.push(cur.join('\n\n'));
			cur = [];
			n = 0;
		}
		cur.push(p);
		n += w;
	}
	if (cur.length) {
		// a short tail joins the card before it
		if (n < MIN / 2 && cards.length) cards[cards.length - 1] += '\n\n' + cur.join('\n\n');
		else cards.push(cur.join('\n\n'));
	}
	return cards;
}

function details(md) {
	let sources = '';
	const rest = md.replace(/<details>\s*<summary>([^<]*)<\/summary>([\s\S]*?)<\/details>/g, (all, sum, body) => {
		if (/video script/i.test(sum)) return '';
		if (/sources/i.test(sum)) {
			sources = body.trim();
			return '';
		}
		return all;
	});
	return { rest, sources };
}

// A card that opens with a bold or italic lead ("**Set a budget.**", "*When not to.*") is named after it.
function lead(md) {
	const m = md.match(/^(?:[-*]\s+|\d+\.\s+)?(\*\*|\*)([^*\n]{3,48}?)[.:]?\1/);
	if (!m) return '';
	const t = m[2].trim().replace(/[.:]$/, '');
	return t.split(/\s+/).length <= 9 ? t[0].toUpperCase() + t.slice(1) : '';
}

function parseChecks(md) {
	const qs = [];
	for (const line of md.split('\n')) {
		const m = line.match(/^\d+\.\s+(.*?)\s+\*\*(.+)\*\*\s*$/);
		if (m) qs.push({ q: m[1], a: m[2] });
	}
	return qs;
}

/**
 * @param {string} md the page's Markdown
 * @param {{ video?: string }} opts
 */
export function toCards(md, opts = {}) {
	const { rest, sources } = details(md);
	const lines = rest.split('\n');
	const t = lines.findIndex((l) => /^# /.test(l));
	const title = t >= 0 ? lines[t].replace(/^# /, '').trim() : '';
	const body = (t >= 0 ? lines.slice(t + 1) : lines).join('\n');

	const sections = [];
	let cur = { heading: '', text: [] };
	let fence = null; // a "## " line inside a code block is code, not a heading
	for (const l of body.split('\n')) {
		const f = l.match(/^\s*(`{3,}|~{3,})/);
		if (f) fence = fence ? (f[1][0] === fence[0] && f[1].length >= fence.length ? null : fence) : f[1];
		if (!fence && /^## /.test(l)) {
			sections.push(cur);
			cur = { heading: l.replace(/^## /, '').trim(), text: [] };
		} else cur.text.push(l);
	}
	sections.push(cur);

	const cards = [];
	if (opts.video) cards.push({ k: 'video', sec: 'Start', title: 'Watch', src: opts.video });

	for (const s of sections) {
		const text = s.text.join('\n').trim();
		if (!text) continue;
		const sec = s.heading || 'Start';
		const name = s.heading.replace(/^\d+\s*·\s*/, '');
		if (/^try it$/i.test(name)) {
			const i = text.indexOf('**What you should see:**');
			cards.push({ k: 'try', sec, title: name, md: i >= 0 ? text.slice(0, i).trim() : text, ans: i >= 0 ? text.slice(i).trim() : '' });
			continue;
		}
		if (/^check yourself$/i.test(name)) {
			const qs = parseChecks(text);
			if (qs.length) {
				cards.push({ k: 'check', sec, title: name, md: text, qs });
				continue;
			}
		}
		if (NOTE.test(name)) {
			cards.push({ k: 'note', sec, title: name, md: text });
			continue;
		}
		const parts = chunk(text);
		parts.forEach((p, i) =>
			cards.push({
				k: 'read',
				sec,
				title: !s.heading ? (/\*\*Covers:\*\*/.test(p) ? 'What this lesson covers' : title) : parts.length > 1 ? (i > 0 && lead(p)) || `${name} · ${i + 1} of ${parts.length}` : name,
				md: p
			})
		);
	}
	cards.push({ k: 'recap', sec: 'End', title: 'Recap', sources });
	return { title, cards };
}
