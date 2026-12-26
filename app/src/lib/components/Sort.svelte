<script>
	let { card, onresult } = $props();
	let ans = $state({});
	let checked = $state(false);
	const right = $derived(card.items.filter((it, i) => ans[i] === it[2]).length);
	const pick = (i, v) => { ans[i] = v; checked = false; };
	const check = () => { checked = true; onresult?.(right, card.items.length); };
</script>

<h2>{card.prompt}</h2>
<div class="sort grow">
	{#each card.items as [name, hint, retry], i}
		<div class="srow" class:ok={checked && ans[i] === retry} class:bad={checked && ans[i] !== undefined && ans[i] !== retry}>
			<div><span class="mono">{name}</span><small>{hint}</small></div>
			<div class="pick">
				<button aria-pressed={ans[i] === true} onclick={() => pick(i, true)}>Retry</button>
				<button aria-pressed={ans[i] === false} onclick={() => pick(i, false)}>Don't</button>
			</div>
		</div>
	{/each}
</div>
<div class="row">
	<button class="btn" onclick={check} disabled={!Object.keys(ans).length}>Check</button>
	<span class="mono">{checked ? `${right} of ${card.items.length} right` : `${Object.keys(ans).length} of ${card.items.length} sorted`}</span>
</div>

<style>
	.sort{display:grid;gap:8px}
	.srow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border:1px solid var(--line);padding:8px 10px}
	.srow .mono{font-size:14px}
	.srow small{color:var(--mut);font-size:13px;display:block}
	.pick{display:flex}
	.pick button{border:1px solid var(--line);background:var(--bg);padding:6px 10px;cursor:pointer;font-size:13px;min-height:36px}
	.pick button+button{border-left:0}
	.pick button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
	.srow.ok{border-color:var(--ok);background:var(--okbg)}
	.srow.bad{border-color:var(--bad);background:var(--badbg)}
	.row{display:flex;gap:12px;align-items:center;margin-top:12px}
	.row .mono{font-size:13px;color:var(--mut)}
</style>
