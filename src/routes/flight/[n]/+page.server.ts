import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { flightDateLabel, flightNumber } from '$lib/game/daily';

export const load: PageServerLoad = ({ params, setHeaders }) => {
	const n = Number(params.n);
	const today = flightNumber();
	if (!Number.isInteger(n) || n < 1 || n > today) error(404, 'That flight has not departed yet.');
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=300' });
	return { n, today, date: flightDateLabel(n) };
};
