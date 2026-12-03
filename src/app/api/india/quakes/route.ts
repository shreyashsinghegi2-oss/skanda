import { NextResponse } from 'next/server';
import { indiaQuakes } from '@/lib/india/quakes';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const LABELS = {
  ncs: {
    label: 'NCS',
    note: 'Live · National Center for Seismology, read from its public table',
    attribution: 'National Center for Seismology, Ministry of Earth Sciences, Government of India',
  },
  usgs: {
    label: 'USGS',
    note: 'Live · USGS, M2.5+ only (NCS was unavailable)',
    attribution: 'U.S. Geological Survey',
  },
} as const;

/** SKANDA — earthquakes in and around India, NCS first, USGS as fallback. */
export async function GET(req: Request) {
  const minRaw = new URL(req.url).searchParams.get('min_magnitude');
  const min = minRaw === null ? 0 : Number(minRaw);
  if (!Number.isFinite(min) || min < 0 || min > 10) {
    return NextResponse.json({ error: 'min_magnitude must be a number from 0 to 10' }, { status: 400 });
  }
  try {
    const r = await indiaQuakes();
    const quakes = r.quakes.filter(q => q.magnitude >= min);
    return NextResponse.json(
      {
        quakes,
        total: quakes.length,
        source: r.source,
        live: true,
        ...LABELS[r.source],
        fallback_reason: r.skipped,
        fetched_at: new Date(r.fetchedAt).toISOString(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' } },
    );
  } catch (e) {
    console.error('[SKANDA] India quakes failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ quakes: [], total: 0, error: 'India earthquake data is unavailable right now.' }, { status: 503 });
  }
}
