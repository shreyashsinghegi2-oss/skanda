/**
 * SKANDA — 24-hour history of moving things (ships, aircraft), for replay.
 *
 * Each snapshot is a frame: a time and a compact point list. Frames live
 * behind the HistoryStore interface; the file store writes one JSON line per
 * frame into an hourly file and deletes hours older than the window, so the
 * disk use is bounded. Swap in SQLite or object storage later without
 * touching the routes.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';

export const HISTORY_LAYERS = ['ship', 'aircraft'] as const;
export type HistoryLayer = typeof HISTORY_LAYERS[number];

/** [id, lng, lat, heading|null, type|null] — positions rounded to ~10 m. */
export type HistoryPoint = [string, number, number, number | null, string | null];
export interface HistoryFrame { t: number; layer: HistoryLayer; points: HistoryPoint[] }

export const WINDOW_MS = 24 * 60 * 60_000;
export const MAX_POINTS_PER_FRAME = 25_000;

export interface HistoryStore {
  append(frame: HistoryFrame): Promise<void>;
  frames(layer: HistoryLayer, from: number, to: number): Promise<HistoryFrame[]>;
  prune(now: number): Promise<void>;
}

export class MemoryHistoryStore implements HistoryStore {
  private list: HistoryFrame[] = [];
  async append(f: HistoryFrame) { this.list.push(f); }
  async frames(layer: HistoryLayer, from: number, to: number) {
    return this.list.filter(f => f.layer === layer && f.t >= from && f.t <= to).sort((a, b) => a.t - b.t);
  }
  async prune(now: number) { this.list = this.list.filter(f => now - f.t <= WINDOW_MS); }
}

const hourKey = (t: number) => new Date(t).toISOString().slice(0, 13).replace(/[-T:]/g, '');

export class FileHistoryStore implements HistoryStore {
  constructor(private readonly dir: string) {}
  private file(layer: HistoryLayer, t: number) { return path.join(this.dir, `${layer}-${hourKey(t)}.jsonl`); }

  async append(f: HistoryFrame) {
    await fs.mkdir(this.dir, { recursive: true });
    await fs.appendFile(this.file(f.layer, f.t), JSON.stringify(f) + '\n', { mode: 0o600 });
  }

  async frames(layer: HistoryLayer, from: number, to: number) {
    const out: HistoryFrame[] = [];
    for (let h = from - (from % 3_600_000); h <= to; h += 3_600_000) {
      let raw: string;
      try { raw = await fs.readFile(this.file(layer, h), 'utf8'); } catch { continue; }
      for (const line of raw.split('\n')) {
        if (!line) continue;
        try {
          const f = JSON.parse(line) as HistoryFrame;
          if (f.t >= from && f.t <= to) out.push(f);
        } catch { /* a torn last line after a crash */ }
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }

  async prune(now: number) {
    let names: string[];
    try { names = await fs.readdir(this.dir); } catch { return; }
    const oldest = hourKey(now - WINDOW_MS - 3_600_000);
    await Promise.all(names.filter(n => /^(ship|aircraft)-\d{10}\.jsonl$/.test(n) && n.split('-')[1].slice(0, 10) < oldest)
      .map(n => fs.unlink(path.join(this.dir, n)).catch(() => {})));
  }
}

const g = globalThis as unknown as { __skandaHistory?: HistoryStore };
export function historyStore(): HistoryStore {
  return (g.__skandaHistory ??= new FileHistoryStore(process.env.HISTORY_DIR || path.join(process.cwd(), 'data', 'history')));
}
export function setHistoryStore(s: HistoryStore | undefined) { g.__skandaHistory = s; }

const r5 = (n: number) => Math.round(n * 1e4) / 1e4;
export function toPoint(id: string, lng: number, lat: number, heading?: number | null, type?: string | null): HistoryPoint {
  return [id, r5(lng), r5(lat), typeof heading === 'number' ? Math.round(heading) : null, type ?? null];
}

/** Keep only points inside [w, s, e, n] (west > east crosses the antimeridian). */
export function clipFrame(f: HistoryFrame, bbox?: [number, number, number, number]): HistoryFrame {
  if (!bbox) return f;
  const [w, s, e, n] = bbox;
  return { ...f, points: f.points.filter(([, lng, lat]) => lat >= s && lat <= n && (w <= e ? lng >= w && lng <= e : lng >= w || lng <= e)) };
}

/** At most `max` frames, evenly spaced, always keeping the last. */
export function thinFrames(frames: HistoryFrame[], max: number): HistoryFrame[] {
  if (frames.length <= max) return frames;
  const step = frames.length / max;
  const out: HistoryFrame[] = [];
  for (let i = 0; i < max - 1; i++) out.push(frames[Math.floor(i * step)]);
  out.push(frames[frames.length - 1]);
  return out;
}
