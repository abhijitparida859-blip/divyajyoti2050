export type CurrencyCode = 'INR' | 'USD';

export type SubscriptionTier = 'free' | 'pro' | 'acharya';

export type PlanSku =
  | 'pdf_full_life'
  | 'pdf_year_365'
  | 'pdf_milan_3p'
  | 'muhurta_pack'
  | 'calendar_print_personal_5'
  | 'calendar_print_business_5'
  | 'status_pack_21'
  | 'status_vip_3m_101'
  | 'status_vip_6m_151'
  | 'status_vip_12m_251'
  | 'royal_video_annual_501'
  | 'family_tithi_sheet_29'
  | 'kundali_short_pdf_29'
  | 'kundali_pandit_print_5'
  | 'milan_love_cert_29'
  | 'wedding_cards_pack_29'
  | 'wedding_vip_suite_99'
  | 'muhurta_cert_19'
  | 'japa_cert_19'
  | 'japa_sadhana_29'
  | 'dhyana_cert_19'
  | 'dhyana_pack_29'
  | 'graha_dhyana_49'
  | 'palm_cert_19'
  | 'palm_studio_29'
  | 'palm_couple_kundali_49'
  | 'pro_monthly'
  | 'pro_quarterly'
  | 'pro_annual'
  | 'founder_lifetime'
  | 'acharya_monthly'
  | 'acharya_annual';

export type CalendarPrintPackSku = 'calendar_print_personal_5' | 'calendar_print_business_5';
export type KundaliPrintPackSku = 'kundali_short_pdf_29' | 'kundali_pandit_print_5';
export type MeditationPrintPackSku = 'dhyana_cert_19' | 'dhyana_pack_29' | 'graha_dhyana_49';
export type PalmPrintPackSku = 'palm_cert_19' | 'palm_studio_29' | 'palm_couple_kundali_49';

export type PlanCategory = 'sachet' | 'pro' | 'acharya';

export interface TrilingualText {
  or: string;
  hi: string;
  en: string;
}

export interface CommercialPlan {
  sku: PlanSku;
  playProductId: string;
  category: PlanCategory;
  isSubscription: boolean;
  durationDays: number | null; // null = one-time / lifetime
  priceInr: number;
  priceUsd: number;
  badge?: TrilingualText;
  highlight?: boolean;
  title: TrilingualText;
  subtitle: TrilingualText;
  features: TrilingualText[];
}

export const COMMERCIAL_PLANS: CommercialPlan[] = [
  // ---- SACHET ONE-TIME UNLOCKS (UPI Impulse Buyers) ----
  {
    sku: 'pdf_full_life',
    playProductId: 'dj_sachet_pdf_full_life',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 99,
    priceUsd: 4.99,
    title: {
      or: 'ସମ୍ପୂର୍ଣ୍ଣ ୨୯-ପୃଷ୍ଠା ଜାତକ ଗ୍ରନ୍ଥ PDF',
      hi: 'संपूर्ण २९-पृष्ठ जन्म कुण्डली ग्रंथ PDF',
      en: '29-Page Full Life Kundali Grantha PDF',
    },
    subtitle: {
      or: '୧୮ ଅଧ୍ୟାୟ • ଜୀବନବ୍ୟାପୀ ଡାଉନଲୋଡ୍ • ବିନା ୱାଟରମାର୍କ',
      hi: '१८ अध्याय • लाइफटाइम डाउनलोड • बिना वॉटरमार्क',
      en: '18 Chapters • Lifetime Re-Download • Zero Watermark',
    },
    features: [
      { or: 'ସମ୍ପୂର୍ଣ୍ଣ ୧୮ ଅଧ୍ୟାୟ + SVG ଗ୍ରାଫ୍ + ୩୬୫ ଦିନ ଫଳ', hi: 'सभी १८ अध्याय + SVG ग्राफ + ३६५ दिन फल', en: 'All 18 Chapters + SVG Graphs + 365-Day Outlook' },
      { or: 'ଭୂଲମ୍ବ ଓ ଭୂସମାନ୍ତର A4 ପ୍ରିଣ୍ଟ ଫିଟ୍', hi: 'पोर्ट्रेट व लैंडस्केप A4 प्रिंट फिट', en: 'Portrait & Landscape crisp A4 fit' },
    ],
  },
  {
    sku: 'pdf_year_365',
    playProductId: 'dj_sachet_pdf_year_365',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 49,
    priceUsd: 2.99,
    title: {
      or: '୩୬୫-ଦିନ ବାର୍ଷିକ ଫଳ PDF',
      hi: '३६५-दिन वार्षिक फल PDF',
      en: '365-Day Yearly Varshaphala PDF',
    },
    subtitle: {
      or: 'ଯେକୌଣସି ଚୟନିତ ବର୍ଷର ପ୍ରତିଦିନ ସ୍କୋର, ଦଶା ଓ ଉପାୟ',
      hi: 'किसी भी चुने हुए वर्ष के हर दिन का स्कोर, दशा व उपाय',
      en: 'Every single day score, Dasha & remedy for chosen year',
    },
    features: [
      { or: '୧୨ ମାସର ଦୈନିକ ଶୁଭ-ଅଶୁଭ ତାଲିକା', hi: '१२ माह की दैनिक शुभ-अशुभ तालिका', en: '12-month day-by-day auspiciousness ledger' },
    ],
  },
  {
    sku: 'pdf_milan_3p',
    playProductId: 'dj_sachet_pdf_milan_3p',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 79,
    priceUsd: 3.99,
    title: {
      or: 'ବିବାହ ଯୋଟକ ମେଳକ ୪-ପୃଷ୍ଠା ଗ୍ରନ୍ଥ PDF',
      hi: 'विवाह कुण्डली मिलान ४-पृष्ठ ग्रंथ PDF',
      en: 'Marriage Milan 4-Page Royal Grantha PDF',
    },
    subtitle: {
      or: '୩୬-ଗୁଣ ଅଷ୍ଟକୂଟ, D9, ମାଙ୍ଗଳିକ, ଦାମ୍ପତ୍ୟ ଫଳ ଓ ଶୁଦ୍ଧ ମୁହୂର୍ତ୍ତ',
      hi: '३६-गुण अष्टकूट, D9, मांगलिक, दांपत्य फल व शुद्ध मुहूर्त',
      en: '36-Guna Ashtakoota, D9, Manglik, 20-Yr Forecast & Pure Muhurtas',
    },
    features: [
      { or: '୪ଟି ରଙ୍ଗ ଥିମ୍ • ପରିବାର ସହ WhatsApp ସେୟାର ଓ ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ रंग थीम • परिवार के साथ WhatsApp शेयर व प्रिंट योग्य', en: '4 Royal Themes • Ready to print & share with family on WhatsApp' },
    ],
  },
  {
    sku: 'muhurta_pack',
    playProductId: 'dj_sachet_muhurta_pack',
    category: 'sachet',
    isSubscription: false,
    durationDays: 180,
    priceInr: 49,
    priceUsd: 2.99,
    title: {
      or: 'ବ୍ୟକ୍ତିଗତ ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ୟାକ୍ (୬ ମାସ)',
      hi: 'व्यक्तिगत शुभ मुहूर्त पैक (६ माह)',
      en: 'Personal Muhurta Pack (6 Months)',
    },
    subtitle: {
      or: 'ବିବାହ, ଗୃହପ୍ରବେଶ, ଯାନବାହାନ, ବ୍ୟବସାୟ ଓ ନାମକରଣ',
      hi: 'विवाह, गृह प्रवेश, वाहन, व्यवसाय व नामकरण',
      en: 'Marriage, Housewarming, Vehicle, Business & Naming',
    },
    features: [
      { or: 'ଆପଣଙ୍କ ଜନ୍ମ ନକ୍ଷତ୍ର ତାରାବଳ-ଚନ୍ଦ୍ରବଳ ଅନୁସାରେ ଗଣନା', hi: 'आपके जन्म नक्षत्र ताराबल-चन्द्रबल अनुसार गणना', en: 'Computed against your own Janma Nakshatra & Moon' },
    ],
  },

  // ---- DIVYAJYOTI PRO SUBSCRIPTIONS (Individual & Family) ----
  {
    sku: 'pro_annual',
    playProductId: 'dj_pro_annual_499',
    category: 'pro',
    isSubscription: true,
    durationDays: 365,
    priceInr: 499,
    priceUsd: 24.99,
    highlight: true,
    badge: { or: 'ସର୍ବଶ୍ରେଷ୍ଠ • ୫୮% ରିହାତି', hi: 'सर्वश्रेष्ठ • ५८% बचत', en: 'BEST SELLER • SAVE 58%' },
    title: { or: 'ଦିବ୍ୟଜ୍ୟୋତି PRO (ବାର୍ଷିକ)', hi: 'दिव्यज्योति PRO (वार्षिक)', en: 'DivyaJyoti PRO (Annual)' },
    subtitle: { or: 'ମାତ୍ର ₹୪୧/ମାସ • ବିନା ବିଜ୍ଞାପନ • ୧୫ ପରିବାର କୁଣ୍ଡଳୀ', hi: 'मात्र ₹४१/माह • विज्ञापन-मुक्त • १५ पारिवारिक कुण्डली', en: 'Only ₹41/mo • Ad-Free • 15 Family Profiles' },
    features: [
      { or: '୧୦୦% ବିଜ୍ଞାପନ-ମୁକ୍ତ (Ad-Free) ସମ୍ପୂର୍ଣ୍ଣ ଆପ୍', hi: '१००% विज्ञापन-मुक्त (Ad-Free) संपूर्ण ऐप', en: '100% Ad-Free across every module' },
      { or: 'ସମସ୍ତ ୨୭ ଆଡଭାନ୍ସ ଜାତକ ବିଭାଗ (KP, ଜୈମିନୀ, ନାଡ଼ୀ, ଷଡ଼ବଳ, D1-D60)', hi: 'सभी २७ एडवांस जातक विभाग (KP, जैमिनी, नाड़ी, षड्बल, D1-D60)', en: 'All 27 Advance Astro Sections (KP, Jaimini, Nadi, Shadbala, D1-D60)' },
      { or: 'ଅସୀମିତ A4 PDF ଗ୍ରନ୍ଥ (ସଂକ୍ଷିପ୍ତ, ୨୯-ପୃଷ୍ଠା ସମ୍ପୂର୍ଣ୍ଣ, ୩୬୫-ଦିନ, ମେଳକ)', hi: 'असीमित A4 PDF ग्रंथ (संक्षिप्त, २९-पृष्ठ पूर्ण, ३६५-दिन, मिलान)', en: 'Unlimited Watermark-Free A4 PDFs (Short, Full 29p, Year, Milan)' },
      { or: '୧୫ଟି ପରିବାର କୁଣ୍ଡଳୀ କ୍ଲାଉଡ୍ ଭଲ୍ଟ + ୩୬୫-ଦିନ ବ୍ୟକ୍ତିଗତ ମୁହୂର୍ତ୍ତ ସନ୍ଧାନ', hi: '१५ पारिवारिक कुण्डली क्लाउड वॉल्ट + ३६५-दिन व्यक्तिगत मुहूर्त खोज', en: '15 Family Profiles Cloud Vault + 365-Day Personal Muhurta Finder' },
    ],
  },
  {
    sku: 'pro_monthly',
    playProductId: 'dj_pro_monthly_99',
    category: 'pro',
    isSubscription: true,
    durationDays: 30,
    priceInr: 99,
    priceUsd: 4.99,
    title: { or: 'ଦିବ୍ୟଜ୍ୟୋତି PRO (ମାସିକ)', hi: 'दिव्यज्योति PRO (मासिक)', en: 'DivyaJyoti PRO (Monthly)' },
    subtitle: { or: 'ବିନା ବିଜ୍ଞାପନ • ସମସ୍ତ ୨୭ ବିଭାଗ ଓ PDF ଅନଲକ୍', hi: 'विज्ञापन-मुक्त • सभी २७ विभाग व PDF अनलॉक', en: 'Ad-Free • All 27 Sections & Unlimited PDFs' },
    features: [
      { or: 'ଯେକୌଣସି ସମୟରେ ବାତିଲ୍ କରିବାର ସୁବିଧା', hi: 'कभी भी रद्द करने की सुविधा', en: 'Flexible monthly access, cancel anytime' },
      { or: '୧୫ ପରିବାର କୁଣ୍ଡଳୀ ଭଲ୍ଟ ଓ ବ୍ୟକ୍ତିଗତ ମୁହୂର୍ତ୍ତ', hi: '१५ पारिवारिक कुण्डली वॉल्ट व व्यक्तिगत मुहूर्त', en: '15 Family Vault profiles & Personal Muhurta' },
    ],
  },
  {
    sku: 'pro_quarterly',
    playProductId: 'dj_pro_quarterly_249',
    category: 'pro',
    isSubscription: true,
    durationDays: 90,
    priceInr: 249,
    priceUsd: 11.99,
    title: { or: 'ଦିବ୍ୟଜ୍ୟୋତି PRO (୩ ମାସ)', hi: 'दिव्यज्योति PRO (३ माह)', en: 'DivyaJyoti PRO (Quarterly)' },
    subtitle: { or: 'ପର୍ବପର୍ବାଣି ଓ ବିବାହ ଋତୁ ପାଇଁ ଉତ୍ତମ (₹୮୩/ମାସ)', hi: 'त्योहार व विवाह सीजन हेतु उत्तम (₹८३/माह)', en: 'Ideal for Wedding & Festival Season' },
    features: [
      { or: 'ସମ୍ପୂର୍ଣ୍ଣ PRO ସୁବିଧା • ୯୦ ଦିନ ଅସୀମିତ PDF', hi: 'संपूर्ण PRO सुविधाएँ • ९० दिन असीमित PDF', en: 'Full PRO access & unlimited exports for 90 days' },
    ],
  },
  {
    sku: 'founder_lifetime',
    playProductId: 'dj_founder_lifetime_1499',
    category: 'pro',
    isSubscription: false,
    durationDays: null,
    priceInr: 1499,
    priceUsd: 59.99,
    badge: { or: 'ସୀମିତ ଲଞ୍ଚ୍ ଅଫର୍', hi: 'सीमित लॉन्च ऑफर', en: 'FOUNDER PASS' },
    title: { or: 'ଆଜୀବନ PRO ପାସ୍ (Lifetime)', hi: 'आजीवन PRO पास (Lifetime)', en: 'Founder Lifetime PRO Pass' },
    subtitle: { or: 'ଥରେ ମାତ୍ର ପେମେଣ୍ଟ • ସବୁଦିନ ପାଇଁ PRO ଓ ନୂଆ ଅପଡେଟ୍', hi: 'एक बार भुगतान • आजीवन PRO व नए अपडेट', en: 'Pay once • Lifetime PRO access & zero renewals' },
    features: [
      { or: 'କୌଣସି ମାସିକ ବା ବାର୍ଷିକ ରିନ୍ୟୁଆଲ୍ ନାହିଁ', hi: 'कोई मासिक या वार्षिक रिन्यूअल नहीं', en: 'Zero recurring charges forever' },
      { or: '୧୫ ପରିବାର କୁଣ୍ଡଳୀ ଭଲ୍ଟ + ଅସୀମିତ PDF ଗ୍ରନ୍ଥ', hi: '१५ पारिवारिक कुण्डली वॉल्ट + असीमित PDF ग्रंथ', en: '15 Family Profiles Vault + Unlimited Grantha PDFs' },
    ],
  },

  // ---- ACHARYA / JYOTISHI B2B STUDIO ----
  {
    sku: 'acharya_annual',
    playProductId: 'dj_acharya_annual_2999',
    category: 'acharya',
    isSubscription: true,
    durationDays: 365,
    priceInr: 2999,
    priceUsd: 99.99,
    highlight: true,
    badge: { or: 'ଜ୍ୟୋତିଷୀ ଓ ପୁରୋହିତ B2B', hi: 'ज्योतिषी व पुरोहित B2B', en: 'B2B ASTROLOGER STUDIO' },
    title: { or: 'ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ PRO (ବାର୍ଷିକ)', hi: 'आचार्य स्टूडियो PRO (वार्षिक)', en: 'Acharya Studio PRO (Annual)' },
    subtitle: { or: '୫୦୦+ ଗ୍ରାହକ ଭଲ୍ଟ • PDF ରେ ଆପଣଙ୍କ ନାମ, ଫୋନ୍ ଓ ଲୋଗୋ', hi: '५००+ क्लाइंट वॉल्ट • PDF पर आपका नाम, फोन व लोगो', en: '500+ Client Vault • Custom White-Label PDF Branding' },
    features: [
      { or: 'ପ୍ରତିଟି କୁଣ୍ଡଳୀ ଓ ମେଳକ PDF ରେ ନିଜ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ରର ନାମ, ଲୋଗୋ, ଠିକଣା ଓ ଫୋନ୍', hi: 'प्रत्येक कुण्डली व मिलान PDF पर अपने केंद्र का नाम, लोगो, पता व फोन', en: 'Custom Studio Name, Logo, Address & Phone on every exported PDF' },
      { or: '୫୦୦+ ଗ୍ରାହକ କୁଣ୍ଡଳୀ ଭଲ୍ଟ + ଦ୍ରୁତ ସନ୍ଧାନ', hi: '५००+ क्लाइंट कुण्डली वॉल्ट + त्वरित खोज', en: '500+ Client Profiles Vault with instant search' },
      { or: 'ସମସ୍ତ PRO ସୁବିଧା + ଅସୀମିତ ୨୯-ପୃଷ୍ଠା ଗ୍ରନ୍ଥ ଓ ୩୬୫-ଦିନ ମୁହୂର୍ତ୍ତ', hi: 'सभी PRO सुविधाएँ + असीमित २९-पृष्ठ ग्रंथ व ३६५-दिन मुहूर्त', en: 'Everything in PRO + unlimited commercial client PDFs' },
    ],
  },
  {
    sku: 'acharya_monthly',
    playProductId: 'dj_acharya_monthly_399',
    category: 'acharya',
    isSubscription: true,
    durationDays: 30,
    priceInr: 399,
    priceUsd: 14.99,
    title: { or: 'ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ PRO (ମାସିକ)', hi: 'आचार्य स्टूडियो PRO (मासिक)', en: 'Acharya Studio PRO (Monthly)' },
    subtitle: { or: 'ହ୍ୱାଇଟ୍-ଲେବଲ୍ PDF ବ୍ରାଣ୍ଡିଂ ଓ ୫୦୦ ଗ୍ରାହକ ଭଲ୍ଟ', hi: 'व्हाइट-लेबल PDF ब्रांडिंग व ५०० क्लाइंट वॉल्ट', en: 'White-Label PDF Branding & 500 Client Vault' },
    features: [
      { or: 'ନିଜ ନାମ ଓ ଠିକଣା ସହିତ ଗ୍ରାହକଙ୍କ ପାଇଁ ପ୍ରଫେସନାଲ୍ PDF ପ୍ରିଣ୍ଟ', hi: 'अपने नाम व पते के साथ क्लाइंट हेतु प्रोफेशनल PDF प्रिंट', en: 'Deliver branded A4 Kundali & Milan PDFs to clients' },
    ],
  },
];

// Core Jataka Tabs remain 100% Free forever (Traffic Engine); Advance Deep Analysis tabs are PRO / Rewarded Preview
export const FREE_JATAKA_TABS = new Set<string>([
  'overview',
  'chart',
  'planets',
  'panchanga',
  'dashas',
  'yogas',
  'gochara',
  'print',
]);

export const VAULT_LIMITS: Record<SubscriptionTier, number> = {
  free: 1,
  pro: 15,
  acharya: 500,
};

export function detectDefaultCurrency(): CurrencyCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta') || tz.startsWith('Asia/')) {
      return 'INR';
    }
    const lang = (navigator.language || '').toLowerCase();
    if (lang.endsWith('-in') || lang.startsWith('or') || lang.startsWith('hi')) {
      return 'INR';
    }
  } catch {
    /* default INR */
  }
  return 'INR';
}

export function formatPlanPrice(plan: CommercialPlan, currency: CurrencyCode): string {
  if (currency === 'USD') {
    return `$${plan.priceUsd.toFixed(2)}`;
  }
  return `₹${plan.priceInr.toLocaleString('en-IN')}`;
}

export const CALENDAR_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'calendar_print_personal_5',
    playProductId: 'dj_cal_print_personal_20',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 20,
    priceUsd: 0.99,
    title: {
      or: 'ବ୍ୟକ୍ତିଗତ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍ (୫ ପ୍ରିଣ୍ଟ)',
      hi: 'व्यक्तिगत कैलेंडर प्रिंट पैक (५ प्रिंट)',
      en: 'Personal Wall Calendar Print Pack (5 Prints)',
    },
    subtitle: {
      or: '୧ ମାସ କିମ୍ବା ସମ୍ପୂର୍ଣ୍ଣ ୧୨ ମାସ • ପର୍ବପର୍ବାଣୀ ସୂଚୀ ଓ ଦିବ୍ୟଜ୍ୟୋତି ଅଫିସିଆଲ୍ ଲୋଗୋ',
      hi: '१ माह या संपूर्ण १२ माह • पर्व-त्योहार सूची व दिव्यज्योति ऑफ़िशियल लोगो',
      en: 'Single Month or Full 12-Month Year + Festivals Index + Official App Logo',
    },
    features: [
      { or: '୫ ଥର ହାଇ-କ୍ୱାଲିଟି A4 କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ / PDF', hi: '५ बार हाई-क्वालिटी A4 वॉल कैलेंडर प्रिंट / PDF', en: '5 High-Resolution A4 Wall Calendar Prints / PDFs' },
      { or: 'ଡ଼ାହାଣ ପାର୍ଶ୍ୱରେ ସମ୍ପୂର୍ଣ୍ଣ ପର୍ବପର୍ବାଣୀ ସୂଚୀ', hi: 'दाईं ओर संपूर्ण पर्व-त्योहार सूची', en: 'Right-hand Complete Monthly Festivals & Muhurta Index' },
    ],
  },
  {
    sku: 'calendar_print_business_5',
    playProductId: 'dj_cal_print_business_99',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 99,
    priceUsd: 4.99,
    badge: { or: 'ଦୋକାନ / ଏଜେଣ୍ଟ / ବିଜ୍ଞାପନ', hi: 'दुकान / एजेंट / विज्ञापन', en: 'CUSTOM AD BANNER' },
    title: {
      or: 'ବିଜନେସ୍ ଓ ବିଜ୍ଞାପନ କ୍ୟାଲେଣ୍ଡର ପ୍ୟାକ୍ (୫ ପ୍ରିଣ୍ଟ)',
      hi: 'बिज़नेस व विज्ञापन कैलेंडर पैक (५ प्रिंट)',
      en: 'Business / Shop / Agent Custom Ad Calendar Pack (5 Prints)',
    },
    subtitle: {
      or: 'ଆପଣଙ୍କ ନାମ, ଫଟୋ, ଲୋଗୋ, ଠିକଣା ଓ ଫୋନ୍ ନମ୍ବର ସହିତ ୧୨-ମାସ କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର',
      hi: 'आपके नाम, फ़ोटो, लोगो, पता व फ़ोन नंबर सहित १२-माह वॉल कैलेंडर',
      en: 'Custom Shop / LIC / Business Header, Owner Photo, Logo & Footer Promo + Full Year',
    },
    features: [
      { or: '୫ ଥର କଷ୍ଟମ୍ ବିଜ୍ଞାପନ-ଯୁକ୍ତ ୧୨-ମାସ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ', hi: '५ बार कस्टम विज्ञापन-युक्त १२-माह कैलेंडर प्रिंट', en: '5 Full-Year or Month Prints with Custom Header & Footer Ad Space' },
      { or: 'ନିଜ ଲୋଗୋ ଓ ଫଟୋ ଅପଲୋଡ୍ + ୪ଟି ପ୍ରିଣ୍ଟ ରଙ୍ଗ ଥିମ୍', hi: 'अपना लोगो व फ़ोटो अपलोड + ४ प्रिंट रंग थीम', en: 'Custom Logo & Photo Upload + 4 Commercial Color Themes' },
    ],
  },
];

/**
 * Status Studio (photo + video greetings). Google Play's lowest price for an in-app product in
 * India is ₹10, so there are no ₹2 / ₹5 packs. Both packs are consumable in Play Billing
 * (CONSUMABLE_SKUS): the Shubh Pack can be bought again, and the VIP pass is renewed by
 * buying it again. The pack is valid for 3 months, the VIP pass for 3 or 6 months or a year
 * (owner, 19 Dec 2026). PRO and Acharya include everything here.
 * Amounts and counts shown in the app are read from these objects — never typed into strings.
 */
export const STATUS_PACK_POSTER_CREDITS = 25;
export const STATUS_PACK_VIDEO_CREDITS = 5;
/** "3 months" on screen: 92 days, so it is never shorter than three calendar months. */
export const STATUS_VALID_DAYS = 92;

type VipTerm = { sku: PlanSku; playProductId: string; days: number; priceInr: number; priceUsd: number; term: CommercialPlan['title']; highlight?: boolean };

/** Greetings VIP: the same pass for three lengths. Days are the longest those calendar months can be. */
const VIP_TERMS: VipTerm[] = [
  { sku: 'status_vip_3m_101', playProductId: 'dj_status_vip_101', days: STATUS_VALID_DAYS, priceInr: 101, priceUsd: 2.99, term: { or: '୩ ମାସ', hi: '३ महीने', en: '3 months' } },
  { sku: 'status_vip_6m_151', playProductId: 'dj_status_vip_6m_151', days: 184, priceInr: 151, priceUsd: 4.49, term: { or: '୬ ମାସ', hi: '६ महीने', en: '6 months' } },
  { sku: 'status_vip_12m_251', playProductId: 'dj_status_vip_12m_251', days: 366, priceInr: 251, priceUsd: 6.99, term: { or: '୧ ବର୍ଷ', hi: '१ साल', en: '1 year' }, highlight: true },
];

/** "3 months", "6 months" or "1 year" of a VIP plan, in the three languages. */
export const vipTermOf = (sku: PlanSku): CommercialPlan['title'] | undefined => VIP_TERMS.find((t) => t.sku === sku)?.term;

export const STATUS_VIP_PLANS: CommercialPlan[] = VIP_TERMS.map(({ sku, playProductId, days, priceInr, priceUsd, term, highlight }) => ({
  sku,
  playProductId,
  category: 'sachet',
  isSubscription: false,
  durationDays: days,
  priceInr,
  priceUsd,
  highlight,
  badge: { or: 'ଶୁଭ ବାର୍ତ୍ତା VIP', hi: 'शुभ संदेश VIP', en: 'Greetings VIP' },
  title: {
    or: `ଶୁଭ ବାର୍ତ୍ତା VIP — ${term.or}`,
    hi: `शुभ संदेश VIP — ${term.hi}`,
    en: `Greetings VIP — ${term.en}`,
  },
  subtitle: {
    or: `${term.or} ପାଇଁ ଅସୀମିତ ଫଟୋ ଓ ଭିଡିଓ, ସବୁ ଡିଜାଇନ୍, ଦୋକାନ ନାମ ଓ ନମ୍ବର`,
    hi: `${term.hi} तक असीमित फ़ोटो व वीडियो, सारे डिज़ाइन, दुकान का नाम व नंबर`,
    en: `Unlimited photos and videos for ${term.en}, every design, your shop name and number`,
  },
  features: [
    { or: `ଅସୀମିତ ଫଟୋ ଓ ଭିଡିଓ (${term.or})`, hi: `असीमित फ़ोटो व वीडियो (${term.hi})`, en: `Unlimited photos and videos (${term.en})` },
    { or: 'ସବୁ ପ୍ରିମିୟମ୍ ଡିଜାଇନ୍ ଓ ପର୍ବ ପୋଷ୍ଟର', hi: 'सारे प्रीमियम डिज़ाइन व पर्व पोस्टर', en: 'All premium designs and festival posters' },
    { or: `${term.or} ପାଞ୍ଜି ପେଜ୍‌ରେ ବିଜ୍ଞାପନ ନାହିଁ`, hi: `${term.hi} पंचांग पेज पर विज्ञापन नहीं`, en: `No ads on the Panchang page for ${term.en}` },
    { or: 'ନିଜ ନାମ, ଫଟୋ, ଦୋକାନ ନାମ ଓ ନମ୍ବର', hi: 'अपना नाम, फ़ोटो, दुकान का नाम व नंबर', en: 'Your name, photo, shop name and number' },
  ],
}));

export const STATUS_STUDIO_PACKS: CommercialPlan[] = [
  {
    sku: 'status_pack_21',
    playProductId: 'dj_status_pack_21',
    category: 'sachet',
    isSubscription: false,
    durationDays: STATUS_VALID_DAYS,
    priceInr: 21,
    priceUsd: 0.99,
    badge: { or: 'ଶୁଭ ପ୍ୟାକ୍', hi: 'शुभ पैक', en: 'Shubh Pack' },
    title: {
      or: 'ଶୁଭ ପ୍ୟାକ୍ — ୨୫ ଫଟୋ + ୫ ଭିଡିଓ',
      hi: 'शुभ पैक — २५ फ़ोटो + ५ वीडियो',
      en: 'Shubh Pack — 25 photos + 5 videos',
    },
    subtitle: {
      or: 'ବିନା ଛାପରେ ୨୫ ଶୁଭେଚ୍ଛା ଫଟୋ ଓ ୫ ଭିଡିଓ — ୩ ମାସ ପାଇଁ',
      hi: 'बिना ठप्पे के २५ शुभकामना फ़ोटो व ५ वीडियो — ३ महीने के लिए',
      en: '25 greeting photos and 5 videos without the preview stamp — valid for 3 months',
    },
    features: [
      { or: 'ସବୁ ଡିଜାଇନ୍, ନିଜ ନାମ ଓ ଫଟୋ ସହ', hi: 'सभी डिज़ाइन, अपने नाम व फ़ोटो के साथ', en: 'Every design, with your name and photo' },
      { or: 'ଭିଡିଓରେ ଆପ୍‌ର ସଙ୍ଗୀତ କିମ୍ବା ନିଜ ଗୀତ', hi: 'वीडियो में ऐप का संगीत या अपना गाना', en: 'App music or your own song in videos' },
      { or: '୩ ମାସ ପାଞ୍ଜି ପେଜ୍‌ରେ ବିଜ୍ଞାପନ ନାହିଁ', hi: '३ महीने पंचांग पेज पर विज्ञापन नहीं', en: 'No ads on the Panchang page for 3 months' },
    ],
  },
  ...STATUS_VIP_PLANS,
  {
    sku: 'royal_video_annual_501',
    playProductId: 'dj_video_annual_501',
    category: 'sachet',
    isSubscription: false,
    durationDays: 365,
    priceInr: 501,
    priceUsd: 19.99,
    highlight: true,
    badge: { or: 'VIP • ୧ ବର୍ଷ ଅସୀମିତ ଭିଡିଓ', hi: 'VIP • १ वर्ष असीमित वीडियो', en: 'VIP • 1-YEAR UNLIMITED VIDEO' },
    title: {
      or: '୧-ବର୍ଷ ଅସୀମିତ 9:16 ଭିଡିଓ ପାସ୍',
      hi: '१-वर्ष असीमित शाही 9:16 वीडियो पास',
      en: '1-Year Unlimited Royal 9:16 Video Pass',
    },
    subtitle: {
      or: 'ପୂରା ୩୬୫ ଦିନ ଅସୀମିତ ବିବାହ, ଜନ୍ମଦିନ, ପର୍ବ ଓ ଗୀତା 9:16 ଭିଡିଓ (ବିନା ବିଜ୍ଞାପନ)',
      hi: 'पूरे ३६५ दिन असीमित शाही विवाह, जन्मदिन, पर्व व गीता 9:16 वीडियो (विज्ञापन-मुक्त)',
      en: '365 Days Unlimited Watermark-Free 9:16 Wedding, Birthday, Festival & Business Videos',
    },
    features: [
      { or: '୩୬୫ ଦିନ ଅସୀମିତ 9:16 ଭିଡିଓ ଓ HD ପୋଷ୍ଟର (୩୦ଟି ସଙ୍ଗୀତ + ୫ ଥିମ୍)', hi: '३६५ दिन असीमित 9:16 वीडियो व HD पोस्टर (३० म्यूज़िक + ५ थीम)', en: 'Unlimited 9:16 Videos + HD Posters for 365 Days (All 30 Music Tracks + 5 Themes)' },
      { or: 'ବିବାହ ସମାରୋହ (ହଳଦୀ-ବରଯାତ୍ରୀ-ରିସେପ୍ସନ୍), ଜନ୍ମଦିନ ଓ ବିଜ୍ଞାପନ-ମୁକ୍ତ ସେୟାର୍', hi: 'विवाह समारोह (हल्दी-बारात-रिसेप्शन), जन्मदिन व विज्ञापन-मुक्त शेयर', en: 'Wedding Festivities Timeline, Rose Petals Reveal & Direct WhatsApp Share' },
    ],
  },
  {
    sku: 'family_tithi_sheet_29',
    playProductId: 'dj_family_tithi_sheet_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ପରିବାର ତିଥି ଓ ଶ୍ରାଦ୍ଧ PDF', hi: 'परिवार तिथि व श्राद्ध PDF', en: 'FAMILY TITHI PDF' },
    title: {
      or: 'ପରିବାରର ବାର୍ଷିକ ଜନ୍ମତିଥି, ବ୍ରତ ଓ ପିତୃ ଶ୍ରାଦ୍ଧ A4 PDF (ଆଜୀବନ)',
      hi: 'परिवार वार्षिक जन्मतिथि, व्रत व पितृ श्राद्ध A4 PDF (आजीवन)',
      en: 'Family Annual Janmatithi & Pitru Shraddha A4 PDF (Lifetime)',
    },
    subtitle: {
      or: 'ପରିବାରର ୧୦ ସଦସ୍ୟଙ୍କ ବୈଦିକ ଜନ୍ମତିଥି ଓ ପିତୃ ଶ୍ରାଦ୍ଧ ତାରିଖ ଏକ ସୁନ୍ଦର A4 ପ୍ରିଣ୍ଟ ସିଟ୍‌ରେ',
      hi: 'परिवार के १० सदस्यों की वैदिक जन्मतिथि व पितृ श्राद्ध तिथि एक सुंदर A4 प्रिंट शीट में',
      en: 'Up to 10 family birthdays & Pitru Shraddha dates in a crisp 1-Page Royal A4 PDF',
    },
    features: [
      { or: '୧୯୦୦–୨୧୫୦ ଯେକୌଣସି ବର୍ଷ ପାଇଁ ସ୍ୱୟଂକ୍ରିୟ ଗଣନା ଓ A4 PDF ପ୍ରିଣ୍ଟ', hi: '१९००–२१५० किसी भी वर्ष हेतु स्वतः गणना व A4 PDF प्रिंट', en: 'Instant 1900–2150 Astronomical Calculation + WhatsApp PDF Share' },
    ],
  },
];

export const KUNDALI_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'kundali_short_pdf_29',
    playProductId: 'dj_kundali_short_pdf_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ତୁରନ୍ତ ଡାଉନଲୋଡ୍', hi: 'तुरंत डाउनलोड', en: 'INSTANT PDF' },
    title: {
      or: '୫-ପୃଷ୍ଠା ରଙ୍ଗୀନ ଜନ୍ମ କୁଣ୍ଡଳୀ PDF (ବିନା ବିଜ୍ଞାପନ)',
      hi: '५-पृष्ठ रंगीन जन्म कुण्डली PDF (बिना विज्ञापन)',
      en: '5-Page Royal Color Kundali PDF (Ad-Free)',
    },
    subtitle: {
      or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • ବିନା ବିଜ୍ଞାପନ • ଆଜୀବନ ପୁନଃ ଡାଉନଲୋଡ୍',
      hi: '४ राजसी रंग थीम • बिना विज्ञापन • आजीवन पुनः डाउनलोड',
      en: '4 Royal Color Themes • Zero Ads • Lifetime Re-Download',
    },
    features: [
      { or: '୫-ପୃଷ୍ଠା ସମ୍ପୂର୍ଣ୍ଣ A4 ରଙ୍ଗୀନ କୁଣ୍ଡଳୀ (D1, D9, ଦଶା, ଯୋଗ ଓ ରତ୍ନ)', hi: '५-पृष्ठ संपूर्ण A4 रंगीन कुण्डली (D1, D9, दशा, योग व रत्न)', en: '5-Page Crisp A4 Color Kundali (D1, D9, Dasha, Yogas & Safe Gems)' },
      { or: 'WhatsApp ଓ ପ୍ରିଣ୍ଟ ପାଇଁ ଉଚ୍ଚ-ଗୁଣବତ୍ତା PDF', hi: 'WhatsApp शेयर व प्रिंट हेतु हाई-क्वालिटी PDF', en: 'High-DPI Print & WhatsApp Ready PDF' },
    ],
  },
  {
    sku: 'kundali_pandit_print_5',
    playProductId: 'dj_kundali_pandit_print_99',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 99,
    priceUsd: 4.99,
    badge: { or: 'ପଣ୍ଡିତ / ଜ୍ୟୋତିଷୀ / ଦୋକାନ', hi: 'पंडित / ज्योतिषी / दुकान', en: 'PANDIT / SHOP B2B' },
    title: {
      or: 'ପଣ୍ଡିତ ଓ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର କୁଣ୍ଡଳୀ ପ୍ୟାକ୍ (୫ ଗ୍ରାହକ ପ୍ରିଣ୍ଟ)',
      hi: 'पंडित व ज्योतिष केंद्र कुण्डली पैक (५ ग्राहक प्रिंट)',
      en: 'Pandit & Astro Shop Kundali Pack (5 Client Prints)',
    },
    subtitle: {
      or: 'ଆପଣଙ୍କ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର ନାମ, ଫୋନ୍, ଠିକଣା ଓ QR ସହିତ ୫ଟି ଗ୍ରାହକ କୁଣ୍ଡଳୀ PDF (୫P ବା ୨୯P)',
      hi: 'आपके ज्योतिष केंद्र के नाम, फ़ोन, पता व QR सहित ५ ग्राहक कुण्डली PDF (५P या २९P)',
      en: '5 Client Kundali PDFs (5P or 29P Grantha) with Your Name, Phone, Address & QR',
    },
    features: [
      { or: '୫ ଜଣ ଗ୍ରାହକଙ୍କ ସମ୍ପୂର୍ଣ୍ଣ ୨୯-ପୃଷ୍ଠା କିମ୍ବା ୫-ପୃଷ୍ଠା କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ (ମାତ୍ର ₹୨୦/କୁଣ୍ଡଳୀ)', hi: '५ ग्राहकों की संपूर्ण २९-पृष्ठ या ५-पृष्ठ कुण्डली प्रिंट (मात्र ₹२०/कुण्डली)', en: 'Print 5 Full 29-Page or 5-Page Client Kundalis (only ₹20/chart)' },
      { or: 'ନିଜ କେନ୍ଦ୍ରର ନାମ, ଲୋଗୋ, ଫୋନ୍ ଓ ଦିବ୍ୟଜ୍ୟୋତି ପ୍ରମାଣିତ ମୋହର', hi: 'अपने केंद्र का नाम, लोगो, फ़ोन व दिव्यज्योति प्रमाणित मुहर', en: 'Custom Astrologer Header, Logo, WhatsApp QR + Certified DivyaJyoti Seal' },
    ],
  },
];

export const MILAN_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'milan_love_cert_29',
    playProductId: 'dj_milan_love_cert_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ପ୍ରେମ ବିବାହ / ପରିବାର ସମ୍ମତି', hi: 'प्रेम विवाह / परिवार सहमति', en: 'LOVE & FAMILY PDF' },
    title: {
      or: '୨-ପୃଷ୍ଠା ପ୍ରେମ ବିବାହ ଓ ପରିବାର ସମ୍ମତି ପ୍ରମାଣପତ୍ର PDF',
      hi: '२-पृष्ठ प्रेम विवाह व परिवार सहमति प्रमाणपत्र PDF',
      en: '2-Page Love Marriage & Family-Approval Certificate PDF',
    },
    subtitle: {
      or: 'ନବାଂଶ D9, ଦୋଷ ପରିହାର, ସରଳ ଉପାୟ ଓ ଶୁଦ୍ଧ ବିବାହ ତାରିଖ (ବିନା ବିଜ୍ଞାପନ)',
      hi: 'नवांश D9, दोष परिहार, सरल उपाय व शुद्ध विवाह तिथि (बिना विज्ञापन)',
      en: 'D9 Soulmate Score, Dosha Parihara, Peace Remedies & Pure Dates (Ad-Free)',
    },
    features: [
      { or: 'ମାତା-ପିତା ଓ ପରିବାରଙ୍କୁ ଦେଖାଇବା ପାଇଁ ସକାରାତ୍ମକ ଶାସ୍ତ୍ରୀୟ ରିପୋର୍ଟ', hi: 'माता-पिता व परिवार को दिखाने हेतु सकारात्मक शास्त्रीय रिपोर्ट', en: 'Positive Shastra-backed dossier designed to reassure parents & elders' },
      { or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • WhatsApp ଓ A4 ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ शाही रंग थीम • WhatsApp शेयर व A4 प्रिंट योग्य', en: '4 Royal Color Themes • High-DPI WhatsApp & A4 Print Ready' },
    ],
  },
  {
    sku: 'wedding_cards_pack_29',
    playProductId: 'dj_wedding_cards_pack_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ବିବାହ-ନିର୍ବନ୍ଧ କାର୍ଡ ବୁକ୍‌ଲେଟ୍', hi: 'सगाई-विवाह ऑल कार्ड्स व PDF', en: 'ALL 7 CEREMONIES CARDS + PDF' },
    title: {
      or: 'ଶୁଭ ବିବାହ ଓ ନିର୍ବନ୍ଧ ୭-ଉତ୍ସବ HD କାର୍ଡ + ୩-ପୃଷ୍ଠା ପତ୍ରିକା PDF',
      hi: 'शुभ विवाह व सगाई ७-उत्सव HD कार्ड्स + ३-पृष्ठ पत्रिका PDF',
      en: '7-Ceremony Royal Wedding Cards + 3-Panel Booklet PDF',
    },
    subtitle: {
      or: 'ନିର୍ବନ୍ଧ, ହଳଦୀ, ସଙ୍ଗୀତ, ବରଯାତ୍ରୀ, ବିବାହ ଓ ରିସେପ୍ସନ୍ ୩-ପ୍ୟାନେଲ୍ HD କାର୍ଡ + ମ୍ୟାପ୍ QR (ଆଜୀବନ)',
      hi: 'सगाई, हल्दी, संगीत, बारात, विवाह व रिसेप्शन ३-पैनल HD कार्ड व गूगल मैप QR (आजीवन)',
      en: 'Front Cover, Formal Patrika, Programme Karyasuchi + Maps QR across all 7 Ceremonies',
    },
    features: [
      { or: '୫ଟି ପାରମ୍ପରିକ ରାଜକୀୟ କାର୍ଡ ଥିମ୍ + ୭ଟି ଉତ୍ସବ (ରିଙ୍ଗ୍ ସେରେମନି ରୁ ରିସେପ୍ସନ୍)', hi: '५ शाही कार्ड थीम + सभी ७ उत्सव (सगाई से रिसेप्शन तक)', en: 'All 5 Physical-Card Heritage Themes across Ring Ceremony to Reception' },
      { or: 'ବିନା ୱାଟରମାର୍କ HD PNG ସେୟାର୍ + ୩-ପୃଷ୍ଠା ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ A4 ବୁକ୍‌ଲେଟ୍ PDF', hi: 'बिना वॉटरमार्क HD PNG व ३-पृष्ठ प्रिंट योग्य बुकलेट PDF', en: 'Watermark-Free 1080×1350 HD PNGs + 3-Page Printable Booklet PDF' },
    ],
  },
  {
    sku: 'wedding_vip_suite_99',
    playProductId: 'dj_wedding_vip_suite_99',
    category: 'sachet',
    isSubscription: false,
    durationDays: 180,
    highlight: true,
    priceInr: 99,
    priceUsd: 4.99,
    badge: { or: 'VIP 9:16 3D ଭିଡିଓ + କାର୍ଡ ପ୍ୟାକ୍', hi: 'VIP 9:16 3D वीडियो + ऑल कार्ड्स', en: 'BEST VALUE • 3D VIDEO + CARDS' },
    title: {
      or: 'ରୟାଲ୍ ବିବାହ 9:16 3D ଭିଡିଓ + ସମ୍ପୂର୍ଣ୍ଣ କାର୍ଡ VIP ପ୍ୟାକ୍ (୧୮୦ ଦିନ)',
      hi: 'शाही विवाह 9:16 3D डोर वीडियो + ऑल कार्ड्स VIP सूट (१८० दिन)',
      en: 'Royal Wedding 9:16 3D Doors Video + All Cards VIP Suite (180 Days)',
    },
    subtitle: {
      or: 'ଅସୀମିତ 9:16 3D ଦ୍ୱାର ଖୋଲା ଭିଡିଓ (୭ ଉତ୍ସବ) + ନିଜ ଫୋନ୍ ଗୀତ ଟ୍ରିମର୍ + ସମସ୍ତ HD କାର୍ଡ + ବୁକ୍‌ଲେଟ୍ PDF',
      hi: 'असीमित 9:16 3D पैलेस वीडियो (७ उत्सव) + निज फ़ोन गाना ट्रिमर + सभी HD कार्ड व PDF',
      en: 'Unlimited 9:16 3D Palace-Doors Videos + Custom Song Chorus Trimmer + All Cards & PDF',
    },
    features: [
      { or: '୭ଟି ଉତ୍ସବ ପାଇଁ 9:16 MP4/WebM 3D ଭିଡିଓ (ନିଜ ଗୀତ କିମ୍ବା ଆପ୍‌ର ସଙ୍ଗୀତ)', hi: '७ उत्सवों हेतु 9:16 MP4/WebM 3D वीडियो (निज गाना या ऐप का संगीत)', en: '4-Act 9:16 Videos with the app’s music or your phone song' },
      { or: 'ଭେନ୍ୟୁ ଗୁଗୁଲ୍ ମ୍ୟାପ୍ QR + ପିତାମାତା-ପରିବାର ନିମନ୍ତ୍ରଣ + ବିନା ୱାଟରମାର୍କ WhatsApp ସେୟାର୍', hi: 'वेन्यू गूगल मैप QR + सपरिवार निमंत्रण + बिना वॉटरमार्क WhatsApp शेयर', en: 'Scannable Venue Google Maps QR + Family Compliments + Direct WhatsApp Share' },
    ],
  },
];

export const MUHURTA_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'muhurta_cert_19',
    playProductId: 'dj_muhurta_cert_19',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 19,
    priceUsd: 0.99,
    badge: { or: 'ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର', hi: 'शुभ मुहूर्त प्रमाणपत्र', en: 'MUHURTA CERTIFICATE' },
    title: {
      or: '୧-ପୃଷ୍ଠା ଶାସ୍ତ୍ରୀୟ ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର PDF',
      hi: '१-पृष्ठ शास्त्रीय शुभ मुहूर्त प्रमाणपत्र PDF',
      en: '1-Page Royal Shubha Muhurta Certificate PDF',
    },
    subtitle: {
      or: 'ଗୃହପ୍ରବେଶ, ଯାନବାହାନ, ସୁନା, ଜମି ଓ ବ୍ୟବସାୟ ପାଇଁ ବିନା ୱାଟରମାର୍କ A4 PDF',
      hi: 'गृह प्रवेश, वाहन, स्वर्ण, भूमि व व्यापार हेतु बिना वॉटरमार्क A4 PDF',
      en: 'Clean A4 Certificate for Vehicle, Housewarming, Gold, Property & Business',
    },
    features: [
      { or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • WhatsApp ଓ ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ शाही रंग थीम • WhatsApp शेयर व प्रिंट योग्य', en: '4 Royal Themes • High-DPI WhatsApp & Print Ready' },
    ],
  },
];

export const JAPA_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'japa_cert_19',
    playProductId: 'dj_japa_cert_19',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 19,
    priceUsd: 0.99,
    badge: { or: 'ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର', hi: 'जप सिद्धि प्रमाणपत्र', en: 'JAPA CERTIFICATE' },
    title: {
      or: '୧-ପୃଷ୍ଠା ସଂସ୍କୃତ ଜପ ସିଦ୍ଧି ଓ ଅନୁଷ୍ଠାନ ପ୍ରମାଣପତ୍ର PDF',
      hi: '१-पृष्ठ संस्कृत जप सिद्धि व अनुष्ठान प्रमाणपत्र PDF',
      en: '1-Page Royal Sanskrit Japa Siddhi Certificate PDF',
    },
    subtitle: {
      or: 'ଆପଣଙ୍କ ନାମ, ଗୋତ୍ର, ଜନ୍ମ ନକ୍ଷତ୍ର ଓ ଜପ ସଂଖ୍ୟା ସହିତ ବିନା ୱାଟରମାର୍କ A4 PDF',
      hi: 'आपके नाम, गोत्र, जन्म नक्षत्र व जप संख्या सहित बिना वॉटरमार्क A4 PDF',
      en: 'Clean A4 Certificate with Name, Gotra, Nakshatra & Verified Mantra Count',
    },
    features: [
      { or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • WhatsApp ଓ ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ शाही रंग थीम • WhatsApp शेयर व प्रिंट योग्य', en: '4 Royal Themes • High-DPI WhatsApp & Print Ready' },
    ],
  },
  {
    sku: 'japa_sadhana_29',
    playProductId: 'dj_japa_sadhana_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ସମ୍ପୂର୍ଣ୍ଣ ସାଧନା ଷ୍ଟୁଡିଓ', hi: 'संपूर्ण साधना स्टूडियो', en: 'SADHANA PRO PASS' },
    title: {
      or: '୧୦୮ ଜପ ମାଳା ସାଧନା ପ୍ରୋ ପ୍ୟାକ୍ (ଆଜୀବନ)',
      hi: '१०८ जप माला साधना प्रो पैक (आजीवन)',
      en: '108 Japa Mala Sadhana Pro Pass (Lifetime)',
    },
    subtitle: {
      or: 'ସମସ୍ତ ୬ ମାଳା ଥିମ୍ • 136.1Hz/432Hz ନାଦ • ନିଜ ସ୍ୱର 108× ଲୁପର୍ ଓ ଅସୀମିତ ଅନୁଷ୍ଠାନ',
      hi: 'सभी ६ माला थीम • 136.1Hz/432Hz नाद • निज स्वर 108× लूपर व असीमित अनुष्ठान',
      en: 'All 6 Sacred Mala Skins • Temple Soundscapes • Voice 108× Loop & Unlimited Vows',
    },
    features: [
      { or: 'ସ୍ଫଟିକ, କମଳଗଟ୍ଟା, ରକ୍ତଚନ୍ଦନ ଓ ନବରତ୍ନ ମାଳା ଅନଲକ୍', hi: 'स्फटिक, कमलगट्टा, रक्तचंदन व नवरत्न माला अनलॉक', en: 'Unlock Sphatika, Kamal Gatta, Rakta-Chandan & Navaratna Beads' },
      { or: 'ଅସୀମିତ ନବଗ୍ରହ ଅନୁଷ୍ଠାନ ସଂକଳ୍ପ ଓ ବ୍ୟକ୍ତିଗତ ଗୁରୁ ମନ୍ତ୍ର', hi: 'असीमित नवग्रह अनुष्ठान संकल्प व व्यक्तिगत गुरु मंत्र', en: 'Unlimited Navagraha Anushthana Vows & Personal Guru Mantras' },
    ],
  },
];

export const MEDITATION_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'dhyana_cert_19',
    playProductId: 'dj_dhyana_cert_19',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 19,
    priceUsd: 0.99,
    badge: { or: 'ଧ୍ୟାନ ସାଧନା ପ୍ରମାଣପତ୍ର', hi: 'ध्यान साधना प्रमाणपत्र', en: 'SADHANA DIPLOMA' },
    title: {
      or: '୨୧/୪୦-ଦିନ ଧ୍ୟାନ ସାଧନା ଡିପ୍ଲୋମା PDF (QR ମୋହର)',
      hi: '२१/४०-दिन ध्यान साधना डिप्लोमा PDF (QR मुहर)',
      en: '21/40-Day Verified Dhyana Sadhana Diploma PDF',
    },
    subtitle: {
      or: 'ସାଧକଙ୍କ ନାମ, ସହର, ମୋଟ ଧ୍ୟାନ ମିନିଟ୍, ପ୍ରାଣାୟାମ ଓ ନକ୍ଷତ୍ର ଆଶୀର୍ବାଦ ସହିତ କ୍ଲିନ୍ A4 PDF',
      hi: 'साधक के नाम, शहर, कुल ध्यान मिनट, प्राणायाम व नक्षत्र आशीर्वाद सहित क्लीन A4 PDF',
      en: 'Clean A4 Certificate with Name, City, Total Meditation Minutes, Breathwork & QR Seal',
    },
    features: [
      { or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • WhatsApp ସେୟାର୍ ଓ A4 ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ शाही रंग थीम • WhatsApp शेयर व A4 प्रिंट योग्य', en: '4 Royal Themes • WhatsApp & Crisp A4 Print Ready' },
    ],
  },
  {
    sku: 'dhyana_pack_29',
    playProductId: 'dj_dhyana_pack_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ନିଦ୍ରା ଓ ଡୁଆଲ୍ ମିକ୍ସର୍', hi: 'निद्रा व डुअल मिक्सर', en: 'SLEEP & MIXER PACK' },
    title: {
      or: 'ଧ୍ୟାନ, ଯୋଗନିଦ୍ରା ଓ ପ୍ରକୃତି ଧ୍ୱନି ମିକ୍ସର୍ ପ୍ୟାକ୍ (ଆଜୀବନ)',
      hi: 'ध्यान, योगनिद्रा व प्रकृति ध्वनि मिक्सर पैक (आजीवन)',
      en: 'Dhyana, Sleep Fade-Out & Dual-Layer Nature Mixer Pack',
    },
    subtitle: {
      or: 'ବର୍ଷା, ଗଙ୍ଗା ପ୍ରବାହ, ତାନପୁରା, ତ୍ରାତକ ଅଗ୍ନି/ଶ୍ରୀଯନ୍ତ୍ର ୩ଡି ଓ ସମସ୍ତ ୧୨ ସୋଲଫେଜିଓ ସ୍ୱର',
      hi: 'वर्षा, गंगा प्रवाह, तानपुरा, त्राटक अग्नि/श्रीयंत्र ३डी व सभी १२ सोलफेजियो स्वर',
      en: 'Rain, Ganga Flow, Tanpura + Trataka Flame/Sri Yantra 3D + Sleep Auto-Fade',
    },
    features: [
      { or: 'ବିନା ବିଜ୍ଞାପନ ଡୁଆଲ୍-ଲେୟାର ମିକ୍ସର୍ ଓ ୪୫/୬୦ ମିନିଟ୍ ଶୟନ ଟାଇମର୍', hi: 'बिना विज्ञापन डुअल-लेयर मिक्सर व ४५/६० मिनट योगनिद्रा टाइमर', en: 'Zero-Ad Dual-Layer Soundscapes & 45/60m Sleep Auto-Fade' },
      { or: 'ସମସ୍ତ ୧୦ ପ୍ରାଣାୟାମ ଓ ୪ଟି ୩ଡି ପବିତ୍ର ମଣ୍ଡଳ ଥିମ୍ ଅନଲକ୍', hi: 'सभी १० प्राणायाम व ४ ३डी पवित्र मंडल थीम अनलॉक', en: 'All 10 Pranayamas & 4 Sacred 3D Visualizer Themes' },
    ],
  },
  {
    sku: 'graha_dhyana_49',
    playProductId: 'dj_graha_dhyana_49',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 49,
    priceUsd: 2.99,
    badge: { or: 'କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି ନାଦ', hi: 'कुण्डली ग्रह-शांति नाद', en: 'GRAHA SOUND RX' },
    title: {
      or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ ନବଗ୍ରହ ଧ୍ୱନି ଚିକିତ୍ସା ଓ ଚକ୍ର ରିପୋର୍ଟ PDF',
      hi: 'जन्म कुण्डली नवग्रह ध्वनि चिकित्सा व चक्र रिपोर्ट PDF',
      en: 'Kundali Graha-Shanti 9-Planet Sound Therapy & Chakra Rx PDF',
    },
    subtitle: {
      or: 'ଆପଣଙ୍କ ଜନ୍ମ ରାଶି, ନକ୍ଷତ୍ର ଓ ଷଡ଼ବଳ ଅନୁସାରେ ସୂର୍ଯ୍ୟ-ଚନ୍ଦ୍ର-ଶନି-ରାହୁ ନାଦ ଓ A4 ପ୍ରେସକ୍ରିପସନ୍ PDF',
      hi: 'आपकी जन्म राशि, नक्षत्र व षड्बल अनुसार सूर्य-चंद्र-शनि-राहु नाद व A4 प्रिंट PDF',
      en: 'Personalized Cosmic Octave frequencies matched to your chart + Printable Chakra Rx PDF',
    },
    features: [
      { or: 'ସମସ୍ତ ୯ ଗ୍ରହ ଶାନ୍ତି ସ୍ୱର (126.22Hz–221.23Hz) ଓ ବିଶେଷ ପ୍ରାଣାୟାମ ସୂଚୀ', hi: 'सभी ९ ग्रह शांति स्वर (126.22Hz–221.23Hz) व विशेष प्राणायाम सूची', en: 'All 9 Graha Cosmic Frequencies + Tailored Breath Routine' },
      { or: 'ବ୍ୟକ୍ତିଗତ ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୟାନ ରିପୋର୍ଟ PDF (ଆଜୀବନ ଅନଲକ୍)', hi: 'व्यक्तिगत ग्रह-शांति ध्यान रिपोर्ट PDF (आजीवन अनलॉक)', en: 'Personal Graha-Shanti Dhyana Prescription PDF (Lifetime)' },
    ],
  },
];

export const PALM_PRINT_PACKS: CommercialPlan[] = [
  {
    sku: 'palm_cert_19',
    playProductId: 'dj_palm_cert_19',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 19,
    priceUsd: 0.99,
    badge: { or: 'ସାମୁଦ୍ରିକ ପତ୍ରିକା PDF', hi: 'सामुद्रिक पत्रिका PDF', en: 'PALM PATRIKA PDF' },
    title: {
      or: 'ରାଜକୀୟ A4 ହସ୍ତରେଖା ସାମୁଦ୍ରିକ ପତ୍ରିକା PDF (QR ମୋହର)',
      hi: 'शाही A4 हस्तरेखा सामुद्रिक पत्रिका PDF (QR मुहर)',
      en: 'Royal A4 Samudrika Hasta-Rekha Patrika PDF',
    },
    subtitle: {
      or: 'ସ୍କାନ୍ ଫଟୋ ଓ ପିକ୍ସେଲ୍ ରେଖା ଓଭରଲେ, ୭ ରେଖା, ୯ ପର୍ବତ, ରାଜଯୋଗ ଓ କ୍ଲିନ୍ QR ପ୍ରିଣ୍ଟ',
      hi: 'स्कैन फोटो व पिक्सेल रेखा ओवरले, ७ रेखा, ९ पर्वत, राजयोग व क्लीन QR प्रिंट',
      en: 'Clean A4 Dossier with Pixel Crease Overlay, 7 Lines, 9 Mounts & QR Seal',
    },
    features: [
      { or: '୪ଟି ରାଜକୀୟ ରଙ୍ଗ ଥିମ୍ • WhatsApp ସେୟାର୍ ଓ A4 ପ୍ରିଣ୍ଟ ଯୋଗ୍ୟ', hi: '४ शाही रंग थीम • WhatsApp शेयर व A4 प्रिंट योग्य', en: '4 Royal Themes • WhatsApp & Crisp A4 Print Ready' },
    ],
  },
  {
    sku: 'palm_studio_29',
    playProductId: 'dj_palm_studio_29',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 29,
    priceUsd: 1.49,
    badge: { or: 'ସମ୍ପୂର୍ଣ୍ଣ ସାମୁଦ୍ରିକ ପ୍ରୋ', hi: 'संपूर्ण सामुद्रिक प्रो', en: 'FULL SAMUDRIKA PRO' },
    title: {
      or: '୭ ରେଖା, ୯ ପର୍ବତ, ବାମ-ଡାହାଣ ହାତ ଓ 3D X-Ray ପ୍ରୋ ପ୍ୟାକ୍ (ଆଜୀବନ)',
      hi: '७ रेखा, ९ पर्वत, बायाँ-दायाँ हाथ व 3D X-Ray प्रो पैक (आजीवन)',
      en: 'All 7 Lines, 9 Mounts, Left-vs-Right & 3D Relief/Holo Pack',
    },
    subtitle: {
      or: 'ଭାଗ୍ୟ-ବିବାହ-ସୂର୍ଯ୍ୟ ରେଖା, ୫ ରାଜଯୋଗ, ବାମ/ଡାହାଣ କର୍ମ ତୁଳନା ଓ ଜୀବନ ପ୍ରଶ୍ନ ଉତ୍ତର',
      hi: 'भाग्य-विवाह-सूर्य रेखा, ५ राजयोग, बाएँ-दाएँ कर्म तुलना व जीवन प्रश्न उत्तर',
      en: 'Unlock Fate/Sun/Marriage Lines, 5 Raja Yogas, Left-vs-Right & Career/Vivaha Q&A',
    },
    features: [
      { or: '3D ସ୍କଲ୍ପଟ୍ ଓ Holoscan X-Ray ମୋଡ୍ + ଅସୀମିତ ପଠନ ଇତିହାସ', hi: '3D स्कल्प्ट व Holoscan X-Ray मोड + असीमित पठन इतिहास', en: '3D Sculpt & Holoscan X-Ray Viewer + Unlimited Scan History' },
    ],
  },
  {
    sku: 'palm_couple_kundali_49',
    playProductId: 'dj_palm_couple_kundali_49',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 49,
    priceUsd: 2.99,
    badge: { or: 'ଦମ୍ପତି ମିଳନ + କୁଣ୍ଡଳୀ', hi: 'दंपति मिलन + कुण्डली', en: 'COUPLE & KUNDALI SYNC' },
    title: {
      or: 'ଦମ୍ପତି ୨-ହସ୍ତ ମିଳନ + ହସ୍ତ-କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସମନ୍ୱୟ PDF',
      hi: 'दंपति २-हस्त मिलन + हस्त-कुण्डली षड्बल समन्वय PDF',
      en: 'Couple 2-Palm Hasta Milan + Palm-to-Kundali Cross-Check PDF',
    },
    subtitle: {
      or: 'ପାର୍ଟନରଙ୍କ ସହ ହୃଦୟ-ବିବାହ ରେଖା ମିଳନ ଏବଂ ନିଜ ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସହ ୯ ପର୍ବତ ମିଳାନ',
      hi: 'पार्टनर संग हृदय-विवाह रेखा मिलान तथा जन्म कुण्डली षड्बल से ९ पर्वत मिलान',
      en: 'Compare 2 Palms for Love/Marriage Harmony + Cross-Verify Palm vs Birth Chart',
    },
    features: [
      { or: '୨-ହସ୍ତ ମିଳନ ରିପୋର୍ଟ ଓ କୁଣ୍ଡଳୀ ଗ୍ରହ ସମନ୍ୱୟ A4 PDF (ଆଜୀବନ ଅନଲକ୍)', hi: '२-हस्त मिलान रिपोर्ट व कुण्डली ग्रह समन्वय A4 PDF (आजीवन अनलॉक)', en: '2-Palm Couple Compatibility & Kundali Shadbala Match PDF (Lifetime)' },
    ],
  },
];

export function getAllBillingPlans(): CommercialPlan[] {
  return [
    ...COMMERCIAL_PLANS,
    ...CALENDAR_PRINT_PACKS,
    ...STATUS_STUDIO_PACKS,
    ...KUNDALI_PRINT_PACKS,
    ...MILAN_PRINT_PACKS,
    ...MUHURTA_PRINT_PACKS,
    ...JAPA_PRINT_PACKS,
    ...MEDITATION_PRINT_PACKS,
    ...PALM_PRINT_PACKS,
  ];
}

export function findPlanByPlayProductId(playProductId: string): CommercialPlan | undefined {
  return getAllBillingPlans().find(p => p.playProductId === playProductId);
}

export function getPlanBySku(sku: PlanSku): CommercialPlan | undefined {
  return getAllBillingPlans().find(p => p.sku === sku);
}
