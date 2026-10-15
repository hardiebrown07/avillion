<script lang="ts">
	import { onMount } from 'svelte';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import ModeTabs from '$lib/components/ModeTabs.svelte';
	import PackList from '$lib/components/PackList.svelte';
	import PlayEngine from '$lib/components/PlayEngine.svelte';
	import { loadUnlimitedBest, saveUnlimitedBest, type RunRecord } from '$lib/client/state';
	import { formatFt, tierFor } from '$lib/game/scoring';
	import { UNLIMITED_FUEL_MS } from '$lib/config';

	let { data } = $props();

	let phase: 'idle' | 'flying' | 'over' = $state('idle');
	let best = $state(0);
	let last: { total: number; cleared: number; record: boolean } | null = $state(null);
	let attempt = $state(0);
	let copied = $state(false);

	onMount(() => (best = loadUnlimitedBest()));

	function done(run: RunRecord) {
		const total = run.results.reduce((t, r) => t + r.ft, 0);
		const record = total > best;
		if (record) saveUnlimitedBest((best = total));
		last = { total, cleared: run.results.filter((r) => r.answer).length, record };
		phase = 'over';
		scrollTo({ top: 0 });
	}

	async function share() {
		if (!last) return;
		const text = `AVILLION Unlimited ✈️ ${formatFt(last.total)} ft · ${last.cleared} targets cleared\n${location.origin}/unlimited`;
		try {
			if (navigator.share) await navigator.share({ text });
			else {
				await navigator.clipboard.writeText(text);
				copied = true;
			}
		} catch {
			/* dismissed */
		}
	}
</script>

<svelte:head><title>Unlimited Climb · AVILLION</title></svelte:head>

{#if phase === 'flying'}
	{#key attempt}
		<PlayEngine mode={{ kind: 'unlimited' }} prompts={data.pool} subtitle="Endless climb" back="/unlimited" ondone={done} />
	{/key}
{:else}
	<AppHeader subtitle="Endless Ceiling" />
	<main class="screen mx-auto flex w-full max-w-lg flex-col gap-space-md px-margin-mobile pt-space-sm text-on-surface">
		<div class="pt-space-sm"><ModeTabs active="climb" /></div>

		{#if phase === 'over' && last}
			<section class="flex animate-rise flex-col gap-space-sm rounded bg-surface-container-low p-space-md shadow-md">
				<div class="flex items-center justify-between">
					<span class="font-label-sm text-label-sm font-bold uppercase tracking-widest text-error">⚠ Fuel exhausted</span>
					{#if last.record}<span class="rounded bg-secondary-container px-1.5 py-0.5 font-label-sm text-label-sm font-bold uppercase text-on-secondary-container">New record</span>{/if}
				</div>
				<div class="flex items-baseline gap-2">
					<span class="tabular font-display-hero-mobile text-display-hero-mobile font-bold text-primary">{formatFt(last.total)}</span>
					<span class="font-headline-sm text-headline-sm font-bold uppercase text-primary-fixed-dim">FT</span>
				</div>
				<p class="font-body-md text-body-md text-on-surface-variant">
					{last.cleared} targets cleared · {tierFor(last.total).name} altitude · best {formatFt(best)} ft
				</p>
				<div class="flex gap-space-sm">
					<button type="button" onclick={() => (attempt++, (phase = 'flying'))} class="flex h-12 flex-1 items-center justify-center gap-2 rounded bg-primary-container font-headline-sm text-headline-sm font-bold uppercase text-on-primary-container shadow-[0_0_12px_rgba(0,240,255,0.4)] active:scale-95">
						<Icon name="replay" class="text-[20px]" /> Fly again
					</button>
					<button type="button" onclick={share} class="flex h-12 items-center justify-center gap-2 rounded bg-surface-container-high px-4 font-headline-sm text-headline-sm font-bold uppercase text-primary active:scale-95">
						<Icon name={copied ? 'check_circle' : 'share'} class="text-[20px]" /> {copied ? 'Copied' : 'Share'}
					</button>
				</div>
			</section>
		{/if}

		<section class="relative flex flex-col gap-space-sm overflow-hidden rounded bg-surface-container-low p-space-md shadow-md">
			<div class="pointer-events-none absolute inset-0 opacity-15 [background-image:radial-gradient(#00f0ff_1px,transparent_1px)] [background-size:12px_12px]" aria-hidden="true"></div>
			<div class="z-10 flex items-center justify-between">
				<div class="flex items-center gap-1.5">
					<span class="rounded bg-primary-container px-1.5 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-widest text-on-primary-container">Unrestricted</span>
					<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary">No prompt ceiling</span>
				</div>
				<Icon name="altitude" class="text-[24px] text-primary-container" />
			</div>
			<div class="z-10 flex flex-col gap-1">
				<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold uppercase tracking-tight text-primary">Endless climb</h1>
				<p class="font-body-md text-body-md text-on-surface-variant">
					One tank of fuel, endless prompts. Every answer refuels you — rarer answers refuel more. Fly until you run dry.
				</p>
			</div>
			<div class="z-10 grid grid-cols-3 gap-2 pt-1">
				<div class="flex flex-col rounded bg-surface-container p-2">
					<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Record ceiling</span>
					<span class="tabular font-headline-sm text-headline-sm font-bold text-secondary">{formatFt(best)}′</span>
				</div>
				<div class="flex flex-col rounded bg-surface-container p-2">
					<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Fuel cell</span>
					<span class="tabular font-headline-sm text-headline-sm font-bold text-tertiary-fixed">{UNLIMITED_FUEL_MS / 1000}S</span>
				</div>
				<div class="flex flex-col rounded bg-surface-container p-2">
					<span class="font-label-sm text-label-sm uppercase text-on-surface-variant">Prompt pool</span>
					<span class="tabular font-headline-sm text-headline-sm font-bold text-primary">{data.pool.length}</span>
				</div>
			</div>
			<button
				type="button"
				onclick={() => (attempt++, (phase = 'flying'))}
				class="z-10 mt-1 flex w-full items-center justify-center gap-2 rounded bg-primary-container py-space-sm font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-on-primary-container shadow-[0_0_12px_rgba(0,240,255,0.4)] transition-transform hover:bg-surface-tint active:scale-95"
			>
				<Icon name="keyboard_double_arrow_up" class="text-[20px]" /> Engage scramjet climb
			</button>
		</section>

		<PackList />
	</main>
{/if}
