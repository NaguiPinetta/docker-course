import { error } from '@sveltejs/kit';
import { allSlugs, page, toc } from '$lib/content.js';

export const entries = () => allSlugs().map((slug) => ({ slug }));

export function load({ params }) {
	const slug = params.slug.replace(/\/+$/, '');
	const p = page(slug);
	if (!p) error(404, 'No such page');
	const list = toc().filter((e) => allSlugs().includes(e.slug));
	const i = list.findIndex((e) => e.slug === slug);
	const here = list[i];
	const mod = toc().find((e) => e.mod && e.mod.n === here?.module);
	return {
		...p,
		crumb: [mod ? `Module ${mod.mod.n}` : here?.part, p.title.replace(/^Lesson /, '')].filter(Boolean).join(' / '),
		back: mod ? { n: mod.mod.n, name: mod.mod.name } : null,
		next: list[i + 1] ? { slug: list[i + 1].slug, title: list[i + 1].title } : null
	};
}
