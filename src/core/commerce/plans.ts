import { PASS_PLANS } from './passPlans';

export type SubscriptionTier = 'free' | 'pro';

export type PlanSku =
  | 'pdf_full_life'
  | 'pdf_year_365'
  | 'pdf_maha_199'
  | 'pdf_year_life_199'
  | 'pdf_three_299'
  | 'calendar_print_personal_5'
  | 'calendar_print_business_5'
  | 'status_pack_21'
  | 'status_vip_3m_101'
  | 'status_vip_6m_151'
  | 'status_vip_12m_251'
  | 'milan_pass_1m_51'
  | 'milan_pass_1m_101'
  | 'milan_pass_3m_149'
  | 'milan_pass_6m_251'
  | 'milan_pass_12m_451'
  | 'pandit_milan_try_149'
  | 'pandit_milan_1m_299'
  | 'pandit_milan_3m_799'
  | 'pandit_milan_6m_1399'
  | 'pandit_milan_12m_2499'
  | 'pandit_kundali_try_199'
  | 'pandit_kundali_1m_399'
  | 'pandit_kundali_3m_999'
  | 'pandit_kundali_6m_1799'
  | 'pandit_kundali_12m_2999'
  | 'pandit_both_1m_599'
  | 'pandit_both_3m_1499'
  | 'pandit_both_6m_2699'
  | 'pandit_both_12m_4499'
  | 'family_pack_499'
  | 'family_pack_699'
  | 'planner_pass_3m_51'
  | 'planner_pass_6m_75'
  | 'planner_pass_12m_101'
  | 'palm_pdf_10_29'
  | 'pro_1m_149'
  | 'pro_3m_349'
  | 'pro_6m_599'
  | 'pro_12m_999';

export type CalendarPrintPackSku = 'calendar_print_personal_5' | 'calendar_print_business_5';

/** sachet: one item; pass: a page for some time; acharya: passes for pandits. */
export type PlanCategory = 'pro' | 'pass' | 'sachet' | 'acharya';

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
  badge?: TrilingualText;
  highlight?: boolean;
  title: TrilingualText;
  subtitle: TrilingualText;
  /** `no`: said openly that this is not in it (no tick beside it). */
  features: (TrilingualText & { no?: true })[];
}

const BOOK_AGAIN: TrilingualText = {
  or: 'ନାମ, ତାରିଖ ବା ସମୟ ଠିକ୍ କଲେ ପୁଣି ଟଙ୍କା ଲାଗେ ନାହିଁ',
  hi: 'नाम, तारीख या समय ठीक करने पर दोबारा पैसा नहीं लगता',
  en: 'Correcting the name, date or time costs nothing more',
};
const BOOK_OPENS_TOOLS: TrilingualText = {
  or: 'ଏହି କୁଣ୍ଡଳୀର ସବୁ ଟୁଲ୍ ମଧ୍ୟ ଖୋଲେ',
  hi: 'इस कुण्डली के सारे टूल भी खुलते हैं',
  en: 'Opens every tool of this Kundali too',
};

export const COMMERCIAL_PLANS: CommercialPlan[] = [
  {
    sku: 'pdf_full_life',
    playProductId: 'dj_sachet_pdf_full_life',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 149,
    title: {
      or: 'ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ ଜାତକ ଗ୍ରନ୍ଥ PDF',
      hi: 'संपूर्ण जीवन जन्म कुण्डली ग्रंथ PDF',
      en: 'Full Life Kundali Grantha PDF',
    },
    subtitle: {
      or: '୧୮ ଅଧ୍ୟାୟ • ଏହି କୁଣ୍ଡଳୀର ସବୁ ଟୁଲ୍ ମଧ୍ୟ ଖୋଲେ',
      hi: '१८ अध्याय • इस कुण्डली के सारे टूल भी खुलते हैं',
      en: '18 chapters • opens every tool of this Kundali too',
    },
    features: [
      { or: 'ସମ୍ପୂର୍ଣ୍ଣ ୧୮ ଅଧ୍ୟାୟ + ଗ୍ରାଫ୍ + ୩୬୫ ଦିନ', hi: 'सभी १८ अध्याय + ग्राफ + ३६५ दिन', en: 'All 18 Chapters + graphs + 365 days' },
      { or: 'ଭୂଲମ୍ବ ଓ ଭୂସମାନ୍ତର A4 ପ୍ରିଣ୍ଟ ଫିଟ୍', hi: 'पोर्ट्रेट व लैंडस्केप A4 प्रिंट फिट', en: 'Portrait & Landscape crisp A4 fit' },
      BOOK_AGAIN,
    ],
  },
  {
    sku: 'pdf_year_365',
    playProductId: 'dj_sachet_pdf_year_365',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 99,
    title: {
      or: '୩୬୫-ଦିନ ବାର୍ଷିକ ଫଳ PDF',
      hi: '३६५-दिन वार्षिक फल PDF',
      en: '365-Day Yearly Varshaphala PDF',
    },
    subtitle: {
      or: 'ଯେକୌଣସି ଚୟନିତ ବର୍ଷର ପ୍ରତିଦିନର ତାରା, ଚନ୍ଦ୍ର ସ୍ଥାନ, ତିଥି ଓ ଦଶା',
      hi: 'किसी भी चुने हुए वर्ष के हर दिन की तारा, चंद्र स्थान, तिथि व दशा',
      en: 'Tara, Moon place, Tithi and Dasha for every day of the chosen year',
    },
    features: [
      { or: '୧୨ ମାସର ଦୈନିକ ଶୁଭ-ଅଶୁଭ ତାଲିକା', hi: '१२ माह की दैनिक शुभ-अशुभ तालिका', en: 'Good and other days of all 12 months' },
      BOOK_OPENS_TOOLS,
      BOOK_AGAIN,
    ],
  },

];

/** Prices are decided in rupees only; Google Play shows a buyer abroad the price in their own money. */
export function formatPlanPrice(plan: CommercialPlan): string {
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
    title: {
      or: 'ବ୍ୟକ୍ତିଗତ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍ (୫ ପ୍ରିଣ୍ଟ)',
      hi: 'व्यक्तिगत कैलेंडर प्रिंट पैक (५ प्रिंट)',
      en: 'Personal Wall Calendar Print Pack (5 Prints)',
    },
    subtitle: {
      or: '୧ ମାସ କିମ୍ବା ସମ୍ପୂର୍ଣ୍ଣ ୧୨ ମାସ • ପର୍ବପର୍ବାଣୀ ସୂଚୀ',
      hi: '१ माह या संपूर्ण १२ माह • पर्व-त्योहार सूची',
      en: 'One month or the full 12 months, with the festival list',
    },
    features: [
      { or: '୫ ଥର ହାଇ-କ୍ୱାଲିଟି A4 କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ / PDF', hi: '५ बार हाई-क्वालिटी A4 वॉल कैलेंडर प्रिंट / PDF', en: '5 High-Resolution A4 Wall Calendar Prints / PDFs' },
      { or: 'ପ୍ରତି ମାସର ପର୍ବପର୍ବାଣୀ ସୂଚୀ', hi: 'हर महीने की पर्व-त्योहार सूची', en: 'Festival list of every month' },
    ],
  },
  {
    sku: 'calendar_print_business_5',
    playProductId: 'dj_cal_print_business_99',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 99,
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

type VipTerm = { sku: PlanSku; playProductId: string; days: number; priceInr: number; term: CommercialPlan['title']; highlight?: boolean };

/** Greetings VIP: the same pass for three lengths. Days are the longest those calendar months can be. */
const VIP_TERMS: VipTerm[] = [
  { sku: 'status_vip_3m_101', playProductId: 'dj_status_vip_101', days: STATUS_VALID_DAYS, priceInr: 101, term: { or: '୩ ମାସ', hi: '३ महीने', en: '3 months' } },
  { sku: 'status_vip_6m_151', playProductId: 'dj_status_vip_6m_151', days: 184, priceInr: 151, term: { or: '୬ ମାସ', hi: '६ महीने', en: '6 months' } },
  { sku: 'status_vip_12m_251', playProductId: 'dj_status_vip_12m_251', days: 366, priceInr: 251, term: { or: '୧ ବର୍ଷ', hi: '१ साल', en: '1 year' }, highlight: true },
];

/** "3 months", "6 months" or "1 year" of a VIP plan, in the three languages. */
export const vipTermOf = (sku: PlanSku): CommercialPlan['title'] | undefined => VIP_TERMS.find((t) => t.sku === sku)?.term;

export const STATUS_VIP_PLANS: CommercialPlan[] = VIP_TERMS.map(({ sku, playProductId, days, priceInr, term, highlight }) => ({
  sku,
  playProductId,
  category: 'sachet',
  isSubscription: false,
  durationDays: days,
  priceInr,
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
];

/** Books of one person that are sold beside the life book and the year book (docs/plans-list.md). */
export const KUNDALI_BOOK_PACKS: CommercialPlan[] = [
  {
    sku: 'pdf_maha_199',
    playProductId: 'dj_pdf_maha_199',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 199,
    title: { or: 'ମହା ଗ୍ରନ୍ଥ PDF', hi: 'महा ग्रंथ PDF', en: 'The Great Book PDF' },
    subtitle: {
      or: '୩୮ ପୃଷ୍ଠା • ପ୍ରତି ଫଳ ସହ ପୁରୁଣା ପୁସ୍ତକର ଅଧ୍ୟାୟ ଓ ଶ୍ଳୋକ',
      hi: '३८ पृष्ठ • हर फल के साथ पुरानी पुस्तक का अध्याय और श्लोक',
      en: '38 pages • every reading with the chapter and verse of the old book',
    },
    features: [
      { or: '୧୬ ବର୍ଗ ଚକ୍ର, ସବୁ ଦଶା, ୧୦୦ ବର୍ଷର ଶନି ଓ ଗୁରୁ', hi: '१६ वर्ग चक्र, सभी दशाएँ, १०० वर्ष के शनि और गुरु', en: '16 divisional charts, every dasha, Shani and Guru for 100 years' },
      BOOK_OPENS_TOOLS,
      BOOK_AGAIN,
    ],
  },
  {
    sku: 'pdf_year_life_199',
    playProductId: 'dj_pdf_year_life_199',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 199,
    title: { or: 'ବର୍ଷ + ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ: ଦୁଇ ପୁସ୍ତକ', hi: 'वर्ष + संपूर्ण जीवन: दो किताबें', en: 'Year + whole life: two books' },
    subtitle: {
      or: 'ଗୋଟିଏ ବର୍ଷର ୩୬୫ ଦିନ ଓ ଜୀବନର ୧୮ ଅଧ୍ୟାୟ',
      hi: 'एक वर्ष के ३६५ दिन और जीवन के १८ अध्याय',
      en: 'The 365 days of one year and the 18 chapters of the life book',
    },
    features: [BOOK_OPENS_TOOLS, BOOK_AGAIN],
  },
  {
    sku: 'pdf_three_299',
    playProductId: 'dj_pdf_three_299',
    category: 'sachet',
    isSubscription: false,
    durationDays: null,
    priceInr: 299,
    highlight: true,
    title: { or: 'ତିନୋଟି ଯାକ ପୁସ୍ତକ', hi: 'तीनों किताबें', en: 'All three books' },
    subtitle: {
      or: 'ବର୍ଷ + ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ + ମହା ଗ୍ରନ୍ଥ',
      hi: 'वर्ष + संपूर्ण जीवन + महा ग्रंथ',
      en: 'Year + whole life + the Great Book',
    },
    features: [BOOK_OPENS_TOOLS, BOOK_AGAIN],
  },
];

export function getAllBillingPlans(): CommercialPlan[] {
  return [...PASS_PLANS, ...COMMERCIAL_PLANS, ...KUNDALI_BOOK_PACKS, ...CALENDAR_PRINT_PACKS, ...STATUS_STUDIO_PACKS];
}

export function findPlanByPlayProductId(playProductId: string): CommercialPlan | undefined {
  return getAllBillingPlans().find((p) => p.playProductId === playProductId);
}

export function getPlanBySku(sku: PlanSku): CommercialPlan | undefined {
  return getAllBillingPlans().find((p) => p.sku === sku);
}
