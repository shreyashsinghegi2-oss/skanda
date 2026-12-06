/**
 * SKANDA — in-memory vessel store with short per-vessel trails.
 *
 * Kept behind the VesselStore interface so a persistent store (Goal D,
 * history replay) can replace or wrap it without touching the feeds.
 */
import { categoryFromAisType } from './parse';
import type { BBox, TrailPoint, Vessel, VesselCategory, VesselUpdate } from './types';

export interface VesselQuery {
  bbox?: BBox;
  categories?: ReadonlySet<VesselCategory>;
  trails?: boolean;
  limit?: number;
}

export interface VesselStore {
  apply(update: VesselUpdate, now?: number): void;
  query(q: VesselQuery): { vessels: Vessel[]; total: number; truncated: boolean };
  evict(now: number): number;
  size(): number;
  clear(): void;
  all(): Iterable<Vessel>;
}

export interface StoreOptions {
  /** Drop a vessel with no position report for this long. */
  staleMs: number;
  /** Keep trail points this recent. */
  trailMs: number;
  /** At most this many points per trail. */
  trailMax: number;
  /** A new trail point needs this many metres of movement or trailGapMs of time. */
  trailMinMeters: number;
  trailGapMs: number;
  /** Hard cap on vessels; the oldest positions go first. */
  maxVessels: number;
}

export const DEFAULT_STORE_OPTIONS: StoreOptions = {
  staleMs: 30 * 60_000,
  trailMs: 60 * 60_000,
  trailMax: 30,
  trailMinMeters: 200,
  trailGapMs: 2 * 60_000,
  maxVessels: 50_000,
};

/** Equirectangular distance — plenty for "has it moved 200 m". */
export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const x = (b.lng - a.lng) * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  const y = b.lat - a.lat;
  return Math.sqrt(x * x + y * y) * 111_320;
}

export function inBBox(lat: number, lng: number, [w, s, e, n]: BBox): boolean {
  if (lat < s || lat > n) return false;
  return w <= e ? lng >= w && lng <= e : lng >= w || lng <= e;
}

type Pending = Omit<VesselUpdate, 'lat' | 'lng' | 'at' | 'source'>;

export class MemoryVesselStore implements VesselStore {
  private readonly vessels = new Map<number, Vessel>();
  /** Static data that arrived before the first position. */
  private readonly pending = new Map<number, Pending>();
  readonly opts: StoreOptions;

  constructor(opts: Partial<StoreOptions> = {}) {
    this.opts = { ...DEFAULT_STORE_OPTIONS, ...opts };
  }

  apply(u: VesselUpdate, now = Date.now()): void {
    const existing = this.vessels.get(u.mmsi);
    const hasPos = u.lat !== undefined && u.lng !== undefined;

    if (!existing && !hasPos) {
      const p = this.pending.get(u.mmsi) ?? {};
      this.pending.set(u.mmsi, mergeStatic({ ...p, mmsi: u.mmsi }, u));
      if (this.pending.size > this.opts.maxVessels) this.pending.delete(this.pending.keys().next().value as number);
      return;
    }

    let v = existing;
    if (!v) {
      const p = this.pending.get(u.mmsi);
      this.pending.delete(u.mmsi);
      v = { mmsi: u.mmsi, source: u.source, lat: u.lat!, lng: u.lng!, at: u.at, category: 'other', trail: [], ...(p ?? {}) };
      v.category = categoryFromAisType(v.aisType);
      this.vessels.set(u.mmsi, v);
      if (this.vessels.size > this.opts.maxVessels) this.dropOldest();
    }

    mergeStatic(v, u);
    if (u.aisType !== undefined) v.category = categoryFromAisType(u.aisType);

    if (hasPos && u.at >= v.at) {
      // Old position joins the trail when the vessel has moved or enough time passed.
      const last = v.trail[v.trail.length - 1];
      const prev: TrailPoint = { lat: v.lat, lng: v.lng, at: v.at };
      if (existing && (!last || metersBetween(last, prev) >= this.opts.trailMinMeters || prev.at - last.at >= this.opts.trailGapMs)) {
        if (metersBetween(prev, { lat: u.lat!, lng: u.lng! }) >= 1) v.trail.push(prev);
      }
      const cutoff = now - this.opts.trailMs;
      while (v.trail.length && (v.trail.length > this.opts.trailMax || v.trail[0].at < cutoff)) v.trail.shift();
      v.lat = u.lat!; v.lng = u.lng!; v.at = u.at; v.source = u.source;
      v.speed = u.speed; v.course = u.course; v.heading = u.heading;
      if (u.navStatus !== undefined) v.navStatus = u.navStatus;
    }
  }

  query({ bbox, categories, trails = false, limit = 5_000 }: VesselQuery) {
    const out: Vessel[] = [];
    let total = 0;
    for (const v of this.vessels.values()) {
      if (bbox && !inBBox(v.lat, v.lng, bbox)) continue;
      if (categories && !categories.has(v.category)) continue;
      total++;
      if (out.length < limit) out.push(trails ? { ...v, trail: v.trail.slice() } : { ...v, trail: [] });
    }
    return { vessels: out, total, truncated: total > out.length };
  }

  evict(now: number): number {
    let n = 0;
    for (const [k, v] of this.vessels) {
      if (now - v.at > this.opts.staleMs) { this.vessels.delete(k); n++; }
    }
    return n;
  }

  size() { return this.vessels.size; }
  clear() { this.vessels.clear(); this.pending.clear(); }
  all() { return this.vessels.values(); }

  private dropOldest() {
    let oldestKey: number | undefined, oldestAt = Infinity;
    for (const [k, v] of this.vessels) if (v.at < oldestAt) { oldestAt = v.at; oldestKey = k; }
    if (oldestKey !== undefined) this.vessels.delete(oldestKey);
  }
}

function mergeStatic<T extends Pending>(target: T, u: VesselUpdate): T {
  if (u.name) target.name = u.name;
  if (u.destination !== undefined) target.destination = u.destination;
  if (u.callSign) target.callSign = u.callSign;
  if (u.imo) target.imo = u.imo;
  if (u.aisType !== undefined) target.aisType = u.aisType;
  return target;
}
