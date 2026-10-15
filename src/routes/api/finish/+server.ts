import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { flightPromptIds, getPrompt } from '$lib/server/bank';
import { getStore } from '$lib/server/store';
import { flightNumber } from '$lib/game/daily';
import { blendedShare } from '$lib/game/scoring';

export type FinishResult = {
	total: number;
	percentile: number;
	players: number;
	/** Per prompt: the most common answers so far (revealed only after a run). */
	top: { name: string; p: number }[][];
};

export const POST: RequestHandler = async ({ request }) => {
	const body = (await request.json().catch(() => null)) as { flight: number; did: string; total: number } | null;
	const today = flightNumber();
	if (!body || !Number.isInteger(body.flight) || body.flight < 1 || body.flight > today) error(400, 'bad request');
	if (typeof body.did !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(body.did)) error(400, 'bad request');

	const store = getStore();
	const ranked =
		body.flight === today
			? await store.finish(body.flight, body.did)
			: { total: Math.max(0, Math.min(140_000, Number(body.total) || 0)), ...(await store.rank(body.flight, Number(body.total) || 0)) };

	// Percentile includes the player themself, so a lone finisher is at the 100th.
	const players = Math.max(ranked.players, 1);
	const percentile = Math.round(((ranked.below + 1) / players) * 1000) / 10;

	const counts = await store.flightCounts(body.flight);
	const top = flightPromptIds(body.flight).map((id, idx) => {
		const c = counts[idx] ?? { total: 0, by: {} };
		return (getPrompt(id)?.answers ?? [])
			.map((a) => ({ name: a.name, p: blendedShare(c.by[a.id] ?? 0, c.total, a.p) }))
			.sort((a, b) => b.p - a.p)
			.slice(0, 3);
	});

	const result: FinishResult = { total: ranked.total, percentile: Math.min(100, percentile), players, top };
	return json(result, { headers: { 'cache-control': 'no-store' } });
};
