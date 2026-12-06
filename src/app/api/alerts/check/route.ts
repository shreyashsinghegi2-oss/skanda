import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/alerts/auth';
import { evaluate } from '@/lib/alerts/engine';
import { deliver } from '@/lib/alerts/notify';
import { liveLoaders, type Loader } from '@/lib/alerts/sources';
import { alertStore } from '@/lib/alerts/store';
import type { AlertEntity, AlertLayer } from '@/lib/alerts/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * SKANDA — run every alert rule once against the live feeds and send what is new.
 * POST /api/alerts/check  (Authorization: Bearer $ALERTS_ADMIN_TOKEN)
 * Call it from cron every few minutes, e.g.
 *   curl -X POST -H "Authorization: Bearer $ALERTS_ADMIN_TOKEN" http://localhost:3000/api/alerts/check
 */
export async function runCheck(loaders: Record<AlertLayer, Loader> = liveLoaders, now = Date.now()) {
  const store = alertStore();
  const rules = (await store.listRules()).filter(r => r.enabled);
  const layers = [...new Set(rules.map(r => r.layer))];
  const failed: Record<string, string> = {};
  const entities: AlertEntity[] = [];
  await Promise.all(layers.map(async l => {
    try { entities.push(...await loaders[l]()); }
    catch (e) { failed[l] = e instanceof Error ? e.message : String(e); }
  }));
  const hits = await evaluate(rules, entities, store, now);
  const deliveries = await deliver(hits, rules);
  return { rules: rules.length, checked: entities.length, hits, deliveries, failed_sources: failed };
}

export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  try {
    const result = await runCheck();
    const allFailed = Object.keys(result.failed_sources).length > 0 && result.checked === 0;
    return NextResponse.json(
      allFailed ? { ...result, error: 'Every feed the rules need failed' } : result,
      { status: allFailed ? 502 : 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Alert check failed' }, { status: 500 });
  }
}
