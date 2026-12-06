/**
 * The landing globe's map style: a light "mission-control blueprint" planet
 * in SKANDA's brand colours. Pale ocean, Deep Navy land, a faint teal
 * graticule, glowing story points and great-circle arcs between them.
 *
 * Everything is local GeoJSON (land is Natural Earth 1:110m, public domain,
 * via world-atlas), so the globe needs no tile server, no key and no glyphs.
 */
import type { StyleSpecification } from 'maplibre-gl';
import type { FeatureCollection, LineString } from 'geojson';
import { graticule, STORY_POINTS, storyPoints } from './globe-story';

export const BRAND = {
  navy: '#0B1220',
  cyan: '#00D4FF',
  silver: '#C0C6D4',
  graphite: '#2A2F3A',
  teal: '#2D6A73',
} as const;

/** The blueprint page colours, matched to the approved mockup. */
export const PAPER = '#EEF2F5';
export const INK = '#0E1A2B';
export const AMBER = '#D4892A';
const OCEAN = '#DDE8EA';

/** Points on the great circle from a to b (both [lng, lat] in degrees), ends included. */
export function greatCircle(a: [number, number], b: [number, number], steps = 48): [number, number][] {
  const rad = Math.PI / 180;
  const [l1, p1] = [a[0] * rad, a[1] * rad];
  const [l2, p2] = [b[0] * rad, b[1] * rad];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  if (d === 0) return [a, b];
  const out: [number, number][] = [];
  let prevLng = a[0];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    let lng = Math.atan2(y, x) / rad;
    // Keep the line continuous across the antimeridian.
    while (lng - prevLng > 180) lng -= 360;
    while (lng - prevLng < -180) lng += 360;
    prevLng = lng;
    out.push([lng, Math.atan2(z, Math.sqrt(x * x + y * y)) / rad]);
  }
  return out;
}

/** Illustrative links between story points, by name. */
export const STORY_ARCS: [string, string][] = [
  ['New Delhi', 'London'],
  ['Mumbai', 'Dubai'],
  ['Chennai', 'Singapore'],
  ['New Delhi', 'Tokyo'],
  ['Mumbai', 'Lagos'],
  ['Lagos', 'São Paulo'],
  ['London', 'New York'],
  ['New York', 'San Francisco'],
  ['Singapore', 'Sydney'],
  ['Kolkata', 'Nairobi'],
];

export function storyArcs(): FeatureCollection<LineString> {
  const at = new Map(STORY_POINTS.map(p => [p.name, [p.lng, p.lat] as [number, number]]));
  return {
    type: 'FeatureCollection',
    features: STORY_ARCS.flatMap(([from, to]) => {
      const a = at.get(from);
      const b = at.get(to);
      return a && b ? [{ type: 'Feature' as const, properties: { from, to }, geometry: { type: 'LineString' as const, coordinates: greatCircle(a, b) } }] : [];
    }),
  };
}

/** The globe's whole style. `landUrl` is the absolute URL of the land GeoJSON. */
export function globeStyle(landUrl: string): StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: {
      'sky-color': PAPER,
      'horizon-color': '#FFFFFF',
      'fog-color': PAPER,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.55, 5, 0.55, 7, 0],
    },
    sources: {
      'story-land': { type: 'geojson', data: landUrl },
      'story-graticule': { type: 'geojson', data: graticule() },
      'story-arcs': { type: 'geojson', data: storyArcs() },
      'story-points': { type: 'geojson', data: storyPoints() },
      'story-flights': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'story-ocean', type: 'background', paint: { 'background-color': OCEAN } },
      { id: 'story-land', type: 'fill', source: 'story-land', paint: { 'fill-color': INK, 'fill-antialias': true } },
      { id: 'story-coast', type: 'line', source: 'story-land', paint: { 'line-color': BRAND.teal, 'line-opacity': 0.5, 'line-width': 0.6 } },
      {
        id: 'story-graticule',
        type: 'line',
        source: 'story-graticule',
        paint: {
          'line-color': BRAND.teal,
          'line-opacity': ['match', ['get', 'kind'], 'equator', 0.45, 0.22],
          'line-width': 0.7,
        },
      },
      { id: 'story-arcs', type: 'line', source: 'story-arcs', layout: { 'line-cap': 'round' }, paint: { 'line-color': BRAND.teal, 'line-opacity': 0.55, 'line-width': 0.9, 'line-dasharray': [2, 2] } },
      {
        // The home ping: its radius and opacity are animated by the page.
        id: 'story-ping',
        type: 'circle',
        source: 'story-points',
        filter: ['==', ['get', 'home'], true],
        paint: { 'circle-radius': 4, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': BRAND.teal, 'circle-stroke-width': 1.2, 'circle-stroke-opacity': 0.6, 'circle-pitch-alignment': 'map' },
      },
      {
        id: 'story-points-glow',
        type: 'circle',
        source: 'story-points',
        paint: {
          'circle-radius': ['case', ['get', 'home'], 9, 7],
          'circle-color': ['case', ['get', 'home'], BRAND.teal, AMBER],
          'circle-opacity': 0.22,
          'circle-blur': 0.8,
          'circle-pitch-alignment': 'map',
        },
      },
      {
        id: 'story-points',
        type: 'circle',
        source: 'story-points',
        paint: {
          'circle-radius': ['case', ['get', 'home'], 3.2, 2.8],
          'circle-color': ['case', ['get', 'home'], BRAND.teal, AMBER],
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 0.9,
          'circle-pitch-alignment': 'map',
        },
      },
      {
        // Drawn once the page has added the 'story-plane' image; until then the layer shows nothing.
        id: 'story-flights',
        type: 'symbol',
        source: 'story-flights',
        layout: {
          'icon-image': 'story-plane',
          'icon-size': 0.5,
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: { 'icon-opacity': ['get', 'fade'] },
      },
    ],
  };
}
