import { NextResponse } from 'next/server';
import { indiaAlerts, SACHET_ATTRIBUTION } from '@/lib/india/sachet';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * SKANDA — current India warnings (IMD weather, state disaster authorities,
 * CWC floods, INCOIS ocean) from the NDMA SACHET CAP gateway. Keyless.
 */
export async function GET() {
  try {
    const { alerts, fetchedAt, stale } = await indiaAlerts();
    return NextResponse.json(
      {
        alerts,
        total: alerts.length,
        with_outline: alerts.filter(a => a.polygons.length).length,
        source: 'sachet',
        live: true,
        stale,
        note: 'Live · official CAP alerts; read from SACHET’s public pages, which have no formal API',
        attribution: SACHET_ATTRIBUTION,
        fetched_at: new Date(fetchedAt).toISOString(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' } },
    );
  } catch (e) {
    console.error('[SKANDA] SACHET alerts failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ alerts: [], total: 0, error: 'India alerts are unavailable right now.' }, { status: 503 });
  }
}
