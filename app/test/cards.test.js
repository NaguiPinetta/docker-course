import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { toCards } from '../src/lib/cards.js';
import config from '../course.config.js';
import { existsSync } from 'node:fs';

const course = join(import.meta.dirname, '../../course');
const summary = readFileSync(join(course, 'SUMMARY.md'), 'utf8');
const pages = [...summary.matchAll(/\]\(([^)]+\.md)\)/g)].map((m) => m[1]);
const lessons = pages.filter((p) => /\/\d+-\d+-[^/]+\.md$/.test(p));
const bag = (s) => (s.replace(/[*_`>#|\[\]()]/g, ' ').match(/[A-Za-z0-9]+/g) || []).map((w) => w.toLowerCase()).sort();

test(`summary lists ${config.lessons} lessons`, () => assert.equal(lessons.length, config.lessons));
// pages are written in waves; only the ones that exist are checked
const written = pages.filter((p) => existsSync(join(course, p)));

for (const p of written) {
	test(`cards keep every word: ${p}`, () => {
		const md = readFileSync(join(course, p), 'utf8');
		const { title, cards } = toCards(md, { video: 'x.mp4' });
		for (const c of cards) if (c.k === 'read') assert.ok(c.md.trim(), 'empty card');
		const expected = md.replace(/<details>\s*<summary>Video script<\/summary>[\s\S]*?<\/details>/, '').replace(/<\/?(details|summary)>/g, ' ').replace(/^# .*$/m, '').replace(/^## .*$/gm, '').replace('Sources and further reading', '');
		const once = (txt) => { const seen = new Set(); return txt.split('\n').filter((l) => { if (!l.startsWith('|')) return true; if (seen.has(l)) return false; seen.add(l); return true; }).join('\n'); };
		// a long table repeats its header on each card; count it once
		const got = cards.map((c) => [c.md, c.ans, c.sources].filter(Boolean).join('\n')).join('\n');
		assert.deepEqual(bag(once(got)), bag(once(expected)));
		assert.ok(title);
	});
}

test('reading cards stay short', () => {
	let over = [];
	for (const p of lessons.filter((p) => existsSync(join(course, p)))) {
		const { cards } = toCards(readFileSync(join(course, p), 'utf8'));
		for (const c of cards) if (c.k === 'read') { const w = (c.md.match(/[A-Za-z0-9]+/g) || []).length; if (w > 260) over.push(`${p} "${c.title}" ${w}`); }
	}
	assert.deepEqual(over, []);
});

// every browser check must land after a card of its lesson
import { EXERCISES } from '../src/lib/exercises.js';
test('every browser exercise finds its place', () => {
	const lost = [];
	for (const [slug, list] of Object.entries(EXERCISES)) {
		const f = join(course, slug + '.md');
		if (!existsSync(f)) { lost.push(`${slug}: no such lesson`); continue; }
		const { cards } = toCards(readFileSync(f, 'utf8'));
		for (const ex of list) if (!cards.some((c) => (c.md || '').includes(ex.after))) lost.push(`${slug}: "${ex.after}"`);
	}
	assert.deepEqual(lost, []);
});
