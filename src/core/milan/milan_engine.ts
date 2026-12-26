import { BirthChartData, PlanetName } from '../../types/jataka';
import {
  AdvancedMilanResult,
  ExtendedKootaDetail,
  DoshaCheck,
  PartnerChartSummary,
  VivahaMuhurtaDate,
  ShastricUpayaItem,
  ShastricUpayaPlan,
} from '../../types/milan';
import { transliterateName } from '../../localization/nameTransliteration';
import { normalizeDegrees } from '../astronomy/ephemeris';
import { addCivilDays } from '../astronomy/istTime';
import { NAKSHATRA_NAMES, TITHI_NAMES } from '../panjika/panjika_engine';
import { formatOdiaTimeWindow } from '../panjika/odia_calendar_engine';
import { coupleWeddingDays, type BirthMoon, type CoupleMoon, type WeddingPlace } from './coupleWeddingDays';

export interface MilanOptions {
  /** Place whose Calendar gives the good wedding days (the city of the top bar), with its name. */
  place?: WeddingPlace & { name?: I18nText };
  /** Only the gun is wanted (trying the hours of a day): the wedding days are left out. */
  skipWeddingDays?: boolean;
  groomGotra?: string;
  brideGotra?: string;
  loveInterCasteMode?: boolean;
  isOdishaRegion?: boolean;
  /** The birth time is not known: the chart is drawn for noon, so only the Moon (gun) is used. */
  groomTimeUnknown?: boolean;
  brideTimeUnknown?: boolean;
  /** Every Moon of the birth day when the time is not known: a wedding day must suit them all. */
  groomMoons?: BirthMoon[];
  brideMoons?: BirthMoon[];
  /** Doshas that are there at one hour of that day and not at another: shown as "not sure". */
  unsteadyDoshas?: string[];
}

type I18nText = { en: string; hi: string; or: string };
const L = (en: string, hi: string, or: string): I18nText => ({ en, hi, or });

// ==================== CLASSICAL SHASTRA TABLES (real BPHS / Muhurta Chintamani) ====================

// Varna of 12 signs: 0 Brahmana (highest rank), 1 Kshatriya, 2 Vaishya, 3 Shudra
const SIGN_VARNA = [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0];
const VARNA_NAMES: I18nText[] = [
  L('Brahmana', 'ब्राह्मण', 'ବ୍ରାହ୍ମଣ'),
  L('Kshatriya', 'क्षत्रिय', 'କ୍ଷତ୍ରିୟ'),
  L('Vaishya', 'वैश्य', 'ବୈଶ୍ୟ'),
  L('Shudra', 'शूद्र', 'ଶୂଦ୍ର'),
];

const SIGN_LORDS: PlanetName[] = [
  'Mangala', 'Shukra', 'Budha', 'Chandra',
  'Surya', 'Budha', 'Shukra', 'Mangala',
  'Guru', 'Shani', 'Shani', 'Guru',
];

const GRAHA_NAMES: Record<PlanetName, I18nText> = {
  Surya: L('Sun (Surya)', 'सूर्य', 'ସୂର୍ଯ୍ୟ'),
  Chandra: L('Moon (Chandra)', 'चंद्र', 'ଚନ୍ଦ୍ର'),
  Mangala: L('Mars (Mangala)', 'मंगल', 'ମଙ୍ଗଳ'),
  Budha: L('Mercury (Budha)', 'बुध', 'ବୁଧ'),
  Guru: L('Jupiter (Guru)', 'बृहस्पति', 'ଗୁରୁ'),
  Shukra: L('Venus (Shukra)', 'शुक्र', 'ଶୁକ୍ର'),
  Shani: L('Saturn (Shani)', 'शनि', 'ଶନି'),
  Rahu: L('Rahu', 'राहु', 'ରାହୁ'),
  Ketu: L('Ketu', 'केतु', 'କେତୁ'),
};

// Vashya groups: 0 Chatushpada, 1 Manava (Nara), 2 Jalachara, 3 Vanachara, 4 Keeta
const VASHYA_NAMES: I18nText[] = [
  L('Chatushpada (Quadruped)', 'चतुष्पद', 'ଚତୁଷ୍ପଦ'),
  L('Manava (Human)', 'मानव (द्विपद)', 'ମାନବ (ନର)'),
  L('Jalachara (Aquatic)', 'जलचर', 'ଜଳଚର'),
  L('Vanachara (Wild)', 'वनचर', 'ବନଚର'),
  L('Keeta (Insect)', 'कीट', 'କୀଟ'),
];

function getVashyaGroup(signIdx: number, degreeInSign: number): number {
  switch (signIdx) {
    case 0: // Mesha
    case 1: // Vrishabha
      return 0; // Chatushpada
    case 2: // Mithuna
    case 5: // Kanya
    case 6: // Tula
    case 10: // Kumbha
      return 1; // Manava
    case 3: // Karka
    case 11: // Meena
      return 2; // Jalachara
    case 4: // Simha
      return 3; // Vanachara
    case 7: // Vrischika
      return 4; // Keeta
    case 8: // Dhanu: 0-15 Manava, 15-30 Chatushpada
      return degreeInSign < 15 ? 1 : 0;
    case 9: // Makara: 0-15 Chatushpada, 15-30 Jalachara
      return degreeInSign < 15 ? 0 : 2;
    default:
      return 1;
  }
}

// Classical BPHS 5x5 Vashya matrix (0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta)
const VASHYA_MATRIX: number[][] = [
  [2.0, 1.0, 1.0, 0.0, 1.0], // Chatushpada
  [1.0, 2.0, 0.5, 0.0, 1.0], // Manava
  [1.0, 0.5, 2.0, 1.0, 1.0], // Jalachara
  [0.0, 0.0, 1.0, 2.0, 0.0], // Vanachara
  [1.0, 1.0, 1.0, 0.0, 2.0], // Keeta
];

// 27 Nakshatras: Gana (0 Deva, 1 Manushya, 2 Rakshasa)
const NAK_GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, // 1-9
  2, 1, 1, 0, 2, 0, 2, 0, 2, // 10-18
  2, 1, 1, 0, 2, 2, 1, 1, 0, // 19-27
];
const GANA_NAMES: I18nText[] = [
  L('Deva', 'देव', 'ଦେବ'),
  L('Manushya', 'मनुष्य', 'ମନୁଷ୍ୟ'),
  L('Rakshasa', 'राक्षस', 'ରାକ୍ଷସ'),
];

// 27 Nakshatras: Nadi (0 Aadi/Vata, 1 Madhya/Pitta, 2 Antya/Kapha)
const NAK_NADI = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];
const NADI_NAMES: I18nText[] = [
  L('Aadi (Vata)', 'आदि (वात)', 'ଆଦି (ବାତ)'),
  L('Madhya (Pitta)', 'मध्य (पित्त)', 'ମଧ୍ୟ (ପିତ୍ତ)'),
  L('Antya (Kapha)', 'अन्त्य (कफ)', 'ଅନ୍ତ୍ୟ (କଫ)'),
];

// Authentic 27-Nakshatra Yoni mapping (14 animals: 0..13)
// 0 Horse, 1 Elephant, 2 Sheep, 3 Serpent, 4 Dog, 5 Cat, 6 Rat, 7 Cow, 8 Buffalo, 9 Tiger, 10 Deer, 11 Monkey, 12 Mongoose, 13 Lion
const NAK_YONI = [
  0, 1, 2, 3, 3, 4, 5, 2, 5,    // Ashwini..Ashlesha
  6, 6, 7, 8, 9, 8, 9, 10, 10,  // Magha..Jyeshtha
  4, 11, 12, 11, 13, 0, 13, 7, 1, // Mula..Revati (U.Ashadha=Mongoose 12, Dhanishta=Lion 13, P.Bhadrapada=Lion 13)
];
const YONI_NAMES: I18nText[] = [
  L('Horse (Ashwa)', 'अश्व (घोड़ा)', 'ଅଶ୍ୱ (ଘୋଡ଼ା)'),
  L('Elephant (Gaja)', 'गज (हाथी)', 'ଗଜ (ହାତୀ)'),
  L('Sheep (Mesha)', 'मेष (भेड़)', 'ମେଷ (ମେଣ୍ଢା)'),
  L('Serpent (Sarpa)', 'सर्प', 'ସର୍ପ'),
  L('Dog (Shwana)', 'श्वान (कुत्ता)', 'ଶ୍ୱାନ (କୁକୁର)'),
  L('Cat (Marjara)', 'मार्जार (बिल्ली)', 'ମାର୍ଜାର (ବିଲେଇ)'),
  L('Rat (Mushaka)', 'मूषक (चूहा)', 'ମୂଷକ (ମୂଷା)'),
  L('Cow (Gau)', 'गो (गाय)', 'ଗୋ (ଗାଈ)'),
  L('Buffalo (Mahisha)', 'महिष (भैंस)', 'ମହିଷ (ମଇଁଷି)'),
  L('Tiger (Vyaghra)', 'व्याघ्र (बाघ)', 'ବ୍ୟାଘ୍ର (ବାଘ)'),
  L('Deer (Mriga)', 'मृग (हिरण)', 'ମୃଗ (ହରିଣ)'),
  L('Monkey (Vanara)', 'वानर', 'ବାନର'),
  L('Mongoose (Nakula)', 'नकुल (नेवला)', 'ନକୁଳ (ନେଉଳ)'),
  L('Lion (Simha)', 'सिंह (शेर)', 'ସିଂହ'),
];

// Classical 14x14 Yoni compatibility matrix (4 same, 3 friendly, 2 neutral, 1 unfriendly, 0 sworn enemy)
const YONI_MATRIX: number[][] = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], // 0 Horse (enemy: 8 Buffalo)
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], // 1 Elephant (enemy: 13 Lion)
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], // 2 Sheep (enemy: 11 Monkey)
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], // 3 Serpent (enemy: 12 Mongoose)
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], // 4 Dog (enemy: 10 Deer)
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], // 5 Cat (enemy: 6 Rat)
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], // 6 Rat (enemy: 5 Cat)
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], // 7 Cow (enemy: 9 Tiger)
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1], // 8 Buffalo (enemy: 0 Horse)
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], // 9 Tiger (enemy: 7 Cow)
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], // 10 Deer (enemy: 4 Dog)
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2], // 11 Monkey (enemy: 2 Sheep)
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], // 12 Mongoose (enemy: 3 Serpent)
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4], // 13 Lion (enemy: 1 Elephant)
];

// Classical Serpentine Pancha-Rajju (0 Pada, 1 Kati, 2 Nabhi, 3 Uru/Kantha, 4 Sirsha)
const NAK_RAJJU_IDX = [
  0, 1, 2, 3, 4, 3, 2, 1, 0,
  0, 1, 2, 3, 4, 3, 2, 1, 0,
  0, 1, 2, 3, 4, 3, 2, 1, 0,
];
const RAJJU_NAMES: I18nText[] = [
  L('Pada (Foot)', 'पाद (पैर)', 'ପାଦ'),
  L('Kati / Uru (Waist/Thigh)', 'कटि / ऊरु (कमर)', 'କଟି / ଊରୁ'),
  L('Nabhi (Navel)', 'नाभि', 'ନାଭି'),
  L('Kantha (Neck)', 'कण्ठ (गला)', 'କଣ୍ଠ (ବେକ)'),
  L('Sirsha (Head)', 'शीर्ष (सिर)', 'ଶୀର୍ଷ (ମସ୍ତକ)'),
];

// Serpentine Aroha (ascending 0..3) vs Avaroha (descending 5..8) within each 9-star cycle (4 = Sirsha apex)
const isRajjuAroha = (nakIdx: number): boolean => (nakIdx % 9) < 4;
const isRajjuAvaroha = (nakIdx: number): boolean => (nakIdx % 9) > 4;

// Authentic Saptarishi + All-India Vedic Gotra & Regional Upa-Gotra Catalog (50+ lineages + Love/Inter-Caste + Custom)
export const VEDIC_GOTRA_OPTIONS: { id: string; label: I18nText; group?: 'main' | 'odisha' }[] = [
  { id: 'different', label: L('Different / Not Specified', 'भिन्न / अनिर्दिष्ट', 'ଭିନ୍ନ / ଅଜ୍ଞାତ'), group: 'main' },
  { id: 'love_intercaste', label: L('Love / Inter-Caste (Gotra-Free)', 'प्रेम / अंतरजातीय विवाह (गोत्र-मुक्त)', 'ପ୍ରେମ / ଆନ୍ତର୍ଜାତୀୟ ବିବାହ (ଗୋତ୍ର-ମୁକ୍ତ)'), group: 'main' },
  // --- Saptarishi & All-India Maha-Gotras ---
  { id: 'Kashyapa', label: L('Kashyapa (Saptarishi)', 'कश्यप (सप्तऋषि)', 'କଶ୍ୟପ (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Bharadwaja', label: L('Bharadwaja (Saptarishi)', 'भारद्वाज (सप्तऋषि)', 'ଭରଦ୍ୱାଜ (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Atri', label: L('Atri (Saptarishi)', 'अत्रि (सप्तऋषि)', 'ଅତ୍ରି (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Vishwamitra', label: L('Vishwamitra (Saptarishi)', 'विश्वामित्र (सप्तऋषि)', 'ବିଶ୍ୱାମିତ୍ର (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Gautama', label: L('Gautama (Saptarishi)', 'गौतम (सप्तऋषि)', 'ଗୌତମ (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Jamadagni', label: L('Jamadagni (Saptarishi)', 'जमदग्नि (सप्तऋषि)', 'ଜମଦଗ୍ନି (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Vashistha', label: L('Vashistha (Saptarishi)', 'वसिष्ठ (सप्तऋषि)', 'ବଶିଷ୍ଠ (ସପ୍ତର୍ଷି)'), group: 'main' },
  { id: 'Agastya', label: L('Agastya', 'अगस्त्य', 'ଅଗସ୍ତ୍ୟ'), group: 'main' },
  // --- All-India & Regional Gotras / Upa-Gotras ---
  { id: 'Shandilya', label: L('Shandilya', 'शाण्डिल्य', 'ଶାଣ୍ଡିଲ୍ୟ'), group: 'main' },
  { id: 'Vatsa', label: L('Vatsa / Vatsyayana', 'वत्स / वात्स्यायन', 'ବତ୍ସ / ବତ୍ସାସ'), group: 'main' },
  { id: 'Kaushika', label: L('Kaushika', 'कौशिक', 'କୌଶିକ'), group: 'main' },
  { id: 'Gargya', label: L('Gargya / Garga', 'गार्ग्य / गर्ग', 'ଗାର୍ଗ୍ୟ / ଗର୍ଗ'), group: 'main' },
  { id: 'Parashara', label: L('Parashara', 'पराशर', 'ପରାଶର'), group: 'main' },
  { id: 'Kaundinya', label: L('Kaundinya / Kaudinya', 'कौण्डिन्य', 'କୌଣ୍ଡିନ୍ୟ'), group: 'main' },
  { id: 'Mudgala', label: L('Mudgala / Maudgalya', 'मुद्गल / मौद्गल्य', 'ମୁଦ୍ଗଲ / ମୌଦ୍ଗଲ୍ୟ'), group: 'main' },
  { id: 'Bhrigu', label: L('Bhrigu / Bhargava', 'भृगु / भार्गव', 'ଭୃଗୁ / ଭାର୍ଗବ'), group: 'main' },
  { id: 'Harita', label: L('Harita / Haritasa', 'हरित / हरितस', 'ହରିତ / ହରିତସ'), group: 'main' },
  { id: 'Shrivatsa', label: L('Shrivatsa', 'श्रीवत्स', 'ଶ୍ରୀବତ୍ସ'), group: 'main' },
  { id: 'Maitreya', label: L('Maitreya', 'मैत्रेय', 'ମୈତ୍ରେୟ'), group: 'main' },
  { id: 'Dattatreya', label: L('Dattatreya', 'दत्तात्रेय', 'ଦତ୍ତାତ୍ରେୟ'), group: 'main' },
  { id: 'Shaunaka', label: L('Shaunaka', 'शौनक', 'ଶୌନକ'), group: 'main' },
  { id: 'Mandavya', label: L('Mandavya', 'माण्डव्य', 'ମାଣ୍ଡବ୍ୟ'), group: 'main' },
  { id: 'Kapila', label: L('Kapila', 'कपिल', 'କପିଳ'), group: 'main' },
  { id: 'Nagasa', label: L('Nagasa / Nagesha', 'नागस / नागेश', 'ନାଗସ / ନାଗେଶ'), group: 'odisha' },
  { id: 'Naga', label: L('Naga (Upa-Gotra)', 'नाग (उपगोत्र)', 'ନାଗ (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Kachhapa', label: L('Kachhapa', 'कच्छप', 'କଚ୍ଛପ'), group: 'odisha' },
  { id: 'Mayura', label: L('Mayura', 'मयूर', 'ମୟୂର'), group: 'odisha' },
  { id: 'Ghritakaushika', label: L('Ghritakaushika', 'घृतकौशिक', 'ଘୃତକୌଶିକ'), group: 'odisha' },
  { id: 'Krishnatreya', label: L('Krishnatreya', 'कृष्णात्रेय', 'କୃଷ୍ଣାତ୍ରେୟ'), group: 'odisha' },
  { id: 'Alambayana', label: L('Alambayana / Alamayana', 'आलम्बायन', 'ଆଳମ୍ବାୟନ'), group: 'odisha' },
  { id: 'Sankritya', label: L('Sankritya / Sankrityayana', 'सांकृत्य', 'ସାଂକୃତ୍ୟ / ସାଂକୃତ୍ୟାୟନ'), group: 'odisha' },
  { id: 'Savarnya', label: L('Savarnya / Sabarna', 'सावर्ण्य / सबर्ण', 'ସାବର୍ଣ୍ଣ / ସବର୍ଣ୍ଣ'), group: 'odisha' },
  { id: 'Satyakama', label: L('Satyakama', 'सत्यकाम', 'ସତ୍ୟକାମ'), group: 'odisha' },
  { id: 'Bala', label: L('Bala / Balla (Upa-Gotra)', 'बल / बाल', 'ବାଳ / ବଳ (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Surya', label: L('Surya / Suryavanshi', 'सूर्य / सूर्यवंशी', 'ସୂର୍ଯ୍ୟ (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Chandra', label: L('Chandra / Chandravanshi', 'चन्द्र / चन्द्रवंशी', 'ଚନ୍ଦ୍ର (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Achyuta', label: L('Achyuta', 'अच्युत', 'ଅଚ୍ୟୁତ'), group: 'odisha' },
  { id: 'Shiva', label: L('Shiva / Shaiva', 'शिव', 'ଶିବ (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Vishnu', label: L('Vishnu / Vaishnava', 'विष्णु', 'ବିଷ୍ଣୁ (ଉପଗୋତ୍ର)'), group: 'odisha' },
  { id: 'Raghava', label: L('Raghava', 'राघव', 'ରାଘବ'), group: 'odisha' },
  { id: 'Angira', label: L('Angira / Angirasa', 'अंगिरा / अंगिरस', 'ଅଙ୍ଗିରା / ଅଙ୍ଗିରସ'), group: 'odisha' },
  { id: 'Pulastya', label: L('Pulastya', 'पुलस्त्य', 'ପୁଲସ୍ତ୍ୟ'), group: 'odisha' },
  { id: 'Kratu', label: L('Kratu', 'क्रतु', 'କ୍ରତୁ'), group: 'odisha' },
  { id: 'Marichi', label: L('Marichi', 'मरीचि', 'ମରୀଚି'), group: 'odisha' },
  { id: 'Kanva', label: L('Kanva / Kanwa', 'कण्व', 'କଣ୍ୱ'), group: 'odisha' },
  { id: 'Valmiki', label: L('Valmiki', 'वाल्मीकि', 'ବାଲ୍ମୀକି'), group: 'odisha' },
  { id: 'Dhananjaya', label: L('Dhananjaya', 'धनञ्जय', 'ଧନଞ୍ଜୟ'), group: 'odisha' },
  { id: 'Upamanyu', label: L('Upamanyu', 'उपमन्यु', 'ଉପମନ୍ୟୁ'), group: 'odisha' },
  { id: 'Lohita', label: L('Lohita', 'लोहित', 'ଲୋହିତ'), group: 'odisha' },
  { id: 'Jatukarna', label: L('Jatukarna', 'जातुकर्ण', 'ଜାତୁକର୍ଣ୍ଣ'), group: 'odisha' },
  { id: 'Katyayana', label: L('Katyayana', 'कात्यायन', 'କାତ୍ୟାୟନ'), group: 'odisha' },
  { id: 'Kautsa', label: L('Kautsa', 'कौत्स', 'କୌତ୍ସ'), group: 'odisha' },
  { id: 'Devarata', label: L('Devarata', 'देवरात', 'ଦେବରାତ'), group: 'odisha' },
  { id: 'Parashurama', label: L('Parashurama', 'परशुराम', 'ପରଶୁରାମ'), group: 'odisha' },
  { id: 'custom', label: L('Other / Enter Custom Gotra or Upa-Gotra...', 'अन्य / अपना गोत्र या उपगोत्र लिखें...', 'ଅନ୍ୟ / ନିଜ ଗୋତ୍ର ବା ଉପଗୋତ୍ର ଲେଖନ୍ତୁ...'), group: 'odisha' },
];

const TARA_NAMES: I18nText[] = [
  L('Janma', 'जन्म', 'ଜନ୍ମ'),
  L('Sampat', 'सम्पत', 'ସମ୍ପତ୍'),
  L('Vipat', 'विपत', 'ବିପତ୍'),
  L('Kshema', 'क्षेम', 'କ୍ଷେମ'),
  L('Pratyari', 'प्रत्यरि', 'ପ୍ରତ୍ୟରି'),
  L('Sadhaka', 'साधक', 'ସାଧକ'),
  L('Vadha', 'वध', 'ବଧ'),
  L('Mitra', 'मित्र', 'ମିତ୍ର'),
  L('Parama Mitra', 'परम मित्र', 'ପରମ ମିତ୍ର'),
];
const BAD_TARA_INDICES = new Set([2, 4, 6]); // Vipat, Pratyari, Vadha

// Authentic Saptashalaka Nakshatra Vedha pairs (1-indexed 1..27)
const VEDHA_PAIRS: [number, number][] = [
  [1, 18], [2, 17], [3, 16], [4, 15],
  [6, 22], [7, 21], [8, 20], [9, 19],
  [10, 27], [11, 26], [12, 25], [13, 24],
  [5, 14], [14, 23], [5, 23], // Triple Sirsha-Rajju (Mrigashira-Chitra-Dhanishta)
];

// Classical BPHS Natural Planetary Friendship (Guru has Budha & Shukra as enemies, NOT friend)
const NAT_FRIENDS: Record<PlanetName, PlanetName[]> = {
  Surya: ['Chandra', 'Mangala', 'Guru'],
  Chandra: ['Surya', 'Budha'],
  Mangala: ['Surya', 'Chandra', 'Guru'],
  Budha: ['Surya', 'Shukra'],
  Guru: ['Surya', 'Chandra', 'Mangala'],
  Shukra: ['Budha', 'Shani'],
  Shani: ['Budha', 'Shukra'],
  Rahu: ['Shukra', 'Shani', 'Budha'],
  Ketu: ['Mangala', 'Guru'],
};
const NAT_ENEMIES: Record<PlanetName, PlanetName[]> = {
  Surya: ['Shukra', 'Shani'],
  Chandra: [],
  Mangala: ['Budha'],
  Budha: ['Chandra'],
  Guru: ['Budha', 'Shukra'],
  Shukra: ['Surya', 'Chandra'],
  Shani: ['Surya', 'Chandra', 'Mangala'],
  Rahu: ['Surya', 'Chandra'],
  Ketu: ['Surya', 'Chandra'],
};

const friendStatus = (a: PlanetName, b: PlanetName): 'friend' | 'enemy' | 'neutral' => {
  if (a === b) return 'friend';
  if (NAT_FRIENDS[a]?.includes(b)) return 'friend';
  if (NAT_ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
};

function mutualMaitriPoints(a: PlanetName, b: PlanetName): { points: number; relLabel: I18nText; status: 'friend' | 'neutral' | 'enemy' } {
  if (a === b) return { points: 5, relLabel: L('Same Lord', 'समान स्वामी', 'ସମାନ ସ୍ୱାମୀ'), status: 'friend' };
  const ab = friendStatus(a, b);
  const ba = friendStatus(b, a);
  if (ab === 'friend' && ba === 'friend') return { points: 5, relLabel: L('Mutual Friends', 'परस्पर मित्र', 'ପାରସ୍ପରିକ ମିତ୍ର'), status: 'friend' };
  if ((ab === 'friend' && ba === 'neutral') || (ab === 'neutral' && ba === 'friend')) {
    return { points: 4, relLabel: L('Friend & Neutral', 'मित्र-सम', 'ମିତ୍ର-ସମ'), status: 'friend' };
  }
  if (ab === 'neutral' && ba === 'neutral') return { points: 3, relLabel: L('Mutual Neutral', 'सम-सम', 'ସମ-ସମ'), status: 'neutral' };
  if ((ab === 'friend' && ba === 'enemy') || (ab === 'enemy' && ba === 'friend')) {
    return { points: 1, relLabel: L('Friend & Enemy', 'मित्र-शत्रु', 'ମିତ୍ର-ଶତ୍ରୁ'), status: 'neutral' };
  }
  if ((ab === 'neutral' && ba === 'enemy') || (ab === 'enemy' && ba === 'neutral')) {
    return { points: 0.5, relLabel: L('Neutral & Enemy', 'सम-शत्रु', 'ସମ-ଶତ୍ରୁ'), status: 'enemy' };
  }
  return { points: 0, relLabel: L('Mutual Enemies', 'परस्पर शत्रु', 'ପାରସ୍ପରିକ ଶତ୍ରୁ'), status: 'enemy' };
}

const SIGN_NAMES_CANON = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka',
  'Simha', 'Kanya', 'Tula', 'Vrischika',
  'Dhanu', 'Makara', 'Kumbha', 'Meena',
] as const;



const WEEKDAY_I18N: I18nText[] = [
  L('Sun', 'रविवार', 'ରବିବାର'),
  L('Mon', 'सोमवार', 'ସୋମବାର'),
  L('Tue', 'मंगलवार', 'ମଙ୍ଗଳବାର'),
  L('Wed', 'बुधवार', 'ବୁଧବାର'),
  L('Thu', 'गुरुवार', 'ଗୁରୁବାର'),
  L('Fri', 'शुक्रवार', 'ଶୁକ୍ରବାର'),
  L('Sat', 'शनिवार', 'ଶନିବାର'),
];

const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_I18N: I18nText[] = [
  L('Jan', 'जनवरी', 'ଜାନୁଆରୀ'),
  L('Feb', 'फ़रवरी', 'ଫେବୃଆରୀ'),
  L('Mar', 'मार्च', 'ମାର୍ଚ୍ଚ'),
  L('Apr', 'अप्रैल', 'ଅପ୍ରେଲ'),
  L('May', 'मई', 'ମଇ'),
  L('Jun', 'जून', 'ଜୁନ୍'),
  L('Jul', 'जुलाई', 'ଜୁଲାଇ'),
  L('Aug', 'अगस्त', 'ଅଗଷ୍ଟ'),
  L('Sep', 'सितंबर', 'ସେପ୍ଟେମ୍ବର'),
  L('Oct', 'अक्टूबर', 'ଅକ୍ଟୋବର'),
  L('Nov', 'नवंबर', 'ନଭେମ୍ବର'),
  L('Dec', 'दिसंबर', 'ଡିସେମ୍ବର'),
];

const TITHI_NAMES_HI = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
];

const TITHI_NAMES_OR = [
  'ପ୍ରତିପଦା', 'ଦ୍ୱିତୀୟା', 'ତୃତୀୟା', 'ଚତୁର୍ଥୀ', 'ପଞ୍ଚମୀ',
  'ଷଷ୍ଠୀ', 'ସପ୍ତମୀ', 'ଅଷ୍ଟମୀ', 'ନବମୀ', 'ଦଶମୀ',
  'ଏକାଦଶୀ', 'ଦ୍ୱାଦଶୀ', 'ତ୍ରୟୋଦଶୀ', 'ଚତୁର୍ଦ୍ଦଶୀ', 'ପୂର୍ଣ୍ଣିମା',
];

function getNavamshaSignIdx(longitude: number): number {
  const normLon = normalizeDegrees(longitude);
  const signIdx = Math.floor(normLon / 30);
  const degInSign = normLon % 30;
  const part = Math.floor(degInSign / (30 / 9));
  let start = 0;
  if (signIdx % 4 === 0) start = 0;
  else if (signIdx % 4 === 1) start = 9;
  else if (signIdx % 4 === 2) start = 6;
  else start = 3;
  return (start + part) % 12;
}

function formatEnOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

/** The Tara of a day, or both when the birth star is one of two. */
function taraText(dayNak: number, moons: BirthMoon[] | undefined, tara: number): I18nText {
  const all = moons?.length ? [...new Set(moons.map((m) => ((dayNak - m.nak + 27) % 27) % 9))] : [tara];
  const join = (k: 'en' | 'hi' | 'or') => all.map((t) => TARA_NAMES[t][k]).join(' / ');
  return L(join('en'), join('hi'), join('or'));
}

/** The couple's good wedding days written out (the days themselves: coupleWeddingDays.ts). */
function weddingDayRows(moon: CoupleMoon, place: WeddingPlace): VivahaMuhurtaDate[] {
  return coupleWeddingDays(moon, place, 10).map((d) => {
    const { year, month, day } = d.day;
    const shukla = d.tithi <= 15;
    const t = (d.tithi - 1) % 15;
    const purnimaIdx = 14;
    const tithi = d.tithi === 15 || d.tithi === 30
      ? L(d.tithi === 15 ? TITHI_NAMES[purnimaIdx] : 'Amavasya', d.tithi === 15 ? TITHI_NAMES_HI[purnimaIdx] : 'अमावस्या', d.tithi === 15 ? TITHI_NAMES_OR[purnimaIdx] : 'ଅମାବାସ୍ୟା')
      : L(
          `${shukla ? 'Shukla' : 'Krishna'} ${TITHI_NAMES[t]}`,
          `${shukla ? 'शुक्ल' : 'कृष्ण'} ${TITHI_NAMES_HI[t]}`,
          `${shukla ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ'} ${TITHI_NAMES_OR[t]}`
        );
    const w = formatOdiaTimeWindow(d.fromMinutes, d.toMinutes);
    // After midnight it is the next date: say which one
    const next = addCivilDays(d.day, 1).day;
    const late = d.toMinutes > 1440;
    const allAfterMidnight = d.fromMinutes >= 1440;
    return {
      dateIso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      displayDate: L(`${day} ${MONTH_SHORT_EN[month]} ${year}`, `${day} ${MONTH_I18N[month].hi} ${year}`, `${day} ${MONTH_I18N[month].or} ${year}`),
      weekday: WEEKDAY_I18N[d.weekday],
      tithi,
      nakshatra: NAKSHATRA_NAMES[d.nakshatra],
      time: allAfterMidnight
        ? L(`On date ${next}: ${w.en}`, `${next} तारीख को ${w.hi}`, `${next} ତାରିଖରେ ${w.or}`)
        : late
        ? L(`${w.en} (date ${next})`, `${w.hi} (${next} तारीख)`, `${w.or} (${next} ତାରିଖ)`)
        : L(w.en, w.hi, w.or),
      groomTara: taraText(d.nakshatra, moon.groomMoons, d.groomTara),
      brideTara: taraText(d.nakshatra, moon.brideMoons, d.brideTara),
    };
  });
}

function buildPartnerSummary(chart: BirthChartData): PartnerChartSummary {
  const ordered: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];
  const d9LagnaIdx = getNavamshaSignIdx(chart.ascendantDegree);
  const d9MoonIdx = getNavamshaSignIdx(chart.planets.Chandra.longitude);
  const hasRawManglik = Boolean(
    chart.manglik.isManglik || chart.manglik.fromLagna || chart.manglik.fromMoon
  );
  return {
    lagnaSign: chart.ascendantSign,
    lagnaSignIndex: chart.ascendantSignIndex,
    lagnaDegree: chart.ascendantDegree,
    moonSign: chart.planets.Chandra.sign,
    moonSignIndex: chart.planets.Chandra.signIndex,
    moonDegree: chart.planets.Chandra.longitude,
    navamshaLagnaSign: SIGN_NAMES_CANON[d9LagnaIdx],
    navamshaLagnaSignIndex: d9LagnaIdx,
    navamshaMoonSign: SIGN_NAMES_CANON[d9MoonIdx],
    navamshaMoonSignIndex: d9MoonIdx,
    ayanamsa: chart.ayanamsa,
    manglikActive: hasRawManglik,
    manglikSeverity: chart.manglik.severity,
    manglikCancelled: hasRawManglik && (!chart.manglik.isManglik || chart.manglik.cancellationReasons.length > 0),
    planets: ordered.map(p => {
      const pos = chart.planets[p];
      const d9Idx = getNavamshaSignIdx(pos.longitude);
      return {
        planet: p,
        sign: pos.sign,
        signIndex: pos.signIndex,
        longitude: pos.longitude,
        degreeInSign: pos.degreeInSign,
        house: pos.house,
        nakshatra: pos.nakshatra,
        pada: pos.pada,
        navamshaSign: pos.navamshaSign || SIGN_NAMES_CANON[d9Idx],
        navamshaSignIndex: d9Idx,
        isRetrograde: pos.isRetrograde,
        isCombust: pos.isCombust,
        dignity: pos.dignity,
      };
    }),
  };
}

// ==================== MAIN ENGINE ====================

/**
 * ADVANCED Kundali Milan — computes everything from TWO REAL birth charts.
 * Uses authentic BPHS / Muhurta Chintamani Ashtakoota tables, Saptashalaka Vedha,
 * serpentine Pancha-Rajju, symmetric Graha Maitri, degree-aware Vashya, and 14x14 Yoni.
 */
export function calculateAdvancedMilan(
  groom: BirthChartData,
  bride: BirthChartData,
  options: MilanOptions = {}
): AdvancedMilanResult {
  const gNak = ((groom.planets.Chandra.nakshatraIndex - 1) % 27 + 27) % 27;
  const bNak = ((bride.planets.Chandra.nakshatraIndex - 1) % 27 + 27) % 27;
  const gSign = groom.planets.Chandra.signIndex;
  const bSign = bride.planets.Chandra.signIndex;
  const gDegInSign = groom.planets.Chandra.degreeInSign ?? (groom.planets.Chandra.longitude % 30);
  const bDegInSign = bride.planets.Chandra.degreeInSign ?? (bride.planets.Chandra.longitude % 30);
  const gLord = SIGN_LORDS[gSign];
  const bLord = SIGN_LORDS[bSign];

  const kootas: ExtendedKootaDetail[] = [];
  const doshaChecks: DoshaCheck[] = [];

  // ---- 1. Varna Koota (1) ----
  const gVarna = SIGN_VARNA[gSign];
  const bVarna = SIGN_VARNA[bSign];
  const varnaPts = gVarna <= bVarna ? 1 : 0;
  kootas.push({
    key: 'varna',
    name: L('Varna Koota', 'वर्ण कूट', 'ବର୍ଣ୍ଣ କୂଟ'),
    points: varnaPts,
    maxPoints: 1,
    status: varnaPts ? 'auspicious' : 'mixed',
    headline: varnaPts
      ? L('The Varna of the groom is the same or higher: the point is given', 'वर का वर्ण समान या ऊपर: अंक मिला', 'ବରଙ୍କ ବର୍ଣ୍ଣ ସମାନ ବା ଉପରେ: ଅଙ୍କ ମିଳିଲା')
      : L('The Varna of the bride is higher: no point', 'वधू का वर्ण ऊपर: अंक नहीं मिला', 'ବଧୂଙ୍କ ବର୍ଣ୍ଣ ଉପରେ: ଅଙ୍କ ମିଳିଲା ନାହିଁ'),
    detail: L(
      `Groom: ${VARNA_NAMES[gVarna].en} • Bride: ${VARNA_NAMES[bVarna].en}`,
      `वर: ${VARNA_NAMES[gVarna].hi} • वधू: ${VARNA_NAMES[bVarna].hi}`,
      `ବର: ${VARNA_NAMES[gVarna].or} • ବଧୂ: ${VARNA_NAMES[bVarna].or}`
    ),
  });

  // ---- 2. Vashya Koota (2) — Degree-aware 5-group BPHS table ----
  const gVashya = getVashyaGroup(gSign, gDegInSign);
  const bVashya = getVashyaGroup(bSign, bDegInSign);
  const vashyaPts = VASHYA_MATRIX[gVashya][bVashya];
  kootas.push({
    key: 'vashya',
    name: L('Vashya Koota', 'वश्य कूट', 'ବଶ୍ୟ କୂଟ'),
    points: vashyaPts,
    maxPoints: 2,
    status: vashyaPts === 2 ? 'auspicious' : vashyaPts >= 1 ? 'good' : vashyaPts > 0 ? 'mixed' : 'dosha',
    headline: vashyaPts === 2
      ? L('Both are of the same Vashya group: full points', 'दोनों एक ही वश्य वर्ग के: पूरे अंक', 'ଦୁହେଁ ସମାନ ବଶ୍ୟ ବର୍ଗର: ପୂରା ଅଙ୍କ')
      : vashyaPts >= 1
      ? L('Two Vashya groups that suit in part', 'दो अलग वश्य वर्ग, मेल आंशिक', 'ଦୁଇ ଭିନ୍ନ ବଶ୍ୟ ବର୍ଗ, ମେଳ ଆଂଶିକ')
      : L('Two Vashya groups that hardly suit', 'दो अलग वश्य वर्ग, मेल बहुत कम', 'ଦୁଇ ଭିନ୍ନ ବଶ୍ୟ ବର୍ଗ, ମେଳ ବହୁତ କମ୍'),
    detail: L(
      `Groom: ${VASHYA_NAMES[gVashya].en} • Bride: ${VASHYA_NAMES[bVashya].en}`,
      `वर: ${VASHYA_NAMES[gVashya].hi} • वधू: ${VASHYA_NAMES[bVashya].hi}`,
      `ବର: ${VASHYA_NAMES[gVashya].or} • ବଧୂ: ${VASHYA_NAMES[bVashya].or}`
    ),
  });

  // ---- 3. Tara Koota (3) ----
  const countBtoG = (gNak - bNak + 27) % 27; // 0..26 (0=Janma)
  const countGtoB = (bNak - gNak + 27) % 27;
  const taraIdxG = countBtoG % 9;
  const taraIdxB = countGtoB % 9;
  const badG = BAD_TARA_INDICES.has(taraIdxG);
  const badB = BAD_TARA_INDICES.has(taraIdxB);
  const taraPts = !badG && !badB ? 3 : badG && badB ? 0 : 1.5;
  const taraG = TARA_NAMES[taraIdxG];
  const taraB = TARA_NAMES[taraIdxB];
  kootas.push({
    key: 'tara',
    name: L('Tara (Dina) Koota', 'तारा (दिन) कूट', 'ତାରା କୂଟ'),
    points: taraPts,
    maxPoints: 3,
    status: taraPts === 3 ? 'auspicious' : taraPts === 0 ? 'dosha' : 'mixed',
    headline: taraPts === 3
      ? L('The Tara of both is good', 'दोनों की तारा शुभ', 'ଦୁହିଁଙ୍କ ତାରା ଶୁଭ')
      : L('The Tara of one or both is not good', 'एक या दोनों की तारा शुभ नहीं', 'ଜଣେ ବା ଦୁହିଁଙ୍କ ତାରା ଶୁଭ ନୁହେଁ'),
    detail: L(
      `Groom←Bride: ${taraG.en} • Bride←Groom: ${taraB.en}`,
      `वर←वधू: ${taraG.hi} • वधू←वर: ${taraB.hi}`,
      `ବର←ବଧୂ: ${taraG.or} • ବଧୂ←ବର: ${taraB.or}`
    ),
    remedy: (badG || badB)
      ? L('Chant Maha Mrityunjaya & donate grains on birth-star day', 'महामृत्युंजय जप एवं जन्म नक्षत्र दिन अन्न दान', 'ମହାମୃତ୍ୟୁଞ୍ଜୟ ଜପ ଓ ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ ଅନ୍ନ ଦାନ')
      : undefined,
  });

  // ---- 4. Yoni Koota (4) — Full 14x14 classical matrix ----
  const gY = NAK_YONI[gNak];
  const bY = NAK_YONI[bNak];
  const yoniPts = YONI_MATRIX[gY][bY];
  kootas.push({
    key: 'yoni',
    name: L('Yoni Koota', 'योनि कूट', 'ଯୋନି କୂଟ'),
    points: yoniPts,
    maxPoints: 4,
    status: yoniPts === 4 ? 'auspicious' : yoniPts >= 2 ? 'good' : yoniPts === 1 ? 'mixed' : 'dosha',
    headline: yoniPts === 4
      ? L('Both have the same Yoni: full points', 'दोनों की योनि समान: पूरे अंक', 'ଦୁହିଁଙ୍କ ଯୋନି ସମାନ: ପୂରା ଅଙ୍କ')
      : yoniPts === 3
      ? L('The two Yonis are friends', 'दोनों की योनि मित्र', 'ଦୁହିଁଙ୍କ ଯୋନି ମିତ୍ର')
      : yoniPts === 2
      ? L('The two Yonis are neutral to each other', 'दोनों की योनि आपस में सम', 'ଦୁହିଁଙ୍କ ଯୋନି ପରସ୍ପର ସମ')
      : yoniPts === 1
      ? L('The two Yonis are not friends', 'दोनों की योनि मित्र नहीं', 'ଦୁହିଁଙ୍କ ଯୋନି ମିତ୍ର ନୁହେଁ')
      : L('Yoni Vaira: the two Yonis are enemies', 'योनि वैर: दोनों की योनि शत्रु', 'ଯୋନି ବୈର: ଦୁହିଁଙ୍କ ଯୋନି ଶତ୍ରୁ'),
    detail: L(
      `Groom: ${YONI_NAMES[gY].en} • Bride: ${YONI_NAMES[bY].en}`,
      `वर: ${YONI_NAMES[gY].hi} • वधू: ${YONI_NAMES[bY].hi}`,
      `ବର: ${YONI_NAMES[gY].or} • ବଧୂ: ${YONI_NAMES[bY].or}`
    ),
    remedy: yoniPts === 0
      ? L('By tradition: worship of the Ishta Devata together', 'परंपरा में: साथ मिलकर इष्ट देव की पूजा', 'ପରମ୍ପରାରେ: ମିଳିମିଶି ଇଷ୍ଟଦେବଙ୍କ ପୂଜା')
      : undefined,
  });

  // ---- 5. Graha Maitri Koota (5) — Symmetric BPHS Friendship ----
  const maitri = mutualMaitriPoints(gLord, bLord);
  const maitriPts = maitri.points;
  const gLordLbl = GRAHA_NAMES[gLord];
  const bLordLbl = GRAHA_NAMES[bLord];
  kootas.push({
    key: 'grahaMaitri',
    name: L('Graha Maitri Koota', 'ग्रह मैत्री कूट', 'ଗ୍ରହ ମୈତ୍ରୀ କୂଟ'),
    points: maitriPts,
    maxPoints: 5,
    status: maitriPts >= 4 ? 'auspicious' : maitriPts >= 3 ? 'good' : maitriPts > 0 ? 'mixed' : 'dosha',
    headline: gLord === bLord
      ? L('Both Moon signs have the same lord', 'दोनों की चंद्र राशि का स्वामी एक ही', 'ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ସ୍ୱାମୀ ଜଣେ')
      : maitriPts >= 4
      ? L('The lords of the two Moon signs are friends', 'दोनों की चंद्र राशि के स्वामी मित्र', 'ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ସ୍ୱାମୀ ମିତ୍ର')
      : maitriPts >= 3
      ? L('The lords of the two Moon signs are neutral to each other', 'दोनों की चंद्र राशि के स्वामी आपस में सम', 'ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ସ୍ୱାମୀ ପରସ୍ପର ସମ')
      : L('The lords of the two Moon signs do not suit', 'दोनों की चंद्र राशि के स्वामियों का मेल शुभ नहीं', 'ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ସ୍ୱାମୀଙ୍କ ମେଳ ଶୁଭ ନୁହେଁ'),
    detail: L(
      `Groom lord: ${gLordLbl.en} • Bride lord: ${bLordLbl.en} • ${maitri.relLabel.en}`,
      `वर स्वामी: ${gLordLbl.hi} • वधू स्वामी: ${bLordLbl.hi} • ${maitri.relLabel.hi}`,
      `ବର ସ୍ୱାମୀ: ${gLordLbl.or} • ବଧୂ ସ୍ୱାମୀ: ${bLordLbl.or} • ${maitri.relLabel.or}`
    ),
    remedy: maitriPts <= 1
      ? L('By tradition: the mantra of both lords', 'परंपरा में: दोनों राशि स्वामियों का मंत्र जप', 'ପରମ୍ପରାରେ: ଦୁଇ ରାଶି ସ୍ୱାମୀଙ୍କ ମନ୍ତ୍ର ଜପ')
      : undefined,
  });

  // ---- 6. Gana Koota (6) — Classical BPHS / Muhurta Chintamani Table ----
  const gGana = NAK_GANA[gNak];
  const bGana = NAK_GANA[bNak];
  let ganaPts = 0;
  if (gGana === bGana) ganaPts = 6;
  else if (gGana === 0 && bGana === 1) ganaPts = 6;
  else if (gGana === 1 && bGana === 0) ganaPts = 5;
  else if (gGana === 2 && bGana === 0) ganaPts = 1; // Classical Groom Rakshasa + Bride Deva = 1/6
  else ganaPts = 0;

  const ganaDoshaActive = ganaPts <= 1;
  const ganaCancelledByMaitri = ganaDoshaActive && (maitriPts >= 5 || gLord === bLord);
  kootas.push({
    key: 'gana',
    name: L('Gana Koota', 'गण कूट', 'ଗଣ କୂଟ'),
    points: ganaPts,
    maxPoints: 6,
    status: ganaPts >= 5 ? 'auspicious' : ganaCancelledByMaitri ? 'mixed' : 'dosha',
    headline: ganaPts >= 5
      ? L('The Gana of the two suit each other', 'दोनों के गण का मेल शुभ', 'ଦୁହିଁଙ୍କ ଗଣର ମେଳ ଶୁଭ')
      : L('Gana Dosha: the Gana of the two do not suit', 'गण दोष: दोनों के गण का मेल शुभ नहीं', 'ଗଣ ଦୋଷ: ଦୁହିଁଙ୍କ ଗଣର ମେଳ ଶୁଭ ନୁହେଁ'),
    detail: L(
      `Groom: ${GANA_NAMES[gGana].en} • Bride: ${GANA_NAMES[bGana].en}${ganaCancelledByMaitri ? ' • mitigated by Rashi lord maitri' : ''}`,
      `वर: ${GANA_NAMES[gGana].hi} • वधू: ${GANA_NAMES[bGana].hi}${ganaCancelledByMaitri ? ' • ग्रह मैत्री से परिहार' : ''}`,
      `ବର: ${GANA_NAMES[gGana].or} • ବଧୂ: ${GANA_NAMES[bGana].or}${ganaCancelledByMaitri ? ' • ଗ୍ରହ ମୈତ୍ରୀରୁ ପରିହାର' : ''}`
    ),
    remedy: ganaDoshaActive && !ganaCancelledByMaitri
      ? L('Gana Dosha Shanti, feed Brahmins, chant Mahamrityunjaya', 'गण दोष शांति, ब्राह्मण भोजन, महामृत्युंजय जप', 'ଗଣ ଦୋଷ ଶାନ୍ତି, ବ୍ରାହ୍ମଣ ଭୋଜନ, ମହାମୃତ୍ୟୁଞ୍ଜୟ ଜପ')
      : undefined,
  });

  // ---- 7. Bhakoot Koota (7) ----
  const rel = ((bSign - gSign + 12) % 12) + 1;
  const badBhakoot = [6, 8, 2, 12, 5, 9].includes(rel);
  let bhakootPts = 7;
  let bhakootCancelled = false;
  let bhakootCancelReason: I18nText | null = null;
  if (badBhakoot) {
    if (gLord === bLord) {
      bhakootPts = 7;
      bhakootCancelled = true;
      bhakootCancelReason = L('cancelled (same Rashi lord)', 'निरसित (समान राशि स्वामी)', 'ବାତିଲ (ସମାନ ରାଶି ସ୍ୱାମୀ)');
    } else if (maitriPts >= 5 && !(rel === 6 || rel === 8)) {
      bhakootPts = 7;
      bhakootCancelled = true;
      bhakootCancelReason = L('cancelled (mutual Rashi friends)', 'निरसित (परस्पर मित्र स्वामी)', 'ବାତିଲ (ପାରସ୍ପରିକ ମିତ୍ର ସ୍ୱାମୀ)');
    } else {
      bhakootPts = 0;
    }
  }
  kootas.push({
    key: 'bhakoot',
    name: L('Bhakoot Koota', 'भकूट कूट', 'ଭକୂଟ କୂଟ'),
    points: bhakootPts,
    maxPoints: 7,
    status: bhakootPts === 7 ? 'auspicious' : 'dosha',
    headline: bhakootPts === 7
      ? L('The two Moon signs suit each other', 'दोनों की चंद्र राशि का मेल शुभ', 'ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ମେଳ ଶୁଭ')
      : L('Bhakoot Dosha: the two Moon signs do not suit', 'भकूट दोष: दोनों की चंद्र राशि का मेल शुभ नहीं', 'ଭକୂଟ ଦୋଷ: ଦୁହିଁଙ୍କ ଚନ୍ଦ୍ର ରାଶିର ମେଳ ଶୁଭ ନୁହେଁ'),
    detail: L(
      `Rashi axis: ${rel}/${rel === 1 ? 1 : 14 - rel}${bhakootCancelReason ? ` • ${bhakootCancelReason.en}` : ''}`,
      `राशि स्थिति: ${rel}/${rel === 1 ? 1 : 14 - rel}${bhakootCancelReason ? ` • ${bhakootCancelReason.hi}` : ''}`,
      `ରାଶି ସ୍ଥିତି: ${rel}/${rel === 1 ? 1 : 14 - rel}${bhakootCancelReason ? ` • ${bhakootCancelReason.or}` : ''}`
    ),
    remedy: bhakootPts === 0
      ? L('Vishnu Sahasranama together, donate rice & jaggery', 'विष्णु सहस्रनाम संयुक्त पाठ, चावल व गुड़ दान', 'ବିଷ୍ଣୁ ସହସ୍ରନାମ ଯୌଥ ପାଠ, ଧାନ ଓ ଗୁଡ଼ ଦାନ')
      : undefined,
  });

  // ---- 8. Nadi Koota (8) ----
  const gNadi = NAK_NADI[gNak];
  const bNadi = NAK_NADI[bNak];
  const sameSign = gSign === bSign;
  const gPada = groom.planets.Chandra.pada;
  const bPada = bride.planets.Chandra.pada;
  let nadiPts = 8;
  let nadiCancelled = false;
  let nadiCancelNote: I18nText | null = null;
  if (gNadi === bNadi) {
    if (sameSign && gNak !== bNak) {
      nadiPts = 8;
      nadiCancelled = true;
      nadiCancelNote = L('cancelled (same Rashi, different Nakshatra)', 'निरसित (समान राशि, भिन्न नक्षत्र)', 'ବାତିଲ (ସମାନ ରାଶି, ଭିନ୍ନ ନକ୍ଷତ୍ର)');
    } else if (gNak === bNak && !sameSign) {
      nadiPts = 8;
      nadiCancelled = true;
      nadiCancelNote = L('cancelled (same Nakshatra, different Rashi)', 'निरसित (समान नक्षत्र, भिन्न राशि)', 'ବାତିଲ (ସମାନ ନକ୍ଷତ୍ର, ଭିନ୍ନ ରାଶି)');
    } else if (gNak === bNak && gPada !== bPada) {
      nadiPts = 8;
      nadiCancelled = true;
      nadiCancelNote = L('cancelled (different Pada in same Nakshatra)', 'निरसित (भिन्न चरण)', 'ବାତିଲ (ଭିନ୍ନ ପାଦ)');
      // "Friendly Rashi lords cancel Nadi" is not used: it is not among the Nadi exceptions of
      // Muhurta Chintamani (Vivaha Prakarana); only the three above are kept.
    } else {
      nadiPts = 0;
    }
  }
  kootas.push({
    key: 'nadi',
    name: L('Nadi Koota', 'नाड़ी कूट', 'ନାଡ଼ି କୂଟ'),
    points: nadiPts,
    maxPoints: 8,
    status: nadiPts === 8 ? 'auspicious' : 'dosha',
    headline: nadiPts === 8
      ? nadiCancelled
        ? L('Same Nadi, but the dosha is cancelled', 'नाड़ी समान, पर दोष का परिहार', 'ନାଡ଼ି ସମାନ, କିନ୍ତୁ ଦୋଷର ପରିହାର')
        : L('Different Nadi: no Nadi Dosha', 'नाड़ी अलग: नाड़ी दोष नहीं', 'ନାଡ଼ି ଭିନ୍ନ: ନାଡ଼ି ଦୋଷ ନାହିଁ')
      : L('Nadi Dosha: both have the same Nadi', 'नाड़ी दोष: दोनों की नाड़ी समान', 'ନାଡ଼ି ଦୋଷ: ଦୁହିଁଙ୍କ ନାଡ଼ି ସମାନ'),
    detail: L(
      `Groom: ${NADI_NAMES[gNadi].en} • Bride: ${NADI_NAMES[bNadi].en}${nadiCancelNote ? ` • ${nadiCancelNote.en}` : ''}`,
      `वर: ${NADI_NAMES[gNadi].hi} • वधू: ${NADI_NAMES[bNadi].hi}${nadiCancelNote ? ` • ${nadiCancelNote.hi}` : ''}`,
      `ବର: ${NADI_NAMES[gNadi].or} • ବଧୂ: ${NADI_NAMES[bNadi].or}${nadiCancelNote ? ` • ${nadiCancelNote.or}` : ''}`
    ),
    remedy: nadiPts === 0
      ? L('Nadi Dosha Nivaran Puja, Mahamrityunjaya, gold donation', 'नाड़ी दोष निवारण पूजा, महामृत्युंजय, स्वर्ण दान', 'ନାଡ଼ି ଦୋଷ ନିବାରଣ ପୂଜା, ମହାମୃତ୍ୟୁଞ୍ଜୟ, ସ୍ୱର୍ଣ୍ଣ ଦାନ')
      : undefined,
  });

  // ---- Totals ----
  const totalScore = Math.round(kootas.reduce((s, k) => s + k.points, 0) * 10) / 10;
  const givenBack = (bhakootCancelled ? 7 : 0) + (nadiCancelled ? 8 : 0);
  const percentage = Math.round((totalScore / 36) * 100);
  const verdict: AdvancedMilanResult['verdict'] =
    totalScore >= 28 ? 'Excellent' : totalScore >= 21 ? 'Very Good' : totalScore >= 18 ? 'Average' : 'Not Recommended';

  // ---- Authentic Serpentine Rajju (with Aroha/Avaroha nuance) & Saptashalaka Vedha ----
  const gRajju = NAK_RAJJU_IDX[gNak];
  const bRajju = NAK_RAJJU_IDX[bNak];
  const rajjuClash = gRajju === bRajju;
  const rajjuOppositeDir =
    rajjuClash &&
    gRajju !== 4 &&
    ((isRajjuAroha(gNak) && isRajjuAvaroha(bNak)) || (isRajjuAvaroha(gNak) && isRajjuAroha(bNak)));
  const vedhaClash = VEDHA_PAIRS.some(([a, b]) => (gNak + 1 === a && bNak + 1 === b) || (gNak + 1 === b && bNak + 1 === a));

  const rajjuOnlyNote: I18nText = rajjuClash
    ? rajjuOppositeDir
      ? L(
          `Same ${RAJJU_NAMES[gRajju].en} Rajju but opposite Aroha–Avaroha direction — milder effect; Rajju Shanti recommended.`,
          `समान ${RAJJU_NAMES[gRajju].hi} रज्जु किंतु विपरीत आरोह-अवरोह दिशा — सौम्य प्रभाव; रज्जु शांति शुभ।`,
          `ସମାନ ${RAJJU_NAMES[gRajju].or} ରଜ୍ଜୁ କିନ୍ତୁ ବିପରୀତ ଆରୋହ-ଅବରୋହ ଦିଗ — ମୃଦୁ ପ୍ରଭାବ; ରଜ୍ଜୁ ଶାନ୍ତି ଶୁଭ।`
        )
      : L(
          `Same ${RAJJU_NAMES[gRajju].en} Rajju — a classical caution; Rajju Shanti is advised.`,
          `समान ${RAJJU_NAMES[gRajju].hi} रज्जु — शास्त्रीय सावधानी; रज्जु शांति कराएं।`,
          `ସମାନ ${RAJJU_NAMES[gRajju].or} ରଜ୍ଜୁ — ଶାସ୍ତ୍ରୀୟ ସାବଧାନତା; ରଜ୍ଜୁ ଶାନ୍ତି ପୂଜା କରାନ୍ତୁ।`
        )
    : L(
        `Different Rajju (${RAJJU_NAMES[gRajju].en} vs ${RAJJU_NAMES[bRajju].en}): no Rajju dosha.`,
        `भिन्न रज्जु (${RAJJU_NAMES[gRajju].hi} एवं ${RAJJU_NAMES[bRajju].hi}): रज्जु दोष नहीं।`,
        `ଭିନ୍ନ ରଜ୍ଜୁ (${RAJJU_NAMES[gRajju].or} ଓ ${RAJJU_NAMES[bRajju].or}): ରଜ୍ଜୁ ଦୋଷ ନାହିଁ।`
      );

  const vedhaOnlyNote: I18nText = vedhaClash
    ? L(
        'The two birth stars are a Vedha pair. By tradition a Nakshatra Shanti Homa is done for it.',
        'दोनों के जन्म नक्षत्र वेध की जोड़ी हैं। परंपरा में इसके लिए नक्षत्र शांति होम कराते हैं।',
        'ଦୁହିଁଙ୍କ ଜନ୍ମ ନକ୍ଷତ୍ର ବେଧ ଯୋଡ଼ି। ପରମ୍ପରାରେ ଏଥିପାଇଁ ନକ୍ଷତ୍ର ଶାନ୍ତି ହୋମ କରାଯାଏ।'
      )
    : L(
        'The two birth stars are no Vedha pair: no Vedha dosha.',
        'दोनों के जन्म नक्षत्र वेध की जोड़ी नहीं: वेध दोष नहीं।',
        'ଦୁହିଁଙ୍କ ଜନ୍ମ ନକ୍ଷତ୍ର ବେଧ ଯୋଡ଼ି ନୁହେଁ: ବେଧ ଦୋଷ ନାହିଁ।'
      );

  const rajjuVedha = {
    rajjuGroom: RAJJU_NAMES[gRajju],
    rajjuBride: RAJJU_NAMES[bRajju],
    rajjuClash,
    vedhaClash,
    note: L(
      rajjuClash && vedhaClash
        ? `${rajjuOnlyNote.en} Also: ${vedhaOnlyNote.en}`
        : rajjuClash
        ? rajjuOnlyNote.en
        : vedhaClash
        ? vedhaOnlyNote.en
        : 'The Rajju are different and the birth stars are no Vedha pair: neither dosha is there.',
      rajjuClash && vedhaClash
        ? `${rajjuOnlyNote.hi} साथ ही: ${vedhaOnlyNote.hi}`
        : rajjuClash
        ? rajjuOnlyNote.hi
        : vedhaClash
        ? vedhaOnlyNote.hi
        : 'रज्जु अलग हैं और नक्षत्र वेध की जोड़ी नहीं: दोनों दोष नहीं।',
      rajjuClash && vedhaClash
        ? `${rajjuOnlyNote.or} ପୁଣି: ${vedhaOnlyNote.or}`
        : rajjuClash
        ? rajjuOnlyNote.or
        : vedhaClash
        ? vedhaOnlyNote.or
        : 'ରଜ୍ଜୁ ଭିନ୍ନ ଓ ନକ୍ଷତ୍ର ବେଧ ଯୋଡ଼ି ନୁହେଁ: ଦୁଇଟିଯାକ ଦୋଷ ନାହିଁ।'
    ),
  };

  // ---- Gotra & Upa-Gotra: Honest All-India family-lineage check + Love/Inter-Caste mode ----
  const rawG = (options.groomGotra || '').trim();
  const rawB = (options.brideGotra || '').trim();
  const isLoveGotraFree =
    Boolean(options.loveInterCasteMode) || rawG === 'love_intercaste' || rawB === 'love_intercaste';
  const isGSpec = !isLoveGotraFree && Boolean(rawG && rawG !== 'different' && rawG !== 'custom');
  const isBSpec = !isLoveGotraFree && Boolean(rawB && rawB !== 'different' && rawB !== 'custom');
  const userProvided = isGSpec && isBSpec;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z\u0900-\u097f\u0b00-\u0b7f]/g, '');
  const gOpt = VEDIC_GOTRA_OPTIONS.find(o => o.id === rawG);
  const bOpt = VEDIC_GOTRA_OPTIONS.find(o => o.id === rawB);
  const gCustomTr = isGSpec && !gOpt ? transliterateName(rawG) : null;
  const bCustomTr = isBSpec && !bOpt ? transliterateName(rawB) : null;

  // A Gotra is shown only when the family gave it. The old "Nakshatra-Rishi" stand-in (Nakshatra % 7)
  // was removed on 19 Dec 2026: no text assigns a family Gotra from the birth star.
  const gotraGroomText = isGSpec ? (gOpt?.label.en || gCustomTr?.en || rawG) : 'Not given';
  const gotraBrideText = isBSpec ? (bOpt?.label.en || bCustomTr?.en || rawB) : 'Not given';
  const sameGotra = !isLoveGotraFree && userProvided ? norm(rawG) === norm(rawB) : false;

  const gotra = {
    gotraGroom: gotraGroomText,
    gotraBride: gotraBrideText,
    gotraGroomI18n: isGSpec
      ? (gOpt ? gOpt.label : L(gCustomTr?.en || rawG, gCustomTr?.hi || rawG, gCustomTr?.or || rawG))
      : L('Not given', 'नहीं दिया', 'ଦିଆଯାଇନାହିଁ'),
    gotraBrideI18n: isBSpec
      ? (bOpt ? bOpt.label : L(bCustomTr?.en || rawB, bCustomTr?.hi || rawB, bCustomTr?.or || rawB))
      : L('Not given', 'नहीं दिया', 'ଦିଆଯାଇନାହିଁ'),
    userProvided,
    sameGotra,
    note: isLoveGotraFree
      ? L(
          'Love marriage: Gotra is not checked.',
          'प्रेम विवाह: गोत्र नहीं जाँचा गया।',
          'ପ୍ରେମ ବିବାହ: ଗୋତ୍ର ଯାଞ୍ଚ କରାଯାଇନାହିଁ।'
        )
      : userProvided
      ? sameGotra
        ? L('Same family Gotra: Dharmashastra (Apastamba Dharmasutra) forbids a same-Gotra marriage. Please ask your priest.', 'समान गोत्र: धर्मशास्त्र (आपस्तम्ब धर्मसूत्र) में समान गोत्र विवाह वर्जित है। अपने पंडित जी से पूछें।', 'ସମାନ ଗୋତ୍ର: ଧର୍ମଶାସ୍ତ୍ର (ଆପସ୍ତମ୍ବ ଧର୍ମସୂତ୍ର) ରେ ସମାନ ଗୋତ୍ରରେ ବିବାହ ନିଷେଧ। ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।')
        : L('The family Gotras are different — no same-Gotra dosha.', 'दोनों के गोत्र अलग हैं — सगोत्र दोष नहीं।', 'ଦୁହିଁଙ୍କ ଗୋତ୍ର ଅଲଗା — ସଗୋତ୍ର ଦୋଷ ନାହିଁ।')
      : L(
          'Family Gotras not entered: give both to check that they differ.',
          'पारिवारिक गोत्र नहीं दिए: अलग हैं या नहीं, यह जानने के लिए दोनों गोत्र दें।',
          'ପାରିବାରିକ ଗୋତ୍ର ଦିଆଯାଇନାହିଁ: ଭିନ୍ନ କି ନୁହେଁ ଜାଣିବାକୁ ଦୁହିଁଙ୍କ ଗୋତ୍ର ଦିଅନ୍ତୁ।'
        ),
  };

  // ---- Extra Shastric Checks: Mahendra & Stree Deergha ----
  const distFromBrideInclusive = countBtoG + 1; // 1..27
  const mahendraAus = [4, 7, 10, 13, 16, 19, 22, 25].includes(distFromBrideInclusive);
  const distOrdEn = formatEnOrdinal(distFromBrideInclusive);
  const mahendra = {
    auspicious: mahendraAus,
    valueText: String(distFromBrideInclusive),
    note: mahendraAus
      ? L(`Groom is ${distOrdEn} from Bride — Mahendra present (good).`, `वधू से वर का नक्षत्र ${distFromBrideInclusive}वाँ है — महेन्द्र योग शुभ।`, `ବଧୂଠାରୁ ବର ନକ୍ଷତ୍ର ${distFromBrideInclusive}ତମ — ମହେନ୍ଦ୍ର ଯୋଗ ଶୁଭ।`)
      : L(`Count is ${distOrdEn} (no Mahendra; a minor point).`, `नक्षत्र गणना ${distFromBrideInclusive}: महेन्द्र योग नहीं (छोटी बात)।`, `ନକ୍ଷତ୍ର ଗଣନା ${distFromBrideInclusive}: ମହେନ୍ଦ୍ର ଯୋଗ ନାହିଁ (ଛୋଟ କଥା)।`),
  };

  const streeAus = distFromBrideInclusive >= 9;
  const streeDeergha = {
    auspicious: streeAus,
    valueText: String(distFromBrideInclusive),
    note: streeAus
      ? L(`Distance ${distFromBrideInclusive} stars, 9 or more: Stree Deergha is there.`, `दूरी ${distFromBrideInclusive} नक्षत्र, ९ या अधिक: स्त्री दीर्घ है।`, `ଦୂରତା ${distFromBrideInclusive} ନକ୍ଷତ୍ର, ୯ ବା ଅଧିକ: ସ୍ତ୍ରୀ ଦୀର୍ଘ ଅଛି।`)
      : L(`Distance ${distFromBrideInclusive} stars, fewer than 9: no Stree Deergha.`, `दूरी ${distFromBrideInclusive} नक्षत्र, ९ से कम: स्त्री दीर्घ नहीं।`, `ଦୂରତା ${distFromBrideInclusive} ନକ୍ଷତ୍ର, ୯ରୁ କମ୍: ସ୍ତ୍ରୀ ଦୀର୍ଘ ନାହିଁ।`),
  };

  const taraTiming = {
    taraGroomFromBride: taraG.en,
    taraBrideFromGroom: taraB.en,
    taraGroomI18n: taraG,
    taraBrideI18n: taraB,
    note: L(
      'Wedding rites on Sampat, Sadhaka or Mitra Tara days are especially auspicious.',
      'सम्पत, साधक एवं मित्र तारा के दिनों में वैवाहिक कार्य विशेष शुभ होते हैं।',
      'ସମ୍ପତ୍, ସାଧକ ଓ ମିତ୍ର ତାରା ଦିନରେ ବିବାହ କାର୍ଯ୍ୟ ବିଶେଷ ଶୁଭଦାୟକ ହୁଏ।'
    ),
  };

  // ---- Real Mangal Dosha from actual charts (including individual & synastry Bhanga) ----
  const gMangal = groom.manglik;
  const bMangal = bride.manglik;
  const gRawMangal = Boolean(gMangal.isManglik || gMangal.fromLagna || gMangal.fromMoon);
  const bRawMangal = Boolean(bMangal.isManglik || bMangal.fromLagna || bMangal.fromMoon);
  const gEffMangal = gMangal.isManglik && gMangal.cancellationReasons.length === 0;
  const bEffMangal = bMangal.isManglik && bMangal.cancellationReasons.length === 0;

  // Classical Muhurta Chintamani synastry counter-balance: Shani/Rahu/Ketu in 1/2/4/7/8/12 of the other partner
  const kujaHouses = [1, 2, 4, 7, 8, 12];
  const balancers = (chart: BirthChartData) => (['Shani', 'Rahu', 'Ketu'] as const).filter((p) => kujaHouses.includes(chart.planets[p].house));
  const hasMaleficBalance = (chart: BirthChartData) => balancers(chart).length > 0;
  /** "Shani 7, Rahu 12": the planets that balance it, with their houses. */
  const balanceText = (chart: BirthChartData, k: 'en' | 'hi' | 'or') => balancers(chart).map((p) => `${GRAHA_NAMES[p][k]} ${chart.planets[p].house}`).join(', ');
  /** The rules that cancel Manglik in one's own chart, for each of the two who has it. */
  const ownBhanga = (k: 'en' | 'hi' | 'or') =>
    ([
      [L('Groom', 'वर', 'ବର'), gMangal],
      [L('Bride', 'वधू', 'ବଧୂ'), bMangal],
    ] as const)
      .filter(([, m]) => m.cancellationReasons.length > 0)
      .map(([who, m]) => `${who[k]}: ${m.cancellationReasons.map((r) => r[k]).join(' ')}`)
      .join(' ');

  const synastryMaleficCancel =
    (gEffMangal && !bEffMangal && hasMaleficBalance(bride)) ||
    (bEffMangal && !gEffMangal && hasMaleficBalance(groom));

  const mangalBalanced = gEffMangal === bEffMangal;
  const mangalAnyRaw = gRawMangal || bRawMangal;
  const mangalCancelled =
    mangalAnyRaw && (mangalBalanced || synastryMaleficCancel || (!gEffMangal && !bEffMangal));
  // Manglik is read from the Lagna and the houses, which need the birth time: without it, say so.
  const mangalUnsure = Boolean(options.groomTimeUnknown || options.brideTimeUnknown);

  const sevMap: Record<string, I18nText> = {
    None: L('None', 'नहीं', 'ନାହିଁ'),
    Mild: L('Mild (Cancelled)', 'सौम्य (परिहार)', 'ମୃଦୁ (ଭଙ୍ଗ)'),
    Moderate: L('Moderate', 'मध्यम', 'ମଧ୍ୟମ'),
    High: L('High', 'उच्च', 'ଉଚ୍ଚ'),
  };
  const gSev = sevMap[gMangal.severity] || sevMap.None;
  const bSev = sevMap[bMangal.severity] || sevMap.None;

  doshaChecks.push({
    key: 'mangal',
    label: L('Mangal (Kuja) Dosha', 'मांगलिक दोष', 'ମାଙ୍ଗଳିକ ଦୋଷ'),
    active: mangalUnsure ? false : mangalAnyRaw,
    cancelled: mangalUnsure ? false : mangalCancelled,
    unsure: mangalUnsure || undefined,
    note: mangalUnsure
      ? L(
          'Not sure: the birth time is not known, and Manglik needs the Lagna and houses. Check it once the time is known.',
          'पक्का नहीं: जन्म का समय पता नहीं, और मांगलिक के लिए लग्न व भाव चाहिए। समय पता चलने पर देखें।',
          'ନିଶ୍ଚିତ ନୁହେଁ: ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ, ଓ ମାଙ୍ଗଳିକ ପାଇଁ ଲଗ୍ନ ଓ ଭାବ ଦରକାର। ସମୟ ଜଣାପଡ଼ିଲେ ଦେଖନ୍ତୁ।'
        )
      : !mangalAnyRaw
      ? L('Neither is Manglik — no Mangal dosha.', 'दोनों मांगलिक नहीं हैं — मंगल दोष नहीं।', 'ଦୁହେଁ ମାଙ୍ଗଳିକ ନୁହଁନ୍ତି — ମଙ୍ଗଳ ଦୋଷ ନାହିଁ।')
      : gEffMangal && bEffMangal
      ? L(
          `Both are Manglik: by tradition one balances the other. Groom: ${gSev.en}, Bride: ${bSev.en}.`,
          `दोनों मांगलिक हैं: परंपरा में एक से दूसरे का दोष बराबर हो जाता है। वर: ${gSev.hi}, वधू: ${bSev.hi}।`,
          `ଦୁହେଁ ମାଙ୍ଗଳିକ: ପରମ୍ପରାରେ ଜଣକର ଦୋଷ ଅନ୍ୟ ଜଣକରେ ସମାନ ହୋଇଯାଏ। ବର: ${gSev.or}, ବଧୂ: ${bSev.or}।`
        )
      : !gEffMangal && !bEffMangal
      ? L(ownBhanga('en'), ownBhanga('hi'), ownBhanga('or'))
      : synastryMaleficCancel
      ? (() => {
          const other = gEffMangal ? bride : groom;
          return L(
            `${gEffMangal ? 'The groom is Manglik' : 'The bride is Manglik'}; in the chart of the other, ${balanceText(other, 'en')} (house from the Lagna): by tradition this balances it.`,
            `${gEffMangal ? 'वर मांगलिक हैं' : 'वधू मांगलिक हैं'}; दूसरे की कुंडली में ${balanceText(other, 'hi')} (लग्न से भाव): परंपरा में इससे दोष बराबर माना जाता है।`,
            `${gEffMangal ? 'ବର ମାଙ୍ଗଳିକ' : 'ବଧୂ ମାଙ୍ଗଳିକ'}; ଅନ୍ୟ ଜଣକର କୁଣ୍ଡଳୀରେ ${balanceText(other, 'or')} (ଲଗ୍ନରୁ ଭାବ): ପରମ୍ପରାରେ ଏଥିରେ ଦୋଷ ସମାନ ମାନାଯାଏ।`
          );
        })()
      : L(
          `Only one of the two is Manglik: the ${gEffMangal ? 'groom' : 'bride'} (${gEffMangal ? gSev.en : bSev.en}).`,
          `दोनों में से केवल एक मांगलिक: ${gEffMangal ? 'वर' : 'वधू'} (${gEffMangal ? gSev.hi : bSev.hi})।`,
          `ଦୁହିଁଙ୍କ ମଧ୍ୟରୁ କେବଳ ଜଣେ ମାଙ୍ଗଳିକ: ${gEffMangal ? 'ବର' : 'ବଧୂ'} (${gEffMangal ? gSev.or : bSev.or})।`
        ),
    remedy: !mangalUnsure && mangalAnyRaw && !mangalCancelled
      ? L('Kumbha Vivaha, Tuesday Hanuman Chalisa, Mangal Shanti Puja', 'कुम्भ विवाह, मंगलवार हनुमान चालीसा, मंगल शांति पूजा', 'କୁମ୍ଭ ବିବାହ, ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିଶା, ମଙ୍ଗଳ ଶାନ୍ତି ପୂଜା')
      : undefined,
  });
  doshaChecks.push({
    key: 'nadi',
    label: L('Nadi Dosha', 'नाड़ी दोष', 'ନାଡ଼ି ଦୋଷ'),
    active: gNadi === bNadi,
    cancelled: nadiCancelled,
    note: nadiCancelled && nadiCancelNote
      ? L(
          `Nadi Dosha ${nadiCancelNote.en} (${NADI_NAMES[gNadi].en}).`,
          `नाड़ी दोष ${nadiCancelNote.hi} (${NADI_NAMES[gNadi].hi})।`,
          `ନାଡ଼ି ଦୋଷ ${nadiCancelNote.or} (${NADI_NAMES[gNadi].or})।`
        )
      : kootas.find(k => k.key === 'nadi')!.headline,
    remedy: nadiPts === 0 ? L('Nadi Dosha Nivaran Puja & Mahamrityunjaya', 'नाड़ी दोष निवारण पूजा एवं महामृत्युंजय', 'ନାଡ଼ି ଦୋଷ ନିବାରଣ ପୂଜା ଓ ମହାମୃତ୍ୟୁଞ୍ଜୟ') : undefined,
  });
  doshaChecks.push({
    key: 'bhakoot',
    label: L('Bhakoot Dosha', 'भकूट दोष', 'ଭକୂଟ ଦୋଷ'),
    active: badBhakoot,
    cancelled: bhakootCancelled,
    note: bhakootCancelled && bhakootCancelReason
      ? L(
          `Rashi axis ${rel}/${rel === 1 ? 1 : 14 - rel} — ${bhakootCancelReason.en}.`,
          `राशि स्थिति ${rel}/${rel === 1 ? 1 : 14 - rel} — ${bhakootCancelReason.hi}।`,
          `ରାଶି ସ୍ଥିତି ${rel}/${rel === 1 ? 1 : 14 - rel} — ${bhakootCancelReason.or}।`
        )
      : kootas.find(k => k.key === 'bhakoot')!.headline,
    remedy: bhakootPts === 0 ? L('Vishnu Sahasranama & rice/jaggery donation', 'विष्णु सहस्रनाम एवं चावल/गुड़ दान', 'ବିଷ୍ଣୁ ସହସ୍ରନାମ ଓ ଚାଉଳ/ଗୁଡ଼ ଦାନ') : undefined,
  });
  doshaChecks.push({
    key: 'gana',
    label: L('Gana Dosha', 'गण दोष', 'ଗଣ ଦୋଷ'),
    active: ganaDoshaActive,
    cancelled: ganaCancelledByMaitri,
    note: ganaCancelledByMaitri
      ? L(
          `Gana contrast (${GANA_NAMES[gGana].en} vs ${GANA_NAMES[bGana].en}) — mitigated by Rashi lord friendship.`,
          `गण भिन्नता (${GANA_NAMES[gGana].hi} व ${GANA_NAMES[bGana].hi}) — ग्रह मैत्री से परिहार।`,
          `ଗଣ ଭିନ୍ନତା (${GANA_NAMES[gGana].or} ଓ ${GANA_NAMES[bGana].or}) — ଗ୍ରହ ମୈତ୍ରୀରୁ ପରିହାର।`
        )
      : kootas.find(k => k.key === 'gana')!.headline,
    remedy: ganaDoshaActive && !ganaCancelledByMaitri ? L('Gana Dosha Puja & Mahamrityunjaya', 'गण दोष पूजा एवं महामृत्युंजय', 'ଗଣ ଦୋଷ ପୂଜା ଓ ମହାମୃତ୍ୟୁଞ୍ଜୟ') : undefined,
  });
  doshaChecks.push({
    key: 'rajju',
    label: L('Rajju Dosha', 'रज्जु दोष', 'ରଜ୍ଜୁ ଦୋଷ'),
    active: rajjuClash,
    cancelled: false,
    note: rajjuOnlyNote,
    remedy: rajjuClash ? L('Rajju Shanti Puja before wedding', 'विवाह पूर्व रज्जु शांति पूजा', 'ବିବାହପୂର୍ବ ରଜ୍ଜୁ ଶାନ୍ତି ପୂଜା') : undefined,
  });
  doshaChecks.push({
    key: 'vedha',
    label: L('Vedha Dosha', 'वेध दोष', 'ବେଧ ଦୋଷ'),
    active: vedhaClash,
    cancelled: false,
    note: vedhaOnlyNote,
    remedy: vedhaClash ? L('Nakshatra Shanti Homa', 'नक्षत्र शांति होम', 'ନକ୍ଷତ୍ର ଶାନ୍ତି ହୋମ') : undefined,
  });
  doshaChecks.push({
    key: 'gotra',
    label: L('Gotra Match', 'गोत्र मिलान', 'ଗୋତ୍ର ମେଳ'),
    active: sameGotra,
    cancelled: false,
    // Nothing was compared: never "clear"
    unsure: !userProvided || isLoveGotraFree ? true : undefined,
    note: gotra.note,
    remedy: sameGotra ? L('Consult family Kulaguru for Gotra Shanti', 'गोत्र शांति हेतु कुलगुरु से परामर्श', 'ଗୋତ୍ର ଶାନ୍ତି ପାଇଁ କୁଳଗୁରୁଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ') : undefined,
  });

  // With the birth time not known a dosha can be there at one hour and not at another
  for (const d of doshaChecks) {
    if (!options.unsteadyDoshas?.includes(d.key)) continue;
    d.active = false;
    d.cancelled = false;
    d.unsure = true;
    d.remedy = undefined;
    d.note = L(
      'Not sure: at some hours of that day it is there, at others not. Look again once the birth time is known.',
      'पक्का नहीं: उस दिन के कुछ समय में यह दोष है, कुछ में नहीं। जन्म का समय पता चलने पर फिर देखें।',
      'ନିଶ୍ଚିତ ନୁହେଁ: ସେହି ଦିନର କିଛି ସମୟରେ ଏହି ଦୋଷ ଅଛି, କିଛି ସମୟରେ ନାହିଁ। ଜନ୍ମ ସମୟ ଜଣାପଡ଼ିଲେ ପୁଣି ଦେଖନ୍ତୁ।'
    );
  }
  const isUnsteady = (key: string) => Boolean(options.unsteadyDoshas?.includes(key));
  const manyMoons = (options.groomMoons?.length || 0) > 1 || (options.brideMoons?.length || 0) > 1;

  // ---- Good wedding days ----
  const upcomingVivahaDates = options.skipWeddingDays ? [] : weddingDayRows(
    { groomNak: gNak, groomSign: gSign, brideNak: bNak, brideSign: bSign, groomMoons: options.groomMoons, brideMoons: options.brideMoons },
    options.place ?? { lat: 28.6139, lon: 77.209 }
  );
  const muhurta = {
    seasonNote: L(
      'Not counted as wedding days: Kharmas (Sun in Dhanu or Meena), Chaturmas, an Adhika month, and days when Guru or Shukra is not visible.',
      'इन दिनों को विवाह के लिए नहीं गिना गया: खरमास (धनु या मीन का सूर्य), चातुर्मास, अधिक मास और गुरु या शुक्र अस्त के दिन।',
      'ବିବାହ ପାଇଁ ଏହି ଦିନ ଗଣାଯାଇନାହିଁ: ଖରମାସ (ଧନୁ ବା ମୀନ ସୂର୍ଯ୍ୟ), ଚାତୁର୍ମାସ୍ୟ, ଅଧିକ ମାସ ଏବଂ ଗୁରୁ ବା ଶୁକ୍ର ଅସ୍ତ ଦିନ।'
    ),
    classicalDates: upcomingVivahaDates.length > 0
      ? manyMoons
        ? L(
            'Birth time not known: only the good days of the app’s Calendar that suit every Moon of that birth day are shown. For the exact Lagna, ask your priest.',
            'जन्म का समय पता नहीं: ऐप के कैलेंडर के केवल वे शुभ दिन दिखाए हैं जो उस दिन के हर संभव चंद्र से मेल खाते हैं। सही लग्न अपने पंडित जी से पूछें।',
            'ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ: ଆପ୍‌ର କ୍ୟାଲେଣ୍ଡରର କେବଳ ସେହି ଶୁଭ ଦିନ ଦେଖାଯାଇଛି ଯାହା ସେହି ଦିନର ପ୍ରତ୍ୟେକ ସମ୍ଭାବ୍ୟ ଚନ୍ଦ୍ର ସହ ମେଳ ଖାଏ। ସଠିକ୍ ଲଗ୍ନ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।'
          )
        : L(
          'These are the good days of the app’s Calendar that also suit the Tara and Moon of both. For the exact Lagna, ask your priest.',
          'ये ऐप के कैलेंडर के वही शुभ दिन हैं जो दोनों के तारा और चंद्र से भी मेल खाते हैं। सही लग्न अपने पंडित जी से पूछें।',
          'ଏହା ଆପ୍‌ର କ୍ୟାଲେଣ୍ଡରର ସେହି ଶୁଭ ଦିନ, ଯାହା ଦୁହିଁଙ୍କ ତାରା ଓ ଚନ୍ଦ୍ର ସହ ମେଳ ଖାଏ। ସଠିକ୍ ଲଗ୍ନ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।'
        )
      : L(
          'No day of the coming year suits the Tara and Moon of both. Please ask your priest.',
          'आने वाले एक साल में ऐसा दिन नहीं मिला जो दोनों के तारा और चंद्र से मेल खाए। अपने पंडित जी से पूछें।',
          'ଆସନ୍ତା ଏକ ବର୍ଷରେ ଦୁହିଁଙ୍କ ତାରା ଓ ଚନ୍ଦ୍ର ସହ ମେଳ ଖାଉଥିବା ଦିନ ମିଳିଲା ନାହିଁ। ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।'
        ),
    upcomingVivahaDates,
    place: options.place?.name,
  };

  // ---- Aggregate remedies (real, from active uncancelled doshas) ----
  const remedies: AdvancedMilanResult['remedies'] = [];
  for (const d of doshaChecks) {
    if (d.active && !d.cancelled && d.remedy) remedies.push(d.remedy);
  }
  /** Manglik, Nadi, Bhakoot… cannot be told yet: never call that "no dosha". */
  const someUnsure = doshaChecks.some(d => d.unsure && d.key !== 'gotra');
  if (remedies.length === 0 && someUnsure) {
    remedies.push(L(
      'Some doshas are not sure, as the birth time is not known. Look again once it is known.',
      'जन्म का समय पता नहीं, इसलिए कुछ दोष पक्के नहीं हैं। समय पता चलने पर फिर देखें।',
      'ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ, ତେଣୁ କିଛି ଦୋଷ ନିଶ୍ଚିତ ନୁହେଁ। ସମୟ ଜଣାପଡ଼ିଲେ ପୁଣି ଦେଖନ୍ତୁ।'
    ));
  }
  if (remedies.length === 0) {
    remedies.push(L(
      'No dosha is left. Pick a good wedding day.',
      'कोई दोष बाकी नहीं। विवाह के लिए शुभ दिन चुनें।',
      'କୌଣସି ଦୋଷ ବାକି ନାହିଁ। ବିବାହ ପାଇଁ ଶୁଭ ଦିନ ବାଛନ୍ତୁ।'
    ));
  }

  const activeUncancelled = doshaChecks.filter(d => d.active && !d.cancelled).length;

  // ---- Traditional remedies, only for a dosha that is really there ----
  const PLANET_BEEJ: Record<PlanetName, I18nText> = {
    Surya: L('Om Hraam Hreem Hraum Sah Suryaya Namah', 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः', 'ଓଁ ହ୍ରାଂ ହ୍ରୀଂ ହ୍ରୌଂ ସଃ ସୂର୍ଯ୍ୟାୟ ନମଃ'),
    Chandra: L('Om Shraam Shreem Shraum Sah Chandramase Namah', 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः', 'ଓଁ ଶ୍ରାଂ ଶ୍ରୀଂ ଶ୍ରୌଂ ସଃ ଚନ୍ଦ୍ରମସେ ନମଃ'),
    Mangala: L('Om Kraam Kreem Kraum Sah Bhaumaya Namah', 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः', 'ଓଁ କ୍ରାଂ କ୍ରୀଂ କ୍ରୌଂ ସଃ ଭୌମାୟ ନମଃ'),
    Budha: L('Om Braam Breem Braum Sah Budhaya Namah', 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः', 'ଓଁ ବ୍ରାଂ ବ୍ରୀଂ ବ୍ରୌଂ ସଃ ବୁଧାୟ ନମଃ'),
    Guru: L('Om Graam Greem Graum Sah Gurave Namah', 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः', 'ଓଁ ଗ୍ରାଂ ଗ୍ରୀଂ ଗ୍ରୌଂ ସଃ ଗୁରବେ ନମଃ'),
    Shukra: L('Om Draam Dreem Draum Sah Shukraya Namah', 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः', 'ଓଁ ଦ୍ରାଂ ଦ୍ରୀଂ ଦ୍ରୌଂ ସଃ ଶୁକ୍ରାୟ ନମଃ'),
    Shani: L('Om Praam Preem Praum Sah Shanaischaraya Namah', 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः', 'ଓଁ ପ୍ରାଂ ପ୍ରୀଂ ପ୍ରୌଂ ସଃ ଶନୈଶ୍ଚରାୟ ନମଃ'),
    Rahu: L('Om Bhraam Bhreem Bhraum Sah Rahave Namah', 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः', 'ଓଁ ଭ୍ରାଂ ଭ୍ରୀଂ ଭ୍ରୌଂ ସଃ ରାହବେ ନମଃ'),
    Ketu: L('Om Sraam Sreem Sraum Sah Ketave Namah', 'ॐ स्रां स्रीं स्रौं सः केतवे नमः', 'ଓଁ ସ୍ରାଂ ସ୍ରୀଂ ସ୍ରୌଂ ସଃ କେତବେ ନମଃ'),
  };

  const upayaItems: ShastricUpayaItem[] = [];
  if (nadiPts === 0 && !isUnsteady('nadi')) {
    upayaItems.push({
      id: 'nadi_shanti',
      priority: 'essential',
      title: L('Nadi Dosha Nivaran & Maha Mrityunjaya Anushthana', 'नाड़ी दोष निवारण एवं महामृत्युंजय अनुष्ठान', 'ନାଡ଼ି ଦୋଷ ନିବାରଣ ଓ ମହାମୃତ୍ୟୁଞ୍ଜୟ ଅନୁଷ୍ଠାନ'),
      ritual: L(
        'Perform Swarna-Nadi Danam (gold snake/grain charity), Go-dana or Annadana to needy families, and recite Maha Mrityunjaya Mantra (11,000 japa) before Vivaha.',
        'विवाह पूर्व स्वर्ण-नाड़ी दान, अन्नदान/गोदान तथा ११,००० महामृत्युंजय मंत्र जप एवं शिव-पार्वती पूजन संपन्न कराएं।',
        'ବିବାହ ପୂର୍ବରୁ ସ୍ୱର୍ଣ୍ଣ-ନାଡ଼ି ଦାନ, ଅନ୍ନଦାନ/ଗୋଦାନ ଏବଂ ୧୧,୦୦୦ ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ ଓ ଶିବ-ପାର୍ବତୀ ପୂଜନ କରାନ୍ତୁ।'
      ),
      timing: L('Before Wedding (Monday / Pradosh)', 'विवाह पूर्व (सोमवार / प्रदोष)', 'ବିବାହ ପୂର୍ବରୁ (ସୋମବାର / ପ୍ରଦୋଷ)'),
      shastraRef: L('Traditional remedy (paramparā), not from a named text', 'पारंपरिक उपाय (परंपरा), किसी ग्रंथ से नहीं', 'ପାରମ୍ପରିକ ଉପାୟ (ପରମ୍ପରା), କୌଣସି ଗ୍ରନ୍ଥରୁ ନୁହେଁ'),
      benefit: L(
        'Done for Nadi Dosha, as per tradition.',
        'नाड़ी दोष के लिए परंपरा से किया जाता है।',
        'ନାଡ଼ି ଦୋଷ ପାଇଁ ପରମ୍ପରାରୁ କରାଯାଏ।'
      ),
    });
  }
  if (!mangalUnsure && mangalAnyRaw && !mangalCancelled) {
    upayaItems.push({
      id: 'mangal_shanti',
      priority: 'essential',
      title: L('Kuja / Manglik Dosha Shanti Vidhi', 'कुज / मांगलिक दोष शांति विधि', 'କୁଜ / ମାଙ୍ଗଳିକ ଦୋଷ ଶାନ୍ତି ବିଧି'),
      ritual: L(
        'Perform Mangal Shanti Homa & Kumbha/Vishnu Vivaha (if High severity); recite Mangal Chandika Stotra & Hanuman Chalisa on Tuesdays and donate red lentils (Masoor).',
        'मंगल शांति होम एवं उच्च मांगलिक स्थिति में कुम्भ/विष्णु विवाह कराएं; मंगलवार को हनुमान चालीसा, मंगल चंडिका स्तोत्र व मसूर दान करें।',
        'ମଙ୍ଗଳ ଶାନ୍ତି ହୋମ ଓ ଉଚ୍ଚ ମାଙ୍ଗଳିକରେ କୁମ୍ଭ/ବିଷ୍ଣୁ ବିବାହ କରାନ୍ତୁ; ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିଶା, ମଙ୍ଗଳ ଚଣ୍ଡିକା ସ୍ତୋତ୍ର ଓ ମସୁର ଦାନ କରନ୍ତୁ।'
      ),
      timing: L('Before Wedding & Every Tuesday', 'विवाह पूर्व एवं प्रत्येक मंगलवार', 'ବିବାହ ପୂର୍ବରୁ ଓ ପ୍ରତି ମଙ୍ଗଳବାର'),
      shastraRef: L('Traditional remedy (paramparā), not from a named text', 'पारंपरिक उपाय (परंपरा), किसी ग्रंथ से नहीं', 'ପାରମ୍ପରିକ ଉପାୟ (ପରମ୍ପରା), କୌଣସି ଗ୍ରନ୍ଥରୁ ନୁହେଁ'),
      benefit: L(
        'Done for Manglik Dosha, as per tradition.',
        'मांगलिक दोष के लिए परंपरा से किया जाता है।',
        'ମାଙ୍ଗଳିକ ଦୋଷ ପାଇଁ ପରମ୍ପରାରୁ କରାଯାଏ।'
      ),
    });
  }
  if (bhakootPts === 0 && !isUnsteady('bhakoot')) {
    upayaItems.push({
      id: 'bhakoot_shanti',
      priority: 'essential',
      title: L(`Bhakoot (${rel}/${rel === 1 ? 1 : 14 - rel}) & Rashi-Lord Harmonization`, `भकूट (${rel}/${rel === 1 ? 1 : 14 - rel}) एवं राशि-स्वामी शांति`, `ଭକୂଟ (${rel}/${rel === 1 ? 1 : 14 - rel}) ଓ ରାଶି-ସ୍ୱାମୀ ଶାନ୍ତି`),
      ritual: L(
        `Chant Vishnu Sahasranama together and recite both Moon lords' Beej Mantras: ${PLANET_BEEJ[gLord].en} & ${PLANET_BEEJ[bLord].en}.`,
        `संयुक्त विष्णु सहस्रनाम पाठ तथा दोनों राशि स्वामियों के बीज मंत्र जपें: ${PLANET_BEEJ[gLord].hi} एवं ${PLANET_BEEJ[bLord].hi}।`,
        `ଯୌଥ ବିଷ୍ଣୁ ସହସ୍ରନାମ ପାଠ ସହ ଉଭୟ ରାଶି ସ୍ୱାମୀଙ୍କ ବୀଜ ମନ୍ତ୍ର ଜପନ୍ତୁ: ${PLANET_BEEJ[gLord].or} ଏବଂ ${PLANET_BEEJ[bLord].or}।`
      ),
      timing: L('Thursdays & Shukla Ekadashi', 'गुरुवार एवं शुक्ल एकादशी', 'ଗୁରୁବାର ଓ ଶୁକ୍ଳ ଏକାଦଶୀ'),
      shastraRef: L('Traditional remedy (paramparā), not from a named text', 'पारंपरिक उपाय (परंपरा), किसी ग्रंथ से नहीं', 'ପାରମ୍ପରିକ ଉପାୟ (ପରମ୍ପରା), କୌଣସି ଗ୍ରନ୍ଥରୁ ନୁହେଁ'),
      benefit: L(
        'Done for Bhakoot Dosha, as per tradition.',
        'भकूट दोष के लिए परंपरा से किया जाता है।',
        'ଭକୂଟ ଦୋଷ ପାଇଁ ପରମ୍ପରାରୁ କରାଯାଏ।'
      ),
    });
  }
  // Only what is really there is named in the title.
  const starDoshas = [
    ...(rajjuClash && !isUnsteady('rajju') ? [L('Rajju', 'रज्जु', 'ରଜ୍ଜୁ')] : []),
    ...(vedhaClash && !isUnsteady('vedha') ? [L('Vedha', 'वेध', 'ବେଧ')] : []),
    ...(taraPts < 3 && !manyMoons ? [L('Tara', 'तारा', 'ତାରା')] : []),
  ];
  if (starDoshas.length > 0) {
    const named = (k: 'en' | 'hi' | 'or') => starDoshas.map((d) => d[k]).join(', ');
    upayaItems.push({
      id: 'nakshatra_shanti',
      priority: rajjuClash ? 'essential' : 'recommended',
      title: L(`Birth-star Shanti Homa (${named('en')})`, `जन्म नक्षत्र शांति होम (${named('hi')})`, `ଜନ୍ମ ନକ୍ଷତ୍ର ଶାନ୍ତି ହୋମ (${named('or')})`),
      ritual: L(
        'Perform Nakshatra Shanti Homa for both birth stars, donate grains/sesame on birth-star day, and strictly select a Sampat/Sadhaka/Mitra Tara wedding date.',
        'दोनों जन्म नक्षत्रों का शांति होम कराएं, जन्म नक्षत्र दिन अन्न-तिल दान करें और केवल शुद्ध तारा मुहूर्त में विवाह करें।',
        'ଉଭୟ ଜନ୍ମ ନକ୍ଷତ୍ରର ଶାନ୍ତି ହୋମ କରାନ୍ତୁ, ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ ଅନ୍ନ-ତିଳ ଦାନ କରନ୍ତୁ ଓ କେବଳ ଶୁଦ୍ଧ ତାରା ମୁହୂର୍ତ୍ତରେ ବିବାହ କରନ୍ତୁ।'
      ),
      timing: L('Birth Nakshatra Day / Pre-Vivaha', 'जन्म नक्षत्र दिन / विवाह पूर्व', 'ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ / ବିବାହ ପୂର୍ବରୁ'),
      shastraRef: L('Traditional remedy (paramparā), not from a named text', 'पारंपरिक उपाय (परंपरा), किसी ग्रंथ से नहीं', 'ପାରମ୍ପରିକ ଉପାୟ (ପରମ୍ପରା), କୌଣସି ଗ୍ରନ୍ଥରୁ ନୁହେଁ'),
      benefit: L(
        `Done for ${named('en')} Dosha, as per tradition.`,
        `${named('hi')} दोष के लिए परंपरा से किया जाता है।`,
        `${named('or')} ଦୋଷ ପାଇଁ ପରମ୍ପରାରୁ କରାଯାଏ।`
      ),
    });
  }
  // Shastra check (Dec 19): Gana Shanti ('Shiva Purana'), Maitri Shanti ('Phaladeepika') and the
  // always-on Lakshmi-Narayana 'Kalatra' sadhana ('BPHS Vivaha Adhyaya') had no real source, so they were removed.

  // A remedy list is shown only when there is one; a dosha without a remedy here is never called "no dosha".
  const needsSpecialParihara = upayaItems.length > 0;
  const shastricUpayaPlan: ShastricUpayaPlan = {
    needsSpecialParihara,
    headline: needsSpecialParihara
      ? L(
          'Remedies for what is still left. They come from tradition, not from a named text.',
          'जो दोष अभी बाकी हैं, उनके लिए परंपरा से चले आ रहे उपाय। ये किसी ग्रंथ से नहीं, परंपरा से हैं।',
          'ଯେଉଁ ଦୋଷ ଏବେ ବି ବାକି ଅଛି, ତା ପାଇଁ ପରମ୍ପରାରୁ ଚାଲି ଆସୁଥିବା ଉପାୟ। ଏହା କୌଣସି ଗ୍ରନ୍ଥରୁ ନୁହେଁ, ପରମ୍ପରାରୁ।'
        )
      : activeUncancelled > 0
      ? L(
          'A dosha is still left (see the dosha check). Please ask your family priest what to do about it.',
          'एक दोष अभी बाकी है (दोष जाँच में देखें)। इसके लिए अपने कुल पुरोहित से पूछें।',
          'ଗୋଟିଏ ଦୋଷ ଏବେ ବି ବାକି ଅଛି (ଦୋଷ ଯାଞ୍ଚରେ ଦେଖନ୍ତୁ)। ଏଥିପାଇଁ ନିଜ କୁଳ ପୁରୋହିତଙ୍କୁ ପଚାରନ୍ତୁ।'
        )
      : someUnsure
      ? L(
          'Some doshas are not sure, as the birth time is not known. Look again once it is known.',
          'जन्म का समय पता नहीं, इसलिए कुछ दोष पक्के नहीं हैं। समय पता चलने पर फिर देखें।',
          'ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ, ତେଣୁ କିଛି ଦୋଷ ନିଶ୍ଚିତ ନୁହେଁ। ସମୟ ଜଣାପଡ଼ିଲେ ପୁଣି ଦେଖନ୍ତୁ।'
        )
      : L(
          'No major dosha is left, so no remedy is needed. Pick a good wedding day.',
          'कोई बड़ा दोष बाकी नहीं, इसलिए उपाय की ज़रूरत नहीं। विवाह के लिए शुभ दिन चुनें।',
          'କୌଣସି ବଡ଼ ଦୋଷ ବାକି ନାହିଁ, ତେଣୁ ଉପାୟ ଦରକାର ନାହିଁ। ବିବାହ ପାଇଁ ଶୁଭ ଦିନ ବାଛନ୍ତୁ।'
        ),
    items: upayaItems,
  };

  return {
    groomName: groom.nativeName,
    brideName: bride.nativeName,
    groomMoon: {
      nakshatra: groom.planets.Chandra.nakshatra,
      nakshatraIndex: groom.planets.Chandra.nakshatraIndex,
      sign: groom.planets.Chandra.sign,
      pada: groom.planets.Chandra.pada,
    },
    brideMoon: {
      nakshatra: bride.planets.Chandra.nakshatra,
      nakshatraIndex: bride.planets.Chandra.nakshatraIndex,
      sign: bride.planets.Chandra.sign,
      pada: bride.planets.Chandra.pada,
    },
    totalScore,
    plainScore: givenBack ? Math.round((totalScore - givenBack) * 10) / 10 : undefined,
    maxScore: 36,
    percentage,
    verdict,
    kootas,
    rajjuVedha,
    gotra,
    taraTiming,
    mahendra,
    streeDeergha,
    groomSummary: { ...buildPartnerSummary(groom), manglikUnsure: Boolean(options.groomTimeUnknown) || undefined },
    brideSummary: { ...buildPartnerSummary(bride), manglikUnsure: Boolean(options.brideTimeUnknown) || undefined },
    birthTimeUnknown: mangalUnsure ? { groom: Boolean(options.groomTimeUnknown), bride: Boolean(options.brideTimeUnknown) } : undefined,
    // Removed on the owner's word (19 Dec 2026), as they have no basis in the Muhurta texts: the D9 and
    // Kalatra percentages, the love-marriage "soulmate" score, the life-area and after-marriage
    // percentages, the Dasha "sync" and the composite index. The score is the 36-gun Ashtakoot only.
    doshaChecks,
    shastricUpayaPlan,
    remedies,
    muhurta,
  };
}
