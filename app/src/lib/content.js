// Build-time access to the course. Used only by +page.server.js files (prerendered).
import { marked } from 'marked';
import { toCards } from './cards.js';
import { EXERCISES } from './exercises.js';
import { parseKeys, applyKeys } from './keys.js';
import assets from './generated/assets.json';

const files = import.meta.glob('../../../course/**/*.md', { query: '?raw', import: 'default', eager: true });
const SRC = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.replace('../../../course/', ''), v]));
const keyFiles = import.meta.glob('../../keys/**/*.md', { query: '?raw', import: 'default', eager: true });
const KEYS = Object.fromEntries(Object.entries(keyFiles).map(([k, v]) => [k.replace('../../keys/', '').replace(/\.md$/, ''), v]));

export const slugOf = (path) => path.replace(/\.md$/, '');

export function toc() {
	const out = [];
	let part = '';
	let mod = null;
	for (const line of SRC['SUMMARY.md'].split('\n')) {
		const h = line.match(/^##\s+(.*)/);
		if (h) { part = h[1].trim(); continue; }
		const m = line.match(/^(\s*)\*\s+\[(.+?)\]\((.+?)\)/);
		if (!m) continue;
		const e = { title: m[2], path: m[3], slug: slugOf(m[3]), part, level: m[1].length ? 2 : 1 };
		const mm = e.title.match(/^Module (\d+) · (.*)/);
		if (mm) { mod = { n: +mm[1], name: mm[2], slug: e.slug, lessons: [] }; e.module = mod.n; }
		else if (e.level === 2 && mod) { e.module = mod.n; if (/\/\d+-\d+-[^/]+\.md$/.test(e.path)) mod.lessons.push(e.slug); }
		if (mm) out.push({ ...e, mod });
		else out.push(e);
	}
	return out;
}

export const modules = () => toc().filter((e) => e.mod).map((e) => e.mod);

// relative course links -> "@/learn/<slug>", diagrams -> "@/diagrams/<file>"; the page adds its base path
function resolve(href, from) {
	const u = new URL(href, 'https://x/' + from);
	return decodeURIComponent(u.pathname.slice(1)) + u.hash;
}
export function html(md, from) {
	return marked
		.parse(md)
		.replace(/(href|src)="([^"]+)"/g, (all, attr, v) => {
			if (/^(https?:|mailto:|#)/.test(v)) return attr === 'href' ? `href="${v}" target="_blank" rel="noopener"` : all;
			const r = resolve(v, from);
			if (/\.gitbook\/assets\/diagrams\//.test(r)) return `${attr}="@/diagrams/${r.split('/').pop()}"`;
			if (/\.md(#|$)/.test(r)) return `${attr}="@/learn/${r.replace(/\.md/, '')}"`;
			return all;
		});
}

export function page(slug) {
	const path = slug + '.md';
	const md = SRC[path];
	if (md == null) return null;
	const id = (path.match(/\/(\d+)-(\d+)-[^/]+\.md$/) || []).slice(1).join('-');
	const m = id && assets.media[id];
	const video = m ? (/^https?:/.test(m) ? m : '@/' + m) : undefined;
	let { title, cards } = toCards(md, { video });
	// the full text, as blocks for the lesson text panel
	let b = 0;
	const text = [];
	for (const c of cards) if (c.md) { c.block = 'b' + b++; text.push({ id: c.block, sec: c.sec, md: c.md + (c.ans ? '\n\n**What you should see:** ' + c.ans : ''), words: c.md.split(/\s+/).length }); }
	if (KEYS[slug]) {
		const blockOf = new Map(cards.filter((c) => c.k === 'read').map((c) => [c.md, c.block]));
		const r = applyKeys(cards, parseKeys(KEYS[slug]));
		if (r.missing.length) throw new Error(`${slug}: key phrases not found: ${r.missing.join(', ')}`);
		cards = r.cards.map((c) => (c.k === 'key' ? { ...c, block: blockOf.get(c.srcMd) } : c));
	}
	const lab = path.match(/\/lab-(\d+)-/);
	const labDir = lab && assets.labs.find((d) => d.startsWith(`lab-${lab[1]}-`));
	if (labDir) cards.splice(cards[0]?.k === 'video' ? 1 : 0, 0, { k: 'lab', sec: 'Start', title: 'Open the lab', href: `@/labs/${labDir}/index.html` });
	for (const ex of EXERCISES[slug] || []) {
		const at = cards.findLastIndex((c) => (c.srcMd || c.md || '').includes(ex.after));
		if (at >= 0) cards.splice(at + 1, 0, { ...ex, sec: cards[at].sec });
	}
	for (const c of cards) {
		if (c.md) c.html = html(c.md, path);
		if (c.ans) c.ansHtml = html(c.ans, path);
		if (c.sources) c.sourcesHtml = html(c.sources, path);
		if (c.qs) c.qs = c.qs.map((q) => ({ q: marked.parseInline(q.q), a: marked.parseInline(q.a) }));
		delete c.md; delete c.ans; delete c.sources; delete c.srcMd;
	}
	for (const t of text) { t.html = html(t.md, path); delete t.md; t.card = cards.findIndex((c) => c.block === t.id); }
	return { slug, title, cards, text, keyed: !!KEYS[slug], isLesson: !!id };
}

export const allSlugs = () => toc().map((e) => e.slug).filter((s) => SRC[s + '.md'] != null);
