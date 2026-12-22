import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import { timeRange } from '../ui/timeRange';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import {
  CivilDateParts,
  IST_OFFSET_MINUTES,
  addCivilDays,
  civilDate,
  getIstCivilDateParts,
  getIstClockMinutes,
  istInstantFromMinutes,
} from '../astronomy/istTime';

export type RegionalCalendarSystemId =
  | 'odisha_solar'
  | 'north_purnimanta'
  | 'west_deccan_amanta'
  | 'tamil_thirukanitha'
  | 'kerala_kollavarsham'
  | 'bengal_bangabda'
  | 'assam_bhaskarabda'
  | 'punjab_bikrami'
  | 'india_national';

export type RegionalSankrantiRule =
  | 'odisha_transit_day'
  | 'odisha_sunrise'
  | 'odisha_evening'
  | 'assam_noon'
  | 'tamil_sunset'
  | 'kerala_aparahna'
  | 'bengal_midnight'
  | 'punjab_sangrand';

export interface TrilingualText {
  or: string;
  hi: string;
  en: string;
}

export type GowriId = 'uthi' | 'amirdha' | 'laabam' | 'dhanam' | 'sugam' | 'soram' | 'visham' | 'rogam';

export interface GowriPart {
  id: GowriId;
  name: TrilingualText;
  window: TrilingualText;
  /** IST minutes of the civil day (over 1440 after midnight). */
  startMin: number;
  endMin: number;
}

/** Good parts (Gowri Nalla Neram) of the day and of the night. */
export interface TamilNallaNeramInfo {
  gowriDay: GowriPart[];
  gowriNight: GowriPart[];
}

export interface RegionalSolarDateResult {
  rashiIdx: number;
  solarDay: number;
  monthLength: number;
  monthStartParts: CivilDateParts;
  sankrantiInstant: Date;
  solarYear: number;
  meshaStartSerial: number;
  makaraStartSerial: number;
  simhaStartSerial: number;
  meenaStartSerial: number;
}

export interface RegionalCalendarInfo {
  systemId: RegionalCalendarSystemId;
  isSolarPrimary: boolean;
  calendarName: TrilingualText;
  primaryMonthName: TrilingualText;
  shortMonthName: TrilingualText;
  primaryDayNumber?: number;
  monthLength?: number;
  compactCellBadge: TrilingualText;
  fullDateLine: TrilingualText;
  primaryEra: TrilingualText;
  primaryEraNumber: number;
  secondaryEra?: TrilingualText;
  secondaryEraNumber?: number;
  samvatsara?: TrilingualText;
  vikramSamvatYear: number;
  shakaSamvatYear: number;
  kaliyugaYear: number;
  tamilTimings?: TamilNallaNeramInfo;
}

interface RegionalMonthEntry {
  or: string;
  hi: string;
  en: string;
  shortOr?: string;
  shortHi?: string;
  shortEn: string;
}

const ODIA_DIGITS = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
const DEVA_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

function toOdiaDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => ODIA_DIGITS[Number(d)]);
}

function toDevaDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => DEVA_DIGITS[Number(d)]);
}

function formatTimeAscii(totalMinutes: number): string {
  let m = Math.round(totalMinutes) % 1440;
  if (m < 0) m += 1440;
  const h = Math.floor(m / 60);
  const mins = m % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const dh = h % 12 === 0 ? 12 : h % 12;
  return `${String(dh).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

function formatWindowTrilingual(startMin: number, endMin: number): TrilingualText {
  const sEn = formatTimeAscii(startMin);
  const eEn = formatTimeAscii(endMin);
  // Same day-part words as `formatTime` in i18n.tsx
  const partIdx = (min: number) => {
    const h = Math.floor((((Math.round(min) % 1440) + 1440) % 1440) / 60);
    return h < 4 ? 0 : h < 7 ? 1 : h < 12 ? 2 : h < 17 ? 3 : h < 20 ? 4 : 5;
  };
  const HI_PARTS = ['निशीथ', 'प्रातः', 'पूर्वाह्न', 'अपराह्न', 'सायं', 'रात्रि'];
  const OR_PARTS = ['ନିଶୀଥ', 'ପ୍ରାତଃ', 'ପୂର୍ବାହ୍ନ', 'ଅପରାହ୍ନ', 'ସନ୍ଧ୍ୟା', 'ରାତ୍ରି'];
  const withPart = (text: string, min: number, parts: string[]) => text.replace(/AM|PM/, parts[partIdx(min)]);

  return {
    or: timeRange(toOdiaDigits(withPart(sEn, startMin, OR_PARTS)), toOdiaDigits(withPart(eEn, endMin, OR_PARTS))),
    hi: timeRange(toDevaDigits(withPart(sEn, startMin, HI_PARTS)), toDevaDigits(withPart(eEn, endMin, HI_PARTS))),
    en: timeRange(sEn, eEn),
  };
}

function wrapSigned180(deg: number): number {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

function daySerialFromParts(p: CivilDateParts): number {
  return Math.floor(Date.UTC(p.year, p.month, p.day) / 86400000);
}

// 60-Year Jovian Samvatsara Cycle (Prabhava [0] = 1987 CE, Parabhava [39] = 2026 CE)
export const SAMVATSARA_60: readonly TrilingualText[] = [
  { en: 'Prabhava', hi: 'प्रभव', or: 'ପ୍ରଭବ' },
  { en: 'Vibhava', hi: 'विभव', or: 'ବିଭବ' },
  { en: 'Shukla', hi: 'शुक्ल', or: 'ଶୁକ୍ଳ' },
  { en: 'Pramodoota', hi: 'प्रमोदूत', or: 'ପ୍ରମୋଦୂତ' },
  { en: 'Prajothpatti', hi: 'प्रजोत्पत्ति', or: 'ପ୍ରଜୋତ୍ପତ୍ତି' },
  { en: 'Angirasa', hi: 'अंगिरस', or: 'ଅଙ୍ଗିରସ' },
  { en: 'Shrimukha', hi: 'श्रीमुख', or: 'ଶ୍ରୀମୁଖ' },
  { en: 'Bhava', hi: 'भाव', or: 'ଭାବ' },
  { en: 'Yuva', hi: 'युवा', or: 'ଯୁବା' },
  { en: 'Dhata', hi: 'धाता', or: 'ଧାତା' },
  { en: 'Ishvara', hi: 'ईश्वर', or: 'ଈଶ୍ୱର' },
  { en: 'Bahudhanya', hi: 'बहुधान्य', or: 'ବହୁଧାନ୍ୟ' },
  { en: 'Pramathi', hi: 'प्रमाथी', or: 'ପ୍ରମାଥୀ' },
  { en: 'Vikrama', hi: 'विक्रम', or: 'ବିକ୍ରମ' },
  { en: 'Vrisha', hi: 'वृष', or: 'ବୃଷ' },
  { en: 'Chitrabhanu', hi: 'चित्रभानु', or: 'ଚିତ୍ରଭାନୁ' },
  { en: 'Svabhanu', hi: 'स्वभानु', or: 'ସ୍ୱଭାନୁ' },
  { en: 'Tarana', hi: 'तारण', or: 'ତାରଣ' },
  { en: 'Parthiva', hi: 'पार्थिव', or: 'ପାର୍ଥିବ' },
  { en: 'Vyaya', hi: 'व्यय', or: 'ବ୍ୟୟ' },
  { en: 'Sarvajit', hi: 'सर्वजित्', or: 'ସର୍ବଜିତ୍' },
  { en: 'Sarvadhari', hi: 'सर्वधारी', or: 'ସର୍ବଧାରୀ' },
  { en: 'Virodhi', hi: 'विरोधी', or: 'ବିରୋଧୀ' },
  { en: 'Vikriti', hi: 'विकृति', or: 'ବିକୃତି' },
  { en: 'Khara', hi: 'खर', or: 'ଖର' },
  { en: 'Nandana', hi: 'नन्दन', or: 'ନନ୍ଦନ' },
  { en: 'Vijaya', hi: 'विजय', or: 'ବିଜୟ' },
  { en: 'Jaya', hi: 'जय', or: 'ଜୟ' },
  { en: 'Manmatha', hi: 'मन्मथ', or: 'ମନ୍ମଥ' },
  { en: 'Durmukhi', hi: 'दुर्मुखी', or: 'ଦୁର୍ମୁଖୀ' },
  { en: 'Hevilambi', hi: 'हेवलम्बी', or: 'ହେମଲମ୍ବୀ' },
  { en: 'Vilambi', hi: 'विलम्बी', or: 'ବିଳମ୍ବୀ' },
  { en: 'Vikari', hi: 'विकारी', or: 'ବିକାରୀ' },
  { en: 'Sharvari', hi: 'शार्वरी', or: 'ଶାର୍ବରୀ' },
  { en: 'Plava', hi: 'प्लव', or: 'ପ୍ଲବ' },
  { en: 'Shubhakrit', hi: 'शुभकृत्', or: 'ଶୁଭକୃତ୍' },
  { en: 'Shobhakrit', hi: 'शोभकृत्', or: 'ଶୋଭକୃତ୍' },
  { en: 'Krodhi', hi: 'क्रोधी', or: 'କ୍ରୋଧୀ' },
  { en: 'Vishvavasu', hi: 'विश्वावसु', or: 'ବିଶ୍ୱାବସୁ' },
  { en: 'Parabhava', hi: 'पराभव', or: 'ପରାଭବ' },
  { en: 'Plavanga', hi: 'प्लवंग', or: 'ପ୍ଲବଙ୍ଗ' },
  { en: 'Kilaka', hi: 'कीलक', or: 'କୀଳକ' },
  { en: 'Saumya', hi: 'सौम्य', or: 'ସୌମ୍ୟ' },
  { en: 'Sadharana', hi: 'साधारण', or: 'ସାଧାରଣ' },
  { en: 'Virodhikrit', hi: 'विरोधिकृत्', or: 'ବିରୋଧିକୃତ୍' },
  { en: 'Paridhavi', hi: 'परिधावी', or: 'ପରିଧାବୀ' },
  { en: 'Pramadicha', hi: 'प्रमादीच', or: 'ପ୍ରମାଦୀଚ' },
  { en: 'Ananda', hi: 'आनन्द', or: 'ଆନନ୍ଦ' },
  { en: 'Rakshasa', hi: 'राक्षस', or: 'ରାକ୍ଷସ' },
  { en: 'Nala', hi: 'नल', or: 'ନଳ' },
  { en: 'Pingala', hi: 'पिंगल', or: 'ପିଙ୍ଗଳ' },
  { en: 'Kalayukta', hi: 'कालयुक्त', or: 'କାଳଯୁକ୍ତ' },
  { en: 'Siddharthi', hi: 'सिद्धार्थी', or: 'ସିଦ୍ଧାର୍ଥୀ' },
  { en: 'Raudri', hi: 'रौद्री', or: 'ରୌଦ୍ରୀ' },
  { en: 'Durmati', hi: 'दुर्मति', or: 'ଦୁର୍ମତି' },
  { en: 'Dundubhi', hi: 'दुन्दुभी', or: 'ଦୁନ୍ଦୁଭୀ' },
  { en: 'Rudhirodgari', hi: 'रुधिरोद्गारी', or: 'ରୁଧିରୋଦ୍ଗାରୀ' },
  { en: 'Raktakshi', hi: 'रक्ताक्षी', or: 'ରକ୍ତାକ୍ଷୀ' },
  { en: 'Krodhana', hi: 'क्रोधन', or: 'କ୍ରୋଧନ' },
  { en: 'Akshaya', hi: 'अक्षय', or: 'ଅକ୍ଷୟ' },
];

export function getSamvatsaraForYear(gregorianBaseYear: number): TrilingualText {
  const idx = (((gregorianBaseYear - 1987) % 60) + 60) % 60;
  return SAMVATSARA_60[idx];
}

/**
 * Samvatsara of the northern (Barhaspatya) count, which follows Jupiter and skips one name about every 85 years.
 * Published: Vikram 2078 (2021) = Rakshasa, because Ananda was skipped; 2079 = Nala; 2083 (2026) = Raudra.
 * The skips before and after this one (about 1936 and 2106) are not checked against a published Panchang, so
 * outside 1940-2103 no name is given.
 */
export function getNorthSamvatsaraForYear(chaitradiBaseYear: number): TrilingualText | undefined {
  if (chaitradiBaseYear < 1940 || chaitradiBaseYear > 2103) return undefined;
  const idx = chaitradiBaseYear >= 2021 ? chaitradiBaseYear - 2021 + 48 : chaitradiBaseYear - 2020 + 46;
  const name = SAMVATSARA_60[((idx % 60) + 60) % 60];
  return name.en === 'Raudri' ? { en: 'Raudra', hi: 'रौद्र', or: 'ରୌଦ୍ର' } : name;
}

// Indexed strictly by Nirayana Solar Rashi (0 = Mesha .. 11 = Meena)
export const ODIA_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Baisakha', hi: 'वैशाख', or: 'ବୈଶାଖ', shortEn: 'Bai' },
  { en: 'Jyestha', hi: 'ज्येष्ठ', or: 'ଜ୍ୟେଷ୍ଠ', shortEn: 'Jye' },
  { en: 'Asadha', hi: 'आषाढ़', or: 'ଆଷାଢ଼', shortEn: 'Asa' },
  { en: 'Sravana', hi: 'श्रावण', or: 'ଶ୍ରାବଣ', shortEn: 'Sra' },
  { en: 'Bhadraba', hi: 'भाद्रपद', or: 'ଭାଦ୍ରବ', shortEn: 'Bha' },
  { en: 'Aswina', hi: 'अश्विन', or: 'ଆଶ୍ୱିନ', shortEn: 'Asw' },
  { en: 'Kartika', hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ', shortEn: 'Kar' },
  { en: 'Margasira', hi: 'मार्गशीर्ष', or: 'ମାର୍ଗଶୀର', shortEn: 'Mar' },
  { en: 'Pausha', hi: 'पौष', or: 'ପୌଷ', shortEn: 'Pau' },
  { en: 'Magha', hi: 'माघ', or: 'ମାଘ', shortEn: 'Mag' },
  { en: 'Phalguna', hi: 'फाल्गुन', or: 'ଫାଲ୍ଗୁନ', shortEn: 'Pha' },
  { en: 'Chaitra', hi: 'चैत्र', or: 'ଚୈତ୍ର', shortEn: 'Cha' },
];

export const TAMIL_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Chithirai', hi: 'चित्तिरई', or: 'ଚିତ୍ତିରାଇ', shortEn: 'Chi' },
  { en: 'Vaikasi', hi: 'वैकासी', or: 'ବୈକାଶୀ', shortEn: 'Vai' },
  { en: 'Aani', hi: 'आनी', or: 'ଆନୀ', shortEn: 'Aani' },
  { en: 'Aadi', hi: 'आडी', or: 'ଆଡ଼ୀ', shortEn: 'Aadi' },
  { en: 'Aavani', hi: 'आवणी', or: 'ଆବଣୀ', shortEn: 'Aav' },
  { en: 'Purattasi', hi: 'पुरट्टासी', or: 'ପୁରଟ୍ଟାଶୀ', shortEn: 'Pur' },
  { en: 'Aippasi', hi: 'ऐप्पसी', or: 'ଐପ୍ପାଶୀ', shortEn: 'Aip' },
  { en: 'Karthigai', hi: 'कार्तिगई', or: 'କାର୍ତ୍ତିଗାଇ', shortEn: 'Kar' },
  { en: 'Margazhi', hi: 'मार्कज़ी', or: 'ମାର୍ଗଳୀ', shortEn: 'Mar' },
  { en: 'Thai', hi: 'तई', or: 'ଥାଇ', shortEn: 'Thai' },
  { en: 'Maasi', hi: 'मासी', or: 'ମାସୀ', shortEn: 'Maa' },
  { en: 'Panguni', hi: 'पंगुनी', or: 'ପଙ୍ଗୁନୀ', shortEn: 'Pan' },
];

export const MALAYALAM_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Medam', hi: 'मेडम', or: 'ମେଡ଼ମ', shortEn: 'Med' },
  { en: 'Edavam', hi: 'एडवम', or: 'ଏଡ଼ବମ', shortEn: 'Eda' },
  { en: 'Mithunam', hi: 'मिथुनम', or: 'ମିଥୁନମ', shortEn: 'Mit' },
  { en: 'Karkidakam', hi: 'कर्किडकम', or: 'କର୍କିଡ଼କମ', shortEn: 'Kar' },
  { en: 'Chingam', hi: 'चिंगम', or: 'ଚିଙ୍ଗମ', shortEn: 'Chi' },
  { en: 'Kanni', hi: 'कन्नी', or: 'କନ୍ନୀ', shortEn: 'Kan' },
  { en: 'Thulam', hi: 'तुलम', or: 'ତୁଳମ', shortEn: 'Thu' },
  { en: 'Vrishchikam', hi: 'वृश्चिकम', or: 'ବୃଶ୍ଚିକମ', shortEn: 'Vri' },
  { en: 'Dhanu', hi: 'धनु', or: 'ଧନୁ', shortEn: 'Dha' },
  { en: 'Makaram', hi: 'मकरम', or: 'ମକରମ', shortEn: 'Mak' },
  { en: 'Kumbham', hi: 'कुम्भम', or: 'କୁମ୍ଭମ', shortEn: 'Kum' },
  { en: 'Meenam', hi: 'मीनम', or: 'ମୀନମ', shortEn: 'Mee' },
];

export const BENGALI_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Boishakh', hi: 'बैशाख', or: 'ବୈଶାଖ', shortEn: 'Boi' },
  { en: 'Joishtho', hi: 'ज्यैष्ठ', or: 'ଜ୍ୟୈଷ୍ଠ', shortEn: 'Joi' },
  { en: 'Asharh', hi: 'आषाढ़', or: 'ଆଷାଢ଼', shortEn: 'Ash' },
  { en: 'Srabon', hi: 'श्रावण', or: 'ଶ୍ରାବଣ', shortEn: 'Sra' },
  { en: 'Bhadro', hi: 'भाद्र', or: 'ଭାଦ୍ର', shortEn: 'Bha' },
  { en: 'Ashwin', hi: 'आश्विन', or: 'ଆଶ୍ୱିନ', shortEn: 'Asw' },
  { en: 'Kartik', hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ', shortEn: 'Kar' },
  { en: 'Agrohayon', hi: 'अग्रहायण', or: 'ଅଗ୍ରହାୟଣ', shortEn: 'Agr' },
  { en: 'Poush', hi: 'पौष', or: 'ପୌଷ', shortEn: 'Pou' },
  { en: 'Magh', hi: 'माघ', or: 'ମାଘ', shortEn: 'Mag' },
  { en: 'Falgun', hi: 'फाल्गुन', or: 'ଫାଲ୍ଗୁନ', shortEn: 'Fal' },
  { en: 'Choitro', hi: 'चैत्र', or: 'ଚୈତ୍ର', shortEn: 'Cho' },
];

export const ASSAMESE_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Bohag', hi: 'बोहाग', or: 'ବୋହାଗ', shortEn: 'Boh' },
  { en: 'Jeth', hi: 'जेठ', or: 'ଜେଠ', shortEn: 'Jet' },
  { en: 'Ahar', hi: 'आहार', or: 'ଆହାର', shortEn: 'Aha' },
  { en: 'Xaon', hi: 'शाओं', or: 'ଶାଓଁ', shortEn: 'Xao' },
  { en: 'Bhado', hi: 'भादो', or: 'ଭାଦୋ', shortEn: 'Bha' },
  { en: 'Ahin', hi: 'आहिन', or: 'ଆହିନ', shortEn: 'Ahi' },
  { en: 'Kati', hi: 'काति', or: 'କାତି', shortEn: 'Kat' },
  { en: 'Aghun', hi: 'अघुन', or: 'ଅଘୁନ', shortEn: 'Agh' },
  { en: 'Puh', hi: 'पुह', or: 'ପୁହ', shortEn: 'Puh' },
  { en: 'Magh', hi: 'माघ', or: 'ମାଘ', shortEn: 'Mag' },
  { en: 'Phagun', hi: 'फागुन', or: 'ଫାଗୁନ', shortEn: 'Pha' },
  { en: 'Sot', hi: 'सोट', or: 'ସୋଟ', shortEn: 'Sot' },
];

export const PUNJABI_MONTHS_I18N: readonly RegionalMonthEntry[] = [
  { en: 'Vaisakh', hi: 'वैसाख', or: 'ବୈସାଖ', shortEn: 'Vai' },
  { en: 'Jeth', hi: 'जेठ', or: 'ଜେଠ', shortEn: 'Jet' },
  { en: 'Harh', hi: 'हाड़', or: 'ହାଡ଼', shortEn: 'Har' },
  { en: 'Sawan', hi: 'सावन', or: 'ସାବନ', shortEn: 'Saw' },
  { en: 'Bhadon', hi: 'भादों', or: 'ଭାଦୋଁ', shortEn: 'Bha' },
  { en: 'Assu', hi: 'अस्सू', or: 'ଅସ୍ସୁ', shortEn: 'Ass' },
  { en: 'Katak', hi: 'कत्तक', or: 'କତ୍ତକ', shortEn: 'Kat' },
  { en: 'Maghar', hi: 'मघर', or: 'ମଘର', shortEn: 'Mag' },
  { en: 'Poh', hi: 'पोह', or: 'ପୋହ', shortEn: 'Poh' },
  { en: 'Magh', hi: 'माघ', or: 'ମାଘ', shortEn: 'Mgh' },
  { en: 'Phagun', hi: 'फागुन', or: 'ଫାଗୁନ', shortEn: 'Pha' },
  { en: 'Chet', hi: 'चेत', or: 'ଚେତ', shortEn: 'Che' },
];

const APPROX_SANKRANTI_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2];
const sankrantiInstantCache = new Map<string, number>();

/**
 * Computes exact Nirayana Sankranti instant (Sun crossing `rashiIdx * 30°`) in Gregorian `year`.
 * Cached across centuries (1900–2150+) with sub-minute astronomical precision.
 */
export function findExactSankrantiInstant(year: number, rashiIdx: number): Date {
  const normRashi = ((rashiIdx % 12) + 12) % 12;
  const cacheKey = `${year}:${normRashi}`;
  const hit = sankrantiInstantCache.get(cacheKey);
  if (hit !== undefined) return new Date(hit);

  const approxMonth = APPROX_SANKRANTI_MONTHS[normRashi];
  let t = Date.UTC(year, approxMonth, 15, 12, 0, 0);
  const targetDeg = normRashi * 30;

  for (let i = 0; i < 10; i++) {
    const sunDeg = normalizeDegrees(calculatePlanetaryPositions(new Date(t)).sun);
    const diff = wrapSigned180(sunDeg - targetDeg);
    t -= (diff / 0.98564736) * 86400000;
  }

  if (sankrantiInstantCache.size > 6000) sankrantiInstantCache.clear();
  sankrantiInstantCache.set(cacheKey, t);
  return new Date(t);
}

/**
 * Applies each regional tradition's authentic Calendar Reform Committee / Siddhantic
 * Sankranti cutoff rule to resolve which civil date is Solar Day 1 of that month.
 */
export function computeMonthStartForSankranti(
  sankrantiDate: Date,
  rashiIdx: number,
  lat: number,
  lon: number,
  rule: RegionalSankrantiRule
): CivilDateParts {
  const dSank = getIstCivilDateParts(sankrantiDate);
  const sankMs = sankrantiDate.getTime();

  if (rule === 'punjab_sangrand' || rule === 'odisha_transit_day') {
    return dSank;
  }

  if (rule === 'assam_noon') {
    return getIstClockMinutes(sankrantiDate) < 720 ? dSank : addCivilDays(dSank, 1);
  }

  if (rule === 'bengal_midnight') {
    // Bengal Panchang midnight rule (~23:36 IST cutoff)
    const clockMin = getIstClockMinutes(sankrantiDate);
    return clockMin < 1416 ? addCivilDays(dSank, 1) : addCivilDays(dSank, 2);
  }

  const sunTimes = calculateSunTimes(
    civilDate(dSank.year, dSank.month, dSank.day),
    lat,
    lon,
    IST_OFFSET_MINUTES
  );
  const srMin = sunTimes.sunriseMinutes;
  const ssMin = sunTimes.sunsetMinutes;

  if (rule === 'odisha_sunrise') {
    const srInstant = istInstantFromMinutes(dSank, srMin);
    const sunRashiAtSunrise =
      Math.floor(normalizeDegrees(calculatePlanetaryPositions(srInstant).sun) / 30) % 12;
    return sunRashiAtSunrise === rashiIdx ? dSank : addCivilDays(dSank, 1);
  }

  if (rule === 'tamil_sunset' || rule === 'odisha_evening') {
    const ssInstant = istInstantFromMinutes(dSank, ssMin + (rule === 'odisha_evening' ? 72 : 0));
    return sankMs <= ssInstant.getTime() ? dSank : addCivilDays(dSank, 1);
  }

  // 'kerala_aparahna': <= sunrise + 0.6 * dayLength (~18 ghatikas after sunrise)
  const aparahnaMin = srMin + 0.6 * (ssMin - srMin);
  const apInstant = istInstantFromMinutes(dSank, aparahnaMin);
  return sankMs <= apInstant.getTime() ? dSank : addCivilDays(dSank, 1);
}

/**
 * The civil day a Sankranti festival is kept on. Each tradition reuses one of the month-start rules above:
 * - 'tamil_sunset' — Drik / Dharmashastra rule: transit before sunset → that day, after sunset → next day
 *   (Makar Sankranti 14 Jan 2026 for a 3:13 PM transit; Odisha Pana Sankranti 14 Apr 2024 for a 9:15 PM transit).
 * - 'odisha_evening' — the same, but a transit in the evening twilight (3 ghati = 72 minutes after sunset) still
 *   counts for that day (Raja Sankranti 15 Jun 2027 for a 6:53 PM transit, as in the state's holiday list).
 * - 'assam_noon' — Kati Bihu: transit before noon → that day, later → next day (18 Oct in 2026 and in 2027).
 * - 'punjab_sangrand' — civil date of the transit (Sangrand, Harela, Kaveri Teerthodbhava, Makaravilakku).
 * - 'odisha_transit_day' — day 1 of the Odia solar month: the civil day of the transit, at any hour
 *   (Drik Panchang Odia Panji: transit 14 Apr 2025 3:30 AM -> Baisakha 1 = 14 Apr; 14 Jan 2023 8:57 PM -> Magha 1 = 14 Jan).
 * - 'odisha_sunrise' — first sunrise with the Sun in the new sign (Vishu: Vishukkani at dawn).
 * - 'bengal_midnight' / 'kerala_aparahna' — first day of the Bengali / Malayalam month.
 * `offsetDays: -1` keeps the festival on the last day of the old month (Poush Sankranti, Vishwakarma Puja).
 */
export interface SankrantiObservanceRule {
  rule: RegionalSankrantiRule;
  offsetDays: 0 | -1;
}

export interface ObservedSankrantiWindow {
  /** Rashi (0 = Mesha) whose Sankranti is kept on that day, or null. */
  twoDaysAgo: number | null;
  yesterday: number | null;
  today: number | null;
  tomorrow: number | null;
  /** Exact transit instant of the Sankranti kept today. */
  todayInstant: Date | null;
}

const sunRashiAt = (instant: Date): number =>
  Math.floor(normalizeDegrees(calculatePlanetaryPositions(instant).sun) / 30) % 12;

/**
 * Finds which Sankranti (if any) is kept on the day before yesterday, yesterday, today and tomorrow,
 * using the exact transit instant and each tradition's day rule (works for any year, 1900–2150+).
 */
export function getObservedSankrantiWindow(
  civilParts: CivilDateParts,
  lat: number,
  lon: number,
  ruleFor: (rashiIdx: number) => SankrantiObservanceRule
): ObservedSankrantiWindow {
  const none: ObservedSankrantiWindow = {
    twoDaysAgo: null,
    yesterday: null,
    today: null,
    tomorrow: null,
    todayInstant: null,
  };
  // A festival falls from 1 day before to 2 days after the transit day, so every transit that can be kept on
  // D-2 … D+1 lies in [D-4 00:00, D+3 00:00). The Sun crosses at most one 30° boundary in those 7 days.
  const windowStart = istInstantFromMinutes(addCivilDays(civilParts, -4), 0);
  const windowEnd = istInstantFromMinutes(addCivilDays(civilParts, 3), 0);
  const endRashi = sunRashiAt(windowEnd);
  if (sunRashiAt(windowStart) === endRashi) return none;

  let instant: Date | null = null;
  for (const year of [civilParts.year, civilParts.year - 1, civilParts.year + 1]) {
    const candidate = findExactSankrantiInstant(year, endRashi);
    if (candidate.getTime() >= windowStart.getTime() && candidate.getTime() < windowEnd.getTime()) {
      instant = candidate;
      break;
    }
  }
  if (!instant) return none;

  const { rule, offsetDays } = ruleFor(endRashi);
  const observedSerial =
    daySerialFromParts(computeMonthStartForSankranti(instant, endRashi, lat, lon, rule)) + offsetDays;
  const daySerial = daySerialFromParts(civilParts);
  const pick = (serial: number): number | null => (observedSerial === serial ? endRashi : null);
  return {
    twoDaysAgo: pick(daySerial - 2),
    yesterday: pick(daySerial - 1),
    today: pick(daySerial),
    tomorrow: pick(daySerial + 1),
    todayInstant: observedSerial === daySerial ? instant : null,
  };
}

interface SolarMonthSpan {
  rashiIdx: number;
  startParts: CivilDateParts;
  startSerial: number;
  sankrantiInstant: Date;
}

const solarYearSpanCache = new Map<string, SolarMonthSpan[]>();

function buildSolarYearSpans(
  year: number,
  lat: number,
  lon: number,
  rule: RegionalSankrantiRule
): SolarMonthSpan[] {
  const cacheKey = `${year}|${rule}|${lat.toFixed(1)}|${lon.toFixed(1)}`;
  const cached = solarYearSpanCache.get(cacheKey);
  if (cached) return cached;

  const points: Array<{ yr: number; rashi: number }> = [
    { yr: year - 1, rashi: 8 },
    { yr: year, rashi: 9 },
    { yr: year, rashi: 10 },
    { yr: year, rashi: 11 },
    { yr: year, rashi: 0 },
    { yr: year, rashi: 1 },
    { yr: year, rashi: 2 },
    { yr: year, rashi: 3 },
    { yr: year, rashi: 4 },
    { yr: year, rashi: 5 },
    { yr: year, rashi: 6 },
    { yr: year, rashi: 7 },
    { yr: year, rashi: 8 },
    { yr: year + 1, rashi: 9 },
  ];

  const spans: SolarMonthSpan[] = points.map((pt) => {
    const sankrantiInstant = findExactSankrantiInstant(pt.yr, pt.rashi);
    const startParts = computeMonthStartForSankranti(sankrantiInstant, pt.rashi, lat, lon, rule);
    return {
      rashiIdx: pt.rashi,
      startParts,
      startSerial: daySerialFromParts(startParts),
      sankrantiInstant,
    };
  });

  if (solarYearSpanCache.size > 1200) solarYearSpanCache.clear();
  solarYearSpanCache.set(cacheKey, spans);
  return spans;
}

/**
 * Resolves strictly consecutive civil solar days (`1..29/30/31/32`) with zero
 * Kepler perihelion skips or aphelion duplicates across 1900–2150+.
 */
export function computeRegionalSolarDate(
  civilParts: CivilDateParts,
  lat: number,
  lon: number,
  rule: RegionalSankrantiRule
): RegionalSolarDateResult {
  const spans = buildSolarYearSpans(civilParts.year, lat, lon, rule);
  const daySerial = daySerialFromParts(civilParts);

  let activeIdx = 0;
  for (let i = 0; i < spans.length - 1; i++) {
    if (daySerial >= spans[i].startSerial && daySerial < spans[i + 1].startSerial) {
      activeIdx = i;
      break;
    }
  }
  if (daySerial >= spans[spans.length - 1].startSerial) {
    activeIdx = spans.length - 1;
  }

  const activeSpan = spans[activeIdx];
  const nextStartSerial =
    activeIdx + 1 < spans.length
      ? spans[activeIdx + 1].startSerial
      : activeSpan.startSerial + 30;

  const meshaSpan = spans.find((s) => s.rashiIdx === 0 && s.startParts.year === civilParts.year)!;
  const makaraSpan = spans.find((s) => s.rashiIdx === 9 && s.startParts.year === civilParts.year)!;
  const simhaSpan = spans.find((s) => s.rashiIdx === 4 && s.startParts.year === civilParts.year)!;
  const meenaSpan = spans.find((s) => s.rashiIdx === 11 && s.startParts.year === civilParts.year)!;

  return {
    rashiIdx: activeSpan.rashiIdx,
    solarDay: daySerial - activeSpan.startSerial + 1,
    monthLength: nextStartSerial - activeSpan.startSerial,
    monthStartParts: activeSpan.startParts,
    sankrantiInstant: activeSpan.sankrantiInstant,
    solarYear: daySerial >= meshaSpan.startSerial ? civilParts.year : civilParts.year - 1,
    meshaStartSerial: meshaSpan.startSerial,
    makaraStartSerial: makaraSpan.startSerial,
    simhaStartSerial: simhaSpan.startSerial,
    meenaStartSerial: meenaSpan.startSerial,
  };
}

// Rahu Kaal / Yamagandam part of the day (1-based, Sunday first)
const RAHU_PART_IDX = [8, 2, 7, 5, 6, 4, 3];
const YAMA_PART_IDX = [5, 4, 3, 2, 1, 7, 6];

// Gowri Panchangam: day and night are 8 equal parts each, named by the weekday (Sunday first).
// Table as published by Drik Panchang (Tamil Gowri Panchangam, 13–19 Dec 2026); the good parts also
// match a Chennai daily calendar of those days. Printed "Nalla Neram" hours differ from one calendar
// to another, so only this table is shown.
const u: GowriId = 'uthi', a: GowriId = 'amirdha', l: GowriId = 'laabam', d: GowriId = 'dhanam';
const s: GowriId = 'sugam', o: GowriId = 'soram', v: GowriId = 'visham', r: GowriId = 'rogam';
export const GOWRI_DAY: readonly (readonly GowriId[])[] = [
  [u, a, r, l, d, s, o, v],
  [a, v, r, l, d, s, o, u],
  [r, l, d, s, o, u, v, a],
  [l, d, s, o, v, u, a, r],
  [d, s, o, u, a, v, r, l],
  [s, o, u, v, a, r, l, d],
  [o, u, v, a, r, l, d, s],
];
export const GOWRI_NIGHT: readonly (readonly GowriId[])[] = [
  [d, s, o, v, u, a, r, l],
  [s, o, u, a, v, r, l, d],
  [o, u, v, a, r, l, d, s],
  [u, a, r, l, d, s, o, v],
  [a, v, r, l, d, s, o, u],
  [r, l, d, s, o, u, v, a],
  [l, d, s, o, u, v, a, o],
];
const GOWRI_NAME: Partial<Record<GowriId, TrilingualText>> = {
  uthi: { or: 'ଉତ୍ତି', hi: 'उत्ति', en: 'Uthi' },
  amirdha: { or: 'ଅମୃତମ୍', hi: 'अमृतम्', en: 'Amirdha' },
  laabam: { or: 'ଲାଭମ୍', hi: 'लाभम्', en: 'Laabam' },
  dhanam: { or: 'ଧନମ୍', hi: 'धनम्', en: 'Dhanam' },
  sugam: { or: 'ସୁଖମ୍', hi: 'सुखम्', en: 'Sugam' },
};

/** Good Gowri parts; day parts that fall in Rahu Kaal or Yamagandam are left out. */
export function calculateTamilNallaNeram(
  weekdayIdx: number,
  sunriseMinutes: number,
  sunsetMinutes: number,
  nextSunriseMinutes: number = sunriseMinutes + 1440
): TamilNallaNeramInfo {
  const wd = ((weekdayIdx % 7) + 7) % 7;
  const parts = (ids: readonly GowriId[], from: number, to: number, skip: number[]): GowriPart[] =>
    ids.flatMap((id, i) => {
      const name = GOWRI_NAME[id];
      if (!name || skip.includes(i + 1)) return [];
      const startMin = Math.round(from + (i * (to - from)) / 8);
      const endMin = Math.round(from + ((i + 1) * (to - from)) / 8);
      return [{ id, name, window: formatWindowTrilingual(startMin, endMin), startMin, endMin }];
    });
  return {
    gowriDay: parts(GOWRI_DAY[wd], sunriseMinutes, sunsetMinutes, [RAHU_PART_IDX[wd], YAMA_PART_IDX[wd]]),
    gowriNight: parts(GOWRI_NIGHT[wd], sunsetMinutes, nextSunriseMinutes, []),
  };
}

const TAMIL_STATES = new Set(['Tamil Nadu', 'Puducherry']);
const KERALA_STATES = new Set(['Kerala', 'Lakshadweep']);
const BENGAL_STATES = new Set(['West Bengal', 'Tripura', 'Andaman and Nicobar Islands']);
const ASSAM_STATES = new Set(['Assam']);
/** States without a Panjika of their own: the Government of India's National (Shaka) calendar is shown. */
const NATIONAL_CALENDAR_STATES = new Set([
  'Arunachal Pradesh',
  'Meghalaya',
  'Manipur',
  'Mizoram',
  'Nagaland',
  'Sikkim',
]);
const PUNJAB_STATES = new Set(['Punjab', 'Chandigarh']);
const WEST_DECCAN_STATES = new Set([
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Goa',
  'Dadra and Nagar Haveli and Daman and Diu',
]);

export function resolveRegionalCalendarSystem(
  stateEn: string,
  editionId: string
): RegionalCalendarSystemId {
  if (stateEn === 'Odisha' && !['drik_all_india', 'kashi_purnimanta', 'amanta_west_south', 'tamil_thirukanitha', 'kerala_kollavarsham', 'bengal_bangabda', 'assam_bhaskarabda', 'punjab_bikrami'].includes(editionId)) {
    return 'odisha_solar';
  }
  if (editionId === 'tamil_thirukanitha') return 'tamil_thirukanitha';
  if (editionId === 'kerala_kollavarsham') return 'kerala_kollavarsham';
  if (editionId === 'bengal_bangabda') return 'bengal_bangabda';
  // An Assamese edition saved earlier for a neighbouring state still gives the National calendar there.
  if (editionId === 'assam_bhaskarabda') return NATIONAL_CALENDAR_STATES.has(stateEn) ? 'india_national' : 'assam_bhaskarabda';
  if (editionId === 'punjab_bikrami') return 'punjab_bikrami';
  if (editionId === 'kashi_purnimanta') return 'north_purnimanta';
  if (editionId === 'amanta_west_south') return 'west_deccan_amanta';

  if (stateEn === 'Odisha') return 'odisha_solar';
  if (TAMIL_STATES.has(stateEn)) return 'tamil_thirukanitha';
  if (KERALA_STATES.has(stateEn)) return 'kerala_kollavarsham';
  if (BENGAL_STATES.has(stateEn)) return 'bengal_bangabda';
  if (ASSAM_STATES.has(stateEn)) return 'assam_bhaskarabda';
  if (NATIONAL_CALENDAR_STATES.has(stateEn)) return 'india_national';
  if (PUNJAB_STATES.has(stateEn)) return 'punjab_bikrami';
  if (WEST_DECCAN_STATES.has(stateEn)) return 'west_deccan_amanta';
  return 'north_purnimanta';
}

const CALENDAR_NAMES: Record<RegionalCalendarSystemId, TrilingualText> = {
  odisha_solar: {
    or: 'ଓଡ଼ିଆ ସୌର ପାଞ୍ଜି',
    hi: 'ओड़िया सौर पंचांग',
    en: 'Odia Solar Panjika',
  },
  north_purnimanta: {
    or: 'ଉତ୍ତର-ମଧ୍ୟ ପୂର୍ଣ୍ଣିମାନ୍ତ ପଞ୍ଚାଙ୍ଗ',
    hi: 'विक्रम संवत् (पूर्णिमांत पंचांग)',
    en: 'Vikram Samvat (Purnimanta)',
  },
  west_deccan_amanta: {
    or: 'ଶାଲିବାହନ / ଅମାନ୍ତ ପଞ୍ଚାଙ୍ଗ',
    hi: 'शालिवाहन / अमांत पंचांग',
    en: 'Amanta Panchang',
  },
  tamil_thirukanitha: {
    or: 'ତାମିଲ ତିରୁକଣିତ ପଞ୍ଚାଙ୍ଗମ୍',
    hi: 'तमिल तिरुकणित पंचांगम्',
    en: 'Tamil Thirukanitha Panchangam',
  },
  kerala_kollavarsham: {
    or: 'କେରଳ କୋଲ୍ଲବର୍ଷମ୍ ପଞ୍ଚାଙ୍ଗମ୍',
    hi: 'केरल कोल्लवर्षम् पंचांगम्',
    en: 'Malayalam Kollavarsham Panchangam',
  },
  bengal_bangabda: {
    or: 'ବଙ୍ଗାଳୀ ପଞ୍ଜିକା (ବଙ୍ଗାବ୍ଦ)',
    hi: 'बंगाली पंजिका (बंगाब्द)',
    en: 'Bengali Panjika (Bangabda)',
  },
  assam_bhaskarabda: {
    or: 'ଅସମୀୟା ପଞ୍ଜିକା (ଭାସ୍କରାବ୍ଦ)',
    hi: 'असमिया पंजिका (भास्कराब्द)',
    en: 'Assamese Panjika (Bhaskarabda)',
  },
  punjab_bikrami: {
    or: 'ପଞ୍ଜାବୀ ବିକ୍ରମୀ ଓ ନାନକଶାହୀ',
    hi: 'पंजाबी बिक्रमी एवं नानकशाही',
    en: 'Punjabi Bikrami & Nanakshahi',
  },
  india_national: {
    or: 'ଭାରତୀୟ ଜାତୀୟ ପଞ୍ଚାଙ୍ଗ (ଶକାବ୍ଦ)',
    hi: 'भारतीय राष्ट्रीय पंचांग (शक संवत्)',
    en: 'Indian National Calendar (Shaka)',
  },
};

const NATIONAL_MONTHS: readonly RegionalMonthEntry[] = [
  { en: 'Chaitra', hi: 'चैत्र', or: 'ଚୈତ୍ର', shortEn: 'Cha' },
  { en: 'Vaishakha', hi: 'वैशाख', or: 'ବୈଶାଖ', shortEn: 'Vai' },
  { en: 'Jyeshtha', hi: 'ज्येष्ठ', or: 'ଜ୍ୟେଷ୍ଠ', shortEn: 'Jye' },
  { en: 'Ashadha', hi: 'आषाढ़', or: 'ଆଷାଢ଼', shortEn: 'Ash' },
  { en: 'Shravana', hi: 'श्रावण', or: 'ଶ୍ରାବଣ', shortEn: 'Shr' },
  { en: 'Bhadra', hi: 'भाद्र', or: 'ଭାଦ୍ର', shortEn: 'Bha' },
  { en: 'Ashvina', hi: 'आश्विन', or: 'ଆଶ୍ୱିନ', shortEn: 'Asv' },
  { en: 'Kartika', hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ', shortEn: 'Kar' },
  { en: 'Agrahayana', hi: 'अग्रहायण', or: 'ଅଗ୍ରହାୟଣ', shortEn: 'Agr' },
  { en: 'Pausha', hi: 'पौष', or: 'ପୌଷ', shortEn: 'Pau' },
  { en: 'Magha', hi: 'माघ', or: 'ମାଘ', shortEn: 'Mag' },
  { en: 'Phalguna', hi: 'फाल्गुन', or: 'ଫାଲ୍ଗୁନ', shortEn: 'Pha' },
];

/**
 * Date of the Government of India's National calendar: 1 Chaitra = 22 March (21 March in a leap year); Chaitra
 * has 30 days (31 in a leap year), Vaishakha to Bhadra 31 each, Ashvina to Phalguna 30 each.
 * The calendar is official since 22 March 1957; earlier dates are counted back with the same rule.
 */
export function nationalCalendarDate(p: CivilDateParts): { year: number; monthIdx: number; day: number; monthLength: number } {
  const leap = (g: number) => (g % 4 === 0 && g % 100 !== 0) || g % 400 === 0;
  const opens = (g: number) => daySerialFromParts({ year: g, month: 2, day: leap(g) ? 21 : 22 });
  const serial = daySerialFromParts(p);
  const g = serial >= opens(p.year) ? p.year : p.year - 1;
  let left = serial - opens(g);
  for (let i = 0; i < 12; i++) {
    const len = i === 0 ? (leap(g) ? 31 : 30) : i <= 5 ? 31 : 30;
    if (left < len) return { year: g - 78, monthIdx: i, day: left + 1, monthLength: len };
    left -= len;
  }
  throw new Error('nationalCalendarDate: day outside the year');
}

export interface RegionalCalendarParams {
  civilParts: CivilDateParts;
  weekdayIdx: number;
  lat: number;
  lon: number;
  sunriseMinutes: number;
  sunsetMinutes: number;
  stateEn: string;
  editionId: string;
  amantaMonthIdx: number; // 0=Baisakha .. 11=Chaitra
  purnimantaMonthIdx: number;
  isAdhikaMasa: boolean;
  isShukla: boolean;
  tithiNumber: number;
  lunarMonthName: TrilingualText;
  isChaitraNewYearToday?: boolean;
  /** Gajapati Anka; null/undefined outside the known reign (then only the Amli year is shown). */
  ankaNumber?: number | null;
  amliYear?: number;
}

export function calculateRegionalCalendarInfo(params: RegionalCalendarParams): RegionalCalendarInfo {
  const {
    civilParts,
    weekdayIdx,
    lat,
    lon,
    sunriseMinutes,
    sunsetMinutes,
    stateEn,
    editionId,
    amantaMonthIdx,
    purnimantaMonthIdx,
    isAdhikaMasa,
    lunarMonthName,
    isChaitraNewYearToday,
    ankaNumber,
    amliYear,
  } = params;

  const systemId = resolveRegionalCalendarSystem(stateEn, editionId);
  const y = civilParts.year;

  // Chaitradi Era Boundary (flips precisely on Chaitra Shukla Pratipada — including Kshaya Pratipada — even in mid-March!)
  // Before Chaitra Shukla 1: Jan-Apr where Amanta month is Pausha(8), Magha(9), Phalguna(10), or Jan-Margasira(7)
  const isBeforeChaitraNewYear =
    !isChaitraNewYearToday &&
    ((civilParts.month === 0 && amantaMonthIdx === 7) ||
      (civilParts.month <= 4 && (amantaMonthIdx === 8 || amantaMonthIdx === 9 || amantaMonthIdx === 10)));
  const chaitradiBase = isBeforeChaitraNewYear ? y - 1 : y;
  const chaitradiVikram = chaitradiBase + 57;
  const shakaYear = chaitradiBase - 78;
  const kaliyugaYear = chaitradiBase + 3101;

  // Gujarati Vikram Samvat (Kartikadi — flips on Kartika Shukla Pratipada / Bestu Varas in Oct/Nov!)
  const isPostGujaratiNewYear =
    civilParts.month >= 9 &&
    ((amantaMonthIdx === 6 && !isAdhikaMasa) || amantaMonthIdx === 7 || amantaMonthIdx === 8);
  const gujaratiVikramYear = isPostGujaratiNewYear ? y + 57 : y + 56;
  const isGujarat = stateEn === 'Gujarat';

  if (systemId === 'india_national') {
    const n = nationalCalendarDate(civilParts);
    const m = NATIONAL_MONTHS[n.monthIdx];
    const era = {
      or: `ଶକାବ୍ଦ ${toOdiaDigits(n.year)}`,
      hi: `शक संवत् ${toDevaDigits(n.year)}`,
      en: `Shaka ${n.year}`,
    };
    const dayMonth = {
      or: `${toOdiaDigits(n.day)} ${m.or}`,
      hi: `${toDevaDigits(n.day)} ${m.hi}`,
      en: `${n.day} ${m.en}`,
    };
    return {
      systemId,
      isSolarPrimary: true,
      calendarName: CALENDAR_NAMES.india_national,
      primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
      shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
      primaryDayNumber: n.day,
      monthLength: n.monthLength,
      compactCellBadge: dayMonth,
      fullDateLine: {
        or: `${dayMonth.or}, ${era.or}`,
        hi: `${dayMonth.hi}, ${era.hi}`,
        en: `${dayMonth.en}, ${era.en}`,
      },
      primaryEra: era,
      primaryEraNumber: n.year,
      secondaryEra: {
        or: `ବିକ୍ରମ ସମ୍ବତ୍ ${toOdiaDigits(chaitradiVikram)}`,
        hi: `विक्रम संवत् ${toDevaDigits(chaitradiVikram)}`,
        en: `Vikram Samvat ${chaitradiVikram}`,
      },
      secondaryEraNumber: chaitradiVikram,
      vikramSamvatYear: chaitradiVikram,
      shakaSamvatYear: shakaYear,
      kaliyugaYear,
    };
  }

  const ruleMap: Partial<Record<RegionalCalendarSystemId, RegionalSankrantiRule>> = {
    odisha_solar: 'odisha_transit_day',
    tamil_thirukanitha: 'tamil_sunset',
    kerala_kollavarsham: 'kerala_aparahna',
    bengal_bangabda: 'bengal_midnight',
    assam_bhaskarabda: 'bengal_midnight',
    punjab_bikrami: 'punjab_sangrand',
  };

  const rule = ruleMap[systemId];

  // Solar-Primary Systems (6 regional traditions)
  if (rule) {
    const solar = computeRegionalSolarDate(civilParts, lat, lon, rule);
    const daySerial = daySerialFromParts(civilParts);

    if (systemId === 'odisha_solar') {
      const m = ODIA_MONTHS_I18N[solar.rashiIdx];
      const anka = typeof ankaNumber === 'number' ? ankaNumber : null;
      // Amli (Sunia) year turns in Bhadraba (~Aug/Sep); without the lunar date use the Sept boundary.
      const amli = amliYear ?? (civilParts.month >= 8 ? y - 592 : y - 593);
      return {
        systemId,
        isSolarPrimary: true,
        calendarName: CALENDAR_NAMES.odisha_solar,
        primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
        shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
        primaryDayNumber: solar.solarDay,
        monthLength: solar.monthLength,
        compactCellBadge: {
          or: `${toOdiaDigits(solar.solarDay)} ତା`,
          hi: `${toDevaDigits(solar.solarDay)} प्र.`,
          en: `${solar.solarDay} ${m.shortEn}`,
        },
        fullDateLine: {
          or: `${m.or} ${toOdiaDigits(solar.solarDay)} ଦିନ`,
          hi: `${m.hi} ${toDevaDigits(solar.solarDay)}`,
          en: `${m.en} Day ${solar.solarDay}`,
        },
        primaryEra:
          anka !== null
            ? {
                or: `ଗଜପତି ${toOdiaDigits(anka)} ଅଙ୍କ • ଆମଳି ${toOdiaDigits(amli)}`,
                hi: `गजपति ${toDevaDigits(anka)} अंक • अमली ${toDevaDigits(amli)}`,
                en: `Gajapati Anka ${anka} • Amli ${amli}`,
              }
            : {
                or: `ଆମଳି ${toOdiaDigits(amli)}`,
                hi: `अमली ${toDevaDigits(amli)}`,
                en: `Amli ${amli}`,
              },
        primaryEraNumber: anka ?? amli,
        secondaryEra: {
          or: `ଶକାବ୍ଦ ${toOdiaDigits(shakaYear)}`,
          hi: `शक संवत् ${toDevaDigits(shakaYear)}`,
          en: `Shaka ${shakaYear}`,
        },
        secondaryEraNumber: shakaYear,
        vikramSamvatYear: chaitradiVikram,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
      };
    }

    if (systemId === 'tamil_thirukanitha') {
      const m = TAMIL_MONTHS_I18N[solar.rashiIdx];
      const samv = getSamvatsaraForYear(solar.solarYear);
      const thiruvalluvarYear = daySerial >= solar.makaraStartSerial ? y + 31 : y + 30;
      const tamilTimings = calculateTamilNallaNeram(weekdayIdx, sunriseMinutes, sunsetMinutes);
      return {
        systemId,
        isSolarPrimary: true,
        calendarName: CALENDAR_NAMES.tamil_thirukanitha,
        primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
        shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
        primaryDayNumber: solar.solarDay,
        monthLength: solar.monthLength,
        compactCellBadge: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}`,
          en: `${solar.solarDay} ${m.en}`,
        },
        fullDateLine: {
          or: `${m.or} ${toOdiaDigits(solar.solarDay)} (${samv.or})`,
          hi: `${m.hi} ${toDevaDigits(solar.solarDay)} (${samv.hi})`,
          en: `${m.en} ${solar.solarDay} (${samv.en})`,
        },
        primaryEra: {
          or: `${samv.or} ସମ୍ବତ୍ସର`,
          hi: `${samv.hi} संवत्सर`,
          en: `${samv.en} Samvatsara`,
        },
        primaryEraNumber: shakaYear,
        secondaryEra: {
          or: `ତିରୁଭଲ୍ଲୁଭର ବର୍ଷ ${toOdiaDigits(thiruvalluvarYear)}`,
          hi: `तिरुवल्लुवर वर्ष ${toDevaDigits(thiruvalluvarYear)}`,
          en: `Thiruvalluvar ${thiruvalluvarYear}`,
        },
        secondaryEraNumber: thiruvalluvarYear,
        samvatsara: samv,
        vikramSamvatYear: chaitradiVikram,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
        tamilTimings,
      };
    }

    if (systemId === 'kerala_kollavarsham') {
      const m = MALAYALAM_MONTHS_I18N[solar.rashiIdx];
      const kollamYear = daySerial >= solar.simhaStartSerial ? y - 824 : y - 825;
      const samv = getSamvatsaraForYear(solar.solarYear);
      return {
        systemId,
        isSolarPrimary: true,
        calendarName: CALENDAR_NAMES.kerala_kollavarsham,
        primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
        shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
        primaryDayNumber: solar.solarDay,
        monthLength: solar.monthLength,
        compactCellBadge: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}`,
          en: `${solar.solarDay} ${m.en}`,
        },
        fullDateLine: {
          or: `${m.or} ${toOdiaDigits(solar.solarDay)} (କୋଲ୍ଲବର୍ଷମ୍ ${toOdiaDigits(kollamYear)})`,
          hi: `${m.hi} ${toDevaDigits(solar.solarDay)} (कोल्लवर्षम् ${toDevaDigits(kollamYear)})`,
          en: `${m.en} ${solar.solarDay} (${kollamYear} ME)`,
        },
        primaryEra: {
          or: `କୋଲ୍ଲବର୍ଷମ୍ ${toOdiaDigits(kollamYear)}`,
          hi: `कोल्लवर्षम् ${toDevaDigits(kollamYear)}`,
          en: `Kollavarsham ${kollamYear} ME`,
        },
        primaryEraNumber: kollamYear,
        samvatsara: samv,
        vikramSamvatYear: chaitradiVikram,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
      };
    }

    if (systemId === 'bengal_bangabda') {
      const m = BENGALI_MONTHS_I18N[solar.rashiIdx];
      const bangabdaYear = solar.solarYear - 593;
      return {
        systemId,
        isSolarPrimary: true,
        calendarName: CALENDAR_NAMES.bengal_bangabda,
        primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
        shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
        primaryDayNumber: solar.solarDay,
        monthLength: solar.monthLength,
        compactCellBadge: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}`,
          en: `${solar.solarDay} ${m.en}`,
        },
        fullDateLine: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}, ବଙ୍ଗାବ୍ଦ ${toOdiaDigits(bangabdaYear)}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}, बंगाब्द ${toDevaDigits(bangabdaYear)}`,
          en: `${solar.solarDay} ${m.en}, Bangabda ${bangabdaYear}`,
        },
        primaryEra: {
          or: `ବଙ୍ଗାବ୍ଦ ${toOdiaDigits(bangabdaYear)}`,
          hi: `बंगाब्द ${toDevaDigits(bangabdaYear)}`,
          en: `Bangabda ${bangabdaYear}`,
        },
        primaryEraNumber: bangabdaYear,
        secondaryEra: {
          or: `ଶକାବ୍ଦ ${toOdiaDigits(shakaYear)}`,
          hi: `शक संवत् ${toDevaDigits(shakaYear)}`,
          en: `Shaka ${shakaYear}`,
        },
        secondaryEraNumber: shakaYear,
        vikramSamvatYear: chaitradiVikram,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
      };
    }

    if (systemId === 'assam_bhaskarabda') {
      const m = ASSAMESE_MONTHS_I18N[solar.rashiIdx];
      const bhaskarabdaYear = solar.solarYear - 593;
      return {
        systemId,
        isSolarPrimary: true,
        calendarName: CALENDAR_NAMES.assam_bhaskarabda,
        primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
        shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
        primaryDayNumber: solar.solarDay,
        monthLength: solar.monthLength,
        compactCellBadge: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}`,
          en: `${solar.solarDay} ${m.en}`,
        },
        fullDateLine: {
          or: `${toOdiaDigits(solar.solarDay)} ${m.or}, ଭାସ୍କରାବ୍ଦ ${toOdiaDigits(bhaskarabdaYear)}`,
          hi: `${toDevaDigits(solar.solarDay)} ${m.hi}, भास्कराब्द ${toDevaDigits(bhaskarabdaYear)}`,
          en: `${solar.solarDay} ${m.en}, Bhaskarabda ${bhaskarabdaYear}`,
        },
        primaryEra: {
          or: `ଭାସ୍କରାବ୍ଦ ${toOdiaDigits(bhaskarabdaYear)}`,
          hi: `भास्कराब्द ${toDevaDigits(bhaskarabdaYear)}`,
          en: `Bhaskarabda ${bhaskarabdaYear}`,
        },
        primaryEraNumber: bhaskarabdaYear,
        secondaryEra: {
          or: `ଶକାବ୍ଦ ${toOdiaDigits(shakaYear)}`,
          hi: `शक संवत् ${toDevaDigits(shakaYear)}`,
          en: `Shaka ${shakaYear}`,
        },
        secondaryEraNumber: shakaYear,
        vikramSamvatYear: chaitradiVikram,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
      };
    }

    // Punjab Bikrami & Nanakshahi (New Year flips on 1 Chet / Meena Sankranti!)
    const m = PUNJABI_MONTHS_I18N[solar.rashiIdx];
    const chetBaseYear = daySerial >= solar.meenaStartSerial ? y : y - 1;
    const punjabiBikrami = chetBaseYear + 57;
    const nanakshahiYear = chetBaseYear - 1468;
    return {
      systemId: 'punjab_bikrami',
      isSolarPrimary: true,
      calendarName: CALENDAR_NAMES.punjab_bikrami,
      primaryMonthName: { or: m.or, hi: m.hi, en: m.en },
      shortMonthName: { or: m.or, hi: m.hi, en: m.shortEn },
      primaryDayNumber: solar.solarDay,
      monthLength: solar.monthLength,
      compactCellBadge: {
        or: `${toOdiaDigits(solar.solarDay)} ${m.or}`,
        hi: `${toDevaDigits(solar.solarDay)} ${m.hi}`,
        en: `${solar.solarDay} ${m.en}`,
      },
      fullDateLine: {
        or: `${toOdiaDigits(solar.solarDay)} ${m.or}, ବିକ୍ରମୀ ${toOdiaDigits(punjabiBikrami)}`,
        hi: `${toDevaDigits(solar.solarDay)} ${m.hi}, बिक्रमी ${toDevaDigits(punjabiBikrami)}`,
        en: `${solar.solarDay} ${m.en}, Bikrami ${punjabiBikrami}`,
      },
      primaryEra: {
        or: `ନାନକଶାହୀ ${toOdiaDigits(nanakshahiYear)}`,
        hi: `नानकशाही ${toDevaDigits(nanakshahiYear)}`,
        en: `Nanakshahi ${nanakshahiYear}`,
      },
      primaryEraNumber: nanakshahiYear,
      secondaryEra: {
        or: `ବିକ୍ରମୀ ସମ୍ବତ୍ ${toOdiaDigits(punjabiBikrami)}`,
        hi: `बिक्रमी संवत् ${toDevaDigits(punjabiBikrami)}`,
        en: `Bikrami ${punjabiBikrami}`,
      },
      secondaryEraNumber: punjabiBikrami,
      vikramSamvatYear: punjabiBikrami,
      shakaSamvatYear: shakaYear,
      kaliyugaYear,
    };
  }

  // Lunar-Primary Systems: west_deccan_amanta & north_purnimanta
  const lunarIdx = systemId === 'west_deccan_amanta' ? amantaMonthIdx : purnimantaMonthIdx;
  const lunarObj = ODIA_MONTHS_I18N[lunarIdx] || ODIA_MONTHS_I18N[0];
  const conciseBadge: TrilingualText = {
    or: lunarMonthName.or
      .replace(/\s*\(ଅମାନ୍ତ\)/g, '')
      .replace(/\s*ଚାନ୍ଦ୍ରମାସ/g, '')
      .trim(),
    hi: lunarMonthName.hi
      .replace(/\s*\(अमांत\)/g, '')
      .replace(/\s*चंद्र मास/g, '')
      .trim(),
    en: lunarMonthName.en
      .replace(/\s*\(Amanta\)/gi, '')
      .replace(/\s*Lunar Month/gi, '')
      .trim(),
  };

  if (systemId === 'west_deccan_amanta') {
    if (isGujarat) {
      return {
        systemId,
        isSolarPrimary: false,
        calendarName: {
          or: 'ଗୁଜରାଟୀ ବିକ୍ରମ ସମ୍ବତ୍ (ଅମାନ୍ତ)',
          hi: 'गुजराती विक्रम संवत् (कार्तिकादि अमांत)',
          en: 'Gujarati Vikram Samvat (Kartikadi Amanta)',
        },
        primaryMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.en },
        shortMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.shortEn },
        compactCellBadge: conciseBadge,
        fullDateLine: { ...lunarMonthName },
        primaryEra: {
          or: `ଗୁଜରାଟୀ ବିକ୍ରମ ସମ୍ବତ୍ ${toOdiaDigits(gujaratiVikramYear)}`,
          hi: `गुजराती विक्रम संवत् ${toDevaDigits(gujaratiVikramYear)}`,
          en: `Gujarati Vikram Samvat ${gujaratiVikramYear}`,
        },
        primaryEraNumber: gujaratiVikramYear,
        secondaryEra: {
          or: `ଶକାବ୍ଦ ${toOdiaDigits(shakaYear)}`,
          hi: `शक संवत् ${toDevaDigits(shakaYear)}`,
          en: `Shaka ${shakaYear}`,
        },
        secondaryEraNumber: shakaYear,
        vikramSamvatYear: gujaratiVikramYear,
        shakaSamvatYear: shakaYear,
        kaliyugaYear,
      };
    }

    const samv = getSamvatsaraForYear(chaitradiBase);
    return {
      systemId,
      isSolarPrimary: false,
      calendarName: CALENDAR_NAMES.west_deccan_amanta,
      primaryMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.en },
      shortMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.shortEn },
      compactCellBadge: conciseBadge,
      fullDateLine: { ...lunarMonthName },
      primaryEra: {
        or: `ଶାଲିବାହନ ଶକ ${toOdiaDigits(shakaYear)} (${samv.or})`,
        hi: `शालिवाहन शक ${toDevaDigits(shakaYear)} (${samv.hi})`,
        en: `Shalivahana Shaka ${shakaYear} (${samv.en})`,
      },
      primaryEraNumber: shakaYear,
      secondaryEra: {
        or: `ବିକ୍ରମ ସମ୍ବତ୍ ${toOdiaDigits(chaitradiVikram)}`,
        hi: `विक्रम संवत् ${toDevaDigits(chaitradiVikram)}`,
        en: `Vikram Samvat ${chaitradiVikram}`,
      },
      secondaryEraNumber: chaitradiVikram,
      samvatsara: samv,
      vikramSamvatYear: chaitradiVikram,
      shakaSamvatYear: shakaYear,
      kaliyugaYear,
    };
  }

  // north_purnimanta
  const samv = getNorthSamvatsaraForYear(chaitradiBase);
  return {
    systemId: 'north_purnimanta',
    isSolarPrimary: false,
    calendarName: CALENDAR_NAMES.north_purnimanta,
    primaryMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.en },
    shortMonthName: { or: lunarObj.or, hi: lunarObj.hi, en: lunarObj.shortEn },
    compactCellBadge: conciseBadge,
    fullDateLine: { ...lunarMonthName },
    primaryEra: {
      or: `ବିକ୍ରମ ସମ୍ବତ୍ ${toOdiaDigits(chaitradiVikram)}${samv ? ` (${samv.or})` : ''}`,
      hi: `विक्रम संवत् ${toDevaDigits(chaitradiVikram)}${samv ? ` (${samv.hi})` : ''}`,
      en: `Vikram Samvat ${chaitradiVikram}${samv ? ` (${samv.en})` : ''}`,
    },
    primaryEraNumber: chaitradiVikram,
    secondaryEra: {
      or: `ଶକ ସମ୍ବତ୍ ${toOdiaDigits(shakaYear)}`,
      hi: `शक संवत् ${toDevaDigits(shakaYear)}`,
      en: `Shaka ${shakaYear}`,
    },
    secondaryEraNumber: shakaYear,
    samvatsara: samv,
    vikramSamvatYear: chaitradiVikram,
    shakaSamvatYear: shakaYear,
    kaliyugaYear,
  };
}
