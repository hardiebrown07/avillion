import { env } from '$env/dynamic/private';
import { neon } from '@neondatabase/serverless';

export type Counts = { total: number; by: Record<string, number> };

export interface Store {
	/** Correct answers so far for one prompt of a flight. */
	counts(flight: number, idx: number): Promise<Counts>;
	/** Correct answers for every prompt of a flight, keyed by prompt index. */
	flightCounts(flight: number): Promise<Record<number, Counts>>;
	/** First lock per device per prompt wins; returns false if this device already locked it. */
	lock(flight: number, idx: number, did: string, answer: string, ft: number): Promise<boolean>;
	/** Record a finished flight (total derived from this device's locks) and rank it. */
	finish(flight: number, did: string): Promise<{ total: number; below: number; players: number }>;
	/** Rank a total against a flight's finishers without recording anything (archive plays). */
	rank(flight: number, total: number): Promise<{ below: number; players: number }>;
}

function memoryStore(): Store {
	const locks = new Map<string, { flight: number; idx: number; did: string; answer: string; ft: number }>();
	const finishes = new Map<string, { flight: number; total: number }>();
	const tally = (flight: number, idx?: number) => {
		const out: Record<number, Counts> = {};
		for (const l of locks.values()) {
			if (l.flight !== flight || (idx !== undefined && l.idx !== idx)) continue;
			const c = (out[l.idx] ??= { total: 0, by: {} });
			c.total++;
			c.by[l.answer] = (c.by[l.answer] ?? 0) + 1;
		}
		return out;
	};
	const rank = async (flight: number, total: number) => {
		let below = 0;
		let players = 0;
		for (const f of finishes.values()) {
			if (f.flight !== flight) continue;
			players++;
			if (f.total < total) below++;
		}
		return { below, players };
	};
	return {
		async counts(flight, idx) {
			return tally(flight, idx)[idx] ?? { total: 0, by: {} };
		},
		async flightCounts(flight) {
			return tally(flight);
		},
		async lock(flight, idx, did, answer, ft) {
			const k = `${flight}:${idx}:${did}`;
			if (locks.has(k)) return false;
			locks.set(k, { flight, idx, did, answer, ft });
			return true;
		},
		async finish(flight, did) {
			let total = 0;
			for (const l of locks.values()) if (l.flight === flight && l.did === did) total += l.ft;
			const k = `${flight}:${did}`;
			if (!finishes.has(k)) finishes.set(k, { flight, total });
			const r = await rank(flight, finishes.get(k)!.total);
			return { total: finishes.get(k)!.total, ...r };
		},
		rank
	};
}

function postgresStore(url: string): Store {
	const sql = neon(url);
	let ready: Promise<unknown> | null = null;
	const init = () =>
		(ready ??= Promise.all([
			sql`create table if not exists av_locks (
				flight int not null, idx smallint not null, did text not null,
				answer text not null, ft int not null, created_at timestamptz not null default now(),
				primary key (flight, idx, did))`,
			sql`create table if not exists av_finishes (
				flight int not null, did text not null, total int not null,
				created_at timestamptz not null default now(), primary key (flight, did))`
		]).catch((e) => {
			ready = null;
			throw e;
		}));
	const rank = async (flight: number, total: number) => {
		await init();
		const [r] = await sql`select count(*) filter (where total < ${total})::int as below, count(*)::int as players
			from av_finishes where flight = ${flight}`;
		return { below: r.below as number, players: r.players as number };
	};
	return {
		async counts(flight, idx) {
			await init();
			const rows = await sql`select answer, count(*)::int as n from av_locks
				where flight = ${flight} and idx = ${idx} group by answer`;
			const by: Record<string, number> = {};
			let total = 0;
			for (const r of rows) total += by[r.answer as string] = r.n as number;
			return { total, by };
		},
		async flightCounts(flight) {
			await init();
			const rows = await sql`select idx, answer, count(*)::int as n from av_locks
				where flight = ${flight} group by idx, answer`;
			const out: Record<number, Counts> = {};
			for (const r of rows) {
				const c = (out[r.idx as number] ??= { total: 0, by: {} });
				c.total += r.n as number;
				c.by[r.answer as string] = r.n as number;
			}
			return out;
		},
		async lock(flight, idx, did, answer, ft) {
			await init();
			const rows = await sql`insert into av_locks (flight, idx, did, answer, ft)
				values (${flight}, ${idx}, ${did}, ${answer}, ${ft}) on conflict do nothing returning 1`;
			return rows.length > 0;
		},
		async finish(flight, did) {
			await init();
			const [row] = await sql`insert into av_finishes (flight, did, total)
				select ${flight}, ${did}, coalesce(sum(ft), 0)::int from av_locks where flight = ${flight} and did = ${did}
				on conflict (flight, did) do update set total = av_finishes.total
				returning total`;
			const total = row.total as number;
			return { total, ...(await rank(flight, total)) };
		},
		rank
	};
}

let store: Store | null = null;

export function getStore(): Store {
	if (!store) {
		const url = env.DATABASE_URL || env.POSTGRES_URL;
		store = url ? postgresStore(url) : memoryStore();
	}
	return store;
}
