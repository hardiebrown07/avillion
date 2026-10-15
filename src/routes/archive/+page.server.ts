import type { PageServerLoad } from './$types';
import { flightNumber } from '$lib/game/daily';
import { untilRollover } from '$lib/server/cache';

export const load: PageServerLoad = ({ setHeaders }) => {
	setHeaders(untilRollover());
	return { today: flightNumber() };
};
