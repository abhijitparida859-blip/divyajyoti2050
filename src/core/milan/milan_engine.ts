import { BirthChartData, PlanetName } from '../../types/jataka';
import {
  AdvancedMilanResult,
  ExtendedKootaDetail,
  LifeDomainScore,
  DoshaCheck,
  PartnerChartSummary,
  VivahaMuhurtaDate,
  NavamshaCompatibility,
  KalatraAnalysis,
  DampatyaForecast,
  DampatyaPillar,
  DampatyaPhase,
  ShastricUpayaItem,
  ShastricUpayaPlan,
  LoveCompatibilityCard,
  LoveMarriageAnalysis,
  MatchSeverity,
} from '../../types/milan';
import { transliterateName } from '../../localization/nameTransliteration';
import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import {
  addCivilDays,
  getCivilWeekday,
  getIstCivilDateParts,
  istInstantFromMinutes,
} from '../astronomy/istTime';
import { NAKSHATRA_NAMES, TITHI_NAMES } from '../panjika/panjika_engine';

export interface MilanOptions {
  groomGotra?: string;
  brideGotra?: string;
  loveInterCasteMode?: boolean;
  isOdishaRegion?: boolean;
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
  L('Nabhi (Navel)', 'नाभि (नाभि)', 'ନାଭି'),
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

const NAK_RISHI_NAMES: I18nText[] = [
  L('Kashyapa', 'कश्यप', 'କଶ୍ୟପ'),
  L('Bharadwaja', 'भारद्वाज', 'ଭରଦ୍ୱାଜ'),
  L('Atri', 'अत्रि', 'ଅତ୍ରି'),
  L('Vishwamitra', 'विश्वामित्र', 'ବିଶ୍ୱାମିତ୍ର'),
  L('Gautama', 'गौतम', 'ଗୌତମ'),
  L('Jamadagni', 'जमदग्नि', 'ଜମଦଗ୍ନି'),
  L('Vashistha', 'वसिष्ठ', 'ବଶିଷ୍ଠ'),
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

const FRIEND_STATUS_I18N: Record<'friend' | 'enemy' | 'neutral', I18nText> = {
  friend: L('Friendly', 'मित्र', 'ମିତ୍ର'),
  neutral: L('Neutral', 'सम', 'ସମ'),
  enemy: L('Inimical', 'शत्रु', 'ଶତ୍ରୁ'),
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

const SIGN_NAMES_I18N: I18nText[] = [
  L('Mesha', 'मेष', 'ମେଷ'),
  L('Vrishabha', 'वृषभ', 'ବୃଷ'),
  L('Mithuna', 'मिथुन', 'ମିଥୁନ'),
  L('Karka', 'कर्क', 'କର୍କଟ'),
  L('Simha', 'सिंह', 'ସିଂହ'),
  L('Kanya', 'कन्या', 'କନ୍ୟା'),
  L('Tula', 'तुला', 'ତୁଳା'),
  L('Vrischika', 'वृश्चिक', 'ବିଛା'),
  L('Dhanu', 'धनु', 'ଧନୁ'),
  L('Makara', 'मकर', 'ମକର'),
  L('Kumbha', 'कुम्भ', 'କୁମ୍ଭ'),
  L('Meena', 'मीन', 'ମୀନ'),
];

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
const MONTH_I18N: I18nText[] = [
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

const VIVAHA_NAKSHATRA_INDICES = new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26]); // Rohini, Mrigashira, Magha, U.Phalguni, Hasta, Swati, Anuradha, Mula, U.Ashadha, U.Bhadrapada, Revati
const SHUKLA_VIVAHA_TITHIS = new Set([2, 3, 5, 7, 10, 11, 12, 13]);
const KRISHNA_VIVAHA_TITHIS = new Set([1, 2, 3, 5, 7, 10]);

const VIVAHA_MUHURTA_CACHE = new Map<string, VivahaMuhurtaDate[]>();

function formatEnOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

function angularSeparationDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeDegrees(a) - normalizeDegrees(b));
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Computes real upcoming auspicious Vivaha Muhurta dates from planetary ephemeris
 * filtered by Solar Masa (no Khara Masa, no Chaturmasya), Guru-Shukra Udaya (non-combust),
 * Tithi, Nakshatra, Vara, Chandra Bala & Partner Tara Bala.
 * Cached by (date, gNak, gSign, bNak, bSign) so repeated renders or name edits take <0.1ms.
 */
function computeUpcomingVivahaMuhurtas(
  gNak: number,
  gSign: number,
  bNak: number,
  bSign: number
): VivahaMuhurtaDate[] {
  const startParts = getIstCivilDateParts(new Date());
  const cacheKey = `${startParts.year}-${startParts.month}-${startParts.day}|${gNak}|${gSign}|${bNak}|${bSign}`;
  const cached = VIVAHA_MUHURTA_CACHE.get(cacheKey);
  if (cached) return cached;

  const candidates: VivahaMuhurtaDate[] = [];
  const nakSpan = 360 / 27;

  for (let offset = 1; offset <= 365; offset++) {
    const parts = addCivilDays(startParts, offset);
    const weekdayIdx = getCivilWeekday(parts);
    // Avoid Tuesday & Saturday for primary classical Vivaha
    if (weekdayIdx === 2 || weekdayIdx === 6) continue;

    // Evaluate at auspicious sunrise (06:00 IST)
    const instant = istInstantFromMinutes(parts, 6 * 60);
    const pos = calculatePlanetaryPositions(instant);

    // 1. Exclude Khara Masa (Sun in Dhanu [8] or Meena [11]) & Chaturmasya (Sun in Karka [3], Simha [4], Kanya [5])
    const sunLon = normalizeDegrees(pos.sun);
    const sunSignIdx = Math.floor(sunLon / 30);
    if (sunSignIdx === 8 || sunSignIdx === 11 || sunSignIdx === 3 || sunSignIdx === 4 || sunSignIdx === 5) continue;

    // 1b. Exclude Guru Asta (Jupiter combust < 11°) & Shukra Asta (Venus combust < 10°) — strict Surya Siddhanta Vivaha rule
    const jupSep = angularSeparationDeg(sunLon, pos.jupiter);
    const venSep = angularSeparationDeg(sunLon, pos.venus);
    if (jupSep < 11 || venSep < 10) continue;

    // 2. Moon Nakshatra & Rashi
    const moonLon = normalizeDegrees(pos.moon);
    const dayNakIdx = Math.floor(moonLon / nakSpan) % 27;
    if (!VIVAHA_NAKSHATRA_INDICES.has(dayNakIdx)) continue;
    const dayMoonSignIdx = Math.floor(moonLon / 30);

    // 3. Tithi check
    const elong = normalizeDegrees(moonLon - sunLon);
    const tithiNum = Math.floor(elong / 12) + 1; // 1..30
    const isShukla = tithiNum <= 15;
    const tithiInPaksha = ((tithiNum - 1) % 15) + 1;
    if (isShukla ? !SHUKLA_VIVAHA_TITHIS.has(tithiInPaksha) : !KRISHNA_VIVAHA_TITHIS.has(tithiInPaksha)) {
      continue;
    }

    // 4. Couple's Tara Bala (strictly avoid Vipat 2, Pratyari 4, Vadha 6 for BOTH)
    const taraG = ((dayNakIdx - gNak + 27) % 27) % 9;
    const taraB = ((dayNakIdx - bNak + 27) % 27) % 9;
    if (BAD_TARA_INDICES.has(taraG) || BAD_TARA_INDICES.has(taraB)) continue;

    // 5. Couple's Chandra Bala (strictly forbid Ashtama Chandra [8th] and 12th)
    const relG = ((dayMoonSignIdx - gSign + 12) % 12) + 1;
    const relB = ((dayMoonSignIdx - bSign + 12) % 12) + 1;
    if (relG === 8 || relB === 8 || relG === 12 || relB === 12) continue;

    // Score calculation
    let score = 72;
    if (isShukla) score += 10;
    if (weekdayIdx === 4 || weekdayIdx === 5 || weekdayIdx === 1 || weekdayIdx === 3) score += 6; // Guru, Shukra, Soma, Budha
    if ([3, 11, 12, 20, 25, 26].includes(dayNakIdx)) score += 6; // Rohini, Uttara trio, Hasta, Revati
    if ([1, 3, 5, 7, 8].includes(taraG)) score += 3;
    if ([1, 3, 5, 7, 8].includes(taraB)) score += 3;
    score = Math.min(100, score);

    const yyyy = String(parts.year);
    const mm = String(parts.month + 1).padStart(2, '0');
    const dd = String(parts.day).padStart(2, '0');
    const dateIso = `${yyyy}-${mm}-${dd}`;
    const mInfo = MONTH_I18N[parts.month];
    const tIdx = (tithiInPaksha - 1) % 15;
    const tNameEn = TITHI_NAMES[tIdx];
    const tNameHi = TITHI_NAMES_HI[tIdx];
    const tNameOr = TITHI_NAMES_OR[tIdx];
    const pakshaEn = isShukla ? 'Shukla' : 'Krishna';
    const pakshaHi = isShukla ? 'शुक्ल' : 'कृष्ण';
    const pakshaOr = isShukla ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ';

    candidates.push({
      dateIso,
      displayDate: L(
        `${parts.day} ${MONTH_SHORT_EN[parts.month]} ${yyyy}`,
        `${parts.day} ${mInfo.hi} ${yyyy}`,
        `${parts.day} ${mInfo.or} ${yyyy}`
      ),
      weekday: WEEKDAY_I18N[weekdayIdx],
      tithi: L(`${pakshaEn} ${tNameEn}`, `${pakshaHi} ${tNameHi}`, `${pakshaOr} ${tNameOr}`),
      nakshatra: NAKSHATRA_NAMES[dayNakIdx],
      groomTara: TARA_NAMES[taraG],
      brideTara: TARA_NAMES[taraB],
      auspiciousScore: score,
      purityTag: L('Guru-Shukra Udaya • Pure', 'गुरु-शुक्र उदय • शुद्ध', 'ଗୁରୁ-ଶୁକ୍ର ଉଦୟ • ଶୁଦ୍ଧ'),
    });
  }

  // Pick top 6 highest-scoring upcoming dates and sort chronologically
  const topSix = candidates
    .sort((a, b) => b.auspiciousScore - a.auspiciousScore || a.dateIso.localeCompare(b.dateIso))
    .slice(0, 6)
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  VIVAHA_MUHURTA_CACHE.set(cacheKey, topSix);
  return topSix;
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
      ? L('Ego & spiritual status harmonious', 'अहंकार एवं आध्यात्मिक सामंजस्य', 'ଅହଂ ଓ ଆଧ୍ୟାତ୍ମିକ ସାମଞ୍ଜସ୍ୟ')
      : L('Moderate ego balance needed', 'मध्यम अहंकार संतुलन आवश्यक', 'ମଧ୍ୟମ ଅହଂ ସନ୍ତୁଳନ ଆବଶ୍ୟକ'),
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
      ? L('Strong mutual attraction & devotion', 'प्रबल आकर्षण एवं पारस्परिक सम्मान', 'ପ୍ରବଳ ଆକର୍ଷଣ ଓ ସମ୍ମାନ')
      : vashyaPts >= 1
      ? L('Balanced mutual influence', 'संतुलित पारस्परिक प्रभाव', 'ସନ୍ତୁଳିତ ପାରସ୍ପରିକ ପ୍ରଭାବ')
      : L('Vashya friction — cultivate conscious empathy', 'वश्य वैषम्य — संवाद एवं संयम रखें', 'ବଶ୍ୟ ଭିନ୍ନତା — ଧୈର୍ଯ୍ୟ ଓ ସମ୍ମାନ ରଖନ୍ତୁ'),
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
      ? L('Destiny & health harmony', 'भाग्य एवं स्वास्थ्य सामंजस्य', 'ଭାଗ୍ୟ ଓ ସ୍ୱାସ୍ଥ୍ୟ ସାମଞ୍ଜସ୍ୟ')
      : L('Destiny Tara needs caution', 'भाग्य तारा सावधानी अपेक्षित', 'ଭାଗ୍ୟ ତାରା ସାବଧାନତା'),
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
      ? L('Identical Yoni — deep instinctive harmony', 'समान योनि — प्रगाढ़ सहज सामंजस्य', 'ସମାନ ଯୋନି — ଗଭୀର ସାମଞ୍ଜସ୍ୟ')
      : yoniPts >= 2
      ? L('Compatible Yoni temperament', 'सुसंगत योनि स्वभाव', 'ସୁସଙ୍ଗତ ଯୋନି ସ୍ୱଭାବ')
      : yoniPts === 1
      ? L('Mild Yoni reserve — patience helps', 'सामान्य योनि दूरी — धैर्य रखें', 'ସାଧାରଣ ଯୋନି ଦୂରତା — ଧୈର୍ଯ୍ୟ ରଖନ୍ତୁ')
      : L('Yoni Vaira (sworn enmity) — temperament care needed', 'योनि वैर — सहज संवेदनशीलता रखें', 'ଯୋନି ବୈର — ସ୍ୱାଭାବିକ ସାବଧାନତା'),
    detail: L(
      `Groom: ${YONI_NAMES[gY].en} • Bride: ${YONI_NAMES[bY].en}`,
      `वर: ${YONI_NAMES[gY].hi} • वधू: ${YONI_NAMES[bY].hi}`,
      `ବର: ${YONI_NAMES[gY].or} • ବଧୂ: ${YONI_NAMES[bY].or}`
    ),
    remedy: yoniPts === 0
      ? L('Worship Ishta-devata together & avoid ego clashes on intimacy', 'इष्टदेव पूजा एवं साझे जीवन में अहंकार से बचें', 'ଇଷ୍ଟଦେବ ପୂଜା ଓ ଅହଂକାର ପରିତ୍ୟାଗ କରନ୍ତୁ')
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
    headline: maitriPts >= 4
      ? L('Mental wavelength & mutual trust', 'मानसिक तरंग एवं पारस्परिक विश्वास', 'ମାନସିକ ତରଙ୍ଗ ଓ ପାରସ୍ପରିକ ବିଶ୍ୱାସ')
      : maitriPts >= 3
      ? L('Neutral — workable mental sync', 'तटस्थ — संतुलित मानसिक समन्वय', 'ତଟସ୍ଥ — ସନ୍ତୁଳିତ ମାନସିକ ସାମଞ୍ଜସ୍ୟ')
      : L('Sign lords mismatch — nurture open communication', 'राशि स्वामी भिन्न — खुला संवाद बढ़ाएं', 'ରାଶି ସ୍ୱାମୀ ଭିନ୍ନ — ଖୋଲା ସମ୍ପର୍କ ବଢ଼ାନ୍ତୁ'),
    detail: L(
      `Groom lord: ${gLordLbl.en} • Bride lord: ${bLordLbl.en} • ${maitri.relLabel.en}`,
      `वर स्वामी: ${gLordLbl.hi} • वधू स्वामी: ${bLordLbl.hi} • ${maitri.relLabel.hi}`,
      `ବର ସ୍ୱାମୀ: ${gLordLbl.or} • ବଧୂ ସ୍ୱାମୀ: ${bLordLbl.or} • ${maitri.relLabel.or}`
    ),
    remedy: maitriPts <= 1
      ? L('Chant both Rashi lords mantras; exchange white sweets on Fridays', 'दोनों राशि स्वामियों के मंत्र जपें; शुक्रवार को मिष्ठान्न भेंट', 'ଉଭୟ ରାଶି ସ୍ୱାମୀଙ୍କ ମନ୍ତ୍ର ଜପ; ଶୁକ୍ରବାର ଶୁଭ ଦାନ')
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
      ? L('Temperament & psychological compatibility', 'स्वभाव एवं मनोवैज्ञानिक सामंजस्य', 'ସ୍ୱଭାବ ଓ ମନୋବୈଜ୍ଞାନିକ ସାମଞ୍ଜସ୍ୟ')
      : L('Gana Dosha — temperament contrast', 'गण दोष — स्वभाव में भिन्नता', 'ଗଣ ଦୋଷ — ସ୍ୱଭାବ ଭିନ୍ନତା'),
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
      ? L('Domestic prosperity & emotional longevity', 'गृहस्थी समृद्धि एवं भावनात्मक दीर्घायु', 'ଗୃହସ୍ଥୀ ସମୃଦ୍ଧି ଓ ଭାବନାତ୍ମକ ଦୀର୍ଘାୟୁ')
      : L('Bhakoot Dosha — financial/emotional friction', 'भकूट दोष — आर्थिक/भावनात्मक घर्षण', 'ଭକୂଟ ଦୋଷ — ଆର୍ଥିକ/ଭାବନାତ୍ମକ ଘର୍ଷଣ'),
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
    } else if (gNak !== bNak && !sameSign && gLord !== bLord && maitriPts >= 5) {
      nadiPts = 8;
      nadiCancelled = true;
      nadiCancelNote = L('mitigated (mutual friendly Rashi lords per Piyushadhara)', 'निरसित (परस्पर मित्र राशि स्वामी • पीयूषधारा)', 'ବାତିଲ (ପାରସ୍ପରିକ ମିତ୍ର ରାଶି ସ୍ୱାମୀ • ପୀୟୂଷଧାରା)');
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
      ? L('Health, genetics & progeny harmony', 'स्वास्थ्य, आनुवंशिक एवं संतान सामंजस्य', 'ସ୍ୱାସ୍ଥ୍ୟ, ବଂଶଗତ ଓ ସନ୍ତାନ ସାମଞ୍ଜସ୍ୟ')
      : L('Nadi Dosha — progeny & health caution', 'नाड़ी दोष — संतान एवं स्वास्थ्य सावधानी', 'ନାଡ଼ି ଦୋଷ — ସନ୍ତାନ ଓ ସ୍ୱାସ୍ଥ୍ୟ ସାବଧାନତା'),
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
          `Same ${RAJJU_NAMES[gRajju].en} Rajju — classical caution for longevity; perform Rajju Shanti.`,
          `समान ${RAJJU_NAMES[gRajju].hi} रज्जु — दीर्घायु हेतु सावधानी; रज्जु शांति कराएं।`,
          `ସମାନ ${RAJJU_NAMES[gRajju].or} ରଜ୍ଜୁ — ଦୀର୍ଘାୟୁ ସାବଧାନତା; ରଜ୍ଜୁ ଶାନ୍ତି ପୂଜା କରାନ୍ତୁ।`
        )
    : L(
        `Distinct Rajju (${RAJJU_NAMES[gRajju].en} vs ${RAJJU_NAMES[bRajju].en}) — completely auspicious.`,
        `भिन्न रज्जु (${RAJJU_NAMES[gRajju].hi} एवं ${RAJJU_NAMES[bRajju].hi}) — पूर्णतः शुभ।`,
        `ଭିନ୍ନ ରଜ୍ଜୁ (${RAJJU_NAMES[gRajju].or} ଓ ${RAJJU_NAMES[bRajju].or}) — ସମ୍ପୂର୍ଣ୍ଣ ଶୁଭ।`
      );

  const vedhaOnlyNote: I18nText = vedhaClash
    ? L(
        'Saptashalaka Star Vedha pair present — mitigable via Nakshatra Shanti Homa.',
        'सप्तशलाका नक्षत्र वेध युग्म स्थित — नक्षत्र शांति होम से निवारण।',
        'ସପ୍ତଶଳାକା ନକ୍ଷତ୍ର ଭେଧ ଯୁଗ୍ମ ଅଛି — ନକ୍ଷତ୍ର ଶାନ୍ତି ହୋମରେ ପ୍ରଶମିତ ହୁଏ।'
      )
    : L(
        'Zero Saptashalaka Star Vedha — unobstructed star harmony.',
        'सप्तशलाका नक्षत्र वेध मुक्त — निर्बाध शुभ तालमेल।',
        'ସପ୍ତଶଳାକା ନକ୍ଷତ୍ର ଭେଧ ମୁକ୍ତ — ନିର୍ବାଧ ଶୁଭ ସାମଞ୍ଜସ୍ୟ।'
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
        : 'Distinct Rajju & zero Star Vedha — auspicious.',
      rajjuClash && vedhaClash
        ? `${rajjuOnlyNote.hi} साथ ही: ${vedhaOnlyNote.hi}`
        : rajjuClash
        ? rajjuOnlyNote.hi
        : vedhaClash
        ? vedhaOnlyNote.hi
        : 'भिन्न रज्जु एवं वेध मुक्त — उत्तम स्थिति।',
      rajjuClash && vedhaClash
        ? `${rajjuOnlyNote.or} ପୁଣି: ${vedhaOnlyNote.or}`
        : rajjuClash
        ? rajjuOnlyNote.or
        : vedhaClash
        ? vedhaOnlyNote.or
        : 'ଭିନ୍ନ ରଜ୍ଜୁ ଓ ଭେଧ ମୁକ୍ତ — ଅତ୍ୟନ୍ତ ଶୁଭ।'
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
  const rishiG = NAK_RISHI_NAMES[gNak % 7];
  const rishiB = NAK_RISHI_NAMES[bNak % 7];
  const gCustomTr = isGSpec && !gOpt ? transliterateName(rawG) : null;
  const bCustomTr = isBSpec && !bOpt ? transliterateName(rawB) : null;

  const gotraGroomText = isLoveGotraFree
    ? `${rishiG.en} (Nakshatra-Rishi)`
    : isGSpec
    ? (gOpt?.label.en || gCustomTr?.en || rawG)
    : `${rishiG.en} (Nakshatra-Rishi)`;
  const gotraBrideText = isLoveGotraFree
    ? `${rishiB.en} (Nakshatra-Rishi)`
    : isBSpec
    ? (bOpt?.label.en || bCustomTr?.en || rawB)
    : `${rishiB.en} (Nakshatra-Rishi)`;
  const sameGotra = !isLoveGotraFree && userProvided ? norm(rawG) === norm(rawB) : false;

  const gotra = {
    gotraGroom: gotraGroomText,
    gotraBride: gotraBrideText,
    gotraGroomI18n: isGSpec
      ? (gOpt ? gOpt.label : L(gCustomTr?.en || rawG, gCustomTr?.hi || rawG, gCustomTr?.or || rawG))
      : L(`${rishiG.en} (Nakshatra-Rishi)`, `${rishiG.hi} (नक्षत्र-ऋषि)`, `${rishiG.or} (ନକ୍ଷତ୍ର-ଋଷି)`),
    gotraBrideI18n: isBSpec
      ? (bOpt ? bOpt.label : L(bCustomTr?.en || rawB, bCustomTr?.hi || rawB, bCustomTr?.or || rawB))
      : L(`${rishiB.en} (Nakshatra-Rishi)`, `${rishiB.hi} (नक्षत्र-ऋषि)`, `${rishiB.or} (ନକ୍ଷତ୍ର-ଋଷି)`),
    userProvided,
    sameGotra,
    note: isLoveGotraFree
      ? L(
          'Love / Inter-Caste Vivaha mode active — evaluated via Janma-Nakshatra Saptarishi harmony without lineage penalty.',
          'प्रेम / अंतरजातीय विवाह मोड सक्रिय — जन्म-नक्षत्र सप्तऋषि समन्वय से मूल्यांकन (गोत्र दोष दंड मुक्त)।',
          'ପ୍ରେମ / ଆନ୍ତର୍ଜାତୀୟ ବିବାହ ମୋଡ୍ ସକ୍ରିୟ — ଜନ୍ମ-ନକ୍ଷତ୍ର ସପ୍ତର୍ଷି ସମନ୍ୱୟରୁ ମୂଲ୍ୟାଙ୍କନ (ଗୋତ୍ର ଦୋଷ ମୁକ୍ତ).'
        )
      : userProvided
      ? sameGotra
        ? L('Same family Gotra / Upa-Gotra — check distinct Pravara/maternal lineage or perform Kanyadana Sankalpa Vidhi.', 'समान पारिवारिक गोत्र / उपगोत्र — भिन्न प्रवर जांच करें अथवा कुलगुरु से गोत्र-शांति संकल्प लें।', 'ସମାନ ପାରିବାରିକ ଗୋତ୍ର / ଉପଗୋତ୍ର — ଭିନ୍ନ ପ୍ରବର ଯାଞ୍ଚ କରନ୍ତୁ ବା କୁଳଗୁରୁଙ୍କଠାରୁ ଗୋତ୍ର-ଶାନ୍ତି ବିଧି ନିଅନ୍ତୁ.')
        : L('Different family Gotras / Upa-Gotras — completely clear for Vivaha.', 'भिन्न पारिवारिक गोत्र / उपगोत्र — विवाह हेतु सर्वोत्तम।', 'ଭିନ୍ନ ପାରିବାରିକ ଗୋତ୍ର / ଉପଗୋତ୍ର — ବିବାହ ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ଶୁଭ.')
      : L(
          'Family Gotras not entered — showing Nakshatra-Rishi classes (optional: select family Gotra above).',
          'पारिवारिक गोत्र प्रविष्ट नहीं — नक्षत्र-ऋषि वर्ग प्रदर्शित (ऐच्छिक: ऊपर से गोत्र चुनें)।',
          'ପାରିବାରିକ ଗୋତ୍ର ଦିଆଯାଇନାହିଁ — ନକ୍ଷତ୍ର-ଋଷି ବର୍ଗ ପ୍ରଦର୍ଶିତ (ଇଚ୍ଛାଧୀନ: ଉପରୁ ଗୋତ୍ର ବାଛନ୍ତୁ).'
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
      ? L(`Groom is ${distOrdEn} from Bride — Mahendra present (growth & progeny).`, `वधू से वर का नक्षत्र ${distFromBrideInclusive}वाँ है — महेन्द्र योग शुभ।`, `ବଧୂଠାରୁ ବର ନକ୍ଷତ୍ର ${distFromBrideInclusive}ତମ — ମହେନ୍ଦ୍ର ଯୋଗ ଶୁଭ।`)
      : L(`Count is ${distOrdEn} (non-Mahendra; auxiliary factor only).`, `नक्षत्र गणना ${distFromBrideInclusive} है (गौण विचार)।`, `ନକ୍ଷତ୍ର ଗଣନା ${distFromBrideInclusive} (ସହାୟକ ବିଚାର)।`),
  };

  const streeAus = distFromBrideInclusive >= 9;
  const streeDeergha = {
    auspicious: streeAus,
    valueText: String(distFromBrideInclusive),
    note: streeAus
      ? L(`Distance ${distFromBrideInclusive} stars (>= 9) — Stree Deergha auspicious.`, `दूरी ${distFromBrideInclusive} नक्षत्र (>= 9) — स्त्री दीर्घ शुभ।`, `ଦୂରତା ${distFromBrideInclusive} ନକ୍ଷତ୍ର (>= ୯) — ସ୍ତ୍ରୀ ଦୀର୍ଘ ଶୁଭ।`)
      : L(`Distance ${distFromBrideInclusive} stars (< 9) — Stree Deergha absent.`, `दूरी ${distFromBrideInclusive} नक्षत्र (< 9) — स्त्री दीर्घ न्यून।`, `ଦୂରତା ${distFromBrideInclusive} ନକ୍ଷତ୍ର (< ୯) — ସ୍ତ୍ରୀ ଦୀର୍ଘ ନ୍ୟୁନ।`),
  };

  const taraTiming = {
    taraGroomFromBride: taraG.en,
    taraBrideFromGroom: taraB.en,
    taraGroomI18n: taraG,
    taraBrideI18n: taraB,
    note: L(
      'Ceremonies timed on Sampat, Sadhaka, or Mitra Tara amplify longevity and fortune.',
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
  const hasMaleficBalance = (chart: BirthChartData) =>
    kujaHouses.includes(chart.planets.Shani.house) ||
    kujaHouses.includes(chart.planets.Rahu.house) ||
    kujaHouses.includes(chart.planets.Ketu.house);

  const synastryMaleficCancel =
    (gEffMangal && !bEffMangal && hasMaleficBalance(bride)) ||
    (bEffMangal && !gEffMangal && hasMaleficBalance(groom));

  const mangalBalanced = gEffMangal === bEffMangal;
  const mangalAnyRaw = gRawMangal || bRawMangal;
  const mangalCancelled =
    mangalAnyRaw && (mangalBalanced || synastryMaleficCancel || (!gEffMangal && !bEffMangal));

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
    active: mangalAnyRaw,
    cancelled: mangalCancelled,
    note: !mangalAnyRaw
      ? L('Both non-Manglik — completely clear.', 'दोनों अमांगलिक — पूर्णतः शुभ।', 'ଉଭୟ ଅମାଙ୍ଗଳିକ — ସମ୍ପୂର୍ଣ୍ଣ ଶୁଭ।')
      : gEffMangal && bEffMangal
      ? L(
          `Both Manglik — Dosha cancels by mutual parity. Groom: ${gSev.en}, Bride: ${bSev.en}.`,
          `दोनों मांगलिक — समानता से दोष परिहार। वर: ${gSev.hi}, वधू: ${bSev.hi}।`,
          `ଉଭୟ ମାଙ୍ଗଳିକ — ସମାନତାରୁ ଦୋଷ ଖଣ୍ଡନ। ବର: ${gSev.or}, ବଧୂ: ${bSev.or}।`
        )
      : !gEffMangal && !bEffMangal
      ? L(
          `Kuja Dosha pacified by individual chart dignity/Guru aspect (Groom: ${gSev.en}, Bride: ${bSev.en}).`,
          `स्वराशि/उच्च मंगल अथवा गुरु दृष्टि से मांगलिक दोष परिहार (वर: ${gSev.hi}, वधू: ${bSev.hi})।`,
          `ସ୍ୱରାଶି/ଉଚ୍ଚ ମଙ୍ଗଳ ବା ଗୁରୁ ଦୃଷ୍ଟିରୁ ମାଙ୍ଗଳିକ ଦୋଷ ଭଙ୍ଗ (ବର: ${gSev.or}, ବଧୂ: ${bSev.or})।`
        )
      : synastryMaleficCancel
      ? L(
          `Mitigated by partner's Saturn/Rahu placement in Kuja houses (Groom: ${gSev.en}, Bride: ${bSev.en}).`,
          `सहभागी कुण्डली में शनि/राहु की समकक्ष स्थिति से मंगल दोष परिहार (वर: ${gSev.hi}, वधू: ${bSev.hi})।`,
          `ସହଭାଗୀ କୁଣ୍ଡଳୀରେ ଶନି/ରାହୁଙ୍କ ସମକକ୍ଷ ସ୍ଥିତିରୁ ମଙ୍ଗଳ ଦୋଷ ପ୍ରଶମିତ (ବର: ${gSev.or}, ବଧୂ: ${bSev.or})।`
        )
      : L(
          `Mismatch: Groom ${gEffMangal ? 'Manglik' : 'clear'} (${gSev.en}), Bride ${bEffMangal ? 'Manglik' : 'clear'} (${bSev.en}).`,
          `असंतुलन: वर ${gEffMangal ? 'मांगलिक' : 'मुक्त'} (${gSev.hi}), वधू ${bEffMangal ? 'मांगलिक' : 'मुक्त'} (${bSev.hi})।`,
          `ଅସମାନତା: ବର ${gEffMangal ? 'ମାଙ୍ଗଳିକ' : 'ମୁକ୍ତ'} (${gSev.or}), ବଧୂ ${bEffMangal ? 'ମାଙ୍ଗଳିକ' : 'ମୁକ୍ତ'} (${bSev.or})।`
        ),
    remedy: mangalAnyRaw && !mangalCancelled
      ? L('Kumbha Vivaha, Tuesday Hanuman Chalisa, Mangal Shanti Puja', 'कुम्भ विवाह, मंगलवार हनुमान चालीसा, मंगल शांति पूजा', 'କୁମ୍ଭ ବିବାହ, ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିସା, ମଙ୍ଗଳ ଶାନ୍ତି ପୂଜା')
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
    label: L('Vedha Dosha', 'वेध दोष', 'ଭେଧ ଦୋଷ'),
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
    note: gotra.note,
    remedy: sameGotra ? L('Consult family Kulaguru for Gotra Shanti', 'गोत्र शांति हेतु कुलगुरु से परामर्श', 'ଗୋତ୍ର ଶାନ୍ତି ପାଇଁ କୁଳଗୁରୁଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ') : undefined,
  });

  // ---- Navamsha (D9) Marital Chart Compatibility ----
  const gD9LagnaIdx = getNavamshaSignIdx(groom.ascendantDegree);
  const bD9LagnaIdx = getNavamshaSignIdx(bride.ascendantDegree);
  const gD9MoonIdx = getNavamshaSignIdx(groom.planets.Chandra.longitude);
  const bD9MoonIdx = getNavamshaSignIdx(bride.planets.Chandra.longitude);
  const d9LagnaMaitri = mutualMaitriPoints(SIGN_LORDS[gD9LagnaIdx], SIGN_LORDS[bD9LagnaIdx]);
  const d9MoonMaitri = mutualMaitriPoints(SIGN_LORDS[gD9MoonIdx], SIGN_LORDS[bD9MoonIdx]);
  const d9AxisRel = ((bD9LagnaIdx - gD9LagnaIdx + 12) % 12) + 1;
  const d9AxisBonus = [1, 5, 7, 9].includes(d9AxisRel) ? 18 : [3, 11].includes(d9AxisRel) ? 10 : 0;
  const d9Score = Math.min(
    100,
    Math.round(((d9LagnaMaitri.points / 5) * 45 + (d9MoonMaitri.points / 5) * 37 + d9AxisBonus))
  );
  const navamshaCompatibility: NavamshaCompatibility = {
    score: d9Score,
    lagnaRelation: L(
      `${SIGN_NAMES_I18N[gD9LagnaIdx].en} ↔ ${SIGN_NAMES_I18N[bD9LagnaIdx].en} (${d9LagnaMaitri.relLabel.en})`,
      `${SIGN_NAMES_I18N[gD9LagnaIdx].hi} ↔ ${SIGN_NAMES_I18N[bD9LagnaIdx].hi} (${d9LagnaMaitri.relLabel.hi})`,
      `${SIGN_NAMES_I18N[gD9LagnaIdx].or} ↔ ${SIGN_NAMES_I18N[bD9LagnaIdx].or} (${d9LagnaMaitri.relLabel.or})`
    ),
    moonRelation: L(
      `${SIGN_NAMES_I18N[gD9MoonIdx].en} ↔ ${SIGN_NAMES_I18N[bD9MoonIdx].en} (${d9MoonMaitri.relLabel.en})`,
      `${SIGN_NAMES_I18N[gD9MoonIdx].hi} ↔ ${SIGN_NAMES_I18N[bD9MoonIdx].hi} (${d9MoonMaitri.relLabel.hi})`,
      `${SIGN_NAMES_I18N[gD9MoonIdx].or} ↔ ${SIGN_NAMES_I18N[bD9MoonIdx].or} (${d9MoonMaitri.relLabel.or})`
    ),
    note: d9Score >= 70
      ? L('Strong D9 Navamsha alignment reinforces long-term marital bond & karma.', 'नवांश (D9) कुण्डली का उत्तम तालमेल दीर्घकालीन दाम्पत्य सुख बढ़ाता है।', 'ନବାଂଶ (D9) କୁଣ୍ଡଳୀର ଉତ୍ତମ ସାମଞ୍ଜସ୍ୟ ଦୀର୍ଘକାଳୀନ ଦାମ୍ପତ୍ୟ ସୁଖ ବଢ଼ାଏ.')
      : d9Score >= 45
      ? L('Balanced D9 Navamsha bond — mutual patience strengthens dharma.', 'संतुलित नवांश संबंध — पारस्परिक धैर्य से वैवाहिक धर्म मजबूत होता है।', 'ସନ୍ତୁଳିତ ନବାଂଶ ସମ୍ପର୍କ — ପାରସ୍ପରିକ ଧୈର୍ଯ୍ୟରୁ ଦାମ୍ପତ୍ୟ ଧର୍ମ ଦୃଢ଼ ହୁଏ.')
      : L('Contrasting D9 Navamsha lords — conscious harmony & Shukra-Guru puja recommended.', 'नवांश स्वामियों में भिन्नता — सचेत संवाद एवं गुरु-शुक्र आराधना शुभ है।', 'ନବାଂଶ ସ୍ୱାମୀରେ ଭିନ୍ନତା — ସଚେତନ ସମ୍ପର୍କ ଓ ଗୁରୁ-ଶୁକ୍ର ଆରାଧନା ଶୁଭ.'),
  };

  // ---- Real 7th House (Kalatra Bhava) & Shukra/Guru Marital Strength ----
  const g7SignIdx = (groom.ascendantSignIndex + 6) % 12;
  const b7SignIdx = (bride.ascendantSignIndex + 6) % 12;
  const g7Lord = SIGN_LORDS[g7SignIdx];
  const b7Lord = SIGN_LORDS[b7SignIdx];
  const g7LordPos = groom.planets[g7Lord];
  const b7LordPos = bride.planets[b7Lord];
  const gVenusPos = groom.planets.Shukra;
  const bJupiterPos = bride.planets.Guru;

  const dignityPoints = (dig?: string): number => {
    if (dig === 'Exalted' || dig === 'Moolatrikona') return 25;
    if (dig === 'Own') return 22;
    if (dig === 'Friendly') return 17;
    if (dig === 'Neutral') return 13;
    if (dig === 'Enemy') return 8;
    if (dig === 'Debilitated') return 4;
    return 13;
  };
  const houseBonus = (h: number): number =>
    [1, 4, 5, 7, 9, 10, 11].includes(h) ? 10 : [2, 3].includes(h) ? 6 : 2;

  const kalatraLordMaitri = mutualMaitriPoints(g7Lord, b7Lord);
  const gKalatraRaw = dignityPoints(g7LordPos.dignity) + houseBonus(g7LordPos.house) + dignityPoints(gVenusPos.dignity) * 0.6;
  const bKalatraRaw = dignityPoints(b7LordPos.dignity) + houseBonus(b7LordPos.house) + dignityPoints(bJupiterPos.dignity) * 0.6;
  const kalatraScore = Math.max(
    10,
    Math.min(100, Math.round((gKalatraRaw + bKalatraRaw) * 0.68 + (kalatraLordMaitri.points / 5) * 32))
  );

  const kalatraAnalysis: KalatraAnalysis = {
    score: kalatraScore,
    groom7thSign: SIGN_NAMES_CANON[g7SignIdx],
    groom7thLord: g7Lord,
    groom7thLordHouse: g7LordPos.house,
    groom7thLordDignity: g7LordPos.dignity || 'Neutral',
    groomVenusSign: gVenusPos.sign,
    groomVenusHouse: gVenusPos.house,
    groomVenusDignity: gVenusPos.dignity || 'Neutral',
    bride7thSign: SIGN_NAMES_CANON[b7SignIdx],
    bride7thLord: b7Lord,
    bride7thLordHouse: b7LordPos.house,
    bride7thLordDignity: b7LordPos.dignity || 'Neutral',
    brideJupiterSign: bJupiterPos.sign,
    brideJupiterHouse: bJupiterPos.house,
    brideJupiterDignity: bJupiterPos.dignity || 'Neutral',
    lordRelation: L(
      `${GRAHA_NAMES[g7Lord].en} ↔ ${GRAHA_NAMES[b7Lord].en} (${kalatraLordMaitri.relLabel.en})`,
      `${GRAHA_NAMES[g7Lord].hi} ↔ ${GRAHA_NAMES[b7Lord].hi} (${kalatraLordMaitri.relLabel.hi})`,
      `${GRAHA_NAMES[g7Lord].or} ↔ ${GRAHA_NAMES[b7Lord].or} (${kalatraLordMaitri.relLabel.or})`
    ),
    note: kalatraScore >= 72
      ? L(
          'Strong 7th-house (Kalatra) lords & Venus/Jupiter karakas bless marital longevity and devotion.',
          'सप्तमेश (कलत्र भाव) एवं शुक्र-गुरु कारक सुदृढ़ हैं — दीर्घकालीन दाम्पत्य सुख प्रबल।',
          'ସପ୍ତମେଶ (କଳତ୍ର ଭାବ) ଓ ଶୁକ୍ର-ଗୁରୁ କାରକ ସୁଦୃଢ଼ — ଦୀର୍ଘକାଳୀନ ଦାମ୍ପତ୍ୟ ସୁଖ ପ୍ରବଳ.'
        )
      : kalatraScore >= 50
      ? L(
          'Steady 7th-house marital foundation — mutual warmth and respect nurture enduring harmony.',
          'संतुलित सप्तम भाव एवं कलत्र कारक — पारस्परिक स्नेह व सम्मान से सुख बढ़ता है।',
          'ସନ୍ତୁଳିତ ସପ୍ତମ ଭାବ ଓ କଳତ୍ର କାରକ — ପାରସ୍ପରିକ ସ୍ନେହ ଓ ସମ୍ମାନରୁ ସୁଖ ବଢ଼େ.'
        )
      : L(
          'Sensitive 7th-house lords — strengthening Venus (Friday) and Jupiter (Thursday) brings calm.',
          'संवेदनशील सप्तमेश — शुक्रवार शुक्र व गुरुवार गुरु आराधना से दाम्पत्य शांति मिलती है।',
          'ସମ୍ବେଦନଶୀଳ ସପ୍ତମେଶ — ଶୁକ୍ରବାର ଶୁକ୍ର ଓ ଗୁରୁବାର ଗୁରୁ ଆରାଧନାରୁ ଦାମ୍ପତ୍ୟ ଶାନ୍ତି ମିଳେ.'
        ),
  };

  // ---- Real Synastry Aspects (True Sign-Distance Shukra-Mangala, Guru-Chandra Drishti, Lagna Lords) ----
  const signDistScore = (sA: number, sB: number): number => {
    const relAxis = ((sB - sA + 12) % 12) + 1;
    if (relAxis === 7) return 96; // Samasaptaka magnetic polarity
    if (relAxis === 5 || relAxis === 9) return 92; // Panchama-Navama Trikona
    if (relAxis === 1) return 86; // Conjunction resonance
    if (relAxis === 3 || relAxis === 11) return 80; // Friendly Upachaya
    if (relAxis === 4 || relAxis === 10) return 72; // Kendra stability
    if (relAxis === 2 || relAxis === 12) return 50; // Dwirdwadasha
    return 38; // 6/8 Shadashtaka
  };
  const smDisp1 = (mutualMaitriPoints(SIGN_LORDS[groom.planets.Shukra.signIndex], SIGN_LORDS[bride.planets.Mangala.signIndex]).points / 5) * 100;
  const smDisp2 = (mutualMaitriPoints(SIGN_LORDS[bride.planets.Shukra.signIndex], SIGN_LORDS[groom.planets.Mangala.signIndex]).points / 5) * 100;
  const smAxis1 = signDistScore(groom.planets.Shukra.signIndex, bride.planets.Mangala.signIndex);
  const smAxis2 = signDistScore(bride.planets.Shukra.signIndex, groom.planets.Mangala.signIndex);
  const venusMarsSynastry = Math.round(((smAxis1 + smAxis2) / 2) * 0.65 + ((smDisp1 + smDisp2) / 2) * 0.35);

  // Authentic Guru Synastry: checks Guru's benefic 1/5/7/9 aspect on partner's Moon, Lagna & 7th sign + natal Guru dignity (never inflates same-year births!)
  const guruAspectsSign = (guruSign: number, targetSign: number): boolean => {
    const d = ((targetSign - guruSign + 12) % 12) + 1;
    return d === 1 || d === 5 || d === 7 || d === 9;
  };
  const gGuruHits =
    (guruAspectsSign(groom.planets.Guru.signIndex, bSign) ? 18 : 0) +
    (guruAspectsSign(groom.planets.Guru.signIndex, bride.ascendantSignIndex) ? 12 : 0) +
    (guruAspectsSign(groom.planets.Guru.signIndex, b7SignIdx) ? 10 : 0);
  const bGuruHits =
    (guruAspectsSign(bride.planets.Guru.signIndex, gSign) ? 18 : 0) +
    (guruAspectsSign(bride.planets.Guru.signIndex, groom.ascendantSignIndex) ? 12 : 0) +
    (guruAspectsSign(bride.planets.Guru.signIndex, g7SignIdx) ? 10 : 0);
  const guruDignityBase = Math.round(((dignityPoints(groom.planets.Guru.dignity) + dignityPoints(bride.planets.Guru.dignity)) / 50) * 45);
  const guruSynastry = Math.max(25, Math.min(100, 28 + guruDignityBase + Math.round((gGuruHits + bGuruHits) * 0.65)));

  const lagnaSynastry = Math.round(
    signDistScore(groom.ascendantSignIndex, bride.ascendantSignIndex) * 0.45 +
    (mutualMaitriPoints(SIGN_LORDS[groom.ascendantSignIndex], SIGN_LORDS[bride.ascendantSignIndex]).points / 5) * 55
  );
  const blendDomain = (kootaBase: number, synastryVal: number) =>
    Math.max(0, Math.min(100, Math.round(kootaBase * 0.85 + synastryVal * 0.15)));

  // ---- Life-domain scores (real chart-derived + Koota synthesis, 0-100) ----
  const kScore = (key: string) => {
    const k = kootas.find(x => x.key === key);
    return k ? Math.round((k.points / k.maxPoints) * 100) : 50;
  };
  const lifeDomains: LifeDomainScore[] = [
    {
      key: 'love',
      label: L('Love & Attraction', 'प्रेम एवं आकर्षण', 'ପ୍ରେମ ଓ ଆକର୍ଷଣ'),
      score: blendDomain((kScore('vashya') + kScore('yoni')) / 2, venusMarsSynastry),
      note: L('Vashya + Yoni & Shukra-Mangala synastry', 'वश्य + योनि एवं शुक्र-मंगल संयोग से', 'ବଶ୍ୟ + ଯୋନି ଓ ଶୁକ୍ର-ମଙ୍ଗଳ ସଂଯୋଗରୁ'),
    },
    {
      key: 'marriage',
      label: L('Marriage & Bond', 'विवाह एवं बंधन', 'ବିବାହ ଓ ବନ୍ଧନ'),
      score: blendDomain((kScore('tara') + kScore('bhakoot') + kScore('grahaMaitri')) / 3, d9Score),
      note: L('Tara + Bhakoot + Maitri & D9 Navamsha', 'तारा + भकूट + मैत्री एवं D9 नवांश से', 'ତାରା + ଭକୂଟ + ମୈତ୍ରୀ ଓ D9 ନବାଂଶରୁ'),
    },
    {
      key: 'health',
      label: L('Health & Vitality', 'स्वास्थ्य एवं जीवनशक्ति', 'ସ୍ୱାସ୍ଥ୍ୟ ଓ ଜୀବନଶକ୍ତି'),
      score: blendDomain(kScore('nadi'), lagnaSynastry),
      note: L('Nadi constitution & Lagna vitality', 'नाड़ी कूट एवं लग्न बल से', 'ନାଡ଼ି କୂଟ ଓ ଲଗ୍ନ ବଳରୁ'),
    },
    {
      key: 'wealth',
      label: L('Wealth & Prosperity', 'धन एवं समृद्धि', 'ଧନ ଓ ସମୃଦ୍ଧି'),
      score: blendDomain((kScore('bhakoot') + kScore('grahaMaitri')) / 2, guruSynastry),
      note: L('Bhakoot + Maitri & Guru dhana yogas', 'भकूट + मैत्री एवं गुरु धन योग से', 'ଭକୂଟ + ମୈତ୍ରୀ ଓ ଗୁରୁ ଧନ ଯୋଗରୁ'),
    },
    {
      key: 'progeny',
      label: L('Progeny & Family', 'संतान एवं परिवार', 'ସନ୍ତାନ ଓ ପରିବାର'),
      score: blendDomain((kScore('nadi') + kScore('gana')) / 2, guruSynastry),
      note: L('Nadi + Gana & Putrakaraka Guru balance', 'नाड़ी + गण एवं पुत्रकारक गुरु से', 'ନାଡ଼ି + ଗଣ ଓ ପୁତ୍ରକାରକ ଗୁରୁରୁ'),
    },
    {
      key: 'family',
      label: L('Home Harmony', 'गृह सामंजस्य', 'ଗୃହ ସାମଞ୍ଜସ୍ୟ'),
      score: blendDomain(kScore('gana'), d9Score),
      note: L('Gana temperament & D9 Moon peace', 'गण स्वभाव एवं D9 चंद्र शांति से', 'ଗଣ ସ୍ୱଭାବ ଓ D9 ଚନ୍ଦ୍ର ଶାନ୍ତିରୁ'),
    },
    {
      key: 'career',
      label: L('Career & Growth', 'कर्म एवं प्रगति', 'କର୍ମ ଓ ଉନ୍ନତି'),
      score: blendDomain(kScore('grahaMaitri'), lagnaSynastry),
      note: L('Graha Maitri & mutual Lagna lords', 'ग्रह मैत्री एवं लग्न स्वामी समन्वय से', 'ଗ୍ରହ ମୈତ୍ରୀ ଓ ଲଗ୍ନ ସ୍ୱାମୀ ସମନ୍ୱୟରୁ'),
    },
    {
      key: 'spiritual',
      label: L('Spiritual Growth', 'आध्यात्मिक उन्नति', 'ଆଧ୍ୟାତ୍ମିକ ଉନ୍ନତି'),
      score: blendDomain(kScore('varna'), guruSynastry),
      note: L('Varna harmony & Guru dharma alignment', 'वर्ण कूट एवं गुरु धर्म योग से', 'ବର୍ଣ୍ଣ କୂଟ ଓ ଗୁରୁ ଧର୍ମ ଯୋଗରୁ'),
    },
  ];

  // ---- Dasha sync (current running dashas + real next transition planet) ----
  const gMd = groom.currentDasha.mahadasha as PlanetName;
  const bMd = bride.currentDasha.mahadasha as PlanetName;
  const dashaFriend = friendStatus(gMd, bMd);
  const nextTransitions: { who: 'groom' | 'bride'; date: string; to: string }[] = [];
  const gIdx = groom.dashas.findIndex(d => d.planet === gMd);
  const bIdx = bride.dashas.findIndex(d => d.planet === bMd);
  const gNextEnd = gIdx >= 0 ? groom.dashas[gIdx]?.endDate : '';
  const bNextEnd = bIdx >= 0 ? bride.dashas[bIdx]?.endDate : '';
  const gNextPlanet = gIdx >= 0 ? (groom.dashas[(gIdx + 1) % groom.dashas.length]?.planet || gMd) : gMd;
  const bNextPlanet = bIdx >= 0 ? (bride.dashas[(bIdx + 1) % bride.dashas.length]?.planet || bMd) : bMd;

  if (gNextEnd) nextTransitions.push({ who: 'groom', date: gNextEnd, to: gNextPlanet });
  if (bNextEnd) nextTransitions.push({ who: 'bride', date: bNextEnd, to: bNextPlanet });

  const gMdTxt = GRAHA_NAMES[gMd] || L(gMd, gMd, gMd);
  const bMdTxt = GRAHA_NAMES[bMd] || L(bMd, bMd, bMd);
  const dfTxt = FRIEND_STATUS_I18N[dashaFriend];

  const dashaSync = {
    groomDasha: gMd,
    brideDasha: bMd,
    friendship: dashaFriend === 'friend' ? 'auspicious' as const : dashaFriend === 'enemy' ? 'dosha' as const : 'mixed' as const,
    note: L(
      `Groom running ${gMdTxt.en} • Bride running ${bMdTxt.en} • lords: ${dfTxt.en}.`,
      `वर महादशा: ${gMdTxt.hi} • वधू महादशा: ${bMdTxt.hi} • संबंध: ${dfTxt.hi}।`,
      `ବର ମହାଦଶା: ${gMdTxt.or} • ବଧୂ ମହାଦଶା: ${bMdTxt.or} • ସମ୍ପର୍କ: ${dfTxt.or}।`
    ),
    nextTransitions,
  };

  // ---- Muhurta guidance (real proximity-filtered Dasha Sandhi + REAL Astronomical Vivaha Dates) ----
  const nowMs = Date.now();
  const nearTransitions = nextTransitions.filter(nt => {
    const tMs = Date.parse(nt.date);
    if (!Number.isFinite(tMs)) return false;
    const monthsDiff = Math.abs(tMs - nowMs) / (1000 * 60 * 60 * 24 * 30.4375);
    return monthsDiff <= 24;
  });

  const upcomingVivahaDates = computeUpcomingVivahaMuhurtas(gNak, gSign, bNak, bSign);
  const topDatesEn = upcomingVivahaDates.slice(0, 3).map(d => `${d.displayDate.en} (${d.nakshatra})`).join(', ');
  const topDatesHi = upcomingVivahaDates.slice(0, 3).map(d => `${d.displayDate.hi} (${d.tithi.hi})`).join(', ');
  const topDatesOr = upcomingVivahaDates.slice(0, 3).map(d => `${d.displayDate.or} (${d.tithi.or})`).join(', ');

  const muhurta = {
    seasonNote: L(
      'Classical Vivaha months exclude Khara Masa (Sun in Dhanu/Meena), Chaturmasya, and Guru/Shukra Asta (combustion).',
      'शास्त्रीय विवाह मास खरमास (धनु/मीन सूर्य), चातुर्मास एवं गुरु-शुक्र अस्त से मुक्त शुद्ध मुहूर्त पर आधारित हैं।',
      'ଶାସ୍ତ୍ରୀୟ ବିବାହ ମାସ ଖରମାସ (ଧନୁ/ମୀନ ସୂର୍ଯ୍ୟ), ଚାତୁର୍ମାସ୍ୟ ଓ ଗୁରୁ-ଶୁକ୍ର ଅସ୍ତରୁ ମୁକ୍ତ ଶୁଦ୍ଧ ମୁହୂର୍ତ୍ତ ଉପରେ ଆଧାରିତ।'
    ),
    dashaSandhiWarnings: nearTransitions.map(nt => {
      const toTxt = GRAHA_NAMES[nt.to as PlanetName] || L(nt.to, nt.to, nt.to);
      return L(
        `${nt.who === 'groom' ? 'Groom' : 'Bride'}'s current Dasha ends ${nt.date} (transition to ${toTxt.en}) — avoid wedding within 6 months of Dasha Sandhi.`,
        `${nt.who === 'groom' ? 'वर' : 'वधू'} की दशा समाप्ति ${nt.date} (${toTxt.hi} आरंभ) — संधि के 6 मास विवाह टालें।`,
        `${nt.who === 'groom' ? 'ବର' : 'ବଧୂ'}ଙ୍କ ଦଶା ସମାପ୍ତି ${nt.date} (${toTxt.or} ଆରମ୍ଭ) — ସନ୍ଧିର ୬ ମାସ ବିବାହ ଏଡ଼ାନ୍ତୁ।`
      );
    }),
    classicalDates: L(
      upcomingVivahaDates.length > 0
        ? `Guru-Shukra Udaya & Tara-Chandra Bala verified dates: ${topDatesEn}.`
        : 'Prefer Shukla Paksha, Monday/Wednesday/Thursday/Friday; avoid Ashtami/Chaturdashi & inauspicious Tara days.',
      upcomingVivahaDates.length > 0
        ? `गुरु-शुक्र उदय व तारा-चंद्र बल शुद्ध आगामी विवाह तिथियाँ: ${topDatesHi}।`
        : 'शुक्ल पक्ष, सोम/बुध/गुरु/शुक्र वार चुनें; अष्टमी, चतुर्दशी एवं अशुभ तारा त्यागें।',
      upcomingVivahaDates.length > 0
        ? `ଗୁରୁ-ଶୁକ୍ର ଉଦୟ ଓ ତାରା-ଚନ୍ଦ୍ର ବଳ ଶୁଦ୍ଧ ଆଗାମୀ ବିବାହ ତିଥି: ${topDatesOr}।`
        : 'ଶୁକ୍ଳ ପକ୍ଷ, ସୋମ/ବୁଧ/ଗୁରୁ/ଶୁକ୍ରବାର ବାଛନ୍ତୁ; ଅଷ୍ଟମୀ, ଚତୁର୍ଦ୍ଦଶୀ ଓ ଅଶୁଭ ତାରା ଏଡ଼ାନ୍ତୁ।'
    ),
    upcomingVivahaDates,
  };

  // ---- Aggregate remedies (real, from active uncancelled doshas) ----
  const remedies: AdvancedMilanResult['remedies'] = [];
  for (const d of doshaChecks) {
    if (d.active && !d.cancelled && d.remedy) remedies.push(d.remedy);
  }
  if (remedies.length === 0) {
    remedies.push(L(
      'No major Dosha — proceed with an auspicious Vivaha Muhurta and mutual respect.',
      'कोई प्रमुख दोष नहीं — शुभ विवाह मुहूर्त एवं पारस्परिक सम्मान से आगे बढ़ें।',
      'କୌଣସି ପ୍ରମୁଖ ଦୋଷ ନାହିଁ — ଶୁଭ ବିବାହ ମୁହୂର୍ତ୍ତ ଓ ପାରସ୍ପରିକ ସମ୍ମାନରେ ଆଗେଇଯାଆନ୍ତୁ।'
    ));
  }

  // ---- Composite compatibility index (36-Guna 60% + Life Domains 40% - active dosha penalty) ----
  const domainAvg = Math.round(lifeDomains.reduce((s, d) => s + d.score, 0) / lifeDomains.length);
  const activeUncancelled = doshaChecks.filter(d => d.active && !d.cancelled).length;
  const doshaPenalty = activeUncancelled * 4;
  const compatibilityIndex = Math.max(0, Math.min(100, Math.round(percentage * 0.6 + domainAvg * 0.4 - doshaPenalty)));

  // ---- REAL POST-MARRIAGE DAMPATYA JIBANA FORECAST (100% chart-derived, zero fake data) ----
  const toRating = (s: number): MatchSeverity =>
    s >= 72 ? 'auspicious' : s >= 52 ? 'good' : s >= 35 ? 'mixed' : 'dosha';

  // 5th House & 2nd/11th House real lords from both birth charts
  const g5Lord = SIGN_LORDS[(groom.ascendantSignIndex + 4) % 12];
  const b5Lord = SIGN_LORDS[(bride.ascendantSignIndex + 4) % 12];
  const g2Lord = SIGN_LORDS[(groom.ascendantSignIndex + 1) % 12];
  const b2Lord = SIGN_LORDS[(bride.ascendantSignIndex + 1) % 12];
  const g11Lord = SIGN_LORDS[(groom.ascendantSignIndex + 10) % 12];
  const b11Lord = SIGN_LORDS[(bride.ascendantSignIndex + 10) % 12];

  const emotionalScore = Math.max(10, Math.min(100, Math.round(
    kScore('grahaMaitri') * 0.45 + kScore('gana') * 0.25 + d9Score * 0.30
  )));
  const romanceScore = Math.max(10, Math.min(100, Math.round(
    kScore('vashya') * 0.28 + kScore('yoni') * 0.32 + venusMarsSynastry * 0.22 + kalatraScore * 0.18
  )));
  const wealthLordStrength = Math.round(
    ((dignityPoints(groom.planets[g2Lord].dignity) + dignityPoints(bride.planets[b2Lord].dignity) +
      dignityPoints(groom.planets[g11Lord].dignity) + dignityPoints(bride.planets[b11Lord].dignity)) / 100) * 100
  );
  const prosperityScore = Math.max(10, Math.min(100, Math.round(
    kScore('bhakoot') * 0.42 + guruSynastry * 0.28 + wealthLordStrength * 0.30
  )));
  const fifthStrength = Math.round(
    ((dignityPoints(groom.planets[g5Lord].dignity) + dignityPoints(bride.planets[b5Lord].dignity) +
      dignityPoints(groom.planets.Guru.dignity) + dignityPoints(bride.planets.Guru.dignity)) / 100) * 100
  );
  const progenyScore = Math.max(10, Math.min(100, Math.round(
    kScore('nadi') * 0.45 + fifthStrength * 0.35 + (mahendraAus ? 20 : 8)
  )));
  const manglikHealthScore = (!mangalAnyRaw || mangalCancelled) ? 90 : 42;
  const longevityScore = Math.max(10, Math.min(100, Math.round(
    kScore('tara') * 0.28 + (rajjuClash ? 25 : 95) * 0.24 + manglikHealthScore * 0.24 + d9Score * 0.24
  )));

  const dampatyaPillars: DampatyaPillar[] = [
    {
      key: 'emotional',
      title: L('Emotional Understanding & Mind Sync', 'मानसिक सामंजस्य एवं संवाद', 'ମାନସିକ ସାମଞ୍ଜସ୍ୟ ଓ ବୁଝାମଣା'),
      score: emotionalScore,
      rating: toRating(emotionalScore),
      prediction: emotionalScore >= 70
        ? L(
            `Strong Moon-lord resonance (${gLordLbl.en} & ${bLordLbl.en}) and D9 balance foster deep trust, gentle dialogue, and shared life values after marriage.`,
            `राशि स्वामी (${gLordLbl.hi} व ${bLordLbl.hi}) एवं नवांश संतुलन से विवाह के बाद गहरा विश्वास, मधुर संवाद और आपसी समझ बनी रहेगी।`,
            `ରାଶି ସ୍ୱାମୀ (${gLordLbl.or} ଓ ${bLordLbl.or}) ଏବଂ ନବାଂଶ ବଳ ଯୋଗୁଁ ବିବାହ ପରେ ଗଭୀର ବିଶ୍ୱାସ, ମଧୁର ସମ୍ପର୍କ ଓ ଉତ୍ତମ ବୁଝାମଣା ରହିବ.`
          )
        : emotionalScore >= 48
        ? L(
            `Moderate mental polarity between ${gLordLbl.en} and ${bLordLbl.en} — mutual listening and patience turn contrasting viewpoints into complementary strengths.`,
            `${gLordLbl.hi} एवं ${bLordLbl.hi} में मध्यम संतुलन — धैर्य और खुले संवाद से विचार-भिन्नता शक्ति में बदलेगी।`,
            `${gLordLbl.or} ଓ ${bLordLbl.or} ମଧ୍ୟରେ ମଧ୍ୟମ ସାମଞ୍ଜସ୍ୟ — ଧୈର୍ଯ୍ୟ ଓ ଖୋଲା କଥାବାର୍ତ୍ତାରୁ ଦାମ୍ପତ୍ୟ ସମ୍ପର୍କ ଦୃଢ଼ ହେବ.`
          )
        : L(
            `Distinct emotional temperaments (${GANA_NAMES[gGana].en} vs ${GANA_NAMES[bGana].en}, ${gLordLbl.en} vs ${bLordLbl.en}) — avoid impulsive words and follow the Shastriya harmony protocol below.`,
            `स्वभाव व राशि स्वामियों में भिन्नता (${GANA_NAMES[gGana].hi} व ${GANA_NAMES[bGana].hi}) — क्रोध से बचें और नीचे दिए शास्त्रीय उपाय अपनाएं।`,
            `ସ୍ୱଭାବ ଓ ରାଶି ସ୍ୱାମୀରେ ଭିନ୍ନତା (${GANA_NAMES[gGana].or} ଓ ${GANA_NAMES[bGana].or}) — ରାଗ ପରିତ୍ୟାଗ କରନ୍ତୁ ଓ ନିମ୍ନ ଶାସ୍ତ୍ରୀୟ ଉପାୟ ପାଳନ କରନ୍ତୁ.`
          ),
      astroBasis: L(
        `Graha Maitri ${maitriPts}/5 • Gana ${ganaPts}/6 • D9 ${d9Score}%`,
        `ग्रह मैत्री ${maitriPts}/5 • गण ${ganaPts}/6 • D9 ${d9Score}%`,
        `ଗ୍ରହ ମୈତ୍ରୀ ${maitriPts}/5 • ଗଣ ${ganaPts}/6 • D9 ${d9Score}%`
      ),
    },
    {
      key: 'romance',
      title: L('Love, Warmth & Marital Attraction', 'प्रेम, आकर्षण एवं दाम्पत्य माधुर्य', 'ପ୍ରେମ, ଆକର୍ଷଣ ଓ ଦାମ୍ପତ୍ୟ ମାଧୁର୍ଯ୍ୟ'),
      score: romanceScore,
      rating: toRating(romanceScore),
      prediction: romanceScore >= 70
        ? L(
            `Harmonious Yoni (${YONI_NAMES[gY].en}–${YONI_NAMES[bY].en}) and strong Venus–Mars synastry sustain lasting romance, tenderness, and mutual devotion.`,
            `अनुकूल योनि (${YONI_NAMES[gY].hi}–${YONI_NAMES[bY].hi}) और शुक्र-मंगल तालमेल से विवाह के बाद प्रगाढ़ प्रेम व आकर्षण बना रहेगा।`,
            `ଅନୁକୂଳ ଯୋନି (${YONI_NAMES[gY].or}–${YONI_NAMES[bY].or}) ଓ ଶୁକ୍ର-ମଙ୍ଗଳ ସଂଯୋଗରୁ ବିବାହ ପରେ ଗଭୀର ପ୍ରେମ ଓ ଆକର୍ଷଣ ଅଟୁଟ ରହିବ.`
          )
        : romanceScore >= 48
        ? L(
            `Balanced affection (${YONI_NAMES[gY].en}–${YONI_NAMES[bY].en}) — Venus in H${gVenusPos.house} (Groom) & Jupiter in H${bJupiterPos.house} (Bride) grow steadily warmer with shared time.`,
            `संतुलित स्नेह (${YONI_NAMES[gY].hi}–${YONI_NAMES[bY].hi}) — वर के शुक्र (भाव ${gVenusPos.house}) व वधू के गुरु (भाव ${bJupiterPos.house}) से प्रेम धीरे-धीरे प्रगाढ़ होगा।`,
            `ସନ୍ତୁଳିତ ସ୍ନେହ (${YONI_NAMES[gY].or}–${YONI_NAMES[bY].or}) — ବରଙ୍କ ଶୁକ୍ର (ଭାବ ${gVenusPos.house}) ଓ ବଧୂଙ୍କ ଗୁରୁ (ଭାବ ${bJupiterPos.house}) ଯୋଗୁଁ ସମୟ ସହ ପ୍ରେମ ବଢ଼ିବ.`
          )
        : L(
            `Sensitive Venus/Yoni polarity — conscious romance, Friday Shukra worship, and gentle appreciation nurture marital sweetness.`,
            `संवेदनशील शुक्र/योनि स्थिति — शुक्रवार शुक्र आराधना और स्नेहपूर्ण संवाद से दाम्पत्य माधुर्य बढ़ेगा।`,
            `ସମ୍ବେଦନଶୀଳ ଶୁକ୍ର/ଯୋନି ସ୍ଥିତି — ଶୁକ୍ରବାର ଶୁକ୍ର ଆରାଧନା ଓ ସ୍ନେହପୂର୍ଣ୍ଣ ବ୍ୟବହାରରୁ ଦାମ୍ପତ୍ୟ ମଧୁର ହେବ.`
          ),
      astroBasis: L(
        `Vashya ${vashyaPts}/2 • Yoni ${yoniPts}/4 • 7th Kalatra ${kalatraScore}%`,
        `वश्य ${vashyaPts}/2 • योनि ${yoniPts}/4 • सप्तम कलत्र ${kalatraScore}%`,
        `ବଶ୍ୟ ${vashyaPts}/2 • ଯୋନି ${yoniPts}/4 • ୭ମ କଳତ୍ର ${kalatraScore}%`
      ),
    },
    {
      key: 'prosperity',
      title: L('Post-Marriage Wealth & Fortune (Bhagyodaya)', 'विवाह पश्चात् धन, समृद्धि एवं भाग्योदय', 'ବିବାହ ପରବର୍ତ୍ତୀ ଧନ, ସମୃଦ୍ଧି ଓ ଭାଗ୍ୟୋଦୟ'),
      score: prosperityScore,
      rating: toRating(prosperityScore),
      prediction: prosperityScore >= 70
        ? L(
            `Auspicious Bhakoot (${bhakootPts}/7, axis ${rel}/${rel === 1 ? 1 : 14 - rel}) and supportive 2nd/11th wealth lords indicate clear financial rise and asset building after marriage.`,
            `शुभ भकूट (${bhakootPts}/7) एवं धन-लाभेश बल से विवाह के बाद आर्थिक उन्नति, गृह-संपत्ति और समृद्धि में स्पष्ट वृद्धि होगी।`,
            `ଶୁଭ ଭକୂଟ (${bhakootPts}/7) ଓ ଧନ-ଲାଭେଶ ବଳ ଯୋଗୁଁ ବିବାହ ପରେ ଆର୍ଥିକ ଉନ୍ନତି, ଗୃହ-ସମ୍ପତ୍ତି ଓ ଭାଗ୍ୟୋଦୟ ସୁନିଶ୍ଚିତ.`
          )
        : prosperityScore >= 48
        ? L(
            `Steady financial progress — joint budgeting and disciplined savings turn gradual income growth into long-term household stability.`,
            `स्थिर आर्थिक प्रगति — संयुक्त वित्तीय योजना और धैर्यपूर्ण निवेश से परिवार में स्थायी समृद्धि आएगी।`,
            `ସ୍ଥିର ଆର୍ଥିକ ଉନ୍ନତି — ଯୌଥ ସଞ୍ଚୟ ଓ ସୁଶୃଙ୍ଖଳିତ ପରିଚାଳନାରୁ ପରିବାରରେ ସ୍ଥାୟୀ ସମୃଦ୍ଧି ଆସିବ.`
          )
        : L(
            `Bhakoot financial caution (${rel}/${rel === 1 ? 1 : 14 - rel} axis) — avoid speculative debt together; joint Vishnu Sahasranama & Guru-Thursday charity stabilize prosperity.`,
            `भकूट आर्थिक सावधानी — अनावश्यक ऋण से बचें; संयुक्त विष्णु सहस्रनाम पाठ व गुरुवार दान से धन स्थिर होगा।`,
            `ଭକୂଟ ଆର୍ଥିକ ସାବଧାନତା — ଅଯଥା ଋଣ ଏଡ଼ାନ୍ତୁ; ଯୌଥ ବିଷ୍ଣୁ ସହସ୍ରନାମ ପାଠ ଓ ଗୁରୁବାର ଦାନରୁ ଧନ ସ୍ଥିର ହେବ.`
          ),
      astroBasis: L(
        `Bhakoot ${bhakootPts}/7 • Guru Synastry ${guruSynastry}% • 2nd/11th Lords ${wealthLordStrength}%`,
        `भकूट ${bhakootPts}/7 • गुरु बल ${guruSynastry}% • धन/लाभेश ${wealthLordStrength}%`,
        `ଭକୂଟ ${bhakootPts}/7 • ଗୁରୁ ବଳ ${guruSynastry}% • ଧନ/ଲାଭେଶ ${wealthLordStrength}%`
      ),
    },
    {
      key: 'progeny',
      title: L('Progeny, Children & Family Expansion', 'संतान सुख एवं वंश वृद्धि', 'ସନ୍ତାନ ସୁଖ ଓ ପରିବାର ବୃଦ୍ଧି'),
      score: progenyScore,
      rating: toRating(progenyScore),
      prediction: progenyScore >= 70
        ? L(
            `Clear Nadi (${nadiPts}/8) and auspicious 5th-house lords (${GRAHA_NAMES[g5Lord].en} & ${GRAHA_NAMES[b5Lord].en}) strongly favor healthy, bright children and family joy.`,
            `शुद्ध नाड़ी (${nadiPts}/8) तथा पंचमेश (${GRAHA_NAMES[g5Lord].hi} व ${GRAHA_NAMES[b5Lord].hi}) बल से स्वस्थ, तेजस्वी संतान व पारिवारिक आनंद के योग हैं।`,
            `ଶୁଦ୍ଧ ନାଡ଼ି (${nadiPts}/8) ଓ ପଞ୍ଚମେଶ (${GRAHA_NAMES[g5Lord].or} ଓ ${GRAHA_NAMES[b5Lord].or}) ବଳରୁ ସୁସ୍ଥ, ମେଧାବୀ ସନ୍ତାନ ଓ ପରିବାର ସୁଖ ପ୍ରବଳ.`
          )
        : progenyScore >= 48
        ? L(
            `Moderate progeny indicators — balanced health habits, Santana Gopala prayer, and timely medical care ensure joyful parenthood.`,
            `मध्यम संतान योग — संतुलित स्वास्थ्य, संतान गोपाल स्तोत्र पाठ और उचित देखभाल से संतान सुख प्राप्त होगा।`,
            `ମଧ୍ୟମ ସନ୍ତାନ ଯୋଗ — ସୁସ୍ଥ ଜୀବନଶୈଳୀ ଓ ସନ୍ତାନ ଗୋପାଳ ସ୍ତୋତ୍ର ପାଠରୁ ଶୁଭ ସନ୍ତାନ ସୁଖ ମିଳିବ.`
          )
        : L(
            `Same Nadi (${NADI_NAMES[gNadi].en}) requires classical Nadi Nivaran Puja & modern pre-marital medical screening before marriage for safe, healthy progeny.`,
            `समान नाड़ी (${NADI_NAMES[gNadi].hi}) हेतु विवाह पूर्व नाड़ी दोष निवारण पूजा एवं चिकित्सकीय जांच अवश्य कराएं।`,
            `ସମାନ ନାଡ଼ି (${NADI_NAMES[gNadi].or}) ପାଇଁ ବିବାହ ପୂର୍ବରୁ ନାଡ଼ି ଦୋଷ ନିବାରଣ ପୂଜା ଓ ସ୍ୱାସ୍ଥ୍ୟ ପରୀକ୍ଷା ଅବଶ୍ୟ କରାନ୍ତୁ.`
          ),
      astroBasis: L(
        `Nadi ${nadiPts}/8 • 5th Lords & Guru ${fifthStrength}% • Mahendra ${mahendraAus ? 'Yes' : 'No'}`,
        `नाड़ी ${nadiPts}/8 • पंचमेश व गुरु ${fifthStrength}%`,
        `ନାଡ଼ି ${nadiPts}/8 • ପଞ୍ଚମେଶ ଓ ଗୁରୁ ${fifthStrength}%`
      ),
    },
    {
      key: 'longevity',
      title: L('Longevity, Health & Crisis Resilience', 'दीर्घायु, स्वास्थ्य एवं पारस्परिक सुरक्षा', 'ଦୀର୍ଘାୟୁ, ସ୍ୱାସ୍ଥ୍ୟ ଓ ପାରସ୍ପରିକ ସୁରକ୍ଷା'),
      score: longevityScore,
      rating: toRating(longevityScore),
      prediction: longevityScore >= 70
        ? L(
            `Distinct Rajju, balanced Kuja/Manglik parity, and strong D9 shield the couple through life changes with enduring companionship.`,
            `भिन्न रज्जु, संतुलित मांगलिक स्थिति और सुदृढ़ नवांश जीवन के हर मोड़ पर दीर्घकालीन साथ व सुरक्षा प्रदान करते हैं।`,
            `ଭିନ୍ନ ରଜ୍ଜୁ, ସନ୍ତୁଳିତ ମାଙ୍ଗଳିକ ସ୍ଥିତି ଓ ଦୃଢ଼ ନବାଂଶ ଜୀବନର ପ୍ରତ୍ୟେକ ସୋପାନରେ ଦୀର୍ଘକାଳୀନ ସାଥ ଓ ସୁରକ୍ଷା ଦେବ.`
          )
        : longevityScore >= 48
        ? L(
            `Workable resilience — prioritizing regular wellness routines, calm conflict resolution, and auspicious Vivaha timing ensures lasting stability.`,
            `संतुलित स्थायित्व — नियमित स्वास्थ्य देखभाल, शांत संवाद और शुद्ध विवाह मुहूर्त से जीवन सुरक्षित रहेगा।`,
            `ସନ୍ତୁଳିତ ସ୍ଥାୟିତ୍ୱ — ନିୟମିତ ସ୍ୱାସ୍ଥ୍ୟ ଯତ୍ନ, ଶାନ୍ତ ସମ୍ପର୍କ ଓ ଶୁଦ୍ଧ ବିବାହ ମୁହୂର୍ତ୍ତରୁ ଜୀବନ ନିରାପଦ ରହିବ.`
          )
        : L(
            `Manglik/Rajju/Tara sensitivity detected — performing the prescribed Shanti rituals before Vivaha specifically neutralizes health & longevity friction.`,
            `मंगल/रज्जु/तारा संवेदनशीलता — विवाह पूर्व शास्त्रीय शांति अनुष्ठान करने से अवरोध शांत होते हैं।`,
            `ମଙ୍ଗଳ/ରଜ୍ଜୁ/ତାରା ସମ୍ବେଦନଶୀଳତା — ବିବାହ ପୂର୍ବରୁ ଶାସ୍ତ୍ରୀୟ ଶାନ୍ତି ପୂଜା କଲେ ସମସ୍ତ ବିଘ୍ନ ପ୍ରଶମିତ ହୁଏ.`
          ),
      astroBasis: L(
        `Tara ${taraPts}/3 • Rajju ${rajjuClash ? 'Same' : 'Clear'} • Manglik ${(!mangalAnyRaw || mangalCancelled) ? 'Balanced' : 'Active'}`,
        `तारा ${taraPts}/3 • रज्जु ${rajjuClash ? 'समान' : 'शुभ'} • मंगल ${(!mangalAnyRaw || mangalCancelled) ? 'संतुलित' : 'सक्रिय'}`,
        `ତାରା ${taraPts}/3 • ରଜ୍ଜୁ ${rajjuClash ? 'ସମାନ' : 'ଶୁଭ'} • ମଙ୍ଗଳ ${(!mangalAnyRaw || mangalCancelled) ? 'ସନ୍ତୁଳିତ' : 'ସକ୍ରିୟ'}`
      ),
    },
  ];

  // Real Post-Marriage Vimshottari Mahadasha Timeline Phases (from BOTH real dasha tables!)
  const curYear = new Date().getFullYear();
  const findDashaAtYear = (dashas: BirthChartData['dashas'], targetYear: number): PlanetName => {
    for (const d of dashas) {
      const sy = Number(d.startDate.slice(0, 4));
      const ey = Number(d.endDate.slice(0, 4));
      if (targetYear >= sy && targetYear <= ey) return d.planet as PlanetName;
    }
    return (dashas[0]?.planet || 'Surya') as PlanetName;
  };
  const buildPhase = (
    pLabel: I18nText,
    yStart: number,
    yEnd: number
  ): DampatyaPhase => {
    const midY = Math.round((yStart + yEnd) / 2);
    const gp = findDashaAtYear(groom.dashas, midY);
    const bp = findDashaAtYear(bride.dashas, midY);
    const relP = mutualMaitriPoints(gp, bp);
    const harm: MatchSeverity = relP.points >= 4 ? 'auspicious' : relP.points >= 3 ? 'good' : relP.points >= 1 ? 'mixed' : 'dosha';
    const gpLbl = GRAHA_NAMES[gp];
    const bpLbl = GRAHA_NAMES[bp];
    return {
      periodLabel: pLabel,
      yearsRange: `${yStart}–${yEnd}`,
      groomPlanet: gp,
      bridePlanet: bp,
      harmony: harm,
      outlook: harm === 'auspicious' || harm === 'good'
        ? L(
            `Groom in ${gpLbl.en} & Bride in ${bpLbl.en} Mahadasha (${relP.relLabel.en}) — harmonious period for home growth, career milestones & family joy.`,
            `वर ${gpLbl.hi} व वधू ${bpLbl.hi} महादशा (${relP.relLabel.hi}) — गृहस्थी विस्तार, प्रगति व सुख-शांति का अनुकूल काल।`,
            `ବର ${gpLbl.or} ଓ ବଧୂ ${bpLbl.or} ମହାଦଶା (${relP.relLabel.or}) — ଗୃହସ୍ଥୀ ଉନ୍ନତି, କର୍ମ ସଫଳତା ଓ ପରିବାର ସୁଖର ଶୁଭ ସମୟ.`
          )
        : L(
            `Groom in ${gpLbl.en} & Bride in ${bpLbl.en} Mahadasha (${relP.relLabel.en}) — requires extra patience, joint spiritual practice, and calm financial decisions.`,
            `वर ${gpLbl.hi} व वधू ${bpLbl.hi} महादशा (${relP.relLabel.hi}) — इस अवधि में धैर्य, संयम और आपसी सहयोग विशेष लाभकारी रहेगा।`,
            `ବର ${gpLbl.or} ଓ ବଧୂ ${bpLbl.or} ମହାଦଶା (${relP.relLabel.or}) — ଏହି ସମୟରେ ଧୈର୍ଯ୍ୟ, ସଂଯମ ଓ ପାରସ୍ପରିକ ସହଯୋଗ ବିଶେଷ ଲାଭଦାୟକ ହେବ.`
          ),
    };
  };

  const timelinePhases: DampatyaPhase[] = [
    buildPhase(L('Early Married Years (Foundation)', 'प्रारंभिक दाम्पत्य काल (आधार)', 'ପ୍ରାରମ୍ଭିକ ଦାମ୍ପତ୍ୟ କାଳ (ଭିତ୍ତି)'), curYear, curYear + 3),
    buildPhase(L('Middle Expansion Phase (Growth)', 'मध्यम विस्तार काल (उन्नति)', 'ମଧ୍ୟମ ବିସ୍ତାର କାଳ (ଉନ୍ନତି)'), curYear + 4, curYear + 10),
    buildPhase(L('Long-Term Maturity Phase (Legacy)', 'दीर्घकालीन परिपक्व काल (स्थायित्व)', 'ଦୀର୍ଘକାଳୀନ ସ୍ଥାୟିତ୍ୱ କାଳ'), curYear + 11, curYear + 20),
  ];

  const dampatyaAvg = Math.round(dampatyaPillars.reduce((s, p) => s + p.score, 0) / dampatyaPillars.length);
  const overallTone = toRating(dampatyaAvg);
  const dampatyaForecast: DampatyaForecast = {
    overallTone,
    summary: dampatyaAvg >= 70
      ? L(
          `Post-marriage outlook is highly auspicious (${dampatyaAvg}%): strong planetary harmony supports affection, prosperity, and lifelong companionship.`,
          `विवाह के बाद दाम्पत्य जीवन अत्यंत शुभ (${dampatyaAvg}%) दिखता है — प्रेम, समृद्धि और आजीवन सहचर्य का प्रबल योग है।`,
          `ବିବାହ ପରବର୍ତ୍ତୀ ଦାମ୍ପତ୍ୟ ଜୀବନ ଅତ୍ୟନ୍ତ ଶୁଭ (${dampatyaAvg}%) — ପ୍ରେମ, ସମୃଦ୍ଧି ଓ ଆଜୀବନ ସାଥର ପ୍ରବଳ ଯୋଗ ରହିଛି.`
        )
      : dampatyaAvg >= 50
      ? L(
          `Post-marriage life shows balanced, steady growth (${dampatyaAvg}%): strengths in key houses compensate minor mismatches when paired with mutual respect and timely remedies.`,
          `विवाह पश्चात् दाम्पत्य जीवन संतुलित व प्रगतिशील (${dampatyaAvg}%) रहेगा — आपसी सम्मान एवं शास्त्रीय उपायों से सुख-समृद्धि निरंतर बढ़ेगी।`,
          `ବିବାହ ପରବର୍ତ୍ତୀ ଦାମ୍ପତ୍ୟ ଜୀବନ ସନ୍ତୁଳିତ ଓ ପ୍ରଗତିଶୀଳ (${dampatyaAvg}%) ରହିବ — ପାରସ୍ପରିକ ସମ୍ମାନ ଓ ଶାସ୍ତ୍ରୀୟ ଉପାୟରୁ ସୁଖ-ସମୃଦ୍ଧି ବଢ଼ିବ.`
        )
      : L(
          `Sensitive post-marriage planetary alignment (${dampatyaAvg}%): before proceeding, complete the Shastriya Dosha-Nivaran Vidhi below and consult an Acharya for personalized Muhurta & strengthening.`,
          `विवाह पश्चात् ग्रह स्थिति संवेदनशील (${dampatyaAvg}%) है — आगे बढ़ने से पूर्व नीचे दिए शास्त्रीय दोष-निवारण उपाय व शुद्ध मुहूर्त का पालन अनिवार्य रूप से करें।`,
          `ବିବାହ ପରବର୍ତ୍ତୀ ଗ୍ରହ ସ୍ଥିତି ସମ୍ବେଦନଶୀଳ (${dampatyaAvg}%) — ଆଗେଇବା ପୂର୍ବରୁ ନିମ୍ନ ଶାସ୍ତ୍ରୀୟ ଦୋଷ-ନିବାରଣ ବିଧି ଓ ଶୁଦ୍ଧ ମୁହୂର୍ତ୍ତ ପାଳନ କରିବା ଅତ୍ୟନ୍ତ ଜରୁରୀ.`
        ),
    pillars: dampatyaPillars,
    timelinePhases,
  };

  // ---- AUTHENTIC SHASTRIYA DOSHA-NIVARAN & HARMONY UPAYA PLAN (strictly chart-driven) ----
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
  if (nadiPts === 0) {
    upayaItems.push({
      id: 'nadi_shanti',
      priority: 'essential',
      title: L('Nadi Dosha Nivaran & Maha Mrityunjaya Anushthana', 'नाड़ी दोष निवारण एवं महामृत्युंजय अनुष्ठान', 'ନାଡ଼ି ଦୋଷ ନିବାରଣ ଓ ମହାମୃତ୍ୟୁଞ୍ଜୟ ଅନୁଷ୍ଠାନ'),
      ritual: L(
        'Perform Swarna-Nadi Danam (gold snake/grain charity), Go-dana or Annadana to needy families, and recite Maha Mrityunjaya Mantra (11,000 japa) before Vivaha.',
        'विवाह पूर्व स्वर्ण-नाड़ी दान, अन्नदान/गोदान तथा ११,००० महामृत्युंजय मंत्र जप एवं शिव-पार्वती पूजन संपन्न कराएं।',
        'ବିବାହ ପୂର୍ବରୁ ସ୍ୱର୍ଣ୍ଣ-ନାଡ଼ି ଦାନ, ଅନ୍ନଦାନ/ଗୋଦାନ ଏବଂ ୧୧,୦୦୦ ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ ଓ ଶିବ-ପାର୍ବତୀ ପୂଜନ କରାନ୍ତୁ.'
      ),
      timing: L('Before Wedding (Monday / Pradosh)', 'विवाह पूर्व (सोमवार / प्रदोष)', 'ବିବାହ ପୂର୍ବରୁ (ସୋମବାର / ପ୍ରଦୋଷ)'),
      shastraRef: L('Muhurta Chintamani • Vivaha Prakarana', 'मुहूर्त चिन्तामणि • विवाह प्रकरण', 'ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି • ବିବାହ ପ୍ରକରଣ'),
      benefit: L(
        'Pacifies same-Nadi biological & progeny imbalance and protects family vitality.',
        'समान नाड़ी से उत्पन्न स्वास्थ्य व संतान अवरोध शांत होकर कुल-वृद्धि होती है।',
        'ସମାନ ନାଡ଼ି ଜନିତ ସ୍ୱାସ୍ଥ୍ୟ ଓ ସନ୍ତାନ ବିଘ୍ନ ଶାନ୍ତ ହୋଇ ପରିବାରର ମଙ୍ଗଳ ହୁଏ.'
      ),
    });
  }
  if (mangalAnyRaw && !mangalCancelled) {
    upayaItems.push({
      id: 'mangal_shanti',
      priority: 'essential',
      title: L('Kuja / Manglik Dosha Shanti Vidhi', 'कुज / मांगलिक दोष शांति विधि', 'କୁଜ / ମାଙ୍ଗଳିକ ଦୋଷ ଶାନ୍ତି ବିଧି'),
      ritual: L(
        'Perform Mangal Shanti Homa & Kumbha/Vishnu Vivaha (if High severity); recite Mangal Chandika Stotra & Hanuman Chalisa on Tuesdays and donate red lentils (Masoor).',
        'मंगल शांति होम एवं उच्च मांगलिक स्थिति में कुम्भ/विष्णु विवाह कराएं; मंगलवार को हनुमान चालीसा, मंगल चंडिका स्तोत्र व मसूर दान करें।',
        'ମଙ୍ଗଳ ଶାନ୍ତି ହୋମ ଓ ଉଚ୍ଚ ମାଙ୍ଗଳିକରେ କୁମ୍ଭ/ବିଷ୍ଣୁ ବିବାହ କରାନ୍ତୁ; ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିସା, ମଙ୍ଗଳ ଚଣ୍ଡିକା ସ୍ତୋତ୍ର ଓ ମସୁର ଦାନ କରନ୍ତୁ.'
      ),
      timing: L('Before Wedding & Every Tuesday', 'विवाह पूर्व एवं प्रत्येक मंगलवार', 'ବିବାହ ପୂର୍ବରୁ ଓ ପ୍ରତି ମଙ୍ଗଳବାର'),
      shastraRef: L('Brihat Parashara Hora Shastra', 'बृहत् पाराशर होरा शास्त्र', 'ବୃହତ୍ ପରାଶର ହୋରା ଶାସ୍ତ୍ର'),
      benefit: L(
        'Harmonizes fiery Mars energy into courage, protection, and peaceful domestic life.',
        'मंगल की उग्र ऊर्जा शांत होकर दांपत्य में धैर्य, रक्षा और शांति आती है।',
        'ମଙ୍ଗଳଙ୍କ ଉଗ୍ର ପ୍ରଭାବ ଶାନ୍ତ ହୋଇ ଦାମ୍ପତ୍ୟରେ ଧୈର୍ଯ୍ୟ, ସୁରକ୍ଷା ଓ ଶାନ୍ତି ଆସେ.'
      ),
    });
  }
  if (bhakootPts === 0) {
    upayaItems.push({
      id: 'bhakoot_shanti',
      priority: 'essential',
      title: L(`Bhakoot (${rel}/${rel === 1 ? 1 : 14 - rel}) & Rashi-Lord Harmonization`, `भकूट (${rel}/${rel === 1 ? 1 : 14 - rel}) एवं राशि-स्वामी शांति`, `ଭକୂଟ (${rel}/${rel === 1 ? 1 : 14 - rel}) ଓ ରାଶି-ସ୍ୱାମୀ ଶାନ୍ତି`),
      ritual: L(
        `Chant Vishnu Sahasranama together and recite both Moon lords' Beej Mantras: ${PLANET_BEEJ[gLord].en} & ${PLANET_BEEJ[bLord].en}.`,
        `संयुक्त विष्णु सहस्रनाम पाठ तथा दोनों राशि स्वामियों के बीज मंत्र जपें: ${PLANET_BEEJ[gLord].hi} एवं ${PLANET_BEEJ[bLord].hi}।`,
        `ଯୌଥ ବିଷ୍ଣୁ ସହସ୍ରନାମ ପାଠ ସହ ଉଭୟ ରାଶି ସ୍ୱାମୀଙ୍କ ବୀଜ ମନ୍ତ୍ର ଜପନ୍ତୁ: ${PLANET_BEEJ[gLord].or} ଏବଂ ${PLANET_BEEJ[bLord].or}.`
      ),
      timing: L('Thursdays & Shukla Ekadashi', 'गुरुवार एवं शुक्ल एकादशी', 'ଗୁରୁବାର ଓ ଶୁକ୍ଳ ଏକାଦଶୀ'),
      shastraRef: L('Muhurta Chintamani • Bhakoot Parihara', 'मुहूर्त चिन्तामणि • भकूट परिहार', 'ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି • ଭକୂଟ ପରିହାର'),
      benefit: L(
        'Neutralizes emotional distance and stabilizes shared financial prosperity.',
        'भावनात्मक दूरी कम होती है और संयुक्त आर्थिक समृद्धि स्थिर रहती है।',
        'ଭାବନାତ୍ମକ ଦୂରତା ଦୂର ହୁଏ ଓ ଯୌଥ ଆର୍ଥିକ ସମୃଦ୍ଧି ସ୍ଥିର ରହେ.'
      ),
    });
  }
  if (ganaDoshaActive && !ganaCancelledByMaitri) {
    upayaItems.push({
      id: 'gana_shanti',
      priority: 'essential',
      title: L('Gana Dosha Shanti & Gauri-Shankara Rudrabhishekam', 'गण दोष शांति एवं गौरी-शंकर रुद्राभिषेक', 'ଗଣ ଦୋଷ ଶାନ୍ତି ଓ ଗୌରୀ-ଶଙ୍କର ରୁଦ୍ରାଭିଷେକ'),
      ritual: L(
        'Perform joint Shiva-Parvati Rudrabhishekam with raw milk & honey on Monday, offer white flowers, and practice mindful anger-free communication.',
        'सोमवार को कच्चे दूध व शहद से गौरी-शंकर रुद्राभिषेक करें, श्वेत पुष्प अर्पित करें और क्रोधमुक्त संवाद का संकल्प लें।',
        'ସୋମବାର କଞ୍ଚା କ୍ଷୀର ଓ ମହୁରେ ଗୌରୀ-ଶଙ୍କର ରୁଦ୍ରାଭିଷେକ କରନ୍ତୁ, ଶ୍ୱେତ ପୁଷ୍ପ ଅର୍ପଣ କରନ୍ତୁ ଓ ଶାନ୍ତ କଥାବାର୍ତ୍ତାର ସଂକଳ୍ପ ନିଅନ୍ତୁ.'
      ),
      timing: L('Before Wedding & Mondays', 'विवाह पूर्व एवं सोमवार', 'ବିବାହ ପୂର୍ବରୁ ଓ ସୋମବାର'),
      shastraRef: L('Shiva Purana • Vivaha Shanti Vidhi', 'शिव पुराण • विवाह शांति विधि', 'ଶିବ ପୁରାଣ • ବିବାହ ଶାନ୍ତି ବିଧି'),
      benefit: L(
        `Bridges contrasting temperaments (${GANA_NAMES[gGana].en} & ${GANA_NAMES[bGana].en}) into mutual empathy and peace.`,
        'विपरीत स्वभावों में सद्भाव और पारस्परिक करुणा विकसित होती है।',
        'ଭିନ୍ନ ସ୍ୱଭାବ ମଧ୍ୟରେ ସଦ୍ଭାବ, ଧୈର୍ଯ୍ୟ ଓ ପାରସ୍ପରିକ ସ୍ନେହ ବଢ଼େ.'
      ),
    });
  }
  if (maitriPts <= 1) {
    upayaItems.push({
      id: 'maitri_shanti',
      priority: 'recommended',
      title: L(`Graha Maitri Strengthening (${gLordLbl.en} ↔ ${bLordLbl.en})`, `ग्रह मैत्री सुदृढ़ीकरण (${gLordLbl.hi} ↔ ${bLordLbl.hi})`, `ଗ୍ରହ ମୈତ୍ରୀ ସୁଦୃଢ଼ୀକରଣ (${gLordLbl.or} ↔ ${bLordLbl.or})`),
      ritual: L(
        `Chant ${gLordLbl.en} Beej (${PLANET_BEEJ[gLord].en}) & ${bLordLbl.en} Beej (${PLANET_BEEJ[bLord].en}) 108 times weekly; offer yellow/white sweets at temple.`,
        `साप्ताहिक १०८ बार ${gLordLbl.hi} (${PLANET_BEEJ[gLord].hi}) एवं ${bLordLbl.hi} (${PLANET_BEEJ[bLord].hi}) मंत्र जप करें।`,
        `ସାପ୍ତାହିକ ୧୦୮ ଥର ${gLordLbl.or} (${PLANET_BEEJ[gLord].or}) ଓ ${bLordLbl.or} (${PLANET_BEEJ[bLord].or}) ମନ୍ତ୍ର ଜପ କରନ୍ତୁ.`
      ),
      timing: L('Weekly on Respective Planetary Days', 'साप्ताहिक ग्रह वार पर', 'ସାପ୍ତାହିକ ଗ୍ରହ ବାରରେ'),
      shastraRef: L('Phaladeepika • Graha Shanti', 'फलदीपिका • ग्रह शांति', 'ଫଳଦୀପିକା • ଗ୍ରହ ଶାନ୍ତି'),
      benefit: L(
        'Aligns mental wavelengths and strengthens lifelong intellectual friendship.',
        'मानसिक तरंगें संतुलित होकर आजीवन वैचारिक मित्रता बढ़ती है।',
        'ମାନସିକ ତରଙ୍ଗ ସନ୍ତୁଳିତ ହୋଇ ଆଜୀବନ ବୌଦ୍ଧିକ ବନ୍ଧୁତା ବଢ଼େ.'
      ),
    });
  }
  if (rajjuClash || vedhaClash || taraPts < 3) {
    upayaItems.push({
      id: 'nakshatra_shanti',
      priority: rajjuClash ? 'essential' : 'recommended',
      title: L('Janma-Nakshatra & Rajju/Vedha Shanti Homa', 'जन्म-नक्षत्र एवं रज्जु/वेध शांति होम', 'ଜନ୍ମ-ନକ୍ଷତ୍ର ଓ ରଜ୍ଜୁ/ଭେଧ ଶାନ୍ତି ହୋମ'),
      ritual: L(
        'Perform Nakshatra Shanti Homa for both birth stars, donate grains/sesame on birth-star day, and strictly select a Sampat/Sadhaka/Mitra Tara wedding date.',
        'दोनों जन्म नक्षत्रों का शांति होम कराएं, जन्म नक्षत्र दिन अन्न-तिल दान करें और केवल शुद्ध तारा मुहूर्त में विवाह करें।',
        'ଉଭୟ ଜନ୍ମ ନକ୍ଷତ୍ରର ଶାନ୍ତି ହୋମ କରାନ୍ତୁ, ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ ଅନ୍ନ-ତିଳ ଦାନ କରନ୍ତୁ ଓ କେବଳ ଶୁଦ୍ଧ ତାରା ମୁହୂର୍ତ୍ତରେ ବିବାହ କରନ୍ତୁ.'
      ),
      timing: L('Birth Nakshatra Day / Pre-Vivaha', 'जन्म नक्षत्र दिन / विवाह पूर्व', 'ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ / ବିବାହ ପୂର୍ବରୁ'),
      shastraRef: L('Kala Prakashika • Nakshatra Vidhi', 'काल प्रकाशिका • नक्षत्र विधि', 'କାଳ ପ୍ରକାଶିକା • ନକ୍ଷତ୍ର ବିଧି'),
      benefit: L(
        'Clears subtle star obstacles and blesses health and destiny harmony.',
        'सूक्ष्म नक्षत्र बाधाएं दूर होकर भाग्य और स्वास्थ्य रक्षा होती है।',
        'ସୂକ୍ଷ୍ମ ନକ୍ଷତ୍ର ବାଧା ଦୂର ହୋଇ ଭାଗ୍ୟ ଓ ସ୍ୱାସ୍ଥ୍ୟ ରକ୍ଷା ହୁଏ.'
      ),
    });
  }
  // Always include a real auspicious Lakshmi-Narayana / Kalatra Strengthening blessing tailored to 7th lords & region
  const isOdishaMatch =
    options.isOdishaRegion ??
    (/odisha|orissa|puri|bhubaneswar|cuttack|sambalpur|berhampur|rourkela|ଓଡ଼ିଶା|ପୁରୀ|ଭୁବନେଶ୍ୱର/i.test(
      `${groom.birthPlace} ${bride.birthPlace}`
    ));
  upayaItems.push({
    id: 'kalatra_blessing',
    priority: (totalScore < 18 || kalatraScore < 55) ? 'recommended' : 'blessing',
    title: L('Lakshmi-Narayana & 7th-House Marital Harmony Sadhana', 'लक्ष्मी-नारायण एवं सप्तमेश दाम्पत्य सौभाग्य साधना', 'ଲକ୍ଷ୍ମୀ-ନାରାୟଣ ଓ ସପ୍ତମେଶ ଦାମ୍ପତ୍ୟ ସୌଭାଗ୍ୟ ସାଧନା'),
    ritual: isOdishaMatch
      ? L(
          `Offer Tulsi & yellow flowers to Mahaprabhu Sri Jagannath / Lakshmi-Narayana on Thursdays and Fridays; honor ${GRAHA_NAMES[g7Lord].en} & ${GRAHA_NAMES[b7Lord].en} (your 7th lords) through charitable acts.`,
          `गुरुवार व शुक्रवार को महाप्रभु श्रीजगन्नाथ / लक्ष्मी-नारायण को तुलसी व पीले पुष्प अर्पित करें; अपने सप्तमेश (${GRAHA_NAMES[g7Lord].hi} व ${GRAHA_NAMES[b7Lord].hi}) के निमित्त सेवा-दान करें।`,
          `ଗୁରୁବାର ଓ ଶୁକ୍ରବାର ମହାପ୍ରଭୁ ଶ୍ରୀଜଗନ୍ନାଥ / ଲକ୍ଷ୍ମୀ-ନାରାୟଣଙ୍କୁ ତୁଳସୀ ଓ ହଳଦିଆ ଫୁଲ ଅର୍ପଣ କରନ୍ତୁ; ନିଜ ସପ୍ତମେଶ (${GRAHA_NAMES[g7Lord].or} ଓ ${GRAHA_NAMES[b7Lord].or})ଙ୍କ ନିମିତ୍ତ ସେବା-ଦାନ କରନ୍ତୁ.`
        )
      : L(
          `Offer Tulsi & yellow flowers to Sri Lakshmi-Narayana & Gauri-Shankara on Thursdays and Fridays; honor ${GRAHA_NAMES[g7Lord].en} & ${GRAHA_NAMES[b7Lord].en} (your 7th lords) through charitable acts.`,
          `गुरुवार व शुक्रवार को श्री लक्ष्मी-नारायण एवं गौरी-शंकर को तुलसी व पीले पुष्प अर्पित करें; अपने सप्तमेश (${GRAHA_NAMES[g7Lord].hi} व ${GRAHA_NAMES[b7Lord].hi}) के निमित्त सेवा-दान करें।`,
          `ଗୁରୁବାର ଓ ଶୁକ୍ରବାର ଶ୍ରୀ ଲକ୍ଷ୍ମୀ-ନାରାୟଣ ଓ ଗୌରୀ-ଶଙ୍କରଙ୍କୁ ତୁଳସୀ ଓ ହଳଦିଆ ଫୁଲ ଅର୍ପଣ କରନ୍ତୁ; ନିଜ ସପ୍ତମେଶ (${GRAHA_NAMES[g7Lord].or} ଓ ${GRAHA_NAMES[b7Lord].or})ଙ୍କ ନିମିତ୍ତ ସେବା-ଦାନ କରନ୍ତୁ.`
        ),
    timing: L('Thursdays (Guru) & Fridays (Shukra)', 'गुरुवार (गुरु) एवं शुक्रवार (शुक्र)', 'ଗୁରୁବାର (ଗୁରୁ) ଓ ଶୁକ୍ରବାର (ଶୁକ୍ର)'),
    shastraRef: L('Brihat Parashara Hora Shastra • Vivaha Adhyaya', 'बृहत् पाराशर होरा शास्त्र • विवाह अध्याय', 'ବୃହତ୍ ପରାଶର ହୋରା ଶାସ୍ତ୍ର • ବିବାହ ଅଧ୍ୟାୟ'),
    benefit: L(
      'Nurtures everlasting marital joy, prosperity, and divine protection throughout married life.',
      'संपूर्ण दाम्पत्य जीवन में अखंड सौभाग्य, प्रेम और ईश्वरीय कृपा बनी रहती है।',
      'ସମ୍ପୂର୍ଣ୍ଣ ଦାମ୍ପତ୍ୟ ଜୀବନରେ ଅଖଣ୍ଡ ସୌଭାଗ୍ୟ, ପ୍ରେମ ଓ ଈଶ୍ୱରୀୟ କୃପା ଅତୁଟ ରହେ.'
    ),
  });

  // ---- REAL LOVE MARRIAGE, SOULMATE (D9 + JAIMINI UL/DK) & PARENTS-APPROVAL ENGINE ----
  const groomDK = (groom.jaimini?.charaKarakas?.[groom.jaimini.charaKarakas.length - 1]?.planet || g7Lord) as PlanetName;
  const brideDK = (bride.jaimini?.charaKarakas?.[bride.jaimini.charaKarakas.length - 1]?.planet || b7Lord) as PlanetName;
  const groomULSign = groom.jaimini?.upapadaLagna?.sign || SIGN_NAMES_CANON[g7SignIdx];
  const brideULSign = bride.jaimini?.upapadaLagna?.sign || SIGN_NAMES_CANON[b7SignIdx];
  const groomULIdx = Math.max(0, SIGN_NAMES_CANON.indexOf(groomULSign as any));
  const brideULIdx = Math.max(0, SIGN_NAMES_CANON.indexOf(brideULSign as any));

  const dkMaitriPts = mutualMaitriPoints(groomDK, brideDK).points;
  const ulToMoon1 = signDistScore(groomULIdx, bSign);
  const ulToMoon2 = signDistScore(brideULIdx, gSign);
  const ulAxisScore = signDistScore(groomULIdx, brideULIdx);
  const upapadaDkScore = Math.min(
    100,
    Math.round((dkMaitriPts / 5) * 35 + ((ulToMoon1 + ulToMoon2) / 2) * 0.40 + ulAxisScore * 0.25)
  );

  // 5th-7th Prem-Vivaha Connection (5th lord <-> 7th lord / Venus / Mars / Rahu)
  const hasPremLink = (c: BirthChartData, l5: PlanetName, l7: PlanetName): number => {
    let pts = 52;
    const p5 = c.planets[l5];
    const p7 = c.planets[l7];
    if (p5.house === 7 || p7.house === 5 || p5.signIndex === p7.signIndex) pts += 24;
    if (c.planets.Shukra.house === 5 || c.planets.Shukra.house === 7 || p5.signIndex === c.planets.Shukra.signIndex) pts += 12;
    if (c.planets.Rahu.house === 5 || c.planets.Rahu.house === 7) pts += 8;
    if (mutualMaitriPoints(l5, l7).points >= 4) pts += 8;
    return Math.min(98, pts);
  };
  const premVivahaStrength = Math.round(
    (hasPremLink(groom, g5Lord, g7Lord) + hasPremLink(bride, b5Lord, b7Lord)) * 0.35 + venusMarsSynastry * 0.30
  );

  // Moon-Mercury Conflict Resolution & Communication Harmony
  const mercSync = signDistScore(groom.planets.Budha.signIndex, bride.planets.Budha.signIndex);
  const moonMerc1 = signDistScore(gSign, bride.planets.Budha.signIndex);
  const moonMerc2 = signDistScore(bSign, groom.planets.Budha.signIndex);
  const communicationSync = Math.round(
    mercSync * 0.35 + ((moonMerc1 + moonMerc2) / 2) * 0.35 + (maitriPts / 5) * 30
  );

  // Holistic Soulmate Score (evaluates real marital bond fairly even when arranged 36-Guna is moderate!)
  const soulmateScore = Math.max(
    38,
    Math.min(
      99,
      Math.round(
        d9Score * 0.28 +
        kalatraScore * 0.22 +
        upapadaDkScore * 0.20 +
        venusMarsSynastry * 0.15 +
        communicationSync * 0.15
      )
    )
  );

  // Family & Parents Approval Timing (4th/9th house lords + upcoming auspicious Vivaha/Guru months)
  const g9Lord = SIGN_LORDS[(groom.ascendantSignIndex + 8) % 12];
  const b9Lord = SIGN_LORDS[(bride.ascendantSignIndex + 8) % 12];
  const familySupportScore = Math.min(
    98,
    Math.round(
      ((dignityPoints(groom.planets[g9Lord].dignity) + dignityPoints(bride.planets[b9Lord].dignity)) / 50) * 45 +
      guruSynastry * 0.35 +
      (dashaFriend === 'friend' ? 20 : dashaFriend === 'neutral' ? 14 : 8)
    )
  );
  const approvalDateWindowEn = upcomingVivahaDates.slice(0, 3).map(d => d.displayDate.en).join(' • ') || 'Upcoming Shukla Paksha Guru/Shukra days';
  const approvalDateWindowHi = upcomingVivahaDates.slice(0, 3).map(d => d.displayDate.hi).join(' • ') || 'आगामी शुक्ल पक्ष गुरु/शुक्र दिवस';
  const approvalDateWindowOr = upcomingVivahaDates.slice(0, 3).map(d => d.displayDate.or).join(' • ') || 'ଆଗାମୀ ଶୁକ୍ଳ ପକ୍ଷ ଗୁରୁ/ଶୁକ୍ର ଦିବସ';

  const loveCards: LoveCompatibilityCard[] = [
    {
      id: 'spark_chemistry',
      isFree: true,
      score: Math.max(premVivahaStrength, venusMarsSynastry),
      badge: premVivahaStrength >= 72
        ? L('Strong Prem-Vivaha Yoga', 'प्रबल प्रेम-विवाह योग', 'ପ୍ରବଳ ପ୍ରେମ-ବିବାହ ଯୋଗ')
        : L('Steady Heart Bond', 'स्थिर स्नेह संबंध', 'ସ୍ଥିର ସ୍ନେହ ବନ୍ଧନ'),
      title: L('Why You Two Click (Love & Attraction)', 'आप दोनों का आकर्षण व प्रेम योग', 'ଆପଣ ଦୁହିଁଙ୍କ ପ୍ରେମ ଓ ଆକର୍ଷଣ ଯୋଗ'),
      body: L(
        `5th–7th lords (${GRAHA_NAMES[g5Lord].en}/${GRAHA_NAMES[g7Lord].en} & ${GRAHA_NAMES[b5Lord].en}/${GRAHA_NAMES[b7Lord].en}) with ${venusMarsSynastry}% Shukra–Mangala polarity create natural romantic warmth and emotional loyalty.`,
        `पंचमेश-सप्तमेश (${GRAHA_NAMES[g5Lord].hi}/${GRAHA_NAMES[g7Lord].hi} व ${GRAHA_NAMES[b5Lord].hi}/${GRAHA_NAMES[b7Lord].hi}) तथा ${venusMarsSynastry}% शुक्र-मंगल आकर्षण से स्वाभाविक प्रेम, अपनापन और निष्ठा बनती है।`,
        `ପଞ୍ଚମେଶ-ସପ୍ତମେଶ (${GRAHA_NAMES[g5Lord].or}/${GRAHA_NAMES[g7Lord].or} ଓ ${GRAHA_NAMES[b5Lord].or}/${GRAHA_NAMES[b7Lord].or}) ତଥା ${venusMarsSynastry}% ଶୁକ୍ର-ମଙ୍ଗଳ ଆକର୍ଷଣରୁ ସ୍ୱାଭାବିକ ପ୍ରେମ ଓ ନିଷ୍ଠା ସୃଷ୍ଟି ହୁଏ.`
      ),
      astroBasis: L(
        `Prem Yoga ${premVivahaStrength}% • Shukra-Mangala ${venusMarsSynastry}%`,
        `प्रेम योग ${premVivahaStrength}% • शुक्र-मंगल ${venusMarsSynastry}%`,
        `ପ୍ରେମ ଯୋଗ ${premVivahaStrength}% • ଶୁକ୍ର-ମଙ୍ଗଳ ${venusMarsSynastry}%`
      ),
    },
    {
      id: 'soulmate_d9_ul',
      isFree: true,
      score: Math.round((d9Score + upapadaDkScore) / 2),
      badge: soulmateScore >= 72
        ? L('D9 Soulmate Blessed', 'नवांश आत्म-संयोग शुभ', 'ନବାଂଶ ଆତ୍ମ-ସଂଯୋଗ ଶୁଭ')
        : L('Dharma Bond Active', 'संतुलित धर्म बंधन', 'ସନ୍ତୁଳିତ ଧର୍ମ ବନ୍ଧନ'),
      title: L('Soulmate & Lifelong Marriage Strength (D9 + Jaimini)', 'आजीवन साथ व नवांश-जैमिनी बल (D9 + UL)', 'ଆଜୀବନ ସାଥ ଓ ନବାଂଶ-ଜୈମିନୀ ବଳ (D9 + UL)'),
      body: L(
        `In Vedic Shastra, D9 Navamsha (${d9Score}%), 7th Kalatra (${kalatraScore}%), and Jaimini Darakaraka (${GRAHA_NAMES[groomDK].en} ↔ ${GRAHA_NAMES[brideDK].en}) govern actual married life far deeper than surface star points alone.`,
        `वैदिक शास्त्र में केवल बाहरी गुणों से अधिक नवांश कुण्डली (${d9Score}%), सप्तम बल (${kalatraScore}%) और जैमिनी दाराकारक (${GRAHA_NAMES[groomDK].hi} ↔ ${GRAHA_NAMES[brideDK].hi}) वास्तविक वैवाहिक सुख तय करते हैं।`,
        `ବୈଦିକ ଶାସ୍ତ୍ରରେ କେବଳ ବାହ୍ୟ ଗୁଣ ଅପେକ୍ଷା ନବାଂଶ କୁଣ୍ଡଳୀ (${d9Score}%), ସପ୍ତମ ବଳ (${kalatraScore}%) ଓ ଜୈମିନୀ ଦାରାକାରକ (${GRAHA_NAMES[groomDK].or} ↔ ${GRAHA_NAMES[brideDK].or}) ପ୍ରକୃତ ବୈବାହିକ ସୁଖ ନିର୍ଦ୍ଧାରଣ କରେ.`
      ),
      astroBasis: L(
        `D9 ${d9Score}% • Jaimini UL/DK ${upapadaDkScore}% • 7th House ${kalatraScore}%`,
        `D9 ${d9Score}% • जैमिनी UL/DK ${upapadaDkScore}% • सप्तम ${kalatraScore}%`,
        `D9 ${d9Score}% • ଜୈମିନୀ UL/DK ${upapadaDkScore}% • ୭ମ ଭାବ ${kalatraScore}%`
      ),
    },
    {
      id: 'family_approval',
      isFree: false,
      score: familySupportScore,
      badge: familySupportScore >= 70
        ? L('Smooth Family Consent', 'परिवार सहमति अनुकूल', 'ପରିବାର ସମ୍ମତି ଅନୁକୂଳ')
        : L('Gradual Persuasion', 'धैर्यपूर्ण संवाद शुभ', 'ଧୈର୍ଯ୍ୟପୂର୍ଣ୍ଣ ଆଲୋଚନା ଶୁଭ'),
      title: L('Parents & Family Approval Timing (When to Talk)', 'माता-पिता व परिवार सहमति का शुभ समय', 'ମାତା-ପିତା ଓ ପରିବାର ସମ୍ମତିର ଶୁଭ ସମୟ'),
      body: L(
        `9th Dharma lords (${GRAHA_NAMES[g9Lord].en} & ${GRAHA_NAMES[b9Lord].en}) with ${guruSynastry}% Guru blessing favor respectful family talks around: ${approvalDateWindowEn}. Speak on Thursday/Friday mornings.`,
        `नवमेश (${GRAHA_NAMES[g9Lord].hi} व ${GRAHA_NAMES[b9Lord].hi}) तथा ${guruSynastry}% गुरु दृष्टि से परिवार से विवाह चर्चा हेतु सर्वोत्तम तिथियाँ: ${approvalDateWindowHi}। गुरुवार/शुक्रवार प्रातः बात रखें।`,
        `ନବମେଶ (${GRAHA_NAMES[g9Lord].or} ଓ ${GRAHA_NAMES[b9Lord].or}) ତଥା ${guruSynastry}% ଗୁରୁ ଦୃଷ୍ଟିରୁ ପରିବାର ସହ ବିବାହ ଆଲୋଚନା ପାଇଁ ଶ୍ରେଷ୍ଠ ତିଥି: ${approvalDateWindowOr}; ଗୁରୁବାର/ଶୁକ୍ରବାର ପ୍ରାତଃରେ କଥା ରଖନ୍ତୁ.`
      ),
      astroBasis: L(
        `9th Dharma Lords & Guru Blessing ${familySupportScore}%`,
        `नवम धर्म भाव व गुरु कृपा ${familySupportScore}%`,
        `୯ମ ଧର୍ମ ଭାବ ଓ ଗୁରୁ କୃପା ${familySupportScore}%`
      ),
    },
    {
      id: 'conflict_peace',
      isFree: false,
      score: communicationSync,
      badge: communicationSync >= 70
        ? L('Quick Reconciliation', 'शीघ्र सुलह स्वभाव', 'ଶୀଘ୍ର ବୁଝାମଣା ସ୍ୱଭାବ')
        : L('Mindful Listening Key', 'शांत संवाद आवश्यक', 'ଶାନ୍ତ କଥାବାର୍ତ୍ତା ଜରୁରୀ'),
      title: L('Small Fight Triggers & 2-Minute Peace Formula', 'नोक-झोंक का कारण व तुरंत सुलह सूत्र', 'ମନୋମାଳିନ୍ୟ କାରଣ ଓ ତୁରନ୍ତ ସମାଧାନ ସୂତ୍ର'),
      body: communicationSync >= 68
        ? L(
            `Moon–Budha communication sync (${communicationSync}%) means misunderstandings dissolve fast when neither partner stays silent; sharing plans openly keeps ego away.`,
            `चन्द्र-बुध संवाद बल (${communicationSync}%) के कारण छोटी नोक-झोंक शीघ्र शांत हो जाती है; मन में बात दबाने के बजाय खुलकर स्नेह से कहें।`,
            `ଚନ୍ଦ୍ର-ବୁଧ ସମ୍ବାଦ ବଳ (${communicationSync}%) ଯୋଗୁଁ ଛୋଟ ମନୋମାଳିନ୍ୟ ଶୀଘ୍ର ଶାନ୍ତ ହୁଏ; ମନରେ କଥା ନ ରଖି ସ୍ନେହରେ ଖୋଲାଖୋଲି କୁହନ୍ତୁ.`
          )
        : L(
            `Contrasting temperaments (${GANA_NAMES[gGana].en} & ${GANA_NAMES[bGana].en}) can spark quick reactions — pause 10 minutes during stress and never argue late at night (Rahu/Tuesday hours).`,
            `स्वभाव भिन्नता (${GANA_NAMES[gGana].hi} व ${GANA_NAMES[bGana].hi}) से कभी-कभी त्वरित प्रतिक्रिया हो सकती है — तनाव में १० मिनट शांत रहें और देर रात्रि बहस से बचें।`,
            `ସ୍ୱଭାବ ଭିନ୍ନତା (${GANA_NAMES[gGana].or} ଓ ${GANA_NAMES[bGana].or}) ଯୋଗୁଁ ବେଳେବେଳେ ତୁରନ୍ତ ପ୍ରତିକ୍ରିୟା ହୋଇପାରେ — ରାଗ ସମୟରେ ୧୦ ମିନିଟ୍ ନୀରବ ରୁହନ୍ତୁ.`
          ),
      astroBasis: L(
        `Chandra-Budha Dialogue ${communicationSync}% • Gana ${ganaPts}/6`,
        `चन्द्र-बुध संवाद ${communicationSync}% • गण ${ganaPts}/6`,
        `ଚନ୍ଦ୍ର-ବୁଧ ସମ୍ବାଦ ${communicationSync}% • ଗଣ ${ganaPts}/6`
      ),
    },
    {
      id: 'post_wedding_bhagyodaya',
      isFree: false,
      score: prosperityScore,
      badge: prosperityScore >= 70
        ? L('Joint Bhagyodaya Surge', 'संयुक्त भाग्योदय प्रबल', 'ଯୌଥ ଭାଗ୍ୟୋଦୟ ପ୍ରବଳ')
        : L('Steady Joint Growth', 'स्थिर संयुक्त उन्नति', 'ସ୍ଥିର ଯୌଥ ଉନ୍ନତି'),
      title: L('Joint Wealth, Home & Career Rise Together', 'विवाह के बाद संयुक्त धन, घर व करियर भाग्योदय', 'ବିବାହ ପରେ ଯୌଥ ଧନ, ଗୃହ ଓ କ୍ୟାରିୟର ଭାଗ୍ୟୋଦୟ'),
      body: L(
        `Combined 2nd/11th wealth lords (${wealthLordStrength}%), Guru blessing (${guruSynastry}%), and Dasha sync (${gMdTxt.en}/${bMdTxt.en}) support steady home-building and career rise after marriage.`,
        `संयुक्त धन-लाभेश (${wealthLordStrength}%), गुरु बल (${guruSynastry}%) एवं महादशा (${gMdTxt.hi}/${bMdTxt.hi}) विवाह के बाद घर, वाहन और करियर उन्नति को बल देते हैं।`,
        `ଯୌଥ ଧନ-ଲାଭେଶ (${wealthLordStrength}%), ଗୁରୁ ବଳ (${guruSynastry}%) ଓ ମହାଦଶା (${gMdTxt.or}/${bMdTxt.or}) ବିବାହ ପରେ ଗୃହ, ବାହନ ଓ କର୍ମ ଉନ୍ନତିକୁ ଶକ୍ତି ଦିଏ.`
      ),
      astroBasis: L(
        `Prosperity ${prosperityScore}% • Progeny ${progenyScore}%`,
        `समृद्धि ${prosperityScore}% • संतान ${progenyScore}%`,
        `ସମୃଦ୍ଧି ${prosperityScore}% • ସନ୍ତାନ ${progenyScore}%`
      ),
    },
  ];

  const loveMarriageAnalysis: LoveMarriageAnalysis = {
    soulmateScore,
    premVivahaStrength,
    communicationSync,
    upapadaDarakarakaSync: {
      groomDK,
      brideDK,
      groomUL: groomULSign,
      brideUL: brideULSign,
      score: upapadaDkScore,
      note: L(
        `Groom UL ${SIGN_NAMES_I18N[groomULIdx].en} / DK ${GRAHA_NAMES[groomDK].en} • Bride UL ${SIGN_NAMES_I18N[brideULIdx].en} / DK ${GRAHA_NAMES[brideDK].en}`,
        `वर उपपद ${SIGN_NAMES_I18N[groomULIdx].hi} / दाराकारक ${GRAHA_NAMES[groomDK].hi} • वधू उपपद ${SIGN_NAMES_I18N[brideULIdx].hi} / दाराकारक ${GRAHA_NAMES[brideDK].hi}`,
        `ବର ଉପପଦ ${SIGN_NAMES_I18N[groomULIdx].or} / ଦାରାକାରକ ${GRAHA_NAMES[groomDK].or} • ବଧୂ ଉପପଦ ${SIGN_NAMES_I18N[brideULIdx].or} / ଦାରାକାରକ ${GRAHA_NAMES[brideDK].or}`
      ),
    },
    verdictBadge: soulmateScore >= 76
      ? L('Soulmate & Dharma Match', 'श्रेष्ठ आत्म-साथी योग', 'ଶ୍ରେଷ୍ଠ ଆତ୍ମ-ସାଥୀ ଯୋଗ')
      : soulmateScore >= 58
      ? L('Harmonious Love Vivaha (Blessed)', 'सुखद प्रेम-विवाह योग्य (शुभ)', 'ସୁଖଦ ପ୍ରେମ-ବିବାହ ଯୋଗ୍ୟ (ଶୁଭ)')
      : L('Supported with Simple Shastric Upaya', 'सरल शास्त्रीय उपाय सहित शुभ', 'ସରଳ ଶାସ୍ତ୍ରୀୟ ଉପାୟ ସହିତ ଶୁଭ'),
    parentsReassurance: L(
      `Classical BPHS & Muhurta Chintamani affirm that mutual affection (Manonukula Preeti), D9 Navamsha (${d9Score}%), 7th-house Kalatra (${kalatraScore}%), and a Guru-Shukra pure wedding Muhurta successfully harmonize Guna differences when paired with simple Vedic Shanti.`,
      `बृहत् पाराशर होरा शास्त्र व मुहूर्त चिन्तामणि के अनुसार जहाँ आपसी स्नेह (मनोनुकूल प्रीति), नवांश कुण्डली (${d9Score}%) और सप्तम कलत्र बल (${kalatraScore}%) सुदृढ़ हों, वहाँ सरल वैदिक शांति एवं शुद्ध विवाह मुहूर्त से सुखमय व दीर्घायु दाम्पत्य पूर्णतः संभव है।`,
      `ବୃହତ୍ ପରାଶର ହୋରା ଶାସ୍ତ୍ର ଓ ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି ଅନୁଯାୟୀ ଯେଉଁଠାରେ ପାରସ୍ପରିକ ସ୍ନେହ (ମନୋନୁକୂଳ ପ୍ରୀତି), ନବାଂଶ କୁଣ୍ଡଳୀ (${d9Score}%) ଓ ସପ୍ତମ କଳତ୍ର ବଳ (${kalatraScore}%) ସୁଦୃଢ଼ ଥାଏ, ସେଠାରେ ସରଳ ବୈଦିକ ଶାନ୍ତି ଓ ଶୁଦ୍ଧ ବିବାହ ମୁହୂର୍ତ୍ତ ଦ୍ୱାରା ସୁଖମୟ ଦାମ୍ପତ୍ୟ ସମ୍ପୂର୍ଣ୍ଣ ସମ୍ଭବ.`
    ),
    bestApprovalMonths: L(approvalDateWindowEn, approvalDateWindowHi, approvalDateWindowOr),
    cards: loveCards,
  };

  const needsSpecialParihara = totalScore < 18 || activeUncancelled > 0;
  const shastricUpayaPlan: ShastricUpayaPlan = {
    needsSpecialParihara,
    headline: needsSpecialParihara
      ? L(
          'Shastriya Parihara (Remedy Protocol) — When Guna is below 18 or Doshas are active, traditional Vedic Shanti rituals below help neutralize obstacles for a happy married life.',
          'शास्त्रीय परिहार (समाधान विधि) — यदि मिलान अंक कम हैं या कोई दोष सक्रिय है, तो नीचे दिए शास्त्रसम्मत उपाय करने से बाधाएँ शांत होकर सुखी दाम्पत्य जीवन संभव होता है।',
          'ଶାସ୍ତ୍ରୀୟ ପରିହାର (ସମାଧାନ ବିଧି) — ଯଦି ମେଳକ ଅଙ୍କ କମ୍ ଅଛି ବା କୌଣସି ଦୋଷ ସକ୍ରିୟ ଅଛି, ତେବେ ନିମ୍ନ ଶାସ୍ତ୍ରସମ୍ମତ କାର୍ଯ୍ୟ କଲେ ବାଧା ଦୂର ହୋଇ ଉଭୟଙ୍କ ଦାମ୍ପତ୍ୟ ଜୀବନ ସୁଖମୟ ହୁଏ.'
        )
      : L(
          'Auspicious Match — No major Dosha Parihara required; follow the sacred Lakshmi-Narayana & Tara-pure Muhurta blessings below for lifelong prosperity.',
          'शुभ मिलान — कोई गंभीर दोष परिहार आवश्यक नहीं; आजीवन समृद्धि हेतु नीचे दिए मंगल अनुष्ठान एवं शुद्ध मुहूर्त अपनाएं।',
          'ଶୁଭ ମେଳକ — କୌଣସି ଗମ୍ଭୀର ଦୋଷ ପରିହାର ଆବଶ୍ୟକ ନାହିଁ; ଆଜୀବନ ସୁଖ-ସମୃଦ୍ଧି ପାଇଁ ନିମ୍ନ ଶୁଭ ଆଶୀର୍ବାଦ ଓ ଶୁଦ୍ଧ ମୁହୂର୍ତ୍ତ ପାଳନ କରନ୍ତୁ.'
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
    maxScore: 36,
    percentage,
    verdict,
    kootas,
    rajjuVedha,
    gotra,
    taraTiming,
    mahendra,
    streeDeergha,
    groomSummary: buildPartnerSummary(groom),
    brideSummary: buildPartnerSummary(bride),
    navamshaCompatibility,
    kalatraAnalysis,
    loveMarriageAnalysis,
    lifeDomains,
    dashaSync,
    doshaChecks,
    compatibilityIndex,
    indexBreakdown: {
      gunaPct: percentage,
      domainAvg,
      activeDoshaCount: activeUncancelled,
      doshaPenalty,
    },
    dampatyaForecast,
    shastricUpayaPlan,
    remedies,
    muhurta,
  };
}
