import { NextResponse } from 'next/server';
import {
  DEFAULT_PRODUCT, GIBS_ATTRIBUTION, IMAGERY_PRODUCTS, defaultImageryDate, findProduct, gibsTileUrls, imageryWindow, parseDay,
} from '@/lib/imagery';

export const dynamic = 'force-dynamic';

/**
 * SKANDA — satellite imagery catalogue (NASA GIBS, keyless).
 *
 * GET /api/imagery                          the products and each one's date window
 * GET /api/imagery?product=viirs-noaa20&date=2026-12-02
 *                                           tile URLs for that product and day
 *
 * The browser loads the tiles straight from GIBS; this route only validates
 * and describes, so it costs no upstream requests.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const now = Date.now();
  const productId = params.get('product');
  const headers = { 'Cache-Control': 'public, max-age=300, s-maxage=300' };

  if (!productId) {
    return NextResponse.json({
      products: IMAGERY_PRODUCTS.map(p => {
        const [first, last] = imageryWindow(p, now);
        return { ...p, window: { first, last } };
      }),
      default_product: DEFAULT_PRODUCT,
      default_date: defaultImageryDate(now),
      attribution: GIBS_ATTRIBUTION,
      labels: { kind: 'daily composite', delay: 'not real-time; the current day fills in as the satellite passes' },
    }, { headers });
  }

  const product = findProduct(productId);
  if (!product) return NextResponse.json({ error: `Unknown product: ${productId}` }, { status: 400 });
  const day = params.get('date') === null ? defaultImageryDate(now) : parseDay(params.get('date'));
  if (!day) return NextResponse.json({ error: 'date must be a real day as YYYY-MM-DD' }, { status: 400 });
  const [first, last] = imageryWindow(product, now, 36_500);
  if (day < first || day > last) return NextResponse.json({ error: `No ${product.label} imagery for ${day}; it covers ${first} to ${last}.` }, { status: 400 });

  return NextResponse.json({
    product: product.id,
    date: day,
    tiles: gibsTileUrls(product, day),
    maxzoom: product.maxzoom,
    attribution: GIBS_ATTRIBUTION,
    partial: day === last,
    experimental: Boolean(product.experimental),
  }, { headers });
}
