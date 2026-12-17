/**
 * The first-visit introduction on /about, in English, Hindi and Marathi.
 *
 * Order: a very short hello, the problem people face, the Arthamind family
 * (ArthaMind, Artha Bench Pro and SKANDA, and what each is for), what is on
 * SKANDA's map and why each layer matters for money, and who it helps.
 *
 * Every number here was counted, not guessed:
 * - 38 map layers in 12 groups: the top-level switches in
 *   src/components/LayerPanel.tsx (sub-filters such as ship types are not
 *   counted separately). See INTRO_COUNTS and its test.
 * - 21 investigation tools in 5 groups: src/components/OsintPanel.tsx.
 * - 100+ server routes: route.ts files under src/app/api (103 in Dec 2026).
 * - 15 money modules and 20 languages (13 Indian, 7 international): stated on
 *   the public ArthaMind site, https://artha-bench-pro.vercel.app (Dec 2026).
 */

export type IntroLang = 'en' | 'hi' | 'mr';

export const FULL_FORM = 'Spatio-temporal Knowledge Aggregation Network for Detection and Analysis';

/** Counted figures; see the header comment for where each comes from. */
export const INTRO_COUNTS = {
  skandaLayers: 38,
  skandaLayerGroups: 12,
  skandaTools: 21,
  skandaToolGroups: 5,
  skandaRoutes: '100+',
  arthaModules: 15,
  arthaLanguages: 20,
} as const;

export type FeatureIcon = 'weather' | 'flights' | 'ships' | 'buses' | 'satellites' | 'cameras' | 'hazards' | 'daynight';
export type AudienceIcon = 'people' | 'tech' | 'research' | 'space' | 'quant' | 'crypto';

export interface IntroFeature { icon: FeatureIcon; title: string; what: string; money: string }
export interface IntroAudience { icon: AudienceIcon; who: string; how: string }
export interface IntroProduct { name: string; role: string; body: string }

export interface IntroCopy {
  langName: string;
  speechLang: string;
  skip: string;
  enter: string;
  listen: string;
  pause: string;
  resume: string;
  stop: string;
  speed: string;
  /** Very short hello: what SKANDA is, in two sentences. */
  hello: string;
  fullFormGloss: string;
  problemTitle: string;
  problem: string[];
  familyTitle: string;
  family: IntroProduct[];
  stats: [value: string, label: string][];
  statsNote: string;
  featuresTitle: string;
  moneyLabel: string;
  features: IntroFeature[];
  whyTitle: string;
  why: string;
  audienceTitle: string;
  audiences: IntroAudience[];
  care: string;
  openArthamind: string;
  closing: string;
}

const C = INTRO_COUNTS;

export const INTRO: Record<IntroLang, IntroCopy> = {
  en: {
    langName: 'English',
    speechLang: 'en-IN',
    skip: 'Skip intro',
    enter: 'Open SKANDA',
    listen: 'Listen',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    speed: 'Speed',
    hello: 'SKANDA is a free live map of the world. It shows what is happening right now, from storms and ships to flights and satellites, and explains why it matters for your money.',
    fullFormGloss: 'It gathers what happens across place and time, spots what is changing, and helps you make sense of it.',
    problemTitle: 'The problem',
    problem: [
      'Prices move because of world events. A cyclone shuts a port, a war closes a sea route, a weak monsoon hurts crops, and a few days later petrol, vegetables or your SIP feel it.',
      'The facts behind these moves are public, but they are scattered over dozens of government and agency websites, in different formats and languages.',
      'Big banks pay for terminals that join all of it up. Most families, students and small businesses have nothing like that, and most finance apps never show the world behind the numbers.',
    ],
    familyTitle: 'One family, three parts',
    family: [
      { name: 'ArthaMind', role: 'Your personal CFO', body: 'Ask a money question, like old or new tax regime, or prepay the home loan or invest, and get an answer with the working shown. It speaks 13 Indian languages, including Hinglish.' },
      { name: 'Artha Bench Pro', role: 'Your money workspace', body: 'Track income, spending, loans and net worth, import your mutual fund statement, plan retirement and insurance, follow markets and learn tax and SIPs step by step.' },
      { name: 'SKANDA', role: 'The view of the world', body: 'The live map behind the markets. It shows the events that move prices, so a money decision starts from what is really happening.' },
    ],
    stats: [
      [String(C.arthaModules), 'money modules in Artha Bench Pro'],
      [String(C.arthaLanguages), 'languages in ArthaMind (13 Indian, 7 international)'],
      [String(C.skandaLayers), `live map layers in SKANDA, in ${C.skandaLayerGroups} groups`],
      [String(C.skandaTools), 'investigation tools in SKANDA'],
    ],
    statsNote: 'Counted from the SKANDA code and the ArthaMind site, December 2026.',
    featuresTitle: 'What is on the SKANDA map, and why it matters for money',
    moneyLabel: 'Why it matters',
    features: [
      { icon: 'weather', title: 'Live clouds, wind and rain', what: 'Satellite clouds, wind and rain radar, with time controls: wind 3 days back and 5 ahead, rain for the last 2 hours.', money: 'Rain decides crops, and crops decide food prices. Wind and cloud decide how much solar and wind power gets made. A late monsoon shows up here before it shows up in your vegetable bill.' },
      { icon: 'flights', title: 'Commercial, private and military flights', what: 'Live aircraft, split into commercial, private, private jets and military.', money: 'Busy routes show travel demand for airlines and hotels. Military flights near a border are an early sign of tension, which can move oil prices and defence shares.' },
      { icon: 'ships', title: 'Cargo, tankers, passenger and fishing ships', what: 'Live ships by type, with trails, Indian ports, sea chokepoints and a 24-hour replay.', money: 'Most of the world’s trade travels by sea. Tankers waiting near Hormuz can mean costlier fuel; ships stuck outside a port mean late goods and higher prices.' },
      { icon: 'buses', title: 'Live buses and transit', what: 'Buses and trains from operators’ own GPS feeds, updated about every 20 seconds.', money: 'How a city moves shows how busy it is: daily commutes, shop footfall and the pull of an area for jobs and property.' },
      { icon: 'satellites', title: 'Every kind of satellite', what: 'Communications and Starlink, military and intelligence, GPS and navigation, Earth observation, space stations and telescopes, plus NASA imagery with a date slider.', money: 'Many bank and stock-exchange systems keep time from GPS. Earth-observation satellites show crop health, floods and fires that insurers and lenders care about.' },
      { icon: 'cameras', title: 'CCTV and live news', what: 'Public traffic and city cameras worldwide with live previews, and live news channels.', money: 'See a flooded road, a jammed port gate or a quiet market with your own eyes before you believe a rumour or a forwarded message.' },
      { icon: 'hazards', title: 'Warnings, earthquakes and fires', what: 'Official IMD and NDMA warnings, NCS and USGS earthquakes, active fires and severe weather.', money: 'Disasters hit farm income, factories, insurance and supply chains. For a family, an early warning is time to protect people, documents and savings.' },
      { icon: 'daynight', title: 'Day and night cycle', what: 'Shows where on Earth it is day and where it is night, right now.', money: 'Markets open and close with the sun. When Mumbai sleeps, New York trades, and news that breaks at night moves the next morning’s open.' },
    ],
    whyTitle: 'Why people don’t already have this',
    why: 'All of this data is public, but it lives on separate sites, each with its own format. Joining it up has been the job of expensive terminals built for big institutions. SKANDA does it for free, and marks every record as live, delayed, hand-kept or estimated, so you know how far to trust it.',
    audienceTitle: 'Who it helps',
    audiences: [
      { icon: 'people', who: 'Everyday people and families', how: 'See warnings near you and understand why prices are moving, then ask ArthaMind what it means for your own budget, in your language.' },
      { icon: 'tech', who: 'Developers and security people', how: `${C.skandaTools} tools in ${C.skandaToolGroups} groups: DNS, WHOIS, certificates, SSL and security headers, BGP routes, exposed IoT device records, breach checks and blockchain lookups, plus a live map of malware servers and internet outages. Useful for checking a payment site or a fake bank domain before you trust it.` },
      { icon: 'research', who: 'Researchers and students', how: `Clean, open data on hazards, conflict, transport and infrastructure, with the source on every record, through ${C.skandaRoutes} server routes and an MCP server for AI agents.` },
      { icon: 'space', who: 'Astronomers and space watchers', how: 'Live orbits sorted by mission, space stations and telescopes, and space weather. Solar storms disturb GPS, satellites and power grids.' },
      { icon: 'quant', who: 'Quant and data analysts', how: 'Time-stamped events, ship and flight counts and a 24-hour replay to line up against price moves and test an idea with data.' },
      { icon: 'crypto', who: 'Crypto analysts', how: 'Wallet look-ups for Bitcoin, Ethereum and Solana, token signals and holder clusters, and live prices, next to the malware and leak data that scams leave behind.' },
    ],
    care: 'The investigation tools are for systems you own or are allowed to test. Nothing here is investment advice.',
    openArthamind: 'Try ArthaMind free',
    closing: 'That is SKANDA: the world’s events on one map, joined to your money through ArthaMind.',
  },
  hi: {
    langName: 'हिंदी',
    speechLang: 'hi-IN',
    skip: 'परिचय छोड़ें',
    enter: 'SKANDA खोलें',
    listen: 'सुनें',
    pause: 'रोकें',
    resume: 'जारी रखें',
    stop: 'बंद करें',
    speed: 'गति',
    hello: 'SKANDA दुनिया का एक मुफ़्त लाइव नक्शा है। यह दिखाता है कि अभी क्या हो रहा है, तूफ़ान और जहाज़ों से लेकर उड़ानों और उपग्रहों तक, और बताता है कि इसका आपके पैसे से क्या लेना-देना है।',
    fullFormGloss: 'यह जगह और समय के पार होने वाली घटनाओं को जोड़ता है, बदलाव पकड़ता है और उन्हें समझने में मदद करता है।',
    problemTitle: 'समस्या',
    problem: [
      'दाम दुनिया की घटनाओं से बदलते हैं। एक चक्रवात बंदरगाह बंद कर देता है, एक युद्ध समुद्री रास्ता रोक देता है, कमज़ोर मानसून फ़सल बिगाड़ देता है, और कुछ दिनों बाद पेट्रोल, सब्ज़ी या आपकी SIP पर असर दिखता है।',
      'इन बदलावों के पीछे की जानकारी सार्वजनिक है, पर वह दर्जनों सरकारी और एजेंसी वेबसाइटों पर बिखरी है, अलग-अलग फ़ॉर्मेट और भाषाओं में।',
      'बड़े बैंक इसे जोड़ने वाले महंगे टर्मिनल ख़रीदते हैं। ज़्यादातर परिवारों, छात्रों और छोटे कारोबारों के पास ऐसा कुछ नहीं है, और ज़्यादातर फ़ाइनेंस ऐप आँकड़ों के पीछे की दुनिया नहीं दिखाते।',
    ],
    familyTitle: 'एक परिवार, तीन हिस्से',
    family: [
      { name: 'अर्थमाइंड', role: 'आपका निजी CFO', body: 'पैसे से जुड़ा सवाल पूछें, जैसे पुराना या नया टैक्स रिजीम, या होम लोन पहले चुकाएँ या निवेश करें, और पूरी गणना के साथ जवाब पाएँ। यह हिंग्लिश समेत 13 भारतीय भाषाएँ बोलता है।' },
      { name: 'अर्थ बेंच प्रो', role: 'आपका मनी वर्कस्पेस', body: 'आय, ख़र्च, लोन और नेट वर्थ ट्रैक करें, म्यूचुअल फ़ंड स्टेटमेंट इम्पोर्ट करें, रिटायरमेंट और बीमा की योजना बनाएँ, बाज़ार देखें और टैक्स व SIP क़दम-दर-क़दम सीखें।' },
      { name: 'SKANDA', role: 'दुनिया पर नज़र', body: 'बाज़ारों के पीछे का लाइव नक्शा। यह दाम हिलाने वाली घटनाएँ दिखाता है, ताकि पैसे का फ़ैसला असल में हो रही घटनाओं से शुरू हो।' },
    ],
    stats: [
      [String(C.arthaModules), 'अर्थ बेंच प्रो में मनी मॉड्यूल'],
      [String(C.arthaLanguages), 'अर्थमाइंड में भाषाएँ (13 भारतीय, 7 अंतरराष्ट्रीय)'],
      [String(C.skandaLayers), `SKANDA में लाइव नक्शा लेयर, ${C.skandaLayerGroups} समूहों में`],
      [String(C.skandaTools), 'SKANDA में जाँच के टूल'],
    ],
    statsNote: 'SKANDA के कोड और अर्थमाइंड की साइट से गिने गए, दिसंबर 2026।',
    featuresTitle: 'SKANDA के नक्शे पर क्या है, और पैसे के लिए क्यों ज़रूरी है',
    moneyLabel: 'क्यों ज़रूरी',
    features: [
      { icon: 'weather', title: 'लाइव बादल, हवा और बारिश', what: 'उपग्रह से बादल, हवा और बारिश का रडार, टाइम कंट्रोल के साथ: हवा 3 दिन पीछे और 5 दिन आगे, बारिश पिछले 2 घंटे।', money: 'बारिश से फ़सल तय होती है और फ़सल से खाने के दाम। हवा और बादल तय करते हैं कि कितनी सौर और पवन बिजली बनेगी। देर से आया मानसून सब्ज़ी के बिल से पहले यहाँ दिखता है।' },
      { icon: 'flights', title: 'कमर्शियल, प्राइवेट और सैन्य उड़ानें', what: 'लाइव विमान, कमर्शियल, प्राइवेट, प्राइवेट जेट और सैन्य में बँटे हुए।', money: 'व्यस्त रूट एयरलाइंस और होटलों की माँग दिखाते हैं। सीमा के पास सैन्य उड़ानें तनाव का शुरुआती संकेत हैं, जिससे तेल के दाम और डिफ़ेंस शेयर हिल सकते हैं।' },
      { icon: 'ships', title: 'मालवाहक, टैंकर, यात्री और मछली पकड़ने वाले जहाज़', what: 'प्रकार के हिसाब से लाइव जहाज़, उनके रास्ते, भारतीय बंदरगाह, समुद्री चोकपॉइंट और 24 घंटे का रीप्ले।', money: 'दुनिया का ज़्यादातर व्यापार समुद्र से होता है। होर्मुज़ के पास रुके टैंकर महंगे ईंधन का संकेत हो सकते हैं; बंदरगाह के बाहर अटके जहाज़ यानी देर से माल और ऊँचे दाम।' },
      { icon: 'buses', title: 'लाइव बसें और ट्रांज़िट', what: 'ऑपरेटरों के अपने GPS से बसें और ट्रेनें, लगभग हर 20 सेकंड में अपडेट।', money: 'शहर कैसे चलता है, उससे पता चलता है कि वह कितना व्यस्त है: रोज़ का आना-जाना, दुकानों में भीड़, और नौकरी व प्रॉपर्टी के लिए इलाक़े की माँग।' },
      { icon: 'satellites', title: 'हर तरह के उपग्रह', what: 'संचार और Starlink, सैन्य और इंटेलिजेंस, GPS और नेविगेशन, पृथ्वी-अवलोकन, अंतरिक्ष स्टेशन और टेलीस्कोप, और तारीख़ स्लाइडर के साथ NASA की तस्वीरें।', money: 'कई बैंक और स्टॉक एक्सचेंज सिस्टम GPS से समय लेते हैं। पृथ्वी-अवलोकन उपग्रह फ़सल की सेहत, बाढ़ और आग दिखाते हैं, जो बीमा कंपनियों और क़र्ज़ देने वालों के काम का है।' },
      { icon: 'cameras', title: 'CCTV और लाइव ख़बरें', what: 'दुनिया भर के सार्वजनिक ट्रैफ़िक और शहर कैमरे लाइव प्रीव्यू के साथ, और लाइव न्यूज़ चैनल।', money: 'किसी अफ़वाह या फ़ॉरवर्ड मैसेज पर भरोसा करने से पहले डूबी सड़क, जाम बंदरगाह गेट या सूना बाज़ार अपनी आँखों से देखें।' },
      { icon: 'hazards', title: 'चेतावनियाँ, भूकंप और आग', what: 'IMD और NDMA की आधिकारिक चेतावनियाँ, NCS और USGS के भूकंप, सक्रिय आग और गंभीर मौसम।', money: 'आपदाएँ खेती की आमदनी, कारख़ानों, बीमा और सप्लाई चेन पर असर डालती हैं। परिवार के लिए समय पर चेतावनी का मतलब है लोगों, दस्तावेज़ों और बचत को बचाने का समय।' },
      { icon: 'daynight', title: 'दिन और रात का चक्र', what: 'दिखाता है कि अभी धरती पर कहाँ दिन है और कहाँ रात।', money: 'बाज़ार सूरज के साथ खुलते और बंद होते हैं। जब मुंबई सोती है, न्यूयॉर्क ट्रेड करता है, और रात की ख़बर अगली सुबह बाज़ार की शुरुआत हिला देती है।' },
    ],
    whyTitle: 'यह लोगों के पास पहले से क्यों नहीं है',
    why: 'यह सारा डेटा सार्वजनिक है, पर अलग-अलग साइटों पर, हर एक अपने फ़ॉर्मेट में। इसे जोड़ने का काम अब तक बड़े संस्थानों के महंगे टर्मिनल करते थे। SKANDA यह मुफ़्त करता है, और हर रिकॉर्ड पर लिखता है कि वह लाइव है, देर से आया है, हाथ से रखा गया है या अनुमानित, ताकि आप जानें कितना भरोसा करें।',
    audienceTitle: 'यह किनकी मदद करता है',
    audiences: [
      { icon: 'people', who: 'आम लोग और परिवार', how: 'अपने आसपास की चेतावनियाँ देखें और समझें कि दाम क्यों बदल रहे हैं, फिर अर्थमाइंड से अपनी भाषा में पूछें कि आपके बजट पर इसका क्या असर होगा।' },
      { icon: 'tech', who: 'डेवलपर और साइबर सुरक्षा से जुड़े लोग', how: `${C.skandaToolGroups} समूहों में ${C.skandaTools} टूल: DNS, WHOIS, सर्टिफ़िकेट, SSL और सिक्योरिटी हेडर, BGP रूट, इंटरनेट पर खुले IoT डिवाइस के रिकॉर्ड, डेटा लीक जाँच और ब्लॉकचेन लुकअप, साथ में मैलवेयर सर्वर और इंटरनेट आउटेज का लाइव नक्शा। किसी पेमेंट साइट या नकली बैंक डोमेन पर भरोसा करने से पहले जाँचने के काम का।` },
      { icon: 'research', who: 'शोधकर्ता और छात्र', how: `आपदा, संघर्ष, परिवहन और बुनियादी ढाँचे पर साफ़, खुला डेटा, हर रिकॉर्ड के स्रोत के साथ, ${C.skandaRoutes} सर्वर रूट और AI एजेंट्स के लिए एक MCP सर्वर से।` },
      { icon: 'space', who: 'खगोलशास्त्री और अंतरिक्ष में रुचि रखने वाले', how: 'मिशन के हिसाब से लाइव कक्षाएँ, अंतरिक्ष स्टेशन और टेलीस्कोप, और अंतरिक्ष मौसम। सौर तूफ़ान GPS, उपग्रहों और बिजली ग्रिड को बिगाड़ते हैं।' },
      { icon: 'quant', who: 'क्वांट और डेटा विश्लेषक', how: 'समय-मुहर वाली घटनाएँ, जहाज़ों और उड़ानों की गिनती और 24 घंटे का रीप्ले, ताकि दामों की चाल से मिलाकर कोई विचार डेटा पर परखा जा सके।' },
      { icon: 'crypto', who: 'क्रिप्टो विश्लेषक', how: 'बिटकॉइन, इथेरियम और सोलाना वॉलेट की जाँच, टोकन संकेत और होल्डर समूह, और लाइव दाम, साथ में वह मैलवेयर और लीक डेटा जो घोटाले पीछे छोड़ते हैं।' },
    ],
    care: 'जाँच के टूल सिर्फ़ उन सिस्टम के लिए हैं जो आपके हैं या जिन्हें जाँचने की आपको अनुमति है। यहाँ कुछ भी निवेश सलाह नहीं है।',
    openArthamind: 'अर्थमाइंड मुफ़्त आज़माएँ',
    closing: 'यही है SKANDA: दुनिया की घटनाएँ एक नक्शे पर, अर्थमाइंड के ज़रिए आपके पैसे से जुड़ी हुई।',
  },
  mr: {
    langName: 'मराठी',
    speechLang: 'mr-IN',
    skip: 'परिचय वगळा',
    enter: 'SKANDA उघडा',
    listen: 'ऐका',
    pause: 'थांबा',
    resume: 'पुढे ऐका',
    stop: 'बंद करा',
    speed: 'वेग',
    hello: 'SKANDA हा जगाचा मोफत लाइव्ह नकाशा आहे. वादळे आणि जहाजांपासून विमाने आणि उपग्रहांपर्यंत, आत्ता काय घडत आहे ते तो दाखवतो, आणि त्याचा तुमच्या पैशाशी काय संबंध आहे ते सांगतो.',
    fullFormGloss: 'तो स्थळ आणि काळ यांमधील घटना एकत्र करतो, बदल ओळखतो आणि ते समजून घेण्यास मदत करतो.',
    problemTitle: 'समस्या',
    problem: [
      'किमती जगातील घटनांमुळे बदलतात. एखादे चक्रीवादळ बंदर बंद करते, युद्ध सागरी मार्ग अडवते, कमकुवत पावसाळा पिकांचे नुकसान करतो, आणि काही दिवसांनी पेट्रोल, भाजीपाला किंवा तुमच्या SIP वर परिणाम दिसतो.',
      'या बदलांमागची माहिती सार्वजनिक आहे, पण ती डझनभर सरकारी आणि संस्थांच्या वेबसाइट्सवर, वेगवेगळ्या स्वरूपात आणि भाषांमध्ये विखुरलेली आहे.',
      'मोठ्या बँका हे सगळे जोडणारे महागडे टर्मिनल विकत घेतात. बहुतेक कुटुंबे, विद्यार्थी आणि छोटे व्यवसाय यांच्याकडे असे काहीच नसते, आणि बहुतेक फायनान्स ॲप्स आकड्यांमागचे जग दाखवत नाहीत.',
    ],
    familyTitle: 'एक कुटुंब, तीन भाग',
    family: [
      { name: 'अर्थमाइंड', role: 'तुमचा वैयक्तिक CFO', body: 'पैशाचा प्रश्न विचारा, जसे जुनी की नवी कर प्रणाली, किंवा गृहकर्ज आधी फेडावे की गुंतवणूक करावी, आणि संपूर्ण हिशोबासह उत्तर मिळवा. ते हिंग्लिशसह 13 भारतीय भाषा बोलते.' },
      { name: 'अर्थ बेंच प्रो', role: 'तुमचे मनी वर्कस्पेस', body: 'उत्पन्न, खर्च, कर्ज आणि नेट वर्थ ट्रॅक करा, म्युच्युअल फंड स्टेटमेंट इम्पोर्ट करा, निवृत्ती आणि विम्याचे नियोजन करा, बाजार पाहा आणि कर व SIP टप्प्याटप्प्याने शिका.' },
      { name: 'SKANDA', role: 'जगावर नजर', body: 'बाजारामागचा लाइव्ह नकाशा. तो किमती हलवणाऱ्या घटना दाखवतो, म्हणजे पैशाचा निर्णय प्रत्यक्ष घडणाऱ्या घटनांपासून सुरू होतो.' },
    ],
    stats: [
      [String(C.arthaModules), 'अर्थ बेंच प्रो मधील मनी मॉड्यूल'],
      [String(C.arthaLanguages), 'अर्थमाइंड मधील भाषा (13 भारतीय, 7 आंतरराष्ट्रीय)'],
      [String(C.skandaLayers), `SKANDA मधील लाइव्ह नकाशा लेयर, ${C.skandaLayerGroups} गटांत`],
      [String(C.skandaTools), 'SKANDA मधील तपासणी साधने'],
    ],
    statsNote: 'SKANDA चा कोड आणि अर्थमाइंडच्या साइटवरून मोजलेले, डिसेंबर 2026.',
    featuresTitle: 'SKANDA च्या नकाशावर काय आहे, आणि पैशासाठी ते का महत्त्वाचे',
    moneyLabel: 'का महत्त्वाचे',
    features: [
      { icon: 'weather', title: 'लाइव्ह ढग, वारा आणि पाऊस', what: 'उपग्रहावरून ढग, वारा आणि पावसाचे रडार, टाइम कंट्रोलसह: वारा 3 दिवस मागे आणि 5 दिवस पुढे, पाऊस मागील 2 तास.', money: 'पावसावर पीक ठरते आणि पिकावर अन्नाच्या किमती. वारा आणि ढग किती सौर आणि पवन वीज तयार होईल ते ठरवतात. उशिरा आलेला पावसाळा भाजीच्या बिलाआधी इथे दिसतो.' },
      { icon: 'flights', title: 'व्यावसायिक, खाजगी आणि लष्करी विमाने', what: 'लाइव्ह विमाने, व्यावसायिक, खाजगी, खाजगी जेट आणि लष्करी अशी विभागलेली.', money: 'गर्दीचे मार्ग विमान कंपन्या आणि हॉटेल्सची मागणी दाखवतात. सीमेजवळील लष्करी उड्डाणे तणावाचे सुरुवातीचे लक्षण असतात, ज्यामुळे तेलाच्या किमती आणि संरक्षण शेअर्स हलू शकतात.' },
      { icon: 'ships', title: 'मालवाहू, टँकर, प्रवासी आणि मासेमारी जहाजे', what: 'प्रकारानुसार लाइव्ह जहाजे, त्यांचे मार्ग, भारतीय बंदरे, सागरी चोकपॉइंट आणि 24 तासांचा रीप्ले.', money: 'जगातील बहुतेक व्यापार समुद्रमार्गे होतो. होर्मुझजवळ थांबलेले टँकर महाग इंधनाचे लक्षण असू शकतात; बंदराबाहेर अडकलेली जहाजे म्हणजे उशिरा माल आणि जास्त किमती.' },
      { icon: 'buses', title: 'लाइव्ह बस आणि ट्रान्झिट', what: 'ऑपरेटरच्या स्वतःच्या GPS वरून बस आणि रेल्वे, साधारण दर 20 सेकंदांनी अपडेट.', money: 'शहर कसे फिरते त्यावरून ते किती गजबजलेले आहे ते कळते: रोजचा प्रवास, दुकानांतील गर्दी, आणि नोकरी व मालमत्तेसाठी भागाची मागणी.' },
      { icon: 'satellites', title: 'सर्व प्रकारचे उपग्रह', what: 'संपर्क आणि Starlink, लष्करी आणि गुप्तचर, GPS आणि नेव्हिगेशन, पृथ्वी-निरीक्षण, अंतराळ स्थानके आणि दुर्बिणी, आणि तारीख स्लाइडरसह NASA प्रतिमा.', money: 'अनेक बँका आणि शेअर बाजारांच्या प्रणाली GPS वरून वेळ घेतात. पृथ्वी-निरीक्षण उपग्रह पिकांचे आरोग्य, पूर आणि आगी दाखवतात, जे विमा कंपन्या आणि कर्ज देणाऱ्यांच्या कामाचे आहे.' },
      { icon: 'cameras', title: 'CCTV आणि लाइव्ह बातम्या', what: 'जगभरातील सार्वजनिक वाहतूक आणि शहर कॅमेरे लाइव्ह प्रीव्ह्यूसह, आणि लाइव्ह न्यूज चॅनेल.', money: 'एखाद्या अफवेवर किंवा फॉरवर्ड मेसेजवर विश्वास ठेवण्याआधी पाण्याखाली गेलेला रस्ता, अडलेले बंदर गेट किंवा ओस बाजार स्वतःच्या डोळ्यांनी पाहा.' },
      { icon: 'hazards', title: 'इशारे, भूकंप आणि आगी', what: 'IMD आणि NDMA चे अधिकृत इशारे, NCS आणि USGS चे भूकंप, सक्रिय आगी आणि तीव्र हवामान.', money: 'आपत्तींचा परिणाम शेतीचे उत्पन्न, कारखाने, विमा आणि पुरवठा साखळीवर होतो. कुटुंबासाठी वेळेवर इशारा म्हणजे माणसे, कागदपत्रे आणि बचत वाचवण्यासाठी वेळ.' },
      { icon: 'daynight', title: 'दिवस आणि रात्रीचे चक्र', what: 'आत्ता पृथ्वीवर कुठे दिवस आणि कुठे रात्र आहे ते दाखवते.', money: 'बाजार सूर्यासोबत उघडतात आणि बंद होतात. मुंबई झोपलेली असताना न्यूयॉर्कमध्ये व्यवहार होतात, आणि रात्रीची बातमी दुसऱ्या दिवशी सकाळी बाजाराची सुरुवात हलवते.' },
    ],
    whyTitle: 'हे लोकांकडे आधीपासून का नाही',
    why: 'हा सगळा डेटा सार्वजनिक आहे, पण तो वेगवेगळ्या साइट्सवर, प्रत्येकाच्या स्वतःच्या स्वरूपात आहे. तो जोडण्याचे काम आतापर्यंत मोठ्या संस्थांचे महागडे टर्मिनल करत होते. SKANDA हे मोफत करतो, आणि प्रत्येक नोंद लाइव्ह, उशिरा आलेली, हाताने ठेवलेली की अंदाजित आहे ते लिहितो, म्हणजे किती विश्वास ठेवायचा ते तुम्हाला कळते.',
    audienceTitle: 'हे कोणाला मदत करते',
    audiences: [
      { icon: 'people', who: 'सामान्य लोक आणि कुटुंबे', how: 'तुमच्या जवळचे इशारे पाहा आणि किमती का बदलत आहेत ते समजून घ्या, मग अर्थमाइंडला तुमच्या भाषेत विचारा की तुमच्या बजेटवर त्याचा काय परिणाम होईल.' },
      { icon: 'tech', who: 'डेव्हलपर आणि सायबर सुरक्षा क्षेत्रातील लोक', how: `${C.skandaToolGroups} गटांत ${C.skandaTools} साधने: DNS, WHOIS, प्रमाणपत्रे, SSL आणि सिक्युरिटी हेडर, BGP मार्ग, इंटरनेटवर उघड्या IoT उपकरणांच्या नोंदी, डेटा लीक तपासणी आणि ब्लॉकचेन लुकअप, सोबत मालवेअर सर्व्हर आणि इंटरनेट आउटेजचा लाइव्ह नकाशा. एखाद्या पेमेंट साइटवर किंवा बनावट बँक डोमेनवर विश्वास ठेवण्याआधी तपासण्यासाठी उपयोगी.` },
      { icon: 'research', who: 'संशोधक आणि विद्यार्थी', how: `आपत्ती, संघर्ष, वाहतूक आणि पायाभूत सुविधांवरील स्वच्छ, खुली माहिती, प्रत्येक नोंदीच्या स्रोतासह, ${C.skandaRoutes} सर्व्हर मार्ग आणि AI एजंट्ससाठी एक MCP सर्व्हरद्वारे.` },
      { icon: 'space', who: 'खगोलशास्त्रज्ञ आणि अंतराळप्रेमी', how: 'मोहिमेनुसार लाइव्ह कक्षा, अंतराळ स्थानके आणि दुर्बिणी, आणि अंतराळ हवामान. सौर वादळे GPS, उपग्रह आणि वीज ग्रीड बिघडवतात.' },
      { icon: 'quant', who: 'क्वांट आणि डेटा विश्लेषक', how: 'वेळ नोंदवलेल्या घटना, जहाजे आणि विमानांची संख्या आणि 24 तासांचा रीप्ले, म्हणजे किमतींच्या हालचालींशी जुळवून एखादी कल्पना डेटावर तपासता येते.' },
      { icon: 'crypto', who: 'क्रिप्टो विश्लेषक', how: 'बिटकॉइन, इथेरियम आणि सोलाना वॉलेटची तपासणी, टोकन संकेत आणि होल्डर गट, आणि लाइव्ह किमती, सोबत घोटाळे मागे सोडतात तो मालवेअर आणि लीक डेटा.' },
    ],
    care: 'तपासणी साधने फक्त तुमच्या मालकीच्या किंवा तपासण्याची परवानगी असलेल्या प्रणालींसाठी आहेत. इथे काहीही गुंतवणूक सल्ला नाही.',
    openArthamind: 'अर्थमाइंड मोफत वापरून पाहा',
    closing: 'हा आहे SKANDA: जगातील घटना एका नकाशावर, अर्थमाइंडद्वारे तुमच्या पैशाशी जोडलेल्या.',
  },
};

/**
 * The intro as a list of short passages for the Listen button, in reading
 * order. Speaking passage by passage keeps Chrome from cutting long speech
 * off, and lets a speed change take effect at the next passage.
 */
export function introPassages(c: IntroCopy): string[] {
  return [
    `SKANDA. ${FULL_FORM}.`,
    c.hello,
    c.problemTitle + '.',
    ...c.problem,
    c.familyTitle + '.',
    ...c.family.map(p => `${p.name}, ${p.role}. ${p.body}`),
    c.featuresTitle + '.',
    ...c.features.map(f => `${f.title}. ${f.what} ${f.money}`),
    c.whyTitle + '. ' + c.why,
    c.audienceTitle + '.',
    ...c.audiences.map(a => `${a.who}. ${a.how}`),
    c.care,
    c.closing,
  ];
}

/** Everything on the intro as one script. */
export function introScript(c: IntroCopy): string {
  return introPassages(c).join(' ');
}
