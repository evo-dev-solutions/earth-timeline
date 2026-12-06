// Orthographic projection of the globe, rotation helpers and great-circle distance. All angles in degrees.

export interface View {
  /** Longitude at the centre of the disc. */
  lon: number;
  /** Latitude at the centre of the disc. */
  lat: number;
}

export interface Projected {
  x: number;
  y: number;
  /** True when the point is on the visible hemisphere. */
  visible: boolean;
}

const RAD = Math.PI / 180;

/** Wraps a longitude into [-180, 180). */
export function wrapLon(lon: number): number {
  const w = (((lon + 180) % 360) + 360) % 360;
  return w - 180;
}

export function clampLat(lat: number): number {
  return Math.max(-89, Math.min(89, lat));
}

/**
 * Projects (lat, lon) onto a disc of radius r centred on (cx, cy), seen from above `view`.
 * Screen y grows downwards.
 */
export function project(lat: number, lon: number, view: View, r: number, cx = 0, cy = 0): Projected {
  const phi = lat * RAD;
  const lam = (lon - view.lon) * RAD;
  const phi0 = view.lat * RAD;
  const cosc = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
  const x = r * Math.cos(phi) * Math.sin(lam);
  const y = r * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam));
  return { x: cx + x, y: cy - y, visible: cosc > 0 };
}

/** Great-circle distance in kilometres (mean Earth radius 6371 km). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Moves the view by a screen drag of (dx, dy) pixels on a disc of radius r. */
export function dragView(view: View, dx: number, dy: number, r: number): View {
  const k = 90 / Math.max(1, r);
  return { lon: wrapLon(view.lon - dx * k), lat: clampLat(view.lat + dy * k) };
}

/** Interpolates between two views along the shortest longitude path; t in [0, 1]. */
export function lerpView(a: View, b: View, t: number): View {
  const dLon = wrapLon(b.lon - a.lon);
  return { lon: wrapLon(a.lon + dLon * t), lat: a.lat + (b.lat - a.lat) * t };
}
