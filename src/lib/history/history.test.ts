import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { aircraftPoints, recordSnapshot, shipPoints } from './record';
import { FileHistoryStore, MemoryHistoryStore, WINDOW_MS, clipFrame, thinFrames, type HistoryFrame } from './store';

const T = Date.parse('2026-12-03T10:00:00Z');
const frame = (t: number, points: HistoryFrame['points'] = [['1', 72.8, 18.9, 90, 'cargo']]): HistoryFrame => ({ t, layer: 'ship', points });

describe('FileHistoryStore', () => {
  it('appends frames to hourly files, reads a time range back, and prunes old hours', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'skanda-history-'));
    const s = new FileHistoryStore(dir);
    await s.append(frame(T - WINDOW_MS - 2 * 3_600_000));
    await s.append(frame(T - 3_600_000));
    await s.append(frame(T));
    expect((await s.frames('ship', T - 2 * 3_600_000, T)).map(f => f.t)).toEqual([T - 3_600_000, T]);
    expect(await s.frames('aircraft', T - 3_600_000, T)).toEqual([]);
    await s.prune(T);
    expect(readdirSync(dir)).toHaveLength(2);
  });
});

describe('frames', () => {
  it('clips to a bbox, including across the antimeridian', () => {
    const f = frame(T, [['a', 179, 0, null, null], ['b', -179, 0, null, null], ['c', 0, 0, null, null]]);
    expect(clipFrame(f, [170, -5, -170, 5]).points.map(p => p[0])).toEqual(['a', 'b']);
  });
  it('thins evenly and keeps the newest frame', () => {
    const list = Array.from({ length: 10 }, (_, i) => frame(T + i));
    const out = thinFrames(list, 3);
    expect(out).toHaveLength(3);
    expect(out.at(-1)!.t).toBe(T + 9);
  });
});

describe('recording', () => {
  it('maps feeds to compact points', () => {
    expect(shipPoints([{ mmsi: 419000001, lat: 18.912345, lng: 72.812345, course: 45, type: 'tanker' }, { lat: 1 }]))
      .toEqual([['419000001', 72.8123, 18.9123, 45, 'tanker']]);
    expect(aircraftPoints({ military_flights: [{ icao24: 'abc', lat: 1, lng: 2, heading: 270 }] })).toEqual([['abc', 2, 1, 270, 'military']]);
  });
  it('records each layer and skips a failing one', async () => {
    const store = new MemoryHistoryStore();
    const res = await recordSnapshot(store, {
      ship: async () => [['1', 1, 1, null, null]],
      aircraft: async () => { throw new Error('ADS-B down'); },
    }, T);
    expect(res).toEqual({ ship: 1, aircraft: 'failed: ADS-B down' });
    expect(await store.frames('ship', T, T)).toHaveLength(1);
    expect(await store.frames('aircraft', T, T)).toHaveLength(0);
  });
});
