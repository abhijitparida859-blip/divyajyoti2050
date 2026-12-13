// ============================================================================
//  DAILY RASHIFAL — Chandrabala of the 12 Rashis
//  The only input is where the Moon stands, counted from the birth Moon sign (1…12):
//  1, 3, 6, 7, 10, 11 are good, 2, 5, 9 are middling, 4, 8, 12 are weak. A Ghata Vaara or
//  Ghata Tithi of the Rashi turns a good day into a middling one. There is no score or percentage
//  (the texts give none) and the wording promises nothing.
// ============================================================================

export type LangCode = 'or' | 'hi' | 'en';

export interface RashiMeta {
  index: number; // 0 = Mesha ... 11 = Meena
  key: string;
  symbol: string;
  name: Record<LangCode, string>;
  lord: Record<LangCode, string>;
  mantra: Record<LangCode, string>;
  /** Colour linked with the lord of the Rashi. */
  luckyColor: Record<LangCode, string>;
  colorHex: string;
}

export const TWELVE_RASHIS: readonly RashiMeta[] = [
  {
    index: 0,
    key: 'Mesha',
    symbol: '♈',
    name: { or: 'ମେଷ', hi: 'मेष', en: 'Mesha (Aries)' },
    lord: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars (Mangala)' },
    mantra: { or: 'ଓଁ ଅଂ ଅଙ୍ଗାରକାୟ ନମଃ', hi: 'ॐ अं अंगारकाय नमः', en: 'Om Ang Angarakaya Namah' },
    luckyColor: { or: 'ସିନ୍ଦୂର ଲାଲ୍', hi: 'सिंदूरी लाल', en: 'Vermilion Red' },
    colorHex: '#f43f5e',
  },
  {
    index: 1,
    key: 'Vrishabha',
    symbol: '♉',
    name: { or: 'ବୃଷ', hi: 'वृषभ', en: 'Vrishabha (Taurus)' },
    lord: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus (Shukra)' },
    mantra: { or: 'ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ', hi: 'ॐ शुं शुक्राय नमः', en: 'Om Shum Shukraya Namah' },
    luckyColor: { or: 'ଶ୍ୱେତ ରୂପା', hi: 'श्वेत रजत', en: 'Pearl White' },
    colorHex: '#e2e8f0',
  },
  {
    index: 2,
    key: 'Mithuna',
    symbol: '♊',
    name: { or: 'ମିଥୁନ', hi: 'मिथुन', en: 'Mithuna (Gemini)' },
    lord: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury (Budha)' },
    mantra: { or: 'ଓଁ ବୁଂ ବୁଧାୟ ନମଃ', hi: 'ॐ बुं बुधाय नमः', en: 'Om Bum Budhaya Namah' },
    luckyColor: { or: 'ମରକତ ସବୁଜ', hi: 'मरकत हरा', en: 'Emerald Green' },
    colorHex: '#10b981',
  },
  {
    index: 3,
    key: 'Karka',
    symbol: '♋',
    name: { or: 'କର୍କଟ', hi: 'कर्क', en: 'Karka (Cancer)' },
    lord: { or: 'ଚନ୍ଦ୍ର', hi: 'चंद्र', en: 'Moon (Chandra)' },
    mantra: { or: 'ଓଁ ସୋଂ ସୋମାୟ ନମଃ', hi: 'ॐ सों सोमाय नमः', en: 'Om Som Somaya Namah' },
    luckyColor: { or: 'ଚନ୍ଦ୍ର ଶ୍ୱେତ', hi: 'चंद्र श्वेत', en: 'Moonlight Silver' },
    colorHex: '#38bdf8',
  },
  {
    index: 4,
    key: 'Simha',
    symbol: '♌',
    name: { or: 'ସିଂହ', hi: 'सिंह', en: 'Simha (Leo)' },
    lord: { or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun (Surya)' },
    mantra: { or: 'ଓଁ ଘୃଣି ସୂର୍ଯ୍ୟାୟ ନମଃ', hi: 'ॐ घृणि सूर्याय नमः', en: 'Om Ghrini Suryaya Namah' },
    luckyColor: { or: 'ସୁନେଲି ଗେରୁଆ', hi: 'स्वर्ण केसरिया', en: 'Royal Saffron Gold' },
    colorHex: '#f59e0b',
  },
  {
    index: 5,
    key: 'Kanya',
    symbol: '♍',
    name: { or: 'କନ୍ୟା', hi: 'कन्या', en: 'Kanya (Virgo)' },
    lord: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury (Budha)' },
    mantra: { or: 'ଓଁ ନମୋ ଭଗବତେ ବାସୁଦେବାୟ', hi: 'ॐ नमो भगवते वासुदेवाय', en: 'Om Namo Bhagavate Vasudevaya' },
    luckyColor: { or: 'ତୁଳସୀ ସବୁଜ', hi: 'तुलसी हरा', en: 'Tulsi Green' },
    colorHex: '#34d399',
  },
  {
    index: 6,
    key: 'Tula',
    symbol: '♎',
    name: { or: 'ତୁଳା', hi: 'तुला', en: 'Tula (Libra)' },
    lord: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus (Shukra)' },
    mantra: { or: 'ଓଁ ଶ୍ରୀଂ ମହାଲକ୍ଷ୍ମ୍ୟୈ ନମଃ', hi: 'ॐ श्रीं महालक्ष्म्यै नमः', en: 'Om Shreem Mahalakshmyai Namah' },
    luckyColor: { or: 'ଆକାଶୀ ନୀଳ', hi: 'आसमानी नीला', en: 'Sky Cyan' },
    colorHex: '#22d3ee',
  },
  {
    index: 7,
    key: 'Vrischika',
    symbol: '♏',
    name: { or: 'ବିଛା', hi: 'वृश्चिक', en: 'Vrischika (Scorpio)' },
    lord: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars (Mangala)' },
    mantra: { or: 'ଓଁ ହଂ ହନୁମତେ ନମଃ', hi: 'ॐ हं हनुमते नमः', en: 'Om Ham Hanumate Namah' },
    luckyColor: { or: 'କୁଙ୍କୁମ ନାଲି', hi: 'कुमकुम लाल', en: 'Kumkum Crimson' },
    colorHex: '#fb7185',
  },
  {
    index: 8,
    key: 'Dhanu',
    symbol: '♐',
    name: { or: 'ଧନୁ', hi: 'धनु', en: 'Dhanu (Sagittarius)' },
    lord: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter (Guru)' },
    mantra: { or: 'ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ', hi: 'ॐ बृं बृहस्पतये नमः', en: 'Om Brim Brihaspataye Namah' },
    luckyColor: { or: 'ପୀତ ହଳଦିଆ', hi: 'पीतांबर पीला', en: 'Pitambara Yellow' },
    colorHex: '#facc15',
  },
  {
    index: 9,
    key: 'Makara',
    symbol: '♑',
    name: { or: 'ମକର', hi: 'मकर', en: 'Makara (Capricorn)' },
    lord: { or: 'ଶନି', hi: 'शनि', en: 'Saturn (Shani)' },
    mantra: { or: 'ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ', hi: 'ॐ शं शनैश्चराय नमः', en: 'Om Sham Shanaischaraya Namah' },
    luckyColor: { or: 'ନୀଳମଣି ନୀଳ', hi: 'नीलमणि नीला', en: 'Sapphire Indigo' },
    colorHex: '#818cf8',
  },
  {
    index: 10,
    key: 'Kumbha',
    symbol: '♒',
    name: { or: 'କୁମ୍ଭ', hi: 'कुंभ', en: 'Kumbha (Aquarius)' },
    lord: { or: 'ଶନି', hi: 'शनि', en: 'Saturn (Shani)' },
    mantra: { or: 'ଓଁ ନମଃ ଶିବାୟ', hi: 'ॐ नमः शिवाय', en: 'Om Namah Shivaya' },
    luckyColor: { or: 'ରାଜକୀୟ ବାଇଗଣୀ', hi: 'राजकीय बैंगनी', en: 'Royal Violet' },
    colorHex: '#a78bfa',
  },
  {
    index: 11,
    key: 'Meena',
    symbol: '♓',
    name: { or: 'ମୀନ', hi: 'मीन', en: 'Meena (Pisces)' },
    lord: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter (Guru)' },
    mantra: { or: 'ଓଁ ଗ୍ରାଂ ଗ୍ରୀଂ ଗ୍ରୌଂ ସଃ ଗୁରବେ ନମଃ', hi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः', en: 'Om Gram Greem Graum Sah Gurave Namah' },
    luckyColor: { or: 'ଚନ୍ଦନ ସୁନେଲି', hi: 'चंदन सुनहरा', en: 'Sandalwood Gold' },
    colorHex: '#fde047',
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
    headline: { or: 'ମନ ପ୍ରସନ୍ନ, ନୂଆ କାମ ପାଇଁ ଅନୁକୂଳ', hi: 'मन प्रसन्न, नए काम के लिए अनुकूल', en: 'A cheerful day, favourable for new work' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ନିଜ ରାଶିରେ ଅଛନ୍ତି। ପରମ୍ପରାରେ ଏହା ଶୁଭ — ଦେଖାସାକ୍ଷାତ, ନୂଆ ଆରମ୍ଭ ଓ ପରିବାର ସହ ସମୟ ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी अपनी राशि में हैं। परंपरा में यह शुभ माना जाता है — मुलाकात, नई शुरुआत और परिवार के साथ समय के लिए अच्छा।',
      en: 'The Moon is in your own sign. Tradition calls this good — suited to meetings, fresh starts and time with family.',
    },
    remedy: { or: 'ସକାଳେ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ପଣ କରନ୍ତୁ।', hi: 'सुबह सूर्य को जल अर्पित करें।', en: 'Offer water to the Sun in the morning.' },
  },
  2: {
    tone: 'madhyama',
    headline: { or: 'ଖର୍ଚ୍ଚ ଓ କଥାବାର୍ତ୍ତାରେ ଧ୍ୟାନ ଦିଅନ୍ତୁ', hi: 'खर्च और बातचीत पर ध्यान दें', en: 'Mind your spending and your words' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଦ୍ୱିତୀୟ ସ୍ଥାନରେ (ଧନ ଓ ବାଣୀ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ହିସାବ ଦେଖି ଖର୍ଚ୍ଚ କରନ୍ତୁ, ମିଠା କଥା କୁହନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से दूसरे स्थान (धन व वाणी) में हैं। यह मध्यम माना जाता है — हिसाब देखकर खर्च करें और मीठा बोलें।',
      en: 'The Moon is in the 2nd place (money and speech) from your sign. This is considered middling — check your accounts and speak gently.',
    },
    remedy: { or: 'ଘରୁ ବାହାରିବା ପୂର୍ବରୁ ଦହି ବା ଗୁଡ଼ ଖାଆନ୍ତୁ।', hi: 'घर से निकलने से पहले दही या गुड़ लें।', en: 'Take some curd or jaggery before leaving home.' },
  },
  3: {
    tone: 'shubha',
    headline: { or: 'ସାହସ ଓ ପରିଶ୍ରମ ପାଇଁ ଭଲ ଦିନ', hi: 'साहस और मेहनत के लिए अच्छा दिन', en: 'A good day for courage and effort' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ତୃତୀୟ ସ୍ଥାନରେ (ପରାକ୍ରମ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଅଟକିଥିବା କାମ ଓ ଛୋଟ ଯାତ୍ରା ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी राशि से तीसरे स्थान (पराक्रम) में हैं। यह शुभ माना जाता है — रुके काम आगे बढ़ाने और छोटी यात्रा के लिए अच्छा।',
      en: 'The Moon is in the 3rd place (courage) from your sign. This is considered good — suited to pending work and short trips.',
    },
    remedy: { or: 'ଯେଉଁ କାମ ଅଟକିଛି, ସେଇଥିରୁ ଦିନ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'जो काम अटका है, दिन की शुरुआत उसी से करें।', en: 'Begin the day with the task that is stuck.' },
  },
  4: {
    tone: 'caution',
    headline: { or: 'ମନ ଶାନ୍ତ ରଖନ୍ତୁ, ତରବର କରନ୍ତୁ ନାହିଁ', hi: 'मन शांत रखें, जल्दबाज़ी न करें', en: 'Stay calm, do not rush' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଚତୁର୍ଥ ସ୍ଥାନରେ (ଘର ଓ ସୁଖ) ଅଛନ୍ତି। ଏହା ଦୁର୍ବଳ ଧରାଯାଏ — ପରିବାରକୁ ସମୟ ଦିଅନ୍ତୁ, ଯୁକ୍ତିତର୍କ ଓ ବଡ଼ ନିଷ୍ପତ୍ତିରୁ ଦୂରେଇ ରୁହନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से चौथे स्थान (घर व सुख) में हैं। यह कमज़ोर माना जाता है — परिवार को समय दें, बहस और बड़े फैसलों से बचें।',
      en: 'The Moon is in the 4th place (home and comfort) from your sign. This is considered weak — give time to family, avoid arguments and big decisions.',
    },
    remedy: { or: '୧୦୮ ଥର “ଓଁ ନମଃ ଶିବାୟ” ଜପ କରନ୍ତୁ।', hi: '१०८ बार “ॐ नमः शिवाय” जपें।', en: 'Chant “Om Namah Shivaya” 108 times.' },
  },
  5: {
    tone: 'madhyama',
    headline: { or: 'ପାଠପଢ଼ା ଓ ଚିନ୍ତାଭାବନାର ଦିନ', hi: 'पढ़ाई और सोच-विचार का दिन', en: 'A day for study and thinking' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ପଞ୍ଚମ ସ୍ଥାନରେ (ବିଦ୍ୟା ଓ ସନ୍ତାନ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ପଢ଼ା ଓ ଯୋଜନା ପାଇଁ ଠିକ୍; ମନ ସ୍ଥିର ନଥିଲେ ନିଷ୍ପତ୍ତି ପରେ ନିଅନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से पाँचवें स्थान (विद्या व संतान) में हैं। यह मध्यम माना जाता है — पढ़ाई और योजना बनाने के लिए ठीक; मन स्थिर न हो तो फैसला बाद में लें।',
      en: 'The Moon is in the 5th place (learning and children) from your sign. This is considered middling — fine for study and planning; decide later if your mind is restless.',
    },
    remedy: { or: 'ଇଷ୍ଟ ଦେବତାଙ୍କୁ ସ୍ମରଣ କରି କାମ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'इष्ट देव का स्मरण करके काम शुरू करें।', en: 'Remember your chosen deity before starting work.' },
  },
  6: {
    tone: 'shubha',
    headline: { or: 'କଷ୍ଟକର କାମ ସାରିବା ପାଇଁ ଭଲ ଦିନ', hi: 'कठिन काम निपटाने के लिए अच्छा दिन', en: 'A good day to finish hard tasks' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଷଷ୍ଠ ସ୍ଥାନରେ (ବାଧା ଓ ପ୍ରତିଯୋଗିତା) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ବାକି କାମ, ଚାକିରି ଓ ପ୍ରତିଯୋଗିତା ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी राशि से छठे स्थान (बाधा व प्रतियोगिता) में हैं। यह शुभ माना जाता है — अधूरे काम, नौकरी और प्रतियोगिता के लिए अच्छा।',
      en: 'The Moon is in the 6th place (obstacles and competition) from your sign. This is considered good — suited to pending work, service and contests.',
    },
    remedy: { or: 'କୌଣସି ଅଭାବୀ ଲୋକଙ୍କୁ ସାହାଯ୍ୟ କରନ୍ତୁ।', hi: 'किसी ज़रूरतमंद की मदद करें।', en: 'Help someone in need.' },
  },
  7: {
    tone: 'shubha',
    headline: { or: 'ମିଶିକି କାମ କରିବା ପାଇଁ ଭଲ ଦିନ', hi: 'साथ मिलकर काम करने का अच्छा दिन', en: 'A good day to work together' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ସପ୍ତମ ସ୍ଥାନରେ (ଦାମ୍ପତ୍ୟ ଓ ଭାଗୀଦାରି) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଜୀବନସାଥୀ, ଭାଗୀଦାର ଓ ସମ୍ବନ୍ଧ କଥାବାର୍ତ୍ତା ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी राशि से सातवें स्थान (दांपत्य व साझेदारी) में हैं। यह शुभ माना जाता है — जीवनसाथी, साझेदार और रिश्ते की बातचीत के लिए अच्छा।',
      en: 'The Moon is in the 7th place (marriage and partnership) from your sign. This is considered good — suited to your spouse, partners and marriage talks.',
    },
    remedy: { or: 'ଜରୁରୀ କଥା ନିଜ ଲୋକଙ୍କ ସହ ମିଶି ଠିକ୍ କରନ୍ତୁ।', hi: 'ज़रूरी बात अपनों के साथ मिलकर तय करें।', en: 'Settle important matters together with your own people.' },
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
    headline: { or: 'ପୂଜାପାଠ ଓ ବଡ଼ଙ୍କ ପରାମର୍ଶର ଦିନ', hi: 'पूजा-पाठ और बड़ों की सलाह का दिन', en: 'A day for worship and advice from elders' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ନବମ ସ୍ଥାନରେ (ଭାଗ୍ୟ ଓ ଧର୍ମ) ଅଛନ୍ତି। ଏହା ମଧ୍ୟମ ଧରାଯାଏ — ପୂଜା, ତୀର୍ଥ ଓ ଶିଖିବା ପାଇଁ ଠିକ୍; ଥକ୍କା ଲାଗିଲେ ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      hi: 'चंद्रमा आपकी राशि से नौवें स्थान (भाग्य व धर्म) में हैं। यह मध्यम माना जाता है — पूजा, तीर्थ और सीखने के लिए ठीक; थकान हो तो आराम करें।',
      en: 'The Moon is in the 9th place (fortune and dharma) from your sign. This is considered middling — fine for worship, pilgrimage and learning; rest when tired.',
    },
    remedy: { or: 'ଗୀତାର ଗୋଟିଏ ଶ୍ଳୋକ ପଢ଼ନ୍ତୁ।', hi: 'गीता का एक श्लोक पढ़ें।', en: 'Read one verse of the Gita.' },
  },
  10: {
    tone: 'shubha',
    headline: { or: 'କାମଦାମ ପାଇଁ ଭଲ ଦିନ', hi: 'काम-काज के लिए अच्छा दिन', en: 'A good day for work' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଦଶମ ସ୍ଥାନରେ (କର୍ମ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ଚାକିରି, ବ୍ୟବସାୟ ଓ ଦାୟିତ୍ୱର କାମ ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी राशि से दसवें स्थान (कर्म) में हैं। यह शुभ माना जाता है — नौकरी, व्यापार और ज़िम्मेदारी के काम के लिए अच्छा।',
      en: 'The Moon is in the 10th place (work) from your sign. This is considered good — suited to your job, business and responsibilities.',
    },
    remedy: { or: 'ଶୁଭ ହୋରାରେ ମୁଖ୍ୟ କାମ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'शुभ होरा में मुख्य काम शुरू करें।', en: 'Start your main task in a good Hora.' },
  },
  11: {
    tone: 'shubha',
    headline: { or: 'ମିତ୍ର ଓ ଲାଭ ପାଇଁ ଅନୁକୂଳ ଦିନ', hi: 'मित्रों और लाभ के लिए अनुकूल दिन', en: 'Favourable for friends and gains' },
    guidance: {
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଏକାଦଶ ସ୍ଥାନରେ (ଲାଭ) ଅଛନ୍ତି। ଏହା ଶୁଭ ଧରାଯାଏ — ବନ୍ଧୁ ମିଳନ, କାରବାର ଓ ନୂଆ ସମ୍ପର୍କ ପାଇଁ ଭଲ।',
      hi: 'चंद्रमा आपकी राशि से ग्यारहवें स्थान (लाभ) में हैं। यह शुभ माना जाता है — मित्रों से मिलने, लेन-देन और नई पहचान बनाने के लिए अच्छा।',
      en: 'The Moon is in the 11th place (gains) from your sign. This is considered good — suited to friends, dealings and new contacts.',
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
    remedy: { or: 'ଶୋଇବା ପୂର୍ବରୁ ୫ ମିନିଟ୍ ଧ୍ୟାନ କରନ୍ତୁ।', hi: 'सोने से पहले ५ मिनट ध्यान करें।', en: 'Meditate for 5 minutes before sleep.' },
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
