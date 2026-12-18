import { buildMoneyImpact, type ImpactEvent, type ImpactLocale } from './money-rules';

export type ImpactProfession = 'farmer' | 'student' | 'trader' | 'family' | 'small_business';

const PROFILE_SECTORS: Record<ImpactProfession, string[]> = {
  farmer: ['Agriculture', 'Energy and utilities', 'Ports and logistics'],
  student: ['Retail and consumer goods', 'Energy and utilities', 'Construction'],
  trader: ['Shipping and logistics', 'Importers and exporters', 'Energy', 'Manufacturing', 'Retail and consumer goods'],
  family: ['Agriculture', 'Energy and utilities', 'Retail and consumer goods'],
  small_business: ['Manufacturing', 'Retail and consumer goods', 'Shipping and logistics', 'Energy and utilities'],
};

const PROFILE_COPY: Record<ImpactProfession, Record<ImpactLocale, string>> = {
  farmer: { en: 'Farmers may be exposed through crop damage, input costs and disrupted transport.', hi: 'किसानों पर फसल नुकसान, कृषि इनपुट की लागत और परिवहन बाधाओं का असर पड़ सकता है।', mr: 'पीक नुकसान, शेती निविष्ठांचा खर्च आणि वाहतूक अडथळ्यांमुळे शेतकरी प्रभावित होऊ शकतात.' },
  student: { en: 'Students may be affected indirectly through transport, household costs and supply disruptions.', hi: 'परिवहन, घरेलू खर्च और आपूर्ति में रुकावटों से छात्रों पर अप्रत्यक्ष असर पड़ सकता है।', mr: 'वाहतूक, घरगुती खर्च आणि पुरवठ्यातील अडथळ्यांमुळे विद्यार्थ्यांवर अप्रत्यक्ष परिणाम होऊ शकतो.' },
  trader: { en: 'Traders may face delivery delays, freight changes and inventory uncertainty.', hi: 'व्यापारियों को डिलीवरी में देरी, मालभाड़े में बदलाव और भंडार की अनिश्चितता का सामना करना पड़ सकता है।', mr: 'व्यापाऱ्यांना वितरणातील विलंब, वाहतूक खर्चातील बदल आणि साठ्याबाबत अनिश्चितता जाणवू शकते.' },
  family: { en: 'Households may be exposed through food, fuel, power and transport costs.', hi: 'परिवार भोजन, ईंधन, बिजली और परिवहन लागत के माध्यम से प्रभावित हो सकते हैं।', mr: 'अन्न, इंधन, वीज आणि वाहतूक खर्चातून कुटुंबांवर परिणाम होऊ शकतो.' },
  small_business: { en: 'Small businesses may face input shortages, higher logistics costs and interrupted customer demand.', hi: 'छोटे व्यवसाय कच्चे माल की कमी, अधिक लॉजिस्टिक्स लागत और ग्राहक मांग में रुकावट से प्रभावित हो सकते हैं।', mr: 'लघु व्यवसायांना कच्च्या मालाची कमतरता, वाढलेला वाहतूक खर्च आणि ग्राहक मागणीतील अडथळे जाणवू शकतात.' },
};

export interface PersonalImpactItem {
  event: ImpactEvent;
  affectedSectors: string[];
  explanation: string;
  label: 'curated rule, not a forecast';
}

/** Filter events by a plain-language profession exposure profile. */
export function buildPersonalImpact(
  events: ImpactEvent[],
  profession: ImpactProfession,
  locale: ImpactLocale = 'en',
): PersonalImpactItem[] {
  const sectors = PROFILE_SECTORS[profession];
  return events.flatMap((event) => {
    const impact = buildMoneyImpact(event, locale);
    if (!impact) return [];
    const affectedSectors = impact.sectors.filter((sector) => sectors.includes(sector));
    if (!affectedSectors.length) return [];
    return [{ event, affectedSectors, explanation: PROFILE_COPY[profession][locale], label: impact.label }];
  });
}

export function professionOptions(locale: ImpactLocale = 'en'): Array<{ value: ImpactProfession; label: string }> {
  const labels: Record<ImpactProfession, Record<ImpactLocale, string>> = {
    farmer: { en: 'Farmer', hi: 'किसान', mr: 'शेतकरी' },
    student: { en: 'Student', hi: 'छात्र', mr: 'विद्यार्थी' },
    trader: { en: 'Trader', hi: 'व्यापारी', mr: 'व्यापारी' },
    family: { en: 'Family', hi: 'परिवार', mr: 'कुटुंब' },
    small_business: { en: 'Small business', hi: 'छोटा व्यवसाय', mr: 'लघु व्यवसाय' },
  };
  return (Object.keys(labels) as ImpactProfession[]).map((value) => ({ value, label: labels[value][locale] }));
}
