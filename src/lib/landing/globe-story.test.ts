import { describe, expect, it } from 'vitest';
import { approach, captionOpacity, clamp01, graticule, heroView, HOME_LNG, restView, storyView, storyPoints, wrapLng } from './globe-story';
import { baseGlobeStyle, borrowBasemap } from './globe-style';

describe('heroView', () => {
  it('turns exactly one revolution across the hero, starting and ending over India', () => {
    expect(heroView(0).lng).toBeCloseTo(HOME_LNG);
    expect(heroView(1).lng).toBeCloseTo(HOME_LNG + 360);
    expect(wrapLng(heroView(1).lng)).toBeCloseTo(HOME_LNG);
  });
  it('is monotonic in longitude and zoom', () => {
    let prev = heroView(0);
    for (let p = 0.05; p <= 1; p += 0.05) {
      const v = heroView(p);
      expect(v.lng).toBeGreaterThanOrEqual(prev.lng);
      expect(v.zoom).toBeGreaterThanOrEqual(prev.zoom);
      prev = v;
    }
  });
  it('clamps out-of-range and non-finite progress', () => {
    expect(heroView(-3)).toEqual(heroView(0));
    expect(heroView(9)).toEqual(heroView(1));
    expect(heroView(Number.NaN)).toEqual(heroView(0));
  });
});

describe('storyView', () => {
  it('uses the hero until it is scrolled past, then drifts on continuously', () => {
    expect(storyView(0, 1000, 2000)).toEqual(heroView(0));
    expect(storyView(500, 1000, 2000)).toEqual(heroView(0.5));
    expect(storyView(1000, 1000, 2000)).toEqual(restView(0));
    expect(restView(0).lng).toBeCloseTo(heroView(1).lng);
    expect(restView(0).zoom).toBeCloseTo(heroView(1).zoom);
    expect(storyView(3000, 1000, 2000)).toEqual(restView(1));
  });
  it('copes with a page too short to scroll', () => {
    expect(storyView(0, 0, 0)).toEqual(heroView(0));
  });
});

describe('captionOpacity', () => {
  it('shows exactly one caption mid-slice and hands over at the boundaries', () => {
    for (const p of [0, 0.125, 0.375, 0.625, 0.875, 1]) {
      const shown = [0, 1, 2, 3].filter(i => captionOpacity(i, 4, p) === 1);
      expect(shown).toHaveLength(1);
    }
    expect(captionOpacity(0, 4, 0)).toBe(1);
    expect(captionOpacity(3, 4, 1)).toBe(1);
    expect(captionOpacity(0, 4, 0.25)).toBe(0);
    expect(captionOpacity(1, 4, 0.25)).toBe(0);
    expect(captionOpacity(1, 4, 0.28)).toBeCloseTo(0.5);
  });
});

describe('helpers', () => {
  it('wraps longitudes', () => {
    expect(wrapLng(438.9)).toBeCloseTo(78.9);
    expect(wrapLng(-190)).toBeCloseTo(170);
    expect(wrapLng(180)).toBe(180);
    expect(wrapLng(-180)).toBe(180);
  });
  it('approaches and snaps', () => {
    expect(approach(0, 10, 0.5)).toBe(5);
    expect(approach(9.9999, 10, 0.5)).toBe(10);
    expect(approach(0, 10, 1)).toBe(10);
  });
  it('clamps', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(-1)).toBe(0);
  });
});

describe('globe geometry', () => {
  it('draws 18 meridians and 9 parallels including one equator', () => {
    const g = graticule();
    expect(g.features.filter(f => f.properties?.kind === 'meridian')).toHaveLength(18);
    expect(g.features.filter(f => f.properties?.kind !== 'meridian')).toHaveLength(9);
    expect(g.features.filter(f => f.properties?.kind === 'equator')).toHaveLength(1);
  });
  it('marks Indian story points as home', () => {
    const pts = storyPoints().features;
    expect(pts.some(f => f.properties?.name === 'New Delhi' && f.properties.home)).toBe(true);
    expect(pts.every(f => Math.abs(f.geometry.coordinates[0]) <= 180)).toBe(true);
  });
});

describe('globe style', () => {
  it('needs no network on its own', () => {
    const s = baseGlobeStyle();
    expect(s.projection).toEqual({ type: 'globe' });
    expect(Object.values(s.sources).every(src => src.type === 'geojson')).toBe(true);
    expect(s.glyphs).toBeUndefined();
    expect(s.layers.some(l => l.type === 'symbol')).toBe(false);
  });

  it('borrows only water fills and the first border layer of a basemap, repainted', () => {
    const { sources, layers } = borrowBasemap({
      sources: {
        omt: { type: 'vector', url: 'https://example.test/tiles.json' },
        raster: { type: 'raster', tiles: ['https://example.test/{z}/{x}/{y}.png'] },
      },
      layers: [
        { id: 'bg', type: 'background', paint: {} },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#000' } },
        { id: 'water_name', type: 'symbol', source: 'omt', 'source-layer': 'water_name' },
        { id: 'road', type: 'line', source: 'omt', 'source-layer': 'transportation' },
        { id: 'boundary_country', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 2] },
        { id: 'boundary_state', type: 'line', source: 'omt', 'source-layer': 'boundary' },
        { id: 'sat', type: 'raster', source: 'raster' },
      ],
    });
    expect(Object.keys(sources)).toEqual(['omt']);
    expect(layers.map(l => l.id)).toEqual(['story-water', 'story-boundary_country']);
    expect(layers[1]).toMatchObject({ filter: ['==', ['get', 'admin_level'], 2] });
  });

  it('returns nothing from an empty or odd style', () => {
    expect(borrowBasemap({ sources: {}, layers: [] })).toEqual({ sources: {}, layers: [] });
  });
});
