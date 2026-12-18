import { describe, expect, it } from 'vitest';
import {
  IMPACT_LABEL,
  buildMoneyImpact,
  normalizeImpactEventKind,
  supportedImpactEventKinds,
} from './money-rules';

describe('event-to-money curated rules', () => {
  it('covers the six requested event classes', () => {
    expect(supportedImpactEventKinds()).toEqual([
      'port_closure', 'cyclone', 'earthquake', 'conflict', 'fire', 'shipping_delay',
    ]);
  });

  it.each([
    ['port closed', 'port_closure'],
    ['tropical-cyclone', 'cyclone'],
    ['quake', 'earthquake'],
    ['armed conflict', 'conflict'],
    ['wildfire', 'fire'],
    ['vessel delay', 'shipping_delay'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeImpactEventKind(input)).toBe(expected);
  });

  it('returns a transparent impact mapping with the required disclaimer', () => {
    const impact = buildMoneyImpact({ kind: 'port_closure', title: 'Port closure near Mumbai' });
    expect(impact).not.toBeNull();
    expect(impact?.label).toBe(IMPACT_LABEL);
    expect(impact?.sectors).toContain('Shipping and logistics');
    expect(impact?.commodities).toContain('Crude oil');
    expect(impact?.currencies).toContain('INR');
    expect(impact?.reason).toMatch(/closed port/i);
  });

  it('provides Hindi and Marathi explanations', () => {
    const hindi = buildMoneyImpact({ kind: 'cyclone' }, 'hi');
    const marathi = buildMoneyImpact({ kind: 'cyclone' }, 'mr');
    expect(hindi?.reason).toContain('बंदर');
    expect(marathi?.reason).toContain('किनारी');
    expect(hindi?.label).toBe(IMPACT_LABEL);
    expect(marathi?.label).toBe(IMPACT_LABEL);
  });

  it('does not guess for unsupported event kinds', () => {
    expect(buildMoneyImpact({ kind: 'political_rumour' })).toBeNull();
    expect(normalizeImpactEventKind('')).toBeNull();
  });

  it('does not mutate the curated rule arrays between calls', () => {
    const first = buildMoneyImpact({ kind: 'conflict' });
    first?.sectors.pop();
    const second = buildMoneyImpact({ kind: 'conflict' });
    expect(second?.sectors).toContain('Energy');
  });
});
