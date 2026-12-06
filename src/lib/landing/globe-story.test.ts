import { describe, expect, it } from 'vitest';
import { approach, captionOpacity, clamp01, graticule, heroView, HOME_LNG, restView, storyView, storyPoints, wrapLng } from './globe-story';
import { INK, globeStyle, greatCircle, STORY_ARCS, storyArcs } from './globe-style';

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
  it('draws 18 meridians and 7 parallels including one equator', () => {
    const g = graticule();
    expect(g.features.filter(f => f.properties?.kind === 'meridian')).toHaveLength(18);
    expect(g.features.filter(f => f.properties?.kind !== 'meridian')).toHaveLength(7);
    expect(g.features.filter(f => f.properties?.kind === 'equator')).toHaveLength(1);
  });
  it('marks Indian story points as home', () => {
    const pts = storyPoints().features;
    expect(pts.some(f => f.properties?.name === 'New Delhi' && f.properties.home)).toBe(true);
    expect(pts.every(f => Math.abs(f.geometry.coordinates[0]) <= 180)).toBe(true);
  });
});

describe('globe style', () => {
  it('draws everything from local GeoJSON: no tiles, no glyphs, no text', () => {
    const s = globeStyle('https://example.test/data/land-110m.geojson');
    expect(s.projection).toEqual({ type: 'globe' });
    expect(Object.values(s.sources).every(src => src.type === 'geojson')).toBe(true);
    expect(s.glyphs).toBeUndefined();
    expect(s.layers.filter(l => l.type === 'symbol').every(l => l.layout && !('text-field' in l.layout))).toBe(true);
    expect(s.layers.find(l => l.id === 'story-land')).toMatchObject({ paint: { 'fill-color': INK } });
  });

  it('builds every story arc between known points', () => {
    expect(storyArcs().features).toHaveLength(STORY_ARCS.length);
  });
});

describe('greatCircle', () => {
  it('starts and ends at its endpoints', () => {
    const line = greatCircle([77.21, 28.61], [-0.13, 51.51]);
    expect(line[0][0]).toBeCloseTo(77.21);
    expect(line[0][1]).toBeCloseTo(28.61);
    expect(line[line.length - 1][0]).toBeCloseTo(-0.13);
    expect(line[line.length - 1][1]).toBeCloseTo(51.51);
  });
  it('bows toward the pole, as great circles do', () => {
    const line = greatCircle([-74.01, 40.71], [-0.13, 51.51]);
    expect(Math.max(...line.map(p => p[1]))).toBeGreaterThan(51.51);
  });
  it('stays continuous across the antimeridian', () => {
    const line = greatCircle([139.69, 35.69], [-122.42, 37.77]);
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i][0] - line[i - 1][0])).toBeLessThan(20);
  });
  it('handles identical points', () => {
    expect(greatCircle([10, 10], [10, 10])).toEqual([[10, 10], [10, 10]]);
  });
});
