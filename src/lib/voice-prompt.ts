/** Server side of SKANDA Voice: the request reduced to safe values, and the prompt. */
import { MARKET_KEYS, SECTIONS, digestLines, type Hazard, type LiveDigest, type MarketQuote, type Named, type Quake, type Section } from './voice-brief';

export const voiceText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max) : '');
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 10_000_000) : 0);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});
const list = <T>(v: unknown, map: (x: Record<string, unknown>) => T, max = 3): T[] => (Array.isArray(v) ? v.slice(0, max).map(x => map(obj(x))) : []);
const named = (v: unknown): Named[] => list(v, x => ({ name: voiceText(x.name, 80), count: count(x.count) })).filter(x => x.name);
const quake = (x: Record<string, unknown>): Quake => ({ magnitude: typeof x.magnitude === 'number' && Number.isFinite(x.magnitude) ? Math.max(-2, Math.min(10, x.magnitude)) : 0, place: voiceText(x.place, 120) });
const finite = (v: unknown, lim: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : null);
const marketKeys = new Set<string>(MARKET_KEYS.map(m => m.key));
const quote = (x: Record<string, unknown>): MarketQuote | null => (marketKeys.has(x.key as string) ? { key: x.key as MarketQuote['key'], price: finite(x.price, 1e7), change: finite(x.change, 100) } : null);
const hazard = (x: Record<string, unknown>): Hazard => ({ title: voiceText(x.title, 160), area: voiceText(x.area, 120), type: voiceText(x.type, 60), severity: voiceText(x.severity, 20) });

/** The digest as sent by the browser, rebuilt from numbers and short strings only. */
export function cleanDigest(raw: unknown): LiveDigest {
  const r = obj(raw);
  const mk = obj(r.markets);
  const fl = obj(r.flights), sh = obj(r.ships), sa = obj(r.satellites), qu = obj(r.quakes), we = obj(r.weather), fi = obj(r.fires), co = obj(r.conflicts), cy = obj(r.cyber), ne = obj(r.news);
  const alt = typeof fl.avgAltitudeKm === 'number' && Number.isFinite(fl.avgAltitudeKm) ? Math.max(0, Math.min(30, fl.avgAltitudeKm)) : null;
  return {
    flights: { total: count(fl.total), commercial: count(fl.commercial), private: count(fl.private), jets: count(fl.jets), military: count(fl.military), airborne: count(fl.airborne), grounded: count(fl.grounded), avgAltitudeKm: alt, topAirlines: named(fl.topAirlines) },
    ships: { total: count(sh.total), byType: named(sh.byType), topDestinations: named(sh.topDestinations) },
    satellites: { total: count(sa.total), byMission: named(sa.byMission) },
    quakes: { total: count(qu.total), strong: count(qu.strong), india: count(qu.india), strongest: list(qu.strongest, quake) },
    weather: { total: count(we.total), severe: count(we.severe), byType: named(we.byType), worst: list(we.worst, hazard), india: count(we.india), indiaTop: list(we.indiaTop, hazard), disasters: count(we.disasters) },
    fires: { total: count(fi.total), intense: count(fi.intense) },
    conflicts: { total: count(co.total), fatalities: count(co.fatalities), topCountries: named(co.topCountries) },
    cyber: { total: count(cy.total), topCountries: named(cy.topCountries), topFamilies: named(cy.topFamilies) },
    news: { total: count(ne.total), headlines: (Array.isArray(ne.headlines) ? ne.headlines : []).map(h => voiceText(h, 200)).filter(Boolean).slice(0, 3) },
    markets: { quotes: list(mk.quotes, quote, MARKET_KEYS.length).filter((q): q is MarketQuote => q !== null), defence: finite(mk.defence, 100), alerts: count(mk.alerts) },
    kp: typeof r.kp === 'number' && Number.isFinite(r.kp) ? Math.max(0, Math.min(9, r.kp)) : null,
  };
}

export function cleanSection(v: unknown): Section {
  return (SECTIONS as readonly string[]).includes(v as string) ? v as Section : 'overall';
}

const FOCUS: Record<Section, string> = {
  overall: 'Give a complete, structured spoken intelligence overview, about 24 to 32 sentences, in this order: why SKANDA exists (finance is connected to world events) and who it helps; what is happening now in the air, at sea, in orbit, earthquakes, weather and natural hazards, fires, conflicts, cyber threats and space weather, with the key numbers; how these events link to markets, with India in focus; how the data is collected for free and structured; your analysis of what matters most; which places need extra care; practical precautions; honest limitations; and the note that market analysis is research, not investment advice.',
  about: 'Explain why SKANDA exists: finance is connected to world events, Arthamind needs a clear live view of the world, and SKANDA is that view, built only from free public data, with India in focus. 6 to 8 sentences.',
  help: 'Explain how SKANDA helps different people: analysts and investors, disaster teams and authorities, businesses and logistics, travellers and families, students, journalists and researchers. Give one concrete example each, using live numbers where they fit. 7 to 9 sentences.',
  tech: 'Explain in plain, non-technical words how SKANDA works (collect free public sources, clean them into one shape of where, when, what, show them as layers on one globe, refresh every few minutes) and what makes it different (everything on one screen for free, links world events to markets, India focus, voice in your language, open source). 8 to 10 sentences.',
  markets: 'Give a market and geopolitics research analysis with India in focus: the market prices given and their moves today, then how the live conflicts, shipping, weather, earthquakes, space weather and cyber threats connect to oil, the rupee, gold, food prices and supply chains. Never suggest buying or selling anything. End by saying this is research and analysis, not investment advice. 9 to 12 sentences.',
  flights: 'Brief on air traffic: totals, commercial, private and military, airborne and grounded, altitude and busiest airlines, and why it matters. 5 to 8 sentences.',
  ships: 'Brief on ships at sea: totals, vessel types, destinations, and why it matters for trade and safety. 5 to 7 sentences.',
  satellites: 'Brief on satellites in orbit: totals, mission groups, and what that tells us. 4 to 6 sentences.',
  quakes: 'Brief on earthquakes: totals, the strongest ones and where, what magnitude means for damage, and precautions near strong quakes. 5 to 8 sentences.',
  weather: 'Give a weather and natural-hazard analysis: active warnings, the severe ones and where, India alerts, GDACS disasters, and practical precautions. 6 to 9 sentences.',
  fires: 'Brief on active fires: counts, intensity, what they suggest, and air-quality precautions. 4 to 6 sentences.',
  conflicts: 'Brief on conflict events: counts, reported deaths, the most affected places, caveats about news-based data, and travel precautions. 5 to 7 sentences.',
  cyber: 'Brief on cyber threats: malware command servers, families, hosting countries (hosting is not attribution), and simple protective steps. 5 to 7 sentences.',
  space: 'Brief on space weather: the Kp index, what it means for GPS, radio and power grids, and any precautions. 3 to 5 sentences.',
  data: 'Explain where SKANDA\'s free data comes from and how it is put together (public sources, one service per source, a common shape of place, time, type and details, map layers, refresh), then its limitations. 6 to 9 sentences.',
};

export function voicePrompt(languageName: string, digest: LiveDigest, question: string, section: Section = 'overall'): { system: string; prompt: string } {
  const system = [
    'You are SKANDA Voice, the spoken analyst of SKANDA, a real-time open-source geospatial intelligence console engineered by Shreyash.',
    'Always open by saying that SKANDA stands for Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, and that it is part of Arthamind, the AI-powered financial intelligence platform from Artha Bench. Keep the name SKANDA and the full form in English.',
    'Do not invent any facts or figures about Arthamind or Artha Bench beyond that.',
    'Speak as a research desk giving analysis, not as a market tip. Never tell anyone to buy or sell. Whenever you mention markets, say it is research, not investment advice.',
    `Reply only in ${languageName}, in its usual script.`,
    'Your reply is spoken aloud by a text-to-speech voice, so write the way a calm, friendly analyst talks: short sentences, one idea each, natural spoken phrasing, a few signposts like "now", "next", "so". Never sound like you are reading a report.',
    'Plain text only: no markdown, no lists, no headings, no emojis, no symbols.',
    'Use only the live figures given. Do not invent events, places or numbers; if something is not in the data, say it is not available right now.',
    'Write numbers so they are easy to say.',
  ].join(' ');
  const ask = question
    ? `The listener asked: "${question}"\nAnswer that question from the live data, then say briefly how this could help them and any precaution that fits.`
    : FOCUS[section];
  return { system, prompt: `Live data on the console right now:\n${digestLines(digest)}\n\n${ask}` };
}
