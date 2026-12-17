import { describe, expect, it } from 'vitest';
import { latLngToXYZ, vector3ToLatLng } from './globe-math';

describe('globe math', () => {
  it('round-trips latitude and longitude', () => {
    for (const [lat, lng] of [[0, 0], [28.61, 77.21], [-33.87, 151.21], [40.71, -74.01], [89, 179], [-60, -179.5]]) {
      const p = latLngToXYZ(lat, lng, 2);
      const back = vector3ToLatLng(p.x, p.y, p.z);
      expect(back.lat).toBeCloseTo(lat, 6);
      expect(back.lng).toBeCloseTo(lng, 6);
    }
  });

  it('ignores the radius of the point', () => {
    const p = latLngToXYZ(19.07, 72.88, 2.36);
    const back = vector3ToLatLng(p.x, p.y, p.z);
    expect(back.lat).toBeCloseTo(19.07, 6);
    expect(back.lng).toBeCloseTo(72.88, 6);
  });
});
