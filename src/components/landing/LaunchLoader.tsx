'use client';

/**
 * The launch screen for /about: Deep Navy, with the globe-and-satellite
 * loader. It is in the server-rendered HTML, so it shows at once, and lifts
 * when the page has loaded (at least briefly, at most a few seconds). If
 * scripts never run, a CSS animation fades it out on its own.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import GlobeLoader from '@/components/GlobeLoader';

const MIN_MS = 900;
const MAX_MS = 5000;

export default function LaunchLoader({ onDone }: { onDone?: () => void }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const start = performance.now();
    let timer = 0;
    const finish = () => {
      window.clearTimeout(timer);
      const wait = Math.max(0, MIN_MS - (performance.now() - start));
      timer = window.setTimeout(() => setShow(false), wait);
    };
    const cap = window.setTimeout(() => setShow(false), MAX_MS);
    if (document.readyState === 'complete') finish();
    else window.addEventListener('load', finish, { once: true });
    return () => { window.clearTimeout(timer); window.clearTimeout(cap); window.removeEventListener('load', finish); };
  }, []);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          key="launch"
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          className="skanda-launch fixed inset-0 z-[95] flex flex-col items-center justify-center bg-[#0B1220]"
        >
          <GlobeLoader tone="navy" size={170} />
          <p className="mt-6 text-3xl font-extrabold tracking-[0.3em] text-white" style={{ fontFamily: 'var(--font-brand, Orbitron), sans-serif' }}>SKANDA</p>
          <p className="mt-2 max-w-[90vw] text-center text-[12px] tracking-[0.08em] text-[#C0C6D4]" style={{ fontFamily: 'var(--font-brand-sub, "Exo 2"), sans-serif' }}>
            Spatio-temporal Knowledge Aggregation Network for Detection and Analysis
          </p>
          <p className="mt-6 text-[10px] uppercase tracking-[0.35em] text-[#00D4FF]">Loading</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
