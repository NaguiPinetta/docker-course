<script>
	import Md from './Md.svelte';
	let { title, text, at = null, open = $bindable(false), ongo } = $props();
	let body, closeBtn, from;
	const total = $derived(text.reduce((n, t) => n + t.words, 0));
	const blocks = $derived(text.map((t, i) => ({ ...t, head: i === 0 || t.sec !== text[i - 1].sec ? t.sec : null })));

	$effect(() => {
		if (!open) return;
		from = document.activeElement;
		document.body.style.overflow = 'hidden';
		requestAnimationFrame(() => {
			const el = at && body?.querySelector('#lt-' + at);
			body.scrollTop = el ? el.offsetTop - 70 : 0;
			closeBtn?.focus({ preventScroll: true });
		});
		const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); open = false; } };
		document.addEventListener('keydown', key, true);
		return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', key, true); from?.focus?.({ preventScroll: true }); };
	});
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="scrim" onclick={() => (open = false)}></div>
	<aside class="reader" aria-label="Lesson text" role="dialog" aria-modal="true">
		<div class="bar">
			<div><b>{title}</b><span class="mono">The full text · {total} words · about {Math.max(1, Math.round(total / 200))} min</span></div>
			<button class="btn" bind:this={closeBtn} onclick={() => (open = false)}>Back to the cards</button>
		</div>
		<div class="body" bind:this={body}>
			{#each blocks as t}
				{#if t.head && t.head !== 'Start'}<h2>{t.head}</h2>{/if}
				<section class="blk" class:here={t.id === at} id="lt-{t.id}">
					{#if t.card >= 0}<button class="to" onclick={() => { open = false; ongo?.(t.card); }}>Card {String(t.card + 1).padStart(2, '0')} →</button>{/if}
					<Md html={t.html} />
				</section>
			{/each}
		</div>
	</aside>
{/if}

<style>
	.scrim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:20}
	.reader{position:fixed;top:0;right:0;bottom:0;width:min(780px,100%);background:var(--bg);border-left:1px solid var(--line);z-index:21;display:flex;flex-direction:column}
	.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) max(24px,env(safe-area-inset-right,0px)) 12px 28px;border-bottom:1px solid var(--line)}
	.bar b{display:block;font-size:16px}
	.bar .mono{font-size:12px;color:var(--mut)}
	.body{overflow-y:auto;padding:8px max(28px,env(safe-area-inset-right,0px)) calc(60px + env(safe-area-inset-bottom,0px)) 28px}
	h2{font:600 13px var(--mono);color:var(--mut);margin:34px 0 4px;padding-bottom:6px;border-bottom:1px solid var(--line)}
	.blk{padding:14px 0 4px 16px;border-left:2px solid transparent}
	.blk.here{border-left-color:var(--ink);background:var(--soft)}
	.to{float:right;margin:0 0 6px 12px;font:12px var(--mono);color:var(--mut);background:var(--bg);border:1px solid var(--line);padding:5px 9px;cursor:pointer;min-height:32px}
	.to:hover{color:var(--ink);border-color:var(--ink)}
	@media(max-width:640px){.bar{padding-left:16px}.body{padding:4px 16px 60px}.blk{padding-left:10px}}
</style>
