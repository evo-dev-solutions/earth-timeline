# Architecture

## Data

Each event has an id, a year (negative for BCE; the data never uses year 0), an `approx` flag, the latitude and longitude of its main site, one of five themes, and a place, a title and a one-sentence text in English and French. The list is sorted by year at load.

## Time scale

The slider runs from 0 to 1000 and maps to years with a piecewise-linear scale, so that the dense recent past is not squeezed into a few pixels:

| Slider   | Years               |
| -------- | ------------------- |
| 0–200    | 10,000 BCE–3000 BCE |
| 200–450  | 3000 BCE–0          |
| 450–700  | 0–1500 CE           |
| 700–1000 | 1500 CE–2025 CE     |

An event is shown when its year is at or before the cursor. Its marker opacity falls with its distance in slider units (not in years), down to 25 %.

## Projection

Orthographic projection centred on (φ0, λ0):

```
cos c = sin φ0 sin φ + cos φ0 cos φ cos(λ − λ0)      visible when cos c > 0
x = R cos φ sin(λ − λ0)
y = R (cos φ0 sin φ − sin φ0 cos φ cos(λ − λ0))     (screen y is flipped)
```

Coastline rings are densified to 3° steps so their edges follow the sphere; segments on the far side are skipped. Dragging changes λ0 and φ0 by 90° per radius of movement; latitude is clamped to ±89°. Selecting an event eases the view to it in 700 ms, or instantly when the user prefers reduced motion.

## Interface

`main.ts` owns a small state object (year, view, selection, themes, query, playing) and re-renders the time bar, the details and the list with `textContent` after each change. The canvas redraws on the next animation frame only when something changed. The year and the selected event are written to the URL with `history.replaceState`.

## Tests

| Layer          | What it checks                                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Unit: geo      | centre and antipode, orientation, longitude wrapping, Paris–London distance, drag clamping, date-line interpolation   |
| Unit: timeline | slider ends, round trip, monotonic scale, English and French formatting, eras, filters and search, navigation, fading |
| Unit: events   | complete bilingual data inside the timeline, sorted, every theme used; marker hit test                                |
| Unit: i18n     | equal dictionary keys, every translation non-empty                                                                    |
| E2E            | boot without errors, slider hides later events, list selection and Next, shared link, French switch                   |

## Risks

- Historical accuracy: dates and places are simplified to one year and one point. Corrections are welcome with a source.
- The coastlines are hand-drawn and coarse on purpose; replacing them with real map data would add weight and licensing questions.
