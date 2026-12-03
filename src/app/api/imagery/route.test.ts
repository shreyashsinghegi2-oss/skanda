import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { gibsTileUrls, IMAGERY_PRODUCTS, parseDay } from '@/lib/imagery';

const ask = (q = '') => GET(new Request(`http://localhost/api/imagery${q}`));

describe('GET /api/imagery', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-03T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('lists the products with date windows and the NASA acknowledgement', async () => {
    const body = await (await ask()).json();
    expect(body.products.length).toBe(IMAGERY_PRODUCTS.length);
    expect(body.default_date).toBe('2026-12-02');
    expect(body.products[0].window).toEqual({ first: '2026-10-04', last: '2026-12-03' });
    expect(body.attribution).toMatch(/GIBS/);
    expect(body.labels.kind).toBe('daily composite');
  });

  it('returns sharded XYZ tile URLs for a product and day', async () => {
    const res = await ask('?product=modis-terra&date=2026-11-30');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.tiles).toHaveLength(3);
    expect(body.tiles[0]).toBe('https://gibs-a.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2026-11-30/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg');
    expect(body.partial).toBe(false);
    expect(body.maxzoom).toBe(9);
  });

  it('flags today as partial and defaults to yesterday', async () => {
    expect((await (await ask('?product=viirs-snpp&date=2026-12-03')).json()).partial).toBe(true);
    expect((await (await ask('?product=viirs-snpp')).json()).date).toBe('2026-12-02');
  });

  it('answers 400 with an error key for bad input', async () => {
    for (const q of ['?product=landsat-99', '?product=modis-terra&date=2026-13-01', '?product=modis-terra&date=yesterday', '?product=modis-terra&date=2027-01-01', '?product=viirs-noaa20&date=2019-01-01']) {
      const res = await ask(q);
      expect(res.status, q).toBe(400);
      expect(typeof (await res.json()).error).toBe('string');
    }
  });
});

describe('imagery helpers', () => {
  it('validates calendar days', () => {
    expect(parseDay('2026-02-28')).toBe('2026-02-28');
    expect(parseDay('2026-02-30')).toBeNull();
    expect(parseDay('26-02-01')).toBeNull();
  });
  it('builds URLs with z/y/x in GIBS row/column order', () => {
    expect(gibsTileUrls(IMAGERY_PRODUCTS[0], '2026-01-01')[2]).toContain('gibs-c.earthdata.nasa.gov');
    expect(gibsTileUrls(IMAGERY_PRODUCTS[0], '2026-01-01')[0]).toMatch(/\{z\}\/\{y\}\/\{x\}\.jpg$/);
  });
});
