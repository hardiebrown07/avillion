<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { ui } from '$lib/client/ui.svelte';
	import { loadRun, runKey } from '$lib/client/state';
	import { flightDateLabel, flightNumber, formatCountdown, msUntilNextFlight } from '$lib/game/daily';
	import { formatFt } from '$lib/game/scoring';
	import { PROMPTS_PER_FLIGHT, ROUND_MS } from '$lib/config';

	let { data } = $props();

	// Seeded from the server, then recomputed on the client in case the page was cached across midnight.
	// svelte-ignore state_referenced_locally
	let flight = $state(data.flight);
	let status = $state<'new' | 'progress' | 'done'>('new');
	let doneTotal = $state(0);
	let countdown = $state('');
	let launching = $state(false);

	onMount(() => {
		flight = flightNumber();
		const run = loadRun(runKey.flight(flight));
		if (run?.done) {
			status = 'done';
			doneTotal = run.results.reduce((t, r) => t + r.ft, 0);
		} else if (run?.results.length) status = 'progress';
		const tick = () => (countdown = formatCountdown(msUntilNextFlight()));
		tick();
		const t = setInterval(tick, 1000);
		return () => clearInterval(t);
	});

	const cta = $derived(status === 'done' ? 'View debrief' : status === 'progress' ? 'Resume ascent' : 'Begin ascent');
	const href = $derived(status === 'done' ? `/flight/${flight}` : '/play');

	function launch(e: MouseEvent) {
		if (status === 'done' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		e.preventDefault();
		launching = true;
		setTimeout(() => goto(href), 420);
	}
</script>

<AppHeader subtitle="Daily Flight · #{flight}" />

<main class="screen mx-auto w-full max-w-lg select-none">
	<!-- Sky -->
	<section class="relative flex h-[min(500px,58svh)] min-h-[380px] w-full flex-col justify-between overflow-hidden p-margin-mobile">
		<div class="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#090e1b_0%,#101932_40%,#162a4d_72%,#274872_100%)]"></div>
		<!-- Pixel sun -->
		<div class="pointer-events-none absolute right-16 top-[11.5rem] h-20 w-20" aria-hidden="true">
			<div class="absolute inset-0 animate-pulse rounded-full bg-secondary-container/20 blur-md"></div>
			<div class="relative mx-auto my-2 flex h-16 w-16 items-center justify-center bg-secondary-fixed shadow-[0_0_15px_rgba(253,175,0,0.6)]">
				<div class="h-12 w-12 bg-secondary"></div>
			</div>
		</div>
		<!-- Pixel clouds -->
		<svg class="pointer-events-none absolute left-4 top-[13rem] animate-drift opacity-80" width="124" height="42" viewBox="0 0 124 42" style="shape-rendering:crispEdges" aria-hidden="true">
			<rect fill="#dee2f5" fill-opacity="0.25" height="24" width="80" x="20" y="10" />
			<rect fill="#dee2f5" fill-opacity="0.3" height="12" width="48" x="36" y="2" />
			<rect fill="#dee2f5" fill-opacity="0.2" height="16" width="104" x="8" y="18" />
			<rect fill="#dee2f5" fill-opacity="0.15" height="12" width="124" x="0" y="26" />
		</svg>
		<svg class="pointer-events-none absolute right-20 top-[18rem] animate-drift opacity-70 [animation-delay:-4s]" width="96" height="32" viewBox="0 0 96 32" style="shape-rendering:crispEdges" aria-hidden="true">
			<rect fill="#dbfcff" fill-opacity="0.25" height="18" width="64" x="16" y="8" />
			<rect fill="#dbfcff" fill-opacity="0.3" height="10" width="36" x="28" y="0" />
			<rect fill="#dbfcff" fill-opacity="0.18" height="14" width="96" x="0" y="16" />
		</svg>
		<!-- Flight level ruler -->
		<div class="pointer-events-none absolute bottom-0 right-0 top-0 z-20 flex w-16 flex-col justify-between whitespace-nowrap py-6 pr-1 font-body-sm text-[10px] text-primary-fixed-dim/80" aria-hidden="true">
			{#each [['FL-600', 'w-2.5 h-[2px] bg-primary-container', 'font-bold'], ['FL-450', 'w-1.5 h-px bg-primary-container/60', ''], ['FL-300', 'w-3 h-[2px] bg-primary-container', 'font-bold text-primary-container'], ['FL-150', 'w-1.5 h-px bg-primary-container/60', ''], ['0 FT', 'w-3 h-[2px] bg-secondary', 'font-bold text-secondary']] as [label, bar, cls] (label)}
				<div class="flex items-center justify-end gap-1 {cls}"><span>{label}</span><div class={bar}></div></div>
			{/each}
		</div>

		<!-- Title -->
		<div class="relative z-30 flex flex-col items-center pt-4 text-center">
			<h1
				class="font-display-hero-mobile text-display-hero-mobile font-extrabold uppercase tracking-widest text-primary drop-shadow-[0_0_12px_rgba(0,240,255,0.7)]"
				style="text-shadow: 2px 2px 0 #ffba43, -2px -2px 0 #006970"
			>
				AVILLION
			</h1>
			<div class="mt-0.5 flex items-center justify-center gap-2">
				<span class="h-0.5 w-2 bg-primary-container"></span>
				<span class="font-label-lg text-label-lg font-bold uppercase tracking-[0.25em] text-secondary">The daily flight</span>
				<span class="h-0.5 w-2 bg-primary-container"></span>
			</div>
			<p class="mt-3 max-w-[290px] bg-surface-container-lowest/80 px-space-sm py-1.5 font-body-sm text-body-sm leading-tight text-on-surface-variant shadow-[inset_0_0_8px_rgba(0,0,0,0.8)]">
				{PROMPTS_PER_FLIGHT} prompts <span class="font-bold text-primary-container">·</span> {ROUND_MS / 1000}s each
				<span class="font-bold text-primary-container">·</span> rarer answers climb higher into the stratosphere
			</p>
		</div>

		<!-- Jet + vapour trail -->
		<div class="relative z-20 flex h-36 w-full items-center justify-center">
			<svg class="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 340 150" fill="none" aria-hidden="true">
				<path d="M 60 140 C 100 130, 140 105, 205 60" stroke="#00f0ff" stroke-dasharray="4 4" stroke-opacity="0.75" stroke-width="2" />
				<circle cx="60" cy="140" fill="#ffba43" r="3" />
				<circle cx="205" cy="60" fill="#00f0ff" r="3" />
			</svg>
			<div
				class="relative -top-2 left-6 transition-[transform,opacity] duration-500 ease-in {launching ? 'translate-x-[140px] -translate-y-[200px] -rotate-[35deg] scale-50 opacity-0' : '-rotate-12'}"
				aria-hidden="true"
			>
				<svg width="68" height="42" viewBox="0 0 34 21" fill="none" style="shape-rendering:crispEdges">
					<rect class="animate-pulse" fill="#ffba43" height="3" width="4" x="0" y="9" />
					<rect fill="#dbfcff" height="1" width="3" x="2" y="10" />
					<rect fill="#dee2f5" height="3" width="18" x="4" y="9" />
					<rect fill="#dbfcff" height="2" width="8" x="22" y="10" />
					<rect fill="#00f0ff" height="1" width="3" x="30" y="11" />
					<rect fill="#849495" height="5" width="7" x="9" y="4" />
					<rect fill="#3b494b" height="2" width="3" x="11" y="2" />
					<rect fill="#849495" height="5" width="7" x="9" y="12" />
					<rect fill="#3b494b" height="2" width="3" x="11" y="17" />
					<rect fill="#00f0ff" height="2" width="6" x="16" y="8" />
					<rect fill="#dee2f5" height="5" width="3" x="5" y="4" />
					<rect fill="#ffba43" height="2" width="2" x="5" y="2" />
				</svg>
			</div>
			<div class="absolute bottom-1 left-0 flex items-center gap-1.5 bg-surface-container-high/90 px-space-xs py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
				<span class="h-1.5 w-1.5 animate-ping rounded-full bg-tertiary-container"></span>
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-tertiary">
					{status === 'done' ? `Landed · ${formatFt(doneTotal)} ft` : 'Radar lock: climbing'}
				</span>
			</div>
		</div>

		<div class="relative z-10 flex w-full items-center justify-between pt-1">
			<button type="button" class="group flex items-center gap-1.5 py-1 text-on-surface-variant transition-colors hover:text-primary" onclick={() => (ui.dialog = 'howto')}>
				<span class="font-label-md text-label-md text-secondary transition-transform group-hover:translate-x-0.5">►</span>
				<span class="font-label-md text-label-md uppercase tracking-wider underline decoration-outline-variant underline-offset-4">How to fly</span>
			</button>
			<div class="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant">
				<span>FLIGHT</span><span class="font-bold text-primary">#{flight} · {flightDateLabel(flight)}</span>
			</div>
		</div>
	</section>

	<!-- Deck -->
	<section class="flex w-full flex-col gap-space-sm bg-surface-container-lowest px-margin-mobile pb-space-md pt-space-sm">
		<a
			{href}
			onclick={launch}
			class="group relative flex h-14 w-full items-center justify-center bg-surface-container-high p-1 shadow-[0_0_12px_rgba(0,240,255,0.25)] transition-transform hover:bg-surface-bright active:translate-x-0.5 active:translate-y-0.5"
		>
			<span class="flex h-full w-full items-center justify-center gap-2 bg-surface-container transition-colors group-hover:bg-primary-container {launching ? 'bg-tertiary-container' : ''}">
				<span class="font-headline-sm text-headline-sm font-extrabold uppercase tracking-wider text-primary transition-colors group-hover:text-on-primary-container">
					▲ {launching ? 'Scrambling jets' : cta} ▲
				</span>
			</span>
			<span class="absolute -left-0.5 -top-0.5 h-1.5 w-1.5 bg-primary-container"></span>
			<span class="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 bg-primary-container"></span>
			<span class="absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 bg-primary-container"></span>
			<span class="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 bg-primary-container"></span>
		</a>

		<nav class="grid w-full grid-cols-4 gap-1.5" aria-label="Modes">
			<a class="flex h-16 min-w-0 flex-col justify-between bg-surface-container p-2 transition-colors hover:bg-surface-container-high active:bg-surface-bright" href={href}>
				<span class="truncate font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Sortie</span>
				<span class="flex items-baseline justify-between">
					<span class="tabular truncate font-headline-sm text-headline-sm font-bold text-secondary">#{flight}</span>
					<span class="h-1.5 w-1.5 rounded-full {status === 'done' ? 'bg-tertiary-container' : 'bg-secondary'}"></span>
				</span>
			</a>
			<a class="flex h-16 min-w-0 flex-col justify-between bg-surface-container p-2 transition-colors hover:bg-surface-container-high active:bg-surface-bright" href="/archive">
				<span class="truncate font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Logs</span>
				<span class="flex items-center justify-between text-on-surface">
					<span class="truncate font-label-md text-label-md font-bold">ARCHIVE</span>
					<Icon name="history" class="text-[15px] text-primary" />
				</span>
			</a>
			<a class="flex h-16 min-w-0 flex-col justify-between bg-surface-container p-2 transition-colors hover:bg-surface-container-high active:bg-surface-bright" href="/packs">
				<span class="truncate font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Packs</span>
				<span class="flex items-center justify-between text-on-surface">
					<span class="truncate font-label-md text-label-md font-bold">THEMED</span>
					<Icon name="military_tech" class="text-[15px] text-secondary" />
				</span>
			</a>
			<a class="flex h-16 min-w-0 flex-col justify-between bg-surface-container p-2 transition-colors hover:bg-surface-container-high active:bg-surface-bright" href="/unlimited">
				<span class="truncate font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Ceiling</span>
				<span class="flex items-baseline justify-between">
					<span class="font-headline-sm text-headline-sm font-bold text-tertiary-fixed">∞</span>
					<span class="truncate font-label-sm text-label-sm font-bold text-tertiary-fixed">FREE</span>
				</span>
			</a>
		</nav>

		<div class="flex items-center justify-between bg-surface-container-low px-space-xs py-1.5 text-on-surface-variant">
			<div class="flex items-center gap-2">
				<span class="h-2 w-2 rounded-full bg-tertiary-container"></span>
				<span class="tabular font-label-sm text-label-sm uppercase tracking-wider">Next flight {countdown || '--:--:--'}</span>
			</div>
			<span class="font-label-sm text-label-sm font-bold uppercase text-secondary">One in an avillion</span>
		</div>
	</section>
</main>
