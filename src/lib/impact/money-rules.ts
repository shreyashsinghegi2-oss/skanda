/**
 * SKANDA — transparent event-to-economy mappings.
 *
 * These are curated exposure pathways, not market predictions. They describe
 * which sectors, commodities and currencies may be exposed to an event type;
 * they do not estimate price direction, magnitude or timing.
 */

export const IMPACT_LABEL = 'curated rule, not a forecast' as const;

export type ImpactEventKind =
  | 'port_closure'
  | 'cyclone'
  | 'earthquake'
  | 'conflict'
  | 'fire'
  | 'shipping_delay';

export type ImpactLocale = 'en' | 'hi' | 'mr';

export interface ImpactEvent {
  kind: ImpactEventKind | string;
  title?: string;
  country?: string;
  region?: string;
  severity?: string;
  source?: string;
}

export interface MoneyImpact {
  eventKind: ImpactEventKind;
  eventTitle: string;
  label: typeof IMPACT_LABEL;
  locale: ImpactLocale;
  sectors: string[];
  commodities: string[];
  currencies: string[];
  reason: string;
  transmission: string;
  indiaRelevance: string;
}

interface CuratedRule {
  sectors: string[];
  commodities: string[];
  currencies: string[];
  reason: Record<ImpactLocale, string>;
  transmission: Record<ImpactLocale, string>;
  indiaRelevance: Record<ImpactLocale, string>;
}

const RULES: Record<ImpactEventKind, CuratedRule> = {
  port_closure: {
    sectors: ['Shipping and logistics', 'Importers and exporters', 'Energy', 'Manufacturing'],
    commodities: ['Crude oil', 'LNG', 'Coal', 'Fertilisers', 'Food grains'],
    currencies: ['INR', 'USD'],
    reason: {
      en: 'A closed port can delay cargo handling and restrict the movement of imported inputs and exported goods.',
      hi: 'बंदरगाह बंद होने से माल की आवाजाही और आयातित कच्चे माल तथा निर्यात में देरी हो सकती है।',
      mr: 'बंदर बंद झाल्यास मालाची हाताळणी, आयातित कच्चा माल आणि निर्यात यांना विलंब होऊ शकतो.',
    },
    transmission: {
      en: 'Longer vessel waits and rerouting can raise freight, insurance and inventory costs; supply disruptions can affect downstream production.',
      hi: 'जहाज़ों की प्रतीक्षा और मार्ग बदलने से मालभाड़ा, बीमा और भंडारण लागत बढ़ सकती है; आपूर्ति बाधित होने पर उत्पादन प्रभावित हो सकता है।',
      mr: 'जहाजांची प्रतीक्षा आणि मार्गबदलामुळे वाहतूक, विमा व साठवण खर्च वाढू शकतो; पुरवठा खंडित झाल्यास उत्पादनावर परिणाम होऊ शकतो.',
    },
    indiaRelevance: {
      en: 'Relevant to Indian importers of energy, fertilisers and industrial inputs, and exporters using the affected port.',
      hi: 'प्रभावित बंदरगाह का उपयोग करने वाले भारतीय ऊर्जा, उर्वरक और औद्योगिक सामग्री आयातकों तथा निर्यातकों के लिए प्रासंगिक।',
      mr: 'प्रभावित बंदर वापरणाऱ्या भारतीय ऊर्जा, खते आणि औद्योगिक साहित्य आयातदार व निर्यातदारांसाठी महत्त्वाचे.',
    },
  },
  cyclone: {
    sectors: ['Agriculture', 'Ports and logistics', 'Power utilities', 'Insurance'],
    commodities: ['Rice', 'Wheat', 'Sugar', 'Cotton', 'Edible oils'],
    currencies: ['INR'],
    reason: {
      en: 'Strong winds, heavy rain and coastal flooding can damage crops, infrastructure and port operations.',
      hi: 'तेज़ हवाएँ, भारी बारिश और तटीय बाढ़ फसलों, बुनियादी ढाँचे और बंदरगाह संचालन को नुकसान पहुँचा सकते हैं।',
      mr: 'वेगवान वारे, अतिवृष्टी आणि किनारी पूर पिके, पायाभूत सुविधा व बंदरांच्या कामकाजाचे नुकसान करू शकतात.',
    },
    transmission: {
      en: 'Crop losses, transport interruptions and power outages can increase replacement, distribution and repair costs.',
      hi: 'फसल नुकसान, परिवहन रुकावट और बिजली कटौती से प्रतिस्थापन, वितरण और मरम्मत लागत बढ़ सकती है।',
      mr: 'पीक नुकसान, वाहतूक खंडित होणे आणि वीजपुरवठा खंडित झाल्याने पर्यायी पुरवठा, वितरण व दुरुस्ती खर्च वाढू शकतो.',
    },
    indiaRelevance: {
      en: 'Especially relevant to exposed coastal districts, agricultural supply chains and ports on the affected Indian coastline.',
      hi: 'प्रभावित भारतीय तट के तटीय जिलों, कृषि आपूर्ति श्रृंखलाओं और बंदरगाहों के लिए विशेष रूप से प्रासंगिक।',
      mr: 'प्रभावित भारतीय किनारपट्टीवरील जिल्हे, कृषी पुरवठा साखळी आणि बंदरांसाठी विशेष महत्त्वाचे.',
    },
  },
  earthquake: {
    sectors: ['Construction', 'Infrastructure', 'Insurance', 'Manufacturing'],
    commodities: ['Cement', 'Steel', 'Copper', 'Construction materials'],
    currencies: ['INR'],
    reason: {
      en: 'Ground shaking can damage buildings, transport links, utilities and industrial facilities.',
      hi: 'भूकंप के झटके इमारतों, परिवहन मार्गों, उपयोगिताओं और औद्योगिक सुविधाओं को नुकसान पहुँचा सकते हैं।',
      mr: 'भूकंपाच्या धक्क्यांमुळे इमारती, वाहतूक मार्ग, वीज-पाणी सेवा आणि औद्योगिक सुविधा बाधित होऊ शकतात.',
    },
    transmission: {
      en: 'Repair and reconstruction may increase demand for building materials, while damaged facilities can interrupt local production and trade.',
      hi: 'मरम्मत और पुनर्निर्माण से निर्माण सामग्री की मांग बढ़ सकती है, जबकि क्षतिग्रस्त सुविधाएँ स्थानीय उत्पादन और व्यापार रोक सकती हैं।',
      mr: 'दुरुस्ती व पुनर्बांधणीमुळे बांधकाम साहित्याची मागणी वाढू शकते; नुकसान झालेल्या सुविधांमुळे स्थानिक उत्पादन व व्यापार थांबू शकतो.',
    },
    indiaRelevance: {
      en: 'Relevant to Indian regions and supply chains near the affected area; actual exposure depends on damage and infrastructure resilience.',
      hi: 'प्रभावित क्षेत्र के पास के भारतीय क्षेत्रों और आपूर्ति श्रृंखलाओं के लिए प्रासंगिक; वास्तविक असर नुकसान और बुनियादी ढाँचे की क्षमता पर निर्भर है।',
      mr: 'प्रभावित भागाजवळील भारतीय प्रदेश व पुरवठा साखळ्यांसाठी महत्त्वाचे; प्रत्यक्ष परिणाम नुकसान आणि पायाभूत सुविधांच्या क्षमतेवर अवलंबून असतो.',
    },
  },
  conflict: {
    sectors: ['Energy', 'Shipping and logistics', 'Agriculture', 'Defence supply chains'],
    commodities: ['Crude oil', 'Natural gas', 'Gold', 'Wheat', 'Fertilisers'],
    currencies: ['USD', 'INR'],
    reason: {
      en: 'Conflict can threaten production sites, transport corridors and trade routes, and can increase uncertainty around supply.',
      hi: 'संघर्ष उत्पादन स्थलों, परिवहन गलियारों और व्यापार मार्गों को खतरे में डाल सकता है तथा आपूर्ति को लेकर अनिश्चितता बढ़ा सकता है।',
      mr: 'संघर्षामुळे उत्पादन केंद्रे, वाहतूक मार्ग आणि व्यापार मार्ग धोक्यात येऊ शकतात व पुरवठ्याबाबत अनिश्चितता वाढू शकते.',
    },
    transmission: {
      en: 'Supply interruptions, rerouting, sanctions and higher insurance costs can affect input availability and trade expenses.',
      hi: 'आपूर्ति रुकावट, मार्ग परिवर्तन, प्रतिबंध और अधिक बीमा लागत से कच्चे माल की उपलब्धता और व्यापार खर्च प्रभावित हो सकते हैं।',
      mr: 'पुरवठ्यातील अडथळे, मार्गबदल, निर्बंध आणि वाढलेला विमा खर्च यामुळे कच्च्या मालाची उपलब्धता व व्यापार खर्च बदलू शकतो.',
    },
    indiaRelevance: {
      en: 'India may be exposed through imported energy, fertilisers, food inputs and shipping routes; the effect depends on the location and duration.',
      hi: 'भारत आयातित ऊर्जा, उर्वरक, खाद्य इनपुट और समुद्री मार्गों के माध्यम से प्रभावित हो सकता है; असर स्थान और अवधि पर निर्भर है।',
      mr: 'आयातित ऊर्जा, खते, अन्नघटक आणि सागरी मार्गांमुळे भारतावर परिणाम होऊ शकतो; तो ठिकाण व कालावधीवर अवलंबून असतो.',
    },
  },
  fire: {
    sectors: ['Agriculture', 'Energy and utilities', 'Manufacturing', 'Insurance'],
    commodities: ['Timber', 'Crude oil', 'Refined fuels', 'Industrial metals', 'Grains'],
    currencies: ['INR'],
    reason: {
      en: 'A significant fire can damage crops, industrial sites, storage facilities, power assets or transport infrastructure.',
      hi: 'बड़ी आग फसलों, औद्योगिक स्थलों, भंडारण सुविधाओं, बिजली परिसंपत्तियों या परिवहन ढाँचे को नुकसान पहुँचा सकती है।',
      mr: 'मोठ्या आगीमुळे पिके, औद्योगिक ठिकाणे, साठवण सुविधा, ऊर्जा मालमत्ता किंवा वाहतूक पायाभूत सुविधांचे नुकसान होऊ शकते.',
    },
    transmission: {
      en: 'Asset damage and temporary shutdowns can interrupt output and distribution and create repair or replacement costs.',
      hi: 'संपत्ति का नुकसान और अस्थायी बंदी उत्पादन व वितरण रोक सकती है तथा मरम्मत या प्रतिस्थापन लागत पैदा कर सकती है।',
      mr: 'मालमत्तेचे नुकसान आणि तात्पुरती बंदी उत्पादन व वितरणात अडथळा आणू शकते आणि दुरुस्ती किंवा बदलाचा खर्च निर्माण करू शकते.',
    },
    indiaRelevance: {
      en: 'Relevant when the affected site is connected to Indian agricultural, energy or industrial supply chains.',
      hi: 'जब प्रभावित स्थल भारतीय कृषि, ऊर्जा या औद्योगिक आपूर्ति श्रृंखलाओं से जुड़ा हो, तब प्रासंगिक।',
      mr: 'प्रभावित ठिकाण भारतीय कृषी, ऊर्जा किंवा औद्योगिक पुरवठा साखळीशी जोडलेले असल्यास महत्त्वाचे.',
    },
  },
  shipping_delay: {
    sectors: ['Retail and consumer goods', 'Manufacturing', 'Pharmaceuticals', 'Automotive', 'Energy'],
    commodities: ['Container freight', 'Crude oil', 'LNG', 'Fertilisers', 'Electronics'],
    currencies: ['USD', 'INR'],
    reason: {
      en: 'A delayed vessel or disrupted route can postpone the arrival of components, finished goods and raw materials.',
      hi: 'जहाज़ में देरी या बाधित मार्ग से पुर्ज़ों, तैयार माल और कच्चे माल का आगमन देर से हो सकता है।',
      mr: 'जहाजाला विलंब किंवा मार्गात अडथळा आल्यास सुटे भाग, तयार माल आणि कच्चा माल उशिरा पोहोचू शकतो.',
    },
    transmission: {
      en: 'Longer lead times can raise freight and inventory costs, create production bottlenecks and delay deliveries.',
      hi: 'लंबे लीड टाइम से मालभाड़ा और भंडारण लागत बढ़ सकती है, उत्पादन में बाधा आ सकती है और डिलीवरी देर से हो सकती है।',
      mr: 'वाढलेल्या पुरवठा कालावधीमुळे वाहतूक व साठवण खर्च वाढू शकतो, उत्पादनात अडथळे येऊ शकतात आणि वितरण उशिरा होऊ शकते.',
    },
    indiaRelevance: {
      en: 'Relevant to Indian firms dependent on imported components, energy, fertilisers or export shipping capacity.',
      hi: 'आयातित पुर्ज़ों, ऊर्जा, उर्वरकों या निर्यात समुद्री क्षमता पर निर्भर भारतीय कंपनियों के लिए प्रासंगिक।',
      mr: 'आयातित सुटे भाग, ऊर्जा, खते किंवा निर्यात सागरी क्षमतेवर अवलंबून असलेल्या भारतीय कंपन्यांसाठी महत्त्वाचे.',
    },
  },
};

const KIND_ALIASES: Record<string, ImpactEventKind> = {
  port: 'port_closure',
  port_closed: 'port_closure',
  port_closure: 'port_closure',
  cyclone: 'cyclone',
  tropical_cyclone: 'cyclone',
  earthquake: 'earthquake',
  quake: 'earthquake',
  conflict: 'conflict',
  war: 'conflict',
  armed_conflict: 'conflict',
  fire: 'fire',
  wildfire: 'fire',
  industrial_fire: 'fire',
  shipping_delay: 'shipping_delay',
  vessel_delay: 'shipping_delay',
  shipping_disruption: 'shipping_delay',
};

export function normalizeImpactEventKind(kind: string): ImpactEventKind | null {
  return KIND_ALIASES[kind.trim().toLowerCase().replace(/[\s-]+/g, '_')] ?? null;
}

/**
 * Returns one curated exposure mapping for a supported event.
 * Unknown kinds intentionally return null rather than guessing.
 */
export function buildMoneyImpact(event: ImpactEvent, locale: ImpactLocale = 'en'): MoneyImpact | null {
  const eventKind = normalizeImpactEventKind(event.kind);
  if (!eventKind) return null;

  const rule = RULES[eventKind];
  return {
    eventKind,
    eventTitle: event.title?.trim() || eventKind.replace(/_/g, ' '),
    label: IMPACT_LABEL,
    locale,
    sectors: [...rule.sectors],
    commodities: [...rule.commodities],
    currencies: [...rule.currencies],
    reason: rule.reason[locale],
    transmission: rule.transmission[locale],
    indiaRelevance: rule.indiaRelevance[locale],
  };
}

export function supportedImpactEventKinds(): ImpactEventKind[] {
  return Object.keys(RULES) as ImpactEventKind[];
}
