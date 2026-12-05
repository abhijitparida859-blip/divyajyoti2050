// ============================================================================
//  DIVYAJYOTI PHOTO + ANIMATED 9:16 VIDEO SCENIC FRAMES CATALOG
//  • Daily Greetings (Good Morning / Afternoon / Evening / Good Night)
//  • 20 free designs + 3 premium designs (Golden Shrine, Rangoli, Diya & Toran),
//    each as a Photo Frame (1080×1350) and an Animated Video Motion Frame (720×1280)
//  • Temples, Sacred Ghats, Lotuses, Roses, Marigolds, Sunflowers, Hibiscus,
//    Flying Birds, Butterflies, Swans, Ocean Palms, Moonlit Fireflies & Stars!
//  • 100% Pure Trilingual (Odia, Hindi, English) — Zero Script Leakage
// ============================================================================
import { getIstClockMinutes } from '../astronomy/istTime';
import type { DynamicOdiaDayInfo } from '../panjika/odia_calendar_engine';
import type { LangCode, TrilingualString } from './royalWishCatalog';

export type DailyGreetingId = 'morning' | 'afternoon' | 'evening' | 'night';
export type DailyGreetingMode = 'auto' | DailyGreetingId;
export type ScenicCategoryFilter = 'all' | 'morning' | 'nature' | 'evening' | 'night';

export type ScenicLandscapeKind =
  | 'puri_sunrise'
  | 'lotus_pond'
  | 'marigold_arch'
  | 'rose_jharokha'
  | 'peacock_garden'
  | 'himalayan_dawn'
  | 'sunflower_meadow'
  | 'hibiscus_temple'
  | 'chilika_swans'
  | 'bamboo_birds'
  | 'parijat_blossom'
  | 'varanasi_ghat'
  | 'tulsi_chaura'
  | 'konark_beach'
  | 'bansuri_plume'
  | 'sharad_cranes'
  | 'moonlit_jasmine'
  | 'cosmic_nakshatra'
  | 'marble_reflection'
  | 'kalash_aarti'
  // Premium designs (need an unlock: ad credit, Shubh Pack, Status VIP or PRO)
  | 'swarna_mandir'
  | 'rangoli_mandala'
  | 'diya_toran';

export interface ScenicFramePalette {
  isLightPaper: boolean;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  accentGlow: string;
  goldMain: string;
  goldSoft: string;
  inkPrimary: string;
  inkSecondary: string;
  inkAccent: string;
  cardFill: string;
  footerBg: string;
  footerInk: string;
  flowerPrimary: string;
  flowerSecondary: string;
  waterTint: string;
}

export interface ScenicFrameMeta {
  id: string;
  number: number;
  mode: 'photo' | 'video';
  sceneKind: ScenicLandscapeKind;
  category: Exclude<ScenicCategoryFilter, 'all'>;
  emoji: string;
  label: TrilingualString;
  sceneryHint: TrilingualString;
  suggestedGreeting: DailyGreetingId;
  palette: ScenicFramePalette;
  /** Premium design: exporting it needs a Status Studio unlock even for the daily Panchang poster. */
  premium: boolean;
}

export interface DailyGreetingPreset {
  id: DailyGreetingId;
  emoji: string;
  shortLabel: TrilingualString;
  mantra: TrilingualString;
  headline: TrilingualString;
  blessing: TrilingualString;
  defaultPhotoFrameId: string;
  defaultVideoFrameId: string;
}

export const DAILY_GREETING_PRESETS: readonly DailyGreetingPreset[] = [
  {
    id: 'morning',
    emoji: '🌅',
    shortLabel: { or: 'ସୁପ୍ରଭାତ', hi: 'सुप्रभात', en: 'Good Morning' },
    mantra: {
      or: '॥ ଶୁଭ ପ୍ରଭାତ • ମଙ୍ଗଳମୟ ଦିନ ॥',
      hi: '॥ शुभ प्रभात • मंगलमय दिन ॥',
      en: '|| GOOD MORNING • BLESSED DAWN ||',
    },
    headline: {
      or: 'ଶୁଭ ସକାଳ • ଆଜିର ଦିନ ମଙ୍ଗଳମୟ ହେଉ',
      hi: 'सुप्रभात • आज का दिन शुभ व मंगलमय हो',
      en: 'Good Morning • Have a Blessed Day Ahead',
    },
    blessing: {
      or: 'ପ୍ରଭାତୀ ସୂର୍ଯ୍ୟଙ୍କ ପରି ଆପଣଙ୍କ ଜୀବନ ସୁଖ, ସୁସ୍ଥତା ଓ ସଫଳତାରେ ଆଲୋକିତ ହେଉ।',
      hi: 'उगते सूर्य की पावन किरणों की तरह आपका जीवन सुख, स्वास्थ्य व सफलता से आलोकित हो।',
      en: 'May the golden rays of dawn fill your home with peace, vitality, and divine grace.',
    },
    defaultPhotoFrameId: 'photo_01_puri_sunrise',
    defaultVideoFrameId: 'video_01_puri_sunrise',
  },
  {
    id: 'afternoon',
    emoji: '☀️',
    shortLabel: { or: 'ଶୁଭ ମଧ୍ୟାହ୍ନ', hi: 'शुभ दोपहर', en: 'Good Afternoon' },
    mantra: {
      or: '॥ ଶୁଭ ମଧ୍ୟାହ୍ନ • ଶାନ୍ତି ଓ ସଫଳତା ॥',
      hi: '॥ शुभ मध्याह्न • शांति व ऊर्जा ॥',
      en: '|| GOOD AFTERNOON • JOY & VITALITY ||',
    },
    headline: {
      or: 'ଶୁଭ ମଧ୍ୟାହ୍ନ • ଆପଣଙ୍କ କାର୍ଯ୍ୟ ସିଦ୍ଧି ହେଉ',
      hi: 'शुभ दोपहर • आपका हर कार्य सफल हो',
      en: 'Good Afternoon • Stay Radiant & Inspired',
    },
    blessing: {
      or: 'ମଧ୍ୟାହ୍ନର ଦିବ୍ୟ ଆଲୋକରେ ଆପଣଙ୍କ ସମସ୍ତ ଶୁଭ ସଂକଳ୍ପ ଓ ପରିଶ୍ରମ ସଫଳ ହେଉ।',
      hi: 'दोपहर की सुखद ऊर्जा के साथ आपके सभी शुभ संकल्प और प्रयास सफल हों।',
      en: 'May the warmth of midday empower your efforts and bring joyful progress today.',
    },
    defaultPhotoFrameId: 'photo_07_sunflower_meadow',
    defaultVideoFrameId: 'video_07_sunflower_meadow',
  },
  {
    id: 'evening',
    emoji: '🪔',
    shortLabel: { or: 'ଶୁଭ ସନ୍ଧ୍ୟା', hi: 'शुभ संध्या', en: 'Good Evening' },
    mantra: {
      or: '॥ ଶୁଭ ସନ୍ଧ୍ୟା • ସନ୍ଧ୍ୟା ଆଳତି ଓ ଦୀପ ॥',
      hi: '॥ शुभ संध्या • दीप व भक्ति ॥',
      en: '|| GOOD EVENING • SERENE DUSK ||',
    },
    headline: {
      or: 'ଶୁଭ ସନ୍ଧ୍ୟା • ଘରେ ସୁଖ-ଶାନ୍ତିର ଦୀପ ଜଳୁ',
      hi: 'शुभ संध्या • घर में सुख-शांति का दीप जले',
      en: 'Good Evening • Peace, Warmth & Serenity',
    },
    blessing: {
      or: 'ସନ୍ଧ୍ୟା ଦୀପର ପବିତ୍ର ଆଲୋକ ପରି ଆପଣଙ୍କ ପରିବାରରେ ସଦା ଆନନ୍ଦ ଓ ସ୍ନେହ ବିରାଜମାନ ରହୁ।',
      hi: 'संध्या आरती के पावन दीपों की तरह आपके परिवार में सदैव आनंद व प्रेम बना रहे।',
      en: 'Like the gentle glow of evening diyas, may calm and harmony brighten your home.',
    },
    defaultPhotoFrameId: 'photo_12_varanasi_ghat',
    defaultVideoFrameId: 'video_12_varanasi_ghat',
  },
  {
    id: 'night',
    emoji: '🌙',
    shortLabel: { or: 'ଶୁଭ ରାତ୍ରି', hi: 'शुभ रात्रि', en: 'Good Night' },
    mantra: {
      or: '॥ ଶୁଭ ରାତ୍ରି • ମଧୁର ବିଶ୍ରାମ ॥',
      hi: '॥ शुभ रात्रि • मधुर विश्राम ॥',
      en: '|| GOOD NIGHT • PEACEFUL SLUMBER ||',
    },
    headline: {
      or: 'ଶୁଭ ରାତ୍ରି • ସୁଖଦ ନିଦ୍ରା ଓ ମଧୁର ସ୍ୱପ୍ନ',
      hi: 'शुभ रात्रि • सुखद विश्राम व मधुर स्वप्न',
      en: 'Good Night • Peaceful Rest & Sweet Dreams',
    },
    blessing: {
      or: 'ଶୀତଳ ଜ୍ୟୋତ୍ସ୍ନା ଓ ଈଶ୍ୱରୀୟ କୃପାରେ ଆଜିର ରାତ୍ରି ଶାନ୍ତିମୟ ଓ ସୁଖଦ ବିଶ୍ରାମଦାୟକ ହେଉ।',
      hi: 'शीतल चाँदनी और ईश्वर की कृपा से आपकी रात्रि शांतिपूर्ण व सुखद विश्राम से भरी हो।',
      en: 'May silver moonlight calm your mind and bless you with deep rest and bright tomorrow.',
    },
    defaultPhotoFrameId: 'photo_17_moonlit_jasmine',
    defaultVideoFrameId: 'video_17_moonlit_jasmine',
  },
];

export function localizeClockForScenic(rawAmPm: string, lang: LangCode): string {
  if (!rawAmPm) return '';
  if (lang === 'en') return rawAmPm;
  const digits =
    lang === 'or'
      ? ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯']
      : ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const replaced = rawAmPm.replace(
    /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/gi,
    (_m, hStr: string, mStr: string, sStr: string | undefined, mer: string) => {
      const h12 = parseInt(hStr, 10);
      const isPm = mer.toUpperCase() === 'PM';
      const h24 = (h12 % 12) + (isPm ? 12 : 0);
      const clock = sStr ? `${hStr}:${mStr}:${sStr}` : `${hStr}:${mStr}`;
      const period =
        lang === 'hi'
          ? h24 < 4
            ? 'निशीथ'
            : h24 < 7
              ? 'प्रातः'
              : h24 < 12
                ? 'पूर्वाह्न'
                : h24 < 17
                  ? 'अपराह्न'
                  : h24 < 20
                    ? 'सायं'
                    : 'रात्रि'
          : h24 < 4
            ? 'ନିଶୀଥ'
            : h24 < 7
              ? 'ପ୍ରାତଃ'
              : h24 < 12
                ? 'ପୂର୍ବାହ୍ନ'
                : h24 < 17
                  ? 'ଅପରାହ୍ନ'
                  : h24 < 20
                    ? 'ସନ୍ଧ୍ୟା'
                    : 'ରାତ୍ରି';
      return `${clock} ${period}`;
    }
  );
  return replaced.replace(/\d/g, (d) => digits[parseInt(d, 10)] ?? d);
}

export function resolveAutoGreetingMode(now: Date = new Date()): DailyGreetingId {
  const hr = Math.floor(getIstClockMinutes(now) / 60);
  if (hr >= 4 && hr < 12) return 'morning';
  if (hr >= 12 && hr < 17) return 'afternoon';
  if (hr >= 17 && hr < 20) return 'evening';
  return 'night';
}

export function getDailyGreetingPreset(mode: DailyGreetingMode, now: Date = new Date()): DailyGreetingPreset {
  const resolved = mode === 'auto' ? resolveAutoGreetingMode(now) : mode;
  return DAILY_GREETING_PRESETS.find((p) => p.id === resolved) || DAILY_GREETING_PRESETS[0];
}

export function buildSmartDailyCalendarLine(
  dayInfo: DynamicOdiaDayInfo,
  lang: LangCode,
  greetingId: DailyGreetingId,
  tithiLabel: string,
  nakshatraLabel: string
): string {
  const sr = localizeClockForScenic(dayInfo.panjika.sunrise || '', lang);
  const ss = localizeClockForScenic(dayInfo.panjika.sunset || '', lang);
  const isAbhijitGood = dayInfo.panjika.muhurtas?.abhijit?.isAuspicious !== false;
  const rawMuhurta = isAbhijitGood
    ? dayInfo.advanceMuhurtas?.abhijit?.[lang] || ''
    : dayInfo.advanceMuhurtas?.vijaya?.[lang] || '';
  const bestMuhurta = localizeClockForScenic(rawMuhurta, lang);
  const muhurtaLabelOr = isAbhijitGood ? 'ଅଭିଜିତ୍' : 'ବିଜୟ ମୁହୂର୍ତ୍ତ';
  const muhurtaLabelHi = isAbhijitGood ? 'अभिजित' : 'विजय मुहूर्त';
  const muhurtaLabelEn = isAbhijitGood ? 'Abhijit' : 'Vijaya';
  const fest = dayInfo.festivals?.[0]?.[lang === 'or' ? 'nameOr' : lang === 'hi' ? 'nameHi' : 'nameEn'];

  if (fest) {
    return lang === 'or'
      ? `🚩 ବିଶେଷ: ${fest} • ${tithiLabel}`
      : lang === 'hi'
      ? `🚩 विशेष पर्व: ${fest} • ${tithiLabel}`
      : `🚩 Special: ${fest} • ${tithiLabel}`;
  }

  if (greetingId === 'morning') {
    return lang === 'or'
      ? `🌅 ସୂର୍ଯ୍ୟୋଦୟ ${sr} • ✨ ${muhurtaLabelOr}: ${bestMuhurta}`
      : lang === 'hi'
      ? `🌅 सूर्योदय ${sr} • ✨ ${muhurtaLabelHi}: ${bestMuhurta}`
      : `🌅 Sunrise ${sr} • ✨ ${muhurtaLabelEn}: ${bestMuhurta}`;
  }

  if (greetingId === 'afternoon') {
    return lang === 'or'
      ? `⭐ ${nakshatraLabel} • ✨ ${muhurtaLabelOr}: ${bestMuhurta}`
      : lang === 'hi'
      ? `⭐ ${nakshatraLabel} • ✨ ${muhurtaLabelHi}: ${bestMuhurta}`
      : `⭐ ${nakshatraLabel} • ✨ ${muhurtaLabelEn}: ${bestMuhurta}`;
  }

  if (greetingId === 'evening') {
    return lang === 'or'
      ? `🌇 ସୂର୍ଯ୍ୟାସ୍ତ ${ss} • 🌙 ${tithiLabel}`
      : lang === 'hi'
      ? `🌇 सूर्यास्त ${ss} • 🌙 ${tithiLabel}`
      : `🌇 Sunset ${ss} • 🌙 ${tithiLabel}`;
  }

  return lang === 'or'
    ? `🌙 ${tithiLabel} • ⭐ ${nakshatraLabel} • 🌅 ପ୍ରାତଃ ${sr}`
    : lang === 'hi'
    ? `🌙 ${tithiLabel} • ⭐ ${nakshatraLabel} • 🌅 प्रातः ${sr}`
    : `🌙 ${tithiLabel} • ⭐ ${nakshatraLabel} • 🌅 Dawn ${sr}`;
}

interface ScenicTemplateSeed {
  slug: string;
  sceneKind: ScenicLandscapeKind;
  category: Exclude<ScenicCategoryFilter, 'all'>;
  emoji: string;
  label: TrilingualString;
  photoHint: TrilingualString;
  videoHint: TrilingualString;
  suggestedGreeting: DailyGreetingId;
  palette: ScenicFramePalette;
  premium?: boolean;
}

const PAL_MORNING_GOLD: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#7c2d12',
  skyMid: '#ea580c',
  skyBot: '#fef08a',
  accentGlow: '#fde047',
  goldMain: '#c98a18',
  goldSoft: 'rgba(201, 138, 24, 0.45)',
  inkPrimary: '#3f1d0b',
  inkSecondary: '#7c3f18',
  inkAccent: '#9a3412',
  cardFill: 'rgba(255, 250, 240, 0.88)',
  footerBg: '#451a03',
  footerInk: '#fef3c7',
  flowerPrimary: '#f97316',
  flowerSecondary: '#fde047',
  waterTint: '#fb923c',
};

const PAL_LOTUS_AQUA: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#0c4a6e',
  skyMid: '#0284c7',
  skyBot: '#bae6fd',
  accentGlow: '#fef9c3',
  goldMain: '#b45309',
  goldSoft: 'rgba(180, 83, 9, 0.4)',
  inkPrimary: '#082f49',
  inkSecondary: '#0f4c5c',
  inkAccent: '#9d174d',
  cardFill: 'rgba(248, 252, 255, 0.88)',
  footerBg: '#0c4a6e',
  footerInk: '#e0f2fe',
  flowerPrimary: '#ec4899',
  flowerSecondary: '#fbcfe8',
  waterTint: '#38bdf8',
};

const PAL_ROSE_VELVET: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#581c36',
  skyMid: '#831843',
  skyBot: '#f9a8d4',
  accentGlow: '#fbcfe8',
  goldMain: '#ca8a04',
  goldSoft: 'rgba(202, 138, 4, 0.45)',
  inkPrimary: '#4a1228',
  inkSecondary: '#7d2248',
  inkAccent: '#9d174d',
  cardFill: 'rgba(255, 247, 250, 0.89)',
  footerBg: '#4a1228',
  footerInk: '#fce7f3',
  flowerPrimary: '#f43f5e',
  flowerSecondary: '#fff1f2',
  waterTint: '#fb7185',
};

const PAL_EMERALD_NATURE: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#064e3b',
  skyMid: '#059669',
  skyBot: '#a7f3d0',
  accentGlow: '#fef08a',
  goldMain: '#b45309',
  goldSoft: 'rgba(180, 83, 9, 0.42)',
  inkPrimary: '#064e3b',
  inkSecondary: '#0f5132',
  inkAccent: '#92400e',
  cardFill: 'rgba(245, 255, 250, 0.88)',
  footerBg: '#022c22',
  footerInk: '#d1fae5',
  flowerPrimary: '#eab308',
  flowerSecondary: '#fef9c3',
  waterTint: '#10b981',
};

const PAL_DUSK_SINDOOR: ScenicFramePalette = {
  isLightPaper: false,
  skyTop: '#1e0b2e',
  skyMid: '#6b1839',
  skyBot: '#c2410c',
  accentGlow: '#fde047',
  goldMain: '#fbbf24',
  goldSoft: 'rgba(251, 191, 36, 0.45)',
  inkPrimary: '#fffbeb',
  inkSecondary: '#fde68a',
  inkAccent: '#fbbf24',
  cardFill: 'rgba(28, 12, 24, 0.82)',
  footerBg: '#1c0916',
  footerInk: '#fef3c7',
  flowerPrimary: '#f97316',
  flowerSecondary: '#fde047',
  waterTint: '#fb923c',
};

const PAL_NIGHT_COSMIC: ScenicFramePalette = {
  isLightPaper: false,
  skyTop: '#03071e',
  skyMid: '#1e1b4b',
  skyBot: '#312e81',
  accentGlow: '#e0e7ff',
  goldMain: '#f59e0b',
  goldSoft: 'rgba(245, 158, 11, 0.45)',
  inkPrimary: '#f8fafc',
  inkSecondary: '#cbd5e1',
  inkAccent: '#fde047',
  cardFill: 'rgba(9, 13, 38, 0.84)',
  footerBg: '#06091e',
  footerInk: '#fef08a',
  flowerPrimary: '#f8fafc',
  flowerSecondary: '#93c5fd',
  waterTint: '#6366f1',
};

const PAL_SUNFLOWER_WARM: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#0369a1',
  skyMid: '#38bdf8',
  skyBot: '#fef08a',
  accentGlow: '#fde047',
  goldMain: '#b45309',
  goldSoft: 'rgba(180, 83, 9, 0.45)',
  inkPrimary: '#422006',
  inkSecondary: '#713f12',
  inkAccent: '#9a3412',
  cardFill: 'rgba(255, 252, 235, 0.89)',
  footerBg: '#422006',
  footerInk: '#fef08a',
  flowerPrimary: '#facc15',
  flowerSecondary: '#78350f',
  waterTint: '#0284c7',
};

const PAL_SWARNA_MAROON: ScenicFramePalette = {
  isLightPaper: false,
  skyTop: '#2a0a12',
  skyMid: '#7f1d1d',
  skyBot: '#b45309',
  accentGlow: '#fde68a',
  goldMain: '#fbbf24',
  goldSoft: 'rgba(251, 191, 36, 0.5)',
  inkPrimary: '#fffbeb',
  inkSecondary: '#fde68a',
  inkAccent: '#fcd34d',
  cardFill: 'rgba(40, 10, 16, 0.84)',
  footerBg: '#1f0a0e',
  footerInk: '#fef3c7',
  flowerPrimary: '#fbbf24',
  flowerSecondary: '#fffbeb',
  waterTint: '#f59e0b',
};

const PAL_RANGOLI_FESTIVE: ScenicFramePalette = {
  isLightPaper: true,
  skyTop: '#701a75',
  skyMid: '#be185d',
  skyBot: '#fb923c',
  accentGlow: '#fde047',
  goldMain: '#c2410c',
  goldSoft: 'rgba(194, 65, 12, 0.42)',
  inkPrimary: '#3b0a3f',
  inkSecondary: '#6b1d5e',
  inkAccent: '#be185d',
  cardFill: 'rgba(255, 249, 240, 0.9)',
  footerBg: '#4a044e',
  footerInk: '#fde68a',
  flowerPrimary: '#f97316',
  flowerSecondary: '#14b8a6',
  waterTint: '#e879f9',
};

const PAL_DIYA_NIGHT: ScenicFramePalette = {
  isLightPaper: false,
  skyTop: '#0b0420',
  skyMid: '#2e1065',
  skyBot: '#7c2d12',
  accentGlow: '#fde047',
  goldMain: '#f59e0b',
  goldSoft: 'rgba(245, 158, 11, 0.48)',
  inkPrimary: '#fffbeb',
  inkSecondary: '#fde68a',
  inkAccent: '#fbbf24',
  cardFill: 'rgba(20, 8, 36, 0.84)',
  footerBg: '#12061f',
  footerInk: '#fef08a',
  flowerPrimary: '#f97316',
  flowerSecondary: '#fde047',
  waterTint: '#fb923c',
};

const SCENIC_SEEDS: readonly ScenicTemplateSeed[] = [
  {
    slug: 'puri_sunrise',
    sceneKind: 'puri_sunrise',
    category: 'morning',
    emoji: '🌅',
    label: { or: 'ଶ୍ରୀମନ୍ଦିର ସୂର୍ଯ୍ୟୋଦୟ', hi: 'सूर्योदय दिव्य मंदिर', en: 'Temple Dawn Rays' },
    photoHint: { or: 'ଉଦୟ ସୂର୍ଯ୍ୟ + ମନ୍ଦିର + ପକ୍ଷୀ', hi: 'सूर्योदय + मंदिर + पक्षी', en: 'Sunburst + Temple + Birds' },
    videoHint: { or: 'ଉଡ଼ନ୍ତା ପକ୍ଷୀ + ସୂର୍ଯ୍ୟକିରଣ', hi: 'उड़ते पक्षी + सूर्य किरणें', en: 'Flying Birds + Rays' },
    suggestedGreeting: 'morning',
    palette: PAL_MORNING_GOLD,
  },
  {
    slug: 'lotus_pond',
    sceneKind: 'lotus_pond',
    category: 'nature',
    emoji: '🌸',
    label: { or: 'ପଦ୍ମ ସରୋବର ପ୍ରଭାତ', hi: 'पद्म सरोवर प्रभात', en: 'Sacred Lotus Lake' },
    photoHint: { or: 'ଫୁଟିଥିବା ପଦ୍ମ + ନୀଳ ଜଳ', hi: 'खिलते कमल + शांत झील', en: 'Blooming Lotuses + Pond' },
    videoHint: { or: 'ଢେଉ + ପ୍ରଜାପତି ଉଡ଼ାଣ', hi: 'लहरें + तितलियाँ', en: 'Water Ripples + Butterflies' },
    suggestedGreeting: 'morning',
    palette: PAL_LOTUS_AQUA,
  },
  {
    slug: 'marigold_arch',
    sceneKind: 'marigold_arch',
    category: 'morning',
    emoji: '🌼',
    label: { or: 'ଗେଣ୍ଡୁ ଓ ଆମ୍ବ ତୋରଣ', hi: 'गेंदा व आम्र तोरण', en: 'Marigold Mandap Arch' },
    photoHint: { or: 'ଗେଣ୍ଡୁ ଫୁଲ ମାଳ + ଶୁଭ ତୋରଣ', hi: 'गेंदा माला + शुभ तोरण', en: 'Marigold Garlands + Bells' },
    videoHint: { or: 'ଫୁଲ ବର୍ଷା + ଘଣ୍ଟି ଦୋଳନ', hi: 'पुष्प वर्षा + घंटियाँ', en: 'Marigold Petals + Chimes' },
    suggestedGreeting: 'morning',
    palette: PAL_MORNING_GOLD,
  },
  {
    slug: 'rose_jharokha',
    sceneKind: 'rose_jharokha',
    category: 'nature',
    emoji: '🌹',
    label: { or: 'ଗୋଲାପୀ ଝରୋଖା', hi: 'गुलाबी झरोखा महल', en: 'Rose Palace Jharokha' },
    photoHint: { or: 'ଗୋଲାପ ଓ ମଲ୍ଲୀ ଫୁଲ', hi: 'गुलाब व मोगरा पुष्प', en: 'Rose & Jasmine Blooms' },
    videoHint: { or: 'ଝରୁଥିବା ଗୋଲାପ ପାଖୁଡ଼ା', hi: 'गिरती गुलाब पंखुड़ियाँ', en: 'Floating Rose Petals' },
    suggestedGreeting: 'morning',
    palette: PAL_ROSE_VELVET,
  },
  {
    slug: 'peacock_garden',
    sceneKind: 'peacock_garden',
    category: 'nature',
    emoji: '🦚',
    label: { or: 'ବୃନ୍ଦାବନ ମୟୂର ବଗିଚା', hi: 'वृंदावन मयूर उपवन', en: 'Peacock Kadamba Garden' },
    photoHint: { or: 'ମୟୂରପଙ୍ଖ + କଦମ୍ବ ଫୁଲ', hi: 'मयूर पंख + कदंब पुष्प', en: 'Peacock Crest + Blossoms' },
    videoHint: { or: 'ପକ୍ଷୀ ନୃତ୍ୟ + ସବୁଜ କଣିକା', hi: 'पक्षियों संग हरित किरणें', en: 'Garden Birds + Shimmer' },
    suggestedGreeting: 'afternoon',
    palette: PAL_EMERALD_NATURE,
  },
  {
    slug: 'himalayan_dawn',
    sceneKind: 'himalayan_dawn',
    category: 'morning',
    emoji: '🏔️',
    label: { or: 'ହିମାଳୟ କେଦାରନାଥ', hi: 'हिमालय केदारनाथ प्रातः', en: 'Himalayan Dawn Peaks' },
    photoHint: { or: 'ତୁଷାର ଶିଖର + ଗରୁଡ଼ ପକ୍ଷୀ', hi: 'हिम शिखर + सुनहरी किरण', en: 'Snow Peaks + Soaring Birds' },
    videoHint: { or: 'ମେଘ ଭାସିବା + ଉଡ଼ନ୍ତା ପକ୍ଷୀ', hi: 'तैरते बादल + पक्षी दल', en: 'Drifting Clouds + Eagles' },
    suggestedGreeting: 'morning',
    palette: PAL_LOTUS_AQUA,
  },
  {
    slug: 'sunflower_meadow',
    sceneKind: 'sunflower_meadow',
    category: 'nature',
    emoji: '🌻',
    label: { or: 'ସୂର୍ଯ୍ୟମୁଖୀ ମଧ୍ୟାହ୍ନ', hi: 'सूर्यमुखी सुनहरी दोपहर', en: 'Golden Sunflower Meadow' },
    photoHint: { or: 'ସୂର୍ଯ୍ୟମୁଖୀ ଫୁଲ + ପ୍ରଜାପତି', hi: 'सूर्यमुखी + तितलियाँ', en: 'Sunflowers + Butterflies' },
    videoHint: { or: 'ପବନରେ ଦୋଳାୟମାନ ଫୁଲ', hi: 'हवा में झूमते सूर्यमुखी', en: 'Swaying Blooms + Butterflies' },
    suggestedGreeting: 'afternoon',
    palette: PAL_SUNFLOWER_WARM,
  },
  {
    slug: 'hibiscus_temple',
    sceneKind: 'hibiscus_temple',
    category: 'evening',
    emoji: '🌺',
    label: { or: 'ମନ୍ଦାର ଓ ଜବା କୁସୁମ', hi: 'जवाकुसुम व मंदिर शोभा', en: 'Sacred Hibiscus Velvet' },
    photoHint: { or: 'ନାଲି ମନ୍ଦାର + ମନ୍ଦିର ଘଣ୍ଟି', hi: 'लाल गुड़हल + मंदिर घंटी', en: 'Red Hibiscus + Bells' },
    videoHint: { or: 'ସ୍ୱର୍ଣ୍ଣ ଚମକ + ଫୁଲ ବର୍ଷା', hi: 'स्वर्ण आभा + पुष्प वर्षा', en: 'Warm Embers + Hibiscus' },
    suggestedGreeting: 'evening',
    palette: PAL_DUSK_SINDOOR,
  },
  {
    slug: 'chilika_swans',
    sceneKind: 'chilika_swans',
    category: 'evening',
    emoji: '🦢',
    label: { or: 'ଚିଲିକା ହଂସ ଓ ସୂର୍ଯ୍ୟାସ୍ତ', hi: 'सरोवर हंस व सूर्यास्त', en: 'Golden Lagoon & Swans' },
    photoHint: { or: 'ରାଜହଂସ + ସୁନେଲି ହ୍ରଦ', hi: 'राजहंस + सुनहरी झील', en: 'Gliding Swans + Sunset' },
    videoHint: { or: 'ହଂସ ଗତି + ପକ୍ଷୀ ଫେରିବା', hi: 'हंस तैरते + पक्षी उड़ान', en: 'Drifting Swans + Birds' },
    suggestedGreeting: 'evening',
    palette: PAL_MORNING_GOLD,
  },
  {
    slug: 'bamboo_birds',
    sceneKind: 'bamboo_birds',
    category: 'morning',
    emoji: '🎋',
    label: { or: 'ବାଉଁଶ ବନ ଓ ଚଢ଼େଇ', hi: 'बाँस उपवन व चहकते पक्षी', en: 'Misty Bamboo & Songbirds' },
    photoHint: { or: 'ସବୁଜ ବାଉଁଶ + ପକ୍ଷୀ ଯୋଡ଼ି', hi: 'बाँस की डाल + पक्षी जोड़ा', en: 'Bamboo Stalks + Pair of Birds' },
    videoHint: { or: 'କୁହୁଡ଼ି + ଚଢ଼େଇ କମ୍ପନ', hi: 'झूमते पत्ते + प्रभात कण', en: 'Breeze + Morning Dew Sparkle' },
    suggestedGreeting: 'morning',
    palette: PAL_EMERALD_NATURE,
  },
  {
    slug: 'parijat_blossom',
    sceneKind: 'parijat_blossom',
    category: 'nature',
    emoji: '🌸',
    label: { or: 'ପାରିଜାତ ଓ ଶେଫାଳୀ', hi: 'पारिजात व पुष्प वृष्टि', en: 'Parijat & Cherry Blossom' },
    photoHint: { or: 'ଶେଫାଳୀ ଡାଳ + ଗୋଲାପୀ ଆକାଶ', hi: 'पारिजात डाल + गुलाबी आकाश', en: 'Flowering Branch + Soft Sky' },
    videoHint: { or: 'ଧୀର ଗତିରେ ପାଖୁଡ଼ା ବର୍ଷା', hi: 'धीमी पुष्प वर्षा एनीमेशन', en: 'Slow Falling Blossoms' },
    suggestedGreeting: 'afternoon',
    palette: PAL_ROSE_VELVET,
  },
  {
    slug: 'varanasi_ghat',
    sceneKind: 'varanasi_ghat',
    category: 'evening',
    emoji: '⛵',
    label: { or: 'ଗଙ୍ଗା ଘାଟ ସନ୍ଧ୍ୟା ଆରତୀ', hi: 'काशी गंगा घाट संध्या आरती', en: 'Ganga Ghat Evening Aarti' },
    photoHint: { or: 'ନଦୀରେ ଦୀପ + ଘାଟ ମନ୍ଦିର', hi: 'नदी में दीप + मंदिर घाट', en: 'River Lamps + Temple Ghats' },
    videoHint: { or: 'ଭାସମାନ ଦୀପ + ଜଳ ତରଙ୍ଗ', hi: 'तैरते दीप + नदी लहरें', en: 'Floating Diyas + River Sparkle' },
    suggestedGreeting: 'evening',
    palette: PAL_DUSK_SINDOOR,
  },
  {
    slug: 'tulsi_chaura',
    sceneKind: 'tulsi_chaura',
    category: 'evening',
    emoji: '🪔',
    label: { or: 'ତୁଳସୀ ଚଉରା ସନ୍ଧ୍ୟା ଦୀପ', hi: 'तुलसी चौरा संध्या दीपक', en: 'Tulsi Vrindavan Lamps' },
    photoHint: { or: 'ତୁଳସୀ ମୂଳ + ଜଳନ୍ତା ଦୀପ', hi: 'तुलसी वृंदावन + दीपक', en: 'Tulsi Shrine + Glowing Diyas' },
    videoHint: { or: 'ଦୀପ ଶିଖା + ଆଧ୍ୟାତ୍ମିକ ଜ୍ୟୋତି', hi: 'लहराती लौ + प्रकाश कण', en: 'Flickering Flames + Aura' },
    suggestedGreeting: 'evening',
    palette: PAL_DUSK_SINDOOR,
  },
  {
    slug: 'konark_beach',
    sceneKind: 'konark_beach',
    category: 'morning',
    emoji: '🌴',
    label: { or: 'ବେଳାଭୂମି ଓ ନଡ଼ିଆ ଗଛ', hi: 'समुद्र तट व सुनहरा प्रभात', en: 'Ocean Palms & Golden Dawn' },
    photoHint: { or: 'ସମୁଦ୍ର ଢେଉ + ନଡ଼ିଆ ଗଛ', hi: 'समुद्र लहर + नारियल वृक्ष', en: 'Golden Waves + Palms + Gulls' },
    videoHint: { or: 'ସାଗର ତରଙ୍ଗ + ସାମୁଦ୍ରିକ ପକ୍ଷୀ', hi: 'लहरों की गति + उड़ते पक्षी', en: 'Rolling Surf + Seagulls' },
    suggestedGreeting: 'morning',
    palette: PAL_SUNFLOWER_WARM,
  },
  {
    slug: 'bansuri_plume',
    sceneKind: 'bansuri_plume',
    category: 'nature',
    emoji: '🦚',
    label: { or: 'ମୟୂରପଙ୍ଖ ଓ ବଂଶୀ', hi: 'बांसुरी व मोरपंख दिव्य', en: 'Sacred Flute & Peacock Plume' },
    photoHint: { or: 'ବଂଶୀ + ମୟୂରପଙ୍ଖ ସଜ୍ଜା', hi: 'मुरली + मोरपंख सजावट', en: 'Flute + Iridescent Plume' },
    videoHint: { or: 'ସଙ୍ଗୀତ ସ୍ୱର + ସ୍ୱର୍ଣ୍ଣ ଚମକ', hi: 'मधुर स्वर कण एनीमेशन', en: 'Floating Musical Notes' },
    suggestedGreeting: 'afternoon',
    palette: PAL_EMERALD_NATURE,
  },
  {
    slug: 'sharad_cranes',
    sceneKind: 'sharad_cranes',
    category: 'nature',
    emoji: '🌾',
    label: { or: 'ଶାରଦୀୟ କାଶତଣ୍ଡି ଓ ବକ', hi: 'शरद काश व उड़ते सारस', en: 'Autumn Reeds & Flying Cranes' },
    photoHint: { or: 'କାଶତଣ୍ଡି ଫୁଲ + ବକ ପନ୍ତି', hi: 'कास के फूल + सारस पंक्ति', en: 'White Reeds + Crane V-Flock' },
    videoHint: { or: 'ଆକାଶରେ ବକ ପକ୍ଷୀ ଉଡ଼ାଣ', hi: 'आकाश में सारस उड़ान', en: 'Gliding Cranes + Breeze' },
    suggestedGreeting: 'afternoon',
    palette: PAL_LOTUS_AQUA,
  },
  {
    slug: 'moonlit_jasmine',
    sceneKind: 'moonlit_jasmine',
    category: 'night',
    emoji: '🌙',
    label: { or: 'ଜ୍ୟୋତ୍ସ୍ନା ରାତ୍ରି ଓ ମଲ୍ଲୀ', hi: 'चाँदनी रात व रातरानी', en: 'Silver Moon & Night Jasmine' },
    photoHint: { or: 'ପୂର୍ଣ୍ଣ ଚନ୍ଦ୍ର + ରାତ୍ରି ମଲ୍ଲୀ', hi: 'चाँदनी रात + मोगरा फूल', en: 'Glowing Moon + Night Florals' },
    videoHint: { or: 'ଜୁଳୁଜୁଳିଆ ପୋକ + ତାରା ଚମକ', hi: 'जुगनू + टिमटिमाते तारे', en: 'Fireflies + Twinkling Stars' },
    suggestedGreeting: 'night',
    palette: PAL_NIGHT_COSMIC,
  },
  {
    slug: 'cosmic_nakshatra',
    sceneKind: 'cosmic_nakshatra',
    category: 'night',
    emoji: '🌌',
    label: { or: 'ନକ୍ଷତ୍ର ମଣ୍ଡଳ ଶୁଭ ରାତ୍ରି', hi: 'नक्षत्र आकाश शुभ रात्रि', en: 'Celestial Stars & Nebula' },
    photoHint: { or: 'ତାରା ମଣ୍ଡଳ + ବୈଦିକ ରାତ୍ରି', hi: 'नक्षत्र मंडल + दिव्य आकाश', en: 'Golden Constellations + Stars' },
    videoHint: { or: 'ଖସୁଥିବା ତାରା + ଗତିଶୀଳ ଚନ୍ଦ୍ର', hi: 'टूटता तारा + नक्षत्र गति', en: 'Shooting Stars + Nebula' },
    suggestedGreeting: 'night',
    palette: PAL_NIGHT_COSMIC,
  },
  {
    slug: 'marble_reflection',
    sceneKind: 'marble_reflection',
    category: 'night',
    emoji: '🕌',
    label: { or: 'ମାର୍ବଲ ମହଲ ଚାନ୍ଦିନୀ', hi: 'श्वेत संगमरमर चाँदनी', en: 'Moonlit Marble Pool' },
    photoHint: { or: 'ଚନ୍ଦ୍ର ପ୍ରତିବିମ୍ବ + ଶ୍ୱେତ ତୋରଣ', hi: 'संगमरमर महल + चाँद छाया', en: 'Marble Dome + Still Pool' },
    videoHint: { or: 'ଜଳ ପ୍ରତିବିମ୍ବ + ତାରା ଆଲୋକ', hi: 'जल तरंग + चाँदनी चमक', en: 'Pool Ripples + Moon Sparkle' },
    suggestedGreeting: 'night',
    palette: PAL_NIGHT_COSMIC,
  },
  {
    slug: 'kalash_aarti',
    sceneKind: 'kalash_aarti',
    category: 'evening',
    emoji: '🔥',
    label: { or: 'ମଙ୍ଗଳ କଳସ ଓ ଆଳତି', hi: 'मंगल कलश व आरती दीप', en: 'Sacred Kalash & Temple Lamps' },
    photoHint: { or: 'ପୂର୍ଣ୍ଣ କଳସ + ଆମ୍ବଡାଳ + ଦୀପ', hi: 'मंगल कलश + आम के पत्ते', en: 'Sacred Kalash + Oil Lamps' },
    videoHint: { or: 'ଉଠୁଥିବା ଦୀପ ଶିଖା + ଫୁଲ', hi: 'आरती लौ + स्वर्ण आभा', en: 'Rising Glow + Diya Flames' },
    suggestedGreeting: 'evening',
    palette: PAL_DUSK_SINDOOR,
  },
  // ── Premium designs (kept at the end so the ids of the free designs never change) ──
  {
    slug: 'swarna_mandir',
    sceneKind: 'swarna_mandir',
    category: 'evening',
    emoji: '🌟',
    label: { or: 'ସୁନେଲି ମନ୍ଦିର', hi: 'सुनहरा मंदिर', en: 'Golden Shrine' },
    photoHint: { or: 'ସୁନା ଶିଖର + ଦିବ୍ୟ ଆଲୋକ', hi: 'सुनहरा शिखर + दिव्य प्रकाश', en: 'Golden spire + divine glow' },
    videoHint: { or: 'ଝଲମଲ ସୁନା ଆଲୋକ + ତାରା', hi: 'झिलमिल सुनहरी आभा + तारे', en: 'Shimmering gold + sparkles' },
    suggestedGreeting: 'evening',
    palette: PAL_SWARNA_MAROON,
    premium: true,
  },
  {
    slug: 'rangoli_mandala',
    sceneKind: 'rangoli_mandala',
    category: 'morning',
    emoji: '🏵️',
    label: { or: 'ରଙ୍ଗୋଲି ମଣ୍ଡଳ', hi: 'रंगोली', en: 'Rangoli' },
    photoHint: { or: 'ରଙ୍ଗୀନ ମଣ୍ଡଳ + ଗେଣ୍ଡୁ ଫୁଲ', hi: 'रंगीन मंडल + गेंदा', en: 'Colourful mandala + marigolds' },
    videoHint: { or: 'ଘୂରୁଥିବା ରଙ୍ଗୋଲି', hi: 'घूमती रंगोली', en: 'Turning rangoli' },
    suggestedGreeting: 'morning',
    palette: PAL_RANGOLI_FESTIVE,
    premium: true,
  },
  {
    slug: 'diya_toran',
    sceneKind: 'diya_toran',
    category: 'night',
    emoji: '🪔',
    label: { or: 'ଦୀପ ଓ ତୋରଣ', hi: 'दीया व तोरण', en: 'Diyas & Toran' },
    photoHint: { or: 'ଆମ୍ବ ପତ୍ର ତୋରଣ + ଦୀପ', hi: 'आम के पत्तों का तोरण + दीये', en: 'Mango-leaf toran + diyas' },
    videoHint: { or: 'ଦୀପ ଶିଖା + ଆତସବାଜି', hi: 'दीये की लौ + आतिशबाज़ी', en: 'Diya flames + fireworks' },
    suggestedGreeting: 'night',
    palette: PAL_DIYA_NIGHT,
    premium: true,
  },
];

// Derive strictly aligned category for Sharad Cranes (mapped cleanly into nature filter)
const normalizeFilterCategory = (cat: string): Exclude<ScenicCategoryFilter, 'all'> =>
  cat === 'afternoon' ? 'nature' : (cat as Exclude<ScenicCategoryFilter, 'all'>);

export const PHOTO_SCENIC_FRAMES: readonly ScenicFrameMeta[] = SCENIC_SEEDS.map((seed, idx) => ({
  id: `photo_${String(idx + 1).padStart(2, '0')}_${seed.slug}`,
  number: idx + 1,
  mode: 'photo',
  sceneKind: seed.sceneKind,
  category: normalizeFilterCategory(seed.category),
  emoji: seed.emoji,
  label: seed.label,
  sceneryHint: seed.photoHint,
  suggestedGreeting: seed.suggestedGreeting,
  palette: seed.palette,
  premium: Boolean(seed.premium),
}));

export const VIDEO_SCENIC_FRAMES: readonly ScenicFrameMeta[] = SCENIC_SEEDS.map((seed, idx) => ({
  id: `video_${String(idx + 1).padStart(2, '0')}_${seed.slug}`,
  number: idx + 1,
  mode: 'video',
  sceneKind: seed.sceneKind,
  category: normalizeFilterCategory(seed.category),
  emoji: seed.emoji,
  label: seed.label,
  sceneryHint: seed.videoHint,
  suggestedGreeting: seed.suggestedGreeting,
  palette: seed.palette,
  premium: Boolean(seed.premium),
}));

/** True when the frame is one of the premium designs. */
export function isPremiumScenicFrame(frameId?: string): boolean {
  return Boolean(getScenicFrameById(frameId)?.premium);
}

export function getScenicFrameById(frameId?: string): ScenicFrameMeta | undefined {
  if (!frameId) return undefined;
  return (
    PHOTO_SCENIC_FRAMES.find((f) => f.id === frameId) ||
    VIDEO_SCENIC_FRAMES.find((f) => f.id === frameId)
  );
}
