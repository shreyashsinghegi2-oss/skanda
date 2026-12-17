'use client';

/**
 * "Drop a pin anywhere": the Aceternity 3D globe with plain pins. Pointing
 * at the globe shows a ghost pin with its coordinates; clicking (or tapping)
 * drops a pin there, labelled with the nearest town from SKANDA's built-in
 * place list (GeoNames), just like the console map. No avatars or images.
 *
 * It opens facing the visitor: the browser's location if they allow it, else
 * a city-level guess from their IP, else the default view. Their spot gets a
 * green "You are here" pin; it is never stored or sent anywhere else.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Crosshair, LocateFixed, MapPin, Trash2 } from 'lucide-react';
import { Globe3D, type GlobeMarker, type GlobePoint } from '@/components/ui/3d-globe';
import { loadPlaces, nearestTown, type PlaceIndex } from '@/lib/places';
import { locateVisitor, type Located } from '@/lib/landing/locate';

const MAX_PINS = 12;
const INDIA: GlobePoint = { lat: 21, lng: 78 };

const START: GlobeMarker[] = [
  { lat: 28.6139, lng: 77.209, label: 'New Delhi', color: '#D4892A' },
  { lat: 19.076, lng: 72.8777, label: 'Mumbai', color: '#D4892A' },
  { lat: 26.5667, lng: 56.25, label: 'Strait of Hormuz', color: '#D4892A' },
  { lat: 1.3521, lng: 103.8198, label: 'Singapore', color: '#D4892A' },
  { lat: 30.5852, lng: 32.2654, label: 'Suez Canal', color: '#D4892A' },
];

export function coordLabel({ lat, lng }: GlobePoint): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lng).toFixed(2)}°${ew}`;
}

export default function PinGlobe() {
  const [pins, setPins] = useState<(GlobePoint & { id: number; label: string })[]>([]);
  const [hover, setHover] = useState<GlobePoint | null>(null);
  const reduced = useReducedMotion() ?? false;
  const places = useRef<PlaceIndex | null>(null);
  const [here, setHere] = useState<(Located & { name: string }) | null>(null);
  const [locating, setLocating] = useState(true);
  const [focus, setFocus] = useState<GlobePoint | null>(null);

  const nameFor = useCallback((p: GlobePoint) => {
    const town = places.current ? nearestTown(places.current, p.lat, p.lng, 150) : null;
    return town ? `${town.name}, ${town.country}` : coordLabel(p);
  }, []);

  const drop = useCallback(async (p: GlobePoint) => {
    const id = Date.now() + Math.random();
    setPins(prev => [...prev, { ...p, id, label: coordLabel(p) }].slice(-MAX_PINS));
    try {
      places.current ??= await loadPlaces();
    } catch { return; }
    const label = nameFor(p);
    setPins(prev => prev.map(m => (m.id === id ? { ...m, label } : m)));
  }, [nameFor]);

  /* Start where the visitor is. */
  useEffect(() => {
    let live = true;
    (async () => {
      const at = await locateVisitor();
      if (!live) return;
      setLocating(false);
      if (!at) { setFocus(INDIA); return; }
      setFocus({ lat: at.lat, lng: at.lng });
      setHere({ ...at, name: at.label ?? coordLabel(at) });
      try {
        places.current ??= await loadPlaces();
        const town = nearestTown(places.current, at.lat, at.lng, 150);
        if (live && town) setHere(h => (h ? { ...h, name: `${town.name}, ${town.country}` } : h));
      } catch { /* keep the coarse label */ }
    })();
    return () => { live = false; };
  }, []);

  const markers = useMemo<GlobeMarker[]>(() => [
    ...START,
    ...(here ? [{ lat: here.lat, lng: here.lng, label: `You are here · ${here.name}`, color: '#0C7A4D' }] : []),
    ...pins.map(m => ({ lat: m.lat, lng: m.lng, label: m.label, color: '#00D4FF' }))], [pins, here]);
  const config = useMemo(() => ({
    atmosphereColor: '#4da6ff',
    /* The source demo uses intensity 20, which draws a solid blue ring; softened to a glow for the light page. */
    atmosphereIntensity: 0.9,
    atmosphereBlur: 2.5,
    showAtmosphere: true,
    bumpScale: 5,
    /* Hold still on the visitor's location; otherwise turn slowly. */
    autoRotateSpeed: reduced || here ? 0 : 0.3,
  }), [reduced, here]);

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_1fr]">
      <div className="relative">
        <Globe3D
          className="h-[380px] sm:h-[500px]"
          markers={markers}
          config={config}
          hoverPoint={hover}
          hoverLabel={hover ? `Click to pin · ${coordLabel(hover)}` : undefined}
          onGlobeHover={setHover}
          onGlobeClick={drop}
          focus={focus}
        />
        {locating && (
          <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#0B1220] shadow">
            <Crosshair className="mr-1 inline h-3.5 w-3.5 text-[#0C7A4D]" /> Finding your location…
          </p>
        )}
        <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#0B1220] shadow">
          Point anywhere and click to drop a pin · drag to turn
        </p>
      </div>
      <div className="rounded-xl border border-[#2D6A73]/25 bg-white/85 p-5 shadow-[0_8px_24px_-16px_rgba(14,26,43,0.25)]">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#1F5A61]" />
          <h3 className="text-base font-semibold text-[#0B1220]">Your pins</h3>
          {pins.length > 0 && (
            <button type="button" onClick={() => setPins([])} className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-[#1F5A61] hover:text-[#0B1220]">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
        {here && (
          <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-[#0C7A4D]/25 bg-[#EAF4EE] px-3 py-2">
            <LocateFixed className="h-4 w-4 shrink-0 text-[#0C7A4D]" />
            <span className="text-[13.5px] text-[#0B1220]"><span className="font-semibold">You are here:</span> {here.name}{here.source === 'ip' ? ' (approximate, from your network)' : ''}</span>
            <button type="button" onClick={() => setFocus({ lat: here.lat, lng: here.lng })} className="ml-auto text-[12px] font-semibold text-[#0C7A4D] hover:text-[#09603C]">Go back</button>
          </div>
        )}
        {!here && !locating && (
          <p className="mt-3 text-[12px] text-[#3D4C5A]">Your location isn’t available (permission declined or not supported), so the globe starts on India.</p>
        )}
        {pins.length === 0 ? (
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#3D4C5A]">No pins yet. Click anywhere on the globe and a pin drops there, named after the nearest town, the way the console map does it. The amber pins mark places SKANDA watches closely.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {pins.map((p, i) => (
              <li key={p.id} className="flex items-baseline gap-3 rounded-lg bg-[#EEF2F5] px-3 py-2">
                <span className="font-mono text-[11px] text-[#D4892A]">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[13.5px] font-semibold text-[#0B1220]">{p.label}</span>
                <span className="ml-auto font-mono text-[11px] text-[#3D4C5A]">{coordLabel(p)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-[11px] text-[#3D4C5A]/80">Pins stay in this browser tab only. Place names: GeoNames (CC BY 4.0). Imagery: NASA Blue Marble.</p>
      </div>
    </div>
  );
}
