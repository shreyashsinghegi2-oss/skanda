/**
 * SKANDA — client-safe helpers for the maritime layer: the panel status line,
 * the vessel-type toggles, and HTML escaping for popups.
 */
import type { VesselCategory } from './types';

export interface WireFeedStatus {
  id: string; label: string; enabled: boolean; connected: boolean;
  lastMessageAt: number | null; lastError: string | null; sunset?: string;
}
export interface WireFeed {
  mode: 'live' | 'static';
  key_configured: boolean;
  sources: WireFeedStatus[];
}

/** Panel toggle key → the categories it shows. */
export const SHIP_TOGGLES: { key: string; label: string; categories: VesselCategory[]; color: string }[] = [
  { key: 'ship_cargo', label: 'Cargo', categories: ['cargo'], color: '#26C6DA' },
  { key: 'ship_tanker', label: 'Tankers', categories: ['tanker'], color: '#FF9100' },
  { key: 'ship_passenger', label: 'Passenger', categories: ['passenger'], color: '#B388FF' },
  { key: 'ship_fishing', label: 'Fishing', categories: ['fishing'], color: '#69F0AE' },
  { key: 'ship_tug', label: 'Tugs & Service', categories: ['tug', 'special'], color: '#FFD740' },
  { key: 'ship_military', label: 'Military & Law', categories: ['military'], color: '#FF5252' },
  { key: 'ship_pleasure', label: 'Pleasure & Sailing', categories: ['pleasure'], color: '#F48FB1' },
  { key: 'ship_other', label: 'Other / Unknown', categories: ['highspeed', 'other'], color: '#B0BEC5' },
];

/** Category → colour, as a MapLibre match expression's arms. */
export const CATEGORY_COLORS: Record<VesselCategory, string> = {
  cargo: '#26C6DA', tanker: '#FF9100', passenger: '#B388FF', fishing: '#69F0AE', tug: '#FFD740',
  special: '#FFD740', military: '#FF5252', pleasure: '#F48FB1', highspeed: '#B0BEC5', other: '#B0BEC5',
};

/** The categories the panel currently allows. */
export function visibleCategories(active: Record<string, unknown>): VesselCategory[] {
  return SHIP_TOGGLES.filter(t => active[t.key] !== false).flatMap(t => t.categories);
}

/** One line under "Maritime / Naval" in the layer panel. */
export function maritimeStatusLine(feed: WireFeed | undefined, shown: number | undefined, total: number | undefined, now = Date.now()): string {
  if (!feed) return 'Ports & chokepoints (curated) · loading vessels…';
  const live = feed.sources.filter(s => s.enabled && s.connected);
  if (feed.mode === 'live' && live.length) {
    const freshest = Math.max(...live.map(s => s.lastMessageAt ?? 0));
    const age = freshest ? Math.max(0, Math.round((now - freshest) / 1000)) : null;
    const count = total !== undefined && shown !== undefined && total > shown ? `${shown} of ${total}` : `${total ?? shown ?? 0}`;
    return `LIVE AIS · ${count} in view · ${live.map(s => s.label).join(' + ')}${age !== null ? ` · ${age < 60 ? `${age}s` : `${Math.round(age / 60)}m`} ago` : ''}`;
  }
  const failing = feed.sources.find(s => s.enabled && s.lastError);
  if (failing) return `AIS unavailable (${failing.label}) · showing curated ports only`;
  if (!feed.sources.length) return 'No AIS feed configured · curated ports & chokepoints only';
  return 'Waiting for AIS · curated ports & chokepoints';
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text from a feed before it goes into popup HTML. AIS names are free text anyone can transmit. */
export function escapeHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
}
