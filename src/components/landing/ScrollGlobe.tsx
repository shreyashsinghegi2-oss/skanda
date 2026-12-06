'use client';

/**
 * The landing page's globe. It never takes the wheel: scrolling the page
 * turns it. The hero (`heroRef`) spins it through one full revolution; past
 * the hero it drifts behind the content.
 *
 * One requestAnimationFrame loop does two jobs: it eases the camera toward
 * where the scroll says it should be, and it flies the illustrative flights
 * along their arcs and pulses the home ping over India. The loop pauses
 * while the tab is hidden, and with reduced motion the flights and ping stay
 * still and only the scroll moves the globe.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { approach, storyView, wrapLng, type GlobeView } from '@/lib/landing/globe-story';
import { BRAND, globeStyle, storyArcs } from '@/lib/landing/globe-style';
import { flightsAt } from '@/lib/landing/flights';

interface Props {
  heroRef: RefObject<HTMLElement | null>;
}

function measure(hero: HTMLElement | null): { hero: number; rest: number } {
  const vh = window.innerHeight;
  const heroScrollable = hero ? Math.max(0, hero.offsetTop + hero.offsetHeight - vh) : 0;
  const total = Math.max(0, document.documentElement.scrollHeight - vh);
  return { hero: heroScrollable, rest: Math.max(1, total - heroScrollable) };
}

/** A small top-down aircraft, pointing north, drawn once into an image. */
function planeImage(size = 48): ImageData | null {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const s = size / 24;
  g.scale(s, s);
  g.fillStyle = BRAND.teal;
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 1;
  g.beginPath();
  // fuselage, wings and tail
  g.moveTo(12, 1.5); g.lineTo(13.4, 8.5); g.lineTo(22, 13); g.lineTo(22, 15); g.lineTo(13.4, 12.6);
  g.lineTo(13, 19); g.lineTo(16, 21.2); g.lineTo(16, 22.6); g.lineTo(12, 21.6); g.lineTo(8, 22.6);
  g.lineTo(8, 21.2); g.lineTo(11, 19); g.lineTo(10.6, 12.6); g.lineTo(2, 15); g.lineTo(2, 13); g.lineTo(10.6, 8.5);
  g.closePath();
  g.stroke();
  g.fill();
  return g.getImageData(0, 0, size, size);
}

export default function ScrollGlobe({ heroRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let map: MapLibreMap | null = null;
    let raf = 0;
    let frame = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dims = measure(heroRef.current);
    let current: GlobeView = storyView(window.scrollY, dims.hero, dims.rest);
    const arcs = storyArcs();
    const start = performance.now();

    const tick = (now: number) => {
      raf = 0;
      if (!map || document.hidden) return;
      const target = storyView(window.scrollY, dims.hero, dims.rest);
      const rate = reduced ? 1 : 0.14;
      const next = {
        lng: approach(current.lng, target.lng, rate, 0.01),
        lat: approach(current.lat, target.lat, rate, 0.01),
        zoom: approach(current.zoom, target.zoom, rate, 0.0005),
      };
      const moved = next.lng !== current.lng || next.lat !== current.lat || next.zoom !== current.zoom;
      current = next;
      if (moved) map.jumpTo({ center: [wrapLng(current.lng), current.lat], zoom: current.zoom });
      if (!reduced) {
        const ms = now - start;
        // Flights at ~30 fps: plenty for slow movers, half the GeoJSON work.
        if ((frame++ & 1) === 0) (map.getSource('story-flights') as GeoJSONSource | undefined)?.setData(flightsAt(arcs, ms));
        const ping = (ms % 2400) / 2400;
        map.setPaintProperty('story-ping', 'circle-radius', 4 + ping * 16);
        map.setPaintProperty('story-ping', 'circle-stroke-opacity', 0.7 * (1 - ping));
        raf = requestAnimationFrame(tick);
      } else if (moved) {
        raf = requestAnimationFrame(tick);
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const onResize = () => { dims = measure(heroRef.current); kick(); };

    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (disposed) return;
      maplibregl.setWorkerUrl(`/vendor/maplibre/${maplibregl.getVersion()}/maplibre-gl-worker.mjs`);
      let created: MapLibreMap;
      try {
        created = new maplibregl.Map({
          container,
          style: globeStyle(`${window.location.origin}/data/land-110m.geojson`),
          center: [wrapLng(current.lng), current.lat],
          zoom: current.zoom,
          interactive: false,
          attributionControl: { compact: true, customAttribution: 'Land: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>' },
          fadeDuration: 0,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        });
      } catch {
        setFailed(true);
        return;
      }
      map = created;
      created.once('load', () => {
        if (disposed) return;
        const img = planeImage();
        if (img && !created.hasImage('story-plane')) created.addImage('story-plane', img, { pixelRatio: 2 });
        kick();
      });
    })();

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', kick);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', kick);
      ro.disconnect();
      map?.remove();
    };
  }, [heroRef]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div ref={containerRef} className="h-full w-full [&_.maplibregl-ctrl-attrib]:pointer-events-auto" />
      {failed && (
        <div className="absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #DDE8EA 55%, #B9CCD0 100%)', boxShadow: '0 0 120px rgba(255,255,255,0.9)' }} />
      )}
    </div>
  );
}
