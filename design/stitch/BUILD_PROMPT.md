# AVILLION — Build Prompt

Build **AVILLION**: a daily aviation word game in the style of krillion.io, playable from a public, shareable URL. Mobile-first, works on desktop.

## Inputs
- **Designs:** `design/stitch/01-home-daily.html`, `02-active-sortie.html`, `03-debrief.html`, `04-archive-unlimited-packs.html`. Treat these as the visual source of truth: layout, colours, type scale, spacing, retro CRT/HUD style. Copy the design tokens exactly from their Tailwind config. Every number in them is placeholder data.
- **Nav reference:** `design/stitch/00-krillion-menu-reference.md`.
- **Repo:** `hardiebrown07/avillion`. Commit the design files into it first.
- **Stack/hosting:** SvelteKit on **Vercel**, connected to the GitHub repo so every push and PR auto-deploys with a preview URL. Database: Postgres from Neon, added through Vercel's Storage/Marketplace tab, with no separate account. Keep the data layer behind a small adapter so the app can move to Cloudflare later. **Domain:** `[none yet / domain]`.
- **Launch date (Flight #1):** `[YYYY-MM-DD]`.

## Core game (v1)
1. **Daily Flight:** the same 7 prompts for every player each day, resetting at 00:00 UTC. Flight # = days since launch + 1.
2. **Each prompt:** a category such as "Name a twin-engine commercial jetliner". The player has a 25 s timer. A wrong or unknown guess costs 2 s and keeps the round going. The first valid answer locks that prompt. Running out of time scores 0 ft. Eject (skip) also scores 0 ft.
3. **Scoring by rarity:** `p` = the share of today's players who gave the same canonical answer to that prompt.
   - `alt = clamp(round(-log10(p) * 8000), 500, 20000)` ft. So p=64% scores about 1.5k ft, p=8% about 8.8k ft and p=1% about 16k ft.
   - p < 2% earns the **"ONE IN AN AVILLION"** badge.
   - **Cold start:** until a prompt has 200 or more plays, blend live counts with a seeded `baseline_p` for each answer.
4. **Total altitude** = the sum of the 7 prompts. **Tier ladder** (kept in config): Student Pilot <15k, First Officer <30k, Captain <45k, Commander <60k, SR-71 <80k, Astronaut ≥80k.
5. **Answer matching (server-side; the answer lists never ship to the client):**
   - Normalise case, punctuation, spacing and manufacturer prefixes, so "boeing 737", "737" and "B737" all count as the same answer.
   - Match against each answer's alias list, then allow a fuzzy match (edit distance ≤1 when the input is 5+ characters).
   - Store only canonical answer IDs, never free text.
6. **Debrief:** total altitude, tier, percentile against today's players, an ascent chart drawn as inline SVG, a per-prompt list (answer, ft, "top x%", rarity label), a countdown to the next flight and a share button.
7. **Share:** copy text plus a native share sheet. Format: `AVILLION #N ✈️ 68,240 ft — SR-71 tier` + one emoji per prompt (🟩 rare / 🟨 mid / ⬜ common / ⬛ miss) + URL. The answers themselves are never included, so nothing is spoiled.
8. **Archive:** play any past flight. Archive plays don't change that day's rarity stats.
9. **Unlimited Climb:** random prompts from the bank. A shared 45 s fuel tank that drains only while a prompt is active. Correct answers refuel by (alt/1000) s. The run ends at 0 fuel. Keep a personal best.
10. **Airspace Packs:** themed sets of 8–12 prompts (WWII Warbirds, Airlines & IATA codes, Experimental & Supersonic). All free in v1, with no points-to-unlock.
11. **Identity:** anonymous device ID (cookie + localStorage). One counted daily play per device. Rate-limit the guess endpoint. Local stats: streak, best, history.
12. **Pages/routes:** `/` home, `/play`, `/flight/:n` (debrief and share target, with OG meta), `/archive`, `/unlimited`, `/packs`, `/packs/:id`, `/faq`. Bottom tab bar: Daily · Climb · Archive · Airspace.

## Design fixes to apply
- Screen 04 renders both tabs at once: hide the inactive one.
- Screen 03's header says "Active Sortie": change it to "Debrief".
- Decorative telemetry must mean something. MACH = average answer speed, STALL MARGIN = seconds left, STREAK = daily streak. Remove "ALTITUDE MULTIPLIER".
- The pill strip on the play screen shows the answers you've locked in today. One answer per prompt.
- Hook up "How to Fly" modal copy that matches the real rules.
- Respect `prefers-reduced-motion`.

## Performance budget (hard requirements)
- Initial JS ≤ 50 KB gzipped. Lighthouse mobile ≥ 95 in every category. LCP < 1.5 s on throttled 4G. CLS < 0.05.
- **No Tailwind CDN:** compile Tailwind at build time with purging.
- **Fonts:** self-host Space Grotesk 600/700 and Space Mono 400/700 as subset woff2 with `font-display: swap`. Preload the fonts used above the fold.
- **Icons:** drop the Material Symbols font (several MB). Inline only the ~25 icons used as an SVG sprite.
- **Logo:** download it from googleusercontent into the repo and serve it as optimised SVG/WebP.
- **Animation:** transform and opacity only. The timer runs on `requestAnimationFrame` and is accurate to wall-clock time. The CRT overlay is a single CSS pseudo-element. Use `backdrop-blur` sparingly.
- Pre-render static pages. CDN-cache today's prompts (text only). Each guess is one small POST to a Vercel function in the same region as the database, p95 < 150 ms.

## Content
Generate a prompt bank of ≥60 daily flights × 7 prompts, plus the 3 packs. Each prompt carries canonical answers, aliases and `baseline_p`. Cover airliners, airlines, airports/IATA codes, military aircraft, manufacturers, engines, aviation history, cockpit and ATC terms, and aviation alphabet trivia. Mix the difficulty. Store the bank as versioned JSON/SQL seed and flag anything uncertain for my review.

## Deliverables
- Working app deployed to a public URL.
- Repo README covering how to run, deploy and add prompts.
- Unit tests for answer matching, scoring, daily rollover and tiers. One Playwright smoke test that plays a full daily flight on a mobile viewport.
- A Lighthouse report in the PR.
- Work on a branch and open a PR.

## Later (not v1)
Accounts and Friends leaderboards, sound, dynamic OG result images, merch link, black-box export, pack unlocks.
