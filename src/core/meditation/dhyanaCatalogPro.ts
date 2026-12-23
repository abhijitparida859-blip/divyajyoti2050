import { calculateBirthChart, parseDateTimeWithTimezone } from '../jataka/kundali_engine';
import { resolveBirthTzOffset } from '../geo/birthTimeZone';
import type { PlanetName } from '../../types/jataka';
import type { VaultKundaliProfile } from '../commerce/entitlementService';
import type { OdishaCityLocation } from '../panjika/odia_calendar_engine';

export type AmbientSoundId = 'rain' | 'ganga' | 'forest' | 'tanpura' | 'bowl';
export type VisualizerThemeId = 'orb' | 'trataka' | 'sriyantra' | 'chakra';
export type QuickGoalId = 'stress_reset' | 'deep_sleep' | 'morning_brahma' | 'graha_shanti';

export const FREE_BREATH_IDS = new Set(['nadi-shodhana', 'bhramari', 'ujjayi', 'p478']);
export const FREE_SOUND_IDS = new Set(['om-136', 'schumann', 's528', 'gayatri-108']);

export interface AmbientSoundDef {
  id: AmbientSoundId;
  icon: string;
  accent: string;
  name: Record<'or' | 'hi' | 'en', string>;
  desc: Record<'or' | 'hi' | 'en', string>;
}

export const AMBIENT_LAYERS: AmbientSoundDef[] = [
  {
    id: 'rain',
    icon: '🌧️',
    accent: '#38BDF8',
    name: { or: 'ମନ୍ଦିର ଅଗଣା ବର୍ଷା', hi: 'मंदिर आँगन वर्षा', en: 'Courtyard Rain' },
    desc: { or: 'ଶାନ୍ତ ମନ ଓ ଯୋଗନିଦ୍ରା ପାଇଁ ସ୍ନିଗ୍ଧ ବର୍ଷା ଧ୍ୱନି।', hi: 'शांत मन व योगनिद्रा हेतु कोमल वर्षा नाद।', en: 'Soft rain on a temple courtyard, made by the app.' },
  },
  {
    id: 'ganga',
    icon: '🌊',
    accent: '#22D3EE',
    name: { or: 'ପବିତ୍ର ଗଙ୍ଗା ପ୍ରବାହ', hi: 'पावन गंगा प्रवाह', en: 'Sacred Ganga Flow' },
    desc: { or: 'ପ୍ରଶାନ୍ତ ନଦୀ ପ୍ରବାହର ଗଭୀର ଧ୍ୟାନ ତରଙ୍ଗ।', hi: 'शांत नदी धारा का गहन ध्यान नाद।', en: 'Rhythmic river current for deep meditative focus.' },
  },
  {
    id: 'forest',
    icon: '🌿',
    accent: '#34D399',
    name: { or: 'ହିମାଳୟ ବନ ପବନ', hi: 'हिमालय वन पवन', en: 'Himalayan Dawn Breeze' },
    desc: { or: 'ପ୍ରଭାତ ତପୋବନର ଶୀତଳ ବାୟୁ ଓ ପ୍ରଶାନ୍ତ ଧ୍ୱନି।', hi: 'प्रातः तपोवन की शीतल वायु व नीरव ध्वनि।', en: 'Gentle alpine breeze and serene dawn stillness.' },
  },
  {
    id: 'tanpura',
    icon: '🪕',
    accent: '#F59E0B',
    name: { or: 'ଶାସ୍ତ୍ରୀୟ ତାନପୁରା', hi: 'शास्त्रीय तानपुरा', en: 'Vedic Tanpura Sa-Pa' },
    desc: { or: 'ସା-ପା-ସା ତାନପୁରା, ମନ୍ତ୍ର ଓ ଜପ ପାଇଁ।', hi: 'सा-पा-सा तानपुरा, मंत्र व जप के लिए।', en: 'Sa-Pa-Sa tanpura drone for mantra and sitting.' },
  },
  {
    id: 'bowl',
    icon: '🔔',
    accent: '#A855F7',
    name: { or: 'ହିମାଳୟ କଂସା ଘଣ୍ଟି', hi: 'हिमालयी कांस्य पात्र', en: 'Himalayan Bowl' },
    desc: { or: 'କଂସା ପାତ୍ରର ମଧୁର ଗୁଞ୍ଜନ।', hi: 'कांसे के पात्र की मधुर गूँज।', en: 'The ring of a bronze singing bowl, made by the app.' },
  },
];

export interface VisualizerOptionDef {
  id: VisualizerThemeId;
  isFree: boolean;
  icon: string;
  name: Record<'or' | 'hi' | 'en', string>;
}

export const VISUALIZER_THEMES: VisualizerOptionDef[] = [
  { id: 'orb', isFree: true, icon: '🔮', name: { or: '୩ଡି ପ୍ରାଣ ମଣ୍ଡଳ', hi: '३डी प्राण मंडल', en: '3D Breath Orb' } },
  { id: 'trataka', isFree: false, icon: '🪔', name: { or: 'ତ୍ରାତକ ଦୀପ ଶିଖା', hi: 'त्राटक दीप शिखा', en: 'Trataka Flame' } },
  { id: 'sriyantra', isFree: false, icon: '🔯', name: { or: 'ଶ୍ରୀଯନ୍ତ୍ର ୩ଡି', hi: 'श्रीयंत्र ३डी', en: 'Sri Yantra 3D' } },
  { id: 'chakra', isFree: false, icon: '🌈', name: { or: 'ସପ୍ତ ଚକ୍ର ମେରୁଦଣ୍ଡ', hi: 'सप्त चक्र सुषुम्णा', en: '7-Chakra Spine' } },
];

export interface GrahaSoundPreset {
  id: string;
  graha: PlanetName;
  carrierHz: number;
  beatHz?: number;
  chakra: Record<'or' | 'hi' | 'en', string>;
  breathId: string;
  ambientId: AmbientSoundId;
  color: string;
  icon: string;
  name: Record<'or' | 'hi' | 'en', string>;
  mantra: Record<'or' | 'hi' | 'en', string>;
  benefit: Record<'or' | 'hi' | 'en', string>;
}

// One plan per graha: its mantra, a breath practice and a soft background (tradition: the mantras
// are the classical beej mantras). carrierHz / beatHz only tell the app's synthesiser what tone to
// play; no pitch is shown and no effect is claimed for it.
export const GRAHA_SOUND_PRESETS: GrahaSoundPreset[] = [
  {
    id: 'graha-surya',
    graha: 'Surya',
    carrierHz: 126.22,
    chakra: { or: 'ମଣିପୁର ଚକ୍ର • ସୂର୍ଯ୍ୟ', hi: 'मणिपुर चक्र • सूर्य', en: 'Manipura • Sun' },
    breathId: 'bhastrika',
    ambientId: 'tanpura',
    color: '#F59E0B',
    icon: '☀️',
    name: { or: 'ସୂର୍ଯ୍ୟ ଧ୍ୟାନ', hi: 'सूर्य ध्यान', en: 'Surya meditation' },
    mantra: { or: 'ଓଁ ଘୃଣି ସୂର୍ଯ୍ୟାୟ ନମଃ', hi: 'ॐ घृणि सूर्याय नमः', en: 'Om Ghrini Suryaya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ସୂର୍ଯ୍ୟ ଆତ୍ମବିଶ୍ୱାସ ଓ ତେଜର ଗ୍ରହ; ସକାଳେ ତାଙ୍କ ମନ୍ତ୍ର ସହ ବସନ୍ତୁ।', hi: 'परंपरा में सूर्य आत्मविश्वास और तेज के ग्रह हैं; सुबह उनके मंत्र के साथ बैठें।', en: 'In tradition the Sun stands for confidence and vigour; sit with its mantra in the morning.' },
  },
  {
    id: 'graha-chandra',
    graha: 'Chandra',
    carrierHz: 210.42,
    chakra: { or: 'ସ୍ୱାଧିଷ୍ଠାନ/ଆଜ୍ଞା • ଚନ୍ଦ୍ର', hi: 'स्वाधिष्ठान/आज्ञा • चंद्र', en: 'Swadhisthana • Moon' },
    breathId: 'sheetali',
    ambientId: 'ganga',
    color: '#38BDF8',
    icon: '🌙',
    name: { or: 'ଚନ୍ଦ୍ର ଧ୍ୟାନ', hi: 'चंद्र ध्यान', en: 'Chandra meditation' },
    mantra: { or: 'ଓଁ ସୋଂ ସୋମାୟ ନମଃ', hi: 'ॐ सों सोमाय नमः', en: 'Om Som Somaya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ଚନ୍ଦ୍ର ମନର ଗ୍ରହ; ସନ୍ଧ୍ୟାରେ ଶୀତଳ ଶ୍ୱାସ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में चंद्र मन के ग्रह हैं; शाम को शीतल श्वास के साथ उनका मंत्र जपें।', en: 'In tradition the Moon rules the mind; chant its mantra with a cooling breath in the evening.' },
  },
  {
    id: 'graha-mangala',
    graha: 'Mangala',
    carrierHz: 144.72,
    chakra: { or: 'ମୂଳାଧାର • ମଙ୍ଗଳ', hi: 'मूलाधार • मंगल', en: 'Muladhara • Mars' },
    breathId: 'ujjayi',
    ambientId: 'forest',
    color: '#EF4444',
    icon: '🔴',
    name: { or: 'ମଙ୍ଗଳ ଧ୍ୟାନ', hi: 'मंगल ध्यान', en: 'Mangala meditation' },
    mantra: { or: 'ଓଁ ଅଂ ଅଙ୍ଗାରକାୟ ନମଃ', hi: 'ॐ अं अंगारकाय नमः', en: 'Om Ang Angarakaya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ମଙ୍ଗଳ ସାହସର ଗ୍ରହ; ଉଜ୍ଜାୟୀ ଶ୍ୱାସ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में मंगल साहस के ग्रह हैं; उज्जायी श्वास के साथ उनका मंत्र जपें।', en: 'In tradition Mars stands for courage; chant its mantra with Ujjayi breath.' },
  },
  {
    id: 'graha-budha',
    graha: 'Budha',
    carrierHz: 141.27,
    chakra: { or: 'ବିଶୁଦ୍ଧ ଚକ୍ର • ବୁଧ', hi: 'विशुद्ध चक्र • बुध', en: 'Vishuddha • Mercury' },
    breathId: 'nadi-shodhana',
    ambientId: 'bowl',
    color: '#10B981',
    icon: '🟢',
    name: { or: 'ବୁଧ ଧ୍ୟାନ', hi: 'बुध ध्यान', en: 'Budha meditation' },
    mantra: { or: 'ଓଁ ବୁଂ ବୁଧାୟ ନମଃ', hi: 'ॐ बुं बुधाय नमः', en: 'Om Bum Budhaya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ବୁଧ ବୁଦ୍ଧି ଓ ବାଣୀର ଗ୍ରହ; ପଢ଼ିବା ପୂର୍ବରୁ ନାଡ଼ୀ ଶୋଧନ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में बुध बुद्धि और वाणी के ग्रह हैं; पढ़ाई से पहले नाड़ी शोधन के साथ उनका मंत्र जपें।', en: 'In tradition Mercury stands for intellect and speech; chant its mantra with Nadi Shodhana before study.' },
  },
  {
    id: 'graha-guru',
    graha: 'Guru',
    carrierHz: 183.58,
    chakra: { or: 'ଅନାହତ/ଆଜ୍ଞା • ବୃହସ୍ପତି', hi: 'अनाहत/आज्ञा • गुरु', en: 'Anahata • Jupiter' },
    breathId: 'dirgha',
    ambientId: 'tanpura',
    color: '#EAB308',
    icon: '🟡',
    name: { or: 'ଗୁରୁ ଧ୍ୟାନ', hi: 'गुरु ध्यान', en: 'Guru meditation' },
    mantra: { or: 'ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ', hi: 'ॐ बृं बृहस्पतये नमः', en: 'Om Brim Brihaspataye Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ଗୁରୁ ଜ୍ଞାନ ଓ କୃତଜ୍ଞତାର ଗ୍ରହ; ଦୀର୍ଘ ଶ୍ୱାସ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में गुरु ज्ञान और कृतज्ञता के ग्रह हैं; लंबी श्वास के साथ उनका मंत्र जपें।', en: 'In tradition Jupiter stands for wisdom and gratitude; chant its mantra with long, full breaths.' },
  },
  {
    id: 'graha-shukra',
    graha: 'Shukra',
    carrierHz: 221.23,
    chakra: { or: 'ଅନାହତ ଚକ୍ର • ଶୁକ୍ର', hi: 'अनाहत चक्र • शुक्र', en: 'Anahata • Venus' },
    breathId: 'sama-vritti',
    ambientId: 'ganga',
    color: '#EC4899',
    icon: '✨',
    name: { or: 'ଶୁକ୍ର ଧ୍ୟାନ', hi: 'शुक्र ध्यान', en: 'Shukra meditation' },
    mantra: { or: 'ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ', hi: 'ॐ शुं शुक्राय नमः', en: 'Om Shum Shukraya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ଶୁକ୍ର ପ୍ରେମ ଓ ମଧୁରତାର ଗ୍ରହ; ସମ ଶ୍ୱାସ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में शुक्र प्रेम और मधुरता के ग्रह हैं; सम श्वास के साथ उनका मंत्र जपें।', en: 'In tradition Venus stands for love and harmony; chant its mantra with even breathing.' },
  },
  {
    id: 'graha-shani',
    graha: 'Shani',
    carrierHz: 147.85,
    chakra: { or: 'ମୂଳାଧାର • ଶନି ଶାନ୍ତି', hi: 'मूलाधार • शनि शांति', en: 'Muladhara • Saturn' },
    breathId: 'p478',
    ambientId: 'rain',
    color: '#6366F1',
    icon: '🪐',
    name: { or: 'ଶନି ଧ୍ୟାନ', hi: 'शनि ध्यान', en: 'Shani meditation' },
    mantra: { or: 'ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ', hi: 'ॐ शं शनैश्चराय नमः', en: 'Om Sham Shanaischaraya Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ଶନି ଧୈର୍ଯ୍ୟର ଗ୍ରହ; ୪-୭-୮ ଶ୍ୱାସ ସହ ଧୀରେ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में शनि धैर्य के ग्रह हैं; ४-७-८ श्वास के साथ धीरे उनका मंत्र जपें।', en: 'In tradition Saturn stands for patience; chant its mantra slowly with 4-7-8 breathing.' },
  },
  {
    id: 'graha-rahu',
    graha: 'Rahu',
    carrierHz: 111.0,
    beatHz: 4.5,
    chakra: { or: 'ଆଜ୍ଞା • ରାହୁ', hi: 'आज्ञा • राहु', en: 'Ajna • Rahu' },
    breathId: 'bhramari',
    ambientId: 'rain',
    color: '#8B5CF6',
    icon: '🌑',
    name: { or: 'ରାହୁ ଧ୍ୟାନ', hi: 'राहु ध्यान', en: 'Rahu meditation' },
    mantra: { or: 'ଓଁ ରାଂ ରାହବେ ନମଃ', hi: 'ॐ रां राहवे नमः', en: 'Om Ram Rahave Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ ରାହୁ ଚଞ୍ଚଳ ମନ ସହ ଯୋଡ଼ା; ଭ୍ରାମରୀ ଗୁଞ୍ଜନ ସହ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में राहु चंचल मन से जुड़े हैं; भ्रामरी गुंजन के साथ उनका मंत्र जपें।', en: 'In tradition Rahu is tied to a restless mind; chant its mantra with Bhramari humming.' },
  },
  {
    id: 'graha-ketu',
    graha: 'Ketu',
    carrierHz: 136.1,
    beatHz: 6.3,
    chakra: { or: 'ସହସ୍ରାର • କେତୁ ମୌନ', hi: 'सहस्रार • केतु मौन', en: 'Sahasrara • Ketu' },
    breathId: 'nadi-shodhana',
    ambientId: 'bowl',
    color: '#A855F7',
    icon: '🕯️',
    name: { or: 'କେତୁ ଧ୍ୟାନ', hi: 'केतु ध्यान', en: 'Ketu meditation' },
    mantra: { or: 'ଓଁ କେଂ କେତବେ ନମଃ', hi: 'ॐ कें केतवे नमः', en: 'Om Kem Ketave Namah' },
    benefit: { or: 'ପରମ୍ପରାରେ କେତୁ ବୈରାଗ୍ୟର ଗ୍ରହ; ମୌନ ସାକ୍ଷୀ ଭାବରେ ତାଙ୍କ ମନ୍ତ୍ର ଜପନ୍ତୁ।', hi: 'परंपरा में केतु वैराग्य के ग्रह हैं; मौन साक्षी भाव से उनका मंत्र जपें।', en: 'In tradition Ketu stands for letting go; chant its mantra as a quiet witness.' },
  },
];

export interface GuidedDhyanaScript {
  id: QuickGoalId;
  defaultMinutes: number;
  breathId: string;
  soundId: string;
  ambientId?: AmbientSoundId;
  visualizer: VisualizerThemeId;
  title: Record<'or' | 'hi' | 'en', string>;
  subtitle: Record<'or' | 'hi' | 'en', string>;
  cues: Record<'or' | 'hi' | 'en', string[]>;
}

export const GUIDED_DHYANA_SCRIPTS: GuidedDhyanaScript[] = [
  {
    id: 'stress_reset',
    defaultMinutes: 5,
    breathId: 'p478',
    soundId: 's528',
    ambientId: 'rain',
    visualizer: 'orb',
    title: { or: '୫ ଶାନ୍ତ ମିନିଟ୍', hi: '५ शांत मिनट', en: '5 calm minutes' },
    subtitle: { or: '୪-୭-୮ ଶ୍ୱାସ + ମୈତ୍ରୀ ସ୍ୱର', hi: '४-७-८ श्वास + मैत्री स्वर', en: '4-7-8 breath + kindness tone' },
    cues: {
      or: [
        'ପିଠି ସିଧା, କାନ୍ଧ ଢିଲା। ତିନୋଟି ଧୀର ଶ୍ୱାସ ନିଅନ୍ତୁ।',
        'ପରଦାର ଗଣନା ସହ: ୪ ରେ ନିଅନ୍ତୁ, ୭ ଯାଏଁ ଧରନ୍ତୁ, ୮ ରେ ଛାଡ଼ନ୍ତୁ।',
        'ଧ୍ୟାନ ଭ୍ରୂମଧ୍ୟରେ ରଖନ୍ତୁ। ଭାବନା ଆସିଲେ ଯିବାକୁ ଦିଅନ୍ତୁ।',
      ],
      hi: [
        'पीठ सीधी, कंधे ढीले। तीन धीमी साँसें लें।',
        'स्क्रीन की गिनती के साथ: ४ में भरें, ७ तक रोकें, ८ में छोड़ें।',
        'ध्यान भौंहों के बीच रखें। विचार आएँ तो जाने दें।',
      ],
      en: [
        'Back straight, shoulders loose. Take three slow breaths.',
        'With the count on the screen: in for 4, hold for 7, out for 8.',
        'Keep your attention between the eyebrows and let thoughts pass by.',
      ],
    },
  },
  {
    id: 'deep_sleep',
    defaultMinutes: 15,
    breathId: 'dirgha',
    soundId: 's174',
    ambientId: 'rain',
    visualizer: 'trataka',
    title: { or: 'ଯୋଗନିଦ୍ରା ଗଭୀର ବିଶ୍ରାମ', hi: 'योगनिद्रा गहन विश्राम', en: 'Yoga Nidra Unwind' },
    subtitle: { or: 'ଧୀର ଶ୍ୱାସ + ବର୍ଷା, ଶେଷରେ ଧ୍ୱନି ଧୀରେ ବନ୍ଦ', hi: 'धीमी साँस + वर्षा, अंत में ध्वनि धीरे बंद', en: 'Slow breath + rain, sounds fade at the end' },
    cues: {
      or: [
        'ପିଠିରେ ଆରାମରେ ଶୁଅନ୍ତୁ। ପାଦରୁ ମୁଣ୍ଡ ଯାଏଁ ପ୍ରତି ଅଙ୍ଗ ଢିଲା କରନ୍ତୁ।',
        'ବର୍ଷାର ଶବ୍ଦ ଶୁଣନ୍ତୁ। ପ୍ରତି ଛାଡ଼ିବା ସହ ଶରୀରକୁ ଭାରୀ ହେବାକୁ ଦିଅନ୍ତୁ।',
        'ଗଣନା ଛାଡ଼ି ଆଖି ବନ୍ଦ ରଖନ୍ତୁ। ଶେଷରେ ଧ୍ୱନି ଆପେ ଧୀରେ ବନ୍ଦ ହେବ।',
      ],
      hi: [
        'पीठ के बल आराम से लेटें। पैर से सिर तक हर अंग ढीला छोड़ें।',
        'वर्षा की ध्वनि सुनें। हर छोड़ती साँस के साथ शरीर को भारी होने दें।',
        'गिनती छोड़ दें, आँखें बंद रखें। अंत में ध्वनि अपने आप धीरे बंद होगी।',
      ],
      en: [
        'Lie on your back. Loosen every part from the toes to the head.',
        'Listen to the rain. With every out-breath let the body grow heavy.',
        'Leave the count, keep your eyes closed. The sounds fade out by themselves at the end.',
      ],
    },
  },
  {
    id: 'morning_brahma',
    defaultMinutes: 10,
    breathId: 'nadi-shodhana',
    soundId: 'om-136',
    ambientId: 'ganga',
    visualizer: 'sriyantra',
    title: { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ ଏକାଗ୍ରତା', hi: 'ब्रह्म मुहूर्त एकाग्रता', en: 'Brahma Muhurta Focus' },
    subtitle: { or: 'ନାଡ଼ୀ ଶୋଧନ + ଓଁକାର ସ୍ୱର', hi: 'नाड़ी शोधन + ओंकार स्वर', en: 'Nadi Shodhana + Om drone' },
    cues: {
      or: [
        'ପୂର୍ବ କିମ୍ବା ଉତ୍ତରକୁ ମୁହଁ କରି ସିଧା ବସନ୍ତୁ। ଡାହାଣ ହାତ ନାକ ପାଖରେ, ବାମ ହାତ ଆଣ୍ଠୁରେ।',
        'ବାମରୁ ନିଅନ୍ତୁ, ଡାହାଣରୁ ଛାଡ଼ନ୍ତୁ; ପର ଥର ଓଲଟା। କେଉଁ ନାକପୁଡ଼ା, ପରଦାରେ ଲେଖାଯାଏ।',
        'ଧ୍ୟାନ ଭ୍ରୂମଧ୍ୟରେ ରଖି ଆଜିର ସଂକଳ୍ପ ମନେ ମନେ ଦୋହରାନ୍ତୁ।',
      ],
      hi: [
        'पूर्व या उत्तर की ओर मुँह करके सीधे बैठें। दायाँ हाथ नाक के पास, बायाँ घुटने पर।',
        'बायीं से भरें, दायीं से छोड़ें; अगले दौर में उल्टा। कौन-सी नासिका, स्क्रीन पर लिखा आता है।',
        'ध्यान भौंहों के बीच रखें और आज का संकल्प मन में दोहराएँ।',
      ],
      en: [
        'Sit tall facing east or north. Right hand by the nose, left hand on the knee.',
        'In through the left, out through the right; the next round the other way. The screen names the nostril.',
        'Keep your attention between the eyebrows and repeat today’s resolve in your mind.',
      ],
    },
  },
  {
    id: 'graha_shanti',
    defaultMinutes: 10,
    breathId: 'bhramari',
    soundId: 'gayatri-108',
    ambientId: 'tanpura',
    visualizer: 'chakra',
    title: { or: 'କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୟାନ', hi: 'कुण्डली ग्रह-शांति ध्यान', en: 'Kundali Graha Shanti' },
    subtitle: { or: 'କୁଣ୍ଡଳୀ ବା ଆଜିର ନକ୍ଷତ୍ର ଅନୁସାରେ', hi: 'कुण्डली या आज के नक्षत्र के अनुसार', en: 'From your Kundali or today’s Nakshatra' },
    cues: {
      or: [
        'ଆପଣଙ୍କ ଗ୍ରହର ସ୍ୱର ଶୁଣନ୍ତୁ ଏବଂ ତାଙ୍କ ମନ୍ତ୍ର ଧୀରେ ଦୋହରାନ୍ତୁ।',
        'ପରଦାର ଗଣନା ସହ ଶ୍ୱାସ ନିଅନ୍ତୁ; ମନ୍ତ୍ର ଛାଡ଼ିବା ବେଳେ ଜପନ୍ତୁ।',
        'ପ୍ରତି ମନ୍ତ୍ର ସହ ଶାନ୍ତି ଓ ସ୍ଥିରତା ପାଇଁ ପ୍ରାର୍ଥନା କରନ୍ତୁ।',
      ],
      hi: [
        'अपने ग्रह का स्वर सुनें और उनका मंत्र धीरे-धीरे दोहराएँ।',
        'स्क्रीन की गिनती के साथ साँस लें; मंत्र छोड़ते समय जपें।',
        'हर मंत्र के साथ शांति और स्थिरता की प्रार्थना करें।',
      ],
      en: [
        'Listen to the tone for your graha and repeat its mantra softly.',
        'Breathe with the count on the screen; say the mantra on the out-breath.',
        'With each mantra pray for peace and steadiness.',
      ],
    },
  },
];

export interface KundaliDhyanaMatch {
  source: 'vault_chart' | 'live_panchanga';
  nativeName?: string;
  rashiOrMoon?: string;
  primaryGraha: PlanetName;
  preset: GrahaSoundPreset;
  shadbalaRatio?: number;
}

export function computeKundaliDhyanaMatch(
  vaultProfile: VaultKundaliProfile | undefined,
  activeLocation: OdishaCityLocation,
  fallbackGraha: string = 'Chandra'
): KundaliDhyanaMatch {
  if (vaultProfile && vaultProfile.dob) {
    try {
      // The birth clock is read in the birth place's own offset (Indian War Time, zones abroad),
      // never in the phone's time zone.
      const tob = (vaultProfile.tob || '').slice(0, 5);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(vaultProfile.dob) || !/^\d{2}:\d{2}$/.test(tob)) throw new Error('incomplete birth details');
      // A chart only from the real birth place: never the city of the top bar in its place.
      if (!Number.isFinite(vaultProfile.lat) || !Number.isFinite(vaultProfile.lon)) throw new Error('no birth place');
      const tz = resolveBirthTzOffset(
        {
          timezone: vaultProfile.tz ?? 5.5,
          tzName: vaultProfile.tzName,
          latitude: vaultProfile.lat,
          longitude: vaultProfile.lon,
          birthClock: vaultProfile.birthClock,
        },
        vaultProfile.dob,
        tob
      );
      const dt = parseDateTimeWithTimezone(vaultProfile.dob, tob, tz);
      const chart = calculateBirthChart(
        vaultProfile.nativeName || 'Native',
        dt,
        vaultProfile.lat,
        vaultProfile.lon,
        vaultProfile.locName || activeLocation.nameEn,
        vaultProfile.gender || 'male',
        tz
      );
      const weakestGraha: PlanetName = chart.shadbala.weakestPlanet || 'Chandra';
      const weakestInfo = chart.shadbala.planets[weakestGraha];
      const ratioVal = weakestInfo && weakestInfo.requiredRupas > 0
        ? weakestInfo.totalRupas / weakestInfo.requiredRupas
        : (weakestInfo?.strengthPercentage ?? 80) / 100;
      const preset = GRAHA_SOUND_PRESETS.find(g => g.graha === weakestGraha) ?? GRAHA_SOUND_PRESETS[1];
      return {
        source: 'vault_chart',
        nativeName: vaultProfile.nativeName,
        rashiOrMoon: chart.planets.Chandra?.sign,
        primaryGraha: weakestGraha,
        preset,
        shadbalaRatio: Number(ratioVal.toFixed(2)),
      };
    } catch {
      /* fallback cleanly */
    }
  }
  const preset = GRAHA_SOUND_PRESETS.find(g => g.graha === fallbackGraha) ?? GRAHA_SOUND_PRESETS[1];
  return {
    source: 'live_panchanga',
    primaryGraha: preset.graha,
    preset,
  };
}
