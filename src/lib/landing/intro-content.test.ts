import { describe, expect, it } from 'vitest';
import { FULL_FORM, INTRO, introScript } from './intro-content';

describe('intro content', () => {
  it('spells SKANDA with the full form', () => {
    const initials = FULL_FORM.split(' ').filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('');
    expect(initials).toBe('SKANDA');
  });

  it('has the same shape in every language', () => {
    const en = INTRO.en;
    for (const c of Object.values(INTRO)) {
      expect(c.features).toHaveLength(en.features.length);
      expect(c.uses).toHaveLength(en.uses.length);
      expect(c.artha).toHaveLength(en.artha.length);
      expect(c.reachNumber).toBe('5,000+');
      for (const v of Object.values(c)) if (typeof v === 'string') expect(v.trim()).not.toBe('');
    }
  });

  it('never calls anything a briefing, and names Arthamind and Artha Bench', () => {
    for (const c of Object.values(INTRO)) {
      const script = introScript(c);
      expect(script.toLowerCase()).not.toContain('briefing');
      expect(script).toContain(FULL_FORM);
    }
    expect(introScript(INTRO.en)).toMatch(/Arthamind/);
    expect(introScript(INTRO.en)).toMatch(/Artha Bench/);
  });
});
