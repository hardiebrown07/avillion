<script lang="ts">
	import { page } from '$app/state';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import Debrief from '$lib/components/Debrief.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import PlayEngine from '$lib/components/PlayEngine.svelte';
	import { runKey, type RunRecord } from '$lib/client/state';

	let { data } = $props();

	let finished: RunRecord | null = $state(null);
	let fresh = $state(false);
	let attempt = $state(0);

	function done(run: RunRecord) {
		finished = run;
		scrollTo({ top: 0 });
	}

	function refly() {
		finished = null;
		fresh = true;
		attempt++;
	}
</script>

<svelte:head><title>{data.pack.name} · AVILLION</title></svelte:head>

{#if finished}
	<AppHeader subtitle={data.pack.name} back="/packs" />
	<main class="screen mx-auto w-full max-w-lg">
		<Debrief bind:run={finished} heading="PACK // {data.pack.id.toUpperCase()}" shareTitle="AVILLION · {data.pack.name}" shareUrl="{page.url.origin}/packs/{data.pack.id}">
			{#snippet actions()}
				<button type="button" onclick={refly} class="flex h-12 items-center justify-center gap-2 rounded-lg bg-surface-container-high font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-primary transition-colors hover:bg-surface-bright">
					<Icon name="replay" class="text-[20px]" /> Re-fly this pack
				</button>
				<a href="/packs" class="flex h-12 items-center justify-center gap-2 rounded-lg bg-surface-container font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-on-surface-variant">
					<Icon name="hub" class="text-[20px]" /> All airspace
				</a>
			{/snippet}
		</Debrief>
	</main>
{:else}
	{#key attempt}
		<PlayEngine
			mode={{ kind: 'pack', pack: data.pack.id }}
			prompts={data.prompts}
			runKey={runKey.pack(data.pack.id)}
			{fresh}
			subtitle={data.pack.name}
			back="/packs"
			ondone={done}
		/>
	{/key}
{/if}
