// ============================================================================
//  DAILY RASHIFAL — Chandrabala of the 12 Rashis
//  The only input is where the Moon stands, counted from the birth Moon sign (1…12):
//  1, 3, 6, 7, 10, 11 are good, 2, 5, 9 are middling, 4, 8, 12 are weak. A Ghata Vaara or
//  Ghata Tithi of the Rashi turns a good day into a middling one. There is no score or percentage
//  (the texts give none) and the wording promises nothing.
// ============================================================================

import { GRAHA_COLOUR } from './bookTexts';

export type LangCode = 'or' | 'hi' | 'en';

export interface RashiMeta {
  index: number; // 0 = Mesha ... 11 = Meena
  key: string;
  symbol: string;
  name: Record<LangCode, string>;
  lord: Record<LangCode, string>;
  mantra: Record<LangCode, string>;
  /** Colour of the lord of the Rashi (Brihat Jataka 2.5). */
  colour: Record<LangCode, string> & { hex: string };
}

export const TWELVE_RASHIS: readonly RashiMeta[] = [
  {
    index: 0,
    key: 'Mesha',
    symbol: '♈',
    name: { or: 'ମେଷ', hi: 'मेष', en: 'Mesha (Aries)' },
    lord: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars (Mangala)' },
    mantra: { or: 'ଓଁ ଅଂ ଅଙ୍ଗାରକାୟ ନମଃ', hi: 'ॐ अं अंगारकाय नमः', en: 'Om Am Angarakaya Namah' },
    colour: GRAHA_COLOUR.mars,
  },
  {
    index: 1,
    key: 'Vrishabha',
    symbol: '♉',
    name: { or: 'ବୃଷ', hi: 'वृषभ', en: 'Vrishabha (Taurus)' },
    lord: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus (Shukra)' },
    mantra: { or: 'ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ', hi: 'ॐ शुं शुक्राय नमः', en: 'Om Shum Shukraya Namah' },
    colour: GRAHA_COLOUR.venus,
  },
  {
    index: 2,
    key: 'Mithuna',
    symbol: '♊',
    name: { or: 'ମିଥୁନ', hi: 'मिथुन', en: 'Mithuna (Gemini)' },
    lord: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury (Budha)' },
    mantra: { or: 'ଓଁ ବୁଂ ବୁଧାୟ ନମଃ', hi: 'ॐ बुं बुधाय नमः', en: 'Om Bum Budhaya Namah' },
    colour: GRAHA_COLOUR.mercury,
  },
  {
    index: 3,
    key: 'Karka',
    symbol: '♋',
    name: { or: 'କର୍କଟ', hi: 'कर्क', en: 'Karka (Cancer)' },
    lord: { or: 'ଚନ୍ଦ୍ର', hi: 'चंद्र', en: 'Moon (Chandra)' },
    mantra: { or: 'ଓଁ ସୋଂ ସୋମାୟ ନମଃ', hi: 'ॐ सों सोमाय नमः', en: 'Om Som Somaya Namah' },
    colour: GRAHA_COLOUR.moon,
  },
  {
    index: 4,
    key: 'Simha',
    symbol: '♌',
    name: { or: 'ସିଂହ', hi: 'सिंह', en: 'Simha (Leo)' },
    lord: { or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun (Surya)' },
    mantra: { or: 'ଓଁ ଘୃଣି ସୂର୍ଯ୍ୟାୟ ନମଃ', hi: 'ॐ घृणि सूर्याय नमः', en: 'Om Ghrini Suryaya Namah' },
    colour: GRAHA_COLOUR.sun,
  },
  {
    index: 5,
    key: 'Kanya',
    symbol: '♍',
    name: { or: 'କନ୍ୟା', hi: 'कन्या', en: 'Kanya (Virgo)' },
    lord: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury (Budha)' },
    mantra: { or: 'ଓଁ ନମୋ ଭଗବତେ ବାସୁଦେବାୟ', hi: 'ॐ नमो भगवते वासुदेवाय', en: 'Om Namo Bhagavate Vasudevaya' },
    colour: GRAHA_COLOUR.mercury,
  },
  {
    index: 6,
    key: 'Tula',
    symbol: '♎',
    name: { or: 'ତୁଳା', hi: 'तुला', en: 'Tula (Libra)' },
    lord: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus (Shukra)' },
    mantra: { or: 'ଓଁ ଶ୍ରୀଂ ମହାଲକ୍ଷ୍ମ୍ୟୈ ନମଃ', hi: 'ॐ श्रीं महालक्ष्म्यै नमः', en: 'Om Shreem Mahalakshmyai Namah' },
    colour: GRAHA_COLOUR.venus,
  },
  {
    index: 7,
    key: 'Vrischika',
    symbol: '♏',
    name: { or: 'ବିଛା', hi: 'वृश्चिक', en: 'Vrischika (Scorpio)' },
    lord: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars (Mangala)' },
    mantra: { or: 'ଓଁ ହଂ ହନୁମତେ ନମଃ', hi: 'ॐ हं हनुमते नमः', en: 'Om Ham Hanumate Namah' },
    colour: GRAHA_COLOUR.mars,
  },
  {
    index: 8,
    key: 'Dhanu',
    symbol: '♐',
    name: { or: 'ଧନୁ', hi: 'धनु', en: 'Dhanu (Sagittarius)' },
    lord: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter (Guru)' },
    mantra: { or: 'ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ', hi: 'ॐ बृं बृहस्पतये नमः', en: 'Om Brim Brihaspataye Namah' },
    colour: GRAHA_COLOUR.jupiter,
  },
  {
    index: 9,
    key: 'Makara',
    symbol: '♑',
    name: { or: 'ମକର', hi: 'मकर', en: 'Makara (Capricorn)' },
    lord: { or: 'ଶନି', hi: 'शनि', en: 'Saturn (Shani)' },
    mantra: { or: 'ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ', hi: 'ॐ शं शनैश्चराय नमः', en: 'Om Sham Shanaischaraya Namah' },
    colour: GRAHA_COLOUR.saturn,
  },
  {
    index: 10,
    key: 'Kumbha',
    symbol: '♒',
    name: { or: 'କୁମ୍ଭ', hi: 'कुंभ', en: 'Kumbha (Aquarius)' },
    lord: { or: 'ଶନି', hi: 'शनि', en: 'Saturn (Shani)' },
    mantra: { or: 'ଓଁ ନମଃ ଶିବାୟ', hi: 'ॐ नमः शिवाय', en: 'Om Namah Shivaya' },
    colour: GRAHA_COLOUR.saturn,
  },
  {
    index: 11,
    key: 'Meena',
    symbol: '♓',
    name: { or: 'ମୀନ', hi: 'मीन', en: 'Meena (Pisces)' },
    lord: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter (Guru)' },
    mantra: { or: 'ଓଁ ଗ୍ରାଂ ଗ୍ରୀଂ ଗ୍ରୌଂ ସଃ ଗୁରବେ ନମଃ', hi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः', en: 'Om Gram Greem Graum Sah Gurave Namah' },
    colour: GRAHA_COLOUR.jupiter,
  },
];

const USER_RASHI_KEY = 'divyajyoti_user_rashi_idx_v1';

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function loadSavedUserRashiIndex(): number {
  const s = getSafeStorage();
  if (!s) return 0;
  try {
    const raw = s.getItem(USER_RASHI_KEY);
    if (raw !== null) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 11) {
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  return 0;
}

/** True once the user has picked their own Rashi (otherwise the default Mesha is only a placeholder). */
export function hasSavedUserRashi(): boolean {
  const s = getSafeStorage();
  if (!s) return false;
  try {
    return s.getItem(USER_RASHI_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveUserRashiIndex(index: number): void {
  const s = getSafeStorage();
  if (!s) return;
  try {
    const clamped = ((Math.trunc(index) % 12) + 12) % 12;
    s.setItem(USER_RASHI_KEY, String(clamped));
  } catch {
    /* ignore */
  }
}

/** Resolve 0..11 Rashi index from localized or English Rashi key/name */
export function resolveRashiIndexFromKey(rawKey?: string | null): number {
  if (!rawKey) return 0;
  const low = rawKey.toLowerCase();
  const idx = TWELVE_RASHIS.findIndex(
    (r) =>
      low.includes(r.key.toLowerCase()) ||
      low.includes(r.name.or) ||
      low.includes(r.name.hi)
  );
  if (idx >= 0) return idx;
  if (low.includes('karkata') || low.includes('cancer')) return 3;
  if (low.includes('vrisha') || low.includes('taurus')) return 1;
  if (low.includes('vrisch') || low.includes('scorpio')) return 7;
  if (low.includes('aries')) return 0;
  if (low.includes('gemini')) return 2;
  if (low.includes('leo')) return 4;
  if (low.includes('virgo')) return 5;
  if (low.includes('libra')) return 6;
  if (low.includes('sagittarius')) return 8;
  if (low.includes('capricorn')) return 9;
  if (low.includes('aquarius')) return 10;
  if (low.includes('pisces')) return 11;
  return 0;
}

export type DailyRashiTone = 'shubha' | 'madhyama' | 'caution';

export interface DailyRashiReading {
  rashi: RashiMeta;
  transitMoonRashi: RashiMeta;
  transitHouse: number; // 1..12 from user's Rashi
  tone: DailyRashiTone;
  statusBadge: Record<LangCode, string>;
  headline: Record<LangCode, string>;
  guidance: Record<LangCode, string>;
  remedy: Record<LangCode, string>;
  /** Set when a Ghata Vaara / Tithi makes the day weaker for this Rashi. */
  ghataNote?: Record<LangCode, string>;
}

export const RASHI_TONE_LABEL: Record<DailyRashiTone, Record<LangCode, string>> = {
  shubha: { or: 'ଶୁଭ ଦିନ', hi: 'शुभ दिन', en: 'Good day' },
  madhyama: { or: 'ମଧ୍ୟମ ଦିନ', hi: 'मध्यम दिन', en: 'Average day' },
  caution: { or: 'ସାବଧାନ ରୁହନ୍ତୁ', hi: 'संभलकर रहें', en: 'Take care' },
};

/**
 * The Moon counted from the birth sign. Good and weak places and what they are linked with: Brihat Samhita, tr.
 * N. Chidambaram Iyer (1884), ch. 57 of the translation = ch. 104, stanzas 4 and 8 to 10. That book counts 2, 5
 * and 9 as weak too; "middling" is the later rule of Dharmasindhu, chapter 3 (see moonHouse.ts). Its words of
 * illness, prison, fear and injury are left out. `remedy` = stanza 48: worship, mantras, sacred texts, gifts,
 * restraint and good company. "The book" on screen is named below the reading (`rashi-how`).
 */
const HOUSE_PROFILES: Record<
  number,
  {
    tone: DailyRashiTone;
    headline: Record<LangCode, string>;
    guidance: Record<LangCode, string>;
    remedy: Record<LangCode, string>;
  }
> = {
  1: {
    tone: 'shubha',
    headline: { or: 'ଭଲ ଦିନ, ନୂଆ କାମ ପାଇଁ ଅନୁକୂଳ', hi: 'अच्छा दिन, नए काम के लिए अनुकूल', en: 'A good day, favourable for new work' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ନିଜ ରାଶିରେ ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ ଭଲ ଭୋଜନ, ଆରାମ ଓ ବସ୍ତ୍ର ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी अपनी राशि में हैं। यह शुभ माना जाता है — ग्रंथ इसे अच्छे भोजन, आराम और वस्त्र से जोड़ता है।',
      en: 'The Moon is in your own sign. This is considered good — the book links it with good food, rest and clothes.',
    },
    remedy: { or: 'ସକାଳେ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ପଣ କରନ୍ତୁ।', hi: 'सुबह सूर्य को जल अर्पित करें।', en: 'Offer water to the Sun in the morning.' },
  },
  2: {
    tone: 'madhyama',
    headline: { or: 'ଖର୍ଚ୍ଚ ଓ କଥାବାର୍ତ୍ତାରେ ଧ୍ୟାନ ଦିଅନ୍ତୁ', hi: 'खर्च और बातचीत पर ध्यान दें', en: 'Mind your spending and your words' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଦ୍ୱିତୀୟ ସ୍ଥାନରେ (ଧନ ଓ ବାଣୀ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଧନ ଓ ମାନ ସମ୍ଭାଳିବାକୁ କହେ। ହିସାବ ଦେଖି ଖର୍ଚ୍ଚ କରନ୍ତୁ, ମିଠା କଥା କୁହନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से दूसरे स्थान (धन व वाणी) में हैं। यह मध्यम माना जाता है — ग्रंथ धन और मान संभालने को कहता है। हिसाब देखकर खर्च करें और मीठा बोलें।',
      en: 'The Moon is in the 2nd place (money and speech) from your sign. This is considered middling — the book tells us to guard money and respect. Check your accounts and speak gently.',
    },
    remedy: { or: 'ଭଲ ଲୋକଙ୍କ ସଙ୍ଗ କରନ୍ତୁ।', hi: 'भले लोगों का साथ रखें।', en: 'Keep the company of good people.' },
  },
  3: {
    tone: 'shubha',
    headline: { or: 'କାମ ଆଗେଇବା ପାଇଁ ଭଲ ଦିନ', hi: 'काम आगे बढ़ाने के लिए अच्छा दिन', en: 'A good day to move work forward' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ତୃତୀୟ ସ୍ଥାନରେ (ପରାକ୍ରମ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ ବସ୍ତ୍ର ଓ ଧନ ଲାଭ ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी राशि से तीसरे स्थान (पराक्रम) में हैं। यह शुभ माना जाता है — ग्रंथ इसे वस्त्र और धन के लाभ से जोड़ता है।',
      en: 'The Moon is in the 3rd place (courage) from your sign. This is considered good — the book links it with gain of clothes and money.',
    },
    remedy: { or: 'ବଡ଼ଙ୍କ ଆଶୀର୍ବାଦ ନିଅନ୍ତୁ।', hi: 'बड़ों का आशीर्वाद लें।', en: 'Take the blessing of your elders.' },
  },
  4: {
    tone: 'caution',
    headline: { or: 'ମନ ଶାନ୍ତ ରଖନ୍ତୁ, ତରବର କରନ୍ତୁ ନାହିଁ', hi: 'मन शांत रखें, जल्दबाज़ी न करें', en: 'Stay calm, do not rush' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଚତୁର୍ଥ ସ୍ଥାନରେ (ଘର ଓ ସୁଖ) ଅଛନ୍ତି। ଏହା ଦୁର୍ବଳ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏଥିରେ ଭରସାର ଅଭାବ କହେ। ବଡ଼ ନିଷ୍ପତ୍ତି ପରେ ନିଅନ୍ତୁ, ଯୁକ୍ତିତର୍କରୁ ଦୂରେଇ ରୁହନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से चौथे स्थान (घर व सुख) में हैं। यह कमज़ोर माना जाता है — ग्रंथ इसमें भरोसे की कमी बताता है। बड़ा फैसला बाद में लें, बहस से बचें।',
      en: 'The Moon is in the 4th place (home and comfort) from your sign. This is considered weak — the book speaks of a lack of trust. Leave big decisions for later and avoid arguments.',
    },
    remedy: { or: '୧୦୮ ଥର “ଓଁ ନମଃ ଶିବାୟ” ଜପ କରନ୍ତୁ।', hi: '१०८ बार “ॐ नमः शिवाय” जपें।', en: 'Chant “Om Namah Shivaya” 108 times.' },
  },
  5: {
    tone: 'madhyama',
    headline: { or: 'ଧୀରେ ଚାଲନ୍ତୁ, ମନ ସ୍ଥିର ରଖନ୍ତୁ', hi: 'धीरे चलें, मन स्थिर रखें', en: 'Go slowly and keep the mind steady' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ପଞ୍ଚମ ସ୍ଥାନରେ (ବିଦ୍ୟା ଓ ସନ୍ତାନ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ବାଟରେ ବାଧା କହେ। ଯାତ୍ରା ପାଇଁ ହାତରେ ସମୟ ରଖନ୍ତୁ; ମନ ସ୍ଥିର ନଥିଲେ ନିଷ୍ପତ୍ତି ପରେ ନିଅନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से पाँचवें स्थान (विद्या व संतान) में हैं। यह मध्यम माना जाता है — ग्रंथ रास्ते में रुकावट बताता है। यात्रा के लिए समय हाथ में रखें; मन स्थिर न हो तो फैसला बाद में लें।',
      en: 'The Moon is in the 5th place (learning and children) from your sign. This is considered middling — the book speaks of delays on the road. Leave extra time for a journey; decide later if your mind is restless.',
    },
    remedy: { or: 'ଇଷ୍ଟ ଦେବତାଙ୍କୁ ସ୍ମରଣ କରି କାମ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'इष्ट देव का स्मरण करके काम शुरू करें।', en: 'Remember your chosen deity before starting work.' },
  },
  6: {
    tone: 'shubha',
    headline: { or: 'କଷ୍ଟକର କାମ ସାରିବା ପାଇଁ ଭଲ ଦିନ', hi: 'कठिन काम निपटाने के लिए अच्छा दिन', en: 'A good day to finish hard tasks' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଷଷ୍ଠ ସ୍ଥାନରେ (ବାଧା ଓ ପ୍ରତିଯୋଗିତା) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ ଧନ, ସୁଖ ଓ ପ୍ରତିଦ୍ୱନ୍ଦ୍ୱୀଙ୍କ ଉପରେ ଜୟ ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी राशि से छठे स्थान (बाधा व प्रतियोगिता) में हैं। यह शुभ माना जाता है — ग्रंथ इसे धन, सुख और प्रतिद्वंद्वी पर जीत से जोड़ता है।',
      en: 'The Moon is in the 6th place (obstacles and competition) from your sign. This is considered good — the book links it with money, comfort and winning over rivals.',
    },
    remedy: { or: 'କୌଣସି ଅଭାବୀ ଲୋକଙ୍କୁ ସାହାଯ୍ୟ କରନ୍ତୁ।', hi: 'किसी ज़रूरतमंद की मदद करें।', en: 'Help someone in need.' },
  },
  7: {
    tone: 'shubha',
    headline: { or: 'ମିଶିକି କାମ କରିବା ପାଇଁ ଭଲ ଦିନ', hi: 'साथ मिलकर काम करने का अच्छा दिन', en: 'A good day to work together' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ସପ୍ତମ ସ୍ଥାନରେ (ଦାମ୍ପତ୍ୟ ଓ ଭାଗୀଦାରୀ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ ମାନ, ଗାଡ଼ି, ଭଲ ଭୋଜନ ଓ ଧନ ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी राशि से सातवें स्थान (दांपत्य व साझेदारी) में हैं। यह शुभ माना जाता है — ग्रंथ इसे मान, वाहन, अच्छे भोजन और धन से जोड़ता है।',
      en: 'The Moon is in the 7th place (marriage and partnership) from your sign. This is considered good — the book links it with respect, a vehicle, good food and money.',
    },
    remedy: { or: 'ଭଲ ଲୋକଙ୍କ ସହ ସମୟ ବିତାନ୍ତୁ।', hi: 'भले लोगों के साथ समय बिताएँ।', en: 'Spend time with good people.' },
  },
  8: {
    tone: 'caution',
    headline: { or: 'ଧୈର୍ଯ୍ୟ ରଖନ୍ତୁ, ଝୁକି ଥିବା କାମ ଟାଳନ୍ତୁ', hi: 'धैर्य रखें, जोखिम वाले काम टालें', en: 'Be patient, put off risky work' },
    guidance: {
      or: 'ଅଷ୍ଟମ ଚନ୍ଦ୍ର: ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଅଷ୍ଟମ ସ୍ଥାନରେ ଅଛନ୍ତି। ଏହା ଦୁର୍ବଳ ଧରାଯାଏ — ବଡ଼ ବିନିଯୋଗ, ଝଗଡ଼ା ଓ ତରବରରୁ ଦୂରେଇ ରୁହନ୍ତୁ, ଗାଡ଼ି ସାବଧାନରେ ଚଳାନ୍ତୁ।',
      hi: 'अष्टम चंद्र: चंद्रमा आपकी राशि से आठवें स्थान में हैं। यह कमज़ोर माना जाता है — बड़े निवेश, झगड़े और जल्दबाज़ी से बचें, वाहन संभलकर चलाएँ।',
      en: 'Ashtama Chandra: the Moon is in the 8th place from your sign. This is considered weak — avoid big investments, quarrels and haste, and drive carefully.',
    },
    remedy: { or: '“ଓଁ ନମଃ ଶିବାୟ” ବା ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ।', hi: '“ॐ नमः शिवाय” या महामृत्युंजय मंत्र जपें।', en: 'Chant “Om Namah Shivaya” or the Mahamrityunjaya mantra.' },
  },
  9: {
    tone: 'madhyama',
    headline: { or: 'ଥକ୍କା ଲାଗିଲେ ବିଶ୍ରାମ, ମନ ପୂଜାରେ', hi: 'थकान में आराम, मन पूजा में', en: 'Rest when tired, keep the mind on worship' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ନବମ ସ୍ଥାନରେ (ଭାଗ୍ୟ ଓ ଧର୍ମ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଥକ୍କା ଓ ମନର ଅଶାନ୍ତି କହେ। କାମର ବୋଝ କମ୍ ରଖନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से नौवें स्थान (भाग्य व धर्म) में हैं। यह मध्यम माना जाता है — ग्रंथ थकान और मन की बेचैनी बताता है। काम का बोझ हल्का रखें।',
      en: 'The Moon is in the 9th place (fortune and dharma) from your sign. This is considered middling — the book speaks of tiredness and an uneasy mind. Keep the load of work light.',
    },
    remedy: { or: 'ଗୀତାର ଗୋଟିଏ ଶ୍ଳୋକ ପଢ଼ନ୍ତୁ।', hi: 'गीता का एक श्लोक पढ़ें।', en: 'Read one verse of the Gita.' },
  },
  10: {
    tone: 'shubha',
    headline: { or: 'କାମଦାମ ପାଇଁ ଭଲ ଦିନ', hi: 'काम-काज के लिए अच्छा दिन', en: 'A good day for work' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଦଶମ ସ୍ଥାନରେ (କର୍ମ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ କାମରେ ସଫଳତା ଓ କଥା ମନାଯିବା ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी राशि से दसवें स्थान (कर्म) में हैं। यह शुभ माना जाता है — ग्रंथ इसे काम में सफलता और बात माने जाने से जोड़ता है।',
      en: 'The Moon is in the 10th place (work) from your sign. This is considered good — the book links it with success in work and being listened to.',
    },
    remedy: { or: 'ଇଷ୍ଟଦେବଙ୍କୁ ପ୍ରଣାମ କରି ମୁଖ୍ୟ କାମ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'इष्ट देव को प्रणाम करके मुख्य काम शुरू करें।', en: 'Bow to your chosen deity and start your main task.' },
  },
  11: {
    tone: 'shubha',
    headline: { or: 'ମିତ୍ର ଓ ଲାଭ ପାଇଁ ଅନୁକୂଳ ଦିନ', hi: 'मित्रों और लाभ के लिए अनुकूल दिन', en: 'Favourable for friends and gains' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଏକାଦଶ ସ୍ଥାନରେ (ଲାଭ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଗ୍ରନ୍ଥ ଏହାକୁ ଉନ୍ନତି, ନୂଆ ମିତ୍ର ଓ ଧନ ଲାଭ ସହ ଯୋଡ଼େ।',
      hi: 'चंद्रमा आपकी राशि से ग्यारहवें स्थान (लाभ) में हैं। यह शुभ माना जाता है — ग्रंथ इसे उन्नति, नए मित्र और धन लाभ से जोड़ता है।',
      en: 'The Moon is in the 11th place (gains) from your sign. This is considered good — the book links it with growth, new friends and gain of money.',
    },
    remedy: { or: 'ଛୋଟ ଦାନଟିଏ କରନ୍ତୁ।', hi: 'छोटा-सा दान करें।', en: 'Give a small charity.' },
  },
  12: {
    tone: 'caution',
    headline: { or: 'ଖର୍ଚ୍ଚ ଦେଖି କରନ୍ତୁ, ବିଶ୍ରାମ ନିଅନ୍ତୁ', hi: 'खर्च देखकर करें, आराम करें', en: 'Spend with care and rest well' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଦ୍ୱାଦଶ ସ୍ଥାନରେ (ବ୍ୟୟ) ଅଛନ୍ତି। ଏହା ଦୁର୍ବଳ ଧରାଯାଏ — ଋଣ ଓ ଅଯଥା ଖର୍ଚ୍ଚରୁ ଦୂରେଇ ରୁହନ୍ତୁ, ଭଲ ନିଦ ଶୁଅନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से बारहवें स्थान (व्यय) में हैं। यह कमज़ोर माना जाता है — उधार और फ़ालतू खर्च से बचें, अच्छी नींद लें।',
      en: 'The Moon is in the 12th place (expenses) from your sign. This is considered weak — avoid loans and needless spending, and sleep well.',
    },
    remedy: { or: 'ସଂଯମ ରଖନ୍ତୁ, ଶୋଇବା ପୂର୍ବରୁ ଟିକେ ଧ୍ୟାନ କରନ୍ତୁ।', hi: 'संयम रखें, सोने से पहले थोड़ा ध्यान करें।', en: 'Practise restraint and meditate a little before sleep.' },
  },
};

const GHATA_NOTE: Record<LangCode, string> = {
  or: 'ଏହି ଦିନ ଆପଣଙ୍କ ରାଶିର ଘାତ ବାର ବା ଘାତ ତିଥି, ତେଣୁ ବଡ଼ ନୂଆ କାମ ଟାଳନ୍ତୁ।',
  hi: 'यह दिन आपकी राशि का घात वार या घात तिथि है, इसलिए बड़े नए काम टालें।',
  en: 'This is a Ghata Vaara or Ghata Tithi of your sign, so put off big new work.',
};

export interface DailyRashiAstroContext {
  isGhataVara?: boolean;
  isGhataTithi?: boolean;
}

export function computeDailyRashiReading(
  userRashiIndex: number,
  chandraRashiIndex: number,
  context?: DailyRashiAstroContext
): DailyRashiReading {
  const safeUser = ((Math.trunc(userRashiIndex) % 12) + 12) % 12;
  const safeMoon = ((Math.trunc(chandraRashiIndex) % 12) + 12) % 12;
  const transitHouse = ((safeMoon - safeUser + 12) % 12) + 1;
  const profile = HOUSE_PROFILES[transitHouse];
  const rashi = TWELVE_RASHIS[safeUser];
  const transitMoonRashi = TWELVE_RASHIS[safeMoon];
  const isGhata = Boolean(context?.isGhataVara || context?.isGhataTithi);
  const tone: DailyRashiTone = isGhata && profile.tone === 'shubha' ? 'madhyama' : profile.tone;

  return {
    rashi,
    transitMoonRashi,
    transitHouse,
    tone,
    statusBadge: RASHI_TONE_LABEL[tone],
    headline: profile.headline,
    guidance: profile.guidance,
    remedy: profile.remedy,
    ghataNote: isGhata ? GHATA_NOTE : undefined,
  };
}
