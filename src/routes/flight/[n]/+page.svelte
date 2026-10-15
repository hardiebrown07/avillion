<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import Debrief from '$lib/components/Debrief.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { loadRun, runKey, type RunRecord } from '$lib/client/state';

	let { data } = $props();

	let run: RunRecord | null = $state(null);
	let checked = $state(false);

	onMount(() => {
		const saved = loadRun(runKey.flight(data.n));
		run = saved?.done ? saved : null;
		checked = true;
	});

	const shareUrl = $derived(`${page.url.origin}/flight/${data.n}`);
	const isToday = $derived(data.n === data.today);
</script>

<svelte:head>
	<title>AVILLION #{data.n} · Flight debrief</title>
	<meta property="og:type" content="website" />
	<meta property="og:title" content="AVILLION #{data.n} · Can you fly higher?" />
	<meta property="og:description" content="Seven aviation prompts. Rarer answers climb higher. Reach the stratosphere." />
	<meta property="og:url" content={shareUrl} />
	<meta property="og:image" content="{page.url.origin}/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<AppHeader subtitle="Debrief · #{data.n}" back="/" />

<main class="screen mx-auto w-full max-w-lg">
	{#if run}
		<Debrief bind:run heading="TAC-DEBRIEF #{data.n}" flight={data.n} shareTitle="AVILLION #{data.n}" {shareUrl}>
			{#snippet actions()}
				<a href="/unlimited" class="flex h-12 items-center justify-center gap-2 rounded-lg bg-surface-container-high font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-primary transition-colors hover:bg-surface-bright">
					<Icon name="keyboard_double_arrow_up" class="text-[20px]" /> Keep climbing · Unlimited
				</a>
			{/snippet}
		</Debrief>
	{:else}
		<section class="flex flex-col items-center gap-space-md px-margin-mobile pt-space-xl text-center" class:invisible={!checked}>
			<span class="rounded bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary-fixed-dim">
				Flight #{data.n} · {data.date}
			</span>
			<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold uppercase text-primary">Can you fly higher?</h1>
			<p class="max-w-xs font-body-md text-body-md text-on-surface-variant">
				Seven aviation prompts, the same for every pilot. Name something nobody else thought of and climb into the stratosphere.
			</p>
			<a
				href={isToday ? '/play' : `/archive/${data.n}`}
				class="flex h-14 w-full max-w-sm items-center justify-center gap-2 bg-primary-container font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-on-primary-container shadow-[0_0_12px_rgba(0,240,255,0.5)] transition-transform active:scale-[0.98]"
			>
				<Icon name="flight_takeoff" class="text-[22px]" /> {isToday ? 'Begin ascent' : `Fly archive #${data.n}`}
			</a>
			{#if !isToday}
				<a href="/play" class="font-label-md text-label-md uppercase tracking-wider text-secondary underline underline-offset-4">Or fly today's flight #{data.today}</a>
			{/if}
		</section>
	{/if}
</main>
