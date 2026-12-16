import type * as maplibregl from 'maplibre-gl';

/**
 * SKANDA's own map icons. The artwork lives in public/icons/map (an SVG
 * source next to each 128 px PNG). Every image is registered with a blank
 * placeholder straight away, so a layer can name it on its first frame, and
 * its pixels are swapped in once the PNG has loaded. A missing file leaves
 * the placeholder, and the circle under it still shows the point.
 */

export const ICON_DIR = '/icons/map/';
/** 128 px artwork drawn at a quarter: 32 CSS px at icon-size 1. */
export const ICON_PX = 128;
export const ICON_RATIO = 4;

/** Badge icons (coloured artwork). Registered as `skanda-<name>`. */
export const BADGE_ICONS = [
  'quake', 'quake-india', 'fire', 'cctv', 'port', 'chokepoint', 'nuclear', 'news',
  'wx-storm', 'wx-cyclone', 'wx-flood', 'wx-drought',
  'conflict-event', 'conflict-war', 'conflict-high', 'conflict-elevated',
] as const;

/** White silhouettes the map tints per vessel type (SDF images). */
export const SDF_ICONS = ['ship-underway', 'ship-stationary'] as const;

export const iconId = (name: string) => `skanda-${name}`;

/** An icon drawn over a point layer, shown and hidden with that layer. */
export interface IconOverlay {
  id: string;
  source: string;
  /** The point layer this overlay sits on and follows. */
  follows: string;
  image: maplibregl.ExpressionSpecification | string;
  minzoom: number;
  /** Dense layers let MapLibre drop icons that would collide. */
  dense?: boolean;
}

export const ICON_OVERLAYS: IconOverlay[] = [
  { id: 'eq-icon', source: 'earthquakes', follows: 'eq-circles', image: iconId('quake'), minzoom: 2.5 },
  { id: 'india-quake-icon', source: 'india-quakes', follows: 'india-quake-dots', image: iconId('quake-india'), minzoom: 3 },
  { id: 'fire-icon', source: 'fires', follows: 'fires-heat', image: iconId('fire'), minzoom: 7, dense: true },
  { id: 'cctv-icon', source: 'cctv', follows: 'cctv-dots', image: iconId('cctv'), minzoom: 9, dense: true },
  { id: 'port-icon', source: 'maritime', follows: 'maritime-dots', image: iconId('port'), minzoom: 3 },
  { id: 'choke-icon', source: 'maritime-choke', follows: 'choke-dots', image: iconId('chokepoint'), minzoom: 2 },
  { id: 'infra-icon', source: 'infrastructure', follows: 'infra-dots', image: iconId('nuclear'), minzoom: 3 },
  { id: 'news-icon', source: 'live-news', follows: 'news-dots', image: iconId('news'), minzoom: 3 },
  {
    id: 'weather-icon', source: 'weather', follows: 'weather-dots', minzoom: 2,
    image: ['match', ['get', 'icon'],
      'cyclone', iconId('wx-cyclone'), 'flood', iconId('wx-flood'), 'drought', iconId('wx-drought'),
      iconId('wx-storm')] as unknown as maplibregl.ExpressionSpecification,
  },
  { id: 'conflict-event-icon', source: 'conflict-events', follows: 'conflict-event-dots', image: iconId('conflict-event'), minzoom: 4, dense: true },
];

/** Overlay ids by the layer they follow, for showing and hiding them together. */
export const OVERLAYS_BY_LAYER: ReadonlyMap<string, string[]> = ICON_OVERLAYS.reduce((m, o) => {
  m.set(o.follows, [...(m.get(o.follows) ?? []), o.id]);
  return m;
}, new Map<string, string[]>());

const images = new Map<string, Promise<HTMLImageElement | null>>();

/** Loads an image once per page; resolves null when it cannot be loaded. */
export function loadArt(url: string): Promise<HTMLImageElement | null> {
  let p = images.get(url);
  if (!p) {
    p = new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

function pixels(img: HTMLImageElement | null, size: number, tint?: string): Uint8Array {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  if (img) {
    ctx.drawImage(img, 0, 0, size, size);
    if (tint) {
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, size, size);
    }
  }
  return new Uint8Array(ctx.getImageData(0, 0, size, size).data);
}

/** Registers every badge and ship image, then fills them in as their files arrive. */
export function installMapIcons(map: maplibregl.Map): void {
  const add = (name: string, sdf: boolean) => {
    const id = iconId(name);
    if (!map.hasImage(id)) map.addImage(id, { width: ICON_PX, height: ICON_PX, data: pixels(null, ICON_PX) }, { pixelRatio: ICON_RATIO, sdf });
    void loadArt(`${ICON_DIR}${name}.png`).then(img => {
      if (img && map.hasImage(id)) map.updateImage(id, { width: ICON_PX, height: ICON_PX, data: pixels(img, ICON_PX) });
    });
  };
  BADGE_ICONS.forEach(n => add(n, false));
  SDF_ICONS.forEach(n => add(n, true));
}

/** Adds the icon layers that sit over the point layers. Call after those layers exist. */
export function addIconOverlays(map: maplibregl.Map): void {
  for (const o of ICON_OVERLAYS) {
    if (map.getLayer(o.id) || !map.getSource(o.source)) continue;
    map.addLayer({
      id: o.id, type: 'symbol', source: o.source, minzoom: o.minzoom,
      layout: {
        'icon-image': o.image,
        // Stops must rise strictly: an overlay that starts at zoom 8 or later
        // (CCTV) used to repeat a stop and the layer was refused.
        'icon-size': ['interpolate', ['linear'], ['zoom'], o.minzoom, 0.5, Math.max(8, o.minzoom + 1), 0.7, Math.max(12, o.minzoom + 2), 0.85],
        'icon-allow-overlap': !o.dense,
        'icon-ignore-placement': !o.dense,
      },
      paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], o.minzoom, 0, o.minzoom + 0.6, 1] },
    });
  }
}

/** The aircraft artwork, white on transparent, nose up. */
export const AIRCRAFT_ART = `${ICON_DIR}aircraft.png`;
/** Aircraft markers are drawn at this size with pixelRatio 2 (24 CSS px). */
export const AIRCRAFT_PX = 48;

/**
 * An aircraft marker in one colour: the SKANDA artwork once it has loaded,
 * the simple arrow shape until then.
 */
export function aircraftPixels(color: string, art: HTMLImageElement | null, size = AIRCRAFT_PX): Uint8Array {
  if (art) return pixels(art, size, color);
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2, cy = size / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.4);
  ctx.lineTo(cx - size * 0.12, cy + size * 0.1);
  ctx.lineTo(cx - size * 0.4, cy + size * 0.2);
  ctx.lineTo(cx - size * 0.4, cy + size * 0.3);
  ctx.lineTo(cx - size * 0.12, cy + size * 0.15);
  ctx.lineTo(cx, cy + size * 0.35);
  ctx.lineTo(cx + size * 0.12, cy + size * 0.15);
  ctx.lineTo(cx + size * 0.4, cy + size * 0.3);
  ctx.lineTo(cx + size * 0.4, cy + size * 0.2);
  ctx.lineTo(cx + size * 0.12, cy + size * 0.1);
  ctx.closePath();
  ctx.fill();
  return new Uint8Array(ctx.getImageData(0, 0, size, size).data);
}
