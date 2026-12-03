import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

/**
 * Alerts make the server send messages to addresses a caller chooses, so
 * every alerts endpoint needs ALERTS_ADMIN_TOKEN as a Bearer token. Unset,
 * the endpoints answer 503 rather than run open.
 */
export function requireAdmin(req: Request): NextResponse | null {
  const want = process.env.ALERTS_ADMIN_TOKEN?.trim();
  if (!want) return NextResponse.json({ error: 'Alerts are disabled: set ALERTS_ADMIN_TOKEN on the server.' }, { status: 503 });
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  const a = Buffer.from(got), b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Send the alerts admin token as Authorization: Bearer <token>.' }, { status: 401 });
  return null;
}
