import { joinWords, sankalpaSanskrit, sanskritToLatin, sanskritToOdia, type SankalpaPurpose } from './sankalpaText';
import { isStarFestivalDay, type StarFestivalId } from './starFestivals';
import { calculatePlanetaryPositions, calculateSunMoonSidereal, normalizeDegrees, toRadians, toDegrees } from '../astronomy/ephemeris';
import { getJulianDay, getJulianCenturies } from '../astronomy/julian';
import { getLahiriAyanamsha } from '../astronomy/ayanamsha';
import { calculateSunTimes, SunTimes } from '../astronomy/solar_lunar';
import {
  IST_OFFSET_MINUTES,
  addCivilDays,
  civilDate,
  getCivilDateParts,
  getCivilWeekday,
  getIstCivilDateParts,
  getIstClockMinutes,
  istInstantFromMinutes,
  istInstantFromTotalMinutes
} from '../astronomy/istTime';
import {
  calculatePanjika,
  findExactNakshatraEndInstant,
  findExactTithiEndInstant,
  WEEKDAYS,
  TITHI_NAMES,
  NAKSHATRA_NAMES
} from './panjika_engine';
import {
  OdishaEclipseEvent,
  calculateEclipsesForYear
} from './eclipse_engine';
import { DayPanjika } from '../../types/panjika';
import {
  buildDistrictLocationId,
  buildNonOdishaStateFestivals,
  getDefaultStateForPanchangEdition,
  getRecommendedPanjikaForState,
  getStateSankrantiRule,
  getStateTrilingualName,
  inferStateFromLocation,
} from './indianStateFestivals';
import { applyStateHolidayMarks, bankSaturdaysKept } from './stateHolidays';
import { addOtherDayLines, dayInWords, governmentDay, MIDNIGHT_JANMASHTAMI_STATES, type ListedFestival } from './governmentDates';
import {
  calculateRegionalCalendarInfo,
  calculateTamilNallaNeram,
  computeRegionalSolarDate,
  findExactSankrantiInstant,
  getObservedSankrantiWindow,
  resolveRegionalCalendarSystem,
  type RegionalCalendarInfo,
  type RegionalCalendarSystemId,
  type TamilNallaNeramInfo,
} from './regionalCalendars';

import { resolveStateFromCoordinatesSync } from './indianStateFestivals';
import { dayPart } from '../ui/dayPart';
import { isChaturmasDay, isPitruPakshaDay, localAlmanacOf, samskaraWindows, type SamskaraKind, type SamskaraWindow } from './samskaraMuhurta';

export type { OdishaEclipseEvent, RegionalCalendarInfo, RegionalCalendarSystemId, TamilNallaNeramInfo };
export {
  buildDistrictLocationId,
  calculateEclipsesForYear,
  calculateTamilNallaNeram,
  computeRegionalSolarDate,
  findExactSankrantiInstant,
  getDefaultStateForPanchangEdition,
  getRecommendedPanjikaForState,
  getStateTrilingualName,
  inferStateFromLocation,
  resolveRegionalCalendarSystem,
};

/** Centralized perpetual lifetime year range constants (1900–2150+ — astronomical engine works for any century!) */
export const PANJIKA_MIN_YEAR = 1900;
export const PANJIKA_MAX_YEAR = 2150;
export const PANJIKA_YEAR_COUNT = PANJIKA_MAX_YEAR - PANJIKA_MIN_YEAR + 1; // 251 years (+ unlimited stepper)
export interface OdiaSolarMonthInfo {
  index: number; // 0 to 11 (0 = Baisakha ... 11 = Chaitra)
  id: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  rashiOr: string;
  rashiEn: string;
  seasonOr: string;
  seasonHi: string;
  seasonEn: string;
}

export const ODIA_SOLAR_MONTHS: OdiaSolarMonthInfo[] = [
  { index: 0, id: 'baisakha', nameOr: 'ବୈଶାଖ', nameHi: 'वैशाख', nameEn: 'Baisakha', rashiOr: 'ମେଷ', rashiEn: 'Aries', seasonOr: 'ଗ୍ରୀଷ୍ମ', seasonHi: 'ग्रीष्म', seasonEn: 'Summer' },
  { index: 1, id: 'jyestha', nameOr: 'ଜ୍ୟେଷ୍ଠ', nameHi: 'ज्येष्ठ', nameEn: 'Jyestha', rashiOr: 'ବୃଷ', rashiEn: 'Taurus', seasonOr: 'ଗ୍ରୀଷ୍ମ', seasonHi: 'ग्रीष्म', seasonEn: 'Summer' },
  { index: 2, id: 'asadha', nameOr: 'ଆଷାଢ଼', nameHi: 'आषाढ़', nameEn: 'Asadha', rashiOr: 'ମିଥୁନ', rashiEn: 'Gemini', seasonOr: 'ବର୍ଷା', seasonHi: 'वर्षा', seasonEn: 'Monsoon' },
  { index: 3, id: 'sravana', nameOr: 'ଶ୍ରାବଣ', nameHi: 'श्रावण', nameEn: 'Sravana', rashiOr: 'କର୍କଟ', rashiEn: 'Cancer', seasonOr: 'ବର୍ଷା', seasonHi: 'वर्षा', seasonEn: 'Monsoon' },
  { index: 4, id: 'bhadraba', nameOr: 'ଭାଦ୍ରବ', nameHi: 'भाद्रपद', nameEn: 'Bhadraba', rashiOr: 'ସିଂହ', rashiEn: 'Leo', seasonOr: 'ଶରତ', seasonHi: 'शरद', seasonEn: 'Autumn' },
  { index: 5, id: 'aswina', nameOr: 'ଆଶ୍ୱିନ', nameHi: 'अश्विन', nameEn: 'Aswina', rashiOr: 'କନ୍ୟା', rashiEn: 'Virgo', seasonOr: 'ଶରତ', seasonHi: 'शरद', seasonEn: 'Autumn' },
  { index: 6, id: 'kartika', nameOr: 'କାର୍ତ୍ତିକ', nameHi: 'कार्तिक', nameEn: 'Kartika', rashiOr: 'ତୁଳା', rashiEn: 'Libra', seasonOr: 'ହେମନ୍ତ', seasonHi: 'हेमंत', seasonEn: 'Late Autumn' },
  { index: 7, id: 'margasira', nameOr: 'ମାର୍ଗଶୀର', nameHi: 'मार्गशीर्ष', nameEn: 'Margasira', rashiOr: 'ବିଛା', rashiEn: 'Scorpio', seasonOr: 'ହେମନ୍ତ', seasonHi: 'हेमंत', seasonEn: 'Late Autumn' },
  { index: 8, id: 'pausha', nameOr: 'ପୌଷ', nameHi: 'पौष', nameEn: 'Pausha', rashiOr: 'ଧନୁ', rashiEn: 'Sagittarius', seasonOr: 'ଶିଶିର', seasonHi: 'शिशिर', seasonEn: 'Winter' },
  { index: 9, id: 'magha', nameOr: 'ମାଘ', nameHi: 'माघ', nameEn: 'Magha', rashiOr: 'ମକର', rashiEn: 'Capricorn', seasonOr: 'ଶିଶିର', seasonHi: 'शिशिर', seasonEn: 'Winter' },
  { index: 10, id: 'phalguna', nameOr: 'ଫାଲ୍ଗୁନ', nameHi: 'फाल्गुन', nameEn: 'Phalguna', rashiOr: 'କୁମ୍ଭ', rashiEn: 'Aquarius', seasonOr: 'ବସନ୍ତ', seasonHi: 'वसंत', seasonEn: 'Spring' },
  { index: 11, id: 'chaitra', nameOr: 'ଚୈତ୍ର', nameHi: 'चैत्र', nameEn: 'Chaitra', rashiOr: 'ମୀନ', rashiEn: 'Pisces', seasonOr: 'ବସନ୍ତ', seasonHi: 'वसंत', seasonEn: 'Spring' },
];

// Standard Pan-India Sanskrit English lunar-month spellings used for non-Odisha states
const PAN_INDIA_LUNAR_MONTHS_EN = [
  'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin',
  'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna', 'Chaitra',
];


export interface OdiaPanjikaEdition {
  id:
    | 'kohinoor'
    | 'khadiratna'
    | 'radharaman'
    | 'bhagyajyoti'
    | 'biraja'
    | 'srimandir'
    | 'drik_all_india'
    | 'kashi_purnimanta'
    | 'amanta_west_south'
    | 'tamil_thirukanitha'
    | 'kerala_kollavarsham'
    | 'bengal_bangabda'
    | 'assam_bhaskarabda'
    | 'punjab_bikrami';
  nameOr: string;
  nameHi: string;
  nameEn: string;
  foundedOr: string;
  traditionOr: string;
  authorityOr: string;
  methodologyOr: string;
  descriptionOr: string;
  descriptionHi: string;
  descriptionEn: string;
  badgeColor: string;
}

// Odisha has one tradition in this app: the app works out every time itself. The id is only an
// internal key kept from older saved settings; no press or temple is named anywhere on screen.
export const ODIA_PANJIKA_EDITIONS: OdiaPanjikaEdition[] = [
  {
    id: 'kohinoor',
    nameOr: 'ଓଡ଼ିଆ ପାଞ୍ଜି ପଦ୍ଧତି',
    nameHi: 'ओड़िया पंचांग पद्धति',
    nameEn: 'Odia Panji tradition',
    foundedOr: 'ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ର ମାସ ଓ ସଂକ୍ରାନ୍ତିରୁ ସୌର ମାସ',
    traditionOr: 'ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ର ମାସ; ସଂକ୍ରାନ୍ତି ଦିନ ସୌର ମାସର ୧ ଦିନ',
    authorityOr: 'ଲାହିଡ଼ୀ ଅୟନାଂଶ ଓ ସ୍ଥାନୀୟ ସୂର୍ଯ୍ୟୋଦୟରୁ ଏହି ଆପ୍‌ର ନିଜ ଗଣନା',
    methodologyOr: 'ଆପଣଙ୍କ ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟ, ଲାହିଡ଼ୀ ଅୟନାଂଶ ଓ ଉଦୟ ତିଥି ନିୟମ।',
    descriptionOr: 'ଓଡ଼ିଶାର ପ୍ରଚଳିତ ପଦ୍ଧତି: ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ର ମାସ, ସଂକ୍ରାନ୍ତିରୁ ସୌର ମାସ। ସବୁ ସମୟ ଏହି ଆପ୍ ନିଜେ ଗଣନା କରେ।',
    descriptionHi: 'ओडिशा की प्रचलित पद्धति: पूर्णिमांत चंद्र मास, संक्रांति से सौर मास। सभी समय यह ऐप ख़ुद निकालता है।',
    descriptionEn: 'The common way of Odisha: Purnimanta lunar months, solar months from Sankranti. The app works out every time itself.',
    badgeColor: 'from-amber-500/20 to-yellow-500/20 text-amber-300 border-amber-500/40'
  }
];

export const PAN_INDIA_PANCHANG_EDITIONS: OdiaPanjikaEdition[] = [
  {
    id: 'drik_all_india',
    nameOr: 'ସର୍ବଭାରତୀୟ ଦୃକ୍ ସିଦ୍ଧାନ୍ତ ପଞ୍ଚାଙ୍ଗ',
    nameHi: 'अखिल भारतीय दृक सिद्धांत पंचांग (लाहिड़ी)',
    nameEn: 'All-India Drik Siddhanta Panchang (Lahiri)',
    foundedOr: 'ଭାରତୀୟ ରାଷ୍ଟ୍ରୀୟ ପଞ୍ଚାଙ୍ଗ (ସମଗ୍ର ଭାରତ)',
    traditionOr: 'ଶୁଦ୍ଧ ଖଗୋଳୀୟ ଦୃକ୍-ସିଦ୍ଧାନ୍ତ (୨୮ ରାଜ୍ୟ ଓ ୮ କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ)',
    authorityOr: 'ସର୍ବଭାରତୀୟ ଦୃକ୍ ଜ୍ୟୋତିଷ ମାନକ (Chitra-Paksha Lahiri)',
    methodologyOr: 'ସମଗ୍ର ଭାରତର ଯେକୌଣସି ସହରର ସଠିକ୍ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ଅନୁସାରେ ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି, ନକ୍ଷତ୍ର ଓ ପର୍ବ ଗଣନା।',
    descriptionOr: 'ଭାରତର ସମସ୍ତ ୨୮ ରାଜ୍ୟ ଓ ୮ କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ ପାଇଁ ସ୍ଥାନୀୟ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ଅନୁସାରେ ଖଗୋଳୀୟ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ।',
    descriptionHi: 'भारत के सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के लिए खगोलीय वैदिक पंचांग।',
    descriptionEn: 'Astronomical Lahiri Chitra-Paksha Panchang valid across all 28 Indian States & 8 UTs based on local coordinates.',
    badgeColor: 'from-sky-500/20 to-indigo-500/20 text-sky-300 border-sky-500/40'
  },
  {
    id: 'kashi_purnimanta',
    nameOr: 'ଉତ୍ତର ଭାରତ ପୂର୍ଣ୍ଣିମାନ୍ତ ପଞ୍ଚାଙ୍ଗ',
    nameHi: 'उत्तर भारत पूर्णिमांत पंचांग',
    nameEn: 'North India Panchang (Purnimanta)',
    foundedOr: 'ଉତ୍ତର ଓ ମଧ୍ୟ ଭାରତର ପ୍ରଚଳିତ ପରମ୍ପରା',
    traditionOr: 'ଉତ୍ତର, ମଧ୍ୟ ଓ ପୂର୍ବ ଭାରତ ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ରମାସ ପରମ୍ପରା',
    authorityOr: 'ଉତ୍ତର ଭାରତୀୟ ପଞ୍ଚାଙ୍ଗ ପଦ୍ଧତି (UP, ବିହାର, MP, ଦିଲ୍ଲୀ, ରାଜସ୍ଥାନ)',
    methodologyOr: 'ପୂର୍ଣ୍ଣିମାରେ ମାସ ସମାପ୍ତ ହେଉଥିବା ଉତ୍ତର-ଭାରତୀୟ ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ର ଗଣନା ଓ ବ୍ରତ-ଉପବାସ ବିଧି।',
    descriptionOr: 'ଉତ୍ତରପ୍ରଦେଶ, ବିହାର, ମଧ୍ୟପ୍ରଦେଶ, ଦିଲ୍ଲୀ, ରାଜସ୍ଥାନ, ଉତ୍ତରାଖଣ୍ଡ, ହରିୟାଣା, ଝାଡ଼ଖଣ୍ଡ ଓ ଛତିଶଗଡ଼ରେ ପ୍ରଚଳିତ ପୂର୍ଣ୍ଣିମାନ୍ତ ପଦ୍ଧତି।',
    descriptionHi: 'उत्तर प्रदेश, बिहार, मध्य प्रदेश, दिल्ली, राजस्थान, उत्तराखंड, हरियाणा, झारखंड व छत्तीसगढ़ में प्रचलित पूर्णिमांत पद्धति।',
    descriptionEn: 'Purnimanta lunar months as followed in North & Central India (UP, Bihar, MP, Delhi, Rajasthan, Uttarakhand, Haryana, Jharkhand).',
    badgeColor: 'from-orange-500/20 to-amber-500/20 text-orange-300 border-orange-500/40'
  },
  {
    id: 'amanta_west_south',
    nameOr: 'ଅମାନ୍ତ ପଞ୍ଚାଙ୍ଗ (ମହାରାଷ୍ଟ୍ର • ଗୁଜରାଟ • ଦକ୍ଷିଣ ଭାରତ)',
    nameHi: 'अमांत पंचांग (महाराष्ट्र • गुजरात • दक्षिण भारत)',
    nameEn: 'Amanta Panchang (Maharashtra, Gujarat & South India)',
    foundedOr: 'ପଶ୍ଚିମ ଓ ଦକ୍ଷିଣ ଭାରତୀୟ ଅମାନ୍ତ ପରମ୍ପରା',
    traditionOr: 'ଅମାବାସ୍ୟାରେ ମାସ ସମାପ୍ତ ହେଉଥିବା ଅମାନ୍ତ ଚାନ୍ଦ୍ରମାସ ପଦ୍ଧତି',
    authorityOr: 'ମହାରାଷ୍ଟ୍ର, ଗୁଜରାଟ, କର୍ଣ୍ଣାଟକ, ଆନ୍ଧ୍ର, ତେଲେଙ୍ଗାନା ଓ ଗୋଆ ପଞ୍ଚାଙ୍ଗ',
    methodologyOr: 'ଶୁକ୍ଳ ପ୍ରତିପଦାରୁ ଅମାବାସ୍ୟା ପର୍ଯ୍ୟନ୍ତ ମାସ ଗଣନା (କୃଷ୍ଣପକ୍ଷରେ ପୂର୍ବ ମାସ ନାମ ଅକ୍ଷୁଣ୍ଣ ରହେ)।',
    descriptionOr: 'ମହାରାଷ୍ଟ୍ର, ଗୁଜରାଟ, କର୍ଣ୍ଣାଟକ, ଆନ୍ଧ୍ରପ୍ରଦେଶ, ତେଲେଙ୍ଗାନା ଓ ଗୋଆ ବାସିନ୍ଦାଙ୍କ ପାଇଁ ଅମାନ୍ତ ପଞ୍ଚାଙ୍ଗ।',
    descriptionHi: 'महाराष्ट्र, गुजरात, कर्नाटक, आंध्र प्रदेश, तेलंगाना व गोवा के लिए अमांत चंद्र मास पंचांग।',
    descriptionEn: 'Amanta lunar-month system (month ends on Amavasya) followed across Maharashtra, Gujarat, Karnataka, AP, Telangana & Goa.',
    badgeColor: 'from-teal-500/20 to-emerald-500/20 text-teal-300 border-teal-500/40'
  },
  {
    id: 'tamil_thirukanitha',
    nameOr: 'ତାମିଲ ତିରୁକଣିତ ପଞ୍ଚାଙ୍ଗମ୍ (ତାମିଲନାଡ଼ୁ • ପୁଦୁଚେରୀ)',
    nameHi: 'तमिल तिरुकणित पंचांगम् (तमिलनाडु • पुदुचेरी)',
    nameEn: 'Tamil Thirukanitha Panchangam (Tamil Nadu & Puducherry)',
    foundedOr: 'ତାମିଲ ସିଦ୍ଧାନ୍ତ ତିରୁକଣିତ ପରମ୍ପରା',
    traditionOr: 'ସୂର୍ଯ୍ୟାସ୍ତ-ଆଧାରିତ ସୌର ମାସ (ଚିତ୍ତିରାଇ ରୁ ପଙ୍ଗୁନୀ)',
    authorityOr: 'ତାମିଲନାଡ଼ୁ ଓ ପୁଦୁଚେରୀ ସୌର ପଞ୍ଚାଙ୍ଗମ୍',
    methodologyOr: 'ସୂର୍ଯ୍ୟାସ୍ତ ପୂର୍ବ ସଂକ୍ରାନ୍ତି ନିୟମ, ଗୌରୀ ନଲ୍ଲ ନେରମ୍ ଓ ତିରୁଭଲ୍ଲୁଭର ବର୍ଷ।',
    descriptionOr: 'ତାମିଲନାଡ଼ୁ ଓ ପୁଦୁଚେରୀ ପାଇଁ ତିରୁକଣିତ ସୌର ପଞ୍ଚାଙ୍ଗମ୍ — ଚିତ୍ତିରାଇ ମାସ ଓ ଗୌରୀ ନଲ୍ଲ ନେରମ୍।',
    descriptionHi: 'तमिलनाडु एवं पुदुचेरी का तिरुकणित सौर पंचांगम् — चित्तिरई आदि १२ मास एवं गौरी नल्ल नेरम्।',
    descriptionEn: 'Tamil Thirukanitha solar Panchangam with sunset Sankranti rule, 60-year Samvatsara, Thiruvalluvar era & Gowri Nalla Neram.',
    badgeColor: 'from-yellow-500/20 to-amber-500/20 text-yellow-200 border-yellow-500/40'
  },
  {
    id: 'kerala_kollavarsham',
    nameOr: 'କେରଳ କୋଲ୍ଲବର୍ଷମ୍ ପଞ୍ଚାଙ୍ଗମ୍ (ମାଲାୟାଲମ୍)',
    nameHi: 'केरल कोल्लवर्षम् पंचांगम् (मलयालम)',
    nameEn: 'Malayalam Kollavarsham Panchangam (Kerala & Lakshadweep)',
    foundedOr: 'କୋଲ୍ଲମ୍ ଯୁଗ (୮୨୫ ଖ୍ରୀ.ପୂ./ଖ୍ରୀ.ପ.) ଓ ଅପରାହ୍ଣ ସଂକ୍ରାନ୍ତି ବିଧି',
    traditionOr: 'ଅପରାହ୍ଣ-ଆଧାରିତ ମାଲାୟାଲମ୍ ସୌର ମାସ (ଚିଙ୍ଗମ ଆରମ୍ଭ)',
    authorityOr: 'କେରଳ ଓ ଲାକ୍ଷାଦ୍ୱୀପ କୋଲ୍ଲବର୍ଷମ୍ ପରମ୍ପରା',
    methodologyOr: '୧୮ ଘଟିକା ଅପରାହ୍ଣ ସଂକ୍ରାନ୍ତି ନିୟମ, ଚିଙ୍ଗମ ୧ ନବବର୍ଷ ଏବଂ ୨୭ ନକ୍ଷତ୍ର ମାଲାୟାଲମ୍ ନୀତି।',
    descriptionOr: 'କେରଳ ଓ ଲାକ୍ଷାଦ୍ୱୀପ ପାଇଁ କୋଲ୍ଲବର୍ଷମ୍ ପଞ୍ଚାଙ୍ଗମ୍ — ଚିଙ୍ଗମ, ମେଡ଼ମ, ବିଷୁ ଓ ଓଣମ୍।',
    descriptionHi: 'केरल एवं लक्षद्वीप का कोल्लवर्षम् सौर पंचांगम् — चिंगम १ नववर्ष, विशु एवं ओणम् गणना।',
    descriptionEn: 'Kerala Malayalam Kollavarsham solar calendar with Aparahna cutoff rule and Chingam 1 era epoch.',
    badgeColor: 'from-lime-500/20 to-emerald-500/20 text-lime-200 border-lime-500/40'
  },
  {
    id: 'bengal_bangabda',
    nameOr: 'ବଙ୍ଗାଳୀ ପଞ୍ଜିକା • ବଙ୍ଗାବ୍ଦ (ପଶ୍ଚିମବଙ୍ଗ • ତ୍ରିପୁରା)',
    nameHi: 'बंगाली पंजिका • बंगाब्द (प. बंगाल • त्रिपुरा)',
    nameEn: 'Bengali Panjika • Bangabda (West Bengal, Tripura & A&N)',
    foundedOr: 'ବଙ୍ଗାବ୍ଦ ସୌର ପରମ୍ପରା (୧ ବୈଶାଖ / ପହେଲା ବୈଶାଖ)',
    traditionOr: 'ମଧ୍ୟରାତ୍ରି-ଆଧାରିତ ବଙ୍ଗାଳୀ ସୌର ମାସ (ବୈଶାଖ ରୁ ଚୈତ୍ର)',
    authorityOr: 'ପଶ୍ଚିମବଙ୍ଗ ଓ ତ୍ରିପୁରା ପଞ୍ଜିକା ପରମ୍ପରା',
    methodologyOr: 'ମଧ୍ୟରାତ୍ରି ପୂର୍ବ ସଂକ୍ରାନ୍ତି ନିୟମ, ବଙ୍ଗାବ୍ଦ ସମ୍ବତ୍ସର ଓ ଶାରଦୀୟ ଦୁର୍ଗାପୂଜା ନିଷ୍ପତ୍ତି।',
    descriptionOr: 'ପଶ୍ଚିମବଙ୍ଗ, ତ୍ରିପୁରା ଓ ଆଣ୍ଡାମାନ ପାଇଁ ବଙ୍ଗାବ୍ଦ ପଞ୍ଜିକା (ପହେଲା ବୈଶାଖ ଓ ସଠିକ୍ ବଙ୍ଗୀୟ ସୌର ତାରିଖ)।',
    descriptionHi: 'पश्चिम बंगाल, त्रिपुरा एवं अंडमान के लिए बंगाब्द पंजिका — पहेला बैशाख नववर्ष एवं बंगाली सौर मास।',
    descriptionEn: 'Bengali solar Panjika following the Bengal midnight Sankranti rule and Bangabda era (Boishakh to Choitro).',
    badgeColor: 'from-rose-500/20 to-pink-500/20 text-rose-200 border-rose-500/40'
  },
  {
    id: 'assam_bhaskarabda',
    nameOr: 'ଅସମୀୟା ପଞ୍ଜିକା • ଭାସ୍କରାବ୍ଦ (ଆସାମ)',
    nameHi: 'असमिया पंजिका • भास्कराब्द (असम)',
    nameEn: 'Assamese Bhaskarabda Panjika (Assam)',
    foundedOr: 'ଭାସ୍କରାବ୍ଦ ଯୁଗ (କାମରୂପ ରାଜା ଭାସ୍କରବର୍ମା, ୧ ବୋହାଗ)',
    traditionOr: 'ପୂର୍ବ ଭାରତୀୟ ସୌର ମାସ (ବୋହାଗ ରୁ ସୋଟ)',
    authorityOr: 'ଆସାମର ଭାସ୍କରାବ୍ଦ ପରମ୍ପରା',
    methodologyOr: 'ମଧ୍ୟରାତ୍ରି ସଂକ୍ରାନ୍ତି ନିୟମ, ରଙ୍ଗାଲି ବିହୁ (୧ ବୋହାଗ), କାତି ବିହୁ ଓ ମାଘ ବିହୁ।',
    descriptionOr: 'ଆସାମ ପାଇଁ ଭାସ୍କରାବ୍ଦ ପଞ୍ଜିକା।',
    descriptionHi: 'असम के लिए भास्कराब्द सौर पंजिका — बोहाग बिहू एवं स्थानीय असमिया मास।',
    descriptionEn: 'Assamese Bhaskarabda solar Panjika starting on 1 Bohag (Rongali Bihu) for Assam.',
    badgeColor: 'from-violet-500/20 to-fuchsia-500/20 text-violet-200 border-violet-500/40'
  },
  {
    id: 'punjab_bikrami',
    nameOr: 'ପଞ୍ଜାବୀ ବିକ୍ରମୀ ଓ ନାନକଶାହୀ (ପଞ୍ଜାବ • ଚଣ୍ଡିଗଡ଼)',
    nameHi: 'पंजाबी बिक्रमी एवं नानकशाही (पंजाब • चंडीगढ़)',
    nameEn: 'Punjabi Bikrami & Nanakshahi (Punjab & Chandigarh)',
    foundedOr: '୧ ଚେତ ନବବର୍ଷ ଓ ୧ ବୈସାଖୀ ସଙ୍ଗ୍ରାନ୍ଦ ପରମ୍ପରା',
    traditionOr: 'ସଙ୍ଗ୍ରାନ୍ଦ-ଆଧାରିତ ପଞ୍ଜାବୀ ସୌର ମାସ (ଚେତ ରୁ ଫାଗୁନ)',
    authorityOr: 'ପଞ୍ଜାବ ଓ ଚଣ୍ଡିଗଡ଼ ବିକ୍ରମୀ-ନାନକଶାହୀ ପରମ୍ପରା',
    methodologyOr: 'ସଙ୍ଗ୍ରାନ୍ଦ ସୌର ଦିବସ, ୧ ଚେତ ନାନକଶାହୀ-ବିକ୍ରମୀ ନବବର୍ଷ ଓ ୧ ବୈସାଖୀ ନିର୍ଣ୍ଣୟ।',
    descriptionOr: 'ପଞ୍ଜାବ ଓ ଚଣ୍ଡିଗଡ଼ ପାଇଁ ବିକ୍ରମୀ ଓ ନାନକଶାହୀ ପଞ୍ଚାଙ୍ଗ — ସଙ୍ଗ୍ରାନ୍ଦ, ବୈସାଖୀ, ଲୋହଡ଼ି ଓ ଗୁରୁପର୍ବ।',
    descriptionHi: 'पंजाब एवं चंडीगढ़ के लिए बिक्रमी व नानकशाही पंचांग — संग्रांद, १ चेत नववर्ष, बैसाखी एवं गुरुपर्व।',
    descriptionEn: 'Punjab Sangrand-based solar calendar with Bikrami Samvat and Nanakshahi era starting 1 Chet.',
    badgeColor: 'from-amber-500/20 to-orange-500/20 text-amber-200 border-amber-500/40'
  }
];

export const ALL_PANCHANG_EDITIONS: OdiaPanjikaEdition[] = [
  ...ODIA_PANJIKA_EDITIONS,
  ...PAN_INDIA_PANCHANG_EDITIONS
];

export function isPanIndiaPanchangId(id: OdiaPanjikaEdition['id']): boolean {
  return (
    id === 'drik_all_india' ||
    id === 'kashi_purnimanta' ||
    id === 'amanta_west_south' ||
    id === 'tamil_thirukanitha' ||
    id === 'kerala_kollavarsham' ||
    id === 'bengal_bangabda' ||
    id === 'assam_bhaskarabda' ||
    id === 'punjab_bikrami'
  );
}

/**
 * Remove redundant trailing " (State)" or ", State" when State is displayed separately.
 */
export function stripStateSuffix(cityLabel: string, stateLabel: string): string {
  const c = (cityLabel || '').trim();
  const s = (stateLabel || '').trim();
  if (!c || !s) return c;
  const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return c
    .replace(new RegExp(`\\s*\\(\\s*${escaped}\\s*\\)(?=\\s*(?:•|$))`, 'gi'), '')
    .replace(new RegExp(`,\\s*${escaped}(?=\\s*(?:•|$))`, 'gi'), '')
    .trim();
}

/**
 * Format "City, State" cleanly without duplicating State name or repeating same-name UTs (e.g. Chandigarh).
 */
export function formatCityWithState(cityLabel: string, stateLabel: string): string {
  const c = stripStateSuffix(cityLabel, stateLabel);
  const s = (stateLabel || '').trim();
  if (!c) return s;
  if (!s) return c;
  const cLow = c.toLowerCase();
  const sLow = s.toLowerCase();
  if (
    cLow === sLow ||
    cLow.startsWith(`${sLow} (`) ||
    cLow.startsWith(`${sLow} •`) ||
    cLow.endsWith(` ${sLow}`)
  ) {
    return c;
  }
  return `${c}, ${s}`;
}

export function getPanjikaEditionMetaI18n(
  edition: OdiaPanjikaEdition,
  lang: 'or' | 'hi' | 'en'
): { authority: string; tradition: string } {
  if (lang === 'or') {
    return { authority: edition.authorityOr, tradition: edition.traditionOr };
  }
  const MAP: Partial<Record<
    OdiaPanjikaEdition['id'],
    { authorityHi: string; traditionHi: string; authorityEn: string; traditionEn: string }
  >> = {
    kohinoor: {
      authorityHi: 'लाहिड़ी अयनांश व स्थानीय सूर्योदय से इस ऐप की अपनी गणना',
      traditionHi: 'पूर्णिमांत चंद्र मास; संक्रांति का दिन सौर मास का १ दिन',
      authorityEn: 'Worked out by this app from local sunrise and the Lahiri ayanamsa',
      traditionEn: 'Purnimanta lunar months; the day of Sankranti is day 1 of the solar month'
    },
    drik_all_india: {
      authorityHi: 'अखिल भारतीय दृक ज्योतिष मानक (चित्रा-पक्ष लाहिड़ी)',
      traditionHi: 'शुद्ध खगोलीय दृक-सिद्धांत (28 राज्य व 8 UT)',
      authorityEn: 'All-India Drik Astronomical Standard (Lahiri)',
      traditionEn: 'Pure Astronomical Drik-Siddhanta (All 28 States & 8 UTs)'
    },
    kashi_purnimanta: {
      authorityHi: 'उत्तर भारतीय पंचांग पद्धति (उत्तर व मध्य भारत)',
      traditionHi: 'उत्तर भारत पूर्णिमांत चंद्र मास परंपरा',
      authorityEn: 'North Indian Panchang tradition',
      traditionEn: 'North & Central India Purnimanta Lunar Tradition'
    },
    amanta_west_south: {
      authorityHi: 'महाराष्ट्र, गुजरात एवं दक्षिण भारतीय अमांत पंचांग',
      traditionHi: 'अमावस्यांत (अमांत) चंद्र मास परंपरा',
      authorityEn: 'Amanta Panchang of Maharashtra, Gujarat & South India',
      traditionEn: 'Amanta Lunar-Month Tradition (West & South India)'
    },
    tamil_thirukanitha: {
      authorityHi: 'तमिल तिरुकणित पंचांगम् पद्धति (तमिलनाडु व पुदुचेरी)',
      traditionHi: 'सूर्यास्त संक्रांति नियम, गौरी नल्ल नेरम् एवं तिरुवल्लुवर वर्ष',
      authorityEn: 'Tamil Thirukanitha Panchangam tradition (TN & Puducherry)',
      traditionEn: 'Sunset Sankranti Rule, 60-Year Samvatsara & Gowri Nalla Neram'
    },
    kerala_kollavarsham: {
      authorityHi: 'केरल कोल्लवर्षम् परंपरा (केरल व लक्षद्वीप)',
      traditionHi: 'अपराह्न संक्रांति नियम एवं चिंगम १ नववर्ष',
      authorityEn: 'Malayalam Kollavarsham tradition (Kerala & Lakshadweep)',
      traditionEn: 'Aparahna Sankranti Cutoff & Chingam 1 Kollam Era'
    },
    bengal_bangabda: {
      authorityHi: 'बंगाली पंजिका परंपरा (पश्चिम बंगाल, त्रिपुरा व अंडमान)',
      traditionHi: 'मध्यरात्रि संक्रांति नियम एवं पहेला बैशाख बंगाब्द',
      authorityEn: 'Bengali Panjika tradition (WB, Tripura & A&N)',
      traditionEn: 'Midnight Sankranti Rule & Pohela Boishakh Bangabda Era'
    },
    assam_bhaskarabda: {
      authorityHi: 'असमिया भास्कराब्द परंपरा (असम)',
      traditionHi: 'बोहाग बिहू नववर्ष एवं कामरूप भास्कराब्द संवत्',
      authorityEn: 'Assamese Bhaskarabda Tradition (Assam)',
      traditionEn: '1 Bohag (Rongali Bihu) Solar New Year & Bhaskarabda Era'
    },
    punjab_bikrami: {
      authorityHi: 'पंजाबी बिक्रमी एवं नानकशाही परंपरा (पंजाब व चंडीगढ़)',
      traditionHi: 'संग्रांद सौर दिवस, १ चेत नववर्ष एवं बैसाखी',
      authorityEn: 'Punjabi Bikrami & Nanakshahi Tradition (Punjab & Chandigarh)',
      traditionEn: 'Sangrand Civil-Day Rule, 1 Chet New Year & Nanakshahi Era'
    }
  };
  const m = MAP[edition.id] || MAP.kohinoor!;
  return lang === 'hi'
    ? { authority: m.authorityHi, tradition: m.traditionHi }
    : { authority: m.authorityEn, tradition: m.traditionEn };
}

export interface OdishaCityLocation {
  id: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  lat: number;
  lon: number;
  districtOr: string;
  stateEn?: string;
}

export const ODISHA_CITIES: OdishaCityLocation[] = [
  { id: 'puri', nameOr: 'ପୁରୀ (ଶ୍ରୀକ୍ଷେତ୍ର)', nameHi: 'पुरी (श्रीक्षेत्र)', nameEn: 'Puri (Srikshetra)', lat: 19.8135, lon: 85.8312, districtOr: 'ପୁରୀ', stateEn: 'Odisha' },
  { id: 'bhubaneswar', nameOr: 'ଭୁବନେଶ୍ୱର (ଏକାମ୍ର)', nameHi: 'भुवनेश्वर (एकाम्र)', nameEn: 'Bhubaneswar', lat: 20.2961, lon: 85.8245, districtOr: 'ଖୋର୍ଦ୍ଧା', stateEn: 'Odisha' },
  { id: 'cuttack', nameOr: 'କଟକ (ଅଭିନବ ବାରବାଟୀ)', nameHi: 'कटक (बारबाटी)', nameEn: 'Cuttack', lat: 20.4625, lon: 85.8830, districtOr: 'କଟକ', stateEn: 'Odisha' },
  { id: 'sambalpur', nameOr: 'ସମ୍ବଲପୁର (ମା’ ସମଲେଶ୍ୱରୀ)', nameHi: 'संबलपुर', nameEn: 'Sambalpur', lat: 21.4669, lon: 83.9812, districtOr: 'ସମ୍ବଲପୁର', stateEn: 'Odisha' },
  { id: 'berhampur', nameOr: 'ବ୍ରହ୍ମପୁର (ରେଶମ ନଗରୀ)', nameHi: 'ब्रह्मपुर', nameEn: 'Berhampur', lat: 19.3150, lon: 84.7941, districtOr: 'ଗଞ୍ଜାମ', stateEn: 'Odisha' },
  { id: 'balasore', nameOr: 'ବାଲେଶ୍ୱର (ଚାନ୍ଦିପୁର)', nameHi: 'बालेश्वर', nameEn: 'Balasore', lat: 21.4934, lon: 86.9135, districtOr: 'ବାଲେଶ୍ୱର', stateEn: 'Odisha' },
  { id: 'rourkela', nameOr: 'ରାଉରକେଲା (ଇସ୍ପାତ ନଗରୀ)', nameHi: 'राउरकेला', nameEn: 'Rourkela', lat: 22.2604, lon: 84.8536, districtOr: 'ସୁନ୍ଦରଗଡ଼', stateEn: 'Odisha' },
  { id: 'baripada', nameOr: 'ବାରିପଦା (ମୟୂରଭଞ୍ଜ)', nameHi: 'बारीपदा', nameEn: 'Baripada', lat: 21.9346, lon: 86.7329, districtOr: 'ମୟୂରଭଞ୍ଜ', stateEn: 'Odisha' },
  { id: 'koraput', nameOr: 'କୋରାପୁଟ (ଦେଓମାଳୀ)', nameHi: 'कोरापुट', nameEn: 'Koraput', lat: 18.8135, lon: 82.7126, districtOr: 'କୋରାପୁଟ', stateEn: 'Odisha' },
  { id: 'kendrapara', nameOr: 'କେନ୍ଦ୍ରାପଡ଼ା (ତୁଳସୀକ୍ଷେତ୍ର)', nameHi: 'केन्द्रापड़ा', nameEn: 'Kendrapara', lat: 20.5015, lon: 86.4229, districtOr: 'କେନ୍ଦ୍ରାପଡ଼ା', stateEn: 'Odisha' },
  { id: 'jajpur', nameOr: 'ଯାଜପୁର (ବିରଜାକ୍ଷେତ୍ର)', nameHi: 'जाजपुर (बिरजा)', nameEn: 'Jajpur (Biraja)', lat: 20.8523, lon: 86.3385, districtOr: 'ଯାଜପୁର', stateEn: 'Odisha' },
];

export interface DynamicOdiaDayInfo {
  date: Date;
  dateStr: string; // YYYY-MM-DD
  dayOfMonth: number;
  gregorianMonth: number; // 0-11
  gregorianYear: number;
  weekdayIdx: number; // 0-6 (0=Sun)
  stateEn: string;
  
  // Odia Solar Calendar Data
  odiaSolarMonth: OdiaSolarMonthInfo;
  odiaSolarDay: number; // ୧, ୨ ... ୩୧
  isSankranti: boolean;
  sankrantiName?: { or: string; hi: string; en: string };
  sankrantiPunyakala?: string;

  // Odia Lunar Calendar Data
  panjika: DayPanjika;
  lunarMonthId: string;
  /** Month from Amavasya to Amavasya, 0 = Vaishakha … 11 = Chaitra. */
  amantaMonthIdx: number;
  /** Edition-aware lunar month id (matches Amanta month during Krishna Paksha when Amanta edition is active). */
  displayLunarMonthId?: string;
  isAdhikaMasa: boolean;
  lunarMonthName: { or: string; hi: string; en: string };
  tithiNumber: number; // 1 to 30
  isShukla: boolean;
  isPurnima: boolean;
  isAmavasya: boolean;
  isEkadashi: boolean;
  ekadashiName?: { or: string; hi: string; en: string };
  isPradosha: boolean;
  dominantTithiNumber?: number;
  dominantTithiNameOr?: string;
  isEarlyTithiChange?: boolean;

  // Srimandir Jagannath Data
  jagannathBesha?: { or: string; hi: string; en: string; descriptionOr: string; descriptionHi?: string; descriptionEn?: string };
  jagannathNitiSpecial?: { or: string; hi: string; en: string };

  // Auspicious Events & Festivals
  festivals: Array<{
    id: string;
    nameOr: string;
    nameHi: string;
    nameEn: string;
    type: 'major' | 'puja' | 'jatra' | 'vrata' | 'sankranti' | 'holiday';
    descriptionOr: string;
    descriptionHi?: string;
    descriptionEn: string;
    isGovernmentHoliday?: boolean;
  }>;

  // Official RBI All-India Bank Holiday Flags (Sundays, 2nd & 4th Saturdays, Gazetted Holidays)
  isBankHoliday: boolean;
  isSecondOrFourthSaturday: boolean;
  bankHolidayReason?: { or: string; hi: string; en: string };

  // Tithi Injunctions & Prohibitions
  foodRestrictionOr: string;
  foodRestrictionEn: string;

  // Odia Choghadiya & Belas
  belas: {
    kalaBela: string;
    varaBela: string;
    kalaBelaOr?: string;
    varaBelaOr?: string;
    kalaBelaHi?: string;
    varaBelaHi?: string;
    kalaBelaEn?: string;
    varaBelaEn?: string;
  };

  // Traditional Season (ଋତୁ)
  rituInfo: {
    or: string;
    hi: string;
    en: string;
  };

  // Active Panjika Edition
  edition: OdiaPanjikaEdition;

  // Precise Astronomical Ephemeris & Timing
  tithiTiming: {
    durationStrOr: string;
    durationStrHi: string;
    durationStrEn: string;
    endHour: number;
    endMinute: number;
    endsNextDay?: boolean;
    nextTithiKey: string;
  };
  nakshatraTiming: {
    durationStrOr: string;
    durationStrHi: string;
    durationStrEn: string;
    endHour: number;
    endMinute: number;
    endsNextDay?: boolean;
    pada: number;
    nextNakshatraKey: string;
  };

  // Planetary Positions (Surya & Chandra Sputa)
  suryaRashiInfo: {
    rashiOr: string;
    rashiHi: string;
    rashiEn: string;
    degreesStrOr: string;
    degreesStrEn: string;
  };
  chandraRashiInfo: {
    rashiOr: string;
    rashiHi: string;
    rashiEn: string;
    degreesStrOr: string;
    degreesStrEn: string;
  };

  // Directional Travel Prohibitions (ଦିଗଶୂଳ ଓ ପ୍ରତିକାର)
  digashula: {
    directionOr: string;
    directionHi: string;
    directionEn: string;
    remedyOr: string;
    remedyHi: string;
    remedyEn: string;
  };

  // Tarabala & Chandrabala
  tarabalaSummaryOr: string;
  chandrabalaSummaryOr: string;

  // Advance Muhurtas & Odia Belas
  advanceMuhurtas?: {
    abhijit: { or: string; hi: string; en: string; startMin: number; endMin: number; isAuspicious?: boolean };
    brahmaMuhurta: { or: string; hi: string; en: string; startMin: number; endMin: number };
    godhuli: { or: string; hi: string; en: string; startMin: number; endMin: number };
    vijaya: { or: string; hi: string; en: string; startMin: number; endMin: number };
    rahuKaal: { or: string; hi: string; en: string; startMin: number; endMin: number };
    yamaganda: { or: string; hi: string; en: string; startMin: number; endMin: number };
    /** Saturday has two Kala Belas (first and last eighth of the day): `windows` lists all of them. */
    kalaBela: { or: string; hi: string; en: string; startMin: number; endMin: number; windows: { startMin: number; endMin: number }[] };
    varaBela: { or: string; hi: string; en: string; startMin: number; endMin: number };
    gulikaKaal: { or: string; hi: string; en: string; startMin: number; endMin: number };
  };

  // Dinamana (Day length) & Ratrimana (Night length) in Dandatmaka & Hours
  dinamana?: {
    totalMinutes: number;
    hours: number;
    minutes: number;
    danda: number;
    pala: number;
    strOr: string;
    strHi: string;
    strEn: string;
  };
  ratrimana?: {
    totalMinutes: number;
    hours: number;
    minutes: number;
    danda: number;
    pala: number;
    strOr: string;
    strHi: string;
    strEn: string;
  };

  // Panjika Comparative Variation Notes
  panjikaNotes?: {
    or: string;
    hi: string;
    en: string;
  };
  // Navagraha Real Astronomical Sputa
  navagrahaSputa?: NavagrahaSputa;

  // Odia Choghadiya (ଦିବା ଓ ରାତ୍ରି ଚୌଘଡ଼ିଆ)
  choghadiya?: ChoghadiyaDayNight;

  // 24-Hour Planetary Horas (ଗ୍ରହ ହୋରା ଚକ୍ର)
  planetaryHoras?: PlanetaryHoraSlot[];

  // 12 Rashi Ghata Chakra & Chandrashtama (ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ)
  ghataChakra?: RashiGhataInfo[];

  // Vedic Sankalpa Data (ପବିତ୍ର ସଙ୍କଳ୍ପ ପାଠ)
  sankalpa?: VedicSankalpaData;

  // Daily 12 Lagna (Ascendant) Durations & Live Ascendant Tracker
  dailyLagnas?: DailyLagnaInfo[];
  currentLagna?: DailyLagnaInfo;

  // Regional Indian Calendar System & Era Metadata (All 8 Traditions across 36 States/UTs)
  regionalCalendar: RegionalCalendarInfo;
}

export interface DailyLagnaInfo {
  index: number; // 0 to 11
  rashiIdx: number; // 0 to 11 (0=Mesha, 1=Vrisha, ... 11=Meena)
  rashiNameOr: string;
  rashiNameHi: string;
  rashiNameEn: string;
  lordOr: string;
  lordHi: string;
  lordEn: string;
  elementOr: string; // 'ଅଗ୍ନି' | 'ପୃଥିବୀ' | 'ବାୟୁ' | 'ଜଳ'
  nature: 'chara' | 'sthira' | 'dwiswabhava';
  natureOr: string; // 'ଚର' | 'ସ୍ଥିର' | 'ଦ୍ୱିସ୍ୱଭାବ'
  startMinutes: number; // minutes from midnight
  endMinutes: number;
  timeRangeOr: string;
  timeRangeEn: string;
  durationMinutes: number;
  isCurrent: boolean;
  suitabilityOr: string; // Guidance for wedding, housewarming, etc.
}

export interface ChoghadiyaSlot {
  index: number;
  period: 'day' | 'night';
  nameKey: 'udvega' | 'chara' | 'labha' | 'amrita' | 'kaala' | 'shubha' | 'roga';
  nameOr: string;
  nameHi: string;
  nameEn: string;
  rulerOr: string;
  rulerEn: string;
  nature: 'shubh' | 'ashubh' | 'char';
  natureOr: string;
  significanceOr: string;
  startMinutes: number;
  endMinutes: number;
  startStrOr: string;
  endStrOr: string;
  timeRangeOr: string;
  timeRangeEn: string;
  isCurrent?: boolean;
}

export interface ChoghadiyaDayNight {
  dayChoghadiya: ChoghadiyaSlot[];
  nightChoghadiya: ChoghadiyaSlot[];
}

export interface PlanetaryHoraSlot {
  index: number; // 0-23
  hourOfSunrise: number; // 1 to 24
  period: 'day' | 'night';
  planetKey: 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
  planetNameOr: string;
  planetNameHi: string;
  planetNameEn: string;
  nature: 'shubh' | 'ashubh' | 'sam';
  natureOr: string;
  recommendationOr: string;
  startMinutes: number;
  endMinutes: number;
  startStrOr: string;
  endStrOr: string;
  timeRangeOr: string;
  isCurrent?: boolean;
}

export interface RashiGhataInfo {
  rashiIdx: number; // 0 to 11
  rashiNameOr: string;
  rashiNameHi: string;
  rashiNameEn: string;
  isChandrashtama: boolean;
  isGhataVara: boolean;
  isGhataTithi: boolean;
  isGhataNakshatra: boolean;
  overallStatus: 'shubh' | 'madhyam' | 'ashubh';
  overallStatusOr: string;
  remedyOr: string;
  ghataVaraNameOr: string;
  ghataTithiNameOr: string;
  ghataNakshatraNameOr: string;
}

export interface VedicSankalpaData {
  sanskritMantra: string;
  sanskritMantraHi?: string;
  sanskritMantraEn?: string;
  odiaExplanation: string;
  explanationHi?: string;
  explanationEn?: string;
  gajapatiAnka: string;
  amliSala: string;
  vikramSamvat: string;
  vikramSamvatHi?: string;
  vikramSamvatEn?: string;
  shakaSamvat: string;
  shakaSamvatHi?: string;
  shakaSamvatEn?: string;
  kaliyugaYear: string;
  kaliyugaYearHi?: string;
  kaliyugaYearEn?: string;
  ayanaOr: string;
  rituOr: string;
  solarMonthOr: string;
  solarDayOr: string;
  lunarMonthOr: string;
  pakshaOr: string;
  tithiOr: string;
  vaaraOr: string;
  nakshatraOr: string;
  yogaOr: string;
  karanaOr: string;
  kshetraOr: string;
  isOdishaContext?: boolean;
  samvatsaraOr?: string;
  samvatsaraHi?: string;
  samvatsaraEn?: string;
  regionalEraOr?: string;
  regionalEraHi?: string;
  regionalEraEn?: string;
}

// 24 Named Ekadashis according to traditional Hindu Panchang (universal pan-India names)
const EKADASHI_NAMES: Record<string, { or: string; hi: string; en: string }> = {
  'chaitra_krishna': { or: 'ପାପମୋଚନୀ ଏକାଦଶୀ', hi: 'पापमोचिनी एकादशी', en: 'Papamochani Ekadashi' },
  'chaitra_shukla': { or: 'କାମଦା ଏକାଦଶୀ', hi: 'कामदा एकादशी', en: 'Kamada Ekadashi' },
  'baisakha_krishna': { or: 'ବରୂଥିନୀ ଏକାଦଶୀ', hi: 'वरूथिनी एकादशी', en: 'Varuthini Ekadashi' },
  'baisakha_shukla': { or: 'ମୋହିନୀ ଏକାଦଶୀ', hi: 'मोहिनी एकादशी', en: 'Mohini Ekadashi' },
  'jyestha_krishna': { or: 'ଅପରା ଏକାଦଶୀ', hi: 'अपरा एकादशी', en: 'Apara Ekadashi' },
  'jyestha_shukla': { or: 'ନିର୍ଜଳା (ଭୀମ) ଏକାଦଶୀ', hi: 'निर्जला (भीम) एकादशी', en: 'Nirjala Ekadashi' },
  'asadha_krishna': { or: 'ଯୋଗିନୀ ଏକାଦଶୀ', hi: 'योगिनी एकादशी', en: 'Yogini Ekadashi' },
  'asadha_shukla': { or: 'ହରିଶୟନ / ଦେବଶୟନୀ ଏକାଦଶୀ', hi: 'हरिशयन / देवशयनी एकादशी', en: 'Devashayani Ekadashi' },
  'sravana_krishna': { or: 'କାମିକା ଏକାଦଶୀ', hi: 'कामिका एकादशी', en: 'Kamika Ekadashi' },
  'sravana_shukla': { or: 'ଶ୍ରାବଣ ପୁତ୍ରଦା ଏକାଦଶୀ', hi: 'श्रावण पुत्रदा एकादशी', en: 'Shravana Putrada Ekadashi' },
  'bhadraba_krishna': { or: 'ଅଜା ଏକାଦଶୀ', hi: 'अजा एकादशी', en: 'Aja Ekadashi' },
  'bhadraba_shukla': { or: 'ପାର୍ଶ୍ୱପରିବର୍ତ୍ତିନୀ ଏକାଦଶୀ', hi: 'परिवर्तिनी एकादशी', en: 'Parivartini Ekadashi' },
  'aswina_krishna': { or: 'ଇନ୍ଦିରା ଏକାଦଶୀ', hi: 'इन्दिरा एकादशी', en: 'Indira Ekadashi' },
  'aswina_shukla': { or: 'ପାପାଙ୍କୁଶା ଏକାଦଶୀ', hi: 'पापांकुशा एकादशी', en: 'Papankusha Ekadashi' },
  'kartika_krishna': { or: 'ରମା ଏକାଦଶୀ', hi: 'रमा एकादशी', en: 'Rama Ekadashi' },
  'kartika_shukla': { or: 'ଦେବୋତ୍ଥାନ / ପ୍ରବୋଧିନୀ ଏକାଦଶୀ', hi: 'देवोत्थान / प्रबोधिनी एकादशी', en: 'Devotthana (Prabodhini) Ekadashi' },
  'margasira_krishna': { or: 'ଉତ୍ପନ୍ନା ଏକାଦଶୀ', hi: 'उत्पन्ना एकादशी', en: 'Utpanna Ekadashi' },
  'margasira_shukla': { or: 'ମୋକ୍ଷଦା ଏକାଦଶୀ (ଗୀତା ଜୟନ୍ତୀ)', hi: 'मोक्षदा एकादशी (गीता जयंती)', en: 'Mokshada Ekadashi (Gita Jayanti)' },
  'pausha_krishna': { or: 'ସଫଳା ଏକାଦଶୀ', hi: 'सफला एकादशी', en: 'Saphala Ekadashi' },
  'pausha_shukla': { or: 'ପୌଷ ପୁତ୍ରଦା ଏକାଦଶୀ', hi: 'पौष पुत्रदा एकादशी', en: 'Pausha Putrada Ekadashi' },
  'magha_krishna': { or: 'ଷଟତିଳା ଏକାଦଶୀ', hi: 'षटतिला एकादशी', en: 'Shat-tila Ekadashi' },
  'magha_shukla': { or: 'ଭୈମୀ / ଜୟା ଏକାଦଶୀ', hi: 'जया / भैमी एकादशी', en: 'Jaya / Bhaimi Ekadashi' },
  'phalguna_krishna': { or: 'ବିଜୟା ଏକାଦଶୀ', hi: 'विजया एकादशी', en: 'Vijaya Ekadashi' },
  'phalguna_shukla': { or: 'ଆମଳକୀ ଏକାଦଶୀ', hi: 'आमलकी एकादशी', en: 'Amalaki Ekadashi' }
};

// Odisha Srimandir specific Ekadashi titles (strictly applied only when state === 'Odisha')
const ODISHA_EKADASHI_OVERRIDES: Record<string, { or: string; hi: string; en: string }> = {
  'asadha_shukla': { or: 'ହରିଶୟନ (ସୁନାବେଶ) ଏକାଦଶୀ', hi: 'हरिशयन (सुनाबेश) एकादशी', en: 'Devashayani / Suna Besha Ekadashi' },
  'sravana_shukla': { or: 'ପବିତ୍ରାରୋପଣ / ପୁତ୍ରଦା ଏକାଦଶୀ', hi: 'पवित्रारोपण / श्रावण पुत्रदा एकादशी', en: 'Pabitraropana / Shravana Putrada Ekadashi' },
  'kartika_shukla': { or: 'ହରି ପ୍ରବୋଧିନୀ (ପଞ୍ଚୁକ) ଏକାଦଶୀ', hi: 'हरि प्रबोधिनी (पंचुक) एकादशी', en: 'Devotthana / Panchuka Ekadashi' },
};

// Traditional Vedic Tithi Food Injunctions (pure English for all states, authentic Odia for Odia script)
// The food of each Tithi that the Smriti texts leave out (Brahma Vaivarta Purana, Brahma Khanda ch. 27):
// the same plant in all three languages.
const TITHI_FOOD_RESTRICTIONS: Record<number, { or: string; en: string }> = {
  1: { or: 'କଖାରୁ ଭକ୍ଷଣ ନିଷେଧ', en: 'Ash Gourd / Pumpkin (Kushmanda) forbidden' },
  2: { or: 'ବୃହତୀ (ଛୋଟ ବାଇଗଣ) ଭକ୍ଷଣ ନିଷେଧ', en: 'Brihati (small wild brinjal) forbidden' },
  3: { or: 'ପୋଟଳ ଭକ୍ଷଣ ନିଷେଧ', en: 'Pointed Gourd (Parwal) forbidden' },
  4: { or: 'ମୂଳା ଭକ୍ଷଣ ନିଷେଧ', en: 'Radish forbidden' },
  5: { or: 'ବେଲ ଫଳ ଭକ୍ଷଣ ନିଷେଧ', en: 'Wood Apple (Bilva) forbidden' },
  6: { or: 'ନିମ୍ବ ଭକ୍ଷଣ ନିଷେଧ', en: 'Neem forbidden' },
  7: { or: 'ତାଳ ଫଳ ଭକ୍ଷଣ ନିଷେଧ', en: 'Palmyra Fruit forbidden' },
  8: { or: 'ନଡ଼ିଆ ଭକ୍ଷଣ ନିଷେଧ', en: 'Coconut forbidden' },
  9: { or: 'ଲାଉ ଭକ୍ଷଣ ନିଷେଧ', en: 'Bottle Gourd forbidden' },
  10: { or: 'କଳମୀ ଶାଗ ଭକ୍ଷଣ ନିଷେଧ', en: 'Water Spinach (Kalmi) forbidden' },
  11: { or: 'ଅନ୍ନ ଓ ଶିମ୍ବ ଭକ୍ଷଣ ନିଷେଧ (ଏକାଦଶୀ)', en: 'Grains and Beans forbidden (Ekadashi)' },
  12: { or: 'ପୋଇ ଶାଗ ଓ ମସୁର ଡାଲି ଭକ୍ଷଣ ନିଷେଧ', en: 'Malabar Spinach and Red Lentils forbidden' },
  13: { or: 'ବାଇଗଣ ଭକ୍ଷଣ ନିଷେଧ', en: 'Brinjal / Eggplant forbidden' },
  14: { or: 'ବିରି ଭକ୍ଷଣ ନିଷେଧ', en: 'Black Gram (Urad Dal) forbidden' },
  15: { or: 'ଆମିଷ ଭକ୍ଷଣ ନିଷେଧ (ପୂର୍ଣ୍ଣିମା)', en: 'Non-veg forbidden (Purnima)' },
  30: { or: 'ଆମିଷ ଭକ୍ଷଣ ନିଷେଧ (ଅମାବାସ୍ୟା)', en: 'Non-veg forbidden (Amavasya)' }
};

/**
 * Calculates authentic Odia Solar Calendar & Lunar Almanac data
 * for any given date with full astronomical planetary precision.
 */

export const ODIA_NUMERALS_MAP = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
export function formatOdiaNum(num: number | string): string {
  return num.toString().replace(/\d/g, d => ODIA_NUMERALS_MAP[parseInt(d, 10)]);
}

export const TITHI_NAMES_OR = [
  'ପ୍ରତିପଦା', 'ଦ୍ୱିତୀୟା', 'ତୃତୀୟା', 'ଚତୁର୍ଥୀ', 'ପଞ୍ଚମୀ',
  'ଷଷ୍ଠୀ', 'ସପ୍ତମୀ', 'ଅଷ୍ଟମୀ', 'ନବମୀ', 'ଦଶମୀ',
  'ଏକାଦଶୀ', 'ଦ୍ୱାଦଶୀ', 'ତ୍ରୟୋଦଶୀ', 'ଚତୁର୍ଦ୍ଦଶୀ', 'ପୂର୍ଣ୍ଣିମା'
];

export const NAKSHATRA_OR_MAP: Record<string, string> = {
  'Ashwini': 'ଅଶ୍ୱିନୀ',
  'Bharani': 'ଦ୍ୱିଜା / ଭରଣୀ',
  'Krittika': 'କୃତ୍ତିକା',
  'Rohini': 'ରୋହିଣୀ',
  'Mrigashira': 'ମୃଗଶିରା',
  'Ardra': 'ଆର୍ଦ୍ରା',
  'Punarvasu': 'ପୁନର୍ବସୁ',
  'Pushya': 'ପୁଷ୍ୟା',
  'Ashlesha': 'ଅଶ୍ଳେଷା',
  'Magha': 'ମଘା',
  'Purva Phalguni': 'ପୂର୍ବ ଫାଲ୍ଗୁନୀ',
  'Uttara Phalguni': 'ଉତ୍ତର ଫାଲ୍ଗୁନୀ',
  'Hasta': 'ହସ୍ତା',
  'Chitra': 'ଚିତ୍ରା',
  'Swati': 'ସ୍ୱାତୀ',
  'Vishakha': 'ବିଶାଖା',
  'Anuradha': 'ଅନୁରାଧା',
  'Jyeshtha': 'ଜ୍ୟେଷ୍ଠା',
  'Mula': 'ମୂଳା',
  'Purva Ashadha': 'ପୂର୍ବାଷାଢ଼ା',
  'Uttara Ashadha': 'ଉତ୍ତରାଷାଢ଼ା',
  'Shravana': 'ଶ୍ରବଣା',
  'Dhanishta': 'ଧନିଷ୍ଠା',
  'Shatabhisha': 'ଶତଭିଷା',
  'Purva Bhadrapada': 'ପୂର୍ବଭାଦ୍ରପଦ',
  'Uttara Bhadrapada': 'ଉତ୍ତରଭାଦ୍ରପଦ',
  'Revati': 'ରେବତୀ'
};

export const NAKSHATRA_HI_MAP: Record<string, string> = {
  'Ashwini': 'अश्विनी',
  'Bharani': 'भरणी',
  'Krittika': 'कृत्तिका',
  'Rohini': 'रोहिणी',
  'Mrigashira': 'मृगशिरा',
  'Ardra': 'आर्द्रा',
  'Punarvasu': 'पुनर्वसु',
  'Pushya': 'पुष्य',
  'Ashlesha': 'आश्लेषा',
  'Magha': 'मघा',
  'Purva Phalguni': 'पूर्वाफाल्गुनी',
  'Uttara Phalguni': 'उत्तराफाल्गुनी',
  'Hasta': 'हस्त',
  'Chitra': 'चित्रा',
  'Swati': 'स्वाती',
  'Vishakha': 'विशाखा',
  'Anuradha': 'अनुराधा',
  'Jyeshtha': 'ज्येष्ठा',
  'Mula': 'मूल',
  'Purva Ashadha': 'पूर्वाषाढ़ा',
  'Uttara Ashadha': 'उत्तराषाढ़ा',
  'Shravana': 'श्रवण',
  'Dhanishta': 'धनिष्ठा',
  'Shatabhisha': 'शतभिषा',
  'Purva Bhadrapada': 'पूर्वाभाद्रपद',
  'Uttara Bhadrapada': 'उत्तराभाद्रपद',
  'Revati': 'रेवती'
};

export const RASHI_OR_MAP: Record<number, { or: string; hi: string; en: string }> = {
  0: { or: 'ମେଷ', hi: 'मेष', en: 'Aries (Mesha)' },
  1: { or: 'ବୃଷ', hi: 'वृषभ', en: 'Taurus (Vrishabha)' },
  2: { or: 'ମିଥୁନ', hi: 'मिथुन', en: 'Gemini (Mithuna)' },
  3: { or: 'କର୍କଟ', hi: 'कर्क', en: 'Cancer (Karka)' },
  4: { or: 'ସିଂହ', hi: 'सिंह', en: 'Leo (Simha)' },
  5: { or: 'କନ୍ୟା', hi: 'कन्या', en: 'Virgo (Kanya)' },
  6: { or: 'ତୁଳା', hi: 'तुला', en: 'Libra (Tula)' },
  7: { or: 'ବିଛା', hi: 'वृश्चिक', en: 'Scorpio (Vrischika)' },
  8: { or: 'ଧନୁ', hi: 'धनु', en: 'Sagittarius (Dhanu)' },
  9: { or: 'ମକର', hi: 'मकर', en: 'Capricorn (Makara)' },
  10: { or: 'କୁମ୍ଭ', hi: 'कुंभ', en: 'Aquarius (Kumbha)' },
  11: { or: 'ମୀନ', hi: 'मीन', en: 'Pisces (Meena)' },
};

export const DIGASHULA_DATA: Record<number, { directionOr: string; directionHi: string; directionEn: string; remedyOr: string; remedyHi: string; remedyEn: string }> = {
  0: { // Sunday
    directionOr: 'ପଶ୍ଚିମ ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'पश्चिम दिशा शूल (यात्रा वर्जित)',
    directionEn: 'West Direction Shula (Travel avoided)',
    remedyOr: 'ଘୃତ (ଘିଅ) ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'शुद्ध घी खाकर प्रस्थान करें',
    remedyEn: 'Consume pure Ghee before departure'
  },
  1: { // Monday
    directionOr: 'ପୂର୍ବ ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'पूर्व दिशा शूल (यात्रा वर्जित)',
    directionEn: 'East Direction Shula (Travel avoided)',
    remedyOr: 'କ୍ଷୀର (ଦୁଗ୍ଧ) ବା ଦଧି ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'दूध या दही का सेवन कर प्रस्थान करें',
    remedyEn: 'Consume milk or curd before travel'
  },
  2: { // Tuesday
    directionOr: 'ଉତ୍ତର ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'उत्तर दिशा शूल (यात्रा वर्जित)',
    directionEn: 'North Direction Shula (Travel avoided)',
    remedyOr: 'ଗୁଡ଼ ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'गुड़ खाकर प्रस्थान करें',
    remedyEn: 'Consume Jaggery before departure'
  },
  3: { // Wednesday
    directionOr: 'ଉତ୍ତର ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'उत्तर दिशा शूल (यात्रा वर्जित)',
    directionEn: 'North Direction Shula (Travel avoided)',
    remedyOr: 'ଦୂର୍ବା ଘାସ ସ୍ପର୍ଶ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'दूर्वा घास स्पर्श कर प्रस्थान करें',
    remedyEn: 'Touch Durva grass before travel'
  },
  4: { // Thursday
    directionOr: 'ଦକ୍ଷିଣ ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'दक्षिण दिशा शूल (यात्रा वर्जित)',
    directionEn: 'South Direction Shula (Travel avoided)',
    remedyOr: 'ଦଧି (ଦହି) ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'दही खाकर प्रस्थान करें',
    remedyEn: 'Consume fresh curd before departure'
  },
  5: { // Friday
    directionOr: 'ପଶ୍ଚିମ ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'पश्चिम दिशा शूल (यात्रा वर्जित)',
    directionEn: 'West Direction Shula (Travel avoided)',
    remedyOr: 'ଯବାନୀ (ଜୁଆଣି) ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'अजवाइन खाकर प्रस्थान करें',
    remedyEn: 'Consume Carom seeds before journey'
  },
  6: { // Saturday
    directionOr: 'ପୂର୍ବ ଦିଗ ଶୂଳ (ଯାତ୍ରା ବାରଣ)',
    directionHi: 'पूर्व दिशा शूल (यात्रा वर्जित)',
    directionEn: 'East Direction Shula (Travel avoided)',
    remedyOr: 'ଆର୍ଦ୍ରକ (ଅଦା) ବା ସୋରିଷ ଭକ୍ଷଣ କରି ଯାତ୍ରା ବିହିତ',
    remedyHi: 'अदरक या सरसों खाकर प्रस्थान करें',
    remedyEn: 'Consume ginger or mustard before travel'
  }
};

export const RASHI_SANSKRIT_EN: readonly string[] = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'
];

export const DEVANAGARI_NUMERALS_MAP = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export function formatDevanagariNum(num: number | string): string {
  return num.toString().replace(/\d/g, d => DEVANAGARI_NUMERALS_MAP[parseInt(d, 10)]);
}

const TITHI_NAMES_HI = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा'
];

export function getHindiTithiOnly(num: number): string {
  if (num === 15) return 'पूर्णिमा';
  if (num === 30) return 'अमावस्या';
  return TITHI_NAMES_HI[(num - 1) % 15] || 'प्रतिपदा';
}

const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const SYNODIC_MONTH_MS = 29.530588853 * 86400000;
const amavasyaLunationCache = new Map<number, { ms: number; sunDeg: number; rashiIdx: number }>();

function wrapSigned180(deg: number): number {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/**
 * Computes exact Amavasya instant (Sun-Moon conjunction), Nirayana Sun longitude, and Rashi index
 * for integer lunation k (0 = Jan 6, 2000 New Moon), cached across centuries 1900-2150+.
 */
function getExactAmavasya(k: number): { ms: number; sunDeg: number; rashiIdx: number } {
  const hit = amavasyaLunationCache.get(k);
  if (hit) return hit;

  let t = REF_NEW_MOON_MS + k * SYNODIC_MONTH_MS;
  for (let i = 0; i < 6; i++) {
    const p = calculateSunMoonSidereal(new Date(t));
    const diff = wrapSigned180(p.moon - p.sun);
    t -= (diff / 12.190749) * 86400000;
  }
  const finalP = calculateSunMoonSidereal(new Date(t));
  const sunDeg = normalizeDegrees(finalP.sun);
  const rashiIdx = Math.floor(sunDeg / 30) % 12;
  const entry = { ms: t, sunDeg, rashiIdx };
  if (amavasyaLunationCache.size > 4000) amavasyaLunationCache.clear();
  amavasyaLunationCache.set(k, entry);
  return entry;
}

export function getOdiaTithiOnly(tithiNumber: number): string {
  if (tithiNumber === 15) return 'ପୂର୍ଣ୍ଣିମା';
  if (tithiNumber === 30) return 'ଅମାବାସ୍ୟା';
  const idx = (tithiNumber - 1) % 15;
  return TITHI_NAMES_OR[idx] || 'ପ୍ରତିପଦା';
}

export function formatDegreeMinute(degVal: number): { or: string; en: string } {
  const deg = Math.floor(degVal);
  const min = Math.floor((degVal - deg) * 60);
  const degOr = formatOdiaNum(deg.toString().padStart(2, '0'));
  const minOr = formatOdiaNum(min.toString().padStart(2, '0'));
  return {
    or: `${degOr}° ${minOr}'`,
    en: `${deg.toString().padStart(2, '0')}° ${min.toString().padStart(2, '0')}'`
  };
}

export function formatTimeInOdia(timeStr: string): string {
  if (!timeStr) return '';
  let res = timeStr;
  res = res.replace(/AM/gi, 'ପୂର୍ବାହ୍ନ').replace(/PM/gi, 'ଅପରାହ୍ନ');
  return res.replace(/\d/g, d => ODIA_NUMERALS_MAP[parseInt(d, 10)]);
}

/** Same words and order as `formatTime` in i18n.tsx ("୦୭:୧୫ ପୂର୍ବାହ୍ନ"), so one moment is never written in two ways. */
export function minutesToOdiaTimeStr(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const period = dayPart(h, 'or');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${formatOdiaNum(h12.toString().padStart(2, '0'))}:${formatOdiaNum((m % 60).toString().padStart(2, '0'))} ${period}`;
}

function formatHindiNum(val: string | number): string {
  const hiDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val).replace(/\d/g, (d) => hiDigits[parseInt(d, 10)] ?? d);
}

export function minutesToHindiTimeStr(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const period = dayPart(h, 'hi');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${formatHindiNum(h12.toString().padStart(2, '0'))}:${formatHindiNum((m % 60).toString().padStart(2, '0'))} ${period}`;
}

/** "११:१४ – ११:५७ पूर्वाह्न" (the day-part word once when both ends share it). */
export function formatOdiaTimeWindow(startMinutes: number, endMinutes: number): { or: string; hi: string; en: string } {
  const join = (start: string, end: string): string => {
    const [startClock, startPeriod] = start.split(' ');
    const [, endPeriod] = end.split(' ');
    return startPeriod === endPeriod ? `${startClock} – ${end}` : `${start} – ${end}`;
  };
  return {
    or: join(minutesToOdiaTimeStr(startMinutes), minutesToOdiaTimeStr(endMinutes)),
    hi: join(minutesToHindiTimeStr(startMinutes), minutesToHindiTimeStr(endMinutes)),
    en: `${minutesToTimeStr(startMinutes)} – ${minutesToTimeStr(endMinutes)}`
  };
}


// Fast LRU cache for calculateOdiaCalendarDay (eliminates redundant ephemeris/lagna storms across views)
const ODIA_DAY_CACHE_MAX = 800;
const odiaDayCache = new Map<string, DynamicOdiaDayInfo>();

export function calculateOdiaCalendarDay(
  date: Date,
  latitude: number = 19.8135,
  longitude: number = 85.8312,
  editionId: string = 'kohinoor',
  stateEn?: string
): DynamicOdiaDayInfo {
  const effectiveState =
    stateEn && stateEn.trim()
      ? stateEn.trim()
      : isPanIndiaPanchangId(editionId as OdiaPanjikaEdition['id'])
      ? 'All India'
      : 'Odisha';
  const isOdishaState = effectiveState === 'Odisha';
  const civilParts = getCivilDateParts(date);
  const cacheKey = `${civilParts.year}-${civilParts.month}-${civilParts.day}|${latitude.toFixed(3)}|${longitude.toFixed(3)}|${editionId}|${effectiveState}`;
  const cached = odiaDayCache.get(cacheKey);
  if (cached) return cached;

  const sunTimes = calculateSunTimes(date, latitude, longitude, IST_OFFSET_MINUTES);
  // @ts-ignore
  const _tempTimeParse = (t: string) => { const [hm, p] = t.split(' '); const [h, m] = hm.split(':'); let hs = parseInt(h); if (p === 'PM' && hs !== 12) hs += 12; if (p === 'AM' && hs === 12) hs = 0; return hs * 60 + parseInt(m); };
  const _globalTimeParse = typeof timeStringToMinutes === 'function' ? timeStringToMinutes : _tempTimeParse;
  const sunriseMinutes = _globalTimeParse(sunTimes.sunrise);
  const sunsetMinutes = _globalTimeParse(sunTimes.sunset);

  // In authentic Vedic Jyotisha / Odia Panjika Shastra, the canonical day Panchanga
  // (Udaya Tithi, Udaya Nakshatra, Dina Rashi) is anchored precisely to Suryodaya (Sunrise).
  // At the very second of sunrise, not the rounded clock minute: a Tithi or Nakshatra that changes in that minute was named wrongly.
  const sunriseDate = istInstantFromMinutes(civilParts, sunTimes.sunriseMinutes);

  const panjika = calculatePanjika(sunriseDate, latitude, longitude);
  const planets = calculateSunMoonSidereal(sunriseDate);
  const sunDeg = normalizeDegrees(planets.sun);

  // 1. Determine Nirayana Solar Month & Strictly Consecutive Civil Solar Day (1..29/30/31/32)
  const solarRashiIdx = Math.floor(sunDeg / 30); // 0 = Mesha (Baisakha) ... 11 = Meena (Chaitra)
  // Odia solar date: the civil day of the transit itself is day 1 (Dhanu transit 16 Dec 2026 10:29 -> Pausha 1 = 16 Dec).
  const odiaSolarCalc = computeRegionalSolarDate(civilParts, latitude, longitude, 'odisha_transit_day');
  const odiaSolarMonth = ODIA_SOLAR_MONTHS[odiaSolarCalc.rashiIdx];
  const odiaSolarDay = odiaSolarCalc.solarDay;
  // Solar-day festivals of other states (Kharchi, Rabindra Jayanti…) count from the first sunrise in the sign.
  const sunriseSolarDay = computeRegionalSolarDate(civilParts, latitude, longitude, 'odisha_sunrise').solarDay;

  // Detect Sankranti from the exact transit instant and this state's day rule (Drik sunset rule for
  // Odisha and most states; Sangrand, Vishu, Bengali-month rules elsewhere — see getStateSankrantiRule).
  const sankrantiWindow = getObservedSankrantiWindow(civilParts, latitude, longitude, (rashiIdx) =>
    getStateSankrantiRule(effectiveState, rashiIdx, civilParts.month === 0 ? civilParts.year : undefined)
  );
  const monthDay = (offset = 0): string => {
    const c = addCivilDays(civilParts, offset);
    return `${String(c.month + 1).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;
  };
  /** The day of the government list where there is one, else the app's own rule (governmentDates.ts). */
  const isKeptToday = (id: ListedFestival, byRule: boolean): boolean => {
    const listed = governmentDay(effectiveState, id, civilParts.year);
    return listed ? listed === monthDay() : byRule;
  };
  const sankrantiRashiIdx = sankrantiWindow.today;
  const isSankranti = sankrantiRashiIdx !== null;

  let sankrantiName: { or: string; hi: string; en: string } | undefined;
  let sankrantiPunyakala: string | undefined;

  if (sankrantiRashiIdx !== null) {
    const sankrantiMonth = ODIA_SOLAR_MONTHS[sankrantiRashiIdx];
    const rNameOr = sankrantiMonth.rashiOr;
    const rNameHi = RASHI_OR_MAP[sankrantiRashiIdx]?.hi || sankrantiMonth.nameHi;
    const rNameEn = RASHI_SANSKRIT_EN[sankrantiRashiIdx] || sankrantiMonth.rashiEn;

    let specialOr = `${rNameOr} ସଂକ୍ରାନ୍ତି`;
    let specialHi = `${rNameHi} संक्रांति`;
    let specialEn = `${rNameEn} Sankranti`;

    if (isOdishaState) {
      if (sankrantiRashiIdx === 0) {
        specialOr = 'ମହା ବିଷୁବ / ପଣା ସଂକ୍ରାନ୍ତି (ଓଡ଼ିଆ ନବବର୍ଷ)';
        specialHi = 'महाविषुव / पना संक्रांति (ओड़िया नववर्ष)';
        specialEn = 'Maha Vishuba / Pana Sankranti (Odia New Year)';
      } else if (sankrantiRashiIdx === 2) {
        specialOr = 'ମିଥୁନ ସଂକ୍ରାନ୍ତି (ରଜ ସଂକ୍ରାନ୍ତି)';
        specialHi = 'मिथुन संक्रांति (रज संक्रांति)';
        specialEn = 'Mithuna Sankranti (Raja Sankranti)';
      } else if (sankrantiRashiIdx === 3) {
        specialOr = 'କର୍କଟ ସଂକ୍ରାନ୍ତି (ଦକ୍ଷିଣାୟନ ଆରମ୍ଭ)';
        specialHi = 'कर्क संक्रांति (दक्षिणायन प्रारंभ)';
        specialEn = 'Karka Sankranti (Dakshinayana)';
      } else if (sankrantiRashiIdx === 5) {
        specialOr = 'କନ୍ୟା ସଂକ୍ରାନ୍ତି (ବିଶ୍ୱକର୍ମା ପୂଜା)';
        specialHi = 'कन्या संक्रांति (विश्वकर्मा पूजा)';
        specialEn = 'Kanya Sankranti (Vishwakarma Puja)';
      } else if (sankrantiRashiIdx === 6) {
        specialOr = 'ତୁଳା ସଂକ୍ରାନ୍ତି (ଗର୍ଭଣା ସଂକ୍ରାନ୍ତି)';
        specialHi = 'तुला संक्रांति (गर्भणा संक्रांति)';
        specialEn = 'Tula Sankranti (Garbhana Sankranti)';
      } else if (sankrantiRashiIdx === 8) {
        specialOr = 'ଧନୁ ସଂକ୍ରାନ୍ତି (ଧନୁ ମୁଆଁ ଭୋଗ ଆରମ୍ଭ)';
        specialHi = 'धनु संक्रांति';
        specialEn = 'Dhanu Sankranti';
      } else if (sankrantiRashiIdx === 9) {
        specialOr = 'ମକର ସଂକ୍ରାନ୍ତି (ଉତ୍ତରାୟଣ ଆରମ୍ଭ)';
        specialHi = 'मकर संक्रांति (उत्तरायण प्रारंभ)';
        specialEn = 'Makara Sankranti (Uttarayana)';
      }
    } else if (sankrantiRashiIdx === 3) {
      specialOr = 'କର୍କଟ ସଂକ୍ରାନ୍ତି (ଦକ୍ଷିଣାୟନ ଆରମ୍ଭ)';
      specialHi = 'कर्क संक्रांति (दक्षिणायन प्रारंभ)';
      specialEn = 'Karka Sankranti (Dakshinayana)';
    }

    sankrantiName = { or: specialOr, hi: specialHi, en: specialEn };
    // Exact transit minute relative to today's midnight (IST); negative when it fell the night before.
    const transitInstant = sankrantiWindow.todayInstant ?? sunriseDate;
    const transitMinutes = Math.round(
      (transitInstant.getTime() - istInstantFromMinutes(civilParts, 0).getTime()) / 60000
    );
    let punyaStart = Math.max(sunriseMinutes, transitMinutes - 384); // 16 ghatikas = 384 min
    let punyaEnd = Math.min(sunsetMinutes, transitMinutes + 384);
    if (punyaEnd <= punyaStart) {
      // Transit in the previous night: Punyakala is the first 5 ghatikas (120 min) after sunrise.
      punyaStart = sunriseMinutes;
      punyaEnd = Math.min(sunsetMinutes, sunriseMinutes + 120);
    }
    const punyaStartStr = minutesToOdiaTimeStr(punyaStart);
    const punyaEndStr = minutesToOdiaTimeStr(punyaEnd);
    sankrantiPunyakala = `${punyaStartStr} ରୁ ${punyaEndStr} ପର୍ଯ୍ୟନ୍ତ (ପୁଣ୍ୟକାଳ ସ୍ନାନ-ଦାନ)`;
  }

  // 2. Lunar Month Name Calculation (Purnimanta & Amanta with exact Adhika Masa detection 1900-2150+)
  const tithiNumber = panjika.tithi.number;
  const isShukla = panjika.tithi.paksha === 'Shukla';

  // Previous sunrise's tithi — used to detect kshaya (skipped) tithis.
  const prevCivilParts = addCivilDays(civilParts, -1);
  const prevSunTimes = calculateSunTimes(civilDate(prevCivilParts.year, prevCivilParts.month, prevCivilParts.day), latitude, longitude, IST_OFFSET_MINUTES);
  const prevSunriseDate = istInstantFromMinutes(prevCivilParts, prevSunTimes.sunriseMinutes);
  const prevPanajika = calculatePanjika(prevSunriseDate, latitude, longitude);
  const prevTithiNumber = prevPanajika.tithi.number;
  const prevIsShukla = prevPanajika.tithi.paksha === 'Shukla';
  const isPurnima = tithiNumber === 15;
  const isAmavasya = tithiNumber === 30;
  const isPradosha = tithiNumber === 13 || tithiNumber === 28;

  let nextSunriseTithiCache: number | null = null;
  const getNextSunriseTithiNumber = (): number => {
    if (nextSunriseTithiCache === null) {
      const nextCivilParts = addCivilDays(civilParts, 1);
      const nextSunTimes = calculateSunTimes(
        civilDate(nextCivilParts.year, nextCivilParts.month, nextCivilParts.day),
        latitude,
        longitude,
        IST_OFFSET_MINUTES
      );
      const nextSunriseDate = istInstantFromMinutes(nextCivilParts, nextSunTimes.sunriseMinutes);
      nextSunriseTithiCache = calculatePanjika(nextSunriseDate, latitude, longitude).tithi.number;
    }
    return nextSunriseTithiCache;
  };
  // A Kshaya tithi (2..15, 17..30) begins after today's sunrise and ends before the next one, so it is
  // present at no sunrise at all. Its vrata / festival is kept on the day it begins (Puri: Kartika Purnima
  // 2024-11-15, Putrada Ekadashi 2025-12-30). Kshaya Pratipada (1 / 16) has its own rules below.
  const isKshayaTithiToday = (targetTithi: number): boolean =>
    targetTithi !== 1 &&
    targetTithi !== 16 &&
    tithiNumber === targetTithi - 1 &&
    getNextSunriseTithiNumber() === (targetTithi === 30 ? 1 : targetTithi + 1);
  // A Vriddhi tithi (at two sunrises) fills the whole first day, so a festival is kept on the FIRST day.
  // Published: Pola 2024-09-02, Ratha Yatra 2024-07-07, Chhath 2025-10-27, Snana Purnima 2026-06-29,
  // Durga Ashtami 2027-10-07. Only the Ekadashi fast (11 / 26) moves to the second day (Padmini 2026-05-27).
  const isUdayaTithiObservanceToday = (targetTithi: number): boolean =>
    tithiNumber === targetTithi &&
    (targetTithi === 11 || targetTithi === 26
      ? getNextSunriseTithiNumber() !== targetTithi
      : prevTithiNumber !== targetTithi);
  const isTithiObservanceToday = (targetTithi: number): boolean =>
    isUdayaTithiObservanceToday(targetTithi) || isKshayaTithiToday(targetTithi);

  // Ekadashi fast day: exactly one day per paksha (Vriddhi -> second day, Kshaya -> the day it begins).
  const isEkadashi = isTithiObservanceToday(11) || isTithiObservanceToday(26);

  const isPurnimaObservance = isTithiObservanceToday(15);
  const isAmavasyaObservance = isTithiObservanceToday(30);

  // Exact bracketing Amavasyas (prevAma <= sunriseMs < nextAma) determine Nirayana solar rashis
  // at both month boundaries. When both Amavasyas occur in the same Nirayana Rashi (zero Sankranti),
  // the lunation is astronomically an Adhika (Purushottama / Mala) Masa!
  const sunriseMs = sunriseDate.getTime();
  let lunationK = Math.round((sunriseMs - REF_NEW_MOON_MS) / SYNODIC_MONTH_MS);
  while (getExactAmavasya(lunationK).ms > sunriseMs) lunationK--;
  while (getExactAmavasya(lunationK + 1).ms <= sunriseMs) lunationK++;
  const prevAma = getExactAmavasya(lunationK);
  const nextAma = getExactAmavasya(lunationK + 1);

  const isAdhikaMasa = prevAma.rashiIdx === nextAma.rashiIdx;
  const previousMonthWasAdhika = getExactAmavasya(lunationK - 1).rashiIdx === prevAma.rashiIdx;
  const lunarMonthIdx = isShukla ? prevAma.rashiIdx : nextAma.rashiIdx;
  const lunarMonthObj = ODIA_SOLAR_MONTHS[lunarMonthIdx];
  const isAmantaEdition = editionId === 'amanta_west_south';
  const displayLunarMonthIdx = isAmantaEdition ? prevAma.rashiIdx : lunarMonthIdx;
  const displayLunarMonthObj = ODIA_SOLAR_MONTHS[displayLunarMonthIdx];
  const adhikaPrefixOr = isAdhikaMasa ? 'ଅଧିକ ' : '';
  const adhikaPrefixHi = isAdhikaMasa ? 'अधिक ' : '';
  const adhikaPrefixEn = isAdhikaMasa ? 'Adhika ' : '';
  const displayMonthEn = isOdishaState
    ? displayLunarMonthObj.nameEn
    : PAN_INDIA_LUNAR_MONTHS_EN[displayLunarMonthIdx] || displayLunarMonthObj.nameEn;
  const purnimantaMonthEn = isOdishaState
    ? lunarMonthObj.nameEn
    : PAN_INDIA_LUNAR_MONTHS_EN[lunarMonthIdx] || lunarMonthObj.nameEn;
  const lunarMonthName = isAmantaEdition
    ? {
        or: `${adhikaPrefixOr}${displayLunarMonthObj.nameOr} ଚାନ୍ଦ୍ରମାସ (ଅମାନ୍ତ)`,
        hi: `${adhikaPrefixHi}${displayLunarMonthObj.nameHi} चंद्र मास (अमांत)`,
        en: `${adhikaPrefixEn}${displayMonthEn} Lunar Month (Amanta)`
      }
    : {
        or: `${adhikaPrefixOr}${lunarMonthObj.nameOr} ଚାନ୍ଦ୍ରମାସ`,
        hi: `${adhikaPrefixHi}${lunarMonthObj.nameHi} चंद्र मास`,
        en: `${adhikaPrefixEn}${purnimantaMonthEn} Lunar Month`
      };

  // 3. Named Ekadashi Lookup (distinguishes Adhika Masa Padmini/Parama vs 24 Nija Ekadashis)
  let ekadashiName: { or: string; hi: string; en: string } | undefined;
  if (isEkadashi) {
    if (isAdhikaMasa) {
      ekadashiName = isShukla
        ? { or: 'ପଦ୍ମିନୀ ଏକାଦଶୀ (ଅଧିକ ମାସ)', hi: 'पद्मिनी एकादशी (अधिक मास)', en: 'Padmini Ekadashi (Adhika Masa)' }
        : { or: 'ପରମା ଏକାଦଶୀ (ଅଧିକ ମାସ)', hi: 'परमा एकादशी (अधिक मास)', en: 'Parama Ekadashi (Adhika Masa)' };
    } else {
      const key = `${lunarMonthObj.id}_${isShukla ? 'shukla' : 'krishna'}`;
      ekadashiName =
        (isOdishaState ? ODISHA_EKADASHI_OVERRIDES[key] : undefined) ||
        EKADASHI_NAMES[key] || {
          or: `${isShukla ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ'} ଏକାଦଶୀ ବ୍ରତ`,
          hi: `${isShukla ? 'शुक्ल' : 'कृष्ण'} एकादशी व्रत`,
          en: `${isShukla ? 'Shukla' : 'Krishna'} Ekadashi Vrata`
        };
    }
  }

  // Authentic Vedic Kala Vyapti Calculations (କାଳ ବ୍ୟାପ୍ତି ନିର୍ଣ୍ଣୟ)
  const localYear = civilParts.year;
  const localMonth = civilParts.month;
  const localDay = civilParts.day;

  const getDateAtMinute = (minutes: number) => istInstantFromTotalMinutes(civilParts, minutes);

  const dayLength = sunsetMinutes - sunriseMinutes;
  const purvahnaMinute = sunriseMinutes + dayLength / 4;          // Forenoon (~09:00 - 10:30)
  const madhyahnaMinute = sunriseMinutes + dayLength / 2;         // Solar Noon (~11:45 - 12:15)
  const madhyahnaEndMinute = sunriseMinutes + (3 * dayLength) / 5; // End of Vedic Madhyahna (~13:15 - 14:15)
  const aparahnaMinute = sunriseMinutes + (3 * dayLength) / 4;    // Afternoon (~14:00 - 15:30)
  const pradoshaMinute = sunsetMinutes + 36;                      // Dusk / Evening (~18:00 - 18:45)
  const nishithaMinute = sunsetMinutes + (1440 - dayLength) / 2;  // Midnight (~23:30 - 00:30)

  // The same moment of the day (noon, dusk, midnight…) on another day, from that day's own sunrise and sunset. With
  // today's times a border case came on two days (Ganesh Chaturthi 2023, Kolkata) or on none (Holi 2013, Patna).
  const otherDays = new Map<string, { rise: number; set: number }>();
  const onDay = (day: number | typeof civilParts, minute: number): Date => {
    if (day === 0) return istInstantFromTotalMinutes(civilParts, minute);
    const c = typeof day === 'number' ? addCivilDays(civilParts, day) : day;
    const key = `${c.year}-${c.month}-${c.day}`;
    let sun = otherDays.get(key);
    if (!sun) {
      const s = calculateSunTimes(civilDate(c.year, c.month, c.day), latitude, longitude, IST_OFFSET_MINUTES);
      sun = { rise: _globalTimeParse(s.sunrise), set: _globalTimeParse(s.sunset) };
      otherDays.set(key, sun);
    }
    const length = sun.set - sun.rise;
    if (minute === nishithaMinute) return istInstantFromTotalMinutes(c, sun.set + (1440 - length) / 2);
    if (minute > sunsetMinutes) return istInstantFromTotalMinutes(c, sun.set + minute - sunsetMinutes);
    if (minute < sunriseMinutes) return istInstantFromTotalMinutes(c, sun.rise + minute - sunriseMinutes);
    return istInstantFromTotalMinutes(c, sun.rise + ((minute - sunriseMinutes) * length) / dayLength);
  };

  const getTithiInfoAt = (targetDate: Date) => {
    const p = calculateSunMoonSidereal(targetDate);
    const diff = normalizeDegrees(p.moon - p.sun);
    const tNum = Math.floor(diff / 12) + 1;
    const isSh = tNum <= 15;
    return {
      tithiNumber: tNum,
      isShukla: isSh,
      diff
    };
  };

  const tithiPurvahna = getTithiInfoAt(getDateAtMinute(purvahnaMinute));
  const tithiMadhyahna = getTithiInfoAt(getDateAtMinute(madhyahnaMinute));
  const tithiMadhyahnaEnd = getTithiInfoAt(getDateAtMinute(madhyahnaEndMinute));
  const tithiAparahna = getTithiInfoAt(getDateAtMinute(aparahnaMinute));
  const tithiPradosha = getTithiInfoAt(getDateAtMinute(pradoshaMinute));
  const tithiNishitha = getTithiInfoAt(getDateAtMinute(nishithaMinute));

  const hasMadhyahnaSpanAt = (civil: typeof civilParts, targetTithi: number, requireShukla: boolean): boolean => {
    const tMid = getTithiInfoAt(onDay(civil, madhyahnaMinute));
    const tEnd = getTithiInfoAt(onDay(civil, madhyahnaEndMinute));
    return (
      (tMid.isShukla === requireShukla && tMid.tithiNumber === targetTithi) ||
      (tEnd.isShukla === requireShukla && tEnd.tithiNumber === targetTithi)
    );
  };

  // The rites after the Ratha Yatra are counted from its day, not from a Tithi: Hera Panchami is the 5th day, Bahuda
  // the 9th, Suna Besha the day after it (never before Ekadashi), Niladri Bije two days later. By Tithi, Hera Panchami
  // 2026 came two days early (temple schedule: 20 July) and Bahuda 2024 a day late. Published: Ratha 2019-07-04
  // (Bahuda 12, Suna 13, Niladri 15), 2022-07-01 (9, 10, 12), 2023-06-20 (28, 29, 1 Jul), 2024-07-07 (15, 17, 19),
  // 2025-06-27 (5, 6, 8 Jul), 2026-07-16 (24, 25, 27).
  const rathaYatraRites = (): 'hera' | 'bahuda' | 'suna' | 'niladri' | null => {
    if (!isShukla && tithiNumber > 17) return null;
    const cache = new Map<number, number>();
    const tithiOn = (o: number): number => {
      if (o === 0) return tithiNumber;
      if (!cache.has(o)) {
        const c = addCivilDays(civilParts, o);
        const sun = calculateSunTimes(civilDate(c.year, c.month, c.day), latitude, longitude, IST_OFFSET_MINUTES);
        cache.set(o, getTithiInfoAt(istInstantFromMinutes(c, sun.sunriseMinutes)).tithiNumber);
      }
      return cache.get(o)!;
    };
    const isRatha = (o: number) => (tithiOn(o) === 2 && tithiOn(o - 1) !== 2) || (tithiOn(o) === 3 && tithiOn(o - 1) === 1);
    if (isRatha(-4)) return 'hera';
    if (isRatha(-8)) return 'bahuda';
    for (const [back, rite] of [[0, 'suna'], [2, 'niladri']] as const) {
      const onNinth = isRatha(-9 - back) && tithiOn(-back) >= 11;
      const onTenth = isRatha(-10 - back) && tithiOn(-1 - back) < 11;
      if (onNinth || onTenth) return rite;
    }
    return null;
  };

  // 4. Dynamic State-Aware Festival Engine (Astronomy-Based — Odisha vs All-India 35 States/UTs)
  let festivals: DynamicOdiaDayInfo['festivals'] = [];
  let isApr1BankClosing = false;
  let jagannathBesha: DynamicOdiaDayInfo['jagannathBesha'];
  const monthId = odiaSolarMonth.id;
  const lunarMonthId = ODIA_SOLAR_MONTHS[lunarMonthIdx].id;
  const weekday = getCivilWeekday(civilParts); // 0=Sun, 4=Thu

  // Eve festivals (Bhogi, Uruka, Charak, Goru Bihu) fall the day before this state keeps the Sankranti.
  const isTomorrowMakaraSankranti = sankrantiWindow.tomorrow === 9;
  const isTomorrowMeshaSankranti = sankrantiWindow.tomorrow === 0;

  const isYesterdayPurvahnaPanchami = (() => {
    if (lunarMonthId !== 'magha' || isAdhikaMasa) return false;
    const prevDayPurvahna = getTithiInfoAt(onDay(-1, purvahnaMinute));
    return prevDayPurvahna.isShukla && prevDayPurvahna.tithiNumber === 5;
  })();

  const isMahaShivaratriToday = (() => {
    if (lunarMonthId !== 'phalguna' || isAdhikaMasa) return false;
    const prevDayNishitha = getTithiInfoAt(onDay(-1, nishithaMinute));
    const wasYesterdayNishithaChaturdashi = !prevDayNishitha.isShukla && prevDayNishitha.tithiNumber === 29;
    const isTodayNishithaChaturdashi = !tithiNishitha.isShukla && tithiNishitha.tithiNumber === 29;
    if (isTodayNishithaChaturdashi && !wasYesterdayNishithaChaturdashi) return true;
    if (!isShukla && tithiNumber === 29 && !wasYesterdayNishithaChaturdashi) {
      const nextDayNishitha = getTithiInfoAt(onDay(1, nishithaMinute));
      const isTomorrowNishithaChaturdashi = !nextDayNishitha.isShukla && nextDayNishitha.tithiNumber === 29;
      return !isTomorrowNishithaChaturdashi;
    }
    return false;
  })();

  // Bada Osha / Vaikuntha Chaturdashi: a night vigil, kept on the day whose midnight falls in Kartika
  // Shukla Chaturdashi (published: Bada Osha 2020-11-28 and 2021-11-17, Vaikuntha Chaturdashi 2023-11-25)
  const isVaikunthaChaturdashiToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa) return false;
    const nishithaHas14 = (offsetDays: number): boolean => {
      const t = getTithiInfoAt(onDay(offsetDays, nishithaMinute));
      return t.isShukla && t.tithiNumber === 14;
    };
    if (nishithaHas14(-1)) return false;
    if (nishithaHas14(0)) return true;
    return isShukla && tithiNumber === 14 && !nishithaHas14(1);
  })();

  // Shukla Pratipada with Kshaya-Pratipada detection (e.g. Chaitra Shukla 1 on 2026-03-19)
  const isShuklaPratipadaToday =
    (isShukla && isTithiObservanceToday(1)) ||
    (!isShukla &&
      tithiNumber === 30 &&
      ((tithiMadhyahna.isShukla && tithiMadhyahna.tithiNumber === 1) ||
        (tithiPradosha.isShukla && tithiPradosha.tithiNumber === 1)) &&
      getNextSunriseTithiNumber() === 2);

  // Many festivals belong to a time of the day, not to the sunrise. The day kept is the one whose window [from, to]
  // has the Tithi; when two days have it, the first, the second or the one with more of it; when none, the sunrise day.
  const tithiShare = (o: number, target: number, from: number, to: number): number => {
    let hits = 0;
    for (let i = 0; i <= 12; i += 1) {
      if (getTithiInfoAt(onDay(o, from + ((to - from) * i) / 12)).tithiNumber === target) hits += 1;
    }
    return hits;
  };
  const isWindowTithiToday = (target: number, from: number, to: number, both: 'first' | 'second' | 'more'): boolean => {
    const away = (((tithiNumber - target + 15) % 30) + 30) % 30 - 15;
    if (Math.abs(away) > 2) return false;
    const [before, today, after] = [-1, 0, 1].map((o) => tithiShare(o, target, from, to));
    if (today > 0) {
      if (both === 'first') return before === 0;
      if (both === 'second') return after === 0;
      return today > before && today >= after;
    }
    return before === 0 && after === 0 && isUdayaTithiObservanceToday(target);
  };
  const madhyahnaStartMinute = sunriseMinutes + (2 * dayLength) / 5;

  // Sri Rama Navami: Chaitra Shukla Navami in the Madhyahna, the day with more of it (17 April 2024: on the 16th
  // Navami began a quarter of an hour before the Madhyahna ended).
  const isRamaNavamiToday = isKeptToday(
    'rama_navami',
    lunarMonthId === 'chaitra' && !isAdhikaMasa && isWindowTithiToday(9, madhyahnaStartMinute, madhyahnaEndMinute, 'more')
  );

  // Shri Krishna Janmashtami, two traditions (which state keeps which: governmentDates.ts).
  // Midnight Ashtami (23): the later of two such nights (30 Aug 2021), with the sunrise day where no midnight has it
  // (Mumbai, Ahmedabad 4 Sep 2026). Sunrise Ashtami, as the Government of India list: one day for all of India, by the
  // sunrise of New Delhi; the first of two sunrises, and the midnight day where no sunrise has it.
  const janmashtami = (() => {
    const none = { midnight: false, sunrise: false, midnightYesterday: false, other: null as string | null };
    if (lunarMonthId !== 'bhadraba' || isAdhikaMasa || tithiNumber < 21 || tithiNumber > 25) return none;
    const night = (o: number) => getTithiInfoAt(onDay(o, nishithaMinute)).tithiNumber === 23;
    const local = (o: number) => getTithiInfoAt(onDay(o, sunriseMinutes)).tithiNumber === 23;
    const delhi = (o: number) => {
      const c = addCivilDays(civilParts, o);
      const sun = calculateSunTimes(civilDate(c.year, c.month, c.day), 28.6139, 77.209, IST_OFFSET_MINUTES);
      return getTithiInfoAt(istInstantFromMinutes(c, sun.sunriseMinutes)).tithiNumber === 23;
    };
    const midnight = (o: number) =>
      night(o) ? !night(o + 1) : local(o) && !night(o - 1) && !night(o + 1) && !local(o + 1);
    const sunrise = (o: number) =>
      delhi(o) ? !delhi(o - 1) : night(o) && !delhi(o - 1) && !delhi(o + 1) && !night(o + 1);
    const today = { midnight: midnight(0), sunrise: sunrise(0), midnightYesterday: midnight(-1) };
    if (today.midnight === today.sunrise) return { ...today, other: null };
    const theOther = today.midnight ? sunrise : midnight;
    const at = [-1, 1].find(theOther);
    return { ...today, other: at === undefined ? null : monthDay(at) };
  })();
  const keepsMidnightJanmashtami = MIDNIGHT_JANMASHTAMI_STATES.includes(effectiveState);
  const isJanmashtamiToday = isKeptToday(
    'janmashtami',
    keepsMidnightJanmashtami ? janmashtami.midnight : janmashtami.sunrise
  );
  // Nandotsava of the Srimandir: the day after Janmashtami (Saturday 16 August 2025, after Friday the 15th).
  const listedJanmashtami = governmentDay('Odisha', 'janmashtami', civilParts.year);
  const isNandotsavaToday = listedJanmashtami ? listedJanmashtami === monthDay(-1) : janmashtami.midnightYesterday;

  // Ganesh Chaturthi: Bhadraba Shukla Chaturthi in the Madhyahna, the day with more of it (19 Sep 2023, Odisha list;
  // 27 Aug 2025 in Mumbai, where the first day had one minute of it). The southern lists keep the first of the two
  // (18 Sep 2023 in Tamil Nadu and Karnataka).
  const keepsFirstFourth = ['Tamil Nadu', 'Puducherry', 'Karnataka', 'Kerala', 'Andhra Pradesh', 'Telangana'].includes(effectiveState);
  const isGaneshChaturthiToday =
    lunarMonthId === 'bhadraba' &&
    !isAdhikaMasa &&
    isWindowTithiToday(4, madhyahnaStartMinute, madhyahnaEndMinute, keepsFirstFourth ? 'first' : 'more');

  // Days checked with the Drik Panchang lists of New Delhi 2023–2027:
  // Narasimha Jayanti, Chaturdashi at sunset (21 May 2024, 11 May 2025, 18 May 2027);
  // Sita Navami, Navami in the Madhyahna (16 May 2024, 5 May 2025); Vat Savitri Amavasya and Vat Purnima, in the
  // afternoon (26 May and 10 June 2025); Ahoi Ashtami, at nightfall (13 Oct 2025, 1 Nov 2026, 22 Oct 2027);
  // Kalabhairav Jayanti, two hours after sunset (22 Nov 2024, 12 Nov 2025, 20 Nov 2027).
  const windowFestivals = {
    narasimha: lunarMonthId === 'baisakha' && isWindowTithiToday(14, sunsetMinutes - 1, sunsetMinutes, 'second'),
    sita: lunarMonthId === 'baisakha' && isWindowTithiToday(9, madhyahnaStartMinute, madhyahnaEndMinute, 'more'),
    vatSavitri: lunarMonthId === 'jyestha' && isWindowTithiToday(30, madhyahnaEndMinute, sunriseMinutes + (4 * dayLength) / 5, 'first'),
    vatPurnima: lunarMonthId === 'jyestha' && isWindowTithiToday(15, madhyahnaEndMinute, sunriseMinutes + (4 * dayLength) / 5, 'first'),
    ahoi: lunarMonthId === 'kartika' && isWindowTithiToday(23, pradoshaMinute, pradoshaMinute + 1, 'first'),
    kalabhairav: lunarMonthId === 'margasira' && isWindowTithiToday(23, sunsetMinutes + 119, sunsetMinutes + 120, 'first'),
  };

  // Vijaya Dashami (Dussehra, non-Bengal India): Aparahna-Vyapini Aswina Shukla Dashami (10).
  // Aparahna = 4th of the 5 equal parts of the day (sunrise + 3/5 .. 4/5 of Dinamana).
  // Rule (Dharmasindhu / Nirnayasindhu): the first day whose Aparahna touches Dashami; if Dashami
  // touches no Aparahna at all, fall back to the Udaya (sunrise) Dashami day.
  // e.g. 2026: Dashami 20 Oct 12:50 -> 21 Oct 14:11 IST, Delhi Aparahna 20 Oct 13:14-15:30 -> 20 Oct.
  // Mysuru (Karnataka) variant: when Dashami touches the Aparahna of BOTH days, the later day is kept
  // (2024-10-12 single day; 2026: Jamboo Savari on 21 Oct).
  // Maha Navami (Ayudha Puja) outside the Durga Puja states uses the Aparahna-vyapini Navami too
  // (Drik Delhi / Tamil Nadu: 2024-10-11, 2025-10-01, 2026-10-19).
  const aparahnaStartMinute = sunriseMinutes + (3 * dayLength) / 5;
  const aparahnaEndMinute = sunriseMinutes + (4 * dayLength) / 5;
  const hasAparahnaShuklaTithiAt = (civil: typeof civilParts, target: number): boolean => {
    const a = getTithiInfoAt(onDay(civil, aparahnaStartMinute));
    const b = getTithiInfoAt(onDay(civil, aparahnaEndMinute));
    return (a.isShukla && a.tithiNumber === target) || (b.isShukla && b.tithiNumber === target);
  };
  const isAswinaAparahnaTithiDay = (target: number, preferLaterWhenBoth: boolean): boolean => {
    if (lunarMonthId !== 'aswina' || isAdhikaMasa) return false;
    const prevSpan = hasAparahnaShuklaTithiAt(addCivilDays(civilParts, -1), target);
    if (hasAparahnaShuklaTithiAt(civilParts, target)) {
      if (prevSpan) return preferLaterWhenBoth;
      return preferLaterWhenBoth ? !hasAparahnaShuklaTithiAt(addCivilDays(civilParts, 1), target) : true;
    }
    if (prevSpan) return false;
    // The tithi touched no Aparahna: keep the Udaya day (incl. a Kshaya tithi between two sunrises)
    return (
      (isShukla && tithiNumber === target) ||
      (isShukla && tithiNumber === target - 1 && getNextSunriseTithiNumber() === target + 1)
    );
  };
  const isVijayaDashamiAparahnaToday = isAswinaAparahnaTithiDay(10, false);
  const isVijayaDashamiMysuruToday = isAswinaAparahnaTithiDay(10, true);
  const isMahaNavamiAparahnaToday = isAswinaAparahnaTithiDay(9, false);

  // Maha Shashthi (Kalparambha / Bodhan / Bilba Barana): the Udaya (sunrise) Aswina Shukla Shashthi (6).
  // A Vriddhi Shashthi present at two sunrises is kept on the FIRST day; a Kshaya Shashthi
  // (skipped between two sunrises) is kept on the day it begins.
  // Checked against Bengal Durga Puja dates: 2024-10-09, 2025-09-28, 2026-10-16
  // (2026: Shashthi 16 Oct 03:25 -> 17 Oct 05:54 IST touches both sunrises -> 16 Oct).
  const isMahaShashthiUdayaToday = (() => {
    if (lunarMonthId !== 'aswina' || isAdhikaMasa) return false;
    if (isShukla && tithiNumber === 6) return !(prevIsShukla && prevTithiNumber === 6);
    return isShukla && tithiNumber === 5 && getNextSunriseTithiNumber() === 7;
  })();

  // Prathamastami (Odisha): Madhyahna-Vyapini Margasira Krishna Ashtami (23) deduplicated
  const isPrathamastamiToday = (() => {
    if (lunarMonthId !== 'margasira' || isAdhikaMasa) return false;
    const todaySpan =
      (!tithiMadhyahna.isShukla && tithiMadhyahna.tithiNumber === 23) ||
      (!tithiMadhyahnaEnd.isShukla && tithiMadhyahnaEnd.tithiNumber === 23);
    const prevSpan = hasMadhyahnaSpanAt(addCivilDays(civilParts, -1), 23, false);
    if (todaySpan && !prevSpan) return true;
    if (!isShukla && tithiNumber === 23 && !prevSpan) {
      return !hasMadhyahnaSpanAt(addCivilDays(civilParts, 1), 23, false) && getNextSunriseTithiNumber() !== 23;
    }
    return false;
  })();

  // Deepavali & Dhanteras: Pradosha-Vyapini Amavasya (30) & Trayodashi (28) per Dharma Shastra
  const isDeepavaliToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa) return false;
    const has30 = (o: number, minute: number) =>
      getTithiInfoAt(onDay(o, minute)).tithiNumber === 30;
    if (has30(0, pradoshaMinute)) return !has30(-1, pradoshaMinute);
    if (has30(-1, pradoshaMinute) || has30(1, pradoshaMinute)) return false;
    // Amavasya that starts later in the evening (Guwahati, 24 Oct 2022) still counts for that evening
    const lateEvening = sunsetMinutes + 120;
    if (has30(0, lateEvening)) return true;
    return isAmavasya && !has30(-1, lateEvening) && getNextSunriseTithiNumber() !== 30;
  })();

  const isDhanterasToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa) return false;
    const prevPr = getTithiInfoAt(onDay(-1, pradoshaMinute));
    const wasPrevPr28 = !prevPr.isShukla && prevPr.tithiNumber === 28;
    const isTodayPr28 = !tithiPradosha.isShukla && tithiPradosha.tithiNumber === 28;
    if (isTodayPr28 && !wasPrevPr28) return true;
    if (!isShukla && tithiNumber === 28 && !wasPrevPr28) {
      const nextPr = getTithiInfoAt(onDay(1, pradoshaMinute));
      const isNextPr28 = !nextPr.isShukla && nextPr.tithiNumber === 28;
      return !isNextPr28 && getNextSunriseTithiNumber() !== 28;
    }
    return false;
  })();

  // Naraka Chaturdashi: Krishna Chaturdashi at dawn, when the oil bath is taken. It is also Deepavali in Tamil
  // Nadu and Kerala. Published: 2021-11-04, 2022-10-24, 2023-11-12, 2024-10-31, 2025-10-20, 2026-11-08, 2027-10-28.
  const isNarakaDawnToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa || isShukla || tithiNumber < 28) return false;
    const dawn = (o: number) =>
      getTithiInfoAt(onDay(o, sunriseMinutes - 60)).tithiNumber === 29;
    if (dawn(0)) return !dawn(-1);
    // A Chaturdashi that is over before dawn is kept on the morning it ends (Drik: 26 Oct 2030, with Lakshmi Puja)
    const endsToday = tithiNumber === 29 || (tithiNumber === 30 && prevTithiNumber === 28);
    return endsToday && !dawn(-1) && !dawn(1);
  })();

  // Kali Puja: Amavasya at midnight (West Bengal 28 Oct 2027, while Deepavali of the evening is on the 29th).
  const isKaliPujaToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa || isShukla || tithiNumber < 29) return false;
    const night = (o: number) =>
      getTithiInfoAt(onDay(o, nishithaMinute)).tithiNumber === 30;
    if (night(0)) return !night(-1);
    return isDeepavaliToday && !night(-1) && !night(1);
  })();

  // Mahalaya / Sarva Pitru Amavasya: Amavasya in the afternoon (Aparahna), the hour of Shraddha.
  // Published: 2020-09-17, 2021-10-06, 2022-09-25, 2023-10-14, 2024-10-02, 2025-09-21, 2026-10-10, 2027-09-29.
  const isMahalayaToday = isKeptToday('mahalaya', (() => {
    if (lunarMonthId !== 'aswina' || isAdhikaMasa || isShukla || tithiNumber < 29) return false;
    const has30 = (o: number) => {
      const c = addCivilDays(civilParts, o);
      return [aparahnaStartMinute, aparahnaEndMinute].some(
        (m) => getTithiInfoAt(onDay(c, m)).tithiNumber === 30
      );
    };
    if (has30(0)) return !has30(-1);
    return tithiNumber === 30 && !has30(-1) && !has30(1);
  })());

  // Aswina Purnima is a festival of the night. Sharad Purnima / Kojagara: Purnima at midnight
  // (2024-10-16, 2025-10-06, 2026-10-25, 2027-10-14). Lakshmi Puja of Bengal and Kumar Purnima of Odisha:
  // Purnima at dusk, the later day of two, else the midnight day (West Bengal list: 2026-10-25, 2027-10-15).
  const aswinaPurnimaNight = (() => {
    const no = { kojagara: false, dusk: false };
    if (lunarMonthId !== 'aswina' || isAdhikaMasa || !isShukla || tithiNumber < 14) return no;
    const at15 = (o: number, minute: number) =>
      getTithiInfoAt(onDay(o, minute)).tithiNumber === 15;
    const midnight = (o: number) => at15(o, nishithaMinute);
    const dusk = (o: number) => at15(o, pradoshaMinute);
    const kojagara = midnight(0) ? !midnight(-1) : tithiNumber === 15 && !midnight(-1) && !midnight(1);
    if (dusk(0)) return { kojagara, dusk: !dusk(1) };
    return { kojagara, dusk: kojagara && !dusk(-1) && !dusk(1) };
  })();

  // Mahavir Jayanti: Chaitra Shukla Trayodashi at sunrise; when it is there at two sunrises, the second
  // (4 April 2023, 19 April 2027 in all the lists). The lists name one day for all of India, so the sunrise is
  // New Delhi's: on 19 April 2027 the tithi ends between the sunrise of Delhi and that of Mumbai.
  const isMahavirJayantiToday = (() => {
    if (lunarMonthId !== 'chaitra' || isAdhikaMasa || tithiNumber < 12 || tithiNumber > 14) return false;
    const atDelhi = (o: number) => {
      const c = addCivilDays(civilParts, o);
      const sun = calculateSunTimes(civilDate(c.year, c.month, c.day), 28.6139, 77.209, IST_OFFSET_MINUTES);
      return getTithiInfoAt(istInstantFromTotalMinutes(c, sun.sunriseMinutes)).tithiNumber;
    };
    const next = atDelhi(1);
    if (atDelhi(0) === 13) return next !== 13;
    return atDelhi(0) === 12 && next === 14;
  })();

  // The first evening with Purnima, else the sunrise day.
  const isPurnimaDuskToday = (() => {
    if (tithiNumber < 14 || tithiNumber > 16) return false;
    const dusk = (o: number) =>
      getTithiInfoAt(onDay(o, pradoshaMinute)).tithiNumber === 15;
    if (dusk(0)) return !dusk(-1);
    return tithiNumber === 15 && !dusk(-1) && !dusk(1);
  })();

  // Jitiya / Jivitputrika Vrata: Pradosha-Vyapini Ashwin Krishna Ashtami (23) per Dharma Shastra
  const isJitiyaToday = (() => {
    if (lunarMonthId !== 'aswina' || isAdhikaMasa) return false;
    const prevPr = getTithiInfoAt(onDay(-1, pradoshaMinute));
    const wasPrevPr23 = !prevPr.isShukla && prevPr.tithiNumber === 23;
    const isTodayPr23 = !tithiPradosha.isShukla && tithiPradosha.tithiNumber === 23;
    if (isTodayPr23 && !wasPrevPr23) return true;
    if (!isShukla && tithiNumber === 23 && !wasPrevPr23) {
      const nextPr = getTithiInfoAt(onDay(1, pradoshaMinute));
      const isNextPr23 = !nextPr.isShukla && nextPr.tithiNumber === 23;
      return !isNextPr23 && getNextSunriseTithiNumber() !== 23;
    }
    return false;
  })();

  // Karwa Chauth: Kartika Krishna Chaturthi at moonrise (the first such day), else at sunrise.
  // Published: 2024-10-20, 2025-10-10, 2026-10-29, 2027-10-18.
  const isKarwaChauthToday = (() => {
    if (lunarMonthId !== 'kartika' || isAdhikaMasa || isShukla || (tithiNumber !== 18 && tithiNumber !== 19)) return false;
    const has19AtMoonrise = (offset: number): boolean => {
      const c = addCivilDays(civilParts, offset);
      const p = calculatePanjika(civilDate(c.year, c.month, c.day), latitude, longitude);
      if (p.noMoonrise || !p.moonrise) return false;
      const min = _globalTimeParse(p.moonrise) + (p.moonriseNextDay ? 1440 : 0);
      return getTithiInfoAt(istInstantFromTotalMinutes(c, min)).tithiNumber === 19;
    };
    if (has19AtMoonrise(0)) return !has19AtMoonrise(-1);
    return tithiNumber === 19 && !has19AtMoonrise(-1) && !has19AtMoonrise(1);
  })();

  // Akshaya Tritiya outside the sunrise states: the first half of the day (Purvahna). When Tritiya is there on two
  // days, the second if it lasts three Muhurtas (144 minutes) after that sunrise, else the first.
  // Published: 2022-05-03, 2023-04-22, 2024-05-10, 2025-04-30, 2026-04-19, 2027-05-09.
  const isAkshayaTritiyaMiddayToday = (() => {
    if (lunarMonthId !== 'baisakha' || isAdhikaMasa || !isShukla || tithiNumber < 2 || tithiNumber > 3) return false;
    const at = (o: number, minute: number) => getTithiInfoAt(onDay(o, minute)).tithiNumber === 3;
    const lasts = (o: number) =>
      at(o, sunriseMinutes) && getTithiInfoAt(new Date(onDay(o, sunriseMinutes).getTime() + 144 * 60000)).tithiNumber === 3;
    if (lasts(0)) return !lasts(-1);
    const begins = (o: number) => at(o, madhyahnaMinute) && !lasts(o + 1);
    if (begins(0)) return true;
    return tithiNumber === 3 && !lasts(-1) && !begins(-1) && !lasts(1);
  })();

  // Cheti Chand: the evening of Chaitra Shukla Dwitiya, else the sunrise day (2023-03-23, 2025-03-30, 2026-03-20).
  const isChetiChandToday = isKeptToday('cheti_chand', (() => {
    if (lunarMonthId !== 'chaitra' || isAdhikaMasa || tithiNumber > 3) return false;
    const evening = (o: number) =>
      getTithiInfoAt(onDay(o, pradoshaMinute)).tithiNumber === 2;
    if (evening(0)) return !evening(-1);
    return tithiNumber === 2 && !evening(-1) && !evening(1);
  })());

  // Holika Dahan: the first evening (Pradosh) with Phalguna Purnima. When Purnima begins late in the day
  // and is still there in the last fifth of the next day, the next evening is taken (the first night is
  // Bhadra). Colours are played on the day after. Checked with the published Holi days 2012-2026.
  // Some states always keep the first evening (Maharashtra and Rajasthan colours: 2023-03-07, 2026-03-03).
  const holiDayOf = (mode: 'general' | 'first_evening'): 'dahan' | 'colours' | null => {
    const month = (lunarMonthId === 'phalguna' && isShukla) || (lunarMonthId === 'chaitra' && !isShukla);
    if (!month || isAdhikaMasa || tithiNumber < 14 || tithiNumber > 17) return null;
    const at15 = (offset: number, minute: number) =>
      getTithiInfoAt(onDay(offset, minute)).tithiNumber === 15;
    const evening = (o: number) => at15(o, pradoshaMinute);
    // (0.76 of the day, not 0.8: in 2027 Purnima ends at 16:14 and Gujarat keeps the same day as Delhi)
    const lastFifth = (o: number) => at15(o, sunriseMinutes + 0.76 * dayLength);
    const first = (o: number) =>
      evening(o) ? !evening(o - 1) : at15(o, sunriseMinutes) && !evening(o - 1);
    const dahan = (o: number) =>
      mode === 'first_evening' ? first(o) : (first(o) && !lastFifth(o + 1)) || (first(o - 1) && lastFifth(o));
    return dahan(0) ? 'dahan' : dahan(-1) ? 'colours' : null;
  };

  // Star festivals of Tamil Nadu and Kerala (Onam, Karthigai Deepam, Thrissur Pooram…)
  const isStarDayToday = (id: StarFestivalId, offset = 0): boolean =>
    isStarFestivalDay(
      id,
      {
        sunTimes: (o) => {
          if (o === 0) return { sunrise: sunriseMinutes, sunset: sunsetMinutes };
          const t = calculateSunTimes(istInstantFromTotalMinutes(addCivilDays(civilParts, o), 720), latitude, longitude, IST_OFFSET_MINUTES);
          return { sunrise: _globalTimeParse(t.sunrise), sunset: _globalTimeParse(t.sunset) };
        },
        at: (o, minute) => {
          const p = calculateSunMoonSidereal(onDay(o, minute));
          return { sun: normalizeDegrees(p.sun), moon: normalizeDegrees(p.moon) };
        },
      },
      offset
    );

  if (!isOdishaState) {
    const stateResult = buildNonOdishaStateFestivals({
      stateEn: effectiveState,
      localYear: civilParts.year,
      localMonth,
      localDay,
      weekday,
      solarRashiIdx,
      odiaSolarMonth: ODIA_SOLAR_MONTHS[solarRashiIdx],
      odiaSolarDay: sunriseSolarDay,
      isSankranti,
      sankrantiRashiIdx,
      sankrantiYesterdayRashiIdx: sankrantiWindow.yesterday,
      sankrantiTwoDaysAgoRashiIdx: sankrantiWindow.twoDaysAgo,
      sankrantiSolarMonth: sankrantiRashiIdx !== null ? ODIA_SOLAR_MONTHS[sankrantiRashiIdx] : undefined,
      isTomorrowMakaraSankranti,
      isTomorrowMeshaSankranti,
      isKeptToday,
      lunarMonthId,
      isAdhikaMasa,
      tithiNumber,
      isShukla,
      isPurnimaObservance,
      isAmavasya,
      nextSunriseTithiNumber: getNextSunriseTithiNumber(),
      isTithiObservanceToday,
      tithiPurvahna,
      tithiMadhyahna,
      tithiNishitha,
      isYesterdayPurvahnaPanchami,
      isMahaShivaratriToday,
      isShuklaPratipadaToday,
      isRamaNavamiToday,
      windowFestivals,
      isJanmashtamiToday,
      isGaneshChaturthiToday,
      isVijayaDashamiAparahnaToday,
      isVijayaDashamiMysuruToday,
      isMahaNavamiAparahnaToday,
      isMahaShashthiUdayaToday,
      isDeepavaliToday,
      isDhanterasToday,
      isJitiyaToday,
      isKarwaChauthToday,
      isNarakaDawnToday,
      isKaliPujaToday,
      isMahalayaToday,
      isKojagaraNightToday: aswinaPurnimaNight.kojagara,
      isAswinaPurnimaDuskToday: aswinaPurnimaNight.dusk,
      isMahavirJayantiToday,
      isPurnimaDuskToday,
      previousMonthWasAdhika,
      malayalamDay:
        effectiveState === 'Kerala' ? computeRegionalSolarDate(civilParts, latitude, longitude, 'kerala_aparahna') : undefined,
      isAkshayaTritiyaMiddayToday,
      isChetiChandToday,
      holiDayOf,
      isStarDayToday,
      sunriseTithiInDays: (n) => {
        if (n === 0) return tithiNumber;
        const c = addCivilDays(civilParts, n);
        const sun = calculateSunTimes(civilDate(c.year, c.month, c.day), latitude, longitude, IST_OFFSET_MINUTES);
        return getTithiInfoAt(istInstantFromMinutes(c, sun.sunriseMinutes)).tithiNumber;
      },
      isAnotherAmavasyaInSolarMonth: (dir) =>
        [28, 29, 30, 31].some((o) => {
          const day = addCivilDays(civilParts, o * dir);
          const p = calculateSunMoonSidereal(onDay(day, sunriseMinutes));
          if (Math.floor(normalizeDegrees(p.sun) / 30) !== solarRashiIdx) return false;
          return getTithiInfoAt(onDay(day, sunriseMinutes)).tithiNumber === 30;
        }),
      rashiNameHi: RASHI_OR_MAP[sankrantiRashiIdx ?? solarRashiIdx]?.hi || odiaSolarMonth.nameHi,
      rashiNameSanskritEn: RASHI_SANSKRIT_EN[sankrantiRashiIdx ?? solarRashiIdx] || odiaSolarMonth.rashiEn,
    });
    festivals = stateResult.festivals;
    if (stateResult.sankrantiName) {
      sankrantiName = stateResult.sankrantiName;
    }
    isApr1BankClosing = stateResult.isApr1BankClosing;
  } else {
  // Sankranti festival (Odisha Tradition — skip Mithuna (2) here because raja_sankranti represents Mithuna Sankranti)
  if (sankrantiRashiIdx !== null && sankrantiName && sankrantiRashiIdx !== 2) {
    let sankrantiFestId = `sankranti_${ODIA_SOLAR_MONTHS[sankrantiRashiIdx].id}`;
    if (sankrantiRashiIdx === 0) {
      sankrantiFestId = 'pana_sankranti';
    } else if (sankrantiRashiIdx === 8) {
      sankrantiFestId = 'dhanu_sankranti';
    } else if (sankrantiRashiIdx === 9) {
      sankrantiFestId = 'makara_sankranti';
    }
    festivals.push({
      id: sankrantiFestId,
      nameOr: sankrantiName.or,
      nameHi: sankrantiName.hi,
      nameEn: sankrantiName.en,
      type: 'sankranti',
      descriptionOr: 'ସୂର୍ଯ୍ୟ ଦେବଙ୍କ ନୂତନ ରାଶି ପ୍ରବେଶ। ସ୍ନାନ, ଦାନ, ପୂଜା ଓ ପୁଣ୍ୟକାଳ ପାଳନ।',
      descriptionHi: 'सूर्य देव का नवीन राशि में प्रवेश। पवित्र स्नान, दान, पूजन एवं पुण्यकाल।',
      descriptionEn: 'Auspicious solar transit of the Sun into a new Nirayana zodiac sign.',
      isGovernmentHoliday: sankrantiRashiIdx === 0 || sankrantiRashiIdx === 9
    });
  }

  // Raja Parba (4-Day Canonical Solar Agrarian Festival of Odisha tied to Mithuna Sankranti in mid-June — always solar!)
  // Pahili Raja is the day before Raja (Mithuna) Sankranti, Shesa Raja the day after, Basumati Snana the day after that.
  if (sankrantiWindow.tomorrow === 2) {
    festivals.push({
      id: 'pahili_raja',
      nameOr: 'ପହିଲି ରଜ (ରଜ ପର୍ବ ଆରମ୍ଭ)',
      nameHi: 'पहिली रज (रज पर्व प्रारंभ)',
      nameEn: 'Pahili Raja (Earth Fertility Festival)',
      type: 'major',
      descriptionOr: 'ଓଡ଼ିଶାର ସର୍ବବୃହତ୍ ଲୋକପର୍ବ, ଦୋଳି ଖେଳ, ପୋଡ଼ପିଠା ଓ ଧରିତ୍ରୀ ମାତାଙ୍କ ସମ୍ମାନ।',
      descriptionHi: 'ओडिशा का प्रमुख लोकपर्व — झूला उत्सव, पोड़पिठा और धरित्री माता का सम्मान।',
      descriptionEn: 'Odishas unique festival celebrating Mother Earth womanhood with swings, Poda Pitha, and joy.',
      isGovernmentHoliday: true
    });
  }
  if (sankrantiRashiIdx === 2) {
    festivals.push({
      id: 'raja_sankranti',
      nameOr: 'ରଜ ସଂକ୍ରାନ୍ତି (ମିଥୁନ ସଂକ୍ରାନ୍ତି)',
      nameHi: 'रज संक्रांति (मिथुन संक्रांति)',
      nameEn: 'Raja Sankranti (Mithuna Sankranti)',
      type: 'major',
      descriptionOr: 'ରଜ ପର୍ବର ଦ୍ୱିତୀୟ ମୁଖ୍ୟ ଦିବସ, ମିଥୁନ ସଂକ୍ରାନ୍ତି ପୁଣ୍ୟକାଳ ସ୍ନାନ-ଦାନ ଓ ପୋଡ଼ପିଠା ଭୋଜନ।',
      descriptionHi: 'रज पर्व का द्वितीय प्रमुख दिवस — मिथुन संक्रांति स्नान-दान एवं पारंपरिक पोड़पिठा।',
      descriptionEn: 'Second and core day of Raja Parba celebrating Mithuna Sankranti.',
      isGovernmentHoliday: true
    });
  }
  if (sankrantiWindow.yesterday === 2) {
    festivals.push({
      id: 'shesa_raja',
      nameOr: 'ଶେଷ ରଜ (ଭୂଇଁ ଦହନ)',
      nameHi: 'शेष रज (भुईं दहन)',
      nameEn: 'Shesa Raja (Bhuin Dahana)',
      type: 'major',
      descriptionOr: 'ରଜ ପର୍ବର ତୃତୀୟ ଦିନ, ଭୂମି ଖନନ ନିଷେଧ ଓ ଧରିତ୍ରୀ ବିଶ୍ରାମ।',
      descriptionHi: 'रज पर्व का तृतीय दिवस — भूमि खनन निषेध एवं धरती माता का विश्राम काल।',
      descriptionEn: 'Third day of Raja Parba, observing rest for Mother Earth.',
      isGovernmentHoliday: true
    });
  }
  if (sankrantiWindow.twoDaysAgo === 2) {
    festivals.push({
      id: 'basumati_snana',
      nameOr: 'ବସୁମତୀ ସ୍ନାନ (ଧରିତ୍ରୀ ମାତାଙ୍କ ଶୁଦ୍ଧ ସ୍ନାନ)',
      nameHi: 'वसुमती स्नान (धरित्री माता का शुद्ध स्नान)',
      nameEn: 'Basumati Snana (Purification of Mother Earth)',
      type: 'major',
      descriptionOr: 'ଚତୁର୍ଥ ଦିନରେ ଧରିତ୍ରୀ ମାତାଙ୍କୁ ହଳଦୀ ଚନ୍ଦନରେ ଶୁଦ୍ଧ ସ୍ନାନ କରାଇ ରଜ ପର୍ବର ମହା ସମାପନ।',
      descriptionHi: 'चतुर्थ दिवस को हल्दी-चंदन से धरित्री माता का पावन स्नान एवं रज पर्व का समापन।',
      descriptionEn: 'Fourth day ritual bathing of the grinding stone representing Mother Earth.'
    });
  }

  if (isAdhikaMasa) {
    if (isPurnimaObservance) {
      festivals.push({
        id: 'adhika_purnima',
        nameOr: 'ଅଧିକ ମାସ ପୂର୍ଣ୍ଣିମା (ପୁରୁଷୋତ୍ତମ ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'अधिक मास पूर्णिमा (पुरुषोत्तम पूर्णिमा)',
        nameEn: 'Adhika Masa Purnima (Purushottama Purnima)',
        type: 'puja',
        descriptionOr: 'ପବିତ୍ର ପୁରୁଷୋତ୍ତମ (ମଳ) ମାସର ପୂର୍ଣ୍ଣିମା — ଦୀପଦାନ, ଗୀତା ପାରାୟଣ ଓ ଶ୍ରୀବିଷ୍ଣୁ ପୂଜନ।',
        descriptionHi: 'पवित्र पुरुषोत्तम (अधिक) मास की पूर्णिमा — दीपदान, गीता पारायण एवं श्रीविष्णु पूजन।',
        descriptionEn: 'Sacred Purushottama (Adhika) Masa full moon dedicated to Lord Vishnu and charity.'
      });
    } else if (isAmavasyaObservance) {
      festivals.push({
        id: 'adhika_amavasya',
        nameOr: 'ଅଧିକ ମାସ ଅମାବାସ୍ୟା (ପୁରୁଷୋତ୍ତମ ଅମାବାସ୍ୟା)',
        nameHi: 'अधिक मास अमावस्या (पुरुषोत्तम अमावस्या)',
        nameEn: 'Adhika Masa Amavasya (Purushottama Amavasya)',
        type: 'puja',
        descriptionOr: 'ପବିତ୍ର ଅଧିକ ମାସର ଅମାବାସ୍ୟା — ନଦୀ ସ୍ନାନ, ପିତୃ ତର୍ପଣ ଓ ଦାନ-ପୁଣ୍ୟ।',
        descriptionHi: 'पवित्र अधिक (पुरुषोत्तम) मास की अमावस्या — नदी स्नान, पितृ तर्पण एवं दान-पुण्य।',
        descriptionEn: 'Final new moon day of the intercalary Purushottama (Adhika) Masa.'
      });
    }
  } else {
  // Baisakha Festivals
  if (lunarMonthId === 'baisakha') {
    if (isShukla && isTithiObservanceToday(3)) {
      festivals.push({
        id: 'akshaya_tritiya',
        nameOr: 'ଅକ୍ଷୟ ତୃତୀୟା (ରଥ ନିର୍ମାଣ ଅନୁକୂଳ ଓ ଚନ୍ଦନ ଯାତ୍ରା)',
        nameHi: 'अक्षय तृतीया (रथ निर्माण अनुकूल एवं चंदन यात्रा)',
        nameEn: 'Akshaya Tritiya (Rath Construction Begins & Chandan Yatra)',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀକ୍ଷେତ୍ରରେ ରଥଯାତ୍ରା ପାଇଁ ୩ ରଥ ନିର୍ମାଣର ଶୁଭାରମ୍ଭ ଏବଂ ୪୨-ଦିନବ୍ୟାପୀ ଚନ୍ଦନ ଯାତ୍ରା ଆରମ୍ଭ।',
        descriptionHi: 'श्रीक्षेत्र पुरी में तीनों रथों के निर्माण का शुभारंभ एवं 42 दिवसीय चंदन यात्रा प्रारंभ।',
        descriptionEn: 'Construction of the three sacred chariots begins in Puri along with the 42-day Chandan Yatra.',
        isGovernmentHoliday: true
      });
    }
    if (isShukla && isTithiObservanceToday(14)) {
      festivals.push({
        id: 'nrusimha_chaturdashi',
        nameOr: 'ନୃସିଂହ ଚତୁର୍ଦ୍ଦଶୀ (ନୃସିଂହ ଜନ୍ମ)',
        nameHi: 'नृसिंह चतुर्दशी (नृसिंह जयंती)',
        nameEn: 'Nrusimha Chaturdashi',
        type: 'puja',
        descriptionOr: 'ଭଗବାନ ଶ୍ରୀ ନୃସିଂହଙ୍କ ଆବିର୍ଭାବ ତିଥି।',
        descriptionHi: 'भगवान श्री नृसिंह का पावन प्राकट्य दिवस।',
        descriptionEn: 'Appearance day of Lord Nrusimha.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'baisakha_purnima',
        nameOr: 'ବୈଶାଖ ପୂର୍ଣ୍ଣିମା (ଚନ୍ଦନ ପୂର୍ଣ୍ଣିମା ଓ ବୁଦ୍ଧ ଜୟନ୍ତୀ)',
        nameHi: 'वैशाख पूर्णिमा / बुद्ध जयंती',
        nameEn: 'Baisakha Purnima / Buddha Jayanti',
        type: 'puja',
        descriptionOr: 'ଚନ୍ଦନ ଯାତ୍ରାର ବିଶେଷ ପୂର୍ଣ୍ଣାହୂତି ଓ ଗୌତମ ବୁଦ୍ଧ ଜୟନ୍ତୀ।',
        descriptionHi: 'बाहर चंदन यात्रा की पावन पूर्णाहुति एवं भगवान गौतम बुद्ध जयंती।',
        descriptionEn: 'Grand completion of outer Chandan Yatra and Buddha Jayanti.',
        isGovernmentHoliday: true
      });
    }
  }

  // Jyestha Festivals (Observed strictly in Nija / Shuddha Jyestha)
  if (lunarMonthId === 'jyestha') {
    if (isAmavasyaObservance) {
      festivals.push({
        id: 'sabitri_amavasya',
        nameOr: 'ସାବିତ୍ରୀ ଅମାବାସ୍ୟା (ମହା ସତୀ ବ୍ରତ)',
        nameHi: 'सावित्री अमावस्या (वट सावित्री व्रत)',
        nameEn: 'Sabitri Amavasya',
        type: 'vrata',
        descriptionOr: 'ଓଡ଼ିଆ ସଧବା ନାରୀମାନଙ୍କ ସ୍ୱାମୀଙ୍କ ଦୀର୍ଘାୟୁ ପାଇଁ ପବିତ୍ର ବ୍ରତ ଓ ଯମରାଜ-ସାବିତ୍ରୀ ପୂଜା।',
        descriptionHi: 'ओडिशा में सौभाग्यवती महिलाओं द्वारा पति की दीर्घायु हेतु पावन सावित्री व्रत एवं पूजन।',
        descriptionEn: 'Sacred fast by married Odia women for the longevity of their husbands.',
        isGovernmentHoliday: true
      });
    }
    if (isShukla && isTithiObservanceToday(6)) {
      festivals.push({
        id: 'sitala_sasthi',
        nameOr: 'ଶୀତଳ ଷଷ୍ଠୀ ଯାତ୍ରା (ଶିବ-ପାର୍ବତୀ ବିବାହ)',
        nameHi: 'शीतल षष्ठी (शिव-पार्वती विवाह)',
        nameEn: 'Sitala Sasthi Jatra',
        type: 'jatra',
        descriptionOr: 'ପଶ୍ଚିମ ଓଡ଼ିଶାର ବିଶିଷ୍ଟ ଲୋକ ଉତ୍ସବ, ଦେବାଧିଦେବ ମହାଦେବ ଓ ମାତା ପାର୍ବତୀଙ୍କ ଲୌକିକ ବିବାହ।',
        descriptionHi: 'पश्चिम ओडिशा (संबलपुर) का भव्य लोक उत्सव — भगवान शिव एवं माता पार्वती का दिव्य विवाह।',
        descriptionEn: 'Divine wedding festival of Lord Shiva and Goddess Parvati, celebrated with grandeur in Sambalpur.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'snana_purnima',
        nameOr: 'ଦେବସ୍ନାନ ପୂର୍ଣ୍ଣିମା (ହାତୀ ବେଶ ଓ ଅଣସର ବିଜେ)',
        nameHi: 'देवस्नान पूर्णिमा (हाथी वेश)',
        nameEn: 'Deva Snana Purnima (Hati Besha)',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀମନ୍ଦିରରେ ଚତୁର୍ଦ୍ଧାମୂର୍ତ୍ତିଙ୍କ ୧୦୮ ସୁବାସିତ ସୁବର୍ଣ୍ଣ କଳସରେ ମହାସ୍ନାନ, ଗଜାନନ ବେଶ ଓ ୧୫ ଦିନର ଅଣସର ବିଜେ।',
        descriptionHi: 'श्रीजगन्नाथ मंदिर में 108 सुवासित स्वर्ण कलशों से महास्नान, गजानन (हाथी) वेश एवं 15 दिवसीय अणसर काल।',
        descriptionEn: 'Grand 108-pot bathing ceremony of Lord Jagannath, Elephant Attire (Hati Besha), and entry into Anasara.',
        isGovernmentHoliday: true
      });
    }
  }

  // Asadha Festivals (RATHA YATRA & ASSOCIATED RITUALS)
  if (lunarMonthId === 'asadha') {
    const rathaRites = rathaYatraRites();
    if (isShuklaPratipadaToday) {
      festivals.push({
        id: 'netrotsava',
        nameOr: 'ନେତ୍ରୋତ୍ସବ ଓ ନବଯୌବନ ଦର୍ଶନ (ଶ୍ରୀମନ୍ଦିର)',
        nameHi: 'नेत्रोत्सव एवं नवयौवन दर्शन (श्रीमंदिर)',
        nameEn: 'Netrotsava & Nabajoubana Darshan',
        type: 'major',
        descriptionOr: 'ଅଣସର ପରେ ମହାପ୍ରଭୁଙ୍କ ନବଯୌବନ ଦର୍ଶନ ଓ ନେତ୍ରୋତ୍ସବ। ଶ୍ରୀମନ୍ଦିର ପ୍ରତିବର୍ଷ ଦିନ ଓ ସମୟ ଠିକ୍ କରେ; ଏହା ଦିନେ ଆଗରୁ ମଧ୍ୟ ହୋଇପାରେ।',
        descriptionHi: 'अणसर के बाद महाप्रभु श्रीजगन्नाथ का नवयौवन दर्शन और नेत्रोत्सव। श्रीमंदिर हर साल दिन और समय तय करता है; यह एक दिन पहले भी हो सकता है।',
        descriptionEn: 'Nabajoubana Darshan and Netrotsava of Lord Jagannath after Anasara. The temple sets the day and hour each year; it can be a day earlier.'
      });
    }
    // Ratha Yatra = Asadha Shukla Dwitiya (tithi 2). When Dwitiya is kshaya
    // (no sunrise falls within it, so no sunrise day has tithi 2 — e.g. 1975),
    // the festival is observed on the first Shukla sunrise after the gap
    // (Tritiya, tithi 3), i.e. previous sunrise was Pratipada (1).
    const isKshayaDwitiya = isShukla && tithiNumber === 3 && prevIsShukla && prevTithiNumber === 1;
    if (isShukla && (isUdayaTithiObservanceToday(2) || isKshayaDwitiya)) {
      festivals.push({
        id: 'ratha_yatra',
        nameOr: 'ବିଶ୍ୱପ୍ରସିଦ୍ଧ ରଥଯାତ୍ରା (ଶ୍ରୀଗୁଣ୍ଡିଚା ଯାତ୍ରା)',
        nameHi: 'विश्वप्रसिद्ध रथ यात्रा (श्रीगुंडिचा यात्रा)',
        nameEn: 'World-Famous Ratha Yatra (Car Festival)',
        type: 'major',
        descriptionOr: 'ନନ୍ଦିଘୋଷ, ତାଳଧ୍ୱଜ ଓ ଦର୍ପଦଳନ ରଥରେ ଚତୁର୍ଦ୍ଧାମୂର୍ତ୍ତିଙ୍କ ବଡ଼ଦାଣ୍ଡରେ ଶ୍ରୀଗୁଣ୍ଡିଚା ମନ୍ଦିର ବିଜେ।',
        descriptionHi: 'नंदीघोष, तालध्वज एवं दर्पदलन रथों पर महाप्रभु श्रीजगन्नाथ, बलभद्र व सुभद्रा की श्रीगुंडिचा यात्रा।',
        descriptionEn: 'Lord Jagannath, Balabhadra, and Subhadra journey on Nandighosha, Taladhwaja, and Darpadalana chariots to Gundicha temple.',
        isGovernmentHoliday: true
      });
    }
    if (rathaRites === 'hera') {
      festivals.push({
        id: 'hera_panchami',
        nameOr: 'ହେରା ପଞ୍ଚମୀ (ମା’ ଲକ୍ଷ୍ମୀଙ୍କ ଗୁଣ୍ଡିଚା ମନ୍ଦିର ବିଜେ)',
        nameHi: 'हेरा पंचमी (माँ लक्ष्मी की गुंडिचा यात्रा)',
        nameEn: 'Hera Panchami',
        type: 'puja',
        descriptionOr: 'ମା’ ମହାଲକ୍ଷ୍ମୀ ମହାପ୍ରଭୁଙ୍କ ଉପରେ ମାନ କରି ନନ୍ଦିଘୋଷ ରଥ ଭାଙ୍ଗିବାର ଅନନ୍ୟ ଲୀଳା।',
        descriptionHi: 'माँ महालक्ष्मी द्वारा श्रीगुंडिचा मंदिर पधारकर नंदीघोष रथ खंडन की अनूठी लीला।',
        descriptionEn: 'Goddess Lakshmi visits Gundicha temple to express loving anger and breaks a piece of Nandighosha chariot.'
      });
    }
    if (rathaRites === 'bahuda') {
      festivals.push({
        id: 'bahuda_yatra',
        nameOr: 'ବାହୁଡ଼ା ଯାତ୍ରା (ଫେରନ୍ତା ରଥ ଓ ମାଉସୀ ମା’ ପୋଡ଼ପିଠା)',
        nameHi: 'बाहुड़ा यात्रा (वापसी रथ)',
        nameEn: 'Bahuda Yatra (Return Car Festival)',
        type: 'major',
        descriptionOr: 'ଗୁଣ୍ଡିଚା ମନ୍ଦିରରୁ ଶ୍ରୀମନ୍ଦିର ବାହୁଡ଼ା ଏବଂ ମାଉସୀ ମା’ ମନ୍ଦିରରେ ପୋଡ଼ପିଠା ଭୋଗ।',
        descriptionHi: 'गुंडिचा मंदिर से श्रीमंदिर वापसी रथ यात्रा एवं मौसी माँ मंदिर में पावन पोड़पिठा भोग।',
        descriptionEn: 'Return journey of the Holy Trinity to Srimandir with sacred Poda Pitha offering at Mausi Maa temple.',
        isGovernmentHoliday: true
      });
    }
    if (rathaRites === 'suna') {
      festivals.push({
        id: 'suna_besha',
        nameOr: 'ମହାର୍ଘ ସୁନା ବେଶ (ରଥ ଉପରେ ରାଜାଧିରାଜ ବେଶ)',
        nameHi: 'सुना वेश (स्वर्ण वेश)',
        nameEn: 'Suna Besha (Golden Attire on Chariots)',
        type: 'major',
        descriptionOr: 'ସିଂହଦ୍ୱାର ସମ୍ମୁଖରେ ରଥ ଉପରେ ସୁନା ଅଳଙ୍କାରରେ ମହାପ୍ରଭୁଙ୍କ ରାଜରାଜେଶ୍ୱର ବେଶ।',
        descriptionHi: 'सिंहद्वार के समक्ष रथों के ऊपर दिव्य स्वर्ण आभूषणों से महाप्रभु का भव्य राजराजेश्वर वेश।',
        descriptionEn: 'Grand Golden Attire of the Holy Trinity on chariots outside Lions Gate with their gold ornaments.',
        isGovernmentHoliday: true
      });
    }
    if (rathaRites === 'niladri') {
      festivals.push({
        id: 'niladri_bije',
        nameOr: 'ନୀଳାଦ୍ରି ବିଜେ (ରସଗୋଲା ଦିବସ)',
        nameHi: 'नीलाद्रि बीजे (रसगुल्ला दिवस)',
        nameEn: 'Niladri Bije (Rasagola Dibasa)',
        type: 'major',
        descriptionOr: 'ରଥରୁ ରତ୍ନସିଂହାସନକୁ ମହାପ୍ରଭୁଙ୍କ ପ୍ରବେଶ। ମା’ ଲକ୍ଷ୍ମୀଙ୍କ ମାନଭଞ୍ଜନ ପାଇଁ ରସଗୋଲା ଭୋଗ।',
        descriptionHi: 'रथों से रत्नसिंहासन पर महाप्रभु का प्रवेश एवं माँ लक्ष्मी को प्रसन्न करने हेतु रसगुल्ला भोग।',
        descriptionEn: 'Return of Lord Jagannath to the Ratnavedi inside Srimandir, placating Goddess Lakshmi with sweet Rasagola.'
      });
    }
  }

  // Sravana Festivals
  if (lunarMonthId === 'sravana') {
    if (isShukla && isTithiObservanceToday(5)) {
      festivals.push({
        id: 'nag_panchami',
        nameOr: 'ନାଗ ପଞ୍ଚମୀ (ନାଗ ଦେବତା ପୂଜା)',
        nameHi: 'नाग पंचमी',
        nameEn: 'Nag Panchami',
        type: 'puja',
        descriptionOr: 'ଶ୍ରାବଣ ଶୁକ୍ଳ ପଞ୍ଚମୀରେ ନାଗ ଦେବତାଙ୍କ ପବିତ୍ର ପୂଜା ଓ କ୍ଷୀର-ଲାଜ ଅର୍ପଣ।',
        descriptionHi: 'श्रावण शुक्ल पंचमी को नाग देवताओं का पावन पूजन एवं दुग्ध-लाजा अर्पण।',
        descriptionEn: 'Sacred Shravana Shukla Panchami reverence and puja dedicated to Naga Devas.'
      });
    }
    if (isShukla && isTithiObservanceToday(10)) {
      festivals.push({
        id: 'jhulana_yatra',
        nameOr: 'ଝୁଲଣ ଯାତ୍ରା ଆରମ୍ଭ (ଶ୍ରୀମନ୍ଦିର ଓ ମଠ-ମନ୍ଦିର)',
        nameHi: 'झूलन यात्रा प्रारंभ (श्रीमंदिर)',
        nameEn: 'Jhulana Yatra Begins (Srimandir Swing Festival)',
        type: 'jatra',
        descriptionOr: 'ଶ୍ରାବଣ ଶୁକ୍ଳ ଦଶମୀରୁ ଶ୍ରୀମନ୍ଦିର ମୁକ୍ତିମଣ୍ଡପ ନିକଟରେ ମଦନମୋହନ, ଶ୍ରୀଦେବୀ ଓ ଭୂଦେବୀଙ୍କ ୭-ଦିନିଆ ଝୁଲଣ ଯାତ୍ରା ଆରମ୍ଭ।',
        descriptionHi: 'श्रावण शुक्ल दशमी से श्रीमंदिर पुरी एवं मठ-मंदिरों में सप्तदिवसीय पावन झूलन यात्रा महोत्सव प्रारंभ।',
        descriptionEn: 'Seven-day sacred swing festival (Jhulana Yatra) of Madanamohana, Sridevi & Bhudevi commencing at Srimandir.'
      });
    }
    if (isAmavasyaObservance) {
      festivals.push({
        id: 'chitalagi_amavasya',
        nameOr: 'ଚିତାଲାଗି ଅମାବାସ୍ୟା (ଚିତଉ ପିଠା)',
        nameHi: 'चितालागि अमावस्या (चितउ पिठा)',
        nameEn: 'Chitalagi Amavasya',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀଜୀଉଙ୍କ ଶ୍ରୀମସ୍ତକରେ ସ୍ୱର୍ଣ୍ଣ ଓ ହୀରା ଖଚିତ ଚିତା ଲାଗି ଏବଂ ଓଡ଼ିଶାର ଘରେ ଘରେ ସୁସ୍ୱାଦୁ ଚିତଉ ପିଠା।',
        descriptionHi: 'महाप्रभु के श्रीमस्तक पर स्वर्ण व रत्नजड़ित चिता धारण एवं ओडिशा के घर-घर में पारंपरिक चितउ पिठा।',
        descriptionEn: 'Golden and Diamond forehead Chitas adorned on Lord Jagannath; Chitau Pitha offered in every home.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'gamha_purnima',
        nameOr: 'ଗହ୍ମା ପୂର୍ଣ୍ଣିମା (ବଳଭଦ୍ର ଜନ୍ମ ଓ ରାକ୍ଷୀ ବନ୍ଧନ)',
        nameHi: 'गम्हा पूर्णिमा (बलभद्र जयंती / रक्षाबंधन)',
        nameEn: 'Gamha Purnima (Balabhadra Janma & Rakhi)',
        type: 'major',
        descriptionOr: 'ବଡ଼ଠାକୁର ଶ୍ରୀ ବଳଭଦ୍ରଙ୍କ ଜନ୍ମୋତ୍ସବ, ଗୋ-ପୂଜନ, ଗହ୍ମା ଡିଆଁ ଓ ରକ୍ଷାବନ୍ଧନ।',
        descriptionHi: 'भगवान श्री बलभद्र का जन्मोत्सव, गो-पूजन, गम्हा उत्सव एवं पावन रक्षाबंधन पर्व।',
        descriptionEn: 'Appearance day of Lord Balabhadra, cattle worship, Gamha Dian jump, and Raksha Bandhan.',
        isGovernmentHoliday: true
      });
    }
  }

  // Bhadraba Festivals
  if (lunarMonthId === 'bhadraba') {
    if (weekday === 0) {
      festivals.push({
        id: 'khudurukuni_osha',
        nameOr: 'ଖୁଦୁରୁକୁଣୀ ଓଷା (ଭାଦ୍ରବ ରବିବାର ମା’ ମଙ୍ଗଳା ବ୍ରତ)',
        nameHi: 'खुदुरुकुणी ओषा (भाद्रपद रविवार माँ मंगला व्रत)',
        nameEn: 'Khudurukuni Osha (Bhadraba Sunday Vrata)',
        type: 'vrata',
        descriptionOr: 'ଭାଦ୍ରବ ମାସ ପ୍ରତି ରବିବାର ଓଡ଼ିଆ କୁମାରୀ କନ୍ୟାମାନଙ୍କ ଦ୍ୱାରା ଭାଇଙ୍କ ମଙ୍ଗଳ ପାଇଁ ମା’ ମଙ୍ଗଳା ଓ ତଅପୋଇ ଓଷା।',
        descriptionHi: 'भाद्रपद मास के प्रत्येक रविवार को ओडिशा की कुमारी कन्याओं द्वारा भाइयों की मंगल कामना हेतु माँ मंगला व्रत।',
        descriptionEn: 'Cherished Odia Sunday vrata in Bhadraba observed by unmarried girls worshipping Maa Mangala for brothers welfare.'
      });
    }
    // Janmashtami: Strictly Nishitha Vyapini Krishna Ashtami (tithi 23)
    if (isJanmashtamiToday) {
      festivals.push({
        id: 'janmashtami',
        nameOr: 'ଶ୍ରୀକୃଷ୍ଣ ଜନ୍ମାଷ୍ଟମୀ',
        nameHi: 'श्रीकृष्ण जन्माष्टमी',
        nameEn: 'Shri Krishna Janmashtami',
        type: 'major',
        descriptionOr: 'ପରମବ୍ରହ୍ମ ଭଗବାନ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଜନ୍ମୋତ୍ସବ, ଅହୋରାତ୍ର ଉପବାସ ଓ ନିଶୀଥ ପୂଜା।',
        descriptionHi: 'भगवान श्रीकृष्ण का पावन जन्मोत्सव, अहोरात्र उपवास एवं निशीथ काल पूजन।',
        descriptionEn: 'Celebration of the divine birth of Lord Krishna with midnight worship and fasting.',
        isGovernmentHoliday: true
      });
    }
    if (isNandotsavaToday) {
      festivals.push({
        id: 'nandotsava',
        nameOr: 'ନନ୍ଦୋତ୍ସବ',
        nameHi: 'नंदोत्सव',
        nameEn: 'Nandotsava',
        type: 'puja',
        descriptionOr: 'ଶ୍ରୀକୃଷ୍ଣ ଜନ୍ମର ପରଦିନ ଗୋକୁଳରେ ନନ୍ଦରାଜାଙ୍କ ଆନନ୍ଦୋତ୍ସବ; ଶ୍ରୀମନ୍ଦିରରେ ମଧ୍ୟ ପାଳିତ।',
        descriptionHi: 'श्रीकृष्ण जन्म के अगले दिन गोकुल में नंदराजा का आनंदोत्सव; पुरी श्रीमंदिर में भी मनाया जाता है।',
        descriptionEn: 'The joy of King Nanda in Gokul on the day after Krishna’s birth, kept in the Srimandir too.'
      });
    }
    if (isAmavasyaObservance) {
      festivals.push({
        id: 'saptapuri_amavasya',
        nameOr: 'ସପ୍ତପୁରୀ ଅମାବାସ୍ୟା (କୌଶିକୀ ଅମାବାସ୍ୟା)',
        nameHi: 'सप्तपुरी अमावस्या (कौशिकी अमावस्या)',
        nameEn: 'Saptapuri Amavasya',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀମନ୍ଦିରରେ ତାଡ଼ଉ କରଣଙ୍କ ଦ୍ୱାରା ସପ୍ତପୁରୀ ତାଡ଼ ଅର୍ପଣ ଓ ପିତୃପୂଜନ।',
        descriptionHi: 'श्रीमंदिर पुरी में महाप्रभु को पावन सप्तपुरी पिठा अर्पण एवं पितृ पूजन।',
        descriptionEn: 'Sacred Saptapuri offerings in Srimandir and ancestral worship.'
      });
    }
    // Ganesh Puja: Strictly Madhyahna Vyapini Bhadraba Shukla Chaturthi (tithi 4)
    if (isGaneshChaturthiToday) {
      festivals.push({
        id: 'ganesh_puja',
        nameOr: 'ଗଣେଶ ପୂଜା (ବିନାୟକ ଚତୁର୍ଥୀ)',
        nameHi: 'गणेश चतुर्थी',
        nameEn: 'Ganesh Chaturthi',
        type: 'puja',
        descriptionOr: 'ବିଘ୍ନରାଜ ଶ୍ରୀ ଗଣେଶଙ୍କ ମହାପୂଜା, ଲଡୁ ଭୋଗ ଓ ବିଦ୍ୟାରମ୍ଭ।',
        descriptionHi: 'विघ्नहर्ता श्री गणेश की महापूजा, मोदक नैवेद्य एवं विद्यारंभ उत्सव।',
        descriptionEn: 'Worship of the remover of obstacles, Lord Ganesha.',
        isGovernmentHoliday: true
      });
    }
    // Nuakhai: Strictly Madhyahna Vyapini Bhadraba Shukla Panchami
    // A Panchami that fills the Madhyahna of two days is kept on the first (2032-09-09)
    // A Panchami that is there at no Madhyahna is kept on its sunrise (2027-09-05, as in the Odisha holiday list)
    const middayPanchami = (o: number) => getTithiInfoAt(onDay(o, madhyahnaMinute)).tithiNumber === 5;
    const isNuakhaiToday = !middayPanchami(-1) && (middayPanchami(0) || (tithiNumber === 5 && !middayPanchami(1)));
    if (isShukla && isNuakhaiToday) {
      festivals.push({
        id: 'nuakhai',
        nameOr: 'ନୂଆଖାଇ (ପଶ୍ଚିମ ଓଡ଼ିଶାର ମହାନ କୃଷି ଗଣପର୍ବ)',
        nameHi: 'नुआखाई (पश्चिम ओडिशा कृषि महापर्व)',
        nameEn: 'Nuakhai (Western Odisha Harvest Festival)',
        type: 'major',
        descriptionOr: 'ମା’ ସମଲେଶ୍ୱରୀଙ୍କ ପାଖରେ ନୂତନ ଶସ୍ୟ ନବାନ୍ନ ଭୋଗ ଏବଂ "ନୂଆଖାଇ ଜୁହାର୍" ଭାତୃଭାବ।',
        descriptionHi: 'माँ समलेश्वरी को नवान्न अर्पण एवं पश्चिम ओडिशा का पावन कृषि महापर्व नुआखाई जुहार।',
        descriptionEn: 'Premier agrarian festival of Western Odisha offering newly harvested paddy to Maa Samaleswari.',
        isGovernmentHoliday: true
      });
    }
    if (isShukla && isTithiObservanceToday(8)) {
      festivals.push({
        id: 'radha_ashtami',
        nameOr: 'ରାଧାଷ୍ଟମୀ (ଶ୍ରୀମତୀ ରାଧାରାଣୀ ଆବିର୍ଭାବ)',
        nameHi: 'राधाष्टमी',
        nameEn: 'Radha Ashtami',
        type: 'puja',
        descriptionOr: 'ଶ୍ରୀବୃନ୍ଦାବନେଶ୍ୱରୀ ଶ୍ରୀରାଧାଙ୍କ ଆବିର୍ଭାବ ଉତ୍ସବ ଓ ବିଶେଷ ପୂଜାର୍ଚ୍ଚନା।',
        descriptionHi: 'श्रीवृंदावनेश्वरी श्रीराधारानी का पावन प्राकट्योत्सव एवं विशेष पूजन।',
        descriptionEn: 'Appearance day of Srimati Radharani with special Vaishnava worship.'
      });
    }
    if (isShukla && isTithiObservanceToday(14)) {
      festivals.push({
        id: 'ananta_vrata',
        nameOr: 'ଅନନ୍ତ ଚତୁର୍ଦ୍ଦଶୀ (୧୪ ଗଣ୍ଠି ଡୋରା ବ୍ରତ)',
        nameHi: 'अनंत चतुर्दशी',
        nameEn: 'Ananta Chaturdashi',
        type: 'vrata',
        descriptionOr: 'ଅନନ୍ତ ପଦ୍ମନାଭଙ୍କ ପୂଜା ଓ ୧୪ ଗଣ୍ଠି ଯୁକ୍ତ ପବିତ୍ର ରକ୍ଷା ସୂତ୍ର ଧାରଣ।',
        descriptionHi: 'भगवान अनंत पद्मनाभ की आराधना एवं 14 गाँठ वाला पावन अनंत रक्षासूत्र धारण।',
        descriptionEn: 'Sacred worship of Lord Ananta Padmanabha wearing 14-knot sacred cord.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'indu_purnima',
        nameOr: 'ଭାଦ୍ରବ ପୂର୍ଣ୍ଣିମା (ଇନ୍ଦୁ ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'भाद्रपद पूर्णिमा (इंदु पूर्णिमा)',
        nameEn: 'Indu Purnima',
        type: 'puja',
        descriptionOr: 'ଭାଦ୍ରବ ମାସର ପବିତ୍ର ପୂର୍ଣ୍ଣିମା ଓ ଭାଗବତ ଜନ୍ମ ପାଳନ।',
        descriptionHi: 'भाद्रपद मास की पावन इंदु पूर्णिमा एवं श्रीमद्भागवत जन्म उत्सव।',
        descriptionEn: 'Sacred Bhadraba Purnima and Bhagavata Janma observance.'
      });
    }
  }

  // Aswina Festivals
  if (lunarMonthId === 'aswina') {
    if (!isShukla && (isTithiObservanceToday(23) || (tithiNumber === 22 && getNextSunriseTithiNumber() === 24))) {
      festivals.push({
        id: 'dutibahana_osha',
        nameOr: 'ଦୁତିବାହନ ଓଷା (ଜିତିଆ ଓଷା)',
        nameHi: 'दुतिबाहन ओषा (जीवित्पुत्रिका व्रत)',
        nameEn: 'Dutibahana Osha (Jitiya)',
        type: 'vrata',
        descriptionOr: 'ଆଶ୍ୱିନ କୃଷ୍ଣ ଅଷ୍ଟମୀରେ ସନ୍ତାନଙ୍କ ଦୀର୍ଘାୟୁ ଓ ରକ୍ଷା ପାଇଁ ଓଡ଼ିଆ ମା’ମାନଙ୍କ ନିର୍ଜଳା ଦୁତିବାହନ ଓଷା।',
        descriptionHi: 'आश्विन कृष्ण अष्टमी को संतान की दीर्घायु व रक्षा हेतु ओडिशा में माताओं का पावन दुतिबाहन (जितिया) व्रत।',
        descriptionEn: 'Traditional Odia maternal fast observed on Aswina Krishna Ashtami praying for childrens longevity.'
      });
    }
    if (isShuklaPratipadaToday) {
      festivals.push({
        id: 'sharadiya_navratri',
        nameOr: 'ଶାରଦୀୟ ନବରାତ୍ରୀ ଆରମ୍ଭ (କଳସ ସ୍ଥାପନା)',
        nameHi: 'शारदीय नवरात्रि घटस्थापना',
        nameEn: 'Sharadiya Navratri Begins (Ghatasthapana)',
        type: 'puja',
        descriptionOr: 'ଆଶ୍ୱିନ ଶୁକ୍ଳ ପ୍ରତିପଦାରେ ଶାରଦୀୟ ନବରାତ୍ରୀ କଳସ ସ୍ଥାପନା ଓ ମା’ ଶୈଳପୁତ୍ରୀ ଆରାଧନା।',
        descriptionHi: 'आश्विन शुक्ल प्रतिपदा को शारदीय नवरात्रि कलश स्थापना एवं माँ शैलपुत्री की आराधना।',
        descriptionEn: 'First day of Sharadiya Navratri with sacred Kalasha Ghatasthapana.'
      });
    }
    if (isMahalayaToday) {
      festivals.push({
        id: 'mahalaya',
        nameOr: 'ମହାଳୟା ଅମାବାସ୍ୟା (ପିତୃ ତର୍ପଣ)',
        nameHi: 'महालया अमावस्या (पितृ तर्पण)',
        nameEn: 'Mahalaya Amavasya (Ancestral Pitru Tarpan)',
        type: 'major',
        descriptionOr: 'ପିତୃପୁରୁଷଙ୍କ ଉଦ୍ଦେଶ୍ୟରେ ଶେଷ ତର୍ପଣ ଓ ଦୁର୍ଗାପୂଜା ନବରାତ୍ରୀର ଆବାହନ।',
        descriptionHi: 'पितृपक्ष समापन सर्वपितृ तर्पण एवं शारदीय दुर्गापूजा महा-आवाहन।',
        descriptionEn: 'Sacred day for ancestral Tarpan offerings and invocation of Goddess Durga.',
        isGovernmentHoliday: true
      });
    }
    // Maha Sasthi / Bilba Barana (Aswina Shukla 6 — official start of Durga Puja); Vriddhi -> first day
    if (isMahaShashthiUdayaToday) {
      festivals.push({
        id: 'maha_sasthi',
        nameOr: 'ମହାଷଷ୍ଠୀ (ବିଲ୍ବ ବାରଣ / ବୋଧନ)',
        nameHi: 'महाषष्ठी (बिल्व वारण / बोधन)',
        nameEn: 'Maha Sasthi (Bilba Barana / Bodhana)',
        type: 'major',
        descriptionOr: 'ଦୁର୍ଗାପୂଜା ଆରମ୍ଭ। ବେଲ ଗଛ ତଳେ ବୋଧନ, ଆମନ୍ତ୍ରଣ ଓ ଅଧିବାସ। ଷଷ୍ଠୀ ସନ୍ଧ୍ୟାରେ ପ୍ରତିମା ଉନ୍ମୋଚନ।',
        descriptionHi: 'दुर्गापूजा प्रारंभ — बेल वृक्ष के नीचे बोधन, आमंत्रण व अधिवास तथा संध्या में प्रतिमा अनावरण।',
        descriptionEn: 'Durga Puja begins with Bilba Barana (invoking Goddess under Bel tree) and Bodhana.',
        isGovernmentHoliday: false
      });
    }
    if (isKeptToday('maha_saptami', isShukla && isTithiObservanceToday(7))) {
      festivals.push({
        id: 'maha_saptami',
        nameOr: 'ମହାସପ୍ତମୀ (ନବପତ୍ରିକା ପ୍ରବେଶ ଓ ଚକ୍ଷୁଦାନ)',
        nameHi: 'महासप्तमी (नवपत्रिका प्रवेश)',
        nameEn: 'Maha Saptami (Navapatrika Prabesha)',
        type: 'major',
        descriptionOr: 'ମା’ ଦୁର୍ଗାଙ୍କ ମହାସପ୍ତମୀ ପୂଜା, ନବପତ୍ରିକା କଦଳୀ ଗଛ ସ୍ନାନ ଓ ପ୍ରବେଶ, ଏବଂ ଚକ୍ଷୁଦାନ ବିଧି।',
        descriptionHi: 'माँ दुर्गा की महासप्तमी पूजा, नवपत्रिका स्नान एवं पावन चक्षुदान अनुष्ठान।',
        descriptionEn: 'Sacred seventh day of Durga Puja with Navapatrika entry and initiation rituals.',
        isGovernmentHoliday: true
      });
    }
    if (isKeptToday('durga_ashtami', isShukla && isTithiObservanceToday(8))) {
      festivals.push({
        id: 'durga_ashtami',
        nameOr: 'ମହାଷ୍ଟମୀ ଦୁର୍ଗାପୂଜା (ସନ୍ଧି ପୂଜା)',
        nameHi: 'महाष्टमी दुर्गा पूजा',
        nameEn: 'Durga Ashtami (Maha Ashtami & Sandhi Puja)',
        type: 'major',
        descriptionOr: 'ଜଗତଜନନୀ ମା’ ଦୁର୍ଗାଙ୍କ ମହାଷ୍ଟମୀ ବିହିତ ପୂଜା ଓ ଅର୍ଦ୍ଧରାତ୍ରି ସନ୍ଧି ପୂଜା।',
        descriptionHi: 'जगतजननी माँ दुर्गा की महाष्टमी पूजा, पुष्पांजलि एवं पावन संधि पूजा।',
        descriptionEn: 'Peak day of Durga Puja with sacred Sandhi Puja rituals.',
        isGovernmentHoliday: true
      });
    }
    if (isKeptToday('maha_navami', isShukla && isTithiObservanceToday(9))) {
      festivals.push({
        id: 'maha_navami',
        nameOr: 'ମହାନବମୀ (ଅପରାଜିତା ପୂଜା ଓ ବଳିଦାନ ବିଧି)',
        nameHi: 'महानवमी (अपराजिता पूजा)',
        nameEn: 'Maha Navami (Ayudha & Aparajita Puja)',
        type: 'major',
        descriptionOr: 'ମହିଷାସୁରମର୍ଦ୍ଦିନୀ ମା’ଙ୍କ ମହାନବମୀ ବିହିତ ପୂଜା, ଆୟୁଧ ପୂଜା ଓ ସିଦ୍ଧିଦାତ୍ରୀ ଆରାଧନା।',
        descriptionHi: 'महिषासुरमर्दिनी माँ दुर्गा की महानवमी आराधना, आयुध पूजा एवं अपराजिता पूजन।',
        descriptionEn: 'Sacred ninth day of Durga Puja with Aparajita Puja and weapon consecration.',
        isGovernmentHoliday: true
      });
    }
    if (isKeptToday('vijaya_dashami', isShukla && isTithiObservanceToday(10))) {
      festivals.push({
        id: 'vijaya_dashami',
        nameOr: 'ବିଜୟା ଦଶମୀ / ଦସହରା (ରାବଣ ପୋଡ଼ି)',
        nameHi: 'विजयादशमी / दशहरा',
        nameEn: 'Vijaya Dashami (Dussehra)',
        type: 'major',
        descriptionOr: 'ଅସତ୍ୟ ଉପରେ ସତ୍ୟର ବିଜୟ। ଅପରାଜିତା ପୂଜା, ଆୟୁଧ ପୂଜା ଓ ଶ୍ରୀମନ୍ଦିରରେ ରାଜବେଶ।',
        descriptionHi: 'असत्य पर सत्य की विजय — अपराजिता पूजन, रावण दहन एवं पुरी श्रीमंदिर में महाप्रभु का राजवेश।',
        descriptionEn: 'Triumph of righteousness over evil, weapons worship, and Ravana Podi.',
        isGovernmentHoliday: true
      });
    }
    if (aswinaPurnimaNight.dusk) {
      festivals.push({
        id: 'kumar_purnima',
        nameOr: 'କୁମାର ପୂର୍ଣ୍ଣିମା (କୁଆଁର ପୁନେଇଁ ଓ ଚାନ୍ଦ ଚକଟା)',
        nameHi: 'कुमार पूर्णिमा (शरद पूर्णिमा)',
        nameEn: 'Kumar Purnima (Sharad Purnima)',
        type: 'major',
        descriptionOr: 'ଓଡ଼ିଆ କୁମାରୀ କନ୍ୟାମାନଙ୍କ ଚାନ୍ଦ ପୂଜା, ଖଇ-ଚାନ୍ଦ ଚକଟା ଭୋଗ ଓ କାର୍ତ୍ତିକ ବ୍ରତ ପ୍ରାରମ୍ଭ।',
        descriptionHi: 'ओडिशा की कुमारी कन्याओं द्वारा चंद्र पूजन, चाँद चकटा नैवेद्य एवं कार्तिक व्रत प्रारंभ।',
        descriptionEn: 'Charming moonlight festival where Odia maidens worship the full moon with sweet Chanda Chakata.',
        isGovernmentHoliday: true
      });
    }
  }

  // Kartika Festivals (Pan-India + Odisha)
  if (lunarMonthId === 'kartika') {
    if (isKarwaChauthToday) {
      festivals.push({
        id: 'karwa_chauth',
        nameOr: 'କରୱା ଚୌଥ୍ ବ୍ରତ',
        nameHi: 'करवा चौथ व्रत',
        nameEn: 'Karwa Chauth',
        type: 'vrata',
        descriptionOr: 'କାର୍ତ୍ତିକ କୃଷ୍ଣ ଚତୁର୍ଥୀରେ ଦାମ୍ପତ୍ୟ ସୌଭାଗ୍ୟ ଓ ଦୀର୍ଘାୟୁ କାମନା ପାଇଁ ପବିତ୍ର ଚନ୍ଦ୍ର-ଅର୍ଘ୍ୟ ବ୍ରତ।',
        descriptionHi: 'कार्तिक कृष्ण चतुर्थी को अखंड सौभाग्य एवं दीर्घायु हेतु निर्जला चंद्र-अर्घ्य व्रत।',
        descriptionEn: 'Sacred Kartika Krishna Chaturthi fast for marital harmony, concluded with moonrise arghya.'
      });
    }
    if (isDhanterasToday) {
      festivals.push({
        id: 'dhanteras',
        nameOr: 'ଧନ୍ତେରସ୍ (ଧନତ୍ରୟୋଦଶୀ)',
        nameHi: 'धनतेरस (धनत्रयोदशी)',
        nameEn: 'Dhanteras (Dhanatrayodashi)',
        type: 'major',
        descriptionOr: 'ଧନ୍ୱନ୍ତରୀ ଜୟନ୍ତୀ, ମା’ ଲକ୍ଷ୍ମୀ ଓ କୁବେର ପୂଜନ ତଥା ଦୀପାବଳି ମହୋତ୍ସବ ପ୍ରାରମ୍ଭ।',
        descriptionHi: 'भगवान धन्वंतरि जयंती, माँ लक्ष्मी व कुबेर पूजन तथा दीपावली पंचपर्व का शुभारंभ।',
        descriptionEn: 'Festival of health & prosperity worshipping Lord Dhanvantari, Kubera, and Maa Lakshmi.'
      });
    }
    if (isNarakaDawnToday) {
      festivals.push({
        id: 'naraka_chaturdashi',
        nameOr: 'ନରକ ଚତୁର୍ଦ୍ଦଶୀ (ଛୋଟ ଦୀପାବଳି)',
        nameHi: 'नरक चतुर्दशी (छोटी दिवाली)',
        nameEn: 'Naraka Chaturdashi (Chhoti Diwali)',
        type: 'puja',
        descriptionOr: 'ପ୍ରଭାତ ଅଭ୍ୟଙ୍ଗ ସ୍ନାନ, ଯମ ଦୀପଦାନ ଓ ଛୋଟ ଦୀପାବଳି ପୂଜା।',
        descriptionHi: 'प्रातः अभ्यंग स्नान, यम दीपदान एवं छोटी दीपावली का पावन पूजन।',
        descriptionEn: 'Sacred Abhyanga Snan, Yama Deepadan, and Chhoti Diwali observance.'
      });
    }
    if (isKaliPujaToday && !isDeepavaliToday) {
      festivals.push({
        id: 'kali_puja',
        nameOr: 'କାଳୀ ପୂଜା',
        nameHi: 'काली पूजा',
        nameEn: 'Kali Puja',
        type: 'major',
        descriptionOr: 'ଅମାବାସ୍ୟାର ମଧ୍ୟରାତ୍ରିରେ ମା’ କାଳୀଙ୍କ ପୂଜା।',
        descriptionHi: 'अमावस्या की मध्यरात्रि में माँ काली की पूजा।',
        descriptionEn: 'Worship of Maa Kali at the midnight of Amavasya.',
        isGovernmentHoliday: false
      });
    }
    if (isDeepavaliToday) {
      festivals.push({
        id: 'deepavali',
        nameOr: isKaliPujaToday ? 'ଦୀପାବଳି ଓ କାଳୀ ପୂଜା (କଉଁରିଆ କାଠି ଜଳାଇ ବଡ଼ବଡ଼ୁଆ ଡାକ)' : 'ଦୀପାବଳି (କଉଁରିଆ କାଠି ଜଳାଇ ବଡ଼ବଡ଼ୁଆ ଡାକ)',
        nameHi: isKaliPujaToday ? 'दीपावली एवं काली पूजा (बड़बडुआ डाक)' : 'दीपावली (बड़बडुआ डाक)',
        nameEn: isKaliPujaToday ? 'Deepavali & Kali Puja (Badabadua Daka)' : 'Deepavali (Badabadua Daka)',
        type: 'major',
        descriptionOr: 'ପିତୃଲୋକଙ୍କୁ ଆଲୋକ ଦେଖାଇବା ପାଇଁ "ବଡ଼ବଡ଼ୁଆ ହୋ, ଅନ୍ଧାରରେ ଆସ ଆଲୁଅରେ ଯାଅ" ଡାକ ଓ ଆଲୋକର ମହୋତ୍ସବ।',
        descriptionHi: 'प्रकाश महापर्व दीपावली, माँ काली पूजन एवं ओडिशा की पावन पितृ-वंदना बड़बडुआ डाक परंपरा।',
        descriptionEn: 'Festival of Lights, Maa Kali worship, and lighting jute stems to guide departed ancestors.',
        isGovernmentHoliday: true
      });
    }
    if (isShuklaPratipadaToday) {
      festivals.push({
        id: 'govardhan_puja',
        nameOr: 'ଗୋବର୍ଦ୍ଧନ ପୂଜା ଓ ଅନ୍ନକୂଟ',
        nameHi: 'गोवर्धन पूजा एवं अन्नकूट',
        nameEn: 'Govardhan Puja & Annakuta',
        type: 'puja',
        descriptionOr: 'ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଗିରି ଗୋବର୍ଦ୍ଧନ ପୂଜା, ଗୋ-ସମ୍ବର୍ଦ୍ଧନା ଓ ମନ୍ଦିରରେ ଅନ୍ନକୂଟ ମହୋତ୍ସବ।',
        descriptionHi: 'भगवान श्रीकृष्ण की गिरि गोवर्धन पूजा, गो-पूजन एवं मंदिरों में भव्य अन्नकूट महोत्सव।',
        descriptionEn: 'Govardhan Puja, cow veneration, and sacred Annakuta mountain offerings to Sri Krishna.'
      });
    }
    if (isShukla && isTithiObservanceToday(2)) {
      festivals.push({
        id: 'bhai_dooj',
        nameOr: 'ଭାତୃ ଦ୍ୱିତୀୟା (ଯମ ଦ୍ୱିତୀୟା)',
        nameHi: 'भाई दूज (यम द्वितीया)',
        nameEn: 'Bhai Dooj (Yama Dwitiya)',
        type: 'major',
        descriptionOr: 'ଭାଇ-ଭଉଣୀଙ୍କ ସ୍ନେହ ବନ୍ଧନ ଓ ଭାଇଙ୍କ ଦୀର୍ଘାୟୁ କାମନାର ପବିତ୍ର ପର୍ବ।',
        descriptionHi: 'भाई-बहन के पावन स्नेह एवं दीर्घायु की कामना का तिलक पर्व भाई दूज।',
        descriptionEn: 'Sacred festival celebrating the bond between brothers and sisters.'
      });
    }
    if (isShukla && isTithiObservanceToday(6)) {
      festivals.push({
        id: 'chhath_puja',
        nameOr: 'ଛଟ୍ ପୂଜା (ସୂର୍ଯ୍ୟ ଷଷ୍ଠୀ)',
        nameHi: 'छठ पूजा (सूर्य षष्ठी)',
        nameEn: 'Chhath Puja (Surya Shashthi)',
        type: 'major',
        descriptionOr: 'ଅସ୍ତଗାମୀ ଓ ଉଦୟଗାମୀ ଭଗବାନ ସୂର୍ଯ୍ୟଦେବ ଏବଂ ଛଠୀ ମାତାଙ୍କୁ ପବିତ୍ର ଅର୍ଘ୍ୟ ଅର୍ପଣ।',
        descriptionHi: 'अस्ताचलगामी एवं उदीयमान सूर्य देव तथा छठी मैया को पावन अर्घ्य अर्पण।',
        descriptionEn: 'Grand Pan-India Vedic worship offering Arghya to Lord Surya and Chhathi Maiya.'
      });
    }
    if (isShukla && isTithiObservanceToday(9)) {
      festivals.push({
        id: 'anla_nabami',
        nameOr: 'ଅଁଳା ନବମୀ (ଶ୍ରୀରାଧା ପାଦଦର୍ଶନ)',
        nameHi: 'आँवला नवमी (साक्षीगोपाल राधा पाद दर्शन)',
        nameEn: 'Anla Nabami (Akshaya Navami)',
        type: 'puja',
        descriptionOr: 'ସାକ୍ଷୀଗୋପାଳ ମନ୍ଦିରରେ ମା’ ରାଧାରାଣୀଙ୍କ ଚରଣ ଦର୍ଶନ ଓ ଅଁଳା ବୃକ୍ଷ ମୂଳେ ପୂଜା-ପ୍ରସାଦ।',
        descriptionHi: 'साक्षीगोपाल मंदिर में श्रीराधारानी के चरण दर्शन एवं आँवला वृक्ष के नीचे पावन पूजन।',
        descriptionEn: 'Sacred Akshaya Navami worship under the Amla tree and Radha Pada Darshan at Sakhigopal.'
      });
    }
    if (isShukla && isTithiObservanceToday(11)) {
      festivals.push({
        id: 'devotthana_ekadashi',
        nameOr: 'ଦେବୋତ୍ଥାନ (ବଡ଼) ଏକାଦଶୀ, ପଞ୍ଚୁକ ଆରମ୍ଭ ଓ ତୁଳସୀ ବିବାହ',
        nameHi: 'देवउठनी एकादशी, पंचुक प्रारंभ एवं तुलसी विवाह',
        nameEn: 'Devotthana (Bada) Ekadashi, Panchuka & Tulasi Vivaha',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀବିଷ୍ଣୁଙ୍କ ଚତୁର୍ମାସ୍ୟା ନିଦ୍ରା ଭଙ୍ଗ, ଓଡ଼ିଆ କାର୍ତ୍ତିକ ପଞ୍ଚୁକ ବ୍ରତ ପ୍ରାରମ୍ଭ ଓ ମା’ ତୁଳସୀ ବିବାହ।',
        descriptionHi: 'भगवान विष्णु का योगनिद्रा से जागरण, ओडिशा कार्तिक पंचुक व्रत प्रारंभ एवं तुलसी विवाह।',
        descriptionEn: 'Awakening of Lord Vishnu from Chaturmasya, auspicious Panchuka start, and Tulasi Vivaha.'
      });
    }
    if (isVaikunthaChaturdashiToday) {
      festivals.push({
        id: 'bada_osha',
        nameOr: 'ବଡ଼ ଓଷା (ଧବଳେଶ୍ୱର) ଓ ବୈକୁଣ୍ଠ ଚତୁର୍ଦ୍ଦଶୀ',
        nameHi: 'वैकुंठ चतुर्दशी (धबलेश्वर बड़ा ओषा)',
        nameEn: 'Bada Osha & Vaikuntha Chaturdashi',
        type: 'vrata',
        descriptionOr: 'ଆଠଗଡ଼ ବାବା ଧବଳେଶ୍ୱର ପୀଠରେ ମହା ବଡ଼ଓଷା, ଗଜଭୋଗ ଓ ହରିହର ବୈକୁଣ୍ଠ ଚତୁର୍ଦ୍ଦଶୀ।',
        descriptionHi: 'आठगढ़ बाबा धबलेश्वर पीठ में पावन बड़ा ओषा, गजभोग एवं हरिहर वैकुंठ चतुर्दशी।',
        descriptionEn: 'Sacred Bada Osha at Dhabaleshwar Shrine and Hari-Hara Vaikuntha Chaturdashi vigil.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'kartika_purnima',
        nameOr: 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା, ବୋଇତ ବନ୍ଦାଣ (ଆ-କା-ମା-ବୈ), ଗୁରୁ ନାନକ ଜୟନ୍ତୀ ଓ ବାଲିଯାତ୍ରା',
        nameHi: 'कार्तिक पूर्णिमा, बोइत बंदाण, बालीयात्रा एवं गुरु नानक जयंती',
        nameEn: 'Kartika Purnima, Boita Bandana & Guru Nanak Jayanti',
        type: 'major',
        descriptionOr: 'କଳିଙ୍ଗର ପ୍ରାଚୀନ ସାଧବମାନଙ୍କ ନୌବାଣିଜ୍ୟ ସ୍ମୃତିରେ "ଆ-କା-ମା-ବୈ" ବୋଇତ ଭସା, ବାଲିଯାତ୍ରା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ।',
        descriptionHi: 'प्राचीन कलिंग नौवाणिज्य स्मृति में बोइत बंदाण, कटक बालीयात्रा, सुना वेश एवं गुरु नानक देव जयंती।',
        descriptionEn: 'Kartika Purnima Boita Bandana, historic Baliyatra kickoff, Suna Besha, and Guru Nanak Dev Ji Jayanti.',
        isGovernmentHoliday: true
      });
    }
  }

  // Margasira Festivals
  if (lunarMonthId === 'margasira') {
    const isKshayaKrishnaPratipada = !isShukla && tithiNumber === 17 && prevIsShukla && prevTithiNumber === 15;
    if ((!isShukla && isTithiObservanceToday(16)) || isKshayaKrishnaPratipada) {
      festivals.push({
        id: 'chhadakhai',
        nameOr: 'ଛାଡ଼ଖାଇ (କାର୍ତ୍ତିକ ବ୍ରତ ସମାପନ ପର୍ବ)',
        nameHi: 'छाड़खाई (कार्तिक व्रत समापन लोकपर्व)',
        nameEn: 'Chhadakhai (Post-Kartika Culinary Festival)',
        type: 'major',
        descriptionOr: 'ପବିତ୍ର କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ପରଦିନ ମାର୍ଗଶିର କୃଷ୍ଣ ପ୍ରତିପଦାରେ ଓଡ଼ିଶାର ପାରମ୍ପରିକ ଛାଡ଼ଖାଇ ଭୋଜ ଉତ୍ସବ।',
        descriptionHi: 'कार्तिक पूर्णिमा के अगले दिन मार्गशीर्ष कृष्ण प्रतिपदा को ओडिशा का पारंपरिक लोकपर्व छाड़खाई।',
        descriptionEn: 'Iconic Odia cultural feast observed on Margasira Krishna Pratipada right after sacred Kartika Purnima.'
      });
    }
    if (weekday === 4) { // Thursday
      festivals.push({
        id: 'manabasa_gurubara',
        nameOr: 'ମାଣବସା ଗୁରୁବାର (ମା’ ମହାଲକ୍ଷ୍ମୀ ବ୍ରତ)',
        nameHi: 'माणबसा गुरुवार (महालक्ष्मी व्रत)',
        nameEn: 'Manabasa Gurubara (Maha Lakshmi Vrata)',
        type: 'vrata',
        descriptionOr: 'ଓଡ଼ିଆ ଘରର ଅଗଣାରେ ଝୋଟି-ଚିତା, ମାଣରେ ନୂତନ ଧାନ ଭରି ମା’ ଲକ୍ଷ୍ମୀଙ୍କ ଆବାହନ ଓ ପିଠା-ପଣା ଭୋଗ।',
        descriptionHi: 'मार्गशीर्ष माह के गुरुवार को ओडिशा के घर-आँगन में झोटी-चिता, नए धान के माण से माँ महालक्ष्मी की पूजा।',
        descriptionEn: 'Sacred Odia Thursday vrata worshipping Goddess Lakshmi with rice measures and rice-paste floor art (Jhoti).'
      });
    }
    if (isPrathamastamiToday) {
      festivals.push({
        id: 'prathamastami',
        nameOr: 'ପ୍ରଥମାଷ୍ଟମୀ (ପୋଢୁଆଁ ଅଷ୍ଟମୀ ଓ ଏଣ୍ଡୁରି ପିଠା)',
        nameHi: 'प्रथमाष्टमी (एंडुरी पिठा पर्व)',
        nameEn: 'Prathamastami (Enduri Pitha Celebration)',
        type: 'major',
        descriptionOr: 'ପରିବାରର ଜ୍ୟେଷ୍ଠ ସନ୍ତାନଙ୍କ ଦୀର୍ଘାୟୁ କାମନା କରି ମାମୁଁ ଘରୁ ନୂତନ ବସ୍ତ୍ର ଓ ହଳଦୀ ପତ୍ର ଏଣ୍ଡୁରି ପିଠା ଭୋଗ।',
        descriptionHi: 'परिवार के ज्येष्ठ संतान की दीर्घायु हेतु ननिहाल से नवीन वस्त्र एवं हल्दी पत्ते के एंडुरी पिठा का पावन पर्व।',
        descriptionEn: 'Affectionate blessing ceremony for the eldest child with aromatic turmeric-leaf Enduri Pithas.'
      });
    }
  }

  // Margasira observances of Odisha's own calendars (checked against a printed one of December 2026)
  if (lunarMonthId === 'margasira' && !isAdhikaMasa) {
    if (!isShukla && isTithiObservanceToday(24)) {
      festivals.push({
        id: 'kanji_anla_navami',
        nameOr: 'କାଞ୍ଜିଅଁଳା ନବମୀ',
        nameHi: 'कांजी आँवला नवमी',
        nameEn: 'Kanji Anla Navami',
        type: 'vrata',
        descriptionOr: 'ପ୍ରଥମାଷ୍ଟମୀ ପରଦିନ, ମାର୍ଗଶୀର କୃଷ୍ଣ ନବମୀରେ କାଞ୍ଜି ଓ ଅଁଳା ଭୋଗ।',
        descriptionHi: 'प्रथमाष्टमी के अगले दिन, मार्गशीर्ष कृष्ण नवमी को कांजी और आँवले का भोग।',
        descriptionEn: 'The day after Prathamastami, Margasira Krishna Navami, with an offering of kanji and anla.'
      });
    }
    if (!isShukla && isTithiObservanceToday(29)) {
      festivals.push({
        id: 'deva_dipabali',
        nameOr: 'ଦେବ ଦୀପାବଳି ଆରମ୍ଭ (ଶ୍ରୀମନ୍ଦିର, ୩ ଦିନ)',
        nameHi: 'देव दीपावली शुरू (श्रीमंदिर, ३ दिन)',
        nameEn: 'Deva Dipabali begins (Srimandir, 3 days)',
        type: 'puja',
        descriptionOr: 'ମାର୍ଗଶୀର କୃଷ୍ଣ ଚତୁର୍ଦ୍ଦଶୀଠାରୁ ଶୁକ୍ଳ ପ୍ରତିପଦା ଯାଏ ଶ୍ରୀଜଗନ୍ନାଥ ପିତୃପୁରୁଷଙ୍କ ଶ୍ରାଦ୍ଧ ଦିଅନ୍ତି ଓ ମହାଦୀପ ଉଠେ।',
        descriptionHi: 'मार्गशीर्ष कृष्ण चतुर्दशी से शुक्ल प्रतिपदा तक श्रीजगन्नाथ पूर्वजों का श्राद्ध करते हैं और महादीप उठता है।',
        descriptionEn: 'From Margasira Krishna Chaturdashi to Shukla Pratipada Lord Jagannath offers shraddha to His forefathers and the Mahadipa is raised.'
      });
    }
    if (isShukla && isTithiObservanceToday(6)) {
      festivals.push({
        id: 'odhana_shashthi',
        nameOr: 'ଓଢ଼ଣ ଷଷ୍ଠୀ',
        nameHi: 'ओढ़ण षष्ठी',
        nameEn: 'Odhana Shashthi',
        type: 'puja',
        descriptionOr: 'ମାର୍ଗଶୀର ଶୁକ୍ଳ ଷଷ୍ଠୀଠାରୁ ବସନ୍ତ ପଞ୍ଚମୀ ଯାଏ ଶ୍ରୀମନ୍ଦିରରେ ଠାକୁରମାନଙ୍କୁ ଶୀତ ବସ୍ତ୍ର ଲାଗି ହୁଏ।',
        descriptionHi: 'मार्गशीर्ष शुक्ल षष्ठी से बसंत पंचमी तक श्रीमंदिर में विग्रहों को शीत वस्त्र पहनाए जाते हैं।',
        descriptionEn: 'From Margasira Shukla Shashthi until Basanta Panchami the deities of the Srimandir wear winter clothes.'
      });
    }
  }

  // Pausha Festivals
  if (lunarMonthId === 'pausha') {
    if (isAmavasyaObservance) {
      festivals.push({
        id: 'bakula_amavasya',
        nameOr: 'ବକୁଳ ଅମାବାସ୍ୟା (ଆମ୍ବ ବଉଳ ପୂଜା)',
        nameHi: 'बकुल अमावस्या (आम्र मंजर पूजन)',
        nameEn: 'Bakula Amavasya',
        type: 'puja',
        descriptionOr: 'ଆମ୍ବ ଗଛରେ ବଉଳ ଆସିବା ପାଇଁ ଗଇଁଠା ପିଠା ଭୋଗ ଓ ବିଶେଷ ପୂଜାର୍ଚ୍ଚନା।',
        descriptionHi: 'पौष अमावस्या को आम्र वृक्षों में सुंदर बौर की कामना हेतु गइंठा पिठा भोग एवं पूजन।',
        descriptionEn: 'Sacred offering of Gaintha Pitha to mango blossoms.'
      });
    }
    // Samba Dashami (Pausha Shukla 10 — Sun God worship, uniquely Odia)
    if (isShukla && isTithiObservanceToday(10)) {
      festivals.push({
        id: 'samba_dashami',
        nameOr: 'ସାମ୍ବ ଦଶମୀ (ସୂର୍ଯ୍ୟ ପୂଜା)',
        nameHi: 'सांब दशमी (सूर्य पूजा)',
        nameEn: 'Samba Dashami (Sun God Worship)',
        type: 'major',
        descriptionOr: 'ସୂର୍ଯ୍ୟଦେବଙ୍କ ବିଶେଷ ପୂଜା। କୋଣାର୍କ ସୂର୍ଯ୍ୟ ମନ୍ଦିରରେ ମହା ଉତ୍ସବ। ସ୍ତ୍ରୀଗଣ ସନ୍ତାନ କଲ୍ୟାଣ ପାଇଁ ବ୍ରତ ପାଳନ କରନ୍ତି।',
        descriptionHi: 'कोणार्क सूर्य मंदिर में भव्य सूर्य पूजन एवं ओडिशा में माताओं द्वारा संतान कल्याण हेतु सांब दशमी व्रत।',
        descriptionEn: 'Worship of Sun God (Surya) at Konark. Women observe vrata for childrens welfare.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'pushyabhisheka',
        nameOr: 'ପୁଷ୍ୟାଭିଷେକ (ଶ୍ରୀମନ୍ଦିର ରାଜାଧିରାଜ ସୁନାବେଶ)',
        nameHi: 'पुष्याभिषेक (श्रीमंदिर राज्याभिषेक सुना वेश)',
        nameEn: 'Pushyabhisheka (Coronation Attire)',
        type: 'major',
        descriptionOr: 'ମହାପ୍ରଭୁ ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ରାଜାଧିରାଜ ରାଜପଟ୍ଟାଭିଷେକ ଓ ସୁବର୍ଣ୍ଣ ବେଶ।',
        descriptionHi: 'पुरी श्रीमंदिर में महाप्रभु श्रीजगन्नाथ का भव्य राज्याभिषेक उत्सव एवं रत्नसिंहासन पर सुना वेश।',
        descriptionEn: 'Royal coronation ceremony and Suna Besha of Lord Jagannath on the Ratnavedi.'
      });
    }
  }

  // Magha Festivals
  if (lunarMonthId === 'magha') {
    // Saraswati Puja: Strictly Purvahna Vyapini Magha Shukla Panchami (tithi 5)
    const isSaraswatiPujaToday = isShukla && (
      (tithiPurvahna.isShukla && tithiPurvahna.tithiNumber === 5) ||
      (tithiNumber === 5 && !isYesterdayPurvahnaPanchami)
    ) && !isYesterdayPurvahnaPanchami;

    if (isSaraswatiPujaToday) {
      festivals.push({
        id: 'saraswati_puja',
        nameOr: 'ଶ୍ରୀ ପଞ୍ଚମୀ / ସରସ୍ୱତୀ ପୂଜା (ବସନ୍ତ ପଞ୍ଚମୀ)',
        nameHi: 'सरस्वती पूजा / बसंत पंचमी',
        nameEn: 'Saraswati Puja / Vasant Panchami',
        type: 'puja',
        descriptionOr: 'ବିଦ୍ୟାଦାତ୍ରୀ ମା’ ସରସ୍ୱତୀଙ୍କ ପୂଜା, ଖଡ଼ିଛୁଆଁ ଓ ରଥଯାତ୍ରା ପାଇଁ ରଥକାଠ ଶ୍ରୀମନ୍ଦିର ଆଗମନ।',
        descriptionHi: 'विद्या की देवी माँ सरस्वती का पूजन, अक्षरारंभ एवं पुरी श्रीमंदिर में रथ निर्माण काष्ठ आगमन।',
        descriptionEn: 'Worship of Goddess Saraswati; Rath logs arrive at Puri for the upcoming Ratha Yatra.',
        isGovernmentHoliday: true
      });
    }
    if (isShukla && isTithiObservanceToday(7)) {
      festivals.push({
        id: 'magha_saptami',
        nameOr: 'ମାଘ ସପ୍ତମୀ (ଚନ୍ଦ୍ରଭାଗା ମେଳା ଓ ସୂର୍ଯ୍ୟ ପୂଜା)',
        nameHi: 'माघ सप्तमी (चंद्रभागा मेला)',
        nameEn: 'Magha Saptami (Chandrabhaga Holy Dip)',
        type: 'major',
        descriptionOr: 'କୋଣାର୍କ ଚନ୍ଦ୍ରଭାଗା ତୀର୍ଥରେ ଲକ୍ଷାଧିକ ଶ୍ରଦ୍ଧାଳୁଙ୍କ ସୂର୍ଯ୍ୟୋଦୟ ସ୍ନାନ ଓ ନବଗ୍ରହ ପୂଜା।',
        descriptionHi: 'कोणार्क चंद्रभागा तीर्थ में लाखों श्रद्धालुओं का पावन सूर्योदय महास्नान एवं सूर्य आराधना।',
        descriptionEn: 'Sacred sunrise dip at the Chandrabhaga beach near Konark Sun Temple.'
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'agira_purnima',
        nameOr: 'ଅଗ୍ନି ଉତ୍ସବ (ଅଗିରା ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'अग्नि उत्सव / अगीरा पूर्णिमा',
        nameEn: 'Agira Purnima (Bonfire Celebration)',
        type: 'puja',
        descriptionOr: 'ଅଗ୍ନି ଦେବଙ୍କ ପୂଜା ଓ ପାରମ୍ପରିକ ଅଗିରା ଜଳାଇ ରୋଗ-ବ୍ୟାଧି ଦୂରୀକରଣ ପ୍ରାର୍ଥନା।',
        descriptionHi: 'माघ पूर्णिमा पर अग्नि देव की पूजा एवं पारंपरिक अगीरा प्रज्वलन द्वारा समृद्धि की प्रार्थना।',
        descriptionEn: 'Sacred bonfire rituals praying for agricultural abundance and health.'
      });
    }
  }

  // Phalguna Festivals
  if (lunarMonthId === 'phalguna') {
    // Maha Shivaratri: Strictly Nishitha Vyapini Krishna Chaturdashi (tithi 29)
    if (isMahaShivaratriToday) {
      festivals.push({
        id: 'shiva_ratri',
        nameOr: 'ମହାଶିବରାତ୍ରୀ (ଜାଗର ମେଳା ଓ ମହାଦୀପ ଦର୍ଶନ)',
        nameHi: 'महाशिवरात्रि (जागर मेला एवं महादीप दर्शन)',
        nameEn: 'Maha Shivaratri (Jagara Festival)',
        type: 'major',
        descriptionOr: 'ପରମଶିବଙ୍କ ନିରାହାର ବ୍ରତ, ରାତ୍ରି ଉଜାଗର ଏବଂ ଲିଙ୍ଗରାଜ ମନ୍ଦିର ଚୂଡ଼ାରେ ମହାଦୀପ ଦର୍ଶନ।',
        descriptionHi: 'महादेव का पावन उपवास, रात्रि जागरण एवं भुवनेश्वर लिंगराज मंदिर शिखर पर महादीप दर्शन।',
        descriptionEn: 'All-night vigil and fast dedicated to Lord Shiva; sacred Mahadipa rises atop Lingaraj Temple.',
        isGovernmentHoliday: true
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'dola_purnima',
        nameOr: 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ଓ ହୋଲି (ଫଗୁ ଖେଳ ଓ ନୂତନ ପାଞ୍ଜି ପାଠ)',
        nameHi: 'दोल पूर्णिमा एवं फाग उत्सव',
        nameEn: 'Dola Purnima & Holi (Spring Carnival)',
        type: 'major',
        descriptionOr: 'ଦୋଳ ବିମାନରେ ରାଧାକୃଷ୍ଣଙ୍କ ଭ୍ରମଣ, ଫଗୁ ଖେଳ, ଚୈତନ୍ୟ ମହାପ୍ରଭୁ ଜୟନ୍ତୀ ଏବଂ ଶ୍ରୀମନ୍ଦିର ନୂତନ ପାଞ୍ଜି ପଠନ।',
        descriptionHi: 'दोल विमान में राधाकृष्ण की शोभायात्रा, अबीर-गुलाल, चैतन्य महाप्रभु जयंती एवं श्रीमंदिर में नवीन पंजिका पठन।',
        descriptionEn: 'Glorious swing festival of Radha-Krishna, herbal colors, Chaitanya Mahaprabhu appearance, and new Panjika reading.',
        isGovernmentHoliday: true
      });
    }
  }

  // Chaitra Festivals
  if (lunarMonthId === 'chaitra') {
    const isKshayaHoliPratipada = !isShukla && tithiNumber === 17 && prevIsShukla && prevTithiNumber === 15;
    if ((!isShukla && isTithiObservanceToday(16)) || isKshayaHoliPratipada) {
      festivals.push({
        id: 'holi_odisha',
        nameOr: 'ହୋଲି (ରଙ୍ଗ ଖେଳ — ଓଡ଼ିଶା ସରକାରୀ ଛୁଟି)',
        nameHi: 'होली (रंगोत्सव — ओडिशा राजकीय अवकाश)',
        nameEn: 'Holi (Festival of Colors)',
        type: 'major',
        descriptionOr: 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ପରଦିନ ଚୈତ୍ର କୃଷ୍ଣ ପ୍ରତିପଦାରେ ଓଡ଼ିଶାର ଆନନ୍ଦମୟ ରଙ୍ଗ ଖେଳ ହୋଲି (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
        descriptionHi: 'दोल पूर्णिमा के अगले दिन चैत्र कृष्ण प्रतिपदा को ओडिशा में हर्षोल्लास से मनाया जाने वाला रंगोत्सव होली (राजकीय एवं बैंक अवकाश)।',
        descriptionEn: 'Joyous Festival of Colors observed across Odisha on Chaitra Krishna Pratipada after Dola Purnima (State & Bank Holiday).',
        isGovernmentHoliday: true
      });
    }
    if (isShuklaPratipadaToday) {
      festivals.push({
        id: 'ugadi_gudi_padwa',
        nameOr: 'ଚୈତ୍ର ନବରାତ୍ରୀ / ଉଗାଦି / ଗୁଡ଼ି ପଡ଼ୱା (ହିନ୍ଦୁ ନବବର୍ଷ)',
        nameHi: 'चैत्र नवरात्रि / गुड़ी पड़वा / उगादि (हिंदू नववर्ष)',
        nameEn: 'Ugadi / Gudi Padwa / Chaitra Navratri (Hindu New Year)',
        type: 'major',
        descriptionOr: 'ବିକ୍ରମ ସମ୍ବତ୍ସର ନବବର୍ଷ ପ୍ରାରମ୍ଭ, ଚୈତ୍ର ବାସନ୍ତୀ ନବରାତ୍ରୀ କଳସ ସ୍ଥାପନା, ଉଗାଦି ଓ ଗୁଡ଼ି ପଡ଼ୱା।',
        descriptionHi: 'विक्रम संवत् हिंदू नववर्ष प्रारंभ, चैत्र बासंती नवरात्रि घटस्थापना, उगादि एवं गुड़ी पड़वा।',
        descriptionEn: 'Vikram Samvat New Year, Chaitra Navratri Ghatasthapana, Ugadi, and Gudi Padwa.'
      });
    }
    if (weekday === 2) { // Tuesday
      festivals.push({
        id: 'chaitra_mangalabara',
        nameOr: 'ଚୈତ୍ର ମଙ୍ଗଳବାର (ମା’ ମଙ୍ଗଳା ଓ ତାରାତାରିଣୀ ଓଷା)',
        nameHi: 'चैत्र मंगलवार (माँ मंगला व तारातारिणी व्रत)',
        nameEn: 'Chaitra Mangalabara (Goddess Mangala Vrata)',
        type: 'vrata',
        descriptionOr: 'କାକଟପୁର ମା’ ମଙ୍ଗଳା, ତାରାତାରିଣୀ ଓ ଘଟଗାଁ ତାରିଣୀଙ୍କ ବିଶେଷ ଚୈତ୍ର ପୂଜା।',
        descriptionHi: 'काकटपुर माँ मंगला, तारातारिणी एवं घटगाँव तारिणी शक्तिपीठों में विशेष चैत्र मंगलवार व्रत।',
        descriptionEn: 'Sacred Tuesdays dedicated to Mother Goddess Mangala, Taratarini, and Tarini.'
      });
    }
    // Ashokashtami / Rukuna Ratha Yatra (Chaitra Shukla 8)
    if (isShukla && isTithiObservanceToday(8)) {
      festivals.push({
        id: 'ashokashtami',
        nameOr: 'ଅଶୋକାଷ୍ଟମୀ (ରୁକୁଣା ରଥ ଯାତ୍ରା)',
        nameHi: 'अशोकाष्टमी (रुकुणा रथ यात्रा)',
        nameEn: 'Ashokashtami (Rukuna Ratha Yatra)',
        type: 'major',
        descriptionOr: 'ଲିଙ୍ଗରାଜ ମହାପ୍ରଭୁଙ୍କ ରୁକୁଣା ରଥ ଯାତ୍ରା। ଭୁବନେଶ୍ୱର ମନ୍ଦିରରେ ମହା ଉତ୍ସବ। ଅଶୋକ ବୃକ୍ଷ ପୂଜା ଓ ସ୍ତ୍ରୀଙ୍କ ବିଶେଷ ବ୍ରତ।',
        descriptionHi: 'भुवनेश्वर में भगवान श्री लिंगराज की भव्य रुकुणा रथ यात्रा एवं पावन अशोक कली पूजन।',
        descriptionEn: 'Rukuna Ratha Yatra of Lord Lingaraj in Bhubaneswar. Ashoka tree worship.'
      });
    }
    // Sri Rama Navami: Madhyahna Vyapini Chaitra Shukla Navami (tithi 9)
    if (isRamaNavamiToday) {
      festivals.push({
        id: 'rama_navami',
        nameOr: 'ଶ୍ରୀ ରାମ ନବମୀ (ମର୍ଯ୍ୟାଦା ପୁରୁଷୋତ୍ତମ ଜନ୍ମ)',
        nameHi: 'श्री राम नवमी',
        nameEn: 'Sri Rama Navami',
        type: 'major',
        descriptionOr: 'ମର୍ଯ୍ୟାଦା ପୁରୁଷୋତ୍ତମ ପ୍ରଭୁ ଶ୍ରୀରାମଚନ୍ଦ୍ରଙ୍କ ପବିତ୍ର ଜୟନ୍ତୀ।',
        descriptionHi: 'मर्यादा पुरुषोत्तम भगवान श्रीरामचंद्र का पावन प्राकट्योत्सव।',
        descriptionEn: 'Celebration of the birth of Lord Sri Rama.',
        isGovernmentHoliday: true
      });
    }
    if (isMahavirJayantiToday) {
      festivals.push({
        id: 'mahavir_jayanti',
        nameOr: 'ଶ୍ରୀ ମହାବୀର ଜୟନ୍ତୀ (ଜୈନ ତୀର୍ଥଙ୍କର ଜନ୍ମୋତ୍ସବ)',
        nameHi: 'श्री महावीर जयंती',
        nameEn: 'Mahavir Jayanti',
        type: 'major',
        descriptionOr: 'ଜୈନ ଧର୍ମର ୨୪ତମ ତୀର୍ଥଙ୍କର ଭଗବାନ ମହାବୀର ସ୍ୱାମୀଙ୍କ ପବିତ୍ର ଜନ୍ମ କଲ୍ୟାଣକ ମହୋତ୍ସବ (ଓଡ଼ିଶା ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
        descriptionHi: 'जैन धर्म के 24वें तीर्थंकर भगवान महावीर स्वामी का पावन जन्म कल्याणक महोत्सव (ओडिशा राजकीय एवं बैंक अवकाश)।',
        descriptionEn: 'Sacred birth anniversary of 24th Jain Tirthankara Lord Mahavira (Odisha Government & Bank Holiday).',
        isGovernmentHoliday: true
      });
    }
    if (isPurnimaObservance) {
      festivals.push({
        id: 'hanuman_jayanti',
        nameOr: 'ହନୁମାନ ଜୟନ୍ତୀ (ଚୈତ୍ର ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'हनुमान जयंती (चैत्र पूर्णिमा)',
        nameEn: 'Hanuman Jayanti',
        type: 'major',
        descriptionOr: 'ସଙ୍କଟମୋଚନ ଶ୍ରୀ ହନୁମାନଜୀଙ୍କ ପବିତ୍ର ଜୟନ୍ତୀ, ସୁନ୍ଦରାକାଣ୍ଡ ପାଠ ଓ ବିଶେଷ ଆରାଧନା।',
        descriptionHi: 'संकटमोचन श्री हनुमान जी का पावन जन्मोत्सव, सुंदरकांड पाठ एवं विशेष आराधना।',
        descriptionEn: 'Sacred Chaitra Purnima celebration of Lord Hanuman Jayanti.'
      });
    }
  }

  // Sudasha Brata (Iconic Odisha Maa Lakshmi Vrata whenever a Nija Shukla Dashami falls on a Thursday)
  if (isShukla && isTithiObservanceToday(10) && weekday === 4) {
    festivals.push({
      id: 'sudasha_brata',
      nameOr: 'ସୁଦଶା ବ୍ରତ (ଶୁକ୍ଳ ଦଶମୀ ଗୁରୁବାର ମା’ ଲକ୍ଷ୍ମୀ ବ୍ରତ)',
      nameHi: 'सुदशा व्रत (शुक्ल दशमी गुरुवार महालक्ष्मी व्रत)',
      nameEn: 'Sudasha Brata (Shukla Dashami Thursday)',
      type: 'vrata',
      descriptionOr: 'ଯେକୌଣସି ଶୁଦ୍ଧ ଶୁକ୍ଳ ଦଶମୀ ଗୁରୁବାର ପଡ଼ିଲେ ଓଡ଼ିଆ ଘରେ ମା’ ମହାଲକ୍ଷ୍ମୀଙ୍କ ପବିତ୍ର ୧୦-ଗଣ୍ଠି ବ୍ରତ ଓ ମଣ୍ଡା ପିଠା ଭୋଗ।',
      descriptionHi: 'शुद्ध शुक्ल दशमी गुरुवार के शुभ योग पर ओडिशा में माँ महालक्ष्मी का पावन 10-गाँठ सुदशा व्रत एवं मंडा पिठा नैवेद्य।',
      descriptionEn: 'Rare and deeply revered Odia Goddess Lakshmi vrata observed whenever Shukla Dashami falls on a Thursday.'
    });
  }

  } // end Nija (non-Adhika) Odisha lunar festivals

  // 4b. Authentic Fixed-Date Indian National & Official Odisha State Holidays & Jayantis
  const FIXED_NATIONAL_EVENTS: Array<{
    m: number;
    d: number;
    id: string;
    nameOr: string;
    nameHi: string;
    nameEn: string;
    descOr: string;
    descHi: string;
    descEn: string;
    govt: boolean;
  }> = [
    { m: 0, d: 1, id: 'new_year_day', nameOr: 'ଇଂରାଜୀ ନବବର୍ଷ', nameHi: 'नव वर्ष दिवस', nameEn: "New Year's Day", descOr: 'ଖ୍ରୀଷ୍ଟୀୟ ନବବର୍ଷ ଅଭିନନ୍ଦନ।', descHi: 'अंग्रेज़ी नव वर्ष की मंगल शुभकामनाएँ।', descEn: 'Gregorian New Year Day.', govt: false },
    { m: 0, d: 12, id: 'vivekananda_jayanti', nameOr: 'ସ୍ୱାମୀ ବିବେକାନନ୍ଦ ଜୟନ୍ତୀ (ଜାତୀୟ ଯୁବ ଦିବସ)', nameHi: 'स्वामी विवेकानंद जयंती (राष्ट्रीय युवा दिवस)', nameEn: 'Swami Vivekananda Jayanti (National Youth Day)', descOr: 'ସ୍ୱାମୀ ବିବେକାନନ୍ଦଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ ଓ ଜାତୀୟ ଯୁବ ଦିବସ।', descHi: 'स्वामी विवेकानंद जयंती एवं राष्ट्रीय युवा दिवस।', descEn: 'Birth anniversary of Swami Vivekananda, National Youth Day.', govt: false },
    { m: 0, d: 23, id: 'netaji_jayanti', nameOr: 'ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷ ଜୟନ୍ତୀ (ପରାକ୍ରମ ଦିବସ)', nameHi: 'नेताजी सुभाष चंद्र बोस जयंती (पराक्रम दिवस)', nameEn: 'Netaji Subhas Chandra Bose Jayanti (Parakram Diwas)', descOr: 'କଟକରେ ଜନ୍ମିତ ମହାନ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମୀ ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷଙ୍କ ଜୟନ୍ତୀ।', descHi: 'कटक में जन्मे महान स्वतंत्रता सेनानी नेताजी सुभाष चंद्र बोस की जयंती एवं पराक्रम दिवस।', descEn: 'Birth anniversary of Netaji Subhas Chandra Bose, Parakram Diwas.', govt: true },
    { m: 0, d: 26, id: 'republic_day', nameOr: 'ସାଧାରଣତନ୍ତ୍ର ଦିବସ (ଜାତୀୟ ଛୁଟି)', nameHi: 'गणतंत्र दिवस (राष्ट्रीय अवकाश)', nameEn: 'Republic Day of India', descOr: 'ଭାରତର ପବିତ୍ର ସାଧାରଣତନ୍ତ୍ର ଦିବସ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', descHi: 'भारत का गणतंत्र दिवस — राष्ट्रीय एवं बैंक अवकाश।', descEn: 'Republic Day of India — Gazetted National & Bank Holiday.', govt: true },
    { m: 2, d: 5, id: 'panchayati_raj_dibasa', nameOr: 'ପଞ୍ଚାୟତିରାଜ ଦିବସ ଓ ବିଜୁ ପଟ୍ଟନାୟକ ଜୟନ୍ତୀ', nameHi: 'पंचायती राज दिवस एवं बीजू पटनायक जयंती', nameEn: 'Panchayati Raj Dibasa & Biju Patnaik Jayanti', descOr: '୫ ମାର୍ଚ୍ଚ ଓଡ଼ିଶାର ପଞ୍ଚାୟତିରାଜ ଦିବସ ଓ ପ୍ରବାଦ ପୁରୁଷ ବିଜୁ ପଟ୍ଟନାୟକଙ୍କ ଜୟନ୍ତୀ ।', descHi: '5 मार्च ओडिशा का पंचायती राज दिवस एवं पूर्व मुख्यमंत्री बीजू पटनायक की जयंती।', descEn: 'Panchayati Raj Dibasa and the birth anniversary of Biju Patnaik (March 5).', govt: false },
    { m: 2, d: 8, id: 'womens_day', nameOr: 'ଆନ୍ତର୍ଜାତୀୟ ମହିଳା ଦିବସ', nameHi: 'अंतर्राष्ट्रीय महिला दिवस', nameEn: "International Women's Day", descOr: 'ନାରୀ ଶକ୍ତି ସମ୍ମାନ ଓ ଆନ୍ତର୍ଜାତୀୟ ମହିଳା ଦିବସ।', descHi: 'नारी शक्ति सम्मान एवं अंतर्राष्ट्रीय महिला दिवस।', descEn: "Global celebration of women's achievements and empowerment.", govt: false },
    { m: 2, d: 20, id: 'pakhala_dibasa', nameOr: 'ବିଶ୍ୱ ପଖାଳ ଦିବସ', nameHi: 'विश्व पखाल दिवस', nameEn: 'Universal Pakhala Dibasa', descOr: '୨୦ ମାର୍ଚ୍ଚ ଓଡ଼ିଶାର ପାରମ୍ପରିକ ଖାଦ୍ୟ ସଂସ୍କୃତି ଓ ସ୍ୱାଭିମାନର ପ୍ରତୀକ ବିଶ୍ୱ ପଖାଳ ଦିବସ।', descHi: '20 मार्च ओडिशा की पारंपरिक व्यंजन संस्कृति और गौरव को समर्पित विश्व पखाल दिवस।', descEn: 'Global celebration of Odisha iconic fermented rice cuisine and heritage observed on March 20.', govt: false },
    { m: 2, d: 23, id: 'shaheed_diwas', nameOr: 'ଶହୀଦ ଦିବସ (ଭଗତ ସିଂହ, ରାଜଗୁରୁ, ସୁଖଦେବ)', nameHi: 'शहीद दिवस (भगत सिंह, राजगुरु, सुखदेव)', nameEn: "Shaheed Diwas (Martyrs' Day)", descOr: 'ଅମର ବୀର ଭଗତ ସିଂହ, ରାଜଗୁରୁ ଓ ସୁଖଦେବଙ୍କ ବଳିଦାନ ସ୍ମରଣ।', descHi: 'अमर शहीद भगत सिंह, राजगुरु एवं सुखदेव के सर्वोच्च बलिदान का स्मरण दिवस।', descEn: 'Tribute to Shaheed Bhagat Singh, Rajguru & Sukhdev.', govt: false },
    { m: 3, d: 1, id: 'utkala_dibasa', nameOr: 'ଉତ୍କଳ ଦିବସ (ଓଡ଼ିଶା ପ୍ରତିଷ୍ଠା ଦିବସ ଓ ବ୍ୟାଙ୍କ ବାର୍ଷିକ ବନ୍ଦ)', nameHi: 'उत्कल दिवस (ओडिशा स्थापना दिवस / बैंक बंदी)', nameEn: 'Utkala Dibasa (Odisha Day & Annual Bank Closing)', descOr: '୧ ଏପ୍ରିଲ ୧୯୩୬ ଓଡ଼ିଶା ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ ଓ ସର୍ବଭାରତୀୟ ବ୍ୟାଙ୍କ ବାର୍ଷିକ ହିସାବ ବନ୍ଦ।', descHi: '1 अप्रैल 1936 ओडिशा राज्य स्थापना दिवस (उत्कल दिवस) एवं वार्षिक बैंक लेखा बंदी।', descEn: 'Odisha Formation Day (1936) & Annual RBI Bank Accounts Closing Holiday.', govt: true },
    { m: 3, d: 14, id: 'ambedkar_jayanti', nameOr: 'ଡଃ ବି.ଆର୍. ଆମ୍ବେଦକର ଜୟନ୍ତୀ', nameHi: 'डॉ. भीमराव आंबेडकर जयंती', nameEn: 'Dr. B.R. Ambedkar Jayanti', descOr: 'ଭାରତୀୟ ସମ୍ବିଧାନ ପ୍ରଣେତା ବାବାସାହେବ ଡଃ ଆମ୍ବେଦକରଙ୍କ ଜୟନ୍ତୀ — ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', descHi: 'भारतीय संविधान निर्माता बाबासाहेब डॉ. आंबेडकर की जयंती — राष्ट्रीय एवं बैंक अवकाश।', descEn: 'Birth anniversary of Dr. B.R. Ambedkar — National & Bank Holiday.', govt: true },
    { m: 3, d: 28, id: 'madhusudan_jayanti', nameOr: 'ଉତ୍କଳ ଗୌରବ ମଧୁସୂଦନ ଦାସ ଜୟନ୍ତୀ (ସ୍ୱାଭିମାନ ଦିବସ)', nameHi: 'उत्कल गौरव मधुसूदन दास जयंती (स्वाभिमान दिवस)', nameEn: 'Utkal Gaurab Madhusudan Das Jayanti', descOr: '୨୮ ଏପ୍ରିଲ ସ୍ୱତନ୍ତ୍ର ଉତ୍କଳ ପ୍ରଦେଶର ନିର୍ମାତା ଉତ୍କଳ ଗୌରବ ମଧୁସୂଦନ ଦାସଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ।', descHi: '28 अप्रैल आधुनिक ओडिशा के निर्माता उत्कल गौरव मधुसूदन दास की जयंती एवं स्वाभिमान दिवस।', descEn: 'Birth anniversary of Utkal Gaurab Madhusudan Das, architect of modern Odisha (April 28).', govt: false },
    { m: 4, d: 1, id: 'labour_day', nameOr: 'ଆନ୍ତର୍ଜାତୀୟ ଶ୍ରମିକ ଦିବସ', nameHi: 'अंतर्राष्ट्रीय मजदूर दिवस', nameEn: 'International Labour Day (May Day)', descOr: 'ବିଶ୍ୱ ଶ୍ରମିକ ଦିବସ।', descHi: 'विश्व श्रमिक दिवस।', descEn: 'International Workers & Labour Day observance.', govt: true },
    { m: 5, d: 21, id: 'yoga_day', nameOr: 'ଆନ୍ତର୍ଜାତୀୟ ଯୋଗ ଦିବସ', nameHi: 'अंतर्राष्ट्रीय योग दिवस', nameEn: 'International Day of Yoga', descOr: 'ଭାରତର ପ୍ରାଚୀନ ଯୋଗ ପରମ୍ପରାର ବିଶ୍ୱବ୍ୟାପୀ ଉତ୍ସବ।', descHi: 'भारत की प्राचीन योग परंपरा का विश्वव्यापी उत्सव।', descEn: 'Annual celebration of ancient Indian Yoga heritage.', govt: false },
    { m: 7, d: 15, id: 'independence_day', nameOr: 'ସ୍ୱାଧୀନତା ଦିବସ (ଜାତୀୟ ଛୁଟି)', nameHi: 'स्वतंत्रता दिवस (राष्ट्रीय अवकाश)', nameEn: 'Independence Day of India', descOr: 'ଭାରତର ସ୍ୱାଧୀନତା ଦିବସ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', descHi: 'भारत का स्वतंत्रता दिवस — राष्ट्रीय एवं बैंक अवकाश।', descEn: 'Independence Day of India — Gazetted National & Bank Holiday.', govt: true },
    { m: 8, d: 5, id: 'teachers_day', nameOr: 'ଗୁରୁ ଦିବସ (ଡଃ ସର୍ବପଲ୍ଲୀ ରାଧାକୃଷ୍ଣନ ଜୟନ୍ତୀ)', nameHi: 'शिक्षक दिवस (डॉ. राधाकृष्णन जयंती)', nameEn: "Teachers' Day (Dr. S. Radhakrishnan Jayanti)", descOr: 'ଭାରତର ପୂର୍ବତନ ରାଷ୍ଟ୍ରପତି ଡଃ ସର୍ବପଲ୍ଲୀ ରାଧାକୃଷ୍ଣନଙ୍କ ଜୟନ୍ତୀ ଓ ଗୁରୁ ଦିବସ।', descHi: 'भारत के पूर्व राष्ट्रपति डॉ. सर्वपल्ली राधाकृष्णन की जयंती एवं शिक्षक दिवस।', descEn: "Teachers' Day commemorating Dr. Sarvepalli Radhakrishnan.", govt: false },
    { m: 9, d: 2, id: 'gandhi_jayanti', nameOr: 'ଗାନ୍ଧୀ ଜୟନ୍ତୀ ଓ ଲାଲ୍ ବାହାଦୁର ଶାସ୍ତ୍ରୀ ଜୟନ୍ତୀ', nameHi: 'महात्मा गांधी एवं लाल बहादुर शास्त्री जयंती', nameEn: 'Mahatma Gandhi & Lal Bahadur Shastri Jayanti', descOr: 'ମହାତ୍ମା ଗାନ୍ଧୀ ଓ ଲାଲ୍ ବାହାଦୁର ଶାସ୍ତ୍ରୀଙ୍କ ଜୟନ୍ତୀ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', descHi: 'महात्मा गांधी एवं लाल बहादुर शास्त्री जयंती — राष्ट्रीय एवं बैंक अवकाश।', descEn: 'Birth anniversary of Mahatma Gandhi & Lal Bahadur Shastri — National & Bank Holiday.', govt: true },
    { m: 9, d: 31, id: 'patel_jayanti', nameOr: 'ରାଷ୍ଟ୍ରୀୟ ଏକତା ଦିବସ (ସର୍ଦ୍ଦାର ବଲ୍ଲଭଭାଇ ପଟେଲ ଜୟନ୍ତୀ)', nameHi: 'राष्ट्रीय एकता दिवस (सरदार पटेल जयंती)', nameEn: 'National Unity Day (Sardar Vallabhbhai Patel Jayanti)', descOr: 'ଲୌହମାନବ ସର୍ଦ୍ଦାର ବଲ୍ଲଭଭାଇ ପଟେଲଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ ଓ ରାଷ୍ଟ୍ରୀୟ ଏକତା ଦିବସ।', descHi: 'लौहपुरुष सरदार वल्लभभाई पटेल जयंती एवं राष्ट्रीय एकता दिवस।', descEn: 'Rashtriya Ekta Diwas honoring Sardar Vallabhbhai Patel.', govt: false },
    { m: 10, d: 14, id: 'nehru_jayanti', nameOr: 'ଶିଶୁ ଦିବସ ଓ ପଣ୍ଡିତ ଜବାହରଲାଲ ନେହେରୁ ଜୟନ୍ତୀ', nameHi: 'बाल दिवस एवं पं. जवाहरलाल नेहरू जयंती', nameEn: "Children's Day & Pt. Jawaharlal Nehru Jayanti", descOr: 'ସ୍ୱାଧୀନ ଭାରତର ପ୍ରଥମ ପ୍ରଧାନମନ୍ତ୍ରୀ ପଣ୍ଡିତ ଜବାହରଲାଲ ନେହେରୁଙ୍କ ଜୟନ୍ତୀ ଓ ଶିଶୁ ଦିବସ।', descHi: 'स्वतंत्र भारत के प्रथम प्रधानमंत्री पं. जवाहरलाल नेहरू की जयंती एवं बाल दिवस।', descEn: "Children's Day celebrating the birth anniversary of Pt. Jawaharlal Nehru.", govt: false },
    { m: 10, d: 26, id: 'constitution_day', nameOr: 'ଭାରତୀୟ ସମ୍ବିଧାନ ଦିବସ', nameHi: 'भारतीय संविधान दिवस', nameEn: 'Constitution Day of India', descOr: '୨୬ ନଭେମ୍ବର ୧୯୪୯ ଭାରତୀୟ ସମ୍ବିଧାନ ଗୃହୀତ ଦିବସ (ସମ୍ବିଧାନ ଦିବସ)।', descHi: '26 नवंबर 1949 भारतीय संविधान अंगीकरण दिवस (संविधान दिवस)।', descEn: 'Samvidhan Diwas commemorating the adoption of the Constitution of India.', govt: false },
    { m: 11, d: 25, id: 'christmas_day', nameOr: 'ବଡ଼ଦିନ (ଖ୍ରୀଷ୍ଟମାସ)', nameHi: 'क्रिसमस (बड़ा दिन)', nameEn: 'Christmas Day', descOr: 'ଖ୍ରୀଷ୍ଟମାସ ବଡ଼ଦିନ — ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', descHi: 'क्रिसमस दिवस — राष्ट्रीय एवं बैंक अवकाश।', descEn: 'Christmas Day — Gazetted Government & Bank Holiday.', govt: true },
  ];
  for (const ev of FIXED_NATIONAL_EVENTS) {
    if (localMonth === ev.m && localDay === ev.d) {
      festivals.push({
        id: ev.id,
        nameOr: ev.nameOr,
        nameHi: ev.nameHi,
        nameEn: ev.nameEn,
        type: 'holiday',
        descriptionOr: ev.descOr,
        descriptionHi: ev.descHi,
        descriptionEn: ev.descEn,
        isGovernmentHoliday: ev.govt
      });
    }
  }
  } // end Odisha festival branch

  // The other day of a festival with two rules, for the years without government lists.
  const otherSankrantiLine = () => {
    if (sankrantiRashiIdx !== 9 || !sankrantiWindow.todayInstant) return null;
    const transit = getIstCivilDateParts(sankrantiWindow.todayInstant);
    const evening = calculateSunTimes(civilDate(transit.year, transit.month, transit.day), latitude, longitude, IST_OFFSET_MINUTES);
    if (sankrantiWindow.todayInstant.getTime() <= istInstantFromMinutes(transit, evening.sunsetMinutes).getTime()) return null;
    const onTransitDay = transit.day === civilParts.day;
    const d = dayInWords(monthDay(onTransitDay ? 1 : -1));
    return onTransitDay
      ? {
          or: `ସୂର୍ଯ୍ୟାସ୍ତ ପରେ ସଂକ୍ରମଣ ହେଲେ ପରଦିନ ପାଳିବା ନିୟମରେ: ${d.or}।`,
          hi: `सूर्यास्त के बाद संक्रमण पर अगले दिन मनाने के नियम से: ${d.hi}।`,
          en: `By the rule of the next day after a transit past sunset: ${d.en}.`,
        }
      : { or: `ସଂକ୍ରମଣ ଦିନର ନିୟମରେ: ${d.or}।`, hi: `संक्रमण के दिन के नियम से: ${d.hi}।`, en: `By the rule of the transit day: ${d.en}.` };
  };
  const otherJanmashtamiLine = () => {
    if (!janmashtami.other) return null;
    const d = dayInWords(janmashtami.other);
    return janmashtami.midnight
      ? { or: `ସୂର୍ଯ୍ୟୋଦୟ ଅଷ୍ଟମୀ (ବୈଷ୍ଣବ): ${d.or}।`, hi: `सूर्योदय की अष्टमी (वैष्णव): ${d.hi}।`, en: `By the Ashtami of sunrise (Vaishnava): ${d.en}.` }
      : { or: `ମଧ୍ୟରାତ୍ରି ଅଷ୍ଟମୀ (ସ୍ମାର୍ତ୍ତ): ${d.or}।`, hi: `आधी रात की अष्टमी (स्मार्त): ${d.hi}।`, en: `By the Ashtami of midnight (Smarta): ${d.en}.` };
  };

  // Official RBI All-India Bank Holiday Rule (Sundays, 2nd & 4th Saturdays, & Gazetted Holidays)
  const satOrdinal = weekday === 6 ? Math.ceil(localDay / 7) : 0;
  const isSecondOrFourthSaturday = bankSaturdaysKept(civilParts.year, civilParts.month) && (satOrdinal === 2 || satOrdinal === 4);
  if (isOdishaState) applyStateHolidayMarks('Odisha', festivals, civilParts.year);
  addOtherDayLines(
    effectiveState,
    festivals,
    civilParts.year,
    monthDay(),
    { makara_sankranti: otherSankrantiLine(), thai_pongal: otherSankrantiLine(), janmashtami: otherJanmashtamiLine() },
    getStateTrilingualName
  );
  const hasGovtHoliday = festivals.some(f => f.isGovernmentHoliday);
  const isBankHoliday = weekday === 0 || isSecondOrFourthSaturday || hasGovtHoliday || isApr1BankClosing;
  const bankHolidayReason: DynamicOdiaDayInfo['bankHolidayReason'] = isApr1BankClosing
    ? {
        or: '୧ ଏପ୍ରିଲ ବ୍ୟାଙ୍କ ବାର୍ଷିକ ହିସାବ ବନ୍ଦ',
        hi: '1 अप्रैल वार्षिक बैंक लेखा बंदी',
        en: 'RBI Annual Bank Accounts Closing (Apr 1)'
      }
    : hasGovtHoliday
    ? {
        or: 'ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି (ଜାତୀୟ / ପର୍ବ)',
        hi: 'सरकारी एवं बैंक अवकाश (राष्ट्रीय / पर्व)',
        en: 'Bank & Government Holiday'
      }
    : isSecondOrFourthSaturday && satOrdinal === 2
    ? {
        or: '୨ୟ ଶନିବାର ବ୍ୟାଙ୍କ ଛୁଟି',
        hi: 'दूसरा शनिवार बैंक अवकाश',
        en: '2nd Saturday Bank Holiday (RBI Rule)'
      }
    : isSecondOrFourthSaturday && satOrdinal === 4
    ? {
        or: '୪ର୍ଥ ଶନିବାର ବ୍ୟାଙ୍କ ଛୁଟି',
        hi: 'चौथा शनिवार बैंक अवकाश',
        en: '4th Saturday Bank Holiday (RBI Rule)'
      }
    : weekday === 0
    ? {
        or: 'ରବିବାର ସାପ୍ତାହିକ ବ୍ୟାଙ୍କ ଛୁଟି',
        hi: 'रविवार साप्ताहिक बैंक अवकाश',
        en: 'Sunday Weekly Bank Holiday'
      }
    : undefined;

  // 5. Special Srimandir Jagannath Daily Besha Detection (Odisha Tradition Only — ZERO non-Odisha leakage!)
  if (isOdishaState && !isAdhikaMasa) {
  if (lunarMonthId === 'jyestha' && isPurnimaObservance) {
    jagannathBesha = {
      or: 'ଗଜାନନ (ହାତୀ) ବେଶ',
      hi: 'हाथी वेश (गजानन वेश)',
      en: 'Hati Besha (Elephant Attire)',
      descriptionOr: 'ସ୍ନାନ ପୂର୍ଣ୍ଣିମାରେ ୧୦୮ ସୁବର୍ଣ୍ଣ କଳସ ସ୍ନାନ ପରେ ଶ୍ରୀଜୀଉମାନେ ଗଣପତି ରୂପରେ ଭକ୍ତଙ୍କୁ ଦର୍ଶନ ଦିଅନ୍ତି।',
      descriptionHi: 'स्नान पूर्णिमा पर १०८ स्वर्ण कलशों से महास्नान के उपरांत श्रीजगन्नाथ जी गजानन रूप में दर्शन देते हैं।',
      descriptionEn: 'After 108-pot Snana Purnima ceremonial bath, the Holy Trinity grants darshan in Elephant (Gajanana) Attire.'
    };
  } else if (lunarMonthId === 'asadha' && rathaYatraRites() === 'suna') {
    jagannathBesha = {
      or: 'ମହାର୍ଘ ସୁନା ବେଶ (ରଥ ଉପରେ ବଡ଼ତଢ଼ାଉ ବେଶ)',
      hi: 'सुना वेश (स्वर्ण वेश - रथ पर)',
      en: 'Suna Besha (Golden Attire on Chariots)',
      descriptionOr: 'ବାହୁଡ଼ା ଯାତ୍ରା ପରେ ସିଂହଦ୍ୱାରରେ ରଥ ଉପରେ ସୁନା ଅଳଙ୍କାରରେ ମହାପ୍ରଭୁଙ୍କ ରାଜବେଶ ଦର୍ଶନ।',
      descriptionHi: 'बाहुड़ा यात्रा के बाद सिंहद्वार पर रथों के ऊपर दिव्य स्वर्ण आभूषणों में महाप्रभु का राजवेष दर्शन।',
      descriptionEn: 'Sacred Golden Attire adorned upon the Holy Trinity aboard their chariots outside Lions Gate.'
    };
  } else if (lunarMonthId === 'kartika' && isPurnimaObservance) {
    jagannathBesha = {
      or: 'ରାଜରାଜେଶ୍ୱର ସୁନା ବେଶ (ରତ୍ନସିଂହାସନ)',
      hi: 'राजराजेश्वर सुना वेश',
      en: 'Rajarajeshwara Suna Besha',
      descriptionOr: 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମାରେ ରତ୍ନସିଂହାସନ ଉପରେ ମହାପ୍ରଭୁଙ୍କ ରାଜକୀୟ ସ୍ୱର୍ଣ୍ଣ ଅଳଙ୍କାର ବେଶ।',
      descriptionHi: 'कार्तिक पूर्णिमा पर रत्नसिंहासन के ऊपर महाप्रभु का राजसी स्वर्ण वेश दर्शन।',
      descriptionEn: 'Royal golden ornament attire on the Ratnasimhasana during Kartika Purnima.'
    };
  } else if (lunarMonthId === 'kartika' && isShukla && isTithiObservanceToday(11)) {
    jagannathBesha = {
      or: 'ଲକ୍ଷ୍ମୀନାରାୟଣ ବେଶ (ପଞ୍ଚୁକ ୧ମ ଦିନ)',
      hi: 'लक्ष्मीनारायण वेश',
      en: 'Lakshmi Narayana Besha (Panchuka Day 1)',
      descriptionOr: 'ପବିତ୍ର ବଡ଼ ଏକାଦଶୀରେ ମହାପ୍ରଭୁଙ୍କ ସ୍ୱର୍ଣ୍ଣ ଶଙ୍ଖ, ଚକ୍ର, ଗଦା, ପଦ୍ମ ଧାରଣ ପୂର୍ବକ ନାରାୟଣ ବେଶ।',
      descriptionHi: 'देवोत्थान एकादशी (पंचुक प्रथम दिन) पर स्वर्ण शंख-चक्र-गदा-पद्म धारण कर लक्ष्मीनारायण वेश।',
      descriptionEn: 'First day of Kartika Panchuka in Lakshmi-Narayana Besha holding golden emblems.'
    };
  } else if (lunarMonthId === 'kartika' && isShukla && isTithiObservanceToday(12)) {
    jagannathBesha = {
      or: 'ବାଙ୍କଚୂଡ଼ ବେଶ (ପଞ୍ଚୁକ ୨ୟ ଦିନ)',
      hi: 'बांकचूड़ वेश',
      en: 'Bankachuda Besha (Panchuka Day 2)',
      descriptionOr: 'ଶ୍ରୀଜଗନ୍ନାଥ ଓ ବଳଭଦ୍ରଙ୍କ ମସ୍ତକରେ ଚନ୍ଦ୍ରିକା ସହିତ ସ୍ୱର୍ଣ୍ଣ ବାଙ୍କଚୂଳ ମଣ୍ଡନ।',
      descriptionHi: 'पंचुक द्वितीय दिन पर मस्तक में स्वर्ण चंद्रिका व बांकचूड़ मुकुट अलंकरण।',
      descriptionEn: 'Second day of Kartika Panchuka featuring the crescent Bankachuda golden crown.'
    };
  } else if (lunarMonthId === 'kartika' && isShukla && isTithiObservanceToday(13)) {
    jagannathBesha = {
      or: 'ତ୍ରିବିକ୍ରମ ବେଶ (ପଞ୍ଚୁକ ୩ୟ ଦିନ)',
      hi: 'त्रिविक्रम वेश',
      en: 'Tribikrama Besha (Panchuka Day 3)',
      descriptionOr: 'ବାମନ ଅବତାରର ବିଶ୍ୱରୂପ ସ୍ମୃତିରେ ମହାପ୍ରଭୁଙ୍କ ତ୍ରିବିକ୍ରମ ଅଳଙ୍କାର ବେଶ।',
      descriptionHi: 'पंचुक तृतीय दिन पर भगवान वामन के त्रिविक्रम स्वरूप की दिव्य स्वर्ण सज्जा।',
      descriptionEn: 'Third day of Kartika Panchuka commemorating Vamana Trivikrama form.'
    };
  } else if (lunarMonthId === 'kartika' && isShukla && isTithiObservanceToday(14)) {
    jagannathBesha = {
      or: 'ଲକ୍ଷ୍ମୀନୃସିଂହ ବେଶ (ପଞ୍ଚୁକ ୪ର୍ଥ ଦିନ)',
      hi: 'लक्ष्मीनृसिंह वेश',
      en: 'Lakshmi Nrusimha Besha (Panchuka Day 4)',
      descriptionOr: 'ବୈକୁଣ୍ଠପତି ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ନୃସିଂହ ରୂପରେ ଭୟଭଞ୍ଜନ ଅଭୟ ମୁଦ୍ରା ବେଶ।',
      descriptionHi: 'पंचुक चतुर्थ दिन (वैकुंठ चतुर्दशी) पर लक्ष्मीनृसिंह अभय वेश।',
      descriptionEn: 'Fourth day of Kartika Panchuka in fear-dispelling Lakshmi-Nrusimha Besha.'
    };
  } else if (lunarMonthId === 'magha' && isAmavasyaObservance) {
    jagannathBesha = {
      or: 'ତ୍ରିବେଣୀ ପଦ୍ମ ବେଶ',
      hi: 'पद्म वेश',
      en: 'Padma Besha (Lotus Flower Attire)',
      descriptionOr: 'ପଦ୍ମ ପୁଷ୍ପ ଓ ସୋଲ କାରୁକାର୍ଯ୍ୟରେ ସମ୍ପୂର୍ଣ୍ଣ ରତ୍ନସିଂହାସନ ପଦ୍ମବନରେ ପରିଣତ ହୁଏ।',
      descriptionHi: 'त्रिवेणी अमावस्या पर कमल पुष्पों एवं सोलह कलाओं से सुसज्जित पद्म वेश।',
      descriptionEn: 'Triveni Amavasya Lotus Flower (Padma) attire adorning the entire sanctum.'
    };
  } else if (lunarMonthId === 'magha' && isPurnimaObservance) {
    jagannathBesha = {
      or: 'ଗଜଉଦ୍ଧାରଣ ବେଶ',
      hi: 'गजउद्धारण वेश',
      en: 'Gajauddharana Besha',
      descriptionOr: 'ଶ୍ରୀହରିଙ୍କ ଗଜେନ୍ଦ୍ର ମୋକ୍ଷଣ ଲୀଳାର ଦିବ୍ୟ ସ୍ମୃତିରେ ଗରୁଡ଼ାରୂଢ଼ ଚତୁର୍ଭୁଜ ବେଶ।',
      descriptionHi: 'माघ पूर्णिमा पर गरुड़ारूढ़ चतुर्भुज गजेंद्र मोक्षण (गजोद्धारण) वेश।',
      descriptionEn: 'Magha Purnima Four-Armed Vishnu attire mounted on Garuda rescuing Gajendra.'
    };
  } else if (lunarMonthId === 'pausha' && isPurnimaObservance) {
    jagannathBesha = {
      or: 'ପୁଷ୍ୟାଭିଷେକ ରାଜାଧିରାଜ ବେଶ',
      hi: 'पुष्याभिषेक राजवेष',
      en: 'Pushyabhisheka Rajadhiraja Besha',
      descriptionOr: 'ମହାପ୍ରଭୁଙ୍କ ସିଂହାସନାରୋହଣ ରାଜ୍ୟାଭିଷେକ ମହୋତ୍ସବ।',
      descriptionHi: 'पौष पूर्णिमा पर महाप्रभु का राज्याभिषेक एवं सुवर्ण राजवेष।',
      descriptionEn: 'Pausha Purnima Royal Coronation (Rajadhiraja) golden attire inside Srimandir.'
    };
  } else if (lunarMonthId === 'phalguna' && isPurnimaObservance) {
    jagannathBesha = {
      or: 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ରାଜାଧିରାଜ ବେଶ',
      hi: 'दोल पूर्णिमा राजवेष',
      en: 'Dola Purnima Rajadhiraja Besha',
      descriptionOr: 'ଫଗୁ ଦଶମୀ ପରଠାରୁ ରାଜାଧିରାଜ ସ୍ୱର୍ଣ୍ଣ ବେଶ ଓ ଦୋଳବିମାନରେ ଦୋଳବେଦୀ ଯାତ୍ରା।',
      descriptionHi: 'फाल्गुन पूर्णिमा (दोल पूर्णिमा) पर महाप्रभु का स्वर्ण राजवेष एवं गुलाल लीला।',
      descriptionEn: 'Phalguna Dola Purnima royal golden attire celebrating spring festivities.'
    };
  } else if (lunarMonthId === 'baisakha' && isShukla && isTithiObservanceToday(3)) {
    jagannathBesha = {
      or: 'ଅକ୍ଷୟ ତୃତୀୟା ଚନ୍ଦନ ବେଶ',
      hi: 'चंदन वेश',
      en: 'Chandan Besha (Sandalwood Paste Attire)',
      descriptionOr: '୪୨ ଦିନବ୍ୟାପୀ ଶ୍ରୀଅଙ୍ଗରେ ଶୀତଳ ଚନ୍ଦନ, କର୍ପୂର ଓ କେଶର ଲେପନର ପବିତ୍ର ଶୁଭାରମ୍ଭ।',
      descriptionHi: 'अक्षय तृतीया से ४२ दिवसीय शीतल चंदन-कर्पूर लेपन वेश प्रारंभ।',
      descriptionEn: 'Akshaya Tritiya onset of the 42-day cooling sandalwood paste (Chandan) attire.'
    };
  }
  } // end Odisha-only Srimandir Besha

  // 6. Tithi Food Restrictions (ଖାଦ୍ୟ ନିଷେଧ)
  const foodRestrictionKey = tithiNumber === 30 ? 30 : ((tithiNumber - 1) % 15) + 1;
  const restriction = TITHI_FOOD_RESTRICTIONS[foodRestrictionKey] || {
    or: 'କୌଣସି ବିଶେଷ ନିଷେଧ ନାହିଁ (ଶୁଦ୍ଧ ସାତ୍ତ୍ୱିକ ଆହାର ଉତ୍ତମ)',
    en: 'No specific restrictions; sattvic food recommended'
  };

  // 7. Kala Bela & Vara Bela (Yamardha: the day, sunrise to sunset, in 8 equal parts)
  const daySpan = Math.max(360, sunsetMinutes - sunriseMinutes);
  const partDuration = daySpan / 8; // 8 parts of day (Yamardhas)

  // Yamardha numbers Sun..Sat, as printed in the Odia and Bengali almanacs and on Drik Panchang
  // (checked for 13–19 Dec 2026). Saturday has Kala Bela in the first and in the last part.
  // Amrita Bela / Mahendra Bela are not given: the almanacs print them from season tables, not from the weekday.
  const VARA_BELA_PARTS = [4, 7, 2, 5, 8, 3, 6];
  const KALA_BELA_PARTS = [[5], [2], [6], [3], [7], [4], [1, 8]];

  const partWindow = (part: number) => ({
    startMin: Math.round(sunriseMinutes + (part - 1) * partDuration),
    endMin: Math.round(sunriseMinutes + part * partDuration)
  });
  const kalaWindows = KALA_BELA_PARTS[weekday].map(partWindow);
  const kalaTexts = kalaWindows.map((w) => formatOdiaTimeWindow(w.startMin, w.endMin));
  const kalaWin = {
    or: kalaTexts.map((w) => w.or).join(', '),
    hi: kalaTexts.map((w) => w.hi).join(', '),
    en: kalaTexts.map((w) => w.en).join(', ')
  };
  const varaPart = partWindow(VARA_BELA_PARTS[weekday]);
  const varaWin = formatOdiaTimeWindow(varaPart.startMin, varaPart.endMin);

  const belas = {
    kalaBela: kalaWin.or,
    varaBela: varaWin.or,
    kalaBelaOr: kalaWin.or,
    varaBelaOr: varaWin.or,
    kalaBelaHi: kalaWin.hi,
    varaBelaHi: varaWin.hi,
    kalaBelaEn: kalaWin.en,
    varaBelaEn: varaWin.en
  };

  // Classical Advance Muhurtas & Timings Calculation
  const fifteenth = daySpan / 15;
  const abhijitStartM = Math.round(sunriseMinutes + 7 * fifteenth);
  const abhijitEndM = Math.round(sunriseMinutes + 8 * fifteenth);
  const abhijitWin = formatOdiaTimeWindow(abhijitStartM, abhijitEndM);

  // Brahma Muhurta = 14th Muhurta of prior night (yesterday sunset -> today sunrise) = 2/15 to 1/15 of Ratrimana before sunrise
  const prevSunsetMinutes = _globalTimeParse(prevSunTimes.sunset);
  const prevNightSpan = Math.max(360, (1440 - prevSunsetMinutes) + sunriseMinutes);
  const prevNightMuhurta = prevNightSpan / 15;
  const brahmaStartM = Math.round(sunriseMinutes - 2 * prevNightMuhurta);
  const brahmaEndM = Math.round(sunriseMinutes - prevNightMuhurta);
  const brahmaWin = formatOdiaTimeWindow(brahmaStartM, brahmaEndM);

  const godhuliStartM = Math.round(sunsetMinutes - 24);
  const godhuliEndM = Math.round(sunsetMinutes + 24);
  const godhuliWin = formatOdiaTimeWindow(godhuliStartM, godhuliEndM);

  // Vijaya Muhurta = 11th Muhurta of the 15-Muhurta day (sunrise + 10/15 to 11/15 of Dinamana)
  const vijayaStartM = Math.round(sunriseMinutes + 10 * fifteenth);
  const vijayaEndM = Math.round(sunriseMinutes + 11 * fifteenth);
  const vijayaWin = formatOdiaTimeWindow(vijayaStartM, vijayaEndM);

  const rahuParts = [8, 2, 7, 5, 6, 4, 3];
  const rahuStartM = Math.round(sunriseMinutes + (rahuParts[weekday] - 1) * partDuration);
  const rahuEndM = Math.round(sunriseMinutes + rahuParts[weekday] * partDuration);
  const rahuWin = formatOdiaTimeWindow(rahuStartM, rahuEndM);

  const yamaParts = [5, 4, 3, 2, 1, 7, 6];
  const yamaStartM = Math.round(sunriseMinutes + (yamaParts[weekday] - 1) * partDuration);
  const yamaEndM = Math.round(sunriseMinutes + yamaParts[weekday] * partDuration);
  const yamaWin = formatOdiaTimeWindow(yamaStartM, yamaEndM);

  const gulikaParts = [7, 6, 5, 4, 3, 2, 1];
  const gulikaStartM = Math.round(sunriseMinutes + (gulikaParts[weekday] - 1) * partDuration);
  const gulikaEndM = Math.round(sunriseMinutes + gulikaParts[weekday] * partDuration);
  const gulikaWin = formatOdiaTimeWindow(gulikaStartM, gulikaEndM);

  const advanceMuhurtas = {
    abhijit: { ...abhijitWin, startMin: abhijitStartM, endMin: abhijitEndM, isAuspicious: weekday !== 3 },
    brahmaMuhurta: { ...brahmaWin, startMin: brahmaStartM, endMin: brahmaEndM },
    godhuli: { ...godhuliWin, startMin: godhuliStartM, endMin: godhuliEndM },
    vijaya: { ...vijayaWin, startMin: vijayaStartM, endMin: vijayaEndM },
    rahuKaal: { ...rahuWin, startMin: rahuStartM, endMin: rahuEndM },
    yamaganda: { ...yamaWin, startMin: yamaStartM, endMin: yamaEndM },
    kalaBela: { ...kalaWin, ...kalaWindows[0], windows: kalaWindows },
    varaBela: { ...varaWin, ...varaPart },
    gulikaKaal: { ...gulikaWin, startMin: gulikaStartM, endMin: gulikaEndM }
  };

  // Dinamana (Day length) & Ratrimana (True night length = today's sunset -> tomorrow's sunrise) in Dandatmaka (ଘଟୀ:ପଳ) & Hours:Minutes
  const toHiDigits = (v: number | string) =>
    String(v).replace(/\d/g, (ch) => ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'][+ch]);
  const dinaH = Math.floor(daySpan / 60);
  const dinaM = daySpan % 60;
  // Halves go to the night (as on the first page), so day and night add up to 60 Ghati
  const dinaDandaTotalPalas = Math.ceil((daySpan / 24) * 60 - 0.5);
  const dinaDanda = Math.floor(dinaDandaTotalPalas / 60);
  const dinaPala = dinaDandaTotalPalas % 60;

  const nextCivilForNight = addCivilDays(civilParts, 1);
  const nextDaySunTimesForNight = calculateSunTimes(
    civilDate(nextCivilForNight.year, nextCivilForNight.month, nextCivilForNight.day),
    latitude,
    longitude,
    IST_OFFSET_MINUTES
  );
  const nextSunriseMinutes = _globalTimeParse(nextDaySunTimesForNight.sunrise);
  const ratriSpan = Math.max(360, (1440 - sunsetMinutes) + nextSunriseMinutes);
  const ratriH = Math.floor(ratriSpan / 60);
  const ratriM = ratriSpan % 60;
  const ratriDandaTotalPalas = Math.round((ratriSpan / 24) * 60);
  const ratriDanda = Math.floor(ratriDandaTotalPalas / 60);
  const ratriPala = ratriDandaTotalPalas % 60;

  const dinamana = {
    totalMinutes: daySpan,
    hours: dinaH,
    minutes: dinaM,
    danda: dinaDanda,
    pala: dinaPala,
    strOr: `${formatOdiaNum(dinaH.toString())} ଘଣ୍ଟା ${formatOdiaNum(dinaM.toString())} ମିନିଟ୍ (${formatOdiaNum(dinaDanda.toString())} ଘଟୀ ${formatOdiaNum(dinaPala.toString())} ପଳ)`,
    strHi: `${toHiDigits(dinaH)} घंटे ${toHiDigits(dinaM)} मिनट (${toHiDigits(dinaDanda)} घटी ${toHiDigits(dinaPala)} पल)`,
    strEn: `${dinaH}h ${dinaM}m (${dinaDanda} Ghati ${dinaPala} Pala)`
  };

  const ratrimana = {
    totalMinutes: ratriSpan,
    hours: ratriH,
    minutes: ratriM,
    danda: ratriDanda,
    pala: ratriPala,
    strOr: `${formatOdiaNum(ratriH.toString())} ଘଣ୍ଟା ${formatOdiaNum(ratriM.toString())} ମିନିଟ୍ (${formatOdiaNum(ratriDanda.toString())} ଘଟୀ ${formatOdiaNum(ratriPala.toString())} ପଳ)`,
    strHi: `${toHiDigits(ratriH)} घंटे ${toHiDigits(ratriM)} मिनट (${toHiDigits(ratriDanda)} घटी ${toHiDigits(ratriPala)} पल)`,
    strEn: `${ratriH}h ${ratriM}m (${ratriDanda} Ghati ${ratriPala} Pala)`
  };

  // 8. Active Panjika Edition Lookup (supports 6 Odisha + 8 Regional/Pan-India Panchang systems)
  // All editions anchor Tithi/Nakshatra instants to true astronomical Drik-Siddhanta (Chitra-Paksha Lahiri),
  // while differing by lunar-month reckoning (Purnimanta vs Amanta), Sankranti cutoff rule, and Shastric commentary.
  const edition = ALL_PANCHANG_EDITIONS.find(e => e.id === editionId) || ODIA_PANJIKA_EDITIONS[0];

  // 9. Real Astronomical Tithi Ending Time via Exact Ephemeris Bisection (IST Anchored!)
  const moonSunDiff = normalizeDegrees(planets.moon - planets.sun);
  const endTithiDate = findExactTithiEndInstant(sunriseDate, tithiNumber, moonSunDiff);
  const remainingTithiHours = (endTithiDate.getTime() - sunriseDate.getTime()) / 3600000;
  const endTithiMinutes = getIstClockMinutes(endTithiDate);
  const tithiEndHour = Math.floor(endTithiMinutes / 60);
  const tithiEndMin = endTithiMinutes % 60;
  const nextTithiNum = tithiNumber >= 30 ? 1 : tithiNumber + 1;
  const nextTithiIsShukla = nextTithiNum <= 15;
  const nextTithiNameOr = getOdiaTithiOnly(nextTithiNum);
  const curTithiNameOr = getOdiaTithiOnly(tithiNumber);
  const getHindiTithiOnly = (num: number): string => {
    if (num === 15) return 'पूर्णिमा';
    if (num === 30) return 'अमावस्या';
    const hiList = [
      'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
      'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
      'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
    ];
    return hiList[(num - 1) % 15] || 'प्रतिपदा';
  };
  const nextTithiNameHi = getHindiTithiOnly(nextTithiNum);
  const curTithiNameHi = getHindiTithiOnly(tithiNumber);

  const tithiEndClock = tithiEndHour * 60 + tithiEndMin;
  const isTithiAhoratra = remainingTithiHours >= 24;
  const endTithiIst = getIstCivilDateParts(endTithiDate);
  const tithiEndsNextDay =
    !isTithiAhoratra &&
    (endTithiIst.year !== civilParts.year || endTithiIst.month !== civilParts.month || endTithiIst.day !== civilParts.day);
  const nextTithiNameEn = nextTithiNum === 15 ? 'Purnima' : nextTithiNum === 30 ? 'Amavasya' : TITHI_NAMES[(nextTithiNum - 1) % 15];
  const tithiNextDayPrefixOr = tithiEndsNextDay ? 'ପରଦିନ ' : '';
  const tithiNextDayPrefixHi = tithiEndsNextDay ? 'अगले दिन ' : '';
  const tithiNextDayTagEn = tithiEndsNextDay ? ' (Next Day)' : '';
  const tithiTiming = {
    durationStrOr: isTithiAhoratra
      ? `${curTithiNameOr} ଅହୋରାତ୍ର ଭୋଗ (ପରବର୍ତ୍ତୀ ପ୍ରାତଃ ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ)`
      : `${curTithiNameOr} ${tithiNextDayPrefixOr}${minutesToOdiaTimeStr(tithiEndClock)} ପର୍ଯ୍ୟନ୍ତ, ତଦନ୍ତେ ${nextTithiNameOr}`,
    durationStrHi: isTithiAhoratra
      ? `${curTithiNameHi} अहोरात्र भोग (अगले सूर्योदय तक)`
      : `${tithiNextDayPrefixHi}${minutesToHindiTimeStr(tithiEndClock)} तक, उपरांत ${nextTithiNameHi}`,
    durationStrEn: isTithiAhoratra
      ? `Full day and night through next sunrise`
      : `Until ${minutesToTimeStr(tithiEndClock)}${tithiNextDayTagEn}, then ${nextTithiNameEn}`,
    endHour: tithiEndHour,
    endMinute: tithiEndMin,
    endsNextDay: tithiEndsNextDay || isTithiAhoratra,
    nextTithiKey: `${nextTithiIsShukla ? 'Shukla' : 'Krishna'} ${nextTithiNameEn}`
  };

  const isEarlyTithiChange = !tithiEndsNextDay && tithiEndHour < 12 && !isTithiAhoratra;
  const dominantTithiNumber = isEarlyTithiChange ? nextTithiNum : tithiNumber;
  const dominantTithiNameOr = isEarlyTithiChange ? nextTithiNameOr : curTithiNameOr;

  // 10. Real Astronomical Nakshatra Ending Time via Exact Ephemeris Bisection (IST Anchored!)
  const nakSpan = 360 / 27; // 13.333333
  const nakExact = planets.moon / nakSpan;
  const nakIndex = Math.floor(nakExact) % 27;
  const nakFrac = nakExact - Math.floor(nakExact);
  const pada = Math.floor(nakFrac * 4) + 1;
  const endNakDate = findExactNakshatraEndInstant(sunriseDate, nakIndex, planets.moon);
  const remainingNakHours = (endNakDate.getTime() - sunriseDate.getTime()) / 3600000;
  const endNakMinutes = getIstClockMinutes(endNakDate);
  const nakEndHour = Math.floor(endNakMinutes / 60);
  const nakEndMin = endNakMinutes % 60;
  const nextNakIndex = (nakIndex + 1) % 27;
  const curNakNameOr = NAKSHATRA_OR_MAP[NAKSHATRA_NAMES[nakIndex]] || NAKSHATRA_NAMES[nakIndex];
  const nextNakNameOr = NAKSHATRA_OR_MAP[NAKSHATRA_NAMES[nextNakIndex]] || NAKSHATRA_NAMES[nextNakIndex];
  const curNakNameHi = NAKSHATRA_HI_LIST[nakIndex] || NAKSHATRA_NAMES[nakIndex];
  const nextNakNameHi = NAKSHATRA_HI_LIST[nextNakIndex] || NAKSHATRA_NAMES[nextNakIndex];

  const nakEndClock = nakEndHour * 60 + nakEndMin;
  const isNakAhoratra = remainingNakHours >= 24;
  const endNakIst = getIstCivilDateParts(endNakDate);
  const nakEndsNextDay =
    !isNakAhoratra &&
    (endNakIst.year !== civilParts.year || endNakIst.month !== civilParts.month || endNakIst.day !== civilParts.day);
  const nextNakNameEn = NAKSHATRA_NAMES[nextNakIndex];
  const nakNextDayPrefixOr = nakEndsNextDay ? 'ପରଦିନ ' : '';
  const nakNextDayPrefixHi = nakEndsNextDay ? 'अगले दिन ' : '';
  const nakNextDayTagEn = nakEndsNextDay ? ' (Next Day)' : '';
  // The Pada is not named here: it is the Pada at sunrise, and beside the end of the whole
  // Nakshatra it read as if that Pada lasted till then.
  const nakshatraTiming = {
    durationStrOr: isNakAhoratra
      ? `${curNakNameOr} ଅହୋରାତ୍ର ଭୋଗ`
      : `${curNakNameOr} ${nakNextDayPrefixOr}${minutesToOdiaTimeStr(nakEndClock)} ପର୍ଯ୍ୟନ୍ତ, ତଦନ୍ତେ ${nextNakNameOr}`,
    durationStrHi: isNakAhoratra
      ? `${curNakNameHi} अहोरात्र`
      : `${nakNextDayPrefixHi}${minutesToHindiTimeStr(nakEndClock)} तक, उपरांत ${nextNakNameHi}`,
    durationStrEn: isNakAhoratra
      ? 'Full day and night'
      : `Until ${minutesToTimeStr(nakEndClock)}${nakNextDayTagEn}, then ${nextNakNameEn}`,
    endHour: nakEndHour,
    endMinute: nakEndMin,
    endsNextDay: nakEndsNextDay || isNakAhoratra,
    pada,
    nextNakshatraKey: nextNakNameEn
  };

  // 11. Planetary Positions (Surya & Chandra Sputa)
  const sunRashiIdx = Math.floor(sunDeg / 30);
  const moonRashiIdx = Math.floor(normalizeDegrees(planets.moon) / 30);
  const sunDegInRashi = formatDegreeMinute(sunDeg % 30);
  const moonDegInRashi = formatDegreeMinute(normalizeDegrees(planets.moon) % 30);

  const suryaRashiInfo = {
    rashiOr: RASHI_OR_MAP[sunRashiIdx].or,
    rashiHi: RASHI_OR_MAP[sunRashiIdx].hi,
    rashiEn: RASHI_OR_MAP[sunRashiIdx].en,
    degreesStrOr: sunDegInRashi.or,
    degreesStrEn: sunDegInRashi.en
  };

  const chandraRashiInfo = {
    rashiOr: RASHI_OR_MAP[moonRashiIdx].or,
    rashiHi: RASHI_OR_MAP[moonRashiIdx].hi,
    rashiEn: RASHI_OR_MAP[moonRashiIdx].en,
    degreesStrOr: moonDegInRashi.or,
    degreesStrEn: moonDegInRashi.en
  };

  // 12. Directional Travel Prohibitions (ଦିଗଶୂଳ ଓ ପ୍ରତିକାର)
  const digashula = DIGASHULA_DATA[weekday] || DIGASHULA_DATA[0];

  // 13. Tarabala & Chandrabala Summary
  const moonNakIdx = Math.floor(normalizeDegrees(planets.moon) / (360/27)) % 27;
  const NAKSHATRA_NAMES_OR_LIST = [
    'ଅଶ୍ୱିନୀ', 'ଭରଣୀ', 'କୃତ୍ତିକା', 'ରୋହିଣୀ', 'ମୃଗଶିରା', 'ଆର୍ଦ୍ରା',
    'ପୁନର୍ବସୁ', 'ପୁଷ୍ୟା', 'ଆଶ୍ଲେଷା', 'ମଘା', 'ପୂର୍ବାଫାଲ୍ଗୁନୀ', 'ଉତ୍ତରାଫାଲ୍ଗୁନୀ',
    'ହସ୍ତା', 'ଚିତ୍ରା', 'ସ୍ୱାତୀ', 'ବିଶାଖା', 'ଅନୁରାଧା', 'ଜ୍ୟେଷ୍ଠା',
    'ମୂଳା', 'ପୂର୍ବାଷାଢ଼ା', 'ଉତ୍ତରାଷାଢ଼ା', 'ଶ୍ରବଣା', 'ଧନିଷ୍ଠା', 'ଶତଭିଷା',
    'ପୂର୍ବାଭାଦ୍ରପଦ', 'ଉତ୍ତରାଭାଦ୍ରପଦ', 'ରେବତୀ'
  ];
  // Count from Janma Nakshatra J to Transit Moon M across all 3 Navatara Paryayas (27 stars):
  // ((M - J + 27) % 27) % 9 ∈ {1:Sampat, 3:Kshema, 5:Sadhaka, 7:Mitra, 8:ParamaMitra} -> 15 auspicious birth stars!
  const SHUBH_TARA_MOD9 = new Set([1, 3, 5, 7, 8]);
  const shubhNakIndices: number[] = [];
  for (let j = 0; j < 27; j++) {
    if (SHUBH_TARA_MOD9.has(((moonNakIdx - j + 27) % 27) % 9)) {
      shubhNakIndices.push(j);
    }
  }
  const shubhNaksForToday = shubhNakIndices.map(idx => NAKSHATRA_NAMES_OR_LIST[idx]);
  const tarabalaSummaryOr = `${shubhNaksForToday.join(', ')} ଜନ୍ମ ନକ୍ଷତ୍ରଧାରୀଙ୍କ ପାଇଁ ଶୁଭ ତାରାବଳ (ସମ୍ପତ୍, କ୍ଷେମ, ସାଧକ, ମିତ୍ର, ପରମମିତ୍ର)।`;
  // Auspicious Chandrabala houses from Natal Moon Rashi J_r to Transit Moon M_r: houses 1, 3, 6, 7, 10, 11 (0-based offsets 0, 2, 5, 6, 9, 10)
  // Therefore favorable natal rashis J_r satisfy J_r = (M_r - off + 12) % 12
  const auspiciousRashiOffsets = [0, 2, 5, 6, 9, 10];
  const auspiciousRashis = auspiciousRashiOffsets.map(off => RASHI_OR_MAP[(moonRashiIdx - off + 12) % 12].or);
  const chandrabalaSummaryOr = `${auspiciousRashis.join(', ')} ରାଶିଙ୍କ ପାଇଁ ଚନ୍ଦ୍ରବଳ ଅନୁକୂଳ ଓ ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧିଦାୟକ।`;

  // 14. Panjika Comparative Variation Notes
  let panjikaNotes: DynamicOdiaDayInfo['panjikaNotes'] = undefined;
  const stNames = getStateTrilingualName(effectiveState);
  if (editionId === 'amanta_west_south') {
    panjikaNotes = {
      or: `ଅମାନ୍ତ ପଞ୍ଚାଙ୍ଗ (${stNames.or}): ଅମାବାସ୍ୟାରେ ମାସ ସମାପ୍ତି ପଦ୍ଧତି ଅନୁଯାୟୀ ତିଥି, ପର୍ବ ଓ ବ୍ରତ ନିର୍ଣ୍ଣୀତ।`,
      hi: `अमांत पंचांग (${stNames.hi}): अमावस्यांत चंद्र मास परंपरा के अनुसार तिथि, व्रत व पर्व निर्धारित हैं।`,
      en: `Amanta Panchang (${stNames.en}): Lunar months end on Amavasya; sunrise Tithi and regional festivals computed from selected city coordinates.`
    };
  } else if (editionId === 'kashi_purnimanta') {
    panjikaNotes = {
      or: `ଉତ୍ତର ଭାରତ ପୂର୍ଣ୍ଣିମାନ୍ତ ପଞ୍ଚାଙ୍ଗ (${stNames.or}): ପୂର୍ଣ୍ଣିମାରେ ମାସ ସମାପ୍ତି ଓ ଉତ୍ତର-ଭାରତୀୟ ଉଦୟ-ତିଥି ପଦ୍ଧତି ଅନୁଯାୟୀ ଗଣିତ।`,
      hi: `उत्तर भारत पूर्णिमांत पंचांग (${stNames.hi}): पूर्णिमांत चंद्र मास एवं उत्तर-मध्य भारतीय उदया तिथि परंपरा पर आधारित।`,
      en: `North India Purnimanta Panchang (${stNames.en}): North/Central Indian Purnimanta lunar-month system anchored to local sunrise.`
    };
  } else if (editionId === 'tamil_thirukanitha') {
    panjikaNotes = {
      or: `ତାମିଲ ତିରୁକଣିତ ପଞ୍ଚାଙ୍ଗମ୍ (${stNames.or}): ସୂର୍ଯ୍ୟାସ୍ତ ସଂକ୍ରାନ୍ତି ନିୟମ, ଚିତ୍ତିରାଇ-ଥାଇ ସୌର ମାସ, ଗୌରୀ ନଲ୍ଲ ନେରମ୍ ଓ ତିରୁଭଲ୍ଲୁଭର ବର୍ଷ ଆଧାରିତ।`,
      hi: `तमिल तिरुकणित पंचांगम् (${stNames.hi}): सूर्यास्त संक्रांति नियम, गौरी नल्ल नेरम् एवं तिरुवल्लुवर वर्ष आधारित।`,
      en: `Tamil Thirukanitha Panchangam (${stNames.en}): Sunset Sankranti rule, Gowri Nalla Neram, and 60-year Samvatsara.`
    };
  } else if (editionId === 'kerala_kollavarsham') {
    panjikaNotes = {
      or: `କେରଳ କୋଲ୍ଲବର୍ଷମ୍ (${stNames.or}): ୧୮ ଘଟିକା ଅପରାହ୍ଣ ସଂକ୍ରାନ୍ତି ନିୟମ ଓ ଚିଙ୍ଗମ ୧ ନବବର୍ଷ ଅନୁଯାୟୀ ଗଣିତ।`,
      hi: `केरल कोल्लवर्षम् (${stNames.hi}): १८ घटी अपराह्न संक्रांति नियम एवं चिंगम १ मलयालम नववर्ष पर आधारित।`,
      en: `Malayalam Kollavarsham (${stNames.en}): Aparahna (18-Ghati) Sankranti cutoff rule and Chingam 1 Kollam Era reckoning.`
    };
  } else if (editionId === 'bengal_bangabda') {
    panjikaNotes = {
      or: `ବଙ୍ଗାଳୀ ପଞ୍ଜିକା (${stNames.or}): ମଧ୍ୟରାତ୍ରି ସଂକ୍ରାନ୍ତି ନିୟମ ଓ ୧ ବୈଶାଖ (ବଙ୍ଗାବ୍ଦ) ପରମ୍ପରା ଅନୁସାରେ ଗଣିତ।`,
      hi: `बंगाली पंजिका (${stNames.hi}): मध्यरात्रि संक्रांति नियम एवं १ बैशाख बंगाब्द परंपरा पर आधारित।`,
      en: `Bengali Panjika (${stNames.en}): Bengal midnight Sankranti rule and Bangabda solar era starting on Pohela Boishakh.`
    };
  } else if (editionId === 'assam_bhaskarabda') {
    panjikaNotes = {
      or: `ଅସମୀୟା ଭାସ୍କରାବ୍ଦ ପଞ୍ଜିକା (${stNames.or}): ୧ ବୋହାଗ (ରଙ୍ଗାଲି ବିହୁ) ନବବର୍ଷ ଓ ଭାସ୍କରାବ୍ଦ ଯୁଗ ଅନୁସାରେ ଗଣିତ।`,
      hi: `असमिया भास्कराब्द पंजिका (${stNames.hi}): १ बोहाग बिहू नववर्ष एवं भास्कराब्द संवत् आधारित।`,
      en: `Assamese Bhaskarabda Panjika (${stNames.en}): Starts 1 Bohag (Rongali Bihu) following the Eastern midnight Sankranti rule.`
    };
  } else if (editionId === 'punjab_bikrami') {
    panjikaNotes = {
      or: `ପଞ୍ଜାବୀ ବିକ୍ରମୀ ଓ ନାନକଶାହୀ (${stNames.or}): ସଙ୍ଗ୍ରାନ୍ଦ ନିୟମ, ୧ ଚେତ ନବବର୍ଷ ଓ ବୈସାଖୀ ସୌର ପଦ୍ଧତି ଅନୁଯାୟୀ ଗଣିତ।`,
      hi: `पंजाबी बिक्रमी एवं नानकशाही (${stNames.hi}): संग्रांद सूर्य संक्रांति एवं १ चेत नववर्ष पर आधारित।`,
      en: `Punjabi Bikrami & Nanakshahi (${stNames.en}): Sangrand civil-day Sankranti rule with 1 Chet New Year and Nanakshahi era.`
    };
  } else if (editionId === 'drik_all_india') {
    panjikaNotes = {
      or: `ସର୍ବଭାରତୀୟ ଦୃକ୍ ପଞ୍ଚାଙ୍ଗ (${stNames.or}): ଚିତ୍ରା-ପକ୍ଷ ଲାହିଡ଼ୀ ଅୟନାଂଶ ଓ ପ୍ରକୃତ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମାରୁ ଗଣିତ।`,
      hi: `अखिल भारतीय दृक पंचांग (${stNames.hi}): चित्रा-पक्ष लाहिड़ी अयनांश एवं स्थानीय अक्षांश-देशांतर पर आधारित सटीक गणना।`,
      en: `All-India Drik Panchang (${stNames.en}): Chitra-Paksha Lahiri Ayanamsa & exact local coordinates determine sunrise, Tithi, and regional holidays.`
    };
  } else {
    panjikaNotes = {
      or: 'ଓଡ଼ିଆ ପାଞ୍ଜି ପଦ୍ଧତି: ପୂର୍ଣ୍ଣିମାନ୍ତ ଚାନ୍ଦ୍ର ମାସ, ସଂକ୍ରାନ୍ତିରୁ ସୌର ମାସ; ସବୁ ସମୟ ଆପଣଙ୍କ ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟରୁ ଗଣିତ।',
      hi: 'ओड़िया पंचांग पद्धति: पूर्णिमांत चंद्र मास, संक्रांति से सौर मास; सभी समय आपकी जगह के सूर्योदय से निकाले गए।',
      en: 'Odia Panji tradition: Purnimanta lunar months, solar months from Sankranti; every time is worked out from the sunrise of your place.'
    };
  }

  // 6 Ritus of the eastern solar calendars (Odisha, Bengal, Assam): Baisakha is the first month of summer
  const RITU_MAP: Array<{ or: string; hi: string; en: string }> = [
    { or: 'ଗ୍ରୀଷ୍ମ ଋତୁ', hi: 'ग्रीष्म ऋतु', en: 'Summer' }, // 0: Baisakha
    { or: 'ଗ୍ରୀଷ୍ମ ଋତୁ', hi: 'ग्रीष्म ऋतु', en: 'Summer' }, // 1: Jyestha
    { or: 'ବର୍ଷା ଋତୁ', hi: 'वर्षा ऋतु', en: 'Monsoon' },  // 2: Asadha
    { or: 'ବର୍ଷା ଋତୁ', hi: 'वर्षा ऋतु', en: 'Monsoon' },  // 3: Sravana
    { or: 'ଶରତ ଋତୁ', hi: 'शरद ऋतु', en: 'Autumn' },   // 4: Bhadrava
    { or: 'ଶରତ ଋତୁ', hi: 'शरद ऋतु', en: 'Autumn' },   // 5: Ashwina
    { or: 'ହେମନ୍ତ ଋତୁ', hi: 'हेमंत ऋतु', en: 'Pre-Winter' }, // 6: Kartika
    { or: 'ହେମନ୍ତ ଋତୁ', hi: 'हेमंत ऋतु', en: 'Pre-Winter' }, // 7: Margasira
    { or: 'ଶୀତ ଋତୁ', hi: 'शीत ऋतु', en: 'Winter' },      // 8: Pausha
    { or: 'ଶୀତ ଋତୁ', hi: 'शीत ऋतु', en: 'Winter' },      // 9: Magha
    { or: 'ବସନ୍ତ ଋତୁ', hi: 'बसंत ऋतु', en: 'Spring' },  // 10: Phalguna
    { or: 'ବସନ୍ତ ଋତୁ', hi: 'बसंत ऋतु', en: 'Spring' }   // 11: Chaitra
  ];
  // Everywhere else Chaitra + Vaishakha = Vasanta … Margashirsha + Pausha = Hemanta, Magha + Phalguna = Shishira
  // (by the lunar month shown); Tamil Nadu and Kerala count the same six from the solar month Chithirai / Medam.
  const SHASTRIC_RITUS: Array<{ or: string; hi: string; en: string }> = [
    { or: 'ବସନ୍ତ ଋତୁ', hi: 'बसंत ऋतु', en: 'Spring' },
    { or: 'ଗ୍ରୀଷ୍ମ ଋତୁ', hi: 'ग्रीष्म ऋतु', en: 'Summer' },
    { or: 'ବର୍ଷା ଋତୁ', hi: 'वर्षा ऋतु', en: 'Monsoon' },
    { or: 'ଶରତ ଋତୁ', hi: 'शरद ऋतु', en: 'Autumn' },
    { or: 'ହେମନ୍ତ ଋତୁ', hi: 'हेमंत ऋतु', en: 'Pre-Winter' },
    { or: 'ଶିଶିର ଋତୁ', hi: 'शिशिर ऋतु', en: 'Winter' },
  ];
  const rituInfo = isOdishaState || ['West Bengal', 'Tripura', 'Assam', 'Andaman and Nicobar Islands'].includes(effectiveState)
    ? RITU_MAP[solarRashiIdx] || RITU_MAP[0]
    : ['Tamil Nadu', 'Puducherry', 'Kerala', 'Lakshadweep'].includes(effectiveState)
      ? SHASTRIC_RITUS[Math.floor(solarRashiIdx / 2)]
      : SHASTRIC_RITUS[Math.floor(((displayLunarMonthIdx + 1) % 12) / 2)];

  const odiaEraForDay = isOdishaState
    ? getGajapatiAnkaAndAmli(
        civilParts.year,
        civilParts.month,
        lunarMonthObj.id,
        isShukla,
        tithiNumber,
        isAdhikaMasa
      )
    : undefined;

  const regionalCalendar = calculateRegionalCalendarInfo({
    civilParts,
    weekdayIdx: weekday,
    lat: latitude,
    lon: longitude,
    sunriseMinutes,
    sunsetMinutes,
    stateEn: effectiveState,
    editionId,
    amantaMonthIdx: prevAma.rashiIdx,
    purnimantaMonthIdx: lunarMonthIdx,
    isAdhikaMasa,
    isShukla,
    tithiNumber,
    lunarMonthName,
    isChaitraNewYearToday: lunarMonthId === 'chaitra' && !isAdhikaMasa && isShuklaPratipadaToday,
    ankaNumber: odiaEraForDay?.ankaNumber,
    amliYear: odiaEraForDay?.amliYear,
  });

  // Align Kshaya / Viddha Ekadashi days where the canonical Ekadashi Vrata festival falls on Dashami/Dwadashi sunrise
  const ekadashiFestHit = festivals.find(
    (f) =>
      /ekadashi/i.test(f.id) ||
      /ekadashi/i.test(f.nameEn) ||
      f.nameOr.includes('ଏକାଦଶୀ') ||
      f.nameHi.includes('एकादशी')
  );
  const effectiveIsEkadashi = isEkadashi || Boolean(ekadashiFestHit);
  const effectiveEkadashiName =
    ekadashiName ||
    (ekadashiFestHit
      ? { or: ekadashiFestHit.nameOr, hi: ekadashiFestHit.nameHi, en: ekadashiFestHit.nameEn }
      : undefined);

  const dayResult: DynamicOdiaDayInfo = {
    date,
    dateStr: `${civilParts.year}-${String(civilParts.month + 1).padStart(2, '0')}-${String(civilParts.day).padStart(2, '0')}`,
    rituInfo,
    dayOfMonth: civilParts.day,
    gregorianMonth: civilParts.month,
    gregorianYear: civilParts.year,
    weekdayIdx: weekday,
    stateEn: effectiveState,
    odiaSolarMonth,
    odiaSolarDay,
    isSankranti,
    sankrantiName,
    sankrantiPunyakala,
    panjika,
    lunarMonthId: lunarMonthObj.id,
    amantaMonthIdx: prevAma.rashiIdx,
    displayLunarMonthId: displayLunarMonthObj.id,
    isAdhikaMasa,
    lunarMonthName,
    tithiNumber,
    isShukla,
    isPurnima: isPurnima || isPurnimaObservance,
    isAmavasya: isAmavasya || isAmavasyaObservance,
    isEkadashi: effectiveIsEkadashi,
    ekadashiName: effectiveEkadashiName,
    isPradosha,
    dominantTithiNumber,
    dominantTithiNameOr,
    isEarlyTithiChange,
    jagannathBesha,
    festivals,
    isBankHoliday,
    isSecondOrFourthSaturday,
    bankHolidayReason,
    foodRestrictionOr: restriction.or,
    foodRestrictionEn: restriction.en,
    belas,
    edition,
    tithiTiming,
    nakshatraTiming,
    suryaRashiInfo,
    chandraRashiInfo,
    digashula,
    tarabalaSummaryOr,
    chandrabalaSummaryOr,
    advanceMuhurtas,
    dinamana,
    ratrimana,
    panjikaNotes,
    regionalCalendar
  };

  // Lazy memoized getters for heavy per-day deep astrology structures:
  // Eliminates ~95% redundant CPU trig calculations across 30 non-selected calendar cells & 365-day scans
  // while remaining 100% transparent & API-identical on first access!
  let _navagrahaSputa: NavagrahaSputa | undefined;
  let _choghadiya: ReturnType<typeof calculateChoghadiya> | undefined;
  let _planetaryHoras: PlanetaryHoraSlot[] | undefined;
  let _ghataChakra: RashiGhataInfo[] | undefined;
  let _dailyLagnas: DailyLagnaInfo[] | undefined;
  let _sankalpa: VedicSankalpaData | undefined;

  Object.defineProperties(dayResult, {
    navagrahaSputa: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_navagrahaSputa) _navagrahaSputa = calculateNavagrahaSputa(sunriseDate);
        return _navagrahaSputa;
      },
      set(v) { _navagrahaSputa = v; }
    },
    choghadiya: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_choghadiya) _choghadiya = calculateChoghadiya(sunriseMinutes, sunsetMinutes, weekday, undefined, nextSunriseMinutes);
        return _choghadiya;
      },
      set(v) { _choghadiya = v; }
    },
    planetaryHoras: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_planetaryHoras) _planetaryHoras = calculatePlanetaryHoras(sunriseMinutes, sunsetMinutes, weekday, undefined, nextSunriseMinutes);
        return _planetaryHoras;
      },
      set(v) { _planetaryHoras = v; }
    },
    ghataChakra: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_ghataChakra) _ghataChakra = calculateGhataChakra(moonRashiIdx, weekday, tithiNumber, moonNakIdx);
        return _ghataChakra;
      },
      set(v) { _ghataChakra = v; }
    },
    dailyLagnas: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_dailyLagnas) _dailyLagnas = calculateDailyLagnas(date, latitude, longitude, sunriseMinutes);
        return _dailyLagnas;
      },
      set(v) { _dailyLagnas = v; }
    },
    currentLagna: {
      enumerable: true,
      configurable: true,
      get() {
        return dayResult.dailyLagnas?.find(l => l.isCurrent);
      }
    },
    sankalpa: {
      enumerable: true,
      configurable: true,
      get() {
        if (!_sankalpa) {
          const stLabel = getStateTrilingualName(effectiveState);
          const defaultCity = isOdishaState
            ? ODISHA_CITIES.find(c => Math.abs(c.lat - latitude) < 0.3 && Math.abs(c.lon - longitude) < 0.3) || ODISHA_CITIES[0]
            : {
                id: effectiveState.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                nameOr: stLabel.or,
                nameHi: stLabel.hi,
                nameEn: stLabel.en,
                lat: latitude,
                lon: longitude,
                districtOr: stLabel.or,
                stateEn: effectiveState,
              };
          _sankalpa = generateVedicSankalpa(dayResult, defaultCity);
        }
        return _sankalpa;
      },
      set(v) { _sankalpa = v; }
    }
  });

  if (odiaDayCache.size >= ODIA_DAY_CACHE_MAX) {
    const oldestKey = odiaDayCache.keys().next().value;
    if (oldestKey) odiaDayCache.delete(oldestKey);
  }
  odiaDayCache.set(cacheKey, dayResult);

  return dayResult;
}

function timeStringToMinutes(timeStr: string): number {
  if (!timeStr) return 360;
  const parts = timeStr.split(/[: ]/);
  let h = parseInt(parts[0], 10) || 6;
  const m = parseInt(parts[1], 10) || 0;
  const isPM = timeStr.includes('PM');
  if (isPM && h !== 12) h += 12;
  if (!isPM && h === 12) h = 0;
  return h * 60 + m;
}

function minutesToTimeStr(totalMinutes: number): string {
  let m = Math.round(totalMinutes) % 1440;
  if (m < 0) m += 1440;
  const h = Math.floor(m / 60);
  const mins = m % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')} ${period}`;
}


// ==========================================
// SHUBHA MUHURTA ENGINE & SACRED PANJIKA DATA
// ==========================================

export interface ShubhaMuhurta {
  id: string;
  type: SamskaraKind;
  typeOr: string;
  typeHi: string;
  typeEn: string;
  date: Date;
  dateStr: string; // YYYY-MM-DD
  dayOfWeekOr: string;
  dayOfWeekHi: string;
  dayOfWeekEn: string;
  odiaSolarDate: string; // e.g. ୧୫ ବୈଶାଖ
  solarDateHi?: string; // e.g. १५ वैशाख
  solarDateEn?: string; // e.g. 15 Baisakha
  tithiNameOr: string;
  tithiNameHi?: string;
  tithiNameEn: string;
  nakshatraNameOr: string;
  nakshatraNameHi?: string;
  nakshatraNameEn: string;
  shubhaLagna: string;
  shubhaLagnaHi?: string;
  shubhaLagnaEn?: string;
  timeWindow: string;
  timeWindowHi?: string;
  timeWindowEn?: string;
  /** Minutes from 00:00 IST of `date` at which the shown time ends (over 1440: after midnight). */
  endMinutes?: number;
  significanceOr: string;
  significanceHi: string;
  significanceEn: string;
}

const LAGNA_NATURE_I18N: Record<'chara' | 'sthira' | 'dwiswabhava', { hi: string; en: string }> = {
  chara: { hi: 'चर', en: 'Movable' },
  sthira: { hi: 'स्थिर', en: 'Fixed' },
  dwiswabhava: { hi: 'द्विस्वभाव', en: 'Dual' }
};

/**
 * Find a Lagna of the wanted nature inside the day's good window (minutes of the IST day; may pass
 * midnight) and give the part of it that lies in the window. Without one, the whole window is given
 * with the Lagna that covers most of it.
 */
function findAuspiciousLagnaWindow(
  dailyLagnas: DailyLagnaInfo[] | undefined,
  requiredNatures: string[], // e.g., ['sthira'] or ['chara', 'dwiswabhava']
  from: number,
  to: number,
  nextDayOfMonth: number
): {
  /** Minutes of the IST day at which the shown time ends. */
  endMinutes: number;
  shubhaLagna: string;
  shubhaLagnaHi: string;
  shubhaLagnaEn: string;
  timeWindow: string;
  timeWindowHi: string;
  timeWindowEn: string;
} {
  const inWindow = (dailyLagnas || [])
    .map((l) => ({ l, start: Math.max(from, l.startMinutes), end: Math.min(to, l.endMinutes) }))
    .filter((x) => x.end - x.start > 0);
  const fits = inWindow.filter((x) => requiredNatures.includes(x.l.nature) && x.end - x.start >= 30);
  // Prefer a start between 6 AM and 10 PM
  const practical = fits.find((x) => x.start % 1440 >= 360 && x.start % 1440 < 1320) || fits[0];
  const chosen = practical || [...inWindow].sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  const time = practical ? formatOdiaTimeWindow(practical.start, practical.end) : formatOdiaTimeWindow(from, to);
  // After midnight it is the next date: say which one, and whether the whole time or only its end is there.
  const endMinutes = practical ? practical.end : to;
  const late = endMinutes > 1440;
  const whole = (practical ? practical.start : from) >= 1440;
  const times = {
    endMinutes,
    timeWindow: late ? `${time.or} (${formatOdiaNum(nextDayOfMonth)} ତାରିଖ${whole ? '' : 'ରେ ଶେଷ'})` : time.or,
    timeWindowHi: late ? `${time.hi} (${formatDevanagariNum(nextDayOfMonth)} तारीख${whole ? '' : ' को समाप्त'})` : time.hi,
    timeWindowEn: late ? `${time.en} (${whole ? 'on' : 'ends on'} date ${nextDayOfMonth})` : time.en
  };
  if (!chosen) return { shubhaLagna: 'ଅନୁପଲବ୍ଧ', shubhaLagnaHi: 'अनुपलब्ध', shubhaLagnaEn: 'Unavailable', ...times };
  const natureInfo = LAGNA_NATURE_I18N[chosen.l.nature] || { hi: 'शुभ', en: 'Auspicious' };
  return {
    shubhaLagna: `${chosen.l.rashiNameOr} ଲଗ୍ନ (${chosen.l.natureOr})`,
    shubhaLagnaHi: `${chosen.l.rashiNameHi} लग्न (${natureInfo.hi})`,
    shubhaLagnaEn: `${chosen.l.rashiNameEn} Lagna (${natureInfo.en})`,
    ...times
  };
}

const MORE_MUHURTA_KINDS: ReadonlyArray<Pick<ShubhaMuhurta, 'type' | 'typeOr' | 'typeHi' | 'typeEn' | 'significanceOr' | 'significanceHi' | 'significanceEn'>> = [
  {
    type: 'sampatti', typeOr: 'ଜମି / ଘର କିଣା', typeHi: 'ज़मीन / मकान ख़रीद', typeEn: 'Buying land or a house',
    significanceOr: 'ଜମି ବା ଘର କିଣିବା ଓ ରେଜିଷ୍ଟ୍ରି ପାଇଁ ଶୁଭ ସମୟ।', significanceHi: 'ज़मीन या मकान की ख़रीद और रजिस्ट्री के लिए शुभ समय।', significanceEn: 'Good time to buy and register land or a house.'
  },
  {
    type: 'mundana', typeOr: 'ମୁଣ୍ଡନ (ଚୂଡ଼ାକରଣ)', typeHi: 'मुंडन (चूड़ाकरण)', typeEn: 'First haircut (Mundan)',
    significanceOr: 'ଶିଶୁର ପ୍ରଥମ ମୁଣ୍ଡନ ପାଇଁ ଶୁଭ ସମୟ।', significanceHi: 'शिशु के पहले मुंडन के लिए शुभ समय।', significanceEn: "Good time for the child's first haircut."
  },
  {
    type: 'karnavedha', typeOr: 'କର୍ଣ୍ଣବେଧ', typeHi: 'कर्णवेध', typeEn: 'Ear piercing (Karnavedha)',
    significanceOr: 'ଶିଶୁର କାନ ଫୋଡ଼ିବା ପାଇଁ ଶୁଭ ସମୟ।', significanceHi: 'शिशु के कान छिदवाने के लिए शुभ समय।', significanceEn: "Good time to pierce the child's ears."
  },
];

export function calculateMonthMuhurtas(
  year: number,
  month: number, // 0-indexed (0=Jan ... 11=Dec)
  lat: number = 19.8135,
  lon: number = 85.8312,
  editionId: string = 'kohinoor',
  precomputedMonthDays?: DynamicOdiaDayInfo[],
  stateEn?: string
): ShubhaMuhurta[] {
  const list: ShubhaMuhurta[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const WEEKDAY_NAMES_MAP = [
    { or: 'ରବିବାର', hi: 'रविवार', en: 'Sunday' },
    { or: 'ସୋମବାର', hi: 'सोमवार', en: 'Monday' },
    { or: 'ମଙ୍ଗଳବାର', hi: 'मंगलवार', en: 'Tuesday' },
    { or: 'ବୁଧବାର', hi: 'बुधवार', en: 'Wednesday' },
    { or: 'ଗୁରୁବାର', hi: 'गुरुवार', en: 'Thursday' },
    { or: 'ଶୁକ୍ରବାର', hi: 'शुक्रवार', en: 'Friday' },
    { or: 'ଶନିବାର', hi: 'शनिवार', en: 'Saturday' }
  ];

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d);
    const dayInfo =
      precomputedMonthDays?.[d - 1]?.dayOfMonth === d
        ? precomputedMonthDays[d - 1]
        : calculateOdiaCalendarDay(dt, lat, lon, editionId, stateEn);
    const panjika = dayInfo.panjika;
    const weekday = dayInfo.weekdayIdx; // IST-anchored 0=Sun..6=Sat
    const isOdishaMuhurta = !stateEn || stateEn === 'Odisha';
    const odiaSolarDate = isOdishaMuhurta
      ? `${formatOdiaNum(dayInfo.odiaSolarDay)} ${dayInfo.odiaSolarMonth.nameOr}`
      : dayInfo.regionalCalendar?.isSolarPrimary
      ? dayInfo.regionalCalendar.fullDateLine.or
      : dayInfo.lunarMonthName.or;
    const dateStr = dayInfo.dateStr;
    const dayName = WEEKDAY_NAMES_MAP[weekday];
    const solarDateHi = isOdishaMuhurta
      ? `${formatDevanagariNum(dayInfo.odiaSolarDay)} ${dayInfo.odiaSolarMonth.nameHi}`
      : dayInfo.regionalCalendar?.isSolarPrimary
      ? dayInfo.regionalCalendar.fullDateLine.hi
      : dayInfo.lunarMonthName.hi;
    const solarDateEn = isOdishaMuhurta
      ? `${dayInfo.odiaSolarDay} ${dayInfo.odiaSolarMonth.nameEn}`
      : dayInfo.regionalCalendar?.isSolarPrimary
      ? dayInfo.regionalCalendar.fullDateLine.en
      : dayInfo.lunarMonthName.en;
    const commonDayFields = {
      date: dt,
      dateStr,
      dayOfWeekOr: dayName.or,
      dayOfWeekHi: dayName.hi,
      dayOfWeekEn: dayName.en,
      odiaSolarDate,
      solarDateHi,
      solarDateEn
    };

    const civil = { year: dt.getFullYear(), month: dt.getMonth(), day: dt.getDate() };
    const midnight = istInstantFromTotalMinutes(civil, 0).getTime();
    const sunriseMin = timeStringToMinutes(panjika.sunrise);
    const amantaMonth = dayInfo.amantaMonthIdx;
    const windows = samskaraWindows({
      sunrise: midnight + sunriseMin * 60000,
      sunset: midnight + timeStringToMinutes(panjika.sunset) * 60000,
      nextSunrise: midnight + (sunriseMin + 1440) * 60000,
      weekday,
      isAdhikaMasa: !!dayInfo.isAdhikaMasa,
      isChaturmas: isChaturmasDay(amantaMonth, panjika.tithi.number),
      isPitruPaksha: isPitruPakshaDay(amantaMonth, panjika.tithi.number),
      almanac: localAlmanacOf(stateEn || resolveStateFromCoordinatesSync(lat, lon)),
      amantaMonth,
      lagnas: dayInfo.dailyLagnas?.map((l) => ({ sign: l.rashiIdx, from: midnight + l.startMinutes * 60000, to: midnight + l.endMinutes * 60000 }))
    });
    /** Tithi, nakshatra, Lagna and time of the good window (not of sunrise). */
    const windowFields = (w: SamskaraWindow, natures: string[]) => {
      const shukla = w.tithi <= 15;
      const nakshatraName = NAKSHATRA_NAMES[w.nakshatra];
      return {
        tithiNameOr: `${shukla ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ'} ${getOdiaTithiOnly(w.tithi)}`,
        tithiNameHi: `${shukla ? 'शुक्ल' : 'कृष्ण'} ${getHindiTithiOnly(w.tithi)}`,
        tithiNameEn: w.tithi === 30 ? 'Amavasya' : `${shukla ? 'Shukla' : 'Krishna'} ${TITHI_NAMES[(w.tithi - 1) % 15]}`,
        nakshatraNameOr: NAKSHATRA_OR_MAP[nakshatraName] || nakshatraName,
        nakshatraNameHi: NAKSHATRA_HI_MAP[nakshatraName] || nakshatraName,
        nakshatraNameEn: nakshatraName,
        ...findAuspiciousLagnaWindow(dayInfo.dailyLagnas, natures, Math.ceil((w.from - midnight) / 60000), Math.floor((w.to - midnight) / 60000), new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 1).getDate())
      };
    };

    // 1. Vivaha (ବିବାହ ମୁହୂର୍ତ୍ତ)
    if (windows.vivaha) {
      list.push({
        id: `vivaha_${dateStr}`,
        type: 'vivaha',
        typeOr: 'ବିବାହ ମୁହୂର୍ତ୍ତ',
        typeHi: 'विवाह मुहूर्त',
        typeEn: 'Marriage Muhurta',
        ...commonDayFields,
        ...windowFields(windows.vivaha, ['sthira', 'dwiswabhava']),
        significanceOr: `ଶୁଦ୍ଧ ଗୋଧୂଳି ଓ ଶୁଭ ଲଗ୍ନରେ ପାଣିଗ୍ରହଣ ଅନୁକୂଳ। ଗୁରୁ-ଶୁକ୍ର ଶୁଦ୍ଧି ପ୍ରାପ୍ତ।`,
        significanceHi: 'विवाह संस्कार हेतु श्रेष्ठ लग्न व नक्षत्र संयोग। गुरु-शुक्र उदित एवं शुद्ध।',
        significanceEn: 'Good time for a marriage: Guru and Shukra are visible, and the Tithi, nakshatra and Lagna suit.'
      });
    }

    // 2. Bratopanayana (ବ୍ରତୋପନୟନ / ବ୍ରତଘର)
    if (windows.bratopanayana) {
      list.push({
        id: `brato_${dateStr}`,
        type: 'bratopanayana',
        typeOr: 'ବ୍ରତୋପନୟନ (ବ୍ରତଘର)',
        typeHi: 'उपनयन (जनेऊ) संस्कार',
        typeEn: 'Sacred Thread (Upanayana)',
        ...commonDayFields,
        ...windowFields(windows.bratopanayana, ['chara', 'dwiswabhava']),
        significanceOr: 'ଉତ୍ତରାୟଣ ପୂଣ୍ୟ କାଳରେ ଗାୟତ୍ରୀ ଦୀକ୍ଷା ଓ ଯଜ୍ଞୋପବୀତ ଧାରଣ ପାଇଁ ଅତୀବ ପ୍ରଶସ୍ତ।',
        significanceHi: 'गायत्री दीक्षा व यज्ञोपवीत धारण हेतु शुभ वेला।',
        significanceEn: 'Auspicious time for sacred thread ceremony and Gayatri initiation during Uttarayana.'
      });
    }

    // 3. Gruha Pravesha (ଗୃହପ୍ରବେଶ)
    if (windows.gruhapravesha) {
      list.push({
        id: `gruha_${dateStr}`,
        type: 'gruhapravesha',
        typeOr: 'ଗୃହପ୍ରବେଶ / ବାସ୍ତୁପୂଜା',
        typeHi: 'गृह प्रवेश / वास्तु पूजा',
        typeEn: 'Housewarming (Gruha Pravesha)',
        ...commonDayFields,
        ...windowFields(windows.gruhapravesha, ['sthira']),
        significanceOr: 'ସ୍ଥିର ଲଗ୍ନରେ ବାସ୍ତୁ ଶାନ୍ତି ଓ ଗୃହପ୍ରବେଶ ଦ୍ୱାରା ଅଖଣ୍ଡ ସୁଖ, ସମୃଦ୍ଧି ପ୍ରାପ୍ତି ହୁଏ।',
        significanceHi: 'स्थिर लग्न में गृह प्रवेश से सुख-शांति व समृद्धि की प्राप्ति होती है।',
        significanceEn: 'Bestows peace and perpetual family harmony with Vastu Shanti and Sthira Lagna.'
      });
    }

    // 4. Vahana (ଯାନବାହନ କ୍ରୟ)
    if (windows.vahana) {
      list.push({
        id: `vahana_${dateStr}`,
        type: 'vahana',
        typeOr: 'ଯାନବାହନ କ୍ରୟ ମୁହୂର୍ତ୍ତ',
        typeHi: 'वाहन क्रय मुहूर्त',
        typeEn: 'Vehicle Purchase Muhurta',
        ...commonDayFields,
        ...windowFields(windows.vahana, ['chara', 'dwiswabhava']),
        significanceOr: 'ଶୁଭ ଲଗ୍ନ ଓ ମୁହୂର୍ତ୍ତରେ ଯାନବାହନ କ୍ରୟ ଓ ପୂଜନ କଲେ ଯାତ୍ରା ସୁରକ୍ଷିତ ଓ ମଙ୍ଗଳମୟ ରହେ।',
        significanceHi: 'शुभ लग्न व मुहूर्त में वाहन क्रय करना सुरक्षित यात्रा व समृद्धि प्रदान करता है।',
        significanceEn: 'Purchasing a vehicle during this auspicious Lagna & Muhurta promotes safety and prosperity.'
      });
    }

    // 5. Vyavasaya (ବ୍ୟବସାୟ ଶୁଭାରମ୍ଭ / ଦୋକାନ ପ୍ରତିଷ୍ଠା)
    if (windows.vyavasaya) {
      list.push({
        id: `vyavasaya_${dateStr}`,
        type: 'vyavasaya',
        typeOr: 'ବ୍ୟବସାୟ ଶୁଭାରମ୍ଭ (ଦୋକାନ ଉଦ୍‌ଘାଟନ)',
        typeHi: 'व्यापार शुभारंभ मुहूर्त',
        typeEn: 'Business Launch Muhurta',
        ...commonDayFields,
        ...windowFields(windows.vyavasaya, ['dwiswabhava', 'sthira']),
        significanceOr: 'ଶୁଭ ଲଗ୍ନ ଓ ମୁହୂର୍ତ୍ତରେ ନୂତନ ବ୍ୟବସାୟ, ଦୋକାନ ଆରମ୍ଭ କଲେ ଲକ୍ଷ୍ମୀ କୃପା ସର୍ବଦା ବଜାୟ ରହେ।',
        significanceHi: 'शुभ लग्न व मुहूर्त में दुकान या व्यवसाय शुरू करने से लक्ष्मी जी की कृपा रहती है।',
        significanceEn: 'Invokes perpetual prosperity and divine blessings of Goddess Lakshmi.'
      });
    }

    // 6. Namakarana (ନାମକରଣ)
    if (windows.namakarana) {
      list.push({
        id: `namakarana_${dateStr}`,
        type: 'namakarana',
        typeOr: 'ନାମକରଣ',
        typeHi: 'नामकरण',
        typeEn: 'Naming (Namakarana)',
        ...commonDayFields,
        ...windowFields(windows.namakarana, ['dwiswabhava']),
        significanceOr: 'ଶିଶୁର ନାମକରଣ ପାଇଁ ଶୁଭ ସମୟ।',
        significanceHi: 'शिशु के नामकरण के लिए शुभ समय।',
        significanceEn: 'Good time for naming the child.'
      });
    }

    // 7. Bhoomi Puja & Gruharambha (ଭୂମିପୂଜା ଓ ଗୃହନିର୍ମାଣ ଶୁଭାରମ୍ଭ)
    if (windows.bhoomipuja) {
      list.push({
        id: `bhoomipuja_${dateStr}`,
        type: 'bhoomipuja',
        typeOr: 'ଭୂମିପୂଜା ଓ ଗୃହାରମ୍ଭ',
        typeHi: 'भूमि पूजन एवं गृहारंभ',
        typeEn: 'Foundation Laying (Bhoomi Puja)',
        ...commonDayFields,
        ...windowFields(windows.bhoomipuja, ['sthira']),
        significanceOr: 'ବାସ୍ତୁଦେବତା ଓ ଅନନ୍ତ କୂର୍ମଙ୍କୁ ପୂଜା କରି ଗୃହ ଭିତ୍ତିପ୍ରସ୍ତର ସ୍ଥାପନ କଲେ ନିର୍ମାଣ ନିର୍ବିଘ୍ନ ହୁଏ।',
        significanceHi: 'वास्तु देवता व शेषनाग पूजन सहित गृह निर्माण प्रारंभ हेतु शुभ मुहूर्त।',
        significanceEn: 'Sacred foundation laying ensuring obstacle-free construction with Vastu and Sheshanaga blessings.'
      });
    }

    // 8. Buying a house or land, and the child ceremonies (rules and checks: samskaraMuhurta.ts)
    for (const kind of MORE_MUHURTA_KINDS) {
      const w = windows[kind.type];
      if (w) list.push({ id: `${kind.type}_${dateStr}`, ...kind, ...commonDayFields, ...windowFields(w, ['chara', 'sthira', 'dwiswabhava']) });
    }
  }

  return list;
}

export interface SrimandirNiti {
  order: number;
  id: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  timeApprox: string;
  descriptionOr: string;
  descriptionHi: string;
  descriptionEn: string;
  sevakaOr: string;
}

export const SRIMANDIR_DAILY_NITI: SrimandirNiti[] = [
  {
    order: 1,
    id: 'dwaraphita',
    nameOr: 'ଦ୍ୱାରଫିଟା ନୀତି',
    nameHi: 'द्वारफिता नीति',
    nameEn: 'Dwaraphita (Opening of Doors)',
    timeApprox: 'ପ୍ରାତଃ ୦୫:୦୦',
    descriptionOr: 'ଜୟ ବିଜୟ ଦ୍ୱାର ଓ ଭିତର ଦ୍ୱାର ଖୋଲାଯାଇ ପ୍ରଭୁଙ୍କ ପ୍ରଥମ ଦର୍ଶନ ଅନୁଷ୍ଠିତ ହୁଏ। ସିଲ୍ ଯାଞ୍ଚ ପରେ ଦ୍ୱାର ଉନ୍ମୁକ୍ତ ହୁଏ।',
    descriptionHi: 'प्रातःकाल मुख्य कपाट खोलने की पावन विधि।',
    descriptionEn: 'Sacred ritual of inspecting seals and unlocking the inner sanctum gates at dawn.',
    sevakaOr: 'ଭିତରଚ୍ଛ ମହାପାତ୍ର, ତଳିଚ୍ଛ ମହାପାତ୍ର, ଗୋଚ୍ଛିକାର'
  },
  {
    order: 2,
    id: 'mangala_alati',
    nameOr: 'ମଙ୍ଗଳ ଆଳତି',
    nameHi: 'मंगला आरती',
    nameEn: 'Mangala Alati',
    timeApprox: 'ପ୍ରାତଃ ୦୫:୩୦',
    descriptionOr: 'ମହାପ୍ରଭୁଙ୍କ ଦିବ୍ୟ ନେତ୍ର ଉନ୍ମୀଳନ ପରେ କର୍ପୂର ଓ ଘିଅ ଦୀପରେ ମଙ୍ଗଳ ଆଳତି ଅର୍ପଣ। ଏହା ସର୍ବଶ୍ରେଷ୍ଠ ପୁଣ୍ୟପ୍ରଦ।',
    descriptionHi: 'भगवान जगन्नाथ जी की प्रथम पावन मंगला आरती।',
    descriptionEn: 'First morning camphor and ghee lamp waving ceremony waking the Supreme Lord.',
    sevakaOr: 'ଭିତରଚ୍ଛ ଓ ପତିମହାପାତ୍ର'
  },
  {
    order: 3,
    id: 'mailam',
    nameOr: 'ମଇଲମ (ବସ୍ତ୍ର ପରିବର୍ତ୍ତନ)',
    nameHi: 'मैलम (वस्त्र परिवर्तन)',
    nameEn: 'Mailam (Attire Change)',
    timeApprox: 'ପ୍ରାତଃ ୦୬:୦୦',
    descriptionOr: 'ରାତ୍ର ବଡ଼ସିଂହାର ବସ୍ତ୍ର ଓ ଫୁଲ ଅପସାରଣ କରାଯାଇ ପବିତ୍ର ତଡ଼ପ ଏବଂ ଉତ୍ତରୀୟ ଲାଗି କରାଯାଏ।',
    descriptionHi: 'रात्रि के पुष्प व वस्त्र बदलकर प्रभात के पवित्र वस्त्र धारण।',
    descriptionEn: 'Removal of previous night garments and flowers, offering fresh silk Tadapa robes.',
    sevakaOr: 'ପଶୁପାଳକ ସେବକ, ଖୁଣ୍ଟିଆ'
  },
  {
    order: 4,
    id: 'abakasha',
    nameOr: 'ଅବକାଶ ଓ ଦନ୍ତଧାବନ ସ୍ନାନ',
    nameHi: 'अवकाश एवं दंतधावन स्नान',
    nameEn: 'Abakasha (Holy Bath & Oral Hygiene)',
    timeApprox: 'ପ୍ରାତଃ ୦୬:୩୦',
    descriptionOr: 'କର୍ପୂର ଜଳ ଓ ଦର୍ପଣରେ ପ୍ରତିବିମ୍ବ ସ୍ନାନ। ମହାପ୍ରଭୁଙ୍କ ଦନ୍ତଧାବନ କାଠି ଏବଂ ଜିହ୍ୱା ଲେଖନୀ ସେବା।',
    descriptionHi: 'दर्पण स्नान, दंतधावन और पावन अभिषेक विधान।',
    descriptionEn: 'Sacred ceremonial teeth cleaning, tongue scraping, and mirror-reflection herbal bath.',
    sevakaOr: 'ସୁଆର ବଡ଼ୁ, ଅମୁଣିଆ ସୁଆର, ତଳିଚ୍ଛ'
  },
  {
    order: 5,
    id: 'roshahoma_surya',
    nameOr: 'ରୋଶହୋମ ଓ ସୂର୍ଯ୍ୟପୂଜା',
    nameHi: 'रोषहोम व सूर्य पूजा',
    nameEn: 'Roshahoma & Surya Puja',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୦୭:୩୦',
    descriptionOr: 'ପବିତ୍ର ରୋଷଘରେ ଅଗ୍ନି ସଂଯୋଗ ପାଇଁ ବୈଷ୍ଣବାଗ୍ନି ହୋମ ଏବଂ ସୂର୍ଯ୍ୟ ଦେବତାଙ୍କ ଉପାସନା।',
    descriptionHi: 'पवित्र रसोई में अग्नि प्रज्वलन व सूर्य देव की पूजा।',
    descriptionEn: 'Igniting sacred temple hearth fires with Vedic homa and worship of Sun God at the Surya temple.',
    sevakaOr: 'ଦେଉଳ ପୁରୋହିତ, ପୂଜାପଣ୍ଡା'
  },
  {
    order: 6,
    id: 'dwarapala_puja',
    nameOr: 'ଦ୍ୱାରପାଳ ପୂଜା',
    nameHi: 'द्वारपाल पूजा',
    nameEn: 'Dwarapala Puja',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୦୮:୦୦',
    descriptionOr: 'ଜୟ-ବିଜୟ ଦ୍ୱାରପାଳଙ୍କ ପୂଜା ଓ ଶ୍ରୀଜୀଉମାନଙ୍କ ସମ୍ମୁଖରେ ପବିତ୍ର ବେଶ ସଂପାଦନ।',
    descriptionHi: 'द्वारपाल जय-विजय की अर्चना।',
    descriptionEn: 'Worship of celestial guardians Jaya and Vijaya at the sanctum entrance.',
    sevakaOr: 'ପୂଜାପଣ୍ଡା ସେବକ'
  },
  {
    order: 7,
    id: 'besha',
    nameOr: 'ସକାଳ ବେଶ (ଦୈନିକ ସିଙ୍ଗାର)',
    nameHi: 'सकाल वेश (श्रृंगार)',
    nameEn: 'Sakala Besha (Morning Adornment)',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୦୮:୧୫',
    descriptionOr: 'ଦିନର ବାର ଅନୁସାରେ ରଙ୍ଗୀନ ପାଟ ବସ୍ତ୍ର, ଚନ୍ଦନ, ତୁଳସୀ ମଞ୍ଜରୀ ଓ ସ୍ୱର୍ଣ୍ଣ ଅଳଙ୍କାରରେ ସୁସଜ୍ଜିତ।',
    descriptionHi: 'वार के अनुसार रेशमी वस्त्र, चन्दन और पुष्पों से श्रृंगार।',
    descriptionEn: 'Daily adornment with weekday-specific colored silk, fragrant sandalwood paste, and tulsi garlands.',
    sevakaOr: 'ପଶୁପାଳକ, ସିଙ୍ଗାରୀ'
  },
  {
    order: 8,
    id: 'gopal_ballav',
    nameOr: 'ଗୋପାଳ ବଲ୍ଲଭ ଭୋଗ (ପ୍ରାତଃ ଜଳଖିଆ)',
    nameHi: 'गोपाल वल्लभ भोग (प्रातः अल्पाहार)',
    nameEn: 'Gopal Ballav Bhoga (Morning Breakfast)',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୦୯:୦୦',
    descriptionOr: 'ମିଠା ଖଇ, କୋରା, ପାଚିଲା କଦଳୀ, ଲହୁଣୀ, ସର, ନଡ଼ିଆ କୋରା ଓ ଛେନା ଅର୍ପଣ।',
    descriptionHi: 'मिश्री, मलाई, मक्खन, केला, खोया और खई का भोग।',
    descriptionEn: 'Sweet puffed rice, fresh butter, condensed cream, ripe bananas, and scraped coconut offerings.',
    sevakaOr: 'ପୂଜାପଣ୍ଡା, ବଲ୍ଲଭ ଯୋଗାଣିଆ'
  },
  {
    order: 9,
    id: 'sakala_dhupa',
    nameOr: 'ସକାଳ ଧୂପ (କୋଠ ଭୋଗ)',
    nameHi: 'सकाल धूप (मुख्य राजभोग)',
    nameEn: 'Sakala Dhupa (Morning Royal Feast)',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୧୦:୦୦',
    descriptionOr: 'ଷୋଡ଼ଶ ଉପଚାର ପୂଜାରେ ଏଣ୍ଡୁରୀ ପିଠା, ଖେଚୁଡ଼ି, କାକରା, ଝିଲି ଓ ସାଧା ଅନ୍ନ ଡାଲି ଅର୍ପଣ।',
    descriptionHi: 'षोडशोपचार पूजा द्वारा खिचड़ी, ककड़ा, और मीठे भात का भोग।',
    descriptionEn: 'Grand royal feast offered with 16 sacred Vedic rituals, steamed Enduri pitha, and spiced rice.',
    sevakaOr: '୩ ଜଣ ପୂଜାପଣ୍ଡା (ଜଗନ୍ନାଥ, ବଳଭଦ୍ର, ସୁଭଦ୍ରାଙ୍କ ପାଇଁ)'
  },
  {
    order: 10,
    id: 'bhogamandapa',
    nameOr: 'ଭୋଗମଣ୍ଡପ ଭୋଗ (ଜନସାଧାରଣ ପ୍ରସାଦ)',
    nameHi: 'भोगमण्डप भोग',
    nameEn: 'Bhogamandapa Bhoga (Public Mahaprasad)',
    timeApprox: 'ପୂର୍ବାହ୍ନ ୧୧:୩୦',
    descriptionOr: 'ଆନନ୍ଦ ବଜାରରେ ଭକ୍ତମାନଙ୍କ ପାଇଁ ପ୍ରଚୁର ପରିମାଣରେ ପ୍ରସ୍ତୁତ ଅନ୍ନ, ଡାଲି, ବେସର, ମହୁର ଭୋଗ ହୁଏ।',
    descriptionHi: 'विशाल भोगमंडप में भक्तों के लिए महाप्रसाद का अर्पण।',
    descriptionEn: 'Massive offering sanctifying hundreds of earthen pots of rice, dal, and curries for Ananda Bazar.',
    sevakaOr: 'ସୁଆର ମହାପାତ୍ର, ପୂଜାପଣ୍ଡା'
  },
  {
    order: 11,
    id: 'madhyanna_dhupa',
    nameOr: 'ମଧ୍ୟାହ୍ନ ଧୂପ',
    nameHi: 'मध्याह्न धूप',
    nameEn: 'Madhyanna Dhupa (Midday Feast)',
    timeApprox: 'ଅପରାହ୍ନ ୧୨:୩୦',
    descriptionOr: 'ଦ୍ୱିତୀୟ ପ୍ରଧାନ ଭୋଗ: କାନିକା, ଓଉ ଖଟା, ଘୃତ ଅନ୍ନ, ପୋଟଳ ରସା, ଡାଲିମା ଓ ସ୍ୱାଦିଷ୍ଟ ପିଠା।',
    descriptionHi: 'दोपहर का भव्य राजभोग व आरती।',
    descriptionEn: 'Second principal feast featuring sweet saffron Kanika rice, elephant-apple chutney, and Dalma.',
    sevakaOr: 'ପୂଜାପଣ୍ଡା, ପତ୍ରୀବଡ଼ୁ, ସୁଆରବଡ଼ୁ'
  },
  {
    order: 12,
    id: 'sandhya_alati_dhupa',
    nameOr: 'ସନ୍ଧ୍ୟା ଆଳତି ଓ ସନ୍ଧ୍ୟା ଧୂପ',
    nameHi: 'संध्या आरती एवं संध्या धूप',
    nameEn: 'Sandhya Alati & Sandhya Dhupa',
    timeApprox: 'ସନ୍ଧ୍ୟା ୦୬:୩୦ ରୁ ୦୭:୩୦',
    descriptionOr: 'ସୂର୍ଯ୍ୟାସ୍ତ କାଳୀନ ଦୀପ ଆଳତି, ଜଳଛତ୍ର ଭୋଗ ଏବଂ ସନ୍ଧ୍ୟା ଧୂପରେ ସୁଆର ପିଠା, ଅମାଲୁ ଓ ସରପୁଳି ଲାଗି।',
    descriptionHi: 'शाम की दीप आरती और संध्या धूप भोग।',
    descriptionEn: 'Dusk lamp offering ceremony followed by evening sweet delicacies including Amalu and Sarapuli.',
    sevakaOr: 'ତଳିଚ୍ଛ ମହାପାତ୍ର, ପୂଜାପଣ୍ଡା'
  },
  {
    order: 13,
    id: 'badasimhara_besha',
    nameOr: 'ବଡ଼ସିଂହାର ବେଶ ଓ ଧୂପ',
    nameHi: 'बड़ा श्रृंगार वेश एवं धूप',
    nameEn: 'Badasimhara Besha & Dhupa',
    timeApprox: 'ରାତ୍ରି ୧୦:୩୦',
    descriptionOr: 'ପ୍ରଭୁଙ୍କ ସର୍ବମୋହକ ଶୟନ ବେଶ! ଗୀତଗୋବିନ୍ଦ ଖଚିତ ଖଣ୍ଡୁଆ ପାଟ, ସୁବାସିତ ଫୁଲ ମାଳି ଏବଂ କଦଳୀ ପାୟସ ଭୋଗ।',
    descriptionHi: 'गीतगोविंद वस्त्रों व सुगंधित पुष्पों से रात्रि का दिव्य श्रृंगार।',
    descriptionEn: 'The most enchanting bedtime attire wrapped in Geetagovinda verse silks and floral coronets.',
    sevakaOr: 'ସିଙ୍ଗାରୀ, ପଶୁପାଳକ, ବିମାନବଡ଼ୁ'
  },
  {
    order: 14,
    id: 'pahuda',
    nameOr: 'ରାତ୍ର ପହୁଡ଼ (ଶୟନ ଆରତୀ)',
    nameHi: 'रात्रि पहुड़ (शयन)',
    nameEn: 'Ratri Pahuda (Divine Slumber)',
    timeApprox: 'ରାତ୍ରି ୧୧:୩୦',
    descriptionOr: 'ପଲଙ୍କ ବିଜେ, ପୁଷ୍ପାଞ୍ଜଳି, କର୍ପୂର ଆରତୀ ଏବଂ ଜୟ ବିଜୟ ଦ୍ୱାର ସିଲ୍ ବନ୍ଦ କରାଯାଇ ପହୁଡ଼ ସମାପ୍ତ ହୁଏ।',
    descriptionHi: 'भगवान का शयन और मंदिर के कपाट बंद करने की विधि।',
    descriptionEn: 'Final bedtime lullaby, putting the deities to sleep on golden beds, and sealing the sanctum doors.',
    sevakaOr: 'ଭିତରଚ୍ଛ, ଖୁଣ୍ଟିଆ, ପତିମହାପାତ୍ର'
  }
];

// ==========================================
// CHHAPANA BHOGA (୫୬ ଭୋଗ) COMPLETE CATALOG
// ==========================================

export interface ChhapanaBhogaItem {
  id: number;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  category: 'sukhila' | 'sankhudi' | 'dugdhajata';
  categoryOr: string;
  categoryHi: string;
  categoryEn: string;
  mainIngredients: string;
  significanceOr: string;
}

export const CHHAPANA_BHOGA_LIST: ChhapanaBhogaItem[] = [
  // 1-20 Sukhila Bhoga (ଶୁଖିଲା ମିଷ୍ଟାନ୍ନ)
  { id: 1, nameOr: 'ଫେଣୀ', nameHi: 'फेणी', nameEn: 'Pheni', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, ଘିଅ, ଚିନି ଶିରା', significanceOr: 'କ୍ରିସ୍ପି ଓ ପରସ୍ତ ବିଶିଷ୍ଟ ପାରମ୍ପରିକ ଶ୍ରୀମନ୍ଦିର ଶୁଖିଲା ମିଠା।' },
  { id: 2, nameOr: 'ଖଜା', nameHi: 'खाजा', nameEn: 'Khaja', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଅଟା/ମଇଦା, ଗାଈ ଘିଅ, ଗୁଜୁରାତି, ଚିନି', significanceOr: 'ଶ୍ରୀକ୍ଷେତ୍ରର ଅତ୍ୟନ୍ତ ପ୍ରସିଦ୍ଧ ପରସ୍ତ ପରସ୍ତ ମହାପ୍ରସାଦ।' },
  { id: 3, nameOr: 'ଗଜା', nameHi: 'गजा', nameEn: 'Gaja', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, ଶୁଦ୍ଧ ଘିଅ, ଚିନି', significanceOr: 'ଚାରିକୋଣିଆ ନରମ ଓ ମିଠା ଭୋଗ।' },
  { id: 4, nameOr: 'କାକରା', nameHi: 'काकरा', nameEn: 'Kakara', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ସୁଜି/ଅଟା, ଗୁଡ଼, ନଡ଼ିଆ କୋରା, ଗୋଲମରିଚ', significanceOr: 'ନଡ଼ିଆ ପୁର ଭରା ଘିଅରେ ଛଣା ଓଡ଼ିଆ ପିଠା।' },
  { id: 5, nameOr: 'ଆରିସା', nameHi: 'आरिसा', nameEn: 'Arisa', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଚାଉଳ ଚୂନା, ଗୁଡ଼, ରାଶି (ତେଲ)', significanceOr: 'ପ୍ରାଚୀନ କାଳରୁ ପୂଜିତ ରାଶି ଗୁଡ଼ର କ୍ରଞ୍ଚି ପିଠା।' },
  { id: 6, nameOr: 'ମଣ୍ଡା ପିଠା', nameHi: 'मंडा पीठा', nameEn: 'Manda Pitha', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଚାଉଳ ଚୂନା, ନଡ଼ିଆ ଛେନା ପୁର', significanceOr: 'ବାଷ୍ପରେ ସିଝା କୋମଳ ପବିତ୍ର ପିଠା।' },
  { id: 7, nameOr: 'ଅମାଲୁ', nameHi: 'अमालु', nameEn: 'Amalu', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, କ୍ଷୀର, ପାନମହୁରୀ, ଚିନି ଶିରା', significanceOr: 'ସନ୍ଧ୍ୟା ଧୂପରେ ଲାଗୁଥିବା ମହାପ୍ରଭୁଙ୍କ ପ୍ରିୟ ମିଠା।' },
  { id: 8, nameOr: 'ସୁଆର ପିଠା', nameHi: 'सुआर पीठा', nameEn: 'Suara Pitha', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଅଟା, ଘିଅ, ଜାଇଫଳ', significanceOr: 'ଶ୍ରୀମନ୍ଦିର ସୁଆର ସେବକଙ୍କ ବିଶେଷ ପ୍ରସ୍ତୁତି।' },
  { id: 9, nameOr: 'ମଗଜ ଲଡୁ', nameHi: 'मगज़ लड्डू', nameEn: 'Magaja Ladu', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ବେସନ, ଘିଅ, ଚିନି, ତରଭୂଜ ମଞ୍ଜି', significanceOr: 'ସ୍ୱାଦିଷ୍ଟ ବେସନ ଓ ଘିଅ ନିର୍ମିତ ଲଡୁ।' },
  { id: 10, nameOr: 'ମରୀଚ ଲଡୁ', nameHi: 'मरीच लड्डू', nameEn: 'Maricha Ladu', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଅଟା, ଗୋଲମରିଚ, ଘିଅ, ଖଣ୍ଡ', significanceOr: 'ଗୋଲମରିଚର ମହକ ଥିବା ଆୟୁର୍ବେଦିକ ଭୋଗ।' },
  { id: 11, nameOr: 'ବସନ୍ତ ଲଡୁ', nameHi: 'बसंत लड्डू', nameEn: 'Basanta Ladu', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମୁଗ ଚୂନା, ଘିଅ, କେଶର', significanceOr: 'ହଳଦିଆ ବସନ୍ତ ରଙ୍ଗର ମୁଗ ଲଡୁ।' },
  { id: 12, nameOr: 'ଖୁରୁମା', nameHi: 'खुरुमा', nameEn: 'Khuruma', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, ଲୁଣ, ଘିଅ, ଚିନି କୋଟିଂ', significanceOr: 'କଡ଼ା ମିଠା କୋଟିଂ ଥିବା ଛୋଟ ବିସ୍କୁଟ ପରି ଭୋଗ।' },
  { id: 13, nameOr: 'ଝିଲି', nameHi: 'झिली', nameEn: 'Jhili', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ବିରି ଚୂନା, ଘିଅ, ଚିନି ଶିରା', significanceOr: 'ରସାଳ ନରମ ଜିଲାପି ସଦୃଶ ଓଡ଼ିଆ ଭୋଗ।' },
  { id: 14, nameOr: 'କୋରା (ନଡ଼ିଆ କୋରା)', nameHi: 'कोरा', nameEn: 'Kora', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ନଡ଼ିଆ, ଗୁଡ଼, ଅଦା, ଗୋଲମରିଚ', significanceOr: 'ଗୋପାଳ ବଲ୍ଲଭ ଭୋଗରେ ଅର୍ପିତ ନଡ଼ିଆ ଲଡୁ।' },
  { id: 15, nameOr: 'ମିଠା ଖଇ', nameHi: 'मीठी खई', nameEn: 'Mitha Khai', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଧାନ ଖଇ, ଗୁଡ଼ ପାଗ, ପାନମହୁରୀ', significanceOr: 'ପ୍ରଭୁଙ୍କ ପ୍ରାତଃକାଳୀନ ହାଲୁକା ମୁଖ୍ୟ ପ୍ରସାଦ।' },
  { id: 16, nameOr: 'ନାଡ଼ି', nameHi: 'नाड़ी', nameEn: 'Nadi', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, ଘିଅ, କର୍ପୂର', significanceOr: 'ନଳୀ ସଦୃଶ ଗୋଲ ମୁରୁକୁ ପରି ମିଠା।' },
  { id: 17, nameOr: 'ପଦ୍ମ ପିଠା', nameHi: 'पद्म पीठा', nameEn: 'Padma Pitha', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ଚାଉଳ ଚୂନା, ଘିଅ, ପଦ୍ମ ଆକାର ପାଗ', significanceOr: 'ପଦ୍ମ ପାଖୁଡ଼ା ସଦୃଶ ସୁନ୍ଦର କାରୁକାର୍ଯ୍ୟ ପିଠା।' },
  { id: 18, nameOr: 'ଚନ୍ଦ୍ରକାନ୍ତି', nameHi: 'चंद्रकांति', nameEn: 'Chandrakanti', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମୁଗ ଓ ବିରି ଡାଲି ପେଷ୍ଟ, ଘିଅ, ଚିନି', significanceOr: 'ଚନ୍ଦ୍ର ପରି ଉଜ୍ଜ୍ୱଳ କୋମଳ ଘିଅ ଭୋଗ।' },
  { id: 19, nameOr: 'ଟାଙ୍କୁଣିଆ', nameHi: 'टांकुनिया', nameEn: 'Tankunia', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'ମଇଦା, ଘିଅ, କ୍ଷୀର', significanceOr: 'ସୁଆଦିଆ କ୍ରଞ୍ଚି ପାରମ୍ପରିକ ଭୋଗ।' },
  { id: 20, nameOr: 'ତିଳ ଲଡୁ', nameHi: 'तिल लड्डू', nameEn: 'Tila Ladu', category: 'sukhila', categoryOr: 'ଶୁଖିଲା ଭୋଗ', categoryHi: 'सूखा भोग', categoryEn: 'Dry Sweet', mainIngredients: 'କଳା ରାଶି, ଆଖୁ ଗୁଡ଼', significanceOr: 'ପୌଷ ଓ ମାଘ ମାସର ପବିତ୍ର ଭୋଗ।' },

  // 21-42 Sankhudi Bhoga (ସଙ୍ଖୁଡ଼ି ଅନ୍ନ, ଡାଲି ଓ ବ୍ୟଞ୍ଜନ)
  { id: 21, nameOr: 'ସାଧା ଅନ୍ନ', nameHi: 'सादा भात', nameEn: 'Sadha Anna', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଦେଶୀ ଅରୁଆ ଚାଉଳ, ଗଙ୍ଗା ଜଳ', significanceOr: 'ମାଟିକୂଡୁଆରେ ନିଆଁ ବାଷ୍ପରେ ସିଝା ମୁଖ୍ୟ ମହାପ୍ରସାଦ।' },
  { id: 22, nameOr: 'କାନିକା (ମିଠା ଭାତ)', nameHi: 'कानिका', nameEn: 'Kanika', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଅରୁଆ ଚାଉଳ, ଘିଅ, ଚିନି, ଲବଙ୍ଗ, ଗୁଜୁରାତି, ହଳଦୀ', significanceOr: 'ସୁବାସିତ ରାଜକୀୟ ମିଠା ହଳଦିଆ ଅନ୍ନ।' },
  { id: 23, nameOr: 'ଘିଅ ଅନ୍ନ', nameHi: 'घृत भात', nameEn: 'Ghee Rice', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ବାସୁମତୀ/ଅରୁଆ ଚାଉଳ, ଗାଈ ଘିଅ, ତେଜପତ୍ର', significanceOr: 'ପୁଷ୍ପମାଳିତ ଶୁଦ୍ଧ ଘୃତମିଶ୍ରିତ ଅନ୍ନ।' },
  { id: 24, nameOr: 'ଖେଚୁଡ଼ି', nameHi: 'खिचड़ी', nameEn: 'Khechudi', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଚାଉଳ, ମୁଗ ଡାଲି, ଘିଅ, ଅଦା, ହଳଦୀ', significanceOr: 'ସକାଳ ଧୂପର ପ୍ରଧାନ ଭୋଗ।' },
  { id: 25, nameOr: 'ମିଠା ଡାଲି', nameHi: 'मीठी दाल', nameEn: 'Mitha Dali', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ହରଡ଼ ଡାଲି, ଗୁଡ଼, ଘିଅ, ଜିରା, ଅଦା', significanceOr: 'ଗୁଡ଼ ଓ ଘିଅ ଫୁଟଣ ଦିଆ ବିଶିଷ୍ଟ ଶ୍ରୀମନ୍ଦିର ଡାଲି।' },
  { id: 26, nameOr: 'ହରଡ଼ ଡାଲି', nameHi: 'अरहर दाल', nameEn: 'Harada Dali', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ହରଡ଼ ଡାଲି, ପାଣି, ସୈନ୍ଧବ ଲୁଣ, ଘିଅ', significanceOr: 'ନିରାଡମ୍ବର ସୁସ୍ୱାଦୁ ପ୍ରାକୃତିକ ଡାଲି।' },
  { id: 27, nameOr: 'ବୁଟ ଡାଲି', nameHi: 'चना दाल', nameEn: 'Buta Dali', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ବୁଟ (ଚଣା) ଡାଲି, ନଡ଼ିଆ ଖଣ୍ଡ, ଘିଅ', significanceOr: 'ନଡ଼ିଆ କୋରା ଦିଆ ଘନ ଚଣା ଡାଲି।' },
  { id: 28, nameOr: 'ମୁଗ ଡାଲି', nameHi: 'मूँग दाल', nameEn: 'Muga Dali', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଭଜା ମୁଗ ଡାଲି, ଅଦା, ତେଜପତ୍ର', significanceOr: 'ସୁପାଚ୍ୟ ଓ ପୌଷ୍ଟିକ ଭଜା ମୁଗ ଡାଲି।' },
  { id: 29, nameOr: 'ଡାଲିମା', nameHi: 'डालमा', nameEn: 'Dalma', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ହରଡ଼ ଡାଲି, କଞ୍ଚା କଦଳୀ, ସାରୁ, ପୋଟଳ, ଘିଅ, ଜିରା ଗୁଣ୍ଡ', significanceOr: 'ଓଡ଼ିଶାର ଗୌରବ - ପନିପରିବା ଓ ଡାଲିର ଅପୂର୍ବ ସଙ୍ଗମ।' },
  { id: 30, nameOr: 'ବେସର', nameHi: 'बेसर', nameEn: 'Besara', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ମିଶ୍ରିତ ପରିବା, ସୋରିଷ ପେଷ୍ଟ, ଘିଅ, ଜିରା', significanceOr: 'ସୋରିଷ ଓ ଜିରା ମହକ ଥିବା ପାରମ୍ପରିକ ତରକାରୀ।' },
  { id: 31, nameOr: 'ମହୁର', nameHi: 'महुर', nameEn: 'Mahura', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ପାଣିକଖାରୁ, କଞ୍ଚା କଦଳୀ, ସାରୁ, ମିଠା କନ୍ଦମୂଳ', significanceOr: 'ବିନା ତେଲରେ ଘିଅରେ ପ୍ରସ୍ତୁତ ମିଠା ପନିପରିବା ଭୋଗ।' },
  { id: 32, nameOr: 'ଶାଗ ଭଜା', nameHi: 'साग भाजा', nameEn: 'Saga Bhaja', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'କୋଶଳା/ମଦରଙ୍ଗା ଶାଗ, ଘିଅ, ଜିରା', significanceOr: 'ଜଗନ୍ନାଥଙ୍କ ଅତ୍ୟନ୍ତ ପ୍ରିୟ ଶାଗ ଭୋଗ।' },
  { id: 33, nameOr: 'ପୋଟଳ ରସା', nameHi: 'पटल रसा', nameEn: 'Potola Rasa', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ପୋଟଳ, ନଡ଼ିଆ କ୍ଷୀର, ଘିଅ', significanceOr: 'ନଡ଼ିଆ କ୍ଷୀରରେ ରାନ୍ଧିଥିବା ପୋଟଳ ତରକାରୀ।' },
  { id: 34, nameOr: 'ଓଉ ଖଟା', nameHi: 'औऊ खट्टा', nameEn: 'Ouu Khatta', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଓଉ, ଗୁଡ଼, ଫୁଟଣ', significanceOr: 'ଓଡ଼ିଶାର ପ୍ରାକୃତିକ ଟକ-ମିଠା ସ୍ୱାଦ।' },
  { id: 35, nameOr: 'ଆମ୍ବ ଖଟା', nameHi: 'आम खट्टा', nameEn: 'Amba Khatta', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'କଞ୍ଚା ଆମ୍ବ, ଗୁଡ଼, ଜିରା ଲଙ୍କା ଗୁଣ୍ଡ', significanceOr: 'ଗ୍ରୀଷ୍ମ ଋତୁରେ ମହାପ୍ରଭୁଙ୍କ ଥଣ୍ଡା ଖଟା ଭୋଗ।' },
  { id: 36, nameOr: 'ଦହି ପଖାଳ', nameHi: 'दही पखाल', nameEn: 'Dahi Pakhala', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଅନ୍ନ, ଘୋଳ ଦହି, ଅଦା, ଭୃସଙ୍ଗ ପତ୍ର, ଜିରା', significanceOr: 'ଗ୍ରୀଷ୍ମ ଦିନେ ଚନ୍ଦନ ଯାତ୍ରାରେ ଅର୍ପିତ ଶୀତଳ ଭୋଗ।' },
  { id: 37, nameOr: 'ଅଦା ପାଚିଡ଼ି', nameHi: 'अदरक पचिड़ी', nameEn: 'Ada Pachidi', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଅଦା କୁଚି, ଦହି, ସୈନ୍ଧବ ଲୁଣ', significanceOr: 'ପାଚକ ଔଷଧୀୟ ଗୁଣଯୁକ୍ତ ରାଇତା।' },
  { id: 38, nameOr: 'କଦଳୀ ଭଜା', nameHi: 'केला भाजा', nameEn: 'Kadali Bhaja', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'କଞ୍ଚା କଦଳୀ, ଘିଅ, ଜିରା', significanceOr: 'ସୁନ୍ଦର ଭାବେ ଘିଅରେ ଭଜା କଦଳୀ ଖଣ୍ଡ।' },
  { id: 39, nameOr: 'ଖମ୍ବଆଳୁ ଭଜା', nameHi: 'खम्बाआलू भाजा', nameEn: 'Khamba Alu Bhaja', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ଦେଶୀ ଖମ୍ବଆଳୁ, ଘିଅ, ହଳଦୀ', significanceOr: 'ମାଟି ତଳ କନ୍ଦର ପବିତ୍ର ଭଜା।' },
  { id: 40, nameOr: 'ପଣସ ରସା', nameHi: 'कटहल रसा', nameEn: 'Panasa Rasa', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'କଅଁଳ ପଣସ କଠା, ଘିଅ, ମସଲା', significanceOr: 'ବୈଶାଖ-ଜ୍ୟେଷ୍ଠ ମାସର ବିଶେଷ ଭୋଗ।' },
  { id: 41, nameOr: 'ଝୁଣା ବେସର', nameHi: 'झुणा बेसर', nameEn: 'Jhuna Besara', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ସଜନା ଛୁଇଁ, ସାରୁ, ରାଇ ମସଲା', significanceOr: 'ସଜନା ଛୁଇଁ ଓ ସାରୁର ସୁସ୍ୱାଦୁ ତରକାରୀ।' },
  { id: 42, nameOr: 'ମୁଗ ବରା', nameHi: 'मूँग वड़ा', nameEn: 'Muga Bara', category: 'sankhudi', categoryOr: 'ସଙ୍ଖୁଡ଼ି ଭୋଗ', categoryHi: 'पका अन्न भोग', categoryEn: 'Cooked Feast', mainIngredients: 'ବତୁରା ମୁଗ ଡାଲି ପେଷ୍ଟ, ଘିଅ', significanceOr: 'ଶୁଦ୍ଧ ଘିଅରେ ଛଣା କୁରକୁରିଆ ବରା।' },

  // 43-56 Dugdhajata Bhoga (ଦୁଗ୍ଧଜାତ ଓ ମଧୁର କ୍ଷୀର ଭୋଗ)
  { id: 43, nameOr: 'ଛେନା ପୋଡ଼', nameHi: 'छेना पोड़', nameEn: 'Chhena Poda', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ସଜ ଛେନା, ଚିନି, ଘିଅ, ଗୁଜୁରାତି, ସାମାନ୍ୟ ସୁଜି', significanceOr: 'ସାଳ ପତ୍ରରେ ବନ୍ଧା ହୋଇ ଅଙ୍ଗାରରେ ପୋଡ଼ା ହୋଇଥିବା ବିଶ୍ୱପ୍ରସିଦ୍ଧ ଓଡ଼ିଆ ମିଷ୍ଟାନ୍ନ।' },
  { id: 44, nameOr: 'ରସାବଳି', nameHi: 'रसावली', nameEn: 'Rasabali', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଛେନା ଟିକିଆ, ଗାଢ଼ କେଶର କ୍ଷୀର, ଗୁଜୁରାତି', significanceOr: 'କେନ୍ଦ୍ରାପଡ଼ା ବଳଦେବଜୀଉ ଓ ଶ୍ରୀମନ୍ଦିରର ରସାଳ ଛେନା ଭୋଗ।' },
  { id: 45, nameOr: 'ରବିଡ଼ି', nameHi: 'रबड़ी', nameEn: 'Rabidi', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଧିମା ଆଞ୍ଚରେ ଫୁଟିଥିବା ଗାଈ କ୍ଷୀର ସର, ଚିନି', significanceOr: 'ପୁରୀ ବଡ଼ଦାଣ୍ଡର ବିଶ୍ୱବିଖ୍ୟାତ ମଲ୍ଲାଇ ରବିଡ଼ି।' },
  { id: 46, nameOr: 'ଖୀର ସାଗର', nameHi: 'क्षीर सागर', nameEn: 'Khira Sagara', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଛୋଟ ଛେନା ଗୁଳା, ଗାଢ଼ ମିଠା କ୍ଷୀର', significanceOr: 'କ୍ଷୀର ସମୁଦ୍ରରେ ଭାସୁଥିବା ଛୋଟ ରସଗୋଲା ସଦୃଶ।' },
  { id: 47, nameOr: 'ପାୟସ (କ୍ଷୀରି)', nameHi: 'पायसम (खीर)', nameEn: 'Payasa (Rice Kheer)', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'କ୍ଷୀର, ଗୋବିନ୍ଦଭୋଗ ଚାଉଳ, ଚିନି, କାଜୁ, କିସମିସ', significanceOr: 'ଶ୍ରୀମନ୍ଦିର ବଡ଼ସିଂହାର ବେଳେ ଲାଗୁଥିବା ଅମୃତତୁଲ୍ୟ କ୍ଷୀରି।' },
  { id: 48, nameOr: 'ଛେନା ଝିଲି', nameHi: 'छेना झिली', nameEn: 'Chhena Jhili', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ସଜ ଛେନା, ଘିଅ, ଚିନି ଶିରା', significanceOr: 'ନିମାପଡ଼ା ଓ ଶ୍ରୀକ୍ଷେତ୍ରର ଅତ୍ୟନ୍ତ କୋମଳ ଛେନା ମିଠା।' },
  { id: 49, nameOr: 'ସରପୁଳି', nameHi: 'सरपुली', nameEn: 'Sarapuli', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଦୁଧ ସର ପରସ୍ତ, ଘିଅ, ଚିନି', significanceOr: 'କେବଳ କ୍ଷୀର ସରରେ ତିଆରି ହେଉଥିବା ଦୁର୍ଲ୍ଲଭ ଭୋଗ।' },
  { id: 50, nameOr: 'ଛେନା ତାଡ଼ିଆ', nameHi: 'छेना ताड़िया', nameEn: 'Chhena Tadia', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଛେନା, ମଇଦା, ଘିଅ, ଚିନି ପାଗ', significanceOr: 'ଘିଅରେ ଛଣା ଚେପ୍ଟା ସୁସ୍ୱାଦୁ ଛେନା ଭୋଗ।' },
  { id: 51, nameOr: 'କଦଳୀ ପାୟସ', nameHi: 'केला खीर', nameEn: 'Kadali Payasa', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଚମ୍ପା କଦଳୀ, ଘନ କ୍ଷୀର, ଗୁଜୁରାତି', significanceOr: 'ରାତ୍ର ପହୁଡ଼ ବେଳେ ମହାପ୍ରଭୁଙ୍କୁ ଅର୍ପିତ ସୁମିଷ୍ଟ ପାୟସ।' },
  { id: 52, nameOr: 'ମଲ୍ଲାଇ ଲାଡ଼ୁ', nameHi: 'मलाई लड्डू', nameEn: 'Malai Ladu', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଘନ କ୍ଷୀର, ଛେନା, ପେସ୍ତା', significanceOr: 'ନରମ କ୍ଷୀର ମଲ୍ଲାଇରୁ ନିର୍ମିତ ରାଜଭୋଗ।' },
  { id: 53, nameOr: 'ଛେନା ମଣ୍ଡା', nameHi: 'छेना मंडा', nameEn: 'Chhena Manda', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଛେନା ଗୋଲକ, ଚିନି ଶିରା', significanceOr: 'ରସଗୋଲା ସଦୃଶ ନରମ ଛେନା ଭୋଗ।' },
  { id: 54, nameOr: 'ଦହି ବୁନ୍ଦି', nameHi: 'दही बूंदी', nameEn: 'Dahi Bundi', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ମିଠା ଦହି, ବେସନ ବୁନ୍ଦି, ଭଜା ଜିରା', significanceOr: 'ମଧ୍ୟାହ୍ନ ଧୂପରେ ଶୀତଳକାରୀ ଦହି ଭୋଗ।' },
  { id: 55, nameOr: 'ଘୃତପୂର୍ଣ୍ଣ', nameHi: 'घृतपूर्ण', nameEn: 'Ghrutapurna', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ଘିଅରେ ତିଆରି ଛେନା ପୁର', significanceOr: 'ପୁଷ୍ଟିକର ଦୁଗ୍ଧ ଘୃତ ମିଷ୍ଟାନ୍ନ।' },
  { id: 56, nameOr: 'ମାଖନ ମିଶ୍ରି', nameHi: 'माखन मिश्री', nameEn: 'Makhana Mishri', category: 'dugdhajata', categoryOr: 'ଦୁଗ୍ଧଜାତ ଭୋଗ', categoryHi: 'दुग्ध भोग', categoryEn: 'Milk/Curd Sweet', mainIngredients: 'ସଜ ଘରୋଇ ଲହୁଣୀ, ଧଳା ମିଶ୍ରି ଗୁଣ୍ଡ', significanceOr: 'ବାଳଗୋପାଳ ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ଅତି ପ୍ରିୟ ସ୍ନେହର ଭୋଗ।' }
];


// =========================================================================
// NAVAGRAHA REAL ASTRONOMICAL SPUTA & PANJIKA COMPARISON ENGINE
// =========================================================================

export interface GrahaPositionInfo {
  id: 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu';
  nameOr: string;
  nameHi: string;
  nameEn: string;
  symbol: string;
  icon: string;
  rashiIndex: number; // 0 to 11
  rashiOr: string;
  rashiHi: string;
  rashiEn: string;
  degreesTotal: number; // 0 to 360
  degInRashi: number; // 0 to 30
  degMinSecOr: string; // e.g. "୧୮° ୨୫' ୧୨""
  degMinSecEn: string; // e.g. "18° 25' 12""
  isRetrograde: boolean;
  retrogradeLabelOr: string; // "ବକ୍ରୀ" or "ମାର୍ଗୀ"
  retrogradeLabelHi: string; // "वक्री" or "मार्गी"
  retrogradeLabelEn: string; // "Retrograde" or "Direct"
  nakshatraIndex: number; // 0 to 26
  nakshatraOr: string;
  nakshatraHi: string;
  nakshatraEn: string;
  pada: number; // 1 to 4
}

export interface NavagrahaSputa {
  grahas: GrahaPositionInfo[];
  ayanamsaDeg: number;
  ayanamsaStrOr: string;
  ayanamsaStrHi?: string;
  ayanamsaStrEn: string;
}

export function calculateNavagrahaSputa(date: Date): NavagrahaSputa {
  const raw = calculatePlanetaryPositions(date);
  const ayanamsa = raw.ayanamsa;

  const grahaConfigs: Array<{
    id: GrahaPositionInfo['id'];
    nameOr: string;
    nameHi: string;
    nameEn: string;
    symbol: string;
    icon: string;
    deg: number;
    isRetrograde: boolean;
  }> = [
    { id: 'sun', nameOr: 'ସୂର୍ଯ୍ୟ (ରବି)', nameHi: 'सूर्य (रवि)', nameEn: 'Sun (Surya)', symbol: '☉', icon: '☀️', deg: raw.sun, isRetrograde: false },
    { id: 'moon', nameOr: 'ଚନ୍ଦ୍ର', nameHi: 'चंद्र', nameEn: 'Moon (Chandra)', symbol: '☽', icon: '🌙', deg: raw.moon, isRetrograde: false },
    { id: 'mars', nameOr: 'ମଙ୍ଗଳ', nameHi: 'मंगल', nameEn: 'Mars (Mangala)', symbol: '♂', icon: '🔴', deg: raw.mars, isRetrograde: !!raw.isRetrograde?.mars },
    { id: 'mercury', nameOr: 'ବୁଧ', nameHi: 'बुध', nameEn: 'Mercury (Budha)', symbol: '☿', icon: '🟢', deg: raw.mercury, isRetrograde: !!raw.isRetrograde?.mercury },
    { id: 'jupiter', nameOr: 'ବୃହସ୍ପତି (ଗୁରୁ)', nameHi: 'बृहस्पति (गुरु)', nameEn: 'Jupiter (Brihaspati)', symbol: '♃', icon: '🟡', deg: raw.jupiter, isRetrograde: !!raw.isRetrograde?.jupiter },
    { id: 'venus', nameOr: 'ଶୁକ୍ର', nameHi: 'शुक्र', nameEn: 'Venus (Shukra)', symbol: '♀', icon: '⚪', deg: raw.venus, isRetrograde: !!raw.isRetrograde?.venus },
    { id: 'saturn', nameOr: 'ଶନି', nameHi: 'शनि', nameEn: 'Saturn (Shani)', symbol: '♄', icon: '🪐', deg: raw.saturn, isRetrograde: !!raw.isRetrograde?.saturn },
    { id: 'rahu', nameOr: 'ରାହୁ', nameHi: 'राहु', nameEn: 'Rahu (North Node)', symbol: '☊', icon: '🐉', deg: raw.rahu, isRetrograde: true },
    { id: 'ketu', nameOr: 'କେତୁ', nameHi: 'केतु', nameEn: 'Ketu (South Node)', symbol: '☋', icon: '☄️', deg: raw.ketu, isRetrograde: true }
  ];

  const nakSpan = 360 / 27; // 13.333333333333334

  const grahas: GrahaPositionInfo[] = grahaConfigs.map(g => {
    const degTotal = normalizeDegrees(g.deg);
    const rashiIdx = Math.floor(degTotal / 30) % 12;
    const degInR = degTotal % 30;

    const dInt = Math.floor(degInR);
    const mExact = (degInR - dInt) * 60;
    const mInt = Math.floor(mExact);
    const sInt = Math.round((mExact - mInt) * 60);

    const degMinSecOr = `${formatOdiaNum(dInt.toString().padStart(2, '0'))}° ${formatOdiaNum(mInt.toString().padStart(2, '0'))}' ${formatOdiaNum(sInt.toString().padStart(2, '0'))}"`;
    const degMinSecEn = `${dInt.toString().padStart(2, '0')}° ${mInt.toString().padStart(2, '0')}' ${sInt.toString().padStart(2, '0')}"`;

    const nakExact = degTotal / nakSpan;
    const nakIdx = Math.floor(nakExact) % 27;
    const nakFrac = nakExact - Math.floor(nakExact);
    const pada = Math.min(4, Math.max(1, Math.floor(nakFrac * 4) + 1));

    const nakNameEn = NAKSHATRA_NAMES[nakIdx] || 'Ashwini';
    const nakNameOr = NAKSHATRA_OR_MAP[nakNameEn] || nakNameEn;

    const rashiData = RASHI_OR_MAP[rashiIdx] || RASHI_OR_MAP[0];

    return {
      id: g.id,
      nameOr: g.nameOr,
      nameHi: g.nameHi,
      nameEn: g.nameEn,
      symbol: g.symbol,
      icon: g.icon,
      rashiIndex: rashiIdx,
      rashiOr: rashiData.or,
      rashiHi: rashiData.hi,
      rashiEn: rashiData.en,
      degreesTotal: degTotal,
      degInRashi: degInR,
      degMinSecOr,
      degMinSecEn,
      isRetrograde: g.isRetrograde,
      retrogradeLabelOr: g.isRetrograde ? 'ବକ୍ରୀ' : 'ମାର୍ଗୀ',
      retrogradeLabelHi: g.isRetrograde ? 'वक्री' : 'मार्गी',
      retrogradeLabelEn: g.isRetrograde ? 'Retrograde' : 'Direct',
      nakshatraIndex: nakIdx,
      nakshatraOr: nakNameOr,
      nakshatraHi: NAKSHATRA_HI_LIST[nakIdx] || nakNameEn,
      nakshatraEn: nakNameEn,
      pada
    };
  });

  const ayanD = Math.floor(ayanamsa);
  const ayanM = Math.floor((ayanamsa - ayanD) * 60);
  const ayanS = Math.round(((ayanamsa - ayanD) * 60 - ayanM) * 60);

  return {
    grahas,
    ayanamsaDeg: ayanamsa,
    ayanamsaStrOr: `${formatOdiaNum(ayanD)}° ${formatOdiaNum(ayanM)}' ${formatOdiaNum(ayanS)}" (ଲାହିଡ଼ୀ)`,
    ayanamsaStrHi: `${formatDevanagariNum(ayanD)}° ${formatDevanagariNum(ayanM)}' ${formatDevanagariNum(ayanS)}" (लाहिड़ी)`,
    ayanamsaStrEn: `${ayanD}° ${ayanM}' ${ayanS}" (Lahiri)`
  };
}

// ==========================================
// ODIA CHOGHADIYA (ଦିବା ଓ ରାତ୍ରି ଚୌଘଡ଼ିଆ) ENGINE
// ==========================================

const CHOGHADIYA_DEFINITIONS: Record<string, {
  nameOr: string;
  nameHi: string;
  nameEn: string;
  rulerOr: string;
  rulerEn: string;
  nature: 'shubh' | 'ashubh' | 'char';
  natureOr: string;
  significanceOr: string;
}> = {
  amrita: {
    nameOr: 'ଅମୃତ',
    nameHi: 'अमृत',
    nameEn: 'Amrita',
    rulerOr: 'ଚନ୍ଦ୍ର',
    rulerEn: 'Moon',
    nature: 'shubh',
    natureOr: 'ଶ୍ରେଷ୍ଠ ଶୁଭ',
    significanceOr: 'ସମସ୍ତ ପ୍ରକାର ଶୁଭ କାର୍ଯ୍ୟ, ଯାତ୍ରା, ବ୍ୟବସାୟ ଓ ଇଷ୍ଟଦେବ ପୂଜା ପାଇଁ ସର୍ବୋତ୍ତମ।'
  },
  shubha: {
    nameOr: 'ଶୁଭ',
    nameHi: 'शुभ',
    nameEn: 'Shubha',
    rulerOr: 'ବୃହସ୍ପତି',
    rulerEn: 'Jupiter',
    nature: 'shubh',
    natureOr: 'ଅତ୍ୟନ୍ତ ଶୁଭ',
    significanceOr: 'ବିବାହ, ଯଜ୍ଞ, ଧାର୍ମିକ କାର୍ଯ୍ୟ, ବିଦ୍ୟାରମ୍ଭ ଓ ମାଙ୍ଗଳିକ କର୍ମ ପାଇଁ ପ୍ରଶସ୍ତ।'
  },
  labha: {
    nameOr: 'ଲାଭ',
    nameHi: 'लाभ',
    nameEn: 'Labha',
    rulerOr: 'ବୁଧ',
    rulerEn: 'Mercury',
    nature: 'shubh',
    natureOr: 'ଉନ୍ନତିକାରକ',
    significanceOr: 'ନୂତନ ବ୍ୟବସାୟ ଆରମ୍ଭ, ଆର୍ଥିକ କାରବାର, ବାଣିଜ୍ୟ ଓ ଶିକ୍ଷା ପାଇଁ ଶୁଭ।'
  },
  chara: {
    nameOr: 'ଚର',
    nameHi: 'चर',
    nameEn: 'Chara',
    rulerOr: 'ଶୁକ୍ର',
    rulerEn: 'Venus',
    nature: 'char',
    natureOr: 'ସାମାନ୍ୟ / ଚର',
    significanceOr: 'ଯାତ୍ରା, ଗମନାଗମନ, ବାହନ ଚାଳନା ଓ ସୌନ୍ଦର୍ଯ୍ୟ କାର୍ଯ୍ୟ ପାଇଁ ଅନୁକୂଳ।'
  },
  udvega: {
    nameOr: 'ଉଦ୍‌ବେଗ',
    nameHi: 'उद्वेग',
    nameEn: 'Udvega',
    rulerOr: 'ସୂର୍ଯ୍ୟ',
    rulerEn: 'Sun',
    nature: 'ashubh',
    natureOr: 'ଅଶୁଭ',
    significanceOr: 'ମାନସିକ ଉଦ୍‌ବେଗ ଓ ଚିନ୍ତା ବୃଦ୍ଧି କରେ। ସରକାରୀ କାମ ବ୍ୟତୀତ ଅନ୍ୟ ଶୁଭ କାର୍ଯ୍ୟ ବର୍ଜନୀୟ।'
  },
  roga: {
    nameOr: 'ରୋଗ',
    nameHi: 'रोग',
    nameEn: 'Roga',
    rulerOr: 'ମଙ୍ଗଳ',
    rulerEn: 'Mars',
    nature: 'ashubh',
    natureOr: 'ଅଶୁଭ / ବର୍ଜନୀୟ',
    significanceOr: 'ବିବାଦ, ଶତ୍ରୁତା ଓ ରୋଗର ଆଶଙ୍କା ଥାଏ। କୌଣସି ମଙ୍ଗଳ କାର୍ଯ୍ୟ କରନ୍ତୁ ନାହିଁ।'
  },
  kaala: {
    nameOr: 'କାଳ',
    nameHi: 'काल',
    nameEn: 'Kaala',
    rulerOr: 'ଶନି',
    rulerEn: 'Saturn',
    nature: 'ashubh',
    natureOr: 'ହାନିକାରକ',
    significanceOr: 'ରାହୁକାଳ ସଦୃଶ କଷ୍ଟପ୍ରଦ ଓ ଧନହାନିକାରକ। ଶୁଭ କାର୍ଯ୍ୟ ସର୍ବଥା ନିଷେଧ।'
  }
};

const DAY_CHOGHADIYA_ORDER: Array<Array<'udvega' | 'chara' | 'labha' | 'amrita' | 'kaala' | 'shubha' | 'roga'>> = [
  ['udvega', 'chara', 'labha', 'amrita', 'kaala', 'shubha', 'roga', 'udvega'],
  ['amrita', 'kaala', 'shubha', 'roga', 'udvega', 'chara', 'labha', 'amrita'],
  ['roga', 'udvega', 'chara', 'labha', 'amrita', 'kaala', 'shubha', 'roga'],
  ['labha', 'amrita', 'kaala', 'shubha', 'roga', 'udvega', 'chara', 'labha'],
  ['shubha', 'roga', 'udvega', 'chara', 'labha', 'amrita', 'kaala', 'shubha'],
  ['chara', 'labha', 'amrita', 'kaala', 'shubha', 'roga', 'udvega', 'chara'],
  ['kaala', 'shubha', 'roga', 'udvega', 'chara', 'labha', 'amrita', 'kaala'],
];

const NIGHT_CHOGHADIYA_ORDER: Array<Array<'udvega' | 'chara' | 'labha' | 'amrita' | 'kaala' | 'shubha' | 'roga'>> = [
  ['shubha', 'amrita', 'chara', 'roga', 'kaala', 'labha', 'udvega', 'shubha'],
  ['chara', 'roga', 'kaala', 'labha', 'udvega', 'shubha', 'amrita', 'chara'],
  ['kaala', 'labha', 'udvega', 'shubha', 'amrita', 'chara', 'roga', 'kaala'],
  ['udvega', 'shubha', 'amrita', 'chara', 'roga', 'kaala', 'labha', 'udvega'],
  ['amrita', 'chara', 'roga', 'kaala', 'labha', 'udvega', 'shubha', 'amrita'],
  ['roga', 'kaala', 'labha', 'udvega', 'shubha', 'amrita', 'chara', 'roga'],
  ['labha', 'udvega', 'shubha', 'amrita', 'chara', 'roga', 'kaala', 'labha'],
];

export function calculateChoghadiya(
  sunriseMinutes: number,
  sunsetMinutes: number,
  weekdayIdx: number,
  currentTimeMinutes?: number,
  /** The next day's sunrise, where the night ends; today's stands in for it when not given. */
  nextSunriseMinutes: number = sunriseMinutes
): ChoghadiyaDayNight {
  const daySpan = sunsetMinutes - sunriseMinutes;
  const daySlotDuration = daySpan / 8;
  const nightSpan = (nextSunriseMinutes + 1440) - sunsetMinutes;
  const nightSlotDuration = nightSpan / 8;

  const dayOrder = DAY_CHOGHADIYA_ORDER[weekdayIdx % 7];
  const nightOrder = NIGHT_CHOGHADIYA_ORDER[weekdayIdx % 7];

  const nowMin = currentTimeMinutes !== undefined
    ? currentTimeMinutes
    : (() => {
        // IST wall-clock minutes so the live slot highlight is correct on any host
        return getIstClockMinutes(new Date());
      })();

  const dayChoghadiya: ChoghadiyaSlot[] = dayOrder.map((key, i) => {
    const def = CHOGHADIYA_DEFINITIONS[key];
    const startM = Math.round(sunriseMinutes + i * daySlotDuration);
    const endM = Math.round(sunriseMinutes + (i + 1) * daySlotDuration);
    const timeWin = formatOdiaTimeWindow(startM, endM);
    const isCurrent = nowMin >= 0 && nowMin >= startM && nowMin < endM;
    return {
      index: i,
      period: 'day',
      nameKey: key,
      nameOr: def.nameOr,
      nameHi: def.nameHi,
      nameEn: def.nameEn,
      rulerOr: def.rulerOr,
      rulerEn: def.rulerEn,
      nature: def.nature,
      natureOr: def.natureOr,
      significanceOr: def.significanceOr,
      startMinutes: startM,
      endMinutes: endM,
      startStrOr: minutesToOdiaTimeStr(startM),
      endStrOr: minutesToOdiaTimeStr(endM),
      timeRangeOr: timeWin.or,
      timeRangeEn: timeWin.en,
      isCurrent
    };
  });

  const nightChoghadiya: ChoghadiyaSlot[] = nightOrder.map((key, i) => {
    const def = CHOGHADIYA_DEFINITIONS[key];
    const startM = Math.round((sunsetMinutes + i * nightSlotDuration) % 1440);
    const endM = Math.round((sunsetMinutes + (i + 1) * nightSlotDuration) % 1440);
    const timeWin = formatOdiaTimeWindow(startM, endM);
    let isCurrent = false;
    if (nowMin >= 0) {
      if (startM < endM) {
        isCurrent = nowMin >= startM && nowMin < endM;
      } else {
        isCurrent = nowMin >= startM || nowMin < endM;
      }
    }
    return {
      index: i,
      period: 'night',
      nameKey: key,
      nameOr: def.nameOr,
      nameHi: def.nameHi,
      nameEn: def.nameEn,
      rulerOr: def.rulerOr,
      rulerEn: def.rulerEn,
      nature: def.nature,
      natureOr: def.natureOr,
      significanceOr: def.significanceOr,
      startMinutes: startM,
      endMinutes: endM,
      startStrOr: minutesToOdiaTimeStr(startM),
      endStrOr: minutesToOdiaTimeStr(endM),
      timeRangeOr: timeWin.or,
      timeRangeEn: timeWin.en,
      isCurrent
    };
  });

  return { dayChoghadiya, nightChoghadiya };
}

// ==========================================
// 24-HOUR PLANETARY HORA (ଗ୍ରହ ହୋରା ଚକ୍ର) ENGINE
// ==========================================

const PLANETARY_HORA_DEFS: Record<string, {
  nameOr: string;
  nameHi: string;
  nameEn: string;
  nature: 'shubh' | 'ashubh' | 'sam';
  natureOr: string;
  recommendationOr: string;
}> = {
  sun: {
    nameOr: 'ସୂର୍ଯ୍ୟ',
    nameHi: 'सूर्य',
    nameEn: 'Sun',
    nature: 'sam',
    natureOr: 'ସାଧାରଣ / ପ୍ରଶାସନିକ',
    recommendationOr: 'ସରକାରୀ କାର୍ଯ୍ୟ, ଉଚ୍ଚାଧିକାରୀ ସାକ୍ଷାତ, ଔଷଧ ସେବନ ଓ ମାଣିକ୍ୟ ଧାରଣ ପାଇଁ ପ୍ରଶସ୍ତ।'
  },
  venus: {
    nameOr: 'ଶୁକ୍ର',
    nameHi: 'शुक्र',
    nameEn: 'Venus',
    nature: 'shubh',
    natureOr: 'ଅତ୍ୟନ୍ତ ଶୁଭ',
    recommendationOr: 'ନୂତନ ବସ୍ତ୍ର, ଅଳଙ୍କାର, ସୁଗନ୍ଧି, ପ୍ରସାଧନ, କଳା, ସଙ୍ଗୀତ ଓ ବିବାହ ଚର୍ଚ୍ଚା।'
  },
  mercury: {
    nameOr: 'ବୁଧ',
    nameHi: 'बुध',
    nameEn: 'Mercury',
    nature: 'shubh',
    natureOr: 'ଶୁଭ / ବ୍ୟାପାରିକ',
    recommendationOr: 'ବାଣିଜ୍ୟ, ନୂତନ ଚୁକ୍ତିପତ୍ର ସ୍ୱାକ୍ଷର, ହିସାବ କିତାବ, ଶିକ୍ଷା ଓ ଲେଖନ କାର୍ଯ୍ୟ।'
  },
  moon: {
    nameOr: 'ଚନ୍ଦ୍ର',
    nameHi: 'चंद्र',
    nameEn: 'Moon',
    nature: 'shubh',
    natureOr: 'ଶୁଭ / ମାଙ୍ଗଳିକ',
    recommendationOr: 'ଜଳଜାତ କାର୍ଯ୍ୟ, ଦୂର ଯାତ୍ରା, ଗୃହ ପ୍ରବେଶ, କ୍ଷୀର/ଭୋଜନ ବ୍ୟବସାୟ ଓ ସ୍ତ୍ରୀ ସମ୍ପର୍କ।'
  },
  saturn: {
    nameOr: 'ଶନି',
    nameHi: 'शनि',
    nameEn: 'Saturn',
    nature: 'ashubh',
    natureOr: 'ମନ୍ଦ / ବର୍ଜନୀୟ',
    recommendationOr: 'କୌଣସି ନୂତନ ଶୁଭ କାର୍ଯ୍ୟ ନିଷେଧ। ଲୌହ, ତୈଳ, ଯନ୍ତ୍ରପାତି ଓ ବୃକ୍ଷ ରୋପଣ ପାଇଁ ଠିକ୍।'
  },
  jupiter: {
    nameOr: 'ବୃହସ୍ପତି (ଗୁରୁ)',
    nameHi: 'बृहस्पति (गुरु)',
    nameEn: 'Jupiter',
    nature: 'shubh',
    natureOr: 'ସର୍ବଶ୍ରେଷ୍ଠ ଶୁଭ',
    recommendationOr: 'ସମସ୍ତ ଶୁଭ କର୍ମ, ପୂଜା, ଯଜ୍ଞ, ବିଦ୍ୟାରମ୍ଭ, ସ୍ୱର୍ଣ୍ଣ କ୍ରୟ ଓ ଧାର୍ମିକ ଅନୁଷ୍ଠାନ।'
  },
  mars: {
    nameOr: 'ମଙ୍ଗଳ',
    nameHi: 'मंगल',
    nameEn: 'Mars',
    nature: 'ashubh',
    natureOr: 'କଠୋର / ସଂଘର୍ଷ',
    recommendationOr: 'ଭୂମି କ୍ରୟ, ଅସ୍ତ୍ରଶସ୍ତ୍ର, ଅଗ୍ନି କାର୍ଯ୍ୟ, ଋଣ ଶୋଧ ଓ ସାହସିକ ପଦକ୍ଷେପ।'
  }
};

const CHALDEAN_ORDER: Array<'sun' | 'venus' | 'mercury' | 'moon' | 'saturn' | 'jupiter' | 'mars'> = [
  'sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'
];

const WEEKDAY_FIRST_HORA_IDX = [0, 3, 6, 2, 5, 1, 4];

export function calculatePlanetaryHoras(
  sunriseMinutes: number,
  sunsetMinutes: number,
  weekdayIdx: number,
  currentTimeMinutes?: number,
  /** The next day's sunrise, where the night ends; today's stands in for it when not given. */
  nextSunriseMinutes: number = sunriseMinutes
): PlanetaryHoraSlot[] {
  const daySpan = sunsetMinutes - sunriseMinutes;
  const dayHoraDuration = daySpan / 12;
  const nightSpan = (nextSunriseMinutes + 1440) - sunsetMinutes;
  const nightHoraDuration = nightSpan / 12;

  const nowMin = currentTimeMinutes !== undefined
    ? currentTimeMinutes
    : (() => {
        // IST wall-clock minutes so the live slot highlight is correct on any host
        return getIstClockMinutes(new Date());
      })();

  const firstHoraLordIdx = WEEKDAY_FIRST_HORA_IDX[weekdayIdx % 7];
  const list: PlanetaryHoraSlot[] = [];

  // 12 Day Horas
  for (let k = 0; k < 12; k++) {
    const planetKey = CHALDEAN_ORDER[(firstHoraLordIdx + k) % 7];
    const def = PLANETARY_HORA_DEFS[planetKey];
    const startM = Math.round(sunriseMinutes + k * dayHoraDuration);
    const endM = Math.round(sunriseMinutes + (k + 1) * dayHoraDuration);
    const timeWin = formatOdiaTimeWindow(startM, endM);
    const isCurrent = nowMin >= 0 && nowMin >= startM && nowMin < endM;
    list.push({
      index: k,
      hourOfSunrise: k + 1,
      period: 'day',
      planetKey,
      planetNameOr: def.nameOr,
      planetNameHi: def.nameHi,
      planetNameEn: def.nameEn,
      nature: def.nature,
      natureOr: def.natureOr,
      recommendationOr: def.recommendationOr,
      startMinutes: startM,
      endMinutes: endM,
      startStrOr: minutesToOdiaTimeStr(startM),
      endStrOr: minutesToOdiaTimeStr(endM),
      timeRangeOr: timeWin.or,
      isCurrent
    });
  }

  // 12 Night Horas
  for (let k = 0; k < 12; k++) {
    const planetKey = CHALDEAN_ORDER[(firstHoraLordIdx + 12 + k) % 7];
    const def = PLANETARY_HORA_DEFS[planetKey];
    const startM = Math.round((sunsetMinutes + k * nightHoraDuration) % 1440);
    const endM = Math.round((sunsetMinutes + (k + 1) * nightHoraDuration) % 1440);
    const timeWin = formatOdiaTimeWindow(startM, endM);
    let isCurrent = false;
    if (nowMin >= 0) {
      if (startM < endM) {
        isCurrent = nowMin >= startM && nowMin < endM;
      } else {
        isCurrent = nowMin >= startM || nowMin < endM;
      }
    }
    list.push({
      index: 12 + k,
      hourOfSunrise: 13 + k,
      period: 'night',
      planetKey,
      planetNameOr: def.nameOr,
      planetNameHi: def.nameHi,
      planetNameEn: def.nameEn,
      nature: def.nature,
      natureOr: def.natureOr,
      recommendationOr: def.recommendationOr,
      startMinutes: startM,
      endMinutes: endM,
      startStrOr: minutesToOdiaTimeStr(startM),
      endStrOr: minutesToOdiaTimeStr(endM),
      timeRangeOr: timeWin.or,
      isCurrent
    });
  }

  return list;
}

// ==========================================
// 12 RASHI GHATA CHAKRA & CHANDRASHTAMA ENGINE
// ==========================================

const RASHI_GHATA_DATA = [
  { idx: 0, nameOr: 'ମେଷ', nameHi: 'मेष', nameEn: 'Aries', ghataVara: 0, ghataVaraOr: 'ରବିବାର', ghataTithi: [1, 6, 11], ghataTithiOr: 'ପ୍ରତିପଦ, ଷଷ୍ଠୀ, ଏକାଦଶୀ (ନନ୍ଦା)', ghataNakIdx: 9, ghataNakOr: 'ମଘା' },
  { idx: 1, nameOr: 'ବୃଷ', nameHi: 'वृषभ', nameEn: 'Taurus', ghataVara: 6, ghataVaraOr: 'ଶନିବାର', ghataTithi: [5, 10, 15], ghataTithiOr: 'ପଞ୍ଚମୀ, ଦଶମୀ, ପୂର୍ଣ୍ଣିମା (ପୂର୍ଣ୍ଣା)', ghataNakIdx: 12, ghataNakOr: 'ହସ୍ତା' },
  { idx: 2, nameOr: 'ମିଥୁନ', nameHi: 'मिथुन', nameEn: 'Gemini', ghataVara: 1, ghataVaraOr: 'ସୋମବାର', ghataTithi: [2, 7, 12], ghataTithiOr: 'ଦ୍ୱିତୀୟା, ସପ୍ତମୀ, ଦ୍ୱାଦଶୀ (ଭଦ୍ରା)', ghataNakIdx: 14, ghataNakOr: 'ସ୍ୱାତୀ' },
  { idx: 3, nameOr: 'କର୍କଟ', nameHi: 'कर्क', nameEn: 'Cancer', ghataVara: 3, ghataVaraOr: 'ବୁଧବାର', ghataTithi: [2, 7, 12], ghataTithiOr: 'ଦ୍ୱିତୀୟା, ସପ୍ତମୀ, ଦ୍ୱାଦଶୀ (ଭଦ୍ରା)', ghataNakIdx: 16, ghataNakOr: 'ଅନୁରାଧା' },
  { idx: 4, nameOr: 'ସିଂହ', nameHi: 'सिंह', nameEn: 'Leo', ghataVara: 6, ghataVaraOr: 'ଶନିବାର', ghataTithi: [3, 8, 13], ghataTithiOr: 'ତୃତୀୟା, ଅଷ୍ଟମୀ, ତ୍ରୟୋଦଶୀ (ଜୟା)', ghataNakIdx: 18, ghataNakOr: 'ମୂଳା' },
  { idx: 5, nameOr: 'କନ୍ୟା', nameHi: 'कन्या', nameEn: 'Virgo', ghataVara: 6, ghataVaraOr: 'ଶନିବାର', ghataTithi: [5, 10, 15], ghataTithiOr: 'ପଞ୍ଚମୀ, ଦଶମୀ, ଅମାବାସ୍ୟା (ପୂର୍ଣ୍ଣା)', ghataNakIdx: 21, ghataNakOr: 'ଶ୍ରବଣା' },
  { idx: 6, nameOr: 'ତୁଳା', nameHi: 'तुला', nameEn: 'Libra', ghataVara: 4, ghataVaraOr: 'ଗୁରୁବାର', ghataTithi: [4, 9, 14], ghataTithiOr: 'ଚତୁର୍ଥୀ, ନବମୀ, ଚତୁର୍ଦ୍ଦଶୀ (ରିକ୍ତା)', ghataNakIdx: 23, ghataNakOr: 'ଶତଭିଷା' },
  { idx: 7, nameOr: 'ବିଛା', nameHi: 'वृश्चिक', nameEn: 'Scorpio', ghataVara: 5, ghataVaraOr: 'ଶୁକ୍ରବାର', ghataTithi: [1, 6, 11], ghataTithiOr: 'ପ୍ରତିପଦ, ଷଷ୍ଠୀ, ଏକାଦଶୀ (ନନ୍ଦା)', ghataNakIdx: 26, ghataNakOr: 'ରେବତୀ' },
  { idx: 8, nameOr: 'ଧନୁ', nameHi: 'धनु', nameEn: 'Sagittarius', ghataVara: 5, ghataVaraOr: 'ଶୁକ୍ରବାର', ghataTithi: [3, 8, 13], ghataTithiOr: 'ତୃତୀୟା, ଅଷ୍ଟମୀ, ତ୍ରୟୋଦଶୀ (ଜୟା)', ghataNakIdx: 1, ghataNakOr: 'ଭରଣୀ' },
  { idx: 9, nameOr: 'ମକର', nameHi: 'मकर', nameEn: 'Capricorn', ghataVara: 2, ghataVaraOr: 'ମଙ୍ଗଳବାର', ghataTithi: [4, 9, 14], ghataTithiOr: 'ଚତୁର୍ଥୀ, ନବମୀ, ଚତୁର୍ଦ୍ଦଶୀ (ରିକ୍ତା)', ghataNakIdx: 3, ghataNakOr: 'ରୋହିଣୀ' },
  { idx: 10, nameOr: 'କୁମ୍ଭ', nameHi: 'कुंभ', nameEn: 'Aquarius', ghataVara: 4, ghataVaraOr: 'ଗୁରୁବାର', ghataTithi: [3, 8, 13], ghataTithiOr: 'ତୃତୀୟା, ଅଷ୍ଟମୀ, ତ୍ରୟୋଦଶୀ (ଜୟା)', ghataNakIdx: 5, ghataNakOr: 'ଆର୍ଦ୍ରା' },
  { idx: 11, nameOr: 'ମୀନ', nameHi: 'मीन', nameEn: 'Pisces', ghataVara: 5, ghataVaraOr: 'ଶୁକ୍ରବାର', ghataTithi: [5, 10, 15], ghataTithiOr: 'ପଞ୍ଚମୀ, ଦଶମୀ, ପୂର୍ଣ୍ଣିମା (ପୂର୍ଣ୍ଣା)', ghataNakIdx: 8, ghataNakOr: 'ଆଶ୍ଲେଷା' },
];

export function calculateGhataChakra(
  chandraRashiIdx: number,
  weekdayIdx: number,
  tithiNumber: number,
  nakshatraIdx: number
): RashiGhataInfo[] {
  return RASHI_GHATA_DATA.map((rashi) => {
    // Chandrashtama is 8th house from Janma Rashi (7 steps away)
    const isChandrashtama = ((chandraRashiIdx - rashi.idx + 12) % 12) === 7;
    const isGhataVara = weekdayIdx === rashi.ghataVara;
    const tithiBase = tithiNumber <= 15 ? tithiNumber : tithiNumber - 15;
    const isGhataTithi = rashi.ghataTithi.includes(tithiBase);
    const isGhataNakshatra = nakshatraIdx === rashi.ghataNakIdx;

    let overallStatus: 'shubh' | 'madhyam' | 'ashubh' = 'shubh';
    let overallStatusOr = 'ଶୁଭ ଓ ଅନୁକୂଳ (ସମସ୍ତ କାର୍ଯ୍ୟ ସିଦ୍ଧିଦାୟକ)';
    let remedyOr = 'ଆଜି କୌଣସି ବିଶେଷ ପ୍ରତିକାର ଆବଶ୍ୟକ ନାହିଁ। ଶୁଦ୍ଧ ଚିତ୍ତରେ କାର୍ଯ୍ୟ ଆରମ୍ଭ କରନ୍ତୁ।';

    if (isChandrashtama && isGhataVara) {
      overallStatus = 'ashubh';
      overallStatusOr = 'ଅତ୍ୟନ୍ତ ସାବଧାନ! (ଚନ୍ଦ୍ରାଷ୍ଟମ ଓ ଘାତବାର ସଂଯୋଗ)';
      remedyOr = 'ଆଜି କୌଣସି ନୂତନ ଚୁକ୍ତି, ଯାତ୍ରା କିମ୍ବା ବଡ଼ ଆର୍ଥିକ ବିନିଯୋଗରୁ ସମ୍ପୂର୍ଣ୍ଣ ବିରତ ରୁହନ୍ତୁ। ଶ୍ରୀମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଓ ହନୁମାନ ଚାଳିଶା ପାଠ କରନ୍ତୁ।';
    } else if (isChandrashtama) {
      overallStatus = 'ashubh';
      overallStatusOr = 'ଚନ୍ଦ୍ରାଷ୍ଟମ ଚାଲୁଅଛି (ମାନସିକ ଚିନ୍ତା ଓ ବାଧା)';
      remedyOr = 'ଚନ୍ଦ୍ରାଷ୍ଟମ ପ୍ରଭାବ କମାଇବା ପାଇଁ ଶିବଲିଙ୍ଗରେ କଞ୍ଚା କ୍ଷୀର ଓ ଜଳ ଅର୍ପଣ କରନ୍ତୁ ଏବଂ "ଓଁ ସୋମାୟ ନମଃ" ଜପ କରନ୍ତୁ।';
    } else if (isGhataVara) {
      overallStatus = 'ashubh';
      overallStatusOr = 'ଘାତ ବାର ଅଟେ (କାର୍ଯ୍ୟରେ ବିଳମ୍ବ ଓ ବିବାଦ)';
      remedyOr = 'ଘାତ ବାର ଦୋଷ ଶାନ୍ତି ପାଇଁ ଇଷ୍ଟଦେବଙ୍କୁ ଧୂପ-ଦୀପ ଅର୍ପଣ କରି ପ୍ରସାଦ ସେବନ ପରେ କାର୍ଯ୍ୟାରମ୍ଭ କରନ୍ତୁ।';
    } else if (isGhataTithi || isGhataNakshatra) {
      overallStatus = 'madhyam';
      overallStatusOr = isGhataTithi ? 'ଘାତ ତିଥି ସ୍ପର୍ଶ (ସାଧାରଣ ସାବଧାନତା)' : 'ଘାତ ନକ୍ଷତ୍ର (ମଧ୍ୟମ ଶୁଭ)';
      remedyOr = 'ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଶୁଭ କାର୍ଯ୍ୟ ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ କିମ୍ବା ଶୁଭ ଚୌଘଡ଼ିଆରେ ସମ୍ପାଦନ କରନ୍ତୁ।';
    }

    return {
      rashiIdx: rashi.idx,
      rashiNameOr: rashi.nameOr,
      rashiNameHi: rashi.nameHi,
      rashiNameEn: rashi.nameEn,
      isChandrashtama,
      isGhataVara,
      isGhataTithi,
      isGhataNakshatra,
      overallStatus,
      overallStatusOr,
      remedyOr,
      ghataVaraNameOr: rashi.ghataVaraOr,
      ghataTithiNameOr: rashi.ghataTithiOr,
      ghataNakshatraNameOr: rashi.ghataNakOr
    };
  });
}

// ==========================================
// VEDIC SANKALPA GENERATOR (ପବିତ୍ର ସଙ୍କଳ୍ପ ପାଠ)
// ==========================================

const VAARA_SANSKRIT_OR: Record<string, string> = {
  Ravivara: 'ରବି',
  Somavara: 'ସୋମ',
  Mangalavara: 'ମଙ୍ଗଳ',
  Budhavara: 'ବୁଧ',
  Guruvara: 'ଗୁରୁ',
  Shukravara: 'ଶୁକ୍ର',
  Shanivara: 'ଶନି'
};

export const YOGA_SHASTRIC_INFO: Record<string, {
  or: string;
  hi: string;
  en: string;
  nature: 'shubh' | 'madhyam' | 'ashubh';
  natureOr: string;
  natureHi: string;
  natureEn: string;
}> = {
  Vishkambha: { or: 'ବିଷ୍କମ୍ଭ', hi: 'विष्कम्भ', en: 'Vishkambha', nature: 'madhyam', natureOr: 'ମିଶ୍ର ଫଳ (ପ୍ରଥମ ଭାଗ ବର୍ଜ୍ୟ)', natureHi: 'मिश्र फल', natureEn: 'Mixed' },
  Priti: { or: 'ପ୍ରୀତି', hi: 'प्रीति', en: 'Priti', nature: 'shubh', natureOr: 'ଶୁଭ ଯୋଗ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Ayushman: { or: 'ଆୟୁଷ୍ମାନ', hi: 'आयुष्मान', en: 'Ayushman', nature: 'shubh', natureOr: 'ଆୟୁଷ୍ୟକାରୀ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Saubhagya: { or: 'ସୌଭାଗ୍ୟ', hi: 'सौभाग्य', en: 'Saubhagya', nature: 'shubh', natureOr: 'ସୌଭାଗ୍ୟପ୍ରଦ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Shobhana: { or: 'ଶୋଭନ', hi: 'शोभन', en: 'Shobhana', nature: 'shubh', natureOr: 'ଅତ୍ୟନ୍ତ ଶୁଭ', natureHi: 'अत्यंत शुभ', natureEn: 'Highly Auspicious' },
  Atiganda: { or: 'ଅତିଗଣ୍ଡ', hi: 'अतिगण्ड', en: 'Atiganda', nature: 'ashubh', natureOr: 'ବାଧାକାରକ (ସାବଧାନ)', natureHi: 'सावधान योग', natureEn: 'Caution Advised' },
  Sukarma: { or: 'ସୁକର୍ମା', hi: 'सुकर्मा', en: 'Sukarma', nature: 'shubh', natureOr: 'ସତ୍‌କର୍ମ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Dhriti: { or: 'ଧୃତି', hi: 'धृति', en: 'Dhriti', nature: 'shubh', natureOr: 'ଧୈର୍ଯ୍ୟ ଓ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Shoola: { or: 'ଶୂଳ', hi: 'शूल', en: 'Shoola', nature: 'ashubh', natureOr: 'କଷ୍ଟଦାୟକ (ପ୍ରଥମ ଘଟୀ ବର୍ଜ୍ୟ)', natureHi: 'कठोर योग', natureEn: 'Unfavorable' },
  Ganda: { or: 'ଗଣ୍ଡ', hi: 'गण्ड', en: 'Ganda', nature: 'ashubh', natureOr: 'ଗଣ୍ଡଦୋଷ (ସାବଧାନ)', natureHi: 'गण्ड योग', natureEn: 'Caution Advised' },
  Vriddhi: { or: 'ବୃଦ୍ଧି', hi: 'वृद्धि', en: 'Vriddhi', nature: 'shubh', natureOr: 'ଶ୍ରୀବୃଦ୍ଧିକାରକ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Dhruva: { or: 'ଧ୍ରୁବ', hi: 'ध्रुव', en: 'Dhruva', nature: 'shubh', natureOr: 'ସ୍ଥାୟୀ ଶୁଭ ଯୋଗ', natureHi: 'स्थायी शुभ', natureEn: 'Fixed Auspicious' },
  Vyaghata: { or: 'ବ୍ୟାଘାତ', hi: 'व्याघात', en: 'Vyaghata', nature: 'ashubh', natureOr: 'ବିଘ୍ନକାରକ (ସାବଧାନ)', natureHi: 'विघ्न योग', natureEn: 'Unfavorable' },
  Harshana: { or: 'ହର୍ଷଣ', hi: 'हर्षण', en: 'Harshana', nature: 'shubh', natureOr: 'ଆନନ୍ଦଦାୟକ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Vajra: { or: 'ବଜ୍ର', hi: 'वज्र', en: 'Vajra', nature: 'madhyam', natureOr: 'କଠୋର (ଆଦ୍ୟ ଭାଗ ବର୍ଜ୍ୟ)', natureHi: 'मिश्र योग', natureEn: 'Mixed' },
  Siddhi: { or: 'ସିଦ୍ଧି', hi: 'सिद्धि', en: 'Siddhi', nature: 'shubh', natureOr: 'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି', natureHi: 'सर्वसिद्धि शुभ', natureEn: 'Supreme Auspicious' },
  Vyatipata: { or: 'ବ୍ୟତୀପାତ', hi: 'व्यतीपात', en: 'Vyatipata', nature: 'ashubh', natureOr: 'ବ୍ୟତୀପାତ (ବର୍ଜନୀୟ)', natureHi: 'वर्जनीय योग', natureEn: 'Avoid New Starts' },
  Variyan: { or: 'ବରୀୟାନ', hi: 'वरीयान', en: 'Variyan', nature: 'shubh', natureOr: 'ଆରାମ ଓ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Parigha: { or: 'ପରିଘ', hi: 'परिघ', en: 'Parigha', nature: 'madhyam', natureOr: 'ପୂର୍ବାର୍ଦ୍ଧ ବର୍ଜ୍ୟ', natureHi: 'मध्यम योग', natureEn: 'First Half Avoid' },
  Shiva: { or: 'ଶିବ', hi: 'शिव', en: 'Shiva', nature: 'shubh', natureOr: 'ମଙ୍ଗଳମୟ ଶୁଭ', natureHi: 'अत्यंत शुभ', natureEn: 'Highly Auspicious' },
  Siddha: { or: 'ସିଦ୍ଧ', hi: 'सिद्ध', en: 'Siddha', nature: 'shubh', natureOr: 'ସିଦ୍ଧିପ୍ରଦ ଶୁଭ', natureHi: 'सिद्धि शुभ', natureEn: 'Very Auspicious' },
  Sadhya: { or: 'ସାଧ୍ୟ', hi: 'साध्य', en: 'Sadhya', nature: 'shubh', natureOr: 'କାର୍ଯ୍ୟସାଧକ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Shubha: { or: 'ଶୁଭ', hi: 'शुभ', en: 'Shubha', nature: 'shubh', natureOr: 'ପରମ ଶୁଭ ଯୋଗ', natureHi: 'परम शुभ', natureEn: 'Most Auspicious' },
  Shukla: { or: 'ଶୁକ୍ଳ', hi: 'शुक्ल', en: 'Shukla', nature: 'shubh', natureOr: 'ଉଜ୍ଜ୍ୱଳ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Brahma: { or: 'ବ୍ରହ୍ମ', hi: 'ब्रह्म', en: 'Brahma', nature: 'shubh', natureOr: 'ଜ୍ଞାନ ଓ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Indra: { or: 'ଇନ୍ଦ୍ର', hi: 'इन्द्र', en: 'Indra', nature: 'shubh', natureOr: 'ଐଶ୍ୱର୍ଯ୍ୟ ଶୁଭ', natureHi: 'शुभ योग', natureEn: 'Auspicious' },
  Vaidhriti: { or: 'ବୈଧୃତି', hi: 'वैधृति', en: 'Vaidhriti', nature: 'ashubh', natureOr: 'ବୈଧୃତି (ଦାନ-ଜପ ବିହିତ)', natureHi: 'जप-दान योग', natureEn: 'Good for Chanting Only' }
};

const KARANA_NAMES_OR_LIST: Record<string, string> = {
  Bava: 'ବବ',
  Balava: 'ବାଳବ',
  Kaulava: 'କୌଳବ',
  Taitila: 'ତୈତିଳ',
  Gara: 'ଗର',
  Vanija: 'ବଣିଜ',
  Vishti: 'ବିଷ୍ଟି (ଭଦ୍ରା)',
  Shakuni: 'ଶକୁନି',
  Chatushpada: 'ଚତୁଷ୍ପଦ',
  Naga: 'ନାଗ',
  Kintughna: 'କିଂସ୍ତୁଘ୍ନ'
};

const TITHI_FOOD_RESTRICTIONS_HI: Record<number, string> = {
  1: 'कुम्हड़ा (पेठा) सेवन निषेध',
  2: 'बृहती (छोटा बैंगन) सेवन निषेध',
  3: 'परवल (पटल) सेवन निषेध',
  4: 'मूली सेवन निषेध',
  5: 'बेल (बिल्व फल) सेवन निषेध',
  6: 'नीम सेवन निषेध',
  7: 'ताड़ फल सेवन निषेध',
  8: 'नारियल सेवन निषेध',
  9: 'लौकी सेवन निषेध',
  10: 'कलमी साग सेवन निषेध',
  11: 'अन्न व सेम सेवन निषेध (एकादशी)',
  12: 'पोई साग व मसूर दाल सेवन निषेध',
  13: 'बैंगन सेवन निषेध',
  14: 'उड़द सेवन निषेध',
  15: 'मांसाहार सेवन निषेध (पूर्णिमा)',
  30: 'मांसाहार सेवन निषेध (अमावस्या)'
};

export function getTithiFoodRestrictionI18n(tithiNumber: number): { or: string; hi: string; en: string } {
  const key = tithiNumber === 30 ? 30 : ((tithiNumber - 1) % 15) + 1;
  const entry = TITHI_FOOD_RESTRICTIONS[key];
  return {
    or: entry?.or || 'କୌଣସି ବିଶେଷ ନିଷେଧ ନାହିଁ (ଶୁଦ୍ଧ ସାତ୍ତ୍ୱିକ ଆହାର ଉତ୍ତମ)',
    hi: TITHI_FOOD_RESTRICTIONS_HI[key] || 'कोई विशेष निषेध नहीं (शुद्ध सात्विक भोजन उत्तम)',
    en: entry?.en || 'No specific restrictions; sattvic food recommended'
  };
}

const NAKSHATRA_HI_LIST = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा',
  'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी', 'हस्त', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती'
];

const NAKSHATRA_OR_LIST_PURE = [
  'ଅଶ୍ୱିନୀ', 'ଭରଣୀ', 'କୃତ୍ତିକା', 'ରୋହିଣୀ', 'ମୃଗଶିରା', 'ଆର୍ଦ୍ରା', 'ପୁନର୍ବସୁ', 'ପୁଷ୍ୟା', 'ଆଶ୍ଲେଷା',
  'ମଘା', 'ପୂର୍ବାଫାଲ୍‌ଗୁନୀ', 'ଉତ୍ତରାଫାଲ୍‌ଗୁନୀ', 'ହସ୍ତା', 'ଚିତ୍ରା', 'ସ୍ୱାତୀ', 'ବିଶାଖା', 'ଅନୁରାଧା', 'ଜ୍ୟେଷ୍ଠା',
  'ମୂଳା', 'ପୂର୍ବାଷାଢ଼ା', 'ଉତ୍ତରାଷାଢ଼ା', 'ଶ୍ରବଣା', 'ଧନିଷ୍ଠା', 'ଶତଭିଷା', 'ପୂର୍ବଭାଦ୍ରପଦ', 'ଉତ୍ତରଭାଦ୍ରପଦ', 'ରେବତୀ'
];

export function getTarabalaChandrabalaI18n(
  dayInfo: DynamicOdiaDayInfo,
  isViewingToday: boolean = true,
  overrideNakNumber?: number,
  overrideMoonRashiIdx?: number
): {
  tarabala: { or: string; hi: string; en: string };
  chandrabala: { or: string; hi: string; en: string };
} {
  const effectiveNakNum = overrideNakNumber ?? dayInfo.panjika.nakshatra.number;
  const nakIdx = Math.max(0, (effectiveNakNum - 1) % 27);
  const rashiIdx = (() => {
    if (typeof overrideMoonRashiIdx === 'number' && Number.isFinite(overrideMoonRashiIdx)) {
      return ((Math.trunc(overrideMoonRashiIdx) % 12) + 12) % 12;
    }
    const sputaMoonIdx = dayInfo.navagrahaSputa?.grahas?.find((g) => g.id === 'moon')?.rashiIndex;
    const fallbackMoonIdx = Object.values(RASHI_OR_MAP).findIndex((r) => r.or === dayInfo.chandraRashiInfo?.rashiOr);
    return (((sputaMoonIdx ?? (fallbackMoonIdx >= 0 ? fallbackMoonIdx : 0)) % 12) + 12) % 12;
  })();

  // All 15 auspicious birth stars across all 3 Navatara Paryayas (Sampat=1, Kshema=3, Sadhaka=5, Mitra=7, ParamaMitra=8 mod 9)
  const shubhMod9 = new Set([1, 3, 5, 7, 8]);
  const shubhIndices: number[] = [];
  for (let j = 0; j < 27; j++) {
    if (shubhMod9.has(((nakIdx - j + 27) % 27) % 9)) {
      shubhIndices.push(j);
    }
  }
  const nakOr = shubhIndices.map((idx) => NAKSHATRA_OR_LIST_PURE[idx]);
  const nakHi = shubhIndices.map((idx) => NAKSHATRA_HI_LIST[idx]);
  const nakEn = shubhIndices.map((idx) => NAKSHATRA_NAMES[idx]);

  const rashiOffs = [0, 2, 5, 6, 9, 10];
  const rashiOr = rashiOffs.map((off) => RASHI_OR_MAP[(rashiIdx - off + 12) % 12].or);
  const rashiHi = rashiOffs.map((off) => RASHI_OR_MAP[(rashiIdx - off + 12) % 12].hi);
  const rashiEn = rashiOffs.map((off) => RASHI_OR_MAP[(rashiIdx - off + 12) % 12].en.split(' ')[0]);

  const dayWordOr = isViewingToday ? 'ଆଜି ' : 'ଏହି ଦିନ ';
  const dayWordHi = isViewingToday ? 'आज ' : 'इस दिन ';
  const dayWordEn = isViewingToday ? 'today' : 'on this date';

  return {
    tarabala: {
      or: `${nakOr.join(', ')} ଜନ୍ମ ନକ୍ଷତ୍ରଧାରୀଙ୍କ ପାଇଁ ${dayWordOr}ଶୁଭ ତାରାବଳ (ସମ୍ପତ୍, କ୍ଷେମ, ସାଧକ, ମିତ୍ର, ପରମମିତ୍ର)।`,
      hi: `${nakHi.join(', ')} जन्म नक्षत्र वालों के लिए ${dayWordHi}शुभ ताराबल है (संपत, क्षेम, साधक, मित्र, परममित्र)।`,
      en: `Auspicious Tarabala ${dayWordEn} for 15 birth stars: ${nakEn.join(', ')}.`
    },
    chandrabala: {
      or: `${rashiOr.join(', ')} ରାଶିଙ୍କ ପାଇଁ ${dayWordOr}ଚନ୍ଦ୍ରବଳ ଅନୁକୂଳ ଓ ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧିଦାୟକ।`,
      hi: `${rashiHi.join(', ')} राशि वालों के लिए ${dayWordHi}चंद्रबल अनुकूल एवं कार्यसिद्धिदायक है।`,
      en: `Favorable Chandrabala ${dayWordEn} for Moon signs: ${rashiEn.join(', ')}.`
    }
  };
}

export function getGhataItemI18n(
  info: RashiGhataInfo,
  isViewingToday: boolean = true,
  isAbhijitAuspicious: boolean = true,
  isOdishaContext: boolean = true
): {
  status: { or: string; hi: string; en: string };
  remedy: { or: string; hi: string; en: string };
  vara: { or: string; hi: string; en: string };
  nak: { or: string; hi: string; en: string };
} {
  const ghataMeta = RASHI_GHATA_DATA[info.rashiIdx] || RASHI_GHATA_DATA[0];
  const varaNamesHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const varaNamesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const nakIdx = ghataMeta.ghataNakIdx;

  let statusHi = 'शुभ व अनुकूल (सभी कार्य सिद्धिदायक)';
  let statusEn = 'Favorable & Auspicious for all activities';
  let remedyHi = isViewingToday
    ? 'आज किसी विशेष उपाय की आवश्यकता नहीं। शुद्ध मन से कार्य आरंभ करें।'
    : 'इस दिन किसी विशेष उपाय की आवश्यकता नहीं। शुद्ध मन से कार्य आरंभ करें।';
  let remedyEn = isViewingToday
    ? 'No special remedy needed today; proceed with confidence and positive intent.'
    : 'No special remedy needed on this date; proceed with confidence and positive intent.';

  if (info.isChandrashtama && info.isGhataVara) {
    statusHi = 'अत्यंत सावधान! (चंद्राष्टम एवं घातवार योग)';
    statusEn = 'High Caution (Chandrashtama + Ghata Vaara)';
    remedyHi = isViewingToday
      ? 'आज नए अनुबंध, लंबी यात्रा या बड़े निवेश से बचें। महामृत्युंजय मंत्र व हनुमान चालीसा का पाठ करें।'
      : 'इस दिन नए अनुबंध, लंबी यात्रा या बड़े निवेश से बचें। महामृत्युंजय मंत्र व हनुमान चालीसा का पाठ करें।';
    remedyEn = isViewingToday
      ? 'Avoid major new contracts, long travel or big investments today; chant Mahamrityunjaya mantra.'
      : 'Avoid major new contracts, long travel or big investments on this date; chant Mahamrityunjaya mantra.';
  } else if (info.isChandrashtama) {
    statusHi = 'चंद्राष्टम चल रहा है (मानसिक तनाव एवं बाधा)';
    statusEn = 'Chandrashtama Active (Moon in 8th House — Caution)';
    remedyHi = 'चंद्राष्टम शांति हेतु शिवलिंग पर कच्चा दूध व जल अर्पित करें तथा "ॐ सोमाय नमः" का जप करें।';
    remedyEn = 'Offer water and raw milk to Shiva Linga and chant "Om Somaya Namah" to pacify lunar stress.';
  } else if (info.isGhataVara) {
    statusHi = 'घात वार है (कार्य में विलंब व विवाद संभव)';
    statusEn = 'Ghata Vaara (Weekday Caution — Avoid Risk)';
    remedyHi = 'घात वार दोष शांति हेतु इष्टदेव को धूप-दीप अर्पित कर प्रसाद ग्रहण के बाद कार्य आरंभ करें।';
    remedyEn = 'Offer incense and lamp to your Ishta Devata and partake sacred Prasad before starting work.';
  } else if (info.isGhataTithi || info.isGhataNakshatra) {
    statusHi = info.isGhataTithi ? 'घात तिथि स्पर्श (सामान्य सावधानी)' : 'घात नक्षत्र (मध्यम शुभ)';
    statusEn = info.isGhataTithi ? 'Ghata Tithi Touch (Mild Caution)' : 'Ghata Nakshatra (Moderate Day)';
    remedyHi = isAbhijitAuspicious
      ? 'महत्वपूर्ण शुभ कार्य अभिजित मुहूर्त या शुभ चौघड़िया में संपन्न करें।'
      : 'महत्वपूर्ण शुभ कार्य विजय मुहूर्त या शुभ चौघड़िया में संपन्न करें।';
    remedyEn = isAbhijitAuspicious
      ? 'Schedule major auspicious tasks during Abhijit Muhurta or Shubha Choghadiya.'
      : 'Schedule major auspicious tasks during Vijaya Muhurta or Shubha Choghadiya.';
  }

  let statusOr = info.overallStatusOr;
  let remedyOr = info.remedyOr;
  if (!isAbhijitAuspicious) {
    remedyOr = remedyOr.replace(/ଅଭିଜିତ୍\s*ମୁହୂର୍ତ୍ତ/g, 'ବିଜୟ ମୁହୂର୍ତ୍ତ');
  }
  if (!isOdishaContext) {
    remedyOr = remedyOr.replace(/ଅମୃତ\s*ବେଳା/g, 'ଶୁଭ ଚୌଘଡ଼ିଆ');
  }
  if (!isViewingToday) {
    statusOr = statusOr.replace(/ଆଜିର /g, 'ଏହି ଦିନର ').replace(/ଆଜି /g, 'ଏହି ଦିନ ');
    remedyOr = remedyOr.replace(/ଆଜିର /g, 'ଏହି ଦିନର ').replace(/ଆଜି /g, 'ଏହି ଦିନ ');
  }

  return {
    status: { or: statusOr, hi: statusHi, en: statusEn },
    remedy: { or: remedyOr, hi: remedyHi, en: remedyEn },
    vara: { or: info.ghataVaraNameOr, hi: varaNamesHi[ghataMeta.ghataVara], en: varaNamesEn[ghataMeta.ghataVara] },
    nak: { or: NAKSHATRA_OR_LIST_PURE[nakIdx] || info.ghataNakshatraNameOr, hi: NAKSHATRA_HI_LIST[nakIdx], en: NAKSHATRA_NAMES[nakIdx] }
  };
}

/** First Sunia counted in Gajapati Dibyasingha Deva's Anka (regnal-year) sequence. */
export const GAJAPATI_ANKA_FIRST_SUNIA = 1970;

/**
 * The Gajapati Anka is the regnal count of the reigning Gajapati of Puri, so it is known only
 * for the present reign — from Sunia 1970 up to the coming year's Panjika. Earlier years (previous
 * Gajapatis) and far-future years (successor unknown) get `ankaNumber: null`; the Amli year
 * (Sunia year − 592) is pure era arithmetic and is valid for every year 1900–2150.
 */
export function getGajapatiAnkaAndAmli(
  gregorianYear: number,
  gregorianMonth: number,
  lunarMonthId: string,
  isShukla: boolean,
  tithiNumber: number,
  isAdhikaMasa: boolean = false,
  now: Date = new Date()
): { ankaNumber: number | null; amliYear: number } {
  // Sunia (Odia Royal & Revenue New Year) commences on Nija Bhadraba Shukla Dwadashi (~Aug/Sep).
  const isPostSuniaSameCalendarYear =
    gregorianMonth >= 7 &&
    (
      ['aswina', 'ashwina', 'kartika', 'margasira', 'pausha', 'magha'].includes(lunarMonthId) ||
      (!isAdhikaMasa && lunarMonthId === 'bhadraba' && isShukla && tithiNumber >= 12)
    );
  const suniaYear = isPostSuniaSameCalendarYear ? gregorianYear : gregorianYear - 1;
  const amliYear = suniaYear - 592; // e.g., Sunia Sep 2026 => Amli 1434

  const lastKnownSunia = getIstCivilDateParts(now).year + 1;
  if (suniaYear < GAJAPATI_ANKA_FIRST_SUNIA || suniaYear > lastKnownSunia) {
    return { ankaNumber: null, amliYear };
  }

  // Historical Anka sequence skips numbers ending in 6 or 0 (except 10),
  // anchored to Gajapati Dibyasingha Deva whose 71st Anka began at Sunia 2026.
  const targetStep = suniaYear - GAJAPATI_ANKA_FIRST_SUNIA; // 2026 -> 56th step in sequence starting at 2
  let ankaNumber = 2;
  let steps = 0;
  while (steps < targetStep) {
    ankaNumber += 1;
    while (ankaNumber % 10 === 6 || (ankaNumber % 10 === 0 && ankaNumber !== 10)) {
      ankaNumber += 1;
    }
    steps += 1;
  }
  return { ankaNumber, amliYear };
}

const VAARA_SANSKRIT_HI: Record<string, string> = {
  Ravivara: 'रवि',
  Somavara: 'सोम',
  Mangalavara: 'मंगल',
  Budhavara: 'बुध',
  Guruvara: 'गुरु',
  Shukravara: 'शुक्र',
  Shanivara: 'शनि'
};

const KARANA_NAMES_HI_LIST: Record<string, string> = {
  Bava: 'बव',
  Balava: 'बालव',
  Kaulava: 'कौलव',
  Taitila: 'तैतिल',
  Gara: 'गर',
  Vanija: 'वणिज',
  Vishti: 'विष्टि (भद्रा)',
  Shakuni: 'शकुनि',
  Chatushpada: 'चतुष्पद',
  Naga: 'नाग',
  Kintughna: 'किंस्तुघ्न'
};

const SANKALPA_PURPOSE_IDS: Record<string, SankalpaPurpose> = {
  daily_puja: 'daily_puja',
  vrata: 'vrata',
  gruha_shanti: 'gruha_shanti',
  dana_dharma: 'dana_dharma',
  karya_siddhi: 'karya_siddhi',
  ganesh_chaturthi: 'ganesh_chaturthi',
  lakshmi_diwali: 'lakshmi_diwali',
  durga_navaratri: 'durga_navaratri',
  shivaratri_rudra: 'shivaratri_rudra',
  satyanarayana_puja: 'satyanarayana_puja',
  'ବ୍ରତ-ଉପବାସ ଉଦ୍ୟାପନ କର୍ମଣି': 'vrata',
  'ଗୃହ ଶାନ୍ତି, ସ୍ୱାସ୍ଥ୍ୟ ଓ ଐଶ୍ୱର୍ଯ୍ୟ ପ୍ରାପ୍ତି': 'gruha_shanti',
  'ଦାନ-ଧର୍ମ ଓ ପୂଣ୍ୟ ଲାଭାର୍ଥେ': 'dana_dharma',
  'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି ଓ ସଙ୍କଟ ମୋଚନ': 'karya_siddhi'
};
/** Aryavarta is the land between the Himalaya and the Vindhya; the southern states do not say it. */
const ARYAVARTA_STATES = new Set([
  'Jammu and Kashmir', 'Himachal Pradesh', 'Punjab', 'Chandigarh', 'Haryana', 'Delhi', 'Uttarakhand', 'Uttar Pradesh',
  'Rajasthan', 'Madhya Pradesh', 'Bihar', 'Jharkhand', 'West Bengal'
]);
const rashiIndexOf = (en: string) => Math.max(0, Object.values(RASHI_OR_MAP).findIndex((r) => r.en === en));
const toDevanagariDigits = (text: string) => text.replace(/[0-9]/g, (d) => String.fromCharCode(0x0966 + Number(d)));

export function generateVedicSankalpa(
  dayInfo: DynamicOdiaDayInfo,
  city: OdishaCityLocation,
  devoteeName: string = 'ଶ୍ରୀମାନ୍ ଭକ୍ତ',
  gotra: string = 'କାଶ୍ୟପ',
  purpose: string = 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ',
  isViewingToday: boolean = true
): VedicSankalpaData {
  const y = dayInfo.gregorianYear;
  const activeStateEn = dayInfo.stateEn || inferStateFromLocation(city);
  const isOdisha = activeStateEn === 'Odisha';
  const stateLabel = getStateTrilingualName(activeStateEn);

  const cleanCityOr = stripStateSuffix(city.nameOr, stateLabel.or) || stateLabel.or;
  const cleanCityHi = stripStateSuffix(city.nameHi, stateLabel.hi) || stateLabel.hi;
  const cleanCityEn = stripStateSuffix(city.nameEn, stateLabel.en) || stateLabel.en;

  // Exact Hindu & Regional Historical Eras (fixing late-March Chaitra Shukla 1 transitions & Gujarati Kartikadi)
  const rc = dayInfo.regionalCalendar;
  const fallbackBeforeNewYear =
    dayInfo.gregorianMonth < 3 && ['pausha', 'magha', 'phalguna', 'chaitra'].includes(dayInfo.lunarMonthId);
  const fallbackBase = fallbackBeforeNewYear ? y - 1 : y;

  const vikramNum = rc?.vikramSamvatYear ?? fallbackBase + 57;
  const shakaNum = rc?.shakaSamvatYear ?? fallbackBase - 78;
  const kaliNum = rc?.kaliyugaYear ?? fallbackBase + 3101;
  const samvatsara = rc?.samvatsara;
  const samvClauseOr = samvatsara ? `, ${samvatsara.or} ନାମ ସମ୍ବତ୍ସରେ` : '';
  const samvClauseHi = samvatsara ? `, ${samvatsara.hi} नाम संवत्सरे` : '';
  const alreadyHasSamv = Boolean(samvatsara && rc?.primaryEra.en.includes(samvatsara.en));
  const regionalEraNoteEn = rc ? `${rc.primaryEra.en}${samvatsara && !alreadyHasSamv ? ` (${samvatsara.en})` : ''}` : `Vikram Samvat ${vikramNum}`;

  const vikramSamvat = `${formatOdiaNum(vikramNum)} ବିକ୍ରମାବ୍ଦ`;
  const shakaSamvat = `${formatOdiaNum(shakaNum)} ଶକାବ୍ଦ`;
  const kaliyugaYear = `${formatOdiaNum(kaliNum)} କଳିଯୁଗାବ୍ଦ`;

  const vikramSamvatHi = `विक्रम संवत् ${formatDevanagariNum(vikramNum)}`;
  const shakaSamvatHi = `शक संवत् ${formatDevanagariNum(shakaNum)}`;
  const kaliyugaYearHi = `कलियुगाब्द ${formatDevanagariNum(kaliNum)}`;

  const vikramSamvatEn = `Vikram Samvat ${vikramNum}`;
  const shakaSamvatEn = `Shaka Samvat ${shakaNum}`;
  const kaliyugaYearEn = `Kaliyuga ${kaliNum}`;

  const solarIdx = dayInfo.odiaSolarMonth.index;
  const isUttarayana = solarIdx >= 9 || solarIdx <= 2;
  const ayanaOr = isUttarayana ? 'ଉତ୍ତରାୟଣ' : 'ଦକ୍ଷିଣାୟନ';
  const ayanaHi = isUttarayana ? 'उत्तरायण' : 'दक्षिणायन';
  const ayanaEn = isUttarayana ? 'Uttarayana' : 'Dakshinayana';

  const rituOr = dayInfo.rituInfo.or;
  const rituHi = dayInfo.rituInfo.hi;
  const rituEn = dayInfo.rituInfo.en || 'Vasanta';
  const solarMonthOr = dayInfo.odiaSolarMonth.nameOr;
  const solarDayOr = `${formatOdiaNum(dayInfo.odiaSolarDay)} ଦିବସ`;
  const lunarMonthOr = dayInfo.lunarMonthName.or;
  /** The month's name alone: the sentence adds "ମାସ" itself. */
  const lunarMonthNameOr = lunarMonthOr.replace(/\s*ଚାନ୍ଦ୍ରମାସ/, '');
  const lunarMonthHi = dayInfo.lunarMonthName.hi
    .replace(/\s*\(अमांत\)/g, '')
    .replace(/\s*चंद्र मास/g, '')
    .trim();
  const pakshaOr = dayInfo.isShukla ? 'ଶୁକ୍ଳପକ୍ଷ' : 'କୃଷ୍ଣପକ୍ଷ';
  const pakshaHi = dayInfo.isShukla ? 'शुक्लपक्ष' : 'कृष्णपक्ष';
  const tithiNamePureOr = getOdiaTithiOnly(dayInfo.tithiNumber);
  const tithiOr = `${tithiNamePureOr} ତିଥି`;
  const tithiNamePureHi = getHindiTithiOnly(dayInfo.tithiNumber);
  const tithiHi = `${tithiNamePureHi} तिथि`;
  const vaaraBaseOr = VAARA_SANSKRIT_OR[dayInfo.panjika.vaara] || 'ରବି';
  const vaaraOr = `${vaaraBaseOr}ବାସର`;
  const vaaraBaseHi = VAARA_SANSKRIT_HI[dayInfo.panjika.vaara] || 'रवि';
  const vaaraHi = `${vaaraBaseHi}वासर`;
  const nakNamePureOr = NAKSHATRA_OR_MAP[dayInfo.panjika.nakshatra.nameKey] || 'ଅଶ୍ୱିନୀ';
  const nakshatraOr = `${nakNamePureOr} ନକ୍ଷତ୍ର`;
  const nakNamePureHi = NAKSHATRA_HI_MAP[dayInfo.panjika.nakshatra.nameKey] || 'अश्विनी';
  const nakshatraHi = `${nakNamePureHi} नक्षत्र`;
  const yogaInfo = YOGA_SHASTRIC_INFO[dayInfo.panjika.yoga.nameKey];
  const yogaNamePureOr = yogaInfo?.or || 'ବିଷ୍କମ୍ଭ';
  const yogaOr = `${yogaNamePureOr} ଯୋଗ`;
  const yogaNamePureHi = yogaInfo?.hi || 'विष्कम्भ';
  const yogaHi = `${yogaNamePureHi} योग`;
  const karanaNamePureOr = KARANA_NAMES_OR_LIST[dayInfo.panjika.karana.nameKey] || 'ବବ';
  const karanaOr = `${karanaNamePureOr} କରଣ`;
  const karanaNamePureHi = KARANA_NAMES_HI_LIST[dayInfo.panjika.karana.nameKey] || 'बव';
  const karanaHi = `${karanaNamePureHi} करण`;

  const devoteeHi = !devoteeName || devoteeName === 'ଶ୍ରୀମାନ୍ ଭକ୍ତ' || devoteeName === 'ଭକ୍ତ' ? 'भक्त' : devoteeName;
  const gotraHi = !gotra || gotra === 'କାଶ୍ୟପ' ? 'कश्यप' : gotra;
  const devoteeEn = !devoteeName || devoteeName === 'ଶ୍ରୀମାନ୍ ଭକ୍ତ' || devoteeName === 'ଭକ୍ତ' ? 'Devotee' : devoteeName;
  const gotraEn = !gotra || gotra === 'କାଶ୍ୟପ' ? 'Kashyapa' : gotra;

  const PURPOSE_I18N: Record<string, { or: string; hi: string; en: string }> = {
    daily_puja: {
      or: isOdisha ? 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ' : 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଈଶ୍ୱର ପ୍ରୀତ୍ୟର୍ଥେ',
      hi: isOdisha ? 'दैनिक नित्यपूजा एवं श्रीजगन्नाथ प्रीत्यर्थे' : 'दैनिक नित्यपूजा एवं ईश्वर प्रीत्यर्थे',
      en: isOdisha ? 'Daily Nitya Puja & Lord Jagannath Devotion' : 'Daily Nitya Puja & Divine Devotion'
    },
    vrata: {
      or: 'ବ୍ରତ-ଉପବାସ ଉଦ୍ୟାପନ କର୍ମଣି',
      hi: 'व्रत-उपवास उद्यापन कर्मणि',
      en: 'Vrata & Sacred Fast Observance'
    },
    gruha_shanti: {
      or: 'ଗୃହ ଶାନ୍ତି, ସ୍ୱାସ୍ଥ୍ୟ ଓ ଐଶ୍ୱର୍ଯ୍ୟ ପ୍ରାପ୍ତି',
      hi: 'गृह शांति, स्वास्थ्य एवं ऐश्वर्य प्राप्ति',
      en: 'Home Peace, Health & Prosperity'
    },
    dana_dharma: {
      or: 'ଦାନ-ଧର୍ମ ଓ ପୂଣ୍ୟ ଲାଭାର୍ଥେ',
      hi: 'दान-धर्म एवं पुण्य लाभार्थ',
      en: 'Charity, Dharma & Spiritual Merit'
    },
    karya_siddhi: {
      or: 'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି ଓ ସଙ୍କଟ ମୋଚନ',
      hi: 'सर्वकार्य सिद्धि एवं संकट मोचन',
      en: 'Success & Removal of Obstacles'
    },
    'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ': {
      or: 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ',
      hi: 'दैनिक नित्यपूजा एवं श्रीजगन्नाथ प्रीत्यर्थे',
      en: 'Daily Nitya Puja & Lord Jagannath Devotion'
    },
    'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତି': {
      or: 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ',
      hi: 'दैनिक नित्यपूजा एवं श्रीजगन्नाथ प्रीत्यर्थे',
      en: 'Daily Nitya Puja & Lord Jagannath Devotion'
    },
    'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଈଶ୍ୱର ପ୍ରୀତି': {
      or: 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଈଶ୍ୱର ପ୍ରୀତ୍ୟର୍ଥେ',
      hi: 'दैनिक नित्यपूजा एवं ईश्वर प्रीत्यर्थे',
      en: 'Daily Nitya Puja & Divine Devotion'
    },
    'ବ୍ରତ-ଉପବାସ ଉଦ୍ୟାପନ କର୍ମଣି': {
      or: 'ବ୍ରତ-ଉପବାସ ଉଦ୍ୟାପନ କର୍ମଣି',
      hi: 'व्रत-उपवास उद्यापन कर्मणि',
      en: 'Vrata & Sacred Fast Observance'
    },
    'ଗୃହ ଶାନ୍ତି, ସ୍ୱାସ୍ଥ୍ୟ ଓ ଐଶ୍ୱର୍ଯ୍ୟ ପ୍ରାପ୍ତି': {
      or: 'ଗୃହ ଶାନ୍ତି, ସ୍ୱାସ୍ଥ୍ୟ ଓ ଐଶ୍ୱର୍ଯ୍ୟ ପ୍ରାପ୍ତି',
      hi: 'गृह शांति, स्वास्थ्य एवं ऐश्वर्य प्राप्ति',
      en: 'Home Peace, Health & Prosperity'
    },
    'ଦାନ-ଧର୍ମ ଓ ପୂଣ୍ୟ ଲାଭାର୍ଥେ': {
      or: 'ଦାନ-ଧର୍ମ ଓ ପୂଣ୍ୟ ଲାଭାର୍ଥେ',
      hi: 'दान-धर्म एवं पुण्य लाभार्थ',
      en: 'Charity, Dharma & Spiritual Merit'
    },
    'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି ଓ ସଙ୍କଟ ମୋଚନ': {
      or: 'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି ଓ ସଙ୍କଟ ମୋଚନ',
      hi: 'सर्वकार्य सिद्धि एवं संकट मोचन',
      en: 'Success & Removal of Obstacles'
    }
  };
  const mappedPurpose = PURPOSE_I18N[purpose];
  const tithiEnClean = dayInfo.panjika.tithi.nameKey.replace(/^(Shukla|Krishna)\s+/i, '').trim() || dayInfo.panjika.tithi.nameKey;
  const todayWordOr = isViewingToday ? 'ଆଜି' : 'ଏହି ପବିତ୍ର ଦିନେ';
  const todayWordHi = isViewingToday ? 'आज' : 'इस पवित्र दिन';

  const royal = isOdisha
    ? getGajapatiAnkaAndAmli(y, dayInfo.gregorianMonth, dayInfo.lunarMonthId, dayInfo.isShukla, dayInfo.tithiNumber, dayInfo.isAdhikaMasa)
    : null;
  const purposeId =
    purpose in SANKALPA_PURPOSE_IDS
      ? SANKALPA_PURPOSE_IDS[purpose]
      : !purpose || /ନିତ୍ୟପୂଜା/.test(purpose)
        ? 'daily_puja'
        : null;
  const sentence = sankalpaSanskrit({
    place: royal
      ? `उत्कल|प्रदेशे श्री|पुरुषोत्तम|क्षेत्रे श्री|जगन्नाथस्य राज्ये {CITY}-मण्डले, ${
          royal.ankaNumber !== null ? `श्री|दिव्यसिंह|देव-महाराजस्य विजय|राज्ये ${royal.ankaNumber} अङ्के, ` : ''
        }आमली-संवत्सरे ${royal.amliYear}`
      : `${ARYAVARTA_STATES.has(activeStateEn) ? 'आर्यावर्तान्तर्गते ' : ''}{STATE}-राज्ये {CITY}-क्षेत्रे`,
    vikram: vikramNum,
    shaka: shakaNum,
    kali: kaliNum,
    samvatsara: isOdisha ? undefined : samvatsara?.hi,
    uttarayana: isUttarayana,
    rituHi,
    solar: isOdisha ? { month: solarIdx, day: dayInfo.odiaSolarDay } : undefined,
    lunarMonthId: isOdisha ? dayInfo.lunarMonthId : dayInfo.displayLunarMonthId || dayInfo.lunarMonthId,
    adhika: dayInfo.isAdhikaMasa,
    isShukla: dayInfo.isShukla,
    tithiNumber: dayInfo.tithiNumber,
    vaara: dayInfo.panjika.vaara,
    nakshatraHi: nakNamePureHi,
    yogaHi: yogaNamePureHi,
    karanaHi: karanaNamePureHi,
    sunRashi: rashiIndexOf(dayInfo.suryaRashiInfo.rashiEn),
    moonRashi: rashiIndexOf(dayInfo.chandraRashiInfo.rashiEn),
    purpose: purposeId
  });
  const fill = (text: string, state: string, cityName: string, gotraName: string, person: string, work: string) =>
    text.replace('{STATE}', state).replace('{CITY}', cityName.replace(/\s*\(.*?\)/g, '').trim()).replace('{GOTRA}', gotraName).replace('{NAME}', person).replace('{PURPOSE}', work);
  const sanskritMantra = fill(sanskritToOdia(toDevanagariDigits(sentence)), stateLabel.or, cleanCityOr, gotra, devoteeName, purpose);
  const sanskritMantraHi = fill(joinWords(toDevanagariDigits(sentence)), stateLabel.hi, cleanCityHi, gotraHi, devoteeHi, purpose);
  const sanskritMantraEn = fill(sanskritToLatin(sentence), stateLabel.en, cleanCityEn, gotraEn, devoteeEn, purpose);

  if (!isOdisha) {
    const isDefaultJagannathPurpose =
      !purpose ||
      purpose.includes('ଶ୍ରୀଜଗନ୍ନାଥ') ||
      purpose.includes('श्रीजगन्नाथ') ||
      purpose.toLowerCase().includes('jagannath');

    const safePurposeOr = isDefaultJagannathPurpose
      ? 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଈଶ୍ୱର ପ୍ରୀତ୍ୟର୍ଥେ'
      : (mappedPurpose?.or || purpose);
    const safePurposeHi = isDefaultJagannathPurpose
      ? 'दैनिक नित्यपूजा एवं ईश्वर प्रीत्यर्थे'
      : (mappedPurpose?.hi || purpose);
    const safePurposeEn = isDefaultJagannathPurpose
      ? 'Daily Nitya Puja & Divine Devotion'
      : (mappedPurpose?.en || purpose);

    const kshetraOr = `ଭାରତବର୍ଷେ ଭରତଖଣ୍ଡେ ଜମ୍ବୁଦ୍ୱୀପେ ଆର୍ଯ୍ୟାବର୍ତ୍ତାନ୍ତର୍ଗତେ ${stateLabel.or} ପ୍ରଦେଶେ, ${cleanCityOr} କ୍ଷେତ୍ରେ`;

    const cityDisplayOr = formatCityWithState(cleanCityOr, stateLabel.or);
    const cityDisplayHi = formatCityWithState(cleanCityHi, stateLabel.hi);
    const cityDisplayEn = formatCityWithState(cleanCityEn, stateLabel.en);

    const odiaExplanation = `ହେ ପରମେଶ୍ୱର! ${todayWordOr} ଶ୍ୱେତବରାହ କଳ୍ପ, ବୈବସ୍ୱତ ମନ୍ୱନ୍ତର, କଳିଯୁଗର ${cityDisplayOr} ମଣ୍ଡଳରେ, ${rc ? rc.primaryEra.or : vikramSamvat}, ${shakaSamvat}, ${ayanaOr}, ${rituOr}, ${rc?.isSolarPrimary ? `${rc.fullDateLine.or}, ` : ''}${lunarMonthNameOr} ମାସ ${pakshaOr}ର ପବିତ୍ର ${tithiOr} ଓ ${vaaraOr} (${nakshatraOr}, ${yogaOr})ରେ; ${gotra} ଗୋତ୍ରର ${devoteeName}, ସମସ୍ତ ପାପ ଓ ଦୁରିତ ନାଶ ପୂର୍ବକ ଶ୍ରୀପରମେଶ୍ୱରଙ୍କ ପ୍ରୀତି ତଥା ${safePurposeOr} ଉଦ୍ଦେଶ୍ୟରେ ଏହି ପବିତ୍ର ସଙ୍କଳ୍ପ ଗ୍ରହଣ କରୁଅଛି।`;

    const explanationHi = `हे परमेश्वर! ${todayWordHi} श्वेतवराह कल्प, वैवस्वत मन्वंतर, कलियुग में ${cityDisplayHi} क्षेत्र में, ${rc ? rc.primaryEra.hi : vikramSamvatHi}, ${shakaSamvatHi}, ${ayanaHi}, ${rituHi}, ${rc?.isSolarPrimary ? `${rc.fullDateLine.hi}, ` : ''}${lunarMonthHi} मास ${pakshaHi} की पवित्र ${tithiHi} व ${vaaraHi} (${nakshatraHi}, ${yogaHi}) पर; ${gotraHi} गोत्र के ${devoteeHi}, समस्त पापों के क्षय एवं श्रीपरमेश्वर प्रीति तथा ${safePurposeHi} हेतु यह पवित्र वैदिक संकल्प ग्रहण करते हैं।`;

    const explanationEn = `In Shweta-Varaha Kalpa, Vaivasvata Manvantara, Kaliyuga at ${cityDisplayEn}, during ${regionalEraNoteEn}, ${shakaSamvatEn}, ${rc?.isSolarPrimary ? `${rc.fullDateLine.en}, ` : ''}${dayInfo.lunarMonthName.en}, ${dayInfo.isShukla ? 'Shukla' : 'Krishna'} Paksha ${tithiEnClean} on ${dayInfo.panjika.nakshatra.nameKey} Nakshatra; ${devoteeEn} (${gotraEn} Gotra) takes this sacred Sankalpa for ${safePurposeEn}.`;

    return {
      sanskritMantra,
      sanskritMantraHi,
      sanskritMantraEn,
      odiaExplanation,
      explanationHi,
      explanationEn,
      gajapatiAnka: '',
      amliSala: '',
      vikramSamvat,
      vikramSamvatHi,
      vikramSamvatEn,
      shakaSamvat,
      shakaSamvatHi,
      shakaSamvatEn,
      kaliyugaYear,
      kaliyugaYearHi,
      kaliyugaYearEn,
      ayanaOr,
      rituOr,
      solarMonthOr: rc?.isSolarPrimary ? rc.primaryMonthName.or : '',
      solarDayOr: rc?.isSolarPrimary && rc.primaryDayNumber ? `${formatOdiaNum(rc.primaryDayNumber)} ଦିବସ` : '',
      lunarMonthOr,
      pakshaOr,
      tithiOr,
      vaaraOr,
      nakshatraOr,
      yogaOr,
      karanaOr,
      kshetraOr,
      isOdishaContext: false,
      samvatsaraOr: samvatsara?.or,
      samvatsaraHi: samvatsara?.hi,
      samvatsaraEn: samvatsara?.en,
      regionalEraOr: rc?.primaryEra.or,
      regionalEraHi: rc?.primaryEra.hi,
      regionalEraEn: rc?.primaryEra.en
    };
  }

  const { ankaNumber, amliYear } = getGajapatiAnkaAndAmli(
    y,
    dayInfo.gregorianMonth,
    dayInfo.lunarMonthId,
    dayInfo.isShukla,
    dayInfo.tithiNumber,
    dayInfo.isAdhikaMasa
  );
  // Anka only inside the known reign (see getGajapatiAnkaAndAmli); otherwise the Amli year alone.
  const isDibyasinghaEra = ankaNumber !== null;
  const odiaPurposeOr = mappedPurpose?.or || purpose;
  const odiaPurposeHi =
    mappedPurpose?.hi ||
    (/[\u0B00-\u0B7F]/.test(purpose) ? 'दैनिक नित्यपूजा एवं श्रीजगन्नाथ प्रीत्यर्थे' : purpose);
  const odiaPurposeEn =
    mappedPurpose?.en ||
    (/[^\x00-\x7F]/.test(purpose) ? 'Daily Nitya Puja & Lord Jagannath Devotion' : purpose);

  const royalTitleOr = isDibyasinghaEra ? 'ଶ୍ରୀଦିବ୍ୟସିଂହଦେବ ମହାରାଜାଙ୍କ ପ୍ରବର୍ଦ୍ଧମାନେ' : 'ଶ୍ରୀଗଜପତି ମହାରାଜାଙ୍କ ପ୍ରବର୍ଦ୍ଧମାନେ';
  const royalPossessiveOr = isDibyasinghaEra ? 'ଗଜପତି ଶ୍ରୀଦିବ୍ୟସିଂହଦେବଙ୍କ' : 'ଶ୍ରୀଗଜପତି ମହାରାଜାଙ୍କ';
  const royalClauseHi =
    ankaNumber !== null ? `गजपति श्रीदिव्यसिंहदेव ${formatDevanagariNum(ankaNumber)} अंक` : 'श्रीगजपति महाराज';

  const amliSala = `${formatOdiaNum(amliYear)} ସାଲ`;
  // Era badge: the Anka in the known reign, else the Amli year (never an invented Anka).
  const gajapatiAnka = ankaNumber !== null ? `${formatOdiaNum(ankaNumber)} ଅଙ୍କ` : `ଆମଳି ${amliSala}`;
  const royalWithAnkaOr = ankaNumber !== null ? `${royalTitleOr} ${gajapatiAnka}` : royalTitleOr;
  const royalPossessiveWithAnkaOr = ankaNumber !== null ? `${royalPossessiveOr} ${gajapatiAnka}` : royalPossessiveOr;
  const kshetraOr = `ଭାରତବର୍ଷେ ଭରତଖଣ୍ଡେ ଜମ୍ବୁଦ୍ୱୀପେ ଉତ୍କଳପ୍ରଦେଶେ ଶ୍ରୀପୁରୁଷୋତ୍ତମକ୍ଷେତ୍ରେ ଶ୍ରୀଜଗନ୍ନାଥସ୍ୟ ରାଜ୍ୟେ, ${city.nameOr} ମଣ୍ଡଳେ`;

  const royalEn = isDibyasinghaEra ? `Gajapati Shri Divyasingha Deva ${ankaNumber} Anka` : 'Shri Gajapati Maharaja';
  const odiaExplanation = `ହେ ପରମେଶ୍ୱର! ${todayWordOr} ଶ୍ୱେତବରାହ କଳ୍ପ, ବୈବସ୍ୱତ ମନ୍ୱନ୍ତର, କଳିଯୁଗର ଶ୍ରୀକ୍ଷେତ୍ର ଓଡ଼ିଶା ରାଜ୍ୟରେ (${city.nameOr}), ${royalPossessiveWithAnkaOr}, ${amliSala}, ${vikramSamvat}, ${ayanaOr}, ${rituOr}, ${solarMonthOr} ମାସ ${solarDayOr}, ${lunarMonthNameOr} ମାସ ${pakshaOr}ର ପବିତ୍ର ${tithiOr} ଓ ${vaaraOr} (${nakshatraOr}, ${yogaOr})ରେ; ${gotra} ଗୋତ୍ରର ${devoteeName}, ସମସ୍ତ ପାପ ଓ ଦୁରିତ ନାଶ ପୂର୍ବକ ଇଷ୍ଟଦେବ ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ପ୍ରୀତି ତଥା ${odiaPurposeOr} ଉଦ୍ଦେଶ୍ୟରେ ଏହି ପବିତ୍ର ସଙ୍କଳ୍ପ ଗ୍ରହଣ କରୁଅଛି।`;

  const explanationHi = `हे परमेश्वर! ${todayWordHi} श्वेतवराह कल्प, वैवस्वत मन्वंतर, कलियुग में श्रीक्षेत्र ओडिशा (${cleanCityHi}) में, ${royalClauseHi}, अमली ${formatDevanagariNum(amliYear)}, ${vikramSamvatHi}, ${shakaSamvatHi}, ${lunarMonthHi} मास ${pakshaHi} की ${tithiHi} व ${vaaraHi} (${nakshatraHi}) पर; ${gotraHi} गोत्र के ${devoteeHi}, ${odiaPurposeHi} हेतु यह पवित्र वैदिक संकल्प ग्रहण करते हैं।`;

  const explanationEn = `In Srikshetra ${cleanCityEn} (Odisha), ${isDibyasinghaEra ? `Gajapati Anka ${ankaNumber}, ` : ''}Amli ${amliYear}, ${vikramSamvatEn}, ${shakaSamvatEn}, ${dayInfo.lunarMonthName.en}, ${dayInfo.isShukla ? 'Shukla' : 'Krishna'} Paksha ${tithiEnClean} on ${dayInfo.panjika.vaara} (${dayInfo.panjika.nakshatra.nameKey} Nakshatra); ${devoteeEn} (${gotraEn} Gotra) takes this sacred Sankalpa for ${odiaPurposeEn}.`;

  return {
    sanskritMantra,
    sanskritMantraHi,
    sanskritMantraEn,
    odiaExplanation,
    explanationHi,
    explanationEn,
    gajapatiAnka,
    amliSala,
    vikramSamvat,
    vikramSamvatHi,
    vikramSamvatEn,
    shakaSamvat,
    shakaSamvatHi,
    shakaSamvatEn,
    kaliyugaYear,
    kaliyugaYearHi,
    kaliyugaYearEn,
    ayanaOr,
    rituOr,
    solarMonthOr,
    solarDayOr,
    lunarMonthOr,
    pakshaOr,
    tithiOr,
    vaaraOr,
    nakshatraOr,
    yogaOr,
    karanaOr,
    kshetraOr,
    isOdishaContext: true
  };
}

// ==========================================
// DAILY 12 LAGNA (ASCENDANT) ENGINE
// ==========================================

export const LAGNA_RASHI_DEFS = [
  { idx: 0, nameOr: 'ମେଷ', nameHi: 'मेष', nameEn: 'Aries', lordOr: 'ମଙ୍ଗଳ', lordHi: 'मंगल', lordEn: 'Mars', elementOr: 'ଅଗ୍ନି', nature: 'chara' as const, natureOr: 'ଚର', suitabilityOr: 'ଚର ଲଗ୍ନ - ଯାତ୍ରା, ବାହନ କ୍ରୟ ଓ ଉଦ୍ୟୋଗ ପାଇଁ ଉତ୍ତମ।' },
  { idx: 1, nameOr: 'ବୃଷ', nameHi: 'वृषभ', nameEn: 'Taurus', lordOr: 'ଶୁକ୍ର', lordHi: 'शुक्र', lordEn: 'Venus', elementOr: 'ପୃଥିବୀ', nature: 'sthira' as const, natureOr: 'ସ୍ଥିର', suitabilityOr: 'ସ୍ଥିର ଲଗ୍ନ - ବିବାହ, ଗୃହପ୍ରବେଶ, ମନ୍ଦିର ପ୍ରତିଷ୍ଠା ଓ ସ୍ଥାୟୀ ସମ୍ପତ୍ତି କ୍ରୟ ପାଇଁ ଶ୍ରେଷ୍ଠ।' },
  { idx: 2, nameOr: 'ମିଥୁନ', nameHi: 'मिथुन', nameEn: 'Gemini', lordOr: 'ବୁଧ', lordHi: 'बुध', lordEn: 'Mercury', elementOr: 'ବାୟୁ', nature: 'dwiswabhava' as const, natureOr: 'ଦ୍ୱିସ୍ୱଭାବ', suitabilityOr: 'ଦ୍ୱିସ୍ୱଭାବ ଲଗ୍ନ - ବିଦ୍ୟାରମ୍ଭ, ବ୍ରତୋପନୟନ, ଧାର୍ମିକ ପୂଜା ଓ ଶିକ୍ଷା ପାଇଁ ଶୁଭ।' },
  { idx: 3, nameOr: 'କର୍କଟ', nameHi: 'कर्क', nameEn: 'Cancer', lordOr: 'ଚନ୍ଦ୍ର', lordHi: 'चंद्र', lordEn: 'Moon', elementOr: 'ଜଳ', nature: 'chara' as const, natureOr: 'ଚର', suitabilityOr: 'ଚର ଲଗ୍ନ - ଜଳଯାତ୍ରା, ସ୍ଥାନାନ୍ତର ଓ ସୃଜନଶୀଳ କାର୍ଯ୍ୟ ପାଇଁ ଅନୁକୂଳ।' },
  { idx: 4, nameOr: 'ସିଂହ', nameHi: 'सिंह', nameEn: 'Leo', lordOr: 'ସୂର୍ଯ୍ୟ', lordHi: 'सूर्य', lordEn: 'Sun', elementOr: 'ଅଗ୍ନି', nature: 'sthira' as const, natureOr: 'ସ୍ଥିର', suitabilityOr: 'ସ୍ଥିର ଲଗ୍ନ - ରାଜକୀୟ କାର୍ଯ୍ୟ, ଚାକିରି ଯୋଗଦାନ, ପ୍ରତିଷ୍ଠା ଓ ଗୃହପ୍ରବେଶ ପାଇଁ ଶ୍ରେଷ୍ଠ।' },
  { idx: 5, nameOr: 'କନ୍ୟା', nameHi: 'कन्या', nameEn: 'Virgo', lordOr: 'ବୁଧ', lordHi: 'बुध', lordEn: 'Mercury', elementOr: 'ପୃଥିବୀ', nature: 'dwiswabhava' as const, natureOr: 'ଦ୍ୱିସ୍ୱଭାବ', suitabilityOr: 'ଦ୍ୱିସ୍ୱଭାବ ଲଗ୍ନ - ବ୍ୟାଙ୍କିଙ୍ଗ୍, ହିସାବ, ବ୍ୟବସାୟ ଚୁକ୍ତି ଓ ବ୍ରତଘର ପାଇଁ ଶୁଭ।' },
  { idx: 6, nameOr: 'ତୁଳା', nameHi: 'तुला', nameEn: 'Libra', lordOr: 'ଶୁକ୍ର', lordHi: 'शुक्र', lordEn: 'Venus', elementOr: 'ବାୟୁ', nature: 'chara' as const, natureOr: 'ଚର', suitabilityOr: 'ଚର ଲଗ୍ନ - ବାଣିଜ୍ୟ, ବିବାହ କଥାବାର୍ତ୍ତା, କଳା ଓ ସଙ୍ଗୀତ ପାଇଁ ଅନୁକୂଳ।' },
  { idx: 7, nameOr: 'ବିଛା', nameHi: 'वृश्चिक', nameEn: 'Scorpio', lordOr: 'ମଙ୍ଗଳ', lordHi: 'मंगल', lordEn: 'Mars', elementOr: 'ଜଳ', nature: 'sthira' as const, natureOr: 'ସ୍ଥିର', suitabilityOr: 'ସ୍ଥିର ଲଗ୍ନ - ଗୁପ୍ତ ସାଧନା, ଯନ୍ତ୍ର ସ୍ଥାପନା ଓ ଗୃହ ପ୍ରତିଷ୍ଠା ପାଇଁ ଶ୍ରେଷ୍ଠ।' },
  { idx: 8, nameOr: 'ଧନୁ', nameHi: 'धनु', nameEn: 'Sagittarius', lordOr: 'ବୃହସ୍ପତି', lordHi: 'बृहस्पति', lordEn: 'Jupiter', elementOr: 'ଅଗ୍ନି', nature: 'dwiswabhava' as const, natureOr: 'ଦ୍ୱିସ୍ୱଭାବ', suitabilityOr: 'ଦ୍ୱିସ୍ୱଭାବ ଲଗ୍ନ - ଗୁରୁ ଦୀକ୍ଷା, ଯଜ୍ଞ, ଦେବପୂଜା ଓ ତୀର୍ଥଯାତ୍ରା ପାଇଁ ଅତୀବ ପ୍ରଶସ୍ତ।' },
  { idx: 9, nameOr: 'ମକର', nameHi: 'मकर', nameEn: 'Capricorn', lordOr: 'ଶନି', lordHi: 'शनि', lordEn: 'Saturn', elementOr: 'ପୃଥିବୀ', nature: 'chara' as const, natureOr: 'ଚର', suitabilityOr: 'ଚର ଲଗ୍ନ - କୃଷି କର୍ମ, ନିର୍ମାଣ କାର୍ଯ୍ୟ ଓ ବାହନ ପରିଚାଳନା ପାଇଁ ଶୁଭ।' },
  { idx: 10, nameOr: 'କୁମ୍ଭ', nameHi: 'कुंभ', nameEn: 'Aquarius', lordOr: 'ଶନି', lordHi: 'शनि', lordEn: 'Saturn', elementOr: 'ବାୟୁ', nature: 'sthira' as const, natureOr: 'ସ୍ଥିର', suitabilityOr: 'ସ୍ଥିର ଲଗ୍ନ - ଗୃହ ନିର୍ମାଣ, ଚିରସ୍ଥାୟୀ ସଙ୍ଗଠନ ଓ ସମାଜ କଲ୍ୟାଣ କାର୍ଯ୍ୟ ପାଇଁ ଶ୍ରେଷ୍ଠ।' },
  { idx: 11, nameOr: 'ମୀନ', nameHi: 'मीन', nameEn: 'Pisces', lordOr: 'ବୃହସ୍ପତି', lordHi: 'बृहस्पति', lordEn: 'Jupiter', elementOr: 'ଜଳ', nature: 'dwiswabhava' as const, natureOr: 'ଦ୍ୱିସ୍ୱଭାବ', suitabilityOr: 'ଦ୍ୱିସ୍ୱଭାବ ଲଗ୍ନ - ମୋକ୍ଷ ସାଧନା, ଦାନ-ଧର୍ମ, ବିବାହ ଓ ବ୍ରତୋପନୟନ ପାଇଁ ଉତ୍ତମ।' }
];

/**
 * Compute the Nirayana (sidereal) Ascendant for a given UTC Date, latitude, and longitude.
 * Uses Local Sidereal Time, true obliquity of the ecliptic, and Lahiri Ayanamsha.
 * Same algorithm as calculateAscendant in kundali_engine.ts.
 */
function computeNirayanaAscendant(dateUTC: Date, latitude: number, longitude: number): number {
  const jd = getJulianDay(dateUTC);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);
  // Greenwich Mean Sidereal Time (GMST) in degrees
  const gmst = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
  // Local Sidereal Time (LST) in degrees
  const lst = normalizeDegrees(gmst + longitude);
  // Mean Obliquity of the Ecliptic
  const eps = 23.4392911 - 0.0130042 * T;
  const epsRad = toRadians(eps);
  const lstRad = toRadians(lst);
  const latRad = toRadians(latitude);
  // Trigonometric Ascendant formula
  const y = Math.cos(lstRad);
  const x = -Math.sin(lstRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad);
  const ascTropical = normalizeDegrees(toDegrees(Math.atan2(y, x)));
  // Convert to Sidereal (Nirayana) with Lahiri Ayanamsha
  return normalizeDegrees(ascTropical - ayanamsa);
}

/**
 * Lagnas (rising signs) from sunrise to the next sunrise, to the minute.
 * At sunrise the rising sign is the Sun's own sign; the sky turns a little more than once in a day,
 * so that sign rises again just before the next sunrise. The list therefore has 12 or 13 rows.
 */
export function calculateDailyLagnas(
  date: Date,
  latitude: number,
  longitude: number,
  sunriseMinutes?: number,
  currentTimeMinutes?: number
): DailyLagnaInfo[] {
  const SAMPLE_INTERVAL = 20; // minutes — no sign rises in less than ~1 h at Indian latitudes; the minute is found by bisection
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // IST = UTC + 5:30

  // If sunriseMinutes is not provided, calculate dynamically from astronomical sun times
  let actualSunriseMinutes = sunriseMinutes;
  if (actualSunriseMinutes === undefined) {
    const sunTimes = calculateSunTimes(date, latitude, longitude, IST_OFFSET_MINUTES);
    const [hm, p] = sunTimes.sunrise.split(' ');
    const [h, m] = hm.split(':');
    let hs = parseInt(h, 10);
    if (p === 'PM' && hs !== 12) hs += 12;
    if (p === 'AM' && hs === 12) hs = 0;
    actualSunriseMinutes = hs * 60 + parseInt(m, 10);
  }

  // Build a base UTC midnight for the given civil date (IST anchored)
  const { year, month, day } = getCivilDateParts(date);
  const localMidnightUTC = new Date(Date.UTC(year, month, day, 0, 0, 0));
  localMidnightUTC.setTime(localMidnightUTC.getTime() - IST_OFFSET_MS);

  // Find the ascendant at sunrise to get the starting rashi
  const sunriseUTC = new Date(localMidnightUTC.getTime() + actualSunriseMinutes * 60000);
  const startAsc = computeNirayanaAscendant(sunriseUTC, latitude, longitude);
  const startRashiIdx = Math.floor(startAsc / 30) % 12;

  // Scan 1440 minutes from sunrise, sampling every SAMPLE_INTERVAL minutes
  // to detect when the ascendant crosses each 30° rashi boundary
  interface RashiTransition {
    rashiIdx: number;
    startMinutes: number; // minutes from midnight (local)
    endMinutes: number;
  }

  const transitions: RashiTransition[] = [];
  let prevRashiIdx = startRashiIdx;
  let segmentStart = actualSunriseMinutes;

  for (let offset = SAMPLE_INTERVAL; offset <= 1440; offset += SAMPLE_INTERVAL) {
    const minutesFromMidnight = actualSunriseMinutes + offset;
    const sampleUTC = new Date(localMidnightUTC.getTime() + minutesFromMidnight * 60000);
    const asc = computeNirayanaAscendant(sampleUTC, latitude, longitude);
    const currentRashiIdx = Math.floor(asc / 30) % 12;

    if (currentRashiIdx !== prevRashiIdx) {
      // Rashi transition detected — refine with binary search for exact minute
      let lo = offset - SAMPLE_INTERVAL;
      let hi = offset;
      for (let iter = 0; iter < 6 && hi - lo > 1; iter++) {
        const mid = Math.round((lo + hi) / 2);
        const midUTC = new Date(localMidnightUTC.getTime() + (actualSunriseMinutes + mid) * 60000);
        const midAsc = computeNirayanaAscendant(midUTC, latitude, longitude);
        const midRashi = Math.floor(midAsc / 30) % 12;
        if (midRashi === prevRashiIdx) lo = mid; else hi = mid;
      }
      const transitionMinute = actualSunriseMinutes + hi;

      transitions.push({ rashiIdx: prevRashiIdx, startMinutes: segmentStart, endMinutes: transitionMinute });
      segmentStart = transitionMinute;
      prevRashiIdx = currentRashiIdx;
    }
  }

  // Final lagna: from the last transition to the next sunrise
  transitions.push({
    rashiIdx: prevRashiIdx,
    startMinutes: segmentStart,
    endMinutes: actualSunriseMinutes + 1440
  });

  // Current time for highlighting
  const nowMin = currentTimeMinutes !== undefined
    ? currentTimeMinutes
    : (() => {
        // IST wall-clock minutes so the live slot highlight is correct on any host
        return getIstClockMinutes(new Date());
      })();

  // Build the DailyLagnaInfo array
  const result: DailyLagnaInfo[] = [];
  for (let i = 0; i < transitions.length; i++) {
    const t = transitions[i];
    const safeIdx = ((Math.floor(t.rashiIdx) % 12) + 12) % 12;
    const rashiDef = LAGNA_RASHI_DEFS[safeIdx] || LAGNA_RASHI_DEFS[0];
    const duration = t.endMinutes - t.startMinutes;
    const timeWin = formatOdiaTimeWindow(t.startMinutes, t.endMinutes);

    // Normalize for current-time comparison
    const normStart = t.startMinutes % 1440;
    const normEnd = t.endMinutes % 1440;
    const isCurrent = nowMin >= 0 && (
      normStart < normEnd
        ? (nowMin >= normStart && nowMin < normEnd)
        : (nowMin >= normStart || nowMin < normEnd)
    );

    result.push({
      index: i,
      rashiIdx: t.rashiIdx,
      rashiNameOr: rashiDef.nameOr,
      rashiNameHi: rashiDef.nameHi,
      rashiNameEn: rashiDef.nameEn,
      lordOr: rashiDef.lordOr,
      lordHi: rashiDef.lordHi,
      lordEn: rashiDef.lordEn,
      elementOr: rashiDef.elementOr,
      nature: rashiDef.nature,
      natureOr: rashiDef.natureOr,
      startMinutes: t.startMinutes,
      endMinutes: t.endMinutes,
      timeRangeOr: timeWin.or,
      timeRangeEn: timeWin.en,
      durationMinutes: duration,
      isCurrent,
      suitabilityOr: rashiDef.suitabilityOr
    });
  }

  return result;
}

// ====================================================
// PURI SRIMANDIR 32 SACRED JAGANNATH BESHAS DIRECTORY
// ====================================================

export interface SrimandirBeshaInfo {
  id: string;
  order: number;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  occasionOr: string;
  monthId: string;
  monthNameOr: string;
  tithiOr: string;
  seasonOr: string;
  attireOr: string;
  significanceOr: string;
  darshanTimeApproxOr: string;
}

/** Beshas whose day the engine works out: list id -> the engine's own besha name. */
const BESHA_ENGINE_NAME_BY_ID: Readonly<Record<string, string>> = {
  hati_besha: 'Hati Besha (Elephant Attire)',
  suna_besha_bahuda: 'Suna Besha (Golden Attire on Chariots)',
  rajarajeshwara_besha: 'Rajarajeshwara Suna Besha',
  lakshmi_narayana_besha: 'Lakshmi Narayana Besha (Panchuka Day 1)',
  bankachuda_besha: 'Bankachuda Besha (Panchuka Day 2)',
  tribikrama_besha: 'Tribikrama Besha (Panchuka Day 3)',
  lakshmi_nrusimha_besha: 'Lakshmi Nrusimha Besha (Panchuka Day 4)',
  padma_besha: 'Padma Besha (Lotus Flower Attire)',
  gajauddharana_besha: 'Gajauddharana Besha',
  pushyabhisheka_suna_besha: 'Pushyabhisheka Rajadhiraja Besha',
  dola_purnima_suna_besha: 'Dola Purnima Rajadhiraja Besha',
  chandan_besha: 'Chandan Besha (Sandalwood Paste Attire)',
};

/** Usual Gregorian month (0-11) in which each lunar month begins. */
export const LUNAR_MONTH_TO_GREGORIAN_APPROX: Readonly<Record<string, number>> = {
  baisakha: 3, jyestha: 4, asadha: 5, sravana: 6, bhadraba: 7, aswina: 8,
  kartika: 9, margasira: 10, pausha: 11, magha: 0, phalguna: 1, chaitra: 2,
};

/**
 * Exact day of a Srimandir Besha in a Gregorian year, or null when the engine has no day rule for it
 * (or the tithi gives it no day that year). Only the months around its lunar month are calculated.
 */
export function findSrimandirBeshaDay(
  besha: Pick<SrimandirBeshaInfo, 'id' | 'monthId'>,
  year: number,
  lat: number,
  lon: number,
  editionId: OdiaPanjikaEdition['id']
): DynamicOdiaDayInfo | null {
  const engineName = BESHA_ENGINE_NAME_BY_ID[besha.id];
  const approx = LUNAR_MONTH_TO_GREGORIAN_APPROX[besha.monthId];
  if (!engineName || approx === undefined) return null;
  const months = [-1, 0, 1, 2].map((o) => (approx + o + 12) % 12).sort((a, b) => a - b);
  for (const m of months) {
    const days = new Date(year, m + 1, 0).getDate();
    for (let d = 1; d <= days; d++) {
      const info = calculateOdiaCalendarDay(civilDate(year, m, d), lat, lon, editionId, 'Odisha');
      if (info.jagannathBesha?.en === engineName) return info;
    }
  }
  return null;
}

export const SRIMANDIR_32_BESHAS: SrimandirBeshaInfo[] = [
  {
    id: 'suna_besha_bahuda',
    order: 1,
    nameOr: 'ସୁନା ବେଶ (ରଥ ଉପରେ ବଡ଼ତଢ଼ାଉ ବେଶ)',
    nameHi: 'सुना वेश (स्वर्ण वेश - रथ पर)',
    nameEn: 'Suna Besha (Golden Attire on Chariots)',
    occasionOr: 'ଆଷାଢ଼ ଶୁକ୍ଳ ଏକାଦଶୀ (ବାହୁଡ଼ା ଏକାଦଶୀ)',
    monthId: 'asadha',
    monthNameOr: 'ଆଷାଢ଼',
    tithiOr: 'ଶୁକ୍ଳ ଏକାଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'ସୁନା ଅଳଙ୍କାର - ଶ୍ରୀପୟର, ଶ୍ରୀଭୁଜ, କିରୀଟ, ଘାଗୁଡ଼ା, କାନଫୁଲ, ଚନ୍ଦ୍ର-ସୂର୍ଯ୍ୟ, ମୟୂର ଚନ୍ଦ୍ରିକା।',
    significanceOr: 'ବାହୁଡ଼ା ଯାତ୍ରା ପରେ ସିଂହଦ୍ୱାରରେ ତିନି ରଥ ଉପରେ ଶ୍ରୀଜୀଉମାନଙ୍କ ସ୍ୱର୍ଣ୍ଣାଳଙ୍କାର ସଜ୍ଜିତ ରାଜରାଜେଶ୍ୱର ଦର୍ଶନ। ଲକ୍ଷାଧିକ ଭକ୍ତଙ୍କ ପାପ ମୋଚନକାରୀ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୪:୩୦ ରୁ ରାତ୍ରି ୧୧:୩୦'
  },
  {
    id: 'hati_besha',
    order: 2,
    nameOr: 'ହାତୀ ବେଶ (ଗଜାନନ ବେଶ)',
    nameHi: 'हाथी वेश (गजानन वेश)',
    nameEn: 'Hati Besha (Elephant Attire)',
    occasionOr: 'ଜ୍ୟେଷ୍ଠ ପୂର୍ଣ୍ଣିମା (ଦେବସ୍ନାନ ପୂର୍ଣ୍ଣିମା)',
    monthId: 'jyestha',
    monthNameOr: 'ଜ୍ୟେଷ୍ଠ',
    tithiOr: 'ପୂର୍ଣ୍ଣିମା',
    seasonOr: 'ଗ୍ରୀଷ୍ମ ଋତୁ',
    attireOr: 'ଗଜମୁଖ, ସୁବର୍ଣ୍ଣ ଦନ୍ତ, କର୍ଣ୍ଣ କୁଣ୍ଡଳ ଓ ସୋଲ-କନାର ହସ୍ତୀ ରୂପ ଶୃଙ୍ଗାର।',
    significanceOr: 'ମହାରାଷ୍ଟ୍ରର ଗଣପତି ଭକ୍ତ ମାଧବ ଗଣେଶଙ୍କ ଭକ୍ତି ପରୀକ୍ଷାରେ ଶ୍ରୀଜଗନ୍ନାଥ ଓ ବଳଭଦ୍ର ଗଜାନନ ରୂପ ଧାରଣ କରି ସ୍ନାନବେଦୀରେ ଦର୍ଶନ ଦେଇଥିଲେ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୩୦ ରୁ ରାତ୍ରି ୦୯:୩୦'
  },
  {
    id: 'padma_besha',
    order: 3,
    nameOr: 'ତ୍ରିବେଣୀ ପଦ୍ମ ବେଶ',
    nameHi: 'पद्म वेश',
    nameEn: 'Padma Besha (Lotus Attire)',
    occasionOr: 'ମାଘ ଅମାବାସ୍ୟା / ବସନ୍ତ ପଞ୍ଚମୀ ପୂର୍ବ ରାତ୍ରି',
    monthId: 'magha',
    monthNameOr: 'ମାଘ',
    tithiOr: 'ଅମାବାସ୍ୟା',
    seasonOr: 'ଶିଶିର ଋତୁ',
    attireOr: 'ଶତଦଳ ପଦ୍ମ ପୁଷ୍ପ, ସୋଲ ନିର୍ମିତ କମଳବନ, ହଂସ, ବଗ ଓ କଦମ୍ବ କଢ଼ି।',
    significanceOr: 'ବଡ଼ଛତା ମଠ ପକ୍ଷରୁ ସେବା। ଭକ୍ତ ମନୋହର ଦାସଙ୍କ ପଦ୍ମ ପୁଷ୍ପ ସମର୍ପଣର ଚିରନ୍ତନ ସ୍ମାରକ। ରତ୍ନସିଂହାସନ ଏକ ଦିବ୍ୟ ପଦ୍ମ ପୋଖରୀରେ ପରିଣତ ହୁଏ।',
    darshanTimeApproxOr: 'ରାତ୍ରି ୧୦:୦୦ (ବଡ଼ସିଂହାର ପରଠାରୁ ପ୍ରଭାତ ପର୍ଯ୍ୟନ୍ତ)'
  },
  {
    id: 'gajauddharana_besha',
    order: 4,
    nameOr: 'ଗଜଉଦ୍ଧାରଣ ବେଶ',
    nameHi: 'गजउद्धारण वेश',
    nameEn: 'Gajauddharana Besha',
    occasionOr: 'ମାଘ ପୂର୍ଣ୍ଣିମା (ଅଗିରା ପୂର୍ଣ୍ଣିମା)',
    monthId: 'magha',
    monthNameOr: 'ମାଘ',
    tithiOr: 'ପୂର୍ଣ୍ଣିମା',
    seasonOr: 'ଶିଶିର ଋତୁ',
    attireOr: 'ଗରୁଡ଼ାରୂଢ଼ ଚତୁର୍ଭୁଜ ନାରାୟଣ, ଶଙ୍ଖ-ଚକ୍ର-ଗଦା-ପଦ୍ମ, ଗଜ ଓ ଗ୍ରାହ (କୁମ୍ଭୀର) ମୂର୍ତ୍ତି।',
    significanceOr: 'ଶ୍ରୀମଦ୍ ଭାଗବତର ଗଜେନ୍ଦ୍ର ମୋକ୍ଷଣ ଲୀଳା ସ୍ମୃତିରେ ଶ୍ରୀହରିଙ୍କ ଭକ୍ତରକ୍ଷକ ଅଭୟ ପ୍ରଦାନ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୮:୦୦'
  },
  {
    id: 'rajarajeshwara_besha',
    order: 5,
    nameOr: 'ରାଜରାଜେଶ୍ୱର ସୁନା ବେଶ (ରତ୍ନସିଂହାସନ)',
    nameHi: 'राजराजेश्वर सुना वेश',
    nameEn: 'Rajarajeshwara Suna Besha',
    occasionOr: 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା (ରାସ ପୂର୍ଣ୍ଣିମା)',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ପୂର୍ଣ୍ଣିମା',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ରତ୍ନ ସିଂହାସନରେ ସମସ୍ତ ସ୍ୱର୍ଣ୍ଣ ଅଳଙ୍କାର, ରାଜକୀୟ ଖଣ୍ଡା, ଢାଲ ଓ ସୁବର୍ଣ୍ଣ କିରୀଟ।',
    significanceOr: 'କାର୍ତ୍ତିକ ମାସର ପବିତ୍ର ପଞ୍ଚୁକ ସମାପନରେ ମହାପ୍ରଭୁଙ୍କ ରାଜାଧିରାଜ ସ୍ୱରୂପ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୪:୦୦ ରୁ ରାତ୍ରି ୧୧:୦୦'
  },
  {
    id: 'radha_damodara_besha',
    order: 6,
    nameOr: 'ରାଧା ଦାମୋଦର ବେଶ',
    nameHi: 'राधा दामोदर वेश',
    nameEn: 'Radha Damodara Besha',
    occasionOr: 'ଆଶ୍ୱିନ ଶୁକ୍ଳ ଏକାଦଶୀ ରୁ କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଦଶମୀ (ଏକ ମାସ)',
    monthId: 'aswina',
    monthNameOr: 'ଆଶ୍ୱିନ / କାର୍ତ୍ତିକ',
    tithiOr: 'ଶୁକ୍ଳ ଏକାଦଶୀ ରୁ ଦଶମୀ',
    seasonOr: 'ଶରତ ଋତୁ',
    attireOr: 'ତ୍ରିକଚ୍ଛ ବସ୍ତ୍ର, ସୁବର୍ଣ୍ଣ ବଂଶୀ, କଦମ୍ବ ଫୁଲ ଚୂଳ ଓ ଚିତ୍ତାକର୍ଷକ ମଥାମଣି।',
    significanceOr: 'ହବିଷ୍ୟାଳୀ ମା’ମାନଙ୍କ କାର୍ତ୍ତିକ ବ୍ରତ କାଳରେ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଦାମୋଦର ଲୀଳାର ଦିବ୍ୟ ଶୃଙ୍ଗାର।',
    darshanTimeApproxOr: 'ମଧ୍ୟାହ୍ନ ଧୂପ ପରଠାରୁ ସନ୍ଧ୍ୟା ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'lakshmi_narayana_besha',
    order: 7,
    nameOr: 'ଲକ୍ଷ୍ମୀନାରାୟଣ ବେଶ (ପଞ୍ଚୁକ ୧ମ ଦିନ)',
    nameHi: 'लक्ष्मीनारायण वेश',
    nameEn: 'Lakshmi Narayana Besha (Panchuka Day 1)',
    occasionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଏକାଦଶୀ (ବଡ଼ ଏକାଦଶୀ)',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ଶୁକ୍ଳ ଏକାଦଶୀ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ସ୍ୱର୍ଣ୍ଣ ଶଙ୍ଖ, ଚକ୍ର, ହଳ, ମୂଷଳ, ରତ୍ନ କିରୀଟ ଓ ପାଟବସ୍ତ୍ର।',
    significanceOr: 'ପଞ୍ଚୁକ ବ୍ରତର ପ୍ରଥମ ଦିବସରେ ଶ୍ରୀଜଗନ୍ନାଥ ନାରାୟଣ ଓ ବଳଭଦ୍ର ବାସୁଦେବ ରୂପରେ ଭକ୍ତଙ୍କୁ ଦର୍ଶନ ଦିଅନ୍ତି।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୨:୦୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'bankachuda_besha',
    order: 8,
    nameOr: 'ବାଙ୍କଚୂଡ଼ ବେଶ (ପଞ୍ଚୁକ ୨ୟ ଦିନ)',
    nameHi: 'बांकचूड़ वेश',
    nameEn: 'Bankachuda Besha (Panchuka Day 2)',
    occasionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଦ୍ୱାଦଶୀ (ଗରୁଡ଼ ଦ୍ୱାଦଶୀ)',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ଶୁକ୍ଳ ଦ୍ୱାଦଶୀ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ମସ୍ତକର ଦକ୍ଷିଣ ଭାଗକୁ ବଙ୍କା ହୋଇଥିବା ସୁବର୍ଣ୍ଣ ଚୂଳ, ଚନ୍ଦ୍ରିକା ଓ କଦମ୍ବ ଫୁଲ।',
    significanceOr: 'ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଅତୁଳନୀୟ ଗୋପଲୀଳାର ବାଙ୍କିଆ ଚୂଳ ମଣ୍ଡିତ ମୋହିନୀ ରୂପ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୨:୦୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'tribikrama_besha',
    order: 9,
    nameOr: 'ତ୍ରିବିକ୍ରମ ବେଶ (ପଞ୍ଚୁକ ୩ୟ ଦିନ)',
    nameHi: 'त्रिविक्रम वेश',
    nameEn: 'Tribikrama Besha (Panchuka Day 3)',
    occasionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ତ୍ରୟୋଦଶୀ',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ଶୁକ୍ଳ ତ୍ରୟୋଦଶୀ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ଉଭୟ ପାର୍ଶ୍ୱରେ ସ୍ୱର୍ଣ୍ଣ କଦମ୍ବ କଳିକା, ଆଡ଼କିଆ ଚୂଳ ଓ ପୁଷ୍ପମାଳା।',
    significanceOr: 'ବାମନଙ୍କ ବିଶ୍ୱରୂପ ତ୍ରିବିକ୍ରମ ଅବତାରର ସ୍ମୃତି, ଯେଉଁଥିରେ ସମଗ୍ର ବ୍ରହ୍ମାଣ୍ଡ ତିନି ପାଦରେ ମାପିଥିଲେ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୨:୦୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'lakshmi_nrusimha_besha',
    order: 10,
    nameOr: 'ଲକ୍ଷ୍ମୀନୃସିଂହ ବେଶ (ପଞ୍ଚୁକ ୪ର୍ଥ ଦିନ)',
    nameHi: 'लक्ष्मीनृसिंह वेश',
    nameEn: 'Lakshmi Nrusimha Besha (Panchuka Day 4)',
    occasionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଚତୁର୍ଦ୍ଦଶୀ',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ଶୁକ୍ଳ ଚତୁର୍ଦ୍ଦଶୀ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ଡାଳିକିଆ ସ୍ୱର୍ଣ୍ଣ ଚୂଳ, ଅଭୟ ମୁଦ୍ରା ଓ ଶଙ୍ଖ-ଚକ୍ର ଧାରଣ।',
    significanceOr: 'ଭକ୍ତ ପ୍ରହ୍ଲାଦ ରକ୍ଷାର୍ଥେ ଉଗ୍ରନୃସିଂହ ଶାନ୍ତ ହୋଇ ଲକ୍ଷ୍ମୀଙ୍କ ସହ ଦିବ୍ୟ ଅଭୟ ପ୍ରଦାନ କରିଥିଲେ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୨:୦୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'nagarjuna_besha',
    order: 11,
    nameOr: 'ନାଗାର୍ଜୁନ ବେଶ (ବୀର ଯୋଦ୍ଧା ବେଶ)',
    nameHi: 'नागार्जुन वेश',
    nameEn: 'Nagarjuna Besha (Warrior Attire)',
    occasionOr: 'କାର୍ତ୍ତିକ ମଳ ପଞ୍ଚୁକରେ (ଅତ୍ୟନ୍ତ ବିରଳ ମୁହୂର୍ତ୍ତ)',
    monthId: 'kartika',
    monthNameOr: 'କାର୍ତ୍ତିକ',
    tithiOr: 'ମଳ ତିଥି ପଞ୍ଚୁକ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ଶହ ଶହ ପ୍ରାଚୀନ ଧନୁ, ତୀର, ଢାଲ, ତରବାରି, ବାଘଛାଲ, ପଗଡ଼ି ଓ ଯୁଦ୍ଧ କବଚ।',
    significanceOr: 'ମହାଭାରତର ବୀର ଯୋଦ୍ଧା ଅର୍ଜୁନ ଓ ପୁତ୍ର ନାଗାର୍ଜୁନଙ୍କ ସଂଗ୍ରାମ ସ୍ମୃତିରେ ମହାପ୍ରଭୁଙ୍କ ଦିବ୍ୟ ଯୋଦ୍ଧା ବେଶ।',
    darshanTimeApproxOr: 'ବିରଳ ମୁହୂର୍ତ୍ତରେ ସମଗ୍ର ଦିବସ'
  },
  {
    id: 'bamana_besha',
    order: 12,
    nameOr: 'ବାମନ ବେଶ',
    nameHi: 'वामन वेश',
    nameEn: 'Bamana Besha',
    occasionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଦ୍ୱାଦଶୀ (ସୁନିଆଁ ଦିବସ)',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'ଶୁକ୍ଳ ଦ୍ୱାଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'ଛୋଟ ଛତା, କୁଶ ଆସନ, କମଣ୍ଡଳୁ, ଦଣ୍ଡ ଓ ବଟୁ ବ୍ରାହ୍ମଣ ବସ୍ତ୍ର।',
    significanceOr: 'ରାଜା ବଳିଙ୍କ ଅହଂକାର ଦମନ କରିବା ପାଇଁ ଶ୍ରୀହରିଙ୍କ ବାମନ ଅବତାର ଗ୍ରହଣ। ସୁନିଆଁରେ ନୂତନ ଅଙ୍କ ଗଣନା ଆରମ୍ଭ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୨:୩୦ ରୁ ରାତ୍ରି ୦୮:୩୦'
  },
  {
    id: 'kaliyadalan_besha',
    order: 13,
    nameOr: 'କାଳୀୟଦଳନ ବେଶ',
    nameHi: 'कालियादलन वेश',
    nameEn: 'Kaliyadalan Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ଏକାଦଶୀ',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ଏକାଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'ସପ୍ତଫଣା ବିଶିଷ୍ଟ କାଳୀୟ ନାଗ ମସ୍ତକ ଉପରେ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ନୃତ୍ୟରତ ମୁଦ୍ରା।',
    significanceOr: 'ଯମୁନା ହ୍ରଦରୁ ବିଷଧର କାଳୀୟ ନାଗର ଦର୍ପ ଚୂର୍ଣ୍ଣ କରି ବ୍ରଜବାସୀଙ୍କୁ ଅଭୟ ପ୍ରଦାନ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୯:୦୦'
  },
  {
    id: 'pralambasura_badha_besha',
    order: 14,
    nameOr: 'ପ୍ରଳମ୍ବାସୁର ବଧ ବେଶ',
    nameHi: 'प्रलंबासुर वध वेश',
    nameEn: 'Pralambasura Badha Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ଦ୍ୱାଦଶୀ',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ଦ୍ୱାଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'ପ୍ରଭୁ ବଳଭଦ୍ର ଅସୁର କାନ୍ଧରେ ବସି ମୁଷ୍ଟି ପ୍ରହାର କରୁଥିବା ବୀରତ୍ୱପୂର୍ଣ୍ଣ ବେଶ।',
    significanceOr: 'ପ୍ରଭୁ ବଳରାମଙ୍କ ଦ୍ୱାରା ଅସୁର ପ୍ରଳମ୍ବର ବିନାଶ ଓ ଗୋପାଳ ବାଳକଙ୍କ ରକ୍ଷା।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୯:୦୦'
  },
  {
    id: 'krishna_balaram_besha',
    order: 15,
    nameOr: 'କୃଷ୍ଣ ବଳରାମ ବେଶ',
    nameHi: 'कृष्ण बलराम वेश',
    nameEn: 'Krishna Balaram Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ତ୍ରୟୋଦଶୀ',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ତ୍ରୟୋଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'କୃଷ୍ଣ-ବଳରାମଙ୍କ ଗୋପାଳ ବେଶ, ହାତରେ ଲଉଡ଼ି, ସିଙ୍ଗା ଓ କାନ୍ଧରେ ପିଚୁକା।',
    significanceOr: 'ଦୁଇ ଭ୍ରାତାଙ୍କ ବ୍ରଜଧାମରେ ଗୋଚାରଣ ଲୀଳା ଓ ଅପୂର୍ବ ସ୍ନେହର ସ୍ମୃତି।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୯:୦୦'
  },
  {
    id: 'raja_besha',
    order: 16,
    nameOr: 'ରାଜା ବେଶ (ବିଜୟା ଦଶମୀ)',
    nameHi: 'राजवेष (विजयादशमी)',
    nameEn: 'Raja Besha (Vijaya Dashami)',
    occasionOr: 'ଆଶ୍ୱିନ ଶୁକ୍ଳ ଦଶମୀ (ଦଶହରା)',
    monthId: 'aswina',
    monthNameOr: 'ଆଶ୍ୱିନ',
    tithiOr: 'ଶୁକ୍ଳ ଦଶମୀ',
    seasonOr: 'ଶରତ ଋତୁ',
    attireOr: 'ରାଜକୀୟ ସୁବର୍ଣ୍ଣ ଧନୁଶର, ଖଣ୍ଡା, କିରୀଟ ଓ ବିଜୟ ବସ୍ତ୍ର।',
    significanceOr: 'ଅସତ୍ୟ ଉପରେ ସତ୍ୟର ବିଜୟ। ଆୟୁଧ ପୂଜା ପରେ ଜଗତର ନାଥଙ୍କ ସମ୍ରାଟ ରୂପ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୪:୦୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'chandan_besha',
    order: 17,
    nameOr: 'ଅକ୍ଷୟ ତୃତୀୟା ଚନ୍ଦନ ବେଶ',
    nameHi: 'चंदन वेश',
    nameEn: 'Chandan Besha (Sandalwood Paste Attire)',
    occasionOr: 'ବୈଶାଖ ଶୁକ୍ଳ ତୃତୀୟା (୪୨ ଦିନ ବ୍ୟାପୀ)',
    monthId: 'baisakha',
    monthNameOr: 'ବୈଶାଖ',
    tithiOr: 'ଶୁକ୍ଳ ତୃତୀୟା',
    seasonOr: 'ଗ୍ରୀଷ୍ମ ଋତୁ',
    attireOr: 'ଶ୍ରୀଅଙ୍ଗରେ ଶୀତଳ ସୁଗନ୍ଧି ଚନ୍ଦନ ଲେପନ, କର୍ପୂର, କେଶର ଓ ଫୁଲ ଚୂଳ।',
    significanceOr: 'ଗ୍ରୀଷ୍ମ ତାପରୁ ମହାପ୍ରଭୁଙ୍କୁ ଶୀତଳ ରଖିବା ପାଇଁ ୨୧ ଦିନ ବାହାର ଚନ୍ଦନ ଓ ୨୧ ଦିନ ଭିତର ଚନ୍ଦନ ଯାତ୍ରା।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଆଳତି ପରଠାରୁ ରାତ୍ର ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'shraddha_besha',
    order: 18,
    nameOr: 'ଶ୍ରାଦ୍ଧ ବେଶ (ଦେବଦୀପାବଳି)',
    nameHi: 'श्राद्ध वेश',
    nameEn: 'Shraddha Besha',
    occasionOr: 'ମାର୍ଗଶୀର କୃଷ୍ଣ ପ୍ରତିପଦା, ଦ୍ୱିତୀୟା ଓ ତୃତୀୟା',
    monthId: 'margasira',
    monthNameOr: 'ମାର୍ଗଶୀର',
    tithiOr: 'କୃଷ୍ଣ ୧, ୨, ୩',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ଶୁକ୍ଳ ପାଟବସ୍ତ୍ର, ଉତ୍ତରୀୟ, କୁଶ ଅଙ୍ଗୁରୀୟକ ଓ ପିତୃତର୍ପଣ ବସ୍ତ୍ର।',
    significanceOr: 'ମହାପ୍ରଭୁ ନିଜ ପିତାମାତା - ଅଦିତି, କଶ୍ୟପ, କୌଶଲ୍ୟା, ଦଶରଥ, ଦେବକୀ, ବସୁଦେବ ଓ ଯଶୋଦା-ନନ୍ଦଙ୍କୁ ପିଣ୍ଡଦାନ କରନ୍ତି।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଧୂପ ପରଠାରୁ ରାତ୍ର ପହୁଡ଼ ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'nabanka_besha',
    order: 19,
    nameOr: 'ନବାଙ୍କ ବେଶ',
    nameHi: 'नवांक वेश',
    nameEn: 'Nabanka Besha',
    occasionOr: 'ଧନୁ ସଂକ୍ରାନ୍ତି ପୂର୍ବ ସନ୍ଧ୍ୟା',
    monthId: 'margasira',
    monthNameOr: 'ଧନୁ',
    tithiOr: 'ସଂକ୍ରାନ୍ତି ପୂର୍ବଦିନ',
    seasonOr: 'ହେମନ୍ତ ଋତୁ',
    attireOr: 'ନଅଟି ଖଣ୍ଡ ପାଟବସ୍ତ୍ର, ନଅ ପ୍ରକାରର ପୁଷ୍ପ ମାଳା ଓ ନବାଙ୍କ ବେଢ଼ା।',
    significanceOr: 'ଧନୁ ମୁଆଁ ଭୋଗ ପୂର୍ବରୁ ସୂର୍ଯ୍ୟଙ୍କ ଧନୁ ରାଶି ପ୍ରବେଶ ଉପଲକ୍ଷେ ଦିବ୍ୟ ଶୃଙ୍ଗାର।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ୦୬:୦୦ ରୁ ରାତ୍ରି ୧୦:୦୦'
  },
  {
    id: 'makara_chula_besha',
    order: 20,
    nameOr: 'ମକର ଚୂଳ ବେଶ',
    nameHi: 'मकर चूल वेश',
    nameEn: 'Makara Chula Besha',
    occasionOr: 'ମକର ସଂକ୍ରାନ୍ତି',
    monthId: 'pausha',
    monthNameOr: 'ମକର',
    tithiOr: 'ସଂକ୍ରାନ୍ତି ଦିବସ',
    seasonOr: 'ଶିଶିର ଋତୁ',
    attireOr: 'ମକର ଚୂଳ ପୁଷ୍ପ ଶୃଙ୍ଗାର, ସୁବର୍ଣ୍ଣ କିରୀଟ ଓ ମକର ଚାଉଳ ଭୋଗ।',
    significanceOr: 'ଉତ୍ତରାୟଣ ପୁଣ୍ୟକାଳରେ ସୂର୍ଯ୍ୟଙ୍କ ମକର ରାଶି ପ୍ରବେଶ ଓ ନୂତନ ଧାନ ଚାଉଳର ନୈବେଦ୍ୟ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୧୨:୦୦ ରୁ ସନ୍ଧ୍ୟା ୦୭:୦୦'
  },
  {
    id: 'ghodalagi_besha',
    order: 21,
    nameOr: 'ଘୋଡ଼ଲାଗି ବେଶ (ଶୀତ ବସ୍ତ୍ର)',
    nameHi: 'घोड़लागि वेश (शीत वस्त्र)',
    nameEn: 'Ghodalagi Besha (Winter Robes)',
    occasionOr: 'ମାର୍ଗଶୀର ଶୁକ୍ଳ ଷଷ୍ଠୀ (ଓଢ଼ଣ ଷଷ୍ଠୀ) ରୁ ମାଘ ଶୁକ୍ଳ ପଞ୍ଚମୀ',
    monthId: 'margasira',
    monthNameOr: 'ମାର୍ଗଶୀର / ପୌଷ / ମାଘ',
    tithiOr: 'ଶୁକ୍ଳ ଷଷ୍ଠୀ ରୁ ବସନ୍ତ ପଞ୍ଚମୀ',
    seasonOr: 'ଶୀତ / ଶିଶିର ଋତୁ',
    attireOr: 'ବିଭିନ୍ନ ବାର ଅନୁଯାୟୀ ସାତ ରଙ୍ଗର ଶୀତବସ୍ତ୍ର ଘୋଡ଼ (ରେଶମୀ ଓ ଗରମ କନା)।',
    significanceOr: 'ଶୀତକାଳରେ ଶ୍ରୀଜୀଉମାନଙ୍କୁ ଥଣ୍ଡାରୁ ରକ୍ଷା କରିବା ପାଇଁ ବାରବାରୀ ରଙ୍ଗୀନ ଘୋଡ଼ ଲାଗି ହୁଏ।',
    darshanTimeApproxOr: 'ଦୈନିକ ସନ୍ଧ୍ୟା ଆଳତି ପରଠାରୁ ପ୍ରଭାତ ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'jamalagi_besha',
    order: 22,
    nameOr: 'ଜାମାଲାଗି ବେଶ',
    nameHi: 'जामा लागि वेश',
    nameEn: 'Jamalagi Besha',
    occasionOr: 'ମାଘ ଶୁକ୍ଳ ପଞ୍ଚମୀ (ବସନ୍ତ ପଞ୍ଚମୀ) ରୁ ଫାଲ୍ଗୁନ ପୂର୍ଣ୍ଣିମା (ଦୋଳ ପୂର୍ଣ୍ଣିମା)',
    monthId: 'magha',
    monthNameOr: 'ମାଘ',
    tithiOr: 'ଶୁକ୍ଳ ପଞ୍ଚମୀ',
    seasonOr: 'ବସନ୍ତ ଋତୁ',
    attireOr: 'ସୂତା ଓ ପାଟ ନିର୍ମିତ ଘେରାଦାର ଜାମା ଓ ସୁବର୍ଣ୍ଣ କଟିସୂତ୍ର।',
    significanceOr: 'ଶୀତର ପ୍ରକୋପ କମି ବସନ୍ତର ଆଗମନ ସୂଚକ ହାଲୁକା ପାରମ୍ପରିକ ଜାମା ପରିଧାନ।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଧୂପ ପରଠାରୁ'
  },
  {
    id: 'banabhoji_besha',
    order: 23,
    nameOr: 'ବନଭୋଜି ବେଶ',
    nameHi: 'वनभोजि वेश',
    nameEn: 'Banabhoji Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ଦଶମୀ',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ଦଶମୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'ଶ୍ରୀକୃଷ୍ଣ-ବଳରାମ ବନଭୋଜି ପାଇଁ ଯାଉଥିବା ସଜ୍ଜା, ହାତରେ ସର ଓ ନବନୀତ।',
    significanceOr: 'ବୃନ୍ଦାବନରେ ସଖାମାନଙ୍କ ସହିତ ବନଭୋଜି ଆନନ୍ଦର ଦିବ୍ୟ ଝଲକ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୮:୦୦'
  },
  {
    id: 'kolibika_besha',
    order: 24,
    nameOr: 'କୋଳିବିକା ବେଶ',
    nameHi: 'कोलिबिका वेश',
    nameEn: 'Kolibika Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ଏକାଦଶୀ ସନ୍ଧ୍ୟା',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ଏକାଦଶୀ',
    seasonOr: 'ବର୍ଷା ଋତୁ',
    attireOr: 'କୋଳି ବିକୁଥିବା ବୃଦ୍ଧା ସହିତ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ମନୋରମ ଶୃଙ୍ଗାର।',
    significanceOr: 'ଭକ୍ତିରେ ଦିଆଯାଇଥିବା କୋଳି ବଦଳରେ ଶ୍ରୀକୃଷ୍ଣ ବୃଦ୍ଧାର ଡାଲିକୁ ରତ୍ନରେ ଭରିଦେଇଥିଲେ।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ୦୫:୦୦ ରୁ ରାତ୍ରି ୦୯:୦୦'
  },
  {
    id: 'chitalagi_besha',
    order: 25,
    nameOr: 'ଚିତାଲାଗି ବେଶ',
    nameHi: 'चिता लगी वेश',
    nameEn: 'Chita Lagi Besha',
    occasionOr: 'ଶ୍ରାବଣ ଅମାବାସ୍ୟା',
    monthId: 'sravana',
    monthNameOr: 'ଶ୍ରାବଣ',
    tithiOr: 'ଅମାବାସ୍ୟା',
    seasonOr: 'ବର୍ଷା',
    attireOr: 'ସୁବର୍ଣ୍ଣ ଚିତା (ସୁନା ହାତ), ଶ୍ରୀ ପାୟରା, ଶ୍ରୀ ଭୁଜ ଓ କିରୀଟ ସହ ଅଳଙ୍କାର।',
    significanceOr: 'ଶ୍ରୀ ଜଗନ୍ନାଥଙ୍କ ବାହୁରେ ସୁବର୍ଣ୍ଣ ଚିତା ଲଗାଯାଏ। ଏହା ଶ୍ରାବଣ ମାସର ବିଶେଷ ଅନୁଷ୍ଠାନ ଓ ଦୈତାପତିଙ୍କ ସେବା ବିଧି ଅନୁସାରେ ସମ୍ପାଦିତ ହୁଏ।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଧୂପ ପରଠାରୁ ରାତ୍ର ପହୁଡ଼ ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'badasinghara_besha',
    order: 26,
    nameOr: 'ବଡ଼ସିଂହାର ବେଶ (ଦୈନିକ ପୁଷ୍ପ ଶୃଙ୍ଗାର)',
    nameHi: 'बड़ा शृंगार वेश',
    nameEn: 'Badasinghara Besha (Daily Night Floral Attire)',
    occasionOr: 'ପ୍ରତିଦିନ ରାତ୍ରି ୧୦:୩୦ (ଦୈନିକ ନୀତି)',
    monthId: 'all',
    monthNameOr: 'ସମସ୍ତ ୧୨ ମାସ',
    tithiOr: 'ପ୍ରତିଦିନ ନିତ୍ୟ',
    seasonOr: 'ସର୍ବ ଋତୁ',
    attireOr: 'ଗୀତଗୋବିନ୍ଦ ଖଣ୍ଡୁଆ ପାଟ, ସୁଗନ୍ଧି କରବୀର, ମଲ୍ଲୀ, ଟଗର ଓ ତୁଳସୀ ମାଳା।',
    significanceOr: 'ଶୟନ ପୂର୍ବରୁ ଜୟଦେବଙ୍କ ଗୀତଗୋବିନ୍ଦ ଗାନ ଓ ପୁଷ୍ପ ଶୃଙ୍ଗାରରେ ପ୍ରଭୁ ପହୁଡ଼ ଯାଆନ୍ତି।',
    darshanTimeApproxOr: 'ରାତ୍ରି ୧୦:୩୦ ରୁ ୧୧:୧୫'
  },
  {
    id: 'rahurekhalagi_besha',
    order: 27,
    nameOr: 'ରାହୁରେଖାଲାଗି ବେଶ',
    nameHi: 'राहु रेखा लगी वेश',
    nameEn: 'Rahu Rekha Lagi Besha',
    occasionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ପଞ୍ଚମୀ (ରେଖା ପଞ୍ଚମୀ)',
    monthId: 'bhadraba',
    monthNameOr: 'ଭାଦ୍ରବ',
    tithiOr: 'କୃଷ୍ଣ ପଞ୍ଚମୀ',
    seasonOr: 'ବର୍ଷା',
    attireOr: 'ଶ୍ରୀ ଅଙ୍ଗରେ ଚନ୍ଦ୍ର-ସୂର୍ଯ୍ୟ ଚିହ୍ନ ରାହୁରେଖା, ସୁବର୍ଣ୍ଣ ଆଭୂଷଣ ଓ କିରୀଟ।',
    significanceOr: 'ଶ୍ରୀ ଜଗନ୍ନାଥଙ୍କ ଶ୍ରୀ ଅଙ୍ଗରେ ରାହୁରେଖା ଚିତ୍ରିତ ହୁଏ। ଗ୍ରହଣ ଦୋଷ ନିବାରଣ ଓ ଗ୍ରହ ଶାନ୍ତି ପାଇଁ ଏହି ବେଶ ବିଶେଷ ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଆଳତି ପରଠାରୁ ରାତ୍ର ପହୁଡ଼ ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'dola_purnima_suna_besha',
    order: 28,
    nameOr: 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ରାଜାଧିରାଜ ସୁନା ବେଶ',
    nameHi: 'दोल पूर्णिमा राजवेष',
    nameEn: 'Dola Purnima Rajadhiraja Suna Besha',
    occasionOr: 'ଫାଲ୍ଗୁନ ପୂର୍ଣ୍ଣିମା (ଦୋଳ ପୂର୍ଣ୍ଣିମା)',
    monthId: 'phalguna',
    monthNameOr: 'ଫାଲ୍ଗୁନ',
    tithiOr: 'ପୂର୍ଣ୍ଣିମା',
    seasonOr: 'ବସନ୍ତ ଋତୁ',
    attireOr: 'ସ୍ୱର୍ଣ୍ଣ ଅଳଙ୍କାର, ଫଗୁ ଚୂଳ, ଅବିର ଚନ୍ଦନ ଓ ଦୋଳ ବିମାନ ବେଶ।',
    significanceOr: 'ନୂତନ ପାଞ୍ଜି ପଠନ, ବସନ୍ତ ଉତ୍ସବ ଓ ଦୋଳବେଦୀରେ ରାଧାକୃଷ୍ଣ ଭ୍ରମଣ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୩୦ ରୁ ରାତ୍ରି ୧୧:୦୦'
  },
  {
    id: 'pushyabhisheka_suna_besha',
    order: 29,
    nameOr: 'ପୁଷ୍ୟାଭିଷେକ ରାଜରାଜେଶ୍ୱର ବେଶ',
    nameHi: 'पुष्याभिषेक राजवेष',
    nameEn: 'Pushyabhisheka Rajadhiraja Besha',
    occasionOr: 'ପୌଷ ପୂର୍ଣ୍ଣିମା',
    monthId: 'pausha',
    monthNameOr: 'ପୌଷ',
    tithiOr: 'ପୂର୍ଣ୍ଣିମା',
    seasonOr: 'ଶିଶିର ଋତୁ',
    attireOr: 'ରାଜାଧିରାଜ ସ୍ୱର୍ଣ୍ଣ କିରୀଟ, ସୁବର୍ଣ୍ଣ ଛତ୍ର, ଚାମର ଓ ରତ୍ନ ଅଳଙ୍କାର।',
    significanceOr: 'ମହାପ୍ରଭୁଙ୍କ ରାଜ୍ୟାଭିଷେକ ମହୋତ୍ସବ ଓ ସାର୍ବଭୌମ ରାଜାଧିରାଜ ଭାବରେ ସିଂହାସନାରୋହଣ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୩୦ ରୁ ରାତ୍ରି ୧୦:୩୦'
  },
  {
    id: 'raghunatha_besha',
    order: 30,
    nameOr: 'ରଘୁନାଥ ବେଶ',
    nameHi: 'रघुनाथ वेश',
    nameEn: 'Raghunatha Besha',
    occasionOr: 'ଚୈତ୍ର ଶୁକ୍ଳ ନବମୀ (ରାମନବମୀ)',
    monthId: 'chaitra',
    monthNameOr: 'ଚୈତ୍ର',
    tithiOr: 'ଶୁକ୍ଳ ନବମୀ',
    seasonOr: 'ବସନ୍ତ',
    attireOr: 'ଶ୍ରୀରାମଚନ୍ଦ୍ର ସ୍ୱରୂପ ଧନୁର୍ଧାରୀ ସଜ୍ଜା, ସୁବର୍ଣ୍ଣ କିରୀଟ, ଧନୁ-ବାଣ ଓ ରାଜକୀୟ ଆଭୂଷଣ।',
    significanceOr: 'ରାମନବମୀ ଦିନ ଶ୍ରୀ ଜଗନ୍ନାଥ ଶ୍ରୀରାମଚନ୍ଦ୍ର ସ୍ୱରୂପରେ ରଘୁନାଥ ବେଶ ଧାରଣ କରନ୍ତି। ରାମାୟଣ ଅନୁସାରେ ଦଶରଥ ନନ୍ଦନ ଶ୍ରୀରାମଙ୍କ ଅବତାର ଲୀଳା ସ୍ମରଣ କରାଯାଏ।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୩:୦୦ ରୁ ରାତ୍ରି ୦୯:୩୦'
  },
  {
    id: 'dhadi_besha',
    order: 31,
    nameOr: 'ଢାଡ଼ୀ ବେଶ (ଯୁଦ୍ଧ ନୃତ୍ୟ ବେଶ)',
    nameHi: 'ढाढ़ी वेश (युद्ध नृत्य वेश)',
    nameEn: 'Dhadi Besha (War Dance Attire)',
    occasionOr: 'ମାର୍ଗଶୀର ଶୁକ୍ଳ ଏକାଦଶୀ',
    monthId: 'margasira',
    monthNameOr: 'ମାର୍ଗଶୀର',
    tithiOr: 'ଶୁକ୍ଳ ଏକାଦଶୀ',
    seasonOr: 'ହେମନ୍ତ',
    attireOr: 'ଢାଲ, ତଳୱାର, ଧନୁ-ବାଣ ଓ ଶ୍ରୀ ଅଙ୍ଗରେ ଯୁଦ୍ଧ ସଜ୍ଜା। ସୁବର୍ଣ୍ଣ ମୁକୁଟ ଓ ବୀରଭାବ ଅଳଙ୍କାର।',
    significanceOr: 'ଶ୍ରୀ ଜଗନ୍ନାଥ ଯୋଦ୍ଧା ସ୍ୱରୂପରେ ଢାଲ-ତଳୱାର ଧାରଣ କରି ଅଧର୍ମ ବିନାଶ ଓ ଧର୍ମ ସ୍ଥାପନର ପ୍ରତୀକ ସ୍ୱରୂପ ଦର୍ଶନ ଦିଅନ୍ତି।',
    darshanTimeApproxOr: 'ସନ୍ଧ୍ୟା ଆଳତି ପରଠାରୁ ରାତ୍ର ପହୁଡ଼ ପର୍ଯ୍ୟନ୍ତ'
  },
  {
    id: 'suna_besha_niladribije',
    order: 32,
    nameOr: 'ନୀଳାଦ୍ରି ବିଜେ ସୁନା ବେଶ',
    nameHi: 'नीलाद्रि बिजे सुना वेश',
    nameEn: 'Niladri Bije Suna Besha',
    occasionOr: 'ଆଷାଢ଼ ଶୁକ୍ଳ ତ୍ରୟୋଦଶୀ (ନୀଳାଦ୍ରି ବିଜେ)',
    monthId: 'asadha',
    monthNameOr: 'ଆଷାଢ଼',
    tithiOr: 'ଶୁକ୍ଳ ତ୍ରୟୋଦଶୀ',
    seasonOr: 'ବର୍ଷା',
    attireOr: 'ସୁବର୍ଣ୍ଣ ଆଭୂଷଣ (ସୁନା ବେଶ), ଶ୍ରୀ ପାୟରା, ଶ୍ରୀ ଭୁଜ, ସୁନା କିରୀଟ ଓ ସୁନା ହାଥ।',
    significanceOr: 'ନୀଳାଦ୍ରି ବିଜେ ଦିନ ମହାପ୍ରଭୁ ଶ୍ରୀମନ୍ଦିରରେ ପୁନଃ ପ୍ରବେଶ କରନ୍ତି। ଲକ୍ଷ୍ମୀଙ୍କ ସହ ପୁନର୍ମିଳନ ହୁଏ ଓ ସୁନା ବେଶରେ ଭକ୍ତଙ୍କୁ ଦର୍ଶନ ଦିଅନ୍ତି।',
    darshanTimeApproxOr: 'ଅପରାହ୍ନ ୦୪:୦୦ ରୁ ରାତ୍ରି ୧୧:୩୦'
  }
];

