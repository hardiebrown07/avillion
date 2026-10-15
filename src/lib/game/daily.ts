import { LAUNCH_DATE } from '$lib/config';

export const DAY_MS = 86_400_000;
const [y, m, d] = LAUNCH_DATE.split('-').map(Number);
export const LAUNCH_MS = Date.UTC(y, m - 1, d);

/** Flight number for an instant. Flight #1 is the launch day; days roll over at 00:00 UTC. */
export function flightNumber(now = Date.now()): number {
	return Math.max(1, Math.floor((now - LAUNCH_MS) / DAY_MS) + 1);
}

/** 00:00 UTC on the day of flight `n`. */
export function flightStart(n: number): number {
	return LAUNCH_MS + (n - 1) * DAY_MS;
}

export function msUntilNextFlight(now = Date.now()): number {
	return flightStart(flightNumber(now) + 1) - now;
}

export function flightDateLabel(n: number): string {
	return new Date(flightStart(n))
		.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' })
		.toUpperCase();
}

export function formatCountdown(ms: number): string {
	const s = Math.max(0, Math.floor(ms / 1000));
	const pad = (v: number) => String(v).padStart(2, '0');
	return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
