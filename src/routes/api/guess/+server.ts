import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkAnswer, flightPromptIds, packPromptIds, unlimitedPoolIds } from '$lib/server/bank';
import { getStore } from '$lib/server/store';
import { allow } from '$lib/server/ratelimit';
import { flightNumber } from '$lib/game/daily';
import { altitudeFor, blendedShare, rarityFor } from '$lib/game/scoring';
import { PROMPTS_PER_FLIGHT } from '$lib/config';

export type GuessBody =
	| { mode: 'flight'; flight: number; idx: number; guess: string; did: string }
	| { mode: 'pack'; pack: string; promptId: string; guess: string; did: string }
	| { mode: 'unlimited'; promptId: string; guess: string; did: string };

export type GuessResult =
	| { hit: false }
	| { hit: true; name: string; p: number; ft: number; label: string; tone: string; emoji: string };

const DID = /^[a-zA-Z0-9-]{8,64}$/;

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = (await request.json().catch(() => null)) as GuessBody | null;
	if (!body || typeof body.guess !== 'string' || body.guess.length > 48 || !DID.test(body.did ?? ''))
		error(400, 'bad request');
	if (!allow(`${body.did}|${getClientAddress()}`)) error(429, 'slow down');

	const today = flightNumber();
	let promptId: string | undefined;
	let p: number;

	if (body.mode === 'flight') {
		const { flight, idx } = body;
		if (!Number.isInteger(flight) || flight < 1 || flight > today) error(404, 'no such flight');
		if (!Number.isInteger(idx) || idx < 0 || idx >= PROMPTS_PER_FLIGHT) error(400, 'bad prompt');
		promptId = flightPromptIds(flight)[idx];
		const answer = checkAnswer(promptId, body.guess);
		if (!answer) return reply({ hit: false });

		const store = getStore();
		const c = await store.counts(flight, idx);
		// Score as if this player's answer is already counted, so an unseen answer is rare, not impossible.
		p = blendedShare((c.by[answer.id] ?? 0) + 1, c.total + 1, answer.p);
		const ft = altitudeFor(p);
		// Only today's flight feeds the rarity stats; archive plays are read-only.
		if (flight === today) await store.lock(flight, idx, body.did, answer.id, ft);
		return reply({ hit: true, name: answer.name, p, ft, ...rarityFor(p) });
	}

	if (body.mode === 'pack') {
		if (!packPromptIds(body.pack)?.includes(body.promptId)) error(404, 'no such prompt');
		promptId = body.promptId;
	} else if (body.mode === 'unlimited') {
		if (!unlimitedPoolIds(today).includes(body.promptId)) error(404, 'no such prompt');
		promptId = body.promptId;
	} else error(400, 'bad mode');

	const answer = checkAnswer(promptId, body.guess);
	if (!answer) return reply({ hit: false });
	p = Math.max(1e-4, answer.p);
	return reply({ hit: true, name: answer.name, p, ft: altitudeFor(p), ...rarityFor(p) });
};

function reply(r: GuessResult) {
	return json(r, { headers: { 'cache-control': 'no-store' } });
}
