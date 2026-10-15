<script lang="ts">
	import { goto } from '$app/navigation';
	import PlayEngine from '$lib/components/PlayEngine.svelte';
	import { recordDaily, runKey, type RunRecord } from '$lib/client/state';

	let { data } = $props();

	function done(run: RunRecord) {
		recordDaily(data.flight, run.results.reduce((t, r) => t + r.ft, 0));
		goto(`/flight/${data.flight}`, { replaceState: true });
	}
</script>

<svelte:head><title>Flight #{data.flight} · AVILLION</title></svelte:head>

<PlayEngine
	mode={{ kind: 'flight', flight: data.flight, live: true }}
	prompts={data.prompts}
	runKey={runKey.flight(data.flight)}
	subtitle="Active sortie · #{data.flight}"
	back="/"
	ondone={done}
/>
