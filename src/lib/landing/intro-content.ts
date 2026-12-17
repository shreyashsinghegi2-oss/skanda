/**
 * The first-visit introduction on /about, in English (always available),
 * Hindi and Marathi. Positioning follows src/lib/voice-brief.ts: SKANDA is
 * part of Arthamind, the AI-powered financial intelligence platform from
 * Artha Bench, and exists because finance is tied to world events.
 *
 * The "5,000+ people served" figure is the developer's own statement and is
 * shown with that attribution.
 */

export type IntroLang = 'en' | 'hi' | 'mr';

export const FULL_FORM = 'Spatio-temporal Knowledge Aggregation Network for Detection and Analysis';

export interface IntroCopy {
  langName: string;
  speechLang: string;
  heading: string;
  skip: string;
  enter: string;
  listen: string;
  stop: string;
  fullFormTitle: string;
  fullFormGloss: string;
  whatTitle: string;
  what: string;
  arthaTitle: string;
  artha: string[];
  openArthamind: string;
  featuresTitle: string;
  features: string[];
  usesTitle: string;
  uses: [who: string, how: string][];
  reachNumber: string;
  reachText: string;
  reachNote: string;
}

export const INTRO: Record<IntroLang, IntroCopy> = {
  en: {
    langName: 'English',
    speechLang: 'en-IN',
    heading: 'Welcome to SKANDA',
    skip: 'Skip intro',
    enter: 'Enter SKANDA',
    listen: 'Listen',
    stop: 'Stop',
    fullFormTitle: 'What SKANDA stands for',
    fullFormGloss: 'A network that gathers knowledge across place and time, to detect what is happening in the world and help you analyse it.',
    whatTitle: 'What SKANDA is',
    what: 'SKANDA is a free, open-source live map of the world. It brings flights, ships, satellites, earthquakes, weather warnings, fires, conflicts and news from open public sources onto one 3D globe, and labels every record as live, delayed, curated or estimated.',
    arthaTitle: 'Part of Arthamind, from Artha Bench',
    artha: [
      'Arthamind is an AI-powered financial intelligence platform from Artha Bench. It helps people learn finance, explore markets, check financial answers and keep their own research workspace.',
      'In finance, almost everything is tied to world events. A war, a storm, a blocked shipping lane or a solar storm can move oil, currencies and shares within hours.',
      'That is why SKANDA is part of Arthamind: it is Arthamind’s window on the world. It shows the events behind the markets, so research starts from what is actually happening.',
    ],
    openArthamind: 'Open Arthamind',
    featuresTitle: 'What SKANDA gives you',
    features: [
      'Live aircraft, ships and satellites on one globe',
      'Earthquakes, fires, cyclones and official warnings, including IMD, NDMA and NCS for India',
      'Live conflict events from GDELT, ACLED and UCDP, kept apart from curated data',
      'NASA satellite imagery with a date slider',
      'Area alerts by Telegram or webhook when something enters a zone you draw',
      'A 24-hour replay of ships and flights',
      'Voice Insights in English, Hindi and Marathi',
      'An AI assistant and forecaster that run on your own key',
      '75+ open HTTP endpoints and an MCP server for developers and AI agents',
    ],
    usesTitle: 'Who it helps',
    uses: [
      ['Investors and analysts', 'See the world events behind market moves, like conflict near oil routes or storms over major ports.'],
      ['Disaster response', 'An earthquake or cyclone shown with the roads, ports and flights around it, so help is planned faster.'],
      ['Logistics and shipping', 'Ship and flight traffic, storms and risky regions before goods move.'],
      ['Journalists and fact-checkers', 'Check a claim against ships, aircraft, quakes, fires and imagery, with every source cited.'],
      ['Students and researchers', 'Clean, open data on hazards, conflict and infrastructure that anyone can check.'],
      ['Citizens and travellers', 'A free, no-login view of warnings and hazards near you.'],
    ],
    reachNumber: '5,000+',
    reachText: 'people served so far',
    reachNote: 'As stated by Shreyash, the developer of SKANDA.',
  },
  hi: {
    langName: 'हिंदी',
    speechLang: 'hi-IN',
    heading: 'SKANDA में आपका स्वागत है',
    skip: 'परिचय छोड़ें',
    enter: 'SKANDA खोलें',
    listen: 'सुनें',
    stop: 'रोकें',
    fullFormTitle: 'SKANDA का पूरा नाम',
    fullFormGloss: 'स्थान और समय के पार ज्ञान को जोड़ने वाला नेटवर्क, जो दुनिया में हो रही घटनाओं का पता लगाता है और उनके विश्लेषण में मदद करता है।',
    whatTitle: 'SKANDA क्या है',
    what: 'SKANDA दुनिया का एक मुफ़्त, ओपन-सोर्स लाइव नक्शा है। यह खुले सार्वजनिक स्रोतों से उड़ानें, जहाज़, उपग्रह, भूकंप, मौसम चेतावनियाँ, आग, संघर्ष और ख़बरें एक 3D ग्लोब पर लाता है, और हर रिकॉर्ड पर बताता है कि वह लाइव है, देर से आया है, संकलित है या अनुमानित।',
    arthaTitle: 'अर्थमाइंड का हिस्सा, अर्थ बेंच से',
    artha: [
      'अर्थमाइंड, अर्थ बेंच का AI-आधारित वित्तीय इंटेलिजेंस प्लेटफ़ॉर्म है। यह लोगों को वित्त सीखने, बाज़ार समझने, वित्तीय जवाब जाँचने और अपना रिसर्च वर्कस्पेस रखने में मदद करता है।',
      'वित्त में लगभग हर चीज़ दुनिया की घटनाओं से जुड़ी है। एक युद्ध, एक तूफ़ान, बंद समुद्री रास्ता या सौर तूफ़ान कुछ ही घंटों में तेल, मुद्राओं और शेयरों को हिला सकता है।',
      'इसीलिए SKANDA अर्थमाइंड का हिस्सा है: यह दुनिया को देखने के लिए अर्थमाइंड की खिड़की है। यह बाज़ारों के पीछे की घटनाएँ दिखाता है, ताकि रिसर्च असल में हो रही घटनाओं से शुरू हो।',
    ],
    openArthamind: 'अर्थमाइंड खोलें',
    featuresTitle: 'SKANDA आपको क्या देता है',
    features: [
      'एक ही ग्लोब पर लाइव विमान, जहाज़ और उपग्रह',
      'भूकंप, आग, चक्रवात और आधिकारिक चेतावनियाँ, भारत के लिए IMD, NDMA और NCS सहित',
      'GDELT, ACLED और UCDP से लाइव संघर्ष घटनाएँ, संकलित डेटा से अलग',
      'तारीख़ स्लाइडर के साथ NASA उपग्रह चित्र',
      'आपके बनाए क्षेत्र में कुछ आने पर Telegram या वेबहुक से अलर्ट',
      'जहाज़ों और उड़ानों का 24 घंटे का रीप्ले',
      'अंग्रेज़ी, हिंदी और मराठी में Voice Insights',
      'आपकी अपनी key पर चलने वाला AI सहायक और पूर्वानुमान',
      'डेवलपर्स और AI एजेंट्स के लिए 75+ खुले HTTP एंडपॉइंट और एक MCP सर्वर',
    ],
    usesTitle: 'यह किनकी मदद करता है',
    uses: [
      ['निवेशक और विश्लेषक', 'बाज़ार की चाल के पीछे की घटनाएँ देखें, जैसे तेल मार्गों के पास संघर्ष या बड़े बंदरगाहों पर तूफ़ान।'],
      ['आपदा राहत', 'भूकंप या चक्रवात के साथ आसपास की सड़कें, बंदरगाह और उड़ानें, ताकि मदद जल्दी पहुँचे।'],
      ['लॉजिस्टिक्स और शिपिंग', 'माल भेजने से पहले जहाज़ और उड़ान यातायात, तूफ़ान और जोखिम वाले क्षेत्र।'],
      ['पत्रकार और फ़ैक्ट-चेकर', 'किसी दावे को जहाज़ों, विमानों, भूकंप, आग और उपग्रह चित्रों से जाँचें, हर स्रोत के साथ।'],
      ['छात्र और शोधकर्ता', 'आपदा, संघर्ष और बुनियादी ढाँचे पर साफ़, खुला डेटा जिसे कोई भी जाँच सकता है।'],
      ['नागरिक और यात्री', 'आपके आसपास की चेतावनियाँ और ख़तरे, मुफ़्त और बिना लॉगिन।'],
    ],
    reachNumber: '5,000+',
    reachText: 'लोगों तक अब तक पहुँचा',
    reachNote: 'SKANDA के डेवलपर श्रेयश के अनुसार।',
  },
  mr: {
    langName: 'मराठी',
    speechLang: 'mr-IN',
    heading: 'SKANDA मध्ये आपले स्वागत आहे',
    skip: 'परिचय वगळा',
    enter: 'SKANDA उघडा',
    listen: 'ऐका',
    stop: 'थांबवा',
    fullFormTitle: 'SKANDA चे पूर्ण नाव',
    fullFormGloss: 'स्थळ आणि काळ यांमधील ज्ञान एकत्र करणारे नेटवर्क, जे जगात काय घडत आहे ते ओळखते आणि त्याचे विश्लेषण करण्यास मदत करते.',
    whatTitle: 'SKANDA म्हणजे काय',
    what: 'SKANDA हा जगाचा मोफत, ओपन-सोर्स लाइव्ह नकाशा आहे. तो खुल्या सार्वजनिक स्रोतांमधून विमाने, जहाजे, उपग्रह, भूकंप, हवामान इशारे, आगी, संघर्ष आणि बातम्या एकाच 3D ग्लोबवर आणतो, आणि प्रत्येक नोंद लाइव्ह, उशिरा आलेली, संकलित की अंदाजित आहे हे सांगतो.',
    arthaTitle: 'अर्थमाइंडचा भाग, अर्थ बेंचकडून',
    artha: [
      'अर्थमाइंड हे अर्थ बेंचचे AI-आधारित आर्थिक इंटेलिजन्स प्लॅटफॉर्म आहे. ते लोकांना अर्थशास्त्र शिकण्यास, बाजार समजून घेण्यास, आर्थिक उत्तरे तपासण्यास आणि स्वतःचे संशोधन वर्कस्पेस ठेवण्यास मदत करते.',
      'अर्थविश्वात जवळजवळ सर्व काही जगातील घटनांशी जोडलेले असते. एखादे युद्ध, वादळ, बंद झालेला सागरी मार्ग किंवा सौर वादळ काही तासांत तेल, चलने आणि शेअर्स हलवू शकते.',
      'म्हणूनच SKANDA अर्थमाइंडचा भाग आहे: SKANDA म्हणजे जगाकडे पाहण्यासाठी अर्थमाइंडची खिडकी. ते बाजारांमागील घटना दाखवते, जेणेकरून संशोधन प्रत्यक्ष घडणाऱ्या घटनांपासून सुरू होते.',
    ],
    openArthamind: 'अर्थमाइंड उघडा',
    featuresTitle: 'SKANDA तुम्हाला काय देते',
    features: [
      'एकाच ग्लोबवर लाइव्ह विमाने, जहाजे आणि उपग्रह',
      'भूकंप, आगी, चक्रीवादळे आणि अधिकृत इशारे, भारतासाठी IMD, NDMA आणि NCS सह',
      'GDELT, ACLED आणि UCDP मधील लाइव्ह संघर्ष घटना, संकलित माहितीपासून वेगळ्या',
      'तारीख स्लाइडरसह NASA उपग्रह प्रतिमा',
      'तुम्ही आखलेल्या क्षेत्रात काही आले की Telegram किंवा वेबहुकद्वारे सूचना',
      'जहाजे आणि विमानांचा 24 तासांचा रीप्ले',
      'इंग्रजी, हिंदी आणि मराठीत Voice Insights',
      'तुमच्या स्वतःच्या key वर चालणारा AI सहाय्यक आणि अंदाज',
      'डेव्हलपर्स आणि AI एजंट्ससाठी 75+ खुले HTTP एंडपॉइंट आणि एक MCP सर्व्हर',
    ],
    usesTitle: 'हे कोणाला मदत करते',
    uses: [
      ['गुंतवणूकदार आणि विश्लेषक', 'बाजारातील हालचालींमागील घटना पाहा, जसे तेल मार्गांजवळील संघर्ष किंवा मोठ्या बंदरांवरील वादळे.'],
      ['आपत्ती प्रतिसाद', 'भूकंप किंवा चक्रीवादळ आणि आजूबाजूचे रस्ते, बंदरे आणि विमाने एकत्र, म्हणजे मदत लवकर पोहोचते.'],
      ['लॉजिस्टिक्स आणि शिपिंग', 'माल पाठवण्यापूर्वी जहाज आणि विमान वाहतूक, वादळे आणि धोकादायक प्रदेश.'],
      ['पत्रकार आणि फॅक्ट-चेकर्स', 'एखादा दावा जहाजे, विमाने, भूकंप, आगी आणि उपग्रह प्रतिमांशी तपासा, प्रत्येक स्रोतासह.'],
      ['विद्यार्थी आणि संशोधक', 'आपत्ती, संघर्ष आणि पायाभूत सुविधांवरील स्वच्छ, खुली माहिती जी कोणीही तपासू शकतो.'],
      ['नागरिक आणि प्रवासी', 'तुमच्या जवळचे इशारे आणि धोके, मोफत आणि लॉगिनशिवाय.'],
    ],
    reachNumber: '5,000+',
    reachText: 'लोकांपर्यंत आतापर्यंत पोहोचले',
    reachNote: 'SKANDA चे डेव्हलपर श्रेयश यांच्या म्हणण्यानुसार.',
  },
};

/** Everything on the intro, as one script for the Listen button. */
export function introScript(c: IntroCopy): string {
  return [
    c.heading + '.',
    `${c.fullFormTitle}: ${FULL_FORM}.`,
    c.fullFormGloss,
    c.whatTitle + '.',
    c.what,
    c.arthaTitle + '.',
    ...c.artha,
    c.featuresTitle + '.',
    ...c.features.map(f => f + '.'),
    c.usesTitle + '.',
    ...c.uses.map(([w, h]) => `${w}: ${h}`),
    `${c.reachNumber} ${c.reachText}. ${c.reachNote}`,
  ].join(' ');
}
