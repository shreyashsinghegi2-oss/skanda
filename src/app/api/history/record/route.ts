import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/alerts/auth';
import { recordSnapshot } from '@/lib/history/record';
import { historyStore } from '@/lib/history/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * SKANDA — take one ship and aircraft snapshot for the 24-hour replay.
 * POST /api/history/record with Authorization: Bearer $ALERTS_ADMIN_TOKEN.
 * Call it from cron every 5 minutes (288 frames a day per layer).
 */
export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  try {
    const recorded = await recordSnapshot(historyStore());
    const failedAll = Object.values(recorded).every(v => typeof v === 'string');
    return NextResponse.json(failedAll ? { recorded, error: 'Every feed failed' } : { recorded }, { status: failedAll ? 502 : 200 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Recording failed' }, { status: 500 });
  }
}
