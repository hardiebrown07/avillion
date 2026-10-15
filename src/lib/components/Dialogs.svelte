<script lang="ts">
	import Icon from './Icon.svelte';
	import { ui } from '$lib/client/ui.svelte';
	import { loadStats, loadUnlimitedBest, type Stats } from '$lib/client/state';
	import { formatFt, tierFor } from '$lib/game/scoring';
	import { ROUND_MS, WRONG_PENALTY_MS, PROMPTS_PER_FLIGHT, UNLIMITED_FUEL_MS } from '$lib/config';

	let el: HTMLDialogElement | undefined = $state();
	let stats: Stats | null = $state(null);
	let unlimitedBest = $state(0);

	$effect(() => {
		if (!el) return;
		if (ui.dialog && !el.open) {
			if (ui.dialog === 'stats') {
				stats = loadStats();
				unlimitedBest = loadUnlimitedBest();
			}
			el.showModal();
		} else if (!ui.dialog && el.open) el.close();
	});

	const rules = [
		[`${PROMPTS_PER_FLIGHT} prompts a day, the same for every pilot. New flight at 00:00 UTC.`, 'text-primary-container'],
		[`${ROUND_MS / 1000} seconds per prompt. A wrong guess costs ${WRONG_PENALTY_MS / 1000}s; your first valid answer locks in.`, 'text-secondary'],
		['Rarer answers climb higher: the fewer pilots who said it, the more altitude (500 – 20,000 ft).', 'text-tertiary'],
		['Under 2% of pilots? That\'s ONE IN AN AVILLION.', 'text-tertiary-fixed'],
		[`Unlimited Climb: ${UNLIMITED_FUEL_MS / 1000}s of fuel, refuel with every answer, fly until you run dry.`, 'text-primary']
	] as const;
</script>

<dialog
	bind:this={el}
	onclose={() => (ui.dialog = null)}
	onclick={(e) => e.target === el && (ui.dialog = null)}
	aria-labelledby="dialog-title"
	class="m-auto w-[min(92vw,24rem)] bg-surface-container-high p-margin-mobile text-on-surface shadow-[0_0_24px_rgba(0,0,0,0.85)] backdrop:bg-surface/85"
>
	<div class="flex items-center justify-between bg-surface-container px-2 py-1">
		<div class="flex items-center gap-1.5">
			<Icon name={ui.dialog === 'stats' ? 'military_tech' : 'flight'} class="text-[16px] text-secondary" />
			<h2 id="dialog-title" class="font-headline-sm text-headline-sm font-bold uppercase text-primary">
				{ui.dialog === 'stats' ? 'Pilot Logbook' : 'Flight Manual'}
			</h2>
		</div>
		<button type="button" aria-label="Close" class="p-1 text-on-surface-variant hover:text-primary" onclick={() => (ui.dialog = null)}>
			<Icon name="close" class="text-[20px]" />
		</button>
	</div>

	{#if ui.dialog === 'stats' && stats}
		<div class="grid grid-cols-2 gap-2 py-space-sm">
			{#each [['Flights flown', String(stats.played)], ['Current streak', String(stats.streak)], ['Best streak', String(stats.bestStreak)], ['Best daily', `${formatFt(stats.best)} ft`], ['Best rank', tierFor(stats.best).name], ['Unlimited best', `${formatFt(unlimitedBest)} ft`]] as [label, value] (label)}
				<div class="flex flex-col bg-surface-container p-2">
					<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">{label}</span>
					<span class="tabular font-headline-sm text-headline-sm font-bold text-primary">{value}</span>
				</div>
			{/each}
		</div>
		<p class="pb-space-sm font-body-sm text-body-sm text-on-surface-variant">Stats live on this device only.</p>
	{:else}
		<ol class="flex flex-col gap-2 py-space-sm">
			{#each rules as [text, color], i (i)}
				<li class="flex items-start gap-2 bg-surface-container p-2">
					<span class="font-label-lg text-label-lg font-bold {color}">0{i + 1}</span>
					<p class="font-body-sm text-body-sm text-on-surface">{text}</p>
				</li>
			{/each}
		</ol>
	{/if}
	<button
		type="button"
		class="flex h-11 w-full items-center justify-center bg-primary-container font-headline-sm text-headline-sm font-bold uppercase text-on-primary-container transition-colors hover:bg-primary"
		onclick={() => (ui.dialog = null)}
	>
		{ui.dialog === 'stats' ? 'Close logbook' : 'Acknowledge & taxi'}
	</button>
</dialog>
