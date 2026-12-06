import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, EVENTS } from '../../src/events';
import { hitTest } from '../../src/globe';
import { MAX_YEAR, MIN_YEAR } from '../../src/timeline';

test('event data is complete, bilingual and inside the timeline', () => {
  assert.ok(EVENTS.length >= 40);
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length, 'unique ids');
  for (const e of EVENTS) {
    assert.ok(e.year >= MIN_YEAR && e.year <= MAX_YEAR && e.year !== 0, e.id);
    assert.ok(Math.abs(e.lat) <= 90 && Math.abs(e.lon) <= 180, e.id);
    assert.ok(CATEGORIES.includes(e.category), e.id);
    for (const f of [e.title, e.place, e.text]) assert.ok(f.en.length > 2 && f.fr.length > 2, e.id);
  }
});

test('events are sorted by year and every category is used', () => {
  for (let i = 1; i < EVENTS.length; i++) assert.ok((EVENTS[i - 1]?.year ?? 0) <= (EVENTS[i]?.year ?? 0));
  for (const c of CATEGORIES)
    assert.ok(
      EVENTS.some((e) => e.category === c),
      c,
    );
});

test('hit test finds the nearest marker within the radius', () => {
  const [a, b] = EVENTS;
  if (!a || !b) throw new Error('need events');
  const markers = [
    { event: a, x: 10, y: 10 },
    { event: b, x: 16, y: 10 },
  ];
  assert.equal(hitTest(markers, 15, 10)?.event.id, b.id);
  assert.equal(hitTest(markers, 100, 100), null);
});
