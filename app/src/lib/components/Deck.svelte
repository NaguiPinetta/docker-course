<script>
	import { base } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Md from './Md.svelte';
	import Sort from './Sort.svelte';
	import Choice from './Choice.svelte';
	import CheckInput from './CheckInput.svelte';
	import LessonText from './LessonText.svelte';
	import { store, withBase } from '$lib/store.js';

	let { data } = $props();
	const cards = $derived(data.cards);
	const KIND = { video: 'Watch', read: 'Read', try: 'Try it', check: 'Check', note: 'Write', recap: 'Recap', sort: 'Exercise', choice: 'Check', input: 'Check it', lab: 'Lab', key: 'Read' };

	let idx = $state(0);
	let seen = $state(new Set([0]));
	let results = $state({});
	let notes = $state({});
	let shown = $state({});
	let deck;
	let reading = $state(false), readAt = $state(null);
	const openText = (block) => { readAt = block ?? null; reading = true; };
	let auto = false, autoT, scrollT;

	onMount(() => {
		const p = store.get('p:' + data.slug, {});
		seen = new Set(p.seen || [0]);
		results = p.results || {};
		cards.forEach((c, i) => { if (c.k === 'note' || c.k === 'try') notes[i] = store.get(`note:${data.slug}:${i}`, ''); });
		store.set('last', data.slug);
		const start = Math.min(p.at || 0, cards.length - 1);
		if (start) tick().then(() => go(start, true));
		const key = (e) => {
			if (reading || /TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName)) return;
			if (e.key === 'ArrowRight') go(idx + 1);
			if (e.key === 'ArrowLeft') go(idx - 1);
		};
		document.addEventListener('keydown', key);
		return () => document.removeEventListener('keydown', key);
	});

	const save = () => store.set('p:' + data.slug, { at: idx, seen: [...seen], results, done: seen.has(cards.length - 1) });
	function go(i, instant = false) {
		idx = Math.max(0, Math.min(cards.length - 1, i));
		seen = new Set([...seen, idx]);
		auto = true; clearTimeout(autoT); autoT = setTimeout(() => (auto = false), 800);
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		deck?.children[idx]?.scrollIntoView({ behavior: instant || reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
		save();
	}
	const onScroll = () => {
		if (auto) return;
		clearTimeout(scrollT);
		scrollT = setTimeout(() => {
			const i = Math.round(deck.scrollLeft / (deck.children[0].offsetWidth + 16));
			if (i !== idx) { idx = i; seen = new Set([...seen, i]); save(); }
		}, 90);
	};
	const result = (i) => (r, of) => { results[i] = [r, of]; save(); };
	const noteInput = (i) => (e) => { notes[i] = e.target.value; store.set(`note:${data.slug}:${i}`, notes[i]); };
	const score = $derived.by(() => { let r = 0, of = 0; for (const [a, b] of Object.values(results)) { r += a; of += b; } return { r, of }; });
	const noteWords = $derived(Object.values(notes).join(' ').trim().split(/\s+/).filter(Boolean).length);
	const sections = $derived(cards.map((c, i) => (i === 0 || c.sec !== cards[i - 1].sec ? c.sec : null)));
	const minutes = $derived(Math.max(1, Math.round(cards.filter((c) => c.html).reduce((n, c) => n + c.html.replace(/<[^>]+>/g, ' ').split(/\s+/).length, 0) / 200)));
</script>

<div class="in lesson">
	<aside class="rail" aria-label="Cards in this page">
		{#each cards as c, i}
			{#if sections[i]}<div class="sh">{sections[i]}</div>{/if}
			<button aria-current={i === idx} onclick={() => go(i)}>
				<span class="k">{String(i + 1).padStart(2, '0')}</span><span>{c.title}</span><span class="dot" class:done={seen.has(i)}></span>
			</button>
		{/each}
	</aside>
	<div>
		<a class="back mono" href="{base}/{data.back ? `#m${data.back.n}` : ''}"><span aria-hidden="true">←</span><span class="bt">{data.back ? `Module ${data.back.n} · ${data.back.name}` : 'Course'}</span></a>
		<div class="head"><h1>{data.title}</h1><div class="hr"><span class="mono">Card {idx + 1} of {cards.length}</span>{#if data.text?.length}<button class="btn" onclick={() => openText(cards[idx].block)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-4a2 2 0 0 0-2 2M20 4v14h-6" /></svg>Read the lesson text</button>{/if}</div></div>
		<div class="prog">{#each cards as _, i}<i class:on={i <= idx}></i>{/each}</div>
		<div class="deck" bind:this={deck} onscroll={onScroll}>
			{#each cards as c, i}
				<article class="card" aria-label="Card {i + 1}: {c.title}">
					<div class="t"><span>{KIND[c.k]}</span><span>{c.sec}</span></div>
					{#if c.k === 'video'}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video controls preload="metadata" src={withBase(c.src, base)}></video>
						<p class="mut grow">{data.keyed ? 'The narrated whiteboard video. Then the lesson in short cards, one idea each, with exercises where they fit. The full text is always one tap away: Read the lesson text.' : 'The narrated whiteboard video. The full lesson text follows, a few paragraphs per card, with exercises where they fit.'}</p>
						<div class="ctl"><span class="mono">Then {cards.length - 1} cards{data.keyed ? '' : ` · about ${minutes} min of reading`}</span><button class="btn solid" onclick={() => go(i + 1)}>Start the cards</button></div>
					{:else if c.k === 'lab'}
						<h2>This lab is an interactive page</h2>
						<p class="grow">It opens in a new tab and works offline. Come back here for the steps and what you should see.</p>
						<div class="ctl"><a class="btn solid" href={withBase(c.href, base)} target="_blank" rel="noopener">Open the lab</a><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'key'}
						<h2>{c.title}</h2>
						<Md html={c.html} class="grow key" />
						<div class="ctl"><button class="lnk" onclick={() => openText(c.block)}>Read this part in full · {c.srcWords} words</button><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'read'}
						<h2>{c.title}</h2>
						<Md html={c.html} class="grow" />
						<div class="ctl"><span></span><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'try'}
						<h2>{c.title}</h2>
						<Md html={c.html} />
						<label class="mut lbl" for="try-{i}">Your answers</label>
						<textarea id="try-{i}" value={notes[i] || ''} oninput={noteInput(i)} placeholder="1. …" style="min-height:110px"></textarea>
						<div class="ctl"><button class="btn" onclick={() => (shown[i] = !shown[i])}>{shown[i] ? 'Hide' : 'Show'} what you should see</button><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
						{#if shown[i] && c.ansHtml}<Md html={c.ansHtml} class="why" />{/if}
					{:else if c.k === 'check'}
						<h2>{c.title}</h2>
						<div class="grow">
							{#each c.qs as q, j}
								<div class="qa">
									<button aria-expanded={!!shown[`${i}-${j}`]} onclick={() => (shown[`${i}-${j}`] = !shown[`${i}-${j}`])}><span class="mono">{j + 1}</span><span>{@html q.q}</span><span class="mono">{shown[`${i}-${j}`] ? 'Hide' : 'Show'}</span></button>
									{#if shown[`${i}-${j}`]}<div class="a">{@html q.a}</div>{/if}
								</div>
							{/each}
						</div>
						<div class="ctl"><span class="mono">Answer in your head, then check</span><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'note'}
						<h2>{c.title}</h2>
						<Md html={c.html} />
						<label class="mut lbl" for="note-{i}">Your note · saved in this browser</label>
						<textarea id="note-{i}" value={notes[i] || ''} oninput={noteInput(i)}></textarea>
						<div class="ctl"><span class="mono">{(notes[i] || '').trim().split(/\s+/).filter(Boolean).length} words</span><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'sort'}
						<Sort card={c} onresult={result(i)} />
						<div class="ctl"><span></span><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'choice'}
						<Choice card={c} onresult={result(i)} />
						<div class="ctl"><span class="mono">One answer</span><button class="btn" onclick={() => go(i + 1)}>Next</button></div>
					{:else if c.k === 'input'}
						<CheckInput card={c} onresult={result(i)} />
					{:else if c.k === 'recap'}
						<h2>Done with {data.title.replace(/^Lesson /, '')}</h2>
						<div class="score">
							<div><b>{seen.size}/{cards.length}</b><span>cards seen</span></div>
							<div><b>{score.of ? `${score.r}/${score.of}` : '–'}</b><span>exercises right</span></div>
							<div><b>{noteWords}</b><span>words in your notes</span></div>
						</div>
						{#if c.sourcesHtml}<details class="src"><summary>Sources and further reading</summary><Md html={c.sourcesHtml} /></details>{/if}
						<div class="grow"></div>
						<div class="ctl">
							<button class="btn" onclick={() => go(0)}>Go through again</button>
							{#if data.next}<a class="btn solid" href="{base}/learn/{data.next.slug}/">Next: {data.next.title.replace(/^Lesson /, '')}</a>{:else}<a class="btn solid" href="{base}/">Back to the course</a>{/if}
						</div>
					{/if}
				</article>
			{/each}
		</div>
		<LessonText title={data.title} text={data.text || []} at={readAt} bind:open={reading} ongo={(n) => go(n)} />
		<div class="ctl nav"><button class="btn" onclick={() => go(idx - 1)} disabled={idx === 0}>← Previous</button><span class="mono">← → keys work too</span><button class="btn" onclick={() => go(idx + 1)} disabled={idx === cards.length - 1}>Next →</button></div>
	</div>
</div>

<style>
	.lesson{display:grid;grid-template-columns:260px minmax(0,1fr);gap:32px;padding-block:28px 24px}
	.rail{position:sticky;top:76px;align-self:start;border-top:1px solid var(--line);max-height:calc(100vh - 100px);overflow-y:auto}
	.back{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:13px;color:var(--mut);text-decoration:none;max-width:100%}
	.bt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
	.back:hover{color:var(--ink)}
	.rail button{display:grid;grid-template-columns:28px 1fr 14px;align-items:center;gap:4px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:9px 0;cursor:pointer;font-size:14px;line-height:1.3}
	.rail button[aria-current=true]{font-weight:600}
	.sh{font:12px var(--mono);color:var(--mut);padding:14px 0 6px;border-bottom:1px solid var(--line)}
	.k{font:12px var(--mono);color:var(--mut)}
	.dot{width:8px;height:8px;border:1px solid var(--mut)}
	.dot.done{background:var(--ink);border-color:var(--ink)}
	.head{display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;margin-bottom:14px}
	h1{font:600 clamp(26px,3.4vw,36px)/1.1 var(--sans);letter-spacing:-.02em;margin:0}
	.head .mono{font-size:13px;color:var(--mut)}
	.hr{display:flex;align-items:center;gap:14px}
	.card:has(:global(.key)){min-height:340px}
	.card :global(.key p),.card :global(.key li){font-size:clamp(20px,2.4vw,25px);line-height:1.45;max-width:38ch;letter-spacing:-.01em}
	.card :global(.key .zoomable){max-width:720px}
	.lnk{background:none;border:0;padding:8px 0;font:13px var(--mono);color:var(--mut);text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px;text-align:left}
	.lnk:hover{color:var(--ink)}
	.prog{display:grid;grid-auto-flow:column;gap:3px;margin-bottom:18px}
	.prog i{height:4px;background:var(--line)}
	.prog i.on{background:var(--ink)}
	.deck{display:flex;align-items:flex-start;overflow-x:auto;scroll-snap-type:x mandatory;gap:16px;scrollbar-width:none;padding-bottom:4px}
	.deck::-webkit-scrollbar{display:none}
	.card{flex:0 0 100%;scroll-snap-align:start;border:1px solid var(--line);background:var(--bg);padding:clamp(18px,3vw,32px);min-height:480px;display:flex;flex-direction:column}
	.t{font:12px var(--mono);color:var(--mut);display:flex;justify-content:space-between;gap:12px;margin-bottom:14px}
	.card :global(h2){font:600 clamp(21px,2.6vw,27px)/1.2 var(--sans);letter-spacing:-.01em;margin:0 0 14px}
	.card :global(.grow){flex:1}
	video{width:100%;aspect-ratio:16/9;background:#000;border:1px solid var(--line);margin-bottom:12px}
	.mut{color:var(--mut)}
	.lbl{font-size:14px;margin:8px 0 6px;display:block}
	.ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap}
	.ctl .mono{font-size:13px;color:var(--mut)}
	.qa{border:1px solid var(--line);margin-bottom:8px}
	.qa button{display:grid;grid-template-columns:26px 1fr auto;gap:6px;width:100%;text-align:left;background:none;border:0;padding:10px 12px;cursor:pointer;min-height:44px}
	.qa .mono{color:var(--mut)}
	.qa .a{padding:0 12px 12px 44px;font-size:15px}
	.score{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line);margin:4px 0 14px}
	.score div{padding:12px}
	.score div+div{border-left:1px solid var(--line)}
	.score b{display:block;font:600 24px var(--mono)}
	.score span{color:var(--mut);font-size:13px}
	.src{border:1px solid var(--line);padding:10px 14px;font-size:15px}
	.src summary{cursor:pointer;font-weight:600}
	@media(max-width:900px){.lesson{grid-template-columns:1fr}.rail{display:none}}
	@media(max-width:640px){.hr .mono{display:none}.card{min-height:0}.nav .mono{display:none}.nav{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:10px 0 calc(10px + env(safe-area-inset-bottom,0px));margin-top:12px}}
	@media(prefers-reduced-motion:reduce){.deck{scroll-behavior:auto}}
</style>
