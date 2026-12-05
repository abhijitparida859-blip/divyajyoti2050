// ============================================================================
//  DAILY 12-RASHI CHANDRABALA & PERSONAL PULSE ENGINE (100% Astronomical, ₹0)
//  • Uses real Sidereal Moon Rashi index (0..11) + Vaara + Tithi + Abhijit
//  • Computes classical Muhurta Chintamani Chandrabala (Transit House 1..12)
//  • Zero fake randomness — pure deterministic Vedic Shastra across OR/HI/EN
// ============================================================================

export type LangCode = 'or' | 'hi' | 'en';

export interface RashiMeta {
  index: number; // 0 = Mesha ... 11 = Meena
  key: string;
  symbol: string;
  name: Record<LangCode, string>;
  lord: Record<LangCode, string>;
  mantra: Record<LangCode, string>;
  luckyColor: Record<LangCode, string>;
  colorHex: string;
  luckyNumbers: [number, number];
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
    luckyNumbers: [1, 9],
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
    luckyNumbers: [2, 6],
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
    luckyNumbers: [3, 5],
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
    luckyNumbers: [2, 7],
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
    luckyNumbers: [1, 5],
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
    luckyNumbers: [5, 6],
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
    luckyNumbers: [6, 8],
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
    luckyNumbers: [3, 9],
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
    luckyNumbers: [3, 9],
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
    luckyNumbers: [4, 8],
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
    luckyNumbers: [4, 8],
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
    luckyNumbers: [3, 7],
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

export interface DailyRashiReading {
  rashi: RashiMeta;
  transitMoonRashi: RashiMeta;
  transitHouse: number; // 1..12 from user's Rashi
  score: number; // 54..96
  tone: 'shubha' | 'madhyama' | 'caution';
  statusBadge: Record<LangCode, string>;
  headline: Record<LangCode, string>;
  guidance: Record<LangCode, string>;
  remedy: Record<LangCode, string>;
  luckyNumber: number;
}

const HOUSE_PROFILES: Record<
  number,
  {
    score: number;
    tone: 'shubha' | 'madhyama' | 'caution';
    badge: Record<LangCode, string>;
    headline: Record<LangCode, string>;
    guidance: Record<LangCode, string>;
    remedy: Record<LangCode, string>;
  }
> = {
  1: {
    score: 90,
    tone: 'shubha',
    badge: { or: '✨ ଶ୍ରେଷ୍ଠ ଚନ୍ଦ୍ରବଳ', hi: '✨ श्रेष्ठ चंद्रबल', en: '✨ Excellent Chandrabala' },
    headline: {
      or: 'ଆତ୍ମବିଶ୍ୱାସ, ସୁସ୍ଥତା ଓ ଶୁଭ ଆରମ୍ଭର ଦିନ',
      hi: 'आत्मविश्वास, प्रसन्नता और शुभ शुरुआत का दिन',
      en: 'High confidence, clarity & auspicious fresh starts',
    },
    guidance: {
      or: 'ଆଜି ଚନ୍ଦ୍ର ଆପଣଙ୍କ ଜନ୍ମରାଶିରେ ଅଛନ୍ତି — ନୂତନ ନିଷ୍ପତ୍ତି, ସାକ୍ଷାତକାର ଓ ପାରିବାରିକ ଆନନ୍ଦ ପାଇଁ ଅତ୍ୟନ୍ତ ଶୁଭ।',
      hi: 'आज चंद्रमा आपकी राशि में स्थित हैं — नए कार्य, महत्वपूर्ण भेंट और पारिवारिक सुख के लिए अत्यंत शुभ समय है।',
      en: 'Moon transits your own sign (1st House) — ideal for leadership, key meetings, and confident new beginnings.',
    },
    remedy: {
      or: 'ସକାଳେ ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ ଦେଇ ଶୁଭ କାମ ଆରମ୍ଭ କରନ୍ତୁ।',
      hi: 'प्रातः सूर्य को जल अर्पित कर शुभ कार्य आरंभ करें।',
      en: 'Offer morning water to Surya and start your priority task during Abhijit Muhurta.',
    },
  },
  2: {
    score: 76,
    tone: 'madhyama',
    badge: { or: '💰 ଧନ ଓ ବାଣୀ ଯୋଗ', hi: '💰 धन व वाणी योग', en: '💰 Wealth & Speech Focus' },
    headline: {
      or: 'ଆର୍ଥିକ ଯୋଜନା ଓ ପରିବାର ସହ ମିଷ୍ଟ ଆଳାପର ଦିନ',
      hi: 'आर्थिक योजना और परिवार में मधुर संवाद का दिन',
      en: 'Steady financial planning & harmonious family dialogue',
    },
    guidance: {
      or: 'ଦ୍ୱିତୀୟ ଭାବରେ ଚନ୍ଦ୍ର — ଆୟ-ବ୍ୟୟ ସନ୍ତୁଳନ ରଖନ୍ତୁ, କଥାବାର୍ତ୍ତାରେ ନମ୍ରତା ରଖିଲେ ବଡ଼ ଲାଭ ମିଳିବ।',
      hi: 'द्वितीय भाव में चंद्रमा — बचत व व्यापार पर ध्यान दें; मधुर वाणी से रुके हुए काम सरलता से बनेंगे।',
      en: 'Moon in your 2nd House highlights finances and family speech — calm words unlock delayed support.',
    },
    remedy: {
      or: 'ଆଜି ମିଠା ଦହି ବା ଗୁଡ଼ ଗ୍ରହଣ କରି ଘରୁ ବାହାରନ୍ତୁ।',
      hi: 'आज दही-मिश्री या गुड़ खाकर महत्वपूर्ण कार्य पर निकलें।',
      en: 'Take a spoon of curd or jaggery before stepping out for financial discussions.',
    },
  },
  3: {
    score: 88,
    tone: 'shubha',
    badge: { or: '🚀 ପରାକ୍ରମ ଓ ସଫଳତା', hi: '🚀 पराक्रम व सफलता', en: '🚀 Courage & Breakthrough' },
    headline: {
      or: 'ସାହସ, ଯାତ୍ରା ଓ କର୍ମକ୍ଷେତ୍ରରେ ଦ୍ରୁତ ଅଗ୍ରଗତି',
      hi: 'साहस, प्रयास और कार्यक्षेत्र में तेज़ प्रगति का योग',
      en: 'Bold initiative, short travel & rapid task completion',
    },
    guidance: {
      or: 'ତୃତୀୟ ଭାବରେ ଚନ୍ଦ୍ର ଶୁଭ ଚନ୍ଦ୍ରବଳ ଦେଉଛନ୍ତି — ଅଟକିଥିବା କାମ ଆଜି ସମ୍ପୂର୍ଣ୍ଣ ହେବ ଏବଂ ଭାଇ-ବନ୍ଧୁଙ୍କ ସହଯୋଗ ମିଳିବ।',
      hi: 'तृतीय भाव में चंद्रमा उत्तम बल दे रहे हैं — रुके हुए कार्य पूरे होंगे और सहकर्मियों का सहयोग मिलेगा।',
      en: 'Moon in the 3rd House grants strong Chandrabala — push pending work forward and connect with allies.',
    },
    remedy: {
      or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତରେ ଆଜିର ସବୁଠାରୁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାମ କରନ୍ତୁ।',
      hi: 'अभिजित् मुहूर्त में आज का सबसे ज़रूरी कार्य संपन्न करें।',
      en: 'Schedule your boldest decision inside today’s Abhijit Muhurta window.',
    },
  },
  4: {
    score: 62,
    tone: 'caution',
    badge: { or: '🌿 ଶାନ୍ତି ଓ ସଂଯମ', hi: '🌿 शांति व संयम', en: '🌿 Calm & Grounding' },
    headline: {
      or: 'ମନକୁ ଶାନ୍ତ ରଖନ୍ତୁ — ତରବରିଆ ନିଷ୍ପତ୍ତିରୁ ଦୂରେଇ ରହନ୍ତୁ',
      hi: 'मन को शांत रखें — जल्दबाज़ी में बड़े निर्णय न लें',
      en: 'Keep emotions calm — avoid rushed commitments today',
    },
    guidance: {
      or: 'ଚତୁର୍ଥ ଭାବରେ ଚନ୍ଦ୍ର — ଗୃହ ଓ ମାତାଙ୍କ ସେବାରେ ମନ ଦିଅନ୍ତୁ; ବିବାଦରୁ ଦୂରେଇ ରହିଲେ ଦିନ ସୁଖଦ ରହିବ।',
      hi: 'चतुर्थ भाव में चंद्रमा — घर-परिवार और स्वास्थ्य को प्राथमिकता दें; अनावश्यक बहस से बचना लाभकारी होगा।',
      en: 'Moon in your 4th House invites inner rest — prioritize home harmony and skip avoidable arguments.',
    },
    remedy: {
      or: '୫ ମିନିଟ୍ ଧ୍ୟାନ ବା ଶିବ ମନ୍ତ୍ର ଜପ କଲେ ମାନସିକ ଶାନ୍ତି ମିଳିବ।',
      hi: '५ मिनट शांति ध्यान या शिव मंत्र जप से मानसिक बल बढ़ेगा।',
      en: 'Spend 5 minutes in gentle breath meditation or chant 108 beads to steady the mind.',
    },
  },
  5: {
    score: 79,
    tone: 'madhyama',
    badge: { or: '🎓 ବୁଦ୍ଧି ଓ ସୃଜନଶୀଳତା', hi: '🎓 बुद्धि व सृजनशीलता', en: '🎓 Intellect & Creativity' },
    headline: {
      or: 'ବିଦ୍ୟା, ପ୍ରେମ ଓ ନୂତନ ଚିନ୍ତାଧାରାରେ ଶୁଭ ଫଳ',
      hi: 'शिक्षा, प्रेम और रचनात्मक कार्यों में शुभ फल',
      en: 'Great day for study, romance & creative breakthroughs',
    },
    guidance: {
      or: 'ପଞ୍ଚମ ଭାବରେ ଚନ୍ଦ୍ର — ଛାତ୍ରଛାତ୍ରୀ, ସୃଜନଶୀଳ କାର୍ଯ୍ୟ ଓ ସନ୍ତାନ ସୁଖ ପାଇଁ ଅନୁକୂଳ ସମୟ।',
      hi: 'पंचम भाव में चंद्रमा — पढ़ाई, नई योजना, प्रेम संबंध और संतान पक्ष से शुभ समाचार संभव है।',
      en: 'Moon in your 5th House sharpens intuition, learning, and heartfelt relationships.',
    },
    remedy: {
      or: 'ନିଜ ଇଷ୍ଟ ଦେବତାଙ୍କୁ ସ୍ମରଣ କରି ନୂଆ କାମ ଲେଖନ୍ତୁ।',
      hi: 'अपने इष्ट देव का स्मरण कर नई योजना की रूपरेखा बनाएं।',
      en: 'Note down your best idea today and chant 11 rounds of your Ishta mantra.',
    },
  },
  6: {
    score: 86,
    tone: 'shubha',
    badge: { or: '🏆 ବିଜୟ ଓ ଶତ୍ରୁ ନାଶ', hi: '🏆 विजय व बाधा मुक्ति', en: '🏆 Victory Over Obstacles' },
    headline: {
      or: 'ପ୍ରତିଯୋଗିତା, ଚାକିରି ଓ କଠିନ କାମରେ ନିଶ୍ଚିତ ବିଜୟ',
      hi: 'प्रतियोगिता, नौकरी और कठिन कामों में निश्चित सफलता',
      en: 'Strong momentum for exams, service & resolving hurdles',
    },
    guidance: {
      or: 'ଷଷ୍ଠ ଭାବରେ ଚନ୍ଦ୍ର ପ୍ରବଳ ଚନ୍ଦ୍ରବଳ ଦେଉଛନ୍ତି — ପୁରୁଣା ବାଧା ଦୂର ହେବ ଏବଂ ସ୍ୱାସ୍ଥ୍ୟରେ ଉନ୍ନତି ହେବ।',
      hi: 'षष्ठ भाव का चंद्रमा प्रबल चंद्रबल देता है — विरोधी शांत होंगे, कर्ज व स्वास्थ्य चिंता में राहत मिलेगी।',
      en: 'Moon in the 6th House brings classic Chandrabala victory — clear backlog and conquer tough tasks.',
    },
    remedy: {
      or: 'ଶୃଙ୍ଖଳିତ ଦୈନନ୍ଦିନ ଯୋଜନାରେ ଆଜିର କାମ ସାରନ୍ତୁ।',
      hi: 'अनुशासित समय-सारणी से आज के सभी प्रमुख कार्य पूरे करें।',
      en: 'Lock in your top 3 tasks in the Vedic Planner during Shubha Hora.',
    },
  },
  7: {
    score: 91,
    tone: 'shubha',
    badge: { or: '❤️ ସମ୍ପର୍କ ଓ ଭାଗୀଦାରି', hi: '❤️ दांपत्य व साझेदारी', en: '❤️ Harmony & Partnership' },
    headline: {
      or: 'ଦାମ୍ପତ୍ୟ ସୁଖ, ବ୍ୟବସାୟ ଭାଗୀଦାରି ଓ ସମ୍ମାନ ବୃଦ୍ଧି',
      hi: 'दांपत्य सुख, साझेदारी और सामाजिक सम्मान में वृद्धि',
      en: 'Auspicious for love, marriage talks & business partnerships',
    },
    guidance: {
      or: 'ସପ୍ତମ ଭାବରେ ଚନ୍ଦ୍ର ଉତ୍ତମ ଚନ୍ଦ୍ରବଳ ଦେଉଛନ୍ତି — ପ୍ରେମ, ବିବାହ କଥାବାର୍ତ୍ତା ଓ ନୂତନ ଚୁକ୍ତି ପାଇଁ ଶ୍ରେଷ୍ଠ।',
      hi: 'सप्तम भाव में चंद्रमा अत्यंत शुभ हैं — जीवनसाथी का सहयोग, प्रेम व व्यापारिक समझौतों के लिए श्रेष्ठ दिन।',
      en: 'Moon in your 7th House blesses partnerships, marriage alignment, and client collaborations.',
    },
    remedy: {
      or: 'ପ୍ରିୟଜନଙ୍କ ସହ ମିଶି ଶୁଭ ସମୟରେ ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ।',
      hi: 'जीवनसाथी या साझेदार के साथ शुभ समय में महत्वपूर्ण निर्णय लें।',
      en: 'Collaborate openly and check partner synergy if planning a milestone.',
    },
  },
  8: {
    score: 54,
    tone: 'caution',
    badge: { or: '🛡️ ଅଷ୍ଟମ ଚନ୍ଦ୍ର ସତର୍କତା', hi: '🛡️ अष्टम चंद्र सावधानी', en: '🛡️ Ashtama Chandra Caution' },
    headline: {
      or: 'ଧୈର୍ଯ୍ୟ ରଖନ୍ତୁ — ବଡ଼ ବିନିଯୋଗ ଓ ଦୂର ଯାତ୍ରା ଟାଳନ୍ତୁ',
      hi: 'धैर्य रखें — बड़े निवेश व जोखिम भरी यात्रा आज टालें',
      en: 'Go steady today — pause risky investments & long travel',
    },
    guidance: {
      or: 'ଆଜି ଅଷ୍ଟମ ଚନ୍ଦ୍ର (ଚନ୍ଦ୍ରଶୁଦ୍ଧି କମ୍) — କୌଣସି ନୂତନ ଝୁକି ନିଅନ୍ତୁ ନାହିଁ; ଧ୍ୟାନ, ମନ୍ତ୍ର ଜପ ଓ ନିୟମିତ କାମ କରନ୍ତୁ।',
      hi: 'आज अष्टम चंद्रमा है — क्रोध व जल्दबाज़ी से बचें, वाहन सावधानी से चलाएं और आध्यात्मिक शांति अपनाएं।',
      en: 'Ashtama Chandra (8th House Moon) advises patience — stick to routine tasks and avoid high-stakes gambles.',
    },
    remedy: {
      or: 'ଆଜି ୧୦୮ ଥର “ଓଁ ନମଃ ଶିବାୟ” ଜପ କଲେ ସମସ୍ତ ଦୋଷ ଶାନ୍ତ ହେବ।',
      hi: 'आज १०८ बार “ॐ नमः शिवाय” जप करने से अष्टम चंद्र दोष शांत होता है।',
      en: 'Chant 108 beads of “Om Namah Shivaya” or Mahamrityunjaya Mantra for instant peace.',
    },
  },
  9: {
    score: 82,
    tone: 'madhyama',
    badge: { or: '🙏 ଭାଗ୍ୟ ଓ ଧର୍ମ ଯୋଗ', hi: '🙏 भाग्य व धर्म योग', en: '🙏 Fortune & Grace' },
    headline: {
      or: 'ଭାଗ୍ୟ ସହାୟ, ଗୁରୁଜନଙ୍କ ଆଶୀର୍ବାଦ ଓ ଧର୍ମକର୍ମରେ ରୁଚି',
      hi: 'भाग्य का साथ, गुरुजनों का आशीर्वाद और शुभ समाचार',
      en: 'Rising fortune, mentors’ blessings & spiritual uplift',
    },
    guidance: {
      or: 'ନବମ ଭାବରେ ଚନ୍ଦ୍ର — ଉଚ୍ଚଶିକ୍ଷା, ତୀର୍ଥ ଦର୍ଶନ ଓ ଦୀର୍ଘକାଳୀନ ଯୋଜନାରେ ଉତ୍ତମ ସଫଳତା ମିଳିବ।',
      hi: 'नवम भाव का चंद्रमा भाग्य को जागृत करता है — बड़ों के मार्गदर्शन से नया रास्ता खुलेगा।',
      en: 'Moon in your 9th House of Dharma favors mentors, higher learning, and long-range goals.',
    },
    remedy: {
      or: 'ମନ୍ଦିର ଦର୍ଶନ ବା ଗୀତା ଶ୍ଳୋକ ପାଠ କରି ଦିନ ଆରମ୍ଭ କରନ୍ତୁ।',
      hi: 'गीता श्लोक पाठ या देव दर्शन से आज का सौभाग्य और बढ़ेगा।',
      en: 'Reflect on today’s Bhagavad Gita verse and seek blessings from elders.',
    },
  },
  10: {
    score: 93,
    tone: 'shubha',
    badge: { or: '👑 କର୍ମସିଦ୍ଧି ରାଜଯୋଗ', hi: '👑 कर्मसिद्धि राजयोग', en: '👑 Peak Career Momentum' },
    headline: {
      or: 'କାର୍ଯ୍ୟକ୍ଷେତ୍ରରେ ପ୍ରଶଂସା, ପଦୋନ୍ନତି ଓ ବଡ଼ ସଫଳତା',
      hi: 'कार्यक्षेत्र में सम्मान, बड़ी उपलब्धि और नेतृत्व का योग',
      en: 'Peak professional recognition, authority & results',
    },
    guidance: {
      or: 'ଦଶମ ଭାବରେ ଚନ୍ଦ୍ର ସର୍ବୋତ୍ତମ କର୍ମବଳ ଦେଉଛନ୍ତି — ଅଫିସ୍, ବ୍ୟବସାୟ ଓ ନେତୃତ୍ୱ କ୍ଷେତ୍ରରେ ଆଜି ସ୍ୱର୍ଣ୍ଣିମ ସୁଯୋଗ।',
      hi: 'दशम भाव में चंद्रमा सर्वश्रेष्ठ कर्मबल दे रहे हैं — नौकरी, व्यापार व नई ज़िम्मेदारी में उत्कृष्ट सफलता मिलेगी।',
      en: 'Moon in your 10th House of Karma gives top Chandrabala — pitch ideas, close deals, and lead decisively.',
    },
    remedy: {
      or: 'ଶୁଭ ହୋରାରେ ନିଜ ମୁଖ୍ୟ ଲକ୍ଷ୍ୟ ଉପରେ କାମ କରନ୍ତୁ।',
      hi: 'शुभ होरा में अपने सबसे बड़े लक्ष्य पर कार्य करें।',
      en: 'Act decisively during today’s Shubha Hora or Abhijit window.',
    },
  },
  11: {
    score: 96,
    tone: 'shubha',
    badge: { or: '💎 ମହା-ଲାଭ ଯୋଗ', hi: '💎 महा-लाभ योग', en: '💎 Peak Gains & Wishes' },
    headline: {
      or: 'ଧନଲାଭ, ଇଚ୍ଛାପୂର୍ତ୍ତି ଓ ବନ୍ଧୁମାନଙ୍କଠାରୁ ଶୁଭ ସମାଚାର',
      hi: 'अचानक धनलाभ, मनोकामना सिद्धि और मित्रों से सहयोग',
      en: 'Highest Chandrabala — gains, fulfilled wishes & network wins',
    },
    guidance: {
      or: 'ଏକାଦଶ ଭାବରେ ଚନ୍ଦ୍ର ସର୍ବାଧିକ ଶୁଭ ଫଳ ଦେଉଛନ୍ତି — ଆର୍ଥିକ ଲାଭ, ନୂଆ ସୁଯୋଗ ଓ ସାମାଜିକ ସମ୍ମାନ ନିଶ୍ଚିତ।',
      hi: 'एकादश भाव में चंद्रमा सर्वश्रेष्ठ लाभ योग बना रहे हैं — आय वृद्धि, नए अवसर और शुभ समाचार का प्रबल योग है।',
      en: 'Moon in your 11th House of Gains delivers today’s highest Chandrabala — expand reach and reap rewards.',
    },
    remedy: {
      or: 'ଆଜିର ଶୁଭ ଶକ୍ତିକୁ କୃତଜ୍ଞତା ଓ ଦାନ ଦ୍ୱାରା ଦ୍ୱିଗୁଣିତ କରନ୍ତୁ।',
      hi: 'कृतज्ञता व छोटे से दान से आज के लाभ योग को स्थायी बनाएं।',
      en: 'Share gratitude and lock in your key goals while today’s momentum peaks.',
    },
  },
  12: {
    score: 60,
    tone: 'caution',
    badge: { or: '🌙 ବିଶ୍ରାମ ଓ ଆତ୍ମଚିନ୍ତନ', hi: '🌙 विश्राम व आत्मचिंतन', en: '🌙 Rest & Mindful Spend' },
    headline: {
      or: 'ଅଯଥା ଖର୍ଚ୍ଚ ନିୟନ୍ତ୍ରଣ କରନ୍ତୁ — ଧ୍ୟାନ ଓ ବିଶ୍ରାମ ଉତ୍ତମ',
      hi: 'अनावश्यक खर्च पर नियंत्रण रखें — ध्यान व विश्राम श्रेष्ठ',
      en: 'Watch impulse expenses — ideal for meditation & quiet reset',
    },
    guidance: {
      or: 'ଦ୍ୱାଦଶ ଭାବରେ ଚନ୍ଦ୍ର — ଆଜି ନୂଆ ଋଣ ବା ଅଯଥା ବ୍ୟୟରୁ ଦୂରେଇ ରହନ୍ତୁ; ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ ଅତ୍ୟନ୍ତ ଫଳପ୍ରଦ।',
      hi: 'द्वादश भाव में चंद्रमा — खर्च सोच-समझकर करें, पर्याप्त नींद लें और शांति-ध्यान का अभ्यास करें।',
      en: 'Moon in the 12th House calls for mindful budgeting, good sleep, and restorative Dhyana.',
    },
    remedy: {
      or: 'ରାତ୍ରିରେ ୫ ମିନିଟ୍ ୪୩୨ ହର୍ଜ୍ଜ୍ ଶାନ୍ତି ଧ୍ୱନି ଶୁଣି ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      hi: 'रात्रि में ५ मिनट ४३२ हर्ट्ज़ शांत ध्वनि सुनकर गहरी नींद लें।',
      en: 'Unwind with 5 minutes of 432 Hz calm frequencies in Dhyana Studio.',
    },
  },
};

export interface DailyRashiAstroContext {
  weekdayIdx?: number; // 0=Sun..6=Sat
  nakshatraNumber?: number; // 1..27
  yogaNumber?: number; // 1..27
  karanaNameKey?: string; // e.g. 'Vishti' (Bhadra)
  isGhataVara?: boolean;
  isGhataTithi?: boolean;
  isViewingToday?: boolean;
  isAbhijitAuspicious?: boolean;
}

const AUSPICIOUS_YOGA_NUMS = new Set([3, 4, 8, 11, 12, 14, 16, 20, 21, 22, 23, 24, 25, 26]);
const INAUSPICIOUS_YOGA_NUMS = new Set([1, 6, 9, 10, 13, 15, 17, 19, 27]);
// Rashi ruler -> natural ruling weekday index (0=Sun..6=Sat)
const RASHI_RULING_WEEKDAY = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];

function neutralizeTodayText(text: Record<LangCode, string>): Record<LangCode, string> {
  return {
    or: text.or
      .replace(/ଆଜିର /g, 'ଏହି ଦିନର ')
      .replace(/ଆଜି /g, 'ଏହି ଦିନ '),
    hi: text.hi
      .replace(/आज का /g, 'इस दिन का ')
      .replace(/आज के /g, 'इस दिन के ')
      .replace(/आज /g, 'इस दिन '),
    en: text.en
      .replace(/today’s/gi, 'this date’s')
      .replace(/today's/gi, "this date's")
      .replace(/\btoday\b/gi, 'on this date')
      .replace(/\btonight\b/gi, 'in the evening'),
  };
}

function replaceWednesdayAbhijit(text: Record<LangCode, string>): Record<LangCode, string> {
  return {
    or: text.or.replace(/ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ/g, 'ଅମୃତ ବେଳା ବା ବିଜୟ ମୁହୂର୍ତ୍ତ'),
    hi: text.hi.replace(/अभिजित् मुहूर्त/g, 'विजय मुहूर्त या शुभ होरा'),
    en: text.en
      .replace(/Abhijit Muhurta/g, 'Vijaya Muhurta')
      .replace(/Abhijit window/g, 'Vijaya Muhurta window'),
  };
}

export function computeDailyRashiReading(
  userRashiIndex: number,
  chandraRashiIndex: number,
  tithiNumber: number,
  context?: DailyRashiAstroContext
): DailyRashiReading {
  const safeUser = ((Math.trunc(userRashiIndex) % 12) + 12) % 12;
  const safeMoon = ((Math.trunc(chandraRashiIndex) % 12) + 12) % 12;
  const transitHouse = ((safeMoon - safeUser + 12) % 12) + 1;
  const profile = HOUSE_PROFILES[transitHouse] || HOUSE_PROFILES[1];
  const rashi = TWELVE_RASHIS[safeUser];
  const transitMoonRashi = TWELVE_RASHIS[safeMoon];
  const luckyNumber = rashi.luckyNumbers[tithiNumber % 2];

  let score = profile.score;
  let tone: 'shubha' | 'madhyama' | 'caution' = profile.tone;

  if (context) {
    if (typeof context.yogaNumber === 'number') {
      if (AUSPICIOUS_YOGA_NUMS.has(context.yogaNumber)) score += 3;
      else if (INAUSPICIOUS_YOGA_NUMS.has(context.yogaNumber)) score -= 4;
    }
    if (context.karanaNameKey && /vishti|bhadra/i.test(context.karanaNameKey)) {
      score -= 5;
    }
    if (context.isGhataVara) score -= 5;
    if (context.isGhataTithi) score -= 4;
    if (typeof context.weekdayIdx === 'number' && RASHI_RULING_WEEKDAY[safeUser] === ((context.weekdayIdx % 7) + 7) % 7) {
      score += 3;
    }
    if (typeof context.nakshatraNumber === 'number') {
      const approxNatalNak = Math.floor(safeUser * 2.25) + 1;
      const taraMod = (((context.nakshatraNumber - approxNatalNak) % 27) + 27) % 9;
      if (taraMod === 1 || taraMod === 3 || taraMod === 5 || taraMod === 7 || taraMod === 8) score += 2;
      else if (taraMod === 2 || taraMod === 4 || taraMod === 6) score -= 2;
    }
    score = Math.max(38, Math.min(98, Math.round(score)));
    if ((context.isGhataVara || context.isGhataTithi) && tone === 'shubha') {
      tone = 'madhyama';
    }
  }

  let headline = profile.headline;
  let guidance = profile.guidance;
  let remedy = profile.remedy;

  if (context?.isAbhijitAuspicious === false) {
    remedy = replaceWednesdayAbhijit(remedy);
  }
  if (context?.isViewingToday === false) {
    headline = neutralizeTodayText(headline);
    guidance = neutralizeTodayText(guidance);
    remedy = neutralizeTodayText(remedy);
  }

  return {
    rashi,
    transitMoonRashi,
    transitHouse,
    score,
    tone,
    statusBadge: profile.badge,
    headline,
    guidance,
    remedy,
    luckyNumber,
  };
}
