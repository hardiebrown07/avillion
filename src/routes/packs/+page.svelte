<script lang="ts">
	import AppHeader from '$lib/components/AppHeader.svelte';
	import PackList from '$lib/components/PackList.svelte';
	import { ROUND_MS } from '$lib/config';
</script>

<svelte:head><title>Airspace Packs · AVILLION</title></svelte:head>

<AppHeader subtitle="Airspace Packs" />

<main class="screen mx-auto flex w-full max-w-lg flex-col gap-space-md px-margin-mobile pt-space-md text-on-surface">
	<p class="font-body-sm text-body-sm text-on-surface-variant">
		Themed sorties to fly any time. Same rules as the daily: {ROUND_MS / 1000} seconds a prompt, rarer answers climb higher.
	</p>
	<PackList />
</main>
