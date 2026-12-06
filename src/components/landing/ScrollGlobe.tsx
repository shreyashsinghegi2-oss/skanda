'use client';

/**
 * The landing page's globe. It never takes the wheel: scrolling the page
 * turns it. The hero (`heroRef`) spins it through one full revolution; past
 * the hero it drifts behind the content. Camera moves are eased in a single
 * requestAnimationFrame loop that stops as soon as the camera settles, so an
 * idle page draws nothing.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { approach, storyView, wrapLng, type GlobeView } from '@/lib/landing/globe-story';
import { baseGlobeStyle, borrowBasemap } from '@/lib/landing/globe-style';
import 'maplibre-gl/dist/maplibre-gl.css';
import { BASEMAP_PROTOCOL, basemapRequestUrl, basemapTileLoader } from '@/lib/basemap/tile-backup';

interface Props {
  heroRef: RefObject<HTMLElement | null>;
  /** Fires once the first frame is drawn, or when WebGL is unavailable (`false`). */
  onReady?: (ok: boolean) => void;
}

function measure(hero: HTMLElement | null): { hero: number; rest: number } {
  const vh = window.innerHeight;
  const heroScrollable = hero ? Math.max(0, hero.offsetTop + hero.offsetHeight - vh) : 0;
  const total = Math.max(0, document.documentElement.scrollHeight - vh);
  return { hero: heroScrollable, rest: Math.max(1, total - heroScrollable) };
}

export default function ScrollGlobe({ heroRef, onReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let map: MapLibreMap | null = null;
    let raf = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dims = measure(heroRef.current);
    let current: GlobeView = storyView(window.scrollY, dims.hero, dims.rest);

    const frame = () => {
      raf = 0;
      if (!map) return;
      const target = storyView(window.scrollY, dims.hero, dims.rest);
      const rate = reduced ? 1 : 0.14;
      current = {
        lng: approach(current.lng, target.lng, rate, 0.01),
        lat: approach(current.lat, target.lat, rate, 0.01),
        zoom: approach(current.zoom, target.zoom, rate, 0.0005),
      };
      map.jumpTo({ center: [wrapLng(current.lng), current.lat], zoom: current.zoom });
      if (current.lng !== target.lng || current.lat !== target.lat || current.zoom !== target.zoom) {
        raf = requestAnimationFrame(frame);
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const onResize = () => { dims = measure(heroRef.current); kick(); };

    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (disposed) return;
      const origin = window.location.origin;
      maplibregl.setWorkerUrl(`/vendor/maplibre/${maplibregl.getVersion()}/maplibre-gl-worker.mjs`);
      maplibregl.addProtocol(BASEMAP_PROTOCOL, basemapTileLoader());
      const style: StyleSpecification = baseGlobeStyle();
      let created: MapLibreMap;
      try {
        created = new maplibregl.Map({
          container,
          style,
          center: [wrapLng(current.lng), current.lat],
          zoom: current.zoom,
          interactive: false,
          attributionControl: { compact: true },
          fadeDuration: 0,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          transformRequest: (url: string) => ({ url: basemapRequestUrl(url, origin) }),
        });
      } catch {
        setFailed(true);
        onReadyRef.current?.(false);
        return;
      }
      map = created;
      created.once('load', () => {
        if (disposed || !map) return;
        onReadyRef.current?.(true);
        kick();
        // Borrow the site basemap's water and borders. If it can't be had, the globe stays as it is.
        fetch(`${origin}/api/basemap/style`)
          .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((remote: StyleSpecification) => {
            if (disposed || !map) return;
            const { sources, layers } = borrowBasemap(remote);
            for (const [id, src] of Object.entries(sources)) if (!map.getSource(id)) map.addSource(id, src);
            for (const layer of layers) if (!map.getLayer(layer.id)) map.addLayer(layer, 'story-graticule');
          })
          .catch(() => { /* the offline globe is fine on its own */ });
      });
      created.on('error', () => { /* tile errors are expected offline; the base style needs no network */ });
    })();

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      map?.remove();
    };
  }, [heroRef]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div ref={containerRef} className="h-full w-full [&_.maplibregl-ctrl-attrib]:pointer-events-auto" />
      {failed && (
        <div className="absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle at 35% 30%, #2D6A73 0%, #16202F 45%, #0B1220 75%)', boxShadow: '0 0 120px rgba(0,212,255,0.18)' }} />
      )}
    </div>
  );
}
