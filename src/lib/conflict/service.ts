/**
 * Picks a conflict source, caches its answer, shares one request between
 * concurrent callers, and rests a source after it fails (longer after a 429).
 */

import {
  type ConflictEvent, type ConflictSourceId, SourceError,
  fetchAcled, fetchUcdp, fetchGdelt, sourceOrder,
} from './sources';

type Env = Record<string, string | undefined>;

export interface ConflictDeps {
  env?: Env;
  fetchFn?: typeof fetch;
  now?: () => number;
  gdelt?: (limit: number) => Promise<ConflictEvent[]>;
}

export interface ConflictResult {
  source: ConflictSourceId;
  events: ConflictEvent[];
  fetchedAt: number;
  /** Sources tried before this one, and why each was passed over. */
  skipped: { source: ConflictSourceId; reason: string }[];
}

/** How long an answer is reused. ACLED and UCDP change weekly or monthly. */
export const CACHE_MS: Record<ConflictSourceId, number> = {
  acled: 30 * 60_000,
  ucdp: 60 * 60_000,
  gdelt: 5 * 60_000,
};
const FAIL_REST_MS = 2 * 60_000;
const RATE_REST_MS = 10 * 60_000;

interface Slot {
  value?: { events: ConflictEvent[]; at: number };
  inflight?: Promise<ConflictEvent[]>;
  restUntil?: number;
  lastError?: string;
}

const slots = new Map<string, Slot>();

export function clearConflictCache(): void {
  slots.clear();
}

async function load(id: ConflictSourceId, deps: Required<ConflictDeps>, days: number, limit: number): Promise<ConflictEvent[]> {
  const now = deps.now();
  if (id === 'acled') return fetchAcled(deps.env, deps.fetchFn, now, days, limit);
  if (id === 'ucdp') return fetchUcdp(deps.env, deps.fetchFn, now, days, limit);
  return deps.gdelt(limit);
}

async function fromSlot(id: ConflictSourceId, deps: Required<ConflictDeps>, days: number, limit: number): Promise<{ events: ConflictEvent[]; at: number }> {
  const key = `${id}:${days}:${limit}`;
  const slot = slots.get(key) ?? {};
  slots.set(key, slot);
  const now = deps.now();
  if (slot.value && now - slot.value.at < CACHE_MS[id]) return slot.value;
  if (slot.restUntil && now < slot.restUntil) {
    // Resting: an older answer is better than none.
    if (slot.value) return slot.value;
    throw new SourceError(`resting after: ${slot.lastError ?? 'failure'}`);
  }
  slot.inflight ??= load(id, deps, days, limit).finally(() => { slot.inflight = undefined; });
  try {
    const events = await slot.inflight;
    slot.value = { events, at: deps.now() };
    slot.restUntil = undefined;
    slot.lastError = undefined;
    return slot.value;
  } catch (e) {
    const err = e instanceof SourceError ? e : new SourceError(e instanceof Error ? e.message : 'failed');
    slot.lastError = err.message;
    slot.restUntil = deps.now() + (err.status === 429 ? err.retryAfterMs ?? RATE_REST_MS : FAIL_REST_MS);
    if (slot.value) return slot.value;
    throw err;
  }
}

export async function conflictEvents(opts: { days: number; limit: number }, deps: ConflictDeps = {}): Promise<ConflictResult> {
  const full: Required<ConflictDeps> = {
    env: deps.env ?? process.env,
    fetchFn: deps.fetchFn ?? fetch,
    now: deps.now ?? Date.now,
    gdelt: deps.gdelt ?? fetchGdelt,
  };
  const skipped: ConflictResult['skipped'] = [];
  for (const id of sourceOrder(full.env)) {
    try {
      const { events, at } = await fromSlot(id, full, opts.days, opts.limit);
      return { source: id, events, fetchedAt: at, skipped };
    } catch (e) {
      skipped.push({ source: id, reason: e instanceof Error ? e.message : 'failed' });
    }
  }
  throw new SourceError(`every conflict source failed: ${skipped.map(s => `${s.source} (${s.reason})`).join('; ')}`);
}
