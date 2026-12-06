/**
 * SKANDA — pure AIS parsing helpers. No I/O, so every rule here is unit tested.
 */
import type { AisSourceId, VesselCategory, VesselUpdate } from './types';

/** AIS "ship and cargo type" (ITU-R M.1371 table 53) to a display category. */
export function categoryFromAisType(code: number | undefined | null): VesselCategory {
  if (code == null || !Number.isFinite(code) || code <= 0) return 'other';
  const c = Math.trunc(code);
  if (c === 30) return 'fishing';
  if (c === 31 || c === 32 || c === 52) return 'tug';
  if (c === 35 || c === 55) return 'military';
  if (c === 36 || c === 37) return 'pleasure';
  if (c >= 40 && c <= 49) return 'highspeed';
  if (c >= 60 && c <= 69) return 'passenger';
  if (c >= 70 && c <= 79) return 'cargo';
  if (c >= 80 && c <= 89) return 'tanker';
  if (c === 33 || c === 34 || (c >= 50 && c <= 59) || c === 20 || (c >= 21 && c <= 29)) return 'special';
  return 'other';
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** True heading: 511 means "not available". */
export function cleanHeading(v: unknown): number | undefined {
  const n = num(v);
  return n === undefined || n < 0 || n >= 360 ? undefined : n;
}

/** Course over ground: 360 means "not available". */
export function cleanCourse(v: unknown): number | undefined {
  const n = num(v);
  return n === undefined || n < 0 || n >= 360 ? undefined : n;
}

/** Speed over ground in knots: 102.3 means "not available". */
export function cleanSpeed(v: unknown): number | undefined {
  const n = num(v);
  return n === undefined || n < 0 || n >= 102.2 ? undefined : n;
}

/** A usable position. 91 / 181 are the AIS "not available" values, and 0,0 is almost always a bad fix. */
export function validPosition(lat: unknown, lng: unknown): lat is number {
  const la = num(lat), lo = num(lng);
  if (la === undefined || lo === undefined) return false;
  if (Math.abs(la) > 90 || Math.abs(lo) > 180) return false;
  return !(la === 0 && lo === 0);
}

/** AIS text is 6-bit ASCII padded with '@' and spaces. Strip padding and anything that is not printable. */
export function cleanText(v: unknown, max = 40): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.replace(/@+/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  return s || undefined;
}

export function validMmsi(v: unknown): v is number {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= 100_000_000 && n <= 999_999_999;
}

/* ── aisstream.io ───────────────────────────────────────────────────────── */

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | undefined => (v && typeof v === 'object' ? (v as Obj) : undefined);

const POSITION_TYPES = ['PositionReport', 'StandardClassBPositionReport', 'ExtendedClassBPositionReport'];

/** One aisstream.io frame to an update, or null when it carries nothing we use. */
export function parseAisstream(raw: unknown, now: number): VesselUpdate | null {
  const m = obj(raw);
  if (!m) return null;
  const meta = obj(m.MetaData) ?? {};
  const mmsi = typeof meta.MMSI === 'string' ? Number(meta.MMSI) : meta.MMSI;
  if (!validMmsi(mmsi)) return null;
  const type = typeof m.MessageType === 'string' ? m.MessageType : '';
  const body = obj(obj(m.Message)?.[type]);
  const source: AisSourceId = 'aisstream';
  const update: VesselUpdate = { mmsi, source, at: now };
  const metaName = cleanText(meta.ShipName);
  if (metaName) update.name = metaName;

  if (POSITION_TYPES.includes(type) && body) {
    if (body.Valid === false) return null;
    if (!validPosition(body.Latitude, body.Longitude)) return null;
    update.lat = body.Latitude as number;
    update.lng = body.Longitude as number;
    update.speed = cleanSpeed(body.Sog);
    update.course = cleanCourse(body.Cog);
    update.heading = cleanHeading(body.TrueHeading);
    const ns = num(body.NavigationalStatus);
    if (ns !== undefined && ns !== 15) update.navStatus = ns;
    return update;
  }
  if (type === 'ShipStaticData' && body) {
    update.name = cleanText(body.Name) ?? update.name;
    update.destination = cleanText(body.Destination);
    update.callSign = cleanText(body.CallSign, 10);
    const imo = num(body.ImoNumber);
    if (imo && imo > 0) update.imo = imo;
    const t = num(body.Type);
    if (t !== undefined) update.aisType = t;
    return update;
  }
  if (type === 'StaticDataReport' && body) {
    const a = obj(body.ReportA), b = obj(body.ReportB);
    if (a && a.Valid !== false) update.name = cleanText(a.Name) ?? update.name;
    if (b && b.Valid !== false) {
      update.callSign = cleanText(b.CallSign, 10);
      const t = num(b.ShipType);
      if (t !== undefined) update.aisType = t;
    }
    return update;
  }
  return null;
}

/* ── Fintraffic Digitraffic (REST) ──────────────────────────────────────── */

/** GET /api/ais/v1/locations — a GeoJSON FeatureCollection. */
export function parseDigitrafficLocations(raw: unknown, now: number): VesselUpdate[] {
  const features = obj(raw)?.features;
  if (!Array.isArray(features)) return [];
  const out: VesselUpdate[] = [];
  for (const f of features) {
    const fo = obj(f);
    const p = obj(fo?.properties);
    const coords = obj(fo?.geometry)?.coordinates;
    const mmsi = p?.mmsi ?? fo?.mmsi;
    if (!p || !validMmsi(mmsi) || !Array.isArray(coords)) continue;
    const [lng, lat] = coords;
    if (!validPosition(lat, lng)) continue;
    const ts = num(p.timestampExternal);
    out.push({
      mmsi, source: 'digitraffic', at: ts && ts <= now + 60_000 ? ts : now,
      lat: lat as number, lng: lng as number,
      speed: cleanSpeed(p.sog), course: cleanCourse(p.cog), heading: cleanHeading(p.heading),
      navStatus: num(p.navStat) === 15 ? undefined : num(p.navStat),
    });
  }
  return out;
}

/** GET /api/ais/v1/vessels — an array of static records. */
export function parseDigitrafficVessels(raw: unknown, now: number): VesselUpdate[] {
  if (!Array.isArray(raw)) return [];
  const out: VesselUpdate[] = [];
  for (const r of raw) {
    const v = obj(r);
    if (!v || !validMmsi(v.mmsi)) continue;
    const imo = num(v.imo);
    out.push({
      mmsi: v.mmsi as number, source: 'digitraffic', at: num(v.timestamp) ?? now,
      name: cleanText(v.name), destination: cleanText(v.destination), callSign: cleanText(v.callSign, 10),
      imo: imo && imo > 0 ? imo : undefined, aisType: num(v.shipType),
    });
  }
  return out;
}

/* ── Open Waters AIS (REST) ─────────────────────────────────────────────── */

/** Parse an ISO time, keeping it only when it is not in the future. */
function seenAt(v: unknown, now: number): number {
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  return Number.isFinite(t) && t <= now + 60_000 ? t : now;
}

/**
 * GET /v1/vessels — a GeoJSON FeatureCollection. Coordinates are [lon, lat];
 * `seen` is the ISO time of the last report. Absent fields mean "not available".
 */
export function parseOpenWatersVessels(raw: unknown, now: number): VesselUpdate[] {
  const features = obj(raw)?.features;
  if (!Array.isArray(features)) return [];
  const out: VesselUpdate[] = [];
  for (const f of features) {
    const fo = obj(f);
    const p = obj(fo?.properties);
    const coords = obj(fo?.geometry)?.coordinates;
    const mmsi = p?.mmsi ?? fo?.id;
    if (!p || !validMmsi(mmsi) || !Array.isArray(coords)) continue;
    if (typeof p.kind === 'string' && p.kind !== 'vessel') continue;
    const [lng, lat] = coords;
    if (!validPosition(lat, lng)) continue;
    const u: VesselUpdate = {
      mmsi: Number(mmsi), source: 'openwaters', at: seenAt(p.seen, now),
      lat: lat as number, lng: lng as number,
      speed: cleanSpeed(p.sog), course: cleanCourse(p.cog), heading: cleanHeading(p.heading),
    };
    const ns = num(p.nav_status);
    if (ns !== undefined && ns !== 15) u.navStatus = ns;
    const name = cleanText(p.name);
    if (name) u.name = name;
    const t = num(p.type);
    if (t !== undefined) u.aisType = t;
    out.push(u);
  }
  return out;
}

/** GET /v1/vessels/{mmsi} — a Feature or a plain object. Only static facts are taken. */
export function parseOpenWatersDetail(raw: unknown, mmsi: number, now: number): VesselUpdate | null {
  const o = obj(raw);
  if (!o) return null;
  const p = obj(o.properties) ?? o;
  const id = p.mmsi ?? o.id ?? mmsi;
  if (!validMmsi(id) || Number(id) !== mmsi) return null;
  const u: VesselUpdate = { mmsi, source: 'openwaters', at: now };
  const name = cleanText(p.name);
  if (name) u.name = name;
  const dest = cleanText(p.destination);
  if (dest) u.destination = dest;
  const cs = cleanText(p.callsign ?? p.call_sign, 10);
  if (cs) u.callSign = cs;
  const imo = num(p.imo);
  if (imo && imo > 0) u.imo = imo;
  const t = num(p.type);
  if (t !== undefined) u.aisType = t;
  return u.name || u.destination || u.callSign || u.imo || u.aisType !== undefined ? u : null;
}
