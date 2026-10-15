<script lang="ts">
	import '../app.css';
	import TabBar from '$lib/components/TabBar.svelte';
	import { ui } from '$lib/client/ui.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<title>AVILLION · the daily aviation word game</title>
	<meta name="description" content="Seven aviation prompts a day. Rarer answers climb higher. Can you reach the stratosphere?" />
</svelte:head>

{@render children()}

{#if !ui.immersive}<TabBar />{/if}
{#if ui.dialog}
	<!-- Loaded on first open: keeps the dialogs (and logbook code) out of every page's initial JS. -->
	{#await import('$lib/components/Dialogs.svelte') then { default: Dialogs }}<Dialogs />{/await}
{/if}
