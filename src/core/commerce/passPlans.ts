// The words and prices of the passes (rules: passes.ts; decided by the owner on 23 Dec 2026).
// Every pass is paid once and simply ends: nothing renews by itself.
import type { CommercialPlan, PlanCategory, PlanSku, TrilingualText } from './plans';
import { PASS_RULES } from './passes';

const T = (or: string, hi: string, en: string): TrilingualText => ({ or, hi, en });
const join = (a: TrilingualText, b: TrilingualText, by = ' — '): TrilingualText => T(a.or + by + b.or, a.hi + by + b.hi, a.en + by + b.en);

/** 1,250 in the digits of the language. */
const num = (n: number, zero: number) => n.toLocaleString('en-IN').replace(/\d/g, (d) => String.fromCharCode(zero + Number(d)));
const or = (n: number) => num(n, 0x0b66);
const hi = (n: number) => num(n, 0x0966);

const TERM = {
  m1: T('୧ ମାସ', '१ महीना', '1 month'),
  m3: T('୩ ମାସ', '३ महीने', '3 months'),
  m6: T('୬ ମାସ', '६ महीने', '6 months'),
  y1: T('୧ ବର୍ଷ', '१ साल', '1 year'),
  try5: T('୫ ପୁସ୍ତକ ଚେଷ୍ଟା', '५ किताब आज़माएँ', 'Try with 5 books'),
};
const ENDS = T('ଥରେ ପେମେଣ୍ଟ, ଆପେ ଆପେ ପୁଣି ଟଙ୍କା କଟେ ନାହିଁ', 'एक बार भुगतान, अपने आप दोबारा पैसा नहीं कटता', 'Paid once, nothing renews by itself');
const SAME_COUPLE = T('ସେହି ଯୋଡ଼ିର ନାମ ବା ତାରିଖ ଠିକ୍ କଲେ ନୂଆ ଗଣାଯାଏ ନାହିଁ', 'उसी जोड़े का नाम या तारीख ठीक करने पर नया नहीं गिना जाता', 'Correcting a name or date of the same couple does not count as a new one');
const SAME_PERSON = T('ନାମ, ତାରିଖ ବା ସମୟ ଠିକ୍ କଲେ ନୂଆ ଲୋକ ଗଣାଯାଏ ନାହିଁ', 'नाम, तारीख या समय ठीक करने पर नया व्यक्ति नहीं गिना जाता', 'Correcting the name, date or time does not count as a new person');

function plan(
  sku: PlanSku,
  category: PlanCategory,
  priceInr: number,
  title: TrilingualText,
  subtitle: TrilingualText,
  features: (TrilingualText & { no?: true })[],
  extra: Partial<Pick<CommercialPlan, 'badge' | 'highlight'>> = {},
): CommercialPlan {
  return { sku, playProductId: `dj_${sku}`, category, isSubscription: false, durationDays: PASS_RULES[sku]?.days ?? null, priceInr, title, subtitle, features, ...extra };
}

// ── PRO ──

const PRO = T('ଦିବ୍ୟଜ୍ୟୋତି PRO', 'दिव्यज्योति PRO', 'DivyaJyoti PRO');
const PRO_COMMON = [
  T('ପୂରା ଆପରେ ବିଜ୍ଞାପନ ନାହିଁ', 'पूरे ऐप में कोई विज्ञापन नहीं', 'No ads anywhere in the app'),
  T('ଯାହା ବିଜ୍ଞାପନ ଦେଖି ଖୋଲେ, ସେ ସବୁ ସିଧା ଖୋଲା', 'जो कुछ विज्ञापन देखकर खुलता है, वह सब सीधे खुला', 'Everything that opens with an ad is simply open'),
  T('ଶୁଭ ବାର୍ତ୍ତା VIP: ଅସୀମିତ ଫଟୋ ଓ ଭିଡିଓ', 'शुभ संदेश VIP: असीमित फ़ोटो और वीडियो', 'Greetings VIP: unlimited photos and videos'),
  T('ପ୍ଲାନର୍‌ର ସବୁ ୨୦ ଘଡ଼ି ଡିଜାଇନ୍', 'प्लानर की सभी २० घड़ियाँ', 'All 20 watch dials of the Planner'),
];
const milanInPro = (rupees: number) =>
  T(`₹${or(rupees)} ର ମେଳକ ଓ ବିବାହ କାର୍ଡ ପାସ୍ ଏଥିରେ ଅଛି`, `₹${hi(rupees)} वाला मिलान और विवाह कार्ड पास इसी में`, `Holds the ₹${rupees} pass for matching and wedding cards`);
const booksInPro = (n: number) =>
  T(`${or(n)} ଜଣଙ୍କ ବର୍ଷ ଓ ଜୀବନ କୁଣ୍ଡଳୀ ପୁସ୍ତକ PDF`, `${hi(n)} ${n === 1 ? 'व्यक्ति' : 'लोगों'} की वर्ष और जीवन कुण्डली किताब PDF`, `Year and whole-life Kundali books (PDF) for ${n} ${n === 1 ? 'person' : 'people'}`);
const pro = (sku: PlanSku, price: number, term: TrilingualText, milanPass: number, persons: number, extra?: Partial<CommercialPlan>) =>
  plan(
    sku, 'pro', price, join(PRO, term),
    T('ପୂରା ଆପ୍, ବିନା ବିଜ୍ଞାପନ', 'पूरा ऐप, बिना विज्ञापन', 'The whole app without ads'),
    [...PRO_COMMON, milanInPro(milanPass), ...(persons ? [booksInPro(persons)] : []), ENDS],
    extra,
  );

export const PRO_PLANS: CommercialPlan[] = [
  pro('pro_12m_999', 999, TERM.y1, 451, 5, { highlight: true }),
  pro('pro_6m_599', 599, TERM.m6, 251, 2),
  pro('pro_3m_349', 349, TERM.m3, 149, 1),
  pro('pro_1m_149', 149, TERM.m1, 51, 0),
];

// ── Marriage Match and wedding card ──

const MILAN = T('ମେଳକ ଓ ବିବାହ କାର୍ଡ ପାସ୍', 'मिलान और विवाह कार्ड पास', 'Matching and wedding card pass');
const milan = (sku: PlanSku, price: number, term: TrilingualText, matches: number, videos: number, weddings: number, extra?: Partial<CommercialPlan>) =>
  plan(
    sku, 'pass', price, join(MILAN, term),
    T(`${or(matches)} ମେଳକ PDF, ଯେତେ ଚାହାଁନ୍ତି ସେତେ ବିବାହ କାର୍ଡ`, `${hi(matches)} मिलान PDF, जितने चाहें उतने विवाह कार्ड`, `${matches} match PDFs, as many wedding cards as you like`),
    [
      T(`${or(matches)} ଯୋଡ଼ିର ମେଳକ PDF, ସବୁ ପ୍ରକାର`, `${hi(matches)} जोड़ों की मिलान PDF, हर तरह की`, `Match PDFs of ${matches} couples, every kind`),
      T(`${or(weddings)}ଟି ବିବାହର ଫଟୋ କାର୍ଡ ଓ କାର୍ଡ PDF, ଅସୀମିତ`, `${hi(weddings)} विवाह के फ़ोटो कार्ड और कार्ड PDF, असीमित`, `Photo cards and card PDFs of ${weddings} ${weddings === 1 ? 'wedding' : 'weddings'}, without limit`),
      videos
        ? T(`${or(videos)} ବିବାହ ଭିଡିଓ ଓ ଚଳନ୍ତା କାର୍ଡ`, `${hi(videos)} विवाह वीडियो और चलते कार्ड`, `${videos} wedding videos and moving cards`)
        : { ...T('ଭିଡିଓ ଓ ଚଳନ୍ତା କାର୍ଡ ଏଥିରେ ନାହିଁ (₹୧୦୧ ପାସ୍‌ରୁ ମିଳେ)', 'वीडियो और चलता कार्ड इसमें नहीं (₹१०१ वाले पास से मिलते हैं)', 'Videos and moving cards are not in it (they begin with the ₹101 pass)'), no: true as const },
      T('ଏହି ପୃଷ୍ଠାରେ ବିଜ୍ଞାପନ ନାହିଁ, ସବୁ ଟୁଲ୍ ଖୋଲା', 'इस पेज पर विज्ञापन नहीं, सारे टूल खुले', 'No ads on this page, every tool open'),
      SAME_COUPLE,
    ],
    extra,
  );

export const MILAN_PASS_PLANS: CommercialPlan[] = [
  milan('milan_pass_1m_51', 51, TERM.m1, 5, 0, 1),
  milan('milan_pass_1m_101', 101, TERM.m1, 10, 100, 1, { highlight: true }),
  milan('milan_pass_3m_149', 149, TERM.m3, 25, 100, 1),
  milan('milan_pass_6m_251', 251, TERM.m6, 50, 200, 2),
  milan('milan_pass_12m_451', 451, TERM.y1, 100, 300, 3),
];

// ── Kundali family pack ──

const FAMILY_FEATURES = [
  SAME_PERSON,
  T('ସେମାନଙ୍କ କୁଣ୍ଡଳୀର ସବୁ ଟୁଲ୍ ଖୋଲା', 'उनकी कुण्डली के सारे टूल खुले', 'Every Kundali tool open'),
  T('କୁଣ୍ଡଳୀ ପୃଷ୍ଠାରେ ବିଜ୍ଞାପନ ନାହିଁ', 'कुण्डली पेज पर विज्ञापन नहीं', 'No ads on the Kundali page'),
];
export const FAMILY_PACK_PLANS: CommercialPlan[] = [
  plan('family_pack_499', 'pass', 499, T('କୁଣ୍ଡଳୀ ପରିବାର ପ୍ୟାକ୍ — ୧ ବର୍ଷ', 'कुण्डली परिवार पैक — १ साल', 'Kundali family pack — 1 year'),
    T('୫ ଜଣଙ୍କ ବର୍ଷ ଓ ଜୀବନ ପୁସ୍ତକ', '५ लोगों की वर्ष और जीवन की किताब', 'Year and whole-life books for 5 people'), FAMILY_FEATURES),
  plan('family_pack_699', 'pass', 699, T('କୁଣ୍ଡଳୀ ପରିବାର ପ୍ୟାକ୍, ମହା ଗ୍ରନ୍ଥ ସହ — ୧ ବର୍ଷ', 'कुण्डली परिवार पैक, महा ग्रंथ सहित — १ साल', 'Kundali family pack with the Maha Granth — 1 year'),
    T('୫ ଜଣଙ୍କ ତିନି ପୁସ୍ତକ', '५ लोगों की तीनों किताबें', 'All three books for 5 people'), FAMILY_FEATURES),
];

// ── Planner, Palm ──

const planner = (sku: PlanSku, price: number, term: TrilingualText, extra?: Partial<CommercialPlan>) =>
  plan(
    sku, 'pass', price, join(T('ପ୍ଲାନର୍ ପାସ୍', 'प्लानर पास', 'Planner pass'), term),
    T('ସବୁ ୨୦ ଘଡ଼ି ଡିଜାଇନ୍, ବିନା ବିଜ୍ଞାପନ', 'सभी २० घड़ियाँ, बिना विज्ञापन', 'All 20 watch dials, without ads'),
    [T('ଘଡ଼ିର ସବୁ ୨୦ ଡିଜାଇନ୍ ଖୋଲା', 'घड़ी के सभी २० चेहरे खुले', 'All 20 dials of the watch are open'), T('ପ୍ଲାନର୍ ପୃଷ୍ଠାରେ ବିଜ୍ଞାପନ ନାହିଁ', 'प्लानर पेज पर विज्ञापन नहीं', 'No ads on the Planner page'), ENDS],
    extra,
  );
export const PLANNER_PASS_PLANS: CommercialPlan[] = [
  planner('planner_pass_3m_51', 51, TERM.m3),
  planner('planner_pass_6m_75', 75, TERM.m6),
  planner('planner_pass_12m_101', 101, TERM.y1, { highlight: true }),
];

export const PALM_PACK_PLANS: CommercialPlan[] = [
  plan('palm_pdf_10_29', 'sachet', 29, T('୧୦ ହସ୍ତରେଖା PDF', '१० हस्तरेखा PDF', '10 palm reading PDFs'),
    T('ବିନା ବିଜ୍ଞାପନ, ଶେଷ ତାରିଖ ନାହିଁ', 'बिना विज्ञापन, कोई आख़िरी तारीख नहीं', 'Without ads, no end date'),
    [T('୧୦ଟି ପଠନର ୩ ପୃଷ୍ଠା PDF', '१० पढ़ाइयों की ३ पन्नों की PDF', 'The 3-page PDF of 10 readings'), T('ସେହି ପଠନର PDF ପୁଣି ନେଲେ ଗଣାଯାଏ ନାହିଁ', 'उसी पढ़ाई की PDF दोबारा लेने पर नहीं गिनी जाती', 'Taking the PDF of the same reading again does not count')]),
];

// ── Pandit passes: own name, logo and QR on the PDF ──

const PANDIT_K = T('ପଣ୍ଡିତ ପାସ୍: କୁଣ୍ଡଳୀ', 'पंडित पास: कुण्डली', 'Pandit pass: Kundali');
const PANDIT_M = T('ପଣ୍ଡିତ ପାସ୍: ମେଳକ', 'पंडित पास: मिलान', 'Pandit pass: Marriage Match');
const PANDIT_B = T('ପଣ୍ଡିତ ପାସ୍: କୁଣ୍ଡଳୀ + ମେଳକ', 'पंडित पास: कुण्डली + मिलान', 'Pandit pass: Kundali + Marriage Match');
const OWN_NAME = T('PDF ରେ ଆପଣଙ୍କ ନାମ, ଲୋଗୋ, ଫୋନ୍ ଓ QR', 'PDF पर आपका नाम, लोगो, फ़ोन और QR', 'Your name, logo, phone and QR on the PDF');
const K_ALL = T('ଯେତେ ଚାହାଁନ୍ତି ସେତେ କୁଣ୍ଡଳୀ ପୁସ୍ତକ, ମହା ଗ୍ରନ୍ଥ ସହ', 'जितनी चाहें उतनी कुण्डली किताबें, महा ग्रंथ सहित', 'As many Kundali books as you like, the Maha Granth too');
const M_ALL = T('ଯେତେ ଚାହାଁନ୍ତି ସେତେ ମେଳକ PDF, ବିବାହ କାର୍ଡ ଓ ଭିଡିଓ', 'जितनी चाहें उतनी मिलान PDF, विवाह कार्ड और वीडियो', 'As many match PDFs, wedding cards and videos as you like');
const ONLY_K = T('କେବଳ କୁଣ୍ଡଳୀ ପୃଷ୍ଠା ପାଇଁ', 'सिर्फ़ कुण्डली पेज के लिए', 'For the Kundali page only');
const ONLY_M = T('କେବଳ ମେଳକ ପୃଷ୍ଠା ପାଇଁ', 'सिर्फ़ मिलान पेज के लिए', 'For the Marriage Match page only');
const SHEETS = T('ମୁହୂର୍ତ୍ତ ପତ୍ର ଓ ପୂଜା କାର୍ଡ PDF ବିନା ବିଜ୍ଞାପନ', 'मुहूर्त पत्र और पूजा कार्ड PDF बिना विज्ञापन', 'Muhurta sheet and Puja card PDFs without an ad');

const panditTry = (sku: PlanSku, price: number, title: TrilingualText, what: TrilingualText, only: TrilingualText) =>
  plan(sku, 'acharya', price, join(title, TERM.try5), what, [OWN_NAME, what, T('ଶେଷ ତାରିଖ ନାହିଁ', 'कोई आख़िरी तारीख नहीं', 'No end date'), only]);
const pandit = (sku: PlanSku, price: number, title: TrilingualText, term: TrilingualText, all: TrilingualText[], only?: TrilingualText, extra?: Partial<CommercialPlan>) =>
  plan(sku, 'acharya', price, join(title, term), OWN_NAME, [...all, SHEETS, ...(only ? [only] : []), ENDS], extra);

export const PANDIT_PLANS: CommercialPlan[] = [
  panditTry('pandit_kundali_try_199', 199, PANDIT_K, T('ନିଜ ନାମ ସହ ୫ କୁଣ୍ଡଳୀ ପୁସ୍ତକ', 'अपने नाम वाली ५ कुण्डली किताबें', '5 Kundali books with your own name'), ONLY_K),
  pandit('pandit_kundali_1m_399', 399, PANDIT_K, TERM.m1, [K_ALL], ONLY_K),
  pandit('pandit_kundali_3m_999', 999, PANDIT_K, TERM.m3, [K_ALL], ONLY_K),
  pandit('pandit_kundali_6m_1799', 1799, PANDIT_K, TERM.m6, [K_ALL], ONLY_K),
  pandit('pandit_kundali_12m_2999', 2999, PANDIT_K, TERM.y1, [K_ALL], ONLY_K),
  panditTry('pandit_milan_try_149', 149, PANDIT_M, T('ନିଜ ନାମ ସହ ୫ ମେଳକ PDF', 'अपने नाम वाली ५ मिलान PDF', '5 match PDFs with your own name'), ONLY_M),
  pandit('pandit_milan_1m_299', 299, PANDIT_M, TERM.m1, [M_ALL], ONLY_M),
  pandit('pandit_milan_3m_799', 799, PANDIT_M, TERM.m3, [M_ALL], ONLY_M),
  pandit('pandit_milan_6m_1399', 1399, PANDIT_M, TERM.m6, [M_ALL], ONLY_M),
  pandit('pandit_milan_12m_2499', 2499, PANDIT_M, TERM.y1, [M_ALL], ONLY_M),
  pandit('pandit_both_1m_599', 599, PANDIT_B, TERM.m1, [K_ALL, M_ALL]),
  pandit('pandit_both_3m_1499', 1499, PANDIT_B, TERM.m3, [K_ALL, M_ALL]),
  pandit('pandit_both_6m_2699', 2699, PANDIT_B, TERM.m6, [K_ALL, M_ALL]),
  pandit('pandit_both_12m_4499', 4499, PANDIT_B, TERM.y1, [K_ALL, M_ALL], undefined, { highlight: true }),
];

export const PASS_PLANS: CommercialPlan[] = [
  ...PRO_PLANS,
  ...MILAN_PASS_PLANS,
  ...FAMILY_PACK_PLANS,
  ...PLANNER_PASS_PLANS,
  ...PALM_PACK_PLANS,
  ...PANDIT_PLANS,
];
