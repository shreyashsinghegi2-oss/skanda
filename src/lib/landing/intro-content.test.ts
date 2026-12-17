import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FULL_FORM, INTRO, INTRO_COUNTS, introPassages, introScript } from './intro-content';

const root = join(__dirname, '..', '..');

function countRoutes(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) n += countRoutes(p);
    else if (name === 'route.ts') n++;
  }
  return n;
}

describe('intro content', () => {
  it('spells SKANDA with the full form', () => {
    const initials = FULL_FORM.split(' ').filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('');
    expect(initials).toBe('SKANDA');
  });

  it('has the same shape in every language, with nothing empty', () => {
    const en = INTRO.en;
    for (const c of Object.values(INTRO)) {
      expect(c.problem).toHaveLength(en.problem.length);
      expect(c.family).toHaveLength(en.family.length);
      expect(c.stats).toHaveLength(en.stats.length);
      expect(c.features.map(f => f.icon)).toEqual(en.features.map(f => f.icon));
      expect(c.audiences.map(a => a.icon)).toEqual(en.audiences.map(a => a.icon));
      for (const p of introPassages(c)) expect(p.trim()).not.toBe('');
    }
  });

  it('drops the old reach figure and never says briefing', () => {
    for (const c of Object.values(INTRO)) {
      const script = introScript(c);
      expect(script).not.toContain('5,000');
      expect(script.toLowerCase()).not.toContain('briefing');
      expect(script).toContain(FULL_FORM);
    }
    expect(introScript(INTRO.en)).toMatch(/ArthaMind/);
    expect(introScript(INTRO.en)).toMatch(/Artha Bench Pro/);
  });

  it('states SKANDA counts that match the code', () => {
    const panel = readFileSync(join(root, 'components', 'LayerPanel.tsx'), 'utf8');
    const toggles = [...panel.matchAll(/\{ key: '[a-z_0-9]+', label: '[^']+'([^}]*)\}/g)];
    expect(toggles.filter(m => !/parent:/.test(m[1]))).toHaveLength(INTRO_COUNTS.skandaLayers);
    expect(panel.match(/^ {4}label: '[A-Z]+',$/gm)).toHaveLength(INTRO_COUNTS.skandaLayerGroups);

    const osint = readFileSync(join(root, 'components', 'OsintPanel.tsx'), 'utf8');
    expect(osint.match(/^ {2}\{ id: '[a-z]+', label: '[^']+', icon:/gm)).toHaveLength(INTRO_COUNTS.skandaTools);
    expect(osint.match(/^ {2}\{ id: '[a-z]+', label: '[^']+', hint:/gm)).toHaveLength(INTRO_COUNTS.skandaToolGroups);

    expect(countRoutes(join(root, 'app', 'api'))).toBeGreaterThanOrEqual(100);
  });
});
