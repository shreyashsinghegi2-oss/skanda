import { describe, expect, it } from 'vitest';
import style from './dark-matter.json';
import { NAVY_LAND, NAVY_WATER, applyNavyTint, navyTintFor } from './navy-tint';

describe('navyTintFor', () => {
  it('recolours the background, water and land-cover fills', () => {
    expect(navyTintFor({ id: 'background', type: 'background' })).toEqual({ property: 'background-color', value: NAVY_LAND });
    expect(navyTintFor({ id: 'water', type: 'fill' })).toEqual({ property: 'fill-color', value: NAVY_WATER });
    expect(navyTintFor({ id: 'landcover', type: 'fill' })?.value).toBe(NAVY_LAND);
    expect(navyTintFor({ id: 'park_national_park', type: 'fill' })?.value).toBe(NAVY_LAND);
  });

  it('leaves roads, labels, shadows and residential shading alone', () => {
    expect(navyTintFor({ id: 'water_shadow', type: 'fill' })).toBeNull();
    expect(navyTintFor({ id: 'landuse_residential', type: 'fill' })).toBeNull();
    expect(navyTintFor({ id: 'waterway', type: 'line' })).toBeNull();
    expect(navyTintFor({ id: 'road_minor_fill', type: 'line' })).toBeNull();
    expect(navyTintFor({ id: 'place_city', type: 'symbol' })).toBeNull();
  });
});

describe('applyNavyTint', () => {
  it('touches only area fills of the shipped Dark Matter style', () => {
    const calls: string[] = [];
    applyNavyTint({
      getStyle: () => ({ layers: style.layers as { id: string; type: string }[] }),
      setPaintProperty: (id) => { calls.push(id); },
    });
    expect(calls).toContain('background');
    expect(calls).toContain('water');
    expect(calls.every(id => !/road|label|boundary|place/.test(id))).toBe(true);
  });
});
