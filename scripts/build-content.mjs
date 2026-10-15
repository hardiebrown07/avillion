// Compiles content/raw/*.json into:
//   src/lib/server/bank.json   – prompts + answers + daily schedule (server only)
//   src/lib/packs.json         – pack names/blurbs/counts (safe for the client)
// The schedule is deterministic (seeded), so rebuilding never reshuffles past flights unless
// the raw content changes.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RAW = process.argv.includes('--fixtures') ? 'content/fixtures' : 'content/raw';
/**
 * The seven daily slots. Each flight takes one prompt per slot; a slot with several domains spreads
 * them evenly over the days (so military and supersonic alternate, etc.).
 */
const DAILY_SLOTS = [
	['airliners'],
	['airlines', 'airline-ops'],
	['airports'],
	['routes'],
	['incidents'],
	['military', 'supersonic'],
	['history', 'industry']
];
const PACKS = [
	{ id: 'warbirds', domain: 'pack-warbirds', name: 'WWII Warbirds', blurb: 'Spitfires, Mustangs, Zeros and the engines that powered them.' },
	{ id: 'airlines-iata', domain: 'pack-airlines-iata', name: 'Airlines & IATA', blurb: 'Three-letter codes, hub carriers and the airlines behind them.' },
	{ id: 'supersonic', domain: 'pack-supersonic', name: 'Experimental & Supersonic', blurb: 'Mach 3 spy planes, X-planes and the race past the sound barrier.' }
];
/** Prompts per daily slot held back for Unlimited Climb (never appear as a daily). */
const RESERVE_PER_SLOT = RAW === 'content/raw' ? 5 : 0;
const PER_FLIGHT = 7;

function mulberry32(seed) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const seedOf = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
function shuffle(arr, seed) {
	const rand = mulberry32(seedOf(seed));
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

const files = existsSync(RAW) ? readdirSync(RAW).filter((f) => f.endsWith('.json')) : [];
const byDomain = new Map();
for (const f of files) {
	const data = JSON.parse(readFileSync(join(RAW, f), 'utf8'));
	byDomain.set(data.domain, data.prompts);
}

const prompts = {};
const seenText = new Map();
const addPrompt = (p) => {
	if (prompts[p.id]) throw new Error(`duplicate prompt id ${p.id}`);
	const key = p.text.toLowerCase().replace(/[^a-z0-9]/g, '');
	if (seenText.has(key)) throw new Error(`"${p.text}" is asked by both ${seenText.get(key)} and ${p.id}`);
	seenText.set(key, p.id);
	prompts[p.id] = {
		text: p.text,
		kind: p.kind,
		difficulty: p.difficulty,
		answers: p.answers.map((a) => ({ id: a.id, name: a.name, aliases: a.aliases ?? [], p: a.p }))
	};
};

// Daily schedule: one prompt per slot per day (seven slots → seven prompts), easiest first.
const queues = new Map();
const reserve = [];
DAILY_SLOTS.forEach((domains, slot) => {
	// Each domain is shuffled, then the domains are spread evenly through the slot's queue.
	const spread = [];
	for (const d of domains) {
		const list = byDomain.get(d);
		if (!list?.length) {
			console.warn(`! no content for daily domain "${d}"`);
			continue;
		}
		list.forEach(addPrompt);
		shuffle(list.map((p) => p.id), `v1:${d}`).forEach((id, i, all) => spread.push({ id, at: (i + 0.5) / all.length }));
	}
	if (!spread.length) return;
	const queue = spread.sort((a, b) => a.at - b.at).map((x) => x.id);
	const keep = Math.max(0, queue.length - RESERVE_PER_SLOT);
	queues.set(slot, queue.slice(0, keep));
	reserve.push(...queue.slice(keep));
});

const schedule = [];
for (let day = 0; ; day++) {
	const picks = [];
	for (const q of queues.values()) if (q.length) picks.push(q.shift());
	// A short slot ran out: top up from whichever slots still have the most left.
	while (picks.length < PER_FLIGHT) {
		const [d] = [...queues.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
		if (d === undefined || !queues.get(d).length) break;
		picks.push(queues.get(d).shift());
	}
	if (picks.length < PER_FLIGHT) break;
	picks.sort((a, b) => prompts[a].difficulty - prompts[b].difficulty);
	schedule.push(picks);
}

const packs = [];
for (const pack of PACKS) {
	const list = byDomain.get(pack.domain) ?? [];
	if (!list.length) console.warn(`! no content for pack "${pack.id}"`);
	list.forEach(addPrompt);
	packs.push({ ...pack, promptIds: list.map((p) => p.id) });
}

const used = new Set([...DAILY_SLOTS.flat(), ...PACKS.map((p) => p.domain)]);
for (const d of byDomain.keys()) if (!used.has(d)) console.warn(`! domain "${d}" is not in any daily slot or pack; skipped`);

if (schedule.length === 0) throw new Error('Not enough content to build a single flight.');

writeFileSync(
	'src/lib/server/bank.json',
	JSON.stringify({ version: 1, prompts, schedule, reserve, packs: packs.map(({ id, promptIds }) => ({ id, promptIds })) })
);
writeFileSync(
	'src/lib/packs.json',
	JSON.stringify(packs.map(({ id, name, blurb, promptIds }) => ({ id, name, blurb, count: promptIds.length })), null, '\t') + '\n'
);

const answers = Object.values(prompts).reduce((n, p) => n + p.answers.length, 0);
console.log(
	`content: ${Object.keys(prompts).length} prompts, ${answers} answers, ${schedule.length} daily flights, ` +
		`${reserve.length} unlimited reserve, packs ${packs.map((p) => `${p.id}:${p.promptIds.length}`).join(' ')}`
);
