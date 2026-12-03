import { NextResponse } from 'next/server';
import { HISTORY_LAYERS, WINDOW_MS, clipFrame, historyStore, thinFrames, type HistoryLayer } from '@/lib/history/store';

export const dynamic = 'force-dynamic';

/**
 * SKANDA — recorded positions for replay.
 * GET /api/history?layer=ship|aircraft&hours=24&bbox=w,s,e,n&max_frames=96
 * Frames are snapshots taken by POST /api/history/record (cron), so the
 * replay is as fine-grained as that schedule, and carries each feed's delays.
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const layer = p.get('layer') as HistoryLayer;
  if (!HISTORY_LAYERS.includes(layer)) return NextResponse.json({ error: `layer must be one of ${HISTORY_LAYERS.join(', ')}` }, { status: 400 });
  const hours = p.get('hours') === null ? 24 : Number(p.get('hours'));
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) return NextResponse.json({ error: 'hours must be between 0 and 24' }, { status: 400 });
  const maxFrames = p.get('max_frames') === null ? 96 : Number(p.get('max_frames'));
  if (!Number.isInteger(maxFrames) || maxFrames < 1 || maxFrames > 288) return NextResponse.json({ error: 'max_frames must be 1 to 288' }, { status: 400 });
  let bbox: [number, number, number, number] | undefined;
  if (p.get('bbox')) {
    const b = p.get('bbox')!.split(',').map(Number);
    if (b.length !== 4 || b.some(n => !Number.isFinite(n)) || b[1] > b[3]) return NextResponse.json({ error: 'bbox must be west,south,east,north' }, { status: 400 });
    const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
    bbox = b[2] - b[0] >= 360 ? undefined : [wrap(b[0]), b[1], wrap(b[2]), b[3]];
  }
  const now = Date.now();
  try {
    const frames = thinFrames(await historyStore().frames(layer, now - Math.min(hours * 3_600_000, WINDOW_MS), now), maxFrames).map(f => clipFrame(f, bbox));
    return NextResponse.json({
      layer, frames, from: frames[0]?.t ?? null, to: frames.at(-1)?.t ?? null,
      note: 'Recorded snapshots; positions between frames are not interpolated. Each feed\'s own delay applies.',
    }, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch {
    return NextResponse.json({ error: 'Could not read history' }, { status: 500 });
  }
}
