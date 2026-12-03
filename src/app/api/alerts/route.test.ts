import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DELETE, GET, POST } from './route';
import { runCheck } from './check/route';
import { MemoryAlertStore, setAlertStore } from '@/lib/alerts/store';

vi.mock('@/lib/ssrf-guard', () => ({ validateHost: async (h: string) => (h.startsWith('10.') ? { ok: false, reason: 'private' } : { ok: true }) }));

const AUTH = { authorization: 'Bearer s3cret' };
const req = (method: string, body?: unknown, headers: Record<string, string> = AUTH, q = '') =>
  new Request(`http://localhost/api/alerts${q}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const AREA = [[72, 18], [73, 18], [73, 19.5], [72, 19.5]];

describe('/api/alerts', () => {
  beforeEach(() => { vi.stubEnv('ALERTS_ADMIN_TOKEN', 's3cret'); setAlertStore(new MemoryAlertStore()); });
  afterEach(() => { vi.unstubAllEnvs(); setAlertStore(undefined); });

  it('is disabled without a server token and refuses a wrong one', async () => {
    vi.stubEnv('ALERTS_ADMIN_TOKEN', '');
    expect((await GET(req('GET'))).status).toBe(503);
    vi.stubEnv('ALERTS_ADMIN_TOKEN', 's3cret');
    const res = await GET(req('GET', undefined, { authorization: 'Bearer nope' }));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBeTruthy();
  });

  it('creates, lists and deletes a rule', async () => {
    const created = await POST(req('POST', { name: 'Mumbai', layer: 'ship', area: AREA, channels: { telegramChatId: '-100123' } }));
    expect(created.status).toBe(201);
    const { rule } = await created.json();
    expect((await (await GET(req('GET'))).json()).rules).toHaveLength(1);
    expect((await DELETE(req('DELETE', undefined, AUTH, `?id=${rule.id}`))).status).toBe(200);
    expect((await DELETE(req('DELETE', undefined, AUTH, `?id=${rule.id}`))).status).toBe(404);
  });

  it('validates rules', async () => {
    const bad = [
      { layer: 'ship', area: AREA, channels: { telegramChatId: '1' } },
      { name: 'x', layer: 'tank', area: AREA, channels: { telegramChatId: '1' } },
      { name: 'x', layer: 'ship', area: [[0, 0]], channels: { telegramChatId: '1' } },
      { name: 'x', layer: 'ship', area: AREA, channels: {} },
      { name: 'x', layer: 'ship', area: AREA, channels: { webhookUrl: 'http://example.com/x' } },
      { name: 'x', layer: 'ship', area: AREA, channels: { webhookUrl: 'https://10.1.2.3/x' } },
    ];
    for (const b of bad) {
      const res = await POST(req('POST', b));
      expect(res.status, JSON.stringify(b)).toBe(400);
      expect(typeof (await res.json()).error).toBe('string');
    }
  });

  it('checks rules against the feeds and keeps going when one feed fails', async () => {
    await POST(req('POST', { name: 'Quakes', layer: 'quake', area: AREA, channels: { telegramChatId: '1' } }));
    await POST(req('POST', { name: 'Ships', layer: 'ship', area: AREA, channels: { telegramChatId: '1' } }));
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'T');
    const result = await runCheck({
      quake: async () => [{ key: 'q1', layer: 'quake', lat: 18.9, lng: 72.8, title: 'M4 near Mumbai', magnitude: 4 }],
      ship: async () => { throw new Error('AIS down'); },
      fire: async () => [], aircraft: async () => [],
    });
    expect(result.hits.map(h => h.ruleName)).toEqual(['Quakes']);
    expect(result.deliveries[0]).toMatchObject({ channel: 'telegram', ok: true });
    expect(result.failed_sources).toEqual({ ship: 'AIS down' });
    fetchSpy.mockRestore();
  });
});
