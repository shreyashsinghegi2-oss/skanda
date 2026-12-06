/**
 * SKANDA — live conflict events from one of three sources.
 *
 *  - ACLED  (acleddata.com) when ACLED_EMAIL and ACLED_PASSWORD are set.
 *           Analyst-coded, weekly releases. OAuth password grant, 24 h token.
 *  - UCDP   (ucdpapi.pcr.uu.se) when UCDP_API_TOKEN and UCDP_VERSION are set.
 *           Candidate events, monthly releases. Free token, 5,000 requests/day.
 *  - GDELT  (keyless default). Machine-coded from news every 15 minutes, so it
 *           is the freshest but the noisiest: places and actors are approximate.
 *
 * The keyed sources are preferred when configured. If the preferred source
 * fails, the next one is tried, and the response says which one answered.
 */

import { SKANDA_UA } from '@/lib/httpJson';

export type ConflictSourceId = 'acled' | 'ucdp' | 'gdelt';

export interface ConflictEvent {
  id: string;
  lat: number;
  lng: number;
  /** ISO date or date-time of the event. */
  date: string;
  /** Short kind: "Battles", "State-based violence", "Material conflict", … */
  kind: string;
  /** Reported deaths, when the source counts them. */
  fatalities: number | null;
  country: string;
  place: string;
  actors: string;
  source: ConflictSourceId;
  url?: string;
}

export interface SourceInfo {
  id: ConflictSourceId;
  label: string;
  /** How the data is made, for the UI. */
  note: string;
  attribution: string;
  configured: boolean;
}

type FetchFn = typeof fetch;
type Env = Record<string, string | undefined>;

export const SOURCE_TEXT: Record<ConflictSourceId, Omit<SourceInfo, 'configured' | 'id'>> = {
  acled: {
    label: 'ACLED',
    note: 'Live · analyst-coded, updated weekly',
    attribution: 'Armed Conflict Location & Event Data (ACLED), acleddata.com',
  },
  ucdp: {
    label: 'UCDP',
    note: 'Live · candidate events, updated monthly',
    attribution: 'Uppsala Conflict Data Program (UCDP), ucdp.uu.se',
  },
  gdelt: {
    label: 'GDELT',
    note: 'Live · machine-coded from news every 15 min, places approximate',
    attribution: 'The GDELT Project, gdeltproject.org',
  },
};

export function acledConfigured(env: Env = process.env): boolean {
  return !!(env.ACLED_EMAIL && env.ACLED_PASSWORD);
}

export function ucdpConfigured(env: Env = process.env): boolean {
  return !!(env.UCDP_API_TOKEN && env.UCDP_VERSION);
}

/** The sources to try, best first. GDELT is always last and always present. */
export function sourceOrder(env: Env = process.env): ConflictSourceId[] {
  const order: ConflictSourceId[] = [];
  if (acledConfigured(env)) order.push('acled');
  if (ucdpConfigured(env)) order.push('ucdp');
  order.push('gdelt');
  return order;
}

export function sourceInfo(env: Env = process.env): SourceInfo[] {
  const configured = { acled: acledConfigured(env), ucdp: ucdpConfigured(env), gdelt: true };
  return (['acled', 'ucdp', 'gdelt'] as const).map(id => ({ id, configured: configured[id], ...SOURCE_TEXT[id] }));
}

/** An upstream answered with a status we should not hammer. */
export class SourceError extends Error {
  constructor(message: string, readonly status?: number, readonly retryAfterMs?: number) {
    super(message);
  }
}

function retryAfterMs(res: Response): number | undefined {
  const raw = res.headers.get('retry-after');
  if (!raw) return undefined;
  const secs = Number(raw);
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
  const at = Date.parse(raw);
  return Number.isFinite(at) ? Math.max(0, at - Date.now()) : undefined;
}

async function jsonOrThrow(res: Response, who: string): Promise<unknown> {
  if (!res.ok) throw new SourceError(`${who} responded ${res.status}`, res.status, res.status === 429 ? retryAfterMs(res) : undefined);
  return res.json();
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

function validLatLng(lat: number | null, lng: number | null): lat is number {
  return lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
}

/** YYYY-MM-DD for a time `days` before now. */
export function daysAgo(now: number, days: number): string {
  return new Date(now - days * 86_400_000).toISOString().slice(0, 10);
}

// ── ACLED ─────────────────────────────────────────────────────────────

export const ACLED_TOKEN_URL = 'https://acleddata.com/oauth/token';
export const ACLED_READ_URL = 'https://acleddata.com/api/acled/read';

interface AcledToken { value: string; expiresAt: number }
let acledToken: AcledToken | null = null;

export function resetAcledToken(): void {
  acledToken = null;
}

async function acledAccessToken(env: Env, fetchFn: FetchFn, now: number): Promise<string> {
  if (acledToken && acledToken.expiresAt > now) return acledToken.value;
  const body = new URLSearchParams({
    username: env.ACLED_EMAIL ?? '',
    password: env.ACLED_PASSWORD ?? '',
    grant_type: 'password',
    client_id: 'acled',
    scope: 'authenticated',
  });
  const res = await fetchFn(ACLED_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': SKANDA_UA },
    body,
    signal: AbortSignal.timeout(15_000),
  });
  // Never echo the response: a failed login can repeat what was sent.
  if (!res.ok) throw new SourceError(`ACLED sign-in failed (${res.status})`, res.status);
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new SourceError('ACLED sign-in returned no token');
  // Renew an hour early.
  const life = Math.max(60, (data.expires_in ?? 86_400) - 3600) * 1000;
  acledToken = { value: data.access_token, expiresAt: now + life };
  return acledToken.value;
}

export function parseAcled(raw: unknown): ConflictEvent[] {
  const rows = (raw as { data?: unknown[] })?.data;
  if (!Array.isArray(rows)) throw new SourceError('ACLED answer had no data array');
  const out: ConflictEvent[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const lat = num(r.latitude);
    const lng = num(r.longitude);
    if (!validLatLng(lat, lng)) continue;
    out.push({
      id: `acled:${str(r.event_id_cnty) || out.length}`,
      lat,
      lng: lng as number,
      date: str(r.event_date),
      kind: str(r.sub_event_type) || str(r.event_type) || 'Event',
      fatalities: num(r.fatalities),
      country: str(r.country),
      place: str(r.location),
      actors: [str(r.actor1), str(r.actor2)].filter(Boolean).join(' vs '),
      source: 'acled',
    });
  }
  return out;
}

export async function fetchAcled(env: Env, fetchFn: FetchFn, now: number, days: number, limit: number): Promise<ConflictEvent[]> {
  const token = await acledAccessToken(env, fetchFn, now);
  const q = new URLSearchParams({
    event_date: `${daysAgo(now, days)}|${daysAgo(now, 0)}`,
    event_date_where: 'BETWEEN',
    fields: 'event_id_cnty|event_date|event_type|sub_event_type|actor1|actor2|country|location|latitude|longitude|fatalities',
    limit: String(limit),
  });
  const res = await fetchFn(`${ACLED_READ_URL}?${q}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'User-Agent': SKANDA_UA },
    signal: AbortSignal.timeout(25_000),
  });
  if (res.status === 401) resetAcledToken();
  return parseAcled(await jsonOrThrow(res, 'ACLED'));
}

// ── UCDP ──────────────────────────────────────────────────────────────

export const UCDP_BASE = 'https://ucdpapi.pcr.uu.se/api/GEDEvents';

const UCDP_VIOLENCE: Record<number, string> = {
  1: 'State-based violence',
  2: 'Non-state violence',
  3: 'One-sided violence',
};

export function parseUcdp(raw: unknown): ConflictEvent[] {
  const rows = (raw as { Result?: unknown[] })?.Result;
  if (!Array.isArray(rows)) throw new SourceError('UCDP answer had no Result array');
  const out: ConflictEvent[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const lat = num(r.latitude);
    const lng = num(r.longitude);
    if (!validLatLng(lat, lng)) continue;
    const type = num(r.type_of_violence);
    out.push({
      id: `ucdp:${str(r.id) || out.length}`,
      lat,
      lng: lng as number,
      date: str(r.date_start).slice(0, 10),
      kind: (type !== null && UCDP_VIOLENCE[type]) || 'Organised violence',
      fatalities: num(r.best),
      country: str(r.country),
      place: str(r.where_coordinates) || str(r.adm_1),
      actors: [str(r.side_a), str(r.side_b)].filter(Boolean).join(' vs '),
      source: 'ucdp',
    });
  }
  return out;
}

export async function fetchUcdp(env: Env, fetchFn: FetchFn, now: number, days: number, limit: number): Promise<ConflictEvent[]> {
  const version = encodeURIComponent(env.UCDP_VERSION ?? '');
  const q = new URLSearchParams({
    pagesize: String(Math.min(1000, limit)),
    page: '0',
    // Candidate data runs a month or two behind, so look further back.
    StartDate: daysAgo(now, Math.max(days, 90)),
    EndDate: daysAgo(now, 0),
  });
  const res = await fetchFn(`${UCDP_BASE}/${version}?${q}`, {
    headers: { 'x-ucdp-access-token': env.UCDP_API_TOKEN ?? '', Accept: 'application/json', 'User-Agent': SKANDA_UA },
    signal: AbortSignal.timeout(25_000),
  });
  return parseUcdp(await jsonOrThrow(res, 'UCDP'));
}

// ── GDELT ─────────────────────────────────────────────────────────────

/** CAMEO root codes 18–20: assault, fight, unconventional mass violence. */
const GDELT_VIOLENT_ROOTS = new Set(['18', '19', '20']);
const GDELT_ROOT_LABEL: Record<string, string> = { '18': 'Assault', '19': 'Fight', '20': 'Mass violence' };

export async function fetchGdelt(limit: number): Promise<ConflictEvent[]> {
  const { fetchGdeltEvents } = await import('@/lib/gdeltEvents');
  // Material conflict only, at least two articles, to cut the noise.
  const { events } = await fetchGdeltEvents({ quads: [4], minArticles: 2, limit: Math.min(2000, limit * 3) });
  return events
    .filter(e => GDELT_VIOLENT_ROOTS.has(e.root_code))
    .slice(0, limit)
    .map(e => ({
      id: `gdelt:${e.id}`,
      lat: e.lat,
      lng: e.lng,
      date: e.date,
      kind: GDELT_ROOT_LABEL[e.root_code] ?? 'Material conflict',
      fatalities: null,
      country: e.country,
      place: e.name,
      actors: '',
      source: 'gdelt' as const,
      url: e.url,
    }));
}
