/**
 * The landing page's "mission-control blueprint" backdrop: paper-coloured
 * ground, a fine and a major grid, framed drafting panels in the corners,
 * crosshair marks around the globe and tick rulers down both edges. Pure CSS
 * and a little SVG, fixed behind the page, so it costs nothing per frame.
 */
const LINE = 'rgba(45,106,115,';

function grid(step: number, alpha: number): string {
  return `linear-gradient(${LINE}${alpha}) 1px, transparent 1px) 0 0 / ${step}px ${step}px, linear-gradient(90deg, ${LINE}${alpha}) 1px, transparent 1px) 0 0 / ${step}px ${step}px`;
}

function Panel({ className }: { className: string }) {
  return (
    <div className={`absolute border ${className}`} style={{ borderColor: `${LINE}0.16)`, background: grid(16, 0.07) }}>
      <div className="absolute inset-x-0 top-1/3 h-px" style={{ background: `${LINE}0.14)` }} />
      <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: `${LINE}0.12)` }} />
    </div>
  );
}

function Cross({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`absolute h-4 w-4 ${className}`} aria-hidden>
      <path d="M8 1v14M1 8h14" stroke="#2D6A73" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

function Ruler({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={`absolute top-[12%] bottom-[12%] ${side === 'left' ? 'left-3' : 'right-3'} w-3`}
      style={{
        background: `repeating-linear-gradient(to bottom, ${LINE}0.45) 0 1px, transparent 1px 8px)`,
        maskImage: 'linear-gradient(to bottom, transparent, black 10%, black 90%, transparent)',
      }}>
      <span className={`absolute top-1/2 ${side === 'left' ? 'left-4' : 'right-4'} -translate-y-1/2 font-mono text-[8px] tracking-[0.3em] text-[#2D6A73]/60 [writing-mode:vertical-rl]`}>
        {side === 'left' ? 'LAT ±90' : 'LNG 360'}
      </span>
    </div>
  );
}

/** `bare` drops the gridded paper ground so a backdrop underneath (the cubes) shows through. */
export default function Blueprint({ bare = false }: { bare?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={bare ? undefined : { background: `${grid(24, 0.05)}, ${grid(120, 0.09)}, #EEF2F5` }}>
      <Panel className="left-[1%] top-[8%] h-[38%] w-[20%]" />
      <Panel className="right-[1%] top-[8%] h-[38%] w-[20%]" />
      <Panel className="bottom-[6%] left-[15%] h-[18%] w-[14%] opacity-70" />
      <Panel className="bottom-[6%] right-[15%] h-[18%] w-[14%] opacity-70" />
      <div className="absolute inset-x-0 top-[49%] h-px" style={{ background: `${LINE}0.10)` }} />
      <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: `${LINE}0.08)` }} />
      <Cross className="left-[27%] top-[21%]" />
      <Cross className="right-[27%] top-[21%]" />
      <Cross className="left-[27%] bottom-[20%]" />
      <Cross className="right-[27%] bottom-[20%]" />
      <Ruler side="left" />
      <Ruler side="right" />
      {/* the globe's halo */}
      <div className="absolute left-1/2 top-1/2 h-[78vmin] w-[78vmin] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.95) 40%, rgba(255,255,255,0) 70%)' }} />
    </div>
  );
}
