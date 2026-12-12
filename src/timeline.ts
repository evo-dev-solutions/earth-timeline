// Time scale, year formatting, filtering and navigation between events.
import type { Category, HistEvent } from './events';
import type { Lang } from './i18n';
import { DICTS } from './strings';

export const MIN_YEAR = -10000;
export const MAX_YEAR = 2025;
export const SLIDER_MAX = 1000;

// Piecewise-linear scale: recent centuries get more room on the slider than the deep past.
const STOPS: Array<[number, number]> = [
  [0, MIN_YEAR],
  [200, -3000],
  [450, 0],
  [700, 1500],
  [SLIDER_MAX, MAX_YEAR],
];

export function sliderToYear(pos: number): number {
  const p = Math.max(0, Math.min(SLIDER_MAX, pos));
  for (let i = 1; i < STOPS.length; i++) {
    const [p0, y0] = STOPS[i - 1] as [number, number];
    const [p1, y1] = STOPS[i] as [number, number];
    if (p <= p1) return Math.round(y0 + ((p - p0) / (p1 - p0)) * (y1 - y0));
  }
  return MAX_YEAR;
}

export function yearToSlider(year: number): number {
  const y = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year));
  for (let i = 1; i < STOPS.length; i++) {
    const [p0, y0] = STOPS[i - 1] as [number, number];
    const [p1, y1] = STOPS[i] as [number, number];
    if (y <= y1) return p0 + ((y - y0) / (y1 - y0)) * (p1 - p0);
  }
  return SLIDER_MAX;
}

/** Years without digit grouping, in each language's own form: "3200 BCE", "v. 3200 av. J.-C.", "公元前3200年", "紀元前3200年頃". */
export function formatYear(year: number, lang: Lang, approx = false): string {
  const d = DICTS[lang];
  const s = (year < 0 ? d['yearBCE']! : d['yearCE']!).replace('{y}', String(Math.abs(year)));
  return approx ? d['approx']!.replace('{s}', s) : s;
}

/** Era label for the year, used as a heading above the slider. */
export function eraKey(year: number): string {
  if (year < -3200) return 'eraPrehistory';
  if (year < 500) return 'eraAncient';
  if (year < 1500) return 'eraMedieval';
  if (year < 1800) return 'eraEarlyModern';
  return 'eraModern';
}

export interface Filter {
  year: number;
  categories: ReadonlySet<Category>;
  query: string;
}

const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Events that happened up to `year`, in the chosen categories, matching the query in either language. */
export function visibleEvents(events: readonly HistEvent[], f: Filter): HistEvent[] {
  const q = fold(f.query.trim());
  return events.filter((e) => {
    if (e.year > f.year || !f.categories.has(e.category)) return false;
    if (!q) return true;
    const hay = fold([...Object.values(e.title), ...Object.values(e.place)].join(' '));
    return hay.includes(q);
  });
}

/** The latest event at or before `year` (the one the timeline is "on"), or null. */
export function currentEvent(events: readonly HistEvent[], year: number): HistEvent | null {
  let best: HistEvent | null = null;
  for (const e of events) if (e.year <= year) best = e;
  return best;
}

/** Next or previous event in time, from the selected one (or from `year` when nothing is selected). */
export function stepEvent(events: readonly HistEvent[], from: HistEvent | null, year: number, dir: 1 | -1): HistEvent | null {
  if (!events.length) return null;
  if (from) {
    const i = events.indexOf(from);
    if (i >= 0) return events[i + dir] ?? null;
  }
  if (dir === 1) return events.find((e) => e.year > year) ?? null;
  return [...events].reverse().find((e) => e.year <= year) ?? null;
}

/** Opacity of a marker: recent events are bright, events far in the past of the cursor fade out. */
export function markerAlpha(eventYear: number, cursor: number): number {
  const age = yearToSlider(cursor) - yearToSlider(eventYear);
  if (age < 0) return 0;
  return Math.max(0.25, 1 - age / 400);
}
