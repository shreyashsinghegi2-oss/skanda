/**
 * The landing page's scroll-driven globe: pure functions that turn how far
 * the visitor has scrolled into where the camera looks, plus the small
 * GeoJSON the globe draws on its own (so it still reads as a globe when the
 * basemap tiles can't load).
 *
 * The hero spins the globe through exactly one revolution, east to east,
 * starting and ending over India. Past the hero it drifts slowly behind the
 * long-form sections.
 */
import type { FeatureCollection, LineString, Point } from 'geojson';

export interface GlobeView {
  lng: number;
  lat: number;
  zoom: number;
}

/** Longitude the story opens and closes on: central India. */
export const HOME_LNG = 78.9;
export const HOME_LAT = 21;

export const clamp01 = (x: number): number => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);

/** Smooth start and stop, so the spin eases in and settles instead of snapping. */
export const easeInOut = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Hero, 0..1: one full revolution, a gentle dip south mid-spin, a slow push in. */
export function heroView(progress: number): GlobeView {
  const p = clamp01(progress);
  const e = easeInOut(p);
  return {
    lng: HOME_LNG + 360 * e,
    lat: HOME_LAT - 12 * Math.sin(Math.PI * p),
    zoom: 1.85 + 0.8 * e * e,
  };
}

/** After the hero, 0..1 over the rest of the page: drift a third of a turn and back out a little. */
export function restView(progress: number): GlobeView {
  const q = clamp01(progress);
  const end = heroView(1);
  return {
    lng: end.lng + 120 * q,
    lat: end.lat - 6 * q,
    zoom: end.zoom - 0.55 * easeInOut(Math.min(1, q * 3)),
  };
}

/**
 * How visible hero caption i of n is at hero progress p: each owns an equal
 * slice, fading over `fade` at its edges. The first starts shown and the last
 * stays shown, so the hero never opens or closes on an empty screen.
 */
export function captionOpacity(i: number, n: number, progress: number, fade = 0.06): number {
  const p = clamp01(progress);
  const a = i / n;
  const b = (i + 1) / n;
  const fadeIn = i === 0 ? 1 : clamp01((p - a) / fade);
  const fadeOut = i === n - 1 ? 1 : clamp01((b - p) / fade);
  return Math.min(fadeIn, fadeOut);
}

/** Where the camera looks for a page scrolled to scrollY. */
export function storyView(scrollY: number, heroScrollable: number, restScrollable: number): GlobeView {
  if (heroScrollable <= 0 || scrollY < heroScrollable) {
    return heroView(heroScrollable > 0 ? scrollY / heroScrollable : 0);
  }
  return restView(restScrollable > 0 ? (scrollY - heroScrollable) / restScrollable : 1);
}

/** Wrap a longitude into -180..180 for the map, which takes either but prints the wrapped one. */
export function wrapLng(lng: number): number {
  const w = ((((lng + 180) % 360) + 360) % 360) - 180;
  return w === -180 ? 180 : w;
}

/** Move a value toward a target by a fraction, snapping once close enough. */
export function approach(current: number, target: number, rate: number, epsilon = 1e-3): number {
  const next = current + (target - current) * clamp01(rate);
  return Math.abs(target - next) < epsilon ? target : next;
}

/** Lines of latitude and longitude every `step` degrees, sampled finely enough to curve on the globe. */
export function graticule(step = 20, sample = 2): FeatureCollection<LineString> {
  const features: FeatureCollection<LineString>['features'] = [];
  for (let lng = -180; lng < 180; lng += step) {
    const coords: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += sample) coords.push([lng, lat]);
    features.push({ type: 'Feature', properties: { kind: 'meridian' }, geometry: { type: 'LineString', coordinates: coords } });
  }
  // Parallels stop at ±60: closer to the poles they read as rings, not a grid.
  for (let lat = -60; lat <= 60; lat += step) {
    const coords: [number, number][] = [];
    for (let lng = -180; lng <= 180; lng += sample) coords.push([lng, lat]);
    features.push({ type: 'Feature', properties: { kind: lat === 0 ? 'equator' : 'parallel' }, geometry: { type: 'LineString', coordinates: coords } });
  }
  return { type: 'FeatureCollection', features };
}

/**
 * Places the landing globe marks. These are illustration, not data: the
 * page labels them as such. India's are the cities SKANDA's India layers
 * cover first; the rest are world hubs that make the spin legible.
 */
export const STORY_POINTS: { name: string; lng: number; lat: number; home?: boolean }[] = [
  { name: 'New Delhi', lng: 77.21, lat: 28.61, home: true },
  { name: 'Mumbai', lng: 72.88, lat: 19.08, home: true },
  { name: 'Chennai', lng: 80.27, lat: 13.08, home: true },
  { name: 'Kolkata', lng: 88.36, lat: 22.57, home: true },
  { name: 'Bengaluru', lng: 77.59, lat: 12.97, home: true },
  { name: 'Visakhapatnam', lng: 83.22, lat: 17.69, home: true },
  { name: 'Singapore', lng: 103.82, lat: 1.35 },
  { name: 'Tokyo', lng: 139.69, lat: 35.69 },
  { name: 'Sydney', lng: 151.21, lat: -33.87 },
  { name: 'Honolulu', lng: -157.86, lat: 21.31 },
  { name: 'San Francisco', lng: -122.42, lat: 37.77 },
  { name: 'New York', lng: -74.01, lat: 40.71 },
  { name: 'São Paulo', lng: -46.63, lat: -23.55 },
  { name: 'London', lng: -0.13, lat: 51.51 },
  { name: 'Lagos', lng: 3.38, lat: 6.52 },
  { name: 'Nairobi', lng: 36.82, lat: -1.29 },
  { name: 'Dubai', lng: 55.27, lat: 25.2 },
];

export function storyPoints(): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: STORY_POINTS.map(p => ({
      type: 'Feature',
      properties: { name: p.name, home: p.home === true },
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    })),
  };
}
