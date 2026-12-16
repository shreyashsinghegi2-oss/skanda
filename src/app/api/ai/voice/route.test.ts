import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const chat = vi.fn(async () => ({ text: '**Namaste.** 6 विमान ट्रैक हो रहे हैं।', input: 10, output: 5 }));
vi.mock('@/lib/oi/providers', async orig => ({ ...(await orig<typeof import('@/lib/oi/providers')>()), createChat: vi.fn(() => chat) }));

import { POST } from './route';

const KEY = 'abcdefghijklmnopqrstuvwxyz123456';
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest('http://localhost/api/ai/voice', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

describe('/api/ai/voice', () => {
  beforeEach(() => chat.mockClear());

  it('answers in the asked language through the reader’s own key, without markdown', async () => {
    const res = await POST(post({ language: 'hi-IN', digest: { flights: { total: 6 } }, section: 'flights', question: 'kitne vimaan?' }, { 'x-oi-provider': 'mistral', 'x-oi-key': KEY }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ language: 'hi-IN', provider: 'mistral' });
    expect(body.text).toBe('Namaste. 6 विमान ट्रैक हो रहे हैं।');
    expect(JSON.stringify(body)).not.toContain(KEY);
    expect(chat).toHaveBeenCalledTimes(1);
  });

  it('asks the browser to fall back when no key is sent', async () => {
    const res = await POST(post({ language: 'en-US', digest: {} }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'NO_KEY' });
    expect(chat).not.toHaveBeenCalled();
  });

  it('rejects a provider without its key and never echoes it', async () => {
    const res = await POST(post({ language: 'en-US', digest: {} }, { 'x-oi-provider': 'mistral' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'BAD_PROVIDER' });
  });
});
