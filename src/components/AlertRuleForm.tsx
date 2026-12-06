'use client';

import { useState } from 'react';
import { BellRing } from 'lucide-react';

/**
 * SKANDA — turn a drawn area into a server-side alert rule (Telegram and/or
 * webhook). The admin token is the one set as ALERTS_ADMIN_TOKEN on this
 * server; it is kept in this browser only and sent with each request.
 */
const TOKEN_KEY = 'skanda.alerts.token';
const LAYERS = [
  { value: 'ship', label: 'Ships' }, { value: 'aircraft', label: 'Aircraft' },
  { value: 'quake', label: 'Earthquakes' }, { value: 'fire', label: 'Fires' },
] as const;

const readToken = () => { try { return localStorage.getItem(TOKEN_KEY) ?? ''; } catch { return ''; } };

export default function AlertRuleForm({ ring, name }: { ring: number[][]; name: string }) {
  const [open, setOpen] = useState(false);
  const [layer, setLayer] = useState<string>('ship');
  const [chatId, setChatId] = useState('');
  const [webhook, setWebhook] = useState('');
  const [minMag, setMinMag] = useState('');
  const [token, setToken] = useState(readToken);
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'error'; text?: string }>({ kind: 'idle' });

  const submit = async () => {
    setState({ kind: 'busy' });
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage blocked */ }
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name, layer, area: ring.map(([lng, lat]) => [lng, lat]),
          filter: layer === 'quake' && minMag ? { minMagnitude: Number(minMag) } : undefined,
          channels: { telegramChatId: chatId || undefined, webhookUrl: webhook || undefined },
        }),
      });
      const body = await res.json().catch(() => ({}));
      setState(res.ok ? { kind: 'ok', text: 'Alert saved. The server checks it on each /api/alerts/check run.' } : { kind: 'error', text: body.error || `Failed (${res.status})` });
    } catch {
      setState({ kind: 'error', text: 'Could not reach the server.' });
    }
  };

  const input = 'w-full bg-black/50 border border-white/10 rounded px-1.5 py-1 text-[10px] font-mono text-white/80 placeholder:text-white/25';
  if (!open) {
    return (
      <button onClick={e => { e.stopPropagation(); setOpen(true); }}
        className="w-full mb-2 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-mono tracking-[0.18em] border border-white/15 text-white/70 hover:bg-white/[0.05] transition">
        <BellRing className="w-3 h-3" /> NOTIFY ME (TELEGRAM / WEBHOOK)
      </button>
    );
  }
  return (
    <div className="mb-2 p-2 rounded border border-white/10 bg-black/30 space-y-1.5" onClick={e => e.stopPropagation()}>
      <div className="text-[9px] font-mono tracking-[0.2em] text-white/40">ALERT WHEN SOMETHING ENTERS THIS AREA</div>
      <select value={layer} onChange={e => setLayer(e.target.value)} className={input} aria-label="Layer to watch">
        {LAYERS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
      </select>
      {layer === 'quake' && <input value={minMag} onChange={e => setMinMag(e.target.value)} inputMode="decimal" placeholder="Minimum magnitude (optional)" className={input} />}
      <input value={chatId} onChange={e => setChatId(e.target.value)} placeholder="Telegram chat id (e.g. -100123…)" className={input} />
      <input value={webhook} onChange={e => setWebhook(e.target.value)} placeholder="Webhook URL (https://…)" className={input} />
      <input value={token} onChange={e => setToken(e.target.value)} type="password" placeholder="Alerts admin token" className={input} autoComplete="off" />
      <div className="flex gap-1.5">
        <button onClick={submit} disabled={state.kind === 'busy' || !token || (!chatId && !webhook)}
          className="flex-1 py-1 rounded text-[10px] font-mono tracking-[0.18em] border border-[var(--gold-primary)]/40 bg-[var(--gold-primary)]/10 text-[var(--gold-primary)] disabled:opacity-40">
          {state.kind === 'busy' ? 'SAVING…' : 'SAVE ALERT'}
        </button>
        <button onClick={() => setOpen(false)} className="px-2 py-1 rounded text-[10px] font-mono text-white/50 hover:text-white/80">CANCEL</button>
      </div>
      {state.text && <p className={`text-[9.5px] font-mono ${state.kind === 'ok' ? 'text-emerald-300/80' : 'text-red-300/80'}`}>{state.text}</p>}
      <p className="text-[8.5px] font-mono text-white/30">Checked server-side from the live feeds; each object alerts once a day. Ships and aircraft carry their feeds&apos; delays.</p>
    </div>
  );
}
