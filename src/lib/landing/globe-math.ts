/**
 * Latitude/longitude <-> point on a sphere, in the axes used by the
 * Aceternity 3D globe (src/components/ui/3d-globe.tsx), exactly as its
 * latLngToVector3 defines them (y is up).
 */
export interface GlobePoint {
  lat: number;
  lng: number;
}

export function latLngToXYZ(lat: number, lng: number, radius: number): { x: number; y: number; z: number } {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return {
    x: -(radius * Math.sin(phi) * Math.cos(theta)),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/** The inverse of latLngToXYZ, for any point on (or near) the sphere. */
export function vector3ToLatLng(x: number, y: number, z: number): GlobePoint {
  const r = Math.hypot(x, y, z) || 1;
  const phi = Math.acos(Math.max(-1, Math.min(1, y / r)));
  const lat = 90 - (phi * 180) / Math.PI;
  let lng = (Math.atan2(z, -x) * 180) / Math.PI - 180;
  while (lng < -180) lng += 360;
  while (lng > 180) lng -= 360;
  return { lat, lng };
}
