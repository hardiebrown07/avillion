# AVILLION

The daily aviation word game. Seven prompts a day, the same for every pilot. Any valid answer counts, but **rarer answers climb higher**.

**Play it:** [avillion.vercel.app](https://avillion.vercel.app)

![AVILLION on a phone: the daily flight home screen, a prompt in play, and the flight debrief](docs/screenshots/avillion.jpg)

Built with SvelteKit (Svelte 5) and Tailwind, deployed on Vercel, with Postgres (Neon) for the shared rarity stats. Mobile Lighthouse: 97+ performance and 100 accessibility, with 43 KB of initial JavaScript. Playwright end-to-end tests play a full flight on a phone viewport.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

No database is needed locally: without `DATABASE_URL` the app uses an in-memory store (stats reset on restart).

| Command | What it does |
| --- | --- |
| `npm run build` | Compiles the prompt bank, then builds the app |
| `npm test` | Unit tests: answer matching, scoring, daily rollover, tiers |
| `npm run test:e2e` | Playwright: plays a full daily flight on a phone viewport |
| `npm run check` | Type-check |
| `npm run content` | Recompile `content/raw/*.json` → `src/lib/server/bank.json` |

## Deploy (Vercel)

1. vercel.com → **Add New → Project** → import this repo → **Deploy**. Every push gets a preview URL, and merging to `main` updates production.
2. In the project, open **Storage → Create Database → Neon** and connect it to the project. This sets `DATABASE_URL`. The tables (`av_locks`, `av_finishes`) are created automatically on first use.
3. Optional: add a custom domain and update `SITE_URL` in `src/lib/config.ts`.

## How the game works

- **Daily flight**: 7 prompts, 25 s each. A wrong guess costs 2 s, and the first valid answer locks in. Days roll over at 00:00 UTC. Flight #1 is `LAUNCH_DATE` in `src/lib/config.ts`.
- **Scoring**: `p` is the share of today's pilots who gave the same answer. Altitude = `clamp(-log10(p) × 8000, 500, 20000)` ft. Until a prompt has 200 plays, `p` blends live counts with the seeded estimate in the bank, so early pilots still get fair scores. Under 2% earns **ONE IN AN AVILLION**.
- **Matching** (server only; answer lists never reach the browser): case, accents, spacing and punctuation are ignored, and maker prefixes are optional ("737", "B737" and "Boeing 737-800" all match). One typo is forgiven on inputs of 5+ characters, but model numbers must match exactly.
- **Archive**: replay any past flight. Archive plays never change that day's stats.
- **Unlimited Climb**: 45 s of fuel, and each answer refuels by 1 s per 1,000 ft it earns. The pool is a reserved set of prompts plus every daily that has already flown.
- **Airspace packs**: themed sets, free to fly any time.
- **Identity**: an anonymous device ID (localStorage + cookie). Streaks and history live on the device.

## Adding or editing prompts

Prompts live in `content/raw/<domain>.json`. The format and rules are in [`content/SPEC.md`](content/SPEC.md).

```bash
node content/validate.mjs content/raw/*.json   # must report 0 errors
npm run content                                # rebuild the bank + schedule
```

The schedule is deterministic. Each daily flight takes one prompt from each of seven slots, ordered easiest first:

| Slot | Domains |
| --- | --- |
| Aircraft types | `airliners` |
| Airlines | `airlines`, `airline-ops` (cabin classes, crew, terminals) |
| Airports | `airports` |
| Routes | `routes` |
| Crashes & incidents | `incidents` |
| Military & supersonic | `military`, `supersonic` (spread evenly) |
| History & industry | `history`, `industry` (spread evenly) |

5 prompts per slot are held back for Unlimited (which also draws on every daily that has already flown). Slots are configured in `scripts/build-content.mjs`. Retired sets (e.g. cockpit, ATC and weather) live in `content/unused/` and are not compiled. **Adding prompts to a domain reshuffles its slot's future days**, so append new content after launch rather than editing past flights. When the schedule runs out it repeats from the start, so keep adding content.

Prompts with a `review` note were flagged by the authoring pass as worth a human fact-check.

## Performance

- Initial JS ≈ 43 KB gzip / 39 KB brotli on the home page (Svelte + SvelteKit runtime ≈ 31 KB of that).
- CSS is purged and inlined into the HTML, so no render-blocking requests.
- Fonts are self-hosted, subset woff2, with only the hero face preloaded.
- Icons come from a single cached SVG sprite (`static/icons.svg`, ~5 KB gz) instead of the Material Symbols font.
- Timers run on `requestAnimationFrame` against wall-clock deadlines (a reload can't refill the clock). Animations use transform/opacity only, and `prefers-reduced-motion` is respected.
- Pages are CDN-cached until the next rollover. Each guess is one small POST.

Lighthouse reports are in `lighthouse/`.

## Scripts

- `scripts/build-content.mjs`: compiles prompts and the schedule (`--fixtures` uses the tiny dev set in `content/fixtures/`).
- `scripts/build-icons.mjs`: regenerates the icon sprite when you use a new icon.
- `scripts/build-og.mjs`: re-renders the 1200×630 link preview `static/og.png`.
