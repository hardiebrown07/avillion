<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { deviceId, saveRun, type RunRecord } from '$lib/client/state';
	import { TIERS } from '$lib/config';
	import { MISS_EMOJI, formatFt, formatShare, tierFor, tierProgress } from '$lib/game/scoring';
	import { formatCountdown, msUntilNextFlight } from '$lib/game/daily';
	import type { FinishResult } from '../../routes/api/finish/+server';

	let {
		run = $bindable(),
		heading,
		flight,
		shareTitle,
		shareUrl,
		actions
	}: {
		run: RunRecord;
		heading: string;
		/** Set for daily/archive flights: enables ranking, most-common answers and the countdown. */
		flight?: number;
		shareTitle: string;
		shareUrl: string;
		actions?: Snippet;
	} = $props();

	const total = $derived(run.results.reduce((t, r) => t + r.ft, 0));
	const tier = $derived(tierFor(total));
	const tierIdx = $derived(TIERS.indexOf(tier));
	const progress = $derived(tierProgress(total));
	const cleared = $derived(run.results.filter((r) => r.answer).length);
	const band = $derived(total >= 100_000 ? 'EDGE OF SPACE' : total >= 36_000 ? 'STRATOSPHERE' : 'TROPOSPHERE');
	const shareText = $derived(
		`${shareTitle} ✈️ ${formatFt(total)} ft — ${tier.name} tier\n${run.results.map((r) => r.emoji || MISS_EMOJI).join('')}\n${shareUrl}`
	);

	let countdown = $state('');
	let copied = $state(false);
	let canShare = $state(false);
	let rankError = $state(false);

	async function rank() {
		if (!flight || run.finish) return;
		rankError = false;
		try {
			const r = await fetch('/api/finish', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ flight, did: deviceId(), total })
			});
			if (!r.ok) throw new Error();
			run.finish = (await r.json()) as FinishResult;
			saveRun($state.snapshot(run));
		} catch {
			rankError = true;
		}
	}

	onMount(() => {
		canShare = typeof navigator.share === 'function';
		rank();
		if (!flight) return;
		const update = () => (countdown = formatCountdown(msUntilNextFlight()));
		update();
		const t = setInterval(update, 1000);
		return () => clearInterval(t);
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(shareText);
		} catch {
			const ta = document.createElement('textarea');
			ta.value = shareText;
			document.body.appendChild(ta);
			ta.select();
			document.execCommand('copy');
			ta.remove();
		}
		copied = true;
		setTimeout(() => (copied = false), 2500);
	}

	async function share() {
		try {
			await navigator.share({ text: shareText });
		} catch {
			/* dismissed */
		}
	}

	// Ascent profile geometry (viewBox 320×64).
	const chart = $derived.by(() => {
		const n = run.results.length;
		const maxY = Math.max(20_000, Math.ceil(total / 10_000) * 10_000);
		let cum = 0;
		const pts = [{ x: 4, y: 60, tone: null as string | null }];
		run.results.forEach((r, i) => {
			cum += r.ft;
			pts.push({ x: 4 + ((i + 1) / Math.max(n, 1)) * 306, y: 60 - (cum / maxY) * 54, tone: r.answer ? r.tone : 'miss' });
		});
		const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
		return { pts, line, area: `${line} L ${pts[pts.length - 1].x.toFixed(1)} 64 L 4 64 Z`, top: maxY };
	});

	const chip: Record<string, string> = {
		apex: 'bg-tertiary-container text-on-tertiary-container animate-pulse',
		rare: 'bg-primary-container text-on-primary-container',
		mid: 'bg-surface-container-highest text-secondary-fixed-dim',
		common: 'bg-surface-container-highest text-on-surface-variant'
	};
</script>

<div class="flex w-full flex-col pb-10 text-on-surface">
	<div class="flex flex-col gap-1 px-margin-mobile pb-space-sm pt-space-sm">
		<div class="flex items-center justify-between font-label-md text-label-md tracking-wider text-on-surface-variant">
			<div class="flex items-center gap-1.5">
				<span class="inline-block h-2 w-2 animate-pulse rounded-full bg-tertiary-fixed-dim"></span>
				<span>MISSION LOG // RECOVERY</span>
			</div>
			<span class="rounded bg-surface-container-high px-2 py-0.5 font-bold text-primary-fixed-dim">{heading}</span>
		</div>
		<div class="mt-1 flex items-baseline justify-between">
			<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold uppercase tracking-wide text-primary">Flight Debrief</h1>
			<span class="rounded bg-surface-container-highest px-2 py-1 font-label-sm text-label-sm font-bold uppercase tracking-widest text-secondary">
				{cleared}/{run.results.length} locked
			</span>
		</div>
	</div>

	<!-- Ceiling hero -->
	<section class="mb-space-md px-margin-mobile">
		<div class="relative overflow-hidden rounded-xl bg-surface-container-low p-space-md shadow-xl">
			<div class="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary-container/5 blur-xl"></div>
			<div class="relative z-10 flex flex-col gap-space-sm">
				<div class="flex items-center justify-between gap-2">
					<span class="flex items-center gap-1 font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
						<Icon name="altitude" class="text-[14px] text-primary-fixed-dim" /> Max ceiling reached
					</span>
					<span class="rounded bg-surface-container-highest px-2 py-0.5 font-label-sm text-label-sm font-bold uppercase text-secondary-fixed-dim">{band}</span>
				</div>
				<div class="flex items-baseline gap-2">
					<span class="tabular font-display-hero-mobile text-display-hero-mobile font-bold tracking-tight text-primary">{formatFt(total)}</span>
					<span class="font-headline-sm text-headline-sm font-bold uppercase text-primary-fixed-dim">FT MSL</span>
				</div>
				<div class="flex flex-col gap-1.5 pt-1">
					<div class="flex items-center justify-between font-label-md text-label-md">
						<span class="flex items-center gap-1 font-bold tracking-wider text-tertiary-fixed">
							<Icon name="verified" class="text-[16px] text-tertiary-fixed-dim" />
							{tier.name.toUpperCase()} TIER
						</span>
						<span class="tabular text-on-surface-variant">
							{#if !flight}{run.results.length} PROMPTS
							{:else if run.finish}{run.finish.percentile}th PERCENTILE · {run.finish.players} {run.finish.players === 1 ? 'PILOT' : 'PILOTS'}
							{:else if rankError}<button type="button" class="underline" onclick={rank}>RETRY RANKING</button>
							{:else}RANKING…{/if}
						</span>
					</div>
					<div class="flex h-3 w-full gap-1 rounded bg-surface-container-highest p-0.5" role="img" aria-label="Tier {tierIdx + 1} of {TIERS.length}">
						{#each TIERS as t, i (t.name)}
							<div class="relative h-full flex-1 overflow-hidden rounded-sm bg-surface-bright/50">
								<div
									class="absolute inset-0 origin-left {i === TIERS.length - 1 ? 'bg-tertiary-fixed-dim shadow-[0_0_8px_rgba(51,251,10,0.8)]' : i >= 4 ? 'bg-tertiary-container' : 'bg-primary-container'}"
									style="transform: scaleX({i < tierIdx ? 1 : i === tierIdx ? Math.max(0.08, progress) : 0})"
								></div>
							</div>
						{/each}
					</div>
				</div>
				<div class="mt-2 flex items-center justify-between rounded-lg bg-surface-container p-space-sm shadow-md">
					<div class="flex items-center gap-3">
						<div class="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container shadow-lg">
							<Icon name="military_tech" class="text-[24px]" />
						</div>
						<div class="flex flex-col">
							<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary-fixed-dim">Citation accord</span>
							<span class="font-headline-sm text-headline-sm font-bold uppercase tracking-tight text-on-surface">{tier.name} wings awarded</span>
						</div>
					</div>
					{#if TIERS[tierIdx + 1]}
						<span class="tabular text-right font-label-sm text-label-sm text-on-surface-variant">NEXT: {TIERS[tierIdx + 1].short}<br />{formatFt(TIERS[tierIdx + 1].min - total)} FT</span>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- Ascent profile -->
	<section class="mb-space-md px-margin-mobile">
		<div class="flex flex-col gap-space-sm rounded-xl bg-surface-container-low p-space-md shadow-md">
			<div class="flex items-center justify-between">
				<h2 class="flex items-center gap-1.5 font-label-md text-label-md uppercase tracking-widest text-on-surface-variant">
					<Icon name="flight_takeoff" class="text-[16px] text-secondary" /> Ascent profile
				</h2>
				<span class="rounded bg-surface-container px-2 py-0.5 font-label-sm text-label-sm uppercase text-primary-fixed-dim">{cleared}/{run.results.length} targets</span>
			</div>
			<div class="relative h-24 w-full overflow-hidden rounded-lg bg-surface-container-lowest px-3 pb-2 pt-3">
				<div class="absolute inset-x-0 top-3 border-b border-surface-bright/40"></div>
				<div class="absolute inset-x-0 top-1/2 border-b border-surface-bright/40"></div>
				<div class="absolute right-2 top-1 font-label-sm text-label-sm text-outline">{chart.top / 1000}K FT</div>
				<svg class="relative z-10 h-full w-full overflow-visible" viewBox="0 0 320 64" preserveAspectRatio="none" fill="none" aria-hidden="true">
					<defs>
						<linearGradient id="ascent" x1="0" x2="0" y1="0" y2="1">
							<stop offset="0%" stop-color="#00f0ff" stop-opacity="0.35" />
							<stop offset="100%" stop-color="#00f0ff" stop-opacity="0" />
						</linearGradient>
					</defs>
					<path d={chart.area} fill="url(#ascent)" />
					<path d={chart.line} stroke="#00f0ff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
				</svg>
				<div class="pointer-events-none absolute inset-x-3 bottom-2 top-3 z-20">
					{#each chart.pts.slice(1) as p, i (i)}
						<span
							class="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full {i === chart.pts.length - 2 ? 'h-2.5 w-2.5 bg-secondary' : p.tone === 'apex' || p.tone === 'rare' ? 'bg-tertiary-container' : p.tone === 'miss' ? 'bg-error' : 'bg-primary-container'}"
							style="left: {(p.x / 320) * 100}%; top: {(p.y / 64) * 100}%"
						></span>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<!-- Per-prompt rarity log -->
	<section class="mb-space-md flex flex-col gap-space-xs px-margin-mobile">
		<div class="flex items-center justify-between px-1 pb-1">
			<h2 class="flex items-center gap-1.5 font-label-md text-label-md uppercase tracking-widest text-on-surface-variant">
				<Icon name="data_thresholding" class="text-[15px] text-primary" /> Rarity log ({run.results.length})
			</h2>
			<span class="font-label-sm text-label-sm uppercase text-primary">Rarer = higher</span>
		</div>
		{#each run.results as r, i (r.idx)}
			{@const apex = r.tone === 'apex'}
			{@const top = run.finish?.top?.[r.idx]}
			<article
				class="relative flex flex-col gap-1.5 overflow-hidden rounded-xl p-space-sm shadow-sm {apex
					? 'bg-gradient-to-r from-surface-container-high via-surface-container to-surface-container-high shadow-lg'
					: 'bg-surface-container'}"
			>
				{#if apex}<div class="pointer-events-none absolute -bottom-4 -right-4 h-28 w-28 rounded-full bg-tertiary-container/15 blur-lg"></div>{/if}
				<div class="relative flex items-center justify-between gap-2">
					<div class="flex min-w-0 items-center gap-2">
						<span class="rounded px-1.5 py-0.5 font-label-sm text-label-sm {apex ? 'bg-tertiary-fixed-dim font-bold text-on-tertiary-fixed' : 'bg-surface-container-high text-primary'}">{String(i + 1).padStart(2, '0')}</span>
						<span class="line-clamp-2 font-label-sm text-label-sm uppercase {apex ? 'font-bold text-tertiary' : 'text-on-surface-variant'}">{r.text.replace(/^Name (a|an|any|one of the|the) /i, '')}</span>
					</div>
					<span class="flex-shrink-0 rounded px-2 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider {r.answer ? chip[r.tone ?? 'common'] : 'bg-error-container text-on-error-container'}">
						{r.answer ? (apex ? '★ ' : '') + r.label : 'NO CONTACT'}
					</span>
				</div>
				<div class="relative flex items-center justify-between gap-2">
					<span class="font-headline-sm text-headline-sm font-bold {apex ? 'text-tertiary-fixed' : r.answer ? 'text-on-surface' : 'text-outline'}">{r.answer ?? '—'}</span>
					<div class="flex-shrink-0 text-right">
						<span class="tabular block font-body-sm text-body-sm font-bold {r.answer ? 'text-tertiary-fixed' : 'text-outline'}">+{formatFt(r.ft)} FT</span>
						{#if r.p !== null}<span class="tabular font-label-sm text-label-sm text-on-surface-variant">{formatShare(r.p)} of pilots</span>{/if}
					</div>
				</div>
				{#if top?.length}
					<p class="relative truncate font-label-sm text-label-sm uppercase text-outline">
						Most said: {top.map((t) => `${t.name} ${formatShare(t.p)}`).join(' · ')}
					</p>
				{/if}
			</article>
		{/each}
	</section>

	<!-- Share -->
	<section class="mb-space-lg px-margin-mobile">
		<div class="relative overflow-hidden rounded-xl bg-surface-container-highest p-space-md shadow-xl">
			<div class="flex items-center justify-between pb-space-xs">
				<h2 class="flex items-center gap-1 font-label-sm text-label-sm font-bold uppercase tracking-widest text-secondary">
					<Icon name="share" class="text-[15px]" /> Transmission // dispatch
				</h2>
			</div>
			<div class="flex flex-col gap-2 rounded-lg bg-surface-container-lowest p-space-sm">
				<p class="font-body-md text-body-md font-bold tracking-wide text-primary">{shareTitle} ✈️ {formatFt(total)} ft — {tier.name} tier</p>
				<p class="text-[20px] leading-none tracking-[0.15em]" aria-label="Rarity per prompt">{run.results.map((r) => r.emoji || MISS_EMOJI).join('')}</p>
			</div>
			<div class="mt-space-sm flex gap-space-sm">
				{#if canShare}
					<button type="button" onclick={share} class="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary-container font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-on-primary-container shadow-md transition-transform active:scale-[0.98]">
						<Icon name="share" class="text-[20px]" /> Share
					</button>
				{/if}
				<button
					type="button"
					onclick={copy}
					class="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg font-headline-sm text-headline-sm font-bold uppercase tracking-wider shadow-md transition-transform active:scale-[0.98] {canShare
						? 'bg-surface-container text-primary'
						: 'bg-primary-container text-on-primary-container'}"
				>
					<Icon name={copied ? 'check_circle' : 'content_copy'} class="text-[20px]" />
					{copied ? 'Copied' : 'Copy report'}
				</button>
			</div>
			<p class="sr-only" aria-live="polite">{copied ? 'Flight report copied to clipboard' : ''}</p>
		</div>
	</section>

	{#if actions}<div class="mb-space-lg flex flex-col gap-space-sm px-margin-mobile">{@render actions()}</div>{/if}

	{#if flight}
		<div class="flex flex-col items-center justify-center gap-1 px-margin-mobile text-center">
			<span class="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">Next flight radar window opens in</span>
			<div class="flex items-center gap-2 rounded-lg bg-surface-container-low px-4 py-2 shadow-inner">
				<Icon name="timer" class="text-[20px] text-secondary" />
				<span class="tabular min-w-[8ch] font-headline-md text-headline-md font-bold tracking-widest text-secondary">{countdown || '--:--:--'}</span>
			</div>
			<span class="mt-1 font-label-sm text-label-sm text-outline">UTC RESET 00:00 · SAME 7 PROMPTS FOR EVERY PILOT</span>
		</div>
	{/if}
</div>
