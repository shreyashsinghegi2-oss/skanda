import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/alerts/auth';
import { validRing } from '@/lib/alerts/geo';
import { checkWebhookUrl } from '@/lib/alerts/notify';
import { alertStore } from '@/lib/alerts/store';
import { ALERT_LAYERS, type AlertLayer, type AlertRule } from '@/lib/alerts/types';

export const dynamic = 'force-dynamic';

/**
 * SKANDA — alert rules.
 *   GET    /api/alerts            list rules
 *   POST   /api/alerts            { name, layer, area: [[lng,lat],...], filter?, channels: { telegramChatId?, webhookUrl? } }
 *   DELETE /api/alerts?id=...
 * All need Authorization: Bearer $ALERTS_ADMIN_TOKEN.
 */
const MAX_RULES = 100;

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  try {
    return NextResponse.json({ rules: await alertStore().listRules() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not read the alert store' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Send a JSON body' }, { status: 400 }); }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Send a JSON object' }, { status: 400 });

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });
  if (!ALERT_LAYERS.includes(body.layer as AlertLayer)) return NextResponse.json({ error: `layer must be one of ${ALERT_LAYERS.join(', ')}` }, { status: 400 });
  if (!validRing(body.area)) return NextResponse.json({ error: 'area must be 3 to 500 [lng, lat] points' }, { status: 400 });

  const ch = (body.channels ?? {}) as Record<string, unknown>;
  const telegramChatId = typeof ch.telegramChatId === 'string' || typeof ch.telegramChatId === 'number' ? String(ch.telegramChatId).trim() : undefined;
  if (telegramChatId && !/^-?\d{1,20}$|^@[A-Za-z0-9_]{5,32}$/.test(telegramChatId)) return NextResponse.json({ error: 'telegramChatId must be a numeric chat id or @channel' }, { status: 400 });
  const webhookUrl = typeof ch.webhookUrl === 'string' ? ch.webhookUrl.trim() : undefined;
  if (webhookUrl) {
    const bad = await checkWebhookUrl(webhookUrl);
    if (bad) return NextResponse.json({ error: bad }, { status: 400 });
  }
  if (!telegramChatId && !webhookUrl) return NextResponse.json({ error: 'channels needs telegramChatId and/or webhookUrl' }, { status: 400 });

  const f = (body.filter ?? {}) as Record<string, unknown>;
  const filter: AlertRule['filter'] = {};
  if (typeof f.minMagnitude === 'number' && Number.isFinite(f.minMagnitude)) filter.minMagnitude = f.minMagnitude;
  if (Array.isArray(f.shipTypes)) filter.shipTypes = f.shipTypes.filter((t): t is string => typeof t === 'string').slice(0, 10);
  if (typeof f.callsignPrefix === 'string') filter.callsignPrefix = f.callsignPrefix.trim().slice(0, 10);

  try {
    const store = alertStore();
    if ((await store.listRules()).length >= MAX_RULES) return NextResponse.json({ error: `At most ${MAX_RULES} rules` }, { status: 409 });
    const rule: AlertRule = {
      id: randomUUID(), name, layer: body.layer as AlertLayer, area: body.area, filter,
      channels: { telegramChatId, webhookUrl }, enabled: body.enabled !== false, createdAt: new Date().toISOString(),
    };
    await store.saveRule(rule);
    return NextResponse.json({ rule }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not write the alert store' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
  try {
    const removed = await alertStore().deleteRule(id);
    return removed ? NextResponse.json({ deleted: id }) : NextResponse.json({ error: 'No such rule' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'Could not write the alert store' }, { status: 500 });
  }
}
