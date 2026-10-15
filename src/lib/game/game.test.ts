import { describe, expect, it } from 'vitest';
import { buildIndex, editDistance, matchAnswer, normalize, type Answer } from './match';
import { altitudeFor, blendedShare, rarityFor, tierFor, tierProgress } from './scoring';
import { DAY_MS, LAUNCH_MS, flightNumber, flightStart, msUntilNextFlight } from './daily';

const jets: Answer[] = [
	{ id: 'b737', name: 'Boeing 737', aliases: ['737 max'], p: 0.4 },
	{ id: 'b777', name: 'Boeing 777', aliases: ['triple seven'], p: 0.2 },
	{ id: 'a320', name: 'Airbus A320', aliases: ['a320neo'], p: 0.25 },
	{ id: 'a380', name: 'Airbus A380', p: 0.1 },
	{ id: 'e190', name: 'Embraer E190', aliases: ['e-jet 190'], p: 0.03 },
	{ id: 'crj', name: 'Bombardier CRJ', aliases: ['canadair regional jet'], p: 0.02 }
];
const idx = buildIndex(jets);

describe('normalize', () => {
	it('folds case, accents, punctuation and a leading "the"', () => {
		expect(normalize('  The Boeing 737-800 ')).toBe('boeing737800');
		expect(normalize('Zürich')).toBe('zurich');
		expect(normalize('A-320 neo!')).toBe('a320neo');
	});
});

describe('matchAnswer', () => {
	it('matches names, aliases and ids', () => {
		expect(matchAnswer(idx, 'boeing 737')).toBe('b737');
		expect(matchAnswer(idx, 'Triple Seven')).toBe('b777');
		expect(matchAnswer(idx, 'A320NEO')).toBe('a320');
	});
	it('accepts the bare model and Boeing "b" form without the maker', () => {
		expect(matchAnswer(idx, '737')).toBe('b737');
		expect(matchAnswer(idx, 'B737')).toBe('b737');
		expect(matchAnswer(idx, 'a380')).toBe('a380');
		expect(matchAnswer(idx, 'E190')).toBe('e190');
	});
	it('strips a maker typed in front of an alias', () => {
		expect(matchAnswer(idx, 'Boeing triple seven')).toBe('b777');
		expect(matchAnswer(idx, 'Airbus A320neo')).toBe('a320');
		expect(matchAnswer(idx, '380')).toBe('a380');
	});
	it('tolerates one typo on longer inputs', () => {
		expect(matchAnswer(idx, 'tripel seven')).toBe('b777');
		expect(matchAnswer(idx, 'canadair regonal jet')).toBe('crj');
	});
	it('never fuzzes model numbers', () => {
		expect(matchAnswer(idx, 'A390')).toBe(null);
		expect(matchAnswer(idx, 'Boeing 747')).toBe(null);
		expect(matchAnswer(idx, '7377')).toBe(null);
	});
	it('rejects short typos, empty and unknown input', () => {
		expect(matchAnswer(idx, '')).toBe(null);
		expect(matchAnswer(idx, '!!!')).toBe(null);
		expect(matchAnswer(idx, 'concorde')).toBe(null);
	});
	it('refuses an ambiguous fuzzy match', () => {
		const amb = buildIndex([
			{ id: 'x', name: 'falcon', p: 0.5 },
			{ id: 'y', name: 'falcor', p: 0.5 }
		]);
		expect(matchAnswer(amb, 'falcop')).toBe(null);
		expect(matchAnswer(amb, 'falcon')).toBe('x');
	});
});

describe('editDistance', () => {
	it('counts transpositions as one edit', () => {
		expect(editDistance('spitfire', 'sptifire')).toBe(1);
		expect(editDistance('spitfire', 'spitfire')).toBe(0);
		expect(editDistance('spitfire', 'spitfiers', 1)).toBe(2);
	});
});

describe('scoring', () => {
	it('maps share to altitude on a log scale', () => {
		expect(altitudeFor(0.64)).toBe(1551);
		expect(altitudeFor(0.08)).toBe(8775);
		expect(altitudeFor(0.01)).toBe(16000);
	});
	it('clamps to 500–20,000 ft', () => {
		expect(altitudeFor(1)).toBe(500);
		expect(altitudeFor(0.000001)).toBe(20000);
	});
	it('uses the baseline at zero plays and pure live share from 200 plays', () => {
		expect(blendedShare(0, 0, 0.3)).toBeCloseTo(0.3);
		expect(blendedShare(50, 100, 0.1)).toBeCloseTo(0.5 * 0.1 + 0.5 * 0.5);
		expect(blendedShare(10, 400, 0.9)).toBeCloseTo(0.025);
	});
	it('labels rarity', () => {
		expect(rarityFor(0.01).label).toBe('ONE IN AN AVILLION');
		expect(rarityFor(0.5).emoji).toBe('⬜');
		expect(rarityFor(0.2).emoji).toBe('🟨');
	});
});

describe('tiers', () => {
	it('climbs the ladder at the configured thresholds', () => {
		expect(tierFor(0).name).toBe('Student Pilot');
		expect(tierFor(14_999).name).toBe('Student Pilot');
		expect(tierFor(15_000).name).toBe('First Officer');
		expect(tierFor(68_240).name).toBe('SR-71');
		expect(tierFor(140_000).name).toBe('Astronaut');
		expect(tierProgress(140_000)).toBe(1);
		expect(tierProgress(22_500)).toBeCloseTo(0.5);
	});
});

describe('daily rollover', () => {
	it('starts at flight #1 on launch day and rolls at 00:00 UTC', () => {
		expect(flightNumber(LAUNCH_MS)).toBe(1);
		expect(flightNumber(LAUNCH_MS + DAY_MS - 1)).toBe(1);
		expect(flightNumber(LAUNCH_MS + DAY_MS)).toBe(2);
		expect(flightNumber(LAUNCH_MS + 83 * DAY_MS + 5)).toBe(84);
	});
	it('never goes below #1 before launch', () => {
		expect(flightNumber(LAUNCH_MS - 5 * DAY_MS)).toBe(1);
	});
	it('counts down to the next midnight', () => {
		expect(msUntilNextFlight(flightStart(3) + 1000)).toBe(DAY_MS - 1000);
	});
});
