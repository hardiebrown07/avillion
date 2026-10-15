import type { PageServerLoad } from './$types';
import { flightNumber } from '$lib/game/daily';
import { unlimitedPool } from '$lib/server/bank';
import { untilRollover } from '$lib/server/cache';

export const load: PageServerLoad = ({ setHeaders }) => {
	setHeaders(untilRollover());
	return { pool: unlimitedPool(flightNumber()) };
};
