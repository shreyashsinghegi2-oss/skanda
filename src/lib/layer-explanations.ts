export type ExplanationLocale = 'en' | 'hi' | 'mr';
export interface LayerExplanation { what: string; why: string; limits: string; }

const COPY: Record<string, Record<ExplanationLocale, LayerExplanation>> = {
  maritime: {
    en: { what: 'Ships, ports and shipping corridors assembled from available maritime feeds.', why: 'Maritime activity can reveal congestion, route disruption and supply-chain exposure.', limits: 'AIS coverage is incomplete; vessel positions may be delayed, missing or incorrectly identified. Port and lane risk scores are heuristic screening indicators.' },
    hi: { what: 'उपलब्ध समुद्री फीड से जहाज़ों, बंदरगाहों और समुद्री मार्गों की जानकारी।', why: 'समुद्री गतिविधि से भीड़, मार्ग में बाधा और आपूर्ति-श्रृंखला के जोखिम समझने में मदद मिलती है।', limits: 'AIS कवरेज अधूरा हो सकता है; जहाज़ों की स्थिति देर से मिल सकती है या गलत हो सकती है। जोखिम स्कोर केवल संकेतक हैं।' },
    mr: { what: 'उपलब्ध सागरी फीडमधून जहाजे, बंदरे आणि सागरी मार्गांची माहिती.', why: 'सागरी हालचालींमुळे गर्दी, मार्गातील अडथळे आणि पुरवठा साखळीतील जोखीम समजू शकते.', limits: 'AIS कव्हरेज अपूर्ण असू शकते; जहाजांची स्थिती उशिरा किंवा चुकीची असू शकते. जोखीम गुण हे केवळ प्राथमिक संकेत आहेत.' },
  },
  weather: {
    en: { what: 'Weather observations and model-derived rain, wind and cloud layers.', why: 'Weather can affect safety, transport, ports and agricultural operations.', limits: 'Forecast and observation products have different update cycles and spatial resolution; local conditions may differ.' },
    hi: { what: 'मौसम अवलोकन और मॉडल-आधारित वर्षा, हवा तथा बादल की परतें।', why: 'मौसम सुरक्षा, परिवहन, बंदरगाह और कृषि कार्यों को प्रभावित कर सकता है।', limits: 'पूर्वानुमान और अवलोकन की अपडेट अवधि तथा स्थानिक सटीकता अलग होती है; स्थानीय स्थिति भिन्न हो सकती है।' },
    mr: { what: 'हवामान निरीक्षण आणि मॉडेल-आधारित पाऊस, वारा व ढगांचे स्तर.', why: 'हवामानाचा सुरक्षितता, वाहतूक, बंदरे आणि शेतीच्या कामांवर परिणाम होऊ शकतो.', limits: 'अंदाज आणि निरीक्षणांचे अद्ययावत चक्र व स्थानिक तपशील वेगळे असतात; स्थानिक परिस्थिती भिन्न असू शकते.' },
  },
  hazards: {
    en: { what: 'Reported earthquakes, fires and other hazard events from upstream feeds.', why: 'Hazard reports help operators identify places that may need verification or response.', limits: 'Reports can be revised, duplicated, delayed or geolocated imprecisely; a marker is not proof of impact.' },
    hi: { what: 'बाहरी फीड से प्राप्त भूकंप, आग और अन्य खतरे की रिपोर्ट।', why: 'ये रिपोर्ट उन स्थानों की पहचान में मदद करती हैं जहाँ सत्यापन या कार्रवाई की आवश्यकता हो सकती है।', limits: 'रिपोर्ट बदल सकती हैं, दोहराई जा सकती हैं, देर से आ सकती हैं या गलत स्थान पर हो सकती हैं; मार्कर प्रभाव का प्रमाण नहीं है।' },
    mr: { what: 'बाह्य फीडमधील भूकंप, आग आणि इतर धोक्यांच्या नोंदी.', why: 'पडताळणी किंवा प्रतिसाद आवश्यक असू शकणारी ठिकाणे ओळखण्यास या नोंदी मदत करतात.', limits: 'नोंदी बदलू शकतात, पुनरावृत्त होऊ शकतात किंवा उशिरा/अचूक नसलेल्या ठिकाणी दिसू शकतात; मार्कर म्हणजे परिणामाचा पुरावा नाही.' },
  },
  money_impact: {
    en: { what: 'Curated links between event types and potentially exposed sectors, commodities and currencies.', why: 'It explains plausible economic transmission channels in plain language.', limits: 'Curated rule, not a forecast. No price direction, magnitude or timing is predicted.' },
    hi: { what: 'घटना के प्रकार और संभावित रूप से प्रभावित क्षेत्रों, वस्तुओं तथा मुद्राओं के बीच चुने हुए संबंध।', why: 'यह संभावित आर्थिक प्रभाव के रास्तों को सरल भाषा में समझाता है।', limits: 'यह चुना हुआ नियम है, पूर्वानुमान नहीं। कीमत की दिशा, मात्रा या समय का अनुमान नहीं लगाया जाता।' },
    mr: { what: 'घटनेचे प्रकार आणि संभाव्य प्रभावित क्षेत्रे, वस्तू व चलने यांमधील निवडक संबंध.', why: 'संभाव्य आर्थिक परिणामांचे मार्ग सोप्या भाषेत समजावते.', limits: 'हा निवडक नियम आहे, अंदाज नाही. किंमतीची दिशा, प्रमाण किंवा वेळ भाकीत केली जात नाही.' },
  },
  crop_risk: {
    en: { what: 'Weather-threshold exposure indicators for agricultural areas.', why: 'Heavy rain and strong winds can disrupt crop operations and transport.', limits: 'Not a crop-loss, yield or food-price forecast. Crop stage, soil, irrigation and observed damage are not modelled.' },
    hi: { what: 'कृषि क्षेत्रों के लिए मौसम सीमा-आधारित जोखिम संकेतक।', why: 'भारी वर्षा और तेज़ हवाएँ फसल कार्यों तथा परिवहन को बाधित कर सकती हैं।', limits: 'यह फसल नुकसान, उपज या खाद्य कीमत का पूर्वानुमान नहीं है। फसल चरण, मिट्टी, सिंचाई और वास्तविक नुकसान का मॉडल नहीं है।' },
    mr: { what: 'कृषी क्षेत्रांसाठी हवामान मर्यादांवर आधारित जोखीम निर्देशक.', why: 'अतिवृष्टी आणि जोरदार वारे पीक कामकाज व वाहतूक विस्कळीत करू शकतात.', limits: 'हा पीक नुकसान, उत्पादन किंवा अन्नकिंमत अंदाज नाही. पीक अवस्था, माती, सिंचन आणि प्रत्यक्ष नुकसान मॉडेलमध्ये नाही.' },
  },
};

export function getLayerExplanation(layer: string, locale: ExplanationLocale = 'en'): LayerExplanation | null {
  return COPY[layer]?.[locale] ?? null;
}
export function supportedExplanationLayers(): string[] {
  return Object.keys(COPY);
}
