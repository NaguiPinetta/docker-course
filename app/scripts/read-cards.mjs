// Print the reading cards of one lesson, as the app cuts them: node scripts/read-cards.mjs modules/m12-.../12-1-retry.md
import { readFileSync } from 'node:fs';
import { toCards } from '../src/lib/cards.js';
const rel = process.argv[2];
const { title, cards } = toCards(readFileSync(new URL('../../course/' + rel, import.meta.url), 'utf8'));
console.log('# ' + title);
cards.forEach((c, i) => { if (c.k === 'read') console.log(`\n===== reading card ${i} · ${c.sec} · ${c.title}\n${c.md}`); });
