/**
 * The landing globe's map style, in SKANDA's brand colours.
 *
 * It starts from a style that needs no network at all (the planet, a
 * graticule and the story points) and, when the site's basemap style can be
 * fetched, borrows only its water and country-border layers, repainted. So
 * the globe shows up even when tiles are blocked, and never shows labels,
 * roads or anything else that would fight the copy laid over it.
 */
import type { LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl';
import { graticule, storyPoints } from './globe-story';

export const BRAND = {
  navy: '#0B1220',
  cyan: '#00D4FF',
  silver: '#C0C6D4',
  graphite: '#2A2F3A',
  teal: '#2D6A73',
} as const;

/** Land is the background: the basemap only draws water over it. */
const LAND = '#16202F';
const SEA = '#070D18';

export function baseGlobeStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: {
      'sky-color': BRAND.navy,
      'horizon-color': BRAND.teal,
      'fog-color': BRAND.navy,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
    },
    sources: {
      'story-graticule': { type: 'geojson', data: graticule() },
      'story-points': { type: 'geojson', data: storyPoints() },
    },
    layers: [
      { id: 'story-land', type: 'background', paint: { 'background-color': LAND } },
      {
        id: 'story-graticule',
        type: 'line',
        source: 'story-graticule',
        paint: {
          'line-color': ['match', ['get', 'kind'], 'equator', BRAND.cyan, BRAND.teal],
          'line-opacity': ['match', ['get', 'kind'], 'equator', 0.45, 0.35],
          'line-width': 0.7,
        },
      },
      {
        id: 'story-points-glow',
        type: 'circle',
        source: 'story-points',
        paint: {
          'circle-radius': ['case', ['get', 'home'], 11, 7],
          'circle-color': BRAND.cyan,
          'circle-opacity': 0.16,
          'circle-blur': 0.9,
          'circle-pitch-alignment': 'map',
        },
      },
      {
        id: 'story-points',
        type: 'circle',
        source: 'story-points',
        paint: {
          'circle-radius': ['case', ['get', 'home'], 3, 2.2],
          'circle-color': ['case', ['get', 'home'], BRAND.cyan, BRAND.silver],
          'circle-stroke-color': BRAND.navy,
          'circle-stroke-width': 0.6,
          'circle-pitch-alignment': 'map',
        },
      },
    ],
  };
}

const WATER = /water|ocean|sea/i;
const BORDER = /boundar|admin/i;

function sourceLayerOf(layer: LayerSpecification): string {
  return 'source-layer' in layer && typeof layer['source-layer'] === 'string' ? layer['source-layer'] : '';
}

/**
 * The water fills and country borders of a basemap style, repainted in the
 * brand palette, with the sources they draw from. Anything else is dropped.
 * Borders keep their filter, so a style that splits admin levels only lends
 * its national ones (admin_level 2, or whatever it filters to first).
 */
export function borrowBasemap(style: Pick<StyleSpecification, 'sources' | 'layers'>): {
  sources: Record<string, SourceSpecification>;
  layers: LayerSpecification[];
} {
  const layers: LayerSpecification[] = [];
  const used = new Set<string>();
  let borderTaken = false;
  for (const layer of style.layers ?? []) {
    const sl = sourceLayerOf(layer);
    if (!('source' in layer) || typeof layer.source !== 'string' || !sl) continue;
    if (layer.type === 'fill' && WATER.test(sl) && !/name/i.test(sl)) {
      layers.push({
        id: `story-${layer.id}`,
        type: 'fill',
        source: layer.source,
        'source-layer': sl,
        ...(layer.filter ? { filter: layer.filter } : {}),
        paint: { 'fill-color': SEA, 'fill-antialias': true },
      });
      used.add(layer.source);
    } else if (layer.type === 'line' && BORDER.test(sl) && !borderTaken) {
      borderTaken = true;
      layers.push({
        id: `story-${layer.id}`,
        type: 'line',
        source: layer.source,
        'source-layer': sl,
        ...(layer.filter ? { filter: layer.filter } : {}),
        paint: { 'line-color': BRAND.cyan, 'line-opacity': 0.28, 'line-width': 0.6 },
      });
      used.add(layer.source);
    }
  }
  const sources: Record<string, SourceSpecification> = {};
  for (const id of used) {
    const src = style.sources?.[id];
    if (src && src.type === 'vector') sources[id] = src;
  }
  // A layer whose source wasn't a vector source can't be drawn here.
  return { sources, layers: layers.filter(l => 'source' in l && typeof l.source === 'string' && l.source in sources) };
}
