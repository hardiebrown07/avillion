/** Shared UI state: which dialog is open, and whether a run is in progress (hides the tab bar). */
export const ui = $state<{ dialog: null | 'howto' | 'stats'; immersive: boolean }>({
	dialog: null,
	immersive: false
});
