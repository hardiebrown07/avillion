<script lang="ts">
	import { page } from '$app/state';
	import Icon from './Icon.svelte';

	const tabs = [
		{ href: '/', icon: 'flight_takeoff', label: 'Daily', match: (p: string) => p === '/' || p.startsWith('/play') || p.startsWith('/flight') },
		{ href: '/unlimited', icon: 'altitude', label: 'Climb', match: (p: string) => p.startsWith('/unlimited') },
		{ href: '/archive', icon: 'history_edu', label: 'Archive', match: (p: string) => p.startsWith('/archive') },
		{ href: '/packs', icon: 'hub', label: 'Airspace', match: (p: string) => p.startsWith('/packs') }
	];
</script>

<nav
	aria-label="Main"
	class="fixed inset-x-0 bottom-0 z-50 bg-surface/95 shadow-[0_-4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md pb-safe"
>
	<div class="mx-auto flex h-16 max-w-lg items-center justify-around px-space-xs">
		{#each tabs as tab (tab.href)}
			{@const active = tab.match(page.url.pathname)}
			<a
				href={tab.href}
				aria-current={active ? 'page' : undefined}
				class="flex h-12 min-w-[64px] flex-col items-center justify-center transition-colors {active
					? 'text-primary-container glow-cyan'
					: 'text-on-surface-variant hover:text-primary'}"
			>
				<Icon name={tab.icon} class="text-[22px]" />
				<span class="mt-0.5 font-label-sm text-label-sm uppercase tracking-wider">{tab.label}</span>
			</a>
		{/each}
	</div>
</nav>
