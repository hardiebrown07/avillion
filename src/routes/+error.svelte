<script lang="ts">
	import { page } from '$app/state';
	import AppHeader from '$lib/components/AppHeader.svelte';
</script>

<svelte:head><title>{page.status} · AVILLION</title></svelte:head>

<AppHeader subtitle="Off course" back="/" />

<main class="screen mx-auto flex w-full max-w-lg flex-col items-center gap-space-md px-margin-mobile pt-space-xl text-center">
	<span class="rounded bg-error-container px-2 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-widest text-on-error-container">
		Squawk 7700 · {page.status}
	</span>
	<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold uppercase text-primary">
		{page.status === 404 ? 'Lost on radar' : 'Turbulence'}
	</h1>
	<p class="max-w-xs font-body-md text-body-md text-on-surface-variant">{page.error?.message ?? 'Something went wrong.'}</p>
	<a href="/" class="flex h-12 w-full max-w-xs items-center justify-center bg-primary-container font-headline-sm text-headline-sm font-bold uppercase text-on-primary-container">
		Return to base
	</a>
</main>
