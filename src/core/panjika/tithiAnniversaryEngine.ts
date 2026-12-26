import {
  calculateOdiaCalendarDay,
  DynamicOdiaDayInfo,
  formatOdiaTimeWindow,
  minutesToHindiTimeStr,
  minutesToOdiaTimeStr,
  NAKSHATRA_HI_MAP,
  NAKSHATRA_OR_MAP,
} from './odia_calendar_engine';
import { calculatePanjika } from './panjika_engine';
import { civilDate, istInstantFromMinutes } from '../astronomy/istTime';

function parseClockMinutes(clockStr: string, fallbackMin: number): number {
  const m = clockStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return fallbackMin;
  let h = parseInt(m[1], 10) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h * 60 + parseInt(m[2], 10);
}

export type TithiOccasionMode = 'janmatithi' | 'shraddha';

export interface TithiAnniversaryResult {
  mode: TithiOccasionMode;
  sourceDateStr: string;
  targetYear: number;
  lunarMonthId: string;
  lunarMonthLabel: { or: string; hi: string; en: string };
  isShukla: boolean;
  tithiNumber: number; // 1..30
  tithiLabel: { or: string; hi: string; en: string };
  nakshatraLabel: { or: string; hi: string; en: string };
  matchedDateStr: string; // YYYY-MM-DD in targetYear
  matchedDayInfo: DynamicOdiaDayInfo;
  observanceWindow: { or: string; hi: string; en: string };
  shastricNote: { or: string; hi: string; en: string };
}

type AnniversaryDay = { info: DynamicOdiaDayInfo; monthName: DynamicOdiaDayInfo['lunarMonthName'] };

/** Days looked at on each side of the source's own day of the year. */
const REACH = 60;

/** The first such day of the civil year; null when the year has none (see vedicTithiAnniversaries). */
export function calculateVedicTithiAnniversary(options: Parameters<typeof vedicTithiAnniversaries>[0]): TithiAnniversaryResult | null {
  return vedicTithiAnniversaries(options)[0] ?? null;
}

/**
 * Computes the Vedic Janmatithi (Hindu Lunar Tithi Birthday) or Annual Pitru Shraddha Tithi
 * across any Gregorian source date (1900–2150) and any target Gregorian year (1900–2150).
 * A civil year holds one such day as a rule; for a day in December or January it can hold two or none.
 * - Janmatithi uses Udaya-Vyapini Tithi in the Nija Lunar Masa.
 * - Pitru Shraddha uses Dharma Sindhu Kutapa/Aparahna (afternoon) Tithi priority in the Nija Lunar Masa.
 */
export function vedicTithiAnniversaries(options: {
  mode: TithiOccasionMode;
  sourceDateStr: string; // YYYY-MM-DD
  targetYear: number; // 1900..2150
  lat: number;
  lon: number;
  editionId?: string;
  stateEn?: string;
}): TithiAnniversaryResult[] {
  const { mode, sourceDateStr, targetYear, lat, lon, editionId = 'drik_panchang', stateEn = 'Delhi' } = options;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sourceDateStr)) return [];
  const [sy, sm, sd] = sourceDateStr.split('-').map(Number);
  if (sy < 1900 || sy > 2150 || sm < 1 || sm > 12 || sd < 1 || sd > 31) return [];
  const clampedTargetYear = Math.max(1900, Math.min(2150, Math.round(targetYear)));

  const srcDate = civilDate(sy, sm - 1, sd);
  // Reject invalid calendar dates like 1995-02-31 that JavaScript Date silently rolls over
  if (
    srcDate.getFullYear() !== sy ||
    srcDate.getMonth() !== sm - 1 ||
    srcDate.getDate() !== sd
  ) {
    return [];
  }
  const srcInfo = calculateOdiaCalendarDay(srcDate, lat, lon, editionId, stateEn);

  const getEffectiveMonthId = (info: DynamicOdiaDayInfo) => info.displayLunarMonthId || info.lunarMonthId;
  const targetMonthId = getEffectiveMonthId(srcInfo);
  const targetIsShukla = srcInfo.isShukla;
  const targetTithiNum = srcInfo.tithiNumber;

  // The day falls near the source's own day of the year: the lunar months move by less than a month
  // against the civil year, and the slow drift of the stars' year is under 4 days in 250 years.
  // One round per lunar year, so a day at the end of December or the start of January is taken in
  // the civil year it really falls in: that year can then hold two such days, or none.
  const nearNewYear = sm >= 11 || sm <= 2;
  const matches: AnniversaryDay[] = [];
  for (const y of nearNewYear ? [clampedTargetYear - 1, clampedTargetYear, clampedTargetYear + 1] : [clampedTargetYear]) {
    const day = anniversaryDayNear(y);
    if (day && day.info.gregorianYear === clampedTargetYear) matches.push(day);
  }
  return matches.map(describe);

  /** The day to keep in the lunar round whose days lie round the source's month and day in `year`. */
  function anniversaryDayNear(year: number): AnniversaryDay | null {
    const days: DynamicOdiaDayInfo[] = [];
    for (let i = -REACH; i <= REACH + 1; i++) {
      days.push(calculateOdiaCalendarDay(civilDate(year, sm - 1, sd + i), lat, lon, editionId, stateEn));
    }
    const before = targetTithiNum === 1 ? 30 : targetTithiNum - 1;
    const after = targetTithiNum === 30 ? 1 : targetTithiNum + 1;
    // Pratipada (1 and 16) can open a month: when it begins during the day before, that day still
    // carries the old month's name, so the month is read from the next day.
    const opensMonth = targetTithiNum === 1 || targetTithiNum === 16;
    let best: AnniversaryDay | null = null;
    let bestScore = 0;
    for (let i = 0; i < days.length - 1; i++) {
      const day = days[i];
      const next = days[i + 1];
      const atSunrise = day.tithiNumber === targetTithiNum;
      const beginsToday = day.tithiNumber === before;
      if (!atSunrise && !beginsToday) continue;
      const named = beginsToday && opensMonth ? next : day;
      if (getEffectiveMonthId(named) !== targetMonthId) continue;
      // Janmatithi and Shraddha are kept in the Nija month, unless the source day was in an Adhika month
      if (named.isAdhikaMasa && !srcInfo.isAdhikaMasa) continue;
      let score = 0;
      if (mode === 'shraddha' && tithiAtAparahna(day) === targetTithiNum) score = atSunrise ? 140 : 120;
      else if (atSunrise) {
        score = mode === 'shraddha' ? 90 : 100;
        // Of two sunrises with the same Tithi the one that also has the Janma Nakshatra
        if (mode === 'janmatithi' && day.panjika.nakshatra.nameKey === srcInfo.panjika.nakshatra.nameKey) score += 25;
      } else if (next.tithiNumber === after) {
        // Kshaya: the Tithi is at no sunrise at all, so the day it begins
        score = 80;
      }
      if (!score) continue;
      if (srcInfo.isAdhikaMasa && named.isAdhikaMasa) score += 200;
      if (score > bestScore) {
        bestScore = score;
        best = { info: day, monthName: named.lunarMonthName };
      }
    }
    return best;
  }

  /** The Tithi in the afternoon, when a Shraddha is given (Dharma Sindhu). */
  function tithiAtAparahna(day: DynamicOdiaDayInfo): number {
    const srMin = parseClockMinutes(day.panjika.sunrise, 360);
    const ssMin = parseClockMinutes(day.panjika.sunset, 1080);
    const span = ssMin > srMin ? ssMin - srMin : 720;
    const at = istInstantFromMinutes({ year: day.gregorianYear, month: day.gregorianMonth, day: day.dayOfMonth }, Math.round(srMin + (span * 10) / 15));
    return calculatePanjika(at, lat, lon).tithi.number;
  }

  function describe({ info: bestMatch, monthName }: AnniversaryDay): TithiAnniversaryResult {
  const TITHI_NAMES_15 = {
    or: ['ପ୍ରତିପଦା', 'ଦ୍ୱିତୀୟା', 'ତୃତୀୟା', 'ଚତୁର୍ଥୀ', 'ପଞ୍ଚମୀ', 'ଷଷ୍ଠୀ', 'ସପ୍ତମୀ', 'ଅଷ୍ଟମୀ', 'ନବମୀ', 'ଦଶମୀ', 'ଏକାଦଶୀ', 'ଦ୍ୱାଦଶୀ', 'ତ୍ରୟୋଦଶୀ', 'ଚତୁର୍ଦ୍ଦଶୀ', 'ପୂର୍ଣ୍ଣିମା'],
    hi: ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा'],
    en: ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'],
  };
  const tithiStep = ((srcInfo.tithiNumber - 1) % 15);
  const isAmavasya = srcInfo.tithiNumber === 30 || (!srcInfo.isShukla && tithiStep === 14);
  const tithiNameOr = isAmavasya ? 'ଅମାବାସ୍ୟା' : TITHI_NAMES_15.or[tithiStep] || 'ପ୍ରତିପଦା';
  const tithiNameHi = isAmavasya ? 'अमावस्या' : TITHI_NAMES_15.hi[tithiStep] || 'प्रतिपदा';
  const tithiNameEn = isAmavasya ? 'Amavasya' : TITHI_NAMES_15.en[tithiStep] || 'Pratipada';

  const tithiLabel = {
    or: isAmavasya ? 'କୃଷ୍ଣ ଅମାବାସ୍ୟା' : `${srcInfo.isShukla ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ'} ପକ୍ଷ ${tithiNameOr}`,
    hi: isAmavasya ? 'कृष्ण अमावस्या' : `${srcInfo.isShukla ? 'शुक्ल' : 'कृष्ण'} पक्ष ${tithiNameHi}`,
    en: isAmavasya ? 'Amavasya' : `${srcInfo.isShukla ? 'Shukla' : 'Krishna'} ${tithiNameEn}`,
  };

  const nakKey = bestMatch.panjika.nakshatra.nameKey;
  const nakshatraLabel = {
    or: NAKSHATRA_OR_MAP[nakKey] || nakKey,
    hi: NAKSHATRA_HI_MAP[nakKey] || nakKey,
    en: nakKey,
  };

  const matchSrMin = parseClockMinutes(bestMatch.panjika.sunrise, 360);
  const matchSsMin = parseClockMinutes(bestMatch.panjika.sunset, 1080);
  const matchSpanMin = matchSsMin > matchSrMin ? matchSsMin - matchSrMin : 720;
  const sunriseOr = minutesToOdiaTimeStr(matchSrMin);
  const sunriseHi = minutesToHindiTimeStr(matchSrMin);
  const isAbhijitGood = bestMatch.panjika.muhurtas?.abhijit?.isAuspicious !== false;
  const fallbackAbhijit = formatOdiaTimeWindow(
    Math.round(matchSrMin + (matchSpanMin * 7) / 15),
    Math.round(matchSrMin + (matchSpanMin * 8) / 15)
  );
  const fallbackVijaya = formatOdiaTimeWindow(
    Math.round(matchSrMin + (matchSpanMin * 10) / 15),
    Math.round(matchSrMin + (matchSpanMin * 11) / 15)
  );
  const kutapaAparahnaWin = formatOdiaTimeWindow(
    Math.round(matchSrMin + (matchSpanMin * 7) / 15),
    Math.round(matchSrMin + (matchSpanMin * 12) / 15)
  );

  const observanceWindow =
    mode === 'janmatithi'
      ? isAbhijitGood
        ? {
            or: `ସୂର୍ଯ୍ୟୋଦୟ (${sunriseOr}) ଓ ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ (${bestMatch.advanceMuhurtas?.abhijit.or || fallbackAbhijit.or})`,
            hi: `सूर्योदय (${sunriseHi}) एवं अभिजित मुहूर्त (${bestMatch.advanceMuhurtas?.abhijit.hi || fallbackAbhijit.hi})`,
            en: `Sunrise (${bestMatch.panjika.sunrise}) & Abhijit Muhurta (${bestMatch.advanceMuhurtas?.abhijit.en || fallbackAbhijit.en})`,
          }
        : {
              or: `ସୂର୍ଯ୍ୟୋଦୟ (${sunriseOr}) ଓ ବିଜୟ ମୁହୂର୍ତ୍ତ (${bestMatch.advanceMuhurtas?.vijaya?.or || fallbackVijaya.or})`,
              hi: `सूर्योदय (${sunriseHi}) एवं विजय मुहूर्त (${bestMatch.advanceMuhurtas?.vijaya?.hi || fallbackVijaya.hi})`,
              en: `Sunrise (${bestMatch.panjika.sunrise}) & Vijaya Muhurta (${bestMatch.advanceMuhurtas?.vijaya?.en || fallbackVijaya.en})`,
            }
      : {
          or: `କୁତପ ଓ ଅପରାହ୍ନ ଶ୍ରାଦ୍ଧ କାଳ (${kutapaAparahnaWin.or})`,
          hi: `कुतप एवं अपराह्न श्राद्ध वेला (${kutapaAparahnaWin.hi})`,
          en: `Kutapa & Aparahna Shraddha Kala (${kutapaAparahnaWin.en})`,
        };

  const shastricNote =
    mode === 'janmatithi'
      ? {
          or: 'ପରମ୍ପରାରେ ଏହି ଦିନ କୁଳଦେବତାଙ୍କ ପୂଜା, ବଡ଼ମାନଙ୍କ ଆଶୀର୍ବାଦ ଓ ଅନ୍ନଦାନ କରାଯାଏ।',
          hi: 'परंपरा में इस दिन कुलदेवता की पूजा, बड़ों का आशीर्वाद, तिलक-आरती और अन्नदान किया जाता है।',
          en: 'By custom this day is kept with a Kuladevata puja, the blessings of elders, a lamp and giving food.',
        }
      : {
          or: 'ଧର୍ମସିନ୍ଧୁ ଅନୁସାରେ ବାର୍ଷିକ ଏକୋଦ୍ଦିଷ୍ଟ/ପାର୍ବଣ ଶ୍ରାଦ୍ଧ ଅପରାହ୍ନ ବ୍ୟାପିନୀ ତିଥିରେ ତିଳ-ତର୍ପଣ ଓ ବ୍ରାହ୍ମଣ ଭୋଜନ ସହ ବିଧେୟ।',
          hi: 'धर्मसिंधु के अनुसार वार्षिक एकोद्दिष्ट/पार्वण श्राद्ध अपराह्न-व्यापिनी तिथि में तर्पण, पिण्डदान व अन्नदान सहित करें।',
          en: 'Per Dharma Sindhu, observe Annual Pitru Shraddha during Aparahna Kala with Tila-Tarpana, Pindadana, and feeding the needy.',
        };

  return {
    mode,
    sourceDateStr,
    targetYear: clampedTargetYear,
    lunarMonthId: targetMonthId,
    lunarMonthLabel: monthName,
    isShukla: targetIsShukla,
    tithiNumber: targetTithiNum,
    tithiLabel,
    nakshatraLabel,
    matchedDateStr: bestMatch.dateStr,
    matchedDayInfo: bestMatch,
    observanceWindow,
    shastricNote,
  };
  }
}

export interface PujaSamagriKit {
  id: string;
  title: { or: string; hi: string; en: string };
  tithiHint: { or: string; hi: string; en: string };
  sankalpaDeity: { or: string; hi: string; en: string };
  items: Array<{ or: string; hi: string; en: string }>;
  vidhiSteps: Array<{ or: string; hi: string; en: string }>;
}

export const FESTIVAL_PUJA_SAMAGRI_KITS: readonly PujaSamagriKit[] = [
  {
    id: 'ganesh_chaturthi',
    title: { or: 'ଶ୍ରୀ ଗଣେଶ ପୂଜା ସାମଗ୍ରୀ ଓ ସଂକଳ୍ପ', hi: 'श्री गणेश पूजा सामग्री एवं संकल्प', en: 'Sri Ganesha Puja Samagri & Sankalpa' },
    tithiHint: { or: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଚତୁର୍ଥୀ / ସମସ୍ତ ଶୁଭାରମ୍ଭ', hi: 'भाद्रपद शुक्ल चतुर्थी / सर्व शुभ कार्य', en: 'Bhadrapada Shukla Chaturthi & Auspicious Starts' },
    sankalpaDeity: { or: 'ଶ୍ରୀ ସିଦ୍ଧିବିନାୟକ ମହାଗଣପତି ପ୍ରୀତ୍ୟର୍ଥେ', hi: 'श्री सिद्धिविनायक महागणपति प्रीत्यर्थं', en: 'Sri Siddhivinayaka Mahaganapati Prityartham' },
    items: [
      { or: '୨୧ଟି ଦୁବ (୩ ବା ୫ ପତ୍ର ଥିବା) ଓ ଲାଲ୍ ମନ୍ଦାର ଫୁଲ; ତୁଳସୀ ନୁହେଁ', hi: '२१ दूर्वा (३ या ५ पत्ती वाली) एवं लाल गुड़हल; तुलसी नहीं', en: '21 durva sprigs (with 3 or 5 blades) & red hibiscus; no tulsi' },
      { or: 'ହଳଦୀ, ଚନ୍ଦନ, ସିନ୍ଦୂର ଓ ଅକ୍ଷତ (ଅଭଙ୍ଗା ଅରୁଆ ଚାଉଳ)', hi: 'हल्दी, चंदन, सिंदूर एवं अक्षत (बिना टूटे चावल)', en: 'Turmeric, sandalwood paste, sindoor & unbroken rice (akshata)' },
      { or: 'ମୋଦକ / ଲଡ଼ୁ (୫ ବା ୨୧ଟି), ନଡ଼ିଆ ଓ କଦଳୀ', hi: 'मोदक / लड्डू (५ या २१), नारियल व केला', en: 'Modak / laddu (5 or 21), coconut & bananas' },
      { or: 'ପାନ ପତ୍ର, ଗୁଆ, ପଇତା, ଘିଅ ଦୀପ ଓ କର୍ପୂର', hi: 'पान के पत्ते, सुपारी, जनेऊ, घी का दीपक व कपूर', en: 'Betel leaves, betel nuts, sacred thread, ghee lamp & camphor' },
    ],
    vidhiSteps: [
      { or: 'ଆଚମନ ଓ ପବିତ୍ରୀକରଣ ପରେ ଘିଅ ଦୀପ ଜାଳନ୍ତୁ।', hi: 'आचमन व पवित्रीकरण के बाद घी का दीपक जलाएँ।', en: 'Do achamana and purification, then light the ghee lamp.' },
      { or: 'ହାତରେ ଜଳ-ଅକ୍ଷତ ନେଇ ନାମ ଓ ଗୋତ୍ର କହି ସଂକଳ୍ପ କରନ୍ତୁ।', hi: 'हाथ में जल-अक्षत लेकर नाम व गोत्र बोलकर संकल्प करें।', en: 'Holding water and akshata, say your name and gotra and make the sankalpa.' },
      { or: 'ଷୋଡ଼ଶୋପଚାର ପୂଜା କରି ୨୧ ଦୁବ, ସିନ୍ଦୂର ଓ ମୋଦକ ଅର୍ପଣ କରନ୍ତୁ, ତା’ପରେ କର୍ପୂର ଆଳତି।', hi: 'षोडशोपचार पूजन कर २१ दूर्वा, सिंदूर व मोदक चढ़ाएँ, फिर कपूर से आरती।', en: 'Do the 16-step puja, offer 21 durva, sindoor and modak, then camphor aarti.' },
    ],
  },
  {
    id: 'lakshmi_diwali',
    title: { or: 'ମହାଲକ୍ଷ୍ମୀ ଦୀପାବଳି / ଗୁରୁବାର ପୂଜା କିଟ୍', hi: 'महालक्ष्मी दीपावली / गुरुवार पूजा किट', en: 'Mahalakshmi Deepavali & Prosperity Puja Kit' },
    tithiHint: { or: 'କାର୍ତ୍ତିକ ଅମାବାସ୍ୟା / ମାର୍ଗଶୀର ଗୁରୁବାର', hi: 'कार्तिक अमावस्या / गुरुवार व्रत', en: 'Kartika Amavasya (Diwali) & Auspicious Thursdays' },
    sankalpaDeity: { or: 'ଶ୍ରୀ ମହାଲକ୍ଷ୍ମୀ-କୁବେର-ଗଣପତି ପ୍ରୀତ୍ୟର୍ଥେ', hi: 'श्री महालक्ष्मी-कुबेर-गणपति प्रीत्यर्थं', en: 'Sri Mahalakshmi-Kubera-Ganapati Prityartham' },
    items: [
      { or: 'ପଦ୍ମ ଫୁଲ, ଗୋଲାପ, କମଳଗଟ୍ଟା ଓ ହଳଦିଆ କଉଡ଼ି (୫/୧୧ଟି)', hi: 'कमल पुष्प, गुलाब, कमलगट्टा एवं पीली कौड़ी (५/११)', en: 'Lotus flowers, roses, kamalgatta seeds & yellow cowries (5/11)' },
      { or: 'କଳସ, ଆମ୍ବ ଡାଳ, ନଡ଼ିଆ ଓ ଲାଲ୍ ବସ୍ତ୍ର', hi: 'कलश, आम के पत्ते, नारियल एवं लाल वस्त्र', en: 'Kalash, mango leaves, coconut & red cloth' },
      { or: 'ଧାନ କେଣ୍ଡା, ଖଇ-ବତାସା, କ୍ଷୀରି ଓ ମିଠା ଭୋଗ', hi: 'धान की बाली, खील-बताशे, खीर व मिठाई', en: 'Paddy stalks, puffed paddy & batasha, kheer & sweets' },
      { or: 'ମାଟି ଦୀପ (୧୧, ୨୧ ବା ଅଧିକ), ରାଶି/ସୋରିଷ ତେଲ ଓ ଗାଈ ଘିଅ', hi: 'मिट्टी के दीपक (११, २१ या अधिक), तिल/सरसों तेल व गाय का घी', en: 'Clay diyas (11, 21 or more), sesame/mustard oil & cow ghee' },
    ],
    vidhiSteps: [
      { or: 'ଅମାବାସ୍ୟା ସନ୍ଧ୍ୟାରେ (ପ୍ରଦୋଷ ବା ସ୍ଥିର ଲଗ୍ନ) ପୂର୍ବ ବା ଉତ୍ତର ମୁଖ ହୋଇ ବସନ୍ତୁ; ଗଣେଶଙ୍କ ଡାହାଣରେ ଲକ୍ଷ୍ମୀଙ୍କୁ ରଖନ୍ତୁ।', hi: 'अमावस्या की शाम (प्रदोष या स्थिर लग्न) पूर्व या उत्तर मुख बैठें; गणेशजी के दाहिने लक्ष्मीजी को रखें।', en: 'On Amavasya evening (pradosha or a sthira lagna) sit facing east or north; keep Lakshmi on Ganesha’s right.' },
      { or: 'ଗଣେଶ ଓ କଳସ ପୂଜା ପରେ ଶ୍ରୀସୂକ୍ତ ପାଠ ସହ ପଦ୍ମ ଫୁଲ ଅର୍ପଣ କରନ୍ତୁ।', hi: 'गणेश व कलश पूजन के बाद श्रीसूक्त पाठ के साथ कमल पुष्प चढ़ाएँ।', en: 'Worship Ganesha and the kalash, then offer lotus flowers with the Sri Sukta.' },
      { or: 'ବହି-ଖାତା ଓ ତିଜୋରୀ ପୂଜା କରି ଘର ଦୁଆର ଓ ଅଗଣାରେ ଦୀପ ଜାଳନ୍ତୁ।', hi: 'बही-खाता व तिजोरी का पूजन कर घर के द्वार व आँगन में दीप जलाएँ।', en: 'Worship the account books and the safe, then light diyas at the door and courtyard.' },
    ],
  },
  {
    id: 'durga_navaratri',
    title: { or: 'ଶାରଦୀୟ / ଚୈତ୍ର ନବରାତ୍ରୀ ଦୁର୍ଗା ପୂଜା କିଟ୍', hi: 'नवरात्रि घटस्थापना एवं दुर्गा पूजा किट', en: 'Navaratri Kalasha Sthapana & Durga Puja Kit' },
    tithiHint: { or: 'ପ୍ରତିପଦା ଘଟସ୍ଥାପନା ରୁ ମହାନବମୀ', hi: 'प्रतिपदा घटस्थापना से महानवमी', en: 'Pratipada Ghatasthapana through Maha Navami' },
    sankalpaDeity: { or: 'ଶ୍ରୀ ଜଗଦମ୍ବା ମହାଦୁର୍ଗା ପ୍ରୀତ୍ୟର୍ଥେ', hi: 'श्री जगदम्बा नवदुर्गा प्रीत्यर्थं', en: 'Sri Jagadamba Navadurga Prityartham' },
    items: [
      { or: 'ମାଟି ପାତ୍ର, ଯଅ (ବା ସପ୍ତଧାନ୍ୟ), ଗଙ୍ଗାଜଳ ଓ କଳସ', hi: 'मिट्टी का पात्र, जौ (या सप्तधान्य), गंगाजल एवं कलश', en: 'Earthen pot, barley (or seven grains), Gangajal & a kalash' },
      { or: 'ଲାଲ୍ ଚୁନରୀ, ଲାଲ୍ ଫୁଲ, ସିନ୍ଦୂର, ଅଳତା, ଚୁଡ଼ି ଓ ଶୃଙ୍ଗାର ସାମଗ୍ରୀ; ଦୁବ ନୁହେଁ', hi: 'लाल चुनरी, लाल फूल, सिंदूर, आलता, चूड़ी व शृंगार सामग्री; दूर्वा नहीं', en: 'Red chunari, red flowers, sindoor, alta, bangles & shringar items; no durva' },
      { or: 'ଅଖଣ୍ଡ ଦୀପ, ଲବଙ୍ଗ-କର୍ପୂର, ଗୁଗୁଳ ଧୂପ ଓ ନୈବେଦ୍ୟ (ଫଳ, ପଞ୍ଚମେବା)', hi: 'अखंड दीपक, लौंग-कपूर, गुग्गुल धूप व नैवेद्य (फल, पंचमेवा)', en: 'Akhand lamp, cloves & camphor, guggul incense & naivedya (fruit, five dry fruits)' },
    ],
    vidhiSteps: [
      { or: 'ସକାଳେ ବା ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତରେ ଯଅ ବୁଣି ଘଟସ୍ଥାପନା କରନ୍ତୁ।', hi: 'प्रातः या अभिजित मुहूर्त में जौ बोकर घटस्थापना करें।', en: 'In the morning or in Abhijit muhurta, sow the barley and set up the kalash.' },
      { or: 'ଅଖଣ୍ଡ ଦୀପ ଜାଳି କବଚ, ଅର୍ଗଳା, କୀଳକ ଓ ଦୁର୍ଗା ସପ୍ତଶତୀ ପାଠ କରନ୍ତୁ।', hi: 'अखंड दीप जलाकर कवच, अर्गला, कीलक व दुर्गा सप्तशती का पाठ करें।', en: 'Light the akhand lamp and read the Kavacha, Argala, Kilaka and Durga Saptashati.' },
    ],
  },
  {
    id: 'shivaratri_rudra',
    title: { or: 'ମହାଶିବରାତ୍ରି / ଶ୍ରାବଣ ସୋମବାର ରୁଦ୍ରାଭିଷେକ କିଟ୍', hi: 'महाशिवरात्रि / श्रावण रुद्राभिषेक किट', en: 'Maha Shivaratri & Shravana Rudrabhishekam Kit' },
    tithiHint: { or: 'ଫାଲ୍ଗୁନ କୃଷ୍ଣ ଚତୁର୍ଦ୍ଦଶୀ / ସୋମବାର ଓ ପ୍ରଦୋଷ', hi: 'फाल्गुन कृष्ण चतुर्दशी / सोमवार व प्रदोष', en: 'Maha Shivaratri, Shravana Mondays & Pradosha Vrata' },
    sankalpaDeity: { or: 'ଶ୍ରୀ ସାମ୍ବସଦାଶିବ ମହାରୁଦ୍ର ପ୍ରୀତ୍ୟର୍ଥେ', hi: 'श्री साम्बसदाशिव महारुद्र प्रीत्यर्थं', en: 'Sri Samba-Sadashiva Maharudra Prityartham' },
    items: [
      { or: 'ଅଖଣ୍ଡ ତିନିପତ୍ର ବେଲପତ୍ର (୧୧/୨୧/୧୦୮), ଧତୁରା, ଅରଖ ଫୁଲ ଓ ଶମୀ ପତ୍ର; କେତକୀ ନୁହେଁ', hi: 'अखंड तीन पत्ती बेलपत्र (११/२१/१०८), धतूरा, आक के फूल व शमी पत्र; केतकी नहीं', en: 'Whole three-leaf bilva (11/21/108), dhatura, aak flowers & shami leaves; no ketaki' },
      { or: 'ପଞ୍ଚାମୃତ (କଞ୍ଚା କ୍ଷୀର, ଦହି, ଘିଅ, ମହୁ, ଚିନି) ଓ ଗଙ୍ଗାଜଳ', hi: 'पंचामृत (कच्चा दूध, दही, घी, शहद, शक्कर) व गंगाजल', en: 'Panchamrita (raw milk, curd, ghee, honey, sugar) & Gangajal' },
      { or: 'ଭସ୍ମ, ଧଳା ଚନ୍ଦନ, କଳା ରାଶି ଓ ଋତୁଫଳ', hi: 'भस्म, सफेद चंदन, काले तिल एवं ऋतुफल', en: 'Bhasma, white sandalwood, black sesame & seasonal fruit' },
    ],
    vidhiSteps: [
      { or: 'ଉତ୍ତର ମୁଖ ହୋଇ ଶିବଲିଙ୍ଗରେ ଜଳ ଓ ପଞ୍ଚାମୃତ ଅଭିଷେକ କରନ୍ତୁ।', hi: 'उत्तर मुख होकर शिवलिंग पर जल व पंचामृत से अभिषेक करें।', en: 'Facing north, bathe the Shivalinga with water and panchamrita.' },
      { or: '“ଓଁ ନମଃ ଶିବାୟ” ଓ ମହାମୃତ୍ୟୁଞ୍ଜୟ ଜପ କରି ବେଲପତ୍ରର ଚିକ୍କଣ ପାଖ ତଳକୁ ରଖି ଅର୍ପଣ କରନ୍ତୁ।', hi: '“ॐ नमः शिवाय” व महामृत्युंजय जप करते हुए बेलपत्र चिकनी ओर नीचे रखकर चढ़ाएँ।', en: 'Chanting Om Namah Shivaya and the Mahamrityunjaya, offer bilva smooth side down.' },
    ],
  },
  {
    id: 'satyanarayana_puja',
    title: { or: 'ଶ୍ରୀ ସତ୍ୟନାରାୟଣ ବ୍ରତ ପୂଜା ସାମଗ୍ରୀ ଓ ସଂକଳ୍ପ', hi: 'श्री सत्यनारायण व्रत कथा पूजा किट', en: 'Sri Satyanarayana Vrata Puja Samagri Kit' },
    tithiHint: { or: 'ପୂର୍ଣ୍ଣିମା, ସଂକ୍ରାନ୍ତି ଓ ଗୃହପ୍ରବେଶ', hi: 'पूर्णिमा, संक्रांति एवं गृहप्रवेश', en: 'Purnima, Sankranti & Family Milestones' },
    sankalpaDeity: { or: 'ଶ୍ରୀ ଲକ୍ଷ୍ମୀ-ସତ୍ୟନାରାୟଣ ମହାବିଷ୍ଣୁ ପ୍ରୀତ୍ୟର୍ଥେ', hi: 'श्री लक्ष्मी-सत्यनारायण महाविष्णु प्रीत्यर्थं', en: 'Sri Lakshmi-Satyanarayana Mahavishnu Prityartham' },
    items: [
      { or: 'ତୁଳସୀ ପତ୍ର, ହଳଦିଆ ଫୁଲ, ଶାଳଗ୍ରାମ / ବିଷ୍ଣୁ ପ୍ରତିମା ଓ ପଞ୍ଚାମୃତ', hi: 'तुलसी दल, पीले फूल, शालिग्राम / विष्णु प्रतिमा व पंचामृत', en: 'Tulsi leaves, yellow flowers, shaligram / Vishnu image & panchamrita' },
      { or: 'ସପାଦ (୧¼ ଭାଗ) ପ୍ରସାଦ: ଗହମ ଅଟା (ବା ସୁଜି), ଘିଅ, କଦଳୀ, କ୍ଷୀର ଓ ଚିନି/ଗୁଡ଼', hi: 'सवाया (१¼ भाग) प्रसाद: गेहूँ का आटा (या सूजी), घी, केला, दूध व शक्कर/गुड़', en: 'Sapada prasad (1¼ measures): wheat flour (or semolina), ghee, banana, milk & sugar/jaggery' },
      { or: 'କଳସ, ନଡ଼ିଆ, କଦଳୀ ଗଛ ବା ପତ୍ର, ପାନ-ଗୁଆ ଓ ହଳଦିଆ ବସ୍ତ୍ର', hi: 'कलश, नारियल, केले के खंभे या पत्ते, पान-सुपारी एवं पीला वस्त्र', en: 'Kalash, coconut, banana stems or leaves, betel leaves/nuts & yellow cloth' },
    ],
    vidhiSteps: [
      { or: 'ଗଣେଶ ଓ ନବଗ୍ରହ ପୂଜା ପରେ ଶ୍ରୀସତ୍ୟନାରାୟଣଙ୍କ ଆବାହନ କରନ୍ତୁ।', hi: 'गणेश व नवग्रह पूजन के बाद श्रीसत्यनारायण का आवाहन करें।', en: 'After worshipping Ganesha and the Navagraha, invoke Sri Satyanarayana.' },
      { or: '୫ ଅଧ୍ୟାୟ ବ୍ରତ କଥା ଶୁଣି ତୁଳସୀ ସହ ପ୍ରସାଦ ଅର୍ପଣ କରନ୍ତୁ।', hi: 'पाँच अध्याय की कथा सुनकर तुलसी दल के साथ प्रसाद चढ़ाएँ।', en: 'Hear the five chapters of the katha and offer the prasad with tulsi.' },
    ],
  },
];
