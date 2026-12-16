/**
 * SKANDA Voice: a spoken briefing of what the console is showing right now.
 *
 * `summarizeLive` reads the live data the console already holds (nothing is
 * fetched here) into a small summary. `offlineBriefing` turns it into short
 * spoken sentences in one of several languages with no AI at all, and
 * `answerOffline` picks the sentences that match a spoken question. When the
 * reader has set their own AI key in OI, the console asks /api/ai/voice for a
 * richer answer in any language instead (see VoiceAssistant).
 */

export interface VoiceLanguage {
  /** BCP 47 tag for speech recognition and synthesis. */
  code: string;
  /** Shown in the picker, in the language itself. */
  label: string;
  /** English name, for the AI prompt. */
  english: string;
  /** Whether a built-in (no-AI) briefing exists for it. */
  offline: boolean;
}

export const VOICE_LANGUAGES: VoiceLanguage[] = [
  { code: 'en-US', label: 'English', english: 'English', offline: true },
  { code: 'hi-IN', label: 'हिन्दी', english: 'Hindi', offline: true },
  { code: 'es-ES', label: 'Español', english: 'Spanish', offline: true },
  { code: 'fr-FR', label: 'Français', english: 'French', offline: true },
  { code: 'de-DE', label: 'Deutsch', english: 'German', offline: true },
  { code: 'pt-BR', label: 'Português', english: 'Portuguese', offline: true },
  { code: 'ru-RU', label: 'Русский', english: 'Russian', offline: true },
  { code: 'ar-SA', label: 'العربية', english: 'Arabic', offline: true },
  { code: 'zh-CN', label: '中文', english: 'Chinese (Mandarin)', offline: true },
  { code: 'ja-JP', label: '日本語', english: 'Japanese', offline: true },
  { code: 'bn-IN', label: 'বাংলা', english: 'Bengali', offline: false },
  { code: 'mr-IN', label: 'मराठी', english: 'Marathi', offline: false },
  { code: 'ta-IN', label: 'தமிழ்', english: 'Tamil', offline: false },
  { code: 'te-IN', label: 'తెలుగు', english: 'Telugu', offline: false },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', english: 'Kannada', offline: false },
  { code: 'it-IT', label: 'Italiano', english: 'Italian', offline: false },
  { code: 'ko-KR', label: '한국어', english: 'Korean', offline: false },
];

export function languageFor(code: string): VoiceLanguage {
  return VOICE_LANGUAGES.find(l => l.code === code) ?? VOICE_LANGUAGES[0];
}

export interface LiveSummary {
  flights: number;
  military: number;
  ships: number;
  satellites: number;
  quakes: number;
  strongestQuake: { magnitude: number; place: string } | null;
  fires: number;
  weather: number;
  conflicts: number;
  cyber: number;
  cameras: number;
  news: number;
  headlines: string[];
  kp: number | null;
}

const len = (v: unknown) => (Array.isArray(v) ? v.length : 0);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** What the console holds now, counted. Unknown or missing feeds count as zero. */
export function summarizeLive(data: Record<string, unknown> | null | undefined, spaceWeather?: { kp_index?: unknown } | null): LiveSummary {
  const d = data ?? {};
  const quakes = [...(Array.isArray(d.earthquakes) ? d.earthquakes : []), ...(Array.isArray(d.india_quakes) ? d.india_quakes : [])] as Record<string, unknown>[];
  let strongest: LiveSummary['strongestQuake'] = null;
  for (const q of quakes) {
    const m = num(q?.magnitude) ?? num(q?.mag);
    if (m === null) continue;
    if (!strongest || m > strongest.magnitude) strongest = { magnitude: m, place: String(q?.place ?? q?.location ?? '').trim() };
  }
  const military = len(d.military_flights);
  const headlines = (Array.isArray(d.news) ? d.news : [])
    .map(n => String((n as Record<string, unknown>)?.title ?? '').trim())
    .filter(Boolean)
    .slice(0, 3);
  return {
    flights: len(d.commercial_flights) + len(d.private_flights) + len(d.private_jets) + military,
    military,
    ships: len(d.maritime_ships),
    satellites: len(d.satellites),
    quakes: quakes.length,
    strongestQuake: strongest,
    fires: len(d.fires),
    weather: len(d.weather_events),
    conflicts: len(d.conflict_events) + len(d.gdelt),
    cyber: len(d.cyber_attacks),
    cameras: len(d.cameras),
    news: len(d.news),
    headlines,
    kp: num(spaceWeather?.kp_index),
  };
}

/** Sentences for one language. Numbers arrive already formatted for that language. */
interface Phrases {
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

const PHRASES: Record<string, Phrases> = {
  en: {
    intro: 'SKANDA live briefing.',
    flights: (n, m) => `Tracking ${n} aircraft${m !== '0' ? `, including ${m} military` : ''}.`,
    ships: n => `${n} vessels at sea.`,
    satellites: n => `${n} satellites in orbit.`,
    quakes: n => `${n} recent earthquakes.`,
    strongest: (m, p) => `The strongest is magnitude ${m}${p ? ` near ${p}` : ''}.`,
    fires: n => `${n} active fire detections.`,
    weather: n => `${n} severe weather alerts.`,
    conflicts: n => `${n} conflict events reported.`,
    cyber: n => `${n} cyber threat indicators.`,
    kp: k => `Geomagnetic activity is K p ${k}.`,
    help: 'How this helps: earthquake and weather alerts support disaster response, ships and flights help with logistics and travel planning, and the conflict and cyber layers support risk assessment.',
    empty: 'The live feeds are still loading. Ask me again in a moment.',
  },
  hi: {
    intro: 'स्कंद लाइव ब्रीफ़िंग।',
    flights: (n, m) => `${n} विमानों पर नज़र है${m !== '0' ? `, जिनमें ${m} सैन्य विमान हैं` : ''}।`,
    ships: n => `समुद्र में ${n} जहाज़ हैं।`,
    satellites: n => `कक्षा में ${n} उपग्रह हैं।`,
    quakes: n => `हाल में ${n} भूकंप दर्ज हुए हैं।`,
    strongest: (m, p) => `सबसे तेज़ भूकंप ${m} तीव्रता का है${p ? `, ${p} के पास` : ''}।`,
    fires: n => `${n} जगह सक्रिय आग का पता चला है।`,
    weather: n => `${n} गंभीर मौसम चेतावनियाँ हैं।`,
    conflicts: n => `${n} संघर्ष की घटनाएँ दर्ज हैं।`,
    cyber: n => `${n} साइबर ख़तरे के संकेत हैं।`,
    kp: k => `भू-चुंबकीय गतिविधि K p ${k} है।`,
    help: 'यह कैसे मदद करता है: भूकंप और मौसम की चेतावनियाँ आपदा प्रबंधन में मदद करती हैं, जहाज़ और उड़ानें लॉजिस्टिक्स और यात्रा की योजना में, और संघर्ष व साइबर परतें जोखिम के आकलन में मदद करती हैं।',
    empty: 'लाइव डेटा अभी लोड हो रहा है। थोड़ी देर में फिर पूछिए।',
  },
  es: {
    intro: 'Informe en directo de SKANDA.',
    flights: (n, m) => `Seguimos ${n} aeronaves${m !== '0' ? `, ${m} de ellas militares` : ''}.`,
    ships: n => `${n} buques en el mar.`,
    satellites: n => `${n} satélites en órbita.`,
    quakes: n => `${n} terremotos recientes.`,
    strongest: (m, p) => `El más fuerte es de magnitud ${m}${p ? ` cerca de ${p}` : ''}.`,
    fires: n => `${n} focos de incendio activos.`,
    weather: n => `${n} alertas de tiempo severo.`,
    conflicts: n => `${n} eventos de conflicto registrados.`,
    cyber: n => `${n} indicadores de amenazas cibernéticas.`,
    kp: k => `La actividad geomagnética es K p ${k}.`,
    help: 'Para qué sirve: las alertas de terremotos y de tiempo ayudan en la respuesta a desastres, los buques y vuelos en la logística y los viajes, y las capas de conflicto y ciberseguridad en la evaluación de riesgos.',
    empty: 'Los datos en directo aún se están cargando. Pregúntame de nuevo en un momento.',
  },
  fr: {
    intro: 'Point en direct de SKANDA.',
    flights: (n, m) => `${n} aéronefs suivis${m !== '0' ? `, dont ${m} militaires` : ''}.`,
    ships: n => `${n} navires en mer.`,
    satellites: n => `${n} satellites en orbite.`,
    quakes: n => `${n} séismes récents.`,
    strongest: (m, p) => `Le plus fort est de magnitude ${m}${p ? ` près de ${p}` : ''}.`,
    fires: n => `${n} incendies actifs détectés.`,
    weather: n => `${n} alertes météo sévères.`,
    conflicts: n => `${n} événements de conflit signalés.`,
    cyber: n => `${n} indicateurs de cybermenace.`,
    kp: k => `L’activité géomagnétique est de K p ${k}.`,
    help: 'À quoi cela sert : les alertes séismes et météo aident à la réponse aux catastrophes, les navires et les vols à la logistique et aux voyages, et les couches conflits et cyber à l’évaluation des risques.',
    empty: 'Les données en direct sont en cours de chargement. Reposez la question dans un instant.',
  },
  de: {
    intro: 'SKANDA Live-Lagebericht.',
    flights: (n, m) => `${n} Flugzeuge werden verfolgt${m !== '0' ? `, davon ${m} militärisch` : ''}.`,
    ships: n => `${n} Schiffe auf See.`,
    satellites: n => `${n} Satelliten im Orbit.`,
    quakes: n => `${n} aktuelle Erdbeben.`,
    strongest: (m, p) => `Das stärkste hat die Magnitude ${m}${p ? ` nahe ${p}` : ''}.`,
    fires: n => `${n} aktive Brandherde erkannt.`,
    weather: n => `${n} Unwetterwarnungen.`,
    conflicts: n => `${n} gemeldete Konfliktereignisse.`,
    cyber: n => `${n} Hinweise auf Cyberbedrohungen.`,
    kp: k => `Die geomagnetische Aktivität liegt bei K p ${k}.`,
    help: 'Wobei das hilft: Erdbeben- und Wetterwarnungen unterstützen den Katastrophenschutz, Schiffe und Flüge die Logistik- und Reiseplanung, und die Konflikt- und Cyber-Ebenen die Risikobewertung.',
    empty: 'Die Live-Daten werden noch geladen. Frag mich gleich noch einmal.',
  },
  pt: {
    intro: 'Boletim ao vivo do SKANDA.',
    flights: (n, m) => `Acompanhando ${n} aeronaves${m !== '0' ? `, ${m} delas militares` : ''}.`,
    ships: n => `${n} navios no mar.`,
    satellites: n => `${n} satélites em órbita.`,
    quakes: n => `${n} terremotos recentes.`,
    strongest: (m, p) => `O mais forte tem magnitude ${m}${p ? ` perto de ${p}` : ''}.`,
    fires: n => `${n} focos de incêndio ativos.`,
    weather: n => `${n} alertas de tempo severo.`,
    conflicts: n => `${n} eventos de conflito registrados.`,
    cyber: n => `${n} indicadores de ameaças cibernéticas.`,
    kp: k => `A atividade geomagnética é K p ${k}.`,
    help: 'Como isso ajuda: alertas de terremoto e de tempo apoiam a resposta a desastres, navios e voos ajudam na logística e no planejamento de viagens, e as camadas de conflito e cibersegurança apoiam a avaliação de riscos.',
    empty: 'Os dados ao vivo ainda estão carregando. Pergunte de novo em um instante.',
  },
  ru: {
    intro: 'Оперативная сводка SKANDA.',
    flights: (n, m) => `Отслеживается воздушных судов: ${n}${m !== '0' ? `, из них военных: ${m}` : ''}.`,
    ships: n => `Судов в море: ${n}.`,
    satellites: n => `Спутников на орбите: ${n}.`,
    quakes: n => `Недавних землетрясений: ${n}.`,
    strongest: (m, p) => `Самое сильное магнитудой ${m}${p ? `, район: ${p}` : ''}.`,
    fires: n => `Активных очагов пожаров: ${n}.`,
    weather: n => `Предупреждений о непогоде: ${n}.`,
    conflicts: n => `Зарегистрировано конфликтных событий: ${n}.`,
    cyber: n => `Признаков киберугроз: ${n}.`,
    kp: k => `Геомагнитная активность: K p ${k}.`,
    help: 'Чем это полезно: предупреждения о землетрясениях и погоде помогают при ликвидации бедствий, суда и рейсы — в логистике и планировании поездок, а слои конфликтов и киберугроз — в оценке рисков.',
    empty: 'Оперативные данные ещё загружаются. Спросите чуть позже.',
  },
  ar: {
    intro: 'موجز سكاندا المباشر.',
    flights: (n, m) => `نتتبع ${n} طائرة${m !== '0' ? `، منها ${m} عسكرية` : ''}.`,
    ships: n => `${n} سفينة في البحر.`,
    satellites: n => `${n} قمرًا صناعيًا في المدار.`,
    quakes: n => `${n} زلزالًا حديثًا.`,
    strongest: (m, p) => `أقواها بقوة ${m}${p ? ` قرب ${p}` : ''}.`,
    fires: n => `${n} حريقًا نشطًا مرصودًا.`,
    weather: n => `${n} تنبيهًا لطقس شديد.`,
    conflicts: n => `${n} حدثًا من أحداث النزاع.`,
    cyber: n => `${n} مؤشرًا لتهديدات سيبرانية.`,
    kp: k => `النشاط المغناطيسي الأرضي K p ${k}.`,
    help: 'كيف يفيد ذلك: تنبيهات الزلازل والطقس تدعم الاستجابة للكوارث، والسفن والرحلات تساعد في الخدمات اللوجستية وتخطيط السفر، وطبقات النزاعات والأمن السيبراني تدعم تقييم المخاطر.',
    empty: 'البيانات المباشرة ما زالت قيد التحميل. اسألني مرة أخرى بعد قليل.',
  },
  zh: {
    intro: 'SKANDA 实时简报。',
    flights: (n, m) => `正在追踪 ${n} 架飞机${m !== '0' ? `，其中军用飞机 ${m} 架` : ''}。`,
    ships: n => `海上船只 ${n} 艘。`,
    satellites: n => `在轨卫星 ${n} 颗。`,
    quakes: n => `近期地震 ${n} 次。`,
    strongest: (m, p) => `最强一次为 ${m} 级${p ? `，位于 ${p} 附近` : ''}。`,
    fires: n => `检测到活跃火点 ${n} 处。`,
    weather: n => `恶劣天气预警 ${n} 条。`,
    conflicts: n => `冲突事件 ${n} 起。`,
    cyber: n => `网络威胁指标 ${n} 个。`,
    kp: k => `地磁活动指数 K p ${k}。`,
    help: '用途：地震和天气预警可支持灾害应对，船舶和航班信息有助于物流与出行规划，冲突和网络安全图层可用于风险评估。',
    empty: '实时数据仍在加载，请稍后再问。',
  },
  ja: {
    intro: 'SKANDA ライブ・ブリーフィング。',
    flights: (n, m) => `${n} 機の航空機を追跡中${m !== '0' ? `、うち軍用機は ${m} 機` : ''}。`,
    ships: n => `海上の船舶は ${n} 隻。`,
    satellites: n => `軌道上の衛星は ${n} 基。`,
    quakes: n => `最近の地震は ${n} 件。`,
    strongest: (m, p) => `最大はマグニチュード ${m}${p ? `、${p} 付近` : ''}。`,
    fires: n => `活動中の火災を ${n} 件検知。`,
    weather: n => `荒天警報は ${n} 件。`,
    conflicts: n => `紛争関連の出来事は ${n} 件。`,
    cyber: n => `サイバー脅威の指標は ${n} 件。`,
    kp: k => `地磁気活動は K p ${k}。`,
    help: '活用方法：地震と気象の警報は災害対応に、船舶と航空便は物流や旅行の計画に、紛争とサイバーのレイヤーはリスク評価に役立ちます。',
    empty: 'ライブデータを読み込み中です。少ししてからもう一度聞いてください。',
  },
};

function phrasesFor(code: string): { phrases: Phrases; fallback: boolean } {
  const base = code.split('-')[0].toLowerCase();
  const p = PHRASES[base];
  return p ? { phrases: p, fallback: false } : { phrases: PHRASES.en, fallback: true };
}

type Topic = 'flights' | 'ships' | 'satellites' | 'quakes' | 'fires' | 'weather' | 'conflicts' | 'cyber' | 'kp';
const ALL_TOPICS: Topic[] = ['flights', 'ships', 'satellites', 'quakes', 'fires', 'weather', 'conflicts', 'cyber', 'kp'];

function sentences(s: LiveSummary, code: string, topics: Topic[]): string[] {
  const { phrases: p, fallback } = phrasesFor(code);
  const fmt = (n: number) => {
    try { return new Intl.NumberFormat(fallback ? 'en-US' : code).format(n); } catch { return String(n); }
  };
  const out: string[] = [];
  for (const t of topics) {
    switch (t) {
      case 'flights': if (s.flights) out.push(p.flights(fmt(s.flights), fmt(s.military))); break;
      case 'ships': if (s.ships) out.push(p.ships(fmt(s.ships))); break;
      case 'satellites': if (s.satellites) out.push(p.satellites(fmt(s.satellites))); break;
      case 'quakes':
        if (s.quakes) {
          out.push(p.quakes(fmt(s.quakes)));
          if (s.strongestQuake) out.push(p.strongest(s.strongestQuake.magnitude.toFixed(1), s.strongestQuake.place));
        }
        break;
      case 'fires': if (s.fires) out.push(p.fires(fmt(s.fires))); break;
      case 'weather': if (s.weather) out.push(p.weather(fmt(s.weather))); break;
      case 'conflicts': if (s.conflicts) out.push(p.conflicts(fmt(s.conflicts))); break;
      case 'cyber': if (s.cyber) out.push(p.cyber(fmt(s.cyber))); break;
      case 'kp': if (s.kp !== null) out.push(p.kp(String(s.kp))); break;
    }
  }
  return out;
}

/** The whole briefing, spoken in `code` (English for languages without built-in phrases). */
export function offlineBriefing(s: LiveSummary, code: string): string {
  const { phrases: p } = phrasesFor(code);
  const body = sentences(s, code, ALL_TOPICS);
  if (!body.length) return p.empty;
  return [p.intro, ...body, p.help].join(' ');
}

/** Words that point a question at one feed, in the built-in languages. */
const TOPIC_WORDS: Record<Topic, RegExp> = {
  flights: /flight|plane|aircraft|airport|jet|military|उड़ान|विमान|vuelo|avi[oó]n|vol\b|avion|flug|voo|avião|рейс|самол|طائر|رحل|飞机|航班|飛行機|航空/i,
  ships: /ship|vessel|boat|maritime|port|sea|जहाज़|जहाज|barco|buque|navire|bateau|schiff|navio|судн|корабл|سفين|船/i,
  satellites: /satellite|orbit|space|उपग्रह|sat[eé]lite|satellit|спутник|قمر|卫星|衛星/i,
  quakes: /quake|earthquake|seismic|tremor|भूकंप|terremoto|sismo|s[eé]isme|erdbeben|землетряс|زلزال|地震/i,
  fires: /fire|wildfire|burn|आग|incendio|incendie|feuer|brand|inc[eê]ndio|пожар|حريق|火/i,
  weather: /weather|storm|cyclone|rain|flood|मौसम|तूफ़ान|चक्रवात|tiempo|tormenta|m[eé]t[eé]o|temp[eê]te|wetter|sturm|tempo|погод|шторм|طقس|عاصف|天气|台风|気象|天気|台風/i,
  conflicts: /conflict|war|attack|protest|संघर्ष|युद्ध|conflicto|guerra|conflit|guerre|konflikt|krieg|конфликт|войн|نزاع|حرب|冲突|战争|紛争|戦争/i,
  cyber: /cyber|hack|malware|threat|साइबर|ciber|cyber|кибер|سيبران|网络|サイバー/i,
  kp: /solar|geomagnetic|aurora|kp\b|सौर|solar|solaire|sonnen|солнеч|شمس|太阳|太陽/i,
};

/** A spoken question answered from the live data alone: the matching feeds, or the whole briefing. */
export function answerOffline(question: string, s: LiveSummary, code: string): string {
  const { phrases: p } = phrasesFor(code);
  const topics = ALL_TOPICS.filter(t => TOPIC_WORDS[t].test(question));
  if (!topics.length) return offlineBriefing(s, code);
  const body = sentences(s, code, topics);
  return body.length ? [...body, p.help].join(' ') : p.empty;
}

/** The live summary as plain lines, for the AI prompt. */
export function summaryLines(s: LiveSummary): string {
  const lines = [
    `Aircraft tracked: ${s.flights} (military: ${s.military})`,
    `Vessels at sea: ${s.ships}`,
    `Satellites in orbit: ${s.satellites}`,
    `Recent earthquakes: ${s.quakes}${s.strongestQuake ? ` (strongest M${s.strongestQuake.magnitude.toFixed(1)}${s.strongestQuake.place ? ` near ${s.strongestQuake.place}` : ''})` : ''}`,
    `Active fire detections: ${s.fires}`,
    `Severe weather alerts: ${s.weather}`,
    `Conflict events: ${s.conflicts}`,
    `Cyber threat indicators: ${s.cyber}`,
    `Public cameras: ${s.cameras}`,
    `News reports: ${s.news}`,
    `Geomagnetic Kp index: ${s.kp ?? 'no reading'}`,
  ];
  if (s.headlines.length) lines.push(`Top headlines: ${s.headlines.map(h => `"${h}"`).join('; ')}`);
  return lines.join('\n');
}
