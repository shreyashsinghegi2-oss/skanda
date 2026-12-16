/**
 * The console's quiet, layered space behind the globe.
 *
 * Sits under the map canvas (which is transparent off the globe) and stays
 * deliberately dim: a midnight-navy base, a soft blue light behind where the
 * globe rests, a faint world-map texture, a sparse field of stars and a low
 * atmospheric horizon. Nothing here moves or takes pointer events, so it costs
 * one composited layer and never competes with the data on the globe.
 */

/** A small fixed star field, the same on every load (no random flicker between renders). */
function stars(count: number): { x: number; y: number; r: number; o: number }[] {
  let seed = 20261216;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  return Array.from({ length: count }, () => ({
    x: +(rnd() * 100).toFixed(2),
    y: +(rnd() * 100).toFixed(2),
    r: +(0.35 + rnd() * rnd() * 0.9).toFixed(2),
    o: +(0.12 + rnd() * 0.38).toFixed(2),
  }));
}
const STARS = stars(140);

export default function ConsoleBackdrop() {
  return (
    <div aria-hidden="true" className="console-backdrop">
      <div className="console-backdrop__texture" />
      <svg className="console-backdrop__stars" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x * 16} cy={s.y * 10} r={s.r} fill="#D8ECFF" opacity={s.o} />
        ))}
      </svg>
      <div className="console-backdrop__glow" />
      <div className="console-backdrop__horizon" />
      <div className="console-backdrop__vignette" />
    </div>
  );
}
