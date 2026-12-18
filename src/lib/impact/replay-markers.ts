import { buildMoneyImpact, type ImpactEvent, type ImpactLocale } from './money-rules';

export interface ReplayImpactEvent extends ImpactEvent {
  id: string;
  timestamp: string | number;
  lat: number;
  lng: number;
}
export interface ReplayMoneyMarker {
  id: string;
  timestamp: number;
  coordinates: [number, number];
  title: string;
  eventKind: string;
  sectors: string[];
  commodities: string[];
  label: 'curated rule, not a forecast';
}

/** Convert supported event records into map-ready markers without DOM pins. */
export function buildReplayMoneyMarkers(
  events: ReplayImpactEvent[],
  locale: ImpactLocale = 'en',
  now = Date.now(),
): ReplayMoneyMarker[] {
  const cutoff = now - 24 * 60 * 60 * 1000;
  return events.flatMap((event) => {
    const timestamp = typeof event.timestamp === 'number' ? event.timestamp : Date.parse(event.timestamp);
    if (!Number.isFinite(timestamp) || timestamp < cutoff || timestamp > now) return [];
    if (!Number.isFinite(event.lat) || !Number.isFinite(event.lng) || Math.abs(event.lat) > 90 || Math.abs(event.lng) > 180) return [];
    const impact = buildMoneyImpact(event, locale);
    if (!impact) return [];
    return [{
      id: event.id, timestamp, coordinates: [event.lng, event.lat] as [number, number],
      title: impact.eventTitle, eventKind: impact.eventKind,
      sectors: impact.sectors, commodities: impact.commodities, label: impact.label,
    }];
  }).sort((a, b) => a.timestamp - b.timestamp);
}
