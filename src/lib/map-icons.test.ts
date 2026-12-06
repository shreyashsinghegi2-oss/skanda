import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AIRCRAFT_ART, BADGE_ICONS, ICON_DIR, ICON_OVERLAYS, OVERLAYS_BY_LAYER, SDF_ICONS, iconId } from './map-icons';

const publicFile = (url: string) => join(process.cwd(), 'public', url);

describe('map icons', () => {
  it('ships a PNG and its SVG source for every registered icon', () => {
    for (const name of [...BADGE_ICONS, ...SDF_ICONS]) {
      expect(existsSync(publicFile(`${ICON_DIR}${name}.png`)), `${name}.png`).toBe(true);
      expect(existsSync(publicFile(`${ICON_DIR}${name}.svg`)), `${name}.svg`).toBe(true);
    }
    expect(existsSync(publicFile(AIRCRAFT_ART))).toBe(true);
  });

  it('only names images that are registered', () => {
    const known = new Set(BADGE_ICONS.map(iconId));
    for (const o of ICON_OVERLAYS) {
      const names = JSON.stringify(o.image).match(/skanda-[a-z-]+/g) ?? [];
      expect(names.length, o.id).toBeGreaterThan(0);
      for (const n of names) expect(known.has(n), `${o.id} → ${n}`).toBe(true);
    }
  });

  it('gives every overlay a unique id and follows its point layer', () => {
    const ids = ICON_OVERLAYS.map(o => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(OVERLAYS_BY_LAYER.get('eq-circles')).toEqual(['eq-icon']);
    expect(OVERLAYS_BY_LAYER.get('weather-dots')).toEqual(['weather-icon']);
  });
});
