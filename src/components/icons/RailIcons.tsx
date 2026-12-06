import type { CSSProperties, ReactNode } from 'react';

/**
 * SKANDA's layer-rail icons. Each is a line icon in the current colour with
 * one cyan detail, and each moves when its button is hovered or focused: the
 * plane takes off, the ship rides a wave, the satellite runs its orbit. The
 * motion lives in globals.css (`.skanda-ri`) and stops for reduced motion.
 */
type Props = { className?: string; style?: CSSProperties };

const ACCENT = '#00D4FF';

function Icon({ name, className = '', style, children }: Props & { name: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden className={`skanda-ri skanda-ri-${name} ${className}`} style={{ overflow: 'visible', ...style }}>
      {children}
    </svg>
  );
}

/** WEATHER: a cloud over a sun whose rays turn. */
export function WeatherIcon(p: Props) {
  return (
    <Icon name="weather" {...p}>
      <g className="ri-spin" style={{ transformOrigin: '9px 8px' }}>
        <path d="M9 2.5v1.5M3.5 8H5M4.8 3.8l1 1M13.2 3.8l-1 1" stroke={ACCENT} />
      </g>
      <path d="M6.2 9.6A3 3 0 0 1 12 7.5" />
      <path d="M7 19h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 19Z" />
    </Icon>
  );
}

/** AVIATION: an airliner that takes off from a runway on hover. */
export function AviationIcon(p: Props) {
  return (
    <Icon name="aviation" {...p}>
      <path d="M2.5 21h9" stroke={ACCENT} strokeDasharray="2 2" className="ri-runway" />
      <g className="ri-takeoff">
        <g transform="rotate(45 12 11)">
          <path d="M12 3.5c.9 0 1.3 1 1.3 2.2V9l6.2 3.6v1.6l-6.2-1.8v3.8l1.8 1.4v1.3L12 18.2l-3.1.7v-1.3l1.8-1.4v-3.8l-6.2 1.8v-1.6L10.7 9V5.7c0-1.2.4-2.2 1.3-2.2Z" />
        </g>
      </g>
    </Icon>
  );
}

/** MARITIME: a ship that rides a moving wave. */
export function MaritimeIcon(p: Props) {
  return (
    <Icon name="maritime" {...p}>
      <g className="ri-bob">
        <path d="M4 14.5h16l-2.2 4.2H6.2Z" />
        <path d="M7 14.5V10h7l2 4.5M10 10V7h2.5v3" />
      </g>
      <path className="ri-wave" d="M1 21c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0" stroke={ACCENT} />
    </Icon>
  );
}

/** GROUND TRANSIT: a bus whose headlights flash. */
export function TransitIcon(p: Props) {
  return (
    <Icon name="transit" {...p}>
      <rect x="5" y="3" width="14" height="15" rx="2.5" />
      <path d="M5 11h14M8 21v-3M16 21v-3" />
      <circle className="ri-blink" cx="8.5" cy="14.5" r="1" fill={ACCENT} stroke="none" />
      <circle className="ri-blink" cx="15.5" cy="14.5" r="1" fill={ACCENT} stroke="none" />
    </Icon>
  );
}

/** SPACE TRACKING: a satellite running its orbit. */
export function SpaceIcon(p: Props) {
  return (
    <Icon name="space" {...p}>
      <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)" strokeDasharray="1.5 2" opacity={0.6} />
      <circle cx="12" cy="12" r="2.6" />
      <g className="ri-orbit" style={{ transformOrigin: '12px 12px' }}>
        <g transform="translate(19.5 7.6) rotate(-25)">
          <rect x="-1" y="-1" width="2" height="2" fill={ACCENT} stroke="none" />
          <path d="M-4 0h2M2 0h2" stroke={ACCENT} strokeWidth={1.5} />
        </g>
      </g>
    </Icon>
  );
}

/** SURVEILLANCE: a camera that pans, with a blinking record light. */
export function SurveillanceIcon(p: Props) {
  return (
    <Icon name="surveil" {...p}>
      <g className="ri-pan" style={{ transformOrigin: '6px 8px' }}>
        <path d="M3 6.5 17.5 10l-1.4 4.6L1.8 11Z" />
        <path d="M17.5 10 21 9l-.5 4.6-4.4 1" />
        <circle className="ri-blink" cx="6" cy="8.6" r="0.9" fill="#FF3D3D" stroke="none" />
      </g>
      <path d="M8 13.4 7 18H3M3 15.5V21" />
    </Icon>
  );
}

/** NATURAL HAZARDS: a seismograph line that pulses. */
export function HazardIcon(p: Props) {
  return (
    <Icon name="hazard" {...p}>
      <path className="ri-pulse" d="M1.5 13h4l2-5 3 10 3-13 2.5 8h6.5" />
      <path d="M12 22c-1.6 0-2.6-1-2.6-2.4 0-1.2.9-1.9 1.4-3 .9.8 1.7 1.3 2 2.2.3-.5.4-1 .3-1.6 1 .8 1.5 1.6 1.5 2.5 0 1.3-1 2.3-2.6 2.3Z" stroke={ACCENT} strokeWidth={1.4} />
    </Icon>
  );
}

/** THREATS & INTEL: a hazard triangle and a crosshair that locks in. */
export function ThreatIcon(p: Props) {
  return (
    <Icon name="threat" {...p}>
      <path d="M12 2.5 22 20H2Z" />
      <g className="ri-lock" style={{ transformOrigin: '12px 14px' }} stroke={ACCENT}>
        <circle cx="12" cy="14" r="2.6" />
        <path d="M12 9.6v1.6M12 16.8v1.6M7.6 14h1.6M14.8 14h1.6" />
      </g>
    </Icon>
  );
}

/** INDIA: a map pin that drops and bounces. */
export function IndiaIcon(p: Props) {
  return (
    <Icon name="india" {...p}>
      <g className="ri-drop">
        <path d="M12 21s-6-5.6-6-10.5A6 6 0 0 1 18 10.5C18 15.4 12 21 12 21Z" />
        <circle cx="12" cy="10.5" r="2" fill={ACCENT} stroke="none" />
      </g>
      <path d="M8 22h8" stroke={ACCENT} opacity={0.6} />
    </Icon>
  );
}

/** NETWORK INTEL: three linked nodes with packets running between them. */
export function NetworkIcon(p: Props) {
  return (
    <Icon name="network" {...p}>
      <circle cx="5" cy="18" r="2.4" />
      <circle cx="19" cy="18" r="2.4" />
      <circle cx="12" cy="5" r="2.4" />
      <path d="M6.3 16 10.8 7M17.7 16 13.2 7M7.4 18h9.2" />
      <path className="ri-packets" d="M6.3 16 10.8 7M17.7 16 13.2 7M7.4 18h9.2" stroke={ACCENT} strokeDasharray="1.5 6" />
    </Icon>
  );
}

/** NET & EVENT INTEL: a globe whose link breaks and rejoins. */
export function NetEventIcon(p: Props) {
  return (
    <Icon name="netevent" {...p}>
      <circle cx="10" cy="12" r="8" />
      <path d="M2 12h16M10 4c2.4 2.3 3.4 5 3.4 8s-1 5.7-3.4 8c-2.4-2.3-3.4-5-3.4-8s1-5.7 3.4-8Z" />
      <path className="ri-snap" d="M17 17.5 19 19.5M20.5 15.5l2 2" stroke={ACCENT} />
    </Icon>
  );
}

/** DISPLAY: a half-lit globe whose terminator sweeps. */
export function DisplayIcon(p: Props) {
  return (
    <Icon name="display" {...p}>
      <circle cx="12" cy="12" r="9" />
      <path className="ri-sweep" d="M12 3a9 9 0 0 1 0 18c2.6-2.5 4-5.6 4-9s-1.4-6.5-4-9Z" fill={ACCENT} fillOpacity={0.35} stroke={ACCENT} style={{ transformOrigin: '12px 12px' }} />
    </Icon>
  );
}
