import { NextResponse } from 'next/server';
import { conflictEvents } from '@/lib/conflict/service';
import { SOURCE_TEXT, sourceInfo, type ConflictEvent } from '@/lib/conflict/sources';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * SKANDA — live conflict events.
 *
 * ACLED or UCDP when their keys are set, otherwise keyless GDELT. The answer
 * names the source and how its data is made, so the map can label it.
 *
 *   ?days=7      how far back (1–30, ACLED and UCDP only)
 *   ?limit=1000  most events returned (1–3000)
 *   ?bbox=w,s,e,n optional view filter
 */

function parseBbox(raw: string | null): [number, number, number, number] | null | 'bad' {
  if (!raw) return null;
  const p = raw.split(',').map(Number);
  if (p.length !== 4 || p.some(n => !Number.isFinite(n))) return 'bad';
  const [w, s, e, n] = p;
  if (s < -90 || n > 90 || s > n || w < -180 || e > 180) return 'bad';
  return [w, s, e, n];
}

function inBox(ev: ConflictEvent, [w, s, e, n]: [number, number, number, number]): boolean {
  if (ev.lat < s || ev.lat > n) return false;
  return w <= e ? ev.lng >= w && ev.lng <= e : ev.lng >= w || ev.lng <= e;
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const days = sp.has('days') ? Number(sp.get('days')) : 7;
  const limit = sp.has('limit') ? Number(sp.get('limit')) : 1000;
  const bbox = parseBbox(sp.get('bbox'));
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    return NextResponse.json({ error: 'days must be a whole number from 1 to 30' }, { status: 400 });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 3000) {
    return NextResponse.json({ error: 'limit must be a whole number from 1 to 3000' }, { status: 400 });
  }
  if (bbox === 'bad') {
    return NextResponse.json({ error: 'bbox must be w,s,e,n in degrees' }, { status: 400 });
  }

  try {
    const result = await conflictEvents({ days, limit });
    const events = bbox ? result.events.filter(e => inBox(e, bbox)) : result.events;
    return NextResponse.json(
      {
        events,
        total: events.length,
        source: result.source,
        live: true,
        ...SOURCE_TEXT[result.source],
        fetched_at: new Date(result.fetchedAt).toISOString(),
        fallback_from: result.skipped.map(s => s.source),
        sources: sourceInfo(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' } },
    );
  } catch (e) {
    console.error('[SKANDA] conflict events failed:', e instanceof Error ? e.message : e);
    return NextResponse.json(
      { events: [], total: 0, error: 'No conflict source answered. Try again shortly.', sources: sourceInfo() },
      { status: 503 },
    );
  }
}
