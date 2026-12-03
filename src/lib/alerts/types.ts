/**
 * SKANDA — area alerts: "tell me when a quake / fire / aircraft / ship is inside this area".
 */
export const ALERT_LAYERS = ['quake', 'fire', 'aircraft', 'ship'] as const;
export type AlertLayer = typeof ALERT_LAYERS[number];

/** A closed or open ring of [lng, lat] points. */
export type Ring = [number, number][];

export interface AlertRule {
  id: string;
  name: string;
  layer: AlertLayer;
  area: Ring;
  /** Layer-specific thresholds. */
  filter?: { minMagnitude?: number; shipTypes?: string[]; callsignPrefix?: string };
  channels: { telegramChatId?: string; webhookUrl?: string };
  enabled: boolean;
  createdAt: string;
}

/** One thing on the map, reduced to what a rule needs. */
export interface AlertEntity {
  /** Stable per thing (quake id, MMSI, ICAO hex, fire lat/lng/date). */
  key: string;
  layer: AlertLayer;
  lat: number;
  lng: number;
  title: string;
  magnitude?: number;
  shipType?: string;
  callsign?: string;
  url?: string;
}

export interface AlertHit {
  ruleId: string;
  ruleName: string;
  entity: AlertEntity;
  at: string;
}
