/**
 * Recolour the dark basemap's ground and sea into the console's midnight navy.
 *
 * The basemap styles SKANDA loads (its own Dark Matter copy, or OpenFreeMap's
 * dark style as the public fallback) paint land near-black and water grey.
 * On the navy console that globe sank into the background. This lifts both a
 * step above the page: water a deep ocean blue, land a cool slate, so the
 * globe reads as the brightest large surface and coastlines stand out. Only
 * the broad area fills are touched; roads, labels, boundaries and every data
 * layer keep their own colours.
 */

export const NAVY_LAND = '#13243A';
export const NAVY_WATER = '#0B2A4A';

export interface TintableLayer { id: string; type: string }

/** Which paint property to set on a layer, and to what, or null to leave it. */
export function navyTintFor(layer: TintableLayer): { property: string; value: string } | null {
  const id = layer.id.toLowerCase();
  if (layer.type === 'background') return { property: 'background-color', value: NAVY_LAND };
  if (layer.type !== 'fill') return null;
  if (/shadow|pattern/.test(id)) return null;
  if (/(^|[_-])(water|ocean|sea)([_-]|$)|^water/.test(id)) return { property: 'fill-color', value: NAVY_WATER };
  // Land-cover style area fills; the translucent residential shading is left alone.
  if (/residential/.test(id)) return null;
  if (/^(landcover|landuse|park|earth|land)([_-]|$)/.test(id)) return { property: 'fill-color', value: NAVY_LAND };
  return null;
}

export function applyNavyTint(map: {
  getStyle: () => { layers?: TintableLayer[] } | undefined;
  // Loose on purpose: MapLibre types the property name as a union of keys.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setPaintProperty: (id: string, property: any, value: any) => unknown;
}): void {
  for (const layer of map.getStyle()?.layers ?? []) {
    const tint = navyTintFor(layer);
    if (!tint) continue;
    try { map.setPaintProperty(layer.id, tint.property, tint.value); } catch { /* a layer the style no longer has */ }
  }
}
