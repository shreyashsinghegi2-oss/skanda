"use client";
/*
 * Aceternity UI "3D Globe", adapted for SKANDA. Changes from the source:
 *  - Markers are plain pins (a needle and a round head) with an optional
 *    label floating above them. An image on a marker is still supported
 *    (`src`), but SKANDA passes none: no avatars on the globe.
 *  - `onGlobeClick` / `onGlobeHover` report the latitude and longitude under
 *    the pointer, so a caller can drop a pin wherever the globe is clicked.
 *    A drag (turning the globe) is not a click.
 *  - Earth textures are served from /public/textures (resized copies of the
 *    three-globe example images, MIT; imagery NASA Blue Marble), not unpkg.
 *  - While textures load, SKANDA's globe-and-satellite loader shows over
 *    the canvas (plain DOM, not a drei <Html> Suspense fallback).
 */
import React, { useRef, useMemo, useState, useCallback, Suspense } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import GlobeLoader from "@/components/GlobeLoader";
import { vector3ToLatLng, type GlobePoint } from "@/lib/landing/globe-math";

export type { GlobePoint };

// ============================================================================
// Types
// ============================================================================

export interface GlobeMarker {
  lat: number;
  lng: number;
  /** An image for the marker head. Leave it out for a plain pin. */
  src?: string;
  label?: string;
  size?: number;
  /** Pin head colour (plain pins only). */
  color?: string;
}

export interface Globe3DConfig {
  /** Globe radius */
  radius?: number;
  /** Globe base color (used as fallback or tint) */
  globeColor?: string;
  /** URL to the Earth texture map */
  textureUrl?: string;
  /** URL to the bump/elevation map for terrain */
  bumpMapUrl?: string;
  /** Whether to show atmosphere glow */
  showAtmosphere?: boolean;
  /** Atmosphere color */
  atmosphereColor?: string;
  /** Atmosphere intensity */
  atmosphereIntensity?: number;
  /** Atmosphere blur/softness (higher = more diffuse, default 3) */
  atmosphereBlur?: number;
  /** Terrain bump scale (0 = flat, higher = more pronounced) */
  bumpScale?: number;
  /** Auto rotate speed (0 = disabled) */
  autoRotateSpeed?: number;
  /** Enable zoom */
  enableZoom?: boolean;
  /** Enable pan */
  enablePan?: boolean;
  /** Min zoom distance */
  minDistance?: number;
  /** Max zoom distance */
  maxDistance?: number;
  /** Initial rotation */
  initialRotation?: { x: number; y: number };
  /** Marker default size */
  markerSize?: number;
  /** Show wireframe overlay */
  showWireframe?: boolean;
  /** Wireframe color */
  wireframeColor?: string;
  /** Ambient light intensity */
  ambientIntensity?: number;
  /** Point light intensity */
  pointLightIntensity?: number;
  /** Background color (null for transparent) */
  backgroundColor?: string | null;
}

interface Globe3DProps {
  /** Array of markers to display on the globe */
  markers?: GlobeMarker[];
  /** Globe configuration */
  config?: Globe3DConfig;
  /** Additional CSS classes */
  className?: string;
  /** Callback when a marker is clicked */
  onMarkerClick?: (marker: GlobeMarker) => void;
  /** Callback when a marker is hovered */
  onMarkerHover?: (marker: GlobeMarker | null) => void;
  /** Callback when the globe itself is clicked (not dragged) */
  onGlobeClick?: (point: GlobePoint) => void;
  /** Callback as the pointer moves over the globe (null when it leaves) */
  onGlobeHover?: (point: GlobePoint | null) => void;
  /** A ghost pin to draw where the pointer is, if any */
  hoverPoint?: GlobePoint | null;
  /** Text for the ghost pin's label */
  hoverLabel?: string;
  /** SKANDA: turn the globe to face this point (e.g. the visitor's location) */
  focus?: GlobePoint | null;
}

// ============================================================================
// Constants - Earth Texture URLs (NASA Blue Marble)
// ============================================================================

const DEFAULT_EARTH_TEXTURE = "/textures/earth-blue-marble.webp";
const DEFAULT_BUMP_TEXTURE = "/textures/earth-topology.jpg";

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert latitude/longitude to 3D cartesian coordinates
 */
export function latLngToVector3(
  lat: number,
  lng: number,
  radius: number,
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

// ============================================================================
// Marker Component (static - rotation handled by parent group)
// ============================================================================

interface MarkerProps {
  marker: GlobeMarker;
  radius: number;
  defaultSize: number;
  ghost?: boolean;
  onClick?: (marker: GlobeMarker) => void;
  onHover?: (marker: GlobeMarker | null) => void;
}

function Marker({
  marker,
  radius,
  defaultSize,
  ghost = false,
  onClick,
  onHover,
}: MarkerProps) {
  const [hovered, setHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const groupRef = useRef<THREE.Group>(null);
  const imageGroupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  // Surface position (where the line starts)
  const surfacePosition = useMemo(() => {
    return latLngToVector3(marker.lat, marker.lng, radius * 1.001);
  }, [marker.lat, marker.lng, radius]);

  // Top of the line (where the head is) - positioned further out to prevent going inside globe
  const topPosition = useMemo(() => {
    return latLngToVector3(marker.lat, marker.lng, radius * 1.18);
  }, [marker.lat, marker.lng, radius]);

  const lineHeight = topPosition.distanceTo(surfacePosition);

  // Check if marker is facing the camera
  useFrame(() => {
    if (!imageGroupRef.current) return;

    // Get the world position of the head (the positioned element)
    const worldPos = new THREE.Vector3();
    imageGroupRef.current.getWorldPosition(worldPos);

    // Direction from globe center (0,0,0) to marker
    const markerDirection = worldPos.clone().normalize();

    // Direction from globe center to camera
    const cameraDirection = camera.position.clone().normalize();

    // Dot product: positive means facing camera, negative means behind
    const dot = markerDirection.dot(cameraDirection);

    // Show marker only if it's facing the camera (stricter threshold)
    setIsVisible(dot > 0.1);
  });

  const handlePointerEnter = useCallback(() => {
    setHovered(true);
    onHover?.(marker);
  }, [marker, onHover]);

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    onHover?.(null);
  }, [onHover]);

  const handleClick = useCallback(() => {
    onClick?.(marker);
  }, [marker, onClick]);

  // Calculate line center and orientation
  const { lineCenter, lineQuaternion } = useMemo(() => {
    const center = surfacePosition.clone().lerp(topPosition, 0.5);

    // Calculate rotation to align cylinder with the direction from surface to top
    const direction = topPosition.clone().sub(surfacePosition).normalize();
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);

    return { lineCenter: center, lineQuaternion: quaternion };
  }, [surfacePosition, topPosition]);

  const headColor = marker.color ?? "#00D4FF";
  const headSize = (marker.size ?? defaultSize) * 0.5;

  return (
    <group ref={groupRef} visible={isVisible}>
      {/* Pin line from surface to head - properly oriented */}
      <mesh position={lineCenter} quaternion={lineQuaternion} raycast={() => null}>
        <cylinderGeometry args={[0.003, 0.003, lineHeight, 8]} />
        <meshBasicMaterial
          color={hovered ? "#ffffff" : "#94a3b8"}
          transparent
          opacity={ghost ? 0.45 : hovered ? 0.9 : 0.6}
        />
      </mesh>

      {/* Pin point at the surface */}
      <mesh position={surfacePosition} quaternion={lineQuaternion} raycast={() => null}>
        <coneGeometry args={[0.015, 0.04, 8]} />
        <meshBasicMaterial color={hovered ? "#f97316" : "#ef4444"} transparent opacity={ghost ? 0.5 : 1} />
      </mesh>

      {/* Plain round pin head (no image) */}
      {!marker.src && (
        <mesh
          position={topPosition}
          raycast={ghost ? () => null : undefined}
          onPointerOver={ghost ? undefined : (e) => { e.stopPropagation(); handlePointerEnter(); }}
          onPointerOut={ghost ? undefined : handlePointerLeave}
          onClick={ghost ? undefined : (e) => { e.stopPropagation(); handleClick(); }}
        >
          <sphereGeometry args={[hovered ? headSize * 1.3 : headSize, 20, 20]} />
          <meshBasicMaterial color={headColor} transparent opacity={ghost ? 0.55 : 1} />
        </mesh>
      )}

      {/* The label (and, if given, the image) at the top */}
      <group ref={imageGroupRef} position={topPosition}>
        {marker.src && (
          <Html
            transform
            center
            sprite
            distanceFactor={10}
            style={{
              pointerEvents: isVisible ? "auto" : "none",
              opacity: isVisible ? 1 : 0,
              transition: "opacity 0.15s ease-out",
            }}
          >
            <div
              className={cn(
                "cursor-pointer overflow-hidden rounded-full bg-neutral-900 shadow-lg transition-transform duration-200",
                hovered && "scale-125 shadow-xl ring-1 ring-white/50",
              )}
              style={{
                width: "8px",
                height: "8px",
              }}
              onMouseEnter={handlePointerEnter}
              onMouseLeave={handlePointerLeave}
              onClick={handleClick}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- source behaviour, unused by SKANDA */}
              <img
                src={marker.src}
                alt={marker.label || "Marker"}
                className="h-full w-full object-cover"
                draggable={false}
              />
            </div>
          </Html>
        )}
        {marker.label && (
          <Html
            center
            zIndexRange={[20, 0]}
            style={{
              pointerEvents: "none",
              opacity: isVisible ? 1 : 0,
              transition: "opacity 0.15s ease-out",
            }}
          >
            <div className="-translate-y-5 whitespace-nowrap">
              <span
                className={cn(
                  "relative inline-flex items-center rounded-full bg-[#0B1220] px-3 py-0.5 text-[11px] font-semibold text-white ring-1 ring-white/15 shadow-[0_6px_16px_rgba(11,18,32,0.35)]",
                  ghost && "bg-[#0B1220]/80",
                )}
                style={{ fontFamily: 'var(--font-brand-sub, "Exo 2"), system-ui, sans-serif' }}
              >
                {marker.label}
                <span className="absolute -bottom-px left-3 h-px w-[calc(100%-1.5rem)] bg-gradient-to-r from-cyan-400/0 via-cyan-400/90 to-cyan-400/0" />
              </span>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

// ============================================================================
// Rotating Globe with Markers (all rotate together)
// ============================================================================

interface RotatingGlobeProps {
  config: Required<Globe3DConfig>;
  markers: GlobeMarker[];
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
  onGlobeClick?: (point: GlobePoint) => void;
  onGlobeHover?: (point: GlobePoint | null) => void;
  hoverPoint?: GlobePoint | null;
  hoverLabel?: string;
}

function RotatingGlobe({
  config,
  markers,
  onMarkerClick,
  onMarkerHover,
  onGlobeClick,
  onGlobeHover,
  hoverPoint,
  hoverLabel,
}: RotatingGlobeProps) {
  const groupRef = useRef<THREE.Group>(null);

  // Load Earth textures
  // Configure textures as they load (the source did this in a useMemo,
  // which React's lint rules reject as mutating a hook's return value)
  const [earthTexture, bumpTexture] = useTexture(
    [config.textureUrl, config.bumpMapUrl],
    (loaded) => {
      const [earth, bump] = Array.isArray(loaded) ? loaded : [loaded];
      if (earth) {
        earth.colorSpace = THREE.SRGBColorSpace;
        earth.anisotropy = 16;
      }
      if (bump) {
        bump.anisotropy = 8;
      }
    },
  );

  // Create geometries
  const geometry = useMemo(() => {
    return new THREE.SphereGeometry(config.radius, 64, 64);
  }, [config.radius]);

  const wireframeGeometry = useMemo(() => {
    return new THREE.SphereGeometry(config.radius * 1.002, 32, 16);
  }, [config.radius]);

  /* A click turns into a pin only if the pointer barely moved: a drag turns the globe. */
  const toPoint = (e: ThreeEvent<PointerEvent | MouseEvent>): GlobePoint => {
    const local = groupRef.current ? groupRef.current.worldToLocal(e.point.clone()) : e.point;
    return vector3ToLatLng(local.x, local.y, local.z);
  };
  const interactive = !!(onGlobeClick || onGlobeHover);

  return (
    <group ref={groupRef}>
      {/* Main globe mesh with Earth texture */}
      <mesh
        geometry={geometry}
        onClick={onGlobeClick ? (e) => { if (e.delta > 6) return; e.stopPropagation(); onGlobeClick(toPoint(e)); } : undefined}
        onPointerMove={onGlobeHover ? (e) => onGlobeHover(toPoint(e)) : undefined}
        onPointerOver={interactive ? (e) => { (e.nativeEvent.target as HTMLElement | null)?.style.setProperty("cursor", "crosshair"); } : undefined}
        onPointerOut={interactive ? (e) => { (e.nativeEvent.target as HTMLElement | null)?.style.removeProperty("cursor"); onGlobeHover?.(null); } : undefined}
      >
        <meshStandardMaterial
          map={earthTexture}
          bumpMap={bumpTexture}
          bumpScale={config.bumpScale * 0.05}
          roughness={0.7}
          metalness={0.0}
        />
      </mesh>

      {/* Wireframe overlay */}
      {config.showWireframe && (
        <mesh geometry={wireframeGeometry} raycast={() => null}>
          <meshBasicMaterial
            color={config.wireframeColor}
            wireframe
            transparent
            opacity={0.08}
          />
        </mesh>
      )}

      {/* Markers - now inside the rotating group */}
      {markers.map((marker, index) => (
        <Marker
          key={`marker-${index}-${marker.lat}-${marker.lng}-${marker.label ?? ''}`}
          marker={marker}
          radius={config.radius}
          defaultSize={config.markerSize}
          onClick={onMarkerClick}
          onHover={onMarkerHover}
        />
      ))}

      {/* Ghost pin under the pointer */}
      {hoverPoint && (
        <Marker
          ghost
          marker={{ ...hoverPoint, label: hoverLabel, color: "#00D4FF" }}
          radius={config.radius}
          defaultSize={config.markerSize}
        />
      )}
    </group>
  );
}

// ============================================================================
// Atmosphere Component (stays static - doesn't rotate)
// ============================================================================

interface AtmosphereProps {
  radius: number;
  color: string;
  intensity: number;
  blur: number;
}

function Atmosphere({ radius, color, intensity, blur }: AtmosphereProps) {
  // blur controls the fresnel exponent: lower = more diffuse, higher = sharper edge
  // We invert it so higher blur value = more diffuse (lower exponent)
  const fresnelPower = Math.max(0.5, 5 - blur);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        atmosphereColor: { value: new THREE.Color(color) },
        intensity: { value: intensity },
        fresnelPower: { value: fresnelPower },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 atmosphereColor;
        uniform float intensity;
        uniform float fresnelPower;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float fresnel = pow(1.0 - abs(dot(vNormal, normalize(-vPosition))), fresnelPower);
          gl_FragColor = vec4(atmosphereColor, fresnel * intensity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
  }, [color, intensity, fresnelPower]);

  return (
    <mesh scale={[1.12, 1.12, 1.12]} raycast={() => null}>
      <sphereGeometry args={[radius, 64, 32]} />
      <primitive object={atmosphereMaterial} attach="material" />
    </mesh>
  );
}

// ============================================================================
// Scene Component
// ============================================================================

interface SceneProps extends RotatingGlobeProps {
  config: Required<Globe3DConfig>;
  focus?: GlobePoint | null;
}

function Scene({ config, focus, ...rest }: SceneProps) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as { update?: () => void } | null;

  // Set initial camera position (pulled back to accommodate markers);
  // SKANDA: facing the focus point when there is one.
  React.useEffect(() => {
    const distance = config.radius * 3.5;
    if (focus) camera.position.copy(latLngToVector3(focus.lat, focus.lng, distance));
    else camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    controls?.update?.();
  }, [camera, controls, config.radius, focus]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={config.ambientIntensity} />
      <directionalLight
        position={[config.radius * 5, config.radius * 2, config.radius * 5]}
        intensity={config.pointLightIntensity}
        color="#ffffff"
      />
      <directionalLight
        position={[-config.radius * 3, config.radius, -config.radius * 2]}
        intensity={config.pointLightIntensity * 0.3}
        color="#88ccff"
      />

      {/* Rotating Globe with Markers */}
      <RotatingGlobe config={config} {...rest} />

      {/* Atmosphere (static) */}
      {config.showAtmosphere && (
        <Atmosphere
          radius={config.radius}
          color={config.atmosphereColor}
          intensity={config.atmosphereIntensity}
          blur={config.atmosphereBlur}
        />
      )}

      {/* Controls */}
      <OrbitControls
        makeDefault
        enablePan={config.enablePan}
        enableZoom={config.enableZoom}
        minDistance={config.minDistance}
        maxDistance={config.maxDistance}
        rotateSpeed={0.4}
        autoRotate={config.autoRotateSpeed > 0}
        autoRotateSpeed={config.autoRotateSpeed}
        enableDamping
        dampingFactor={0.1}
      />
    </>
  );
}

// ============================================================================
// Loading Fallback
// ============================================================================

/* SKANDA: the loader is drawn as plain DOM over the canvas rather than as a
   drei <Html> Suspense fallback. Under React 19 that fallback throws
   "removeChild ... not a child of this node" when Suspense swaps it out. */
function Ready({ onReady }: { onReady: () => void }) {
  React.useEffect(() => { onReady(); }, [onReady]);
  return null;
}

// ============================================================================
// Main Globe3D Component
// ============================================================================

const defaultConfig: Required<Globe3DConfig> = {
  radius: 2,
  globeColor: "#1a1a2e",
  textureUrl: DEFAULT_EARTH_TEXTURE,
  bumpMapUrl: DEFAULT_BUMP_TEXTURE,
  showAtmosphere: false,
  atmosphereColor: "#4da6ff",
  atmosphereIntensity: 0.5,
  atmosphereBlur: 2,
  bumpScale: 1,
  autoRotateSpeed: 0.3,
  enableZoom: false,
  enablePan: false,
  minDistance: 5,
  maxDistance: 15,
  initialRotation: { x: 0, y: 0 },
  markerSize: 0.06,
  showWireframe: false,
  wireframeColor: "#4a9eff",
  ambientIntensity: 0.6,
  pointLightIntensity: 1.5,
  backgroundColor: null,
};

export function Globe3D({
  markers = [],
  config = {},
  className,
  ...rest
}: Globe3DProps) {
  const mergedConfig = useMemo(
    () => ({ ...defaultConfig, ...config }),
    [config],
  );
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className={cn("relative h-[500px] w-full", className)}>
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        camera={{
          fov: 45,
          near: 0.1,
          far: 1000,
          position: [0, 0, mergedConfig.radius * 3.5],
        }}
        style={{
          background: mergedConfig.backgroundColor || "transparent",
        }}
      >
        <Suspense fallback={null}>
          <Scene markers={markers} config={mergedConfig} {...rest} />
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <GlobeLoader tone="light" size={120} label="Loading globe..." />
        </div>
      )}
    </div>
  );
}

export default Globe3D;
