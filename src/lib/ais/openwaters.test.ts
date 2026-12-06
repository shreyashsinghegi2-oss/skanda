import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  INDIA_BOXES, OpenWatersFeed, boxArea, openWatersEnabled, openWatersFromEnv, openWatersUserAgent, parseBoxes,
} from './openwaters';
import { parseOpenWatersDetail, parseOpenWatersVessels } from './parse';
import type { VesselUpdate } from './types';

const NOW = Date.parse('2026-12-05T12:00:00Z');
const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

const fc = (features: unknown[]) => ({
  type: 'FeatureCollection', features, attribution: { udp: 'Open Waters AIS (https://openwaters.io/ais/)' },
});
const feature = (mmsi: number, lng: number, lat: number, props: Record<string, unknown> = {}) => ({
  type: 'Feature', id: mmsi, geometry: { type: 'Point', coordinates: [lng, lat] },
  properties: { mmsi, kind: 'vessel', name: 'JAL ARNAV', type: 70, sog: 11.2, cog: 182.4, heading: 180, nav_status: 0, seen: '2026-12-05T11:58:00Z', ...props },
});

afterEach(() => { vi.useRealTimers(); });

describe('parseOpenWatersVessels', () => {
  it('maps GeoJSON features to updates in [lon, lat] order', () => {
    const [u] = parseOpenWatersVessels(fc([feature(419000123, 72.85, 18.95)]), NOW);
    expect(u).toEqual({
      mmsi: 419000123, source: 'openwaters', at: Date.parse('2026-12-05T11:58:00Z'),
      lat: 18.95, lng: 72.85, speed: 11.2, course: 182.4, heading: 180, navStatus: 0, name: 'JAL ARNAV', aisType: 70,
    });
  });

  it('skips gear, beacons, bad MMSIs and bad fixes, and clamps future times to now', () => {
    const out = parseOpenWatersVessels(fc([
      feature(419000001, 72, 19, { kind: 'aton' }),
      feature(12345, 72, 19),
      feature(419000002, 0, 0),
      feature(419000003, 80.3, 13.1, { seen: '2030-01-01T00:00:00Z', heading: 511, sog: 102.3, nav_status: 15, name: '@@@@' }),
      { type: 'Feature', geometry: null, properties: { mmsi: 419000004 } },
    ]), NOW);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ mmsi: 419000003, at: NOW, heading: undefined, speed: undefined });
    expect(out[0].navStatus).toBeUndefined();
    expect(out[0].name).toBeUndefined();
  });

  it('returns nothing for a non-collection', () => {
    expect(parseOpenWatersVessels({ error: 'nope' }, NOW)).toEqual([]);
    expect(parseOpenWatersVessels(null, NOW)).toEqual([]);
  });
});

describe('parseOpenWatersDetail', () => {
  it('reads static facts from a Feature or a plain object', () => {
    expect(parseOpenWatersDetail({ type: 'Feature', properties: { mmsi: 419000123, destination: 'INNSA', imo: 9123456, callsign: 'AVBC' } }, 419000123, NOW))
      .toEqual({ mmsi: 419000123, source: 'openwaters', at: NOW, destination: 'INNSA', imo: 9123456, callSign: 'AVBC' });
    expect(parseOpenWatersDetail({ mmsi: 419000123, name: 'JAL ARNAV', type: 80 }, 419000123, NOW))
      .toMatchObject({ name: 'JAL ARNAV', aisType: 80 });
  });

  it('ignores a record for another vessel or with nothing useful', () => {
    expect(parseOpenWatersDetail({ mmsi: 419000999, destination: 'X' }, 419000123, NOW)).toBeNull();
    expect(parseOpenWatersDetail({ mmsi: 419000123 }, 419000123, NOW)).toBeNull();
    expect(parseOpenWatersDetail('oops', 419000123, NOW)).toBeNull();
  });
});

describe('boxes and config', () => {
  it('keeps every default India box inside the anonymous 100 sq° limit', () => {
    for (const b of INDIA_BOXES) expect(boxArea(b)).toBeLessThanOrEqual(100);
  });

  it('parses OPENWATERS_BBOXES and rejects bad or oversized boxes', () => {
    expect(parseBoxes(undefined).boxes).toBe(INDIA_BOXES);
    const r = parseBoxes('10,70,20,80; 1,2,3 ; 20,60,10,70; 0,0,30,30');
    expect(r.boxes).toEqual([[10, 70, 20, 80]]);
    expect(r.errors).toHaveLength(3);
    expect(parseBoxes('0,0,20,20', 400).boxes).toEqual([[0, 0, 20, 20]]);
  });

  it('builds a User-Agent with a contact, and is on unless switched off', () => {
    expect(openWatersUserAgent({ OPENWATERS_CONTACT: 'ops@example.org' } as unknown as NodeJS.ProcessEnv)).toBe('SKANDA/0.1 (ops@example.org)');
    expect(openWatersUserAgent({ NEXT_PUBLIC_SITE_URL: 'https://intel.example.org' } as unknown as NodeJS.ProcessEnv)).toBe('SKANDA/0.1 (https://intel.example.org)');
    expect(openWatersUserAgent({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' } as unknown as NodeJS.ProcessEnv)).toBe('SKANDA/0.1');
    expect(openWatersEnabled({} as unknown as NodeJS.ProcessEnv)).toBe(true);
    expect(openWatersEnabled({ AIS_OPENWATERS: 'off' } as unknown as NodeJS.ProcessEnv)).toBe(false);
  });

  it('allows larger boxes with a token', () => {
    const { feed, warnings } = openWatersFromEnv(() => {}, { OPENWATERS_API_KEY: 't', OPENWATERS_BBOXES: '0,60,20,80' } as unknown as NodeJS.ProcessEnv);
    expect(warnings).toEqual([]);
    expect(feed.boxes).toEqual([[0, 60, 20, 80]]);
  });
});

describe('OpenWatersFeed', () => {
  const urls = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls.map(c => String(c[0]));

  it('polls each box with the User-Agent, then looks up details for new vessels', async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) => String(url).includes('/vessels?')
      ? ok(fc([feature(419000123, 72.85, 18.95)]))
      : ok({ mmsi: 419000123, destination: 'INNSA' }));
    const got: VesselUpdate[] = [];
    const feed = new OpenWatersFeed({
      onUpdate: u => got.push(u), boxes: [[15, 64, 25, 74], [5, 68, 15, 78]], userAgent: 'SKANDA/0.1 (ops@example.org)', apiKey: 'tok',
      fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW,
    });
    await feed.tick();
    feed.stop();
    const u = urls(fetchFn);
    expect(u[0]).toContain('bbox=15%2C64%2C25%2C74');
    expect(u[0]).toContain('kind=vessel');
    expect(u[1]).toContain('bbox=5%2C68%2C15%2C78');
    expect(u.filter(x => x.endsWith('/vessels/419000123'))).toHaveLength(1);
    const headers = (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    expect(headers['User-Agent']).toBe('SKANDA/0.1 (ops@example.org)');
    expect(headers.Authorization).toBe('Bearer tok');
    expect(got.at(-1)).toMatchObject({ mmsi: 419000123, destination: 'INNSA' });
    expect(feed.status).toMatchObject({ connected: true, lastError: null, lastMessageAt: NOW });
    expect(feed.status.attribution).toContain('Open Waters AIS (https://openwaters.io/ais/)');

    // A second poll does not look the same vessel up again.
    fetchFn.mockClear();
    await feed.tick();
    feed.stop();
    expect(urls(fetchFn).some(x => x.includes('/vessels/419000123'))).toBe(false);
  });

  it('stays connected when only some boxes fail, and says so', async () => {
    let n = 0;
    const fetchFn = vi.fn(async () => (n++ === 0 ? new Response('bad', { status: 502 }) : ok(fc([]))));
    const feed = new OpenWatersFeed({ onUpdate: () => {}, boxes: INDIA_BOXES.slice(0, 2), fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW });
    await feed.tick();
    feed.stop();
    expect(feed.status.connected).toBe(true);
    expect(feed.status.lastError).toMatch(/Some areas failed.*502/);
  });

  it('stops the round on a 429 and backs off', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn(async () => new Response('slow down', { status: 429, headers: { 'retry-after': '300' } }));
    const feed = new OpenWatersFeed({ onUpdate: () => {}, fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW });
    (feed as unknown as { stopped: boolean }).stopped = false;
    await feed.tick();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(feed.status.connected).toBe(false);
    expect(feed.status.lastError).toMatch(/429/);
    vi.advanceTimersByTime(299_000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    feed.stop();
  });
});

// Live integration test — opt in with RUN_LIVE_TESTS=1. Polls the real Open
// Waters API (keyless) for the default India boxes. Coverage there is partial,
// so this only checks the API answers and parses; it does not require ships.
const liveIt = process.env.RUN_LIVE_TESTS === '1' ? it : it.skip;

describe('Open Waters (live)', () => {
  liveIt('answers for the seas around India', async () => {
    const got: VesselUpdate[] = [];
    const { feed } = openWatersFromEnv(u => got.push(u));
    await feed.tick();
    feed.stop();
    expect(feed.status.connected).toBe(true);
    console.info(`[live] Open Waters: ${got.filter(u => u.lat !== undefined).length} positions around India`);
  }, 120_000);
});
