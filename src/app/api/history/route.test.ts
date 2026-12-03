import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { POST } from './record/route';
import { MemoryHistoryStore, setHistoryStore } from '@/lib/history/store';

const ask = (q: string) => GET(new Request(`http://localhost/api/history${q}`));

describe('/api/history', () => {
  const store = new MemoryHistoryStore();
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T10:00:00Z'));
    setHistoryStore(store);
    const now = Date.now();
    await store.append({ t: now - 2 * 3_600_000, layer: 'ship', points: [['1', 72.8, 18.9, null, 'cargo'], ['2', 4.5, 51.9, null, 'tanker']] });
    await store.append({ t: now - 25 * 3_600_000, layer: 'ship', points: [['3', 0, 1, null, null]] });
  });
  afterEach(() => { vi.useRealTimers(); setHistoryStore(undefined); vi.unstubAllEnvs(); });

  it('returns the last 24 hours of frames, clipped to the view', async () => {
    const body = await (await ask('?layer=ship&bbox=70,10,80,25')).json();
    expect(body.frames).toHaveLength(1);
    expect(body.frames[0].points.map((p: string[]) => p[0])).toEqual(['1']);
    expect(body.note).toMatch(/snapshots/);
  });

  it('rejects bad queries with an error key', async () => {
    for (const q of ['?layer=train', '?layer=ship&hours=48', '?layer=ship&max_frames=0', '?layer=ship&bbox=1,2,3']) {
      const res = await ask(q);
      expect(res.status, q).toBe(400);
      expect(typeof (await res.json()).error).toBe('string');
    }
  });

  it('only records with the admin token', async () => {
    vi.stubEnv('ALERTS_ADMIN_TOKEN', '');
    expect((await POST(new Request('http://localhost/api/history/record', { method: 'POST' }))).status).toBe(503);
    vi.stubEnv('ALERTS_ADMIN_TOKEN', 'k');
    expect((await POST(new Request('http://localhost/api/history/record', { method: 'POST', headers: { authorization: 'Bearer x' } }))).status).toBe(401);
  });
});
