import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { evaluate, matches } from './engine';
import { pointInRing, validRing } from './geo';
import { deliver } from './notify';
import { aircraftEntities, fireEntities, quakeEntities, shipEntities } from './sources';
import { DEDUPE_MS, FileAlertStore, MemoryAlertStore } from './store';
import type { AlertEntity, AlertRule, Ring } from './types';

vi.mock('@/lib/ssrf-guard', () => ({
  validateHost: async (h: string) => (h === '10.0.0.1' || h === 'localhost' ? { ok: false, reason: 'private' } : { ok: true }),
}));

const BOX: Ring = [[72, 18], [73, 18], [73, 19.5], [72, 19.5]]; // around Mumbai
const rule = (over: Partial<AlertRule> = {}): AlertRule => ({
  id: 'r1', name: 'Mumbai port', layer: 'ship', area: BOX, channels: { webhookUrl: 'https://hooks.example.com/x' },
  enabled: true, createdAt: '2026-12-03T00:00:00Z', ...over,
});
const ship = (over: Partial<AlertEntity> = {}): AlertEntity => ({ key: '419000001', layer: 'ship', lat: 18.95, lng: 72.84, title: 'Vessel X', shipType: 'tanker', ...over });

describe('geometry', () => {
  it('finds points inside and outside a ring', () => {
    expect(pointInRing(72.84, 18.95, BOX)).toBe(true);
    expect(pointInRing(80.27, 13.08, BOX)).toBe(false);
  });
  it('validates rings', () => {
    expect(validRing(BOX)).toBe(true);
    expect(validRing([[0, 0], [1, 1]])).toBe(false);
    expect(validRing([[0, 0], [1, 1], [200, 0]])).toBe(false);
  });
});

describe('matching', () => {
  it('needs the same layer, an enabled rule and the filters to pass', () => {
    expect(matches(rule(), ship())).toBe(true);
    expect(matches(rule({ enabled: false }), ship())).toBe(false);
    expect(matches(rule({ layer: 'quake' }), ship())).toBe(false);
    expect(matches(rule({ filter: { shipTypes: ['cargo'] } }), ship())).toBe(false);
    expect(matches(rule({ layer: 'quake', filter: { minMagnitude: 5 } }), { ...ship(), layer: 'quake', magnitude: 4.9 })).toBe(false);
  });
  it('fires once per entity per dedupe window', async () => {
    const store = new MemoryAlertStore();
    const now = Date.parse('2026-12-03T10:00:00Z');
    expect(await evaluate([rule()], [ship()], store, now)).toHaveLength(1);
    expect(await evaluate([rule()], [ship()], store, now + 60_000)).toHaveLength(0);
    expect(await evaluate([rule()], [ship()], store, now + DEDUPE_MS + 1)).toHaveLength(1);
  });
});

describe('FileAlertStore', () => {
  it('persists rules to disk and reads them back', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'skanda-alerts-')), 'alerts.json');
    const a = new FileAlertStore(file);
    await a.saveRule(rule());
    expect(JSON.parse(readFileSync(file, 'utf8')).rules[0].id).toBe('r1');
    const b = new FileAlertStore(file);
    expect((await b.listRules()).map(r => r.name)).toEqual(['Mumbai port']);
    expect(await b.deleteRule('r1')).toBe(true);
    expect(await b.listRules()).toEqual([]);
  });
});

describe('delivery', () => {
  const hit = { ruleId: 'r1', ruleName: 'Mumbai port', entity: ship(), at: '2026-12-03T10:00:00Z' };
  it('posts to Telegram and the webhook', async () => {
    const fetchFn = vi.fn(async () => new Response('{}', { status: 200 }));
    const out = await deliver([hit], [rule({ channels: { telegramChatId: '12345', webhookUrl: 'https://hooks.example.com/x' } })], { fetchFn: fetchFn as unknown as typeof fetch, telegramToken: 'T' });
    expect(out.map(d => [d.channel, d.ok])).toEqual([['telegram', true], ['webhook', true]]);
    const calls = fetchFn.mock.calls as unknown as [string, RequestInit][];
    expect(calls[0][0]).toBe('https://api.telegram.org/botT/sendMessage');
    expect(JSON.parse(String(calls[0][1].body))).toMatchObject({ chat_id: '12345' });
    expect(JSON.parse(String(calls[1][1].body))).toMatchObject({ type: 'skanda.alert', ruleId: 'r1' });
  });
  it('refuses private webhook targets and reports a missing bot token', async () => {
    const fetchFn = vi.fn();
    const out = await deliver([hit], [rule({ channels: { telegramChatId: '1', webhookUrl: 'https://10.0.0.1/hook' } })], { fetchFn: fetchFn as unknown as typeof fetch, telegramToken: '' });
    expect(out.every(d => !d.ok)).toBe(true);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('sources', () => {
  it('maps each feed to entities and skips bad rows', () => {
    expect(quakeEntities([{ id: 'us1', lat: 1, lng: 2, magnitude: 5.2, place: 'Somewhere' }, { lat: 1 }])).toEqual([
      { key: 'us1', layer: 'quake', lat: 1, lng: 2, magnitude: 5.2, title: 'M5.2 Somewhere', url: undefined },
    ]);
    expect(fireEntities([{ lat: 10, lng: 20, date: '2026-12-01' }])[0].key).toBe('10.000,20.000,2026-12-01');
    expect(aircraftEntities({ commercial_flights: [{ lat: 1, lng: 2, icao24: 'abc', callsign: 'AIC101 ' }], military_flights: [{ lat: 1 }] }))
      .toEqual([{ key: 'abc', layer: 'aircraft', lat: 1, lng: 2, callsign: 'AIC101', title: 'Aircraft AIC101' }]);
    expect(shipEntities([{ mmsi: 419000001, lat: 18.9, lng: 72.8, type: 'tanker', name: 'X' }])[0]).toMatchObject({ key: '419000001', shipType: 'tanker' });
  });
});
