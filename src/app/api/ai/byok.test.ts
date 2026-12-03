import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const chat = vi.fn(async () => ({ text: 'Assessment from Mistral', input: 10, output: 5 }));
vi.mock('@/lib/oi/providers', async orig => ({ ...(await orig<typeof import('@/lib/oi/providers')>()), createChat: vi.fn(() => chat) }));

import { POST as analyze } from './analyze/route';
import { POST as briefing } from './briefing/route';
import { POST as overview } from './overview/route';

const KEY = 'abcdefghijklmnopqrstuvwxyz123456';
const mistral = { 'content-type': 'application/json', 'x-oi-provider': 'mistral', 'x-oi-key': KEY, 'x-forwarded-for': '203.0.113.9' };
const post = (url: string, body: unknown, headers: Record<string, string>) =>
  new NextRequest(`http://localhost${url}`, { method: 'POST', headers, body: JSON.stringify(body) });
const context = { earthquakes: [], news: [], threats: [], cyberAlerts: [], timestamp: '2026-12-03T00:00:00Z' };

describe('/api/ai with a reader-supplied Mistral key', () => {
  beforeEach(() => { chat.mockClear(); vi.unstubAllEnvs(); });

  it('analyze answers through Mistral without any server key', async () => {
    const res = await analyze(post('/api/ai/analyze', { query: 'What is happening?', context }, { ...mistral, 'x-forwarded-for': '203.0.113.10' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ analysis: 'Assessment from Mistral', provider: 'mistral', model: 'mistral-small-latest' });
  });

  it('briefing answers through Mistral', async () => {
    const res = await briefing(post('/api/ai/briefing', { context }, { ...mistral, 'x-forwarded-for': '203.0.113.11' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ briefing: 'Assessment from Mistral', provider: 'mistral' });
  });

  it('overview uses Mistral instead of the heuristic', async () => {
    const res = await overview(post('/api/ai/overview', { mode: 'markets', payload: {} }, { ...mistral, 'x-forwarded-for': '203.0.113.12' }));
    const body = await res.json();
    expect(body).toMatchObject({ generatedBy: 'mistral', model: 'mistral-small-latest', overview: 'Assessment from Mistral' });
  });

  it('never echoes the key, and rejects a provider without one', async () => {
    const res = await analyze(post('/api/ai/analyze', { query: 'q', context }, { 'content-type': 'application/json', 'x-oi-provider': 'mistral', 'x-forwarded-for': '203.0.113.13' }));
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).not.toContain(KEY);
  });
});
