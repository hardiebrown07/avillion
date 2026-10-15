/** Flight #1 departs at 00:00 UTC on this date. */
export const LAUNCH_DATE = '2026-10-15';

export const PROMPTS_PER_FLIGHT = 7;
/** Time per daily/archive/pack prompt. */
export const ROUND_MS = 25_000;
/** Time lost for each wrong or unknown guess. */
export const WRONG_PENALTY_MS = 2_000;
/** Unlimited Climb starting fuel. */
export const UNLIMITED_FUEL_MS = 45_000;
/** Plays a prompt needs before rarity is purely live (blends with seeded baseline before that). */
export const COLD_START_PLAYS = 200;

export const SITE_URL = 'https://avillion.vercel.app';

export type Tier = { name: string; min: number; short: string };

/** Ascending by `min`. */
export const TIERS: Tier[] = [
	{ name: 'Student Pilot', short: 'STUDENT', min: 0 },
	{ name: 'First Officer', short: 'F/O', min: 15_000 },
	{ name: 'Captain', short: 'CAPTAIN', min: 30_000 },
	{ name: 'Commander', short: 'COMMANDER', min: 45_000 },
	{ name: 'SR-71', short: 'SR-71', min: 60_000 },
	{ name: 'Astronaut', short: 'ASTRONAUT', min: 80_000 }
];
