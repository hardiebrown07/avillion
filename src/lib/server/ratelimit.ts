/** Best-effort per-instance sliding window. Stops scripted brute-forcing of answers, not a hard quota. */
const WINDOW_MS = 10_000;
const MAX_HITS = 25;
const hits = new Map<string, number[]>();

export function allow(key: string, now = Date.now()): boolean {
	const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
	if (recent.length >= MAX_HITS) {
		hits.set(key, recent);
		return false;
	}
	recent.push(now);
	hits.set(key, recent);
	if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW_MS) hits.delete(k);
	return true;
}
