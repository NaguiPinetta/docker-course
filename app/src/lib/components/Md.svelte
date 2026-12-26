<script>
	import { base } from '$app/paths';
	import { withBase } from '$lib/store.js';
	let { html = '', class: cls = '' } = $props();
	const enhance = (node) => {
		const run = () => {
			node.querySelectorAll('table').forEach((t) => {
				if (t.parentElement.classList.contains('scroll')) return;
				const w = document.createElement('div'); w.className = 'scroll'; t.replaceWith(w); w.appendChild(t);
			});
			node.querySelectorAll('img').forEach((im) => {
				if (im.parentElement.classList.contains('zoomable')) return;
				const w = document.createElement('div'); w.className = 'zoomable'; im.replaceWith(w); w.appendChild(im);
				im.loading = 'lazy';
				const b = document.createElement('button'); b.type = 'button'; b.className = 'zbtn';
				b.setAttribute('aria-label', 'Show the image full screen');
				b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> Full screen';
				const open = () => window.dispatchEvent(new CustomEvent('sd-zoom', { detail: { src: im.src, alt: im.alt } }));
				b.onclick = open; im.onclick = open; w.appendChild(b);
			});
		};
		run();
		return { update: run };
	};
</script>

<div class="md {cls}" use:enhance={html}>{@html withBase(html, base)}</div>
