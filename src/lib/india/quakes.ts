/**
 * SKANDA — earthquakes in and around India.
 *
 * Primary: the National Center for Seismology (NCS), which locates many
 * small Indian quakes that global networks miss. NCS publishes no data feed,
 * only a web page with a table, so we read that table. If its layout changes
 * the parser finds no rows, and we fall back to the USGS feed for the same
 * area (keyless, but only the larger events). The answer says which one it is.
 */

import { SKANDA_UA } from '@/lib/httpJson';

export const NCS_URL = 'https://riseq.seismo.gov.in/riseq/earthquake';
export const USGS_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
/** India and neighbours: w, s, e, n. */
export const INDIA_BBOX = [66, 5, 99, 38] as const;

const TTL_MS = 5 * 60_000;
const FAIL_REST_MS = 3 * 60_000;

export interface IndiaQuake {
  id: string;
  lat: number;
  lng: number;
  magnitude: number;
  depth_km: number | null;
  /** ISO time, UTC. */
  time: string;
  region: string;
  place: string;
  status: string;
}

export type QuakeSource = 'ncs' | 'usgs';

type FetchFn = typeof fetch;

const strip = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** "2026-12-03 16:17:42" (IST, optionally suffixed) → ISO UTC. */
export function istToIso(raw: string): string | null {
  const m = raw.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+05:30`);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

/**
 * Reads the NCS table. Columns are found by their header names, so a column
 * moving does not break it; a header disappearing makes it return nothing.
 */
export function parseNcsTable(html: string): IndiaQuake[] {
  const rows = [...html.matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)].map(r =>
    [...r[0].matchAll(/<t([hd])[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => strip(c[2])),
  );
  const headerAt = rows.findIndex(r => r.some(c => /^magnitude/i.test(c)) && r.some(c => /origin\s*time/i.test(c)));
  if (headerAt < 0) return [];
  const header = rows[headerAt].map(c => c.toLowerCase());
  const col = (re: RegExp) => header.findIndex(h => re.test(h));
  const iMag = col(/^magnitude/), iTime = col(/origin\s*time/), iLat = col(/^lat/), iLng = col(/^lon/);
  const iDepth = col(/^depth/), iRegion = col(/^region/), iPlace = col(/^location/), iType = col(/^type/);
  if ([iMag, iTime, iLat, iLng].some(i => i < 0)) return [];

  const out: IndiaQuake[] = [];
  for (const r of rows.slice(headerAt + 1)) {
    const magnitude = parseFloat(r[iMag] ?? '');
    const lat = Number(r[iLat]);
    const lng = Number(r[iLng]);
    const time = istToIso(r[iTime] ?? '');
    if (!Number.isFinite(magnitude) || !Number.isFinite(lat) || !Number.isFinite(lng) || !time) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    const depth = iDepth >= 0 ? Number(r[iDepth]) : NaN;
    out.push({
      id: `ncs:${time}:${lat}:${lng}`,
      lat, lng, magnitude,
      depth_km: Number.isFinite(depth) ? depth : null,
      time,
      region: iRegion >= 0 ? r[iRegion] ?? '' : '',
      place: iPlace >= 0 ? r[iPlace] ?? '' : '',
      status: iType >= 0 ? r[iType] ?? '' : '',
    });
  }
  return out;
}

export function parseUsgs(raw: unknown): IndiaQuake[] {
  const features = (raw as { features?: unknown[] })?.features;
  if (!Array.isArray(features)) throw new Error('USGS answer had no features');
  const out: IndiaQuake[] = [];
  for (const f of features as { id?: string; properties?: Record<string, unknown>; geometry?: { coordinates?: number[] } }[]) {
    const [lng, lat, depth] = f.geometry?.coordinates ?? [];
    const mag = Number(f.properties?.mag);
    const t = Number(f.properties?.time);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(mag) || !Number.isFinite(t)) continue;
    out.push({
      id: `usgs:${f.id ?? t}`,
      lat, lng, magnitude: mag,
      depth_km: Number.isFinite(depth) ? depth : null,
      time: new Date(t).toISOString(),
      region: '',
      place: String(f.properties?.place ?? ''),
      status: String(f.properties?.status ?? ''),
    });
  }
  return out;
}

async function fetchNcs(fetchFn: FetchFn): Promise<IndiaQuake[]> {
  const res = await fetchFn(NCS_URL, { headers: { 'User-Agent': SKANDA_UA, Accept: 'text/html' }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`NCS responded ${res.status}`);
  const quakes = parseNcsTable(await res.text());
  if (!quakes.length) throw new Error('NCS page had no readable quake table');
  return quakes;
}

async function fetchUsgs(fetchFn: FetchFn, now: number): Promise<IndiaQuake[]> {
  const [w, s, e, n] = INDIA_BBOX;
  const q = new URLSearchParams({
    format: 'geojson',
    starttime: new Date(now - 7 * 86_400_000).toISOString().slice(0, 19),
    minlatitude: String(s), maxlatitude: String(n), minlongitude: String(w), maxlongitude: String(e),
    minmagnitude: '2.5', orderby: 'time', limit: '500',
  });
  const res = await fetchFn(`${USGS_URL}?${q}`, { headers: { 'User-Agent': SKANDA_UA }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`USGS responded ${res.status}`);
  return parseUsgs(await res.json());
}

export interface QuakeResult { source: QuakeSource; quakes: IndiaQuake[]; fetchedAt: number; skipped: string[] }

let cache: QuakeResult | null = null;
let ncsRestUntil = 0;
let inflight: Promise<QuakeResult> | null = null;

export function resetIndiaQuakes(): void {
  cache = null;
  ncsRestUntil = 0;
  inflight = null;
}

async function load(fetchFn: FetchFn, now: number): Promise<QuakeResult> {
  const skipped: string[] = [];
  if (now >= ncsRestUntil) {
    try {
      return { source: 'ncs', quakes: await fetchNcs(fetchFn), fetchedAt: now, skipped };
    } catch (e) {
      ncsRestUntil = now + FAIL_REST_MS;
      skipped.push(e instanceof Error ? e.message : 'NCS failed');
    }
  } else {
    skipped.push('NCS resting after a failure');
  }
  return { source: 'usgs', quakes: await fetchUsgs(fetchFn, now), fetchedAt: now, skipped };
}

export async function indiaQuakes(deps: { fetchFn?: FetchFn; now?: () => number } = {}): Promise<QuakeResult> {
  const now = (deps.now ?? Date.now)();
  if (cache && now - cache.fetchedAt < TTL_MS) return cache;
  inflight ??= load(deps.fetchFn ?? fetch, now).finally(() => { inflight = null; });
  try {
    cache = await inflight;
    return cache;
  } catch (e) {
    if (cache) return cache;
    throw e;
  }
}
