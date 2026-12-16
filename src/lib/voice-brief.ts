/**
 * SKANDA Voice Insights: spoken analysis of what the console is showing now.
 *
 * SKANDA (Spatio-temporal Knowledge Aggregation Network for Detection and
 * Analysis) is part of Arthamind, Artha Bench's AI-powered financial
 * intelligence platform. Every insight opens by saying so.
 *
 * `digestLive` reads the live data the console already holds (nothing is
 * fetched here) into a digest: counts, the biggest events, key market prices
 * and the places that need care. `briefing` turns one topic (a feature, the
 * platform story, the market and geopolitics link, or the complete overview)
 * into spoken sentences, written to be said, not read: short, conversational,
 * one idea each, so the speaker can pause between them.
 *
 * English, Hindi and Marathi have the full scripts. The other built-in
 * languages get a short version. With the reader's own AI key the console
 * asks /api/ai/voice instead, which answers in any listed language.
 */

export interface VoiceLanguage {
  /** BCP 47 tag for speech recognition and synthesis. */
  code: string;
  /** Shown in the picker, in the language itself. */
  label: string;
  /** English name, for the AI prompt. */
  english: string;
  /** 'full': detailed built-in briefings; 'short': built-in summary; 'ai': needs the reader's AI key. */
  offline: 'full' | 'short' | 'ai';
}

export const VOICE_LANGUAGES: VoiceLanguage[] = [
  { code: 'en-IN', label: 'English (India)', english: 'English', offline: 'full' },
  { code: 'en-US', label: 'English (US)', english: 'English', offline: 'full' },
  { code: 'hi-IN', label: 'हिन्दी', english: 'Hindi', offline: 'full' },
  { code: 'mr-IN', label: 'मराठी', english: 'Marathi', offline: 'full' },
  { code: 'es-ES', label: 'Español', english: 'Spanish', offline: 'short' },
  { code: 'fr-FR', label: 'Français', english: 'French', offline: 'short' },
  { code: 'de-DE', label: 'Deutsch', english: 'German', offline: 'short' },
  { code: 'pt-BR', label: 'Português', english: 'Portuguese', offline: 'short' },
  { code: 'ru-RU', label: 'Русский', english: 'Russian', offline: 'short' },
  { code: 'ar-SA', label: 'العربية', english: 'Arabic', offline: 'short' },
  { code: 'zh-CN', label: '中文', english: 'Chinese (Mandarin)', offline: 'short' },
  { code: 'ja-JP', label: '日本語', english: 'Japanese', offline: 'short' },
  { code: 'bn-IN', label: 'বাংলা', english: 'Bengali', offline: 'ai' },
  { code: 'gu-IN', label: 'ગુજરાતી', english: 'Gujarati', offline: 'ai' },
  { code: 'ta-IN', label: 'தமிழ்', english: 'Tamil', offline: 'ai' },
  { code: 'te-IN', label: 'తెలుగు', english: 'Telugu', offline: 'ai' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', english: 'Kannada', offline: 'ai' },
  { code: 'it-IT', label: 'Italiano', english: 'Italian', offline: 'ai' },
  { code: 'ko-KR', label: '한국어', english: 'Korean', offline: 'ai' },
];

export function languageFor(code: string): VoiceLanguage {
  return VOICE_LANGUAGES.find(l => l.code === code) ?? VOICE_LANGUAGES[0];
}

/** What an insight button covers. */
export const SECTIONS = ['overall', 'about', 'help', 'tech', 'markets', 'flights', 'ships', 'satellites', 'quakes', 'weather', 'fires', 'conflicts', 'cyber', 'space', 'data'] as const;
export type Section = typeof SECTIONS[number];
/** Topics with their own live feed and a "what, who, problem, source" profile. */
export const FEATURES = ['markets', 'flights', 'ships', 'satellites', 'quakes', 'weather', 'fires', 'conflicts', 'cyber', 'space'] as const;
export type Feature = typeof FEATURES[number];

/** Market prices the insights speak about, keyed by the markets feed's display names. */
export const MARKET_KEYS = [
  { key: 'nifty', name: 'Nifty 50', unit: 'points' },
  { key: 'sensex', name: 'Sensex', unit: 'points' },
  { key: 'usdinr', name: 'USD/INR', unit: 'inr' },
  { key: 'brent', name: 'Brent Crude', unit: 'usd' },
  { key: 'gas', name: 'Natural Gas', unit: 'usd' },
  { key: 'gold', name: 'Gold', unit: 'usd' },
  { key: 'vix', name: 'VIX', unit: 'level' },
  { key: 'dxy', name: 'Dollar Index', unit: 'level' },
  { key: 'sp500', name: 'S&P 500', unit: 'none' },
] as const;
export type MarketKey = typeof MARKET_KEYS[number]['key'];
type Unit = typeof MARKET_KEYS[number]['unit'];
const DEFENCE = ['RTX', 'LMT', 'NOC', 'GD', 'LHX'];
export interface MarketQuote { key: MarketKey; price: number | null; change: number | null }

export interface Named { name: string; count: number }
export interface Quake { magnitude: number; place: string }
export interface Hazard { title: string; area: string; type: string; severity: string }

export interface LiveDigest {
  flights: { total: number; commercial: number; private: number; jets: number; military: number; airborne: number; grounded: number; avgAltitudeKm: number | null; topAirlines: Named[] };
  ships: { total: number; byType: Named[]; topDestinations: Named[] };
  satellites: { total: number; byMission: Named[] };
  quakes: { total: number; strong: number; india: number; strongest: Quake[] };
  weather: { total: number; severe: number; byType: Named[]; worst: Hazard[]; india: number; indiaTop: Hazard[]; disasters: number };
  fires: { total: number; intense: number };
  conflicts: { total: number; fatalities: number; topCountries: Named[] };
  cyber: { total: number; topCountries: Named[]; topFamilies: Named[] };
  news: { total: number; headlines: string[] };
  markets: { quotes: MarketQuote[]; defence: number | null; alerts: number };
  kp: number | null;
}

type Row = Record<string, unknown>;
const rows = (v: unknown): Row[] => (Array.isArray(v) ? (v.filter(x => x && typeof x === 'object') as Row[]) : []);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

function top(items: string[], n = 3): Named[] {
  const m = new Map<string, number>();
  for (const s of items) if (s) m.set(s, (m.get(s) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));
}

const SEVERITY_RANK: Record<string, number> = { extreme: 4, severe: 3, high: 3, red: 3, moderate: 2, medium: 2, orange: 2, minor: 1, low: 1, green: 1 };
const rank = (s: string) => SEVERITY_RANK[s.toLowerCase()] ?? 0;

/** What the console holds now, digested. Unknown or missing feeds count as zero. */
export function digestLive(data: Record<string, unknown> | null | undefined, spaceWeather?: { kp_index?: unknown } | null): LiveDigest {
  const d = data ?? {};
  const commercial = rows(d.commercial_flights), priv = rows(d.private_flights), jets = rows(d.private_jets), mil = rows(d.military_flights);
  const flights = [...commercial, ...priv, ...jets, ...mil];
  const grounded = flights.filter(f => f.grounded === true).length;
  const alts = flights.filter(f => f.grounded !== true).map(f => num(f.alt)).filter((a): a is number => a !== null && a > 0);

  const ships = rows(d.maritime_ships);
  const sats = rows(d.satellites);

  const quakeRows = [...rows(d.earthquakes), ...rows(d.india_quakes)];
  const quakes: Quake[] = quakeRows
    .map(q => ({ magnitude: num(q.magnitude) ?? num(q.mag) ?? NaN, place: str(q.place) || str(q.location) }))
    .filter(q => Number.isFinite(q.magnitude))
    .sort((a, b) => b.magnitude - a.magnitude);

  const weather = rows(d.weather_events);
  const hazard = (w: Row): Hazard => ({ title: str(w.title) || str(w.name) || str(w.headline), area: str(w.area) || str(w.country), type: str(w.type) || str(w.event), severity: str(w.severity) });
  const worst = weather.map(hazard).filter(h => rank(h.severity) >= 2).sort((a, b) => rank(b.severity) - rank(a.severity)).slice(0, 3);
  const india = rows(d.india_alerts).map(hazard).sort((a, b) => rank(b.severity) - rank(a.severity));

  const fires = rows(d.fires);
  const conflicts = rows(d.conflict_events);
  const cyber = rows(d.cyber_attacks);
  const news = rows(d.news);

  const mk = d.markets && typeof d.markets === 'object' ? d.markets as Record<string, unknown> : {};
  const allQuotes = Object.values(mk).filter(g => g && typeof g === 'object' && !Array.isArray(g)).flatMap(g => Object.values(g as Record<string, unknown>)).filter(q => q && typeof q === 'object') as Row[];
  const byName = new Map(allQuotes.map(q => [str(q.name), q]));
  const quotes: MarketQuote[] = MARKET_KEYS.flatMap(k => {
    const q = byName.get(k.name);
    if (!q) return [];
    const price = num(q.price), change = num(q.change_percent);
    return price === null && change === null ? [] : [{ key: k.key, price, change }];
  });
  const defMoves = DEFENCE.map(n => num(byName.get(n)?.change_percent)).filter((x): x is number => x !== null);

  return {
    flights: {
      total: flights.length, commercial: commercial.length, private: priv.length, jets: jets.length, military: mil.length,
      airborne: flights.length - grounded, grounded,
      avgAltitudeKm: alts.length ? Math.round(alts.reduce((s, a) => s + a, 0) / alts.length / 100) / 10 : null,
      topAirlines: top(commercial.map(f => str(f.airline_code))),
    },
    ships: { total: ships.length, byType: top(ships.map(s => str(s.category) || str(s.type))), topDestinations: top(ships.map(s => str(s.destination).toUpperCase()).filter(x => x.length > 2)) },
    satellites: { total: sats.length, byMission: top(sats.map(s => str(s.mission) || str(s.category))) },
    quakes: { total: quakes.length, strong: quakes.filter(q => q.magnitude >= 5).length, india: rows(d.india_quakes).length, strongest: quakes.slice(0, 3) },
    weather: {
      total: weather.length, severe: weather.filter(w => rank(str(w.severity)) >= 3).length,
      byType: top(weather.map(w => str(w.type))), worst,
      india: india.length, indiaTop: india.slice(0, 3), disasters: rows(d.gdelt).length,
    },
    fires: { total: fires.length, intense: fires.filter(f => (num(f.frp) ?? 0) >= 50 || str(f.confidence).toLowerCase() === 'h' || str(f.confidence).toLowerCase() === 'high').length },
    conflicts: {
      total: conflicts.length,
      fatalities: conflicts.reduce((s, c) => s + (num(c.fatalities) ?? 0), 0),
      topCountries: top(conflicts.map(c => str(c.country))),
    },
    cyber: { total: cyber.length, topCountries: top(cyber.map(c => str(c.country))), topFamilies: top(cyber.map(c => str(c.malware))) },
    news: { total: news.length, headlines: news.map(n => str(n.title)).filter(Boolean).slice(0, 3) },
    markets: {
      quotes,
      defence: defMoves.length ? Math.round(defMoves.reduce((s, x) => s + x, 0) / defMoves.length * 10) / 10 : null,
      alerts: Array.isArray(mk.scm_alerts) ? mk.scm_alerts.length : 0,
    },
    kp: num(spaceWeather?.kp_index),
  };
}

/* ─────────────────────────── Detailed briefings (en, hi, mr) ─────────────────────────── */

type F = (n: number) => string;
interface Profile { what: string; who: string; problem: string; source: string }
type LineFor = (keys: MarketKey[]) => string[];
interface Detailed {
  /** SKANDA's full form and its place in Arthamind: every insight opens with it. */
  identity: string[];
  overallIntro: string;
  topicIntro: (title: string) => string;
  closing: string;
  about: string[];
  help: string[];
  tech: string[];
  data: string[];
  limitations: string[];
  disclaimer: string[];
  freeNote: string;
  profiles: Record<Feature, Profile>;
  marketName: Record<MarketKey, string>;
  marketLine: (name: string, price: string | null, unit: Unit, change: number | null) => string;
  markets: (m: LiveDigest['markets'], d: LiveDigest, f: F, line: LineFor) => string[];
  sectionTitle: Record<Exclude<Section, 'overall'>, string>;
  overallLabel: string;
  none: (what: string) => string;
  list: (items: string[]) => string;
  flights: (d: LiveDigest['flights'], f: F) => string[];
  ships: (d: LiveDigest['ships'], f: F) => string[];
  satellites: (d: LiveDigest['satellites'], f: F) => string[];
  quakes: (d: LiveDigest['quakes'], f: F) => string[];
  weather: (d: LiveDigest['weather'], f: F) => string[];
  fires: (d: LiveDigest['fires'], f: F) => string[];
  conflicts: (d: LiveDigest['conflicts'], f: F) => string[];
  cyber: (d: LiveDigest['cyber'], f: F) => string[];
  space: (kp: number | null) => string[];
  analysis: (d: LiveDigest, f: F) => string[];
  precautions: (d: LiveDigest) => string[];
  watch: (places: string[]) => string[];
  term: (s: string) => string;
}

const joinEn = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const joinHi = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} और ${a[a.length - 1]}`);
const joinMr = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} आणि ${a[a.length - 1]}`);

const kpLevel = (kp: number) => (kp >= 7 ? 3 : kp >= 5 ? 2 : kp >= 4 ? 1 : 0);

const EN: Detailed = {
  identity: [
    'This is SKANDA. The name stands for Spatio-temporal Knowledge Aggregation Network for Detection and Analysis.',
    'SKANDA is part of Arthamind, the AI-powered financial intelligence platform from Artha Bench.',
  ],
  overallIntro: 'Here is your complete intelligence overview, built from live data, from the research desk of Arthamind.',
  topicIntro: t => `This insight covers ${t.charAt(0).toLowerCase()}${t.slice(1)}.`,
  closing: 'That is the picture right now. Tap any topic to go deeper, any time.',
  about: [
    'First, why SKANDA exists.',
    'In finance, almost everything is connected to world events. A war, a storm, a blocked shipping lane or a solar storm can move oil, currencies and shares within hours.',
    'Arthamind is built to understand money, so it needs a clear view of the world. SKANDA is that view.',
    'It is a live map of the planet, built only from open, public and free data.',
    'It brings flights, ships, satellites, earthquakes, weather warnings, fires, conflicts, cyber threats and markets onto one globe.',
    'So instead of opening ten different websites, you see everything together, in one place, as it happens.',
    'And it is made with India in mind: it reads India\'s own alert and earthquake services, follows Indian ports, and speaks Hindi and Marathi as well as English.',
  ],
  help: [
    'Now, how SKANDA helps people.',
    'For analysts and investors, it shows the world events behind market moves, like conflicts near oil routes or storms over major ports.',
    'For disaster teams and local authorities, it shows an earthquake or a cyclone together with the roads, ports and flights around it, so help can be planned faster.',
    'For businesses and logistics teams, it shows ship and flight traffic, storms and risky regions before goods are moved.',
    'For travellers and families, it is a quick check on weather warnings, earthquakes and unrest before a journey.',
    'For students, journalists and researchers, it is a free, open way to study how events connect, with data anyone can check.',
    'And because everything is free and open source, anyone can use it, learn from it, or improve it.',
  ],
  tech: [
    'Now, how SKANDA works, and what makes it different.',
    'Think of it in three steps: collect, clean and show.',
    'First, collect. SKANDA listens to many free public sources at the same time, such as flight trackers, ship radio signals, NASA satellites and India\'s alert services.',
    'Second, clean. Every source speaks its own language, so SKANDA turns each one into the same simple shape: where, when, what, and a few key details.',
    'Third, show. Those clean records become layers on one 3D globe, which you can switch on or off and explore.',
    'The data refreshes on its own every few minutes, so the picture stays current without you doing anything.',
    'What makes it different? Most tools cover one topic, or charge a fee. SKANDA puts all of them on one screen, for free.',
    'It links world events to markets, which is the core idea behind Arthamind.',
    'It has a real focus on India, and it can explain everything by voice, in your own language, at your own speed.',
    'And it is open source, so its working is transparent, not a black box.',
  ],
  data: [
    'Now, where the data comes from, and how it is put together.',
    'Every feed comes from a free, public source, like flight trackers, AIS ship receivers, the U.S. Geological Survey, NASA fire satellites, GDACS and India\'s own alert services.',
    'Each source has its own small service in SKANDA that cleans the data into one common shape: a place, a time, a type and a few details.',
    'Those shapes become map layers, and you can switch each layer on or off from the left side.',
    'Anything curated, delayed or approximate is marked that way on screen.',
  ],
  disclaimer: [
    'One important note. Everything in this market insight is research and analysis, not investment advice.',
    'Please do not buy or sell anything because of it. For decisions about money, speak to a registered financial adviser.',
  ],
  freeNote: 'All of this data is free and public, and SKANDA does not charge anything to see it.',
  profiles: {
    flights: { what: 'The flights layer shows aircraft in the sky, live: passenger flights, private jets and military planes.', who: 'It helps travellers, airlines, logistics teams, journalists and security analysts.', problem: 'The problem it solves: air traffic is spread across many trackers, so it is hard to see what is flying where, right now.', source: 'The data comes from OpenSky Network and community ADS-B receivers, which pick up the radio signals planes send out.' },
    ships: { what: 'The ships layer shows vessels at sea, with their type, speed and where they say they are going.', who: 'It helps traders, shipping and logistics companies, port authorities and coastal security.', problem: 'The problem it solves: most of world trade moves by sea, but ship traffic is usually hidden behind paid services.', source: 'The data comes from AIS, the radio system ships use to announce their position, picked up by free volunteer receivers.' },
    satellites: { what: 'The satellites layer shows satellites in orbit, and which ones are passing over any place.', who: 'It helps students, researchers, space enthusiasts and defence analysts.', problem: 'The problem it solves: orbit data is public, but it is just numbers. SKANDA turns it into a picture.', source: 'Positions are worked out from free orbit data published by CelesTrak and SatNOGS.' },
    quakes: { what: 'The earthquakes layer shows recent earthquakes, how strong they were, and where.', who: 'It helps disaster teams, local authorities, insurers, families and researchers.', problem: 'The problem it solves: in the first hours after a quake, people need to know quickly how big it was and what lies nearby.', source: 'The data comes from the U.S. Geological Survey and India\'s National Center for Seismology, both free.' },
    weather: { what: 'The weather and disasters layer shows active warnings for storms, cyclones, floods, heat and other hazards.', who: 'It helps disaster managers, farmers, travellers, ports and businesses with supply chains.', problem: 'The problem it solves: warnings come from many agencies, in many formats. SKANDA brings them onto one map.', source: 'The data comes from GDACS, NASA\'s EONET, the U.S. weather service, and India\'s national alert system, SACHET.' },
    fires: { what: 'The fires layer shows active fires spotted from space, and how hot they are burning.', who: 'It helps forest departments, farmers, health officials and environmental researchers.', problem: 'The problem it solves: large fires and crop burning affect air quality far away, and they are hard to track from the ground.', source: 'The data comes from NASA\'s FIRMS fire satellites, which are free to use.' },
    conflicts: { what: 'The conflicts layer shows reported conflict events, with places and reported deaths.', who: 'It helps analysts, journalists, humanitarian groups, businesses and travellers.', problem: 'The problem it solves: conflict news is scattered, and it is hard to see where tension is rising.', source: 'The data comes from GDELT, a free global database built from news reports.' },
    cyber: { what: 'The cyber layer shows active servers that control malware, and where they are hosted.', who: 'It helps security teams, banks, companies and researchers.', problem: 'The problem it solves: cyber threats are invisible. SKANDA puts them on a map so their spread is easy to see.', source: 'The data comes from abuse.ch Feodo Tracker, a free threat-intelligence feed.' },
    space: { what: 'The space weather view shows activity from the Sun that reaches Earth.', who: 'It helps airlines, shipping, telecom companies, power-grid operators and GPS users.', problem: 'The problem it solves: solar storms are invisible, but they can disturb GPS, radio and power grids.', source: 'The data comes from the U.S. Space Weather Prediction Center, which is free.' },
    markets: { what: 'The markets view shows key prices: India\'s indices and rupee, oil, gas, gold, global indices, currencies and defence shares.', who: 'It helps students of finance, analysts and researchers who want to see how world events and prices move together.', problem: 'The problem it solves: market screens show prices, but not the world events behind them. SKANDA shows both side by side.', source: 'Prices come from free public market data, refreshed every few minutes, and they may be delayed.' },
  },
  marketName: { nifty: 'The Nifty 50', sensex: 'The Sensex', usdinr: 'The US dollar', brent: 'Brent crude oil', gas: 'Natural gas', gold: 'Gold', vix: 'The VIX fear index', dxy: 'The US dollar index', sp500: 'The S and P 500' },
  marketLine: (name, price, unit, change) => {
    const p = price === null ? '' : unit === 'points' ? ` is at ${price} points` : unit === 'inr' ? ` is at ${price} rupees` : unit === 'usd' ? ` is at ${price} dollars` : ` is at ${price}`;
    const c = change === null ? '' : Math.abs(change) < 0.05 ? 'flat today' : `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)} percent today`;
    return `${name}${p}${p && c ? ', ' : c ? ' is ' : ''}${c}.`;
  },
  markets: (m, d, f, line) => [
    'Now, markets and geopolitics.',
    'In finance, almost everything connects to world events. A conflict near an oil route, a cyclone over a port, or a solar storm over a satellite network can all move prices.',
    'SKANDA puts those events next to the market numbers, so you can study the connection yourself.',
    ...(m.quotes.length ? [] : ['Market prices have not loaded on the console yet. Open the markets panel, and try again in a minute.']),
    ...line(['nifty', 'sensex', 'usdinr']),
    ...line(['brent', 'gas']),
    ...(m.quotes.some(q => q.key === 'brent' || q.key === 'usdinr') ? ['India buys most of its crude oil from abroad, so oil prices and the rupee matter for fuel prices and inflation at home.'] : []),
    ...line(['gold', 'vix', 'dxy']),
    ...(m.quotes.some(q => q.key === 'gold' || q.key === 'vix') ? ['Gold and the VIX often rise when uncertainty grows, so they work like a mood meter for the world.'] : []),
    ...(m.defence !== null ? [`US defence shares moved ${m.defence >= 0 ? 'up' : 'down'} ${Math.abs(m.defence).toFixed(1)} percent on average today.`] : []),
    ...(d.conflicts.total ? [`With ${f(d.conflicts.total)} conflict events on the map${d.conflicts.topCountries.length ? `, mostly in ${joinEn(d.conflicts.topCountries.map(c => c.name))}` : ''}, analysts usually watch oil, gold and defence shares most closely.`] : []),
    ...(d.ships.total ? ['Shipping lanes matter too. Routes like the Strait of Hormuz, the Red Sea and the Strait of Malacca carry a large share of world trade and of India\'s energy imports. Trouble there can raise freight costs and delay cargo.'] : []),
    ...(d.weather.severe || d.weather.india ? ['Severe weather can close ports, damage crops and push up food prices, so warnings near India\'s coasts and farm belts are worth watching.'] : []),
    ...(d.quakes.strong ? ['Strong earthquakes near industrial areas can disrupt factories and supply chains for a while.'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['The geomagnetic storm can disturb GPS, satellites and power grids, which matters for airlines, shipping and telecom.'] : []),
    ...(d.cyber.total ? ['Cyber threats are a risk for banks, payment systems and exchanges, so they are part of financial risk too.'] : []),
    ...(m.alerts ? [`The supply-chain monitor has ${f(m.alerts)} alerts right now.`] : []),
  ],
  limitations: [
    'A few honest limitations.',
    'Some feeds are delayed by a few minutes, and ship coverage depends on volunteer receivers, so the open ocean and parts of India have gaps.',
    'Conflict events come partly from news reports, so a few may be unconfirmed or counted twice.',
    'Satellite positions are calculated from orbit data, not seen directly.',
    'So please use SKANDA for awareness and research, and always confirm with official sources before any safety decision.',
  ],
  sectionTitle: { about: 'Why SKANDA exists', help: 'How it helps people', tech: 'How it works and why it is different', markets: 'Markets and geopolitics', flights: 'Flights', ships: 'Ships', satellites: 'Satellites', quakes: 'Earthquakes', weather: 'Weather and disasters', fires: 'Fires', conflicts: 'Conflicts', cyber: 'Cyber threats', space: 'Space weather', data: 'Free data sources' },
  overallLabel: 'Complete overview',
  none: w => `Right now there is no live ${w} data on the console. The layer may be switched off, or the source may be slow. Try again in a minute.`,
  list: joinEn,
  flights: (d, f) => d.total ? [
    'Let\'s start with the skies.',
    `SKANDA is tracking ${f(d.total)} aircraft at the moment.`,
    `About ${f(d.commercial)} are commercial flights, ${f(d.private + d.jets)} are private planes and business jets, and ${f(d.military)} are military.`,
    `${f(d.airborne)} are in the air${d.grounded ? `, and ${f(d.grounded)} are on the ground` : ''}.`,
    ...(d.avgAltitudeKm ? [`The average cruising height is around ${d.avgAltitudeKm} kilometres.`] : []),
    ...(d.topAirlines.length ? [`The busiest airline codes right now are ${joinEn(d.topAirlines.map(a => a.name))}.`] : []),
    ...(d.military ? ['Military aircraft are shown separately in red, so unusual activity stands out quickly.'] : []),
  ] : [EN.none('flight')],
  ships: (d, f) => d.total ? [
    'Now, the seas.',
    `SKANDA can see ${f(d.total)} vessels on AIS right now.`,
    ...(d.byType.length ? [`Most of them are ${joinEn(d.byType.map(t => `${EN.term(t.name)}, ${f(t.count)}`))}.`] : []),
    ...(d.topDestinations.length ? [`Popular destinations being reported are ${joinEn(d.topDestinations.map(t => t.name))}.`] : []),
    'This helps you follow trade routes, port traffic and any ship that suddenly stops or turns.',
  ] : [EN.none('ship')],
  satellites: (d, f) => d.total ? [
    'Above us, in orbit.',
    `SKANDA is following ${f(d.total)} satellites.`,
    ...(d.byMission.length ? [`The largest groups are ${joinEn(d.byMission.map(m => `${m.name}, ${f(m.count)}`))}.`] : []),
    'Their positions are worked out from published orbit data, so you can see what is passing over any place.',
  ] : [EN.none('satellite')],
  quakes: (d, f) => d.total ? [
    'Now, earthquakes.',
    `There have been ${f(d.total)} recent earthquakes on the map${d.india ? `, including ${f(d.india)} reported by India's National Center for Seismology` : ''}.`,
    ...(d.strongest[0] ? [`The strongest is magnitude ${d.strongest[0].magnitude.toFixed(1)}${d.strongest[0].place ? `, near ${d.strongest[0].place}` : ''}.`] : []),
    ...(d.strongest.length > 1 ? [`Others to note are ${joinEn(d.strongest.slice(1).map(q => `magnitude ${q.magnitude.toFixed(1)}${q.place ? ` near ${q.place}` : ''}`))}.`] : []),
    d.strong ? `${f(d.strong)} of them are magnitude five or more, which can be felt widely and may cause damage close by.` : 'None of them is magnitude five or more, so serious damage is unlikely.',
  ] : [EN.none('earthquake')],
  weather: (d, f) => (d.total || d.india || d.disasters) ? [
    'Let\'s look at the weather and natural hazards.',
    ...(d.total ? [`There are ${f(d.total)} weather and hazard warnings active${d.severe ? `, and ${f(d.severe)} of them are severe` : ''}.`] : []),
    ...(d.byType.length ? [`Most are about ${joinEn(d.byType.map(t => EN.term(t.name)))}.`] : []),
    ...d.worst.map(h => `A ${h.severity.toLowerCase() || 'notable'} alert: ${h.title}${h.area && !h.title.includes(h.area) ? `, in ${h.area}` : ''}.`),
    ...(d.india ? [`For India, the national alert system has ${f(d.india)} active warnings.`] : []),
    ...d.indiaTop.slice(0, 2).map(h => `In ${h.area || 'India'}: ${h.title || EN.term(h.type)}.`),
    ...(d.disasters ? [`The global disaster system GDACS is also tracking ${f(d.disasters)} events like floods, cyclones and volcanoes.`] : []),
  ] : [EN.none('weather')],
  fires: (d, f) => d.total ? [
    'Fires next.',
    `NASA satellites have detected ${f(d.total)} active fire spots${d.intense ? `, and ${f(d.intense)} of them are burning hot` : ''}.`,
    'Large clusters can mean wildfires or crop burning, and they also affect air quality downwind.',
  ] : [EN.none('fire')],
  conflicts: (d, f) => d.total ? [
    'Now, conflicts.',
    `${f(d.total)} conflict events are on the map${d.fatalities ? `, with about ${f(d.fatalities)} reported deaths` : ''}.`,
    ...(d.topCountries.length ? [`The most affected places are ${joinEn(d.topCountries.map(c => c.name))}.`] : []),
    'These come from conflict databases and news reports, so treat single events with some care.',
  ] : [EN.none('conflict')],
  cyber: (d, f) => d.total ? [
    'And the cyber side.',
    `SKANDA lists ${f(d.total)} active command servers used by malware.`,
    ...(d.topFamilies.length ? [`The most common families are ${joinEn(d.topFamilies.map(c => c.name))}.`] : []),
    ...(d.topCountries.length ? [`Most are hosted in ${joinEn(d.topCountries.map(c => c.name))}. That is where the server sits, not who is behind it.`] : []),
  ] : [EN.none('cyber threat')],
  space: kp => kp === null ? ['There is no space weather reading at the moment.'] : [
    'A quick look at space weather.',
    `The geomagnetic index, called K p, is ${kp}.`,
    ['That is quiet, so GPS and radio should work normally.', 'That is unsettled. Long-distance radio may be a little noisy.', 'That is a geomagnetic storm. GPS accuracy and high-frequency radio can be affected, and auroras may be visible far from the poles.', 'That is a strong storm. Expect GPS errors, radio blackouts and possible power-grid stress.'][kpLevel(kp)],
  ],
  analysis: (d, f) => [
    'Here is what the numbers suggest.',
    d.quakes.strong || d.weather.severe ? 'Natural hazards are the main concern right now, so watch the earthquake and weather layers first.' : 'Natural hazards look fairly calm at the moment.',
    ...(d.flights.total && d.ships.total ? [`Air and sea traffic look active, with ${f(d.flights.total)} aircraft and ${f(d.ships.total)} ships moving.`] : []),
    ...(d.conflicts.total ? [`Conflict activity is concentrated in ${joinEn(d.conflicts.topCountries.map(c => c.name)) || 'a few regions'}.`] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['Space weather is stormy, which can quietly affect navigation and communications.'] : []),
  ],
  precautions: d => [
    'Some precautions.',
    ...(d.quakes.strong ? ['Near strong earthquakes, expect aftershocks for several days. Stay away from damaged buildings and follow local instructions.'] : []),
    ...(d.weather.severe || d.weather.india ? ['In areas under severe weather warnings, follow the India Meteorological Department or your local authority, avoid travel in heavy rain or storms, and keep your phone charged.'] : []),
    ...(d.fires.intense ? ['Near large fires, keep windows closed and limit time outdoors if the air is smoky.'] : []),
    ...(d.conflicts.total ? ['Check your government\'s travel advice before going to any conflict area.'] : []),
    ...(d.cyber.total ? ['On the cyber side, keep your devices updated and do not open unexpected links or attachments.'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['During the geomagnetic storm, do not rely on GPS alone for navigation.'] : []),
    'And in any emergency, call your local emergency number, which is 112 in India.',
  ],
  watch: p => p.length ? [`Places that need extra care right now are ${joinEn(p)}.`] : ['No single place stands out as high risk right now.'],
  term: s => s.toLowerCase(),
};

const HI_TERMS: Record<string, string> = {
  cargo: 'मालवाहक जहाज़', tanker: 'टैंकर', passenger: 'यात्री जहाज़', fishing: 'मछली पकड़ने वाली नावें', tug: 'टग बोट', military: 'नौसेना के जहाज़', pleasure: 'निजी नावें', highspeed: 'तेज़ नावें', special: 'विशेष जहाज़', other: 'अन्य जहाज़',
  'tropical cyclone': 'चक्रवात', cyclone: 'चक्रवात', flood: 'बाढ़', earthquake: 'भूकंप', volcano: 'ज्वालामुखी', drought: 'सूखा', wildfire: 'जंगल की आग', storm: 'तूफ़ान', thunderstorm: 'आंधी-तूफ़ान', 'heavy rain': 'भारी बारिश', heatwave: 'लू', 'heat wave': 'लू', 'cold wave': 'शीतलहर', lightning: 'बिजली गिरना', landslide: 'भूस्खलन', tsunami: 'सुनामी',
  low: 'हल्की', medium: 'मध्यम', moderate: 'मध्यम', high: 'गंभीर', severe: 'गंभीर', extreme: 'अत्यंत गंभीर', minor: 'हल्की',
};
const MR_TERMS: Record<string, string> = {
  cargo: 'मालवाहू जहाजे', tanker: 'टँकर', passenger: 'प्रवासी जहाजे', fishing: 'मासेमारी बोटी', tug: 'टग बोटी', military: 'नौदलाची जहाजे', pleasure: 'खाजगी बोटी', highspeed: 'वेगवान बोटी', special: 'विशेष जहाजे', other: 'इतर जहाजे',
  'tropical cyclone': 'चक्रीवादळ', cyclone: 'चक्रीवादळ', flood: 'पूर', earthquake: 'भूकंप', volcano: 'ज्वालामुखी', drought: 'दुष्काळ', wildfire: 'वणवा', storm: 'वादळ', thunderstorm: 'वादळी पाऊस', 'heavy rain': 'मुसळधार पाऊस', heatwave: 'उष्णतेची लाट', 'heat wave': 'उष्णतेची लाट', 'cold wave': 'थंडीची लाट', lightning: 'वीज कोसळणे', landslide: 'भूस्खलन', tsunami: 'त्सुनामी',
  low: 'सौम्य', medium: 'मध्यम', moderate: 'मध्यम', high: 'गंभीर', severe: 'गंभीर', extreme: 'अतिगंभीर', minor: 'सौम्य',
};

const HI: Detailed = {
  identity: [
    'नमस्ते, मैं स्कंद हूँ। स्कंद का पूरा नाम है, स्पैशियो-टेम्पोरल नॉलेज एग्रीगेशन नेटवर्क फ़ॉर डिटेक्शन एंड एनालिसिस।',
    'स्कंद, अर्थमाइंड का हिस्सा है, जो अर्थ बेंच का AI आधारित वित्तीय इंटेलिजेंस प्लेटफ़ॉर्म है।',
  ],
  overallIntro: 'यह रहा आपका संपूर्ण इंटेलिजेंस विश्लेषण, लाइव डेटा पर आधारित, अर्थमाइंड के रिसर्च डेस्क से।',
  topicIntro: t => `अब बात करते हैं, ${t}।`,
  closing: 'तो अभी की तस्वीर यह है। किसी भी विषय को और गहराई से जानने के लिए, कभी भी उसका बटन दबाइए।',
  about: [
    'सबसे पहले, स्कंद क्यों बना।',
    'वित्त की दुनिया में लगभग हर चीज़ दुनिया की घटनाओं से जुड़ी होती है। एक युद्ध, एक तूफ़ान, बंद समुद्री रास्ता या सौर तूफ़ान, कुछ ही घंटों में तेल, मुद्रा और शेयरों को हिला सकता है।',
    'अर्थमाइंड पैसे की दुनिया को समझने के लिए बना है, इसलिए उसे दुनिया की साफ़ तस्वीर चाहिए। स्कंद वही तस्वीर है।',
    'यह पूरी पृथ्वी का एक लाइव नक़्शा है, जो सिर्फ़ खुले, सार्वजनिक और मुफ़्त डेटा से बना है।',
    'उड़ानें, जहाज़, उपग्रह, भूकंप, मौसम की चेतावनियाँ, आग, संघर्ष, साइबर ख़तरे और बाज़ार, सब कुछ एक ही ग्लोब पर दिखता है।',
    'यानी दस अलग-अलग वेबसाइटें खोलने की ज़रूरत नहीं, सब कुछ एक जगह, उसी समय दिखता है।',
    'और यह भारत को ध्यान में रखकर बना है: यह भारत की अपनी चेतावनी और भूकंप सेवाएँ पढ़ता है, भारतीय बंदरगाहों पर नज़र रखता है, और अंग्रेज़ी के साथ हिंदी और मराठी में भी बोलता है।',
  ],
  help: [
    'अब, स्कंद लोगों की मदद कैसे करता है।',
    'विश्लेषकों और निवेशकों के लिए, यह बाज़ार की हलचल के पीछे की घटनाएँ दिखाता है, जैसे तेल के रास्तों के पास संघर्ष या बड़े बंदरगाहों पर तूफ़ान।',
    'आपदा टीमों और स्थानीय प्रशासन के लिए, यह भूकंप या चक्रवात के साथ आसपास की सड़कें, बंदरगाह और उड़ानें भी दिखाता है, ताकि मदद जल्दी पहुँचाई जा सके।',
    'कारोबार और लॉजिस्टिक्स टीमों के लिए, यह माल भेजने से पहले जहाज़ों और उड़ानों की हलचल, तूफ़ान और जोखिम वाले इलाक़े दिखाता है।',
    'यात्रियों और परिवारों के लिए, यह सफ़र से पहले मौसम, भूकंप और अशांति की जल्दी जाँच है।',
    'छात्रों, पत्रकारों और शोधकर्ताओं के लिए, यह घटनाओं के आपसी संबंध समझने का मुफ़्त और खुला तरीक़ा है, ऐसे डेटा से जिसे कोई भी जाँच सकता है।',
    'और क्योंकि सब कुछ मुफ़्त और ओपन सोर्स है, कोई भी इसे इस्तेमाल कर सकता है, इससे सीख सकता है, या इसे बेहतर बना सकता है।',
  ],
  tech: [
    'अब, स्कंद काम कैसे करता है, और यह अलग क्यों है।',
    'इसे तीन क़दमों में समझिए: इकट्ठा करना, साफ़ करना, और दिखाना।',
    'पहला, इकट्ठा करना। स्कंद एक साथ कई मुफ़्त सार्वजनिक स्रोतों को सुनता है, जैसे फ़्लाइट ट्रैकर, जहाज़ों के रेडियो सिग्नल, नासा के उपग्रह और भारत की चेतावनी सेवाएँ।',
    'दूसरा, साफ़ करना। हर स्रोत की अपनी भाषा होती है, इसलिए स्कंद हर जानकारी को एक ही आसान रूप में बदलता है: कहाँ, कब, क्या, और कुछ ज़रूरी बातें।',
    'तीसरा, दिखाना। यह साफ़ जानकारी एक 3D ग्लोब पर परतों के रूप में दिखती है, जिन्हें आप चालू या बंद करके देख सकते हैं।',
    'डेटा हर कुछ मिनट में अपने-आप ताज़ा होता है, ताकि तस्वीर हमेशा ताज़ा रहे।',
    'यह अलग क्यों है? ज़्यादातर टूल एक ही विषय दिखाते हैं, या पैसे लेते हैं। स्कंद सब कुछ एक ही स्क्रीन पर, मुफ़्त में दिखाता है।',
    'यह दुनिया की घटनाओं को बाज़ार से जोड़ता है, और यही अर्थमाइंड का मूल विचार है।',
    'इसका भारत पर ख़ास ध्यान है, और यह सब कुछ आवाज़ में, आपकी भाषा में, आपकी पसंद की रफ़्तार से समझा सकता है।',
    'और यह ओपन सोर्स है, इसलिए इसका काम पारदर्शी है, कोई बंद डिब्बा नहीं।',
  ],
  data: [
    'अब, डेटा कहाँ से आता है, और कैसे जुड़ता है।',
    'हर फ़ीड एक मुफ़्त सार्वजनिक स्रोत से आती है, जैसे फ़्लाइट ट्रैकर, जहाज़ों के AIS रिसीवर, अमेरिकी भूवैज्ञानिक सर्वेक्षण, नासा के फ़ायर उपग्रह, GDACS और भारत की अपनी चेतावनी सेवाएँ।',
    'स्कंद में हर स्रोत की अपनी छोटी सेवा है, जो डेटा को साफ़ करके एक ही रूप में लाती है: जगह, समय, प्रकार और कुछ ज़रूरी बातें।',
    'यही रूप नक़्शे की परतें बनते हैं, जिन्हें आप बाईं तरफ़ से चालू या बंद कर सकते हैं।',
    'जो जानकारी देर से आती है या अनुमानित है, उस पर स्क्रीन पर साफ़ निशान होता है।',
  ],
  disclaimer: [
    'एक ज़रूरी बात। यह बाज़ार विश्लेषण सिर्फ़ शोध और अध्ययन के लिए है, यह निवेश की सलाह नहीं है।',
    'कृपया इसके आधार पर कुछ भी ख़रीदें या बेचें नहीं। पैसे से जुड़े फ़ैसलों के लिए किसी पंजीकृत वित्तीय सलाहकार से बात करें।',
  ],
  freeNote: 'यह सारा डेटा मुफ़्त और सार्वजनिक है, और इसे देखने के लिए स्कंद कोई पैसा नहीं लेता।',
  profiles: {
    flights: { what: 'उड़ानों की परत आसमान में विमानों को लाइव दिखाती है: यात्री उड़ानें, निजी जेट और सैन्य विमान।', who: 'इससे यात्रियों, एयरलाइंस, लॉजिस्टिक्स टीमों, पत्रकारों और सुरक्षा विश्लेषकों को मदद मिलती है।', problem: 'समस्या यह है कि हवाई यातायात की जानकारी कई ट्रैकरों में बिखरी है, इसलिए यह देखना मुश्किल है कि अभी कहाँ क्या उड़ रहा है।', source: 'यह डेटा ओपनस्काई नेटवर्क और सामुदायिक ADS-B रिसीवरों से आता है, जो विमानों के रेडियो सिग्नल पकड़ते हैं।' },
    ships: { what: 'जहाज़ों की परत समुद्र में जहाज़ों को उनके प्रकार, रफ़्तार और मंज़िल के साथ दिखाती है।', who: 'इससे व्यापारियों, शिपिंग और लॉजिस्टिक्स कंपनियों, बंदरगाह प्राधिकरणों और तटीय सुरक्षा को मदद मिलती है।', problem: 'समस्या यह है कि दुनिया का ज़्यादातर व्यापार समुद्र से होता है, पर जहाज़ों की जानकारी आमतौर पर महँगी सेवाओं के पीछे छिपी रहती है।', source: 'यह डेटा AIS से आता है, वह रेडियो प्रणाली जिससे जहाज़ अपनी जगह बताते हैं, और जिसे मुफ़्त स्वयंसेवी रिसीवर पकड़ते हैं।' },
    satellites: { what: 'उपग्रहों की परत कक्षा में उपग्रह दिखाती है, और बताती है कि किसी जगह के ऊपर से कौन-सा उपग्रह गुज़र रहा है।', who: 'इससे छात्रों, शोधकर्ताओं, अंतरिक्ष प्रेमियों और रक्षा विश्लेषकों को मदद मिलती है।', problem: 'समस्या यह है कि कक्षा का डेटा सार्वजनिक तो है, पर सिर्फ़ आँकड़ों में। स्कंद उसे तस्वीर में बदल देता है।', source: 'इनकी जगह सेलेसट्रैक और सैटनॉग्स के मुफ़्त कक्षा-डेटा से निकाली जाती है।' },
    quakes: { what: 'भूकंप की परत हाल के भूकंप दिखाती है, कितने तेज़ थे, और कहाँ आए।', who: 'इससे आपदा टीमों, स्थानीय प्रशासन, बीमा कंपनियों, परिवारों और शोधकर्ताओं को मदद मिलती है।', problem: 'समस्या यह है कि भूकंप के बाद के पहले घंटों में लोगों को जल्दी जानना होता है कि वह कितना बड़ा था और आसपास क्या है।', source: 'यह डेटा अमेरिकी भूवैज्ञानिक सर्वेक्षण और भारत के राष्ट्रीय भूकंप विज्ञान केंद्र से आता है, दोनों मुफ़्त हैं।' },
    weather: { what: 'मौसम और आपदा की परत तूफ़ान, चक्रवात, बाढ़, लू और दूसरे ख़तरों की सक्रिय चेतावनियाँ दिखाती है।', who: 'इससे आपदा प्रबंधकों, किसानों, यात्रियों, बंदरगाहों और सप्लाई चेन वाले कारोबारों को मदद मिलती है।', problem: 'समस्या यह है कि चेतावनियाँ कई एजेंसियों से, कई रूपों में आती हैं। स्कंद उन्हें एक ही नक़्शे पर ले आता है।', source: 'यह डेटा GDACS, नासा के EONET, अमेरिकी मौसम सेवा, और भारत की राष्ट्रीय चेतावनी प्रणाली सचेत से आता है।' },
    fires: { what: 'आग की परत अंतरिक्ष से देखी गई सक्रिय आग दिखाती है, और बताती है कि वह कितनी तेज़ है।', who: 'इससे वन विभागों, किसानों, स्वास्थ्य अधिकारियों और पर्यावरण शोधकर्ताओं को मदद मिलती है।', problem: 'समस्या यह है कि बड़ी आग और पराली जलाना दूर तक हवा ख़राब करते हैं, और ज़मीन से इन पर नज़र रखना मुश्किल है।', source: 'यह डेटा नासा के FIRMS फ़ायर उपग्रहों से आता है, जो मुफ़्त है।' },
    conflicts: { what: 'संघर्ष की परत दर्ज संघर्ष की घटनाएँ दिखाती है, जगह और बताई गई मौतों के साथ।', who: 'इससे विश्लेषकों, पत्रकारों, मानवीय संगठनों, कारोबारों और यात्रियों को मदद मिलती है।', problem: 'समस्या यह है कि संघर्ष की ख़बरें बिखरी रहती हैं, और यह देखना मुश्किल है कि तनाव कहाँ बढ़ रहा है।', source: 'यह डेटा GDELT से आता है, जो ख़बरों से बना एक मुफ़्त वैश्विक डेटाबेस है।' },
    cyber: { what: 'साइबर परत उन सक्रिय सर्वरों को दिखाती है जो मैलवेयर चलाते हैं, और वे कहाँ होस्ट हैं।', who: 'इससे सुरक्षा टीमों, बैंकों, कंपनियों और शोधकर्ताओं को मदद मिलती है।', problem: 'समस्या यह है कि साइबर ख़तरे दिखाई नहीं देते। स्कंद उन्हें नक़्शे पर लाता है, ताकि उनका फैलाव आसानी से दिखे।', source: 'यह डेटा abuse.ch के फ़ियोडो ट्रैकर से आता है, जो एक मुफ़्त थ्रेट इंटेलिजेंस फ़ीड है।' },
    space: { what: 'अंतरिक्ष मौसम सूरज से पृथ्वी तक पहुँचने वाली गतिविधि दिखाता है।', who: 'इससे एयरलाइंस, शिपिंग, टेलीकॉम कंपनियों, बिजली ग्रिड चलाने वालों और GPS इस्तेमाल करने वालों को मदद मिलती है।', problem: 'समस्या यह है कि सौर तूफ़ान दिखते नहीं, पर GPS, रेडियो और बिजली ग्रिड में गड़बड़ कर सकते हैं।', source: 'यह डेटा अमेरिका के स्पेस वेदर प्रेडिक्शन सेंटर से आता है, जो मुफ़्त है।' },
    markets: { what: 'बाज़ार वाला हिस्सा ज़रूरी भाव दिखाता है: भारत के सूचकांक और रुपया, तेल, गैस, सोना, दुनिया के सूचकांक, मुद्राएँ और रक्षा कंपनियों के शेयर।', who: 'इससे वित्त के छात्रों, विश्लेषकों और शोधकर्ताओं को मदद मिलती है, जो देखना चाहते हैं कि दुनिया की घटनाएँ और भाव साथ-साथ कैसे चलते हैं।', problem: 'समस्या यह है कि बाज़ार की स्क्रीन भाव तो दिखाती है, पर उनके पीछे की घटनाएँ नहीं। स्कंद दोनों को साथ दिखाता है।', source: 'भाव मुफ़्त सार्वजनिक बाज़ार डेटा से आते हैं, हर कुछ मिनट में ताज़ा होते हैं, और थोड़े देर से भी हो सकते हैं।' },
  },
  marketName: { nifty: 'निफ़्टी 50', sensex: 'सेंसेक्स', usdinr: 'अमेरिकी डॉलर', brent: 'ब्रेंट कच्चा तेल', gas: 'प्राकृतिक गैस', gold: 'सोना', vix: 'VIX डर सूचकांक', dxy: 'डॉलर इंडेक्स', sp500: 'S and P 500' },
  marketLine: (name, price, unit, change) => {
    const p = price === null ? '' : unit === 'points' ? ` ${price} अंक पर है` : unit === 'inr' ? ` ${price} रुपये पर है` : unit === 'usd' ? ` ${price} डॉलर पर है` : ` ${price} पर है`;
    const c = change === null ? '' : Math.abs(change) < 0.05 ? 'आज लगभग स्थिर' : `आज ${Math.abs(change).toFixed(1)} प्रतिशत ${change > 0 ? 'ऊपर' : 'नीचे'}`;
    return p ? `${name}${p}${c ? `, ${c}` : ''}।` : `${name} ${c} है।`;
  },
  markets: (m, d, f, line) => [
    'अब, बाज़ार और भू-राजनीति।',
    'वित्त की दुनिया में लगभग हर चीज़ दुनिया की घटनाओं से जुड़ी है। तेल के रास्ते के पास संघर्ष, किसी बंदरगाह पर चक्रवात, या उपग्रहों पर सौर तूफ़ान, ये सब भाव बदल सकते हैं।',
    'स्कंद इन घटनाओं को बाज़ार के आँकड़ों के साथ रखता है, ताकि आप ख़ुद इनका संबंध समझ सकें।',
    ...(m.quotes.length ? [] : ['बाज़ार के भाव अभी कंसोल पर नहीं आए हैं। मार्केट्स पैनल खोलिए, और एक मिनट बाद फिर कोशिश कीजिए।']),
    ...line(['nifty', 'sensex', 'usdinr']),
    ...line(['brent', 'gas']),
    ...(m.quotes.some(q => q.key === 'brent' || q.key === 'usdinr') ? ['भारत अपना ज़्यादातर कच्चा तेल बाहर से ख़रीदता है, इसलिए तेल के भाव और रुपया देश में ईंधन की क़ीमत और महँगाई पर असर डालते हैं।'] : []),
    ...line(['gold', 'vix', 'dxy']),
    ...(m.quotes.some(q => q.key === 'gold' || q.key === 'vix') ? ['अनिश्चितता बढ़ने पर अक्सर सोना और VIX ऊपर जाते हैं, इसलिए ये दुनिया के मूड का पैमाना जैसे हैं।'] : []),
    ...(m.defence !== null ? [`अमेरिकी रक्षा कंपनियों के शेयर आज औसतन ${Math.abs(m.defence).toFixed(1)} प्रतिशत ${m.defence >= 0 ? 'ऊपर' : 'नीचे'} रहे।`] : []),
    ...(d.conflicts.total ? [`नक़्शे पर संघर्ष की ${f(d.conflicts.total)} घटनाएँ हैं${d.conflicts.topCountries.length ? `, ज़्यादातर ${joinHi(d.conflicts.topCountries.map(c => c.name))} में` : ''}। ऐसे समय विश्लेषक आमतौर पर तेल, सोने और रक्षा शेयरों पर सबसे ज़्यादा नज़र रखते हैं।`] : []),
    ...(d.ships.total ? ['समुद्री रास्ते भी अहम हैं। होर्मुज़ जलडमरूमध्य, लाल सागर और मलक्का जलडमरूमध्य जैसे रास्तों से दुनिया का बड़ा व्यापार और भारत की ऊर्जा का बड़ा हिस्सा आता है। वहाँ गड़बड़ी से माल-भाड़ा बढ़ सकता है और सामान देर से पहुँच सकता है।'] : []),
    ...(d.weather.severe || d.weather.india ? ['ख़राब मौसम बंदरगाह बंद करा सकता है, फ़सलें बिगाड़ सकता है और खाने की चीज़ें महँगी कर सकता है, इसलिए भारत के तटों और खेती वाले इलाक़ों की चेतावनियों पर नज़र रखना ज़रूरी है।'] : []),
    ...(d.quakes.strong ? ['औद्योगिक इलाक़ों के पास तेज़ भूकंप कुछ समय के लिए कारख़ानों और सप्लाई चेन को रोक सकते हैं।'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['भू-चुंबकीय तूफ़ान GPS, उपग्रहों और बिजली ग्रिड में गड़बड़ कर सकता है, जिसका असर एयरलाइंस, शिपिंग और टेलीकॉम पर पड़ता है।'] : []),
    ...(d.cyber.total ? ['साइबर ख़तरे बैंकों, भुगतान प्रणालियों और एक्सचेंजों के लिए जोखिम हैं, इसलिए ये भी वित्तीय जोखिम का हिस्सा हैं।'] : []),
    ...(m.alerts ? [`सप्लाई चेन मॉनिटर में अभी ${f(m.alerts)} अलर्ट हैं।`] : []),
  ],
  limitations: [
    'कुछ सीमाएँ भी साफ़-साफ़ बता दूँ।',
    'कुछ फ़ीड कुछ मिनट देर से आती हैं, और जहाज़ों की जानकारी स्वयंसेवी रिसीवरों पर निर्भर है, इसलिए खुले समुद्र और भारत के कुछ हिस्सों में कमी रहती है।',
    'संघर्ष की कुछ घटनाएँ ख़बरों से आती हैं, इसलिए कुछ अपुष्ट या दोहराई हुई हो सकती हैं।',
    'उपग्रहों की जगह कक्षा के डेटा से गणना करके निकाली जाती है, सीधे देखी नहीं जाती।',
    'इसलिए स्कंद को जागरूकता और शोध के लिए इस्तेमाल करें, और सुरक्षा से जुड़ा कोई भी फ़ैसला लेने से पहले सरकारी स्रोत से ज़रूर पुष्टि करें।',
  ],
  sectionTitle: { about: 'स्कंद क्यों बना', help: 'लोगों की मदद कैसे', tech: 'कैसे काम करता है, क्या अलग है', markets: 'बाज़ार और भू-राजनीति', flights: 'उड़ानें', ships: 'जहाज़', satellites: 'उपग्रह', quakes: 'भूकंप', weather: 'मौसम और आपदाएँ', fires: 'आग', conflicts: 'संघर्ष', cyber: 'साइबर ख़तरे', space: 'अंतरिक्ष मौसम', data: 'मुफ़्त डेटा स्रोत' },
  overallLabel: 'संपूर्ण विश्लेषण',
  none: w => `अभी कंसोल पर ${w} का कोई लाइव डेटा नहीं है। शायद यह परत बंद है, या स्रोत धीमा है। एक मिनट बाद फिर कोशिश कीजिए।`,
  list: joinHi,
  flights: (d, f) => d.total ? [
    'चलिए, आसमान से शुरू करते हैं।',
    `इस समय स्कंद ${f(d.total)} विमानों पर नज़र रखे हुए है।`,
    `इनमें लगभग ${f(d.commercial)} यात्री उड़ानें हैं, ${f(d.private + d.jets)} निजी विमान और बिज़नेस जेट हैं, और ${f(d.military)} सैन्य विमान हैं।`,
    `${f(d.airborne)} विमान हवा में हैं${d.grounded ? `, और ${f(d.grounded)} ज़मीन पर हैं` : ''}।`,
    ...(d.avgAltitudeKm ? [`औसत उड़ान ऊँचाई लगभग ${d.avgAltitudeKm} किलोमीटर है।`] : []),
    ...(d.topAirlines.length ? [`अभी सबसे ज़्यादा उड़ानें इन एयरलाइन कोड की हैं: ${joinHi(d.topAirlines.map(a => a.name))}।`] : []),
    ...(d.military ? ['सैन्य विमान लाल रंग में अलग दिखते हैं, ताकि कोई असामान्य गतिविधि तुरंत नज़र आए।'] : []),
  ] : [HI.none('उड़ानों')],
  ships: (d, f) => d.total ? [
    'अब, समुद्र की बात।',
    `अभी स्कंद AIS पर ${f(d.total)} जहाज़ देख पा रहा है।`,
    ...(d.byType.length ? [`इनमें ज़्यादातर हैं: ${joinHi(d.byType.map(t => `${HI.term(t.name)}, ${f(t.count)}`))}।`] : []),
    ...(d.topDestinations.length ? [`जिन बंदरगाहों की ओर सबसे ज़्यादा जहाज़ जा रहे हैं, वे हैं ${joinHi(d.topDestinations.map(t => t.name))}।`] : []),
    'इससे व्यापार के रास्ते, बंदरगाहों की भीड़, और अचानक रुकने या मुड़ने वाले जहाज़ों पर नज़र रखी जा सकती है।',
  ] : [HI.none('जहाज़ों')],
  satellites: (d, f) => d.total ? [
    'अब ऊपर, अंतरिक्ष में।',
    `स्कंद ${f(d.total)} उपग्रहों को ट्रैक कर रहा है।`,
    ...(d.byMission.length ? [`सबसे बड़े समूह हैं: ${joinHi(d.byMission.map(m => `${m.name}, ${f(m.count)}`))}।`] : []),
    'इनकी जगह प्रकाशित कक्षा-डेटा से निकाली जाती है, जिससे पता चलता है कि किसी जगह के ऊपर से कौन-सा उपग्रह गुज़र रहा है।',
  ] : [HI.none('उपग्रहों')],
  quakes: (d, f) => d.total ? [
    'अब भूकंप।',
    `नक़्शे पर हाल के ${f(d.total)} भूकंप दर्ज हैं${d.india ? `, जिनमें ${f(d.india)} भारत के राष्ट्रीय भूकंप विज्ञान केंद्र ने बताए हैं` : ''}।`,
    ...(d.strongest[0] ? [`सबसे तेज़ भूकंप ${d.strongest[0].magnitude.toFixed(1)} तीव्रता का है${d.strongest[0].place ? `, ${d.strongest[0].place} के पास` : ''}।`] : []),
    ...(d.strongest.length > 1 ? [`इसके अलावा ${joinHi(d.strongest.slice(1).map(q => `${q.magnitude.toFixed(1)} तीव्रता${q.place ? `, ${q.place} के पास` : ''}`))} के झटके भी ध्यान देने लायक हैं।`] : []),
    d.strong ? `इनमें से ${f(d.strong)} भूकंप पाँच या उससे ज़्यादा तीव्रता के हैं, जो दूर तक महसूस हो सकते हैं और पास में नुकसान कर सकते हैं।` : 'इनमें कोई भी पाँच या उससे ज़्यादा तीव्रता का नहीं है, इसलिए बड़े नुकसान की आशंका कम है।',
  ] : [HI.none('भूकंप')],
  weather: (d, f) => (d.total || d.india || d.disasters) ? [
    'अब मौसम और प्राकृतिक आपदाओं को देखते हैं।',
    ...(d.total ? [`अभी ${f(d.total)} मौसम और आपदा चेतावनियाँ सक्रिय हैं${d.severe ? `, जिनमें ${f(d.severe)} गंभीर हैं` : ''}।`] : []),
    ...(d.byType.length ? [`ज़्यादातर चेतावनियाँ इनके बारे में हैं: ${joinHi(d.byType.map(t => HI.term(t.name)))}।`] : []),
    ...d.worst.map(h => `एक ${HI.term(h.severity) || 'अहम'} चेतावनी: ${h.title}${h.area && !h.title.includes(h.area) ? `, ${h.area} में` : ''}।`),
    ...(d.india ? [`भारत के लिए, राष्ट्रीय चेतावनी प्रणाली में ${f(d.india)} चेतावनियाँ सक्रिय हैं।`] : []),
    ...d.indiaTop.slice(0, 2).map(h => `${h.area || 'भारत'} में: ${h.title || HI.term(h.type)}।`),
    ...(d.disasters ? [`वैश्विक आपदा प्रणाली GDACS भी बाढ़, चक्रवात और ज्वालामुखी जैसी ${f(d.disasters)} घटनाओं पर नज़र रखे हुए है।`] : []),
  ] : [HI.none('मौसम')],
  fires: (d, f) => d.total ? [
    'अब आग की बात।',
    `नासा के उपग्रहों ने ${f(d.total)} जगह सक्रिय आग पकड़ी है${d.intense ? `, जिनमें ${f(d.intense)} जगह आग काफ़ी तेज़ है` : ''}।`,
    'बड़े समूह जंगल की आग या पराली जलाने का संकेत हो सकते हैं, और इनसे हवा की गुणवत्ता पर भी असर पड़ता है।',
  ] : [HI.none('आग')],
  conflicts: (d, f) => d.total ? [
    'अब संघर्ष।',
    `नक़्शे पर संघर्ष की ${f(d.total)} घटनाएँ हैं${d.fatalities ? `, जिनमें लगभग ${f(d.fatalities)} मौतें बताई गई हैं` : ''}।`,
    ...(d.topCountries.length ? [`सबसे ज़्यादा प्रभावित जगहें हैं ${joinHi(d.topCountries.map(c => c.name))}।`] : []),
    'यह जानकारी संघर्ष डेटाबेस और ख़बरों से आती है, इसलिए किसी एक घटना को थोड़ी सावधानी से लें।',
  ] : [HI.none('संघर्ष')],
  cyber: (d, f) => d.total ? [
    'और अब साइबर की दुनिया।',
    `स्कंद में मैलवेयर के ${f(d.total)} सक्रिय कमांड सर्वर दर्ज हैं।`,
    ...(d.topFamilies.length ? [`सबसे आम मैलवेयर हैं ${joinHi(d.topFamilies.map(c => c.name))}।`] : []),
    ...(d.topCountries.length ? [`इनमें से ज़्यादातर ${joinHi(d.topCountries.map(c => c.name))} में होस्ट हैं। यह सिर्फ़ सर्वर की जगह है, इसके पीछे कौन है, यह नहीं।`] : []),
  ] : [HI.none('साइबर ख़तरों')],
  space: kp => kp === null ? ['अभी अंतरिक्ष मौसम की कोई रीडिंग नहीं है।'] : [
    'अंतरिक्ष मौसम पर एक नज़र।',
    `भू-चुंबकीय सूचकांक, यानी K p, अभी ${kp} है।`,
    ['यह शांत स्थिति है, GPS और रेडियो सामान्य रूप से चलेंगे।', 'स्थिति थोड़ी अस्थिर है, लंबी दूरी के रेडियो में हल्की गड़बड़ हो सकती है।', 'यह भू-चुंबकीय तूफ़ान है। GPS की सटीकता और हाई-फ़्रीक्वेंसी रेडियो पर असर पड़ सकता है।', 'यह तेज़ तूफ़ान है। GPS में गड़बड़ी, रेडियो ब्लैकआउट और बिजली ग्रिड पर दबाव हो सकता है।'][kpLevel(kp)],
  ],
  analysis: (d, f) => [
    'अब इन आँकड़ों का मतलब समझते हैं।',
    d.quakes.strong || d.weather.severe ? 'अभी सबसे बड़ी चिंता प्राकृतिक आपदाएँ हैं, इसलिए पहले भूकंप और मौसम की परतें देखें।' : 'प्राकृतिक आपदाओं के मामले में अभी स्थिति काफ़ी शांत है।',
    ...(d.flights.total && d.ships.total ? [`हवाई और समुद्री यातायात सक्रिय है, ${f(d.flights.total)} विमान और ${f(d.ships.total)} जहाज़ चल रहे हैं।`] : []),
    ...(d.conflicts.total ? [`संघर्ष की गतिविधि ${joinHi(d.conflicts.topCountries.map(c => c.name)) || 'कुछ इलाक़ों'} में केंद्रित है।`] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['अंतरिक्ष मौसम तूफ़ानी है, जो नेविगेशन और संचार पर चुपचाप असर डाल सकता है।'] : []),
  ],
  precautions: d => [
    'कुछ सावधानियाँ।',
    ...(d.quakes.strong ? ['तेज़ भूकंप वाले इलाक़ों में कुछ दिनों तक आफ़्टरशॉक आ सकते हैं। क्षतिग्रस्त इमारतों से दूर रहें और स्थानीय निर्देश मानें।'] : []),
    ...(d.weather.severe || d.weather.india ? ['जहाँ मौसम की गंभीर चेतावनी है, वहाँ भारतीय मौसम विभाग या स्थानीय प्रशासन की सलाह मानें, भारी बारिश या तूफ़ान में यात्रा से बचें, और फ़ोन चार्ज रखें।'] : []),
    ...(d.fires.intense ? ['बड़ी आग के पास, धुआँ हो तो खिड़कियाँ बंद रखें और बाहर कम निकलें।'] : []),
    ...(d.conflicts.total ? ['किसी भी संघर्ष वाले इलाक़े में जाने से पहले सरकार की यात्रा सलाह ज़रूर देखें।'] : []),
    ...(d.cyber.total ? ['साइबर सुरक्षा के लिए अपने डिवाइस अपडेट रखें, और अनजान लिंक या अटैचमेंट न खोलें।'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['भू-चुंबकीय तूफ़ान के दौरान सिर्फ़ GPS के भरोसे नेविगेशन न करें।'] : []),
    'और किसी भी आपात स्थिति में भारत में 112 पर कॉल करें।',
  ],
  watch: p => p.length ? [`अभी इन जगहों पर ख़ास ध्यान रखने की ज़रूरत है: ${joinHi(p)}।`] : ['अभी कोई एक जगह ख़ास जोखिम वाली नहीं दिख रही।'],
  term: s => HI_TERMS[s.toLowerCase()] ?? s,
};

const MR: Detailed = {
  identity: [
    'नमस्कार, मी स्कंद. स्कंदचे पूर्ण नाव आहे, स्पॅशिओ-टेम्पोरल नॉलेज अ‍ॅग्रिगेशन नेटवर्क फॉर डिटेक्शन अँड अ‍ॅनालिसिस.',
    'स्कंद हा अर्थमाइंडचा भाग आहे, जो अर्थ बेंचचा AI आधारित आर्थिक इंटेलिजन्स प्लॅटफॉर्म आहे.',
  ],
  overallIntro: 'हे आहे तुमचे संपूर्ण इंटेलिजन्स विश्लेषण, लाइव्ह डेटावर आधारित, अर्थमाइंडच्या रिसर्च डेस्ककडून.',
  topicIntro: t => `आता बोलूया, ${t}.`,
  closing: 'तर सध्याचे चित्र असे आहे. कोणताही विषय अधिक खोलात जाणून घेण्यासाठी, कधीही त्याचे बटण दाबा.',
  about: [
    'सर्वात आधी, स्कंद का बनवले गेले.',
    'अर्थजगतात जवळपास प्रत्येक गोष्ट जगातील घटनांशी जोडलेली असते. एखादे युद्ध, वादळ, बंद झालेला सागरी मार्ग किंवा सौर वादळ, काही तासांत तेल, चलन आणि शेअर्स हलवू शकते.',
    'अर्थमाइंड पैशाचे जग समजून घेण्यासाठी बनवले आहे, म्हणून त्याला जगाचे स्पष्ट चित्र हवे. स्कंद म्हणजे तेच चित्र.',
    'हा संपूर्ण पृथ्वीचा एक लाइव्ह नकाशा आहे, जो फक्त खुल्या, सार्वजनिक आणि मोफत डेटावर तयार केला आहे.',
    'विमाने, जहाजे, उपग्रह, भूकंप, हवामानाचे इशारे, आगी, संघर्ष, सायबर धोके आणि बाजार, हे सगळे एकाच ग्लोबवर दिसतात.',
    'म्हणजे दहा वेगवेगळ्या वेबसाइट्स उघडण्याची गरज नाही, सगळे एकाच ठिकाणी, त्याच वेळी दिसते.',
    'आणि हे भारताचा विचार करून बनवले आहे: ते भारताच्या स्वतःच्या इशारा आणि भूकंप सेवा वाचते, भारतीय बंदरांवर लक्ष ठेवते, आणि इंग्रजीसोबत हिंदी आणि मराठीतही बोलते.',
  ],
  help: [
    'आता, स्कंद लोकांना कशी मदत करते.',
    'विश्लेषक आणि गुंतवणूकदारांसाठी, ते बाजारातील हालचालींमागील घटना दाखवते, जसे तेलाच्या मार्गांजवळचे संघर्ष किंवा मोठ्या बंदरांवरील वादळे.',
    'आपत्ती पथके आणि स्थानिक प्रशासनासाठी, ते भूकंप किंवा चक्रीवादळासोबत आजूबाजूचे रस्ते, बंदरे आणि विमानेही दाखवते, त्यामुळे मदत लवकर पोहोचवता येते.',
    'व्यवसाय आणि लॉजिस्टिक्स टीमसाठी, ते माल पाठवण्यापूर्वी जहाजे आणि विमानांची हालचाल, वादळे आणि धोकादायक भाग दाखवते.',
    'प्रवासी आणि कुटुंबांसाठी, प्रवासाआधी हवामान, भूकंप आणि अशांतता तपासण्याचा हा जलद मार्ग आहे.',
    'विद्यार्थी, पत्रकार आणि संशोधकांसाठी, घटनांमधील संबंध समजून घेण्याचा हा मोफत आणि खुला मार्ग आहे, अशा डेटावरून जो कोणीही तपासू शकतो.',
    'आणि सगळे मोफत आणि ओपन सोर्स असल्यामुळे, कोणीही ते वापरू शकतो, त्यातून शिकू शकतो, किंवा ते अधिक चांगले करू शकतो.',
  ],
  tech: [
    'आता, स्कंद कसे काम करते, आणि ते वेगळे का आहे.',
    'हे तीन टप्प्यांत समजून घ्या: गोळा करणे, स्वच्छ करणे आणि दाखवणे.',
    'पहिले, गोळा करणे. स्कंद एकाच वेळी अनेक मोफत सार्वजनिक स्रोत ऐकते, जसे फ्लाइट ट्रॅकर, जहाजांचे रेडिओ सिग्नल, नासाचे उपग्रह आणि भारताच्या इशारा सेवा.',
    'दुसरे, स्वच्छ करणे. प्रत्येक स्रोताची भाषा वेगळी असते, म्हणून स्कंद प्रत्येक माहिती एकाच सोप्या स्वरूपात आणते: कुठे, कधी, काय, आणि काही महत्त्वाचे तपशील.',
    'तिसरे, दाखवणे. ही स्वच्छ माहिती एका 3D ग्लोबवर थरांच्या रूपात दिसते, जे तुम्ही चालू किंवा बंद करून पाहू शकता.',
    'डेटा दर काही मिनिटांनी आपोआप ताजा होतो, त्यामुळे चित्र नेहमी ताजे राहते.',
    'हे वेगळे का आहे? बहुतेक साधने एकच विषय दाखवतात, किंवा पैसे घेतात. स्कंद सगळे एकाच स्क्रीनवर, मोफत दाखवते.',
    'ते जगातील घटनांना बाजाराशी जोडते, आणि हीच अर्थमाइंडची मूळ कल्पना आहे.',
    'त्याचा भारतावर विशेष भर आहे, आणि ते सगळे आवाजात, तुमच्या भाषेत, तुमच्या आवडीच्या वेगाने समजावून सांगू शकते.',
    'आणि ते ओपन सोर्स आहे, त्यामुळे त्याचे काम पारदर्शक आहे, बंद डबा नाही.',
  ],
  data: [
    'आता, डेटा कुठून येतो, आणि कसा जोडला जातो.',
    'प्रत्येक फीड मोफत सार्वजनिक स्रोतातून येते, जसे फ्लाइट ट्रॅकर, जहाजांचे AIS रिसीव्हर, अमेरिकेचे भूवैज्ञानिक सर्वेक्षण, नासाचे फायर उपग्रह, GDACS आणि भारताच्या स्वतःच्या इशारा सेवा.',
    'स्कंदमध्ये प्रत्येक स्रोताची स्वतःची छोटी सेवा आहे, जी डेटा स्वच्छ करून एकाच स्वरूपात आणते: ठिकाण, वेळ, प्रकार आणि काही महत्त्वाचे तपशील.',
    'हेच स्वरूप नकाशाचे थर बनतात, जे तुम्ही डाव्या बाजूने चालू किंवा बंद करू शकता.',
    'जी माहिती उशिरा येते किंवा अंदाजे आहे, तिच्यावर स्क्रीनवर स्पष्ट खूण असते.',
  ],
  disclaimer: [
    'एक महत्त्वाची गोष्ट. हे बाजार विश्लेषण फक्त संशोधन आणि अभ्यासासाठी आहे, हा गुंतवणुकीचा सल्ला नाही.',
    'कृपया याच्या आधारे काहीही खरेदी किंवा विक्री करू नका. पैशाच्या निर्णयांसाठी नोंदणीकृत आर्थिक सल्लागाराशी बोला.',
  ],
  freeNote: 'हा सगळा डेटा मोफत आणि सार्वजनिक आहे, आणि तो पाहण्यासाठी स्कंद कोणतेही पैसे घेत नाही.',
  profiles: {
    flights: { what: 'विमानांचा थर आकाशातील विमाने लाइव्ह दाखवतो: प्रवासी विमाने, खाजगी जेट आणि लष्करी विमाने.', who: 'याचा उपयोग प्रवासी, एअरलाइन्स, लॉजिस्टिक्स टीम, पत्रकार आणि सुरक्षा विश्लेषकांना होतो.', problem: 'अडचण ही आहे की हवाई वाहतुकीची माहिती अनेक ट्रॅकरमध्ये विखुरलेली आहे, त्यामुळे आत्ता कुठे काय उडत आहे हे पाहणे कठीण आहे.', source: 'हा डेटा ओपनस्काय नेटवर्क आणि सामुदायिक ADS-B रिसीव्हरकडून येतो, जे विमानांचे रेडिओ सिग्नल पकडतात.' },
    ships: { what: 'जहाजांचा थर समुद्रातील जहाजे त्यांच्या प्रकार, वेग आणि गंतव्यासह दाखवतो.', who: 'याचा उपयोग व्यापारी, शिपिंग आणि लॉजिस्टिक्स कंपन्या, बंदर प्राधिकरणे आणि किनारी सुरक्षेला होतो.', problem: 'अडचण ही आहे की जगातील बहुतेक व्यापार समुद्रमार्गे होतो, पण जहाजांची माहिती सहसा महागड्या सेवांमागे लपलेली असते.', source: 'हा डेटा AIS कडून येतो, ही रेडिओ प्रणाली जहाजे आपले स्थान सांगण्यासाठी वापरतात, आणि मोफत स्वयंसेवी रिसीव्हर ती पकडतात.' },
    satellites: { what: 'उपग्रहांचा थर कक्षेतील उपग्रह दाखवतो, आणि एखाद्या ठिकाणावरून कोणता उपग्रह जात आहे हे सांगतो.', who: 'याचा उपयोग विद्यार्थी, संशोधक, अवकाशप्रेमी आणि संरक्षण विश्लेषकांना होतो.', problem: 'अडचण ही आहे की कक्षेचा डेटा सार्वजनिक आहे, पण फक्त आकड्यांत. स्कंद त्याचे चित्रात रूपांतर करते.', source: 'त्यांचे स्थान सेलेस्ट्रॅक आणि सॅटनॉग्सच्या मोफत कक्षा-डेटावरून काढले जाते.' },
    quakes: { what: 'भूकंपाचा थर अलीकडचे भूकंप दाखवतो, ते किती तीव्र होते, आणि कुठे झाले.', who: 'याचा उपयोग आपत्ती पथके, स्थानिक प्रशासन, विमा कंपन्या, कुटुंबे आणि संशोधकांना होतो.', problem: 'अडचण ही आहे की भूकंपानंतरच्या पहिल्या तासांत लोकांना लवकर कळायला हवे की तो किती मोठा होता आणि जवळ काय आहे.', source: 'हा डेटा अमेरिकेच्या भूवैज्ञानिक सर्वेक्षणाकडून आणि भारताच्या राष्ट्रीय भूकंपशास्त्र केंद्राकडून येतो, दोन्ही मोफत.' },
    weather: { what: 'हवामान आणि आपत्तीचा थर वादळ, चक्रीवादळ, पूर, उष्णतेची लाट आणि इतर धोक्यांचे सक्रिय इशारे दाखवतो.', who: 'याचा उपयोग आपत्ती व्यवस्थापक, शेतकरी, प्रवासी, बंदरे आणि पुरवठा साखळी असलेल्या व्यवसायांना होतो.', problem: 'अडचण ही आहे की इशारे अनेक संस्थांकडून, अनेक स्वरूपांत येतात. स्कंद ते एकाच नकाशावर आणते.', source: 'हा डेटा GDACS, नासाचे EONET, अमेरिकेची हवामान सेवा, आणि भारताची राष्ट्रीय इशारा प्रणाली सचेत यांच्याकडून येतो.' },
    fires: { what: 'आगीचा थर अवकाशातून दिसलेल्या सक्रिय आगी दाखवतो, आणि त्या किती तीव्र आहेत हे सांगतो.', who: 'याचा उपयोग वन विभाग, शेतकरी, आरोग्य अधिकारी आणि पर्यावरण संशोधकांना होतो.', problem: 'अडचण ही आहे की मोठ्या आगी आणि पाचट जाळणे दूरपर्यंत हवा खराब करतात, आणि जमिनीवरून त्यांच्यावर लक्ष ठेवणे कठीण आहे.', source: 'हा डेटा नासाच्या FIRMS फायर उपग्रहांकडून येतो, जो मोफत आहे.' },
    conflicts: { what: 'संघर्षाचा थर नोंदलेल्या संघर्षाच्या घटना दाखवतो, ठिकाण आणि नोंदवलेल्या मृत्यूंसह.', who: 'याचा उपयोग विश्लेषक, पत्रकार, मानवतावादी संस्था, व्यवसाय आणि प्रवाशांना होतो.', problem: 'अडचण ही आहे की संघर्षाच्या बातम्या विखुरलेल्या असतात, आणि तणाव कुठे वाढत आहे हे पाहणे कठीण आहे.', source: 'हा डेटा GDELT कडून येतो, जो बातम्यांवरून तयार झालेला मोफत जागतिक डेटाबेस आहे.' },
    cyber: { what: 'सायबर थर मालवेअर चालवणारे सक्रिय सर्व्हर दाखवतो, आणि ते कुठे होस्ट केलेले आहेत.', who: 'याचा उपयोग सुरक्षा टीम, बँका, कंपन्या आणि संशोधकांना होतो.', problem: 'अडचण ही आहे की सायबर धोके दिसत नाहीत. स्कंद ते नकाशावर आणते, त्यामुळे त्यांचा प्रसार सहज दिसतो.', source: 'हा डेटा abuse.ch च्या फियोडो ट्रॅकरकडून येतो, जो मोफत थ्रेट इंटेलिजन्स फीड आहे.' },
    space: { what: 'अवकाश हवामान सूर्याकडून पृथ्वीपर्यंत येणारी हालचाल दाखवते.', who: 'याचा उपयोग एअरलाइन्स, शिपिंग, टेलिकॉम कंपन्या, वीज ग्रिड चालवणारे आणि GPS वापरणाऱ्यांना होतो.', problem: 'अडचण ही आहे की सौर वादळे दिसत नाहीत, पण GPS, रेडिओ आणि वीज ग्रिडमध्ये बिघाड करू शकतात.', source: 'हा डेटा अमेरिकेच्या स्पेस वेदर प्रेडिक्शन सेंटरकडून येतो, जो मोफत आहे.' },
    markets: { what: 'बाजार विभाग महत्त्वाचे भाव दाखवतो: भारताचे निर्देशांक आणि रुपया, तेल, गॅस, सोने, जागतिक निर्देशांक, चलने आणि संरक्षण कंपन्यांचे शेअर्स.', who: 'याचा उपयोग अर्थशास्त्राचे विद्यार्थी, विश्लेषक आणि संशोधकांना होतो, ज्यांना जगातील घटना आणि भाव एकत्र कसे हलतात हे पाहायचे आहे.', problem: 'अडचण ही आहे की बाजाराचे स्क्रीन भाव दाखवतात, पण त्यामागच्या घटना नाही. स्कंद दोन्ही शेजारी दाखवते.', source: 'भाव मोफत सार्वजनिक बाजार डेटावरून येतात, दर काही मिनिटांनी ताजे होतात, आणि थोडे उशिराचे असू शकतात.' },
  },
  marketName: { nifty: 'निफ्टी 50', sensex: 'सेन्सेक्स', usdinr: 'अमेरिकी डॉलर', brent: 'ब्रेंट कच्चे तेल', gas: 'नैसर्गिक वायू', gold: 'सोने', vix: 'VIX भीती निर्देशांक', dxy: 'डॉलर इंडेक्स', sp500: 'S and P 500' },
  marketLine: (name, price, unit, change) => {
    const p = price === null ? '' : unit === 'points' ? ` ${price} अंकांवर आहे` : unit === 'inr' ? ` ${price} रुपयांवर आहे` : unit === 'usd' ? ` ${price} डॉलरवर आहे` : ` ${price} वर आहे`;
    const c = change === null ? '' : Math.abs(change) < 0.05 ? 'आज जवळपास स्थिर' : `आज ${Math.abs(change).toFixed(1)} टक्के ${change > 0 ? 'वर' : 'खाली'}`;
    return p ? `${name}${p}${c ? `, ${c}` : ''}.` : `${name} ${c} आहे.`;
  },
  markets: (m, d, f, line) => [
    'आता, बाजार आणि भू-राजकारण.',
    'अर्थजगतात जवळपास प्रत्येक गोष्ट जगातील घटनांशी जोडलेली आहे. तेलाच्या मार्गाजवळचा संघर्ष, एखाद्या बंदरावरील चक्रीवादळ, किंवा उपग्रहांवरील सौर वादळ, हे सगळे भाव बदलू शकतात.',
    'स्कंद या घटना बाजाराच्या आकड्यांसोबत ठेवते, त्यामुळे तुम्ही स्वतः त्यांचा संबंध समजून घेऊ शकता.',
    ...(m.quotes.length ? [] : ['बाजाराचे भाव अजून कन्सोलवर आलेले नाहीत. मार्केट्स पॅनेल उघडा, आणि एका मिनिटाने पुन्हा प्रयत्न करा.']),
    ...line(['nifty', 'sensex', 'usdinr']),
    ...line(['brent', 'gas']),
    ...(m.quotes.some(q => q.key === 'brent' || q.key === 'usdinr') ? ['भारत आपले बहुतेक कच्चे तेल परदेशातून खरेदी करतो, त्यामुळे तेलाचे भाव आणि रुपया देशातील इंधनाचे दर आणि महागाईवर परिणाम करतात.'] : []),
    ...line(['gold', 'vix', 'dxy']),
    ...(m.quotes.some(q => q.key === 'gold' || q.key === 'vix') ? ['अनिश्चितता वाढली की सोने आणि VIX अनेकदा वर जातात, त्यामुळे ते जगाच्या मूडचे मापक आहेत.'] : []),
    ...(m.defence !== null ? [`अमेरिकी संरक्षण कंपन्यांचे शेअर्स आज सरासरी ${Math.abs(m.defence).toFixed(1)} टक्के ${m.defence >= 0 ? 'वर' : 'खाली'} राहिले.`] : []),
    ...(d.conflicts.total ? [`नकाशावर संघर्षाच्या ${f(d.conflicts.total)} घटना आहेत${d.conflicts.topCountries.length ? `, बहुतेक ${joinMr(d.conflicts.topCountries.map(c => c.name))} येथे` : ''}. अशा वेळी विश्लेषक सहसा तेल, सोने आणि संरक्षण शेअर्सवर सर्वाधिक लक्ष ठेवतात.`] : []),
    ...(d.ships.total ? ['सागरी मार्गही महत्त्वाचे आहेत. होर्मुझची सामुद्रधुनी, तांबडा समुद्र आणि मलाक्काची सामुद्रधुनी यांसारख्या मार्गांतून जगाचा मोठा व्यापार आणि भारताच्या ऊर्जेचा मोठा भाग येतो. तिथे अडथळा आला तर मालवाहतुकीचा खर्च वाढू शकतो आणि माल उशिरा पोहोचू शकतो.'] : []),
    ...(d.weather.severe || d.weather.india ? ['खराब हवामान बंदरे बंद करू शकते, पिकांचे नुकसान करू शकते आणि अन्नधान्य महाग करू शकते, म्हणून भारताच्या किनारपट्टी आणि शेती पट्ट्यांतील इशाऱ्यांवर लक्ष ठेवणे गरजेचे आहे.'] : []),
    ...(d.quakes.strong ? ['औद्योगिक भागांजवळचे तीव्र भूकंप काही काळ कारखाने आणि पुरवठा साखळी थांबवू शकतात.'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['भू-चुंबकीय वादळ GPS, उपग्रह आणि वीज ग्रिडमध्ये बिघाड करू शकते, ज्याचा परिणाम एअरलाइन्स, शिपिंग आणि टेलिकॉमवर होतो.'] : []),
    ...(d.cyber.total ? ['सायबर धोके बँका, पेमेंट प्रणाली आणि एक्सचेंजसाठी जोखीम आहेत, त्यामुळे तेही आर्थिक जोखमीचा भाग आहेत.'] : []),
    ...(m.alerts ? [`पुरवठा साखळी मॉनिटरमध्ये सध्या ${f(m.alerts)} अलर्ट आहेत.`] : []),
  ],
  limitations: [
    'काही मर्यादाही स्पष्टपणे सांगतो.',
    'काही फीड काही मिनिटे उशिरा येतात, आणि जहाजांची माहिती स्वयंसेवी रिसीव्हरवर अवलंबून आहे, त्यामुळे खुल्या समुद्रात आणि भारताच्या काही भागांत माहिती अपुरी असते.',
    'संघर्षाच्या काही घटना बातम्यांमधून येतात, त्यामुळे काही अपुष्ट किंवा दुहेरी असू शकतात.',
    'उपग्रहांचे स्थान कक्षेच्या डेटावरून मोजले जाते, थेट पाहिले जात नाही.',
    'म्हणून स्कंदचा वापर जागरूकता आणि संशोधनासाठी करा, आणि सुरक्षेचा कोणताही निर्णय घेण्याआधी अधिकृत स्रोताकडून खात्री करून घ्या.',
  ],
  sectionTitle: { about: 'स्कंद का बनवले', help: 'लोकांना मदत कशी', tech: 'कसे काम करते, वेगळे काय', markets: 'बाजार आणि भू-राजकारण', flights: 'विमाने', ships: 'जहाजे', satellites: 'उपग्रह', quakes: 'भूकंप', weather: 'हवामान आणि आपत्ती', fires: 'आग', conflicts: 'संघर्ष', cyber: 'सायबर धोके', space: 'अवकाश हवामान', data: 'मोफत डेटा स्रोत' },
  overallLabel: 'संपूर्ण विश्लेषण',
  none: w => `सध्या कन्सोलवर ${w}चा कोणताही लाइव्ह डेटा नाही. कदाचित हा थर बंद आहे, किंवा स्रोत धीमा आहे. एका मिनिटाने पुन्हा प्रयत्न करा.`,
  list: joinMr,
  flights: (d, f) => d.total ? [
    'चला, आकाशापासून सुरुवात करूया.',
    `या क्षणी स्कंद ${f(d.total)} विमानांवर लक्ष ठेवून आहे.`,
    `यापैकी सुमारे ${f(d.commercial)} प्रवासी विमाने आहेत, ${f(d.private + d.jets)} खाजगी विमाने आणि बिझनेस जेट आहेत, आणि ${f(d.military)} लष्करी विमाने आहेत.`,
    `${f(d.airborne)} विमाने हवेत आहेत${d.grounded ? `, आणि ${f(d.grounded)} जमिनीवर आहेत` : ''}.`,
    ...(d.avgAltitudeKm ? [`सरासरी उड्डाण उंची सुमारे ${d.avgAltitudeKm} किलोमीटर आहे.`] : []),
    ...(d.topAirlines.length ? [`सध्या सर्वाधिक उड्डाणे या एअरलाइन कोडची आहेत: ${joinMr(d.topAirlines.map(a => a.name))}.`] : []),
    ...(d.military ? ['लष्करी विमाने लाल रंगात वेगळी दिसतात, त्यामुळे असामान्य हालचाल लगेच लक्षात येते.'] : []),
  ] : [MR.none('विमानां')],
  ships: (d, f) => d.total ? [
    'आता समुद्राकडे वळूया.',
    `सध्या स्कंदला AIS वर ${f(d.total)} जहाजे दिसत आहेत.`,
    ...(d.byType.length ? [`यातील बहुतेक आहेत: ${joinMr(d.byType.map(t => `${MR.term(t.name)}, ${f(t.count)}`))}.`] : []),
    ...(d.topDestinations.length ? [`ज्या बंदरांकडे सर्वाधिक जहाजे जात आहेत, ती आहेत ${joinMr(d.topDestinations.map(t => t.name))}.`] : []),
    'यामुळे व्यापाराचे मार्ग, बंदरांतील गर्दी, आणि अचानक थांबणारी किंवा वळणारी जहाजे यांवर लक्ष ठेवता येते.',
  ] : [MR.none('जहाजां')],
  satellites: (d, f) => d.total ? [
    'आता वर, अवकाशात.',
    `स्कंद ${f(d.total)} उपग्रहांचा मागोवा घेत आहे.`,
    ...(d.byMission.length ? [`सर्वात मोठे गट आहेत: ${joinMr(d.byMission.map(m => `${m.name}, ${f(m.count)}`))}.`] : []),
    'त्यांचे स्थान प्रकाशित कक्षा-डेटावरून काढले जाते, त्यामुळे एखाद्या ठिकाणावरून कोणता उपग्रह जात आहे हे कळते.',
  ] : [MR.none('उपग्रहां')],
  quakes: (d, f) => d.total ? [
    'आता भूकंप.',
    `नकाशावर अलीकडचे ${f(d.total)} भूकंप नोंदले आहेत${d.india ? `, त्यापैकी ${f(d.india)} भारताच्या राष्ट्रीय भूकंपशास्त्र केंद्राने नोंदवले आहेत` : ''}.`,
    ...(d.strongest[0] ? [`सर्वात तीव्र भूकंप ${d.strongest[0].magnitude.toFixed(1)} तीव्रतेचा आहे${d.strongest[0].place ? `, ${d.strongest[0].place} जवळ` : ''}.`] : []),
    ...(d.strongest.length > 1 ? [`याशिवाय ${joinMr(d.strongest.slice(1).map(q => `${q.magnitude.toFixed(1)} तीव्रता${q.place ? `, ${q.place} जवळ` : ''}`))} हे धक्केही लक्षात घेण्यासारखे आहेत.`] : []),
    d.strong ? `यापैकी ${f(d.strong)} भूकंप पाच किंवा त्याहून अधिक तीव्रतेचे आहेत, जे दूरपर्यंत जाणवू शकतात आणि जवळपास नुकसान करू शकतात.` : 'यापैकी कोणताही पाच किंवा त्याहून अधिक तीव्रतेचा नाही, त्यामुळे मोठ्या नुकसानीची शक्यता कमी आहे.',
  ] : [MR.none('भूकंपां')],
  weather: (d, f) => (d.total || d.india || d.disasters) ? [
    'आता हवामान आणि नैसर्गिक आपत्ती पाहूया.',
    ...(d.total ? [`सध्या ${f(d.total)} हवामान आणि आपत्तीचे इशारे सक्रिय आहेत${d.severe ? `, त्यापैकी ${f(d.severe)} गंभीर आहेत` : ''}.`] : []),
    ...(d.byType.length ? [`बहुतेक इशारे यांबद्दल आहेत: ${joinMr(d.byType.map(t => MR.term(t.name)))}.`] : []),
    ...d.worst.map(h => `एक ${MR.term(h.severity) || 'महत्त्वाचा'} इशारा: ${h.title}${h.area && !h.title.includes(h.area) ? `, ${h.area} मध्ये` : ''}.`),
    ...(d.india ? [`भारतासाठी, राष्ट्रीय इशारा प्रणालीत ${f(d.india)} इशारे सक्रिय आहेत.`] : []),
    ...d.indiaTop.slice(0, 2).map(h => `${h.area || 'भारत'} मध्ये: ${h.title || MR.term(h.type)}.`),
    ...(d.disasters ? [`जागतिक आपत्ती प्रणाली GDACS देखील पूर, चक्रीवादळ आणि ज्वालामुखी अशा ${f(d.disasters)} घटनांवर लक्ष ठेवून आहे.`] : []),
  ] : [MR.none('हवामाना')],
  fires: (d, f) => d.total ? [
    'आता आगीबद्दल.',
    `नासाच्या उपग्रहांनी ${f(d.total)} ठिकाणी सक्रिय आग शोधली आहे${d.intense ? `, त्यापैकी ${f(d.intense)} ठिकाणी आग तीव्र आहे` : ''}.`,
    'मोठे समूह वणवा किंवा शेतातील पाचट जाळण्याचे लक्षण असू शकतात, आणि त्यांचा हवेच्या गुणवत्तेवरही परिणाम होतो.',
  ] : [MR.none('आगी')],
  conflicts: (d, f) => d.total ? [
    'आता संघर्ष.',
    `नकाशावर संघर्षाच्या ${f(d.total)} घटना आहेत${d.fatalities ? `, ज्यात सुमारे ${f(d.fatalities)} मृत्यू नोंदवले गेले आहेत` : ''}.`,
    ...(d.topCountries.length ? [`सर्वाधिक प्रभावित ठिकाणे आहेत ${joinMr(d.topCountries.map(c => c.name))}.`] : []),
    'ही माहिती संघर्ष डेटाबेस आणि बातम्यांमधून येते, त्यामुळे एखाद्या घटनेकडे थोड्या सावधगिरीने पाहा.',
  ] : [MR.none('संघर्षा')],
  cyber: (d, f) => d.total ? [
    'आणि आता सायबर जग.',
    `स्कंदमध्ये मालवेअरचे ${f(d.total)} सक्रिय कमांड सर्व्हर नोंदलेले आहेत.`,
    ...(d.topFamilies.length ? [`सर्वात सामान्य मालवेअर आहेत ${joinMr(d.topFamilies.map(c => c.name))}.`] : []),
    ...(d.topCountries.length ? [`यातील बहुतेक ${joinMr(d.topCountries.map(c => c.name))} येथे होस्ट केलेले आहेत. हे फक्त सर्व्हरचे ठिकाण आहे, त्यामागे कोण आहे हे नाही.`] : []),
  ] : [MR.none('सायबर धोक्यां')],
  space: kp => kp === null ? ['सध्या अवकाश हवामानाचे कोणतेही वाचन उपलब्ध नाही.'] : [
    'अवकाश हवामानावर एक नजर.',
    `भू-चुंबकीय निर्देशांक, म्हणजे K p, सध्या ${kp} आहे.`,
    ['ही शांत स्थिती आहे, GPS आणि रेडिओ नेहमीप्रमाणे चालतील.', 'स्थिती थोडी अस्थिर आहे, लांब पल्ल्याच्या रेडिओमध्ये थोडा व्यत्यय येऊ शकतो.', 'हे भू-चुंबकीय वादळ आहे. GPS ची अचूकता आणि हाय-फ्रिक्वेन्सी रेडिओवर परिणाम होऊ शकतो.', 'हे तीव्र वादळ आहे. GPS मध्ये चुका, रेडिओ ब्लॅकआउट आणि वीज ग्रिडवर ताण येऊ शकतो.'][kpLevel(kp)],
  ],
  analysis: (d, f) => [
    'आता या आकड्यांचा अर्थ समजून घेऊया.',
    d.quakes.strong || d.weather.severe ? 'सध्या सर्वात मोठी चिंता नैसर्गिक आपत्तींची आहे, त्यामुळे आधी भूकंप आणि हवामानाचे थर पाहा.' : 'नैसर्गिक आपत्तींच्या बाबतीत सध्या परिस्थिती बरीच शांत आहे.',
    ...(d.flights.total && d.ships.total ? [`हवाई आणि सागरी वाहतूक सक्रिय आहे, ${f(d.flights.total)} विमाने आणि ${f(d.ships.total)} जहाजे फिरत आहेत.`] : []),
    ...(d.conflicts.total ? [`संघर्षाची हालचाल ${joinMr(d.conflicts.topCountries.map(c => c.name)) || 'काही भागां'} मध्ये केंद्रित आहे.`] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['अवकाश हवामान वादळी आहे, ज्याचा दिशादर्शन आणि संपर्कावर नकळत परिणाम होऊ शकतो.'] : []),
  ],
  precautions: d => [
    'काही खबरदारी.',
    ...(d.quakes.strong ? ['तीव्र भूकंपाच्या भागात काही दिवस आफ्टरशॉक येऊ शकतात. खराब झालेल्या इमारतींपासून दूर राहा आणि स्थानिक सूचनांचे पालन करा.'] : []),
    ...(d.weather.severe || d.weather.india ? ['जिथे गंभीर हवामान इशारा आहे, तिथे भारतीय हवामान विभाग किंवा स्थानिक प्रशासनाच्या सूचना पाळा, मुसळधार पावसात किंवा वादळात प्रवास टाळा, आणि फोन चार्ज ठेवा.'] : []),
    ...(d.fires.intense ? ['मोठ्या आगीजवळ धूर असल्यास खिडक्या बंद ठेवा आणि बाहेर कमी जा.'] : []),
    ...(d.conflicts.total ? ['कोणत्याही संघर्षग्रस्त भागात जाण्यापूर्वी सरकारची प्रवास सूचना नक्की पाहा.'] : []),
    ...(d.cyber.total ? ['सायबर सुरक्षेसाठी तुमची उपकरणे अपडेट ठेवा, आणि अनोळखी लिंक किंवा अटॅचमेंट उघडू नका.'] : []),
    ...(d.kp !== null && d.kp >= 5 ? ['भू-चुंबकीय वादळाच्या काळात फक्त GPS वर अवलंबून दिशादर्शन करू नका.'] : []),
    'आणि कोणत्याही आपत्कालीन परिस्थितीत भारतात 112 वर कॉल करा.',
  ],
  watch: p => p.length ? [`सध्या या ठिकाणी विशेष काळजी घेण्याची गरज आहे: ${joinMr(p)}.`] : ['सध्या कोणतेही एक ठिकाण विशेष धोकादायक दिसत नाही.'],
  term: s => MR_TERMS[s.toLowerCase()] ?? s,
};

/* ─────────────────────────── Short briefings (other built-in languages) ─────────────────────────── */

interface Short {
  /** SKANDA's full form and Arthamind, in this language. */
  identity: string;
  intro: string;
  flights: (n: string, mil: string) => string;
  ships: (n: string) => string;
  satellites: (n: string) => string;
  quakes: (n: string) => string;
  strongest: (m: string, place: string) => string;
  fires: (n: string) => string;
  weather: (n: string) => string;
  conflicts: (n: string) => string;
  cyber: (n: string) => string;
  kp: (k: string) => string;
  help: string;
  empty: string;
}

const SHORT: Record<string, Short> = {
  es: {
    identity: 'SKANDA, Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, forma parte de Arthamind, la plataforma de inteligencia financiera con IA de Artha Bench.',
    intro: 'Análisis en directo.',
    flights: (n, m) => `Seguimos ${n} aeronaves${m !== '0' ? `, ${m} de ellas militares` : ''}.`,
    ships: n => `${n} buques en el mar.`, satellites: n => `${n} satélites en órbita.`, quakes: n => `${n} terremotos recientes.`,
    strongest: (m, p) => `El más fuerte es de magnitud ${m}${p ? ` cerca de ${p}` : ''}.`,
    fires: n => `${n} focos de incendio activos.`, weather: n => `${n} alertas de tiempo severo.`, conflicts: n => `${n} eventos de conflicto registrados.`,
    cyber: n => `${n} indicadores de amenazas cibernéticas.`, kp: k => `La actividad geomagnética es K p ${k}.`,
    help: 'Para qué sirve: las alertas de terremotos y de tiempo ayudan en la respuesta a desastres, los buques y vuelos en la logística y los viajes, y las capas de conflicto y ciberseguridad en la evaluación de riesgos.',
    empty: 'Los datos en directo aún se están cargando. Pregúntame de nuevo en un momento.',
  },
  fr: {
    identity: 'SKANDA, Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, fait partie d’Arthamind, la plateforme d’intelligence financière par IA d’Artha Bench.',
    intro: 'Analyse en direct.',
    flights: (n, m) => `${n} aéronefs suivis${m !== '0' ? `, dont ${m} militaires` : ''}.`,
    ships: n => `${n} navires en mer.`, satellites: n => `${n} satellites en orbite.`, quakes: n => `${n} séismes récents.`,
    strongest: (m, p) => `Le plus fort est de magnitude ${m}${p ? ` près de ${p}` : ''}.`,
    fires: n => `${n} incendies actifs détectés.`, weather: n => `${n} alertes météo sévères.`, conflicts: n => `${n} événements de conflit signalés.`,
    cyber: n => `${n} indicateurs de cybermenace.`, kp: k => `L’activité géomagnétique est de K p ${k}.`,
    help: 'À quoi cela sert : les alertes séismes et météo aident à la réponse aux catastrophes, les navires et les vols à la logistique et aux voyages, et les couches conflits et cyber à l’évaluation des risques.',
    empty: 'Les données en direct sont en cours de chargement. Reposez la question dans un instant.',
  },
  de: {
    identity: 'SKANDA, Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, ist Teil von Arthamind, der KI-gestützten Finanzintelligenz-Plattform von Artha Bench.',
    intro: 'Live-Analyse.',
    flights: (n, m) => `${n} Flugzeuge werden verfolgt${m !== '0' ? `, davon ${m} militärisch` : ''}.`,
    ships: n => `${n} Schiffe auf See.`, satellites: n => `${n} Satelliten im Orbit.`, quakes: n => `${n} aktuelle Erdbeben.`,
    strongest: (m, p) => `Das stärkste hat die Magnitude ${m}${p ? ` nahe ${p}` : ''}.`,
    fires: n => `${n} aktive Brandherde erkannt.`, weather: n => `${n} Unwetterwarnungen.`, conflicts: n => `${n} gemeldete Konfliktereignisse.`,
    cyber: n => `${n} Hinweise auf Cyberbedrohungen.`, kp: k => `Die geomagnetische Aktivität liegt bei K p ${k}.`,
    help: 'Wobei das hilft: Erdbeben- und Wetterwarnungen unterstützen den Katastrophenschutz, Schiffe und Flüge die Logistik- und Reiseplanung, und die Konflikt- und Cyber-Ebenen die Risikobewertung.',
    empty: 'Die Live-Daten werden noch geladen. Frag mich gleich noch einmal.',
  },
  pt: {
    identity: 'SKANDA, Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, faz parte do Arthamind, a plataforma de inteligência financeira com IA da Artha Bench.',
    intro: 'Análise ao vivo.',
    flights: (n, m) => `Acompanhando ${n} aeronaves${m !== '0' ? `, ${m} delas militares` : ''}.`,
    ships: n => `${n} navios no mar.`, satellites: n => `${n} satélites em órbita.`, quakes: n => `${n} terremotos recentes.`,
    strongest: (m, p) => `O mais forte tem magnitude ${m}${p ? ` perto de ${p}` : ''}.`,
    fires: n => `${n} focos de incêndio ativos.`, weather: n => `${n} alertas de tempo severo.`, conflicts: n => `${n} eventos de conflito registrados.`,
    cyber: n => `${n} indicadores de ameaças cibernéticas.`, kp: k => `A atividade geomagnética é K p ${k}.`,
    help: 'Como isso ajuda: alertas de terremoto e de tempo apoiam a resposta a desastres, navios e voos ajudam na logística e no planejamento de viagens, e as camadas de conflito e cibersegurança apoiam a avaliação de riscos.',
    empty: 'Os dados ao vivo ainda estão carregando. Pergunte de novo em um instante.',
  },
  ru: {
    identity: 'SKANDA, Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, входит в Arthamind, платформу финансовой аналитики на основе ИИ от Artha Bench.',
    intro: 'Оперативный анализ.',
    flights: (n, m) => `Отслеживается воздушных судов: ${n}${m !== '0' ? `, из них военных: ${m}` : ''}.`,
    ships: n => `Судов в море: ${n}.`, satellites: n => `Спутников на орбите: ${n}.`, quakes: n => `Недавних землетрясений: ${n}.`,
    strongest: (m, p) => `Самое сильное магнитудой ${m}${p ? `, район: ${p}` : ''}.`,
    fires: n => `Активных очагов пожаров: ${n}.`, weather: n => `Предупреждений о непогоде: ${n}.`, conflicts: n => `Зарегистрировано конфликтных событий: ${n}.`,
    cyber: n => `Признаков киберугроз: ${n}.`, kp: k => `Геомагнитная активность: K p ${k}.`,
    help: 'Чем это полезно: предупреждения о землетрясениях и погоде помогают при ликвидации бедствий, суда и рейсы — в логистике и планировании поездок, а слои конфликтов и киберугроз — в оценке рисков.',
    empty: 'Оперативные данные ещё загружаются. Спросите чуть позже.',
  },
  ar: {
    identity: 'سكاندا، Spatio-temporal Knowledge Aggregation Network for Detection and Analysis، جزء من Arthamind، منصة الذكاء المالي المدعومة بالذكاء الاصطناعي من Artha Bench.',
    intro: 'تحليل مباشر.',
    flights: (n, m) => `نتتبع ${n} طائرة${m !== '0' ? `، منها ${m} عسكرية` : ''}.`,
    ships: n => `${n} سفينة في البحر.`, satellites: n => `${n} قمرًا صناعيًا في المدار.`, quakes: n => `${n} زلزالًا حديثًا.`,
    strongest: (m, p) => `أقواها بقوة ${m}${p ? ` قرب ${p}` : ''}.`,
    fires: n => `${n} حريقًا نشطًا مرصودًا.`, weather: n => `${n} تنبيهًا لطقس شديد.`, conflicts: n => `${n} حدثًا من أحداث النزاع.`,
    cyber: n => `${n} مؤشرًا لتهديدات سيبرانية.`, kp: k => `النشاط المغناطيسي الأرضي K p ${k}.`,
    help: 'كيف يفيد ذلك: تنبيهات الزلازل والطقس تدعم الاستجابة للكوارث، والسفن والرحلات تساعد في الخدمات اللوجستية وتخطيط السفر، وطبقات النزاعات والأمن السيبراني تدعم تقييم المخاطر.',
    empty: 'البيانات المباشرة ما زالت قيد التحميل. اسألني مرة أخرى بعد قليل.',
  },
  zh: {
    identity: 'SKANDA，全称 Spatio-temporal Knowledge Aggregation Network for Detection and Analysis，是 Artha Bench 旗下 AI 金融情报平台 Arthamind 的一部分。',
    intro: '实时分析。',
    flights: (n, m) => `正在追踪 ${n} 架飞机${m !== '0' ? `，其中军用飞机 ${m} 架` : ''}。`,
    ships: n => `海上船只 ${n} 艘。`, satellites: n => `在轨卫星 ${n} 颗。`, quakes: n => `近期地震 ${n} 次。`,
    strongest: (m, p) => `最强一次为 ${m} 级${p ? `，位于 ${p} 附近` : ''}。`,
    fires: n => `检测到活跃火点 ${n} 处。`, weather: n => `恶劣天气预警 ${n} 条。`, conflicts: n => `冲突事件 ${n} 起。`,
    cyber: n => `网络威胁指标 ${n} 个。`, kp: k => `地磁活动指数 K p ${k}。`,
    help: '用途：地震和天气预警可支持灾害应对，船舶和航班信息有助于物流与出行规划，冲突和网络安全图层可用于风险评估。',
    empty: '实时数据仍在加载，请稍后再问。',
  },
  ja: {
    identity: 'SKANDA（Spatio-temporal Knowledge Aggregation Network for Detection and Analysis）は、Artha Bench の AI 金融インテリジェンス・プラットフォーム Arthamind の一部です。',
    intro: 'ライブ分析。',
    flights: (n, m) => `${n} 機の航空機を追跡中${m !== '0' ? `、うち軍用機は ${m} 機` : ''}。`,
    ships: n => `海上の船舶は ${n} 隻。`, satellites: n => `軌道上の衛星は ${n} 基。`, quakes: n => `最近の地震は ${n} 件。`,
    strongest: (m, p) => `最大はマグニチュード ${m}${p ? `、${p} 付近` : ''}。`,
    fires: n => `活動中の火災を ${n} 件検知。`, weather: n => `荒天警報は ${n} 件。`, conflicts: n => `紛争関連の出来事は ${n} 件。`,
    cyber: n => `サイバー脅威の指標は ${n} 件。`, kp: k => `地磁気活動は K p ${k}。`,
    help: '活用方法：地震と気象の警報は災害対応に、船舶と航空便は物流や旅行の計画に、紛争とサイバーのレイヤーはリスク評価に役立ちます。',
    empty: 'ライブデータを読み込み中です。少ししてからもう一度聞いてください。',
  },
};

const DETAILED: Record<string, Detailed> = { en: EN, hi: HI, mr: MR };

function formatter(code: string): F {
  let nf: Intl.NumberFormat;
  try { nf = new Intl.NumberFormat(code); } catch { nf = new Intl.NumberFormat('en-US'); }
  return n => nf.format(n);
}

/** The places that need care: strong quakes, severe weather, India alerts, conflict hot spots. */
export function placesToWatch(d: LiveDigest): string[] {
  const out: string[] = [];
  for (const q of d.quakes.strongest) if (q.magnitude >= 5 && q.place) out.push(q.place);
  for (const h of d.weather.worst) if (h.area || h.title) out.push(h.area || h.title);
  for (const h of d.weather.indiaTop) if (rank(h.severity) >= 2 && h.area) out.push(h.area);
  for (const c of d.conflicts.topCountries) out.push(c.name);
  return [...new Set(out.map(s => s.trim()).filter(Boolean))].slice(0, 6);
}

function featureLive(p: Detailed, s: Feature, d: LiveDigest, f: F, line: LineFor): string[] {
  switch (s) {
    case 'markets': return p.markets(d.markets, d, f, line);
    case 'flights': return p.flights(d.flights, f);
    case 'ships': return p.ships(d.ships, f);
    case 'satellites': return p.satellites(d.satellites, f);
    case 'quakes': return p.quakes(d.quakes, f);
    case 'weather': return p.weather(d.weather, f);
    case 'fires': return p.fires(d.fires, f);
    case 'conflicts': return p.conflicts(d.conflicts, f);
    case 'cyber': return p.cyber(d.cyber, f);
    case 'space': return p.space(d.kp);
  }
}

/** True when no event feed has loaded yet. */
function empty(d: LiveDigest): boolean {
  return !d.flights.total && !d.ships.total && !d.satellites.total && !d.quakes.total && !d.weather.total && !d.weather.india && !d.fires.total && !d.conflicts.total && !d.cyber.total;
}

function marketLines(p: Detailed, d: LiveDigest, code: string): LineFor {
  let pf: Intl.NumberFormat;
  try { pf = new Intl.NumberFormat(code, { maximumFractionDigits: 2 }); } catch { pf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }); }
  return keys => keys.flatMap(k => {
    const q = d.markets.quotes.find(x => x.key === k);
    if (!q) return [];
    const unit = MARKET_KEYS.find(m => m.key === k)!.unit;
    return [p.marketLine(p.marketName[k], unit === 'none' || q.price === null ? null : pf.format(q.price), unit, q.change)];
  });
}

/**
 * Spoken sentences for one insight, in paragraphs (a pause goes between them).
 * Every insight opens with SKANDA's full form and its place in Arthamind.
 * `code` picks the language; languages without built-in phrases fall back to English.
 */
export function briefing(section: Section, d: LiveDigest, code: string): string[][] {
  const base = code.split('-')[0].toLowerCase();
  const f = formatter(DETAILED[base] || SHORT[base] ? code : 'en-IN');
  const p = DETAILED[base];
  if (!p) return [shortSentences(SHORT[base] ?? SHORT.es, section, d, f)];
  const line = marketLines(p, d, DETAILED[base] ? code : 'en-IN');

  if (section !== 'overall') {
    const open = [...p.identity, p.topicIntro(p.sectionTitle[section])];
    const body: string[][] = (() => {
      switch (section) {
        case 'about': return [p.about];
        case 'help': return [p.help];
        case 'tech': return [p.tech, p.limitations];
        case 'data': return [p.data, (FEATURES as readonly Feature[]).map(x => p.profiles[x].source), [p.freeNote], p.limitations];
        default: {
          const pr = p.profiles[section];
          return [[pr.what, pr.who, pr.problem], [pr.source, p.freeNote], featureLive(p, section, d, f, line).slice(section === 'markets' ? 1 : 0), ...(section === 'markets' ? [p.disclaimer] : [])];
        }
      }
    })();
    return [open, ...body].filter(x => x.length);
  }

  const events: Feature[] = ['flights', 'ships', 'satellites', 'quakes', 'weather', 'fires', 'conflicts', 'cyber', 'space'];
  return [
    [...p.identity, p.overallIntro],
    p.about,
    p.help,
    ...(empty(d) ? [[p.none(p === HI ? 'फ़ीड' : p === MR ? 'फीड' : 'feed')]] : events.map(s => {
      const live = featureLive(p, s, d, f, line);
      return live.length > 1 ? [...live, p.profiles[s].who] : live;
    })),
    p.markets(d.markets, d, f, line),
    p.disclaimer,
    p.tech.slice(0, 6),
    p.analysis(d, f),
    [...p.watch(placesToWatch(d)), ...p.precautions(d).slice(0, 1)],
    p.precautions(d).slice(1),
    p.limitations,
    [p.freeNote, p.closing],
  ].filter(x => x.length);
}

function shortSentences(p: Short, section: Section, d: LiveDigest, f: F): string[] {
  const out: string[] = [];
  const want = (s: Section) => section === 'overall' || section === s;
  if (want('flights') && d.flights.total) out.push(p.flights(f(d.flights.total), f(d.flights.military)));
  if (want('ships') && d.ships.total) out.push(p.ships(f(d.ships.total)));
  if (want('satellites') && d.satellites.total) out.push(p.satellites(f(d.satellites.total)));
  if (want('quakes') && d.quakes.total) {
    out.push(p.quakes(f(d.quakes.total)));
    if (d.quakes.strongest[0]) out.push(p.strongest(d.quakes.strongest[0].magnitude.toFixed(1), d.quakes.strongest[0].place));
  }
  if (want('fires') && d.fires.total) out.push(p.fires(f(d.fires.total)));
  if (want('weather') && (d.weather.total || d.weather.india)) out.push(p.weather(f(d.weather.total + d.weather.india)));
  if (want('conflicts') && d.conflicts.total) out.push(p.conflicts(f(d.conflicts.total)));
  if (want('cyber') && d.cyber.total) out.push(p.cyber(f(d.cyber.total)));
  if (want('space') && d.kp !== null) out.push(p.kp(String(d.kp)));
  if (!out.length) return ['about', 'help', 'tech', 'data', 'markets'].includes(section) ? [p.identity, p.help] : [p.identity, p.empty];
  return [p.identity, p.intro, ...out, p.help];
}

/** Topic titles for the buttons, in the panel's language (English where there is none). */
export function sectionTitle(section: Section, code: string): string {
  const p = DETAILED[code.split('-')[0].toLowerCase()] ?? EN;
  return section === 'overall' ? p.overallLabel : p.sectionTitle[section];
}

/** Words that point a spoken question at one section, in English, Hindi and Marathi (and a few more). */
const SECTION_WORDS: [Exclude<Section, 'overall'>, RegExp][] = [
  ['flights', /flight|plane|aircraft|airport|jet|उड़ान|उड्डाण|विमान|vuelo|avi[oó]n|flug|самол|飞机|航班|飛行機/i],
  ['ships', /ship|vessel|boat|maritime|port|जहाज़|जहाज|जहाजे|बंदर|barco|buque|navire|schiff|судн|船/i],
  ['satellites', /satellite|orbit|उपग्रह|sat[eé]lit|спутник|卫星|衛星/i],
  ['quakes', /quake|earthquake|seismic|भूकंप|terremoto|s[eé]isme|erdbeben|землетряс|地震/i],
  ['weather', /weather|storm|cyclone|rain|flood|मौसम|हवामान|तूफ़ान|वादळ|चक्रवात|चक्रीवादळ|बारिश|पाऊस|बाढ़|पूर|tiempo|m[eé]t[eé]o|wetter|погод|天气|天気/i],
  ['fires', /fire|wildfire|आग|वणवा|incendi|feuer|пожар|火/i],
  ['conflicts', /conflict|war|attack|संघर्ष|युद्ध|conflicto|guerre|krieg|конфликт|冲突|紛争/i],
  ['cyber', /cyber|hack|malware|साइबर|सायबर|ciber|кибер|网络|サイバー/i],
  ['space', /solar|geomagnetic|space weather|aurora|सौर|अंतरिक्ष|अवकाश|солнеч|太阳|太陽/i],
  ['markets', /market|stock|share|price|oil|gold|rupee|nifty|sensex|finance|invest|बाज़ार|बाजार|शेयर|तेल|सोना|सोने|रुपया|रुपये|निवेश|गुंतवणूक/i],
  ['tech', /how (does|do) (it|skanda) work|technical|technology|different|तकनीक|तंत्रज्ञान|कैसे काम|कसे काम|अलग|वेगळे/i],
  ['help', /who (does it|can it) help|how (does|can) it help|benefit|मदद|मदत|फ़ायदा|फायदा/i],
  ['data', /data|source|limitation|how (does|do) .*work|डेटा|स्रोत|सीमा|मर्यादा/i],
  ['about', /what is skanda|use of|purpose|help|स्कंद क्या|उपयोग|फ़ायदा|उपयोग काय|कशासाठी/i],
];

/** Which insight a spoken question is about ('overall' when it names none). */
export function sectionForQuestion(question: string): Section {
  return SECTION_WORDS.find(([, re]) => re.test(question))?.[0] ?? 'overall';
}

/** The digest as plain lines, for the AI prompt. */
export function digestLines(d: LiveDigest): string {
  const names = (a: Named[]) => a.map(x => `${x.name} (${x.count})`).join(', ') || 'none';
  const lines = [
    `Aircraft: ${d.flights.total} total; commercial ${d.flights.commercial}, private ${d.flights.private}, business jets ${d.flights.jets}, military ${d.flights.military}; airborne ${d.flights.airborne}, on ground ${d.flights.grounded}; average altitude ${d.flights.avgAltitudeKm ?? 'n/a'} km; top airline codes ${names(d.flights.topAirlines)}`,
    `Ships (AIS): ${d.ships.total}; by type ${names(d.ships.byType)}; top destinations ${names(d.ships.topDestinations)}`,
    `Satellites: ${d.satellites.total}; by mission ${names(d.satellites.byMission)}`,
    `Earthquakes: ${d.quakes.total} (India NCS ${d.quakes.india}); magnitude 5+ ${d.quakes.strong}; strongest ${d.quakes.strongest.map(q => `M${q.magnitude.toFixed(1)}${q.place ? ` near ${q.place}` : ''}`).join('; ') || 'none'}`,
    `Weather and hazard warnings: ${d.weather.total}; severe ${d.weather.severe}; by type ${names(d.weather.byType)}; notable ${d.weather.worst.map(h => `${h.severity} ${h.title}${h.area ? ` (${h.area})` : ''}`).join('; ') || 'none'}`,
    `India alerts (NDMA SACHET): ${d.weather.india}; ${d.weather.indiaTop.map(h => `${h.severity} ${h.title || h.type}${h.area ? ` in ${h.area}` : ''}`).join('; ') || 'none'}`,
    `GDACS disaster events: ${d.weather.disasters}`,
    `Active fires (NASA FIRMS): ${d.fires.total}; intense ${d.fires.intense}`,
    `Conflict events: ${d.conflicts.total}; reported deaths ${d.conflicts.fatalities}; top countries ${names(d.conflicts.topCountries)}`,
    `Malware command servers: ${d.cyber.total}; families ${names(d.cyber.topFamilies)}; hosted in ${names(d.cyber.topCountries)}`,
    `News reports: ${d.news.total}${d.news.headlines.length ? `; headlines ${d.news.headlines.map(h => `"${h}"`).join('; ')}` : ''}`,
    `Geomagnetic Kp index: ${d.kp ?? 'no reading'}`,
    `Markets (price, change today %): ${d.markets.quotes.map(q => `${MARKET_KEYS.find(m => m.key === q.key)!.name} ${q.price ?? 'n/a'} (${q.change === null ? 'n/a' : `${q.change > 0 ? '+' : ''}${q.change.toFixed(2)}%`})`).join('; ') || 'not loaded'}; US defence shares average ${d.markets.defence === null ? 'n/a' : `${d.markets.defence}%`}; supply-chain alerts ${d.markets.alerts}`,
    `Places needing care: ${placesToWatch(d).join(', ') || 'none stand out'}`,
  ];
  return lines.join('\n');
}

/** Splits text into sentences for speaking one at a time (handles । and other scripts' stops). */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?।॥。！？؟])\s+/)
    .map(s => s.trim())
    .filter(Boolean);
}
