// Compiles content/raw/*.json into:
//   src/lib/server/bank.json   – prompts + answers + daily schedule (server only)
//   src/lib/packs.json         – pack names/blurbs/counts (safe for the client)
// The schedule is deterministic (seeded), so rebuilding never reshuffles past flights unless
// the raw content changes.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RAW = process.argv.includes('--fixtures') ? 'content/fixtures' : 'content/raw';
const DAILY_DOMAINS = ['airliners', 'airlines', 'airports', 'military', 'industry', 'history', 'flightdeck'];
const PACKS = [
	{ id: 'warbirds', domain: 'pack-warbirds', name: 'WWII Warbirds', blurb: 'Spitfires, Mustangs, Zeros and the engines that powered them.' },
	{ id: 'airlines-iata', domain: 'pack-airlines-iata', name: 'Airlines & IATA', blurb: 'Three-letter codes, hub carriers and the airlines behind them.' },
	{ id: 'supersonic', domain: 'pack-supersonic', name: 'Experimental & Supersonic', blurb: 'Mach 3 spy planes, X-planes and the race past the sound barrier.' }
];
/** Prompts per daily domain held back for Unlimited Climb (never appear as a daily). */
const RESERVE_PER_DOMAIN = RAW === 'content/raw' ? 10 : 0;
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
const addPrompt = (p) => {
	if (prompts[p.id]) throw new Error(`duplicate prompt id ${p.id}`);
	prompts[p.id] = {
		text: p.text,
		kind: p.kind,
		difficulty: p.difficulty,
		answers: p.answers.map((a) => ({ id: a.id, name: a.name, aliases: a.aliases ?? [], p: a.p }))
	};
};

// Daily schedule: one prompt per domain per day (seven domains → seven prompts), easiest first.
const queues = new Map();
const reserve = [];
for (const d of DAILY_DOMAINS) {
	const list = byDomain.get(d);
	if (!list?.length) {
		console.warn(`! no content for daily domain "${d}"`);
		continue;
	}
	list.forEach(addPrompt);
	const shuffled = shuffle(list.map((p) => p.id), `v1:${d}`);
	const keep = Math.max(0, shuffled.length - RESERVE_PER_DOMAIN);
	queues.set(d, shuffled.slice(0, keep));
	reserve.push(...shuffled.slice(keep));
}

const schedule = [];
for (let day = 0; ; day++) {
	const order = shuffle([...queues.keys()], `day:${day}`);
	const picks = [];
	for (const d of order) if (queues.get(d).length) picks.push(queues.get(d).shift());
	// A short domain ran out: top up from whichever domains still have the most left.
	while (picks.length < PER_FLIGHT) {
		const [d] = [...queues.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
		if (!d || !queues.get(d).length) break;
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
