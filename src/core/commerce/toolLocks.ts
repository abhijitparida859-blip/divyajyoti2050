// ============================================================================
//  WHAT IS LOCKED ON THE KUNDALI AND MARRIAGE MATCH PAGES (docs/free-ya-lock.md, owner's yes 23 Dec 2026)
//  One ad opens one tool for 24 hours. A paid book of a person opens every tool of that Kundali;
//  a paid match PDF opens every tool of that couple. PRO and the pandit pack open all.
//  A dosha, why it is cancelled and its remedy are never locked: hiding them would be selling fear.
//  While the app is free (freeForNow.ts) nothing here is locked.
// ============================================================================
import type { PlanSku, TrilingualText } from './plans';

export type ToolLockId =
  | 'kundali:varga'
  | 'kundali:lagnas'
  | 'kundali:jaimini'
  | 'kundali:shadbala'
  | 'kundali:ashtakavarga'
  | 'kundali:vimsopaka'
  | 'kundali:dasha'
  | 'kundali:gochar'
  | 'kundali:varsh'
  | 'kundali:granth'
  | 'kundali:avastha'
  | 'kundali:chalit'
  | 'kundali:kp'
  | 'kundali:graphs'
  | 'milan:extras'
  | 'milan:planets'
  | 'milan:muhurta';

export interface ToolLockText {
  name: TrilingualText;
  /** What the reader finds behind the lock, said plainly. */
  inside: TrilingualText;
}

export const TOOL_LOCKS: Record<ToolLockId, ToolLockText> = {
  'kundali:varga': {
    name: { or: 'ଅନ୍ୟ ୧୪ ବର୍ଗ ଚକ୍ର', hi: 'बाकी १४ वर्ग चक्र', en: 'The other 14 divisional charts' },
    inside: { or: 'D2 ଠାରୁ D60 ପର୍ଯ୍ୟନ୍ତ ଏହି କୁଣ୍ଡଳୀର ବର୍ଗ ଚକ୍ର। D1, D9 ଓ 3D ମାଗଣା।', hi: 'D2 से D60 तक इस कुण्डली के वर्ग चक्र। D1, D9 और 3D मुफ़्त हैं।', en: 'The divisional charts of this Kundali from D2 to D60. D1, D9 and 3D are free.' },
  },
  'kundali:lagnas': {
    name: { or: 'ଅନ୍ୟ ଲଗ୍ନ ଓ ଉପଗ୍ରହ', hi: 'बाकी लग्न और उपग्रह', en: 'The other Lagnas and Upagrahas' },
    inside: { or: 'ଶ୍ରୀ, ହୋରା, ଘଟୀ ଭଳି ଲଗ୍ନ, ଗୁଳିକ-ମାନ୍ଦି ଓ ୫ ଅପ୍ରକାଶ ଉପଗ୍ରହ।', hi: 'श्री, होरा, घटी जैसे लग्न, गुलिक-मांदी और ५ अप्रकाश उपग्रह।', en: 'Shri, Hora, Ghati and other Lagnas, Gulika-Mandi and the 5 Aprakasha Upagrahas.' },
  },
  'kundali:jaimini': {
    name: { or: 'ପୂରା ଜୈମିନୀ', hi: 'पूरा जैमिनी', en: 'All of Jaimini' },
    inside: { or: 'ଅନ୍ୟ ୬ ଚର କାରକ, ଆରୁଢ଼ ଲଗ୍ନ, ଉପପଦ ଓ କାରକାଂଶ।', hi: 'बाकी ६ चर कारक, आरूढ़ लग्न, उपपद और कारकांश।', en: 'The other 6 Chara Karakas, Arudha Lagna, Upapada and Karakamsha.' },
  },
  'kundali:shadbala': {
    name: { or: 'ବଳର ୬ ଭାଗ', hi: 'बल के ६ भाग', en: 'The 6 parts of the strength' },
    inside: { or: 'ପ୍ରତି ଗ୍ରହର ସ୍ଥାନ, ଦିଗ୍, କାଳ, ଚେଷ୍ଟା, ନୈସର୍ଗିକ ଓ ଦୃକ୍ ବଳ ଅଲଗା ଅଲଗା।', hi: 'हर ग्रह का स्थान, दिग्, काल, चेष्टा, नैसर्गिक और दृक् बल अलग-अलग।', en: 'Sthana, Dig, Kala, Chesta, Naisargika and Drik Bala of every graha.' },
  },
  'kundali:ashtakavarga': {
    name: { or: 'ପ୍ରତି ଗ୍ରହର ବିନ୍ଦୁ', hi: 'हर ग्रह के बिंदु', en: 'The bindus of every graha' },
    inside: { or: '୭ ଗ୍ରହର ଅଲଗା ତାଲିକା, ତ୍ରିକୋଣ ଓ ଏକାଧିପତ୍ୟ ଶୋଧନ ସହ।', hi: '७ ग्रहों की अलग तालिका, त्रिकोण और एकाधिपत्य शोधन के साथ।', en: 'A table for each of the 7 grahas, with the Trikona and Ekadhipatya reductions.' },
  },
  'kundali:vimsopaka': {
    name: { or: 'ପୂରା ବିଂଶୋପକ ତାଲିକା', hi: 'पूरी विंशोपक तालिका', en: 'The full Vimsopaka table' },
    inside: { or: 'ପ୍ରତି ଗ୍ରହର ୨୦ରୁ ଅଙ୍କ, ଇଷ୍ଟ ଓ କଷ୍ଟ ଫଳ।', hi: 'हर ग्रह के २० में से अंक, इष्ट और कष्ट फल।', en: 'The score out of 20 of every graha, with Ishta and Kashta Phala.' },
  },
  'kundali:dasha': {
    name: { or: 'ପ୍ରତ୍ୟନ୍ତର ଓ ତା’ ତଳର ଦଶା', hi: 'प्रत्यंतर और उससे नीचे की दशा', en: 'Pratyantar Dasha and below' },
    inside: { or: 'ପ୍ରତ୍ୟନ୍ତର, ସୂକ୍ଷ୍ମ ଓ ପ୍ରାଣ ଦଶାର ତାରିଖ। ମହାଦଶା ଓ ଅନ୍ତର୍ଦ୍ଦଶା ମାଗଣା।', hi: 'प्रत्यंतर, सूक्ष्म और प्राण दशा की तारीखें। महादशा और अंतर्दशा मुफ़्त हैं।', en: 'The dates of Pratyantar, Sookshma and Prana Dasha. Mahadasha and Antardasha are free.' },
  },
  'kundali:gochar': {
    name: { or: 'ଜୀବନର ସବୁ ସାଢ଼େସାତୀର ତାରିଖ', hi: 'जीवन की हर साढ़ेसाती की तारीखें', en: 'Every Sade Sati of the life, with dates' },
    inside: { or: 'ଜନ୍ମରୁ ୧୦୦ ବର୍ଷ ପର୍ଯ୍ୟନ୍ତ କେବେ ଆରମ୍ଭ, କେବେ ଶେଷ।', hi: 'जन्म से १०० वर्ष तक कब शुरू, कब खत्म।', en: 'From birth to the 100th year: when each begins and ends.' },
  },
  'kundali:varsh': {
    name: { or: 'ଅନ୍ୟ ସବୁ ମାସ ଓ ବର୍ଷ', hi: 'बाकी सब महीने और वर्ष', en: 'All the other months and years' },
    inside: { or: 'ବର୍ଷର ପ୍ରତିଦିନର ତାରା, ଚନ୍ଦ୍ର ସ୍ଥାନ, ତିଥି ଓ ଦଶା। ଚାଲୁ ମାସ ମାଗଣା।', hi: 'साल के हर दिन की तारा, चंद्र स्थान, तिथि और दशा। चालू महीना मुफ़्त है।', en: 'Tara, Moon place, Tithi and Dasha of every day of the year. The running month is free.' },
  },
  'kundali:granth': {
    name: { or: 'ଫଳ ଗ୍ରନ୍ଥର ଅନ୍ୟ ଅଧ୍ୟାୟ', hi: 'फल ग्रंथ के बाकी अध्याय', en: 'The other chapters of the Phal Granth' },
    inside: { or: 'ଜୀବନର କ୍ଷେତ୍ର, ୧୨ ଭାବ, ଯୋଗ ଓ ନାଡ଼ୀ। ପରିଚୟ, ଦୋଷ ଓ ତାର ପରିହାର ମାଗଣା।', hi: 'जीवन के क्षेत्र, १२ भाव, योग और नाड़ी। परिचय, दोष और उसका परिहार मुफ़्त हैं।', en: 'Areas of life, the 12 houses, the yogas and Nadi. The introduction, doshas and their cancellation are free.' },
  },
  'kundali:avastha': {
    name: { or: 'ଗ୍ରହ ଅବସ୍ଥା', hi: 'ग्रह अवस्था', en: 'Graha Avastha' },
    inside: { or: 'ପ୍ରତି ଗ୍ରହର ବାଲ୍ୟାଦି, ଜାଗ୍ରତାଦି ଓ ଦୀପ୍ତାଦି ଅବସ୍ଥା।', hi: 'हर ग्रह की बालादि, जाग्रतादि और दीप्तादि अवस्था।', en: 'The Baladi, Jagratadi and Deeptadi state of every graha.' },
  },
  'kundali:chalit': {
    name: { or: 'ଭାବ ଚଳିତ', hi: 'भाव चलित', en: 'Bhava Chalit' },
    inside: { or: '୧୨ ଭାବର ଆରମ୍ଭ, ମଧ୍ୟ ଓ ଶେଷ, ଏବଂ କେଉଁ ଗ୍ରହ ଭାବ ବଦଳାଏ।', hi: '१२ भावों का आरंभ, मध्य और अंत, और कौन सा ग्रह भाव बदलता है।', en: 'Start, middle and end of the 12 houses, and which graha changes its house.' },
  },
  'kundali:kp': {
    name: { or: 'KP ପଦ୍ଧତି', hi: 'KP पद्धति', en: 'KP system' },
    inside: { or: 'ଗ୍ରହ ଓ ୧୨ ଭାବର ନକ୍ଷତ୍ର ସ୍ୱାମୀ ଓ ଉପ-ସ୍ୱାମୀ।', hi: 'ग्रहों और १२ भावों के नक्षत्र स्वामी और उप-स्वामी।', en: 'Star lords and sub-lords of the grahas and the 12 houses.' },
  },
  'kundali:graphs': {
    name: { or: 'ଚାର୍ଟ ଓ ଗ୍ରାଫ୍', hi: 'चार्ट और ग्राफ', en: 'Charts and graphs' },
    inside: { or: 'ବଳ, ବିନ୍ଦୁ, ବିଂଶୋପକ ଓ ବର୍ଷର ଗ୍ରାଫ୍।', hi: 'बल, बिंदु, विंशोपक और साल के ग्राफ।', en: 'Graphs of the strength, bindus, Vimsopaka and the year.' },
  },
  'milan:extras': {
    name: { or: 'ରଜ୍ଜୁ, ବେଧ ଓ ଗୋତ୍ରର ପୂରା ବିବରଣୀ', hi: 'रज्जु, वेध और गोत्र का पूरा विवरण', en: 'Rajju, Vedha and Gotra in full' },
    inside: { or: 'ଦୁହିଁଙ୍କ ରଜ୍ଜୁ ଓ ଗୋତ୍ର, ମହେନ୍ଦ୍ର ଓ ସ୍ତ୍ରୀ-ଦୀର୍ଘ।', hi: 'दोनों की रज्जु और गोत्र, महेन्द्र और स्त्री-दीर्घ।', en: "Both people's Rajju and Gotra, Mahendra and Stree Deergha." },
  },
  'milan:planets': {
    name: { or: 'ଦୁହିଁଙ୍କ ଗ୍ରହ', hi: 'दोनों के ग्रह', en: "Both people's grahas" },
    inside: { or: 'ଦୁହିଁଙ୍କ ୯ ଗ୍ରହର ରାଶି, ଅଂଶ, ନକ୍ଷତ୍ର ଓ ନବାଂଶ।', hi: 'दोनों के ९ ग्रहों की राशि, अंश, नक्षत्र और नवांश।', en: 'Sign, degree, nakshatra and Navamsha of the 9 grahas of both.' },
  },
  'milan:muhurta': {
    name: { or: 'ଅନ୍ୟ ଶୁଭ ବିବାହ ଦିନ', hi: 'बाकी शुभ विवाह दिन', en: 'The other good wedding days' },
    inside: { or: 'ଦୁହିଁଙ୍କ ପାଇଁ ଆଗାମୀ ଅନ୍ୟ ଦିନ, ସମୟ ସହ। ପ୍ରଥମ ୨ ଦିନ ମାଗଣା।', hi: 'दोनों के लिए आगे के और दिन, समय के साथ। पहले २ दिन मुफ़्त हैं।', en: 'More coming days for both, with the hours. The first 2 days are free.' },
  },
};

/** Tools that are behind the lock as a whole (Kundali tab -> lock). */
export const WHOLE_TAB_LOCK: Readonly<Record<string, ToolLockId>> = {
  avasthas: 'kundali:avastha',
  chalit: 'kundali:chalit',
  kp: 'kundali:kp',
  charts: 'kundali:graphs',
  nadi: 'kundali:granth',
  bhavas: 'kundali:granth',
  lifeDomains: 'kundali:granth',
  predictions: 'kundali:granth',
};

/** Marriage Match tools that are locked as a whole. */
export const WHOLE_MILAN_LOCK: Readonly<Record<string, ToolLockId>> = { planets: 'milan:planets' };

/** Free pages at the start of a book that is not bought yet. */
export const FREE_BOOK_PAGES = { year: 4, full: 6, maha: 6, love_2p: 2, grantha_4p: 2 } as const;

/** The 24-hour pass one ad gives. */
export const toolPassKey = (id: ToolLockId): string => `tool:${id}`;

// ── Whose book is it ──

export interface PersonKey {
  name: string;
  date: string;
  time: string;
  year?: number;
}

/** "name|YYYY-MM-DD|HH:MM", with "|YYYY" behind it for the book of one year. */
export function parsePersonKey(key: string | undefined): PersonKey | null {
  const m = /^(.*)\|(\d{4}-\d{2}-\d{2})\|(\d{2}:\d{2})(?::\d{2})?(?:\|(\d{4}))?$/.exec(key ?? '');
  return m ? { name: m[1].trim(), date: m[2], time: m[3], year: m[4] ? Number(m[4]) : undefined } : null;
}

export const isPairKey = (key: string | undefined): boolean => /\|\d{4}-\d{2}-\d{2}\|.*\|\d{4}-\d{2}-\d{2}$/.test(key ?? '');

/**
 * The same person, also after one correction: two of name, date and time are equal. Whoever bought a
 * book never pays again because a letter of the name or the birth minute was put right (owner's rule).
 */
export function samePerson(a: string, b: string): boolean {
  const x = parsePersonKey(a);
  const y = parsePersonKey(b);
  if (!x || !y) return a === b;
  const equal = Number(!!x.name && x.name === y.name) + Number(x.date === y.date) + Number(x.time === y.time);
  return equal >= 2;
}

/** The key without the year. */
export function personOnly(key: string): string {
  const p = parsePersonKey(key);
  return p ? `${p.name}|${p.date}|${p.time}` : key;
}

// ── Items that belong to one person or couple ──

export const KUNDALI_BOOK_SKUS: readonly PlanSku[] = ['pdf_three_299', 'pdf_year_life_199', 'pdf_maha_199', 'pdf_full_life', 'pdf_year_365'];
export const COUPLE_SKUS: readonly PlanSku[] = ['pdf_milan_3p', 'milan_love_cert_29', 'wedding_cards_pack_29'];
export const CERT_SKUS: readonly PlanSku[] = ['muhurta_cert_19', 'japa_cert_19', 'dhyana_cert_19'];

/**
 * May this item be sold now? A book needs its person, a match PDF its couple and a certificate its
 * page: without that the money would be taken and nothing could be given.
 */
export function planFitsKey(sku: PlanSku, key: string | undefined): boolean {
  if (KUNDALI_BOOK_SKUS.includes(sku) || sku === 'kundali_short_pdf_29') return !!parsePersonKey(key);
  if (COUPLE_SKUS.includes(sku)) return !!key && !parsePersonKey(key);
  if (CERT_SKUS.includes(sku)) return !!key;
  return true;
}
