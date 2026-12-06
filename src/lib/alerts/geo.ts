import type { Ring } from './types';

/** Ray casting; works for open or closed rings in [lng, lat]. */
export function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** A usable ring: 3+ finite [lng, lat] points inside the world, at most 500 points. */
export function validRing(v: unknown): v is Ring {
  return Array.isArray(v) && v.length >= 3 && v.length <= 500 && v.every(p =>
    Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && Number.isFinite(n)) &&
    Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90);
}
