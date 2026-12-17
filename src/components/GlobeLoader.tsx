'use client';

/**
 * SKANDA's loader: a wireframe globe with a satellite circling it.
 *
 * `tone="navy"` is drawn for a Deep Navy background (the launch screens);
 * `tone="light"` for the white/paper pages. Both use the brand palette. The
 * satellite passes in front of the globe on the lower half of its orbit and
 * behind it on the upper half. With reduced motion it all stands still.
 */
import { useId } from 'react';
import { useReducedMotion } from 'framer-motion';

const TONES = {
  navy: {
    sea0: '#163049', sea1: '#0B1220', rim: '#00D4FF', grid: '#00D4FF', gridOpacity: 0.45,
    orbit: '#00D4FF', orbitOpacity: 0.45, body: '#C0C6D4', panel: '#00D4FF', text: '#C0C6D4', glow: 'rgba(0,212,255,0.35)',
  },
  light: {
    sea0: '#FFFFFF', sea1: '#D6E3E8', rim: '#0B1220', grid: '#2D6A73', gridOpacity: 0.55,
    orbit: '#0B1220', orbitOpacity: 0.35, body: '#0B1220', panel: '#0098B8', text: '#0B1220', glow: 'rgba(11,18,32,0.18)',
  },
} as const;

const ORBIT = 'M182,100 A82,24 0 1,1 18,100 A82,24 0 1,1 182,100';

function Satellite({ body, panel }: { body: string; panel: string }) {
  return (
    <g>
      <rect x={-13} y={-3.2} width={8} height={6.4} rx={1} fill={panel} />
      <rect x={5} y={-3.2} width={8} height={6.4} rx={1} fill={panel} />
      <line x1={-5} y1={0} x2={5} y2={0} stroke={body} strokeWidth={1.4} />
      <rect x={-3.4} y={-4} width={6.8} height={8} rx={1.6} fill={body} />
      <circle cx={0} cy={-5.4} r={1.3} fill={panel} />
    </g>
  );
}

export default function GlobeLoader({
  tone = 'navy',
  size = 160,
  label,
  className = '',
}: {
  tone?: keyof typeof TONES;
  size?: number;
  label?: string;
  className?: string;
}) {
  const t = TONES[tone];
  const still = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grad = `gl-sea-${uid}`;
  const clip = `gl-clip-${uid}`;
  const dur = '4.8s';

  const travel = (visibleWhen: 'front' | 'back') =>
    still ? null : (
      <>
        <animateMotion dur={dur} repeatCount="indefinite" path={ORBIT} />
        <animate attributeName="opacity" dur={dur} repeatCount="indefinite" calcMode="discrete"
          keyTimes="0;0.5" values={visibleWhen === 'front' ? '1;0' : '0;1'} />
      </>
    );

  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center gap-4 ${className}`}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden style={{ filter: `drop-shadow(0 0 18px ${t.glow})`, overflow: 'visible' }}>
        <defs>
          <radialGradient id={grad} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor={t.sea0} />
            <stop offset="100%" stopColor={t.sea1} />
          </radialGradient>
          <clipPath id={clip}><circle cx={100} cy={100} r={46} /></clipPath>
        </defs>

        <g transform="rotate(-18 100 100)">
          {/* back half of the orbit, and the satellite while it is behind */}
          <path d="M18,100 A82,24 0 0,1 182,100" fill="none" stroke={t.orbit} strokeOpacity={t.orbitOpacity * 0.6} strokeWidth={1.2} strokeDasharray="3 4" />
          <g opacity={0}>
            {travel('back')}
            <g opacity={0.55}><Satellite body={t.body} panel={t.panel} /></g>
          </g>
        </g>

        {/* the globe */}
        <circle cx={100} cy={100} r={46} fill={`url(#${grad})`} />
        <g clipPath={`url(#${clip})`} fill="none" stroke={t.grid} strokeOpacity={t.gridOpacity} strokeWidth={1}>
          {[-30, 0, 30].map(lat => {
            const y = 100 - 46 * Math.sin((lat * Math.PI) / 180);
            const rx = 46 * Math.cos((lat * Math.PI) / 180);
            return <ellipse key={lat} cx={100} cy={y} rx={rx} ry={rx * 0.16} />;
          })}
          {[0, 1, 2].map(i => (
            <ellipse key={i} cx={100} cy={100} rx={still ? [46, 30, 12][i] : 46} ry={46}>
              {!still && <animate attributeName="rx" dur="6s" repeatCount="indefinite" begin={`${-2 * i}s`} values="46;0;46" />}
            </ellipse>
          ))}
          <line x1={100} y1={54} x2={100} y2={146} />
        </g>
        <circle cx={100} cy={100} r={46} fill="none" stroke={t.rim} strokeWidth={1.6} />

        <g transform="rotate(-18 100 100)">
          {/* front half of the orbit, and the satellite while it is in front */}
          <path d="M182,100 A82,24 0 0,1 18,100" fill="none" stroke={t.orbit} strokeOpacity={t.orbitOpacity} strokeWidth={1.4} strokeDasharray="3 4" />
          <g transform={still ? 'translate(150 120)' : undefined}>
            {travel('front')}
            <Satellite body={t.body} panel={t.panel} />
          </g>
        </g>
      </svg>
      {label && (
        <span className="text-[11px] uppercase tracking-[0.28em]" style={{ color: t.text, fontFamily: 'var(--font-brand-sub, "Exo 2"), system-ui, sans-serif' }}>
          {label}
        </span>
      )}
    </div>
  );
}
