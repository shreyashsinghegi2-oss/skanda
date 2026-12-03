import { NextResponse } from 'next/server';
import { ensureFeeds, feedStatuses } from '@/lib/ais/manager';
import { VESSEL_CATEGORIES, type BBox, type Vessel, type VesselCategory } from '@/lib/ais/types';
import { DIGITRAFFIC_ATTRIBUTION } from '@/lib/ais/digitraffic';

export const dynamic = 'force-dynamic';

/**
 * SKANDA — Maritime Intelligence
 *
 * Live vessels come from the AIS feeds in src/lib/ais (aisstream.io when
 * AIS_API_KEY is set, keyless Fintraffic Digitraffic for the Baltic unless
 * AIS_DIGITRAFFIC=off). Ports, naval bases and chokepoints are a CURATED list;
 * their congestion and risk figures are ESTIMATES derived from nearby vessels.
 *
 * GET /api/maritime?bbox=west,south,east,north&types=cargo,tanker&trails=1&limit=2000
 */

const PORTS: { name: string; country: string; lat: number; lng: number; type: string; volume?: string; rank?: number; fleet?: string }[] = [
  // ── Top Container Ports ──
  { name: 'Shanghai', country: 'CN', lat: 31.23, lng: 121.47, type: 'container', volume: '47.3M TEU', rank: 1 },
  { name: 'Singapore', country: 'SG', lat: 1.26, lng: 103.84, type: 'container', volume: '37.2M TEU', rank: 2 },
  { name: 'Ningbo-Zhoushan', country: 'CN', lat: 29.87, lng: 121.55, type: 'container', volume: '33.3M TEU', rank: 3 },
  { name: 'Shenzhen', country: 'CN', lat: 22.54, lng: 114.05, type: 'container', volume: '30.0M TEU', rank: 4 },
  { name: 'Guangzhou', country: 'CN', lat: 23.08, lng: 113.32, type: 'container', volume: '24.2M TEU', rank: 5 },
  { name: 'Busan', country: 'KR', lat: 35.10, lng: 129.04, type: 'container', volume: '22.7M TEU', rank: 6 },
  { name: 'Qingdao', country: 'CN', lat: 36.07, lng: 120.38, type: 'container', volume: '22.0M TEU', rank: 7 },
  { name: 'Rotterdam', country: 'NL', lat: 51.90, lng: 4.50, type: 'container', volume: '14.5M TEU', rank: 8 },
  { name: 'Tokyo', country: 'JP', lat: 35.61, lng: 139.79, type: 'container', volume: '4.5M TEU' },
  { name: 'Yokohama', country: 'JP', lat: 35.45, lng: 139.66, type: 'container', volume: '2.9M TEU' },
  { name: 'Kobe', country: 'JP', lat: 34.67, lng: 135.21, type: 'container', volume: '2.8M TEU' },
  { name: 'Nagoya', country: 'JP', lat: 35.08, lng: 136.87, type: 'container', volume: '2.6M TEU' },
  { name: 'Osaka', country: 'JP', lat: 34.63, lng: 135.41, type: 'container', volume: '2.1M TEU' },
  { name: 'Hakata (Fukuoka)', country: 'JP', lat: 33.60, lng: 130.40, type: 'container', volume: '0.9M TEU' },
  { name: 'Kitakyushu', country: 'JP', lat: 33.91, lng: 130.93, type: 'container', volume: '0.5M TEU' },
  { name: 'Shimizu', country: 'JP', lat: 35.00, lng: 138.50, type: 'container', volume: '0.5M TEU' },
  { name: 'Tomakomai', country: 'JP', lat: 42.63, lng: 141.63, type: 'container', volume: '0.4M TEU' },
  { name: 'Niigata', country: 'JP', lat: 37.95, lng: 139.06, type: 'container', volume: '0.2M TEU' },
  { name: 'Sendai', country: 'JP', lat: 38.27, lng: 141.02, type: 'container', volume: '0.2M TEU' },
  { name: 'Mizushima', country: 'JP', lat: 34.50, lng: 133.72, type: 'energy', volume: 'Industrial' },
  { name: 'Yokkaichi', country: 'JP', lat: 34.95, lng: 136.65, type: 'energy', volume: 'Industrial' },
  { name: 'Dubai (Jebel Ali)', country: 'AE', lat: 25.01, lng: 55.06, type: 'container', volume: '14.0M TEU', rank: 9 },
  { name: 'Port Klang', country: 'MY', lat: 2.99, lng: 101.39, type: 'container', volume: '13.2M TEU', rank: 10 },
  { name: 'Antwerp', country: 'BE', lat: 51.30, lng: 4.40, type: 'container', volume: '12.0M TEU', rank: 11 },
  { name: 'Xiamen', country: 'CN', lat: 24.48, lng: 118.09, type: 'container', volume: '11.4M TEU', rank: 12 },
  { name: 'Hamburg', country: 'DE', lat: 53.55, lng: 9.97, type: 'container', volume: '8.7M TEU', rank: 14 },
  { name: 'Los Angeles', country: 'US', lat: 33.74, lng: -118.27, type: 'container', volume: '9.9M TEU', rank: 13 },
  { name: 'Long Beach', country: 'US', lat: 33.75, lng: -118.19, type: 'container', volume: '8.0M TEU', rank: 15 },
  { name: 'Tanjung Pelepas', country: 'MY', lat: 1.36, lng: 103.55, type: 'container', volume: '9.8M TEU', rank: 16 },
  { name: 'Savannah', country: 'US', lat: 32.08, lng: -81.09, type: 'container', volume: '5.6M TEU', rank: 20 },
  { name: 'Felixstowe', country: 'GB', lat: 51.96, lng: 1.35, type: 'container', volume: '3.8M TEU', rank: 25 },
  { name: 'Santos', country: 'BR', lat: -23.95, lng: -46.31, type: 'container', volume: '4.2M TEU', rank: 22 },
  { name: 'Colombo', country: 'LK', lat: 6.94, lng: 79.84, type: 'container', volume: '7.2M TEU', rank: 17 },

  // ── Energy/Oil Ports ──
  { name: 'Ras Tanura', country: 'SA', lat: 26.64, lng: 50.16, type: 'energy', volume: '6.5M bpd' },
  { name: 'Fujairah', country: 'AE', lat: 25.14, lng: 56.35, type: 'energy', volume: '3.5M bpd' },
  { name: 'Novorossiysk', country: 'RU', lat: 44.72, lng: 37.77, type: 'energy', volume: '2.8M bpd' },
  { name: 'Houston Ship Channel', country: 'US', lat: 29.73, lng: -95.27, type: 'energy', volume: '2.5M bpd' },
  { name: 'Kharg Island', country: 'IR', lat: 29.24, lng: 50.33, type: 'energy', volume: '2.0M bpd' },
  { name: 'Primorsk', country: 'RU', lat: 60.35, lng: 28.70, type: 'energy', volume: '1.6M bpd' },

  // ── India: major and large private ports (positions approximate, no
  //    throughput figures given because they change every year) ──
  { name: 'Jawaharlal Nehru (Nhava Sheva)', country: 'IN', lat: 18.95, lng: 72.95, type: 'container' },
  { name: 'Mumbai Port', country: 'IN', lat: 18.94, lng: 72.86, type: 'cargo' },
  { name: 'Mundra', country: 'IN', lat: 22.74, lng: 69.70, type: 'container' },
  { name: 'Deendayal (Kandla)', country: 'IN', lat: 23.01, lng: 70.22, type: 'cargo' },
  { name: 'Mormugao', country: 'IN', lat: 15.41, lng: 73.80, type: 'cargo' },
  { name: 'New Mangalore', country: 'IN', lat: 12.92, lng: 74.81, type: 'cargo' },
  { name: 'Cochin', country: 'IN', lat: 9.96, lng: 76.26, type: 'container' },
  { name: 'Vizhinjam', country: 'IN', lat: 8.37, lng: 76.99, type: 'container' },
  { name: 'V.O. Chidambaranar (Tuticorin)', country: 'IN', lat: 8.76, lng: 78.20, type: 'container' },
  { name: 'Chennai', country: 'IN', lat: 13.10, lng: 80.30, type: 'container' },
  { name: 'Kamarajar (Ennore)', country: 'IN', lat: 13.26, lng: 80.33, type: 'cargo' },
  { name: 'Krishnapatnam', country: 'IN', lat: 14.25, lng: 80.13, type: 'cargo' },
  { name: 'Visakhapatnam Port', country: 'IN', lat: 17.69, lng: 83.29, type: 'cargo' },
  { name: 'Paradip', country: 'IN', lat: 20.26, lng: 86.67, type: 'cargo' },
  { name: 'Haldia', country: 'IN', lat: 22.03, lng: 88.08, type: 'cargo' },
  { name: 'Kolkata (Syama Prasad Mookerjee)', country: 'IN', lat: 22.55, lng: 88.31, type: 'cargo' },
  { name: 'Port Blair', country: 'IN', lat: 11.68, lng: 92.73, type: 'cargo' },

  // ── Major Naval Bases ──
  { name: 'Norfolk Naval Station', country: 'US', lat: 36.95, lng: -76.33, type: 'naval', fleet: 'US Atlantic Fleet' },
  { name: 'San Diego Naval Base', country: 'US', lat: 32.69, lng: -117.15, type: 'naval', fleet: 'US Pacific Fleet' },
  { name: 'Pearl Harbor', country: 'US', lat: 21.35, lng: -157.97, type: 'naval', fleet: 'US Pacific Fleet' },
  { name: 'Yokosuka', country: 'JP', lat: 35.28, lng: 139.67, type: 'naval', fleet: 'US 7th Fleet' },
  { name: 'Severomorsk', country: 'RU', lat: 69.07, lng: 33.42, type: 'naval', fleet: 'Russian Northern Fleet' },
  { name: 'Tartus', country: 'SY', lat: 34.89, lng: 35.89, type: 'naval', fleet: 'Russian Mediterranean' },
  { name: 'Zhanjiang', country: 'CN', lat: 21.20, lng: 110.39, type: 'naval', fleet: 'PLA Navy South Sea Fleet' },
  { name: 'Qingdao Naval', country: 'CN', lat: 36.09, lng: 120.43, type: 'naval', fleet: 'PLA Navy North Sea Fleet' },
  { name: 'Portsmouth', country: 'GB', lat: 50.80, lng: -1.11, type: 'naval', fleet: 'Royal Navy' },
  { name: 'Toulon', country: 'FR', lat: 43.12, lng: 5.93, type: 'naval', fleet: 'French Navy Mediterranean' },
  { name: 'Changi Naval Base', country: 'SG', lat: 1.33, lng: 104.01, type: 'naval', fleet: 'Republic of Singapore Navy' },
  { name: 'Visakhapatnam', country: 'IN', lat: 17.69, lng: 83.30, type: 'naval', fleet: 'Indian Navy Eastern Command' },
  { name: 'Mumbai Naval', country: 'IN', lat: 18.93, lng: 72.84, type: 'naval', fleet: 'Indian Navy Western Command' },
];

const CHOKEPOINTS = [
  { name: 'Strait of Hormuz', lat: 26.57, lng: 56.25, traffic: '21M bpd oil', risk: 'HIGH' },
  { name: 'Strait of Malacca', lat: 2.50, lng: 101.50, traffic: '16M bpd oil', risk: 'MODERATE' },
  { name: 'Suez Canal', lat: 30.43, lng: 32.34, traffic: '12% world trade', risk: 'ELEVATED' },
  { name: 'Bab el-Mandeb', lat: 12.58, lng: 43.33, traffic: '6.2M bpd oil', risk: 'CRITICAL' },
  { name: 'Panama Canal', lat: 9.08, lng: -79.68, traffic: '5% world trade', risk: 'LOW' },
  { name: 'Turkish Straits', lat: 41.12, lng: 29.07, traffic: '3M bpd oil', risk: 'MODERATE' },
  { name: 'Danish Straits', lat: 55.70, lng: 12.60, traffic: '3.2M bpd oil', risk: 'LOW' },
  { name: 'Cape of Good Hope', lat: -34.36, lng: 18.47, traffic: 'Alt route Suez', risk: 'LOW' },
  { name: 'Taiwan Strait', lat: 24.00, lng: 119.00, traffic: '88% large ships', risk: 'ELEVATED' },
  { name: 'Lombok Strait', lat: -8.47, lng: 115.72, traffic: 'Alt Malacca', risk: 'LOW' },
];


/* ── Query parsing ─────────────────────────────────────────────────────── */

export const DEFAULT_LIMIT = 2_000;
export const MAX_LIMIT = 5_000;

export type MaritimeQuery = { bbox?: BBox; categories?: Set<VesselCategory>; trails: boolean; limit: number };

export function parseQuery(params: URLSearchParams): MaritimeQuery | { error: string } {
  const q: MaritimeQuery = { trails: params.get('trails') === '1', limit: DEFAULT_LIMIT };
  const bboxRaw = params.get('bbox');
  if (bboxRaw) {
    const parts = bboxRaw.split(',').map(Number);
    if (parts.length !== 4 || parts.some(n => !Number.isFinite(n))) return { error: 'bbox must be west,south,east,north in degrees' };
    const [, s, , n] = parts;
    let [w, , e] = parts;
    if (s < -90 || n > 90 || s > n) return { error: 'bbox latitudes must satisfy -90 <= south <= north <= 90' };
    // A viewport wider than the world, or exactly the world, means everything.
    if (e - w >= 360) { w = -180; e = 180; }
    const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
    q.bbox = [w === -180 && e === 180 ? -180 : wrap(w), s, w === -180 && e === 180 ? 180 : wrap(e), n];
  }
  const typesRaw = params.get('types');
  if (typesRaw) {
    const wanted = typesRaw.split(',').map(t => t.trim()).filter(Boolean);
    const bad = wanted.filter(t => !(VESSEL_CATEGORIES as readonly string[]).includes(t));
    if (bad.length) return { error: `Unknown vessel type: ${bad.join(', ')}. Use ${VESSEL_CATEGORIES.join(', ')}.` };
    q.categories = new Set(wanted as VesselCategory[]);
  }
  const limitRaw = params.get('limit');
  if (limitRaw !== null) {
    const l = Number(limitRaw);
    if (!Number.isInteger(l) || l < 0) return { error: 'limit must be a whole number >= 0' };
    q.limit = Math.min(l, MAX_LIMIT);
  }
  return q;
}

/* ── Estimates over the live vessels (curated places, live counts) ─────── */

const distKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const dx = (lng1 - lng2) * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180);
  const dy = lat1 - lat2;
  return Math.sqrt(dx * dx + dy * dy) * 111.32;
};

function buildPlaces(vessels: Vessel[], live: boolean) {
  const ports = PORTS.map(port => {
    let nearby = 0, waiting = 0;
    for (const v of vessels) {
      if (Math.abs(v.lat - port.lat) > 0.5) continue;
      if (distKm(port.lat, port.lng, v.lat, v.lng) < 50) {
        nearby++;
        if ((v.speed ?? 0) < 0.5 && v.category !== 'military') waiting++;
      }
    }
    const ratio = nearby ? waiting / nearby : 0;
    let congestion = 'NORMAL', dwell = '1-2 Days';
    if (ratio > 0.6 || waiting > 30) { congestion = 'SEVERE'; dwell = '7+ Days'; }
    else if (ratio > 0.4 || waiting > 15) { congestion = 'CONGESTED'; dwell = '3-5 Days'; }
    return {
      ...port,
      volume: live ? `${port.volume ?? ''}${port.volume ? ' | ' : ''}LIVE: ${nearby} (WAITING: ${waiting})` : port.volume,
      live_nearby: live ? nearby : null,
      live_waiting: live ? waiting : null,
      congestion: live ? congestion : null,
      dwell_time: live ? dwell : null,
      curated: true,
      estimated: live,
    };
  });
  const chokepoints = CHOKEPOINTS.map(c => {
    let nearby = 0;
    for (const v of vessels) {
      if (Math.abs(v.lat - c.lat) > 1) continue;
      if (distKm(c.lat, c.lng, v.lat, v.lng) < 100) nearby++;
    }
    let risk = c.risk;
    if (live) {
      if (nearby > 50) risk = 'CRITICAL';
      else if (nearby > 20 && risk !== 'CRITICAL') risk = 'HIGH';
      else if (nearby > 5 && risk === 'LOW') risk = 'ELEVATED';
    }
    return {
      ...c,
      traffic: live ? `${c.traffic} | LIVE SHIPS: ${nearby}` : c.traffic,
      curated_risk: c.risk,
      risk,
      live_nearby: live ? nearby : null,
      curated: true,
      estimated: live,
    };
  });
  return { ports, chokepoints };
}

/* ── Snapshot cache ──────────────────────────────────────────────────────
   Port and chokepoint estimates scan every vessel, so they are rebuilt at
   most once per SNAPSHOT_TTL_MS for everyone. Vessel lists are cached per
   (rounded viewport, types, trails, limit) for the same window, so many
   readers looking at the same sea cost one query. */
const SNAPSHOT_TTL_MS = 5_000;
const MAX_CACHED_VIEWS = 200;

const gs = globalThis as unknown as {
  maritimePlaces?: { body: ReturnType<typeof buildPlaces>; builtAt: number; live: boolean };
  maritimeViews?: Map<string, { body: string; builtAt: number }>;
};

/** Test seam — forces the next GET to rebuild. */
export function clearMaritimeSnapshot(): void {
  delete gs.maritimePlaces;
  gs.maritimeViews?.clear();
}

function viewKey(q: MaritimeQuery): string {
  const b = q.bbox ? q.bbox.map(n => Math.round(n * 4) / 4).join(',') : 'all';
  const t = q.categories ? [...q.categories].sort().join(',') : 'all';
  return `${b}|${t}|${q.trails ? 1 : 0}|${q.limit}`;
}

function toWire(v: Vessel, trails: boolean) {
  return {
    id: v.mmsi,
    mmsi: v.mmsi,
    name: v.name ?? null,
    type: v.category,
    ais_type: v.aisType ?? null,
    lat: v.lat,
    lng: v.lng,
    speed: v.speed ?? null,
    course: v.course ?? null,
    heading: v.heading ?? null,
    nav_status: v.navStatus ?? null,
    destination: v.destination ?? null,
    call_sign: v.callSign ?? null,
    imo: v.imo ?? null,
    source: v.source,
    last_seen: new Date(v.at).toISOString(),
    trail: trails ? v.trail.map(p => [Math.round(p.lng * 1e5) / 1e5, Math.round(p.lat * 1e5) / 1e5, p.at]) : undefined,
  };
}

export async function GET(req?: Request) {
  const params = req ? new URL(req.url).searchParams : new URLSearchParams();
  const q = parseQuery(params);
  if ('error' in q) return NextResponse.json({ error: q.error }, { status: 400 });

  const rt = ensureFeeds();
  const now = Date.now();
  const feeds = feedStatuses();
  const keyConfigured = Boolean(process.env.AIS_API_KEY?.trim());
  const live = rt.store.size() > 0;

  let places = gs.maritimePlaces;
  if (!places || now - places.builtAt >= SNAPSHOT_TTL_MS || places.live !== live) {
    rt.store.evict(now);
    places = { body: buildPlaces([...rt.store.all()], live), builtAt: now, live };
    gs.maritimePlaces = places;
  }

  const views = (gs.maritimeViews ??= new Map());
  const key = viewKey(q);
  let view = views.get(key);
  if (!view || now - view.builtAt >= SNAPSHOT_TTL_MS || now < view.builtAt) {
    const { vessels, total, truncated } = rt.store.query({ bbox: q.bbox, categories: q.categories, trails: q.trails, limit: q.limit });
    const enabled = feeds.filter(f => f.enabled);
    const failing = enabled.length > 0 && !live && enabled.every(f => !f.connected && f.lastError);
    const body = {
      ports: places.body.ports,
      chokepoints: places.body.chokepoints,
      ships: vessels.map(v => toWire(v, q.trails)),
      total_ports: places.body.ports.length,
      total_chokepoints: places.body.chokepoints.length,
      total_ships: total,
      ships_truncated: truncated,
      feed: {
        mode: live ? 'live' : 'static',
        key_configured: keyConfigured,
        sources: feeds,
        delay_note: 'Terrestrial AIS: positions can lag by minutes and coverage far from shore is sparse.',
        attribution: feeds.some(f => f.id === 'digitraffic') ? [DIGITRAFFIC_ATTRIBUTION] : [],
      },
      labels: {
        ports: 'curated',
        chokepoints: 'curated',
        congestion: live ? 'estimated from live AIS' : 'unavailable without live AIS',
        ships: live ? 'live' : 'none',
      },
      ...(failing ? { error: `Live AIS unavailable: ${enabled.map(f => `${f.label}: ${f.lastError}`).join('; ')}` } : {}),
      timestamp: new Date(now).toISOString(),
    };
    view = { body: JSON.stringify(body), builtAt: now };
    if (failing) {
      // Don't cache a failure; the next poll should see a recovery at once.
      return new NextResponse(view.body, { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
    if (views.size >= MAX_CACHED_VIEWS) views.delete(views.keys().next().value as string);
    views.set(key, view);
  }

  const maxAge = Math.floor(SNAPSHOT_TTL_MS / 1000);
  return new NextResponse(view.body, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=15`,
    },
  });
}
