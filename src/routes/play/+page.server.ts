import type { PageServerLoad } from './$types';
import { flightNumber } from '$lib/game/daily';
import { flightPrompts } from '$lib/server/bank';
import { untilRollover } from '$lib/server/cache';

export const load: PageServerLoad = ({ setHeaders }) => {
	const flight = flightNumber();
	setHeaders(untilRollover());
	return { flight, prompts: flightPrompts(flight) };
};
