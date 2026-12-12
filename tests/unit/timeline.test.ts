import { LANGS } from '../../src/i18n';
import { DICTS } from '../../src/strings';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, EVENTS } from '../../src/events';
import {
  MAX_YEAR,
  MIN_YEAR,
  SLIDER_MAX,
  currentEvent,
  eraKey,
  formatYear,
  markerAlpha,
  sliderToYear,
  stepEvent,
  visibleEvents,
  yearToSlider,
} from '../../src/timeline';

const all = new Set(CATEGORIES);

test('slider ends map to the first and last years', () => {
  assert.equal(sliderToYear(0), MIN_YEAR);
  assert.equal(sliderToYear(SLIDER_MAX), MAX_YEAR);
  assert.equal(sliderToYear(-5), MIN_YEAR);
});

test('slider and year conversions round-trip', () => {
  for (const y of [-9500, -3000, -500, 0, 622, 1492, 1969, 2025]) {
    assert.ok(Math.abs(sliderToYear(yearToSlider(y)) - y) <= 1, String(y));
  }
});

test('the slider is monotonic', () => {
  let prev = -Infinity;
  for (let p = 0; p <= SLIDER_MAX; p += 5) {
    const y = sliderToYear(p);
    assert.ok(y >= prev);
    prev = y;
  }
});

test('years are formatted in English and French with eras', () => {
  assert.equal(formatYear(-3200, 'en'), '3200 BCE');
  assert.equal(formatYear(-3200, 'fr', true), 'v. 3200 av. J.-C.');
  assert.equal(formatYear(1492, 'en'), '1492 CE');
  assert.equal(formatYear(622, 'fr'), '622 apr. J.-C.');
  assert.equal(formatYear(250, 'en', true), 'c. 250 CE');
  assert.equal(formatYear(-221, 'zh'), '公元前221年');
  assert.equal(formatYear(-3200, 'ja', true), '紀元前3200年頃');
  assert.equal(formatYear(1492, 'de'), '1492 n. Chr.');
});

test('era labels follow the year', () => {
  assert.equal(eraKey(-9000), 'eraPrehistory');
  assert.equal(eraKey(-500), 'eraAncient');
  assert.equal(eraKey(1200), 'eraMedieval');
  assert.equal(eraKey(1600), 'eraEarlyModern');
  assert.equal(eraKey(1969), 'eraModern');
});

test('only events up to the year are visible', () => {
  const v = visibleEvents(EVENTS, { year: -3000, categories: all, query: '' });
  assert.ok(v.length > 0);
  assert.ok(v.every((e) => e.year <= -3000));
  assert.ok(v.some((e) => e.id === 'stonehenge'));
});

test('category filter and accent-insensitive search in both languages', () => {
  const sci = visibleEvents(EVENTS, { year: MAX_YEAR, categories: new Set(['knowledge']), query: '' });
  assert.ok(sci.every((e) => e.category === 'knowledge'));
  assert.deepEqual(
    visibleEvents(EVENTS, { year: MAX_YEAR, categories: all, query: 'gobekli' }).map((e) => e.id),
    ['gobekli-tepe'],
  );
  assert.deepEqual(
    visibleEvents(EVENTS, { year: MAX_YEAR, categories: all, query: 'Mayence' }).map((e) => e.id),
    ['gutenberg'],
  );
});

test('current event is the latest at or before the year', () => {
  assert.equal(currentEvent(EVENTS, 1500)?.id, 'da-gama');
  assert.equal(currentEvent(EVENTS, -10000), null);
});

test('stepping moves to the next and previous events', () => {
  const first = EVENTS[0] ?? null;
  assert.equal(stepEvent(EVENTS, first, 0, 1)?.id, EVENTS[1]?.id);
  assert.equal(stepEvent(EVENTS, first, 0, -1), null);
  assert.equal(stepEvent(EVENTS, null, 1490, 1)?.id, 'columbus');
  assert.equal(stepEvent(EVENTS, null, 1490, -1)?.id, 'gutenberg');
});

test('markers fade with age and future events are invisible', () => {
  assert.equal(markerAlpha(2000, 1900), 0);
  assert.equal(markerAlpha(1969, 1969), 1);
  assert.ok(markerAlpha(-9500, 2025) >= 0.25 && markerAlpha(-9500, 2025) < 0.5);
});

test('every language has every interface string and every event, none left in English', () => {
  for (const l of LANGS) {
    for (const k of Object.keys(DICTS.en)) assert.ok(DICTS[l][k], `${l}: ${k}`);
    for (const e of EVENTS) {
      for (const f of ['place', 'title', 'text'] as const) {
        assert.ok(e[f][l], `${l}: ${e.id} ${f}`);
        if (l !== 'en' && f === 'text') assert.notEqual(e[f][l], e[f].en, `${l}: ${e.id} text is English`);
      }
    }
  }
});
