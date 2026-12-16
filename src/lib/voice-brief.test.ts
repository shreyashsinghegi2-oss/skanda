import { describe, expect, it } from 'vitest';
import { FEATURES, SECTIONS, VOICE_LANGUAGES, briefing, digestLines, digestLive, placesToWatch, sectionForQuestion, sectionTitle, splitSentences } from './voice-brief';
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
  markets: {
    indices: { 'Nifty 50': { name: 'Nifty 50', price: 24310.5, change_percent: -0.42 }, VIX: { name: 'VIX', price: 17.2, change_percent: 3.1 } },
    oil: { 'Brent Crude': { name: 'Brent Crude', price: 78.4, change_percent: 1.26 } },
    commodities: { Gold: { name: 'Gold', price: 2410, change_percent: 0.01 } },
    fx: { 'USD/INR': { name: 'USD/INR', price: 84.12, change_percent: 0.1 } },
    stocks: { LMT: { name: 'LMT', price: 470, change_percent: 2 }, RTX: { name: 'RTX', price: 120, change_percent: 1 } },
    scm_alerts: ['Port congestion', 'Chip shortage'],
  },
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
    expect(d.markets.quotes.map(q => q.key)).toEqual(['nifty', 'usdinr', 'brent', 'gold', 'vix']);
    expect(d.markets.defence).toBe(1.5);
    expect(d.markets.alerts).toBe(2);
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
  it('opens the complete overview with SKANDA\'s full form and Arthamind, then covers every part', () => {
    const p = briefing('overall', d, 'en-IN');
    const text = flat(p);
    expect(p[0][0]).toContain('Spatio-temporal Knowledge Aggregation Network for Detection and Analysis');
    expect(p[0][1]).toContain('part of Arthamind');
    expect(p[0][1]).toContain('Artha Bench');
    expect(p[1][0]).toMatch(/why SKANDA exists/);
    for (const bit of ['finance', 'how SKANDA helps people', '6 aircraft', 'vessels', 'satellites', 'magnitude 6.2', 'Cyclone Asha', 'fire spots', 'conflict events', 'command servers', 'K p, is 5', 'markets and geopolitics', 'Nifty 50 is at 24,310.5 points, down 0.4 percent', 'not investment advice', 'how SKANDA works', 'what the numbers suggest', 'extra care right now are off Hokkaido', 'precautions', 'aftershocks', '112', 'limitations', 'free']) {
      expect(text, bit).toContain(bit);
    }
    expect(text).not.toMatch(/briefing/i);
    expect(p.length).toBeGreaterThan(12);
  });

  it('opens every topic in every full language with the full form and Arthamind', () => {
    for (const code of ['en-IN', 'hi-IN', 'mr-IN']) {
      for (const s of SECTIONS) {
        const first = briefing(s, d, code)[0].join(' ');
        expect(first, `${code} ${s}`).toMatch(/स्पैशियो-टेम्पोरल|स्पॅशिओ-टेम्पोरल|Spatio-temporal/);
        expect(first, `${code} ${s}`).toMatch(/Arthamind|अर्थमाइंड/);
      }
    }
  });

  it('explains each feature: what it is, who it helps, the problem, the free source, then live numbers', () => {
    for (const s of FEATURES) {
      const text = flat(briefing(s, d, 'en-IN'));
      expect(text, s).toMatch(/It helps/);
      expect(text, s).toContain('The problem it solves');
      expect(text, s).toContain('free');
    }
    expect(flat(briefing('quakes', d, 'en-IN'))).toContain('National Center for Seismology');
    expect(flat(briefing('quakes', d, 'en-IN'))).toContain('magnitude 6.2');
  });

  it('links markets to world events with India in focus, as research and never advice', () => {
    const text = flat(briefing('markets', d, 'en-IN'));
    expect(text).toContain('The US dollar is at 84.12 rupees, up 0.1 percent today.');
    expect(text).toContain('Brent crude oil is at 78.4 dollars, up 1.3 percent today.');
    expect(text).toContain('Gold is at 2,410 dollars, flat today.');
    expect(text).toContain('India buys most of its crude oil');
    expect(text).toContain('Strait of Hormuz');
    expect(text).toContain('US defence shares moved up 1.5 percent');
    expect(text).toContain('2 alerts');
    expect(text).toContain('not investment advice');
    expect(text).not.toMatch(/\byou should (buy|sell)\b|\bbuy now\b/i);
    expect(flat(briefing('markets', d, 'hi-IN'))).toContain('निवेश की सलाह नहीं');
    expect(flat(briefing('markets', d, 'mr-IN'))).toContain('गुंतवणुकीचा सल्ला नाही');
    expect(flat(briefing('markets', digestLive({}), 'en-IN'))).toContain('Market prices have not loaded');
  });

  it('has topics on how SKANDA helps, how it works, and its free data', () => {
    expect(flat(briefing('help', d, 'en-IN'))).toContain('disaster teams');
    expect(flat(briefing('tech', d, 'en-IN'))).toContain('collect, clean and show');
    expect(flat(briefing('data', d, 'en-IN'))).toContain('CelesTrak');
  });

  it('speaks one section for a feature button', () => {
    const text = flat(briefing('weather', d, 'en-IN'));
    expect(text).toContain('weather and hazard warnings');
    expect(text).toContain('SACHET');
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
    expect(sectionTitle('overall', 'en-IN')).toBe('Complete overview');
    expect(sectionTitle('overall', 'hi-IN')).toBe('संपूर्ण विश्लेषण');
  });
});

describe('questions', () => {
  it('routes a spoken question to its section', () => {
    expect(sectionForQuestion('Any earthquakes today?')).toBe('quakes');
    expect(sectionForQuestion('भूकंप कहाँ आया?')).toBe('quakes');
    expect(sectionForQuestion('आज हवामान कसे आहे?')).toBe('weather');
    expect(sectionForQuestion('What is going on?')).toBe('overall');
    expect(sectionForQuestion('How are oil prices and the rupee?')).toBe('markets');
    expect(sectionForQuestion('शेयर बाज़ार कैसा है?')).toBe('markets');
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
    expect(system).toContain('Spatio-temporal Knowledge Aggregation Network for Detection and Analysis');
    expect(system).toContain('Never tell anyone to buy or sell');
    expect(voicePrompt('Hindi', d, '', 'markets').prompt).toContain('Brent Crude 78.4 (+1.26%)');
    expect(cleanDigest({ markets: { quotes: [{ key: 'brent', price: 78, change: 1 }, { key: 'evil', price: 1 }], defence: 500 } }).markets).toEqual({ quotes: [{ key: 'brent', price: 78, change: 1 }], defence: 100, alerts: 0 });
    expect(prompt).toContain('Odisha');
    expect(digestLines(digestLive({}))).toContain('Geomagnetic Kp index: no reading');
  });
});
