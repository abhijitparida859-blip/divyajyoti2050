/**
 * Authentic Trilingual Name Transliteration Engine (English ↔ Odia ↔ Hindi)
 *
 * Supports:
 * 1. Comprehensive bidirectional dictionary of 200+ Odia & Indian surnames, first names, and honorifics.
 * 2. Rule-based phonetic transliteration fallback for arbitrary names.
 * 3. Script detection & bidirectional conversion (English, Hindi/Devanagari, and Odia).
 * 4. Odia-specific orthographic conventions (e.g. Parida → ପରିଡ଼ା, Swain → ସ୍ୱାଇଁ, Mohanty → ମହାନ୍ତି).
 */

import { devanagariToOdia } from './odiaTranslit';
import { COMMON_NAMES } from './nameList';
import { odiaNasals, rememberedByNative, rememberedSpelling } from './nameMemory';

export interface TrilingualName {
  en: string;
  hi: string;
  or: string;
}

// Canonical dictionary for common Odia and Indian names/surnames
const NAME_DICTIONARY: Record<string, { hi: string; or: string; enCanonical?: string }> = {
  // --- Honorifics & Titles ---
  shri: { hi: 'श्री', or: 'ଶ୍ରୀ', enCanonical: 'Shri' },
  sri: { hi: 'श्री', or: 'ଶ୍ରୀ', enCanonical: 'Sri' },
  smt: { hi: 'श्रीमती', or: 'ଶ୍ରୀମତୀ', enCanonical: 'Smt.' },
  shrimati: { hi: 'श्रीमती', or: 'ଶ୍ରୀମତୀ', enCanonical: 'Shrimati' },
  srimati: { hi: 'श्रीमती', or: 'ଶ୍ରୀମତୀ', enCanonical: 'Srimati' },
  kumari: { hi: 'कुमारी', or: 'କୁମାରୀ', enCanonical: 'Kumari' },
  dr: { hi: 'डॉ.', or: 'ଡା.', enCanonical: 'Dr.' },

  // --- Geographic Directions & Common Indian Place Components ---
  east: { hi: 'पूर्व', or: 'ପୂର୍ବ', enCanonical: 'East' },
  west: { hi: 'पश्चिम', or: 'ପଶ୍ଚିମ', enCanonical: 'West' },
  north: { hi: 'उत्तर', or: 'ଉତ୍ତର', enCanonical: 'North' },
  south: { hi: 'दक्षिण', or: 'ଦକ୍ଷିଣ', enCanonical: 'South' },
  central: { hi: 'मध्य', or: 'ମଧ୍ୟ', enCanonical: 'Central' },
  upper: { hi: 'ऊपरी', or: 'ଉଚ୍ଚ', enCanonical: 'Upper' },
  lower: { hi: 'निचला', or: 'ନିମ୍ନ', enCanonical: 'Lower' },
  new: { hi: 'नया', or: 'ନୂଆ', enCanonical: 'New' },
  old: { hi: 'पुराना', or: 'ପୁରୁଣା', enCanonical: 'Old' },
  nagar: { hi: 'नगर', or: 'ନଗର', enCanonical: 'Nagar' },
  garh: { hi: 'गढ़', or: 'ଗଡ଼', enCanonical: 'Garh' },
  ganj: { hi: 'गंज', or: 'ଗଞ୍ଜ', enCanonical: 'Ganj' },
  bazar: { hi: 'बाज़ार', or: 'ବଜାର', enCanonical: 'Bazar' },
  bazaar: { hi: 'बाज़ार', or: 'ବଜାର', enCanonical: 'Bazaar' },
  road: { hi: 'रोड', or: 'ରୋଡ୍', enCanonical: 'Road' },
  colony: { hi: 'कॉलोनी', or: 'କଲୋନୀ', enCanonical: 'Colony' },
  market: { hi: 'मार्केट', or: 'ମାର୍କେଟ୍', enCanonical: 'Market' },
  station: { hi: 'स्टेशन', or: 'ଷ୍ଟେସନ', enCanonical: 'Station' },
  cantt: { hi: 'कैंट', or: 'କ୍ୟାଣ୍ଟ୍', enCanonical: 'Cantt' },
  fort: { hi: 'फोर्ट', or: 'ଫୋର୍ଟ୍', enCanonical: 'Fort' },
  hill: { hi: 'हिल', or: 'ହିଲ୍', enCanonical: 'Hill' },
  hills: { hi: 'हिल्स', or: 'ହିଲ୍ସ', enCanonical: 'Hills' },
  valley: { hi: 'घाटी', or: 'ଉପତ୍ୟକା', enCanonical: 'Valley' },
  island: { hi: 'द्वीप', or: 'ଦ୍ୱୀପ', enCanonical: 'Island' },
  islands: { hi: 'द्वीप समूह', or: 'ଦ୍ୱୀପପୁଞ୍ଜ', enCanonical: 'Islands' },
  district: { hi: 'ज़िला', or: 'ଜିଲ୍ଲା', enCanonical: 'District' },
  town: { hi: 'टाउन', or: 'ଟାଉନ୍', enCanonical: 'Town' },
  city: { hi: 'सिटी', or: 'ସିଟି', enCanonical: 'City' },
  buxar: { hi: 'बक्सर', or: 'ବକ୍ସର', enCanonical: 'Buxar' },
  khordha: { hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା', enCanonical: 'Khordha' },
  angul: { hi: 'अनुगुल', or: 'ଅନୁଗୋଳ', enCanonical: 'Angul' },
  cuttack: { hi: 'कटक', or: 'କଟକ', enCanonical: 'Cuttack' },
  rourkela: { hi: 'राउरकेला', or: 'ରାଉରକେଲା', enCanonical: 'Rourkela' },
  chandigarh: { hi: 'चंडीगढ़', or: 'ଚଣ୍ଡୀଗଡ଼', enCanonical: 'Chandigarh' },

  // --- Surnames (Odisha & Pan-India) ---
  parida: { hi: 'परिडा', or: 'ପରିଡ଼ା', enCanonical: 'Parida' },
  mohanty: { hi: 'मोहंती', or: 'ମହାନ୍ତି', enCanonical: 'Mohanty' },
  mahanty: { hi: 'मोहंती', or: 'ମହାନ୍ତି', enCanonical: 'Mahanty' },
  sahoo: { hi: 'साहू', or: 'ସାହୁ', enCanonical: 'Sahoo' },
  sahu: { hi: 'साहू', or: 'ସାହୁ', enCanonical: 'Sahu' },
  nayak: { hi: 'नायक', or: 'ନାୟକ', enCanonical: 'Nayak' },
  naik: { hi: 'नायक', or: 'ନାୟକ', enCanonical: 'Naik' },
  das: { hi: 'दास', or: 'ଦାସ', enCanonical: 'Das' },
  dash: { hi: 'दाश', or: 'ଦାଶ', enCanonical: 'Dash' },
  mishra: { hi: 'मिश्रा', or: 'ମିଶ୍ର', enCanonical: 'Mishra' },
  misra: { hi: 'मिश्रा', or: 'ମିଶ୍ର', enCanonical: 'Misra' },
  patnaik: { hi: 'पट्टनायक', or: 'ପଟ୍ଟନାୟକ', enCanonical: 'Patnaik' },
  pattnaik: { hi: 'पट्टनायक', or: 'ପଟ୍ଟନାୟକ', enCanonical: 'Pattnaik' },
  tripathy: { hi: 'त्रिपाठी', or: 'ତ୍ରିପାଠୀ', enCanonical: 'Tripathy' },
  tripathi: { hi: 'त्रिपाठी', or: 'ତ୍ରିପାଠୀ', enCanonical: 'Tripathi' },
  rout: { hi: 'राउत', or: 'ରାଉତ', enCanonical: 'Rout' },
  raut: { hi: 'राउत', or: 'ରାଉତ', enCanonical: 'Raut' },
  behera: { hi: 'बेहेरा', or: 'ବେହେରା', enCanonical: 'Behera' },
  pradhan: { hi: 'प्रधान', or: 'ପ୍ରଧାନ', enCanonical: 'Pradhan' },
  panda: { hi: 'पंडा', or: 'ପଣ୍ଡା', enCanonical: 'Panda' },
  panigrahi: { hi: 'पाणिग्राही', or: 'ପାଣିଗ୍ରାହୀ', enCanonical: 'Panigrahi' },
  mohapatra: { hi: 'महापात्र', or: 'ମହାପାତ୍ର', enCanonical: 'Mohapatra' },
  mahapatra: { hi: 'महापात्र', or: 'ମହାପାତ୍ର', enCanonical: 'Mahapatra' },
  senapati: { hi: 'सेनापति', or: 'ସେନାପତି', enCanonical: 'Senapati' },
  samal: { hi: 'सामल', or: 'ସାମଲ', enCanonical: 'Samal' },
  jena: { hi: 'जेना', or: 'ଜେନା', enCanonical: 'Jena' },
  swain: { hi: 'स्वांई', or: 'ସ୍ୱାଇଁ', enCanonical: 'Swain' },
  barik: { hi: 'बारिक', or: 'ବାରିକ', enCanonical: 'Barik' },
  biswal: { hi: 'बिश्वाल', or: 'ବିଶ୍ୱାଳ', enCanonical: 'Biswal' },
  biswala: { hi: 'बिश्वाल', or: 'ବିଶ୍ୱାଳ', enCanonical: 'Biswala' },
  prusty: { hi: 'पृष्टि', or: 'ପୃଷ୍ଟି', enCanonical: 'Prusty' },
  sutar: { hi: 'सुतार', or: 'ସୁତାର', enCanonical: 'Sutar' },
  puhan: { hi: 'पुहान', or: 'ପୁହାଣ', enCanonical: 'Puhan' },
  kandi: { hi: 'कांडी', or: 'କାଣ୍ଡି', enCanonical: 'Kandi' },
  bhoi: { hi: 'भोई', or: 'ଭୋଇ', enCanonical: 'Bhoi' },
  nayaka: { hi: 'नायक', or: 'ନାୟକ', enCanonical: 'Nayaka' },
  swapna: { hi: 'स्वप्ना', or: 'ସ୍ୱପ୍ନା', enCanonical: 'Swapna' },
  swapnarani: { hi: 'स्वप्नारानी', or: 'ସ୍ୱପ୍ନାରାଣୀ', enCanonical: 'Swapnarani' },
  abhijeet: { hi: 'अभिजीत', or: 'ଅଭିଜିତ୍', enCanonical: 'Abhijeet' },
  subhasmita: { hi: 'शुभस्मिता', or: 'ଶୁଭସ୍ମିତା', enCanonical: 'Subhasmita' },
  madhusmita: { hi: 'मधुस्मिता', or: 'ମଧୁସ୍ମିତା', enCanonical: 'Madhusmita' },
  suchismita: { hi: 'शुचिस्मिता', or: 'ଶୁଚିସ୍ମିତା', enCanonical: 'Suchismita' },
  sasmita: { hi: 'सस्मिता', or: 'ସସ୍ମିତା', enCanonical: 'Sasmita' },
  jyotirmayee: { hi: 'ज्योतिर्मयी', or: 'ଜ୍ୟୋତିର୍ମୟୀ', enCanonical: 'Jyotirmayee' },
  chinmaya: { hi: 'चिन्मय', or: 'ଚିନ୍ମୟ', enCanonical: 'Chinmaya' },
  raghunathpur: { hi: 'रघुनाथपुर', or: 'ରଘୁନାଥପୁର', enCanonical: 'Raghunathpur' },
  majhi: { hi: 'माझी', or: 'ମାଝି', enCanonical: 'Majhi' },
  mallik: { hi: 'मल्लिक', or: 'ମଲ୍ଲିକ', enCanonical: 'Mallik' },
  malik: { hi: 'मलिक', or: 'ମଲିକ', enCanonical: 'Malik' },
  sethi: { hi: 'सेठी', or: 'ସେଠୀ', enCanonical: 'Sethi' },
  sethy: { hi: 'सेठी', or: 'ସେଠୀ', enCanonical: 'Sethy' },
  singh: { hi: 'सिंह', or: 'ସିଂହ', enCanonical: 'Singh' },
  singha: { hi: 'सिंघा', or: 'ସିଂହ', enCanonical: 'Singha' },
  padhi: { hi: 'पाढ़ी', or: 'ପାଢ଼ୀ', enCanonical: 'Padhi' },
  padhy: { hi: 'पाढ़ी', or: 'ପାଢ଼ୀ', enCanonical: 'Padhy' },
  acharya: { hi: 'आचार्य', or: 'ଆଚାର୍ଯ୍ୟ', enCanonical: 'Acharya' },
  lenka: { hi: 'लेंका', or: 'ଲେଙ୍କା', enCanonical: 'Lenka' },
  kar: { hi: 'कर', or: 'କର', enCanonical: 'Kar' },
  khuntia: { hi: 'खुंटिया', or: 'ଖୁଣ୍ଟିଆ', enCanonical: 'Khuntia' },
  khatua: { hi: 'खटुआ', or: 'ଖଟୁଆ', enCanonical: 'Khatua' },
  choudhury: { hi: 'चौधरी', or: 'ଚୌଧୁରୀ', enCanonical: 'Choudhury' },
  chowdhury: { hi: 'चौधरी', or: 'ଚୌଧୁରୀ', enCanonical: 'Chowdhury' },
  chhotray: { hi: 'छोटराय', or: 'ଛୋଟରାୟ', enCanonical: 'Chhotray' },
  chhotaray: { hi: 'छोटराय', or: 'ଛୋଟରାୟ', enCanonical: 'Chhotaray' },
  muduli: { hi: 'मुदुलि', or: 'ମୁଦୁଲି', enCanonical: 'Muduli' },
  nanda: { hi: 'नंद', or: 'ନନ୍ଦ', enCanonical: 'Nanda' },
  rath: { hi: 'रथ', or: 'ରଥ', enCanonical: 'Rath' },
  ratha: { hi: 'रथ', or: 'ରଥ', enCanonical: 'Ratha' },
  ray: { hi: 'राय', or: 'ରାୟ', enCanonical: 'Ray' },
  roy: { hi: 'राय', or: 'ରାୟ', enCanonical: 'Roy' },
  satapathy: { hi: 'शतपथी', or: 'ଶତପଥୀ', enCanonical: 'Satapathy' },
  satpathy: { hi: 'शतपथी', or: 'ଶତପଥୀ', enCanonical: 'Satpathy' },
  sharma: { hi: 'शर्मा', or: 'ଶର୍ମା', enCanonical: 'Sharma' },
  verma: { hi: 'वर्मा', or: 'ବର୍ମା', enCanonical: 'Verma' },
  gupta: { hi: 'गुप्त', or: 'ଗୁପ୍ତ', enCanonical: 'Gupta' },
  yadav: { hi: 'यादव', or: 'ଯାଦବ', enCanonical: 'Yadav' },
  ghosh: { hi: 'घोष', or: 'ଘୋଷ', enCanonical: 'Ghosh' },
  bhowmik: { hi: 'भौमिक', or: 'ଭୌମିକ', enCanonical: 'Bhowmik' },
  bhowmick: { hi: 'भौमिक', or: 'ଭୌମିକ', enCanonical: 'Bhowmick' },
  bhattacharya: { hi: 'भट्टाचार्य', or: 'ଭଟ୍ଟାଚାର୍ଯ୍ୟ', enCanonical: 'Bhattacharya' },
  samantaray: { hi: 'सामंतराय', or: 'ସାମନ୍ତରାୟ', enCanonical: 'Samantaray' },
  mansingh: { hi: 'मानसिंह', or: 'ମାନସିଂହ', enCanonical: 'Mansingh' },
  dalai: { hi: 'दलाई', or: 'ଦଳାଇ', enCanonical: 'Dalai' },
  tarai: { hi: 'तराई', or: 'ତରାଇ', enCanonical: 'Tarai' },
  pal: { hi: 'पाल', or: 'ପାଲ', enCanonical: 'Pal' },
  giri: { hi: 'गिरी', or: 'ଗିରି', enCanonical: 'Giri' },
  dhal: { hi: 'धल', or: 'ଧଳ', enCanonical: 'Dhal' },
  dhir: { hi: 'धीर', or: 'ଧୀର', enCanonical: 'Dhir' },
  bal: { hi: 'बल', or: 'ବଳ', enCanonical: 'Bal' },
  routray: { hi: 'राउतराय', or: 'ରାଉତରାୟ', enCanonical: 'Routray' },
  paikray: { hi: 'पाइकराय', or: 'ପାଇକରାୟ', enCanonical: 'Paikray' },
  harichandan: { hi: 'हरिचंदन', or: 'ହରିଚନ୍ଦନ', enCanonical: 'Harichandan' },
  mardaraj: { hi: 'मर्दराज', or: 'ମର୍ଦ୍ଦରାଜ', enCanonical: 'Mardaraj' },
  bahinipati: { hi: 'वाहिनीपति', or: 'ବାହିନୀପତି', enCanonical: 'Bahinipati' },
  pati: { hi: 'पति', or: 'ପତି', enCanonical: 'Pati' },
  dani: { hi: 'दानी', or: 'ଦାନୀ', enCanonical: 'Dani' },
  brahma: { hi: 'ब्रह्मा', or: 'ବ୍ରହ୍ମା', enCanonical: 'Brahma' },
  sarangi: { hi: 'षडंगी', or: 'ଷଡ଼ଙ୍ଗୀ', enCanonical: 'Sarangi' },
  upadhyay: { hi: 'उपाध्याय', or: 'ଉପାଧ୍ୟାୟ', enCanonical: 'Upadhyay' },
  upadhyaya: { hi: 'उपाध्याय', or: 'ଉପାଧ୍ୟାୟ', enCanonical: 'Upadhyaya' },
  hota: { hi: 'होता', or: 'ହୋତା', enCanonical: 'Hota' },
  joshi: { hi: 'जोशी', or: 'ଯୋଶୀ', enCanonical: 'Joshi' },
  praharaj: { hi: 'प्रहराज', or: 'ପ୍ରହରାଜ', enCanonical: 'Praharaj' },
  dixit: { hi: 'दीक्षित', or: 'ଦୀକ୍ଷିତ', enCanonical: 'Dixit' },
  dikshit: { hi: 'दीक्षित', or: 'ଦୀକ୍ଷିତ', enCanonical: 'Dikshit' },
  dwivedi: { hi: 'द्विवेदी', or: 'ଦ୍ୱିବେଦୀ', enCanonical: 'Dwivedi' },
  tiwari: { hi: 'तिवारी', or: 'ତିୱାରୀ', enCanonical: 'Tiwari' },
  tewari: { hi: 'तिवारी', or: 'ତିୱାରୀ', enCanonical: 'Tewari' },
  dube: { hi: 'दुबे', or: 'ଦୁବେ', enCanonical: 'Dube' },
  dubey: { hi: 'दुबे', or: 'ଦୁବେ', enCanonical: 'Dubey' },
  shukla: { hi: 'शुक्ल', or: 'ଶୁକ୍ଳ', enCanonical: 'Shukla' },
  pandey: { hi: 'पांडे', or: 'ପାଣ୍ଡେ', enCanonical: 'Pandey' },
  agrawal: { hi: 'अग्रवाल', or: 'ଅଗ୍ରୱାଲ', enCanonical: 'Agrawal' },
  agarwal: { hi: 'अग्रवाल', or: 'ଅଗ୍ରୱାଲ', enCanonical: 'Agarwal' },
  agarwalla: { hi: 'अग्रवाल', or: 'ଅଗ୍ରୱାଲ', enCanonical: 'Agarwalla' },
  meher: { hi: 'मेहेर', or: 'ମେହେର', enCanonical: 'Meher' },
  suna: { hi: 'सुना', or: 'ସୁନା', enCanonical: 'Suna' },
  bag: { hi: 'बाग', or: 'ବାଗ', enCanonical: 'Bag' },
  kumbhar: { hi: 'कुम्हार', or: 'କୁମ୍ଭାର', enCanonical: 'Kumbhar' },
  kamila: { hi: 'कामीला', or: 'କାମିଳା', enCanonical: 'Kamila' },
  saraf: { hi: 'सराफ', or: 'ସରାଫ', enCanonical: 'Saraf' },
  subudhi: { hi: 'सुबुद्धि', or: 'ସୁବୁଦ୍ଧି', enCanonical: 'Subudhi' },
  maharana: { hi: 'महाराणा', or: 'ମହାରଣା', enCanonical: 'Maharana' },
  bindhani: { hi: 'बिंधाणी', or: 'ବିନ୍ଧାଣୀ', enCanonical: 'Bindhani' },
  ojha: { hi: 'ओझा', or: 'ଓଝା', enCanonical: 'Ojha' },
  maharatha: { hi: 'महारथा', or: 'ମହାରଥା', enCanonical: 'Maharatha' },
  prusti: { hi: 'पृष्टि', or: 'ପୃଷ୍ଟି', enCanonical: 'Prusti' },
  srichandan: { hi: 'श्रीचंदन', or: 'ଶ୍ରୀଚନ୍ଦନ', enCanonical: 'Srichandan' },
  sundaray: { hi: 'सुंदराय', or: 'ସୁନ୍ଦରାୟ', enCanonical: 'Sundaray' },
  jagadev: { hi: 'जगदेव', or: 'ଜଗଦେବ', enCanonical: 'Jagadev' },
  gajapati: { hi: 'गजपति', or: 'ଗଜପତି', enCanonical: 'Gajapati' },

  // --- Given Names (First & Middle) ---
  abhijit: { hi: 'अभिजीत', or: 'ଅଭିଜିତ୍', enCanonical: 'Abhijit' },
  abhijith: { hi: 'अभिजीत', or: 'ଅଭିଜିତ୍', enCanonical: 'Abhijith' },
  satyajit: { hi: 'सत्यजीत', or: 'ସତ୍ୟଜିତ୍', enCanonical: 'Satyajit' },
  soumya: { hi: 'सौम्य', or: 'ସୌମ୍ୟ', enCanonical: 'Soumya' },
  saumya: { hi: 'सौम्य', or: 'ସୌମ୍ୟ', enCanonical: 'Saumya' },
  ranjan: { hi: 'रंजन', or: 'ରଞ୍ଜନ', enCanonical: 'Ranjan' },
  rashmi: { hi: 'रश्मि', or: 'ରଶ୍ମି', enCanonical: 'Rashmi' },
  rekha: { hi: 'रेखा', or: 'ରେଖା', enCanonical: 'Rekha' },
  priyanka: { hi: 'प्रियंका', or: 'ପ୍ରିୟଙ୍କା', enCanonical: 'Priyanka' },
  priyabrata: { hi: 'प्रियव्रत', or: 'ପ୍ରିୟବ୍ରତ', enCanonical: 'Priyabrata' },
  deepak: { hi: 'दीपक', or: 'ଦୀପକ', enCanonical: 'Deepak' },
  dipak: { hi: 'दीपक', or: 'ଦୀପକ', enCanonical: 'Dipak' },
  rajesh: { hi: 'राजेश', or: 'ରାଜେଶ', enCanonical: 'Rajesh' },
  rakesh: { hi: 'राकेश', or: 'ରାକେଶ', enCanonical: 'Rakesh' },
  suresh: { hi: 'सुरेश', or: 'ସୁରେଶ', enCanonical: 'Suresh' },
  ramesh: { hi: 'रमेश', or: 'ରମେଶ', enCanonical: 'Ramesh' },
  mahesh: { hi: 'महेश', or: 'ମହେଶ', enCanonical: 'Mahesh' },
  dinesh: { hi: 'दिनेश', or: 'ଦିନେଶ', enCanonical: 'Dinesh' },
  manoj: { hi: 'मनोज', or: 'ମନୋଜ', enCanonical: 'Manoj' },
  saroj: { hi: 'सरोज', or: 'ସରୋଜ', enCanonical: 'Saroj' },
  santosh: { hi: 'संतोष', or: 'ସନ୍ତୋଷ', enCanonical: 'Santosh' },
  subhash: { hi: 'सुभाष', or: 'ସୁଭାଷ', enCanonical: 'Subhash' },
  alok: { hi: 'आलोक', or: 'ଆଲୋକ', enCanonical: 'Alok' },
  ashok: { hi: 'अशोक', or: 'ଅଶୋକ', enCanonical: 'Ashok' },
  anil: { hi: 'अनिल', or: 'ଅନିଲ', enCanonical: 'Anil' },
  sunil: { hi: 'सुनील', or: 'ସୁନିଲ', enCanonical: 'Sunil' },
  amit: { hi: 'अमित', or: 'ଅମିତ', enCanonical: 'Amit' },
  sumit: { hi: 'सुमित', or: 'ସୁମିତ', enCanonical: 'Sumit' },
  aniket: { hi: 'अनिकेत', or: 'ଅନିକେତ', enCanonical: 'Aniket' },
  biswajit: { hi: 'विश्वजीत', or: 'ବିଶ୍ୱଜିତ୍', enCanonical: 'Biswajit' },
  vishwajit: { hi: 'विश्वजीत', or: 'ବିଶ୍ୱଜିତ୍', enCanonical: 'Vishwajit' },
  jagannath: { hi: 'जगन्नाथ', or: 'ଜଗନ୍ନାଥ', enCanonical: 'Jagannath' },
  balabhadra: { hi: 'बलभद्र', or: 'ବଳଭଦ୍ର', enCanonical: 'Balabhadra' },
  subhadra: { hi: 'सुभद्रा', or: 'ସୁଭଦ୍ରା', enCanonical: 'Subhadra' },
  madhab: { hi: 'माधव', or: 'ମାଧବ', enCanonical: 'Madhab' },
  madhav: { hi: 'माधव', or: 'ମାଧବ', enCanonical: 'Madhav' },
  keshab: { hi: 'केशव', or: 'କେଶବ', enCanonical: 'Keshab' },
  keshav: { hi: 'केशव', or: 'କେଶବ', enCanonical: 'Keshav' },
  govind: { hi: 'गोविंद', or: 'ଗୋବିନ୍ଦ', enCanonical: 'Govind' },
  gobinda: { hi: 'गोविंद', or: 'ଗୋବିନ୍ଦ', enCanonical: 'Gobinda' },
  krishna: { hi: 'कृष्ण', or: 'କୃଷ୍ଣ', enCanonical: 'Krishna' },
  krushna: { hi: 'कृष्ण', or: 'କୃଷ୍ଣ', enCanonical: 'Krushna' },
  ram: { hi: 'राम', or: 'ରାମ', enCanonical: 'Ram' },
  rama: { hi: 'राम', or: 'ରାମ', enCanonical: 'Rama' },
  laxman: { hi: 'लक्ष्मण', or: 'ଲକ୍ଷ୍ମଣ', enCanonical: 'Laxman' },
  lakshman: { hi: 'लक्ष्मण', or: 'ଲକ୍ଷ୍ମଣ', enCanonical: 'Lakshman' },
  bharat: { hi: 'भरत', or: 'ଭରତ', enCanonical: 'Bharat' },
  bharata: { hi: 'भरत', or: 'ଭରତ', enCanonical: 'Bharata' },
  shatrughan: { hi: 'शत्रुघ्न', or: 'ଶତ୍ରୁଘ୍ନ', enCanonical: 'Shatrughan' },
  satrughna: { hi: 'शत्रुघ्न', or: 'ଶତ୍ରୁଘ୍ନ', enCanonical: 'Satrughna' },
  hanuman: { hi: 'हनुमान', or: 'ହନୁମାନ', enCanonical: 'Hanuman' },
  shiva: { hi: 'शिव', or: 'ଶିବ', enCanonical: 'Shiva' },
  siba: { hi: 'शिव', or: 'ଶିବ', enCanonical: 'Siba' },
  ganesh: { hi: 'गणेश', or: 'ଗଣେଶ', enCanonical: 'Ganesh' },
  ganesha: { hi: 'गणेश', or: 'ଗଣେଶ', enCanonical: 'Ganesha' },
  kartik: { hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ', enCanonical: 'Kartik' },
  kartikeya: { hi: 'कार्तिकेय', or: 'କାର୍ତ୍ତିକେୟ', enCanonical: 'Kartikeya' },
  saraswati: { hi: 'सरस्वती', or: 'ସରସ୍ୱତୀ', enCanonical: 'Saraswati' },
  laxmi: { hi: 'लक्ष्मी', or: 'ଲକ୍ଷ୍ମୀ', enCanonical: 'Laxmi' },
  lakshmi: { hi: 'लक्ष्मी', or: 'ଲକ୍ଷ୍ମୀ', enCanonical: 'Lakshmi' },
  parvati: { hi: 'पार्वती', or: 'ପାର୍ବତୀ', enCanonical: 'Parvati' },
  durga: { hi: 'दुर्गा', or: 'ଦୁର୍ଗା', enCanonical: 'Durga' },
  kali: { hi: 'काली', or: 'କାଳୀ', enCanonical: 'Kali' },
  radha: { hi: 'राधा', or: 'ରାଧା', enCanonical: 'Radha' },
  sita: { hi: 'सीता', or: 'ସୀତା', enCanonical: 'Sita' },
  gita: { hi: 'गीता', or: 'ଗୀତା', enCanonical: 'Gita' },
  geeta: { hi: 'गीता', or: 'ଗୀତା', enCanonical: 'Geeta' },
  sunita: { hi: 'सुनीता', or: 'ସୁନୀତା', enCanonical: 'Sunita' },
  anita: { hi: 'अनीता', or: 'ଅନୀତା', enCanonical: 'Anita' },
  mamata: { hi: 'ममता', or: 'ମମତା', enCanonical: 'Mamata' },
  mamta: { hi: 'ममता', or: 'ମମତା', enCanonical: 'Mamta' },
  puja: { hi: 'पूजा', or: 'ପୂଜା', enCanonical: 'Puja' },
  pooja: { hi: 'पूजा', or: 'ପୂଜା', enCanonical: 'Pooja' },
  smruti: { hi: 'स्मृति', or: 'ସ୍ମୃତି', enCanonical: 'Smruti' },
  smriti: { hi: 'स्मृति', or: 'ସ୍ମୃତି', enCanonical: 'Smriti' },
  shruti: { hi: 'श्रुति', or: 'ଶ୍ରୁତି', enCanonical: 'Shruti' },
  lipsa: { hi: 'लिप्सा', or: 'ଲିପ୍ସା', enCanonical: 'Lipsa' },
  swagatika: { hi: 'स्वागतिका', or: 'ସ୍ୱାଗତିକା', enCanonical: 'Swagatika' },
  monalisa: { hi: 'मोनालिसा', or: 'ମୋନାଲିସା', enCanonical: 'Monalisa' },
  tapaswini: { hi: 'तपस्विनी', or: 'ତପସ୍ୱିନୀ', enCanonical: 'Tapaswini' },
  tapas: { hi: 'तपस', or: 'ତପସ', enCanonical: 'Tapas' },
  jayashree: { hi: 'जयश्री', or: 'ଜୟଶ୍ରୀ', enCanonical: 'Jayashree' },
  subhashree: { hi: 'शुभश्री', or: 'ଶୁଭଶ୍ରୀ', enCanonical: 'Subhashree' },
  debashree: { hi: 'देवश्री', or: 'ଦେବଶ୍ରୀ', enCanonical: 'Debashree' },
  rajashree: { hi: 'राजश्री', or: 'ରାଜଶ୍ରୀ', enCanonical: 'Rajashree' },
  manas: { hi: 'मानस', or: 'ମାନସ', enCanonical: 'Manas' },
  prakash: { hi: 'प्रकाश', or: 'ପ୍ରକାଶ', enCanonical: 'Prakash' },
  bikash: { hi: 'विकास', or: 'ବିକାଶ', enCanonical: 'Bikash' },
  vikas: { hi: 'विकास', or: 'ବିକାଶ', enCanonical: 'Vikas' },
  akash: { hi: 'आकाश', or: 'ଆକାଶ', enCanonical: 'Akash' },
  sagar: { hi: 'सागर', or: 'ସାଗର', enCanonical: 'Sagar' },
  milan: { hi: 'मिलन', or: 'ମିଳନ', enCanonical: 'Milan' },
  pradeep: { hi: 'प्रदीप', or: 'ପ୍ରଦୀପ', enCanonical: 'Pradeep' },
  pradip: { hi: 'प्रदीप', or: 'ପ୍ରଦୀପ', enCanonical: 'Pradip' },
  sandeep: { hi: 'संदीप', or: 'ସନ୍ଦୀପ', enCanonical: 'Sandeep' },
  sandip: { hi: 'संदीप', or: 'ସନ୍ଦୀପ', enCanonical: 'Sandip' },
  dilip: { hi: 'दिलीप', or: 'ଦିଲୀପ', enCanonical: 'Dilip' },
  kulamani: { hi: 'कुलमणि', or: 'କୁଳମଣି', enCanonical: 'Kulamani' },
  chintamani: { hi: 'चिंतामणि', or: 'ଚିନ୍ତାମଣି', enCanonical: 'Chintamani' },
  lingaraj: { hi: 'लिंगराज', or: 'ଲିଙ୍ଗରାଜ', enCanonical: 'Lingaraj' },
  debasis: { hi: 'देवाशीष', or: 'ଦେବାଶିଷ', enCanonical: 'Debasis' },
  debasish: { hi: 'देवाशीष', or: 'ଦେବାଶିଷ', enCanonical: 'Debasish' },
  ashutosh: { hi: 'आशुतोष', or: 'ଆଶୁତୋଷ', enCanonical: 'Ashutosh' },
  bhabani: { hi: 'भवानी', or: 'ଭବାନୀ', enCanonical: 'Bhabani' },
  shankar: { hi: 'शंकर', or: 'ଶଙ୍କର', enCanonical: 'Shankar' },
  sankara: { hi: 'शंकर', or: 'ଶଙ୍କର', enCanonical: 'Sankara' },
  sambit: { hi: 'संबित', or: 'ସମ୍ବିତ', enCanonical: 'Sambit' },
  sangram: { hi: 'संग्राम', or: 'ସଂଗ୍ରାମ', enCanonical: 'Sangram' },
  chinmay: { hi: 'चिन्मय', or: 'ଚିନ୍ମୟ', enCanonical: 'Chinmay' },
  tanmay: { hi: 'तन्मय', or: 'ତନ୍ମୟ', enCanonical: 'Tanmay' },
  jyoti: { hi: 'ज्योति', or: 'ଜ୍ୟୋତି', enCanonical: 'Jyoti' },
  dipti: { hi: 'दीप्ति', or: 'ଦୀପ୍ତି', enCanonical: 'Dipti' },
  trupti: { hi: 'तृप्ति', or: 'ତୃପ୍ତି', enCanonical: 'Trupti' },
  nibedita: { hi: 'निवेदिता', or: 'ନିବେଦିତା', enCanonical: 'Nibedita' },
  pragyan: { hi: 'प्रज्ञा', or: 'ପ୍ରଜ୍ଞା', enCanonical: 'Pragyan' },
  prangya: { hi: 'प्रज्ञा', or: 'ପ୍ରଜ୍ଞା', enCanonical: 'Prangya' },
  gitanjali: { hi: 'गीतांजलि', or: 'ଗୀତାଞ୍ଜଳି', enCanonical: 'Gitanjali' },
  tapati: { hi: 'तपती', or: 'ତପତୀ', enCanonical: 'Tapati' },
  kalyani: { hi: 'कल्याणी', or: 'କଲ୍ୟାଣୀ', enCanonical: 'Kalyani' },
  binod: { hi: 'विनोद', or: 'ବିନୋଦ', enCanonical: 'Binod' },
  pramod: { hi: 'प्रमोद', or: 'ପ୍ରମୋଦ', enCanonical: 'Pramod' },
  subodh: { hi: 'सुबोध', or: 'ସୁବୋଧ', enCanonical: 'Subodh' },
  prabodh: { hi: 'प्रबोध', or: 'ପ୍ରବୋଧ', enCanonical: 'Prabodh' },
  anshuman: { hi: 'अंशुमान', or: 'ଅଂଶୁମାନ', enCanonical: 'Anshuman' },
  himanshu: { hi: 'हिमांशु', or: 'ହିମାଂଶୁ', enCanonical: 'Himanshu' },
  sudhanshu: { hi: 'सुधांशु', or: 'ସୁଧାଂଶୁ', enCanonical: 'Sudhanshu' },
  priyadarshi: { hi: 'प्रियदर्शी', or: 'ପ୍ରିୟଦର୍ଶୀ', enCanonical: 'Priyadarshi' },
  sukanta: { hi: 'सुकान्त', or: 'ସୁକାନ୍ତ', enCanonical: 'Sukanta' },
  prasant: { hi: 'प्रशांत', or: 'ପ୍ରଶାନ୍ତ', enCanonical: 'Prasant' },
  prashant: { hi: 'प्रशांत', or: 'ପ୍ରଶାନ୍ତ', enCanonical: 'Prashant' },
  sushant: { hi: 'सुशांत', or: 'ସୁଶାନ୍ତ', enCanonical: 'Sushant' },
  basant: { hi: 'बसंत', or: 'ବସନ୍ତ', enCanonical: 'Basant' },
  basanta: { hi: 'बसंत', or: 'ବସନ୍ତ', enCanonical: 'Basanta' },
  hemant: { hi: 'हेमंत', or: 'ହେମନ୍ତ', enCanonical: 'Hemant' },
  hemanta: { hi: 'हेमंत', or: 'ହେମନ୍ତ', enCanonical: 'Hemanta' },
  jayant: { hi: 'जयंत', or: 'ଜୟନ୍ତ', enCanonical: 'Jayant' },
  dhirendra: { hi: 'धीरेन्द्र', or: 'ଧୀରେନ୍ଦ୍ର', enCanonical: 'Dhirendra' },
  narendra: { hi: 'नरेन्द्र', or: 'ନରେନ୍ଦ୍ର', enCanonical: 'Narendra' },
  surendra: { hi: 'सुरेन्द्र', or: 'ସୁରେନ୍ଦ୍ର', enCanonical: 'Surendra' },
  jitendra: { hi: 'जितेन्द्र', or: 'ଜିତେନ୍ଦ୍ର', enCanonical: 'Jitendra' },
  dharmendra: { hi: 'धर्मेन्द्र', or: 'ଧର୍ମେନ୍ଦ୍ର', enCanonical: 'Dharmendra' },
  upendra: { hi: 'उपेन्द्र', or: 'ଉପେନ୍ଦ୍ର', enCanonical: 'Upendra' },
  rajendra: { hi: 'राजेन्द्र', or: 'ରାଜେନ୍ଦ୍ର', enCanonical: 'Rajendra' },
  gajendra: { hi: 'गजेन्द्र', or: 'ଗଜେନ୍ଦ୍ର', enCanonical: 'Gajendra' },
  mahendra: { hi: 'महेंद्र', or: 'ମହେନ୍ଦ୍ର', enCanonical: 'Mahendra' },
  rabindra: { hi: 'रवींद्र', or: 'ରବୀନ୍ଦ୍ର', enCanonical: 'Rabindra' },
  devendra: { hi: 'देवेन्द्र', or: 'ଦେବେନ୍ଦ୍ର', enCanonical: 'Devendra' },
  bipin: { hi: 'बिपिन', or: 'ବିପିନ', enCanonical: 'Bipin' },
  nabin: { hi: 'नवीन', or: 'ନବୀନ', enCanonical: 'Nabin' },
  pravin: { hi: 'प्रवीण', or: 'ପ୍ରବୀଣ', enCanonical: 'Pravin' },
  kumar: { hi: 'कुमार', or: 'କୁମାର', enCanonical: 'Kumar' },
  chandra: { hi: 'चंद्र', or: 'ଚନ୍ଦ୍ର', enCanonical: 'Chandra' },
  prasad: { hi: 'प्रसाद', or: 'ପ୍ରସାଦ', enCanonical: 'Prasad' },
  nath: { hi: 'नाथ', or: 'ନାଥ', enCanonical: 'Nath' },
  lal: { hi: 'लाल', or: 'ଲାଲ', enCanonical: 'Lal' },
  mani: { hi: 'मणि', or: 'ମଣି', enCanonical: 'Mani' },
  mohan: { hi: 'मोहन', or: 'ମୋହନ', enCanonical: 'Mohan' },
  sundar: { hi: 'सुंदर', or: 'ସୁନ୍ଦର', enCanonical: 'Sundar' },
  kanta: { hi: 'कांत', or: 'କାନ୍ତ', enCanonical: 'Kanta' },
  charan: { hi: 'चरण', or: 'ଚରଣ', enCanonical: 'Charan' },
  bhushan: { hi: 'भूषण', or: 'ଭୂଷଣ', enCanonical: 'Bhushan' },
  sekhar: { hi: 'शेखर', or: 'ଶେଖର', enCanonical: 'Sekhar' },
  shekhar: { hi: 'शेखर', or: 'ଶେଖର', enCanonical: 'Shekhar' },
  bandhu: { hi: 'बंधु', or: 'ବନ୍ଧୁ', enCanonical: 'Bandhu' },
  gour: { hi: 'गौर', or: 'ଗୌର', enCanonical: 'Gour' },
  goura: { hi: 'गौर', or: 'ଗୌର', enCanonical: 'Goura' },
  hari: { hi: 'हरि', or: 'ହରି', enCanonical: 'Hari' },
  harish: { hi: 'हरीश', or: 'ହରୀଶ', enCanonical: 'Harish' },
  jagat: { hi: 'जगत', or: 'ଜଗତ', enCanonical: 'Jagat' },
  narayan: { hi: 'नारायण', or: 'ନାରାୟଣ', enCanonical: 'Narayan' },
  padmanav: { hi: 'पद्मनाभ', or: 'ପଦ୍ମନାଭ', enCanonical: 'Padmanav' },
  padmanabha: { hi: 'पद्मनाभ', or: 'ପଦ୍ମନାଭ', enCanonical: 'Padmanabha' },
  srinivas: { hi: 'श्रीनिवास', or: 'ଶ୍ରୀନିବାସ', enCanonical: 'Srinivas' },
  srinibas: { hi: 'श्रीनिवास', or: 'ଶ୍ରୀନିବାସ', enCanonical: 'Srinibas' },
  biswaranjan: { hi: 'विश्वारंजन', or: 'ବିଶ୍ୱରଞ୍ଜନ', enCanonical: 'Biswaranjan' },
  manoranjan: { hi: 'मनोरंजन', or: 'ମନୋରଞ୍ଜନ', enCanonical: 'Manoranjan' },
  priyaranjan: { hi: 'प्रियरंजन', or: 'ପ୍ରିୟରଞ୍ଜନ', enCanonical: 'Priyaranjan' },
  soumyaranjan: { hi: 'सौम्यरंजन', or: 'ସୌମ୍ୟରଞ୍ଜନ', enCanonical: 'Soumyaranjan' },
  chittaranjan: { hi: 'चित्तरंजन', or: 'ଚିତ୍ତରଞ୍ଜନ', enCanonical: 'Chittaranjan' },
  kanhu: { hi: 'कान्हू', or: 'କାହ୍ନୁ', enCanonical: 'Kanhu' },
  kanhucharan: { hi: 'कान्हूचरण', or: 'କାହ୍ନୁଚରଣ', enCanonical: 'Kanhucharan' },
  dinabandhu: { hi: 'दीनबंधु', or: 'ଦୀନବନ୍ଧୁ', enCanonical: 'Dinabandhu' },
  gopinath: { hi: 'गोपीनाथ', or: 'ଗୋପୀନାଥ', enCanonical: 'Gopinath' },
  radhanath: { hi: 'राधानाथ', or: 'ରାଧାନାଥ', enCanonical: 'Radhanath' },
  lokanath: { hi: 'लोकनाथ', or: 'ଲୋକନାଥ', enCanonical: 'Lokanath' },
  baidyanath: { hi: 'वैद्यनाथ', or: 'ବୈଦ୍ୟନାଥ', enCanonical: 'Baidyanath' },
  somnath: { hi: 'सोमनाथ', or: 'ସୋମନାଥ', enCanonical: 'Somnath' },
  kashinath: { hi: 'काशीनाथ', or: 'କାଶୀନାଥ', enCanonical: 'Kashinath' },
  balaram: { hi: 'बलराम', or: 'ବଳରାମ', enCanonical: 'Balaram' },
  abhimanyu: { hi: 'अभिमन्यु', or: 'ଅଭିମନ୍ୟୁ', enCanonical: 'Abhimanyu' },
  duryodhan: { hi: 'दुर्योधन', or: 'ଦୁର୍ଯ୍ୟୋଧନ', enCanonical: 'Duryodhan' },
  yudhisthir: { hi: 'युधिष्ठिर', or: 'ଯୁଧିଷ୍ଠିର', enCanonical: 'Yudhisthir' },
  bhima: { hi: 'भीम', or: 'ଭୀମ', enCanonical: 'Bhima' },
  arjun: { hi: 'अर्जुन', or: 'ଅର୍ଜୁନ', enCanonical: 'Arjun' },
  nakula: { hi: 'नकुल', or: 'ନକୁଳ', enCanonical: 'Nakula' },
  sahadev: { hi: 'सहदेव', or: 'ସହଦେବ', enCanonical: 'Sahadev' },
  karna: { hi: 'कर्ण', or: 'କର୍ଣ୍ଣ', enCanonical: 'Karna' },
  bhisma: { hi: 'भीष्म', or: 'ଭୀଷ୍ମ', enCanonical: 'Bhisma' },
  drona: { hi: 'द्रोण', or: 'ଦ୍ରୋଣ', enCanonical: 'Drona' },
  kripa: { hi: 'कृपा', or: 'କୃପା', enCanonical: 'Kripa' },
  vidura: { hi: 'विदुर', or: 'ବିଦୁର', enCanonical: 'Vidura' },
  sanjaya: { hi: 'संजय', or: 'ସଞ୍ଜୟ', enCanonical: 'Sanjaya' },
  sanjay: { hi: 'संजय', or: 'ସଞ୍ଜୟ', enCanonical: 'Sanjay' },
  dhritarastra: { hi: 'धृतराष्ट्र', or: 'ଧୃତରାଷ୍ଟ୍ର', enCanonical: 'Dhritarastra' },
  gandhari: { hi: 'गांधारी', or: 'ଗାନ୍ଧାରୀ', enCanonical: 'Gandhari' },
  kunti: { hi: 'कुंती', or: 'କୁନ୍ତୀ', enCanonical: 'Kunti' },
  draupadi: { hi: 'द्रौपदी', or: 'ଦ୍ରୌପଦୀ', enCanonical: 'Draupadi' },

  // --- Popular Pan-India Modern First Names & Surnames ---
  rahul: { hi: 'राहुल', or: 'ରାହୁଲ', enCanonical: 'Rahul' },
  rohit: { hi: 'रोहित', or: 'ରୋହିତ', enCanonical: 'Rohit' },
  rohan: { hi: 'रोहन', or: 'ରୋହନ', enCanonical: 'Rohan' },
  aarav: { hi: 'आरव', or: 'ଆରବ', enCanonical: 'Aarav' },
  arav: { hi: 'आरव', or: 'ଆରବ', enCanonical: 'Arav' },
  aditya: { hi: 'आदित्य', or: 'ଆଦିତ୍ୟ', enCanonical: 'Aditya' },
  aryan: { hi: 'आर्यन', or: 'ଆର୍ଯ୍ୟନ', enCanonical: 'Aryan' },
  ayush: { hi: 'आयुष', or: 'ଆୟୁଷ', enCanonical: 'Ayush' },
  aayush: { hi: 'आयुष', or: 'ଆୟୁଷ', enCanonical: 'Aayush' },
  ishaan: { hi: 'ईशान', or: 'ଈଶାନ', enCanonical: 'Ishaan' },
  ishan: { hi: 'ईशान', or: 'ଈଶାନ', enCanonical: 'Ishan' },
  vihaan: { hi: 'विहान', or: 'ବିହାନ', enCanonical: 'Vihaan' },
  karan: { hi: 'करण', or: 'କରଣ', enCanonical: 'Karan' },
  nikhil: { hi: 'निखिल', or: 'ନିଖିଳ', enCanonical: 'Nikhil' },
  varun: { hi: 'वरुण', or: 'ବରୁଣ', enCanonical: 'Varun' },
  vivek: { hi: 'विवेक', or: 'ବିବେକ', enCanonical: 'Vivek' },
  vikram: { hi: 'विक्रम', or: 'ବିକ୍ରମ', enCanonical: 'Vikram' },
  gaurav: { hi: 'गौरव', or: 'ଗୌରବ', enCanonical: 'Gaurav' },
  saurabh: { hi: 'सौरभ', or: 'ସୌରଭ', enCanonical: 'Saurabh' },
  ankit: { hi: 'अंकित', or: 'ଅଙ୍କିତ', enCanonical: 'Ankit' },
  subham: { hi: 'शुभम', or: 'ଶୁଭମ', enCanonical: 'Subham' },
  shubham: { hi: 'शुभम', or: 'ଶୁଭମ', enCanonical: 'Shubham' },
  ananya: { hi: 'अनन्या', or: 'ଅନନ୍ୟା', enCanonical: 'Ananya' },
  riya: { hi: 'रिया', or: 'ରିୟା', enCanonical: 'Riya' },
  priya: { hi: 'प्रिया', or: 'ପ୍ରିୟା', enCanonical: 'Priya' },
  sneha: { hi: 'स्नेहा', or: 'ସ୍ନେହା', enCanonical: 'Sneha' },
  kavya: { hi: 'काव्या', or: 'କାବ୍ୟା', enCanonical: 'Kavya' },
  neha: { hi: 'नेहा', or: 'ନେହା', enCanonical: 'Neha' },
  swati: { hi: 'स्वाति', or: 'ସ୍ୱାତୀ', enCanonical: 'Swati' },
  shreya: { hi: 'श्रेया', or: 'ଶ୍ରେୟା', enCanonical: 'Shreya' },
  divya: { hi: 'दिव्या', or: 'ଦିବ୍ୟା', enCanonical: 'Divya' },
  nisha: { hi: 'निशा', or: 'ନିଶା', enCanonical: 'Nisha' },
  meera: { hi: 'मीरा', or: 'ମୀରା', enCanonical: 'Meera' },
  isha: { hi: 'ईशा', or: 'ଈଶା', enCanonical: 'Isha' },
  khushi: { hi: 'खुशी', or: 'ଖୁସି', enCanonical: 'Khushi' },
  sakshi: { hi: 'साक्षी', or: 'ସାକ୍ଷୀ', enCanonical: 'Sakshi' },
  patel: { hi: 'पटेल', or: 'ପଟେଲ', enCanonical: 'Patel' },
  reddy: { hi: 'रेड्डी', or: 'ରେଡ୍ଡୀ', enCanonical: 'Reddy' },
  nair: { hi: 'नायर', or: 'ନାୟର', enCanonical: 'Nair' },
  iyer: { hi: 'अय्यर', or: 'ଆୟର', enCanonical: 'Iyer' },
  menon: { hi: 'मेनन', or: 'ମେନନ', enCanonical: 'Menon' },
  pillai: { hi: 'पिल्लई', or: 'ପିଲ୍ଲାଇ', enCanonical: 'Pillai' },
  deshmukh: { hi: 'देशमुख', or: 'ଦେଶମୁଖ', enCanonical: 'Deshmukh' },
  kulkarni: { hi: 'कुलकर्णी', or: 'କୁଲକର୍ଣ୍ଣୀ', enCanonical: 'Kulkarni' },
  chauhan: { hi: 'चौहान', or: 'ଚୌହାନ', enCanonical: 'Chauhan' },
  rathore: { hi: 'राठौड़', or: 'ରାଠୋର', enCanonical: 'Rathore' },
  bansal: { hi: 'बंसल', or: 'ବନ୍ସଲ', enCanonical: 'Bansal' },
  mittal: { hi: 'मित्तल', or: 'ମିତ୍ତଲ', enCanonical: 'Mittal' },
  mehta: { hi: 'मेहता', or: 'ମେହେତା', enCanonical: 'Mehta' },
  jain: { hi: 'जैन', or: 'ଜୈନ', enCanonical: 'Jain' },
  kaur: { hi: 'कौर', or: 'କୌର', enCanonical: 'Kaur' },
  mukherjee: { hi: 'मुखर्जी', or: 'ମୁଖାର୍ଜୀ', enCanonical: 'Mukherjee' },
  banerjee: { hi: 'बनर्जी', or: 'ବାନାର୍ଜୀ', enCanonical: 'Banerjee' },
  chatterjee: { hi: 'चटर्जी', or: 'ଚାଟାର୍ଜୀ', enCanonical: 'Chatterjee' },
  bose: { hi: 'बोस', or: 'ବୋଷ', enCanonical: 'Bose' },

  // --- More names from all over India and abroad (checked spellings) ---
  abdul: { hi: 'अब्दुल', or: 'ଅବଦୁଲ', enCanonical: 'Abdul' },
  kalam: { hi: 'कलाम', or: 'କଲାମ', enCanonical: 'Kalam' },
  avul: { hi: 'अवुल', or: 'ଅବୁଲ', enCanonical: 'Avul' },
  pakir: { hi: 'पकीर', or: 'ପକୀର', enCanonical: 'Pakir' },
  jainulabdeen: { hi: 'जैनुलाब्दीन', or: 'ଜୈନୁଲାବଦୀନ', enCanonical: 'Jainulabdeen' },
  mohammed: { hi: 'मोहम्मद', or: 'ମହମ୍ମଦ', enCanonical: 'Mohammed' },
  mohammad: { hi: 'मोहम्मद', or: 'ମହମ୍ମଦ', enCanonical: 'Mohammad' },
  muhammad: { hi: 'मुहम्मद', or: 'ମୁହମ୍ମଦ', enCanonical: 'Muhammad' },
  mohd: { hi: 'मोहम्मद', or: 'ମହମ୍ମଦ', enCanonical: 'Mohd.' },
  ahmed: { hi: 'अहमद', or: 'ଅହମଦ', enCanonical: 'Ahmed' },
  ahmad: { hi: 'अहमद', or: 'ଅହମଦ', enCanonical: 'Ahmad' },
  ali: { hi: 'अली', or: 'ଅଲୀ', enCanonical: 'Ali' },
  khan: { hi: 'ख़ान', or: 'ଖାନ', enCanonical: 'Khan' },
  hussain: { hi: 'हुसैन', or: 'ହୁସେନ', enCanonical: 'Hussain' },
  hussein: { hi: 'हुसैन', or: 'ହୁସେନ', enCanonical: 'Hussein' },
  rahman: { hi: 'रहमान', or: 'ରହମାନ', enCanonical: 'Rahman' },
  rafi: { hi: 'रफ़ी', or: 'ରଫି', enCanonical: 'Rafi' },
  shaikh: { hi: 'शेख़', or: 'ସେଖ', enCanonical: 'Shaikh' },
  sheikh: { hi: 'शेख़', or: 'ସେଖ', enCanonical: 'Sheikh' },
  modi: { hi: 'मोदी', or: 'ମୋଦୀ', enCanonical: 'Modi' },
  gandhi: { hi: 'गांधी', or: 'ଗାନ୍ଧୀ', enCanonical: 'Gandhi' },
  nehru: { hi: 'नेहरू', or: 'ନେହେରୁ', enCanonical: 'Nehru' },
  subhas: { hi: 'सुभाष', or: 'ସୁଭାଷ', enCanonical: 'Subhas' },
  lata: { hi: 'लता', or: 'ଲତା', enCanonical: 'Lata' },
  mangeshkar: { hi: 'मंगेशकर', or: 'ମଙ୍ଗେଶକର', enCanonical: 'Mangeshkar' },
  chopra: { hi: 'चोपड़ा', or: 'ଚୋପ୍ରା', enCanonical: 'Chopra' },
  sachin: { hi: 'सचिन', or: 'ସଚିନ', enCanonical: 'Sachin' },
  tendulkar: { hi: 'तेंदुलकर', or: 'ତେନ୍ଦୁଲକର', enCanonical: 'Tendulkar' },
  virat: { hi: 'विराट', or: 'ବିରାଟ', enCanonical: 'Virat' },
  kohli: { hi: 'कोहली', or: 'କୋହଲି', enCanonical: 'Kohli' },
  aishwarya: { hi: 'ऐश्वर्या', or: 'ଐଶ୍ୱର୍ଯ୍ୟା', enCanonical: 'Aishwarya' },
  rai: { hi: 'राय', or: 'ରାୟ', enCanonical: 'Rai' },
  ghoshal: { hi: 'घोषाल', or: 'ଘୋଷାଲ', enCanonical: 'Ghoshal' },
  raj: { hi: 'राज', or: 'ରାଜ', enCanonical: 'Raj' },
  rao: { hi: 'राव', or: 'ରାଓ', enCanonical: 'Rao' },
  naidu: { hi: 'नायडू', or: 'ନାଇଡୁ', enCanonical: 'Naidu' },
  sinha: { hi: 'सिन्हा', or: 'ସିହ୍ନା', enCanonical: 'Sinha' },
  thakur: { hi: 'ठाकुर', or: 'ଠାକୁର', enCanonical: 'Thakur' },
  sen: { hi: 'सेन', or: 'ସେନ', enCanonical: 'Sen' },
  dey: { hi: 'दे', or: 'ଦେ', enCanonical: 'Dey' },
  john: { hi: 'जॉन', or: 'ଜନ', enCanonical: 'John' },
  smith: { hi: 'स्मिथ', or: 'ସ୍ମିଥ', enCanonical: 'Smith' },
  david: { hi: 'डेविड', or: 'ଡେଭିଡ', enCanonical: 'David' },
  joseph: { hi: 'जोसेफ़', or: 'ଜୋସେଫ', enCanonical: 'Joseph' },
  mary: { hi: 'मैरी', or: 'ମେରି', enCanonical: 'Mary' },
  thomas: { hi: 'थॉमस', or: 'ଥୋମାସ', enCanonical: 'Thomas' },
  george: { hi: 'जॉर्ज', or: 'ଜର୍ଜ', enCanonical: 'George' },
  peter: { hi: 'पीटर', or: 'ପିଟର', enCanonical: 'Peter' },
  james: { hi: 'जेम्स', or: 'ଜେମ୍ସ', enCanonical: 'James' },
  michael: { hi: 'माइकल', or: 'ମାଇକେଲ', enCanonical: 'Michael' },
  babu: { hi: 'बाबू', or: 'ବାବୁ', enCanonical: 'Babu' },
  raju: { hi: 'राजू', or: 'ରାଜୁ', enCanonical: 'Raju' },
  ravi: { hi: 'रवि', or: 'ରବି', enCanonical: 'Ravi' },
  sonali: { hi: 'सोनाली', or: 'ସୋନାଲୀ', enCanonical: 'Sonali' },
};

// The long list of common names; a name already written above keeps its spelling.
for (const line of COMMON_NAMES.split('\n')) {
  const [latin, hi, or] = line.trim().split('|');
  if (!latin || !hi) continue;
  for (const key of latin.split(',')) {
    if (/^[a-z]+$/.test(key) && !Object.prototype.hasOwnProperty.call(NAME_DICTIONARY, key)) {
      NAME_DICTIONARY[key] = { hi, or: or || odiaNasals(devanagariToOdia(hi)) };
    }
  }
}

// Build reverse indexes for Hindi and Odia lookup
const HINDI_MAP = new Map<string, { en: string; hi: string; or: string }>();
const ODIA_MAP = new Map<string, { en: string; hi: string; or: string }>();

for (const [key, val] of Object.entries(NAME_DICTIONARY)) {
  const en = val.enCanonical || (key.charAt(0).toUpperCase() + key.slice(1));
  const entry = { en, hi: val.hi, or: val.or };
  // The first spelling of a name is the usual one (Sunita before Suneeta).
  if (!HINDI_MAP.has(val.hi)) HINDI_MAP.set(val.hi, entry);
  if (!ODIA_MAP.has(val.or)) ODIA_MAP.set(val.or, entry);
  const noViramaOr = val.or.replace(/୍$/u, '');
  if (noViramaOr !== val.or && !ODIA_MAP.has(noViramaOr)) {
    ODIA_MAP.set(noViramaOr, entry);
  }
}

// Check if string contains Devanagari script
function isDevanagariStr(s: string): boolean {
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (c >= 0x0900 && c <= 0x097f) return true;
  }
  return false;
}

// Check if string contains Odia script
function isOdiaStr(s: string): boolean {
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (c >= 0x0b00 && c <= 0x0b7f) return true;
  }
  return false;
}

/**
 * Phonetic transliterator from Roman script (English) to Devanagari
 * Used as fallback when a name is not present in the canonical dictionary.
 */
function phoneticEnglishToDevanagari(text: string): string {
  const s = text.toLowerCase().trim();
  if (!s) return '';

  const CONSONANT_MAP: Record<string, string> = {
    ck: 'क',
    ksh: 'क्ष',
    gny: 'ज्ञ',
    dny: 'ज्ञ',
    gya: 'ज्ञा',
    shh: 'ष',
    chh: 'छ',
    kh: 'ख',
    gh: 'घ',
    ch: 'च',
    jh: 'झ',
    th: 'थ',
    dh: 'ध',
    ph: 'फ',
    bh: 'भ',
    sh: 'श',
    wh: 'व',
    ng: 'ंग',
    ny: 'न्य',
    k: 'क',
    g: 'ग',
    c: 'क',
    j: 'ज',
    z: 'ज़',
    t: 'त',
    d: 'द',
    n: 'न',
    p: 'प',
    f: 'फ',
    b: 'ब',
    m: 'म',
    y: 'य',
    r: 'र',
    l: 'ल',
    v: 'व',
    w: 'व',
    s: 'स',
    h: 'ह',
    q: 'क',
    x: 'क्स',
  };

  const VOWEL_INDEP: Record<string, string> = {
    aai: 'आई',
    aau: 'आऊ',
    aa: 'आ',
    ee: 'ई',
    oo: 'ऊ',
    ai: 'ऐ',
    au: 'औ',
    ou: 'औ',
    ae: 'ए',
    a: 'अ',
    i: 'इ',
    u: 'उ',
    e: 'ए',
    o: 'ओ',
  };

  const VOWEL_MATRA: Record<string, string> = {
    aai: 'ाई',
    aau: 'ाऊ',
    aa: 'ा',
    ee: 'ी',
    oo: 'ू',
    ai: 'ै',
    au: 'ौ',
    ou: 'ौ',
    ae: 'े',
    a: '', // Inherent vowel
    i: 'ि',
    u: 'ु',
    e: 'े',
    o: 'ो',
  };

  let out = '';
  let i = 0;
  let prevWasConsonant = false;

  while (i < s.length) {
    let matchedVowel = '';
    for (const v of ['aai', 'aau', 'aa', 'ee', 'oo', 'ai', 'au', 'ou', 'ae', 'a', 'i', 'u', 'e', 'o']) {
      if (s.startsWith(v, i)) {
        matchedVowel = v;
        break;
      }
    }

    if (matchedVowel) {
      const atWordEnd = i + matchedVowel.length >= s.length || !/[a-z]/.test(s[i + matchedVowel.length]);
      if (prevWasConsonant && atWordEnd && i >= 2 && matchedVowel === 'a') {
        // Indian names say a final -a long: Lata -> लता, Kavita -> कविता.
        // (A final -i stays short: Ravi -> रवि, Hari -> हरि.)
        out += 'ा';
      } else if (prevWasConsonant && atWordEnd && i >= 3 && matchedVowel === 'i' && !/(?:[^a]t|jal|sh?m)$/.test(s.slice(0, i))) {
        // Longer names in -i mostly end long (Priyadarshini, Vaishnavi, Chaudhari);
        // -ti after a consonant or i, -jali and -mi stay short (Kirti, Anjali, Rashmi).
        out += 'ी';
      } else if (prevWasConsonant) {
        out += VOWEL_MATRA[matchedVowel];
      } else {
        out += VOWEL_INDEP[matchedVowel];
      }
      prevWasConsonant = false;
      i += matchedVowel.length;
      continue;
    }

    let matchedConsonant = '';
    for (const c of ['ck', 'ksh', 'gny', 'dny', 'gya', 'shh', 'chh', 'kh', 'gh', 'ch', 'jh', 'th', 'dh', 'ph', 'bh', 'sh', 'wh', 'ng', 'ny', 'k', 'g', 'c', 'j', 'z', 't', 'd', 'n', 'p', 'f', 'b', 'm', 'y', 'r', 'l', 'v', 'w', 's', 'h', 'q', 'x']) {
      if (s.startsWith(c, i)) {
        if (c === 'ng' && i === 0) continue;
        // "Gyan" begins with ज्ञा; inside a name it is plain ग्य (Bhagya -> भाग्य).
        if (c === 'gya' && i !== 0) continue;
        matchedConsonant = c;
        break;
      }
    }

    if (matchedConsonant === 'y' && prevWasConsonant && i >= 2 && (i + 1 >= s.length || !/[a-z]/.test(s[i + 1]))) {
      // A final -y after a consonant is a long i: Reddy -> रेड्डी, Pinky -> पिंकी.
      out += 'ी';
      prevWasConsonant = false;
      i += 1;
      continue;
    }

    if (matchedConsonant) {
      if (prevWasConsonant && matchedConsonant !== 'ng') {
        out += '्';
      }
      out += CONSONANT_MAP[matchedConsonant];
      prevWasConsonant = matchedConsonant !== 'gya';
      i += matchedConsonant.length;
      continue;
    }

    const ch = s[i];
    if (ch === ' ' || ch === '-' || ch === '.') {
      out += ch;
      prevWasConsonant = false;
    } else {
      out += ch;
      prevWasConsonant = false;
    }
    i++;
  }

  return (
    out
      // The nasal before a consonant is written with a dot in Hindi: रंजन, चंद्र.
      .replace(/न्(?=[कखगघचछजझटठडढतथदधशस])/g, 'ं')
      .replace(/म्(?=[पफबभ])/g, 'ं')
      // Two consonants side by side in English mostly hide an "a": Namdev -> नामदेव, Alka -> अलका.
      .replace(/([मलवबभ])्(?=[कखगघचजटठडतदधशसह])/g, '$1')
      .replace(/(?<=.)(व)्(?=र)/g, '$1')
      // Harshad -> हर्षद, Trishna -> तृष्णा (but Darshan -> दर्शन).
      .replace(/(?<![दप])र्श/g, 'र्ष')
      .replace(/श्न/g, 'ष्ण')
      .replace(/([क-ह])्रिष्ण/g, '$1ृष्ण')
      // Girish -> गिरीश; Birendra ends in -endra, never -endraa.
      .replace(/िश$/, 'ीश')
      .replace(/([ेीि]ंद्र)ा$/, '$1')
  );
}

// Check if string contains any non-Devanagari/non-Odia Indic Brahmic script
// (Bengali 0980, Gurmukhi 0A00, Gujarati 0A80, Tamil 0B80, Telugu 0C00, Kannada 0C80, Malayalam 0D00)
function containsOtherIndicScript(s: string): boolean {
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (
      (c >= 0x0980 && c <= 0x0aff) ||
      (c >= 0x0b80 && c <= 0x0d7f)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Converts Odia or any Unicode ISCII-aligned Brahmic script (Bengali, Assamese, Gujarati,
 * Gurmukhi, Tamil, Telugu, Kannada, Malayalam) into canonical Devanagari (0900..097F).
 */
export function anyIndicToDevanagari(input: string): string {
  if (!input) return '';
  let out = '';
  for (const ch of Array.from(input)) {
    const c = ch.charCodeAt(0);
    if (c >= 0x0900 && c <= 0x097f) {
      out += ch;
      continue;
    }
    // Odia special characters outside direct 1:1 offset
    if (ch === 'ଡ଼') { out += 'ड'; continue; }
    if (ch === 'ଢ଼') { out += 'ढ'; continue; }
    if (ch === 'ୟ') { out += 'य'; continue; }
    if (ch === 'ୱ') { out += 'व'; continue; }
    if (ch === 'ଳ') { out += 'ल'; continue; }
    if (ch === 'କ୍ଷ') { out += 'क्ष'; continue; }
    // Bengali/Assamese specials
    if (ch === 'ৎ') { out += 'त्'; continue; }
    if (ch === 'য়') { out += 'य'; continue; }
    if (ch === 'ড়') { out += 'ड'; continue; }
    if (ch === 'ঢ়') { out += 'ढ'; continue; }
    if (ch === 'ৰ' || ch === 'ৱ') { out += ch === 'ৰ' ? 'र' : 'व'; continue; }
    // Tamil specials
    if (ch === 'ழ') { out += 'ळ'; continue; }
    if (ch === 'ற') { out += 'र'; continue; }
    if (ch === 'ன') { out += 'न'; continue; }

    // Parallel ISCII-aligned Unicode Brahmic blocks: 0980..0D7F (each 0x80 block mirrors 0900..097F)
    if (c >= 0x0980 && c <= 0x0d7f) {
      let offset = c & 0x7f;
      // Normalize Dravidian short e/o vowels & matras to standard Devanagari e/o
      if (offset === 0x0e) offset = 0x0f;
      else if (offset === 0x12) offset = 0x13;
      else if (offset === 0x46) offset = 0x47;
      else if (offset === 0x4a) offset = 0x4b;
      if (offset >= 0x01 && offset <= 0x7f) {
        out += String.fromCharCode(0x0900 + offset);
        continue;
      }
    }
    out += ch;
  }
  // Clean nukta combinations produced from Odia/Bengali
  return out
    .replace(/ड\u093c/g, 'ड')
    .replace(/ढ\u093c/g, 'ढ')
    .replace(/य\u093c/g, 'य');
}

const DEVA_CONSONANT_ROMAN: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'd', 'ढ़': 'dh', 'फ़': 'f',
};

const DEVA_VOWEL_ROMAN: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
};

const DEVA_MATRA_ROMAN: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};

/**
 * Converts a Devanagari name token into natural Title-Case English (e.g. राहुल -> Rahul, अनन्या -> Ananya).
 */
export function devanagariToEnglish(token: string): string {
  if (!token) return '';
  if (HINDI_MAP.has(token)) return HINDI_MAP.get(token)!.en;

  const chars = Array.from(token.normalize('NFC'));
  let rom = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = i + 1 < chars.length ? chars[i + 1] : '';

    // Consonant + nukta
    if (next === '़' && DEVA_CONSONANT_ROMAN[ch + next]) {
      const base = DEVA_CONSONANT_ROMAN[ch + next];
      const after = i + 2 < chars.length ? chars[i + 2] : '';
      i += 1;
      if (after === '्') {
        rom += base;
        i += 1;
      } else if (DEVA_MATRA_ROMAN[after] !== undefined) {
        rom += base + DEVA_MATRA_ROMAN[after];
        i += 1;
      } else {
        const isWordEnd = i === chars.length - 1;
        rom += base + (isWordEnd && chars.length > 2 ? '' : 'a');
      }
      continue;
    }

    if (DEVA_CONSONANT_ROMAN[ch]) {
      const base = DEVA_CONSONANT_ROMAN[ch];
      if (next === '्') {
        rom += base;
        i += 1;
      } else if (DEVA_MATRA_ROMAN[next] !== undefined) {
        rom += base + DEVA_MATRA_ROMAN[next];
        i += 1;
      } else {
        // Natural Indian name word-final schwa deletion (e.g. रोहन -> Rohan, आरव -> Arav)
        const isWordEnd = i === chars.length - 1;
        const prevWasVirama = i >= 1 && chars[i - 1] === '्';
        rom += base + (isWordEnd && chars.length > 2 && !prevWasVirama ? '' : 'a');
      }
      continue;
    }

    if (DEVA_VOWEL_ROMAN[ch]) {
      rom += i === 0 && ch === 'आ' ? 'aa' : DEVA_VOWEL_ROMAN[ch];
      continue;
    }

    if (ch === 'ं' || ch === 'ँ') {
      const nextRom = DEVA_CONSONANT_ROMAN[next] || '';
      rom += nextRom.startsWith('p') || nextRom.startsWith('b') || nextRom.startsWith('m') ? 'm' : 'n';
      continue;
    }
    if (ch === 'ः') {
      rom += 'h';
      continue;
    }
    const code = ch.charCodeAt(0);
    if (code >= 0x0966 && code <= 0x096f) {
      rom += String(code - 0x0966);
      continue;
    }
    if (ch !== '्' && ch !== '़') {
      rom += ch;
    }
  }

  if (!rom) return token;
  return rom.charAt(0).toUpperCase() + rom.slice(1);
}

/**
 * Transliterates a single name token (e.g. "Abhijit", "राहुल", "ଅଭିଜିତ", "অভিজিৎ", "రవి")
 */
// English letter names, for initials like "A.P.J." -> ए.पी.जे. / ଏ.ପି.ଜେ.
const LETTER_NAMES: Record<string, { hi: string; or: string }> = {
  a: { hi: 'ए', or: 'ଏ' }, b: { hi: 'बी', or: 'ବି' }, c: { hi: 'सी', or: 'ସି' },
  d: { hi: 'डी', or: 'ଡି' }, e: { hi: 'ई', or: 'ଇ' }, f: { hi: 'एफ़', or: 'ଏଫ' },
  g: { hi: 'जी', or: 'ଜି' }, h: { hi: 'एच', or: 'ଏଚ' }, i: { hi: 'आई', or: 'ଆଇ' },
  j: { hi: 'जे', or: 'ଜେ' }, k: { hi: 'के', or: 'କେ' }, l: { hi: 'एल', or: 'ଏଲ' },
  m: { hi: 'एम', or: 'ଏମ' }, n: { hi: 'एन', or: 'ଏନ' }, o: { hi: 'ओ', or: 'ଓ' },
  p: { hi: 'पी', or: 'ପି' }, q: { hi: 'क्यू', or: 'କ୍ୟୁ' }, r: { hi: 'आर', or: 'ଆର' },
  s: { hi: 'एस', or: 'ଏସ' }, t: { hi: 'टी', or: 'ଟି' }, u: { hi: 'यू', or: 'ୟୁ' },
  v: { hi: 'वी', or: 'ଭି' }, w: { hi: 'डब्ल्यू', or: 'ଡବ୍ଲ୍ୟୁ' }, x: { hi: 'एक्स', or: 'ଏକ୍ସ' },
  y: { hi: 'वाई', or: 'ୱାଇ' }, z: { hi: 'ज़ेड', or: 'ଜେଡ' },
};

/**
 * Initials are spelt letter by letter: "A.P.J." / "A." always, and a short
 * all-capital token like "APJ" when the rest of the name has small letters.
 */
function initialsOf(token: string, nameHasLowercase: boolean): { hi: string; or: string } | null {
  let letters: string[] | null = null;
  if (/^(?:[A-Za-z]\.)+[A-Za-z]?\.?$/.test(token) || /^[A-Za-z]$/.test(token)) {
    letters = token.replace(/\./g, '').split('');
  } else if (nameHasLowercase && /^[A-Z]{2,4}$/.test(token) && !NAME_DICTIONARY[token.toLowerCase()]) {
    letters = token.split('');
  }
  if (!letters || letters.length === 0) return null;
  const parts = letters.map((ch) => LETTER_NAMES[ch.toLowerCase()]);
  if (parts.some((p) => !p)) return null;
  return {
    hi: parts.map((p) => `${p.hi}.`).join(''),
    or: parts.map((p) => `${p.or}.`).join(''),
  };
}

/** Second halves of Indian names, so their long vowels are right: Hansraj -> हंसराज. */
const NAME_ENDINGS: [string, string][] = [
  ['anjali', 'ांजलि'], ['anand', 'ानंद'], ['ansh', 'ांश'], ['ash', 'ाश'],
  ['krishnan', 'कृष्णन'], ['krishna', 'कृष्ण'], ['krushna', 'कृष्ण'], ['krishan', 'कृष्ण'],
  ['narayan', 'नारायण'], ['prasad', 'प्रसाद'], ['prakash', 'प्रकाश'], ['kumar', 'कुमार'], ['mohan', 'मोहन'],
  ['charan', 'चरण'], ['chandra', 'चंद्र'], ['ranjan', 'रंजन'], ['gopal', 'गोपाल'], ['eshwar', 'ेश्वर'], ['eswar', 'ेश्वर'],
  ['laxmi', 'लक्ष्मी'], ['lakshmi', 'लक्ष्मी'], ['shree', 'श्री'], ['shri', 'श्री'], ['sree', 'श्री'],
  ['priya', 'प्रिया'], ['kanta', 'कांता'], ['kant', 'कांत'], ['nath', 'नाथ'], ['lata', 'लता'], ['rani', 'रानी'],
  ['jeet', 'जीत'], ['jit', 'जीत'], ['deep', 'दीप'], ['veer', 'वीर'], ['vir', 'वीर'],
  ['raj', 'राज'], ['ram', 'राम'], ['lal', 'लाल'], ['dev', 'देव'], ['das', 'दास'], ['pal', 'पाल'], ['wal', 'वाल'], ['kar', 'कर'],
];

function compoundName(key: string): string | null {
  for (const [latin, deva] of NAME_ENDINGS) {
    if (!key.endsWith(latin) || key.length < latin.length + 3) continue;
    const stem = key.slice(0, -latin.length);
    const joins = /^[aeiou]/.test(latin);
    if (joins && /[aeiou]$/.test(stem)) continue;
    const first = NAME_DICTIONARY[stem]?.hi || phoneticEnglishToDevanagari(stem);
    if (joins && !/[क-ह]$/.test(first)) continue;
    return first + deva;
  }
  return null;
}

function transliterateToken(rawToken: string, nameHasLowercase = true): { hi: string; or: string; en: string } {
  const token = rawToken.trim();
  if (!token) return { en: '', hi: '', or: '' };

  const initials = /^[A-Za-z.]+$/.test(token) && !NAME_DICTIONARY[token.toLowerCase().replace(/[^a-z]/g, '')]
    ? initialsOf(token, nameHasLowercase)
    : null;
  if (initials) return { en: token, ...initials };

  // 1. If token is in Odia script
  if (isOdiaStr(token)) {
    const picked = rememberedByNative(token);
    if (picked) return { en: picked.en, hi: picked.hi || transliterateToken(picked.en).hi, or: token };
    if (ODIA_MAP.has(token)) {
      // What the user wrote stays as it is, letter for letter.
      return { ...ODIA_MAP.get(token)!, or: token };
    }
    const deva = anyIndicToDevanagari(token);
    if (HINDI_MAP.has(deva)) {
      const hit = HINDI_MAP.get(deva)!;
      return { en: hit.en, hi: hit.hi, or: token };
    }
    return {
      en: devanagariToEnglish(deva),
      hi: deva,
      or: token,
    };
  }

  // 2. If token is in Devanagari script
  if (isDevanagariStr(token)) {
    const picked = rememberedByNative(token);
    if (picked) return { en: picked.en, hi: token, or: picked.or || transliterateToken(picked.en).or };
    if (HINDI_MAP.has(token)) {
      return HINDI_MAP.get(token)!;
    }
    return {
      en: devanagariToEnglish(token),
      hi: token,
      or: odiaNasals(devanagariToOdia(token)),
    };
  }

  // 3. If token is in any other Indian Brahmic script (Bengali, Telugu, Tamil, Gujarati, Punjabi, Kannada, Malayalam)
  if (containsOtherIndicScript(token)) {
    const deva = anyIndicToDevanagari(token);
    if (HINDI_MAP.has(deva)) {
      return HINDI_MAP.get(deva)!;
    }
    return {
      en: devanagariToEnglish(deva),
      hi: deva,
      or: devanagariToOdia(deva),
    };
  }

  const cleanKey = token.toLowerCase().replace(/[^a-z]/g, '');

  // 3. A spelling the user picked before, then the dictionary
  const picked = /^[A-Za-z]+$/.test(token) ? rememberedSpelling(token) : undefined;
  if (NAME_DICTIONARY[cleanKey] || (picked?.hi && picked.or)) {
    const dict = NAME_DICTIONARY[cleanKey];
    return {
      en: token,
      hi: picked?.hi || dict.hi,
      // A Hindi spelling the user picked decides the Odia letters too.
      or: picked?.or || (picked?.hi && picked.hi !== dict?.hi ? odiaNasals(devanagariToOdia(picked.hi)) : dict.or),
    };
  }

  // 4. Phonetic fallback (clean trailing -garh suffix -> गढ़ / ଗଡ଼ for rural towns)
  let devanagari: string;
  let odia: string;
  const compound = compoundName(cleanKey);
  if (compound) {
    devanagari = compound;
    odia = odiaNasals(devanagariToOdia(compound));
  } else if (cleanKey.length > 4 && cleanKey.endsWith('garh')) {
    const stemHi = phoneticEnglishToDevanagari(cleanKey.slice(0, -4));
    const stemOr = devanagariToOdia(stemHi);
    devanagari = `${stemHi}गढ़`;
    odia = `${stemOr}ଗଡ଼`;
  } else {
    devanagari = phoneticEnglishToDevanagari(token);
    odia = odiaNasals(devanagariToOdia(devanagari));
  }

  // Odia refinement: surnames ending in 'da' like 'pada' often use 'ଡ଼ା'
  if (cleanKey.endsWith('da') && odia.endsWith('ଦା')) {
    odia = odia.slice(0, -2) + 'ଡ଼ା';
  }

  return {
    en: token,
    hi: picked?.hi || devanagari,
    or: picked?.or || (picked?.hi ? odiaNasals(devanagariToOdia(picked.hi)) : odia),
  };
}

/**
 * Main Trilingual Name Transliteration Engine
 *
 * Takes any user input (e.g. "Abhijit Parida" or "Dr. Soumya Ranjan Patnaik")
 * and returns perfectly mapped representations in English, Hindi, and Odia.
 */
export function transliterateName(fullName: string): TrilingualName {
  if (!fullName || !fullName.trim()) {
    return { en: '', hi: '', or: '' };
  }

  const trimmed = fullName.trim();
  const nameHasLowercase = /[a-z]/.test(trimmed);

  // Tokenize by spaces while preserving whitespace
  const tokens = trimmed.split(/(\s+)/);
  const enParts: string[] = [];
  const hiParts: string[] = [];
  const orParts: string[] = [];

  for (const part of tokens) {
    if (/^\s+$/.test(part)) {
      enParts.push(part);
      hiParts.push(part);
      orParts.push(part);
      continue;
    }

    const { en, hi, or } = transliterateToken(part, nameHasLowercase);
    enParts.push(en);
    hiParts.push(hi);
    orParts.push(or);
  }

  return {
    en: enParts.join(''),
    hi: hiParts.join(''),
    or: orParts.join(''),
  };
}

/**
 * Returns the localized native name for the active app language ('en' | 'hi' | 'or').
 *
 * Example:
 * getLocalizedNativeName('Abhijit Parida', 'or') => 'ଅଭିଜିତ୍ ପରିଡ଼ା'
 * getLocalizedNativeName('Abhijit Parida', 'hi') => 'अभिजीत परिडा'
 * getLocalizedNativeName('Abhijit Parida', 'en') => 'Abhijit Parida'
 */
export function getLocalizedNativeName(rawName: string, lang: 'en' | 'hi' | 'or'): string {
  if (!rawName) return '';
  const translit = transliterateName(rawName);
  if (lang === 'or') return translit.or || rawName;
  if (lang === 'hi') return translit.hi || rawName;
  return translit.en || rawName;
}

/**
 * Cleans spoken voice input (removing filler phrases like "My name is", "मेरा नाम ... है", "ମୋ ନାମ ... ଅଟେ")
 * from ANY spoken Indian/English language and converts the person's name directly into the active App Language!
 */
export function cleanAndConvertSpokenName(
  rawTranscript: string,
  targetLang: 'en' | 'hi' | 'or'
): string {
  const cleaned = cleanSpokenName(rawTranscript);
  return cleaned ? getLocalizedNativeName(cleaned, targetLang).slice(0, 80) : '';
}

/** The name alone: no "my name is", no commas, English words with a capital letter. */
export function cleanSpokenName(rawTranscript: string): string {
  if (!rawTranscript) return '';
  let cleaned = rawTranscript
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[।॥,!?;"'()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip common multilingual voice introduction prefixes
  const prefixPatterns = [
    /^(?:hello|hi|namaste|namaskar|pranam)\s+/i,
    /^(?:my\s+name\s+is|i\s+am|this\s+is|name\s+is|name)\s+/i,
    /^(?:mera\s+naam|मेरा\s+नाम|नाम\s+है|मेरा\s+नाम\s+है|नाम)\s+/i,
    /^(?:mo\s+nama|mora\s+nama|ମୋ\s+ନାମ|ମୋର\s+ନାମ|ନାମ)\s+/i,
    /^(?:amar\s+naam|আমার\s+নাম|माझं\s+नाव|माझे\s+नाव|મારું\s+નામ|నా\s+పేరు|என்\s+பெயர்)\s+/i,
  ];
  for (const rx of prefixPatterns) {
    cleaned = cleaned.replace(rx, '').trim();
  }

  // Strip trailing copula / polite fillers ("hai", "है", "ଅଟେ", "अछी")
  cleaned = cleaned
    .replace(/\s+(?:hai|he|hain|है|हैं|जी|ଅଟେ|ଅଛି|आहे|છે)$/i, '')
    .replace(/\.+$/g, '')
    .trim();

  if (!cleaned) return '';

  // Normalize Latin title-casing before transliteration
  if (/^[a-zA-Z.\s-]+$/.test(cleaned)) {
    cleaned = cleaned
      .split(/\s+/)
      .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
      .join(' ');
  }

  return cleaned;
}
