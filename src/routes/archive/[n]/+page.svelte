<script lang="ts">
	import { goto } from '$app/navigation';
	import PlayEngine from '$lib/components/PlayEngine.svelte';
	import { runKey } from '$lib/client/state';

	let { data } = $props();
</script>

<svelte:head><title>Archive flight #{data.flight} · AVILLION</title></svelte:head>

<PlayEngine
	mode={{ kind: 'flight', flight: data.flight, live: false }}
	prompts={data.prompts}
	runKey={runKey.flight(data.flight)}
	subtitle="Archive sortie · #{data.flight}"
	back="/archive"
	ondone={() => goto(`/flight/${data.flight}`, { replaceState: true })}
/>
