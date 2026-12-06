import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseAcled, parseUcdp, sourceOrder, fetchAcled, fetchUcdp, resetAcledToken,
  ACLED_TOKEN_URL, UCDP_BASE, type ConflictEvent,
} from './sources';
import { conflictEvents, clearConflictCache } from './service';

const NOW = Date.parse('2026-12-03T12:00:00Z');
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const gdeltEvent: ConflictEvent = {
  id: 'gdelt:1', lat: 50, lng: 30, date: '2026-12-03T11:45:00Z', kind: 'Fight',
  fatalities: null, country: 'UP', place: 'Kyiv', actors: '', source: 'gdelt',
};

beforeEach(() => {
  clearConflictCache();
  resetAcledToken();
});

describe('source order', () => {
  it('uses keyless GDELT when nothing is configured', () => {
    expect(sourceOrder({})).toEqual(['gdelt']);
  });
  it('prefers ACLED, then UCDP, and keeps GDELT last', () => {
    expect(sourceOrder({ ACLED_EMAIL: 'a@b', ACLED_PASSWORD: 'p', UCDP_API_TOKEN: 't', UCDP_VERSION: '26.0.1' }))
      .toEqual(['acled', 'ucdp', 'gdelt']);
  });
  it('needs both UCDP values', () => {
    expect(sourceOrder({ UCDP_API_TOKEN: 't' })).toEqual(['gdelt']);
  });
});

describe('parsers', () => {
  it('reads ACLED rows and drops bad positions', () => {
    const events = parseAcled({ status: 200, data: [
      { event_id_cnty: 'IND1', event_date: '2026-11-30', event_type: 'Battles', sub_event_type: 'Armed clash',
        actor1: 'A', actor2: 'B', country: 'India', location: 'Imphal', latitude: '24.8', longitude: '93.9', fatalities: '2' },
      { event_id_cnty: 'X', latitude: '0', longitude: '0' },
      { event_id_cnty: 'Y', latitude: 'n/a', longitude: '10' },
    ] });
    expect(events).toEqual([{
      id: 'acled:IND1', lat: 24.8, lng: 93.9, date: '2026-11-30', kind: 'Armed clash', fatalities: 2,
      country: 'India', place: 'Imphal', actors: 'A vs B', source: 'acled',
    }]);
  });

  it('reads UCDP rows and names the kind of violence', () => {
    const [e] = parseUcdp({ TotalCount: 1, Result: [
      { id: 9, latitude: 15.6, longitude: 32.5, date_start: '2026-10-01T00:00:00', type_of_violence: 3,
        best: 4, country: 'Sudan', where_coordinates: 'Khartoum', side_a: 'RSF', side_b: 'Civilians' },
    ] });
    expect(e).toMatchObject({ id: 'ucdp:9', date: '2026-10-01', kind: 'One-sided violence', fatalities: 4, actors: 'RSF vs Civilians' });
  });

  it('refuses an answer of the wrong shape', () => {
    expect(() => parseAcled({ error: 'x' })).toThrow(/no data/);
    expect(() => parseUcdp([])).toThrow(/no Result/);
  });
});

describe('ACLED client', () => {
  const env = { ACLED_EMAIL: 'me@example.com', ACLED_PASSWORD: 'secret' };

  it('signs in once and sends the token as a bearer', async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) => String(url) === ACLED_TOKEN_URL
      ? json({ access_token: 'tok', expires_in: 86400 })
      : json({ data: [] }));
    await fetchAcled(env, fetchFn as typeof fetch, NOW, 7, 100);
    await fetchAcled(env, fetchFn as typeof fetch, NOW + 1000, 7, 100);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    const read = fetchFn.mock.calls[1] as unknown as [string, RequestInit];
    expect(read[0]).toContain('event_date=2026-11-26%7C2026-12-03');
    expect((read[1].headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('does not repeat the password in its error', async () => {
    const fetchFn = vi.fn(async () => json({ message: 'bad secret' }, 401));
    await expect(fetchAcled(env, fetchFn as typeof fetch, NOW, 7, 100)).rejects.toThrow('ACLED sign-in failed (401)');
  });
});

describe('UCDP client', () => {
  it('sends the token header to the versioned path', async () => {
    const fetchFn = vi.fn(async () => json({ Result: [] }));
    await fetchUcdp({ UCDP_API_TOKEN: 'tok', UCDP_VERSION: '26.0.1' }, fetchFn as typeof fetch, NOW, 7, 5000);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url.startsWith(`${UCDP_BASE}/26.0.1?pagesize=1000`)).toBe(true);
    expect((init.headers as Record<string, string>)['x-ucdp-access-token']).toBe('tok');
  });
});

describe('conflictEvents', () => {
  it('falls back to GDELT when the keyed source fails, and says so', async () => {
    const fetchFn = vi.fn(async () => json({}, 500));
    const gdelt = vi.fn(async () => [gdeltEvent]);
    const r = await conflictEvents({ days: 7, limit: 10 }, {
      env: { UCDP_API_TOKEN: 't', UCDP_VERSION: '1' }, fetchFn: fetchFn as typeof fetch, now: () => NOW, gdelt,
    });
    expect(r.source).toBe('gdelt');
    expect(r.skipped).toEqual([{ source: 'ucdp', reason: 'UCDP responded 500' }]);
  });

  it('reuses a fresh answer and shares one request between callers', async () => {
    const gdelt = vi.fn(async () => [gdeltEvent]);
    const deps = { env: {}, now: () => NOW, gdelt };
    await Promise.all([conflictEvents({ days: 7, limit: 10 }, deps), conflictEvents({ days: 7, limit: 10 }, deps)]);
    await conflictEvents({ days: 7, limit: 10 }, deps);
    expect(gdelt).toHaveBeenCalledTimes(1);
  });

  it('rests a source after a 429 for as long as it asks', async () => {
    let now = NOW;
    const fetchFn = vi.fn(async () => json({}, 429, { 'retry-after': '120' }));
    const gdelt = vi.fn(async () => [gdeltEvent]);
    const deps = { env: { UCDP_API_TOKEN: 't', UCDP_VERSION: '1' }, fetchFn: fetchFn as typeof fetch, now: () => now, gdelt };
    await conflictEvents({ days: 7, limit: 10 }, deps);
    now += 60_000;
    await conflictEvents({ days: 7, limit: 10 }, deps);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    now += 61_000;
    await conflictEvents({ days: 7, limit: 10 }, deps);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('throws when every source fails', async () => {
    const gdelt = vi.fn(async () => { throw new Error('GDELT down'); });
    await expect(conflictEvents({ days: 7, limit: 10 }, { env: {}, now: () => NOW, gdelt }))
      .rejects.toThrow(/every conflict source failed: gdelt \(GDELT down\)/);
  });
});
