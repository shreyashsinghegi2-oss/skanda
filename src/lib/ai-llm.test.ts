import { describe, expect, it, vi } from 'vitest';
import { llmErrorStatus, userLlm } from './ai-llm';
import { ProviderError } from './oi/providers';

const req = (h: Record<string, string>) => new Request('http://localhost/api/ai/analyze', { method: 'POST', headers: h });

describe('userLlm', () => {
  it('is null without provider headers, so the server default answers', () => {
    expect(userLlm(req({}))).toBeNull();
  });

  it('builds a Mistral client from the request, with the default model when none is named', async () => {
    const chat = vi.fn(async () => ({ text: 'ok', input: 1, output: 1 }));
    const make = vi.fn(() => chat);
    const llm = userLlm(req({ 'x-oi-provider': 'mistral', 'x-oi-key': 'abcdefghijklmnopqrstuvwxyz123456' }), make);
    expect(llm && !('error' in llm) && llm.model).toBe('mistral-small-latest');
    expect(make).toHaveBeenCalledWith('mistral', 'abcdefghijklmnopqrstuvwxyz123456', 'mistral-small-latest');
    if (llm && !('error' in llm)) expect(await llm.complete('sys', 'hi')).toBe('ok');
    expect(chat).toHaveBeenCalledWith(expect.objectContaining({ system: 'sys', user: 'hi' }));
  });

  it('honours a chosen model and rejects a missing key or unknown provider', () => {
    const make = vi.fn(() => vi.fn());
    userLlm(req({ 'x-oi-provider': 'mistral', 'x-oi-key': 'abcdefghijklmnopqrstuvwxyz123456', 'x-oi-model': 'mistral-large-latest' }), make);
    expect(make).toHaveBeenCalledWith('mistral', expect.any(String), 'mistral-large-latest');
    expect(userLlm(req({ 'x-oi-provider': 'mistral' }))).toEqual({ error: expect.stringMatching(/key/i) });
    expect(userLlm(req({ 'x-oi-provider': 'skynet', 'x-oi-key': 'abcdefghijklmnop' }))).toEqual({ error: expect.stringMatching(/provider/i) });
  });
});

describe('llmErrorStatus', () => {
  it('maps provider failures to statuses', () => {
    expect(llmErrorStatus(new ProviderError('auth', 'bad key')).status).toBe(401);
    expect(llmErrorStatus(new ProviderError('rate', 'slow')).status).toBe(429);
    expect(llmErrorStatus(new Error('x')).status).toBe(502);
  });
});
