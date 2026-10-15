<script lang="ts">
	import { onMount } from 'svelte';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import ModeTabs from '$lib/components/ModeTabs.svelte';
	import { flightSummary } from '$lib/client/state';
	import { flightDateLabel } from '$lib/game/daily';
	import { formatFt, tierFor } from '$lib/game/scoring';
	import { PROMPTS_PER_FLIGHT } from '$lib/config';

	let { data } = $props();

	type Summary = ReturnType<typeof flightSummary>;
	let summaries: Record<number, Summary> = $state({});
	let loaded = $state(false);

	const flights = $derived(Array.from({ length: data.today }, (_, i) => data.today - i));

	onMount(() => {
		const out: Record<number, Summary> = {};
		for (const n of flights) out[n] = flightSummary(n);
		summaries = out;
		loaded = true;
	});

	const flown = $derived(Object.values(summaries).filter((s) => s?.done) as NonNullable<Summary>[]);
	const best = $derived(flown.reduce((m, s) => Math.max(m, s.total), 0));
	const accuracy = $derived(
		flown.length ? Math.round((flown.reduce((t, s) => t + s.cleared, 0) / (flown.length * PROMPTS_PER_FLIGHT)) * 100) : 0
	);
	const href = (n: number) => {
		const s = summaries[n];
		if (s?.done) return `/flight/${n}`;
		return n === data.today ? '/play' : `/archive/${n}`;
	};
</script>

<svelte:head><title>Flight Archives · AVILLION</title></svelte:head>

<AppHeader subtitle="Flight Archives" />

<main class="screen mx-auto flex w-full max-w-lg flex-col gap-space-md px-margin-mobile pt-space-sm text-on-surface">
	<div class="pt-space-sm"><ModeTabs active="logs" /></div>

	<section class="relative flex flex-col gap-space-xs overflow-hidden rounded bg-surface-container-low p-space-sm">
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-2">
				<span class="rounded bg-surface-container-high px-1.5 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary-fixed-dim">[ HUD-ARCHIVE ]</span>
				<span class="font-label-md text-label-md font-bold uppercase text-secondary">Records: {flown.length} {flown.length === 1 ? 'sortie' : 'sorties'}</span>
			</div>
			<span class="font-label-sm text-label-sm text-on-surface-variant">{loaded ? 'SYNC_OK' : 'SYNC…'}</span>
		</div>
		<div class="flex items-center justify-between pt-1">
			<div class="flex flex-col">
				<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Max apogee recorded</span>
				<span class="tabular font-headline-md text-headline-md font-bold tracking-tight text-primary">{formatFt(best)} <span class="text-xs font-normal text-on-surface-variant">FT MSL</span></span>
			</div>
			<div class="flex items-center gap-2">
				<div class="flex h-10 w-10 flex-col items-center justify-center rounded bg-surface-container-high text-center">
					<span class="tabular font-label-sm text-label-sm font-bold leading-none text-primary">{accuracy}%</span>
					<span class="font-label-sm text-[8px] uppercase text-on-surface-variant">ACC</span>
				</div>
				<div class="flex h-10 w-10 items-center justify-center rounded bg-secondary-container text-on-secondary-container" title="Best rank: {tierFor(best).name}">
					<Icon name="military_tech" class="text-[22px]" />
				</div>
			</div>
		</div>
	</section>

	<section class="flex flex-col gap-space-sm">
		<div class="flex items-center justify-between px-1">
			<h2 class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">Sortie history records</h2>
			<span class="font-label-sm text-label-sm font-bold uppercase text-secondary">Newest first</span>
		</div>

		{#each flights as n (n)}
			{@const s = summaries[n]}
			{@const gold = !!s?.done && s.total === best && best > 0}
			<a
				href={href(n)}
				class="flex flex-col gap-space-xs rounded p-space-sm transition-colors hover:bg-surface-container-high {gold
					? 'bg-gradient-to-r from-surface-container via-surface-container to-secondary-container/10'
					: 'bg-surface-container'}"
			>
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<span class="font-headline-sm text-headline-sm font-bold {gold ? 'text-secondary' : s?.done ? 'text-primary' : 'text-on-surface'}">SORTIE #{n}</span>
						{#if gold}
							<span class="flex items-center gap-0.5 rounded bg-secondary-container px-1 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-secondary-container">
								<Icon name="star-fill" class="text-[11px]" /> Gold record
							</span>
						{:else if s?.done}
							<span class="rounded bg-tertiary-container px-1 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-tertiary-container">Completed</span>
						{:else if s}
							<span class="rounded bg-surface-container-highest px-1 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary">In flight</span>
						{:else if n === data.today}
							<span class="rounded bg-primary-container px-1 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-primary-container">Today</span>
						{/if}
					</div>
					<span class="font-label-sm text-label-sm font-bold text-on-surface-variant">{n === data.today ? 'TODAY' : n === data.today - 1 ? 'YESTERDAY' : flightDateLabel(n)}</span>
				</div>
				{#if s?.done}
					<div class="flex items-center justify-between pt-1">
						<div class="flex items-center gap-3">
							<div class="flex flex-col">
								<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Ceiling</span>
								<span class="tabular font-body-md text-body-md font-bold {gold ? 'text-secondary-fixed' : 'text-primary'}">{formatFt(s.total)} FT</span>
							</div>
							<div class="h-6 w-px bg-surface-container-highest"></div>
							<div class="flex flex-col">
								<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Designation</span>
								<span class="font-body-md text-body-md font-bold uppercase text-secondary">{tierFor(s.total).name}</span>
							</div>
						</div>
						<div class="flex items-center gap-1.5">
							<span class="tabular font-headline-sm text-headline-sm font-bold {s.cleared === PROMPTS_PER_FLIGHT ? 'text-tertiary-fixed' : 'text-on-surface-variant'}">{s.cleared}/{PROMPTS_PER_FLIGHT}</span>
							<Icon name={s.cleared === PROMPTS_PER_FLIGHT ? 'check_circle-fill' : 'flight_land'} class="text-[20px] {s.cleared === PROMPTS_PER_FLIGHT ? 'text-tertiary-fixed' : 'text-on-surface-variant'}" />
						</div>
					</div>
					<div class="mt-1 flex h-1.5 w-full overflow-hidden rounded bg-surface-container-lowest">
						<div class="h-full {gold ? 'bg-secondary-container' : 'bg-primary-container'}" style="width: {(s.cleared / PROMPTS_PER_FLIGHT) * 100}%"></div>
						<div class="h-full flex-1 {s.cleared < PROMPTS_PER_FLIGHT ? 'bg-error-container' : ''}"></div>
					</div>
				{:else}
					<div class="flex items-center justify-between pt-1">
						<span class="font-body-sm text-body-sm text-on-surface-variant">{s ? 'Resume where you left off.' : 'Not flown yet.'}</span>
						<span class="flex items-center gap-1 rounded bg-surface-container-high px-3 py-1 font-label-md text-label-md font-bold uppercase tracking-wider text-primary">
							{s ? 'Resume' : 'Fly'} <Icon name="chevron_right" class="text-[16px]" />
						</span>
					</div>
				{/if}
			</a>
		{/each}

		{#if data.today === 1}
			<p class="rounded bg-surface-container-low p-space-sm text-center font-body-sm text-body-sm text-on-surface-variant">
				Flight #1 is today. Every past flight lands here from tomorrow, ready to re-fly.
			</p>
		{/if}
	</section>
</main>
