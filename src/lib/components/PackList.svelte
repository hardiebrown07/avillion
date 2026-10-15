<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import allPacks from '$lib/packs.json';
	import { loadRun, runKey } from '$lib/client/state';

	// A pack with no content yet (partial content builds) is hidden rather than linking to a 404.
	const packs = allPacks.filter((p) => p.count > 0);

	type Progress = { cleared: number; answered: number; done: boolean };
	let progress: Record<string, Progress | null> = $state({});

	onMount(() => {
		for (const p of packs) {
			const run = loadRun(runKey.pack(p.id));
			progress[p.id] = run
				? { cleared: run.results.filter((r) => r.answer).length, answered: run.results.length, done: run.done }
				: null;
		}
	});
</script>

<section class="flex flex-col gap-space-sm">
	<div class="flex items-center justify-between px-1">
		<div class="flex items-center gap-2">
			<Icon name="hub" class="text-[20px] text-secondary" />
			<h2 class="font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-primary">Themed airspace packs</h2>
		</div>
		<span class="font-label-sm text-label-sm font-bold uppercase text-on-surface-variant">{packs.length} sectors</span>
	</div>

	{#each packs as pack (pack.id)}
		{@const pr = progress[pack.id]}
		<a href="/packs/{pack.id}" class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm transition-colors hover:bg-surface-container-high">
			<div class="flex items-center justify-between gap-2">
				<span class="font-headline-sm text-headline-sm font-bold uppercase text-primary">{pack.name}</span>
				<span class="flex-shrink-0 rounded bg-surface-container-highest px-1.5 py-0.5 font-label-sm text-label-sm font-bold uppercase text-secondary-fixed">{pack.count} prompts</span>
			</div>
			<p class="font-body-sm text-body-sm text-on-surface-variant">{pack.blurb}</p>
			<div class="flex items-center justify-between pt-2">
				<div class="flex items-center gap-2">
					<span class="tabular font-label-sm text-label-sm font-bold {pr?.done ? 'text-tertiary-fixed' : pr ? 'text-on-surface-variant' : 'text-secondary'}">
						{pr?.done ? `CLEARED ${pr.cleared}/${pack.count}` : pr ? `PROGRESS ${pr.answered}/${pack.count}` : 'UNCHARTED'}
					</span>
					<div class="h-1.5 w-16 overflow-hidden rounded bg-surface-container-lowest">
						<div
							class="h-full {pr?.done ? 'bg-tertiary-container' : 'bg-primary-container'}"
							style="width: {pr ? ((pr.done ? pr.cleared : pr.answered) / pack.count) * 100 : 0}%"
						></div>
					</div>
				</div>
				<span
					class="rounded px-3 py-1 font-label-md text-label-md font-bold uppercase tracking-wider {pr && !pr.done
						? 'bg-primary-container text-on-primary-container shadow-sm'
						: 'bg-surface-container-high text-primary'}"
				>
					{pr?.done ? 'Re-fly' : pr ? 'Resume' : 'Fly'}
				</span>
			</div>
		</a>
	{/each}
</section>
