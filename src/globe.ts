// Canvas renderer: ocean disc, graticule, coarse coastlines and event markers. Returns marker positions for hit tests.
import { COASTS } from './continents';
import type { HistEvent } from './events';
import { project, type View } from './geo';

export interface Marker {
  event: HistEvent;
  x: number;
  y: number;
}

export interface Palette {
  ocean: string;
  land: string;
  grid: string;
  marker: string;
  selected: string;
  label: string;
}

export const CATEGORY_COLORS: Record<HistEvent['category'], string> = {
  cities: '#f59e0b',
  states: '#ef4444',
  knowledge: '#22c55e',
  exploration: '#3b82f6',
  culture: '#a855f7',
};

function line(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, view: View, r: number, cx: number, cy: number): void {
  let pen = false;
  ctx.beginPath();
  for (const [lon, lat] of pts) {
    const p = project(lat, lon, view, r, cx, cy);
    if (!p.visible) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
    pen = true;
  }
  ctx.stroke();
}

/** Densifies a ring so that long edges follow the sphere instead of cutting across it. */
function dense(ring: Array<[number, number]>, step = 3): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const [a0, b0] = ring[i] as [number, number];
    const [a1, b1] = ring[i + 1] as [number, number];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(a1 - a0), Math.abs(b1 - b0)) / step));
    for (let k = 0; k < n; k++) out.push([a0 + ((a1 - a0) * k) / n, b0 + ((b1 - b0) * k) / n]);
  }
  const last = ring[ring.length - 1];
  if (last) out.push(last);
  return out;
}

const DENSE = COASTS.map((c) => dense(c));

export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  view: View,
  events: Array<{ event: HistEvent; alpha: number }>,
  selected: HistEvent | null,
  pal: Palette,
): Marker[] {
  const r = Math.min(width, height) / 2 - 12;
  const cx = width / 2;
  const cy = height / 2;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = pal.ocean;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 0.6;
  ctx.strokeStyle = pal.grid;
  for (let lon = -180; lon < 180; lon += 30) {
    line(
      ctx,
      Array.from({ length: 61 }, (_, i): [number, number] => [lon, -90 + i * 3]),
      view,
      r,
      cx,
      cy,
    );
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    line(
      ctx,
      Array.from({ length: 121 }, (_, i): [number, number] => [-180 + i * 3, lat]),
      view,
      r,
      cx,
      cy,
    );
  }

  ctx.lineWidth = 1.4;
  ctx.strokeStyle = pal.land;
  for (const ring of DENSE) line(ctx, ring, view, r, cx, cy);

  const markers: Marker[] = [];
  for (const { event, alpha } of events) {
    const p = project(event.lat, event.lon, view, r, cx, cy);
    if (!p.visible) continue;
    const isSel = selected?.id === event.id;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = CATEGORY_COLORS[event.category];
    ctx.beginPath();
    ctx.arc(p.x, p.y, isSel ? 8 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (isSel) {
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = pal.selected;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    markers.push({ event, x: p.x, y: p.y });
  }
  ctx.globalAlpha = 1;

  ctx.lineWidth = 1;
  ctx.strokeStyle = pal.grid;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  return markers;
}

/** The marker nearest to (x, y) within `radius` pixels, preferring the most recent event when markers overlap. */
export function hitTest(markers: readonly Marker[], x: number, y: number, radius = 10): Marker | null {
  let best: Marker | null = null;
  let bestD = radius * radius;
  for (const m of markers) {
    const d = (m.x - x) ** 2 + (m.y - y) ** 2;
    if (d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}
