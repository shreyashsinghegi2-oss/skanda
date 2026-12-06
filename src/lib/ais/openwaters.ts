/**
 * SKANDA — Open Waters AIS (keyless REST, community + open government feeds).
 *
 * Polls GET https://ais.openwaters.io/v1/vessels for a set of areas (by
 * default the seas around India) every two minutes, and looks up destination
 * and IMO for a few newly seen vessels on each poll.
 *
 * Terms (https://openwaters.io/ais/): reads work without a token, personal
 * use is free, commercial use needs a paid plan or a contributing receiver.
 * Anonymous requests may cover at most 100 square degrees, so the default
 * region is split into boxes of that size. 120 HTTP requests a minute per
 * address; we use well under ten. Every request must send a User-Agent that
 * names the app and a URL or email (OPENWATERS_CONTACT).
 *
 * Coverage is whatever terrestrial receivers hear. Around India it is thin
 * and uneven, so the panel labels it as community data, not full coverage.
 */
import { backoffDelay } from './backoff';
import { parseOpenWatersDetail, parseOpenWatersVessels } from './parse';
import type { FeedStatus, VesselUpdate } from './types';

export const OPENWATERS_BASE = 'https://ais.openwaters.io/v1';
export const OPENWATERS_ATTRIBUTION = 'AIS: Open Waters (openwaters.io/ais) and its sources';
const POLL_EVERY_MS = 2 * 60_000;
const DETAIL_PER_POLL = 10;
const DETAIL_TTL_MS = 6 * 60 * 60_000;
const ANON_MAX_SQ_DEG = 100;
const KEY_MAX_SQ_DEG = 400;

/** [minLat, minLon, maxLat, maxLon] — the order the Open Waters API uses. */
export type OwBox = [number, number, number, number];

/** Arabian Sea, Indian coasts, Sri Lanka, Bay of Bengal, Andaman Sea. Each ≤ 100 sq°. */
export const INDIA_BOXES: OwBox[] = [
  [15, 64, 25, 74], // Gujarat, Mumbai, Gulf of Kutch
  [5, 68, 15, 78], // Goa, Mangaluru, Kochi, Lakshadweep, Gulf of Mannar west
  [5, 78, 15, 88], // Sri Lanka, Palk Strait, Chennai
  [15, 80, 23, 92], // Visakhapatnam, Paradip, Kolkata, Chittagong
  [5, 88, 15, 98], // Andaman & Nicobar, approaches to Malacca
];

export function boxArea([s, w, n, e]: OwBox): number {
  return Math.abs(n - s) * Math.abs(e - w);
}

/**
 * OPENWATERS_BBOXES: "minLat,minLon,maxLat,maxLon;…". Invalid boxes are
 * dropped; boxes larger than the tier allows are rejected rather than
 * silently clipped. Empty or unset → the India default.
 */
export function parseBoxes(raw: string | undefined, maxSqDeg = ANON_MAX_SQ_DEG): { boxes: OwBox[]; errors: string[] } {
  const text = (raw ?? '').trim();
  if (!text) return { boxes: INDIA_BOXES, errors: [] };
  const boxes: OwBox[] = [];
  const errors: string[] = [];
  for (const part of text.split(';').map(s => s.trim()).filter(Boolean)) {
    const n = part.split(',').map(s => Number(s.trim()));
    const [s, w, no, e] = n;
    const ok = n.length === 4 && n.every(Number.isFinite) && s < no && w < e && s >= -90 && no <= 90 && w >= -180 && e <= 180;
    if (!ok) { errors.push(`bad box "${part}"`); continue; }
    const box: OwBox = [s, w, no, e];
    if (boxArea(box) > maxSqDeg) { errors.push(`box "${part}" is over ${maxSqDeg} square degrees`); continue; }
    boxes.push(box);
  }
  return { boxes, errors };
}

/** The User-Agent Open Waters asks for: app, version, and a URL or email. */
export function openWatersUserAgent(env: NodeJS.ProcessEnv = process.env): string {
  const contact = env.OPENWATERS_CONTACT?.trim();
  if (contact) return `SKANDA/0.1 (${contact})`;
  const site = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (site && !/localhost|127\.0\.0\.1/.test(site)) return `SKANDA/0.1 (${site})`;
  return 'SKANDA/0.1';
}

export interface OpenWatersOptions {
  onUpdate: (u: VesselUpdate) => void;
  apiKey?: string;
  boxes?: OwBox[];
  userAgent?: string;
  fetchFn?: typeof fetch;
  now?: () => number;
}

class HttpError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfter = 0) { super(message); }
}

export class OpenWatersFeed {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = true;
  private failures = 0;
  /** MMSI → when we last fetched its details. */
  private readonly detailAt = new Map<number, number>();
  private readonly attribution = new Set<string>();
  readonly status: FeedStatus;

  constructor(private readonly opts: OpenWatersOptions) {
    this.status = {
      id: 'openwaters', label: 'Open Waters AIS',
      coverage: 'Community receivers and open government feeds; around India coverage is partial (keyless, free for personal use)',
      enabled: true, connected: false, lastMessageAt: null, lastError: null, attribution: [OPENWATERS_ATTRIBUTION],
    };
  }

  get boxes(): OwBox[] { return this.opts.boxes ?? INDIA_BOXES; }

  private now() { return this.opts.now?.() ?? Date.now(); }

  start() {
    if (!this.stopped) return;
    this.stopped = false;
    void this.tick();
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private async get(pathAndQuery: string): Promise<unknown> {
    const f = this.opts.fetchFn ?? fetch;
    const headers: Record<string, string> = {
      Accept: 'application/geo+json, application/json',
      'User-Agent': this.opts.userAgent ?? 'SKANDA/0.1',
    };
    if (this.opts.apiKey) headers.Authorization = `Bearer ${this.opts.apiKey}`;
    const res = await f(`${OPENWATERS_BASE}${pathAndQuery}`, { headers, signal: AbortSignal.timeout(30_000) });
    if (res.status === 429) throw new HttpError('Rate limited by Open Waters (429)', 429, Number(res.headers.get('retry-after')) || 0);
    if (!res.ok) throw new HttpError(`Open Waters answered ${res.status}`, res.status);
    return res.json();
  }

  private noteAttribution(raw: unknown) {
    const a = raw && typeof raw === 'object' ? (raw as { attribution?: unknown }).attribution : undefined;
    if (!a || typeof a !== 'object') return;
    for (const v of Object.values(a as Record<string, unknown>)) {
      if (typeof v === 'string' && v.length <= 200) this.attribution.add(v);
    }
    this.status.attribution = [OPENWATERS_ATTRIBUTION, ...[...this.attribution].slice(0, 10)];
  }

  /** One poll of every box, then a few detail lookups. Public so tests can drive it. */
  async tick(): Promise<void> {
    let next = POLL_EVERY_MS;
    const now = this.now();
    const seen: number[] = [];
    let okBoxes = 0;
    let lastErr: unknown = null;
    for (const [s, w, n, e] of this.boxes) {
      const q = new URLSearchParams({ bbox: `${s},${w},${n},${e}`, kind: 'vessel', max_age: '30m', max_age_moving: '30m' });
      try {
        const raw = await this.get(`/vessels?${q}`);
        this.noteAttribution(raw);
        for (const u of parseOpenWatersVessels(raw, now)) {
          this.opts.onUpdate(u);
          seen.push(u.mmsi);
        }
        okBoxes++;
      } catch (err) {
        lastErr = err;
        // A 429 means stop for this round; the other boxes would hit it too.
        if (err instanceof HttpError && err.status === 429) break;
      }
    }

    if (okBoxes > 0) {
      await this.fetchDetails(seen, now);
      this.failures = 0;
      this.status.connected = true;
      this.status.lastError = lastErr ? `Some areas failed: ${errText(lastErr)}` : null;
      if (seen.length) this.status.lastMessageAt = now;
    } else {
      this.status.connected = false;
      this.status.lastError = lastErr ? errText(lastErr) : 'No areas configured';
      const retryAfter = lastErr instanceof HttpError ? lastErr.retryAfter : 0;
      next = Math.max(retryAfter * 1000, backoffDelay(this.failures++, POLL_EVERY_MS, 30 * 60_000));
    }

    if (!this.stopped) {
      this.timer = setTimeout(() => { this.timer = null; void this.tick(); }, next);
      this.timer.unref?.();
    }
  }

  /** Destination, IMO and call sign live on /vessels/{mmsi}; fetch a few new ones per poll. */
  private async fetchDetails(mmsis: number[], now: number): Promise<void> {
    for (const [m, at] of this.detailAt) if (now - at > DETAIL_TTL_MS) this.detailAt.delete(m);
    const todo = [...new Set(mmsis)].filter(m => !this.detailAt.has(m)).slice(0, DETAIL_PER_POLL);
    for (const mmsi of todo) {
      this.detailAt.set(mmsi, now);
      try {
        const u = parseOpenWatersDetail(await this.get(`/vessels/${mmsi}`), mmsi, now);
        if (u) this.opts.onUpdate(u);
      } catch (err) {
        if (err instanceof HttpError && err.status === 429) return;
      }
    }
  }
}

function errText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function openWatersEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return !/^(0|off|false|no)$/i.test((env.AIS_OPENWATERS ?? '').trim());
}

/** Build the feed from the environment, or explain why it can't start. */
export function openWatersFromEnv(onUpdate: (u: VesselUpdate) => void, env: NodeJS.ProcessEnv = process.env): { feed: OpenWatersFeed; warnings: string[] } {
  const apiKey = env.OPENWATERS_API_KEY?.trim() || undefined;
  const { boxes, errors } = parseBoxes(env.OPENWATERS_BBOXES, apiKey ? KEY_MAX_SQ_DEG : ANON_MAX_SQ_DEG);
  const feed = new OpenWatersFeed({ onUpdate, apiKey, boxes, userAgent: openWatersUserAgent(env) });
  return { feed, warnings: errors };
}
