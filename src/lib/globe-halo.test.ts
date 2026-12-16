import { describe, expect, it } from 'vitest';
import { fitLimbCircle, greatCirclePoint, haloStrength } from './globe-halo';

/** An orthographic globe of radius R centred at (cx, cy), looking at (lat0, lng0). */
function ortho(R: number, cx: number, cy: number, lat0: number, lng0: number) {
  const D = Math.PI / 180;
  return ([lng, lat]: [number, number]) => {
    const φ = lat * D, λ = lng * D, φ0 = lat0 * D, λ0 = lng0 * D;
    const x = R * Math.cos(φ) * Math.sin(λ - λ0);
    const y = R * (Math.cos(φ0) * Math.sin(φ) - Math.sin(φ0) * Math.cos(φ) * Math.cos(λ - λ0));
    return { x: cx + x, y: cy - y };
  };
}

describe('greatCirclePoint', () => {
  it('heads due north along a meridian', () => {
    const [lng, lat] = greatCirclePoint(0, 10, 0, Math.PI / 4);
    expect(lat).toBeCloseTo(45, 6);
    expect(lng).toBeCloseTo(10, 6);
  });

  it('heads due east along the equator and wraps longitude', () => {
    const [lng, lat] = greatCirclePoint(0, 170, Math.PI / 2, (20 * Math.PI) / 180);
    expect(lat).toBeCloseTo(0, 6);
    expect(lng).toBeCloseTo(-170, 6);
  });
});

describe('fitLimbCircle', () => {
  it('finds the outline of an orthographic globe', () => {
    const c = fitLimbCircle(ortho(300, 640, 400, 20, 30), { lat: 20, lng: 30 });
    expect(c).not.toBeNull();
    expect(c!.x).toBeCloseTo(640, 0);
    expect(c!.y).toBeCloseTo(400, 0);
    expect(c!.r).toBeCloseTo(300, 0);
  });

  it('returns null when the projection gives nothing usable', () => {
    expect(fitLimbCircle(() => ({ x: NaN, y: NaN }), { lat: 0, lng: 0 })).toBeNull();
  });
});

describe('haloStrength', () => {
  const vp = { width: 1440, height: 900 };
  it('is full on the whole-globe view and fades out as the globe fills the screen', () => {
    const c = { x: 720, y: 450, r: 300 };
    expect(haloStrength(1.8, c, vp)).toBe(1);
    expect(haloStrength(3.9, c, vp)).toBeCloseTo(0.5, 5);
    expect(haloStrength(5, c, vp)).toBe(0);
  });

  it('is off without a circle or when the limb is far outside the viewport', () => {
    expect(haloStrength(1.8, null, vp)).toBe(0);
    expect(haloStrength(1.8, { x: 720, y: 450, r: 5000 }, vp)).toBe(0);
  });
});
