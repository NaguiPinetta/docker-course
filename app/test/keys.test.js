import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { toCards } from '../src/lib/cards.js';
import { parseKeys, applyKeys, words, norm } from '../src/lib/keys.js';

const root = join(import.meta.dirname, '../keys');
const course = join(import.meta.dirname, '../../course');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : []));

for (const f of existsSync(root) ? walk(root) : []) {
	const rel = relative(root, f);
	test(`key points line up: ${rel}`, () => {
		const lesson = join(course, rel);
		assert.ok(existsSync(lesson), 'no lesson at ' + rel);
		const keys = parseKeys(readFileSync(f, 'utf8'));
		assert.ok(keys.length >= 3, 'too few keys');
		const { cards } = toCards(readFileSync(lesson, 'utf8'));
		const r = applyKeys(cards, keys);
		assert.deepEqual(r.missing, [], 'at: phrase not found in any reading card');
		assert.deepEqual(r.uncovered, [], 'reading cards without a key point');
		const reads = cards.filter((c) => c.k === 'read').map((c) => norm(c.md));
		for (const k of keys) {
			const hits = reads.filter((r) => r.includes(norm(k.at))).length;
			assert.equal(hits, 1, `"${k.title}": at: phrase is in ${hits} reading cards, it must be in exactly one`);
			assert.ok(k.title && k.md, `empty key "${k.title}"`);
			assert.ok(words(k.md) <= 60, `"${k.title}" is ${words(k.md)} words (max 60)`);
		}
	});
}
