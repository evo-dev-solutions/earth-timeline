# Security policy

## Scope

EarthTimeline is a static page. It makes no network requests after load, stores only the chosen language and the onboarding flag in `localStorage` (`earth-timeline:lang`, `earth-timeline:onboarded`), and runs no user code. The URL parameters `year` and `event` are parsed as a number and matched against known event ids; anything else is ignored.

## Measures in place

- All text, including the search query, is written with `textContent`; no HTML is built from user input or from the URL.
- `_headers` (also `netlify.toml`) sets a Content-Security-Policy that allows scripts and styles from the same origin only and forbids objects and framing.
- Dependencies are build-time only (TypeScript, esbuild, Playwright, ESLint). `npm audit --omit=dev` runs in CI.

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private vulnerability reporting on this repository, or contact the maintainers through the Evo Dev Solutions organisation page. We aim to acknowledge reports within five working days.
