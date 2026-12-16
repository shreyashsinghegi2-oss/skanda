/**
 * Where the globe sits on screen, so the console can light its edge.
 *
 * MapLibre draws the globe but does not say where its outline (the limb) is.
 * We find it by walking great circles out from the map centre in several
 * directions: along each one, the projected point moves away from the centre
 * until it reaches the limb, then turns back as it goes round the far side.
 * The farthest point in each direction is on the limb, and a circle fitted
 * through those points is the outline the halo is drawn on.
 */

export interface ScreenPoint { x: number; y: number }
export interface LimbCircle { x: number; y: number; r: number }

const DEG = Math.PI / 180;

/** The point `angle` radians along the great circle from (lat, lng) heading `bearing` radians. */
export function greatCirclePoint(lat: number, lng: number, bearing: number, angle: number): [number, number] {
  const φ1 = lat * DEG;
  const λ1 = lng * DEG;
  const sinφ2 = Math.sin(φ1) * Math.cos(angle) + Math.cos(φ1) * Math.sin(angle) * Math.cos(bearing);
  const φ2 = Math.asin(Math.max(-1, Math.min(1, sinφ2)));
  const λ2 = λ1 + Math.atan2(
    Math.sin(bearing) * Math.sin(angle) * Math.cos(φ1),
    Math.cos(angle) - Math.sin(φ1) * sinφ2,
  );
  // Normalise longitude to [-180, 180).
  const lngOut = ((((λ2 / DEG) + 540) % 360) - 180);
  return [lngOut, φ2 / DEG];
}

/**
 * Fit the globe's outline from a projection function.
 *
 * `project` maps [lng, lat] to screen pixels and must return points on the
 * far side of the globe too (MapLibre's `map.project` does). Returns null
 * when the result is not a usable circle (for example a projection that
 * failed, or a flat map).
 */
export function fitLimbCircle(
  project: (lngLat: [number, number]) => ScreenPoint,
  center: { lat: number; lng: number },
  directions = 16,
): LimbCircle | null {
  const origin = project([center.lng, center.lat]);
  if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) return null;

  const dist = (bearing: number, angle: number) => {
    const p = project(greatCirclePoint(center.lat, center.lng, bearing, angle));
    return Number.isFinite(p.x) && Number.isFinite(p.y) ? Math.hypot(p.x - origin.x, p.y - origin.y) : -1;
  };

  const limb: ScreenPoint[] = [];
  for (let i = 0; i < directions; i++) {
    const bearing = (i / directions) * 2 * Math.PI;
    // Coarse pass every 6°, then a golden-section refine around the best.
    let best = 0;
    let bestD = -1;
    for (let a = 6; a <= 174; a += 6) {
      const d = dist(bearing, a * DEG);
      if (d > bestD) { bestD = d; best = a; }
    }
    if (bestD <= 0) continue;
    let lo = Math.max(0, best - 6) * DEG;
    let hi = Math.min(180, best + 6) * DEG;
    const g = (Math.sqrt(5) - 1) / 2;
    let c = hi - g * (hi - lo);
    let d = lo + g * (hi - lo);
    let fc = dist(bearing, c);
    let fd = dist(bearing, d);
    for (let k = 0; k < 14; k++) {
      if (fc > fd) { hi = d; d = c; fd = fc; c = hi - g * (hi - lo); fc = dist(bearing, c); }
      else { lo = c; c = d; fc = fd; d = lo + g * (hi - lo); fd = dist(bearing, d); }
    }
    const p = project(greatCirclePoint(center.lat, center.lng, bearing, (lo + hi) / 2));
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) limb.push(p);
  }
  if (limb.length < Math.max(4, directions / 2)) return null;

  const x = limb.reduce((s, p) => s + p.x, 0) / limb.length;
  const y = limb.reduce((s, p) => s + p.y, 0) / limb.length;
  const r = limb.reduce((s, p) => s + Math.hypot(p.x - x, p.y - y), 0) / limb.length;
  if (!Number.isFinite(r) || r < 4) return null;
  return { x, y, r };
}

/**
 * How strongly to draw the halo at a zoom level: full on the whole-globe view,
 * gone once the globe fills the screen and its edge is out of sight.
 */
export function haloStrength(zoom: number, circle: LimbCircle | null, viewport: { width: number; height: number }): number {
  if (!circle) return 0;
  const byZoom = zoom <= 3.2 ? 1 : zoom >= 4.6 ? 0 : (4.6 - zoom) / 1.4;
  // A limb that lies wholly outside the viewport is not worth lighting.
  const reach = Math.hypot(viewport.width, viewport.height) * 0.75;
  const byFit = circle.r > reach ? 0 : 1;
  return Math.max(0, Math.min(1, byZoom * byFit));
}
