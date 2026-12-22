import { BirthChartData, PlanetName, ZodiacSign } from '../../types/jataka';
import { calculatePlanetaryPositions } from '../astronomy/ephemeris';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { NAKSHATRA_NAMES } from '../panjika/panjika_engine';
import {
  NAKSHATRA_NAMES_TRILINGUAL,
  TITHI_NAMES_TRILINGUAL,
  formatHouseOrdinal,
  getLocalizedPlanet,
  getLocalizedSign
} from './jataka_localization';
import { DASHA_MATTERS, DAY_CLASS, HOUSE_MATTERS, TARA_WORDS, WEEKDAY_LORD_SIGNS, moonHouseWords } from './traditionWords';

export interface YearlyDayForecast {
  dateStr: string;
  dayIndex: number;
  weekday: number;
  tithiName: string;
  tithiNumber: number;
  paksha: 'Shukla' | 'Krishna';
  nakshatra: string;
  nakshatraPada: number;
  yoga: string;
  karana: string;
  moonSign: ZodiacSign;
  maha: PlanetName;
  antar: PlanetName;
  prat: PlanetName;
  sook: PlanetName;
  taraType: string;
  taraGood: boolean;
  chandraHouse: number;
  /** Moon in a good sign from the birth Moon; Tithi neither Rikta nor Amavasya. */
  moonGood: boolean;
  tithiGood: boolean;
  /** How many of the three (Tara, Moon, Tithi) are good at sunrise: 0 to 3. */
  goodCount: number;
  /** The count as a class: 3, 2, 1, 0 good; 'Avoid' = Ashtama Chandra. */
  rating: 'Excellent' | 'Good' | 'Average' | 'Caution' | 'Avoid';
  luckyColor: { en: string; hi: string; or: string; hex: string };
  luckyNumber: number;
  luckyDirection: { en: string; hi: string; or: string };
  bestTimeWindow: string;
  avoidTimeWindow: string;
  whatToDo: { en: string; hi: string; or: string };
  whatToAvoid: { en: string; hi: string; or: string };
  headline: { en: string; hi: string; or: string };
  detail: { en: string; hi: string; or: string };
  /** The four facts behind the day: running dasha, Tara, Moon and Tithi. */
  dashaFact: { en: string; hi: string; or: string };
  taraFact: { en: string; hi: string; or: string };
  moonFact: { en: string; hi: string; or: string };
  tithiFact: { en: string; hi: string; or: string };
  remedy: { en: string; hi: string; or: string };
}

export interface TajikaTransitNote {
  planet: PlanetName;
  transitSign: ZodiacSign;
  houseFromMoon: number;
  houseFromLagna: number;
  verdict: { en: string; hi: string; or: string };
  isFavorable: boolean;
}

export interface TajikaVarshaphalaSummary {
  targetYear: number;
  ageCompleted: number;
  munthaSignIndex: number;
  munthaSign: ZodiacSign;
  munthaHouseFromLagna: number;
  munthaLord: PlanetName;
  munthaHouseInterpretation: { en: string; hi: string; or: string };
  yearMaha: PlanetName;
  yearAntar: PlanetName;
  majorTransits: TajikaTransitNote[];
}

export interface LifetimeDashaPhase {
  planet: PlanetName;
  startDate: string;
  endDate: string;
  durationYears: number;
  ageStart: number;
  ageEnd: number;
  natalHouse: number;
  natalSign: ZodiacSign;
  dignity: string;
  shadbalaPct: number;
  topAntars: { planet: PlanetName; startDate: string; endDate: string }[];
  whatHappens: { en: string; hi: string; or: string };
  /** What the house of the dasha planet stands for in the tradition. */
  houseMatters: { en: string; hi: string; or: string };
}

export interface YearlyForecastSummary {
  startDate: string;
  totalDays: number;
  excellent: number;
  good: number;
  average: number;
  caution: number;
  avoid: number;
  /** Months with the most days on which all three are good. */
  bestMonths: { month: string; goodDays: number }[];
  /** The first days on which all three are good, and the first days of Ashtama Chandra. */
  bestDays: YearlyDayForecast[];
  toughDays: YearlyDayForecast[];
  days: YearlyDayForecast[];
}

const SIGN_NAMES: ZodiacSign[] = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrischika','Dhanu','Makara','Kumbha','Meena'];
const YOGA_NAMES = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shoola','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyan','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const TITHI_NAMES = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima'];
const REMEDY: Record<string, { en: string; hi: string; or: string }> = {
  Surya: { en:'Offer water to Surya, chant Om Suryaya Namah 11x', hi:'सूर्य को जल अर्पित करें, ॐ सूर्याय नमः ११ बार', or:'ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ପଣ କରନ୍ତୁ, ଓଁ ସୂର୍ଯ୍ୟାୟ ନମଃ ୧୧ ଥର' },
  Chandra: { en:'Offer milk to Shivlinga, chant Om Somaya Namah', hi:'शिवलिंग पर दूध चढ़ाएं, ॐ सोमाय नमः जपें', or:'ଶିବଲିଙ୍ଗରେ କ୍ଷୀର ଅର୍ପଣ କରନ୍ତୁ, ଓଁ ସୋମାୟ ନମଃ ଜପ କରନ୍ତୁ' },
  Mangala: { en:'Chant Hanuman Chalisa, donate red lentils', hi:'हनुमान चालीसा पढ़ें, मसूर दाल दान करें', or:'ହନୁମାନ ଚାଳିଶା ପଢ଼ନ୍ତୁ, ମସୁର ଡାଲି ଦାନ କରନ୍ତୁ' },
  Budha: { en:'Chant Om Budhaya Namah, feed green fodder to cow', hi:'ॐ बुधाय नमः जपें, गाय को हरा चारा खिलाएं', or:'ଓଁ ବୁଧାୟ ନମଃ ଜପ କରନ୍ତୁ, ଗାଈକୁ ସବୁଜ ଚାରା ଖୁଆନ୍ତୁ' },
  Guru: { en:'Worship Lord Vishnu / Guru, donate yellow gram', hi:'भगवान विष्णु व गुरु पूजन, चना दाल दान करें', or:'ଶ୍ରୀବିଷ୍ଣୁ ଓ ଗୁରୁ ପୂଜା, ବୁଟ ଡାଲି ଦାନ କରନ୍ତୁ' },
  Shukra: { en:'Offer white flowers to Lakshmi, keep clothes clean', hi:'लक्ष्मी को श्वेत पुष्प, वस्त्र स्वच्छ रखें', or:'ଲକ୍ଷ୍ମୀଙ୍କୁ ଧଳା ଫୁଲ, ବସ୍ତ୍ର ପରିଷ୍କାର ରଖନ୍ତୁ' },
  Shani: { en:'Light mustard-oil lamp, chant Om Sham Shanicharaya Namah', hi:'सरसों का दीप जलाएं, ॐ शं शनैश्चराय नमः जपें', or:'ସୋରିଷ ତେଲ ଦୀପ ଜାଳନ୍ତୁ, ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ ଜପ କରନ୍ତୁ' },
  Rahu: { en:'Donate black sesame, chant Om Rahave Namah', hi:'काले तिल दान करें, ॐ राहवे नमः जपें', or:'କଳା ରାଶି ଦାନ କରନ୍ତୁ, ଓଁ ରାହବେ ନମଃ ଜପ କରନ୍ତୁ' },
  Ketu: { en:'Feed dogs, chant Om Ketave Namah, meditate', hi:'कुत्तों को रोटी दें, ॐ केतवे नमः व ध्यान करें', or:'କୁକୁରଙ୍କୁ ରୁଟି ଦିଅନ୍ତୁ, ଓଁ କେତବେ ନମଃ ଓ ଧ୍ୟାନ କରନ୍ତୁ' },
};
function norm360(d: number): number { let x = d % 360; if (x < 0) x += 360; return x; }
function dsOfUTC(d: Date): string { return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; }

export function findDashaOnDate(dashas: any[], date: Date): { maha: PlanetName; antar: PlanetName; prat: PlanetName; sook: PlanetName } {
  // Use midday UTC of the civil calendar day to avoid DST or local timezone boundary mismatches
  const t = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0);
  const boundsOf = (p: any): [number, number] => {
    const s = typeof p.startMs === 'number' ? p.startMs : Date.parse(p.startDate + 'T00:00:00Z');
    const e = typeof p.endMs === 'number' ? p.endMs : Date.parse(p.endDate + 'T23:59:59Z');
    return [s, e];
  };
  let maha: PlanetName = dashas[0]?.planet ?? 'Guru';
  let antar: PlanetName = dashas[0]?.subDashas?.[0]?.planet ?? 'Guru';
  let prat: PlanetName = dashas[0]?.subDashas?.[0]?.subDashas?.[0]?.planet ?? 'Guru';
  let sook: PlanetName = dashas[0]?.subDashas?.[0]?.subDashas?.[0]?.subDashas?.[0]?.planet ?? 'Guru';
  for (const d of dashas) {
    const [s, e] = boundsOf(d);
    if (t < s || t > e) continue;
    maha = d.planet;
    for (const a of d.subDashas ?? []) {
      const [as, ae] = boundsOf(a);
      if (t < as || t > ae) continue;
      antar = a.planet;
      for (const p of a.subDashas ?? []) {
        const [ps, pe] = boundsOf(p);
        if (t < ps || t > pe) continue;
        prat = p.planet;
        for (const q of p.subDashas ?? []) {
          const [qs, qe] = boundsOf(q);
          if (t >= qs && t <= qe) { sook = q.planet; break; }
        }
        break;
      }
      break;
    }
    break;
  }
  return { maha, antar, prat, sook };
}

function fmtMinToHHMM(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Classical Vedic Rahu Kaal 1/8th daylight slots [Sun=8, Mon=2, Tue=7, Wed=5, Thu=6, Fri=4, Sat=3]
const RAHU_KAAL_SLOT_BY_WEEKDAY = [8, 2, 7, 5, 6, 4, 3];

export function calculateYearlyForecast(
  natalMoonSignIndex: number,
  natalMoonNakIndex: number,
  dashas: any[],
  startDate: Date = new Date(),
  latitude: number = 20.2961,
  longitude: number = 85.8245,
  tzOffsetHours: number = 5.5,
  numDays: number = 365
): YearlyForecastSummary {
  const days: YearlyDayForecast[] = [];
  const startY = startDate.getFullYear();
  const startM = startDate.getMonth();
  const startD = startDate.getDate();
  const startUTC = new Date(Date.UTC(startY, startM, startD));
  const span = 360 / 27;
  const totalCount = Math.max(1, Math.min(366, Math.round(numDays)));

  for (let i = 0; i < totalCount; i++) {
    // DST-safe civil calendar day stepping in UTC
    const d = new Date(Date.UTC(startY, startM, startD + i));
    // Everything of a day is read at its own sunrise at the birth place (Udaya Tithi)
    const tzOffsetMs = Math.round((Number.isFinite(tzOffsetHours) ? tzOffsetHours : 5.5) * 3600000);
    const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - tzOffsetMs;
    const solar = getLocalSolarDayInfo(new Date(midnight + 6 * 3600000), latitude, longitude, tzOffsetHours);
    const sr = Number.isFinite(solar.sunriseMinutes) ? solar.sunriseMinutes : 360;
    const ss = solar.sunsetMinutes > sr ? solar.sunsetMinutes : sr + 720;
    const posInstant = new Date(midnight + sr * 60000);
    const pos = calculatePlanetaryPositions(posInstant);
    const sunLong = norm360(pos.sun);
    const moonLong = norm360(pos.moon);
    const diff = norm360(moonLong - sunLong);
    const tithiNumber = Math.min(30, Math.floor(diff / 12) + 1);
    const paksha: 'Shukla' | 'Krishna' = tithiNumber <= 15 ? 'Shukla' : 'Krishna';
    const nakIdx = Math.floor(moonLong / span) % 27;
    const nakPada = Math.floor(((moonLong / span) % 1) * 4) + 1;
    const yoga = YOGA_NAMES[Math.floor(norm360(sunLong + moonLong) / span) % 27];
    const karIdx = Math.floor(diff / 6);
    const karana = karIdx === 0 ? 'Kintughna' : karIdx >= 57 ? ['Shakuni','Chatushpada','Naga','Kintughna'][karIdx-57] : ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'][(karIdx-1)%7];
    const moonSignIdx = Math.floor(moonLong / 30) % 12;
    const dd = findDashaOnDate(dashas, d);
    const taraNum = ((nakIdx - natalMoonNakIndex) % 27 + 27) % 27 + 1;
    const tara = TARA_WORDS[(taraNum - 1) % 9];
    const taraGood = tara.good;
    const taraType = tara.type;
    const chHouse = ((moonSignIdx - natalMoonSignIndex + 12) % 12) + 1;
    const chGood = [1,3,6,7,10,11].includes(chHouse);
    const isRiktaTithi = [4, 9, 14, 19, 24, 29].includes(tithiNumber);
    const tithiGood = !isRiktaTithi && tithiNumber !== 30;
    const goodCount = Number(taraGood) + Number(chGood) + Number(tithiGood);
    const rating: YearlyDayForecast['rating'] =
      chHouse === 8 ? 'Avoid' : (['Caution', 'Average', 'Good', 'Excellent'] as const)[goodCount];

    // Exact solar sunrise/sunset -> local Abhijit Muhurta (best window) & Rahu Kaal (avoid window)
    const daySpanMin = ss - sr;
    const eighth = daySpanMin / 8;
    const solarNoon = (sr + ss) / 2;
    const abhijitHalf = daySpanMin / 30; // classical 1 Muhurta = 1/15th of Dinamana
    const wd = d.getUTCDay();
    // Abhijit is not taken on a Wednesday: no time is given then
    const bestTimeWindow = wd === 3 ? '—' : `${fmtMinToHHMM(solarNoon - abhijitHalf)}–${fmtMinToHHMM(solarNoon + abhijitHalf)}`;
    const rahuSlot = RAHU_KAAL_SLOT_BY_WEEKDAY[wd] || 2;
    const rahuStart = sr + (rahuSlot - 1) * eighth;
    const avoidTimeWindow = `${fmtMinToHHMM(rahuStart)}–${fmtMinToHHMM(rahuStart + eighth)}`;

    // Colour, number and direction of the weekday lord: the same for everyone that day
    const lordSigns = WEEKDAY_LORD_SIGNS[wd];
    const luckyColor = lordSigns.color;
    const luckyNumber = lordSigns.number;
    const luckyDirection = lordSigns.direction;

    // Abhijit is not taken on a Wednesday: it falls into Rahu Kaal that day
    const abhijit =
      wd === 3
        ? {
            en: 'Abhijit is not taken on a Wednesday.',
            hi: 'बुधवार को अभिजित् मुहूर्त नहीं लेते।',
            or: 'ବୁଧବାର ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ ନିଅନ୍ତି ନାହିଁ।',
          }
        : {
            en: `Abhijit: ${bestTimeWindow}.`,
            hi: `अभिजित् मुहूर्त: ${bestTimeWindow}।`,
            or: `ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ: ${bestTimeWindow}।`,
          };
    const whatToDo =
      chHouse === 8
        ? {
            en: `Routine work and worship. ${abhijit.en}`,
            hi: `रोज़ के काम और पूजा-पाठ। ${abhijit.hi}`,
            or: `ଦୈନନ୍ଦିନ କାମ ଓ ପୂଜାପାଠ। ${abhijit.or}`,
          }
        : goodCount === 3
          ? {
              en: `Tara, Moon and Tithi are all good: by tradition a day for new work. ${abhijit.en}`,
              hi: `तारा, चंद्र और तिथि तीनों शुभ: परंपरा में नए काम का दिन। ${abhijit.hi}`,
              or: `ତାରା, ଚନ୍ଦ୍ର ଓ ତିଥି ତିନୋଟି ଶୁଭ: ପରମ୍ପରାରେ ନୂଆ କାମର ଦିନ। ${abhijit.or}`,
            }
          : {
              en: `Work already begun, study and planning. ${abhijit.en}`,
              hi: `पहले से शुरू काम, पढ़ाई और योजना। ${abhijit.hi}`,
              or: `ଆଗରୁ ଆରମ୍ଭ କାମ, ପାଠପଢ଼ା ଓ ଯୋଜନା। ${abhijit.or}`,
            };
    const reasons: { en: string; hi: string; or: string }[] = [];
    if (chHouse === 8) reasons.push({ en: 'Ashtama Chandra', hi: 'अष्टम चंद्र', or: 'ଅଷ୍ଟମ ଚନ୍ଦ୍ର' });
    else if (!chGood) reasons.push({ en: 'the place of the Moon', hi: 'चंद्र का स्थान', or: 'ଚନ୍ଦ୍ରଙ୍କ ସ୍ଥାନ' });
    if (!taraGood) reasons.push(tara.name);
    if (isRiktaTithi) reasons.push({ en: 'Rikta Tithi', hi: 'रिक्ता तिथि', or: 'ରିକ୍ତା ତିଥି' });
    if (tithiNumber === 30) reasons.push({ en: 'Amavasya', hi: 'अमावस्या', or: 'ଅମାବାସ୍ୟା' });
    const why = (l: 'en' | 'hi' | 'or') => reasons.map(x => x[l]).join(', ');
    const whatToAvoid = reasons.length
      ? {
          en: `New work, because of ${why('en')}. In Rahu Kaal (${avoidTimeWindow}) nothing new is begun.`,
          hi: `नया काम, कारण: ${why('hi')}। राहुकाल (${avoidTimeWindow}) में नया काम शुरू नहीं करते।`,
          or: `ନୂଆ କାମ, କାରଣ: ${why('or')}। ରାହୁକାଳ (${avoidTimeWindow})ରେ ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତି ନାହିଁ।`,
        }
      : {
          en: `Only Rahu Kaal (${avoidTimeWindow}): nothing new is begun in it.`,
          hi: `केवल राहुकाल (${avoidTimeWindow}): इसमें नया काम शुरू नहीं करते।`,
          or: `କେବଳ ରାହୁକାଳ (${avoidTimeWindow}): ଏଥିରେ ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତି ନାହିଁ।`,
        };

    const r = REMEDY[dd.prat] ?? REMEDY[dd.antar];
    const dl = `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}`;
    const cls = DAY_CLASS[rating];
    const tNameEn = tithiNumber === 30 ? 'Amavasya' : TITHI_NAMES[(tithiNumber-1)%15];
    const tLocal = TITHI_NAMES_TRILINGUAL[tNameEn] ?? { en: tNameEn, hi: tNameEn, or: tNameEn };
    const nakLocal = NAKSHATRA_NAMES_TRILINGUAL[nakIdx] ?? { en: NAKSHATRA_NAMES[nakIdx], hi: NAKSHATRA_NAMES[nakIdx], or: NAKSHATRA_NAMES[nakIdx] };
    const moonSignObj = SIGN_NAMES[moonSignIdx];
    const moonSignHi = getLocalizedSign(moonSignObj, 'hi');
    const moonSignOr = getLocalizedSign(moonSignObj, 'or');
    const moonSignEn = getLocalizedSign(moonSignObj, 'en');
    const mahaHi = getLocalizedPlanet(dd.maha, 'hi');
    const antarHi = getLocalizedPlanet(dd.antar, 'hi');
    const pratHi = getLocalizedPlanet(dd.prat, 'hi');
    const mahaOr = getLocalizedPlanet(dd.maha, 'or');
    const antarOr = getLocalizedPlanet(dd.antar, 'or');
    const pratOr = getLocalizedPlanet(dd.prat, 'or');
    days.push({
      dateStr: dsOfUTC(d), dayIndex: i + 1, weekday: wd, tithiName: tNameEn, tithiNumber, paksha,
      nakshatra: NAKSHATRA_NAMES[nakIdx], nakshatraPada: nakPada, yoga, karana,
      moonSign: moonSignObj, maha: dd.maha, antar: dd.antar, prat: dd.prat, sook: dd.sook,
      taraType, taraGood, moonGood: chGood, tithiGood, goodCount, chandraHouse: chHouse, rating,
      luckyColor, luckyNumber, luckyDirection, bestTimeWindow, avoidTimeWindow, whatToDo, whatToAvoid,
      headline: { en:`${tara.name.en} • ${cls.en}`, hi:`${tara.name.hi} • ${cls.hi}`, or:`${tara.name.or} • ${cls.or}` },
      detail: {
        en:`${dl}: ${paksha} ${tLocal.en}, ${nakLocal.en} pada-${nakPada}, Moon in ${moonSignEn} (${formatHouseOrdinal(chHouse, 'en')} from natal Moon). Dasha ${getLocalizedPlanet(dd.maha,'en')}/${getLocalizedPlanet(dd.antar,'en')}/${getLocalizedPlanet(dd.prat,'en')}.`,
        hi:`${dl}: ${paksha==='Shukla'?'शुक्ल':'कृष्ण'} ${tLocal.hi}, ${nakLocal.hi} चरण-${nakPada}, चंद्रमा ${moonSignHi} में (जन्म चंद्र से ${formatHouseOrdinal(chHouse, 'hi')})। दशा ${mahaHi}/${antarHi}/${pratHi}।`,
        or:`${dl}: ${paksha==='Shukla'?'ଶୁକ୍ଳ':'କୃଷ୍ଣ'} ${tLocal.or}, ${nakLocal.or} ପାଦ-${nakPada}, ଚନ୍ଦ୍ର ${moonSignOr}ରେ (ଜନ୍ମ ଚନ୍ଦ୍ରରୁ ${formatHouseOrdinal(chHouse, 'or')})। ଦଶା ${mahaOr}/${antarOr}/${pratOr}।`
      },
      dashaFact: {
        en: `${getLocalizedPlanet(dd.maha, 'en')} Mahadasha, ${getLocalizedPlanet(dd.antar, 'en')} Antardasha, ${getLocalizedPlanet(dd.prat, 'en')} Pratyantar.`,
        hi: `${mahaHi} महादशा, ${antarHi} अंतर्दशा, ${pratHi} प्रत्यंतर।`,
        or: `${mahaOr} ମହାଦଶା, ${antarOr} ଅନ୍ତର୍ଦ୍ଦଶା, ${pratOr} ପ୍ରତ୍ୟନ୍ତର।`,
      },
      taraFact: { en: `${tara.name.en}. ${tara.use.en}`, hi: `${tara.name.hi}। ${tara.use.hi}`, or: `${tara.name.or}। ${tara.use.or}` },
      moonFact: moonHouseWords(chHouse),
      tithiFact: isRiktaTithi
        ? { en: `${tLocal.en} at sunrise: a Rikta Tithi, by tradition not taken for auspicious work.`, hi: `सूर्योदय के समय ${tLocal.hi}: रिक्ता तिथि, परंपरा में मांगलिक काम के लिए नहीं लेते।`, or: `ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ${tLocal.or}: ରିକ୍ତା ତିଥି, ପରମ୍ପରାରେ ମାଙ୍ଗଳିକ କାମ ପାଇଁ ନିଅନ୍ତି ନାହିଁ।` }
        : tithiNumber === 30
          ? { en: 'Amavasya at sunrise: by tradition for the ancestors, not for new work.', hi: 'सूर्योदय के समय अमावस्या: परंपरा में पितरों का दिन, नए काम का नहीं।', or: 'ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ଅମାବାସ୍ୟା: ପରମ୍ପରାରେ ପିତୃପୁରୁଷଙ୍କ ଦିନ, ନୂଆ କାମର ନୁହେଁ।' }
          : { en: `${tLocal.en} at sunrise.`, hi: `सूर्योदय के समय ${tLocal.hi}।`, or: `ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ${tLocal.or}।` },
      remedy: r,
    });
  }

  const cnt = (rt: string) => days.filter(x => x.rating === rt).length;
  const byMonth = new Map<string, number>();
  for (const x of days) { const m = x.dateStr.slice(0,7); byMonth.set(m, (byMonth.get(m) ?? 0) + (x.rating === 'Excellent' ? 1 : 0)); }
  const bestMonths = [...byMonth.entries()].map(([month, goodDays]) => ({ month, goodDays })).sort((a,b) => b.goodDays - a.goodDays).slice(0,3);
  return { startDate: dsOfUTC(startUTC), totalDays: totalCount, excellent: cnt('Excellent'), good: cnt('Good'), average: cnt('Average'), caution: cnt('Caution'), avoid: cnt('Avoid'), bestMonths, bestDays: days.filter((x) => x.rating === 'Excellent').slice(0, 10), toughDays: days.filter((x) => x.rating === 'Avoid').slice(0, 10), days };
}

const SIGN_LORDS: PlanetName[] = ['Mangala','Shukra','Budha','Chandra','Surya','Budha','Shukra','Mangala','Guru','Shani','Shani','Guru'];

/** The Tajika tradition counts Muntha in the 4th, 6th, 7th, 8th and 12th as not favourable. */
const MUNTHA_WEAK_HOUSES = [4, 6, 7, 8, 12];
function munthaWords(house: number): { en: string; hi: string; or: string } {
  const m = HOUSE_MATTERS[house - 1];
  const weak = MUNTHA_WEAK_HOUSES.includes(house);
  return {
    en: `Muntha is in the ${formatHouseOrdinal(house, 'en')} house from the birth Lagna: the house of ${m.en}. The Tajika tradition ${weak ? 'does not count this place as favourable' : 'counts this place as favourable'}.`,
    hi: `मुंथा जन्म लग्न से ${formatHouseOrdinal(house, 'hi')} भाव में है: यह ${m.hi} का भाव है। ताजिक परंपरा में यह स्थान ${weak ? 'अनुकूल नहीं माना जाता' : 'अनुकूल माना जाता है'}।`,
    or: `ମୁନ୍ଥା ଜନ୍ମ ଲଗ୍ନରୁ ${formatHouseOrdinal(house, 'or')} ଭାବରେ ଅଛି: ଏହା ${m.or}ର ଭାବ। ତାଜିକ ପରମ୍ପରାରେ ଏହି ସ୍ଥାନକୁ ${weak ? 'ଅନୁକୂଳ ମାନନ୍ତି ନାହିଁ' : 'ଅନୁକୂଳ ମାନନ୍ତି'}।`,
  };
}

/**
 * Annual summary after the Tajika tradition for any chosen year (1900–2150).
 */
export function calculateTajikaVarshaphala(
  chartData: BirthChartData,
  targetYear: number
): TajikaVarshaphalaSummary {
  const birthYear = Number(chartData.dateTime.slice(0, 4)) || 2000;
  const birthMonth = Math.max(1, Math.min(12, Number(chartData.dateTime.slice(5, 7)) || 1));
  const birthDayRaw = Math.max(1, Math.min(31, Number(chartData.dateTime.slice(8, 10)) || 1));
  const birthHour = Math.max(0, Math.min(23, Number(chartData.dateTime.slice(11, 13)) || 6));
  const birthMin = Math.max(0, Math.min(59, Number(chartData.dateTime.slice(14, 16)) || 0));
  const maxDayInTarget = new Date(Date.UTC(targetYear, birthMonth, 0)).getUTCDate();
  const safeBirthDay = Math.min(birthDayRaw, maxDayInTarget);
  const tzOffsetMs = Math.round((chartData.timezone ?? 5.5) * 3600000);

  const ageCompleted = Math.max(0, targetYear - birthYear);
  const munthaSignIndex = (chartData.ascendantSignIndex + ageCompleted) % 12;
  const munthaSign = SIGN_NAMES[munthaSignIndex];
  const munthaHouseFromLagna = ((munthaSignIndex - chartData.ascendantSignIndex + 12) % 12) + 1;
  const munthaLord = SIGN_LORDS[munthaSignIndex];

  // Varsha Pravesha is taken at the birthday (native's birthday anniversary in targetYear, 1900–2150)
  const varshaPraveshUtc = new Date(
    Date.UTC(targetYear, birthMonth - 1, safeBirthDay, birthHour, birthMin, 0) - tzOffsetMs
  );
  const yearDasha = findDashaOnDate(chartData.dashas as any[], varshaPraveshUtc);

  // Real astronomical Gochara sidereal positions at Varsha Pravesha of targetYear
  const pos = calculatePlanetaryPositions(varshaPraveshUtc);
  const moonSignIdx = chartData.planets.Chandra.signIndex;
  const lagnaSignIdx = chartData.ascendantSignIndex;

  const transitConfig: { planet: PlanetName; lon: number; favorableMoonHouses: number[] }[] = [
    { planet: 'Guru', lon: norm360(pos.jupiter), favorableMoonHouses: [2, 5, 7, 9, 11] },
    { planet: 'Shani', lon: norm360(pos.saturn), favorableMoonHouses: [3, 6, 11] },
    { planet: 'Rahu', lon: norm360(pos.rahu), favorableMoonHouses: [3, 6, 10, 11] },
  ];

  const majorTransits: TajikaTransitNote[] = transitConfig.map(tc => {
    const tSignIdx = Math.floor(tc.lon / 30) % 12;
    const transitSign = SIGN_NAMES[tSignIdx];
    const hMoon = ((tSignIdx - moonSignIdx + 12) % 12) + 1;
    const hLagna = ((tSignIdx - lagnaSignIdx + 12) % 12) + 1;
    const fav = tc.favorableMoonHouses.includes(hMoon);
    const ordEn = formatHouseOrdinal(hMoon, 'en');
    const ordHi = formatHouseOrdinal(hMoon, 'hi');
    const ordOr = formatHouseOrdinal(hMoon, 'or');
    const pEn = getLocalizedPlanet(tc.planet, 'en');
    const pHi = getLocalizedPlanet(tc.planet, 'hi');
    const pOr = getLocalizedPlanet(tc.planet, 'or');
    return {
      planet: tc.planet,
      transitSign,
      houseFromMoon: hMoon,
      houseFromLagna: hLagna,
      isFavorable: fav,
      verdict: {
        en: `On the birthday: ${ordEn} from the birth Moon, ${fav ? 'by tradition a good place' : 'by tradition not a good place'}.`,
        hi: `जन्मदिन के दिन: जन्म चंद्र से ${ordHi} स्थान, परंपरा में ${fav ? 'शुभ स्थान' : 'शुभ स्थान नहीं'}।`,
        or: `ଜନ୍ମଦିନ ଦିନ: ଜନ୍ମ ଚନ୍ଦ୍ରରୁ ${ordOr} ସ୍ଥାନ, ପରମ୍ପରାରେ ${fav ? 'ଶୁଭ ସ୍ଥାନ' : 'ଶୁଭ ସ୍ଥାନ ନୁହେଁ'}।`,
      },
    };
  });

  return {
    targetYear,
    ageCompleted,
    munthaSignIndex,
    munthaSign,
    munthaHouseFromLagna,
    munthaLord,
    munthaHouseInterpretation: munthaWords(munthaHouseFromLagna),
    yearMaha: yearDasha.maha,
    yearAntar: yearDasha.antar,
    majorTransits,
  };
}

/**
 * Full 120-Year Lifetime Vimshottari Mahadasha Roadmap.
 */
export function buildLifetimeRoadmap(chartData: BirthChartData): LifetimeDashaPhase[] {
  const birthYear = Number(chartData.dateTime.slice(0, 4)) || 1998;
  return chartData.dashas.map(d => {
    const startYear = Number(d.startDate.slice(0, 4)) || birthYear;
    const endYear = Number(d.endDate.slice(0, 4)) || birthYear;
    const ageStart = Math.max(0, startYear - birthYear);
    const ageEnd = Math.max(ageStart, endYear - birthYear);
    const planetPos = chartData.planets[d.planet];
    const shad = chartData.shadbala.planets[d.planet]?.strengthPercentage ?? 100;
    // The Mahadasha running at birth began before it: only the Antardashas from birth on are named.
    const birthIso = chartData.dateTime.slice(0, 10);
    const topAntars = (d.subDashas || []).filter(sd => sd.endDate.slice(0, 10) > birthIso).slice(0, 3).map(sd => ({
      planet: sd.planet,
      startDate: (sd.startDate.slice(0, 10) < birthIso ? birthIso : sd.startDate).slice(0, 4),
      endDate: sd.endDate.slice(0, 4),
    }));

    const basePhala = getDashaPhala(d.planet);
    const pEn = getLocalizedPlanet(d.planet, 'en');
    const pHi = getLocalizedPlanet(d.planet, 'hi');
    const pOr = getLocalizedPlanet(d.planet, 'or');
    const dignityMap: Record<string, { hi: string; or: string }> = {
      Exalted: { hi: 'उच्च', or: 'ଉଚ୍ଚ' },
      Moolatrikona: { hi: 'मूलत्रिकोण', or: 'ମୂଳତ୍ରିକୋଣ' },
      Own: { hi: 'स्वराशि', or: 'ସ୍ୱଗୃହୀ' },
      'Own Sign': { hi: 'स्वराशि', or: 'ସ୍ୱଗୃହୀ' },
      Friendly: { hi: 'मित्र राशि', or: 'ମିତ୍ର ରାଶି' },
      Neutral: { hi: 'सम', or: 'ସମ' },
      Enemy: { hi: 'शत्रु राशि', or: 'ଶତ୍ରୁ ରାଶି' },
      Debilitated: { hi: 'नीच', or: 'ନୀଚ' },
    };
    const locDignity = dignityMap[planetPos.dignity] || { hi: 'सम', or: 'ସମ' };

    return {
      planet: d.planet,
      startDate: d.startDate.slice(0, 4),
      endDate: d.endDate.slice(0, 4),
      durationYears: Number(d.durationYears.toFixed(1)),
      ageStart,
      ageEnd,
      natalHouse: planetPos.house,
      natalSign: planetPos.sign,
      dignity: planetPos.dignity,
      shadbalaPct: Math.round(shad),
      topAntars,
      whatHappens: {
        en: `${pEn} sits in ${formatHouseOrdinal(planetPos.house, 'en')} house (${planetPos.dignity}, ${Math.round(shad)}% Shadbala). ${basePhala.en}`,
        hi: `${pHi} कुण्डली के ${formatHouseOrdinal(planetPos.house, 'hi')} भाव में (${locDignity.hi}, ${Math.round(shad)}% षड्बल)। ${basePhala.hi}`,
        or: `${pOr} ଜନ୍ମ କୁଣ୍ଡଳୀର ${formatHouseOrdinal(planetPos.house, 'or')} ଭାବରେ (${locDignity.or}, ${Math.round(shad)}% ଷଡ଼ବଳ). ${basePhala.or}`,
      },
      houseMatters: HOUSE_MATTERS[planetPos.house - 1],
    };
  });
}

/** What the tradition links with the period of each planet (traditionWords.ts). */
export const DASHA_PHALA_TEXT: Record<string, { en: string; hi: string; or: string }> = DASHA_MATTERS;
export function getDashaPhala(planet: PlanetName): { en: string; hi: string; or: string } { return DASHA_PHALA_TEXT[planet] ?? DASHA_PHALA_TEXT.Guru; }

