import { describe, expect, it } from 'vitest';
import { alongLine, bearing, flightsAt } from './flights';
import { storyArcs } from './globe-style';

describe('bearing', () => {
  it('points the right way', () => {
    expect(bearing([0, 0], [0, 10])).toBeCloseTo(0);
    expect(bearing([0, 0], [10, 0])).toBeCloseTo(90);
    expect(bearing([0, 10], [0, 0])).toBeCloseTo(180);
    expect(bearing([10, 0], [0, 0])).toBeCloseTo(270);
  });
});

describe('alongLine', () => {
  const line: [number, number][] = [[0, 0], [10, 0], [10, 10]];
  it('interpolates and clamps', () => {
    expect(alongLine(line, 0).at).toEqual([0, 0]);
    expect(alongLine(line, 0.25).at).toEqual([5, 0]);
    expect(alongLine(line, 1).at).toEqual([10, 10]);
    expect(alongLine(line, 2).at).toEqual([10, 10]);
    expect(alongLine(line, 0.75).heading).toBeCloseTo(0);
  });
});

describe('flightsAt', () => {
  it('puts one fading flight on every arc, and moves them over time', () => {
    const arcs = storyArcs();
    const a = flightsAt(arcs, 0);
    const b = flightsAt(arcs, 1000);
    expect(a.features).toHaveLength(arcs.features.length);
    for (const f of a.features) {
      expect(f.properties?.fade).toBeGreaterThanOrEqual(0);
      expect(f.properties?.fade).toBeLessThanOrEqual(1);
    }
    expect(a.features[0].geometry.coordinates).not.toEqual(b.features[0].geometry.coordinates);
  });
});
