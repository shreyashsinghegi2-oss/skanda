import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type WebSocket from 'ws';
import { AisstreamFeed, subscriptionMessage } from './aisstream';
import { backoffDelay } from './backoff';
import { DigitrafficFeed } from './digitraffic';
import type { VesselUpdate } from './types';

class FakeSocket extends EventEmitter {
  sent: string[] = [];
  send(d: string) { this.sent.push(d); }
  terminate() { this.emit('close', 1006); }
}

afterEach(() => { vi.useRealTimers(); });

describe('backoffDelay', () => {
  it('grows with attempts and stays under the cap', () => {
    expect(backoffDelay(0, 1000, 60_000, () => 1)).toBe(1000);
    expect(backoffDelay(3, 1000, 60_000, () => 1)).toBe(8000);
    expect(backoffDelay(20, 1000, 60_000, () => 1)).toBe(60_000);
    expect(backoffDelay(5, 1000, 60_000, () => 0)).toBe(500);
  });
});

describe('AisstreamFeed', () => {
  it('subscribes on open, forwards parsed updates, and reconnects with backoff', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T12:00:00Z'));
    const sockets: FakeSocket[] = [];
    const got: VesselUpdate[] = [];
    const feed = new AisstreamFeed({
      apiKey: 'k', onUpdate: u => got.push(u),
      createSocket: () => { const s = new FakeSocket(); sockets.push(s); return s as unknown as WebSocket; },
    });
    feed.start();
    sockets[0].emit('open');
    expect(JSON.parse(sockets[0].sent[0])).toEqual(subscriptionMessage('k'));
    expect(feed.status.connected).toBe(true);

    sockets[0].emit('message', Buffer.from(JSON.stringify({
      MessageType: 'PositionReport', MetaData: { MMSI: 244660000 },
      Message: { PositionReport: { Valid: true, Latitude: 51.9, Longitude: 4.5, Sog: 3, Cog: 10, TrueHeading: 12 } },
    })));
    expect(got).toHaveLength(1);

    sockets[0].emit('close', 1006);
    expect(feed.status.connected).toBe(false);
    vi.advanceTimersByTime(5 * 60_000);
    expect(sockets.length).toBe(2);
    feed.stop();
  });

  it('stays off after the announced shutdown date', () => {
    const sockets: FakeSocket[] = [];
    const feed = new AisstreamFeed({
      apiKey: 'k', onUpdate: () => {}, now: () => Date.parse('2027-01-01T00:00:00Z'),
      createSocket: () => { const s = new FakeSocket(); sockets.push(s); return s as unknown as WebSocket; },
    });
    feed.start();
    expect(sockets).toHaveLength(0);
    expect(feed.status.enabled).toBe(false);
    expect(feed.status.lastError).toMatch(/shut down/);
  });
});

describe('DigitrafficFeed', () => {
  const NOW = Date.parse('2026-12-03T12:00:00Z');
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

  it('polls metadata and positions with the required headers', async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) => String(url).endsWith('/vessels')
      ? ok([{ mmsi: 230000001, name: 'VIKING GRACE', shipType: 60 }])
      : ok({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [24.9, 60.1] }, properties: { mmsi: 230000001, sog: 5 } }] }));
    const got: VesselUpdate[] = [];
    const feed = new DigitrafficFeed({ onUpdate: u => got.push(u), fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW });
    await feed.tick();
    feed.stop();
    const headers = (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    expect(headers['Accept-Encoding']).toBe('gzip');
    expect(headers['Digitraffic-User']).toBeTruthy();
    expect(got.map(u => u.lat !== undefined)).toEqual([false, true]);
    expect(feed.status).toMatchObject({ connected: true, lastError: null, lastMessageAt: NOW });
  });

  it('records a 429 and backs off instead of hammering', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn(async () => new Response('slow down', { status: 429, headers: { 'retry-after': '120' } }));
    const feed = new DigitrafficFeed({ onUpdate: () => {}, fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW });
    // Run one tick while "started" so it schedules the retry.
    (feed as unknown as { stopped: boolean }).stopped = false;
    await feed.tick();
    expect(feed.status.connected).toBe(false);
    expect(feed.status.lastError).toMatch(/429/);
    vi.advanceTimersByTime(119_000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    feed.stop();
  });
});
