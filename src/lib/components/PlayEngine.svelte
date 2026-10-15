<script lang="ts" module>
	export type EngineMode =
		| { kind: 'flight'; flight: number; live: boolean }
		| { kind: 'pack'; pack: string }
		| { kind: 'unlimited' };
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from './Icon.svelte';
	import AppHeader from './AppHeader.svelte';
	import { ui } from '$lib/client/ui.svelte';
	import { deviceId, liveStreak, loadRun, saveRun, type RoundResult, type RunRecord } from '$lib/client/state';
	import type { PublicPrompt } from '$lib/game/types';
	import type { GuessResult } from '../../routes/api/guess/+server';
	import { ROUND_MS, WRONG_PENALTY_MS, UNLIMITED_FUEL_MS } from '$lib/config';
	import { MISS_EMOJI, formatFt, formatShare } from '$lib/game/scoring';
	import { flightNumber } from '$lib/game/daily';

	let {
		mode,
		prompts,
		runKey,
		fresh = false,
		subtitle,
		back,
		ondone
	}: {
		mode: EngineMode;
		prompts: PublicPrompt[];
		/** localStorage key for resumable runs (flight, pack). Unlimited runs are not persisted. */
		runKey?: string;
		/** Ignore a finished saved run and fly again (packs). */
		fresh?: boolean;
		subtitle: string;
		back: string;
		ondone: (run: RunRecord) => void;
	} = $props();

	// The engine is keyed per run by its parent, so props are read once on purpose.
	// svelte-ignore state_referenced_locally
	const unlimited = mode.kind === 'unlimited';
	const FEEDBACK_MS = 1100;

	let ready = $state(false);
	// svelte-ignore state_referenced_locally
	let run: RunRecord = $state({ key: runKey ?? 'unlimited', results: [], done: false, deadline: null });
	// svelte-ignore state_referenced_locally
	let order: PublicPrompt[] = $state(unlimited ? [] : prompts);
	let now = $state(Date.now());
	let guess = $state('');
	let pending = $state(false);
	let shake = $state(0);
	let feedback:
		| null
		| { type: 'hit'; name: string; ft: number; p: number; label: string; tone: string }
		| { type: 'miss'; text: string }
		| { type: 'wrong'; text: string } = $state(null);
	/** Unlimited only: fuel is a shared deadline; `frozen` holds the remaining fuel during feedback. */
	let frozen: number | null = $state(null);
	let streak = $state(0);
	let input: HTMLInputElement | undefined = $state();
	let advanceTimer: ReturnType<typeof setTimeout> | undefined;

	const idx = $derived(run.results.length);
	/** Round on screen. Trails `idx` while the result banner for the round just locked is showing. */
	let shown = $state(0);
	const current = $derived(unlimited ? order[shown % Math.max(order.length, 1)] : order[shown]);
	const total = $derived(run.results.reduce((t, r) => t + r.ft, 0));
	const budget = unlimited ? UNLIMITED_FUEL_MS : ROUND_MS;
	const remaining = $derived(
		frozen !== null ? frozen : run.deadline === null ? budget : Math.max(0, run.deadline - now)
	);
	const frac = $derived(Math.min(1, remaining / budget));
	const hits = $derived(run.results.filter((r) => r.answer));
	const mach = $derived(
		hits.length ? Math.max(0.1, (1 - hits.reduce((t, r) => t + r.ms, 0) / hits.length / ROUND_MS) * 3.2) : 0
	);
	const kindLabel = $derived((current?.kind ?? 'answer').replace(/-/g, ' '));

	function persist() {
		if (runKey) saveRun($state.snapshot(run));
	}

	onMount(() => {
		ui.immersive = true;
		if (unlimited) {
			order = [...prompts].sort(() => Math.random() - 0.5);
		} else if (runKey) {
			const saved = loadRun(runKey);
			if (saved?.done && !fresh) return ondone(saved);
			if (saved && !saved.done) run = saved;
		}
		streak = liveStreak(flightNumber());
		ready = true;
		startRound();

		let raf = 0;
		const loop = () => {
			now = Date.now();
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(advanceTimer);
			ui.immersive = false;
		};
	});

	function startRound() {
		if (run.done) return;
		if (!unlimited && idx >= order.length) return complete();
		if (unlimited) {
			if (run.deadline === null) run.deadline = Date.now() + (frozen ?? UNLIMITED_FUEL_MS);
			frozen = null;
		} else if (run.deadline === null) {
			run.deadline = Date.now() + ROUND_MS;
		}
		shown = idx;
		guess = '';
		feedback = null;
		persist();
		tick().then(() => input?.focus({ preventScroll: true }));
	}

	function complete() {
		run.done = true;
		run.deadline = null;
		persist();
		ondone($state.snapshot(run));
	}

	/** Lock a result, show feedback, then move on. */
	function lockIn(result: RoundResult, refuelMs = 0) {
		if (unlimited) frozen = Math.max(0, (run.deadline ?? Date.now()) - Date.now()) + refuelMs;
		run.results.push(result);
		run.deadline = null;
		persist();
		advanceTimer = setTimeout(() => {
			if (unlimited && frozen !== null && frozen <= 0) return complete();
			startRound();
		}, FEEDBACK_MS);
	}

	function missRound(text: string) {
		if (!current) return;
		const used = budget - remaining;
		feedback = { type: 'miss', text };
		lockIn({ idx: shown, text: current.text, kind: current.kind, answer: null, ft: 0, p: null, label: null, tone: null, emoji: MISS_EMOJI, ms: used });
	}

	// Out of time / out of fuel.
	$effect(() => {
		if (!ready || run.done || feedback?.type === 'hit' || feedback?.type === 'miss' || run.deadline === null) return;
		if (remaining <= 0 && !pending) {
			if (unlimited) {
				frozen = 0;
				run.deadline = null;
				feedback = { type: 'miss', text: 'OUT OF FUEL' };
				advanceTimer = setTimeout(complete, FEEDBACK_MS);
			} else missRound('STALLED · NO CONTACT');
		}
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		const value = guess.trim();
		if (!value || pending || !current || run.deadline === null || remaining <= 0) return;
		pending = true;
		const used = budget - remaining;
		const body =
			mode.kind === 'flight'
				? { mode: 'flight', flight: mode.flight, idx: shown, guess: value, did: deviceId() }
				: mode.kind === 'pack'
					? { mode: 'pack', pack: mode.pack, promptId: current.id, guess: value, did: deviceId() }
					: { mode: 'unlimited', promptId: current.id, guess: value, did: deviceId() };
		let res: GuessResult;
		try {
			const r = await fetch('/api/guess', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(body)
			});
			if (!r.ok) throw new Error(String(r.status));
			res = await r.json();
		} catch {
			pending = false;
			feedback = { type: 'wrong', text: 'RADIO FAILURE · TRY AGAIN' };
			return;
		}
		pending = false;
		if (run.deadline === null) return; // round ended while we waited
		if (res.hit) {
			guess = '';
			feedback = { type: 'hit', name: res.name, ft: res.ft, p: res.p, label: res.label, tone: res.tone };
			lockIn(
				{ idx: shown, text: current.text, kind: current.kind, answer: res.name, ft: res.ft, p: res.p, label: res.label, tone: res.tone, emoji: res.emoji, ms: used },
				unlimited ? res.ft : 0
			);
		} else {
			run.deadline -= WRONG_PENALTY_MS;
			persist();
			feedback = { type: 'wrong', text: `NOT ON RADAR · −${WRONG_PENALTY_MS / 1000}S` };
			shake++;
			input?.select();
		}
	}

	function eject() {
		if (!current || run.deadline === null || pending) return;
		if (unlimited) {
			run.deadline -= WRONG_PENALTY_MS;
			feedback = { type: 'miss', text: `EJECTED · −${WRONG_PENALTY_MS / 1000}S` };
			lockIn({ idx: shown, text: current.text, kind: current.kind, answer: null, ft: 0, p: null, label: null, tone: null, emoji: MISS_EMOJI, ms: 0 });
		} else missRound('EJECTED · 0 FT');
	}

	const toneText: Record<string, string> = {
		apex: 'text-tertiary-fixed',
		rare: 'text-tertiary-fixed-dim',
		mid: 'text-primary-fixed',
		common: 'text-secondary'
	};
	const warn = $derived(ready && remaining < 5000 && run.deadline !== null);
	const tape = $derived(Math.round(total / 1000) * 1000);
</script>

<AppHeader {subtitle} {back} status={run.done ? 'LANDED' : 'ENGAGED'}>
	{#snippet right()}
		<div class="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary" aria-hidden="true">
			<Icon name="person" class="text-[20px]" />
		</div>
	{/snippet}
</AppHeader>

<main class="screen-stack mx-auto w-full max-w-lg select-none pb-6">
	<!-- Sky / horizon -->
	<div class="relative flex h-40 w-full items-center justify-center overflow-hidden bg-surface-container-lowest">
		<div class="absolute inset-0 opacity-25 [background-image:radial-gradient(#00f0ff_1px,transparent_1px)] [background-size:16px_16px]"></div>
		<div class="absolute top-1/2 flex h-[2px] w-full -translate-y-1/2 items-center justify-between bg-primary/20 px-4 pr-24">
			<span class="font-label-sm text-label-sm tracking-widest text-primary/60">[ -10° ]</span>
			<span class="font-label-sm text-label-sm tracking-widest text-primary/60">[ +10° ]</span>
		</div>
		<div class="pointer-events-none absolute inset-0" aria-hidden="true">
			<div class="absolute left-6 top-6 h-4 w-16 animate-drift rounded-sm bg-primary/10"></div>
			<div class="absolute right-28 top-20 h-6 w-28 animate-drift rounded-sm bg-primary/10 [animation-delay:-3s]"></div>
			<div class="absolute bottom-6 left-1/4 h-5 w-20 animate-drift rounded-sm bg-primary/15 [animation-delay:-6s]"></div>
		</div>
		<div class="relative z-10 -ml-20 flex flex-col items-center">
			<div class="relative flex h-20 w-20 items-center justify-center rounded-full bg-surface-container-high/40">
				<div class="absolute inset-0 animate-spin rounded-full bg-gradient-to-tr from-primary-container/25 via-transparent to-transparent [animation-duration:4s]"></div>
				<Icon name="flight" class="text-[32px] text-primary-container glow-cyan" />
			</div>
			<div class="mt-1 flex items-center gap-1.5 rounded bg-surface-container-high/90 px-2 py-0.5">
				<span class="h-1.5 w-1.5 rounded-full {warn ? 'bg-error' : 'bg-tertiary-fixed-dim'} animate-pulse"></span>
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider {warn ? 'text-error' : 'text-tertiary-fixed-dim'}">
					{warn ? 'STALL WARNING' : feedback?.type === 'hit' ? 'CLIMBING' : 'ASCENT LOCKED'}
				</span>
			</div>
		</div>
		<!-- Altimeter tape -->
		<div class="absolute bottom-0 right-0 top-0 flex w-20 flex-col justify-between bg-surface-container-high/85 px-1.5 py-2 text-right" aria-label="Altitude {formatFt(total)} feet">
			<div class="font-label-sm text-label-sm font-bold text-secondary">FL-{String(Math.round(total / 100)).padStart(3, '0')}</div>
			<div class="flex flex-col items-end gap-1.5">
				{#each [tape + 6000, tape + 3000] as v (v)}
					<div class="flex items-center gap-1 opacity-60">
						<span class="tabular font-label-sm text-label-sm text-on-surface-variant">{Math.round(v / 1000)}K</span>
						<div class="h-px w-3 bg-outline"></div>
					</div>
				{/each}
				<div class="flex items-center gap-1">
					<span class="tabular font-label-sm text-label-sm font-bold text-primary">{formatFt(total)}</span>
					<div class="h-[2px] w-5 bg-primary-container shadow-[0_0_6px_#00f0ff]"></div>
				</div>
				{#each [tape - 3000].filter((v) => v > 0) as v (v)}
					<div class="flex items-center gap-1 opacity-60">
						<span class="tabular font-label-sm text-label-sm text-on-surface-variant">{Math.round(v / 1000)}K</span>
						<div class="h-px w-2 bg-outline"></div>
					</div>
				{/each}
			</div>
			<div class="font-label-sm text-label-sm font-bold tracking-tighter text-tertiary">
				{unlimited ? `${hits.length} CLEARED` : `${hits.length}/${order.length} LOCKED`}
			</div>
		</div>
	</div>

	<!-- Sortie + timer -->
	<div class="flex w-full items-center justify-between bg-surface-container-high px-4 py-2 shadow-md">
		<div class="flex items-center gap-2">
			<div class="h-2.5 w-2.5 rotate-45 bg-primary-container shadow-[0_0_6px_#00f0ff]"></div>
			<span class="tabular font-label-md text-label-md font-bold uppercase tracking-widest text-on-surface">
				{#if unlimited}PROMPT {String(shown + 1).padStart(2, '0')}{:else}SORTIE {String(Math.min(shown + 1, order.length)).padStart(2, '0')} / {String(order.length).padStart(2, '0')}{/if}
			</span>
		</div>
		<div class="flex items-center gap-2 rounded bg-surface-container-lowest px-2.5 py-1" role="timer" aria-label="{Math.ceil(remaining / 1000)} seconds left">
			<Icon name={unlimited ? 'local_gas_station' : 'timer'} class="text-[16px] {warn ? 'text-error' : 'text-secondary-container'}" />
			<span class="tabular w-[4.5ch] text-right font-label-lg text-label-lg font-bold tracking-wider {warn ? 'text-error' : 'text-secondary-container'}">
				{(remaining / 1000).toFixed(1)}s
			</span>
		</div>
	</div>
	<div class="h-1.5 w-full overflow-hidden bg-surface-container-lowest">
		<div
			class="h-full w-full origin-left {warn ? 'bg-error shadow-[0_0_8px_#93000a]' : 'bg-secondary-container shadow-[0_0_8px_#fdaf00]'}"
			style="transform: scaleX({frac})"
		></div>
	</div>

	<div class="flex flex-col gap-3 px-3 pt-3">
		<!-- Prompt -->
		<section class="relative min-h-[148px] overflow-hidden rounded-lg bg-surface-container p-3.5 shadow-lg" aria-live="polite">
			<div class="mb-2 flex items-center justify-between">
				<span class="rounded bg-surface-container-highest px-2 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
					[ FLIGHT_QUERY // {String(shown + 1).padStart(2, '0')} ]
				</span>
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary-fixed-dim">TARGET: {kindLabel}</span>
			</div>
			<h1 class="font-headline-md text-headline-md font-bold uppercase leading-tight tracking-wide text-primary drop-shadow-[0_0_10px_rgba(219,252,255,0.35)]">
				{ready && current ? current.text : 'Acquiring target…'}
			</h1>
			<div class="mt-2.5 flex items-center gap-2 rounded bg-surface-container-low p-2">
				<Icon name="rocket_launch" class="text-[18px] text-tertiary-fixed-dim" />
				<p class="font-body-sm text-body-sm leading-tight text-on-surface-variant">
					Rare answers hit <span class="font-bold text-tertiary-fixed-dim">supersonic climb</span>. Obvious ones stall in high drag.
				</p>
			</div>

			{#if feedback?.type === 'hit'}
				<div class="absolute inset-0 flex animate-rise flex-col justify-center gap-1 bg-surface-container-high p-3.5">
					<span class="font-label-sm text-label-sm font-bold uppercase tracking-widest {toneText[feedback.tone]}">✓ TARGET LOCKED · {feedback.label}</span>
					<span class="font-headline-md text-headline-md font-bold uppercase text-primary">{feedback.name}</span>
					<span class="tabular font-headline-sm text-headline-sm font-bold {toneText[feedback.tone]}">
						+{formatFt(feedback.ft)} FT <span class="font-label-md text-label-md text-on-surface-variant">· {formatShare(feedback.p)} OF PILOTS</span>
					</span>
				</div>
			{:else if feedback?.type === 'miss'}
				<div class="absolute inset-0 flex animate-rise flex-col justify-center gap-1 bg-surface-container-high p-3.5">
					<span class="font-label-sm text-label-sm font-bold uppercase tracking-widest text-error">⚠ {feedback.text}</span>
					<span class="font-headline-md text-headline-md font-bold uppercase text-on-surface-variant">{unlimited ? 'Next target inbound' : 'Holding pattern'}</span>
				</div>
			{/if}
		</section>

		<!-- Input bay -->
		<form class="flex w-full flex-col gap-2.5 rounded-lg bg-surface-container-high p-3 shadow-md" onsubmit={submit}>
			<div class="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
				<label for="answer">FMC ENTRY // {kindLabel.toUpperCase()}</label>
				<span class="tabular font-bold {feedback?.type === 'wrong' ? 'text-error' : 'text-primary'}">
					{feedback?.type === 'wrong' ? feedback.text : `${guess.length} / 40`}
				</span>
			</div>
			{#key shake}
				<div class="relative flex w-full items-center rounded bg-surface-container-lowest px-3 py-2.5 {shake ? 'animate-shake' : ''}">
					<Icon name="chevron_right" class="mr-2 text-[20px] text-primary-container" />
					<input
						bind:this={input}
						bind:value={guess}
						id="answer"
						name="answer"
						type="text"
						maxlength="40"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						enterkeyhint="send"
						placeholder="ENTER {kindLabel.toUpperCase()}…"
						oninput={() => feedback?.type === 'wrong' && (feedback = null)}
						class="w-full bg-transparent font-body-lg text-body-lg uppercase tracking-wider text-primary caret-primary-container placeholder:text-on-surface-variant/50 focus:outline-none"
					/>
					{#if pending}
						<span class="ml-1 flex-shrink-0 font-label-sm text-label-sm text-secondary animate-pulse">TX…</span>
					{/if}
				</div>
			{/key}
			<div class="mt-1 flex items-center gap-2">
				<button
					type="submit"
					disabled={!ready || !!feedback && feedback.type !== 'wrong'}
					class="flex flex-1 items-center justify-center gap-2 rounded bg-primary-container px-4 py-3 font-headline-sm text-headline-sm font-bold uppercase text-on-primary-container shadow-[0_0_12px_rgba(0,240,255,0.5)] transition-transform active:scale-[0.98] disabled:opacity-60"
				>
					<Icon name="send" class="text-[20px]" />
					<span>Submit climb</span>
				</button>
				<button
					type="button"
					onclick={eject}
					disabled={!ready || !!feedback && feedback.type !== 'wrong'}
					title={unlimited ? 'Skip this prompt (costs fuel)' : 'Skip this prompt for 0 ft'}
					class="flex flex-shrink-0 flex-col items-center justify-center rounded bg-surface-container px-3 py-2.5 font-label-md text-label-md font-bold text-error shadow transition-transform active:scale-95 disabled:opacity-60"
				>
					<Icon name="eject" class="text-[18px]" />
					<span class="mt-0.5 text-[9px] leading-none tracking-tight">{unlimited ? `-${WRONG_PENALTY_MS / 1000}S` : 'EJECT'}</span>
				</button>
			</div>
		</form>

		<!-- Flight log -->
		<section class="flex w-full flex-col gap-2 rounded-lg bg-surface-container-lowest p-3 shadow-inner">
			<div class="flex items-center justify-between">
				<h2 class="font-label-sm text-label-sm font-bold uppercase tracking-widest text-on-surface-variant">Flight log // locked answers</h2>
				<span class="tabular font-label-sm text-label-sm font-bold text-tertiary-fixed-dim">{formatFt(total)} FT</span>
			</div>
			{#if run.results.length}
				<ul class="flex flex-wrap gap-1.5 pt-1">
					{#each run.results.slice(-8) as r (r.idx)}
						<li class="flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1.5">
							<span class="h-1.5 w-1.5 rounded-full {r.answer ? (r.tone === 'apex' || r.tone === 'rare' ? 'bg-tertiary-fixed-dim' : r.tone === 'mid' ? 'bg-primary-container' : 'bg-secondary-container') : 'bg-error'}"></span>
							<span class="font-body-sm text-body-sm font-bold uppercase {r.answer ? 'text-primary' : 'text-on-surface-variant'}">{r.answer ?? 'NO CONTACT'}</span>
							{#if r.answer}
								<span class="tabular font-label-sm text-label-sm font-bold text-tertiary">+{formatFt(r.ft)}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="font-body-sm text-body-sm text-on-surface-variant">No contacts yet. Your locked answers appear here.</p>
			{/if}
		</section>

		<!-- Instruments -->
		<div class="grid w-full grid-cols-3 gap-2">
			<div class="flex flex-col items-center justify-center rounded bg-surface-container p-2 text-center">
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">Mach</span>
				<span class="tabular mt-0.5 font-headline-sm text-headline-sm font-bold text-primary">{hits.length ? `M ${mach.toFixed(2)}` : 'M —'}</span>
			</div>
			<div class="flex flex-col items-center justify-center rounded bg-surface-container p-2 text-center">
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">{unlimited ? 'Fuel' : 'Stall margin'}</span>
				<span class="tabular mt-0.5 font-headline-sm text-headline-sm font-bold {warn ? 'text-error' : 'text-tertiary-fixed-dim'}">+{Math.ceil(remaining / 1000)} S</span>
			</div>
			<div class="flex flex-col items-center justify-center rounded bg-surface-container p-2 text-center">
				<span class="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">{mode.kind === 'flight' ? 'Streak' : 'Cleared'}</span>
				<span class="tabular mt-0.5 font-headline-sm text-headline-sm font-bold text-secondary-fixed-dim">
					{mode.kind === 'flight' ? `${streak} ${streak === 1 ? 'DAY' : 'DAYS'}` : hits.length}
				</span>
			</div>
		</div>
	</div>
</main>
