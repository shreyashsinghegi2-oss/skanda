'use client';

/**
 * The first-visit introduction on /about. One page that covers SKANDA,
 * ArthaMind and Artha Bench Pro: a short hello, the problem, the three parts
 * and what each is for, every map layer tied to money, and who it helps. In
 * English, Hindi and Marathi.
 *
 * "Listen" narrates it with the browser's own speech voices, preferring a
 * natural female voice per language (see lib/landing/intro-voice.ts), at a
 * speed the visitor picks. Behind the text, the cube field wobbles and faint
 * flights and satellites drift across like a watermark. "Skip intro" and
 * Escape always close it.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Bus, Camera, Cloud, Code2, Coins, ExternalLink, FlaskConical, LineChart, Moon, Pause, Plane,
  Play, Satellite, Ship, Square, Telescope, TriangleAlert, Users, X,
} from 'lucide-react';
import { BackgroundCubesGrid } from '@/components/ui/background-cubes-grid';
import { INTRO, introPassages, type AudienceIcon, type FeatureIcon, type IntroLang } from '@/lib/landing/intro-content';
import { DEFAULT_SPEED, SPEEDS, clampRate, pickVoice } from '@/lib/landing/intro-voice';
import { ARTHAMIND_URL } from '@/lib/arthamind';

/* A warm paper-and-ink palette with ArthaMind's green, instead of the neon-on-navy look. */
const PAPER = '#F6F2E9';
const INK = '#1C2520';
const MUTED = '#55615A';
const GREEN = '#0C7A4D';
const GREEN_DARK = '#09603C';
const AMBER = '#B06A12';
const LINE = 'rgba(28,37,32,0.12)';

const SUB_FONT = { fontFamily: 'var(--font-brand-sub, "Exo 2"), system-ui, sans-serif' };
const BRAND_FONT = { fontFamily: 'var(--font-brand, Orbitron), sans-serif' };
const LANGS: IntroLang[] = ['en', 'hi', 'mr'];

const FEATURE_ICON: Record<FeatureIcon, ReactNode> = {
  weather: <Cloud className="h-5 w-5" />,
  flights: <Plane className="h-5 w-5" />,
  ships: <Ship className="h-5 w-5" />,
  buses: <Bus className="h-5 w-5" />,
  satellites: <Satellite className="h-5 w-5" />,
  cameras: <Camera className="h-5 w-5" />,
  hazards: <TriangleAlert className="h-5 w-5" />,
  daynight: <Moon className="h-5 w-5" />,
};
const AUDIENCE_ICON: Record<AudienceIcon, ReactNode> = {
  people: <Users className="h-5 w-5" />,
  tech: <Code2 className="h-5 w-5" />,
  research: <FlaskConical className="h-5 w-5" />,
  space: <Telescope className="h-5 w-5" />,
  quant: <LineChart className="h-5 w-5" />,
  crypto: <Coins className="h-5 w-5" />,
};

const PLANE = 'M12 1.5l1.4 7 8.6 4.5v2l-8.6-2.4-.4 6.4 3 2.2v1.4l-4-1-4 1v-1.4l3-2.2-.4-6.4L2 15v-2l8.6-4.5z';

/** Faint flights on great-circle-like arcs and satellites on orbits, drifting behind the text. */
function Watermark({ still }: { still: boolean }) {
  const flights = [
    { d: 'M -60 620 Q 500 260 1260 420', dur: 38 },
    { d: 'M 1260 180 Q 700 420 -60 300', dur: 46 },
    { d: 'M -60 860 Q 640 560 1260 760', dur: 54 },
  ];
  const orbits = [
    { rx: 520, ry: 150, rot: -14, dur: 60 },
    { rx: 380, ry: 120, rot: 22, dur: 44 },
  ];
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">
      <g stroke={INK} strokeOpacity="0.1" fill="none" strokeDasharray="4 8">
        {flights.map(f => <path key={f.d} d={f.d} />)}
        {orbits.map(o => <ellipse key={o.rx} cx="600" cy="450" rx={o.rx} ry={o.ry} transform={`rotate(${o.rot} 600 450)`} />)}
      </g>
      {flights.map((f, i) => (
        <g key={`p${i}`} opacity="0.2" fill={INK}>
          <g transform="translate(-12 -12) scale(1.1)"><path d={PLANE} transform="rotate(90 12 12)" /></g>
          {!still && <animateMotion dur={`${f.dur}s`} repeatCount="indefinite" rotate="auto" path={f.d} begin={`-${i * 9}s`} />}
        </g>
      ))}
      {orbits.map((o, i) => (
        <g key={`s${i}`} transform={`rotate(${o.rot} 600 450)`}>
          <g opacity="0.2" fill={INK}>
            <rect x="-4" y="-4" width="8" height="8" rx="1" />
            <rect x="-16" y="-2.5" width="9" height="5" />
            <rect x="7" y="-2.5" width="9" height="5" />
            {!still && (
              <animateMotion dur={`${o.dur}s`} repeatCount="indefinite" begin={`-${i * 13}s`}
                path={`M ${600 - o.rx} 450 a ${o.rx} ${o.ry} 0 1 0 ${o.rx * 2} 0 a ${o.rx} ${o.ry} 0 1 0 -${o.rx * 2} 0`} />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}

type Status = 'idle' | 'speaking' | 'paused';

/** Reads passages one by one, so a long intro isn't cut off and a new speed applies straight away. */
function useNarrator(lang: string) {
  const [status, setStatus] = useState<Status>('idle');
  const [index, setIndex] = useState(0);
  const [rate, setRateState] = useState<number>(DEFAULT_SPEED);
  const [total, setTotal] = useState(0);
  const next = useRef<(i: number, id: number) => void>(() => {});
  const passages = useRef<string[]>([]);
  const run = useRef(0);
  const rateRef = useRef<number>(DEFAULT_SPEED);
  const at = useRef(0);
  const held = useRef<SpeechSynthesisUtterance | null>(null); // kept so Chrome doesn't drop it mid-sentence
  const can = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speakFrom = useCallback((i: number, id: number) => {
    const synth = window.speechSynthesis;
    if (id !== run.current) return;
    if (i >= passages.current.length) { setStatus('idle'); setIndex(0); return; }
    at.current = i;
    setIndex(i);
    const u = new SpeechSynthesisUtterance(passages.current[i]);
    const voice = pickVoice(synth.getVoices(), lang);
    u.lang = voice?.lang ?? lang;
    if (voice) u.voice = voice;
    u.rate = rateRef.current;
    u.pitch = 1.05;
    u.onend = () => { if (id === run.current) window.setTimeout(() => next.current(i + 1, id), 320); };
    u.onerror = e => { if (id === run.current && e.error !== 'interrupted' && e.error !== 'canceled') setStatus('idle'); };
    held.current = u;
    synth.speak(u);
  }, [lang]);
  useEffect(() => { next.current = speakFrom; }, [speakFrom]);

  const start = useCallback((list: string[], from = 0) => {
    if (!can) return;
    const synth = window.speechSynthesis;
    const id = ++run.current;
    synth.cancel();
    passages.current = list;
    setTotal(list.length);
    setStatus('speaking');
    /* Voices load asynchronously on first use; wait briefly so the right voice is picked. */
    if (synth.getVoices().length === 0) {
      let started = false;
      const go = () => { if (!started) { started = true; synth.removeEventListener('voiceschanged', go); speakFrom(from, id); } };
      synth.addEventListener('voiceschanged', go);
      window.setTimeout(go, 800);
    } else speakFrom(from, id);
  }, [can, speakFrom]);

  const stop = useCallback(() => {
    run.current++;
    if (can) window.speechSynthesis.cancel();
    setStatus('idle');
    setIndex(0);
  }, [can]);

  const pause = useCallback(() => { window.speechSynthesis.pause(); setStatus('paused'); }, []);
  const resume = useCallback(() => { window.speechSynthesis.resume(); setStatus('speaking'); }, []);

  const setRate = useCallback((r: number) => {
    const next = clampRate(r);
    rateRef.current = next;
    setRateState(next);
    /* Re-read the current passage at the new speed. */
    if (status === 'speaking') start(passages.current, at.current);
  }, [start, status]);

  useEffect(() => () => { run.current++; if (can) window.speechSynthesis.cancel(); }, [can]);

  return { can, status, index, total, rate, start, stop, pause, resume, setRate };
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border bg-white/90 p-6 shadow-[0_1px_0_rgba(28,37,32,0.04)] ${className}`} style={{ borderColor: LINE }}>{children}</section>;
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="text-[19px] font-bold leading-snug" style={{ ...SUB_FONT, color: INK }}>{children}</h3>;
}

export default function IntroOverlay({ onClose }: { onClose: () => void }) {
  const [lang, setLang] = useState<IntroLang>('en');
  const skipRef = useRef<HTMLButtonElement>(null);
  const c = INTRO[lang];
  const still = useReducedMotion() ?? false;
  const voice = useNarrator(c.speechLang);
  const { stop } = voice;

  useEffect(() => {
    skipRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const changeLang = (l: IntroLang) => { stop(); setLang(l); };
  const progress = voice.status === 'idle' || voice.total === 0 ? 0 : (voice.index + 1) / voice.total;

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-labelledby="skanda-intro-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[90] overflow-y-auto"
      style={{ background: PAPER, color: INK }}
    >
      {/* the wobbling cube field and the drifting watermark */}
      <div aria-hidden className="pointer-events-none fixed inset-0 opacity-70">
        <BackgroundCubesGrid cellSize={130} topColor={PAPER} leftColor="#E7E0D0" rightColor="#D6CCB6" glowColor={GREEN} glow={0.25} amplitude={0.9} idleDelay={0.2} />
      </div>
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(ellipse at 50% 35%, ${PAPER}E6 0%, ${PAPER}B3 55%, ${PAPER}40 100%)` }} />
      <div aria-hidden className="pointer-events-none fixed inset-0"><Watermark still={still} /></div>

      {/* top bar: always visible */}
      <div className="sticky top-0 z-10 border-b backdrop-blur" style={{ borderColor: LINE, background: `${PAPER}EB` }}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2.5 px-5 py-3 sm:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand emblem */}
          <img src="/brand/skanda-emblem.png" alt="" width={30} height={30} className="h-[30px] w-[30px]" />
          <span className="text-sm font-bold tracking-[0.22em]" style={BRAND_FONT}>SKANDA</span>
          <div className="ml-auto flex items-center gap-0.5 rounded-full border bg-white p-0.5" style={{ borderColor: LINE }} role="group" aria-label="Language">
            {LANGS.map(l => (
              <button key={l} type="button" onClick={() => changeLang(l)} aria-pressed={lang === l}
                className="rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors"
                style={lang === l ? { background: INK, color: '#fff' } : { color: MUTED }}>
                {INTRO[l].langName}
              </button>
            ))}
          </div>
          {voice.can && (
            <div className="flex items-center gap-1.5">
              {voice.status === 'idle' && (
                <button type="button" onClick={() => voice.start(introPassages(c))}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: GREEN }}>
                  <Play className="h-3.5 w-3.5" /> {c.listen}
                </button>
              )}
              {voice.status === 'speaking' && (
                <button type="button" onClick={voice.pause} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: GREEN }}>
                  <Pause className="h-3.5 w-3.5" /> {c.pause}
                </button>
              )}
              {voice.status === 'paused' && (
                <button type="button" onClick={voice.resume} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: GREEN }}>
                  <Play className="h-3.5 w-3.5" /> {c.resume}
                </button>
              )}
              {voice.status !== 'idle' && (
                <button type="button" onClick={voice.stop} aria-label={c.stop} title={c.stop}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white" style={{ borderColor: LINE, color: INK }}>
                  <Square className="h-3.5 w-3.5" />
                </button>
              )}
              <label className="flex items-center gap-1 rounded-full border bg-white py-1 pl-3 pr-1 text-[12px] font-semibold" style={{ borderColor: LINE, color: MUTED }}>
                {c.speed}
                <select value={voice.rate} onChange={e => voice.setRate(Number(e.target.value))}
                  className="cursor-pointer rounded-full bg-transparent px-1 text-[12px] font-bold outline-none" style={{ color: INK }}>
                  {SPEEDS.map(s => <option key={s} value={s}>{s === 1 ? '1× (normal)' : `${s}×`}</option>)}
                </select>
              </label>
            </div>
          )}
          <button ref={skipRef} type="button" onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-[12.5px] font-bold" style={{ borderColor: INK, color: INK }}>
            {c.skip} <X className="h-4 w-4" />
          </button>
        </div>
        {voice.status !== 'idle' && (
          <div className="h-[3px] w-full" style={{ background: LINE }}>
            <div className="h-full transition-[width] duration-500" style={{ width: `${progress * 100}%`, background: GREEN }} />
          </div>
        )}
      </div>

      <div lang={lang} className="relative mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        {/* 1. hello */}
        <h2 id="skanda-intro-title" className="text-[12vw] font-extrabold leading-none tracking-[0.16em] sm:text-7xl" style={BRAND_FONT}>SKANDA</h2>
        <p className="mt-3 text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ ...SUB_FONT, color: GREEN }}>
          Spatio-temporal Knowledge Aggregation Network for Detection and Analysis
        </p>
        <p className="mt-5 max-w-3xl text-[20px] font-medium leading-relaxed sm:text-[23px]" style={{ color: INK }}>{c.hello}</p>
        <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed" style={{ color: MUTED }}>{c.fullFormGloss}</p>

        {/* 2. the problem */}
        <Card className="mt-10">
          <Heading>{c.problemTitle}</Heading>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {c.problem.map((p, i) => (
              <li key={p} className="border-l-2 pl-4 text-[14.5px] leading-relaxed" style={{ borderColor: i === 0 ? AMBER : LINE, color: INK }}>{p}</li>
            ))}
          </ol>
        </Card>

        {/* 3. one family, three parts */}
        <div className="mt-10">
          <Heading>{c.familyTitle}</Heading>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {c.family.map((p, i) => (
              <Card key={p.name} className={i === 2 ? 'ring-1 ring-[#0C7A4D]/30' : ''}>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: i === 2 ? GREEN : AMBER }}>{p.role}</p>
                <p className="mt-1 text-xl font-bold" style={SUB_FONT}>{p.name}</p>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: MUTED }}>{p.body}</p>
              </Card>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border md:grid-cols-4" style={{ borderColor: LINE, background: LINE }}>
            {c.stats.map(([value, label]) => (
              <div key={label} className="bg-white/95 px-5 py-4">
                <dt className="sr-only">{label}</dt>
                <dd className="text-3xl font-extrabold" style={{ ...SUB_FONT, color: INK }}>{value}</dd>
                <dd className="mt-1 text-[12.5px] leading-snug" style={{ color: MUTED }}>{label}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11.5px]" style={{ color: MUTED }}>{c.statsNote}</p>
          <a href={ARTHAMIND_URL} target="_blank" rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-colors"
            style={{ background: GREEN }}
            onMouseEnter={e => { e.currentTarget.style.background = GREEN_DARK; }}
            onMouseLeave={e => { e.currentTarget.style.background = GREEN; }}>
            {c.openArthamind} <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        {/* 4. what is on the map, and why it matters for money */}
        <div className="mt-12">
          <Heading>{c.featuresTitle}</Heading>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {c.features.map(f => (
              <Card key={f.icon} className="!p-5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: '#EAF4EE', color: GREEN }}>{FEATURE_ICON[f.icon]}</span>
                  <p className="text-[16px] font-bold leading-snug" style={SUB_FONT}>{f.title}</p>
                </div>
                <p className="mt-2.5 text-[13.5px] leading-relaxed" style={{ color: MUTED }}>{f.what}</p>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: INK }}>
                  <span className="font-semibold" style={{ color: GREEN }}>{c.moneyLabel}: </span>{f.money}
                </p>
              </Card>
            ))}
          </div>
          <Card className="mt-4 border-l-4 !border-l-[#B06A12]">
            <Heading>{c.whyTitle}</Heading>
            <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: INK }}>{c.why}</p>
          </Card>
        </div>

        {/* 5. who it helps */}
        <div className="mt-12">
          <Heading>{c.audienceTitle}</Heading>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {c.audiences.map(a => (
              <li key={a.icon} className="rounded-xl border bg-white/90 p-5" style={{ borderColor: LINE }}>
                <div className="flex items-center gap-2" style={{ color: AMBER }}>{AUDIENCE_ICON[a.icon]}<p className="text-[15px] font-bold" style={{ ...SUB_FONT, color: INK }}>{a.who}</p></div>
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: MUTED }}>{a.how}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px]" style={{ color: MUTED }}>{c.care}</p>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button type="button" onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-[14px] font-bold text-white" style={{ background: INK }}>
            {c.enter} <ArrowRight className="h-4 w-4" />
          </button>
          <span className="text-[12.5px]" style={{ color: MUTED }}>{c.closing}</span>
        </div>
        <p className="mt-6 text-[12px]" style={{ color: MUTED }}>Engineered by Shreyash · part of ArthaMind</p>
      </div>
    </motion.div>
  );
}
