<script>
	import '@fontsource/ibm-plex-sans/400.css';
	import '@fontsource/ibm-plex-sans/500.css';
	import '@fontsource/ibm-plex-sans/600.css';
	import '@fontsource/jetbrains-mono/400.css';
	import '@fontsource/jetbrains-mono/700.css';
	import '../app.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { store } from '$lib/store.js';
	import config from '../../course.config.js';

	let { children } = $props();
	let theme = $state('system');
	let zoom = $state(null);
	let dlg;

	const setTheme = (t) => {
		theme = t;
		if (t === 'system') delete document.documentElement.dataset.theme;
		else document.documentElement.dataset.theme = t;
		try { localStorage.setItem(config.storage + ':theme', t); } catch {}
	};
	onMount(() => {
		try { theme = localStorage.getItem(config.storage + ':theme') || 'system'; } catch {}
		const open = (e) => { zoom = e.detail; dlg.showModal(); };
		window.addEventListener('sd-zoom', open);
		return () => window.removeEventListener('sd-zoom', open);
	});
	const crumb = $derived(page.data?.crumb || 'Home');
</script>

<svelte:head><title>{page.data?.title ? page.data.title + ' · ' : ''}{config.title}</title></svelte:head>

<nav class="top">
	<div class="in bar">
		<a class="logo" href="{base}/"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="2" width="10" height="10" transform="rotate(45 7 7)" fill="currentColor" /></svg><span class="lt">{config.title}</span></a>
		<span class="crumb">/ {crumb}</span>
		<div class="links"><a href="{base}/">Course</a><a href="{base}/#kit">{config.kitName}</a><a href="{base}/#run">Run locally</a></div>
		<div class="seg" role="group" aria-label="Theme">
			{#each [['light', 'Light theme'], ['system', 'System theme'], ['dark', 'Dark theme']] as [t, label]}
				<button aria-label={label} aria-pressed={theme === t} onclick={() => setTheme(t)}>
					{#if t === 'light'}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
					{:else if t === 'system'}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" /><path d="M8 20h8M12 16v4" /></svg>
					{:else}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>{/if}
				</button>
			{/each}
		</div>
	</div>
</nav>

{@render children()}

<footer><div class="in">Runs on your computer · progress and notes stay in this browser</div></footer>

<dialog bind:this={dlg} class="zoom" aria-label="Image, full screen" onclick={(e) => { if (e.target === dlg || e.target.tagName === 'IMG') dlg.close(); }}>
	<button class="btn" onclick={() => dlg.close()}>Close</button>
	{#if zoom}<img src={zoom.src} alt={zoom.alt} /><p>{zoom.alt}</p>{/if}
</dialog>

<style>
	nav.top{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
	.bar{display:flex;align-items:center;gap:16px;height:52px}
	.logo{font:700 14px var(--mono);text-decoration:none;display:flex;gap:8px;align-items:center;white-space:nowrap;min-width:0}
	.logo svg{flex:none}
	.lt{min-width:0;overflow:hidden;text-overflow:ellipsis}
	.crumb{color:var(--mut);font:13px var(--mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
	.links{margin-left:auto;display:flex;gap:18px;font:13px var(--mono);color:var(--mut)}
	.links a{text-decoration:none}
	.links a:hover{color:var(--ink)}
	.seg{display:flex;flex:none;border:1px solid var(--line)}
	.seg button{background:none;border:0;width:32px;height:30px;cursor:pointer;color:var(--mut);display:grid;place-items:center}
	.seg button[aria-pressed=true]{background:var(--soft);color:var(--ink)}
	footer{border-top:1px solid var(--line);color:var(--mut);font:13px var(--mono);padding-block:20px;margin-top:40px}
	.zoom{border:0;padding:16px;width:100vw;height:100vh;max-width:none;max-height:none;background:color-mix(in srgb,var(--bg) 96%,transparent);color:var(--ink)}
	.zoom::backdrop{background:rgba(0,0,0,.6)}
	.zoom[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px}
	.zoom .btn{justify-self:end}
	.zoom img{width:100%;height:100%;object-fit:contain;background:#fff;cursor:zoom-out}
	.zoom p{margin:0;color:var(--mut);font-size:14px;max-width:90ch}
	@media(max-width:900px){.links{display:none}.seg{margin-left:auto}}
	@media(max-width:640px){.crumb{display:none}}
</style>
