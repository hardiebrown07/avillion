<script lang="ts">
	import Icon from './Icon.svelte';

	let { active }: { active: 'logs' | 'climb' } = $props();

	const on = 'bg-primary-container text-on-primary-container shadow-sm';
	const off = 'text-on-surface-variant hover:text-primary';
</script>

<nav class="flex gap-1 rounded bg-surface-container-low p-1" aria-label="Archive modes">
	<a
		href="/archive"
		aria-current={active === 'logs' ? 'page' : undefined}
		class="flex flex-1 items-center justify-center gap-1.5 rounded px-space-sm py-space-xs whitespace-nowrap font-headline-sm text-[14px] uppercase tracking-wide transition-colors {active === 'logs' ? on : off}"
	>
		<Icon name="history" class="text-[18px]" /> Flight logs
	</a>
	<a
		href="/unlimited"
		aria-current={active === 'climb' ? 'page' : undefined}
		class="flex flex-1 items-center justify-center gap-1.5 rounded px-space-sm py-space-xs whitespace-nowrap font-headline-sm text-[14px] uppercase tracking-wide transition-colors {active === 'climb' ? on : off}"
	>
		<Icon name="rocket_launch" class="text-[18px]" /> Endless ceiling
	</a>
</nav>
