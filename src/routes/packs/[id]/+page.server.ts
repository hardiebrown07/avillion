import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import packs from '$lib/packs.json';
import { packPrompts } from '$lib/server/bank';
import { longLived } from '$lib/server/cache';

export const load: PageServerLoad = ({ params, setHeaders }) => {
	const pack = packs.find((p) => p.id === params.id);
	const prompts = packPrompts(params.id);
	if (!pack || !prompts?.length) error(404, 'Unknown airspace.');
	setHeaders(longLived);
	return { pack, prompts };
};
