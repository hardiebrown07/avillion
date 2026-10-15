import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { flightNumber } from '$lib/game/daily';
import { flightPrompts } from '$lib/server/bank';
import { longLived } from '$lib/server/cache';

export const load: PageServerLoad = ({ params, setHeaders }) => {
	const n = Number(params.n);
	const today = flightNumber();
	if (n === today) redirect(307, '/play');
	if (!Number.isInteger(n) || n < 1 || n > today) error(404, 'That flight has not departed yet.');
	setHeaders(longLived);
	return { flight: n, prompts: flightPrompts(n) };
};
