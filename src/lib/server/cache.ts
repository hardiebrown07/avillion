import { msUntilNextFlight } from '$lib/game/daily';

/** CDN-cache until the next 00:00 UTC rollover (browsers always revalidate). */
export const untilRollover = () => ({
	'cache-control': `public, max-age=0, s-maxage=${Math.max(1, Math.floor(msUntilNextFlight() / 1000))}`
});

/** Content that never changes for a given URL (past flights, packs). */
export const longLived = { 'cache-control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800' };
