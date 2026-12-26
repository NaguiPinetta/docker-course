// Key points: short cards that stand in for the long reading cards.
// A keys file is a list of:  ## Title / at: <a phrase quoted from the passage> / 1–3 short lines.

export const norm = (s) =>
	s
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*_`>]/g, '')
		.replace(/[“”]/g, '"')
		.replace(/[‘’]/g, "'")
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();

export const words = (s) => norm(s).split(' ').filter(Boolean).length;

export function parseKeys(text) {
	const keys = [];
	for (const part of text.split(/^## /m).slice(1)) {
		const [head, ...rest] = part.split('\n');
		const atLine = rest.findIndex((l) => /^at:\s*/.test(l));
		if (atLine < 0) throw new Error(`key "${head.trim()}" has no at: line`);
		const at = rest[atLine].replace(/^at:\s*/, '').trim();
		const md = rest.slice(atLine + 1).join('\n').trim();
		keys.push({ title: head.trim(), at, md });
	}
	return keys;
}

// cards: output of toCards. Returns new cards plus what did not line up.
export function applyKeys(cards, keys) {
	const used = new Set();
	const uncovered = [];
	const out = [];
	cards.forEach((c, i) => {
		if (c.k !== 'read') return out.push(c);
		const n = norm(c.md);
		const mine = keys.filter((k, j) => !used.has(j) && n.includes(norm(k.at)) && used.add(j));
		if (!mine.length) { uncovered.push(c.title); return out.push(c); }
		// keep the order in which the phrases appear in the passage
		mine.sort((a, b) => n.indexOf(norm(a.at)) - n.indexOf(norm(b.at)));
		for (const k of mine) out.push({ k: 'key', sec: c.sec, title: k.title, md: k.md, srcMd: c.md, srcWords: words(c.md) });
	});
	const missing = keys.filter((k, j) => !used.has(j)).map((k) => k.title);
	return { cards: out, missing, uncovered };
}
