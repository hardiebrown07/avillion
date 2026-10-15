<script lang="ts">
	import AppHeader from '$lib/components/AppHeader.svelte';
	import { PROMPTS_PER_FLIGHT, ROUND_MS, WRONG_PENALTY_MS, UNLIMITED_FUEL_MS, COLD_START_PLAYS, TIERS } from '$lib/config';
	import { formatFt } from '$lib/game/scoring';

	const faqs: [string, string][] = [
		['What is AVILLION?', `A daily aviation word game. Every day at 00:00 UTC, every pilot gets the same ${PROMPTS_PER_FLIGHT} prompts, like "Name a twin-engine jetliner". Any correct answer counts, but rarer answers climb higher.`],
		['How is altitude scored?', `Each answer earns altitude based on how many other pilots gave the same answer to that prompt today: from 500 ft for the answer everyone says to 20,000 ft for one almost nobody does. Your flight's ceiling is the total of all ${PROMPTS_PER_FLIGHT}.`],
		['What does "one in an avillion" mean?', 'You found an answer fewer than 2% of pilots gave. Bragging rights.'],
		['How long do I get?', `${ROUND_MS / 1000} seconds per prompt. A wrong or unrecognised guess costs ${WRONG_PENALTY_MS / 1000} seconds; your first valid answer locks in. Ejecting skips the prompt for 0 ft.`],
		['Do typos count?', 'Small ones, yes. Case, spaces and punctuation are ignored, makers are optional ("737" works for "Boeing 737") and a single-letter slip is forgiven on longer answers. Model numbers must be exact.'],
		['Why was my right answer rejected?', 'Our answer lists are big but not perfect. If you are sure it is valid, tell us and we will add it.'],
		['Early in the day the scores look different?', `Until a prompt has ${COLD_START_PLAYS} plays, rarity blends live answers with our own estimate, so the first pilots still get fair scores.`],
		['What are the ranks?', TIERS.map((t, i) => `${t.name} ${i ? `from ${formatFt(t.min)} ft` : ''}`.trim()).join(' · ')],
		['What is Unlimited Climb?', `One ${UNLIMITED_FUEL_MS / 1000}-second tank of fuel and endless prompts. Each answer refuels you by a second per 1,000 ft it earns. Fly until you run dry.`],
		['Can I play old flights?', 'Yes: the Archive holds every past flight. Archive plays never change that day\'s rarity stats.'],
		['Do I need an account?', 'No. Your streaks and history live on this device. We store an anonymous device ID with each answer so every pilot counts once per prompt.']
	];
</script>

<svelte:head><title>FAQ · AVILLION</title></svelte:head>

<AppHeader subtitle="Flight manual · FAQ" />

<main class="screen mx-auto flex w-full max-w-lg flex-col gap-space-sm px-margin-mobile pt-space-md">
	<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold uppercase text-primary">Flight manual</h1>
	{#each faqs as [q, a], i (q)}
		<details class="group rounded bg-surface-container p-space-sm open:bg-surface-container-high" open={i === 0}>
			<summary class="flex cursor-pointer list-none items-center justify-between gap-2 font-headline-sm text-headline-sm font-bold text-primary">
				{q}
				<span class="font-label-md text-label-md text-secondary transition-transform group-open:rotate-90">►</span>
			</summary>
			<p class="pt-space-xs font-body-md text-body-md text-on-surface-variant">{a}</p>
		</details>
	{/each}
</main>
