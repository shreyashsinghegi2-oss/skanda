/**
 * SKANDA Voice: spoken briefings of what the console is showing right now.
 *
 * `digestLive` reads the live data the console already holds (nothing is
 * fetched here) into a digest: counts, the biggest events, and the places
 * that need care. `briefing` turns one section of it (a feature such as
 * flights or weather, the platform overview, or the overall briefing) into
 * spoken sentences. The sentences are written to be said, not read: short,
 * conversational, one idea each, so the speaker can pause between them.
 *
 * English, Hindi and Marathi have the full, detailed briefings. The other
 * built-in languages get the short version. With the reader's own AI key the
 * console asks /api/ai/voice instead, which answers in any listed language.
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

/** What a briefing button covers. */
export const SECTIONS = ['overall', 'about', 'flights', 'ships', 'satellites', 'quakes', 'weather', 'fires', 'conflicts', 'cyber', 'space', 'data'] as const;
export type Section = typeof SECTIONS[number];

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
    kp: num(spaceWeather?.kp_index),
  };
}

/* ─────────────────────────── Detailed briefings (en, hi, mr) ─────────────────────────── */

type F = (n: number) => string;
interface Detailed {
  opening: string;
  closing: string;
  about: string[];
  data: string[];
  limitations: string[];
  sectionTitle: Record<Exclude<Section, 'overall'>, string>;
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
  opening: 'Hello, this is SKANDA. Here is your live briefing.',
  closing: 'That is the picture right now. Ask me about any part of it, any time.',
  about: [
    'First, what SKANDA is for.',
    'SKANDA is a live picture of the world, built only from open, public data.',
    'It brings flights, ships, satellites, earthquakes, weather warnings, fires, conflicts and cyber threats onto one globe.',
    'So instead of opening ten different websites, you see everything together, in one place, as it happens.',
    'That helps in real ways. Disaster teams can see an earthquake or a cyclone and the roads, ports and flights around it.',
    'Travellers and logistics teams can check delays, storms and risky regions before they move.',
    'And students and researchers can study how events connect, using data that anyone can check.',
  ],
  data: [
    'Now, how the data is put together.',
    'Every feed comes from a public source, like flight trackers, AIS ship receivers, the U.S. Geological Survey, NASA fire satellites, GDACS and India\'s own alert services.',
    'Each source has its own small service in SKANDA that cleans the data into one common shape: a place, a time, a type and a few details.',
    'Those shapes become map layers, and you can switch each layer on or off from the left side.',
    'The data refreshes on its own every few minutes, and anything curated, delayed or approximate is marked that way on screen.',
  ],
  limitations: [
    'A few honest limitations.',
    'Some feeds are delayed by a few minutes, and ship coverage depends on volunteer receivers, so the open ocean and parts of India have gaps.',
    'Conflict events come partly from news reports, so a few may be unconfirmed or counted twice.',
    'Satellite positions are calculated from orbit data, not seen directly.',
    'So please use SKANDA for awareness and research, and always confirm with official sources before any safety decision.',
  ],
  sectionTitle: { about: 'About SKANDA', flights: 'Flights', ships: 'Ships', satellites: 'Satellites', quakes: 'Earthquakes', weather: 'Weather and disasters', fires: 'Fires', conflicts: 'Conflicts', cyber: 'Cyber threats', space: 'Space weather', data: 'How the data works' },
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
  opening: 'नमस्ते, मैं स्कंद हूँ। यह रही आपकी लाइव ब्रीफ़िंग।',
  closing: 'तो अभी की तस्वीर यह है। किसी भी हिस्से के बारे में आप कभी भी पूछ सकते हैं।',
  about: [
    'सबसे पहले, स्कंद किस काम आता है।',
    'स्कंद दुनिया की एक लाइव तस्वीर है, जो सिर्फ़ खुले और सार्वजनिक डेटा से बनी है।',
    'यह उड़ानें, जहाज़, उपग्रह, भूकंप, मौसम की चेतावनियाँ, आग, संघर्ष और साइबर ख़तरे, सब कुछ एक ही ग्लोब पर दिखाता है।',
    'यानी दस अलग-अलग वेबसाइटें खोलने की ज़रूरत नहीं, सब कुछ एक जगह, उसी समय दिखता है।',
    'इससे असली मदद मिलती है। आपदा राहत टीमें भूकंप या चक्रवात के साथ-साथ आसपास की सड़कें, बंदरगाह और उड़ानें भी देख सकती हैं।',
    'यात्री और लॉजिस्टिक्स टीमें निकलने से पहले देरी, तूफ़ान और जोखिम वाले इलाक़े जाँच सकती हैं।',
    'और छात्र और शोधकर्ता ऐसे डेटा से घटनाओं के आपसी संबंध समझ सकते हैं, जिसे कोई भी जाँच सकता है।',
  ],
  data: [
    'अब, यह डेटा कैसे जुड़ता है।',
    'हर फ़ीड एक सार्वजनिक स्रोत से आती है, जैसे फ़्लाइट ट्रैकर, जहाज़ों के AIS रिसीवर, अमेरिकी भूवैज्ञानिक सर्वेक्षण, नासा के फ़ायर उपग्रह, GDACS और भारत की अपनी चेतावनी सेवाएँ।',
    'स्कंद में हर स्रोत की अपनी छोटी सेवा है, जो डेटा को साफ़ करके एक ही रूप में लाती है: जगह, समय, प्रकार और कुछ ज़रूरी बातें।',
    'यही रूप नक़्शे की परतें बनते हैं, जिन्हें आप बाईं तरफ़ से चालू या बंद कर सकते हैं।',
    'डेटा हर कुछ मिनट में अपने-आप ताज़ा होता है, और जो जानकारी देर से आती है या अनुमानित है, उस पर स्क्रीन पर साफ़ निशान होता है।',
  ],
  limitations: [
    'कुछ सीमाएँ भी साफ़-साफ़ बता दूँ।',
    'कुछ फ़ीड कुछ मिनट देर से आती हैं, और जहाज़ों की जानकारी स्वयंसेवी रिसीवरों पर निर्भर है, इसलिए खुले समुद्र और भारत के कुछ हिस्सों में कमी रहती है।',
    'संघर्ष की कुछ घटनाएँ ख़बरों से आती हैं, इसलिए कुछ अपुष्ट या दोहराई हुई हो सकती हैं।',
    'उपग्रहों की जगह कक्षा के डेटा से गणना करके निकाली जाती है, सीधे देखी नहीं जाती।',
    'इसलिए स्कंद को जागरूकता और शोध के लिए इस्तेमाल करें, और सुरक्षा से जुड़ा कोई भी फ़ैसला लेने से पहले सरकारी स्रोत से ज़रूर पुष्टि करें।',
  ],
  sectionTitle: { about: 'स्कंद के बारे में', flights: 'उड़ानें', ships: 'जहाज़', satellites: 'उपग्रह', quakes: 'भूकंप', weather: 'मौसम और आपदाएँ', fires: 'आग', conflicts: 'संघर्ष', cyber: 'साइबर ख़तरे', space: 'अंतरिक्ष मौसम', data: 'डेटा कैसे काम करता है' },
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
  opening: 'नमस्कार, मी स्कंद. ही तुमची लाइव्ह ब्रीफिंग.',
  closing: 'तर सध्याचे चित्र असे आहे. यातील कोणत्याही भागाबद्दल तुम्ही कधीही विचारू शकता.',
  about: [
    'सर्वात आधी, स्कंद कशासाठी आहे.',
    'स्कंद हे जगाचे एक लाइव्ह चित्र आहे, जे फक्त खुल्या आणि सार्वजनिक डेटावर तयार केले आहे.',
    'विमाने, जहाजे, उपग्रह, भूकंप, हवामानाचे इशारे, आगी, संघर्ष आणि सायबर धोके, हे सगळे एकाच ग्लोबवर दिसतात.',
    'म्हणजे दहा वेगवेगळ्या वेबसाइट्स उघडण्याची गरज नाही, सगळे एकाच ठिकाणी, त्याच वेळी दिसते.',
    'याचा खरा उपयोग होतो. आपत्ती निवारण पथके भूकंप किंवा चक्रीवादळासोबतच आजूबाजूचे रस्ते, बंदरे आणि विमानेही पाहू शकतात.',
    'प्रवासी आणि लॉजिस्टिक्स टीम निघण्यापूर्वी उशीर, वादळे आणि धोकादायक भाग तपासू शकतात.',
    'आणि विद्यार्थी व संशोधक, कोणीही तपासू शकेल अशा डेटावरून घटनांमधील संबंध समजून घेऊ शकतात.',
  ],
  data: [
    'आता, हा डेटा कसा जोडला जातो.',
    'प्रत्येक फीड सार्वजनिक स्रोतातून येते, जसे फ्लाइट ट्रॅकर, जहाजांचे AIS रिसीव्हर, अमेरिकेचे भूवैज्ञानिक सर्वेक्षण, नासाचे फायर उपग्रह, GDACS आणि भारताच्या स्वतःच्या इशारा सेवा.',
    'स्कंदमध्ये प्रत्येक स्रोताची स्वतःची छोटी सेवा आहे, जी डेटा स्वच्छ करून एकाच स्वरूपात आणते: ठिकाण, वेळ, प्रकार आणि काही महत्त्वाचे तपशील.',
    'हेच स्वरूप नकाशाचे थर बनतात, जे तुम्ही डाव्या बाजूने चालू किंवा बंद करू शकता.',
    'डेटा दर काही मिनिटांनी आपोआप ताजा होतो, आणि जी माहिती उशिरा येते किंवा अंदाजे आहे, तिच्यावर स्क्रीनवर स्पष्ट खूण असते.',
  ],
  limitations: [
    'काही मर्यादाही स्पष्टपणे सांगतो.',
    'काही फीड काही मिनिटे उशिरा येतात, आणि जहाजांची माहिती स्वयंसेवी रिसीव्हरवर अवलंबून आहे, त्यामुळे खुल्या समुद्रात आणि भारताच्या काही भागांत माहिती अपुरी असते.',
    'संघर्षाच्या काही घटना बातम्यांमधून येतात, त्यामुळे काही अपुष्ट किंवा दुहेरी असू शकतात.',
    'उपग्रहांचे स्थान कक्षेच्या डेटावरून मोजले जाते, थेट पाहिले जात नाही.',
    'म्हणून स्कंदचा वापर जागरूकता आणि संशोधनासाठी करा, आणि सुरक्षेचा कोणताही निर्णय घेण्याआधी अधिकृत स्रोताकडून खात्री करून घ्या.',
  ],
  sectionTitle: { about: 'स्कंदबद्दल', flights: 'विमाने', ships: 'जहाजे', satellites: 'उपग्रह', quakes: 'भूकंप', weather: 'हवामान आणि आपत्ती', fires: 'आग', conflicts: 'संघर्ष', cyber: 'सायबर धोके', space: 'अवकाश हवामान', data: 'डेटा कसा काम करतो' },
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
    intro: 'Informe en directo de SKANDA.',
    flights: (n, m) => `Seguimos ${n} aeronaves${m !== '0' ? `, ${m} de ellas militares` : ''}.`,
    ships: n => `${n} buques en el mar.`, satellites: n => `${n} satélites en órbita.`, quakes: n => `${n} terremotos recientes.`,
    strongest: (m, p) => `El más fuerte es de magnitud ${m}${p ? ` cerca de ${p}` : ''}.`,
    fires: n => `${n} focos de incendio activos.`, weather: n => `${n} alertas de tiempo severo.`, conflicts: n => `${n} eventos de conflicto registrados.`,
    cyber: n => `${n} indicadores de amenazas cibernéticas.`, kp: k => `La actividad geomagnética es K p ${k}.`,
    help: 'Para qué sirve: las alertas de terremotos y de tiempo ayudan en la respuesta a desastres, los buques y vuelos en la logística y los viajes, y las capas de conflicto y ciberseguridad en la evaluación de riesgos.',
    empty: 'Los datos en directo aún se están cargando. Pregúntame de nuevo en un momento.',
  },
  fr: {
    intro: 'Point en direct de SKANDA.',
    flights: (n, m) => `${n} aéronefs suivis${m !== '0' ? `, dont ${m} militaires` : ''}.`,
    ships: n => `${n} navires en mer.`, satellites: n => `${n} satellites en orbite.`, quakes: n => `${n} séismes récents.`,
    strongest: (m, p) => `Le plus fort est de magnitude ${m}${p ? ` près de ${p}` : ''}.`,
    fires: n => `${n} incendies actifs détectés.`, weather: n => `${n} alertes météo sévères.`, conflicts: n => `${n} événements de conflit signalés.`,
    cyber: n => `${n} indicateurs de cybermenace.`, kp: k => `L’activité géomagnétique est de K p ${k}.`,
    help: 'À quoi cela sert : les alertes séismes et météo aident à la réponse aux catastrophes, les navires et les vols à la logistique et aux voyages, et les couches conflits et cyber à l’évaluation des risques.',
    empty: 'Les données en direct sont en cours de chargement. Reposez la question dans un instant.',
  },
  de: {
    intro: 'SKANDA Live-Lagebericht.',
    flights: (n, m) => `${n} Flugzeuge werden verfolgt${m !== '0' ? `, davon ${m} militärisch` : ''}.`,
    ships: n => `${n} Schiffe auf See.`, satellites: n => `${n} Satelliten im Orbit.`, quakes: n => `${n} aktuelle Erdbeben.`,
    strongest: (m, p) => `Das stärkste hat die Magnitude ${m}${p ? ` nahe ${p}` : ''}.`,
    fires: n => `${n} aktive Brandherde erkannt.`, weather: n => `${n} Unwetterwarnungen.`, conflicts: n => `${n} gemeldete Konfliktereignisse.`,
    cyber: n => `${n} Hinweise auf Cyberbedrohungen.`, kp: k => `Die geomagnetische Aktivität liegt bei K p ${k}.`,
    help: 'Wobei das hilft: Erdbeben- und Wetterwarnungen unterstützen den Katastrophenschutz, Schiffe und Flüge die Logistik- und Reiseplanung, und die Konflikt- und Cyber-Ebenen die Risikobewertung.',
    empty: 'Die Live-Daten werden noch geladen. Frag mich gleich noch einmal.',
  },
  pt: {
    intro: 'Boletim ao vivo do SKANDA.',
    flights: (n, m) => `Acompanhando ${n} aeronaves${m !== '0' ? `, ${m} delas militares` : ''}.`,
    ships: n => `${n} navios no mar.`, satellites: n => `${n} satélites em órbita.`, quakes: n => `${n} terremotos recentes.`,
    strongest: (m, p) => `O mais forte tem magnitude ${m}${p ? ` perto de ${p}` : ''}.`,
    fires: n => `${n} focos de incêndio ativos.`, weather: n => `${n} alertas de tempo severo.`, conflicts: n => `${n} eventos de conflito registrados.`,
    cyber: n => `${n} indicadores de ameaças cibernéticas.`, kp: k => `A atividade geomagnética é K p ${k}.`,
    help: 'Como isso ajuda: alertas de terremoto e de tempo apoiam a resposta a desastres, navios e voos ajudam na logística e no planejamento de viagens, e as camadas de conflito e cibersegurança apoiam a avaliação de riscos.',
    empty: 'Os dados ao vivo ainda estão carregando. Pergunte de novo em um instante.',
  },
  ru: {
    intro: 'Оперативная сводка SKANDA.',
    flights: (n, m) => `Отслеживается воздушных судов: ${n}${m !== '0' ? `, из них военных: ${m}` : ''}.`,
    ships: n => `Судов в море: ${n}.`, satellites: n => `Спутников на орбите: ${n}.`, quakes: n => `Недавних землетрясений: ${n}.`,
    strongest: (m, p) => `Самое сильное магнитудой ${m}${p ? `, район: ${p}` : ''}.`,
    fires: n => `Активных очагов пожаров: ${n}.`, weather: n => `Предупреждений о непогоде: ${n}.`, conflicts: n => `Зарегистрировано конфликтных событий: ${n}.`,
    cyber: n => `Признаков киберугроз: ${n}.`, kp: k => `Геомагнитная активность: K p ${k}.`,
    help: 'Чем это полезно: предупреждения о землетрясениях и погоде помогают при ликвидации бедствий, суда и рейсы — в логистике и планировании поездок, а слои конфликтов и киберугроз — в оценке рисков.',
    empty: 'Оперативные данные ещё загружаются. Спросите чуть позже.',
  },
  ar: {
    intro: 'موجز سكاندا المباشر.',
    flights: (n, m) => `نتتبع ${n} طائرة${m !== '0' ? `، منها ${m} عسكرية` : ''}.`,
    ships: n => `${n} سفينة في البحر.`, satellites: n => `${n} قمرًا صناعيًا في المدار.`, quakes: n => `${n} زلزالًا حديثًا.`,
    strongest: (m, p) => `أقواها بقوة ${m}${p ? ` قرب ${p}` : ''}.`,
    fires: n => `${n} حريقًا نشطًا مرصودًا.`, weather: n => `${n} تنبيهًا لطقس شديد.`, conflicts: n => `${n} حدثًا من أحداث النزاع.`,
    cyber: n => `${n} مؤشرًا لتهديدات سيبرانية.`, kp: k => `النشاط المغناطيسي الأرضي K p ${k}.`,
    help: 'كيف يفيد ذلك: تنبيهات الزلازل والطقس تدعم الاستجابة للكوارث، والسفن والرحلات تساعد في الخدمات اللوجستية وتخطيط السفر، وطبقات النزاعات والأمن السيبراني تدعم تقييم المخاطر.',
    empty: 'البيانات المباشرة ما زالت قيد التحميل. اسألني مرة أخرى بعد قليل.',
  },
  zh: {
    intro: 'SKANDA 实时简报。',
    flights: (n, m) => `正在追踪 ${n} 架飞机${m !== '0' ? `，其中军用飞机 ${m} 架` : ''}。`,
    ships: n => `海上船只 ${n} 艘。`, satellites: n => `在轨卫星 ${n} 颗。`, quakes: n => `近期地震 ${n} 次。`,
    strongest: (m, p) => `最强一次为 ${m} 级${p ? `，位于 ${p} 附近` : ''}。`,
    fires: n => `检测到活跃火点 ${n} 处。`, weather: n => `恶劣天气预警 ${n} 条。`, conflicts: n => `冲突事件 ${n} 起。`,
    cyber: n => `网络威胁指标 ${n} 个。`, kp: k => `地磁活动指数 K p ${k}。`,
    help: '用途：地震和天气预警可支持灾害应对，船舶和航班信息有助于物流与出行规划，冲突和网络安全图层可用于风险评估。',
    empty: '实时数据仍在加载，请稍后再问。',
  },
  ja: {
    intro: 'SKANDA ライブ・ブリーフィング。',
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

function detailedSection(p: Detailed, s: Exclude<Section, 'overall'>, d: LiveDigest, f: F): string[] {
  switch (s) {
    case 'about': return p.about;
    case 'data': return [...p.data, ...p.limitations];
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

/** True when nothing has loaded yet. */
function empty(d: LiveDigest): boolean {
  return !d.flights.total && !d.ships.total && !d.satellites.total && !d.quakes.total && !d.weather.total && !d.weather.india && !d.fires.total && !d.conflicts.total && !d.cyber.total;
}

/**
 * Spoken sentences for one briefing, in paragraphs (a pause goes between them).
 * `code` picks the language; languages without built-in phrases fall back to English.
 */
export function briefing(section: Section, d: LiveDigest, code: string): string[][] {
  const base = code.split('-')[0].toLowerCase();
  const f = formatter(DETAILED[base] || SHORT[base] ? code : 'en-IN');
  const p = DETAILED[base];
  if (p) {
    if (section !== 'overall') return [detailedSection(p, section, d, f)];
    const feeds: Exclude<Section, 'overall' | 'about' | 'data'>[] = ['flights', 'ships', 'satellites', 'quakes', 'weather', 'fires', 'conflicts', 'cyber', 'space'];
    return [
      [p.opening],
      p.about,
      ...(empty(d) ? [[p.none(p === HI ? 'फ़ीड' : p === MR ? 'फीड' : 'feed')]] : feeds.map(s => detailedSection(p, s, d, f)).filter(x => x.length)),
      p.data,
      p.analysis(d, f),
      [...p.watch(placesToWatch(d)), ...p.precautions(d).slice(0, 1)],
      p.precautions(d).slice(1),
      p.limitations,
      [p.closing],
    ].filter(x => x.length);
  }
  return [shortSentences(SHORT[base] ?? SHORT.es, section, d, f)];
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
  if (!out.length) return section === 'about' || section === 'data' ? [p.intro, p.help] : [p.empty];
  return [p.intro, ...out, p.help];
}

/** Section titles for the buttons, in the panel's language (English where there is none). */
export function sectionTitle(section: Exclude<Section, 'overall'>, code: string): string {
  const p = DETAILED[code.split('-')[0].toLowerCase()] ?? EN;
  return p.sectionTitle[section];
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
  ['data', /data|source|limitation|how (does|do) .*work|डेटा|स्रोत|सीमा|मर्यादा/i],
  ['about', /what is skanda|use of|purpose|help|स्कंद क्या|उपयोग|फ़ायदा|उपयोग काय|कशासाठी/i],
];

/** Which briefing a spoken question is about ('overall' when it names none). */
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
