'use client';

import { useEffect, useRef } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { fitLimbCircle, haloStrength } from '@/lib/globe-halo';

/**
 * The globe's electric-cyan atmosphere, drawn in the DOM around the WebGL globe.
 *
 * Two layers share one measurement: `back` sits under the map canvas, so only
 * its glow outside the globe shows (the canvas is transparent off the globe);
 * `front` sits over it and draws the thin rim and a faint inner haze at the
 * limb. Positions are written straight to the elements' style on each camera
 * frame, coalesced to one measurement per animation frame, so React never
 * re-renders while the globe turns.
 */
export function useGlobeHalo(
  mapRef: React.RefObject<MlMap | null>,
  ready: boolean,
  enabled: boolean,
  targets: React.RefObject<HTMLDivElement | null>[],
) {
  const targetsRef = useRef(targets);
  useEffect(() => { targetsRef.current = targets; });

  useEffect(() => {
    const map = mapRef.current;
    const write = (x: number, y: number, r: number, o: number) => {
      for (const t of targetsRef.current) {
        const el = t.current;
        if (!el) continue;
        el.style.setProperty('--globe-x', `${x.toFixed(1)}px`);
        el.style.setProperty('--globe-y', `${y.toFixed(1)}px`);
        el.style.setProperty('--globe-r', `${r.toFixed(1)}px`);
        el.style.opacity = o.toFixed(3);
      }
    };
    if (!ready || !map || !enabled) { write(0, 0, 0, 0); return; }

    let frame = 0;
    const measure = () => {
      frame = 0;
      try {
        const c = map.getCenter();
        const circle = fitLimbCircle(p => map.project(p), { lat: c.lat, lng: c.lng });
        const canvas = map.getCanvas();
        const o = haloStrength(map.getZoom(), circle, { width: canvas.clientWidth, height: canvas.clientHeight });
        if (circle) write(circle.x, circle.y, circle.r, o); else write(0, 0, 0, 0);
      } catch { write(0, 0, 0, 0); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    schedule();
    map.on('move', schedule);
    map.on('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      map.off('move', schedule);
      map.off('resize', schedule);
    };
  }, [mapRef, ready, enabled]);
}

export const GlobeHaloBack = ({ ref }: { ref: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} aria-hidden="true" className="globe-halo globe-halo--back" style={{ opacity: 0 }} />
);

export const GlobeHaloFront = ({ ref }: { ref: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} aria-hidden="true" className="globe-halo globe-halo--front" style={{ opacity: 0 }} />
);
