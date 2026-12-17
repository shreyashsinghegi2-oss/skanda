'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { MotionConfig } from 'motion/react';
import {
  Activity, ArrowRight, BellRing, Bot, ChevronDown, Database, Download, ExternalLink, Eye, FileText, Flame, Gauge, Globe2, History,
  Info, KeyRound, Landmark, Layers, Mail, MapPin, Newspaper, Plane, Radar, Satellite, Server, ShieldCheck, Ship, Siren, Users, Waves,
} from 'lucide-react';
import { DEVELOPER, developerLinks } from '@/lib/developer';
import { captionOpacity } from '@/lib/landing/globe-story';
import type { Paper } from '@/lib/paper-source';
import Markdown from '@/components/paper/Markdown';
import AuthorChip from '@/components/landing/AuthorChip';
import Blueprint from '@/components/landing/Blueprint';
import FullForm from '@/components/landing/FullForm';
import LaunchLoader from '@/components/landing/LaunchLoader';
import { ARTHAMIND_URL } from '@/lib/arthamind';

const ScrollGlobe = dynamic(() => import('@/components/landing/ScrollGlobe'), { ssr: false });
const CubesBackdrop = dynamic(() => import('@/components/landing/CubesBackdrop'), { ssr: false });
const PinGlobe = dynamic(() => import('@/components/landing/PinGlobe'), { ssr: false });
const IntroOverlay = dynamic(() => import('@/components/landing/IntroOverlay'), { ssr: false });

const INTRO_SEEN_KEY = 'skanda-intro-seen';

/* The blueprint palette, matched to the approved mockup. */
const INK = '#0E1A2B';
const TEAL = '#1F5A61';
const BRAND_FONT = { fontFamily: 'var(--font-brand, Orbitron), sans-serif' };
const SUB_FONT = { fontFamily: 'var(--font-brand-sub, "Exo 2"), sans-serif' };
/* White halo so copy stays readable over the globe's dark land. */
const HALO = { textShadow: '0 0 18px #fff, 0 0 8px #fff, 0 0 2px #fff' };
/* Deep Navy, and a plain system face that reads easily at any size. */
const NAVY = '#0B1220';
const READABLE_FONT = { fontFamily: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' };

const PLANE_PATH = 'M12 1.5l1.4 7 8.6 4.5v2l-8.6-2.4-.4 6.4 3 2.2v1.4l-4-1-4 1v-1.4l3-2.2-.4-6.4L2 15v-2l8.6-4.5z';

/* ───────────── The developer's badge, wired into the globe's animation ───────────── */

function HeroBadge() {
  return (
    <Link href="#developer" className="group mx-auto mt-8 inline-flex items-center gap-4" title="About the developer">
      <span className="relative flex h-[72px] w-[72px] items-center justify-center">
        {/* the same ping that pulses over India on the globe */}
        <span aria-hidden className="skanda-pulse absolute inset-0 rounded-full border border-[#2D6A73]" />
        {/* an orbit with a flight on it, like the routes on the globe */}
        <span aria-hidden className="skanda-orbit absolute -inset-2 rounded-full border border-dashed border-[#2D6A73]/50">
          <svg viewBox="0 0 24 24" className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-90 text-[#2D6A73]" fill="currentColor"><path d={PLANE_PATH} /></svg>
        </span>
        <span aria-hidden className="skanda-orbit-rev absolute -inset-4 rounded-full">
          <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#D4892A] shadow-[0_0_8px_#D4892A]" />
        </span>
        {/* the SKANDA emblem: the developer's photo appears only in the Developer section */}
        {/* eslint-disable-next-line @next/next/no-img-element -- the brand emblem */}
        <img src="/brand/skanda-emblem.png" alt="" width={64} height={64}
          className="relative h-16 w-16 rounded-full border-[3px] border-white bg-[#0B1220] object-contain p-1.5 shadow-[0_6px_24px_rgba(14,26,43,0.25)] transition-transform group-hover:scale-105" />
      </span>
      <span className="text-[13px] uppercase tracking-[0.28em] sm:text-[15px]" style={{ ...SUB_FONT, ...HALO, color: TEAL }}>Engineered by Shreyash</span>
    </Link>
  );
}

/* ───────────── Hero captions: one per quarter of the spin ───────────── */

const CAPTIONS: { kicker: string; title: ReactNode; body: string }[] = [
  {
    kicker: 'Spatio-temporal Knowledge Aggregation Network for Detection and Analysis',
    title: <span className="tracking-[0.22em]" style={BRAND_FONT}>SKANDA</span>,
    body: 'The world’s open signals on one live globe. Scroll to spin it.',
  },
  {
    kicker: 'Watch',
    title: 'Aircraft, ships, satellites, quakes, fires, warnings.',
    body: 'Dozens of open feeds, normalised on our own server and drawn by the GPU, so tens of thousands of objects stay smooth.',
  },
  {
    kicker: 'Trust',
    title: 'Every record says where it came from.',
    body: 'Live, delayed, curated or estimated: each layer is labelled, and a feed that is down says so instead of showing old data as new.',
  },
  {
    kicker: 'Built in India, for the world',
    title: 'India-first coverage.',
    body: 'Official IMD and NDMA warnings, NCS earthquakes, Indian ports and coastal ships, with no keys and no sign-up.',
  },
];

function Caption({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const n = CAPTIONS.length;
  /* Function transforms on purpose: they run on the main thread in step with
     the globe, where a keyframe transform may be handed to a native scroll
     timeline that drifts out of step with it. */
  const opacity = useTransform(progress, v => captionOpacity(i, n, v));
  const y = useTransform(progress, v => Math.max(-40, Math.min(40, ((i + 0.5) / n - v) * n * 50)));
  const first = i === 0;
  const c = CAPTIONS[i];
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center" aria-hidden={!first}>
      {first ? (
        /* The full form, on a solid card in Deep Navy so it never melts into the cubes behind it. */
        <p className="mx-auto inline-block max-w-4xl rounded-xl border border-[#0B1220]/20 bg-white/95 px-4 py-2.5 text-[15px] font-semibold leading-snug shadow-[0_12px_32px_-12px_rgba(11,18,32,0.45)] sm:px-6 sm:py-3 sm:text-[22px]" style={{ ...READABLE_FONT, color: NAVY }}>
          <FullForm initialClass="font-extrabold text-[#1F5A61] underline decoration-[#00D4FF] decoration-[3px] underline-offset-4" />
        </p>
      ) : (
        <p className="mx-auto max-w-3xl text-[11px] font-bold uppercase tracking-[0.22em] sm:text-[15px]" style={{ ...SUB_FONT, ...HALO, color: TEAL }}>{c.kicker}</p>
      )}
      <h2 className={`mx-auto mt-3 max-w-5xl font-extrabold ${first ? 'text-6xl leading-none sm:text-8xl md:text-[132px]' : 'text-3xl sm:text-5xl'}`} style={{ ...(first ? {} : SUB_FONT), ...HALO, color: first ? NAVY : INK }}>
        {c.title}
      </h2>
      <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed sm:text-lg" style={{ ...HALO, color: INK }}>{c.body}</p>
      {first && <HeroBadge />}
    </motion.div>
  );
}

/* ───────────── Building blocks ───────────── */

/** Mounts its children only once they are near the viewport (WebGL stays off until needed). */
function LazyMount({ children, minHeight }: { children: ReactNode; minHeight: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return <div ref={ref} style={{ minHeight }}>{on ? children : null}</div>;
}

function SectionHead({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-bold uppercase tracking-[0.32em]" style={{ ...SUB_FONT, color: TEAL }}>{kicker}</p>
      <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl" style={{ ...SUB_FONT, color: INK }}>{title}</h2>
      {children && <p className="mt-4 text-[15px] leading-relaxed text-[#3D4C5A]">{children}</p>}
    </div>
  );
}

function Panel({ icon, title, children, tag }: { icon: ReactNode; title: string; children: ReactNode; tag?: string }) {
  return (
    <div className="group relative rounded-xl border border-[#2D6A73]/20 bg-white/75 p-5 shadow-[0_8px_24px_-16px_rgba(14,26,43,0.25)] backdrop-blur-sm transition-colors duration-300 hover:border-[#2D6A73]/55">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2D6A73]/25 bg-[#2D6A73]/[0.07] text-[#1F5A61]">{icon}</span>
        <h3 className="text-base font-semibold" style={{ ...SUB_FONT, color: INK }}>{title}</h3>
        {tag && <span className="ml-auto rounded-full border border-[#D4892A]/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#A9661A]">{tag}</span>}
      </div>
      <p className="mt-3 text-[13.5px] leading-relaxed text-[#3D4C5A]">{children}</p>
    </div>
  );
}

function Section({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative scroll-mt-20 px-5 py-24 sm:px-8 sm:py-28 ${className}`}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

function GitHubMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const NAV = [
  { href: '#mission', label: 'Mission' },
  { href: '#capabilities', label: 'Capabilities' },
  { href: '#arthamind', label: 'Arthamind' },
  { href: '#how', label: 'How it works' },
  { href: '#developer', label: 'Developer' },
  { href: '#paper', label: 'Paper' },
];

const STACK = ['Next.js 16', 'TypeScript (strict)', 'MapLibre GL / WebGL', 'React 19', 'Framer Motion', 'Vitest', 'Docker'];

/* ───────────── Page ───────────── */

export default function AboutClient({ paper }: { paper: Paper }) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: hero } = useScroll({ target: heroRef, offset: ['start start', 'end end'] });
  const degrees = useTransform(hero, v => `${String(Math.round(v * 360)).padStart(3, '0')}°`);
  const ring = useTransform(hero, v => v);
  const cueOpacity = useTransform(hero, v => Math.max(0, 1 - v / 0.08));
  /* Past the hero the globe steps back behind a paper-coloured veil so the copy reads. */
  const { scrollY } = useScroll();
  const veil = useTransform(scrollY, v => {
    const h = heroRef.current;
    if (!h || typeof window === 'undefined') return 0;
    const end = h.offsetTop + h.offsetHeight - window.innerHeight;
    return Math.min(0.78, Math.max(0, (v - end + window.innerHeight * 0.4) / (window.innerHeight * 0.8)) * 0.78);
  });
  const links = developerLinks(DEVELOPER);

  /* Launch screen first, then (on a visitor's first visit this session) the introduction. */
  const [intro, setIntro] = useState(false);
  const onLaunched = useCallback(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { /* storage blocked */ }
    const forced = new URLSearchParams(window.location.search).get('intro') === '1';
    if (!seen || forced) setIntro(true);
  }, []);
  const closeIntro = useCallback(() => {
    setIntro(false);
    try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* storage blocked */ }
  }, []);
  const openIntro = useCallback(() => setIntro(true), []);

  return (
    <MotionConfig reducedMotion="user">
    <main className="landing-root relative min-h-screen bg-[#EEF2F5] text-[#0E1A2B] selection:bg-[#2D6A73]/25">
      <LaunchLoader onDone={onLaunched} />
      <AnimatePresence>{intro && <IntroOverlay onClose={closeIntro} />}</AnimatePresence>

      {/* Cubes, blueprint and globe, fixed behind everything */}
      <div className="fixed inset-0 z-0">
        <CubesBackdrop />
        <Blueprint bare />
        <ScrollGlobe heroRef={heroRef} />
        <motion.div className="pointer-events-none absolute inset-0 bg-[#EEF2F5]" style={{ opacity: veil }} />
      </div>

      {/* Top bar */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[#2D6A73]/15 bg-[#F4F7F9]/80 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8" aria-label="About SKANDA">
          <Link href="/about" className="flex shrink-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- the full-colour brand emblem */}
            <img src="/brand/skanda-emblem.png" alt="" width={36} height={36} className="h-9 w-9 drop-shadow-[0_2px_6px_rgba(0,212,255,0.35)]" />
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-extrabold tracking-[0.22em]" style={{ ...BRAND_FONT, color: INK }}>SKANDA</span>
              <span className="mt-1 whitespace-nowrap text-[9px] uppercase tracking-[0.2em]" style={{ ...SUB_FONT, color: TEAL }}>Engineered by Shreyash</span>
            </span>
          </Link>
          <div className="ml-auto hidden items-center gap-0.5 md:flex">
            {NAV.map(n => (
              <a key={n.href} href={n.href} className="whitespace-nowrap rounded-md px-2.5 py-2 text-[12.5px] uppercase tracking-[0.08em] text-[#0E1A2B]/85 transition-colors hover:text-[#1F5A61]" style={SUB_FONT}>{n.label}</a>
            ))}
          </div>
          <button type="button" onClick={openIntro} title="Show the introduction again"
            className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-2 text-[12px] uppercase tracking-[0.1em] text-[#0E1A2B]/85 hover:text-[#1F5A61] sm:inline-flex md:ml-2" style={SUB_FONT}>
            <Info className="h-4 w-4" /> Intro
          </button>
          <a href={ARTHAMIND_URL} target="_blank" rel="noopener noreferrer" title="Open Arthamind, the platform SKANDA is part of"
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0C7A4D] px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#09603C] sm:ml-1" style={SUB_FONT}>
            <Landmark className="h-4 w-4" /> <span className="hidden sm:inline">ArthaMind</span>
          </a>
          <Link href="/" className="ml-2 inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border-2 border-[#1F5A61] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[#1F5A61] transition-colors hover:bg-[#1F5A61] hover:text-white sm:px-3.5" style={SUB_FONT}>
            <span className="hidden sm:inline">Launch</span> console <ArrowRight className="h-4 w-4" />
          </Link>
        </nav>
      </header>

      {/* Hero: four screens of scroll turn the globe once */}
      <section ref={heroRef} className="relative z-10 h-[400vh]" aria-label="Introduction">
        <div className="sticky top-0 h-screen overflow-hidden">
          {/* a soft haze over the globe's middle, where the copy sits */}
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[46vh] w-[min(92vw,1100px)] -translate-x-1/2 -translate-y-1/2" style={{ background: 'radial-gradient(ellipse at center, rgba(238,242,245,0.62) 0%, rgba(238,242,245,0.35) 45%, rgba(238,242,245,0) 72%)' }} />
          <h1 className="sr-only">SKANDA: Spatio-temporal Knowledge Aggregation Network for Detection and Analysis</h1>
          {CAPTIONS.map((_, i) => <Caption key={i} i={i} progress={hero} />)}

          <motion.div style={{ opacity: cueOpacity }} className="absolute bottom-24 left-1/2 -translate-x-1/2 text-[#0E1A2B]/50">
            <ChevronDown className="h-5 w-5 animate-bounce" aria-hidden />
          </motion.div>
          {/* Rotation readout */}
          <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-3">
            <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15" fill="#FFFFFF" fillOpacity="0.7" stroke="rgba(14,26,43,0.15)" strokeWidth="1.2" />
              <motion.circle cx="18" cy="18" r="15" fill="none" stroke="#D4892A" strokeWidth="2" strokeLinecap="round" style={{ pathLength: ring }} />
            </svg>
            <div className="flex flex-col items-start">
              <span className="text-[14px] uppercase tracking-[0.18em]" style={{ ...SUB_FONT, color: INK }}>Rotation <motion.span style={{ color: TEAL }}>{degrees}</motion.span></span>
              <span className="mt-1 flex gap-1.5" aria-hidden>
                {[1, 0.75, 0.5, 0.3].map(o => <span key={o} className="h-1.5 w-1.5 rounded-full bg-[#D4892A]" style={{ opacity: o }} />)}
              </span>
            </div>
          </div>
          <p className="absolute bottom-3 right-5 hidden font-mono text-[10px] uppercase tracking-[0.2em] text-[#0E1A2B]/50 sm:block">Globe markers and flights are illustrative · live data is in the console</p>
        </div>
      </section>

      <div className="relative z-10">
        {/* Mission */}
        <Section id="mission">
          <SectionHead kicker="Why SKANDA exists" title="The signals that matter in a crisis are public, but scattered.">
            Ship positions, flights, earthquakes, official warnings, conflict reports, satellite images and news each live on a different website, in a different format, on a different clock. Putting them together by hand takes hours, and by then the picture has changed. SKANDA puts them on one live globe, says how far to trust each one, and costs nothing to run.
          </SectionHead>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <Panel icon={<Globe2 className="h-5 w-5" />} title="Unify">More than twenty open feeds (aviation, maritime, space, hazards, conflict, cameras, news) on one spatial and temporal canvas.</Panel>
            <Panel icon={<ShieldCheck className="h-5 w-5" />} title="Be honest">Every record carries its source and a label: live, delayed, curated or estimated. Nothing stale is shown as new.</Panel>
            <Panel icon={<KeyRound className="h-5 w-5" />} title="Stay free and private">Keyless by default, no accounts, no tracking. AI keys stay in your browser and travel only with the request that needs them.</Panel>
          </div>
        </Section>

        {/* Who it helps */}
        <Section id="people">
          <SectionHead kicker="Who it helps" title="Built for people who can’t afford commercial intelligence tools." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Panel icon={<Newspaper className="h-5 w-5" />} title="Journalists & fact-checkers">Check a claim against ships, aircraft, quakes, fires, cameras and imagery in one view, with every source cited.</Panel>
            <Panel icon={<Siren className="h-5 w-5" />} title="Disaster response">Official warnings, earthquakes, fires and weather on one map. Draw your district and get alerted.</Panel>
            <Panel icon={<Ship className="h-5 w-5" />} title="Maritime & logistics">Follow vessels near ports and chokepoints, and replay the last 24 hours.</Panel>
            <Panel icon={<Users className="h-5 w-5" />} title="Researchers & students">Clean, consistent JSON on conflict, hazards and infrastructure, documented in the app.</Panel>
            <Panel icon={<MapPin className="h-5 w-5" />} title="Citizens">A free, no-login view of official warnings and hazards near you during an emergency.</Panel>
            <Panel icon={<Server className="h-5 w-5" />} title="Developers & AI agents">75+ documented HTTP endpoints and an MCP server, instead of wiring every feed yourself.</Panel>
          </div>
        </Section>

        {/* Capabilities */}
        <Section id="capabilities">
          <SectionHead kicker="Capabilities" title="Watch. Remember. Warn. Understand.">
            Four verbs, one globe. Each capability works without keys where a free source exists, and gets better with free-tier keys you choose to add.
          </SectionHead>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <Panel icon={<Eye className="h-5 w-5" />} title="Watch" tag="Live">Aircraft by category, AIS vessels with trails and type filters, satellites, earthquakes, fires, severe weather, conflict events, 17,000+ public cameras, submarine cables and geolocated news.</Panel>
            <Panel icon={<History className="h-5 w-5" />} title="Remember" tag="24 h">Ship and aircraft snapshots recorded every few minutes. Scrub back to see where a vessel was before it went dark.</Panel>
            <Panel icon={<BellRing className="h-5 w-5" />} title="Warn" tag="Telegram · webhook">Draw any area and pick the layers to watch. When a new quake, fire, aircraft or ship enters it, you get one message, never a flood.</Panel>
            <Panel icon={<Bot className="h-5 w-5" />} title="Understand" tag="Your key">OI Assist works the map from plain words; OI Forecast researches a question and writes a sourced, calibrated forecast. Mistral and other providers, on your own key.</Panel>
          </div>
          <div className="mt-10 flex flex-wrap gap-2.5">
            {[
              { icon: <Plane className="h-3.5 w-3.5" />, t: 'ADS-B aviation' },
              { icon: <Ship className="h-3.5 w-3.5" />, t: 'AIS maritime' },
              { icon: <Satellite className="h-3.5 w-3.5" />, t: 'Orbits & NASA GIBS imagery' },
              { icon: <Activity className="h-3.5 w-3.5" />, t: 'USGS & NCS quakes' },
              { icon: <Flame className="h-3.5 w-3.5" />, t: 'NASA FIRMS fires' },
              { icon: <Waves className="h-3.5 w-3.5" />, t: 'Weather & cyclones' },
              { icon: <Radar className="h-3.5 w-3.5" />, t: 'GDELT · ACLED · UCDP' },
              { icon: <Layers className="h-3.5 w-3.5" />, t: 'Cables & outages' },
            ].map(c => (
              <span key={c.t} className="inline-flex items-center gap-2 rounded-full border border-[#2D6A73]/25 bg-white/70 px-3 py-1.5 text-[12px] text-[#0E1A2B]">
                <span className="text-[#D4892A]">{c.icon}</span>{c.t}
              </span>
            ))}
          </div>
        </Section>

        {/* Drop a pin */}
        <Section id="pin">
          <SectionHead kicker="Try it" title="Point anywhere on Earth and drop a pin.">
            A small taste of the console: move the pointer over the globe and a pin follows it with its coordinates. Click, and the pin drops there, named after the nearest town.
          </SectionHead>
          <div className="mt-10">
            <LazyMount minHeight={500}><PinGlobe /></LazyMount>
          </div>
        </Section>

        {/* India */}
        <Section id="india">
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.1fr]">
            <SectionHead kicker="India first" title="Coverage global tools leave out.">
              Global platforms under-represent India’s official alerting and its smaller earthquakes. SKANDA’s INDIA layer group fills that gap with free, keyless sources, and says plainly where coverage is partial.
            </SectionHead>
            <ul className="space-y-3">
              {[
                ['Official warnings', 'IMD, CWC, INCOIS and state authorities through NDMA’s SACHET CAP gateway, drawn as areas coloured by severity.'],
                ['Earthquakes', 'National Center for Seismology, including small events global networks miss; falls back to USGS and says so.'],
                ['Ports', '17 major and large private Indian ports, labelled curated, with nearby-ship counts.'],
                ['Coastal ships', 'Keyless Open Waters community AIS around India. Partial: it depends on volunteer receivers.'],
              ].map(([t, d]) => (
                <li key={t} className="rounded-xl border-l-2 border-[#D4892A] bg-white/75 p-4 shadow-[0_8px_24px_-18px_rgba(14,26,43,0.3)]">
                  <p className="text-sm font-semibold" style={{ ...SUB_FONT, color: INK }}>{t}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#3D4C5A]">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* How it works */}
        <Section id="how">
          <SectionHead kicker="How it works" title="Open sources in, one honest picture out." />
          <ol className="relative mt-12 grid gap-4 md:grid-cols-4">
            {/* a moving dashed route through the four steps */}
            <svg aria-hidden className="pointer-events-none absolute inset-x-0 -top-4 hidden h-2 w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 2">
              <line x1="2" y1="1" x2="98" y2="1" stroke="#D4892A" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="6 6" className="skanda-dash" vectorEffect="non-scaling-stroke" />
            </svg>
            {[
              { icon: <Database className="h-5 w-5" />, t: 'Fetch', d: 'Each source has its own server route, which respects its terms and rate limits.' },
              { icon: <ShieldCheck className="h-5 w-5" />, t: 'Normalise & label', d: 'One shape for every feed, with source and freshness on every record.' },
              { icon: <Gauge className="h-5 w-5" />, t: 'Cache & back off', d: 'Sensible TTLs, de-duplicated requests, back-off on 429s. A failed feed says so.' },
              { icon: <Globe2 className="h-5 w-5" />, t: 'Render on the GPU', d: 'MapLibre GL draws everything with WebGL, loaded for the view you are looking at.' },
            ].map((s, i) => (
              <li key={s.t} className="relative rounded-xl border border-[#2D6A73]/20 bg-white/80 p-5 shadow-[0_8px_24px_-18px_rgba(14,26,43,0.3)]">
                <span className="font-mono text-[10px] tracking-[0.3em] text-[#D4892A]">0{i + 1}</span>
                <div className="mt-3 flex items-center gap-2.5 text-[#1F5A61]">{s.icon}<h3 className="text-base font-semibold" style={{ ...SUB_FONT, color: INK }}>{s.t}</h3></div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#3D4C5A]">{s.d}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Arthamind */}
        <Section id="arthamind">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
            <SectionHead kicker="Part of Arthamind" title="SKANDA is Arthamind’s window on the world.">
              Arthamind is an AI-powered financial intelligence platform from Artha Bench: it helps people learn finance, explore markets and keep their own research workspace. In finance almost everything is tied to world events, from a war near an oil route to a storm over a port, so Arthamind needs a live, honest view of the world. SKANDA is that view.
            </SectionHead>
            <div className="flex min-h-[26rem] items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-[#2D6A73]/20 bg-white/90 p-6 shadow-[0_18px_40px_-28px_rgba(14,26,43,0.45)]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0C7A4D]">ArthaMind by Artha Bench Pro</p>
                <p className="mt-2 text-2xl font-bold leading-snug text-[#0E1A2B]" style={SUB_FONT}>Ask a money question. Get the working, not just an answer.</p>
                <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-[#3D4C5A]">
                  <li><span className="font-semibold text-[#0E1A2B]">ArthaMind</span> answers tax, loan, SIP and insurance questions in 13 Indian languages.</li>
                  <li><span className="font-semibold text-[#0E1A2B]">Artha Bench Pro</span> is the workspace: 15 money modules for tracking, planning and learning.</li>
                  <li><span className="font-semibold text-[#0E1A2B]">SKANDA</span> shows the world events that move the numbers.</li>
                </ul>
                <a href={ARTHAMIND_URL} target="_blank" rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0C7A4D] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_6px_16px_-8px_rgba(12,122,77,0.7)] transition-colors hover:bg-[#09603C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0C7A4D]">
                  Try ArthaMind free <ArrowRight className="h-4 w-4" />
                </a>
                <p className="mt-2.5 text-center text-[11.5px] text-[#3D4C5A]/80">Opens {new URL(ARTHAMIND_URL).host} in a new tab. Not investment advice.</p>
              </div>
            </div>
          </div>
        </Section>

        {/* Developer */}
        <Section id="developer">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,380px)_1fr]">
            <div className="relative mx-auto w-full max-w-[380px]">
              {/* Drafting-frame corners */}
              {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'left-0 bottom-0 border-l-2 border-b-2', 'right-0 bottom-0 border-r-2 border-b-2'].map(c => (
                <span key={c} aria-hidden className={`absolute h-8 w-8 border-[#1F5A61] ${c}`} />
              ))}
              {/* an orbit with a flight on it, like the hero badge */}
              <span aria-hidden className="skanda-orbit-rev pointer-events-none absolute -inset-6 rounded-full border border-dashed border-[#2D6A73]/25">
                <svg viewBox="0 0 24 24" className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 -rotate-90 text-[#2D6A73]" fill="currentColor"><path d={PLANE_PATH} /></svg>
              </span>
              <div className="relative m-3 overflow-hidden rounded-2xl border border-white bg-gradient-to-b from-[#FFFFFF] to-[#DDE8EA] shadow-[0_30px_70px_-25px_rgba(14,26,43,0.45)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- a single static portrait; next/image adds nothing here */}
                <img
                  src={DEVELOPER.photo.src}
                  srcSet={`${DEVELOPER.photo.src} 1x, ${DEVELOPER.photo.src2x} 2x`}
                  width={DEVELOPER.photo.width}
                  height={DEVELOPER.photo.height}
                  alt={DEVELOPER.photo.alt}
                  loading="lazy"
                  className="block h-auto w-full"
                />
              </div>
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#1F5A61]/50 bg-[#F4F7F9] px-3 py-1 font-mono text-[9px] uppercase tracking-[0.3em] text-[#1F5A61]">Developer</div>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.32em]" style={{ ...SUB_FONT, color: TEAL }}>The developer</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-[0.12em] sm:text-5xl" style={{ ...BRAND_FONT, color: INK }}>{DEVELOPER.name.toUpperCase()}</h2>
              <p className="mt-2 text-sm uppercase tracking-[0.3em]" style={{ ...SUB_FONT, color: TEAL }}>{DEVELOPER.tagline}</p>
              {(DEVELOPER.role || DEVELOPER.organisation || DEVELOPER.location) && (
                <p className="mt-4 text-[15px] text-[#3D4C5A]">{[DEVELOPER.role, DEVELOPER.organisation, DEVELOPER.location].filter(Boolean).join(' · ')}</p>
              )}
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#3D4C5A]">
                {DEVELOPER.bio ?? 'Shreyash designed and engineered SKANDA: live ships around India, satellite imagery, area alerts, 24-hour replay, live conflict data, India-first coverage and bring-your-own-key AI, built on open data and open source so anyone can run it.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {STACK.map(s => <span key={s} className="rounded-md border border-[#2D6A73]/25 bg-white/70 px-2.5 py-1 font-mono text-[11px] text-[#0E1A2B]">{s}</span>)}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                {links.map(l => (
                  <a key={l.label} href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border-2 border-[#0E1A2B]/80 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0E1A2B] transition-colors hover:bg-[#0E1A2B] hover:text-white">
                    {l.label === 'GitHub' ? <GitHubMark className="h-4 w-4" /> : l.label === 'Email' ? <Mail className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                    {l.label}
                  </a>
                ))}
                <a href="https://github.com/shreyashsinghegi2-oss/skanda" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border-2 border-[#1F5A61] px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#1F5A61] transition-colors hover:bg-[#1F5A61] hover:text-white">
                  <GitHubMark className="h-4 w-4" /> Source code
                </a>
              </div>
            </div>
          </div>
        </Section>

        {/* Research paper, in full */}
        <Section id="paper">
          <div className="relative overflow-hidden rounded-2xl border border-[#2D6A73]/25 bg-white/85 p-6 shadow-[0_30px_70px_-40px_rgba(14,26,43,0.45)] backdrop-blur-sm sm:p-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.32em]" style={{ ...SUB_FONT, color: TEAL }}>Research paper</p>
            <h2 className="mt-3 max-w-4xl text-2xl font-bold leading-snug sm:text-3xl" style={{ ...SUB_FONT, color: INK }}>{paper.title}</h2>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <AuthorChip size="lg" label="By Shreyash" />
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#0E1A2B]/55">December 2026 · MIT licence</span>
            </div>
            <div className="mt-8 max-w-3xl">
              <h3 className="text-lg font-semibold" style={{ ...SUB_FONT, color: TEAL }}>Abstract</h3>
              <Markdown blocks={paper.abstract} />
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/paper" className="inline-flex items-center gap-2 rounded-md border-2 border-[#1F5A61] bg-[#1F5A61] px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#174a50]">
                <FileText className="h-4 w-4" /> Open reading view
              </Link>
              <a href="/files/skanda-research-paper.pdf" download className="inline-flex items-center gap-2 rounded-md border-2 border-[#1F5A61] px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1F5A61] hover:bg-[#1F5A61]/10">
                <Download className="h-4 w-4" /> Download PDF
              </a>
            </div>
            <details className="group mt-10 border-t border-[#2D6A73]/15 pt-6">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#0E1A2B] hover:text-[#1F5A61] [&::-webkit-details-marker]:hidden">
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /> Read the full paper here
              </summary>
              <div className="mt-6 max-w-3xl">
                <Markdown blocks={paper.body.slice(1 + paper.abstract.length)} />
              </div>
            </details>
          </div>
        </Section>

        <footer className="border-t border-[#2D6A73]/15 bg-[#F4F7F9]/90 px-5 py-10 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 text-[12px] text-[#3D4C5A] md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- small brand mark */}
              <img src="/brand/skanda-emblem.png" alt="" width={22} height={22} className="h-5 w-5" />
              <span className="font-bold tracking-[0.22em]" style={{ ...BRAND_FONT, color: INK }}>SKANDA</span>
              <span>· Engineered by Shreyash · MIT licence, built on the open-source OSIRIS project.</span>
            </p>
            <div className="flex gap-5 uppercase tracking-[0.18em]">
              <Link href="/" className="hover:text-[#1F5A61]">Console</Link>
              <Link href="/docs" className="hover:text-[#1F5A61]">Docs</Link>
              <Link href="/paper" className="hover:text-[#1F5A61]">Paper</Link>
              <Link href="/privacy" className="hover:text-[#1F5A61]">Privacy</Link>
            </div>
          </div>
        </footer>
      </div>
    </main>
    </MotionConfig>
  );
}
