import { describe, expect, it } from 'vitest';
import { escapeHtml, maritimeStatusLine, visibleCategories } from './status';

const NOW = Date.parse('2026-12-03T12:00:00Z');

describe('maritimeStatusLine', () => {
  it('says live, with the count, the source and how fresh it is', () => {
    const line = maritimeStatusLine({ mode: 'live', key_configured: false, sources: [
      { id: 'digitraffic', label: 'Fintraffic Digitraffic', enabled: true, connected: true, lastMessageAt: NOW - 30_000, lastError: null },
    ] }, 100, 250, NOW);
    expect(line).toBe('LIVE AIS · 100 of 250 in view · Fintraffic Digitraffic · 30s ago');
  });
  it('says when it falls back to curated data', () => {
    expect(maritimeStatusLine({ mode: 'static', key_configured: true, sources: [
      { id: 'aisstream', label: 'aisstream.io', enabled: true, connected: false, lastMessageAt: null, lastError: 'boom' },
    ] }, 0, 0, NOW)).toMatch(/AIS unavailable \(aisstream\.io\).*curated/);
    expect(maritimeStatusLine({ mode: 'static', key_configured: false, sources: [] }, 0, 0, NOW)).toMatch(/No AIS feed configured/);
    expect(maritimeStatusLine(undefined, undefined, undefined, NOW)).toMatch(/curated/);
  });
});

describe('visibleCategories', () => {
  it('hides only the types switched off', () => {
    const cats = visibleCategories({ ship_tanker: false });
    expect(cats).toContain('cargo');
    expect(cats).not.toContain('tanker');
    expect(visibleCategories({ ship_other: false })).not.toContain('highspeed');
  });
});

describe('escapeHtml', () => {
  it('neutralises markup in AIS text', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(escapeHtml(`"'&`)).toBe('&quot;&#39;&amp;');
    expect(escapeHtml(null)).toBe('');
  });
});
