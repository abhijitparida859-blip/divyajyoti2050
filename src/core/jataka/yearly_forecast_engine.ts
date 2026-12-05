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
  score: number;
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
  career: { en: string; hi: string; or: string };
  wealth: { en: string; hi: string; or: string };
  health: { en: string; hi: string; or: string };
  relation: { en: string; hi: string; or: string };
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
  actionAdvice: { en: string; hi: string; or: string };
  cautionAdvice: { en: string; hi: string; or: string };
}

export interface YearlyForecastSummary {
  startDate: string;
  totalDays: number;
  excellent: number;
  good: number;
  average: number;
  caution: number;
  avoid: number;
  bestMonths: { month: string; avgScore: number }[];
  bestDays: YearlyDayForecast[];
  toughDays: YearlyDayForecast[];
  days: YearlyDayForecast[];
}

const SIGN_NAMES: ZodiacSign[] = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrischika','Dhanu','Makara','Kumbha','Meena'];
const YOGA_NAMES = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shoola','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyan','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const TITHI_NAMES = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima'];
const NATURE: Record<string, number> = { Surya:-1, Chandra:1, Mangala:-1, Budha:1, Guru:1, Shukra:1, Shani:-1, Rahu:-1, Ketu:-1 };
const HEAD: Record<string, { en: string; hi: string; or: string }> = {
  Surya: { en:'Authority & father-line favour', hi:'प्रतिष्ठा एवं पितृ-पक्ष से लाभ', or:'ପ୍ରତିଷ୍ଠା ଓ ପିତୃପକ୍ଷଙ୍କ ସହଯୋଗ' },
  Chandra: { en:'Mind calm, mother blesses', hi:'मन प्रसन्न, माता का आशीर्वाद', or:'ମନ ପ୍ରସନ୍ନ, ମାତୃ ଆଶୀର୍ବାଦ' },
  Mangala: { en:'Courage high, avoid haste', hi:'साहस बढ़ेगा, जल्दबाजी से बचें', or:'ସାହସ ବଢ଼ିବ, ତତ୍ପରତା ଠାରୁ ଦୂରେଇ ରୁହନ୍ତୁ' },
  Budha: { en:'Speech, trade & exams shine', hi:'वाणी, व्यापार व परीक्षा में सफलता', or:'ବାଣୀ, ବ୍ୟବସାୟ ଓ ପରୀକ୍ଷାରେ ସଫଳତା' },
  Guru: { en:'Guru kripa, dharma protects', hi:'गुरु कृपा, धर्म रक्षा करेगा', or:'ଗୁରୁ କୃପା, ଧର୍ମ ରକ୍ଷା କରିବ' },
  Shukra: { en:'Love, art & comfort rise', hi:'प्रेम, कला व सुख बढ़ेगा', or:'ପ୍ରେମ, କଳା ଓ ସୁଖ ବଢ଼ିବ' },
  Shani: { en:'Slow steady karmic gains', hi:'धैर्य से कर्मफल मिलेगा', or:'ଧୈର୍ଯ୍ୟରେ କର୍ମଫଳ ମିଳିବ' },
  Rahu: { en:'Foreign & tech openings', hi:'विदेश व तकनीक से अवसर', or:'ବିଦେଶ ଓ ପ୍ରଯୁକ୍ତିରୁ ସୁଯୋଗ' },
  Ketu: { en:'Detachment, spiritual insight', hi:'वैराग्य, आध्यात्मिक अंतर्दृष्टि', or:'ବୈରାଗ୍ୟ, ଆଧ୍ୟାତ୍ମିକ ଅନ୍ତର୍ଦୃଷ୍ଟି' },
};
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

const VARA_WEAR_COLORS: { en: string; hi: string; or: string; hex: string }[] = [
  { en: 'Ruby Red / Saffron', hi: 'लाल / केसरिया', or: 'ଲାଲ / ଗେରୁଆ', hex: '#e11d48' },        // Sun (0)
  { en: 'Pearl White / Cream', hi: 'श्वेत / क्रीम', or: 'ଧଳା / କ୍ଷୀର ରଙ୍ଗ', hex: '#e2e8f0' },  // Mon (1)
  { en: 'Coral Red / Terracotta', hi: 'सिंदूरी लाल', or: 'ସିନ୍ଦୂର ଲାଲ', hex: '#dc2626' },      // Tue (2)
  { en: 'Emerald Green', hi: 'हरा / पन्ना', or: 'ସବୁଜ / ପାନ୍ନା', hex: '#10b981' },             // Wed (3)
  { en: 'Golden Yellow', hi: 'सुनहरा पीला', or: 'ସୁବର୍ଣ୍ଣ ହଳଦିଆ', hex: '#f59e0b' },           // Thu (4)
  { en: 'Silk White / Silver', hi: 'रेशमी श्वेत / रजत', or: 'ଶୁଭ୍ର ଧଳା / ରୂପା', hex: '#cbd5e1' }, // Fri (5)
  { en: 'Royal Navy Blue', hi: 'गहरा नीला / जामुनी', or: 'ଗାଢ଼ ନୀଳ', hex: '#2563eb' },           // Sat (6)
];

const VARA_DIRECTIONS: { en: string; hi: string; or: string }[] = [
  { en: 'East / NE', hi: 'पूर्व / ईशान', or: 'ପୂର୍ବ / ଈଶାନ୍ୟ' },
  { en: 'North-West', hi: 'वायव्य कोण', or: 'ବାୟବ୍ୟ କୋଣ' },
  { en: 'South / East', hi: 'दक्षिण / पूर्व', or: 'ଦକ୍ଷିଣ / ପୂର୍ବ' },
  { en: 'North / NE', hi: 'उत्तर / ईशान', or: 'ଉତ୍ତର / ଈଶାନ୍ୟ' },
  { en: 'North-East', hi: 'ईशान कोण', or: 'ଈଶାନ୍ୟ କୋଣ' },
  { en: 'South-East', hi: 'आग्नेय कोण', or: 'ଆଗ୍ନେୟ କୋଣ' },
  { en: 'West / North', hi: 'पश्चिम / उत्तर', or: 'ପଶ୍ଚିମ / ଉତ୍ତର' },
];

const VARA_BASE_NUMBERS = [1, 2, 9, 5, 3, 6, 8];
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
    // Evaluate at 06:00 AM local birth/civil timezone (= 00:30 UTC for IST +5.5) per Udaya-Tithi Panjika convention
    const tzOffsetMs = Math.round((Number.isFinite(tzOffsetHours) ? tzOffsetHours : 5.5) * 3600000);
    const posInstant = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6, 0) - tzOffsetMs);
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
    const taraMod = taraNum % 9 === 0 ? 9 : taraNum % 9;
    const taraGood = ![1,3,5,7].includes(taraMod);
    const taraType = ['Janma','Sampat','Vipat','Kshema','Pratyari','Sadhaka','Vadha','Mitra','ParamaMitra'][(taraNum-1)%9];
    const chHouse = ((moonSignIdx - natalMoonSignIndex + 12) % 12) + 1;
    const chGood = [1,3,6,7,10,11].includes(chHouse);
    let score = 50 + NATURE[dd.maha]*8 + NATURE[dd.antar]*10 + NATURE[dd.prat]*7 + NATURE[dd.sook]*3;
    score += taraGood ? 8 : -10;
    score += chGood ? 8 : -8;
    if (chHouse === 8) score -= 8;
    if ([11,26].includes(tithiNumber)) score += 4;
    if (tithiNumber === 30) score -= 3;
    score = Math.max(2, Math.min(99, Math.round(score)));
    const rating: YearlyDayForecast['rating'] = score >= 78 ? 'Excellent' : score >= 62 ? 'Good' : score >= 45 ? 'Average' : score >= 30 ? 'Caution' : 'Avoid';

    // Exact solar sunrise/sunset -> local Abhijit Muhurta (best window) & Rahu Kaal (avoid window)
    const solar = getLocalSolarDayInfo(posInstant, latitude, longitude, tzOffsetHours);
    const sr = solar.sunriseMinutes;
    const ss = solar.sunsetMinutes > sr ? solar.sunsetMinutes : sr + 720;
    const daySpanMin = ss - sr;
    const eighth = daySpanMin / 8;
    const solarNoon = (sr + ss) / 2;
    const abhijitHalf = daySpanMin / 30; // classical 1 Muhurta = 1/15th of Dinamana
    const bestTimeWindow = `${fmtMinToHHMM(solarNoon - abhijitHalf)}–${fmtMinToHHMM(solarNoon + abhijitHalf)}`;
    const wd = d.getUTCDay();
    const rahuSlot = RAHU_KAAL_SLOT_BY_WEEKDAY[wd] || 2;
    const rahuStart = sr + (rahuSlot - 1) * eighth;
    const avoidTimeWindow = `${fmtMinToHHMM(rahuStart)}–${fmtMinToHHMM(rahuStart + eighth)}`;

    // Lucky Color: calm protective Cream/Yellow when Moon is 8th (Chandrashtama) or Tara is Vipat/Vadha
    const rawColor = VARA_WEAR_COLORS[wd] || VARA_WEAR_COLORS[0];
    const luckyColor =
      chHouse === 8
        ? { en: 'Saffron White / Tulsi Cream', hi: 'श्वेत क्रीम / हल्का पीला', or: 'ଶୁଭ୍ର ଧଳା / ହାଲୁକା ହଳଦିଆ', hex: '#fef3c7' }
        : rawColor;
    const luckyNumber = ((VARA_BASE_NUMBERS[wd] + (taraGood ? 0 : 1) - 1) % 9) + 1;
    const luckyDirection = VARA_DIRECTIONS[wd] || VARA_DIRECTIONS[0];

    const isRiktaTithi = [4, 9, 14, 19, 24, 29, 30].includes(tithiNumber);
    const whatToDo =
      chHouse === 8
        ? {
            en: `Chant peace mantra during ${bestTimeWindow}, complete pending routine tasks calmly, and donate milk/water.`,
            hi: `${bestTimeWindow} में शांति मंत्र जपें, नियमित लंबित कार्य शांति से निपटाएं एवं जल/दूध का दान करें।`,
            or: `${bestTimeWindow} ମଧ୍ୟରେ ଶାନ୍ତି ମନ୍ତ୍ର ଜପ କରନ୍ତୁ, ଦୈନନ୍ଦିନ କାର୍ଯ୍ୟ ଶାନ୍ତ ମନରେ ସମ୍ପାଦନ କରନ୍ତୁ ଓ ଜଳ/କ୍ଷୀର ଦାନ କରନ୍ତୁ।`,
          }
        : taraGood && chGood
        ? {
            en: `Start high-value projects or interviews in ${bestTimeWindow}; sign key agreements under ${taraType} Tara.`,
            hi: `${bestTimeWindow} (अभिजित् मुहूर्त) में शुभ कार्य, साक्षात्कार, निवेश और महत्वपूर्ण समझौते प्रारंभ करें।`,
            or: `${bestTimeWindow} (ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ)ରେ ନୂତନ କାର୍ଯ୍ୟ, ସାକ୍ଷାତକାର, ଚୁକ୍ତି ଓ ମାଙ୍ଗଳିକ କାର୍ଯ୍ୟ ଆରମ୍ଭ କରନ୍ତୁ।`,
          }
        : {
            en: `Focus on planning, study, and disciplined follow-ups inside ${bestTimeWindow}; seek elder guidance.`,
            hi: `${bestTimeWindow} में योजना, अध्ययन और अनुशासित अनुवर्तन पर ध्यान दें; बड़ों की सलाह लें।`,
            or: `${bestTimeWindow}ରେ ଯୋଜନା, ଅଧ୍ୟୟନ ଓ ନିଷ୍ଠାର ସହ କର୍ମ କରନ୍ତୁ; ବୟୋଜ୍ୟେଷ୍ଠଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ।`,
          };

    const whatToAvoid =
      chHouse === 8
        ? {
            en: `Ashtama Chandra: strictly avoid Rahu Kaal (${avoidTimeWindow}), lending money, rash driving, or heated arguments.`,
            hi: `अष्टम चंद्र: राहुकाल (${avoidTimeWindow}), नया उधार, तेज वाहन चालन एवं वाद-विवाद से पूर्णतः बचें।`,
            or: `ଅଷ୍ଟମ ଚନ୍ଦ୍ର: ରାହୁକାଳ (${avoidTimeWindow}), ଋଣ କାରବାର, ଦ୍ରୁତ ଯାନ ଚାଳନା ଓ କଳି-ବିବାଦରୁ ସମ୍ପୂର୍ଣ୍ଣ ଦୂରେଇ ରୁହନ୍ତୁ।`,
          }
        : !taraGood || isRiktaTithi
        ? {
            en: `Skip risky ventures and new launches in ${avoidTimeWindow}; avoid impulsive promises or anger.`,
            hi: `राहुकाल (${avoidTimeWindow}) में जोखिम भरे निवेश, नए अनुबंध एवं क्रोधपूर्ण संवाद से बचें।`,
            or: `ରାହୁକାଳ (${avoidTimeWindow})ରେ ବିପଦଜନକ ନିବେଶ, ନୂତନ ଚୁକ୍ତି ଓ କ୍ରୋଧିତ ବାର୍ତ୍ତାଳାପରୁ ବଞ୍ଚନ୍ତୁ।`,
          }
        : {
            en: `Pause new starts during Rahu Kaal (${avoidTimeWindow}) and verify fine print before spending.`,
            hi: `केवल राहुकाल (${avoidTimeWindow}) में शुभ आरंभ रोकें और अनावश्यक फिजूलखर्ची से बचें।`,
            or: `ରାହୁକାଳ (${avoidTimeWindow}) ସମୟରେ ଶୁଭାରମ୍ଭ ସ୍ଥଗିତ ରଖନ୍ତୁ ଓ ଅଯଥା ଖର୍ଚ୍ଚରୁ ଦୂରେଇ ରୁହନ୍ତୁ।`,
          };

    const g = HEAD[dd.antar] ?? HEAD[dd.maha];
    const r = REMEDY[dd.prat] ?? REMEDY[dd.antar];
    const dl = `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}`;
    const rl = rating==='Excellent'?{hi:'उत्तम',or:'ଉତ୍ତମ'}:rating==='Good'?{hi:'शुभ',or:'ଶୁଭ'}:rating==='Average'?{hi:'मध्यम',or:'ମଧ୍ୟମ'}:rating==='Caution'?{hi:'सावधान',or:'ସତର୍କ'}:{hi:'टालें',or:'ବର୍ଜନ'};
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
      taraType, taraGood, chandraHouse: chHouse, score, rating,
      luckyColor, luckyNumber, luckyDirection, bestTimeWindow, avoidTimeWindow, whatToDo, whatToAvoid,
      headline: { en:`${g.en} • ${rating} day (${score}/100)`, hi:`${g.hi} • ${rl.hi} दिन (${score}/100)`, or:`${g.or} • ${rl.or} ଦିନ (${score}/100)` },
      detail: {
        en:`${dl}: ${paksha} ${tLocal.en}, ${nakLocal.en} pada-${nakPada}, Moon in ${moonSignEn} (${formatHouseOrdinal(chHouse, 'en')} from natal Moon). Dasha ${dd.maha}/${dd.antar}/${dd.prat}. Tara ${taraType} ${taraGood?'favourable':'unfavourable'}.`,
        hi:`${dl}: ${paksha==='Shukla'?'शुक्ल':'कृष्ण'} ${tLocal.hi}, ${nakLocal.hi} चरण-${nakPada}, चंद्रमा ${moonSignHi} में (जन्म चंद्र से ${formatHouseOrdinal(chHouse, 'hi')})। दशा ${mahaHi}/${antarHi}/${pratHi}।`,
        or:`${dl}: ${paksha==='Shukla'?'ଶୁକ୍ଳ':'କୃଷ୍ଣ'} ${tLocal.or}, ${nakLocal.or} ପାଦ-${nakPada}, ଚନ୍ଦ୍ର ${moonSignOr}ରେ (${formatHouseOrdinal(chHouse, 'or')} ଭାବ)। ଦଶା ${mahaOr}/${antarOr}/${pratOr}।`
      },
      career: { en:(rating==='Excellent'||rating==='Good')?`Career momentum strong under ${getLocalizedPlanet(dd.antar,'en')} antar. Push interviews and meetings.`:`Steady work under ${getLocalizedPlanet(dd.antar,'en')} antar; patience wins.`, hi:(rating==='Excellent'||rating==='Good')?`${antarHi} अंतर्दशा में करियर गति तेज।`:`${antarHi} अंतर्दशा में धैर्य रखें।`, or:(rating==='Excellent'||rating==='Good')?`${antarOr} ଅନ୍ତର୍ଦ୍ଦଶାରେ କର୍ମ ଗତି ତୀବ୍ର।`:`${antarOr} ଅନ୍ତର୍ଦ୍ଦଶାରେ ଧୈର୍ଯ୍ୟ ରଖନ୍ତୁ।` },
      wealth: { en:(taraGood&&chGood)?'Favourable for money flow and planned purchases.':'Hold major spending; review budgets.', hi:(taraGood&&chGood)?'धन आगमन हेतु शुभ।':'बड़ा खर्च रोकें।', or:(taraGood&&chGood)?'ଧନ ଆଗମନ ପାଇଁ ଶୁଭ।':'ବଡ଼ ଖର୍ଚ୍ଚ ଅଟକାନ୍ତୁ।' },
      health: { en:chHouse===8?'Low energy: rest, hydrate, avoid night travel.':(chGood?'Good vitality: walk, pranayama, sattvic food.':'Restless mind: early sleep, light food.'), hi:chHouse===8?'ऊर्जा कम: विश्राम करें।':(chGood?'उत्तम स्फूर्ति।':'मन चंचल: जल्दी सोएं।'), or:chHouse===8?'ଶକ୍ତି କମ: ବିଶ୍ରାମ ନିଅନ୍ତୁ।':(chGood?'ଉତ୍ତମ ସ୍ଫୂର୍ତ୍ତି।':'ମନ ଚଞ୍ଚଳ: ଶୀଘ୍ର ଶୋଇବା।') },
      relation: {
        en: (taraType==='Mitra'||taraType==='ParamaMitra') ? 'Warm bonds: call elders, plan family time.' : (taraGood ? 'Cordial day: listen more.' : 'Friction likely: postpone debates.'),
        hi: (taraType==='Mitra'||taraType==='ParamaMitra') ? 'मधुर संबंध: बड़ों का आशीर्वाद व परिवार संग समय शुभ।' : (taraGood ? 'सौहार्दपूर्ण दिन: संवाद में विनम्र रहें।' : 'मतभेद संभव: अनावश्यक बहस टालें।'),
        or: (taraType==='Mitra'||taraType==='ParamaMitra') ? 'ମଧୁର ସମ୍ପର୍କ: ବୟୋଜ୍ୟେଷ୍ଠଙ୍କ ସହଯୋଗ ଓ ପାରିବାରିକ ଆନନ୍ଦ।' : (taraGood ? 'ସୌହାର୍ଦ୍ଦ୍ୟପୂର୍ଣ୍ଣ ଦିନ: ବିନମ୍ରତାର ସହ କଥା ହୁଅନ୍ତୁ।' : 'ମତଭେଦ ସମ୍ଭବ: ଅଯଥା ଯୁକ୍ତିତର୍କ ଟାଳନ୍ତୁ।')
      },
      remedy: r,
    });
  }

  const cnt = (rt: string) => days.filter(x => x.rating === rt).length;
  const byMonth = new Map<string, { sum: number; n: number }>();
  for (const x of days) { const m = x.dateStr.slice(0,7); const c = byMonth.get(m) ?? { sum:0, n:0 }; c.sum += x.score; c.n += 1; byMonth.set(m, c); }
  const bestMonths = [...byMonth.entries()].map(([month,v]) => ({ month, avgScore: Math.round(v.sum/v.n) })).sort((a,b) => b.avgScore-a.avgScore).slice(0,3);
  return { startDate: dsOfUTC(startUTC), totalDays: totalCount, excellent: cnt('Excellent'), good: cnt('Good'), average: cnt('Average'), caution: cnt('Caution'), avoid: cnt('Avoid'), bestMonths, bestDays: [...days].sort((a,b) => b.score-a.score).slice(0,10), toughDays: [...days].sort((a,b) => a.score-b.score).slice(0,10), days };
}

const SIGN_LORDS: PlanetName[] = ['Mangala','Shukra','Budha','Chandra','Surya','Budha','Shukra','Mangala','Guru','Shani','Shani','Guru'];

const MUNTHA_HOUSE_INTERPRETATION: Record<number, { en: string; hi: string; or: string }> = {
  1: { en: 'Muntha in 1st (Lagna): Peak vitality, self-rise, leadership promotion & decisive breakthroughs.', hi: 'प्रथम भाव (लग्न) में मुंथा: आत्मबल, स्वास्थ्य वृद्धि, पदोन्नति और नए अवसरों का वर्ष।', or: '୧ମ (ଲଗ୍ନ)ରେ ମୁନ୍ଥା: ଶାରୀରିକ ତେଜ, ନୂତନ ପଦୋନ୍ନତି ଓ ଆତ୍ମବିଶ୍ୱାସ ବୃଦ୍ଧିର ବର୍ଷ.' },
  2: { en: 'Muntha in 2nd (Dhana): Wealth accumulation, family expansion & persuasive speech.', hi: 'द्वितीय भाव (धन) में मुंथा: संचित धन, कुटुंब सुख एवं वाणी से लाभ का वर्ष।', or: '୨ୟ (ଧନ)ରେ ମୁନ୍ଥା: ଧନ ସଞ୍ଚୟ, କୌଟୁମ୍ବିକ ସୁଖ ଓ ବାଣୀ ପ୍ରଭାବରୁ ଲାଭ.' },
  3: { en: 'Muntha in 3rd (Parakrama): Bold initiative, short journeys, media/skill wins & sibling support.', hi: 'तृतीय भाव (पराक्रम) में मुंथा: साहस, भाई-बहनों का सहयोग और नवीन कौशल में विजय।', or: '୩ୟ (ପରାକ୍ରମ)ରେ ମୁନ୍ଥା: ସାହସିକ ଉଦ୍ୟମ, ଭ୍ରାତୃ-ସହଯୋଗ ଓ ଯାତ୍ରାରୁ ସଫଳତା.' },
  4: { en: 'Muntha in 4th (Sukha): Home peace, property/vehicle acquisition & maternal blessings (watch stress).', hi: 'चतुर्थ भाव (सुख) में मुंथा: भूमि-वाहन सुख व मातृ कृपा, पर मन शांति बनाए रखें।', or: '୪ର୍ଥ (ସୁଖ)ରେ ମୁନ୍ଥା: ଗୃହ-ବାହନ ସୁଖ ଓ ମାତୃ କୃପା; ମାନସିକ ଶାନ୍ତି ରକ୍ଷା କରନ୍ତୁ.' },
  5: { en: 'Muntha in 5th (Vidya): Academic honour, creative inspiration, romance & progeny joy.', hi: 'पंचम भाव (विद्या) में मुंथा: शिक्षा-प्रतियोगिता में यश, संतान सुख और बुद्धि उत्कर्ष।', or: '୫ମ (ବିଦ୍ୟା)ରେ ମୁନ୍ଥା: ବିଦ୍ୟା-ପରୀକ୍ଷାରେ ଯଶ, ସନ୍ତାନ ସୁଖ ଓ ସୃଜନଶୀଳ ଉନ୍ନତି.' },
  6: { en: 'Muntha in 6th (Roga-Shatru): Victory over rivals through discipline; guard digestion & overwork.', hi: 'षष्ठ भाव में मुंथा: परिश्रम से शत्रु-रोग पर विजय; स्वास्थ्य व दिनचर्या संयमित रखें।', or: '୬ଷ୍ଠରେ ମୁନ୍ଥା: ଶୃଙ୍ଖଳିତ ପରିଶ୍ରମରେ ପ୍ରତିଦ୍ୱନ୍ଦ୍ୱୀଙ୍କ ଉପରେ ବିଜୟ; ସ୍ୱାସ୍ଥ୍ୟ ଯତ୍ନ ନିଅନ୍ତୁ.' },
  7: { en: 'Muntha in 7th (Kalatra): Business partnerships flourish; nurture spouse harmony calmly.', hi: 'सप्तम भाव में मुंथा: साझेदारी व व्यापार विस्तार; दांपत्य संवाद में विनम्रता रखें।', or: '୭ମ (କଳତ୍ର)ରେ ମୁନ୍ଥା: ବ୍ୟବସାୟିକ ସହଭାଗିତା ଓ ବିବାହ/ଦାମ୍ପତ୍ୟରେ ବିଶେଷ ଗତି.' },
  8: { en: 'Muntha in 8th (Randhra): Deep research, insurance/legacy settle; avoid risky speculation & haste.', hi: 'अष्टम भाव में मुंथा: गूढ़ शोध व आत्म-परिवर्तन का वर्ष; जोखिम, उधार व जल्दबाजी टालें।', or: '୮ମରେ ମୁନ୍ଥା: ଗବେଷଣା ଓ ପରିବର୍ତ୍ତନର ବର୍ଷ; ବିପଦଜନକ ନିବେଶ ଓ ତରବର ନିଷ୍ପତ୍ତି ଟାଳନ୍ତୁ.' },
  9: { en: 'Muntha in 9th (Bhagya): Golden fortune, Guru grace, long pilgrimages & higher learning.', hi: 'नवम भाव (भाग्य) में मुंथा: उत्कृष्ट भाग्योदय, तीर्थयात्रा, धर्म व गुरु-कृपा का वर्ष।', or: '୯ମ (ଭାଗ୍ୟ)ରେ ମୁନ୍ଥା: ଶ୍ରେଷ୍ଠ ଭାଗ୍ୟୋଦୟ, ଗୁରୁ କୃପା, ଉଚ୍ଚ ଶିକ୍ଷା ଓ ତୀର୍ଥଯାତ୍ରା ଯୋଗ.' },
  10: { en: 'Muntha in 10th (Karma): Career zenith, awards, government recognition & public authority.', hi: 'दशम भाव (कर्म) में मुंथा: कार्यक्षेत्र में सर्वोच्च उन्नति, सम्मान व राज-लाभ का वर्ष।', or: '୧୦ମ (କର୍ମ)ରେ ମୁନ୍ଥା: କର୍ମକ୍ଷେତ୍ରରେ ଶିଖର ଉନ୍ନତି, ପଦ-ମର୍ଯ୍ୟାଦା ଓ ରାଜସମ୍ମାନ ପ୍ରାପ୍ତି.' },
  11: { en: 'Muntha in 11th (Labha): Peak gains, income rise, fulfilled desires & influential friends.', hi: 'एकादश भाव (लाभ) में मुंथा: सर्वोत्तम आय वृद्धि, इच्छापूर्ति और मित्र-सहयोग का वर्ष।', or: '୧୧ଶ (ଲାଭ)ରେ ମୁନ୍ଥା: ଆୟ ବୃଦ୍ଧି, ଇଚ୍ଛାପୂର୍ତ୍ତି ଓ ପ୍ରଭାବଶାଳୀ ମିତ୍ରଙ୍କ ସହଯୋଗ.' },
  12: { en: 'Muntha in 12th (Vyaya): Foreign travel, charitable charity, spiritual retreat; control expenses.', hi: 'द्वादश भाव (व्यय) में मुंथा: विदेश योग व आध्यात्मिक व्यय; अनावश्यक खर्च नियंत्रित रखें।', or: '୧୨ଶ (ବ୍ୟୟ)ରେ ମୁନ୍ଥା: ବିଦେଶ ଯାତ୍ରା, ଶୁଭ ଦାନ ଓ ଆଧ୍ୟାତ୍ମିକ ସାଧନା; ଅଯଥା ବ୍ୟୟ ରୋକନ୍ତୁ.' },
};

const ACTION_BY_PLANET: Record<PlanetName, { en: string; hi: string; or: string }> = {
  Surya: { en: 'Lead ethically, maintain morning Surya Arghya, build authority with humility.', hi: 'प्रातः सूर्य अर्घ्य दें, नेतृत्व निभाएं पर अहंकार से बचें।', or: 'ପ୍ରାତଃ ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ ଦିଅନ୍ତୁ, ନେତୃତ୍ୱ ନିଅନ୍ତୁ ଓ ବିନମ୍ରତା ରଖନ୍ତୁ.' },
  Chandra: { en: 'Nurture emotional balance, honour mother/elders, stay hydrated and meditate Mondays.', hi: 'मन शांत रखें, माता का आशीर्वाद लें व सोमवार शिव जल अर्पण करें।', or: 'ମାନସିକ ସନ୍ତୁଳନ ରଖନ୍ତୁ, ମାତୃ ସେବା ଓ ସୋମବାର ଶିବ ପୂଜା କରନ୍ତୁ.' },
  Mangala: { en: 'Channel courage into fitness, property/technical skills; skip impulsive speech.', hi: 'ऊर्जा को व्यायाम, भूमि-तकनीकी कार्य में लगाएं; आवेश से बचें।', or: 'ସାହସକୁ ବ୍ୟାୟାମ ଓ ବୈଷୟିକ କର୍ମରେ ଲଗାନ୍ତୁ; କ୍ରୋଧ ନିୟନ୍ତ୍ରଣ କରନ୍ତୁ.' },
  Budha: { en: 'Invest in learning, analytics, trade & communication; double-check signed papers.', hi: 'शिक्षा, व्यापार और संवाद कौशल निखारें; दस्तावेज जांच कर हस्ताक्षर करें।', or: 'ବିଦ୍ୟା, ବାଣିଜ୍ୟ ଓ ଗବେଷଣାରେ ନିବେଶ କରନ୍ତୁ; ଚୁକ୍ତିପତ୍ର ଯାଞ୍ଚ କରି ସ୍ୱାକ୍ଷର କରନ୍ତୁ.' },
  Guru: { en: 'Expand wisdom, dharma, teaching, marriage/family growth; honour mentors Thursday.', hi: 'ज्ञान, धर्म, शिक्षण एवं परिवार सुख बढ़ाएं; गुरुवार गुरु वंदना करें।', or: 'ଜ୍ଞାନ, ଧର୍ମ, ଶିକ୍ଷା ଓ ପାରିବାରିକ ଉନ୍ନତି କରନ୍ତୁ; ଗୁରୁବାର ଶ୍ରୀବିଷ୍ଣୁ ଓ ଗୁରୁଜନଙ୍କ ସେବା କରନ୍ତୁ।' },
  Shukra: { en: 'Refine creative craft, home harmony & savings; avoid luxury overspending.', hi: 'कला, संबंधों व बचत को सुदृढ़ करें; विलासिता के अतिव्यय से बचें।', or: 'କଳା, ଦାମ୍ପତ୍ୟ ମଧୁରତା ଓ ସଞ୍ଚୟ ବଢ଼ାନ୍ତୁ; ଅତି-ବ୍ୟୟରୁ ଦୂରେଇ ରୁହନ୍ତୁ.' },
  Shani: { en: 'Commit to long-term discipline, lawful ethics, service to workers & joint care.', hi: 'दीर्घकालिक अनुशासन, सत्यनिष्ठा व सेवा अपनाएं; स्वास्थ्य नियम निभाएं।', or: 'ଦୀର୍ଘକାଳୀନ ଶୃଙ୍ଖଳା, ନ୍ୟାୟନିଷ୍ଠ ପରିଶ୍ରମ ଓ ସେବା କରନ୍ତୁ; ସ୍ୱାସ୍ଥ୍ୟ ନିୟମ ପାଳନ କରନ୍ତୁ.' },
  Rahu: { en: 'Harness technology & global networks transparently; avoid shortcuts or illusions.', hi: 'प्रौद्योगिकी व विदेश अवसर अपनाएं; शॉर्टकट व भ्रम से दूर रहें।', or: 'ଆଧୁନିକ ପ୍ରଯୁକ୍ତି ଓ ବିଦେଶ ଯୋଗାଯୋଗ ବଢ଼ାନ୍ତୁ; ଭ୍ରମ ଓ ଶର୍ଟକଟ୍ ଟାଳନ୍ତୁ.' },
  Ketu: { en: 'Prioritize inner clarity, spiritual study, precision craft & detached seva.', hi: 'आध्यात्मिक स्पष्टता, शोध एवं निष्काम सेवा को प्राथमिकता दें।', or: 'ଆତ୍ମଚିନ୍ତନ, ଶାସ୍ତ୍ର ଗବେଷଣା ଓ ନିଷ୍କାମ ସେବାକୁ ପ୍ରାଥମିକତା ଦିଅନ୍ତୁ.' },
};

const CAUTION_BY_HOUSE: Record<number, { en: string; hi: string; or: string }> = {
  1: { en: 'Guard against ego strain and headaches', hi: 'सिरदर्द व अहंकार से बचें', or: 'ଅହଂକାର ଓ ଶିରପୀଡ଼ାରୁ ବଞ୍ଚନ୍ତୁ' },
  2: { en: 'Watch harsh speech and family spending', hi: 'कठोर वाणी व पारिवारिक खर्च पर संयम रखें', or: 'କଟୁ ବାଣୀ ଓ କୌଟୁମ୍ବିକ ବ୍ୟୟରେ ସଂଯମ ରଖନ୍ତୁ' },
  3: { en: 'Verify travel plans & sibling talks', hi: 'यात्रा योजना व भाई-बंधु संवाद स्पष्ट रखें', or: 'ଯାତ୍ରା ଯୋଜନା ଓ ଭ୍ରାତୃ ଆଲୋଚନା ସ୍ପଷ୍ଟ ରଖନ୍ତୁ' },
  4: { en: 'Protect mother health & domestic peace', hi: 'मातृ स्वास्थ्य व गृह शांति का ध्यान रखें', or: 'ମାତୃ ସ୍ୱାସ୍ଥ୍ୟ ଓ ଗୃହ ଶାନ୍ତି ରକ୍ଷା କରନ୍ତୁ' },
  5: { en: 'Avoid speculative bets; focus on study', hi: 'सट्टेबाजी से बचें; अध्ययन पर ध्यान दें', or: 'ଜୁଆ-ଅନୁମାନରୁ ବଞ୍ଚନ୍ତୁ; ବିଦ୍ୟାରେ ମନ ଦିଅନ୍ତୁ' },
  6: { en: 'Prevent debt & digestive fatigue', hi: 'नए ऋण और पाचन थकान से बचें', or: 'ଋଣ ଓ ପାଚନ କ୍ଳାନ୍ତିରୁ ସତର୍କ ରୁହନ୍ତୁ' },
  7: { en: 'Balance partner expectations gently', hi: 'जीवनसाथी/साझेदार से धैर्यपूर्वक संवाद करें', or: 'ଜୀବନସାଥୀ ଓ ସହଭାଗୀଙ୍କ ସହ ଧୈର୍ଯ୍ୟରେ କଥା ହୁଅନ୍ତୁ' },
  8: { en: 'Drive carefully; keep health checkups', hi: 'वाहन सावधानी से चलाएं; स्वास्थ्य जांच कराएं', or: 'ଯାନବାହନ ସାବଧାନତାରେ ଚଳାନ୍ତୁ; ସ୍ୱାସ୍ଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ' },
  9: { en: 'Stay ethical & honor mentors’ counsel', hi: 'धर्म-नीति व गुरुओं की सलाह का सम्मान करें', or: 'ଧର୍ମ-ନୀତି ଓ ଗୁରୁଜନଙ୍କ ଉପଦେଶ ପାଳନ କରନ୍ତୁ' },
  10: { en: 'Separate work stress from home rest', hi: 'कार्य तनाव को घर के विश्राम से अलग रखें', or: 'କର୍ମ ଚାପକୁ ଘରର ଶାନ୍ତିରୁ ଦୂରରେ ରଖନ୍ତୁ' },
  11: { en: 'Vet friends & diversify income safely', hi: 'मित्रों की परख करें व आय सुरक्षित रखें', or: 'ମିତ୍ର ଚିହ୍ନି ଚଳନ୍ତୁ ଓ ଆୟ ସୁରକ୍ଷିତ ରଖନ୍ତୁ' },
  12: { en: 'Audit hidden outflows & guard sleep', hi: 'अनावश्यक खर्च व अनिद्रा पर नियंत्रण रखें', or: 'ଗୁପ୍ତ ଖର୍ଚ୍ଚ ଓ ଅନିଦ୍ରା ଉପରେ ନିୟନ୍ତ୍ରଣ ରଖନ୍ତୁ' },
};

/**
 * Authentic Classical Tajika Nilakanthi Annual Varshaphala Summary for any chosen year (1900–2150).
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

  // Authentic Tajika Varsha Pravesha instant (native's birthday anniversary in targetYear, 1900–2150)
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
        en: `${pEn} transits ${ordEn} from Moon (${fav ? 'Favourable Gochara boost' : 'Patience & steady grace needed'}).`,
        hi: `${pHi} जन्म चंद्र से ${ordHi} भाव में गोचर (${fav ? 'शुभ फलदायी' : 'धैर्य व उपाय अपेक्षित'})।`,
        or: `${pOr} ଜନ୍ମ ରାଶିରୁ ${ordOr} ଭାବରେ ଗୋଚର (${fav ? 'ଶୁଭ ଫଳଦାୟୀ' : 'ଧୈର୍ଯ୍ୟ ଓ ଉପାୟ ଦରକାର'}).`,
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
    munthaHouseInterpretation: MUNTHA_HOUSE_INTERPRETATION[munthaHouseFromLagna] || MUNTHA_HOUSE_INTERPRETATION[1],
    yearMaha: yearDasha.maha,
    yearAntar: yearDasha.antar,
    majorTransits,
  };
}

/**
 * Full 120-Year Lifetime Vimshottari Mahadasha Roadmap (AstroSage-style Whole Life Plan).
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
    const topAntars = (d.subDashas || []).slice(0, 3).map(sd => ({
      planet: sd.planet,
      startDate: sd.startDate.slice(0, 4),
      endDate: sd.endDate.slice(0, 4),
    }));

    const basePhala = getDashaPhala(d.planet);
    const act = ACTION_BY_PLANET[d.planet];
    const caut = CAUTION_BY_HOUSE[planetPos.house] || CAUTION_BY_HOUSE[1];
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
      actionAdvice: act,
      cautionAdvice: caut,
    };
  });
}

export const DASHA_PHALA_TEXT: Record<string, { en: string; hi: string; or: string }> = {
  Surya: {
    en: 'Surya Dasha elevates leadership, administrative recognition, government favour, and father-line goodwill. Avoid stubborn pride, nurture heart & eye vitality, and offer Arghya water to the rising Sun with Aditya Hridaya Stotra.',
    hi: 'सूर्य दशा में प्रशासनिक सम्मान, पद-प्रतिष्ठा, राजपक्ष से लाभ एवं पितृ-सहयोग में वृद्धि होती है। अहंकार व क्रोध से बचें, नेत्र-हृदय स्वास्थ्य का ध्यान रखें तथा प्रातः सूर्य को अर्घ्य देकर आदित्य हृदय स्तोत्र का पाठ करें।',
    or: 'ସୂର୍ଯ୍ୟ ଦଶାରେ ରାଜସମ୍ମାନ, ପ୍ରଶାସନିକ ଉନ୍ନତି, କର୍ମକ୍ଷେତ୍ରରେ ନେତୃତ୍ୱ ଓ ପିତୃପକ୍ଷରୁ ସହଯୋଗ ବୃଦ୍ଧି ହୁଏ। ଅହଂକାର ଓ କ୍ରୋଧରୁ ଦୂରେଇ ରୁହନ୍ତୁ, ହୃଦୟ ଓ ଚକ୍ଷୁ ଯତ୍ନ ନିଅନ୍ତୁ ଏବଂ ପ୍ରାତଃ ସୂର୍ଯ୍ୟଙ୍କୁ ଅର୍ଘ୍ୟ ଅର୍ପଣ କରନ୍ତୁ।'
  },
  Chandra: {
    en: 'Chandra Dasha blesses emotional peace, maternal support, travel, creativity, and public goodwill. Guard against mood swings or overthinking during waning lunar phases; practice evening meditation and offer water or milk to Shiva.',
    hi: 'चंद्र दशा में मन की शांति, माता का आशीर्वाद, जनसंपर्क, रचनात्मकता व सुखद यात्राओं का योग बनता है। कृष्ण पक्ष में भावनात्मक अस्थिरता से बचें; सोमवार को शिव अभिषेक तथा शांति मंत्र का जप लाभकारी रहेगा।',
    or: 'ଚନ୍ଦ୍ର ଦଶାରେ ମାନସିକ ପ୍ରଶାନ୍ତି, ମାତୃ ଆଶୀର୍ବାଦ, ଯାତ୍ରା ଓ ସୃଜନଶୀଳ କାର୍ଯ୍ୟରେ ସଫଳତା ମିଳେ। ଅତ୍ୟଧିକ ଭାବପ୍ରବଣତାରୁ ବଞ୍ଚନ୍ତୁ; ସୋମବାର ଶିବ ଅଭିଷେକ ଓ ସୋମ ମନ୍ତ୍ର ଜପ ଅତ୍ୟନ୍ତ ଶୁଭଦାୟକ।'
  },
  Mangala: {
    en: 'Mangala Dasha kindles fearless courage, ambition, technical brilliance, and gains through land or property. Temper impulsive arguments and haste in driving; recite Hanuman Chalisa on Tuesdays and channel energy into disciplined exercise.',
    hi: 'मंगल दशा में साहस, पराक्रम, तकनीकी दक्षता तथा भूमि-भवन से जुड़े लाभ प्राप्त होते हैं। आवेश, जल्दबाजी और पारिवारिक विवादों से बचें; मंगलवार को हनुमान चालीसा पाठ और नियमित व्यायाम से ऊर्जा संतुलित रखें।',
    or: 'ମଙ୍ଗଳ ଦଶାରେ ଅଦମ୍ୟ ସାହସ, ପରାକ୍ରମ, ଯାନ୍ତ୍ରିକ ଦକ୍ଷତା ଓ ଭୂମି-ସମ୍ପତ୍ତିରୁ ଲାଭ ପ୍ରାପ୍ତ ହୁଏ। ତରବର ନିଷ୍ପତ୍ତି ଓ କ୍ରୋଧକୁ ନିୟନ୍ତ୍ରଣ କରନ୍ତୁ; ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିଶା ପାଠ ଓ ଶୃଙ୍ଖଳିତ ବ୍ୟାୟାମ ଶୁଭଫଳ ଦିଏ।'
  },
  Budha: {
    en: 'Budha Dasha sharpens intellect, analytical speech, trade, academic laurels, and written agreements. Double-check financial documents before signing, avoid nervous exhaustion, and chant Vishnu Sahasranama or Budha mantra on Wednesdays.',
    hi: 'बुध दशा में प्रखर बुद्धि, वाक-चातुर्य, शिक्षा, लेखन, लेखांकन एवं व्यापार में उत्कृष्ट प्रगति होती है। अनुबंध व वित्तीय दस्तावेजों की भली-भांति जांच करें; बुधवार को विष्णु सहस्रनाम पाठ व हरित वस्तु दान शुभ रहेगा।',
    or: 'ବୁଧ ଦଶାରେ ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି, ବାଗ୍ମିତା, ବିଦ୍ୟା, ଗବେଷଣା ଓ ବାଣିଜ୍ୟ-ବ୍ୟବସାୟରେ ବିଶେଷ ଉନ୍ନତି ହୁଏ। ଆର୍ଥିକ କାଗଜପତ୍ର ସ୍ୱାକ୍ଷର ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ; ବୁଧବାର ବିଷ୍ଣୁ ସହସ୍ରନାମ ପାଠ ଓ ତୁଳସୀ ସେବା ଶୁଭ।'
  },
  Guru: {
    en: 'Guru Dasha awakens divine grace, higher wisdom, marriage harmony, progeny blessings, and ethical prosperity. Honor teachers and elders, maintain dietary moderation for liver health, and practice Thursday Sri Vishnu / Brihaspati devotion.',
    hi: 'गुरु दशा में दैवीय कृपा, ज्ञान-विवेक, विवाह-संतान सुख, गुरुजनों का सानिध्य और धर्मसम्मत समृद्धि प्राप्त होती है। गुरुओं व बड़ों का सम्मान करें, सात्विक आहार अपनाएं एवं गुरुवार को भगवान श्रीविष्णु व बृहस्पति पूजन करें।',
    or: 'ଗୁରୁ ଦଶାରେ ଦୈବୀ କୃପା, ଉଚ୍ଚ ଜ୍ଞାନ, ଦାମ୍ପତ୍ୟ-ସନ୍ତାନ ସୁଖ, ଗୁରୁଜନଙ୍କ ଆଶୀର୍ବାଦ ଓ ଧର୍ମସମ୍ମତ ସମୃଦ୍ଧି ମିଳେ। ଗୁରୁ ଓ ବୟୋଜ୍ୟେଷ୍ଠଙ୍କ ସେବା କରନ୍ତୁ ଏବଂ ଗୁରୁବାର ଶ୍ରୀବିଷ୍ଣୁ ଓ ବୃହସ୍ପତି ଉପାସନା କରନ୍ତୁ।'
  },
  Shukra: {
    en: 'Shukra Dasha ushers artistic refinement, marital warmth, comforts, vehicles, and diplomatic wealth. Avoid indulgent overspending or sweetness excess; cultivate gratitude and worship Mahalakshmi cleanly on Fridays.',
    hi: 'शुक्र दशा में कलात्मक निखार, दांपत्य माधुर्य, वाहन-ऐश्वर्य, संगीत और आर्थिक समृद्धि का विस्तार होता है। विलासिता में अति-व्यय से बचें; शुक्रवार को स्वच्छता एवं महालक्ष्मी आराधना से स्थायी सुख मिलेगा।',
    or: 'ଶୁକ୍ର ଦଶାରେ କଳା, ସୌନ୍ଦର୍ଯ୍ୟ, ଦାମ୍ପତ୍ୟ ମଧୁରତା, ଯାନବାହନ ଓ ଆର୍ଥିକ ସୁଖ-ସମୃଦ୍ଧି ବୃଦ୍ଧି ପାଏ। ଅଯଥା ଅତି-ବ୍ୟୟରୁ ଦୂରେଇ ରୁହନ୍ତୁ; ଶୁକ୍ରବାର ଶୁଦ୍ଧ ମନରେ ମା’ ମହାଲକ୍ଷ୍ମୀଙ୍କ ଆରାଧନା କରନ୍ତୁ।'
  },
  Shani: {
    en: 'Shani Dasha rewards patient perseverance, legal discipline, slow-built lasting assets, and service to the humble. Never take ethical shortcuts, care for joints and sleep hygiene, and light a sesame-oil lamp on Saturday evenings.',
    hi: 'शनि दशा धैर्य, अनुशासन, परिश्रम और न्यायप्रियता से स्थायी संपत्ति, कर्मसिद्धि व दीर्घकालीन सफलता प्रदान करती है। अनैतिक शॉर्टकट से बचें, घुटनों-नींद का ध्यान रखें और शनिवार संध्या तिल के तेल का दीपक जलाएं।',
    or: 'ଶନି ଦଶାରେ ଧୈର୍ଯ୍ୟ, ଶୃଙ୍ଖଳା, ନ୍ୟାୟନିଷ୍ଠ କଠିନ ପରିଶ୍ରମ ଦ୍ୱାରା ସ୍ଥାୟୀ ସମ୍ପତ୍ତି ଓ ଦୀର୍ଘକାଳୀନ ସଫଳତା ମିଳେ। ଅସତ୍ ମାର୍ଗ ବର୍ଜନ କରନ୍ତୁ, ଶରୀରର ଯତ୍ନ ନିଅନ୍ତୁ ଏବଂ ଶନିବାର ସନ୍ଧ୍ୟାରେ ରାଶି ତେଲ ଦୀପ ଜାଳନ୍ତୁ।'
  },
  Rahu: {
    en: 'Rahu Dasha opens foreign connections, digital innovation, research breakthroughs, and sudden rise in stature. Anchor decisions in transparency and advice from trusted mentors to avoid illusions, and practice calm mantra meditation.',
    hi: 'राहु दशा में विदेश संपर्क, आधुनिक तकनीक, शोध-नवाचार एवं आकस्मिक उन्नति के द्वार खुलते हैं। भ्रम और शीघ्रता से बचने हेतु पारदर्शिता व अनुभवी सलाह अपनाएं; नियमित ध्यान तथा दुर्गा/राहु मंत्र जप करें।',
    or: 'ରାହୁ ଦଶାରେ ବିଦେଶ ଯୋଗାଯୋଗ, ଆଧୁନିକ ପ୍ରଯୁକ୍ତି, ଗବେଷଣା ଓ ଆକସ୍ମିକ ଉନ୍ନତିର ସୁଯୋଗ ଖୋଲେ। ଭ୍ରମ ଓ ତରବରରୁ ବଞ୍ଚିବାକୁ ସତ୍ୟନିଷ୍ଠା ଓ ଗୁରୁଜନଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ ଏବଂ ନିୟମିତ ଧ୍ୟାନ କରନ୍ତୁ।'
  },
  Ketu: {
    en: 'Ketu Dasha deepens spiritual intuition, detachment from superficial noise, occult scholarship, and healing grace. Embrace purposeful service rather than withdrawal, guard against scattered focus, and revere Ganesha or Lord Shiva.',
    hi: 'केतु दशा में आध्यात्मिक अंतर्दृष्टि, वैराग्य, गूढ़ शास्त्र ज्ञान व आत्म-संशोधन की शक्ति जाग्रत होती है। एकाकीपन के बजाय निष्काम कर्म और सेवा को अपनाएं तथा श्री गणेश या महादेव की नियमित उपासना करें।',
    or: 'କେତୁ ଦଶାରେ ଆଧ୍ୟାତ୍ମିକ ଅନ୍ତର୍ଦୃଷ୍ଟି, ବୈରାଗ୍ୟ, ଗୂଢ଼ ଶାସ୍ତ୍ରଜ୍ଞାନ ଓ ଆତ୍ମଶୁଦ୍ଧି ଜାଗ୍ରତ ହୁଏ। ଅଯଥା ଉଦାସୀନତା ଛାଡ଼ି ନିଷ୍କାମ ସେବା ଓ ଶ୍ରୀଗଣେଶ କିମ୍ବା ଶିବ ଉପାସନାରେ ମନ ଲଗାନ୍ତୁ।'
  },
};
export function getDashaPhala(planet: PlanetName): { en: string; hi: string; or: string } { return DASHA_PHALA_TEXT[planet] ?? DASHA_PHALA_TEXT.Guru; }

