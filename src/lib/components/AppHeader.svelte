<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import { ui } from '$lib/client/ui.svelte';

	let {
		subtitle,
		back,
		status,
		right
	}: {
		subtitle: string;
		/** Href for the back arrow (stack screens). */
		back?: string;
		/** Small status chip, e.g. ENGAGED. */
		status?: string;
		right?: Snippet;
	} = $props();
</script>

<header class="fixed inset-x-0 top-0 z-50 bg-surface/90 shadow-[0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-md pt-safe">
	<div class="mx-auto flex h-16 max-w-lg items-center justify-between gap-space-xs px-gutter-mobile">
		<div class="flex min-w-0 items-center gap-space-sm">
			{#if back}
				<a
					href={back}
					aria-label="Back"
					class="-ml-1 flex h-11 w-11 items-center justify-center text-primary-fixed-dim transition-transform hover:text-primary active:scale-95"
				>
					<Icon name="arrow_back" class="text-[24px]" />
				</a>
			{/if}
			<a href="/" class="flex min-w-0 items-center gap-space-sm">
				<Logo class="h-7 w-auto flex-shrink-0" />
				<span class="flex min-w-0 flex-col">
					<span class="flex items-center gap-1.5">
						<span class="truncate font-headline-sm text-headline-sm font-bold uppercase tracking-wider text-primary">AVILLION</span>
						{#if !back}
							<span class="rounded bg-surface-container-high px-1 py-0.5 font-label-sm text-label-sm uppercase tracking-widest text-primary-fixed-dim">SQK-7700</span>
						{/if}
					</span>
					<span class="truncate font-label-md text-label-md uppercase tracking-tight text-secondary">{subtitle}</span>
				</span>
			</a>
		</div>
		<div class="flex flex-shrink-0 items-center gap-1">
			{#if status}
				<span class="rounded bg-surface-container-high px-1.5 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-tertiary-fixed-dim">{status}</span>
			{/if}
			{#if right}{@render right()}{:else}
				<button
					type="button"
					aria-label="How to fly"
					class="flex h-11 w-11 items-center justify-center text-on-surface-variant transition-transform hover:text-primary active:scale-95"
					onclick={() => (ui.dialog = 'howto')}
				>
					<Icon name="help" class="text-[22px]" />
				</button>
				<button
					type="button"
					aria-label="Your stats"
					class="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary transition-transform active:scale-95"
					onclick={() => (ui.dialog = 'stats')}
				>
					<Icon name="person" class="text-[20px]" />
				</button>
			{/if}
		</div>
	</div>
</header>
