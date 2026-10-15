# Prompt bank spec

AVILLION is a daily aviation word game (like krillion.io). Each prompt is a category ("Name a twin-engine commercial jetliner"). The player types ONE answer. Any valid answer is accepted; RARER answers (ones fewer players think of) score more altitude. So every prompt needs a COMPLETE list of valid answers, each with an estimated popularity.

## File format

One JSON file per domain: `content/raw/<domain>.json`

```json
{
  "domain": "airliners",
  "prompts": [
    {
      "id": "airliners-twin-jet",
      "text": "Name a twin-engine commercial jetliner",
      "kind": "aircraft",
      "difficulty": 1,
      "answers": [
        { "id": "a320", "name": "Airbus A320", "aliases": ["a320", "a320neo", "a320ceo", "a 320"], "p": 0.22 },
        { "id": "b737", "name": "Boeing 737", "aliases": ["737", "b737", "737 max", "737max", "seven three seven"], "p": 0.30 }
      ],
      "review": "optional: note anything you are unsure about"
    }
  ]
}
```

## Rules

- **id**: kebab-case, unique, prefixed with the domain (`airliners-...`). Answer ids: short, unique within the prompt.
- **text**: starts with "Name a/an ..." (or "Name any ..."). ≤ 60 characters. Unambiguous about what counts.
- **kind**: one lowercase noun for the input placeholder, e.g. aircraft, airline, airport, code, country, city, manufacturer, engine, person, term, letter-word, team.
- **difficulty**: 1 = most people can name several; 2 = enthusiast; 3 = expert.
- **answers**: a CLOSED, enumerable set. Pick prompts with roughly 8–80 valid answers and list ALL of them that a well-informed player could reasonably give. Missing a valid answer is the worst failure (a correct player gets rejected), so be thorough. Only include answers you are confident are correct; if unsure, leave it out and mention it in `review`.
- **name**: the canonical display name.
- **aliases**: other ways people type it: shorthand, codes, alternate or former names, nicknames, common sub-variants that should count as the same answer. You do NOT need case, spacing, hyphen, punctuation or accent variants: input is normalised (lowercased, accents stripped, everything except a–z/0–9 removed, a leading "the" dropped). So "Boeing 737-800" and "boeing737800" are identical. Include the bare model ("737") and Boeing "b" form ("b737") where natural. No alias may appear under two answers in the same prompt.
- **p**: estimated share of players (aviation-curious general public) who would give THIS answer first. The p values within a prompt should sum to about 1.0. Make it realistic and skewed: the obvious answer often 0.2–0.5, the long tail 0.001–0.01.
- Granularity: decide per prompt and say it in the text (e.g. "Name an Airbus airliner family" → A320neo is an alias of A320). Avoid prompts where valid answers overlap confusingly.
- No duplicates of the same question within your file. Vary the question types (not 20 "airlines of country X").
- Facts must be correct as of 2026. Defunct things are fine if the prompt allows them ("Name a defunct airline").

## Validate before finishing

Run: `node /home/user/avillion/content/validate.mjs /home/user/avillion/content/raw/<domain>.json`
Fix every error it reports.
