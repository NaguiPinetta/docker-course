<script>
	let { card, onresult } = $props();
	let picked = $state(null);
	const choose = (i) => { picked = i; onresult?.(i === card.answer ? 1 : 0, 1); };
</script>

<h2>{card.prompt}</h2>
<div class="opts grow">
	{#each card.options as o, i}
		<button class="opt" class:ok={picked !== null && i === card.answer} class:bad={picked === i && i !== card.answer} onclick={() => choose(i)}>
			<span class="mono">{'ABCD'[i]}</span><span>{o}</span>
		</button>
	{/each}
	{#if picked !== null}<div class="why">{picked === card.answer ? 'Right. ' : 'Not quite. '}{card.why}</div>{/if}
</div>

<style>
	.opts{display:grid;gap:8px}
	.opt{display:grid;grid-template-columns:30px 1fr;align-items:start;text-align:left;border:1px solid var(--line);background:var(--bg);padding:10px 12px;cursor:pointer;min-height:44px}
	.opt .mono{color:var(--mut)}
	.opt.ok{border-color:var(--ok);background:var(--okbg)}
	.opt.bad{border-color:var(--bad);background:var(--badbg)}
</style>
