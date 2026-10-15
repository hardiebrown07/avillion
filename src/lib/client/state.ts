/** Browser-only persistence. Every access is guarded: storage can be missing (private mode, previews). */
import type { FinishResult } from '../../routes/api/finish/+server';

export type RoundResult = {
	idx: number;
	text: string;
	kind: string;
	answer: string | null;
	ft: number;
	p: number | null;
	label: string | null;
	tone: string | null;
	emoji: string;
	/** Time taken (ms) — drives the MACH readout. */
	ms: number;
};

export type RunRecord = {
	key: string;
	results: RoundResult[];
	done: boolean;
	/** Deadline (epoch ms) of the round in progress, so a reload can't refill the clock. */
	deadline: number | null;
	finish?: FinishResult;
};

export type Stats = { lastDaily: number; streak: number; bestStreak: number; played: number; best: number };

function read<T>(key: string): T | null {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
}

function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		/* storage full or blocked: the game still works for this session */
	}
}

let cachedDid: string | null = null;

export function deviceId(): string {
	if (cachedDid) return cachedDid;
	let id = read<string>('av:did');
	if (!id) {
		id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
		write('av:did', id);
	}
	try {
		document.cookie = `av_did=${id}; path=/; max-age=31536000; samesite=lax; secure`;
	} catch {
		/* ignore */
	}
	return (cachedDid = id);
}

export const runKey = {
	flight: (n: number) => `av:flight:${n}`,
	pack: (id: string) => `av:pack:${id}`
};

export const loadRun = (key: string) => read<RunRecord>(key);
export const saveRun = (run: RunRecord) => write(run.key, run);

export function loadStats(): Stats {
	return read<Stats>('av:stats') ?? { lastDaily: 0, streak: 0, bestStreak: 0, played: 0, best: 0 };
}

/** Call once when a daily flight completes. */
export function recordDaily(n: number, total: number): Stats {
	const s = loadStats();
	if (s.lastDaily === n) return s;
	s.streak = s.lastDaily === n - 1 ? s.streak + 1 : 1;
	s.bestStreak = Math.max(s.bestStreak, s.streak);
	s.lastDaily = n;
	s.played += 1;
	s.best = Math.max(s.best, total);
	write('av:stats', s);
	return s;
}

/** Streak still alive today? (played today or yesterday) */
export function liveStreak(today: number): number {
	const s = loadStats();
	return s.lastDaily >= today - 1 ? s.streak : 0;
}

export const loadUnlimitedBest = () => read<number>('av:unl:best') ?? 0;
export const saveUnlimitedBest = (v: number) => write('av:unl:best', v);

/** Summaries of completed flights for the archive list. */
export function flightSummary(n: number): { total: number; cleared: number; done: boolean } | null {
	const run = read<RunRecord>(runKey.flight(n));
	if (!run) return null;
	return {
		total: run.results.reduce((t, r) => t + r.ft, 0),
		cleared: run.results.filter((r) => r.answer).length,
		done: run.done
	};
}
