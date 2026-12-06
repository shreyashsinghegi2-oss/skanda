/**
 * Illustrative "flights" for the landing globe: markers that travel along the
 * story arcs, each with its own speed and phase, so the globe always has a
 * few aircraft in the air. Pure functions; the component feeds them time.
 */
import type { FeatureCollection, LineString, Point } from 'geojson';

/** Initial bearing in degrees (0 = north, clockwise) from a to b, both [lng, lat]. */
export function bearing(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const [l1, p1, l2, p2] = [a[0] * rad, a[1] * rad, b[0] * rad, b[1] * rad];
  const y = Math.sin(l2 - l1) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(l2 - l1);
  return ((Math.atan2(y, x) / rad) + 360) % 360;
}

/** Position and heading at fraction t (0..1) along a sampled line. */
export function alongLine(coords: [number, number][], t: number): { at: [number, number]; heading: number } {
  const n = coords.length - 1;
  if (n < 1) return { at: coords[0] ?? [0, 0], heading: 0 };
  const f = Math.min(1, Math.max(0, t)) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  const [a, b] = [coords[i], coords[i + 1]];
  return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], heading: bearing(a, b) };
}

/** Where every flight is at time `ms`. Each arc carries one flight that loops end to end. */
export function flightsAt(arcs: FeatureCollection<LineString>, ms: number): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: arcs.features.map((f, i) => {
      const period = 9000 + (i % 4) * 2500; // 9–16.5 s per crossing
      const t = ((ms / period) + i * 0.37) % 1;
      const { at, heading } = alongLine(f.geometry.coordinates as [number, number][], t);
      // Fade in at take-off and out on landing.
      const fade = Math.min(1, t / 0.08, (1 - t) / 0.08);
      return { type: 'Feature', properties: { heading, fade }, geometry: { type: 'Point', coordinates: at } };
    }),
  };
}
