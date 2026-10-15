import { COLD_START_PLAYS, TIERS, type Tier } from '$lib/config';

export const MIN_FT = 500;
export const MAX_FT = 20_000;

/** Altitude gained for an answer given by share `p` (0–1] of players. Rarer → higher. */
export function altitudeFor(p: number): number {
	const safe = Math.min(1, Math.max(1e-6, p));
	return Math.min(MAX_FT, Math.max(MIN_FT, Math.round(-Math.log10(safe) * 8000)));
}

/**
 * Share of players who gave this answer. Until a prompt reaches COLD_START_PLAYS plays the live share
 * is blended with the seeded baseline, so early players still get sensible scores.
 */
export function blendedShare(count: number, total: number, baseline: number): number {
	const w = Math.max(0, 1 - total / COLD_START_PLAYS);
	const live = total > 0 ? count / total : 0;
	return Math.min(1, Math.max(1e-4, w * baseline + (1 - w) * live));
}

export type Rarity = { label: string; emoji: string; tone: 'apex' | 'rare' | 'mid' | 'common' };

export function rarityFor(p: number): Rarity {
	if (p < 0.02) return { label: 'ONE IN AN AVILLION', emoji: '🟩', tone: 'apex' };
	if (p < 0.05) return { label: 'SUPERSONIC', emoji: '🟩', tone: 'rare' };
	if (p < 0.12) return { label: 'HIGH CEILING', emoji: '🟩', tone: 'rare' };
	if (p < 0.35) return { label: 'CRUISING', emoji: '🟨', tone: 'mid' };
	return { label: 'POPULAR CHOICE', emoji: '⬜', tone: 'common' };
}

export const MISS_EMOJI = '⬛';

export function tierFor(total: number): Tier {
	let tier = TIERS[0];
	for (const t of TIERS) if (total >= t.min) tier = t;
	return tier;
}

/** Progress (0–1) through the current tier band, for the segmented bar. */
export function tierProgress(total: number): number {
	const i = TIERS.indexOf(tierFor(total));
	const next = TIERS[i + 1];
	if (!next) return 1;
	return (total - TIERS[i].min) / (next.min - TIERS[i].min);
}

export function formatFt(ft: number): string {
	return ft.toLocaleString('en-US');
}

export function formatShare(p: number): string {
	const pct = p * 100;
	return pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
}
