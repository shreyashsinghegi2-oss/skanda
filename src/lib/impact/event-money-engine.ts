/**
 * Curated event-to-money impact rules.
 *
 * These are explainable sector-exposure heuristics, not market predictions.
 * No live prices, probabilities, or causal claims are generated here.
 */

export const EVENT_TYPES = [
  'port-closure',
  'cyclone',
  'earthquake',
  'conflict',
  'fire',
  'shipping-delay',
] as const;

export type ImpactEventType = (typeof EVENT_TYPES)[number];
export type ImpactLocale = 'en' | 'hi' | 'mr';
export type Profession = 'farmer' | 'student' | 'trader' | 'family' | 'small-business';

export interface ImpactEvent {
  type: ImpactEventType;
  /** Optional place label from the upstream event feed. */
  location?: string;
  /** Optional country/region code; India is treated as the default focus. */
  countryCode?: string;
}

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface MoneyImpact {
  sectors: string[];
  commodities: string[];
  currencies: string[];
  professions: Profession[];
  reason: LocalizedText;
  moneyEffect: LocalizedText;
  indiaFocus: boolean;
  evidenceLabel: LocalizedText;
  disclaimer: 'Research only, not investment advice';
}

interface ImpactRule {
  sectors: string[];
  commodities: string[];
  currencies: string[];
  professions: Profession[];
  reason: LocalizedText;
  moneyEffect: LocalizedText;
}

const RULES: Record<ImpactEventType, ImpactRule> = {
  'port-closure': {
    sectors: ['shipping', 'logistics', 'importers', 'exporters', 'manufacturing'],
    commodities: ['crude oil', 'LNG', 'fertiliser', 'container freight'],
    currencies: ['INR', 'USD'],
    professions: ['trader', 'family', 'small-business'],
    reason: {
      en: 'A closed port can slow cargo handling and create rerouting or storage costs.',
      hi: 'बंदरगाह बंद होने से माल की आवाजाही धीमी हो सकती है और मार्ग बदलने या भंडारण की लागत बढ़ सकती है।',
      mr: 'बंदर बंद झाल्यास मालाची हाताळणी मंदावू शकते आणि मार्ग बदलणे किंवा साठवणुकीचा खर्च वाढू शकतो.',
    },
    moneyEffect: {
      en: 'Importers and exporters may face delays; freight and input costs can be affected.',
      hi: 'आयातकों और निर्यातकों को देरी हो सकती है; मालभाड़े और कच्चे माल की लागत प्रभावित हो सकती है।',
      mr: 'आयातदार आणि निर्यातदारांना विलंब होऊ शकतो; वाहतूक आणि कच्च्या मालाचा खर्च प्रभावित होऊ शकतो.',
    },
  },
  cyclone: {
    sectors: ['agriculture', 'fisheries', 'power', 'insurance', 'transport'],
    commodities: ['rice', 'vegetable oils', 'cotton', 'diesel'],
    currencies: ['INR'],
    professions: ['farmer', 'family', 'small-business', 'trader'],
    reason: {
      en: 'High winds, heavy rain and coastal disruption can affect crops, fishing, power and transport.',
      hi: 'तेज़ हवा, भारी बारिश और तटीय व्यवधान फसलों, मछली पकड़ने, बिजली और परिवहन को प्रभावित कर सकते हैं।',
      mr: 'जोरदार वारे, मुसळधार पाऊस आणि किनारी अडथळे पिके, मासेमारी, वीज आणि वाहतुकीवर परिणाम करू शकतात.',
    },
    moneyEffect: {
      en: 'Farm income, food supply, local business activity and household repair costs may be affected.',
      hi: 'किसानों की आय, खाद्य आपूर्ति, स्थानीय कारोबार और घरों की मरम्मत का खर्च प्रभावित हो सकता है।',
      mr: 'शेतकऱ्यांचे उत्पन्न, अन्नपुरवठा, स्थानिक व्यवसाय आणि घरांच्या दुरुस्तीचा खर्च प्रभावित होऊ शकतो.',
    },
  },
  earthquake: {
    sectors: ['construction', 'infrastructure', 'insurance', 'utilities', 'transport'],
    commodities: ['steel', 'cement', 'copper', 'fuel'],
    currencies: ['INR'],
    professions: ['family', 'small-business', 'trader'],
    reason: {
      en: 'Damage or safety inspections can interrupt buildings, roads, utilities and local supply chains.',
      hi: 'नुकसान या सुरक्षा जांच से इमारतों, सड़कों, सेवाओं और स्थानीय आपूर्ति शृंखलाओं में रुकावट आ सकती है।',
      mr: 'नुकसान किंवा सुरक्षा तपासणीमुळे इमारती, रस्ते, सेवा आणि स्थानिक पुरवठा साखळीत अडथळे येऊ शकतात.',
    },
    moneyEffect: {
      en: 'Repairs, business interruption and replacement materials can affect local costs and income.',
      hi: 'मरम्मत, कारोबार में रुकावट और निर्माण सामग्री की जरूरत से स्थानीय लागत और आय प्रभावित हो सकती है।',
      mr: 'दुरुस्ती, व्यवसायातील खंड आणि बांधकाम साहित्याची गरज यामुळे स्थानिक खर्च व उत्पन्न प्रभावित होऊ शकते.',
    },
  },
  conflict: {
    sectors: ['energy', 'shipping', 'aviation', 'insurance', 'defence supply chains'],
    commodities: ['crude oil', 'natural gas', 'gold', 'fertiliser'],
    currencies: ['USD', 'INR'],
    professions: ['trader', 'family', 'small-business'],
    reason: {
      en: 'Conflict can raise route, insurance and energy-supply uncertainty, especially around trade corridors.',
      hi: 'संघर्ष से व्यापार मार्गों, बीमा और ऊर्जा आपूर्ति को लेकर अनिश्चितता बढ़ सकती है।',
      mr: 'संघर्षामुळे व्यापारमार्ग, विमा आणि ऊर्जा पुरवठ्याबाबत अनिश्चितता वाढू शकते.',
    },
    moneyEffect: {
      en: 'Fuel, freight and imported-input costs may change; the direction and size are not predictable from this rule.',
      hi: 'ईंधन, मालभाड़े और आयातित कच्चे माल की लागत बदल सकती है; इस नियम से दिशा या मात्रा का अनुमान नहीं लगाया जाता।',
      mr: 'इंधन, वाहतूक आणि आयातित कच्च्या मालाचा खर्च बदलू शकतो; या नियमातून दिशा किंवा प्रमाणाचा अंदाज दिला जात नाही.',
    },
  },
  fire: {
    sectors: ['agriculture', 'forestry', 'utilities', 'insurance', 'local transport'],
    commodities: ['timber', 'food crops', 'electricity'],
    currencies: ['INR'],
    professions: ['farmer', 'family', 'small-business'],
    reason: {
      en: 'A fire can damage crops, property, power assets or transport links in the affected area.',
      hi: 'आग प्रभावित क्षेत्र में फसलों, संपत्ति, बिजली परिसंपत्तियों या परिवहन संपर्कों को नुकसान पहुंचा सकती है।',
      mr: 'आगीमुळे प्रभावित भागातील पिके, मालमत्ता, वीज सुविधा किंवा वाहतूक मार्गांचे नुकसान होऊ शकते.',
    },
    moneyEffect: {
      en: 'Local livelihoods, repair needs, food availability and service costs may be affected.',
      hi: 'स्थानीय आजीविका, मरम्मत की जरूरत, खाद्य उपलब्धता और सेवाओं की लागत प्रभावित हो सकती है।',
      mr: 'स्थानिक उपजीविका, दुरुस्तीची गरज, अन्नाची उपलब्धता आणि सेवांचा खर्च प्रभावित होऊ शकतो.',
    },
  },
  'shipping-delay': {
    sectors: ['shipping', 'logistics', 'retail', 'manufacturing', 'importers'],
    commodities: ['container freight', 'crude oil', 'LNG', 'industrial components'],
    currencies: ['USD', 'INR'],
    professions: ['trader', 'family', 'small-business'],
    reason: {
      en: 'Longer transit times can tie up working capital and delay components or finished goods.',
      hi: 'लंबे परिवहन समय से कार्यशील पूंजी अटक सकती है और पुर्जों या तैयार माल की डिलीवरी देर से हो सकती है।',
      mr: 'प्रवासाचा कालावधी वाढल्यास कार्यकारी भांडवल अडकू शकते आणि सुटे भाग किंवा तयार माल उशिरा पोहोचू शकतो.',
    },
    moneyEffect: {
      en: 'Businesses may face inventory gaps, storage fees or higher freight costs; consumers may see delayed availability.',
      hi: 'व्यवसायों को स्टॉक की कमी, भंडारण शुल्क या अधिक मालभाड़े का सामना करना पड़ सकता है; उपभोक्ताओं को सामान देर से मिल सकता है।',
      mr: 'व्यवसायांना साठ्याची कमतरता, साठवण शुल्क किंवा जास्त वाहतूक खर्च सहन करावा लागू शकतो; ग्राहकांना वस्तू उशिरा मिळू शकतात.',
    },
  },
};

const INDIA_CURRENCIES = new Set(['INR']);

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

/** Return the curated impact explanation for an event, in the requested language. */
export function explainEventImpact(event: ImpactEvent, locale: ImpactLocale = 'en'): MoneyImpact {
  const rule = RULES[event.type];
  const indiaFocus = !event.countryCode || event.countryCode.toUpperCase() === 'IN';
  return {
    sectors: [...rule.sectors],
    commodities: [...rule.commodities],
    currencies: unique([...rule.currencies, ...(indiaFocus ? [...INDIA_CURRENCIES] : [])]),
    professions: [...rule.professions],
    reason: rule.reason,
    moneyEffect: rule.moneyEffect,
    indiaFocus,
    evidenceLabel: {
      en: 'Curated rule, not a forecast',
      hi: 'संपादित नियम, पूर्वानुमान नहीं',
      mr: 'निवडलेला नियम, अंदाज नाही',
    },
    disclaimer: 'Research only, not investment advice',
  };
}

/** Filter a known impact by profession without changing its underlying explanation. */
export function impactForProfession(impact: MoneyImpact, profession: Profession): MoneyImpact {
  return {
    ...impact,
    sectors: [...impact.sectors],
    commodities: [...impact.commodities],
    currencies: [...impact.currencies],
    professions: impact.professions.includes(profession) ? [profession] : [],
  };
}

/** Narrow a list of impacts to events that have a documented exposure for a profession. */
export function filterImpactsByProfession(
  impacts: Array<{ event: ImpactEvent; impact: MoneyImpact }>,
  profession: Profession,
): Array<{ event: ImpactEvent; impact: MoneyImpact }> {
  return impacts.filter(({ impact }) => impact.professions.includes(profession));
}
