import type { PageServerLoad } from './$types';
import { flightNumber } from '$lib/game/daily';
import { untilRollover } from '$lib/server/cache';

export const load: PageServerLoad = ({ setHeaders }) => {
	// The page only changes at the daily rollover, so the CDN can hold it until then.
	setHeaders(untilRollover());
	return { flight: flightNumber() };
};
