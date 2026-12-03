/**
 * SKANDA — one text-generation interface for the /api/ai endpoints.
 *
 * A reader can bring their own key for any OI provider (Mistral, OpenAI,
 * Anthropic, Google, OpenRouter, Groq, …) by sending the same headers OI uses:
 *   X-OI-Provider: mistral   X-OI-Key: <key>   X-OI-Model: mistral-small-latest (optional)
 * The key is used for this one request and never stored or logged. Without
 * those headers the routes fall back to the server's Gemini keys as before.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ProviderError, createChat, providerInfo, type ChatFn, type ProviderId } from '@/lib/oi/providers';
import { credentials } from '@/lib/oi/service';

export interface Llm {
  provider: string;
  model: string;
  complete(system: string, prompt: string): Promise<string>;
}

export function geminiLlm(apiKey: string, model = 'gemini-2.0-flash'): Llm {
  const client = new GoogleGenerativeAI(apiKey);
  return {
    provider: 'google', model,
    async complete(system, prompt) {
      const m = client.getGenerativeModel({ model, systemInstruction: system });
      return (await m.generateContent(prompt)).response.text();
    },
  };
}

export function chatLlm(provider: ProviderId, model: string, chat: ChatFn): Llm {
  return {
    provider, model,
    async complete(system, user) {
      const out = await chat({ system, user, json: false, maxTokens: 2_000, temperature: 0.3, timeoutMs: 55_000 });
      return out.text;
    },
  };
}

/**
 * The reader's own provider, if the request names one.
 * null: no provider headers (use the server's default).
 * { error }: headers present but unusable, answer 400.
 */
export function userLlm(req: Request, makeChat: typeof createChat = createChat): Llm | { error: string } | null {
  const creds = credentials(req);
  if ('error' in creds) return { error: creds.error };
  if (!creds.provider) return null;
  const info = providerInfo(creds.provider);
  if (info.needsKey && !creds.key) return { error: `Send your ${info.name} key in X-OI-Key.` };
  const model = creds.model || info.defaultModel;
  return chatLlm(creds.provider, model, makeChat(creds.provider, creds.key ?? '', model));
}

/** A provider failure as an HTTP status and a message that never contains the key. */
export function llmErrorStatus(err: unknown): { status: number; error: string; code: string } {
  if (err instanceof ProviderError) {
    const status = err.code === 'auth' ? 401 : err.code === 'quota' ? 402 : err.code === 'rate' ? 429 : err.code === 'bad_request' || err.code === 'model' ? 400 : 502;
    return { status, error: err.message, code: err.code.toUpperCase() };
  }
  return { status: 502, error: 'The AI provider failed.', code: 'UPSTREAM' };
}
