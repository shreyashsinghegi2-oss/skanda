import { describe, expect, it } from 'vitest';
import { locateVisitor } from './locate';

const geoOk = (lat: number, lng: number) => ({
  getCurrentPosition: (ok: PositionCallback) => ok({ coords: { latitude: lat, longitude: lng } } as GeolocationPosition),
});
const geoDenied = { getCurrentPosition: (_ok: PositionCallback, err?: PositionErrorCallback | null) => err?.({ code: 1 } as GeolocationPositionError) };

describe('locateVisitor', () => {
  it('uses the browser location first', async () => {
    const r = await locateVisitor({ geolocation: geoOk(19.07, 72.88), fetchJson: async () => { throw new Error('not called'); } });
    expect(r).toEqual({ lat: 19.07, lng: 72.88, source: 'gps' });
  });

  it('falls back to the IP guess when permission is denied', async () => {
    const r = await locateVisitor({ geolocation: geoDenied, fetchJson: async () => ({ status: 'success', lat: 18.52, lon: 73.86, city: 'Pune', country: 'India' }) });
    expect(r).toEqual({ lat: 18.52, lng: 73.86, source: 'ip', label: 'Pune, India' });
  });

  it('returns null when nothing works, and ignores nonsense', async () => {
    expect(await locateVisitor({ geolocation: null, fetchJson: async () => ({ status: 'fail' }) })).toBeNull();
    expect(await locateVisitor({ geolocation: geoOk(0, 0), fetchJson: async () => ({ status: 'success', lat: 999, lon: 1 }) })).toBeNull();
    expect(await locateVisitor({ geolocation: null, fetchJson: async () => { throw new Error('offline'); } })).toBeNull();
  });
});
