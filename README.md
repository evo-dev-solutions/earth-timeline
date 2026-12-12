# EarthTimeline

[![CI](https://github.com/evo-dev-solutions/earth-timeline/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/earth-timeline/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Zero runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen.svg)](package.json)

**EarthTimeline puts twelve thousand years of human history on a globe you can turn.** Move the year slider or press Play: events light up where they happened, from Göbekli Tepe to the fall of the Berlin Wall, and fade as time moves on. Everything runs in your browser, with no dependencies and no network requests.

> A curated selection of 48 events, not a complete history. Dates marked “c.” are estimates, and the coastlines are hand-drawn sketches for orientation, not a map.

Live demo: <https://evo-dev-solutions.github.io/earth-timeline/> (English by default; 11 more languages from the language menu or `?lang=`: fr, es, es-419, pt, it, de, sv, no, ar, ja, zh).

![EarthTimeline in English](docs/screenshots/desktop.png)

![EarthTimeline in French](docs/screenshots/desktop-fr.png)

## What you can do

- **Travel through time** with a slider from 10,000 BCE to today. Recent centuries get more room than the deep past.
- **Play** the timeline and watch events appear; the most recent glow brightest.
- **Turn the globe** by dragging or with the arrow keys; selecting an event rotates the globe to it.
- **Filter** by theme (cities, states, science, exploration, culture) and **search** in any of the 12 languages, accents optional.
- **Jump** from event to event and see the distance from the previous one.
- **Share** a view: the year and the selected event live in the URL (`?year=1492&event=columbus`).

## Quick start

```bash
npm install
npm run dev        # watch build into dist/
npm run build      # production build
npm test           # unit tests (node:test)
npm run test:e2e   # browser tests (Playwright; set CHROME_PATH to use a local Chrome)
npm run check      # typecheck, lint, unit tests, build, e2e
```

## Design

| Part       | File                                | Notes                                                                         |
| ---------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| Events     | `src/events.ts`                     | 48 bilingual events with year, place, coordinates, theme and an "approx" flag |
| Time scale | `src/timeline.ts`                   | piecewise slider scale, year formatting, filters, next/previous, fading       |
| Projection | `src/geo.ts`                        | orthographic projection, drag rotation, great-circle distance                 |
| Rendering  | `src/globe.ts`, `src/continents.ts` | canvas globe, graticule, coarse coastlines, markers and hit testing           |
| Interface  | `src/main.ts`, `src/i18n.ts`        | all text is set with `textContent`; state mirrored in the URL                 |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the projection maths and the test plan.

## Limits

- The event list is short and chosen for variety across continents and themes; it leaves out far more than it includes.
- Coastlines are deliberately coarse. There are no borders, because borders change with the period shown.
- Markers show one main site per event, even for events that spread across regions.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm run check` first. Security reports: see [SECURITY.md](SECURITY.md).

## Licence

MIT. See [LICENSE](LICENSE).

Open source by Evo Dev Solutions: Engineering the extraordinary.
