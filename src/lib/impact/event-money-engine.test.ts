import { describe, expect, it } from 'vitest';
import {
  EVENT_TYPES,
  explainEventImpact,
  filterImpactsByProfession,
  impactForProfession,
  type ImpactEvent,
} from './event-money-engine';

describe('event money impact rules', () => {
  it('defines the six supported event categories', () => {
    expect(EVENT_TYPES).toEqual(['port-closure', 'cyclone', 'earthquake', 'conflict', 'fire', 'shipping-delay']);
  });

  it.each(EVENT_TYPES)('returns transparent, non-forecast impact metadata for %s', type => {
    const impact = explainEventImpact({ type });
    expect(impact.sectors.length).toBeGreaterThan(0);
    expect(impact.commodities.length).toBeGreaterThan(0);
    expect(impact.currencies).toContain('INR');
    expect(impact.evidenceLabel.en).toBe('Curated rule, not a forecast');
    expect(impact.disclaimer).toBe('Research only, not investment advice');
  });

  it('localizes explanations in Hindi and Marathi', () => {
    const event: ImpactEvent = { type: 'cyclone' };
    const impact = explainEventImpact(event);
    expect(impact.reason.hi).toContain('बारिश');
    expect(impact.reason.mr).toContain('पाऊस');
  });

  it('does not silently add India currency exposure to a known non-India event', () => {
    const impact = explainEventImpact({ type: 'conflict', countryCode: 'US' });
    expect(impact.indiaFocus).toBe(false);
    expect(impact.currencies).not.toContain('INR');
  });

  it('keeps profession filtering explicit and non-destructive', () => {
    const impact = explainEventImpact({ type: 'cyclone' });
    const farmer = impactForProfession(impact, 'farmer');
    const student = impactForProfession(impact, 'student');
    expect(farmer.professions).toEqual(['farmer']);
    expect(student.professions).toEqual([]);
    expect(impact.professions).toContain('farmer');
  });

  it('filters an event list by documented profession exposure', () => {
    const events = (['cyclone', 'earthquake', 'shipping-delay'] as const).map(type => ({
      event: { type } as ImpactEvent,
      impact: explainEventImpact({ type }),
    }));
    expect(filterImpactsByProfession(events, 'farmer').map(x => x.event.type)).toEqual(['cyclone']);
    expect(filterImpactsByProfession(events, 'trader').map(x => x.event.type)).toEqual(['cyclone', 'shipping-delay']);
  });
});
