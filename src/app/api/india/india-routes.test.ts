import { describe, it, expect, vi, beforeEach } from 'vitest';

const indiaAlerts = vi.fn();
const indiaQuakes = vi.fn();
vi.mock('@/lib/india/sachet', () => ({ indiaAlerts: () => indiaAlerts(), SACHET_ATTRIBUTION: 'NDMA SACHET' }));
vi.mock('@/lib/india/quakes', () => ({ indiaQuakes: () => indiaQuakes() }));

const alertsRoute = await import('./alerts/route');
const quakesRoute = await import('./quakes/route');

beforeEach(() => {
  indiaAlerts.mockReset();
  indiaQuakes.mockReset();
});

describe('/api/india/alerts', () => {
  it('labels the alerts as live official CAP', async () => {
    indiaAlerts.mockResolvedValue({ alerts: [{ id: 'a', polygons: [[[0, 0]]] }], fetchedAt: 0, stale: false });
    const body = await (await alertsRoute.GET()).json();
    expect(body).toMatchObject({ total: 1, with_outline: 1, live: true, source: 'sachet', attribution: 'NDMA SACHET' });
  });

  it('answers 503 with an error when SACHET is down', async () => {
    indiaAlerts.mockRejectedValue(new Error('down'));
    const res = await alertsRoute.GET();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBeTruthy();
  });
});

describe('/api/india/quakes', () => {
  const req = (q = '') => new Request(`http://localhost/api/india/quakes${q}`);

  it('names the source and filters by magnitude', async () => {
    indiaQuakes.mockResolvedValue({ source: 'usgs', fetchedAt: 0, skipped: ['NCS responded 500'], quakes: [{ magnitude: 2 }, { magnitude: 4 }] });
    const body = await (await quakesRoute.GET(req('?min_magnitude=3'))).json();
    expect(body).toMatchObject({ source: 'usgs', label: 'USGS', total: 1, fallback_reason: ['NCS responded 500'] });
  });

  it('refuses a bad magnitude', async () => {
    const res = await quakesRoute.GET(req('?min_magnitude=abc'));
    expect(res.status).toBe(400);
  });

  it('answers 503 with an error when both sources fail', async () => {
    indiaQuakes.mockRejectedValue(new Error('down'));
    expect((await quakesRoute.GET(req())).status).toBe(503);
  });
});

describe.skipIf(!process.env.RUN_LIVE_TESTS)('India sources (live)', () => {
  it('reads SACHET and NCS or USGS', async () => {
    const sachet = await vi.importActual<typeof import('@/lib/india/sachet')>('@/lib/india/sachet');
    const quakes = await vi.importActual<typeof import('@/lib/india/quakes')>('@/lib/india/quakes');
    const a = await sachet.indiaAlerts();
    expect(Array.isArray(a.alerts)).toBe(true);
    const q = await quakes.indiaQuakes();
    expect(['ncs', 'usgs']).toContain(q.source);
  }, 120_000);
});
