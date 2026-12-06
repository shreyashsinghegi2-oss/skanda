/**
 * SKANDA — India disaster and weather warnings from NDMA SACHET.
 *
 * SACHET is India's national Common Alerting Protocol (CAP) gateway. IMD
 * weather warnings, state disaster authorities, CWC flood forecasts and
 * INCOIS ocean alerts all publish through it. It is keyless.
 *
 * The "RSS" address answers with an HTML list, not RSS, so we read the
 * CAP identifiers out of its links. Each identifier has a CAP 1.2 document,
 * and the area outline is a separate file named in a "Polygon URL"
 * parameter. Only sachet.ndma.gov.in is ever fetched.
 */

import { SKANDA_UA } from '@/lib/httpJson';

export const SACHET_HOST = 'sachet.ndma.gov.in';
export const SACHET_LIST_URL = `https://${SACHET_HOST}/cap_public_website/rss/rss_india.xml`;
export const SACHET_CAP_URL = `https://${SACHET_HOST}/cap_public_website/FetchXMLFile?identifier=`;
export const SACHET_ATTRIBUTION = 'NDMA SACHET (CAP alerts from IMD, state SDMAs, CWC and INCOIS)';

/** Most alerts read per refresh: each costs up to two requests to SACHET. */
export const MAX_ALERTS = 60;
const CONCURRENCY = 4;
const LIST_TTL_MS = 5 * 60_000;
const FAIL_REST_MS = 2 * 60_000;
const RATE_REST_MS = 10 * 60_000;

export interface IndiaAlert {
  id: string;
  sender: string;
  event: string;
  headline: string;
  severity: string;
  urgency: string;
  certainty: string;
  category: string;
  area: string;
  sent: string;
  expires: string;
  /** Rings as [lng, lat] pairs, closed. Empty when the alert has no outline. */
  polygons: [number, number][][];
}

type FetchFn = typeof fetch;

// ── Parsing ──────────────────────────────────────────────────────────

/** CAP identifiers in list order, without repeats. */
export function parseList(body: string): string[] {
  const seen = new Set<string>();
  for (const m of body.matchAll(/FetchXMLFile\?identifier=(\d{6,24})/g)) seen.add(m[1]);
  return [...seen];
}

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
    .trim();
}

/** First text of <cap:tag> or <tag> inside `xml`. */
function tag(xml: string, name: string): string {
  const m = xml.match(new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`));
  return m ? decode(m[1]) : '';
}

function allTags(xml: string, name: string): string[] {
  const re = new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'g');
  return [...xml.matchAll(re)].map(m => decode(m[1]));
}

/** "lat,lon lat,lon …" (CAP order) → a closed [lng, lat] ring, or null. */
export function parseRing(text: string): [number, number][] | null {
  const ring: [number, number][] = [];
  for (const pair of text.trim().split(/\s+/)) {
    const [lat, lng] = pair.split(',').map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    ring.push([lng, lat]);
  }
  if (ring.length < 3) return null;
  const [a, z] = [ring[0], ring[ring.length - 1]];
  if (a[0] !== z[0] || a[1] !== z[1]) ring.push([a[0], a[1]]);
  return ring;
}

export interface ParsedCap { alert: IndiaAlert; polygonUrl: string | null }

export function parseCap(xml: string, fallbackId: string): ParsedCap | null {
  if (!/<(?:\w+:)?alert[\s>]/.test(xml)) return null;
  const info = xml.match(/<(?:\w+:)?info[\s>][\s\S]*?<\/(?:\w+:)?info>/)?.[0] ?? xml;
  let polygonUrl: string | null = null;
  for (const p of info.matchAll(/<(?:\w+:)?parameter[\s>]([\s\S]*?)<\/(?:\w+:)?parameter>/g)) {
    if (/polygon\s*url/i.test(tag(p[1], 'valueName'))) polygonUrl = tag(p[1], 'value') || null;
  }
  const polygons = allTags(info, 'polygon').map(parseRing).filter((r): r is [number, number][] => !!r);
  return {
    alert: {
      id: tag(xml, 'identifier') || fallbackId,
      sender: tag(xml, 'senderName') || tag(xml, 'sender'),
      event: tag(info, 'event'),
      headline: tag(info, 'headline'),
      severity: tag(info, 'severity') || 'Unknown',
      urgency: tag(info, 'urgency'),
      certainty: tag(info, 'certainty'),
      category: tag(info, 'category'),
      area: allTags(info, 'areaDesc').join('; '),
      sent: tag(xml, 'sent'),
      expires: tag(info, 'expires'),
      polygons,
    },
    polygonUrl,
  };
}

/** Only SACHET's own polygon files are fetched, whatever the CAP says. */
export function safePolygonUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname === SACHET_HOST ? u.toString() : null;
  } catch {
    return null;
  }
}

export function parsePolygonFile(xml: string): [number, number][][] {
  return allTags(xml, 'polygon').map(parseRing).filter((r): r is [number, number][] => !!r);
}

export function isExpired(alert: IndiaAlert, now: number): boolean {
  const t = Date.parse(alert.expires);
  return Number.isFinite(t) && t < now;
}

// ── Fetching ─────────────────────────────────────────────────────────

export class SachetError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

async function getText(fetchFn: FetchFn, url: string): Promise<string> {
  const res = await fetchFn(url, {
    headers: { 'User-Agent': SKANDA_UA, Accept: 'application/xml, text/xml, text/html' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new SachetError(`SACHET responded ${res.status}`, res.status);
  return res.text();
}

interface State {
  list?: { ids: string[]; at: number };
  inflight?: Promise<IndiaAlert[]>;
  /** CAP documents do not change once issued, so each is read once. */
  caps: Map<string, IndiaAlert | null>;
  restUntil?: number;
  lastGood?: { alerts: IndiaAlert[]; at: number };
}

const state: State = { caps: new Map() };

export function resetSachet(): void {
  state.list = undefined;
  state.inflight = undefined;
  state.caps.clear();
  state.restUntil = undefined;
  state.lastGood = undefined;
}

async function readOne(fetchFn: FetchFn, id: string): Promise<IndiaAlert | null> {
  if (state.caps.has(id)) return state.caps.get(id) ?? null;
  const parsed = parseCap(await getText(fetchFn, SACHET_CAP_URL + id), id);
  if (parsed && !parsed.alert.polygons.length) {
    const url = safePolygonUrl(parsed.polygonUrl);
    if (url) {
      try {
        parsed.alert.polygons = parsePolygonFile(await getText(fetchFn, url));
      } catch {
        // An alert without its outline is still worth listing.
      }
    }
  }
  const alert = parsed?.alert ?? null;
  state.caps.set(id, alert);
  if (state.caps.size > 1000) state.caps.delete(state.caps.keys().next().value as string);
  return alert;
}

async function refresh(fetchFn: FetchFn, now: number): Promise<IndiaAlert[]> {
  if (!state.list || now - state.list.at > LIST_TTL_MS) {
    state.list = { ids: parseList(await getText(fetchFn, SACHET_LIST_URL)).slice(0, MAX_ALERTS), at: now };
  }
  const ids = state.list.ids;
  const out: (IndiaAlert | null)[] = new Array(ids.length).fill(null);
  let next = 0;
  let firstError: unknown = null;
  const worker = async () => {
    while (next < ids.length) {
      const i = next++;
      try {
        out[i] = await readOne(fetchFn, ids[i]);
      } catch (e) {
        firstError ??= e;
        if (e instanceof SachetError && e.status === 429) next = ids.length; // stop asking
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const alerts = out.filter((a): a is IndiaAlert => !!a && !isExpired(a, now));
  if (!alerts.length && firstError) throw firstError;
  return alerts;
}

export interface SachetResult { alerts: IndiaAlert[]; fetchedAt: number; stale: boolean }

export async function indiaAlerts(deps: { fetchFn?: FetchFn; now?: () => number } = {}): Promise<SachetResult> {
  const fetchFn = deps.fetchFn ?? fetch;
  const now = (deps.now ?? Date.now)();
  if (state.lastGood && now - state.lastGood.at < LIST_TTL_MS) {
    return { alerts: state.lastGood.alerts.filter(a => !isExpired(a, now)), fetchedAt: state.lastGood.at, stale: false };
  }
  if (state.restUntil && now < state.restUntil) {
    if (state.lastGood) return { alerts: state.lastGood.alerts, fetchedAt: state.lastGood.at, stale: true };
    throw new SachetError('SACHET is resting after a failure');
  }
  state.inflight ??= refresh(fetchFn, now).finally(() => { state.inflight = undefined; });
  try {
    const alerts = await state.inflight;
    state.lastGood = { alerts, at: now };
    state.restUntil = undefined;
    return { alerts, fetchedAt: now, stale: false };
  } catch (e) {
    state.restUntil = now + (e instanceof SachetError && e.status === 429 ? RATE_REST_MS : FAIL_REST_MS);
    if (state.lastGood) return { alerts: state.lastGood.alerts, fetchedAt: state.lastGood.at, stale: true };
    throw e;
  }
}
