import { describe, expect, it } from 'vitest';
import { VOICE_LANGUAGES, answerOffline, languageFor, offlineBriefing, summarizeLive, summaryLines } from './voice-brief';
import { cleanSummary, voicePrompt } from './voice-prompt';

const data = {
  commercial_flights: [{}, {}, {}],
  private_flights: [{}],
  military_flights: [{}, {}],
  maritime_ships: Array(5).fill({}),
  satellites: Array(7).fill({}),
  earthquakes: [{ magnitude: 4.1, place: 'Crete, Greece' }, { magnitude: 6.2, place: 'off Hokkaido' }],
  india_quakes: [{ mag: 3.0, place: 'Nicobar' }],
  fires: [{}],
  weather_events: [{}, {}],
  gdelt: [{}],
  conflict_events: [{}],
  news: [{ title: 'Storm nears coast' }, { title: '' }],
  unrelated: 'ignored',
};

describe('summarizeLive', () => {
  it('counts each feed and finds the strongest quake', () => {
    const s = summarizeLive(data, { kp_index: 3 });
    expect(s).toMatchObject({ flights: 6, military: 2, ships: 5, satellites: 7, quakes: 3, fires: 1, weather: 2, conflicts: 2, kp: 3 });
    expect(s.strongestQuake).toEqual({ magnitude: 6.2, place: 'off Hokkaido' });
    expect(s.headlines).toEqual(['Storm nears coast']);
  });

  it('copes with nothing loaded', () => {
    const s = summarizeLive(null);
    expect(s.flights).toBe(0);
    expect(s.strongestQuake).toBeNull();
    expect(s.kp).toBeNull();
  });
});

describe('offlineBriefing', () => {
  const s = summarizeLive(data, { kp_index: 3 });
  it('speaks the live figures in English with how they help', () => {
    const text = offlineBriefing(s, 'en-US');
    expect(text).toContain('Tracking 6 aircraft, including 2 military.');
    expect(text).toContain('magnitude 6.2 near off Hokkaido');
    expect(text).toContain('How this helps');
  });

  it('has a built-in briefing for every language marked offline', () => {
    for (const l of VOICE_LANGUAGES.filter(x => x.offline)) {
      const text = offlineBriefing(s, l.code);
      expect(text.length, l.code).toBeGreaterThan(40);
      if (l.code !== 'en-US') expect(text, l.code).not.toContain('Tracking');
    }
  });

  it('speaks Hindi in Devanagari', () => {
    expect(offlineBriefing(s, 'hi-IN')).toMatch(/[ऀ-ॿ]/);
  });

  it('falls back to English where no built-in phrases exist', () => {
    expect(offlineBriefing(s, 'ta-IN')).toContain('Tracking 6 aircraft');
  });

  it('says the feeds are loading when there is nothing yet', () => {
    expect(offlineBriefing(summarizeLive({}), 'en-US')).toMatch(/loading/);
  });
});

describe('answerOffline', () => {
  const s = summarizeLive(data, { kp_index: 3 });
  it('answers a question about one feed with that feed', () => {
    const a = answerOffline('Any earthquakes today?', s, 'en-US');
    expect(a).toContain('3 recent earthquakes');
    expect(a).not.toContain('aircraft');
  });

  it('understands a Hindi question', () => {
    expect(answerOffline('भूकंप कहाँ आया?', s, 'hi-IN')).toContain('भूकंप');
  });

  it('gives the whole briefing for a general question', () => {
    expect(answerOffline('What is going on?', s, 'en-US')).toContain('SKANDA live briefing');
  });
});

describe('the AI prompt', () => {
  it('keeps only numbers and short strings from what the browser sent', () => {
    const s = cleanSummary({ flights: 12.4, ships: -3, kp: 42, strongestQuake: { magnitude: 5, place: 'x'.repeat(500) }, headlines: ['a', 7, 'b', 'c', 'd'], extra: 'no' });
    expect(s.flights).toBe(12);
    expect(s.ships).toBe(0);
    expect(s.kp).toBe(9);
    expect(s.strongestQuake?.place.length).toBe(120);
    expect(s.headlines).toEqual(['a', 'b', 'c']);
  });

  it('asks for the chosen language and only the given data', () => {
    const { system, prompt } = voicePrompt(languageFor('hi-IN').english, summarizeLive(data), 'Where are ships?');
    expect(system).toContain('Reply only in Hindi');
    expect(system).toContain('Do not invent');
    expect(prompt).toContain('Vessels at sea: 5');
    expect(prompt).toContain('Where are ships?');
    expect(summaryLines(summarizeLive({}))).toContain('Geomagnetic Kp index: no reading');
  });
});
