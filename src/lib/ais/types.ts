/**
 * SKANDA — live vessel (AIS) types shared by the feeds, the store and the API.
 */

export const VESSEL_CATEGORIES = [
  'cargo', 'tanker', 'passenger', 'fishing', 'tug', 'military', 'pleasure', 'highspeed', 'special', 'other',
] as const;
export type VesselCategory = typeof VESSEL_CATEGORIES[number];

export type AisSourceId = 'aisstream' | 'digitraffic' | 'openwaters';

/** One message's worth of facts about a vessel. Absent fields are unknown, not zero. */
export interface VesselUpdate {
  mmsi: number;
  source: AisSourceId;
  /** Epoch ms the position or report was taken (falls back to receipt time). */
  at: number;
  lat?: number;
  lng?: number;
  /** Speed over ground, knots. */
  speed?: number;
  /** Course over ground, degrees. */
  course?: number;
  /** True heading, degrees. */
  heading?: number;
  navStatus?: number;
  name?: string;
  callSign?: string;
  imo?: number;
  destination?: string;
  aisType?: number;
}

export interface TrailPoint { lat: number; lng: number; at: number }

export interface Vessel {
  mmsi: number;
  source: AisSourceId;
  lat: number;
  lng: number;
  /** Epoch ms of the last position. */
  at: number;
  speed?: number;
  course?: number;
  heading?: number;
  navStatus?: number;
  name?: string;
  callSign?: string;
  imo?: number;
  destination?: string;
  aisType?: number;
  category: VesselCategory;
  trail: TrailPoint[];
}

/** [west, south, east, north] in degrees. west > east means the box crosses the antimeridian. */
export type BBox = [number, number, number, number];

export interface FeedStatus {
  id: AisSourceId;
  label: string;
  coverage: string;
  enabled: boolean;
  connected: boolean;
  lastMessageAt: number | null;
  lastError: string | null;
  /** Set when the provider has announced an end-of-service date. */
  sunset?: string;
  /** Credit lines the provider's terms ask us to show. */
  attribution?: string[];
}
