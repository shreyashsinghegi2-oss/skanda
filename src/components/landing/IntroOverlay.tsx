'use client';

/**
 * The first-visit introduction on /about: what SKANDA stands for, what it
 * is, how it fits into Arthamind and Artha Bench, its features, who it helps
 * and its reach. English is always offered; Hindi and Marathi too. "Skip
 * intro" is always on screen, as is Escape. A Listen button reads the whole
 * page aloud with the browser's own speech voices.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ExternalLink, Square, Volume2, X } from 'lucide-react';
import { INTRO, introScript, type IntroLang } from '@/lib/landing/intro-content';
import FullForm from '@/components/landing/FullForm';
import { ARTHAMIND_URL } from '@/lib/arthamind';

const SUB_FONT = { fontFamily: 'var(--font-brand-sub, "Exo 2"), system-ui, sans-serif' };
const BRAND_FONT = { fontFamily: 'var(--font-brand, Orbitron), sans-serif' };
const LANGS: IntroLang[] = ['en', 'hi', 'mr'];

export default function IntroOverlay({ onClose }: { onClose: () => void }) {
  const [lang, setLang] = useState<IntroLang>('en');
  const [speaking, setSpeaking] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const c = INTRO[lang];
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    skipRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [onClose]);

  const changeLang = (l: IntroLang) => {
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
    setLang(l);
  };

  const toggleSpeech = () => {
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(introScript(c));
    u.lang = c.speechLang;
    const voice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith(c.speechLang.slice(0, 2)));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-labelledby="skanda-intro-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[90] overflow-y-auto bg-[#0B1220] text-[#E8EEF5]"
    >
      <div aria-hidden className="pointer-events-none fixed inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#00D4FF 1px, transparent 1px), linear-gradient(90deg, #00D4FF 1px, transparent 1px)', backgroundSize: '56px 56px' }} />

      {/* top bar: always visible */}
      <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0B1220]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand emblem */}
          <img src="/brand/skanda-emblem.png" alt="" width={32} height={32} className="h-8 w-8" />
          <span className="text-sm font-bold tracking-[0.24em] text-white" style={BRAND_FONT}>SKANDA</span>
          <div className="ml-auto flex items-center gap-1 rounded-full border border-white/15 p-0.5" role="group" aria-label="Language">
            {LANGS.map(l => (
              <button key={l} type="button" onClick={() => changeLang(l)} aria-pressed={lang === l}
                className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${lang === l ? 'bg-[#00D4FF] text-[#0B1220]' : 'text-white/80 hover:text-white'}`}>
                {INTRO[l].langName}
              </button>
            ))}
          </div>
          {canSpeak && (
            <button type="button" onClick={toggleSpeech}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12px] font-semibold text-white hover:border-[#00D4FF]">
              {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />} {speaking ? c.stop : c.listen}
            </button>
          )}
          <button ref={skipRef} type="button" onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[12.5px] font-bold text-[#0B1220] shadow hover:bg-[#00D4FF]">
            {c.skip} <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div lang={lang} className="relative mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <p className="text-[12px] font-bold uppercase tracking-[0.3em] text-[#00D4FF]" style={SUB_FONT}>{c.fullFormTitle}</p>
        <h2 id="skanda-intro-title" className="mt-3 text-[13vw] font-extrabold leading-none tracking-[0.18em] text-white sm:text-7xl" style={BRAND_FONT}>SKANDA</h2>
        <p className="mt-4 max-w-4xl text-xl font-semibold leading-snug text-white sm:text-3xl" style={SUB_FONT}>
          <FullForm initialClass="text-[#00D4FF]" />
        </p>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#C0C6D4] sm:text-base">{c.fullFormGloss}</p>

        <div className="mt-10 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h3 className="text-lg font-bold text-white" style={SUB_FONT}>{c.whatTitle}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-[#D5DCE6]">{c.what}</p>
          </section>
          <section className="flex flex-col items-start justify-center rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/[0.07] p-6">
            <p className="text-5xl font-extrabold text-white sm:text-6xl" style={BRAND_FONT}>{c.reachNumber}</p>
            <p className="mt-2 text-lg font-semibold text-white" style={SUB_FONT}>{c.reachText}</p>
            <p className="mt-2 text-[12px] text-[#C0C6D4]">{c.reachNote}</p>
          </section>
        </div>

        <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <h3 className="text-lg font-bold text-white" style={SUB_FONT}>{c.arthaTitle}</h3>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[#D5DCE6]">
            {c.artha.map(p => <p key={p}>{p}</p>)}
          </div>
          <a href={ARTHAMIND_URL} target="_blank" rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-md border-2 border-[#00D4FF] px-4 py-2 text-[13px] font-bold text-[#00D4FF] hover:bg-[#00D4FF] hover:text-[#0B1220]">
            {c.openArthamind} <ExternalLink className="h-4 w-4" />
          </a>
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h3 className="text-lg font-bold text-white" style={SUB_FONT}>{c.featuresTitle}</h3>
            <ul className="mt-3 space-y-2 text-[14.5px] leading-relaxed text-[#D5DCE6]">
              {c.features.map(f => (
                <li key={f} className="flex gap-2.5"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />{f}</li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h3 className="text-lg font-bold text-white" style={SUB_FONT}>{c.usesTitle}</h3>
            <ul className="mt-3 space-y-3 text-[14.5px] leading-relaxed">
              {c.uses.map(([who, how]) => (
                <li key={who}><span className="font-semibold text-white">{who}.</span> <span className="text-[#D5DCE6]">{how}</span></li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button type="button" onClick={onClose}
            className="inline-flex items-center gap-2 rounded-md bg-[#00D4FF] px-6 py-3 text-[14px] font-bold text-[#0B1220] hover:bg-white">
            {c.enter} <ArrowRight className="h-4 w-4" />
          </button>
          <span className="text-[12px] text-[#C0C6D4]">Engineered by Shreyash · part of Arthamind</span>
        </div>
      </div>
    </motion.div>
  );
}
