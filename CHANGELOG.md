# Changelog

## [1.1.0] - 2026-12-13

### Added

- Ten more languages for the interface and all 48 events (es, es-419, pt, it, de, sv, no, ar, ja, zh), from a language menu or `?lang=`; Arabic reads right to left; years in each language's own form.

### Fixed

- Right-to-left pages no longer scroll sideways (the skip link sat off-screen to the left).

## 1.0.0

- First public release: an orthographic globe with drag and keyboard rotation, 48 curated events from 9500 BCE to 1994, and a time slider from 10,000 BCE to 2025.
- Playback, previous and next event, theme filters, accent-insensitive search in both languages, distance between events.
- Shareable views through `?year=` and `?event=`.
- English and French interface, with a French switch and a saved choice.
- Unit tests for the projection, time scale, filters, event data and translations; browser tests for the main flows.
