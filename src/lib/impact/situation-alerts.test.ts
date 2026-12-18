import { describe, expect, it } from 'vitest';
import { matchSituationAlerts } from './situation-alerts';

describe('situation alert rules', () => {
  it('matches cyclone observations within a selected port radius', () => {
    const result = matchSituationAlerts(
      [{ id: 'r1', kind: 'cyclone_near_port', targetId: 'mumbai', targetName: 'Mumbai', radiusKm: 200, enabled: true }],
      [{ id: 'c1', kind: 'cyclone_near_port', name: 'Cyclone X', lat: 19, lng: 73, timestamp: '2026-12-18T00:00:00Z' }],
      { mumbai: { name: 'Mumbai Port', lat: 18.95, lng: 72.85 } },
    );
    expect(result).toHaveLength(1);
    expect(result[0].message).toContain('Mumbai Port');
  });
  it('does not match disabled rules or observations outside the radius', () => {
    const result = matchSituationAlerts(
      [{ id: 'r1', kind: 'cyclone_near_port', targetId: 'mumbai', targetName: 'Mumbai', radiusKm: 10, enabled: false }],
      [{ id: 'c1', kind: 'cyclone_near_port', name: 'Storm', lat: 25, lng: 80, timestamp: '2026-12-18' }],
      { mumbai: { name: 'Mumbai', lat: 19, lng: 72 } },
    );
    expect(result).toEqual([]);
  });
});
