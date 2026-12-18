import { describe, expect, it } from 'vitest';
import { buildReplayMoneyMarkers } from './replay-markers';

describe('replay money markers', () => {
  const now = Date.parse('2026-12-18T12:00:00Z');
  it('includes only valid supported events in the trailing 24 hours', () => {
    const markers = buildReplayMoneyMarkers([
      { id: 'recent', kind: 'cyclone', timestamp: now - 1000, lat: 18, lng: 72 },
      { id: 'old', kind: 'fire', timestamp: now - 25 * 3600_000, lat: 18, lng: 72 },
      { id: 'future', kind: 'fire', timestamp: now + 1000, lat: 18, lng: 72 },
      { id: 'unknown', kind: 'mystery', timestamp: now, lat: 18, lng: 72 },
      { id: 'bad-coords', kind: 'fire', timestamp: now, lat: 200, lng: 72 },
    ], 'en', now);
    expect(markers.map((m) => m.id)).toEqual(['recent']);
    expect(markers[0].label).toBe('curated rule, not a forecast');
  });
  it('sorts markers chronologically', () => {
    const markers = buildReplayMoneyMarkers([
      { id: 'later', kind: 'fire', timestamp: now - 1000, lat: 1, lng: 1 },
      { id: 'earlier', kind: 'quake', timestamp: now - 5000, lat: 1, lng: 1 },
    ], 'en', now);
    expect(markers[0].id).toBe('earlier');
  });
});
