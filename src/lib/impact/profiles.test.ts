import { describe, expect, it } from 'vitest';
import { buildPersonalImpact, professionOptions } from './profiles';

describe('personal impact profiles', () => {
  const events = [{ kind: 'cyclone' }, { kind: 'port_closure' }, { kind: 'earthquake' }, { kind: 'unknown' }];

  it('filters events to sectors relevant to the selected profession', () => {
    const farmer = buildPersonalImpact(events, 'farmer');
    expect(farmer.length).toBeGreaterThan(0);
    expect(farmer.every((item) => item.affectedSectors.length > 0)).toBe(true);
    expect(farmer.some((item) => item.event.kind === 'unknown')).toBe(false);
  });

  it('explains exposure in the requested language', () => {
    expect(buildPersonalImpact(events, 'family', 'mr')[0]?.explanation).toContain('कुटुंबांवर');
  });

  it('offers all five requested professions', () => {
    expect(professionOptions()).toHaveLength(5);
  });
});
