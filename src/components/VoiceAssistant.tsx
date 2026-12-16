'use client';
/**
 * SKANDA Voice: ask the console out loud, hear the live picture back.
 *
 * Pick a language, press Brief me for a spoken summary of what the console is
 * tracking right now and how it could help, or press the mic and ask about it.
 * Speech in and out is the browser's own Web Speech API. Answers come from the
 * reader's own AI engine and key set in OI (sent per request, never stored on
 * the server) and, without one, from SKANDA's built-in briefing, which needs no
 * AI and speaks ten languages.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Mic, MicOff, Square, Volume2 } from 'lucide-react';
import { useDictation } from '@/components/oi/assist/voice';
import { ownAiHeaders } from '@/lib/oi/client';
import { VOICE_LANGUAGES, answerOffline, languageFor, offlineBriefing, summarizeLive } from '@/lib/voice-brief';

const LANG_KEY = 'skanda.voice.lang';

function initialLanguage(): string {
  if (typeof window === 'undefined') return 'en-US';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && VOICE_LANGUAGES.some(l => l.code === saved)) return saved;
  } catch { /* storage blocked */ }
  const nav = (navigator.language || 'en-US').toLowerCase();
  return (VOICE_LANGUAGES.find(l => l.code.toLowerCase() === nav) ?? VOICE_LANGUAGES.find(l => l.code.split('-')[0] === nav.split('-')[0]) ?? VOICE_LANGUAGES[0]).code;
}

/** The best installed voice for a language, if the browser has one. */
function voiceFor(code: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const want = code.toLowerCase();
  const base = want.split('-')[0];
  return voices.find(v => v.lang.toLowerCase() === want)
    ?? voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(`${base}-`) || v.lang.toLowerCase() === base)
    ?? null;
}

type Status = 'idle' | 'thinking' | 'speaking';

export default function VoiceAssistant({ data, spaceWeather, onClose, embedded = false }: {
  data: Record<string, unknown>;
  spaceWeather?: { kp_index?: unknown } | null;
  onClose?: () => void;
  /** Inside another panel (the phone drawer): no glass card of its own. */
  embedded?: boolean;
}) {
  const [lang, setLang] = useState(initialLanguage);
  const [status, setStatus] = useState<Status>('idle');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [note, setNote] = useState('');
  const [voicesReady, setVoicesReady] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const language = languageFor(lang);
  const canTalk = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Voices load asynchronously in Chrome; re-check when they arrive.
  useEffect(() => {
    if (!canTalk) return;
    const update = () => setVoicesReady(n => n + 1);
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, [canTalk]);
  useEffect(() => () => { abort.current?.abort(); if (canTalk) window.speechSynthesis.cancel(); }, [canTalk]);
  useEffect(() => { try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage blocked */ } }, [lang]);

  // Whether the chosen language has a voice on this device (for the hint under the picker).
  const hasVoice = useMemo(() => (voicesReady >= 0 ? voiceFor(lang) !== null : false), [lang, voicesReady]);
  const hasOwnKey = 'x-oi-key' in ownAiHeaders();

  const say = useCallback((text: string, code: string) => {
    setAnswer(text);
    if (!canTalk) { setStatus('idle'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = code;
    const v = voiceFor(code);
    if (v) u.voice = v;
    u.rate = 1;
    u.onend = () => setStatus('idle');
    u.onerror = () => setStatus('idle');
    setStatus('speaking');
    window.speechSynthesis.speak(u);
  }, [canTalk]);

  const respond = useCallback(async (asked: string) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setQuestion(asked);
    setNote('');
    setStatus('thinking');
    const summary = summarizeLive(data, spaceWeather);
    const headers = ownAiHeaders();
    if ('x-oi-key' in headers) {
      try {
        const res = await fetch('/api/ai/voice', { method: 'POST', headers, body: JSON.stringify({ language: lang, summary, question: asked }), signal: ctrl.signal });
        const body = await res.json().catch(() => ({}));
        if (res.ok && typeof body.text === 'string') { say(body.text, lang); return; }
        setNote(`AI answer unavailable (${typeof body.error === 'string' ? body.error : `HTTP ${res.status}`}). Using the built-in briefing.`);
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setNote('Could not reach the AI engine. Using the built-in briefing.');
      }
    } else if (!language.offline) {
      setNote(`The built-in briefing has no ${language.english} yet, so it speaks English. Set your own AI key in OI to hear ${language.english}.`);
    }
    const speakIn = language.offline ? lang : 'en-US';
    say(asked ? answerOffline(asked, summary, speakIn) : offlineBriefing(summary, speakIn), speakIn);
  }, [data, spaceWeather, lang, language, say]);

  const dictation = useDictation(text => { void respond(text); }, lang);

  const stop = () => {
    abort.current?.abort();
    if (canTalk) window.speechSynthesis.cancel();
    setStatus('idle');
  };

  return (
    <div className={`${embedded ? '' : 'skanda-glass rounded-2xl p-4'} w-full text-[var(--text-primary)]`} role="region" aria-label="SKANDA Voice">
      <div className="flex items-center gap-2 mb-3">
        <span className={`flex items-center justify-center w-7 h-7 rounded-lg border ${status === 'speaking' ? 'border-[var(--gold-primary)]/60 text-[var(--gold-primary)] shadow-[0_0_12px_rgba(0,217,255,0.3)]' : 'border-[var(--glass-border)] text-[var(--gold-light)]'}`}>
          <AudioLines className={`w-4 h-4 ${status === 'speaking' ? 'animate-pulse' : ''}`} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ fontFamily: 'var(--font-brand-sub)' }}>SKANDA Voice</div>
          <div className="text-[9.5px] font-mono tracking-[0.12em] text-[var(--text-muted)] truncate">
            {hasOwnKey ? 'ANSWERS FROM YOUR AI KEY · ANY LANGUAGE' : 'BUILT-IN BRIEFING · NO AI KEY NEEDED'}
          </div>
        </div>
        {onClose && <button type="button" onClick={() => { stop(); onClose(); }} aria-label="Close SKANDA Voice" className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs px-1">✕</button>}
      </div>

      <label className="block text-[9px] font-mono tracking-[0.2em] text-[var(--text-muted)] mb-1" htmlFor="skanda-voice-lang">LANGUAGE</label>
      <select id="skanda-voice-lang" value={lang} onChange={e => { stop(); setLang(e.target.value); }}
        className="w-full h-9 px-2.5 rounded-lg bg-[rgba(6,20,38,0.7)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-primary)]/60">
        {VOICE_LANGUAGES.map(l => (
          <option key={l.code} value={l.code}>{l.label}{l.label !== l.english ? ` · ${l.english}` : ''}{l.offline ? '' : ' (AI key)'}</option>
        ))}
      </select>
      {canTalk && !hasVoice && (
        <p className="mt-1 text-[10px] text-[var(--alert-orange)]">This device has no {language.english} voice installed; the answer is shown as text and read by the default voice.</p>
      )}

      <div className="grid grid-cols-2 gap-2 mt-3">
        <button type="button" onClick={() => void respond('')} disabled={status === 'thinking'}
          className="console-launch justify-center h-10 disabled:opacity-50">
          <Volume2 className="w-4 h-4" /> Brief me
        </button>
        {dictation.supported ? (
          <button type="button" onClick={() => (dictation.listening ? dictation.stop() : dictation.start())}
            aria-pressed={dictation.listening}
            className={`console-launch justify-center h-10 ${dictation.listening ? '!text-[#F0F6FF] !bg-[rgba(255,69,69,0.18)] !border-[rgba(255,69,69,0.6)]' : ''}`}>
            {dictation.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />} {dictation.listening ? 'Listening' : 'Ask'}
          </button>
        ) : (
          <button type="button" disabled title="This browser has no speech recognition (Chrome, Edge and Safari do)" className="console-launch justify-center h-10 opacity-40">
            <MicOff className="w-4 h-4" /> No mic
          </button>
        )}
      </div>

      {(dictation.listening || dictation.heard) && (
        <p className="mt-3 text-[11px] text-[var(--gold-light)] italic">“{dictation.heard || '…'}”</p>
      )}
      {dictation.error && <p className="mt-2 text-[10px] text-[var(--alert-orange)]">{dictation.error}</p>}

      {(question || answer || status === 'thinking') && (
        <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-[rgba(6,20,38,0.55)] p-3 max-h-[240px] overflow-y-auto styled-scrollbar" aria-live="polite">
          {question && <p className="text-[10.5px] text-[var(--text-muted)] mb-1.5"><span className="font-mono tracking-[0.14em]">YOU · </span>{question}</p>}
          {status === 'thinking' ? (
            <p className="text-[11px] font-mono tracking-[0.16em] text-[var(--gold-light)] animate-pulse">READING THE LIVE DATA…</p>
          ) : (
            <p dir={lang.startsWith('ar') ? 'rtl' : 'auto'} className="text-[12px] leading-relaxed text-[var(--text-secondary)]">{answer}</p>
          )}
        </div>
      )}
      {note && <p className="mt-2 text-[10px] text-[var(--text-muted)]">{note}</p>}

      {status === 'speaking' && (
        <button type="button" onClick={stop} className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.16em] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
          <Square className="w-3 h-3" /> STOP SPEAKING
        </button>
      )}
      <p className="mt-3 text-[9px] leading-snug text-[var(--text-muted)]/80">
        Speech uses your browser&apos;s voice service. Figures come from the feeds on this console, some of which are delayed or approximate.
      </p>
    </div>
  );
}
