<script>
	import { base } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Pixel from '$lib/components/Pixel.svelte';
	import { store } from '$lib/store.js';
	import config from '../../course.config.js';

	let { data } = $props();
	let done = $state({});
	let last = $state(null);
	let open = $state(null);

	const total = $derived(data.mods.reduce((n, m) => n + m.lessons.length, 0));
	onMount(() => {
		const d = {};
		for (const m of data.mods) for (const s of m.items) if (store.get('p:' + s.slug, {}).done) d[s.slug] = true;
		done = d;
		last = store.get('last');
		const fromHash = async () => {
			const m = /^#m(\d+)$/.exec(location.hash);
			if (!m) return;
			open = +m[1];
			await tick();
			document.getElementById('m' + m[1])?.scrollIntoView({ block: 'start' });
		};
		fromHash();
		addEventListener('hashchange', fromHash);
		return () => removeEventListener('hashchange', fromHash);
	});
	const all = $derived(data.mods.flatMap((m) => m.items));
	const resume = $derived(all.find((x) => x.slug === last) || all[0]);
	const pct = (m) => (m.lessons.length ? Math.round((m.lessons.filter((s) => done[s]).length / m.lessons.length) * 100) : 0);
	const TYPES = config.cardTypes;
</script>

<main>
	<div class="in hero">
		<div>
			<Pixel />
			<p class="tag mono">{config.tagline} · {data.mods.length} modules · {total} lessons{data.labs ? ` · ${data.labs} labs` : ''}</p>
			<div class="acts">
				{#if resume}<a class="btn solid" href="{base}/learn/{resume.slug}/">{last ? 'Continue' : 'Start'}: {resume.title.replace(/^Lesson /, '')}</a>{/if}
				<a class="btn" href="#how">How a lesson works</a>
			</div>
		</div>
		<div class="mods">
			<div class="h mono"><span>#</span><span>Modules</span><span>Done</span></div>
			{#each data.mods as m}
				<button class="mod" id="m{m.n}" aria-expanded={open === m.n} onclick={() => (open = open === m.n ? null : m.n)}>
					<span class="n">{String(m.n).padStart(2, '0')}</span>
					<span><b>{m.name}</b><small>{m.lessons.length} lessons{m.items.length > m.lessons.length ? ` · ${m.items.length - m.lessons.length} lab${m.items.length - m.lessons.length > 1 ? 's' : ''}` : ''}</small></span>
					<span class="bar" title="{pct(m)}% done"><i style="width:{pct(m)}%"></i></span>
				</button>
				{#if open === m.n}
					<div class="items">
						<a href="{base}/learn/{m.slug}/">About this module</a>
						{#each m.items as it}<a href="{base}/learn/{it.slug}/" class:fin={done[it.slug]}><span>{it.title.replace(/^Lesson /, '')}</span>{#if done[it.slug]}<span class="mono">done</span>{/if}</a>{/each}
					</div>
				{/if}
			{/each}
		</div>
	</div>
	<div class="in"><div class="strip mono">{#each data.parts as p}<span>{p}</span>{/each}</div></div>

	<section class="in sec" id="how">
		<h2>Every lesson is a deck of cards</h2>
		<p class="lede">The whole lesson is here, cut into short cards, with exercises between them. Swipe, use the arrow keys, or jump from the list on the left.</p>
		<div class="grid">
			{#each TYPES as [name, text, w]}
				<div class="cell"><h3>{name}</h3><p>{text}</p>
					<div class="wire">
						{#if w === 'w'}<i style="height:64px"></i><i style="width:60%"></i>
						{:else if w === 'r'}<i></i><i></i><i></i><i style="width:70%"></i>
						{:else if w === 'e'}<span class="o k"></span><span class="o"></span><span class="o"></span>
						{:else if w === 't'}<i style="height:44px"></i><i style="width:80%;height:4px"></i><i style="width:50%;height:4px"></i>
						{:else if w === 'c'}<span class="o"></span><span class="o"></span><span class="o k"></span>
						{:else}<i style="height:52px;background:var(--bg);border:1px solid var(--line)"></i><i style="width:40%"></i>{/if}
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="in sec" id="kit">
		<h2>{config.kitName}{data.cases.length ? ' and case studies' : ''}</h2>
		<p class="lede">{config.kitLede}</p>
		<div class="two">
			<div><div class="mono lab">{config.kitName}</div>{#each data.kit as k}<a class="li" href="{base}/learn/{k.slug}/">{k.title}</a>{/each}</div>
			{#if data.cases.length}<div><div class="mono lab">Case studies</div>{#each data.cases as k}<a class="li" href="{base}/learn/{k.slug}/">{k.title}</a>{/each}</div>{:else}<div><div class="mono lab">Capstone</div>{#each data.extra as k}<a class="li" href="{base}/learn/{k.slug}/">{k.title}</a>{/each}</div>{/if}
		</div>
	</section>

	<section class="in sec" id="run">
		<h2>Run it on your own computer</h2>
		<p class="lede">No account, no server, no tracking. Your progress and notes stay in this browser.</p>
		<pre class="mono">cd {config.repoDir}/app
npm install
npm run dev        # opens on http://localhost:5173
npm run build      # static files in build/, host anywhere</pre>
	</section>
</main>

<style>
	.hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:48px;padding-block:56px 40px;align-items:start}
	.tag{font-size:13px;color:var(--mut);margin:22px 0 26px}
	.acts{display:flex;gap:10px;flex-wrap:wrap}
	.mods{border-top:1px solid var(--line)}
	.h{display:grid;grid-template-columns:44px 1fr 92px;font-size:13px;color:var(--mut);padding:10px 0;border-bottom:1px solid var(--line)}
	.mod{scroll-margin-top:64px;display:grid;grid-template-columns:44px minmax(0,1fr) 92px;gap:0 8px;align-items:center;padding:10px 0;border:0;border-bottom:1px solid var(--line);background:none;width:100%;text-align:left;cursor:pointer}
	.mod:hover,.mod[aria-expanded=true]{background:var(--soft)}
	.mod b{font:600 15px var(--mono)}
	.n{font:13px var(--mono);color:var(--mut)}
	.mod small{display:block;color:var(--mut);font-size:13px}
	.bar{height:6px;background:var(--soft);border:1px solid var(--line)}
	.bar i{display:block;height:100%;background:var(--ink)}
	.items{border-bottom:1px solid var(--line);padding:6px 0 10px 44px}
	.items a{display:flex;justify-content:space-between;gap:10px;padding:6px 0;text-decoration:none;font-size:15px}
	.items a:hover{text-decoration:underline}
	.items a.fin{color:var(--mut)}
	.items .mono{font-size:12px}
	.strip{border-block:1px solid var(--line);padding-block:14px;font-size:13px;color:var(--mut);display:flex;gap:28px;overflow-x:auto;white-space:nowrap}
	.strip span{flex:none}
	@media(min-width:900px){.strip{flex-wrap:wrap;row-gap:8px;column-gap:24px;overflow-x:visible}}
	.sec{padding-block:48px 0}
	h2{font:600 24px/1.2 var(--sans);letter-spacing:-.01em;margin:0 0 6px}
	.lede{color:var(--mut);margin:0 0 22px;max-width:65ch}
	.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);border-left:1px solid var(--line)}
	.cell{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:22px}
	.cell h3{font:600 17px var(--sans);margin:0 0 4px}
	.cell p{color:var(--mut);font-size:14px;margin:0 0 16px}
	.wire{height:110px;background:var(--soft);border:1px solid var(--line);padding:12px;display:grid;gap:6px;align-content:start}
	.wire i{display:block;height:8px;background:var(--line)}
	.wire .o{height:20px;border:1px solid var(--line);background:var(--bg)}
	.wire .o.k{border-color:var(--ink)}
	.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border:1px solid var(--line)}
	.two>div{padding:20px 22px}
	.two>div+div{border-left:1px solid var(--line)}
	.lab{font-size:13px;color:var(--mut);margin-bottom:8px}
	.li{display:block;padding:7px 0;border-bottom:1px solid var(--line);text-decoration:none}
	.li:hover{text-decoration:underline}
	pre{margin:0;background:var(--soft);border:1px solid var(--line);padding:14px;overflow-x:auto;font-size:13px;line-height:1.6}
	@media(max-width:900px){.hero{grid-template-columns:1fr;gap:32px;padding-block:32px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
	@media(max-width:640px){.grid{grid-template-columns:1fr}.two{grid-template-columns:1fr}.two>div+div{border-left:0;border-top:1px solid var(--line)}}
</style>
