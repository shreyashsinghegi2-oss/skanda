import { describe, expect, it } from 'vitest';
import {
  categoryFromAisType, cleanCourse, cleanHeading, cleanSpeed, cleanText, parseAisstream,
  parseDigitrafficLocations, parseDigitrafficVessels, validPosition,
} from './parse';

const NOW = Date.parse('2026-12-03T12:00:00Z');

describe('categoryFromAisType', () => {
  it.each([
    [70, 'cargo'], [79, 'cargo'], [80, 'tanker'], [89, 'tanker'], [60, 'passenger'], [69, 'passenger'],
    [30, 'fishing'], [31, 'tug'], [52, 'tug'], [35, 'military'], [55, 'military'], [36, 'pleasure'],
    [37, 'pleasure'], [40, 'highspeed'], [50, 'special'], [51, 'special'], [90, 'other'], [0, 'other'],
  ])('maps %i to %s', (code, cat) => expect(categoryFromAisType(code)).toBe(cat));
  it('treats missing codes as other', () => {
    expect(categoryFromAisType(undefined)).toBe('other');
    expect(categoryFromAisType(Number.NaN)).toBe('other');
  });
});

describe('AIS sentinels', () => {
  it('drops "not available" values', () => {
    expect(cleanHeading(511)).toBeUndefined();
    expect(cleanCourse(360)).toBeUndefined();
    expect(cleanSpeed(102.3)).toBeUndefined();
    expect(validPosition(91, 10)).toBe(false);
    expect(validPosition(10, 181)).toBe(false);
    expect(validPosition(0, 0)).toBe(false);
  });
  it('keeps real values, including 0 degrees and positions on the equator', () => {
    expect(cleanHeading(0)).toBe(0);
    expect(cleanCourse(359.9)).toBe(359.9);
    expect(cleanSpeed(0)).toBe(0);
    expect(validPosition(0, 103.8)).toBe(true);
  });
  it('strips AIS padding and control characters from text', () => {
    expect(cleanText('EVER GIVEN@@@@  ')).toBe('EVER GIVEN');
    expect(cleanText('@@@@')).toBeUndefined();
    expect(cleanText('A\u0007B')).toBe('AB');
  });
});

describe('parseAisstream', () => {
  const position = {
    MessageType: 'PositionReport',
    MetaData: { MMSI: 244660000, ShipName: 'TEST SHIP   ' },
    Message: { PositionReport: { Valid: true, Latitude: 51.9, Longitude: 4.5, Sog: 12.3, Cog: 87, TrueHeading: 511, NavigationalStatus: 0 } },
  };

  it('reads a position report and drops the unavailable heading', () => {
    const u = parseAisstream(position, NOW)!;
    expect(u).toMatchObject({ mmsi: 244660000, lat: 51.9, lng: 4.5, speed: 12.3, course: 87, name: 'TEST SHIP', source: 'aisstream' });
    expect(u.heading).toBeUndefined();
  });

  it('reads static data', () => {
    const u = parseAisstream({
      MessageType: 'ShipStaticData', MetaData: { MMSI: 244660000 },
      Message: { ShipStaticData: { Name: 'TEST SHIP', Destination: 'NLRTM@@', Type: 82, CallSign: 'PABC', ImoNumber: 9300000 } },
    }, NOW)!;
    expect(u).toMatchObject({ destination: 'NLRTM', aisType: 82, callSign: 'PABC', imo: 9300000 });
    expect(u.lat).toBeUndefined();
  });

  it('rejects bad MMSIs, invalid reports and unknown types', () => {
    expect(parseAisstream({ ...position, MetaData: { MMSI: 12 } }, NOW)).toBeNull();
    expect(parseAisstream({ ...position, Message: { PositionReport: { ...position.Message.PositionReport, Valid: false } } }, NOW)).toBeNull();
    expect(parseAisstream({ MessageType: 'SafetyBroadcastMessage', MetaData: { MMSI: 244660000 }, Message: {} }, NOW)).toBeNull();
    expect(parseAisstream('nonsense', NOW)).toBeNull();
  });
});

describe('Digitraffic', () => {
  it('parses locations GeoJSON (lon, lat order) with sentinels removed', () => {
    const out = parseDigitrafficLocations({
      type: 'FeatureCollection',
      features: [
        { mmsi: 230000001, type: 'Feature', geometry: { type: 'Point', coordinates: [24.95, 60.15] },
          properties: { mmsi: 230000001, sog: 10.1, cog: 360, heading: 511, navStat: 0, timestampExternal: NOW - 30_000 } },
        { mmsi: 5, type: 'Feature', geometry: { type: 'Point', coordinates: [24, 60] }, properties: { mmsi: 5 } },
      ],
    }, NOW);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ mmsi: 230000001, lat: 60.15, lng: 24.95, speed: 10.1, at: NOW - 30_000, source: 'digitraffic' });
    expect(out[0].course).toBeUndefined();
    expect(out[0].heading).toBeUndefined();
  });

  it('parses vessel metadata', () => {
    const out = parseDigitrafficVessels([{ mmsi: 230000001, name: 'VIKING GRACE ', destination: 'TURKU', shipType: 60, imo: 0, callSign: 'OJPV', timestamp: NOW }], NOW);
    expect(out[0]).toMatchObject({ name: 'VIKING GRACE', destination: 'TURKU', aisType: 60, callSign: 'OJPV' });
    expect(out[0].imo).toBeUndefined();
  });

  it('returns nothing for malformed bodies', () => {
    expect(parseDigitrafficLocations(null, NOW)).toEqual([]);
    expect(parseDigitrafficVessels({}, NOW)).toEqual([]);
  });
});
