/**
 * SKANDA — Fintraffic Digitraffic marine AIS (keyless, Finland / Baltic).
 *
 * Polls the REST API: positions every minute (the API caches about a minute)
 * and vessel metadata every ten. Data: Fintraffic / digitraffic.fi, CC BY 4.0.
 */
import { backoffDelay } from './backoff';
import { parseDigitrafficLocations, parseDigitrafficVessels } from './parse';
import type { FeedStatus, VesselUpdate } from './types';

export const DIGITRAFFIC_BASE = 'https://meri.digitraffic.fi/api/ais/v1';
export const DIGITRAFFIC_ATTRIBUTION = 'Source: Fintraffic / digitraffic.fi, license CC 4.0 BY';
const LOCATIONS_EVERY_MS = 60_000;
const VESSELS_EVERY_MS = 10 * 60_000;

export interface DigitrafficOptions {
  onUpdate: (u: VesselUpdate) => void;
  fetchFn?: typeof fetch;
  now?: () => number;
  userAgent?: string;
}

export class DigitrafficFeed {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = true;
  private failures = 0;
  private lastVesselsAt = 0;
  readonly status: FeedStatus = {
    id: 'digitraffic', label: 'Fintraffic Digitraffic', coverage: 'Finland and the Baltic Sea (keyless, about 1 minute behind)',
    enabled: true, connected: false, lastMessageAt: null, lastError: null, attribution: [DIGITRAFFIC_ATTRIBUTION],
  };

  constructor(private readonly opts: DigitrafficOptions) {}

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

  private async get(path: string): Promise<unknown> {
    const f = this.opts.fetchFn ?? fetch;
    const res = await f(`${DIGITRAFFIC_BASE}${path}`, {
      headers: {
        'Accept-Encoding': 'gzip',
        'Digitraffic-User': this.opts.userAgent ?? 'SKANDA/0.1',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.status === 429) throw Object.assign(new Error('Rate limited by Digitraffic (429)'), { retryAfter: Number(res.headers.get('retry-after')) || 0 });
    if (!res.ok) throw new Error(`Digitraffic answered ${res.status}`);
    return res.json();
  }

  /** One poll. Public so tests can drive it without timers. */
  async tick(): Promise<void> {
    let next = LOCATIONS_EVERY_MS;
    try {
      const now = this.now();
      if (now - this.lastVesselsAt >= VESSELS_EVERY_MS) {
        for (const u of parseDigitrafficVessels(await this.get('/vessels'), now)) this.opts.onUpdate(u);
        this.lastVesselsAt = now;
      }
      const updates = parseDigitrafficLocations(await this.get('/locations'), now);
      for (const u of updates) this.opts.onUpdate(u);
      this.failures = 0;
      this.status.connected = true;
      this.status.lastError = null;
      if (updates.length) this.status.lastMessageAt = now;
    } catch (e) {
      this.status.connected = false;
      this.status.lastError = e instanceof Error ? e.message : String(e);
      const retryAfter = (e as { retryAfter?: number }).retryAfter ?? 0;
      next = Math.max(retryAfter * 1000, backoffDelay(this.failures++, LOCATIONS_EVERY_MS, 15 * 60_000));
    }
    if (!this.stopped) {
      this.timer = setTimeout(() => { this.timer = null; void this.tick(); }, next);
      this.timer.unref?.();
    }
  }
}
