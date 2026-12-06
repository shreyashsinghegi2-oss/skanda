'use client';

import { useEffect, useState } from 'react';
import { History, Pause, Play, X } from 'lucide-react';
import type { GeoJSONSource, Map as MlMap } from 'maplibre-gl';
import type { HistoryFrame } from '@/lib/history/store';
import { CATEGORY_COLORS } from '@/lib/ais/status';

/**
 * SKANDA — replay the last 24 hours of recorded ship or aircraft snapshots.
 * Draws one frame at a time as WebGL circles; no DOM markers.
 */
const SOURCE = 'skanda-replay';
const LAYER = 'skanda-replay-dots';

const fmt = (t: number) => new Date(t).toISOString().slice(5, 16).replace('T', ' ') + ' UTC';

export default function ReplayBar({ mapRef, mapStyle, onOff }: { mapRef: React.MutableRefObject<MlMap | null>; mapStyle?: string; onOff?: () => void }) {
  const [layer, setLayer] = useState<'ship' | 'aircraft'>('ship');
  const [frames, setFrames] = useState<HistoryFrame[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('Loading…');

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/history?layer=${layer}&max_frames=144`, { signal: ctrl.signal })
      .then(async r => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error || `HTTP ${r.status}`);
        const list: HistoryFrame[] = Array.isArray(body.frames) ? body.frames : [];
        setFrames(list);
        setIndex(Math.max(0, list.length - 1));
        setStatus(list.length ? '' : 'Nothing recorded yet. Schedule POST /api/history/record every 5 minutes.');
      })
      .catch(e => { if (!ctrl.signal.aborted) { setFrames([]); setStatus(`History unavailable: ${e instanceof Error ? e.message : e}`); } });
    return () => ctrl.abort();
  }, [layer]);

  // One source and layer for the life of the box (re-added after a style change).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const add = () => {
      if (!map.getSource(SOURCE)) map.addSource(SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      if (!map.getLayer(LAYER)) map.addLayer({ id: LAYER, type: 'circle', source: SOURCE, paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 1.5, 6, 3, 10, 5],
        'circle-color': ['match', ['get', 'type'], ...Object.entries(CATEGORY_COLORS).flat(), 'military', '#FF5252', 'commercial', '#00E5FF', 'private', '#69F0AE', 'jet', '#F48FB1', '#B0BEC5'] as unknown as string,
        'circle-opacity': 0.85, 'circle-stroke-width': 0.5, 'circle-stroke-color': '#000',
      } });
    };
    if (map.isStyleLoaded()) add(); else map.once('idle', add);
    return () => {
      if (map.getLayer(LAYER)) map.removeLayer(LAYER);
      if (map.getSource(SOURCE)) map.removeSource(SOURCE);
    };
  }, [mapRef, mapStyle]);

  useEffect(() => {
    const src = mapRef.current?.getSource(SOURCE) as GeoJSONSource | undefined;
    const f = frames[index];
    src?.setData({ type: 'FeatureCollection', features: (f?.points ?? []).map(([id, lng, lat, , type]) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { id, type: type ?? 'other' },
    })) });
  }, [mapRef, frames, index]);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const t = setInterval(() => setIndex(i => (i + 1) % frames.length), 500);
    return () => clearInterval(t);
  }, [playing, frames.length]);

  const f = frames[index];
  return (
    <div className="pointer-events-auto rounded-xl border border-[var(--border-primary)] bg-black/75 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.55)] p-2.5 w-[300px] max-w-[calc(100vw-32px)] text-white/80">
      <div className="flex items-center gap-2 mb-2">
        <History className="w-3.5 h-3.5 text-[var(--gold-light)]" />
        <span className="text-[10px] font-bold tracking-[0.18em]">24H REPLAY</span>
        <select value={layer} onChange={e => { setPlaying(false); setLayer(e.target.value as 'ship' | 'aircraft'); }} aria-label="What to replay"
          className="ml-auto bg-black/60 border border-white/10 rounded px-1 py-0.5 text-[9.5px]">
          <option value="ship">Ships</option><option value="aircraft">Aircraft</option>
        </select>
        {onOff && <button type="button" onClick={onOff} aria-label="Close replay" className="p-1 rounded hover:bg-white/10"><X className="w-3 h-3" /></button>}
      </div>
      {frames.length > 0 ? (
        <>
          <div className="flex items-center gap-1.5 mb-1">
            <button type="button" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause' : 'Play'} className="p-1 rounded hover:bg-white/10">
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <input type="range" min={0} max={frames.length - 1} value={index} aria-label="Replay time" aria-valuetext={f ? fmt(f.t) : ''}
              onChange={e => { setPlaying(false); setIndex(Number(e.target.value)); }} className="flex-1 h-1 rounded-full bg-white/10 cursor-pointer" />
          </div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="font-semibold tabular-nums text-[var(--gold-light)]">{f ? fmt(f.t) : ''}</span>
            <span className="text-white/40">{f?.points.length.toLocaleString()} {layer === 'ship' ? 'vessels' : 'aircraft'}</span>
          </div>
        </>
      ) : <p className="text-[9.5px] text-white/50 mb-1">{status}</p>}
      <p className="text-[8.5px] text-white/35 leading-snug">RECORDED SNAPSHOTS · not interpolated · each feed&apos;s delay applies. Turn the live layer off to see only the replay.</p>
    </div>
  );
}
