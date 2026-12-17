'use client';

import { useEffect, useState } from 'react';
import { BackgroundCubesGrid } from '@/components/ui/background-cubes-grid';

/**
 * The landing page's ground: a field of isometric cubes that ripples under the
 * pointer, tinted with the SKANDA palette so it sits on the paper-coloured
 * blueprint. Loaded client-only by the page (WebGL), and the cubes get a little
 * smaller on phones so the field still reads as a grid.
 */
export default function CubesBackdrop() {
  const [cellSize, setCellSize] = useState(150);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 640px)');
    const apply = () => setCellSize(query.matches ? 112 : 150);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  return (
    <BackgroundCubesGrid
      cellSize={cellSize}
      topColor="#EEF2F5"
      leftColor="#DCE3EA"
      rightColor="#C0C6D4"
      glowColor="#00D4FF"
      glow={0.6}
    />
  );
}
