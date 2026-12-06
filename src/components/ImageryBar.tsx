'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import type { ErrorEvent, Map as MlMap } from 'maplibre-gl';
import {
  DEFAULT_PRODUCT, GIBS_ATTRIBUTION, IMAGERY_PRODUCTS, findProduct, gibsTileUrls, imageryWindow, isoDay,
} from '@/lib/imagery';

/**
 * SKANDA — Satellite Imagery: a NASA GIBS daily composite under the map's
 * labels, with a product picker, a date slider and an opacity control.
 * The tiles come straight from GIBS (keyless). This is imagery of a day, not
 * live video, and it is separate from the orbit-tracking satellites layer.
 */

const SOURCE = 'skanda-imagery';
const LAYER = 'skanda-imagery-layer';
const STORE = 'skanda.imagery';
const DAY = 86_400_000;

interface Settings { product: string; offset: number; opacity: number }

function load(): Settings {
  const fallback = { product: DEFAULT_PRODUCT, offset: 1, opacity: 0.85 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (raw && findProduct(raw.product)) return { ...fallback, product: raw.product, opacity: Number(raw.opacity) || fallback.opacity };
  } catch { /* storage blocked */ }
  return fallback;
}

/** The first layer drawing labels, so imagery sits under place names. */
function firstSymbolLayer(map: MlMap): string | undefined {
  return map.getStyle()?.layers?.find(l => l.type === 'symbol')?.id;
}

export default function ImageryBar({ mapRef, mapStyle, onOff }: { mapRef: React.MutableRefObject<MlMap | null>; mapStyle?: string; onOff?: () => void }) {
  const [settings, setSettings] = useState<Settings>(() => (typeof window === 'undefined' ? { product: DEFAULT_PRODUCT, offset: 1, opacity: 0.85 } : load()));
  const [failed, setFailed] = useState(0);
  const product = findProduct(settings.product) ?? IMAGERY_PRODUCTS[0];
  // Fixed for the life of the box: the slider counts days back from when it opened.
  const [now] = useState(() => Date.now());
  const [first] = imageryWindow(product, now);
  const maxOffset = Math.max(0, Math.round((now - Date.parse(`${first}T00:00:00Z`)) / DAY));
  const offset = Math.min(settings.offset, maxOffset);
  const day = useMemo(() => isoDay(now - offset * DAY), [now, offset]);

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ product: settings.product, opacity: settings.opacity })); } catch { /* storage blocked */ }
  }, [settings.product, settings.opacity]);

  // Swap the raster whenever the product or day changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let errors = 0;
    const apply = () => {
      if (map.getLayer(LAYER)) map.removeLayer(LAYER);
      if (map.getSource(SOURCE)) map.removeSource(SOURCE);
      map.addSource(SOURCE, {
        type: 'raster', tiles: gibsTileUrls(product, day), tileSize: 256, maxzoom: product.maxzoom, attribution: GIBS_ATTRIBUTION,
      });
      map.addLayer({ id: LAYER, type: 'raster', source: SOURCE, paint: { 'raster-opacity': settings.opacity, 'raster-fade-duration': 200 } }, firstSymbolLayer(map));
    };
    const onError = (e: ErrorEvent) => { if ((e as unknown as { sourceId?: string }).sourceId === SOURCE) setFailed(++errors); };
    setFailed(0);
    if (map.isStyleLoaded()) apply(); else map.once('idle', apply);
    map.on('error', onError);
    return () => {
      map.off('error', onError);
      if (map.getLayer(LAYER)) map.removeLayer(LAYER);
      if (map.getSource(SOURCE)) map.removeSource(SOURCE);
    };
    // Opacity is applied below without rebuilding the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapRef, product, day, mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer(LAYER)) map.setPaintProperty(LAYER, 'raster-opacity', settings.opacity);
  }, [mapRef, settings.opacity]);

  const step = (d: number) => setSettings(s => ({ ...s, offset: Math.min(maxOffset, Math.max(0, Math.min(s.offset, maxOffset) + d)) }));
  const partial = offset === 0;

  return (
    <div className="pointer-events-auto rounded-xl border border-[var(--border-primary)] bg-black/75 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.55)] p-2.5 w-[300px] max-w-[calc(100vw-32px)] text-white/80">
      <div className="flex items-center gap-2 mb-2">
        <ImageIcon className="w-3.5 h-3.5 text-[var(--gold-light)]" />
        <span className="text-[10px] font-bold tracking-[0.18em]">SATELLITE IMAGERY</span>
        <span className="text-[8.5px] tracking-[0.14em] text-white/40">NASA GIBS</span>
        {onOff && (
          <button type="button" onClick={onOff} aria-label="Turn satellite imagery off" title="Turn off" className="ml-auto p-1 rounded hover:bg-white/10">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      <label className="block text-[8.5px] tracking-[0.18em] text-white/40 mb-1" htmlFor="imagery-product">PRODUCT</label>
      <select id="imagery-product" value={product.id}
        onChange={e => setSettings(s => ({ ...s, product: e.target.value }))}
        className="w-full mb-1 bg-black/60 border border-white/10 rounded px-1.5 py-1 text-[10px]">
        {IMAGERY_PRODUCTS.map(p => <option key={p.id} value={p.id}>{p.label} · {p.resolution}{p.experimental ? ' (experimental)' : ''}</option>)}
      </select>
      <p className="text-[9px] text-white/45 mb-2 leading-snug">{product.note}</p>
      <div className="flex items-center gap-1.5 mb-1">
        <button type="button" onClick={() => step(1)} disabled={offset >= maxOffset} aria-label="Previous day" className="p-1 rounded hover:bg-white/10 disabled:opacity-30"><ChevronLeft className="w-3 h-3" /></button>
        <input type="range" min={0} max={maxOffset} step={1} value={maxOffset - offset}
          aria-label="Imagery date" aria-valuetext={day}
          onChange={e => setSettings(s => ({ ...s, offset: maxOffset - Number(e.target.value) }))}
          className="flex-1 h-1 rounded-full bg-white/10 cursor-pointer" />
        <button type="button" onClick={() => step(-1)} disabled={offset <= 0} aria-label="Next day" className="p-1 rounded hover:bg-white/10 disabled:opacity-30"><ChevronRight className="w-3 h-3" /></button>
      </div>
      <div className="flex items-baseline justify-between text-[10px] mb-2">
        <span className="font-semibold tabular-nums text-[var(--gold-light)]">{day} UTC</span>
        <span className={`text-[9px] ${partial ? 'text-amber-300/80' : 'text-white/40'}`}>{partial ? 'today · still filling in' : `${offset} day${offset === 1 ? '' : 's'} ago`}</span>
      </div>
      <label className="flex items-center gap-2 text-[8.5px] tracking-[0.18em] text-white/40 mb-2">
        OPACITY
        <input type="range" min={0.2} max={1} step={0.05} value={settings.opacity}
          onChange={e => setSettings(s => ({ ...s, opacity: Number(e.target.value) }))}
          className="flex-1 h-1 rounded-full bg-white/10 cursor-pointer" />
      </label>
      {failed > 3 && (
        <p className="text-[9px] text-amber-300/80 mb-1">Some tiles did not load. This product may have no imagery for this day or place{product.experimental ? ', or is not served at this zoom' : ''}.</p>
      )}
      <p className="text-[8.5px] text-white/35 leading-snug">DAILY COMPOSITE · not live · clouds and swath gaps are real. This is imagery, not the orbit-tracking satellites layer. {GIBS_ATTRIBUTION}.</p>
    </div>
  );
}
