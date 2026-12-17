/**
 * Where the visitor is, for the "drop a pin" globe on /about: the browser's
 * own location first (it asks permission), then a city-level guess from the
 * visitor's IP through SKANDA's /api/geo, then nothing, so the globe keeps
 * its default view. The answer never leaves the browser except as that
 * /api/geo call, which the console already makes.
 */

export interface Located { lat: number; lng: number; source: 'gps' | 'ip'; label?: string }

export interface LocateDeps {
  geolocation?: Pick<Geolocation, 'getCurrentPosition'> | null;
  fetchJson?: (url: string) => Promise<unknown>;
  timeoutMs?: number;
}

const valid = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
  && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

function fromBrowser(geo: LocateDeps['geolocation'], timeoutMs: number): Promise<Located | null> {
  if (!geo) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      geo.getCurrentPosition(
        p => resolve(valid(p.coords.latitude, p.coords.longitude) ? { lat: p.coords.latitude, lng: p.coords.longitude, source: 'gps' } : null),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 10 * 60_000 },
      );
    } catch { resolve(null); }
  });
}

async function fromIp(fetchJson: LocateDeps['fetchJson']): Promise<Located | null> {
  if (!fetchJson) return null;
  try {
    const d = await fetchJson('/api/geo') as { status?: string; lat?: unknown; lon?: unknown; city?: unknown; country?: unknown } | null;
    if (!d || d.status !== 'success' || !valid(d.lat, d.lon)) return null;
    const label = [d.city, d.country].filter(x => typeof x === 'string' && x).join(', ') || undefined;
    return { lat: d.lat as number, lng: d.lon as number, source: 'ip', label };
  } catch { return null; }
}

export async function locateVisitor(deps: LocateDeps = {}): Promise<Located | null> {
  const geo = 'geolocation' in deps ? deps.geolocation
    : typeof navigator !== 'undefined' && navigator.geolocation ? navigator.geolocation : null;
  const fetchJson = deps.fetchJson ?? (typeof fetch !== 'undefined'
    ? (url: string) => fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null))
    : undefined);
  return (await fromBrowser(geo, deps.timeoutMs ?? 8000)) ?? (await fromIp(fetchJson));
}
