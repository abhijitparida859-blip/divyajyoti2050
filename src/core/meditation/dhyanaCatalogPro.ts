import { calculateBirthChart } from '../jataka/kundali_engine';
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
    desc: { or: 'ଶାନ୍ତ ମନ ଓ ଯୋଗନିଦ୍ରା ପାଇଁ ସ୍ନିଗ୍ଧ ବର୍ଷା ଧ୍ୱନି।', hi: 'शांत मन व योगनिद्रा हेतु कोमल वर्षा नाद।', en: 'Warm soothing rainfall synthesis for quiet unwind.' },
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
    desc: { or: '୧୩୬.୧ Hz ସା-ପା-ସା ସ୍ତରର ମନ୍ତ୍ର ସାଧନା ନାଦ।', hi: '१३६.१ Hz सा-पा-सा मंत्र व जप तानपुरा।', en: 'Harmonic Sa-Pa-Sa classical drone for mantra and sitting.' },
  },
  {
    id: 'bowl',
    icon: '🔔',
    accent: '#A855F7',
    name: { or: 'ହିମାଳୟ କଂସା ଘଣ୍ଟି', hi: 'हिमालयी कांस्य पात्र', en: 'Himalayan Bowl' },
    desc: { or: 'ମଧୁର କଂସା-ପାତ୍ର ଅନୁନାଦ ଓ ଆଜ୍ଞା ଚକ୍ର ସ୍ଥିରତା।', hi: 'मधुर कांस्य-पात्र अनुनाद व आज्ञा चक्र एकाग्रता।', en: 'Overtones of hammered Himalayan bronze singing bowls.' },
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

export const GRAHA_SOUND_PRESETS: GrahaSoundPreset[] = [
  {
    id: 'graha-surya',
    graha: 'Surya',
    carrierHz: 126.22,
    chakra: { or: 'ମଣିପୁର ଚକ୍ର • ସୂର୍ଯ୍ୟ', hi: 'मणिपुर चक्र • सूर्य', en: 'Manipura • Sun (126.22 Hz)' },
    breathId: 'bhastrika',
    ambientId: 'tanpura',
    color: '#F59E0B',
    icon: '☀️',
    name: { or: 'ସୂର୍ଯ୍ୟ କସ୍ମିକ୍ ସ୍ୱର', hi: 'सूर्य कॉस्मिक स्वर', en: 'Surya Solar Resonance' },
    mantra: { or: 'ଓଁ ଘୃଣି ସୂର୍ଯ୍ୟାୟ ନମଃ', hi: 'ॐ घृणि सूर्याय नमः', en: 'Om Ghrini Suryaya Namah' },
    benefit: { or: 'ଆତ୍ମବିଶ୍ୱାସ, ସ୍ପଷ୍ଟ ନିଷ୍ପତ୍ତି ଓ ପ୍ରଭାତ ତେଜ ବୃଦ୍ଧି କରେ।', hi: 'आत्मविश्वास, स्पष्ट निर्णय व प्रातः तेज बढ़ाता है।', en: 'Supports inner willpower, clarity, and morning vitality.' },
  },
  {
    id: 'graha-chandra',
    graha: 'Chandra',
    carrierHz: 210.42,
    chakra: { or: 'ସ୍ୱାଧିଷ୍ଠାନ/ଆଜ୍ଞା • ଚନ୍ଦ୍ର', hi: 'स्वाधिष्ठान/आज्ञा • चंद्र', en: 'Swadhisthana • Moon (210.42 Hz)' },
    breathId: 'sheetali',
    ambientId: 'ganga',
    color: '#38BDF8',
    icon: '🌙',
    name: { or: 'ଚନ୍ଦ୍ର ଶୀତଳ ଶାନ୍ତି ନାଦ', hi: 'चंद्र शीतल शांति नाद', en: 'Chandra Lunar Calm' },
    mantra: { or: 'ଓଁ ସୋଂ ସୋମାୟ ନମଃ', hi: 'ॐ सों सोमाय नमः', en: 'Om Som Somaya Namah' },
    benefit: { or: 'ମାନସିକ ଅସ୍ଥିରତା, ଅତି ଚିନ୍ତା ଓ କ୍ରୋଧ ଶାନ୍ତ କରିବାରେ ସହାୟକ।', hi: 'मानसिक अस्थिरता, अति चिंता व भावनात्मक तनाव शांत करता है।', en: 'Soothes emotional turbulence, restlessness, and evening tension.' },
  },
  {
    id: 'graha-mangala',
    graha: 'Mangala',
    carrierHz: 144.72,
    chakra: { or: 'ମୂଳାଧାର • ମଙ୍ଗଳ', hi: 'मूलाधार • मंगल', en: 'Muladhara • Mars (144.72 Hz)' },
    breathId: 'ujjayi',
    ambientId: 'forest',
    color: '#EF4444',
    icon: '🔴',
    name: { or: 'ମଙ୍ଗଳ ଧୈର୍ଯ୍ୟ ଓ ସ୍ଥିରତା', hi: 'मंगल धैर्य व स्थिरता', en: 'Mangala Courage Tone' },
    mantra: { or: 'ଓଁ ଅଂ ଅଙ୍ଗାରକାୟ ନମଃ', hi: 'ॐ अं अंगारकाय नमः', en: 'Om Ang Angarakaya Namah' },
    benefit: { or: 'ଆବେଗ ନିୟନ୍ତ୍ରଣ ଓ ଶାନ୍ତ ଦୃଢ଼ ସଂକଳ୍ପ ଶକ୍ତି ଜାଗ୍ରତ କରେ।', hi: 'आवेग नियंत्रण व शांत दृढ़ संकल्प शक्ति जागृत करता है।', en: 'Channels restlessness into calm courage and grounded steadiness.' },
  },
  {
    id: 'graha-budha',
    graha: 'Budha',
    carrierHz: 141.27,
    chakra: { or: 'ବିଶୁଦ୍ଧ ଚକ୍ର • ବୁଧ', hi: 'विशुद्ध चक्र • बुध', en: 'Vishuddha • Mercury (141.27 Hz)' },
    breathId: 'nadi-shodhana',
    ambientId: 'bowl',
    color: '#10B981',
    icon: '🟢',
    name: { or: 'ବୁଧ ବୁଦ୍ଧି ଓ ଏକାଗ୍ରତା', hi: 'बुध बुद्धि व एकाग्रता', en: 'Budha Clarity Tone' },
    mantra: { or: 'ଓଁ ବୁଂ ବୁଧାୟ ନମଃ', hi: 'ॐ बुं बुधाय नमः', en: 'Om Bum Budhaya Namah' },
    benefit: { or: 'ବିଦ୍ୟାର୍ଥୀ ଓ କାର୍ଯ୍ୟରତ ସାଧକଙ୍କ ସ୍ପଷ୍ଟ ଚିନ୍ତନ ପାଇଁ ଉପଯୋଗୀ।', hi: 'विद्यार्थियों व कार्यरत साधकों की स्पष्ट एकाग्रता हेतु उपयोगी।', en: 'Supports balanced intellect, calm focus, and mindful study.' },
  },
  {
    id: 'graha-guru',
    graha: 'Guru',
    carrierHz: 183.58,
    chakra: { or: 'ଅନାହତ/ଆଜ୍ଞା • ବୃହସ୍ପତି', hi: 'अनाहत/आज्ञा • गुरु', en: 'Anahata • Jupiter (183.58 Hz)' },
    breathId: 'dirgha',
    ambientId: 'tanpura',
    color: '#EAB308',
    icon: '🟡',
    name: { or: 'ଗୁରୁ ପ୍ରଜ୍ଞା ଓ କୃତଜ୍ଞତା', hi: 'गुरु प्रज्ञा व कृतज्ञता', en: 'Guru Wisdom Tone' },
    mantra: { or: 'ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ', hi: 'ॐ बृं बृहस्पतये नमः', en: 'Om Brim Brihaspataye Namah' },
    benefit: { or: 'ଧାର୍ମିକ ଶାନ୍ତି, ସତ୍‌ବୁଦ୍ଧି ଓ ହୃଦୟରେ କୃତଜ୍ଞତା ଭାବ ବଢ଼ାଏ।', hi: 'आध्यात्मिक शांति, सद्बुद्धि व हृदय में कृतज्ञता भाव जगाता है।', en: 'Deepens gratitude, balanced judgment, and serene optimism.' },
  },
  {
    id: 'graha-shukra',
    graha: 'Shukra',
    carrierHz: 221.23,
    chakra: { or: 'ଅନାହତ ଚକ୍ର • ଶୁକ୍ର', hi: 'अनाहत चक्र • शुक्र', en: 'Anahata • Venus (221.23 Hz)' },
    breathId: 'sama-vritti',
    ambientId: 'ganga',
    color: '#EC4899',
    icon: '✨',
    name: { or: 'ଶୁକ୍ର ପ୍ରେମ ଓ ସୌହାର୍ଦ୍ଦ୍ୟ', hi: 'शुक्र प्रेम व सौहार्द', en: 'Shukra Harmony Tone' },
    mantra: { or: 'ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ', hi: 'ॐ शुं शुक्राय नमः', en: 'Om Shum Shukraya Namah' },
    benefit: { or: 'ସମ୍ପର୍କରେ ମଧୁରତା, କ୍ଷମା ଓ ଆଭ୍ୟନ୍ତରୀଣ ପ୍ରସନ୍ନତା ଆଣେ।', hi: 'संबंधों में मधुरता, क्षमा व आंतरिक प्रसन्नता लाता है।', en: 'Cultivates heart harmony, empathy, and gentle repose.' },
  },
  {
    id: 'graha-shani',
    graha: 'Shani',
    carrierHz: 147.85,
    chakra: { or: 'ମୂଳାଧାର • ଶନି ଶାନ୍ତି', hi: 'मूलाधार • शनि शांति', en: 'Muladhara • Saturn (147.85 Hz)' },
    breathId: 'p478',
    ambientId: 'rain',
    color: '#6366F1',
    icon: '🪐',
    name: { or: 'ଶନି ଗଭୀର ଧୈର୍ଯ୍ୟ ଓ ବିଶ୍ରାମ', hi: 'शनि गहन धैर्य व विश्राम', en: 'Shani Grounding Calm' },
    mantra: { or: 'ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ', hi: 'ॐ शं शनैश्चराय नमः', en: 'Om Sham Shanaischaraya Namah' },
    benefit: { or: 'ଭୟ, ଦୀର୍ଘକାଳୀନ ମାନସିକ ଚାପ ଓ ଶନି ଶାନ୍ତି ଧ୍ୟାନ ପାଇଁ ଶ୍ରେଷ୍ଠ।', hi: 'भय, दीर्घकालिक मानसिक तनाव व शनि शांति ध्यान हेतु उत्तम।', en: 'Eases heavy tension and anchors patience during demanding transits.' },
  },
  {
    id: 'graha-rahu',
    graha: 'Rahu',
    carrierHz: 111.0,
    beatHz: 4.5,
    chakra: { or: 'ଆଜ୍ଞା ଥେଟା • ରାହୁ ଶାନ୍ତି', hi: 'आज्ञा थीटा • राहु शांति', en: 'Ajna Theta • Rahu (111+4.5 Hz)' },
    breathId: 'bhramari',
    ambientId: 'rain',
    color: '#8B5CF6',
    icon: '🌑',
    name: { or: 'ରାହୁ ବିଭ୍ରାନ୍ତି ମୁକ୍ତି ଥେଟା', hi: 'राहु भ्रम-मुक्ति थीटा', en: 'Rahu Stillness Theta' },
    mantra: { or: 'ଓଁ ରାଂ ରାହବେ ନମଃ', hi: 'ॐ रां राहवे नमः', en: 'Om Ram Rahave Namah' },
    benefit: { or: 'ଅଧିକ ଚିନ୍ତା ଓ ମନର ଚଞ୍ଚଳତା କମାଇ ନିରବ ଧ୍ୟାନରେ ରଖେ।', hi: 'अत्यधिक विचारों व मन की चंचलता को शांत कर स्थिर करता है।', en: 'Quiets racing thoughts and scatters mental fog via gentle theta pulse.' },
  },
  {
    id: 'graha-ketu',
    graha: 'Ketu',
    carrierHz: 136.1,
    beatHz: 6.3,
    chakra: { or: 'ସହସ୍ରାର • କେତୁ ମୌନ', hi: 'सहस्रार • केतु मौन', en: 'Sahasrara • Ketu (136.1 Hz)' },
    breathId: 'nadi-shodhana',
    ambientId: 'bowl',
    color: '#A855F7',
    icon: '🕯️',
    name: { or: 'କେତୁ ନିଶ୍ଚଳ ମୌନ ନାଦ', hi: 'केतु निश्चल मौन नाद', en: 'Ketu Silent Witness' },
    mantra: { or: 'ଓଁ କେଂ କେତବେ ନମଃ', hi: 'ॐ कें केतवे नमः', en: 'Om Kem Ketave Namah' },
    benefit: { or: 'ଅନାସକ୍ତ ସାକ୍ଷୀ ଭାବ, ତ୍ରାତକ ଓ ଗଭୀର ମୌନ ପାଇଁ ସହାୟକ।', hi: 'अनासक्त साक्षी भाव, त्राटक व गहन मौन हेतु सहायक।', en: 'Encourages detached witnessing and deep contemplative stillness.' },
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
    title: { or: '୫-ମିନିଟ୍ ଚିନ୍ତା ଶାନ୍ତି', hi: '५-मिनट तनाव शांति', en: '5-Min Stress Reset' },
    subtitle: { or: '୪-୭-୮ ପ୍ରାଣାୟାମ + ୫୨୮ Hz', hi: '४-७-८ प्राणायाम + ५२८ Hz', en: '4-7-8 Breath + 528 Hz Calm' },
    cues: {
      or: [
        'ମେରୁଦଣ୍ଡ ସଳଖ ରଖି କାନ୍ଧକୁ ଢିଲା କରନ୍ତୁ — ତିନୋଟି ଧୀର ନିଃଶ୍ୱାସ।',
        'ନାକ ଦେଇ ୪ ସେକେଣ୍ଡ ଶ୍ୱାସ ନେଇ ୭ ସେକେଣ୍ଡ ରଖନ୍ତୁ ଓ ୮ ସେକେଣ୍ଡ ଛାଡ଼ନ୍ତୁ।',
        'ଭ୍ରୂମଧ୍ୟରେ ପ୍ରଶାନ୍ତ ସୁନେଲି ଜ୍ୟୋତି କଳ୍ପନା କରି ମନକୁ ନିଶ୍ଚଳ ରଖନ୍ତୁ।',
      ],
      hi: [
        'रीढ़ सीधी रखकर कंधों को ढीला छोड़ें — तीन शांत गहरी सांसें लें।',
        'नासिका से ४ सेकंड सांस भरें, ७ सेकंड रोकें और ८ सेकंड में बाहर छोड़ें।',
        'भ्रूमध्य में शांत स्वर्ण ज्योति का ध्यान कर मन को निश्चल रखें।',
      ],
      en: [
        'Lengthen your spine and drop your shoulders — settle with three unhurried breaths.',
        'Inhale gently for 4s, hold softly for 7s, and sigh out smoothly for 8s.',
        'Rest your awareness between the eyebrows and allow thoughts to pass by.',
      ],
    },
  },
  {
    id: 'deep_sleep',
    defaultMinutes: 15,
    breathId: 'sama-vritti',
    soundId: 's174',
    ambientId: 'rain',
    visualizer: 'trataka',
    title: { or: 'ଯୋଗନିଦ୍ରା ଗଭୀର ବିଶ୍ରାମ', hi: 'योगनिद्रा गहन विश्राम', en: 'Yoga Nidra Unwind' },
    subtitle: { or: 'ଶୟନ ଫେଡ୍-ଆଉଟ୍ + ବର୍ଷା ନାଦ', hi: 'शयन फेड-आउट + वर्षा नाद', en: 'Auto-Fade Sleep Timer + Rain' },
    cues: {
      or: [
        'ଶବାସନରେ ଆରାମରେ ଶୋଇ ପାଦରୁ ମସ୍ତକ ପର୍ଯ୍ୟନ୍ତ ପ୍ରତି ଅଙ୍ଗକୁ ଢିଲା କରନ୍ତୁ।',
        'ବର୍ଷାର ସ୍ନିଗ୍ଧ ଶବ୍ଦ ସହ ପ୍ରତି ନିଃଶ୍ୱାସରେ ଶରୀରର ଥକ୍କାପଣ ଛାଡ଼ି ଦିଅନ୍ତୁ।',
        'ଧ୍ୱନି ଧୀରେ ଧୀରେ ମନ୍ଦ ହେବ — ଆଖି ବନ୍ଦ କରି ଶାନ୍ତ ନିଦ୍ରାରେ ପ୍ରବେଶ କରନ୍ତୁ।',
      ],
      hi: [
        'शवासन में आराम से लेटकर पैर से मस्तक तक प्रत्येक अंग शिथिल करें।',
        'वर्षा की कोमल ध्वनि के साथ हर श्वास में दिन की थकान छोड़ दें।',
        'ध्वनि धीरे-धीरे मंद होकर शांत होगी — नेत्र बंद कर सुखद विश्राम करें।',
      ],
      en: [
        'Lie comfortably in Shavasana and soften from your toes up to your forehead.',
        'With every exhale inside the rain soundscape, release tension into the earth.',
        'Audio fades automatically as the session closes so your rest remains unbroken.',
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
    subtitle: { or: 'ନାଡ଼ୀ ଶୋଧନ + ୧୩୬.୧ Hz ଓଁକାର', hi: 'नाड़ी शोधन + १३६.१ Hz ओंकार', en: 'Nadi Shodhana + 136.1 Hz Om' },
    cues: {
      or: [
        'ପୂର୍ବ କିମ୍ବା ଉତ୍ତର ଦିଗକୁ ମୁହଁ କରି ନାସିକା ବିଷ୍ଣୁ ମୁଦ୍ରାରେ ବସନ୍ତୁ।',
        'ବାମ ଓ ଡାହାଣ ନାସିକାରେ ସମ-ତାଳରେ ନାଡ଼ୀ ଶୋଧନ କରି ଇଡ଼ା-ପିଙ୍ଗଳା ସନ୍ତୁଳିତ କରନ୍ତୁ।',
        'ଶ୍ରୀଯନ୍ତ୍ର କେନ୍ଦ୍ର ବିନ୍ଦୁରେ ଦୃଷ୍ଟି ରଖି ଆଜିର ଶୁଭ ସଂକଳ୍ପ ଦୃଢ଼ କରନ୍ତୁ।',
      ],
      hi: [
        'पूर्व या उत्तर दिशा में मुख कर विष्णु मुद्रा के साथ सुखासन में बैठें।',
        'बाएं-दाएं स्वर से सम-ताल नाड़ी शोधन द्वारा इड़ा-पिंगला को संतुलित करें।',
        'श्रीयंत्र के केंद्र बिंदु पर एकाग्र होकर आज का सात्विक संकल्प लें।',
      ],
      en: [
        'Face East or North comfortably and form Vishnu Mudra for alternate-nostril breathing.',
        'Balance Ida and Pingala nadis with smooth, silent nasal airflow.',
        'Hold your gaze softly on the center Bindu and affirm your clear intention for today.',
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
    subtitle: { or: 'ଜନ୍ମ ନକ୍ଷତ୍ର ଓ ଷଡ଼ବଳ ଅନୁସାରେ', hi: 'जन्म नक्षत्र व षड्बल अनुसार', en: 'Tailored by Birth Chart & Nakshatra' },
    cues: {
      or: [
        'ଆପଣଙ୍କ ଜନ୍ମ ଗ୍ରହ ଶାନ୍ତି ପାଇଁ ପ୍ରସ୍ତୁତ ବୈଦିକ କସ୍ମିକ୍ ସ୍ୱରକୁ ହେଡ୍‌ଫୋନ୍‌ରେ ଶୁଣନ୍ତୁ।',
        'ଭ୍ରାମରୀ ଗୁଞ୍ଜନ ସହ ମେରୁଦଣ୍ଡର ସପ୍ତ ଚକ୍ରରେ ଶାନ୍ତ ପ୍ରାଣ-ସଞ୍ଚାର ଅନୁଭବ କରନ୍ତୁ।',
        'ପ୍ରତି ମନ୍ତ୍ର ସହ ଗ୍ରହ-ଦୋଷ ଶାନ୍ତି ଓ ମାନସିକ ସ୍ଥିରତା ପ୍ରାର୍ଥନା କରନ୍ତୁ।',
      ],
      hi: [
        'आपकी जन्म कुण्डली के ग्रह-संतुलन हेतु वैदिक कॉस्मिक स्वर को शांत भाव से सुनें।',
        'भ्रामरी गुंजन के साथ मेरुदंड के सप्त चक्रों में प्राण-स्पंदन अनुभव करें।',
        'प्रत्येक श्वास पर ग्रह-शांति और आंतरिक संतुलन का संकल्प दोहराएँ।',
      ],
      en: [
        'Listen calmly to the Cosmic Octave frequency tuned to your balancing planet.',
        'Pair Bhramari humming vibrations along the seven Chakras of the spine.',
        'Dedicate the stillness of each breath to planetary harmony and equanimity.',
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
      const [y, m, d] = vaultProfile.dob.split('-').map(Number);
      const [hh, mm] = (vaultProfile.tob || '06:30').split(':').map(Number);
      const dt = new Date(y || 1995, Math.max(0, (m || 1) - 1), d || 1, hh || 6, mm || 30);
      const chart = calculateBirthChart(
        vaultProfile.nativeName || 'Native',
        dt,
        vaultProfile.lat || activeLocation.lat,
        vaultProfile.lon || activeLocation.lon,
        vaultProfile.locName || activeLocation.nameEn,
        vaultProfile.gender || 'male',
        vaultProfile.tz ?? 5.5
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
