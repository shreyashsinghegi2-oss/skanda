'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import {
  Activity, ArrowRight, BellRing, Bot, ChevronDown, Database, Download, ExternalLink, Eye, FileText, Flame, Gauge, Globe2, History,
  KeyRound, Layers, Mail, MapPin, Newspaper, Plane, Radar, Satellite, Server, ShieldCheck, Ship, Siren, Users, Waves,
} from 'lucide-react';
import { DEVELOPER, developerLinks } from '@/lib/developer';
import { captionOpacity } from '@/lib/landing/globe-story';
import type { Paper } from '@/lib/paper-source';
import Markdown from '@/components/paper/Markdown';
import AuthorChip from '@/components/landing/AuthorChip';

const ScrollGlobe = dynamic(() => import('@/components/landing/ScrollGlobe'), { ssr: false });

const BRAND_FONT = { fontFamily: 'var(--font-brand, Orbitron), sans-serif' };
const SUB_FONT = { fontFamily: 'var(--font-brand-sub, "Exo 2"), sans-serif' };

/* ───────────── Hero captions: one per quarter of the spin ───────────── */

const CAPTIONS: { kicker: string; title: ReactNode; body: string }[] = [
  {
    kicker: 'Spatio-temporal Knowledge Aggregation Network for Detection and Analysis',
    title: <span className="tracking-[0.28em]" style={BRAND_FONT}>SKANDA</span>,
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
  const y = useTransform(progress, v => {
    const mid = (i + 0.5) / n;
    return Math.max(-40, Math.min(40, (mid - v) * n * 50));
  });
  const first = i === 0;
  const c = CAPTIONS[i];
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center" aria-hidden={!first}>
      <p className="mx-auto max-w-2xl text-[10px] font-semibold uppercase tracking-[0.42em] text-[#00D4FF] sm:text-[11px]" style={SUB_FONT}>{c.kicker}</p>
      <h2 className={`mx-auto mt-4 max-w-4xl font-extrabold text-[#E6E9F0] ${first ? 'text-5xl sm:text-7xl md:text-8xl' : 'text-3xl sm:text-5xl'}`} style={first ? undefined : SUB_FONT}>
        {c.title}
      </h2>
      <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#C0C6D4] sm:text-base">{c.body}</p>
      {first && <AuthorChip size="lg" className="mt-8" />}
    </motion.div>
  );
}

/* ───────────── Building blocks ───────────── */

function SectionHead({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#00D4FF]" style={SUB_FONT}>{kicker}</p>
      <h2 className="mt-3 text-3xl font-bold leading-tight text-[#E6E9F0] sm:text-4xl" style={SUB_FONT}>{title}</h2>
      {children && <p className="mt-4 text-[15px] leading-relaxed text-[#C0C6D4]/85">{children}</p>}
    </div>
  );
}

function Panel({ icon, title, children, tag }: { icon: ReactNode; title: string; children: ReactNode; tag?: string }) {
  return (
    <div className="group relative rounded-2xl border border-[#00D4FF]/15 bg-[#0B1220]/70 p-5 backdrop-blur-md transition-colors duration-300 hover:border-[#00D4FF]/45">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/10 text-[#00D4FF]">{icon}</span>
        <h3 className="text-base font-semibold text-[#E6E9F0]" style={SUB_FONT}>{title}</h3>
        {tag && <span className="ml-auto rounded-full border border-[#2D6A73] px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#7FD3DE]">{tag}</span>}
      </div>
      <p className="mt-3 text-[13.5px] leading-relaxed text-[#C0C6D4]/80">{children}</p>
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
  { href: '#how', label: 'How it works' },
  { href: '#developer', label: 'Developer' },
  { href: '/paper', label: 'Paper' },
];

const STACK = ['Next.js 16', 'TypeScript (strict)', 'MapLibre GL / WebGL', 'React 19', 'Framer Motion', 'Vitest', 'Docker'];

/* ───────────── Page ───────────── */

export default function AboutClient({ paper }: { paper: Paper }) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: hero } = useScroll({ target: heroRef, offset: ['start start', 'end end'] });
  const degrees = useTransform(hero, v => `${String(Math.round(v * 360)).padStart(3, '0')}°`);
  const ring = useTransform(hero, v => v);
  const cueOpacity = useTransform(hero, v => Math.max(0, 1 - v / 0.08));
  /* Past the hero the globe steps back: a veil darkens it so the copy reads. */
  const { scrollY } = useScroll();
  const veil = useTransform(scrollY, v => {
    const h = heroRef.current;
    if (!h || typeof window === 'undefined') return 0;
    const end = h.offsetTop + h.offsetHeight - window.innerHeight;
    return Math.min(0.72, Math.max(0, (v - end + window.innerHeight * 0.4) / (window.innerHeight * 0.8)) * 0.72);
  });
  const links = developerLinks(DEVELOPER);

  return (
    <main className="landing-root relative min-h-screen bg-[#070C16] text-[#E6E9F0] selection:bg-[#00D4FF]/30">
      {/* The globe, behind everything */}
      <div className="fixed inset-0 z-0" style={{ background: 'radial-gradient(ellipse at 50% 45%, #0F1B2E 0%, #0B1220 45%, #05080F 100%)' }}>
        <ScrollGlobe heroRef={heroRef} />
        <motion.div className="pointer-events-none absolute inset-0 bg-[#070C16]" style={{ opacity: veil }} />
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(5,8,15,0.85) 100%)' }} />
      </div>

      {/* Top bar */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-white/[0.06] bg-[#0B1220]/60 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8" aria-label="About SKANDA">
          <Link href="/about" className="flex shrink-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static brand mark */}
            <img src="/brand/skanda-emblem.png" alt="" width={34} height={34} className="h-8 w-8" />
            <span className="flex flex-col leading-none">
              <span className="text-sm font-extrabold tracking-[0.3em] text-[#C0C6D4]" style={BRAND_FONT}>SKANDA</span>
              <span className="mt-1 whitespace-nowrap text-[8px] uppercase tracking-[0.32em] text-[#00D4FF]" style={SUB_FONT}>Engineered by Shreyash</span>
            </span>
          </Link>
          <div className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.map(n => (
              <a key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-2.5 py-2 text-[10.5px] uppercase tracking-[0.18em] text-[#C0C6D4]/70 transition-colors hover:bg-white/[0.04] hover:text-[#E6E9F0]">{n.label}</a>
            ))}
          </div>
          <span className="ml-auto hidden lg:ml-3 lg:block"><AuthorChip size="sm" label="Shreyash" /></span>
          <Link href="/" className="ml-auto inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[#00D4FF]/50 bg-[#00D4FF]/10 px-2.5 py-2 sm:px-3.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00D4FF] transition-colors hover:bg-[#00D4FF]/20 md:ml-2 lg:ml-4">
            <span className="hidden sm:inline">Launch</span> console <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      {/* Hero: four screens of scroll turn the globe once */}
      <section ref={heroRef} className="relative z-10 h-[400vh]" aria-label="Introduction">
        <div className="sticky top-0 h-screen overflow-hidden">
          <h1 className="sr-only">SKANDA: Spatio-temporal Knowledge Aggregation Network for Detection and Analysis</h1>
          {CAPTIONS.map((_, i) => <Caption key={i} i={i} progress={hero} />)}

          {/* Rotation readout */}
          <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-3 font-mono text-[10px] uppercase tracking-[0.3em] text-[#C0C6D4]/70">
            <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(192,198,212,0.15)" strokeWidth="2" />
              <motion.circle cx="18" cy="18" r="15" fill="none" stroke="#00D4FF" strokeWidth="2" strokeLinecap="round" style={{ pathLength: ring }} />
            </svg>
            <span>Rotation <motion.span className="text-[#00D4FF]">{degrees}</motion.span></span>
          </div>
          <motion.div style={{ opacity: cueOpacity }} className="absolute bottom-24 left-1/2 -translate-x-1/2 text-[#C0C6D4]/60">
            <ChevronDown className="h-5 w-5 animate-bounce" aria-hidden />
          </motion.div>
          <p className="absolute bottom-3 right-4 hidden font-mono sm:block text-[9px] uppercase tracking-[0.2em] text-[#C0C6D4]/35">Globe markers are illustrative · live data is in the console</p>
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
        <Section id="people" className="bg-gradient-to-b from-transparent via-[#0B1220]/60 to-transparent">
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
              <span key={c.t} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12px] text-[#C0C6D4]">
                <span className="text-[#00D4FF]">{c.icon}</span>{c.t}
              </span>
            ))}
          </div>
        </Section>

        {/* India */}
        <Section id="india" className="bg-gradient-to-b from-transparent via-[#2D6A73]/10 to-transparent">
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
                <li key={t} className="rounded-xl border border-[#2D6A73]/50 bg-[#0B1220]/70 p-4 backdrop-blur-md">
                  <p className="text-sm font-semibold text-[#E6E9F0]" style={SUB_FONT}>{t}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#C0C6D4]/80">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* How it works */}
        <Section id="how">
          <SectionHead kicker="How it works" title="Open sources in, one honest picture out." />
          <ol className="mt-12 grid gap-4 md:grid-cols-4">
            {[
              { icon: <Database className="h-5 w-5" />, t: 'Fetch', d: 'Each source has its own server route, which respects its terms and rate limits.' },
              { icon: <ShieldCheck className="h-5 w-5" />, t: 'Normalise & label', d: 'One shape for every feed, with source and freshness on every record.' },
              { icon: <Gauge className="h-5 w-5" />, t: 'Cache & back off', d: 'Sensible TTLs, de-duplicated requests, back-off on 429s. A failed feed says so.' },
              { icon: <Globe2 className="h-5 w-5" />, t: 'Render on the GPU', d: 'MapLibre GL draws everything with WebGL, loaded for the view you are looking at.' },
            ].map((s, i) => (
              <li key={s.t} className="relative rounded-2xl border border-[#00D4FF]/15 bg-[#0B1220]/70 p-5 backdrop-blur-md">
                <span className="font-mono text-[10px] tracking-[0.3em] text-[#00D4FF]/70">0{i + 1}</span>
                <div className="mt-3 flex items-center gap-2.5 text-[#00D4FF]">{s.icon}<h3 className="text-base font-semibold text-[#E6E9F0]" style={SUB_FONT}>{s.t}</h3></div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#C0C6D4]/80">{s.d}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Developer */}
        <Section id="developer" className="bg-gradient-to-b from-transparent via-[#0B1220]/80 to-transparent">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,380px)_1fr]">
            <div className="relative mx-auto w-full max-w-[380px]">
              {/* Targeting-frame corners in brand cyan */}
              {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'left-0 bottom-0 border-l-2 border-b-2', 'right-0 bottom-0 border-r-2 border-b-2'].map(c => (
                <span key={c} aria-hidden className={`absolute h-8 w-8 border-[#00D4FF] ${c}`} />
              ))}
              <div className="m-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#E9EDF4] to-[#C0C6D4] shadow-[0_30px_80px_-20px_rgba(0,212,255,0.35)]">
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
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#00D4FF]/40 bg-[#0B1220] px-3 py-1 font-mono text-[9px] uppercase tracking-[0.3em] text-[#00D4FF]">Developer</div>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#00D4FF]" style={SUB_FONT}>The developer</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-[0.12em] text-[#E6E9F0] sm:text-5xl" style={BRAND_FONT}>{DEVELOPER.name.toUpperCase()}</h2>
              <p className="mt-2 text-sm uppercase tracking-[0.35em] text-[#00D4FF]/90" style={SUB_FONT}>{DEVELOPER.tagline}</p>
              {(DEVELOPER.role || DEVELOPER.organisation || DEVELOPER.location) && (
                <p className="mt-4 text-[15px] text-[#C0C6D4]">{[DEVELOPER.role, DEVELOPER.organisation, DEVELOPER.location].filter(Boolean).join(' · ')}</p>
              )}
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#C0C6D4]/85">
                {DEVELOPER.bio ?? 'Shreyash designed and engineered SKANDA: live ships around India, satellite imagery, area alerts, 24-hour replay, live conflict data, India-first coverage and bring-your-own-key AI, built on open data and open source so anyone can run it.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {STACK.map(s => <span key={s} className="rounded-md border border-[#2A2F3A] bg-[#2A2F3A]/50 px-2.5 py-1 font-mono text-[11px] text-[#C0C6D4]">{s}</span>)}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                {links.map(l => (
                  <a key={l.label} href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#E6E9F0] transition-colors hover:border-[#00D4FF]/60 hover:text-[#00D4FF]">
                    {l.label === 'GitHub' ? <GitHubMark className="h-4 w-4" /> : l.label === 'Email' ? <Mail className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                    {l.label}
                  </a>
                ))}
                <a href="https://github.com/shreyashsinghegi2-oss/skanda" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#00D4FF]/50 bg-[#00D4FF]/10 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF] transition-colors hover:bg-[#00D4FF]/20">
                  <GitHubMark className="h-4 w-4" /> Source code
                </a>
              </div>
            </div>
          </div>
        </Section>

        {/* Research paper, in full */}
        <Section id="paper">
          <div className="relative overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-[#0B1220]/85 p-6 backdrop-blur-md sm:p-12">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#00D4FF]/10 blur-3xl" />
            <div className="relative">
              <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#00D4FF]" style={SUB_FONT}>Research paper</p>
              <h2 className="mt-3 max-w-4xl text-2xl font-bold leading-snug text-[#E6E9F0] sm:text-3xl" style={SUB_FONT}>{paper.title}</h2>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                <AuthorChip size="lg" label="By Shreyash" />
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C0C6D4]/60">December 2026 · MIT licence</span>
              </div>
              <div className="mt-8 max-w-3xl">
                <h3 className="text-lg font-semibold text-[#7FE9FF]" style={SUB_FONT}>Abstract</h3>
                <Markdown blocks={paper.abstract} />
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/paper" className="inline-flex items-center gap-2 rounded-lg border border-[#00D4FF]/50 bg-[#00D4FF]/15 px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#00D4FF] hover:bg-[#00D4FF]/25">
                  <FileText className="h-4 w-4" /> Open reading view
                </Link>
                <a href="/files/skanda-research-paper.pdf" download className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#C0C6D4] hover:border-white/30">
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              </div>
              <details className="group mt-10 border-t border-white/10 pt-6">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-[#E6E9F0] hover:text-[#00D4FF] [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /> Read the full paper here
                </summary>
                <div className="mt-6 max-w-3xl">
                  <Markdown blocks={paper.body.slice(1 + paper.abstract.length)} />
                </div>
              </details>
            </div>
          </div>
        </Section>

        <footer className="border-t border-white/[0.06] bg-[#05080F]/90 px-5 py-10 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 text-[12px] text-[#C0C6D4]/60 md:flex-row md:items-center md:justify-between">
            <p>
              <span className="font-bold tracking-[0.25em] text-[#C0C6D4]" style={BRAND_FONT}>SKANDA</span>
              <span className="mx-2">·</span>Engineered by Shreyash<span className="mx-2">·</span>MIT licence, built on the open-source OSIRIS project.
            </p>
            <div className="flex gap-5 uppercase tracking-[0.2em]">
              <Link href="/" className="hover:text-[#00D4FF]">Console</Link>
              <Link href="/docs" className="hover:text-[#00D4FF]">Docs</Link>
              <Link href="/paper" className="hover:text-[#00D4FF]">Paper</Link>
              <Link href="/privacy" className="hover:text-[#00D4FF]">Privacy</Link>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
