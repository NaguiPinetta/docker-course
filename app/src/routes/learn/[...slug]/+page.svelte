<script>
	import Deck from '$lib/components/Deck.svelte';
	let { data } = $props();
</script>

{#key data.slug}<Deck {data} />{/key}
