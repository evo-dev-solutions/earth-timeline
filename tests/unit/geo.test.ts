import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, dragView, lerpView, project, wrapLon } from '../../src/geo';

const near = (a: number, b: number, eps = 1e-6): void => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('the view centre projects to the disc centre and is visible', () => {
  const p = project(48.85, 2.35, { lat: 48.85, lon: 2.35 }, 100, 200, 200);
  near(p.x, 200);
  near(p.y, 200);
  assert.equal(p.visible, true);
});

test('the antipode of the view centre is hidden', () => {
  assert.equal(project(-10, -170, { lat: 10, lon: 10 }, 100).visible, false);
});

test('north is up and east is right on screen', () => {
  const v = { lat: 0, lon: 0 };
  assert.ok(project(30, 0, v, 100).y < 0);
  assert.ok(project(0, 30, v, 100).x > 0);
  near(project(0, 90, v, 100).x, 100);
});

test('longitudes wrap into [-180, 180)', () => {
  assert.equal(wrapLon(190), -170);
  assert.equal(wrapLon(-190), 170);
  assert.equal(wrapLon(180), -180);
  assert.equal(wrapLon(45), 45);
});

test('great-circle distance Paris to London is about 344 km', () => {
  const d = distanceKm(48.8566, 2.3522, 51.5074, -0.1278);
  assert.ok(d > 335 && d < 350, String(d));
  near(distanceKm(10, 20, 10, 20), 0);
});

test('dragging turns the globe and clamps latitude', () => {
  const v = dragView({ lat: 80, lon: 0 }, 50, 500, 100);
  assert.ok(v.lon < 0);
  assert.equal(v.lat, 89);
});

test('view interpolation takes the short way across the date line', () => {
  const mid = lerpView({ lat: 0, lon: 170 }, { lat: 0, lon: -170 }, 0.5);
  near(Math.abs(mid.lon), 180);
});
