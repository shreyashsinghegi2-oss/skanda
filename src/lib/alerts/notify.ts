/**
 * SKANDA — alert delivery: Telegram bot and generic webhook.
 * The bot token lives only in the server environment (TELEGRAM_BOT_TOKEN).
 * Webhook targets are checked against private/internal addresses first.
 */
import { validateHost } from '@/lib/ssrf-guard';
import { hitText } from './engine';
import type { AlertHit, AlertRule } from './types';

type FetchFn = typeof fetch;

async function post(fetchFn: FetchFn, url: string, body: unknown): Promise<Response> {
  const send = () => fetchFn(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'SKANDA-Alerts/0.1' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10_000), redirect: 'manual',
  });
  let res = await send();
  if (res.status === 429) {
    // One polite retry, honouring Retry-After up to 30 s.
    const wait = Math.min(30, Number(res.headers.get('retry-after')) || 2) * 1000;
    await new Promise(r => setTimeout(r, wait));
    res = await send();
  }
  return res;
}

export async function checkWebhookUrl(raw: string): Promise<string | null> {
  let u: URL;
  try { u = new URL(raw); } catch { return 'webhookUrl is not a URL'; }
  if (u.protocol !== 'https:') return 'webhookUrl must use https';
  if (u.username || u.password) return 'webhookUrl must not contain credentials';
  const v = await validateHost(u.hostname);
  return v.ok ? null : `webhookUrl is not allowed: ${v.reason ?? "private or internal address"}`;
}

export interface Delivery { ruleId: string; channel: 'telegram' | 'webhook'; ok: boolean; status?: number; error?: string }

export async function deliver(hits: AlertHit[], rules: AlertRule[], opts: { fetchFn?: FetchFn; telegramToken?: string } = {}): Promise<Delivery[]> {
  const fetchFn = opts.fetchFn ?? fetch;
  const token = opts.telegramToken ?? process.env.TELEGRAM_BOT_TOKEN;
  const out: Delivery[] = [];
  for (const hit of hits) {
    const rule = rules.find(r => r.id === hit.ruleId);
    if (!rule) continue;
    const { telegramChatId, webhookUrl } = rule.channels;
    if (telegramChatId) {
      if (!token) out.push({ ruleId: rule.id, channel: 'telegram', ok: false, error: 'TELEGRAM_BOT_TOKEN is not set' });
      else {
        try {
          const res = await post(fetchFn, `https://api.telegram.org/bot${token}/sendMessage`, { chat_id: telegramChatId, text: hitText(hit), disable_web_page_preview: true });
          out.push({ ruleId: rule.id, channel: 'telegram', ok: res.ok, status: res.status });
        } catch (e) { out.push({ ruleId: rule.id, channel: 'telegram', ok: false, error: e instanceof Error ? e.message : String(e) }); }
      }
    }
    if (webhookUrl) {
      const bad = await checkWebhookUrl(webhookUrl);
      if (bad) { out.push({ ruleId: rule.id, channel: 'webhook', ok: false, error: bad }); continue; }
      try {
        const res = await post(fetchFn, webhookUrl, { type: 'skanda.alert', ...hit, text: hitText(hit) });
        out.push({ ruleId: rule.id, channel: 'webhook', ok: res.ok, status: res.status });
      } catch (e) { out.push({ ruleId: rule.id, channel: 'webhook', ok: false, error: e instanceof Error ? e.message : String(e) }); }
    }
  }
  return out;
}
