/**
 * Answer matching. Server-only in practice (answer lists never ship to the client), but kept free of
 * server imports so it can be unit-tested directly.
 */

export type Answer = { id: string; name: string; aliases?: string[]; p: number };

/** Lowercase, strip accents, drop a leading "the", keep only a–z/0–9. */
export function normalize(input: string): string {
	return input
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.trim()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '');
}

/** Maker names people often omit ("Boeing 737" → "737"). Only stripped when a model number remains. */
const MAKERS = [
	'mcdonnelldouglas',
	'lockheedmartin',
	'northropgrumman',
	'britishaerospace',
	'airbushelicopters',
	'dehavillandcanada',
	'dehavilland',
	'bombardier',
	'embraer',
	'boeing',
	'airbus',
	'lockheed',
	'northrop',
	'grumman',
	'dassault',
	'tupolev',
	'ilyushin',
	'antonov',
	'sukhoi',
	'mikoyan',
	'cessna',
	'piper',
	'beechcraft',
	'gulfstream',
	'sikorsky',
	'fokker',
	'comac',
	'yakovlev',
	'saab',
	'bell',
	'atr',
	'bae'
];

/**
 * Keys with the maker removed. Index-side (`needDigit`) only derives keys that keep a model number, so a
 * bare word like "commercial" never becomes an answer; input-side strips any leading maker.
 */
function makerVariants(key: string, needDigit = true): string[] {
	for (const m of MAKERS) {
		if (key.startsWith(m) && key.length > m.length + 1) {
			const rest = key.slice(m.length);
			if (needDigit && !/\d/.test(rest)) return [];
			const out = [rest];
			if (m === 'boeing' && /^\d/.test(rest)) out.push('b' + rest);
			if (m === 'airbus' && /^a\d/.test(rest)) out.push(rest.slice(1));
			return out;
		}
	}
	return [];
}

export type AnswerIndex = { exact: Map<string, string>; keys: string[] };

export function buildIndex(answers: Answer[]): AnswerIndex {
	const exact = new Map<string, string>();
	const derived = new Map<string, string | null>();
	for (const a of answers) {
		for (const raw of [a.name, a.id, ...(a.aliases ?? [])]) {
			const k = normalize(raw);
			if (!k) continue;
			exact.set(k, a.id);
			for (const v of makerVariants(k)) {
				// A derived key shared by two answers is ambiguous: drop it.
				derived.set(v, derived.has(v) && derived.get(v) !== a.id ? null : a.id);
			}
		}
	}
	for (const [k, id] of derived) if (id && !exact.has(k)) exact.set(k, id);
	return { exact, keys: [...exact.keys()] };
}

/** Optimal string alignment distance, bailing out once it exceeds `max`. */
export function editDistance(a: string, b: string, max = 1): number {
	if (Math.abs(a.length - b.length) > max) return max + 1;
	const prev2: number[] = new Array(b.length + 1);
	let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const cur: number[] = [i];
		let rowMin = i;
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
			cur[j] = v;
			if (v < rowMin) rowMin = v;
		}
		if (rowMin > max) return max + 1;
		for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
		prev = cur;
	}
	return prev[b.length];
}

const digits = (s: string) => s.replace(/\D/g, '');

/** Returns the matched answer id, or null. */
export function matchAnswer(index: AnswerIndex, input: string): string | null {
	const key = normalize(input);
	if (!key) return null;
	const hit = index.exact.get(key);
	if (hit) return hit;
	for (const v of makerVariants(key, false)) {
		const h = index.exact.get(v);
		if (h) return h;
	}
	// Typo tolerance: one edit, only for longer inputs, and model numbers must match exactly
	// (so "A390" never becomes "A380").
	if (key.length < 5) return null;
	const d = digits(key);
	let found: string | null = null;
	for (const k of index.keys) {
		if (digits(k) !== d || editDistance(key, k) > 1) continue;
		const id = index.exact.get(k)!;
		if (found && found !== id) return null; // ambiguous
		found = id;
	}
	return found;
}
