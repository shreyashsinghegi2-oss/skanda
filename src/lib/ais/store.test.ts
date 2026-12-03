import { describe, expect, it } from 'vitest';
import { MemoryVesselStore, inBBox } from './store';
import type { VesselUpdate } from './types';

const T0 = Date.parse('2026-12-03T12:00:00Z');
const pos = (mmsi: number, lat: number, lng: number, at: number, extra: Partial<VesselUpdate> = {}): VesselUpdate =>
  ({ mmsi, source: 'aisstream', at, lat, lng, speed: 10, ...extra });

describe('MemoryVesselStore', () => {
  it('holds static data until the first position, then merges it', () => {
    const s = new MemoryVesselStore();
    s.apply({ mmsi: 211000000, source: 'aisstream', at: T0, name: 'ALPHA', aisType: 80, destination: 'HAMBURG' }, T0);
    expect(s.size()).toBe(0);
    s.apply(pos(211000000, 54, 9, T0), T0);
    const [v] = s.query({}).vessels;
    expect(v).toMatchObject({ name: 'ALPHA', category: 'tanker', destination: 'HAMBURG', lat: 54 });
  });

  it('builds a thinned trail: tiny moves are skipped, real moves are kept', () => {
    const s = new MemoryVesselStore({ trailMinMeters: 200, trailGapMs: 10 * 60_000 });
    s.apply(pos(1e8 + 1, 54, 9, T0), T0);
    s.apply(pos(1e8 + 1, 54.0005, 9, T0 + 10_000), T0 + 10_000);    // 54 becomes the first trail point
    s.apply(pos(1e8 + 1, 54.003, 9, T0 + 20_000), T0 + 20_000);     // 54.0005 is ~55 m from 54: skipped
    s.apply(pos(1e8 + 1, 54.01, 9, T0 + 30_000), T0 + 30_000);      // 54.003 is ~330 m from 54: kept
    const v = s.query({ trails: true }).vessels[0];
    expect(v.trail.map(p => p.lat)).toEqual([54, 54.003]);
    expect(v.lat).toBe(54.01);
  });

  it('caps trail length and age', () => {
    const s = new MemoryVesselStore({ trailMax: 3, trailMinMeters: 0, trailMs: 60 * 60_000 });
    for (let i = 0; i < 10; i++) s.apply(pos(1e8 + 2, 50 + i * 0.01, 0.5, T0 + i * 60_000), T0 + i * 60_000);
    expect(s.query({ trails: true }).vessels[0].trail).toHaveLength(3);
  });

  it('ignores positions older than the one it has', () => {
    const s = new MemoryVesselStore();
    s.apply(pos(1e8 + 3, 10, 10, T0 + 5_000), T0);
    s.apply(pos(1e8 + 3, 11, 11, T0), T0);
    expect(s.query({}).vessels[0].lat).toBe(10);
  });

  it('filters by bbox and category, and reports truncation', () => {
    const s = new MemoryVesselStore();
    s.apply(pos(1e8 + 4, 1.26, 103.84, T0, { aisType: 70 }), T0);
    s.apply(pos(1e8 + 5, 1.3, 103.9, T0, { aisType: 80 }), T0);
    s.apply(pos(1e8 + 6, 51.9, 4.5, T0, { aisType: 70 }), T0);
    expect(s.query({ bbox: [100, 0, 105, 5] }).total).toBe(2);
    expect(s.query({ bbox: [100, 0, 105, 5], categories: new Set(['tanker']) }).vessels.map(v => v.mmsi)).toEqual([1e8 + 5]);
    const capped = s.query({ limit: 1 });
    expect(capped).toMatchObject({ total: 3, truncated: true });
    expect(capped.vessels).toHaveLength(1);
  });

  it('evicts vessels that stopped reporting', () => {
    const s = new MemoryVesselStore({ staleMs: 60_000 });
    s.apply(pos(1e8 + 7, 10, 10, T0), T0);
    expect(s.evict(T0 + 30_000)).toBe(0);
    expect(s.evict(T0 + 61_000)).toBe(1);
    expect(s.size()).toBe(0);
  });

  it('drops the oldest vessel when full', () => {
    const s = new MemoryVesselStore({ maxVessels: 2 });
    s.apply(pos(1e8 + 8, 10, 10, T0), T0);
    s.apply(pos(1e8 + 9, 10, 11, T0 + 1), T0);
    s.apply(pos(1e8 + 10, 10, 12, T0 + 2), T0);
    expect(s.query({}).vessels.map(v => v.mmsi).sort()).toEqual([1e8 + 9, 1e8 + 10]);
  });
});

describe('inBBox', () => {
  it('handles boxes across the antimeridian', () => {
    expect(inBBox(0, 179, [170, -10, -170, 10])).toBe(true);
    expect(inBBox(0, -175, [170, -10, -170, 10])).toBe(true);
    expect(inBBox(0, 0, [170, -10, -170, 10])).toBe(false);
  });
});
