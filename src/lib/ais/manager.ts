/**
 * SKANDA — owns the live AIS feeds and the shared vessel store for this process.
 *
 * Feeds start lazily on the first maritime request, never at import or build
 * time, and live on globalThis so dev hot-reloads don't open duplicate
 * connections (aisstream allows three per account).
 *
 * Needs a long-running Node server (Docker / `next start`). On serverless
 * hosts every cold start begins with an empty store.
 */
import { AisstreamFeed } from './aisstream';
import { DigitrafficFeed } from './digitraffic';
import { openWatersEnabled, openWatersFromEnv } from './openwaters';
import { MemoryVesselStore, type VesselStore } from './store';
import type { FeedStatus, VesselUpdate } from './types';

interface AisRuntime {
  store: VesselStore;
  feeds: { status: FeedStatus; stop(): void }[];
  started: boolean;
  evictTimer: ReturnType<typeof setInterval> | null;
}

const g = globalThis as unknown as { __skandaAis?: AisRuntime };

export function aisRuntime(): AisRuntime {
  if (!g.__skandaAis) g.__skandaAis = { store: new MemoryVesselStore(), feeds: [], started: false, evictTimer: null };
  return g.__skandaAis;
}

export function digitrafficEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return !/^(0|off|false|no)$/i.test((env.AIS_DIGITRAFFIC ?? '').trim());
}

/** Start the feeds the environment allows. Safe to call on every request. */
export function ensureFeeds(env: NodeJS.ProcessEnv = process.env): AisRuntime {
  const rt = aisRuntime();
  if (rt.started) return rt;
  // Tests drive the store directly; they never open real sockets.
  if (env.NODE_ENV === 'test' && env.SKANDA_AIS_IN_TESTS !== '1') return rt;
  rt.started = true;
  const onUpdate = (u: VesselUpdate) => rt.store.apply(u);
  const key = env.AIS_API_KEY?.trim();
  if (key) {
    const f = new AisstreamFeed({ apiKey: key, onUpdate });
    f.start();
    rt.feeds.push(f);
  }
  if (digitrafficEnabled(env)) {
    const f = new DigitrafficFeed({ onUpdate, userAgent: 'SKANDA/0.1' });
    f.start();
    rt.feeds.push(f);
  }
  if (openWatersEnabled(env)) {
    const { feed, warnings } = openWatersFromEnv(onUpdate, env);
    for (const w of warnings) console.warn(`[ais] OPENWATERS_BBOXES: ${w}`);
    feed.start();
    rt.feeds.push(feed);
  }
  rt.evictTimer = setInterval(() => rt.store.evict(Date.now()), 60_000);
  rt.evictTimer.unref?.();
  return rt;
}

export function stopFeeds(): void {
  const rt = aisRuntime();
  rt.feeds.forEach(f => f.stop());
  rt.feeds = [];
  if (rt.evictTimer) clearInterval(rt.evictTimer);
  rt.evictTimer = null;
  rt.started = false;
}

export function feedStatuses(): FeedStatus[] {
  return aisRuntime().feeds.map(f => ({ ...f.status }));
}
