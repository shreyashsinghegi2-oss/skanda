import { HISTORY_LAYERS, MAX_POINTS_PER_FRAME, toPoint, type HistoryLayer, type HistoryPoint, type HistoryStore } from './store';

type Raw = Record<string, unknown>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export function shipPoints(ships: Raw[]): HistoryPoint[] {
  return ships.flatMap(s => {
    const lat = num(s.lat), lng = num(s.lng), mmsi = num(s.mmsi);
    if (lat === undefined || lng === undefined || mmsi === undefined) return [];
    return [toPoint(String(mmsi), lng, lat, num(s.heading) ?? num(s.course), typeof s.type === 'string' ? s.type : null)];
  });
}

export function aircraftPoints(body: Raw): HistoryPoint[] {
  const groups: [string, string][] = [['commercial_flights', 'commercial'], ['private_flights', 'private'], ['private_jets', 'jet'], ['military_flights', 'military']];
  return groups.flatMap(([key, type]) => (Array.isArray(body[key]) ? body[key] as Raw[] : []).flatMap(a => {
    const lat = num(a.lat), lng = num(a.lng);
    const id = String(a.icao24 || a.callsign || '');
    if (lat === undefined || lng === undefined || !id) return [];
    return [toPoint(id, lng, lat, num(a.heading) ?? num(a.track), type)];
  }));
}

export type PointLoader = () => Promise<HistoryPoint[]>;

export const liveLoaders: Record<HistoryLayer, PointLoader> = {
  async ship() {
    const { GET } = await import('@/app/api/maritime/route');
    const body = await (await GET(new Request('http://localhost/api/maritime?limit=5000'))).json();
    return shipPoints(Array.isArray(body?.ships) ? body.ships : []);
  },
  async aircraft() {
    const { GET } = await import('@/app/api/flights/route');
    return aircraftPoints(await (await GET()).json());
  },
};

/** Take one frame per layer now. A layer whose feed fails is skipped, not recorded empty. */
export async function recordSnapshot(store: HistoryStore, loaders: Record<HistoryLayer, PointLoader> = liveLoaders, now = Date.now()) {
  const result: Record<string, number | string> = {};
  for (const layer of HISTORY_LAYERS) {
    try {
      const points = (await loaders[layer]()).slice(0, MAX_POINTS_PER_FRAME);
      if (points.length) await store.append({ t: now, layer, points });
      result[layer] = points.length;
    } catch (e) {
      result[layer] = `failed: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  await store.prune(now);
  return result;
}
