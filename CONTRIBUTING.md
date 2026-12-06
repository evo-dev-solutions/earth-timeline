# Contributing to EarthTimeline

Thanks for helping. Please keep the project small, readable and dependency-free at runtime.

## Before you open a pull request

1. Run `npm ci` then `npm run check`. It runs typecheck, lint, unit tests, build and browser tests.
2. Run `npm run format` so Prettier is satisfied (its version is pinned to 3.8.1).
3. Keep text in both languages: every key in `src/strings.ts` must exist in `en` and `fr` (a unit test checks this).

## Adding an event

- Add one row to `ROWS` in `src/events.ts`: id, year (negative for BCE, never 0), `approx`, latitude, longitude, theme, then place, title and a one-sentence description in English and French.
- Set `approx: true` when historians give a range or an estimate, and use the main site's coordinates.
- Prefer events that broaden the coverage of regions and themes. Cite a source in the pull request description.

## Style

- TypeScript strict mode, no `any`, no `eval`.
- Pure functions for the maths (`geo.ts`, `timeline.ts`) with a unit test for each behaviour.
- New visual elements need a keyboard path, an accessible name and a reduced-motion check.
