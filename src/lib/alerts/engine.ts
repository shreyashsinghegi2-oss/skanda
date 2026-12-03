import { pointInRing } from './geo';
import type { AlertStore } from './store';
import type { AlertEntity, AlertHit, AlertRule } from './types';

export function matches(rule: AlertRule, e: AlertEntity): boolean {
  if (!rule.enabled || rule.layer !== e.layer) return false;
  const f = rule.filter ?? {};
  if (f.minMagnitude !== undefined && (e.magnitude ?? -Infinity) < f.minMagnitude) return false;
  if (f.shipTypes?.length && (!e.shipType || !f.shipTypes.includes(e.shipType))) return false;
  if (f.callsignPrefix && !(e.callsign ?? '').toUpperCase().startsWith(f.callsignPrefix.toUpperCase())) return false;
  return pointInRing(e.lng, e.lat, rule.area);
}

/** New hits only: each (rule, entity) fires once per dedupe window. */
export async function evaluate(rules: AlertRule[], entities: AlertEntity[], store: AlertStore, now = Date.now()): Promise<AlertHit[]> {
  const hits: AlertHit[] = [];
  for (const rule of rules) {
    for (const e of entities) {
      if (matches(rule, e) && await store.firstSighting(rule.id, e.key, now)) {
        hits.push({ ruleId: rule.id, ruleName: rule.name, entity: e, at: new Date(now).toISOString() });
      }
    }
  }
  return hits;
}

export function hitText(h: AlertHit): string {
  const e = h.entity;
  return `SKANDA alert "${h.ruleName}": ${e.layer} entered the area. ${e.title} at ${e.lat.toFixed(3)}, ${e.lng.toFixed(3)}${e.url ? ` ${e.url}` : ''}`;
}
