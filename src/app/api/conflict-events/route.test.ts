import { describe, it, expect, vi, beforeEach } from 'vitest';

const conflictEvents = vi.fn();
vi.mock('@/lib/conflict/service', () => ({ conflictEvents: (...a: unknown[]) => conflictEvents(...a) }));

const { GET } = await import('./route');
const req = (q = '') => new Request(`http://localhost/api/conflict-events${q}`);

beforeEach(() => {
  conflictEvents.mockReset();
  delete process.env.ACLED_EMAIL;
  delete process.env.UCDP_API_TOKEN;
});

describe('/api/conflict-events', () => {
  it('labels the source and how its data is made', async () => {
    conflictEvents.mockResolvedValue({
      source: 'gdelt', fetchedAt: 0, skipped: [],
      events: [
        { id: 'a', lat: 10, lng: 10, source: 'gdelt' },
        { id: 'b', lat: 50, lng: 30, source: 'gdelt' },
      ],
    });
    const res = await GET(req('?bbox=0,0,20,20'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ source: 'gdelt', live: true, label: 'GDELT', total: 1 });
    expect(body.note).toMatch(/machine-coded/);
    expect(body.sources.find((s: { id: string }) => s.id === 'acled').configured).toBe(false);
  });

  it('refuses bad input with an error', async () => {
    for (const q of ['?days=0', '?days=31', '?limit=9999', '?bbox=1,2,3']) {
      const res = await GET(req(q));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeTruthy();
    }
    expect(conflictEvents).not.toHaveBeenCalled();
  });

  it('answers 503 with an error when no source works', async () => {
    conflictEvents.mockRejectedValue(new Error('every conflict source failed'));
    const res = await GET(req());
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBeTruthy();
  });
});

describe.skipIf(!process.env.RUN_LIVE_TESTS)('/api/conflict-events (live)', () => {
  it('gets live GDELT conflict events without a key', async () => {
    const { conflictEvents: real } = await vi.importActual<typeof import('@/lib/conflict/service')>('@/lib/conflict/service');
    const r = await real({ days: 7, limit: 50 }, { env: {} });
    expect(r.source).toBe('gdelt');
    expect(Array.isArray(r.events)).toBe(true);
  }, 60_000);
});
