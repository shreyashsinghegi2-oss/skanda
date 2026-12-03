/**
 * SKANDA — turn the app's own feeds into alert entities. Each source is
 * loaded lazily so tests never pull in the routes, and one failing source
 * costs only its own entities.
 */
import type { AlertEntity, AlertLayer } from './types';

type Raw = Record<string, unknown>;
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export function quakeEntities(list: Raw[]): AlertEntity[] {
  return list.flatMap(q => {
    const lat = n(q.lat), lng = n(q.lng);
    if (lat === undefined || lng === undefined || !q.id) return [];
    const mag = n(q.magnitude);
    return [{ key: String(q.id), layer: 'quake' as const, lat, lng, magnitude: mag, title: `M${mag?.toFixed(1) ?? '?'} ${String(q.place ?? '')}`.trim(), url: typeof q.url === 'string' ? q.url : undefined }];
  });
}

export function fireEntities(list: Raw[]): AlertEntity[] {
  return list.flatMap(f => {
    const lat = n(f.lat), lng = n(f.lng);
    if (lat === undefined || lng === undefined) return [];
    return [{ key: `${lat.toFixed(3)},${lng.toFixed(3)},${String(f.date ?? '')}`, layer: 'fire' as const, lat, lng, title: String(f.title ?? 'Fire hotspot') }];
  });
}

export function aircraftEntities(body: Raw): AlertEntity[] {
  const groups = ['commercial_flights', 'private_flights', 'private_jets', 'military_flights'];
  return groups.flatMap(g => (Array.isArray(body[g]) ? body[g] as Raw[] : [])).flatMap(a => {
    const lat = n(a.lat), lng = n(a.lng);
    const key = String(a.icao24 || a.callsign || '');
    if (lat === undefined || lng === undefined || !key) return [];
    const callsign = typeof a.callsign === 'string' ? a.callsign.trim() : undefined;
    return [{ key, layer: 'aircraft' as const, lat, lng, callsign, title: `Aircraft ${callsign || key}` }];
  });
}

export function shipEntities(list: Raw[]): AlertEntity[] {
  return list.flatMap(s => {
    const lat = n(s.lat), lng = n(s.lng), mmsi = n(s.mmsi);
    if (lat === undefined || lng === undefined || mmsi === undefined) return [];
    return [{ key: String(mmsi), layer: 'ship' as const, lat, lng, shipType: typeof s.type === 'string' ? s.type : undefined, title: `Vessel ${String(s.name ?? mmsi)} (MMSI ${mmsi})` }];
  });
}

export type Loader = () => Promise<AlertEntity[]>;

export const liveLoaders: Record<AlertLayer, Loader> = {
  async quake() {
    const { GET } = await import('@/app/api/earthquakes/route');
    const body = await (await GET()).json();
    return quakeEntities(Array.isArray(body?.earthquakes) ? body.earthquakes : []);
  },
  async fire() {
    const { GET } = await import('@/app/api/fires/route');
    const body = await (await GET()).json();
    return fireEntities(Array.isArray(body?.fires) ? body.fires : []);
  },
  async aircraft() {
    const { GET } = await import('@/app/api/flights/route');
    return aircraftEntities(await (await GET()).json());
  },
  async ship() {
    const { GET } = await import('@/app/api/maritime/route');
    const body = await (await GET(new Request('http://localhost/api/maritime?limit=5000'))).json();
    return shipEntities(Array.isArray(body?.ships) ? body.ships : []);
  },
};
