import { describe, expect, it } from 'vitest';
import { SECTIONS, VOICE_LANGUAGES, briefing, digestLines, digestLive, placesToWatch, sectionForQuestion, sectionTitle, splitSentences } from './voice-brief';
import { cleanDigest, cleanSection, voicePrompt } from './voice-prompt';

const data = {
  commercial_flights: [{ airline_code: 'AIC', alt: 10000 }, { airline_code: 'AIC', alt: 11000 }, { airline_code: 'IGO', alt: 9000 }],
  private_flights: [{ alt: 3000 }],
  private_jets: [],
  military_flights: [{ alt: 8000 }, { grounded: true, alt: 0 }],
  maritime_ships: [{ category: 'cargo', destination: 'Mumbai' }, { category: 'cargo', destination: 'mumbai' }, { category: 'tanker' }, { category: 'fishing' }, {}],
  satellites: [{ mission: 'Navigation' }, { mission: 'Navigation' }, { mission: 'Weather' }],
  earthquakes: [{ magnitude: 4.1, place: 'Crete, Greece' }, { magnitude: 6.2, place: 'off Hokkaido' }],
  india_quakes: [{ mag: 3.0, place: 'Nicobar' }],
  fires: [{ frp: 80 }, { frp: 2, confidence: 'n' }],
  weather_events: [{ title: 'Cyclone Asha', area: 'Odisha', type: 'Tropical Cyclone', severity: 'high' }, { title: 'Minor flood', type: 'Flood', severity: 'low' }],
  india_alerts: [{ headline: 'Heavy rain warning', area: 'Konkan', event: 'Heavy Rain', severity: 'Severe' }],
  gdelt: [{}],
  conflict_events: [{ country: 'Sudan', fatalities: 12 }, { country: 'Sudan', fatalities: 3 }, { country: 'Myanmar' }],
  cyber_attacks: [{ country: 'NL', malware: 'Emotet' }],
  news: [{ title: 'Storm nears coast' }, { title: '' }],
};
const d = digestLive(data, { kp_index: 5 });
const flat = (p: string[][]) => p.flat().join(' ');

describe('digestLive', () => {
  it('digests each feed', () => {
    expect(d.flights).toMatchObject({ total: 6, commercial: 3, private: 1, military: 2, airborne: 5, grounded: 1 });
    expect(d.flights.topAirlines[0]).toEqual({ name: 'AIC', count: 2 });
    expect(d.flights.avgAltitudeKm).toBe(8.2);
    expect(d.ships.byType[0]).toEqual({ name: 'cargo', count: 2 });
    expect(d.ships.topDestinations[0]).toEqual({ name: 'MUMBAI', count: 2 });
    expect(d.quakes).toMatchObject({ total: 3, strong: 1, india: 1 });
    expect(d.quakes.strongest[0]).toEqual({ magnitude: 6.2, place: 'off Hokkaido' });
    expect(d.weather).toMatchObject({ total: 2, severe: 1, india: 1, disasters: 1 });
    expect(d.weather.worst[0].area).toBe('Odisha');
    expect(d.fires).toEqual({ total: 2, intense: 1 });
    expect(d.conflicts).toMatchObject({ total: 3, fatalities: 15 });
    expect(d.conflicts.topCountries[0]).toEqual({ name: 'Sudan', count: 2 });
    expect(d.kp).toBe(5);
  });

  it('copes with nothing loaded', () => {
    const e = digestLive(null);
    expect(e.flights.total).toBe(0);
    expect(e.kp).toBeNull();
    expect(flat(briefing('flights', e, 'en-IN'))).toMatch(/no live flight data/);
  });

  it('lists the places that need care', () => {
    expect(placesToWatch(d)).toEqual(['off Hokkaido', 'Odisha', 'Konkan', 'Sudan', 'Myanmar']);
  });
});

describe('briefing', () => {
  it('opens the overall briefing with what SKANDA is for, then covers every part', () => {
    const p = briefing('overall', d, 'en-IN');
    const text = flat(p);
    expect(p[0][0]).toMatch(/this is SKANDA/);
    expect(p[1][0]).toMatch(/what SKANDA is for/);
    for (const bit of ['6 aircraft', 'vessels', 'satellites', 'magnitude 6.2', 'Cyclone Asha', 'fire spots', 'conflict events', 'command servers', 'K p, is 5', 'how the data is put together', 'what the numbers suggest', 'extra care right now are off Hokkaido', 'precautions', 'aftershocks', '112', 'limitations']) {
      expect(text, bit).toContain(bit);
    }
    expect(p.length).toBeGreaterThan(10);
  });

  it('speaks one section for a feature button', () => {
    const text = flat(briefing('weather', d, 'en-IN'));
    expect(text).toContain('weather and hazard warnings');
    expect(text).toContain('Konkan');
    expect(text).not.toContain('aircraft');
  });

  it('has the full briefing in Hindi and Marathi, in Devanagari', () => {
    for (const code of ['hi-IN', 'mr-IN']) {
      const text = flat(briefing('overall', d, code));
      expect((text.match(/[\u0900-\u097F]/g) ?? []).length, code).toBeGreaterThan(text.length / 3);
      expect(text, code).toContain('112');
      expect(text, code).not.toContain('Tracking');
    }
    expect(flat(briefing('ships', d, 'mr-IN'))).toContain('मालवाहू जहाजे');
    expect(flat(briefing('quakes', d, 'hi-IN'))).toContain('6.2 तीव्रता');
  });

  it('gives every section something to say in every built-in language', () => {
    for (const l of VOICE_LANGUAGES.filter(x => x.offline !== 'ai')) {
      for (const s of SECTIONS) expect(flat(briefing(s, d, l.code)).length, `${l.code} ${s}`).toBeGreaterThan(20);
    }
  });

  it('writes sentences short enough to speak one at a time', () => {
    for (const sentence of briefing('overall', d, 'en-IN').flat()) expect(sentence.length).toBeLessThan(260);
  });

  it('titles the buttons in the chosen language', () => {
    expect(sectionTitle('weather', 'hi-IN')).toBe('मौसम और आपदाएँ');
    expect(sectionTitle('weather', 'mr-IN')).toBe('हवामान आणि आपत्ती');
    expect(sectionTitle('weather', 'es-ES')).toBe('Weather and disasters');
  });
});

describe('questions', () => {
  it('routes a spoken question to its section', () => {
    expect(sectionForQuestion('Any earthquakes today?')).toBe('quakes');
    expect(sectionForQuestion('भूकंप कहाँ आया?')).toBe('quakes');
    expect(sectionForQuestion('आज हवामान कसे आहे?')).toBe('weather');
    expect(sectionForQuestion('What is going on?')).toBe('overall');
  });

  it('splits text into sentences, including Hindi danda', () => {
    expect(splitSentences('पहला वाक्य। दूसरा वाक्य। Third one. Fourth?')).toEqual(['पहला वाक्य।', 'दूसरा वाक्य।', 'Third one.', 'Fourth?']);
  });
});

describe('the AI prompt', () => {
  it('rebuilds the digest from numbers and short strings only', () => {
    const c = cleanDigest({ flights: { total: 12.4, military: -3, topAirlines: [{ name: 'AIC', count: 2 }, { name: '', count: 1 }] }, quakes: { strongest: [{ magnitude: 42, place: 'x'.repeat(500) }] }, kp: 42, extra: 'no' });
    expect(c.flights.total).toBe(12);
    expect(c.flights.military).toBe(0);
    expect(c.flights.topAirlines).toEqual([{ name: 'AIC', count: 2 }]);
    expect(c.quakes.strongest[0].magnitude).toBe(10);
    expect(c.quakes.strongest[0].place.length).toBe(120);
    expect(c.kp).toBe(9);
    expect(cleanSection('weather')).toBe('weather');
    expect(cleanSection('rm -rf')).toBe('overall');
  });

  it('asks for spoken style, the chosen language, the section and only the given data', () => {
    const { system, prompt } = voicePrompt('Marathi', d, '', 'weather');
    expect(system).toContain('Reply only in Marathi');
    expect(system).toContain('Never sound like you are reading');
    expect(system).toContain('Do not invent');
    expect(prompt).toContain('weather and natural-hazard analysis');
    expect(prompt).toContain('Odisha');
    expect(digestLines(digestLive({}))).toContain('Geomagnetic Kp index: no reading');
  });
});
