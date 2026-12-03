import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseList, parseCap, parseRing, parsePolygonFile, safePolygonUrl, indiaAlerts, resetSachet,
  SACHET_LIST_URL,
} from './sachet';
import { parseNcsTable, parseUsgs, istToIso, indiaQuakes, resetIndiaQuakes, NCS_URL } from './quakes';

const NOW = Date.parse('2026-12-03T11:00:00Z');

const LIST_HTML = `<html><body>
<a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=1796292984576014">Very High Forest Fire Risk</a>
<p>Thu, 03 Dec 2026 10:53:32 GMT</p>
<a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=1796294573033041">Rain with Thunderstorm</a>
<a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=1796292984576014">repeat</a>
</body></html>`;

const cap = (id: string, expires: string, extra = '') => `<?xml version="1.0"?>
<cap:alert xmlns:cap="urn:oasis:names:tc:emergency:cap:1.2">
  <cap:identifier>IN-${id}</cap:identifier>
  <cap:sender>Himachal-Pradesh-SDMA</cap:sender>
  <cap:sent>2026-12-03T16:23:30+05:30</cap:sent>
  <cap:info>
    <cap:category>Met</cap:category>
    <cap:event>Pre Fire Alert</cap:event>
    <cap:urgency>Expected</cap:urgency>
    <cap:severity>Severe</cap:severity>
    <cap:certainty>Possible</cap:certainty>
    <cap:expires>${expires}</cap:expires>
    <cap:headline>Very High Forest Fire Risk &amp; more</cap:headline>
    <cap:parameter><cap:valueName>Polygon URL</cap:valueName>
      <cap:value>https://sachet.ndma.gov.in/cap_public_website/FetchPolygonXMLFile?identifier=${id}</cap:value></cap:parameter>
    <cap:area><cap:areaDesc>Himachal Pradesh</cap:areaDesc>${extra}</cap:area>
  </cap:info>
</cap:alert>`;

const POLY = '<alert><identifier>x</identifier><polygon>32.0,77.3 32.1,77.4 32.0,77.5 32.0,77.3</polygon></alert>';

describe('SACHET parsing', () => {
  it('reads CAP identifiers from the HTML list, once each, in order', () => {
    expect(parseList(LIST_HTML)).toEqual(['1796292984576014', '1796294573033041']);
  });

  it('reads a CAP alert and its polygon address', () => {
    const p = parseCap(cap('1', '2026-12-10T15:43:00+05:30'), 'fallback')!;
    expect(p.alert).toMatchObject({
      id: 'IN-1', sender: 'Himachal-Pradesh-SDMA', event: 'Pre Fire Alert', severity: 'Severe',
      headline: 'Very High Forest Fire Risk & more', area: 'Himachal Pradesh', polygons: [],
    });
    expect(p.polygonUrl).toContain('FetchPolygonXMLFile?identifier=1');
  });

  it('turns CAP lat,lon pairs into a closed lng,lat ring', () => {
    expect(parseRing('10,70 11,70 11,71')).toEqual([[70, 10], [70, 11], [71, 11], [70, 10]]);
    expect(parseRing('10,70 11,70')).toBeNull();
    expect(parseRing('10,70 100,70 11,71')).toBeNull();
    expect(parsePolygonFile(POLY)[0]).toHaveLength(4);
  });

  it('fetches polygons only from SACHET itself', () => {
    expect(safePolygonUrl('https://sachet.ndma.gov.in/x?identifier=1')).toBeTruthy();
    expect(safePolygonUrl('http://sachet.ndma.gov.in/x')).toBeNull();
    expect(safePolygonUrl('https://169.254.169.254/latest')).toBeNull();
    expect(safePolygonUrl('not a url')).toBeNull();
  });
});

describe('indiaAlerts', () => {
  beforeEach(() => resetSachet());

  const site = (overrides: Record<string, () => Response> = {}) => vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    for (const [k, f] of Object.entries(overrides)) if (url.includes(k)) return f();
    if (url === SACHET_LIST_URL) return new Response(LIST_HTML);
    if (url.includes('FetchPolygonXMLFile')) return new Response(POLY);
    if (url.includes('4576014')) return new Response(cap('A', '2026-12-10T15:43:00+05:30'));
    return new Response(cap('B', '2026-12-01T00:00:00+05:30')); // expired
  });

  it('returns current alerts with outlines and drops expired ones', async () => {
    const fetchFn = site();
    const r = await indiaAlerts({ fetchFn: fetchFn as typeof fetch, now: () => NOW });
    expect(r.alerts.map(a => a.id)).toEqual(['IN-A']);
    expect(r.alerts[0].polygons).toHaveLength(1);
  });

  it('reuses its answer for a few minutes', async () => {
    const fetchFn = site();
    await indiaAlerts({ fetchFn: fetchFn as typeof fetch, now: () => NOW });
    const calls = fetchFn.mock.calls.length;
    await indiaAlerts({ fetchFn: fetchFn as typeof fetch, now: () => NOW + 60_000 });
    expect(fetchFn.mock.calls.length).toBe(calls);
  });

  it('fails when the list is down and nothing was read before', async () => {
    const fetchFn = site({ rss_india: () => new Response('busy', { status: 503 }) });
    await expect(indiaAlerts({ fetchFn: fetchFn as typeof fetch, now: () => NOW })).rejects.toThrow('SACHET responded 503');
  });
});

const NCS_HTML = `<table>
<tr><th>Magnitude</th><th>Origin Time</th><th>Lat</th><th>Long</th><th>Depth</th><th>Region</th><th>Location</th><th>Type</th><th>Did You Felt Quake</th></tr>
<tr><td>2.8</td><td>2026-12-03 16:17:42</td><td>25.776</td><td>92.306</td><td>5</td><td>West Karbi Anglong, Assam</td><td><a href="#">46km ENE of Shillong, Meghalaya, India</a></td><td>Reviewed</td><td><a>Felt it</a></td></tr>
<tr><td>n/a</td><td>bad</td><td></td><td></td></tr>
</table>`;

describe('India quakes', () => {
  beforeEach(() => resetIndiaQuakes());

  it('converts IST to UTC', () => {
    expect(istToIso('2026-12-03 16:17:42')).toBe('2026-12-03T10:47:42.000Z');
    expect(istToIso('2024-12-31 09:57:19 IST')).toBe('2024-12-31T04:27:19.000Z');
  });

  it('reads the NCS table by its headers', () => {
    expect(parseNcsTable(NCS_HTML)).toEqual([{
      id: 'ncs:2026-12-03T10:47:42.000Z:25.776:92.306', lat: 25.776, lng: 92.306, magnitude: 2.8, depth_km: 5,
      time: '2026-12-03T10:47:42.000Z', region: 'West Karbi Anglong, Assam',
      place: '46km ENE of Shillong, Meghalaya, India', status: 'Reviewed',
    }]);
    expect(parseNcsTable('<table><tr><td>nothing</td></tr></table>')).toEqual([]);
  });

  it('reads USGS GeoJSON', () => {
    const [q] = parseUsgs({ features: [{ id: 'us1', properties: { mag: 4.1, time: NOW, place: 'Nepal' }, geometry: { coordinates: [85, 28, 10] } }] });
    expect(q).toMatchObject({ id: 'usgs:us1', lat: 28, lng: 85, magnitude: 4.1, depth_km: 10 });
  });

  it('uses NCS, and falls back to USGS when the table cannot be read', async () => {
    const ok = vi.fn(async () => new Response(NCS_HTML));
    expect((await indiaQuakes({ fetchFn: ok as typeof fetch, now: () => NOW })).source).toBe('ncs');

    resetIndiaQuakes();
    const changed = vi.fn(async (u: string | URL | Request) => String(u) === NCS_URL
      ? new Response('<p>redesigned</p>')
      : new Response(JSON.stringify({ features: [] })));
    const r = await indiaQuakes({ fetchFn: changed as typeof fetch, now: () => NOW });
    expect(r.source).toBe('usgs');
    expect(r.skipped[0]).toMatch(/no readable quake table/);
  });
});
