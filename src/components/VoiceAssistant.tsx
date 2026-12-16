'use client';
/**
 * SKANDA Voice Insights: spoken analysis of the live console, in the reader's
 * language. SKANDA is part of Arthamind (Artha Bench), and every insight opens
 * by saying so, with SKANDA's full form.
 *
 * Pick a language, a voice and a speed, then press Complete overview, a topic
 * (why SKANDA exists, how it helps, how it works, markets and geopolitics, free
 * data sources), one of the live features (flights, ships, weather and so on),
 * or the mic to ask a question. Each press reads the live data the console
 * holds at that moment.
 *
 * Speech is spoken one sentence at a time with short pauses between sentences
 * and longer ones between topics, so it sounds like someone talking you
 * through the picture rather than a text being read out. The caption shows the
 * sentence being said.
 *
 * Answers come from the reader's own AI engine and key set in OI (sent per
 * request, never stored on the server), or without one from SKANDA's built-in
 * scripts: full in English, Hindi and Marathi, short in eight more.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioLines, Mic, MicOff, Pause, Play, Square, Plane, Ship, Satellite, Activity, CloudLightning, Flame, Swords,
  ShieldAlert, Sun, Database, Info, Radio, Users, Cpu, TrendingUp,
} from 'lucide-react';
import { useDictation } from '@/components/oi/assist/voice';
import { ownAiHeaders } from '@/lib/oi/client';
import {
  VOICE_LANGUAGES, briefing, digestLive, languageFor, sectionForQuestion, sectionTitle, splitSentences, type Section,
} from '@/lib/voice-brief';

const SETTINGS_KEY = 'skanda.voice.settings';

interface Settings { lang: string; rate: number; pitch: number; volume: number; voices: Record<string, string> }
const DEFAULTS: Settings = { lang: 'en-IN', rate: 0.85, pitch: 1, volume: 1, voices: {} };

function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') as Partial<Settings> | null;
    if (s && typeof s === 'object') {
      return {
        lang: VOICE_LANGUAGES.some(l => l.code === s.lang) ? s.lang! : DEFAULTS.lang,
        rate: typeof s.rate === 'number' ? Math.min(1.5, Math.max(0.5, s.rate)) : DEFAULTS.rate,
        pitch: typeof s.pitch === 'number' ? Math.min(1.5, Math.max(0.5, s.pitch)) : DEFAULTS.pitch,
        volume: typeof s.volume === 'number' ? Math.min(1, Math.max(0.1, s.volume)) : DEFAULTS.volume,
        voices: s.voices && typeof s.voices === 'object' ? s.voices : {},
      };
    }
  } catch { /* storage blocked or corrupt */ }
  const nav = (navigator.language || 'en-IN').toLowerCase();
  const lang = (VOICE_LANGUAGES.find(l => l.code.toLowerCase() === nav) ?? VOICE_LANGUAGES.find(l => l.code.split('-')[0] === nav.split('-')[0]) ?? VOICE_LANGUAGES[0]).code;
  return { ...DEFAULTS, lang };
}

const canTalk = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Installed voices for a language, best matches first. */
function voicesFor(code: string): SpeechSynthesisVoice[] {
  if (!canTalk()) return [];
  const want = code.toLowerCase();
  const base = want.split('-')[0];
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');
  const all = window.speechSynthesis.getVoices();
  const exact = all.filter(v => norm(v) === want);
  const near = all.filter(v => norm(v) !== want && (norm(v).startsWith(`${base}-`) || norm(v) === base));
  // Natural / neural / Google voices sound least robotic: put them first.
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|google|premium|enhanced/i.test(v.name) ? 0 : 1);
  return [...exact.sort((a, b) => score(a) - score(b)), ...near.sort((a, b) => score(a) - score(b))];
}

const PAUSE_SENTENCE = 260;
const PAUSE_PARAGRAPH = 750;

/** Speaks paragraphs of sentences one at a time, with pauses, and reports where it is. */
function useSpeaker() {
  const [status, setStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [current, setCurrent] = useState<{ index: number; total: number; text: string }>({ index: 0, total: 0, text: '' });
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const utter = useRef<SpeechSynthesisUtterance | null>(null); // held so Chrome does not drop it mid-sentence

  const stop = useCallback(() => {
    run.current++;
    if (timer.current) clearTimeout(timer.current);
    if (canTalk()) window.speechSynthesis.cancel();
    setStatus('idle');
  }, []);

  const speak = useCallback((paragraphs: string[][], opts: { lang: string; voice: SpeechSynthesisVoice | null; rate: number; pitch: number; volume: number }) => {
    stop();
    const items = paragraphs.flatMap((p, pi) => p.map((text, si) => ({ text, pause: si === p.length - 1 && pi < paragraphs.length - 1 ? PAUSE_PARAGRAPH : PAUSE_SENTENCE })));
    if (!items.length) return;
    const id = ++run.current;
    if (!canTalk()) { setCurrent({ index: items.length, total: items.length, text: items.map(i => i.text).join(' ') }); return; }
    setStatus('speaking');
    const say = (i: number) => {
      if (id !== run.current) return;
      if (i >= items.length) { setStatus('idle'); return; }
      setCurrent({ index: i + 1, total: items.length, text: items[i].text });
      const u = new SpeechSynthesisUtterance(items[i].text);
      u.lang = opts.lang;
      if (opts.voice) u.voice = opts.voice;
      u.rate = opts.rate;
      u.pitch = opts.pitch;
      u.volume = opts.volume;
      const next = () => { if (id === run.current) timer.current = setTimeout(() => say(i + 1), items[i].pause); };
      u.onend = next;
      u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') return; next(); };
      utter.current = u;
      window.speechSynthesis.speak(u);
    };
    say(0);
  }, [stop]);

  const pause = useCallback(() => { if (canTalk()) { window.speechSynthesis.pause(); setStatus('paused'); } }, []);
  const resume = useCallback(() => { if (canTalk()) { window.speechSynthesis.resume(); setStatus('speaking'); } }, []);

  useEffect(() => () => stop(), [stop]);
  return { status, current, speak, stop, pause, resume };
}

type Topic = Exclude<Section, 'overall'>;
type Icon = React.ComponentType<{ className?: string }>;
/** Buttons, in groups: the platform story, then the market link, then each live feature. */
const GROUPS: { label: string; items: { id: Topic; icon: Icon }[] }[] = [
  { label: 'ABOUT SKANDA', items: [
    { id: 'about', icon: Info }, { id: 'help', icon: Users }, { id: 'tech', icon: Cpu }, { id: 'data', icon: Database },
  ] },
  { label: 'MARKETS · RESEARCH, NOT ADVICE', items: [{ id: 'markets', icon: TrendingUp }] },
  { label: 'LIVE FEATURES', items: [
    { id: 'flights', icon: Plane }, { id: 'ships', icon: Ship }, { id: 'satellites', icon: Satellite }, { id: 'quakes', icon: Activity },
    { id: 'weather', icon: CloudLightning }, { id: 'fires', icon: Flame }, { id: 'conflicts', icon: Swords }, { id: 'cyber', icon: ShieldAlert },
    { id: 'space', icon: Sun },
  ] },
];

export default function VoiceAssistant({ data, spaceWeather, onClose, embedded = false }: {
  data: Record<string, unknown>;
  spaceWeather?: { kp_index?: unknown } | null;
  onClose?: () => void;
  /** Inside another panel (the phone drawer): no glass card of its own. */
  embedded?: boolean;
}) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [active, setActive] = useState<Section | 'ask' | null>(null);
  const [thinking, setThinking] = useState(false);
  const [question, setQuestion] = useState('');
  const [fullText, setFullText] = useState('');
  const [showText, setShowText] = useState(false);
  const [note, setNote] = useState('');
  const abort = useRef<AbortController | null>(null);
  const speaker = useSpeaker();
  const { speak, stop: stopSpeaking } = speaker;
  const language = languageFor(settings.lang);
  const hasOwnKey = 'x-oi-key' in ownAiHeaders();

  useEffect(() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage blocked */ } }, [settings]);

  // Voices load asynchronously in Chrome; list them again when they arrive or the language changes.
  useEffect(() => {
    if (!canTalk()) return;
    const update = () => setVoices(voicesFor(settings.lang));
    update();
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, [settings.lang]);
  useEffect(() => () => abort.current?.abort(), []);

  const chosenVoice = voices.find(v => v.voiceURI === settings.voices[settings.lang]) ?? voices[0] ?? null;

  const speakParagraphs = useCallback((paragraphs: string[][], code: string) => {
    setFullText(paragraphs.map(p => p.join(' ')).join('\n\n'));
    const voice = code === settings.lang ? chosenVoice : (voicesFor(code)[0] ?? null);
    speak(paragraphs, { lang: code, voice, rate: settings.rate, pitch: settings.pitch, volume: settings.volume });
  }, [settings, chosenVoice, speak]);

  const run = useCallback(async (section: Section, asked = '') => {
    abort.current?.abort();
    stopSpeaking();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setActive(asked ? 'ask' : section);
    setQuestion(asked);
    setNote('');
    const digest = digestLive(data, spaceWeather);
    const headers = ownAiHeaders();
    if ('x-oi-key' in headers) {
      setThinking(true);
      try {
        const res = await fetch('/api/ai/voice', { method: 'POST', headers, body: JSON.stringify({ language: settings.lang, digest, section, question: asked }), signal: ctrl.signal });
        const body = await res.json().catch(() => ({}));
        setThinking(false);
        if (res.ok && typeof body.text === 'string') {
          speakParagraphs(body.text.split(/\n{2,}/).map(splitSentences).filter((p: string[]) => p.length), settings.lang);
          return;
        }
        setNote(`AI answer unavailable (${typeof body.error === 'string' ? body.error : `HTTP ${res.status}`}). Using the built-in insight.`);
      } catch (e) {
        setThinking(false);
        if ((e as Error).name === 'AbortError') return;
        setNote('Could not reach the AI engine. Using the built-in insight.');
      }
    }
    if (language.offline === 'ai') setNote(`The built-in insights have no ${language.english} yet, so it speaks English. Set your own AI key in OI to hear ${language.english}.`);
    const code = language.offline === 'ai' ? 'en-IN' : settings.lang;
    speakParagraphs(briefing(asked ? sectionForQuestion(asked) : section, digest, code), code);
  }, [data, spaceWeather, settings.lang, language, stopSpeaking, speakParagraphs]);

  const dictation = useDictation(text => { void run('overall', text); }, settings.lang);

  const stopAll = () => { abort.current?.abort(); setThinking(false); stopSpeaking(); };
  const set = (patch: Partial<Settings>) => setSettings(s => ({ ...s, ...patch }));
  const busy = thinking || speaker.status !== 'idle';
  const titleLang = language.offline === 'full' ? settings.lang : 'en-IN';

  return (
    <div className={`${embedded ? '' : 'skanda-glass rounded-2xl p-4 max-h-[min(78vh,720px)] overflow-y-auto styled-scrollbar'} w-full text-[var(--text-primary)]`} role="region" aria-label="SKANDA Voice Insights">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className={`flex items-center justify-center w-7 h-7 rounded-lg border ${speaker.status === 'speaking' ? 'border-[var(--gold-primary)]/60 text-[var(--gold-primary)] shadow-[0_0_12px_rgba(0,217,255,0.3)]' : 'border-[var(--glass-border)] text-[var(--gold-light)]'}`}>
          <AudioLines className={`w-4 h-4 ${speaker.status === 'speaking' ? 'animate-pulse' : ''}`} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ fontFamily: 'var(--font-brand-sub)' }}>SKANDA Voice Insights</div>
          <div className="text-[9.5px] font-mono tracking-[0.12em] text-[var(--text-muted)] truncate">
            PART OF ARTHAMIND · {hasOwnKey ? 'YOUR AI KEY · ANY LANGUAGE' : 'BUILT-IN · NO AI KEY NEEDED'}
          </div>
        </div>
        {onClose && <button type="button" onClick={() => { stopAll(); onClose(); }} aria-label="Close SKANDA Voice Insights" className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs px-1">✕</button>}
      </div>
      <p className="-mt-1.5 mb-3 text-[9.5px] leading-snug text-[var(--text-muted)]">
        <span className="text-[var(--gold-light)]">S</span>patio-temporal <span className="text-[var(--gold-light)]">K</span>nowledge <span className="text-[var(--gold-light)]">A</span>ggregation <span className="text-[var(--gold-light)]">N</span>etwork for <span className="text-[var(--gold-light)]">D</span>etection and <span className="text-[var(--gold-light)]">A</span>nalysis. The live world view of Arthamind, Artha Bench&apos;s AI-powered financial intelligence platform.
      </p>

      {/* Sound settings */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="block text-[9px] font-mono tracking-[0.2em] text-[var(--text-muted)] mb-1">LANGUAGE</span>
          <select value={settings.lang} onChange={e => { stopAll(); set({ lang: e.target.value }); }} aria-label="Language"
            className="w-full h-8 px-2 rounded-lg bg-[rgba(6,20,38,0.7)] border border-[var(--glass-border)] text-[11.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-primary)]/60">
            {VOICE_LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.label}{l.offline === 'ai' ? ' (AI key)' : ''}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-[9px] font-mono tracking-[0.2em] text-[var(--text-muted)] mb-1">VOICE</span>
          <select value={chosenVoice?.voiceURI ?? ''} disabled={!voices.length} aria-label="Voice"
            onChange={e => set({ voices: { ...settings.voices, [settings.lang]: e.target.value } })}
            className="w-full h-8 px-2 rounded-lg bg-[rgba(6,20,38,0.7)] border border-[var(--glass-border)] text-[11.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-primary)]/60 disabled:opacity-50">
            {voices.length ? voices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name.replace(/^(Microsoft|Google)\s+/, '')}</option>) : <option value="">Default voice</option>}
          </select>
        </label>
      </div>
      {canTalk() && !voices.length && (
        <p className="mt-1 text-[10px] text-[var(--alert-orange)]">This device has no {language.english} voice installed. You will see the words, read in the default voice. On Windows add it in Settings, Time &amp; language, Speech; on Android, in Text-to-speech settings.</p>
      )}

      <div className="grid grid-cols-3 gap-3 mt-2.5">
        {([
          ['SPEED', 'rate', 0.5, 1.5, 0.05, `${settings.rate.toFixed(2)}×`],
          ['PITCH', 'pitch', 0.5, 1.5, 0.05, settings.pitch.toFixed(2)],
          ['VOLUME', 'volume', 0.1, 1, 0.05, `${Math.round(settings.volume * 100)}%`],
        ] as const).map(([label, key, min, max, step, shown]) => (
          <label key={key} className="block">
            <span className="flex justify-between text-[9px] font-mono tracking-[0.16em] text-[var(--text-muted)] mb-1"><span>{label}</span><span className="text-[var(--gold-light)]">{shown}</span></span>
            <input type="range" min={min} max={max} step={step} value={settings[key]} aria-label={label.toLowerCase()}
              onChange={e => set({ [key]: Number(e.target.value) } as Partial<Settings>)}
              className="skanda-range" />
          </label>
        ))}
      </div>
      <p className="mt-1 text-[9px] text-[var(--text-muted)]">Changes apply from the next insight. 0.85× is a calm speaking pace.</p>

      {/* Complete overview + ask */}
      <div className="grid grid-cols-[1fr_auto] gap-2 mt-3">
        <button type="button" onClick={() => void run('overall')} disabled={thinking} aria-pressed={active === 'overall' && busy}
          className="console-launch justify-center h-11 disabled:opacity-50">
          <Radio className="w-4 h-4" /> {sectionTitle('overall', titleLang)}
        </button>
        {dictation.supported ? (
          <button type="button" onClick={() => (dictation.listening ? dictation.stop() : dictation.start())} aria-pressed={dictation.listening}
            title="Ask a question out loud" aria-label={dictation.listening ? 'Stop listening' : 'Ask a question'}
            className={`console-launch justify-center h-11 w-11 !px-0 ${dictation.listening ? '!text-[#F0F6FF] !bg-[rgba(255,69,69,0.18)] !border-[rgba(255,69,69,0.6)]' : ''}`}>
            {dictation.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        ) : (
          <button type="button" disabled title="This browser has no speech recognition (Chrome, Edge and Safari do)" className="console-launch justify-center h-11 w-11 !px-0 opacity-40" aria-label="No microphone support">
            <MicOff className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* One button per topic, in groups */}
      {GROUPS.map(group => (
        <div key={group.label} className="mt-2.5">
          <div className="text-[8.5px] font-mono tracking-[0.2em] text-[var(--text-muted)] mb-1">{group.label}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {group.items.map(({ id, icon: Icon }) => (
              <button key={id} type="button" onClick={() => void run(id)} disabled={thinking}
                data-active={active === id && busy}
                className={`skanda-voice-chip ${group.items.length === 1 ? 'col-span-2' : ''}`}>
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="leading-tight">{sectionTitle(id, titleLang)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      {(dictation.listening || dictation.heard) && (
        <p className="mt-3 text-[11px] text-[var(--gold-light)] italic">“{dictation.heard || '…'}”</p>
      )}
      {dictation.error && <p className="mt-2 text-[10px] text-[var(--alert-orange)]">{dictation.error}</p>}

      {/* Now speaking */}
      {(thinking || fullText) && (
        <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-[rgba(6,20,38,0.55)] p-3" aria-live="polite">
          {question && <p className="text-[10.5px] text-[var(--text-muted)] mb-1.5"><span className="font-mono tracking-[0.14em]">YOU · </span>{question}</p>}
          {thinking ? (
            <p className="text-[11px] font-mono tracking-[0.16em] text-[var(--gold-light)] animate-pulse">READING THE LIVE DATA…</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-1.5 text-[9px] font-mono tracking-[0.16em] text-[var(--text-muted)]">
                <span>{speaker.status === 'speaking' ? 'SPEAKING' : speaker.status === 'paused' ? 'PAUSED' : 'DONE'}{speaker.current.total ? ` · ${speaker.current.index} / ${speaker.current.total}` : ''}</span>
                <span className="flex items-center gap-2">
                  {speaker.status === 'speaking' && <button type="button" onClick={speaker.pause} className="hover:text-[var(--text-primary)] inline-flex items-center gap-1"><Pause className="w-3 h-3" />PAUSE</button>}
                  {speaker.status === 'paused' && <button type="button" onClick={speaker.resume} className="hover:text-[var(--text-primary)] inline-flex items-center gap-1"><Play className="w-3 h-3" />RESUME</button>}
                  {speaker.status !== 'idle' && <button type="button" onClick={stopAll} className="hover:text-[var(--text-primary)] inline-flex items-center gap-1"><Square className="w-3 h-3" />STOP</button>}
                </span>
              </div>
              {speaker.current.total > 0 && (
                <div className="h-[2px] rounded-full bg-[rgba(145,167,189,0.15)] mb-2 overflow-hidden">
                  <div className="h-full bg-[var(--gold-primary)] transition-all duration-500" style={{ width: `${(speaker.current.index / speaker.current.total) * 100}%` }} />
                </div>
              )}
              <p dir={settings.lang.startsWith('ar') ? 'rtl' : 'auto'} className="text-[13px] leading-relaxed text-[#F0F6FF] min-h-[3.2em]">
                {speaker.current.text || fullText}
              </p>
              <button type="button" onClick={() => setShowText(v => !v)} className="mt-2 text-[9px] font-mono tracking-[0.16em] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                {showText ? 'HIDE FULL TEXT' : 'SHOW FULL TEXT'}
              </button>
              {showText && <p dir="auto" className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line max-h-[200px] overflow-y-auto styled-scrollbar">{fullText}</p>}
            </>
          )}
        </div>
      )}
      {note && <p className="mt-2 text-[10px] text-[var(--text-muted)]">{note}</p>}

      <p className="mt-3 text-[9px] leading-snug text-[var(--text-muted)]/80">
        Speech uses your browser&apos;s voices. Figures come from the free feeds on this console at the moment you press, and some are delayed or approximate. Market insights are research and analysis, not investment advice.
      </p>
    </div>
  );
}
