export interface MaritimeExposureInput {
  id: string;
  name: string;
  kind: 'port' | 'lane';
  waitingVessels?: number;
  nearbyVessels?: number;
  conflictEvents?: number;
  closureReported?: boolean;
  dataAvailable?: boolean;
}

export interface MaritimeRiskResult {
  id: string;
  name: string;
  kind: 'port' | 'lane';
  score: number | null;
  level: 'low' | 'guarded' | 'elevated' | 'high' | 'unavailable';
  reasons: string[];
  method: string;
  dataStatus: 'available' | 'partial' | 'unavailable';
}

export const MARITIME_RISK_METHOD =
  'Heuristic exposure score: closure flag +40, conflict event count +10 each (max 30), waiting vessels +4 each (max 20), nearby vessel density +1 per 10 vessels (max 10). Capped at 100. This is an operational screening score, not a probability or forecast.';

export function scoreMaritimeExposure(input: MaritimeExposureInput): MaritimeRiskResult {
  if (input.dataAvailable === false ||
      (input.waitingVessels == null && input.nearbyVessels == null && input.conflictEvents == null && input.closureReported == null)) {
    return { id: input.id, name: input.name, kind: input.kind, score: null, level: 'unavailable',
      reasons: ['Required operational indicators are unavailable.'], method: MARITIME_RISK_METHOD, dataStatus: 'unavailable' };
  }
  const reasons: string[] = [];
  let score = 0;
  if (input.closureReported) { score += 40; reasons.push('A closure has been reported (+40).'); }
  const conflicts = Math.max(0, input.conflictEvents ?? 0);
  if (conflicts) { const points = Math.min(30, conflicts * 10); score += points; reasons.push(`${conflicts} nearby conflict indicator(s) (+${points}).`); }
  const waiting = Math.max(0, input.waitingVessels ?? 0);
  if (waiting) { const points = Math.min(20, waiting * 4); score += points; reasons.push(`${waiting} waiting vessel(s) (+${points}).`); }
  const nearby = Math.max(0, input.nearbyVessels ?? 0);
  if (nearby) { const points = Math.min(10, Math.floor(nearby / 10)); score += points; reasons.push(`${nearby} nearby vessel(s) (+${points}).`); }
  score = Math.min(100, score);
  const level = score >= 70 ? 'high' : score >= 40 ? 'elevated' : score >= 20 ? 'guarded' : 'low';
  return { id: input.id, name: input.name, kind: input.kind, score, level, reasons,
    method: MARITIME_RISK_METHOD, dataStatus: input.dataAvailable === false ? 'partial' : 'available' };
}
