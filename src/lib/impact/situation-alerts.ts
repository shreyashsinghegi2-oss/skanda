export type SituationAlertKind = 'cyclone_near_port' | 'port_closure' | 'shipping_disruption';

export interface SituationAlertRule {
  id: string;
  kind: SituationAlertKind;
  targetId?: string;
  targetName: string;
  radiusKm?: number;
  enabled: boolean;
}
export interface SituationObservation {
  id: string;
  kind: SituationAlertKind;
  name: string;
  lat?: number;
  lng?: number;
  targetId?: string;
  timestamp: string;
}
export interface SituationAlertMatch {
  ruleId: string;
  observationId: string;
  message: string;
  timestamp: string;
}

const EARTH_RADIUS_KM = 6371;
function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = (n: number) => n * Math.PI / 180;
  const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Pure matcher for the existing alert delivery pipeline to consume. */
export function matchSituationAlerts(
  rules: SituationAlertRule[],
  observations: SituationObservation[],
  targets: Record<string, { name: string; lat: number; lng: number }> = {},
): SituationAlertMatch[] {
  const matches: SituationAlertMatch[] = [];
  for (const rule of rules) {
    if (!rule.enabled) continue;
    for (const observation of observations) {
      if (observation.kind !== rule.kind) continue;
      if (rule.targetId && observation.targetId && rule.targetId !== observation.targetId) continue;
      if (rule.kind === 'cyclone_near_port') {
        const target = rule.targetId ? targets[rule.targetId] : undefined;
        if (!target || observation.lat == null || observation.lng == null) continue;
        const radius = Math.max(1, rule.radiusKm ?? 150);
        if (distanceKm(target.lat, target.lng, observation.lat, observation.lng) > radius) continue;
        matches.push({ ruleId: rule.id, observationId: observation.id,
          message: `${observation.name} is within ${Math.round(distanceKm(target.lat, target.lng, observation.lat, observation.lng))} km of ${target.name}.`, timestamp: observation.timestamp });
      } else {
        matches.push({ ruleId: rule.id, observationId: observation.id,
          message: `${observation.name}: ${observation.kind.replace(/_/g, ' ')} reported.`, timestamp: observation.timestamp });
      }
    }
  }
  return matches;
}
