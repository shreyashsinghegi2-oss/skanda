/**
 * SKANDA — satellite imagery overlays from NASA GIBS (keyless).
 *
 * These are daily global composites of what the satellite actually saw, not
 * live video: each day's tiles fill in as the satellite passes, so "today" is
 * usually partial and yesterday is the first full day. Kept apart from the
 * orbit-tracking layer, which shows where satellites are, not what they see.
 *
 * GIBS serves EPSG:3857 tiles reprojected on the fly, at
 *   https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{layer}/default/{date}/{matrixSet}/{z}/{y}/{x}.{ext}
 * NASA asks for this acknowledgement when its imagery is shown.
 */

export const GIBS_ATTRIBUTION = 'Imagery: NASA Global Imagery Browse Services (GIBS), part of NASA ESDIS';
const GIBS_HOSTS = ['gibs-a', 'gibs-b', 'gibs-c'];

export interface ImageryProduct {
  id: string;
  label: string;
  /** GIBS layer identifier. */
  layer: string;
  matrixSet: string;
  ext: 'jpg' | 'png';
  /** Deepest zoom the tile matrix set has; MapLibre over-zooms past it. */
  maxzoom: number;
  satellite: string;
  resolution: string;
  /** Approximate first day with data, for clamping the slider. */
  firstDate: string;
  /** Shown beside the product: what to expect from it. */
  note: string;
  /** True when this layer was not verified against GIBS capabilities from the build environment. */
  experimental?: boolean;
}

export const IMAGERY_PRODUCTS: ImageryProduct[] = [
  {
    id: 'modis-terra', label: 'MODIS Terra true colour', layer: 'MODIS_Terra_CorrectedReflectance_TrueColor',
    matrixSet: 'GoogleMapsCompatible_Level9', ext: 'jpg', maxzoom: 9, satellite: 'Terra', resolution: '250 m',
    firstDate: '2000-02-24', note: 'Daily, morning pass (~10:30 local). Gaps between swaths near the equator.',
  },
  {
    id: 'modis-aqua', label: 'MODIS Aqua true colour', layer: 'MODIS_Aqua_CorrectedReflectance_TrueColor',
    matrixSet: 'GoogleMapsCompatible_Level9', ext: 'jpg', maxzoom: 9, satellite: 'Aqua', resolution: '250 m',
    firstDate: '2002-07-04', note: 'Daily, afternoon pass (~13:30 local).',
  },
  {
    id: 'viirs-snpp', label: 'VIIRS Suomi NPP true colour', layer: 'VIIRS_SNPP_CorrectedReflectance_TrueColor',
    matrixSet: 'GoogleMapsCompatible_Level9', ext: 'jpg', maxzoom: 9, satellite: 'Suomi NPP', resolution: '250 m',
    firstDate: '2015-11-24', note: 'Daily, afternoon pass, no equatorial gaps.',
  },
  {
    id: 'viirs-noaa20', label: 'VIIRS NOAA-20 true colour', layer: 'VIIRS_NOAA20_CorrectedReflectance_TrueColor',
    matrixSet: 'GoogleMapsCompatible_Level9', ext: 'jpg', maxzoom: 9, satellite: 'NOAA-20', resolution: '250 m',
    firstDate: '2020-01-01', note: 'Daily, afternoon pass, about 50 minutes ahead of Suomi NPP.',
  },
  {
    id: 'hls-sentinel2', label: 'Sentinel-2 (HLS) true colour', layer: 'HLS_S30_Nadir_BRDF_Adjusted_Reflectance',
    matrixSet: 'GoogleMapsCompatible_Level12', ext: 'png', maxzoom: 12, satellite: 'Sentinel-2A/2B/2C', resolution: '30 m',
    firstDate: '2023-01-01', note: 'Harmonized Landsat Sentinel-2, about every 5 days per place, cloudy scenes included. Zoom in: blank at world scale.',
    experimental: true,
  },
];

export const DEFAULT_PRODUCT = 'viirs-noaa20';
/** How far back the slider reaches. */
export const SLIDER_DAYS = 60;

const DAY = 86_400_000;
export const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Yesterday (UTC): the newest day whose composite is normally complete. */
export function defaultImageryDate(now = Date.now()): string {
  return isoDay(now - DAY);
}

/** The slider's window: [oldest, newest] as YYYY-MM-DD, newest being today (UTC). */
export function imageryWindow(product: ImageryProduct, now = Date.now(), days = SLIDER_DAYS): [string, string] {
  const newest = isoDay(now);
  const oldest = isoDay(now - days * DAY);
  return [oldest < product.firstDate ? product.firstDate : oldest, newest];
}

export function findProduct(id: string | null | undefined): ImageryProduct | undefined {
  return IMAGERY_PRODUCTS.find(p => p.id === id);
}

/** A real calendar date in YYYY-MM-DD, or null. */
export function parseDay(v: string | null | undefined): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) && isoDay(t) === v ? v : null;
}

/** MapLibre raster tile URLs for one product on one day, sharded over GIBS's three hosts. */
export function gibsTileUrls(product: ImageryProduct, day: string): string[] {
  return GIBS_HOSTS.map(h =>
    `https://${h}.earthdata.nasa.gov/wmts/epsg3857/best/${product.layer}/default/${day}/${product.matrixSet}/{z}/{y}/{x}.${product.ext}`);
}
