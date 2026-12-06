import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, clearMaritimeSnapshot } from './route';
import { aisRuntime, ensureFeeds, stopFeeds } from '@/lib/ais/manager';
import { DigitrafficFeed } from '@/lib/ais/digitraffic';
import { OpenWatersFeed } from '@/lib/ais/openwaters';
import type { VesselUpdate } from '@/lib/ais/types';

/* The route reads the shared vessel store, so the tests feed the store
   directly rather than standing up a websocket or polling a real API. */
const store = () => aisRuntime().store;
const ask = (query = '') => GET(new Request(`http://localhost/api/maritime${query}`));

function addShip(mmsi: number, lat: number, lng: number, extra: Partial<VesselUpdate> = {}) {
  store().apply({ mmsi, source: 'aisstream', at: Date.now(), lat, lng, speed: 0, aisType: 70, ...extra });
}

describe('GET /api/maritime', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T00:00:00Z'));
    store().clear();
    clearMaritimeSnapshot();
  });

  afterEach(() => {
    vi.useRealTimers();
    stopFeeds();
  });

  it('serves curated ports and chokepoints with no vessels when no feed is live', async () => {
    const res = await ask();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total_ships).toBe(0);
    expect(body.feed.mode).toBe('static');
    expect(body.labels).toMatchObject({ ports: 'curated', chokepoints: 'curated' });
    expect(body.ports.length).toBeGreaterThan(10);
    expect(body.ports[0].congestion).toBeNull();
  });

  it('counts the ships sitting off a port, labelled as an estimate', async () => {
    addShip(244660001, 1.26, 103.84); // on top of Singapore
    const body = await (await ask()).json();
    const singapore = body.ports.find((p: { name: string }) => p.name === 'Singapore');
    expect(singapore.volume).toContain('LIVE: 1');
    expect(singapore.volume).toContain('WAITING: 1');
    expect(singapore.estimated).toBe(true);
    expect(body.feed.mode).toBe('live');
    expect(body.ships[0]).toMatchObject({ mmsi: 244660001, type: 'cargo', lat: 1.26, lng: 103.84 });
  });

  it('returns only the vessels inside the bbox, with trails on request', async () => {
    addShip(244660002, 1.26, 103.84);
    addShip(244660003, 51.9, 4.5);
    vi.advanceTimersByTime(60_000);
    addShip(244660003, 51.95, 4.6);
    const body = await (await ask('?bbox=0,50,10,55&trails=1')).json();
    expect(body.ships.map((s: { mmsi: number }) => s.mmsi)).toEqual([244660003]);
    expect(body.ships[0].trail).toEqual([[4.5, 51.9, Date.parse('2026-12-03T00:00:00Z')]]);
    expect(body.total_ships).toBe(1);
  });

  it('handles a viewport that crosses the antimeridian', async () => {
    addShip(244660004, -17.7, 178.4); // Fiji
    addShip(244660005, 21.3, -157.9); // Hawaii
    const body = await (await ask('?bbox=170,-30,190,0')).json();
    expect(body.ships.map((s: { mmsi: number }) => s.mmsi)).toEqual([244660004]);
  });

  it('filters by vessel type and caps the list', async () => {
    addShip(244660006, 1.26, 103.84, { aisType: 80 });
    addShip(244660007, 1.27, 103.85, { aisType: 70 });
    addShip(244660008, 1.28, 103.86, { aisType: 70 });
    const tankers = await (await ask('?types=tanker')).json();
    expect(tankers.ships.map((s: { type: string }) => s.type)).toEqual(['tanker']);
    const capped = await (await ask('?limit=1')).json();
    expect(capped).toMatchObject({ total_ships: 3, ships_truncated: true });
    expect(capped.ships).toHaveLength(1);
    const none = await (await ask('?limit=0')).json();
    expect(none.ships).toEqual([]);
    expect(none.chokepoints.length).toBeGreaterThan(5);
  });

  it('rejects malformed queries with a 400 and an error key', async () => {
    for (const q of ['?bbox=1,2,3', '?bbox=0,10,10,5', '?types=submarine', '?limit=-1']) {
      const res = await ask(q);
      expect(res.status).toBe(400);
      expect(typeof (await res.json()).error).toBe('string');
    }
  });

  it('serves one snapshot per view inside the TTL, and rebuilds after it', async () => {
    addShip(244660009, 1.26, 103.84);
    expect((await (await ask()).json()).total_ships).toBe(1);
    vi.advanceTimersByTime(4_000);
    addShip(244660010, 1.27, 103.85);
    expect((await (await ask()).json()).total_ships).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect((await (await ask()).json()).total_ships).toBe(2);
  });

  it('lets the browser and any CDN reuse the response', async () => {
    const res = await ask();
    const cc = res.headers.get('cache-control') ?? '';
    expect(cc).toContain('s-maxage=5');
    expect(res.headers.get('content-type')).toContain('application/json');
  });

  it('answers 503 with an error when every configured feed is failing and nothing is live', async () => {
    const tick = vi.spyOn(DigitrafficFeed.prototype, 'tick').mockImplementation(async function (this: DigitrafficFeed) {
      this.status.connected = false;
      this.status.lastError = 'Digitraffic answered 500';
    });
    const rt = ensureFeeds({ NODE_ENV: 'test', SKANDA_AIS_IN_TESTS: '1', AIS_OPENWATERS: 'off' } as NodeJS.ProcessEnv);
    expect(rt.feeds).toHaveLength(1);
    await Promise.resolve();
    const res = await ask();
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toMatch(/Digitraffic answered 500/);
    expect(body.ports.length).toBeGreaterThan(10);
    tick.mockRestore();
  });

  it('starts the keyless Open Waters feed by default and credits it', async () => {
    const dt = vi.spyOn(DigitrafficFeed.prototype, 'tick').mockImplementation(async function (this: DigitrafficFeed) {
      this.status.connected = true;
    });
    const ow = vi.spyOn(OpenWatersFeed.prototype, 'tick').mockImplementation(async function (this: OpenWatersFeed) {
      this.status.connected = true;
    });
    const rt = ensureFeeds({ NODE_ENV: 'test', SKANDA_AIS_IN_TESTS: '1' } as NodeJS.ProcessEnv);
    expect(rt.feeds.map(f => f.status.id)).toEqual(['digitraffic', 'openwaters']);
    store().apply({ mmsi: 419000123, source: 'openwaters', at: Date.now(), lat: 18.9, lng: 72.8, aisType: 80 });
    const body = await (await ask()).json();
    expect(body.ships[0].source).toBe('openwaters');
    expect(body.feed.attribution.join(' ')).toMatch(/Open Waters/);
    expect(body.feed.attribution.join(' ')).toMatch(/digitraffic/);
    dt.mockRestore();
    ow.mockRestore();
  });
});

// Live integration test — opt in with RUN_LIVE_TESTS=1. Polls the real
// Digitraffic API (keyless); also checks aisstream.io when AIS_API_KEY is set.
const liveIt = process.env.RUN_LIVE_TESTS === '1' ? it : it.skip;

describe('maritime feeds (live)', () => {
  liveIt('gets real Baltic vessels from Digitraffic', async () => {
    const got: VesselUpdate[] = [];
    const feed = new DigitrafficFeed({ onUpdate: u => got.push(u) });
    await feed.tick();
    feed.stop();
    expect(feed.status.lastError).toBeNull();
    expect(got.filter(u => u.lat !== undefined).length).toBeGreaterThan(50);
  }, 60_000);
});
