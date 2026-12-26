<script>
	// A browser check: the learner types a command, patterns, a message or a file; a validator from
	// $lib/check/text.js says what is right and what is not.
	import { VALIDATORS } from '$lib/check/text.js';
	let { card, onresult } = $props();
	// a card with prefill starts with its placeholder text in the box, ready to edit (a Dockerfile to fix)
	let value = $state(card.prefill ? card.placeholder || '' : '');
	let res = $state(null);
	const id = 'chk-' + card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	const multi = $derived(!['gitCommand', 'branchName', 'dockerRun'].includes(card.validator));
	function check() {
		const v = VALIDATORS[card.validator];
		res = v ? v(value, card.args || {}) : { ok: false, messages: [{ level: 'error', text: 'Unknown check.' }] };
		onresult?.(res.ok ? 1 : 0, 1);
	}
	const key = (e) => { if (e.key === 'Enter' && (!multi || e.metaKey || e.ctrlKey)) { e.preventDefault(); check(); } };
</script>

<h2>{card.prompt}</h2>
<div class="grow box">
	<label class="mut lbl" for={id}>Your answer</label>
	{#if multi}
		<textarea {id} class="mono" bind:value placeholder={card.placeholder || ''} onkeydown={key} spellcheck="false" style="min-height:140px"></textarea>
	{:else}
		<input {id} class="mono" bind:value placeholder={card.placeholder || ''} onkeydown={key} spellcheck="false" autocomplete="off" autocapitalize="off" />
	{/if}
	{#if res}
		<ul class="msgs" aria-live="polite">
			{#each res.messages as m}<li class={m.level}><span class="mono">{m.level === 'ok' ? '✓' : m.level === 'warn' ? '!' : '✗'}</span>{m.text}</li>{/each}
		</ul>
	{/if}
</div>
<div class="ctl"><span class="mono">{res ? (res.ok ? 'Passes' : 'Not yet') : multi ? 'Ctrl or ⌘ + Enter to check' : 'Enter to check'}</span><button class="btn solid" onclick={check}>Check</button></div>

<style>
	.box{display:grid;gap:8px;align-content:start}
	input,textarea{width:100%;font:15px var(--mono);padding:10px 12px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
	.msgs{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}
	.msgs li{display:grid;grid-template-columns:22px 1fr;padding:8px 10px;border:1px solid var(--line);font-size:15px}
	.msgs li.ok{border-color:var(--ok);background:var(--okbg)}
	.msgs li.error{border-color:var(--bad);background:var(--badbg)}
	.msgs li.warn{background:var(--soft)}
	.ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px}
</style>
