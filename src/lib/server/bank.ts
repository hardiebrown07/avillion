import bank from './bank.json';
import { buildIndex, matchAnswer, type Answer, type AnswerIndex } from '$lib/game/match';
import type { PublicPrompt } from '$lib/game/types';

type Prompt = { text: string; kind: string; difficulty: number; answers: Answer[] };
type Bank = {
	prompts: Record<string, Prompt>;
	schedule: string[][];
	reserve: string[];
	packs: { id: string; promptIds: string[] }[];
};

const data = bank as Bank;

const toPublic = (id: string): PublicPrompt => ({ id, text: data.prompts[id].text, kind: data.prompts[id].kind });

export function flightPromptIds(n: number): string[] {
	// After the schedule runs out it repeats from the start.
	return data.schedule[(n - 1) % data.schedule.length];
}

export function flightPrompts(n: number): PublicPrompt[] {
	return flightPromptIds(n).map(toPublic);
}

export function packPromptIds(id: string): string[] | null {
	return data.packs.find((p) => p.id === id)?.promptIds ?? null;
}

export function packPrompts(id: string): PublicPrompt[] | null {
	return packPromptIds(id)?.map(toPublic) ?? null;
}

/** Unlimited Climb draws from the reserve plus every daily that has already flown. */
export function unlimitedPoolIds(today: number): string[] {
	const past = new Set<string>(data.reserve);
	const flown = Math.min(today - 1, data.schedule.length);
	for (let n = 1; n <= flown; n++) for (const id of data.schedule[n - 1]) past.add(id);
	// Thin content (dev fixtures): fall back to the packs so the mode is never empty.
	if (past.size === 0) for (const p of data.packs) for (const id of p.promptIds) past.add(id);
	return [...past];
}

export function unlimitedPool(today: number): PublicPrompt[] {
	return unlimitedPoolIds(today).map(toPublic);
}

export function getPrompt(id: string): Prompt | undefined {
	return data.prompts[id];
}

const indexes = new Map<string, AnswerIndex>();

export function checkAnswer(promptId: string, guess: string): Answer | null {
	const prompt = data.prompts[promptId];
	if (!prompt) return null;
	let index = indexes.get(promptId);
	if (!index) indexes.set(promptId, (index = buildIndex(prompt.answers)));
	const id = matchAnswer(index, guess);
	return id ? (prompt.answers.find((a) => a.id === id) ?? null) : null;
}
