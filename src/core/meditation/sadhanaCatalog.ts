export type BreathPhaseKind = 'inhale' | 'hold' | 'exhale' | 'holdEmpty' | 'rest';

export interface BreathProgram {
  id: string;
  rounds: number;
  cyclesPerRound?: number;
  holdAfterCyclesSec?: number;
  restSec: number;
  phases: { kind: BreathPhaseKind; seconds: number }[];
  name: Record<'or' | 'hi' | 'en', string>;
  goal: Record<'or' | 'hi' | 'en', string>;
  source: Record<'or' | 'hi' | 'en', string>;
  caution?: Record<'or' | 'hi' | 'en', string>;
  posture?: Record<'or' | 'hi' | 'en', string>;
  bestTime?: Record<'or' | 'hi' | 'en', string>;
  steps?: Record<'or' | 'hi' | 'en', string[]>;
  benefits?: Record<'or' | 'hi' | 'en', string[]>;
}

export interface SoundProgram {
  id: string;
  carrierHz: number;
  beatHz?: number;
  volume: number;
  name: Record<'or' | 'hi' | 'en', string>;
  desc: Record<'or' | 'hi' | 'en', string>;
  source: Record<'or' | 'hi' | 'en', string>;
  category?: 'cosmic' | 'chakra' | 'healing';
  chakra?: Record<'or' | 'hi' | 'en', string>;
  benefit?: Record<'or' | 'hi' | 'en', string>;
  color?: string;
  icon?: string;
}

export const BREATH_PROGRAMS: BreathProgram[] = [
  {
    id: 'nadi-shodhana',
    rounds: 8,
    restSec: 10,
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 8 },
      { kind: 'exhale', seconds: 8 },
    ],
    name: { or: 'ନାଡ଼ୀ ଶୋଧନ (ଅନୁଲୋମ-ବିଲୋମ)', hi: 'नाड़ी शोधन (अनुलोम-विलोम)', en: 'Nadi-Shodhana (Alternate Nostril)' },
    goal: { or: 'ପାଳି କରି ଗୋଟିଏ ଗୋଟିଏ ନାକପୁଡ଼ାରୁ ଧୀର ଶ୍ୱାସ।', hi: 'बारी-बारी एक-एक नासिका से धीमी साँस।', en: 'Slow breath through one nostril at a time, in turns.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    posture: {
      or: 'ସୁଖାସନ, ପଦ୍ମାସନ କିମ୍ବା ଚେୟାରରେ ମେରୁଦଣ୍ଡ ସଳଖ କରି ବସନ୍ତୁ।',
      hi: 'सुखासन, पद्मासन या कुर्सी पर रीढ़ की हड्डी सीधी रखकर बैठें।',
      en: 'Sit comfortably with a tall, straight spine in Sukhasana or a firm chair.',
    },
    bestTime: {
      or: 'ପ୍ରାତଃକାଳ (ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ) କିମ୍ବା ସନ୍ଧ୍ୟାରେ ଖାଲି ପେଟରେ।',
      hi: 'प्रातःकाल (ब्राह्म मुहूर्त) या संध्या समय खाली पेट।',
      en: 'Early morning (Brahma Muhurta) or evening on an empty stomach.',
    },
    steps: {
      or: [
        'ଡାହାଣ ହାତରେ ବିଷ୍ଣୁ ମୁଦ୍ରା (ତର୍ଜନୀ ଓ ମଧ୍ୟମା ବନ୍ଦ) ଧରନ୍ତୁ ଏବଂ ବାମ ହାତ ଜ୍ଞାନ ମୁଦ୍ରାରେ ଆଣ୍ଠୁ ଉପରେ ରଖନ୍ତୁ।',
        'ଡାହାଣ ବୁଢ଼ା ଆଙ୍ଗୁଠିରେ ଡାହାଣ ନାକପୁଡ଼ା ବନ୍ଦ କରି ବାମ ନାକପୁଡ଼ା ଦେଇ ୪ ସେକେଣ୍ଡ ଧୀରେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        'ଅନାମିକା ଓ ବୁଢ଼ା ଆଙ୍ଗୁଠି ଦ୍ୱାରା ଉଭୟ ନାକପୁଡ଼ା ବନ୍ଦ କରି ୮ ସେକେଣ୍ଡ ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        'ଡାହାଣ ନାକପୁଡ଼ା ଖୋଲି ୮ ସେକେଣ୍ଡରେ ନିୟନ୍ତ୍ରିତ ଭାବେ ଶ୍ୱାସ ସମ୍ପୂର୍ଣ୍ଣ ଛାଡ଼ନ୍ତୁ (ରେଚକ)। ପରବର୍ତ୍ତୀ ଚକ୍ରରେ ଡାହାଣରୁ ନେଇ ବାମରେ ଛାଡ଼ନ୍ତୁ।',
      ],
      hi: [
        'दाहिने हाथ से विष्णु मुद्रा बनाएं तथा बाएं हाथ को ज्ञान मुद्रा में घुटने पर रखें।',
        'दाहिने अंगूठे से दाहिना नथुना बंद करें और बाएं नथुने से ४ सेकंड धीरे-धीरे श्वास अंदर भरें (पूरक)।',
        'दोनों नथुने बंद करके ८ सेकंड तक श्वास को शांत भाव से रोककर रखें (कुंभक)।',
        'दाहिना नथुना खोलकर ८ सेकंड में धीरे-धीरे श्वास पूरी बाहर निकालें (रेचक)। अगले चक्र में दाहिने से भरें और बाएं से छोड़ें।',
      ],
      en: [
        'Adopt Vishnu Mudra with your right hand; rest your left hand on your knee in Jnana Mudra.',
        'Close your right nostril with your thumb and inhale smoothly through the left nostril for 4s (Puraka).',
        'Close both nostrils gently with thumb and ring finger; hold the breath calmly for 8s (Kumbhaka).',
        'Release the right nostril and exhale completely over 8s (Rechaka). Switch sides on the next round.',
      ],
    },
    benefits: {
      or: [
        'ପ୍ରତି ଥର ନାକପୁଡ଼ା ବଦଳେ, ତେଣୁ ଧ୍ୟାନ ଶ୍ୱାସରେ ରହେ।',
        'ଶ୍ୱାସକୁ ଧୀର ଓ ସମାନ ଲୟରେ ରଖିବା ଶିଖାଏ।',
        'ଯୋଗ ପରମ୍ପରାରେ ବାମ ପଟେ ଇଡ଼ା ଓ ଡାହାଣ ପଟେ ପିଙ୍ଗଳା ନାଡ଼ୀ ମାନାଯାଏ।',
      ],
      hi: [
        'हर दौर में नासिका बदलती है, इसलिए ध्यान साँस पर टिका रहता है।',
        'साँस को धीमी और एक-सी लय में रखना सिखाता है।',
        'योग परंपरा में बायीं ओर इड़ा और दायीं ओर पिंगला नाड़ी मानी जाती है।',
      ],
      en: [
        'The side changes every round, which keeps your attention on the breath.',
        'Trains a slow, even breathing rhythm.',
        'In yoga tradition Ida lies on the left and Pingala on the right.',
      ],
    },
  },
  {
    id: 'bhramari',
    rounds: 7,
    restSec: 8,
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'exhale', seconds: 8 },
    ],
    name: { or: 'ଭ୍ରାମରୀ (ଗୁଞ୍ଜନ ପ୍ରାଣାୟାମ)', hi: 'भ्रामरी (गुंजन प्राणायाम)', en: 'Bhramari (Humming Bee Breath)' },
    goal: { or: 'ଶ୍ୱାସ ଛାଡ଼ିବା ବେଳେ ଭଅଁର ପରି ଗୁଞ୍ଜନ କରିବା।', hi: 'साँस छोड़ते हुए भौंरे जैसी गुंजन करना।', en: 'Hum like a bee on every out-breath.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    posture: {
      or: 'ପଦ୍ମାସନ ବା ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ। କାନ୍ଧ ଢିଲା ଓ ଆଖି ବନ୍ଦ ରଖନ୍ତୁ।',
      hi: 'पद्मासन या सुखासन में बैठें। कंधे ढीले और आंखें कोमलता से बंद रखें।',
      en: 'Sit upright with relaxed shoulders and gently closed eyes.',
    },
    bestTime: {
      or: 'ଶାନ୍ତ ଜାଗାରେ, ସକାଳେ କିମ୍ବା ଶୋଇବା ପୂର୍ବରୁ।',
      hi: 'शांत जगह में, सुबह या सोने से पहले।',
      en: 'In a quiet place, in the morning or before sleep.',
    },
    steps: {
      or: [
        'ଦୁଇ ବୁଢ଼ା ଆଙ୍ଗୁଠିରେ କାନ ବାହାରର ଛୋଟ ଉଠା ଅଂଶକୁ ହାଲୁକା ଚାପି କାନ ବନ୍ଦ କରନ୍ତୁ; କାନ ଭିତରେ କିଛି ପୂରାନ୍ତୁ ନାହିଁ।',
        'ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡ ଗଭୀର ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ।',
        'ମୁହଁ ବନ୍ଦ ରଖି ଶ୍ୱାସ ଛାଡ଼ିବା ସମୟରେ ୮ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ମହୁମାଛି ପରି ମଧୁର "ମ୍‌ମ୍‌ମ୍‌ମ୍..." ଗୁଞ୍ଜନ ନାଦ କରନ୍ତୁ।',
        'ଗୁଞ୍ଜନର କମ୍ପନ ମୁଣ୍ଡ ଓ ମୁହଁରେ ଅନୁଭବ କରନ୍ତୁ।',
      ],
      hi: [
        'दोनों अँगूठों से कान के बाहर का छोटा उभार हल्के से दबाकर कान बंद करें; कान के भीतर कुछ न डालें।',
        'दोनों नथुनों से ४ सेकंड गहरी सांस अंदर भरें।',
        'मुंह बंद रखकर ८ सेकंड तक सांस छोड़ते हुए भौंरे की तरह मधुर "म्-म्-म्..." गुंजन ध्वनि करें।',
        'गुंजन का कंपन सिर और चेहरे में महसूस करें।',
      ],
      en: [
        'Close your ears by gently pressing the small flap in front of each with your thumbs; put nothing into the ear.',
        'Inhale deeply through your nose for 4s.',
        'Keeping lips gently closed, exhale over 8s while making a resonant humming "Mmmmmm" sound.',
        'Feel the humming in your head and face.',
      ],
    },
    benefits: {
      or: [
        'ବାହାର ଶବ୍ଦ କମ୍ ଶୁଭେ, ଧ୍ୟାନ ନିଜ ଗୁଞ୍ଜନରେ ରହେ।',
        'ଲମ୍ବା ଗୁଞ୍ଜନ ସହ ନିଃଶ୍ୱାସ ଆପେ ଧୀର ଓ ଲମ୍ବା ହୁଏ।',
        'ହଠଯୋଗ ପ୍ରଦୀପିକା ଏହି ଶବ୍ଦକୁ ଭଅଁରର ଶବ୍ଦ ସହ ତୁଳନା କରେ।',
      ],
      hi: [
        'बाहर की आवाज़ कम सुनाई देती है, ध्यान अपनी गुंजन पर रहता है।',
        'लंबी गुंजन के साथ साँस अपने आप धीमी और लंबी होती है।',
        'हठयोग प्रदीपिका इस ध्वनि की तुलना भौंरे की ध्वनि से करती है।',
      ],
      en: [
        'Outside sounds fade and your own hum is easy to follow.',
        'The long hum makes each out-breath slow and long by itself.',
        'The Hatha Yoga Pradipika likens the sound to that of a bee.',
      ],
    },
  },
  {
    id: 'ujjayi',
    rounds: 10,
    restSec: 6,
    phases: [
      { kind: 'inhale', seconds: 5 },
      { kind: 'exhale', seconds: 5 },
    ],
    name: { or: 'ଉଜ୍ଜାୟୀ (ସମୁଦ୍ର ଶ୍ୱାସ)', hi: 'उज्जायी (विजयी / समुद्र श्वास)', en: 'Ujjayi (Victorious / Ocean Breath)' },
    goal: { or: 'କଣ୍ଠର ମୃଦୁ ଶବ୍ଦ ସହ ସମାନ ଶ୍ୱାସ।', hi: 'गले की हल्की आवाज़ के साथ एक-सी साँस।', en: 'An even breath with a soft sound in the throat.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    posture: {
      or: 'ଯେକୌଣସି ଆରାମଦାୟକ ଧ୍ୟାନ ଆସନରେ ସିଧା ବସନ୍ତୁ।',
      hi: 'किसी भी आरामदायक ध्यानात्मक आसन में सीधे बैठें।',
      en: 'Sit tall in any comfortable meditation posture.',
    },
    bestTime: {
      or: 'ପ୍ରାତଃ ସାଧନା କିମ୍ବା ଯୋଗାସନ ଓ ଧ୍ୟାନ ପୂର୍ବରୁ।',
      hi: 'प्रातःकाल या योगासन व ध्यान से पूर्व।',
      en: 'Morning sadhana, or as an anchor before deep meditation.',
    },
    steps: {
      or: [
        'ମୁହଁ ବନ୍ଦ ରଖନ୍ତୁ। କଣ୍ଠନଳୀର ପଛ ଭାଗ (ସ୍ୱରଯନ୍ତ୍ର) କୁ ସାମାନ୍ୟ ସଙ୍କୁଚିତ କରନ୍ତୁ।',
        'ନାକ ଦ୍ୱାରା ୫ ସେକେଣ୍ଡ ଧୀରେ ଶ୍ୱାସ ନିଅନ୍ତୁ, ଯେପରି ସମୁଦ୍ର ଢେଉ ପରି ଏକ ମୃଦୁ ଶବ୍ଦ ହେବ।',
        'ସମାନ କଣ୍ଠ ସଙ୍କୋଚନ ସହ ନାକ ଦ୍ୱାରା ୫ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।',
      ],
      hi: [
        'मुंह बंद रखें। कंठ (गले के छिद्र) को हल्का सा सिकोड़ें।',
        'दोनों नथुनों से ५ सेकंड श्वास अंदर खींचें; समुद्र की लहर जैसी शांत फुसफुसाहट गूंजेगी।',
        'उसी तरह कंठ संकुचन बनाए रखते हुए ५ सेकंड में धीरे-धीरे श्वास छोड़ें।',
      ],
      en: [
        'Keep your mouth closed and slightly contract the glottis at the back of your throat.',
        'Inhale through your nose for 5s, producing a soft, soothing ocean-wave whisper.',
        'Exhale with the same throat whisper for 5s, keeping the breath silky and continuous.',
      ],
    },
    benefits: {
      or: [
        'ଶ୍ୱାସର ଶବ୍ଦ ନିଜକୁ ଶୁଭେ, ତେଣୁ ତା’ ଉପରେ ଧ୍ୟାନ ରଖିବା ସହଜ।',
        'ନେବା ଓ ଛାଡ଼ିବା, ଦୁହେଁ ସମାନ ପାଞ୍ଚ ସେକେଣ୍ଡ ରଖିବା ଶିଖାଏ।',
        'ଯୋଗ ପରମ୍ପରାରେ ଏହାର ସ୍ଥାନ କଣ୍ଠ, ଅର୍ଥାତ୍ ବିଶୁଦ୍ଧ ଚକ୍ର।',
      ],
      hi: [
        'अपनी साँस की आवाज़ सुनाई देती है, इसलिए उस पर ध्यान रखना आसान है।',
        'भरना और छोड़ना, दोनों बराबर पाँच सेकंड रखना सिखाता है।',
        'योग परंपरा में इसका स्थान कंठ, यानी विशुद्ध चक्र, माना जाता है।',
      ],
      en: [
        'You hear your own breath, so it is easy to stay with it.',
        'Trains an in-breath and an out-breath of the same five seconds.',
        'In yoga tradition its seat is the throat, the Vishuddha chakra.',
      ],
    },
  },
  {
    id: 'p478',
    rounds: 4,
    restSec: 10,
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 7 },
      { kind: 'exhale', seconds: 8 },
    ],
    name: { or: '୪-୭-୮ ଛନ୍ଦ (ପ୍ରଶାନ୍ତ ଶ୍ୱାସ)', hi: '४-७-८ लय (प्रशांत श्वास)', en: '4-7-8 Relaxing Breath' },
    goal: { or: 'ଚାରି ଗଣି ନିଅନ୍ତୁ, ସାତ ପର୍ଯ୍ୟନ୍ତ ଧରନ୍ତୁ, ଆଠରେ ଛାଡ଼ନ୍ତୁ।', hi: 'चार गिनते हुए भरें, सात तक रोकें, आठ में छोड़ें।', en: 'In for four, hold for seven, out for eight.' },
    source: { or: 'ଡା. ଆଣ୍ଡ୍ରୁ ୱେଲ୍ (ପ୍ରାଣାୟାମ ଆଧାରିତ)', hi: 'डॉ. एंड्रयू वेल (प्राणायाम आधारित)', en: 'Dr. Andrew Weil (Pranayama-Inspired Adaptation)' },
    posture: {
      or: 'ବିଛଣାରେ ଶୋଇ କିମ୍ବା ଚେୟାରରେ ଆରାମରେ ବସି କାନ୍ଧ ଢିଲା ରଖନ୍ତୁ।',
      hi: 'बिस्तर पर लेटकर या कुर्सी पर पीठ सीधी और कंधे शिथिल रखकर बैठें।',
      en: 'Sit comfortably upright or lie on your bed with relaxed shoulders.',
    },
    bestTime: {
      or: 'ରାତିରେ ଶୋଇବା ପୂର୍ବରୁ କିମ୍ବା ଦିନରେ ଶାନ୍ତ ଭାବେ ବସି।',
      hi: 'रात को सोने से पहले या दिन में शांत बैठकर।',
      en: 'Before sleep at night, or sitting quietly during the day.',
    },
    steps: {
      or: [
        'ଜିଭର ଅଗ୍ରଭାଗକୁ ଉପର ଆଗ ଦାନ୍ତ ପଛ ମାଢ଼ି ସହ ଲଗାଇ ରଖନ୍ତୁ। ପାଟିରୁ "ହୁସ୍..." ଶବ୍ଦ କରି ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।',
        'ପାଟି ବନ୍ଦ କରି ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡ ଶାନ୍ତ ଭାବେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        'ଶ୍ୱାସକୁ ୭ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ସମ୍ପୂର୍ଣ୍ଣ ସ୍ଥିର ଭାବେ ରୋକି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        'ପାଟି ଖୋଲି ଓଠ ଗୋଲ କରି ୮ ସେକେଣ୍ଡ ଯାଏଁ ଧୀରେ "ହୁସ୍..." ଶବ୍ଦ କରି ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        'जीभ की नोक को ऊपर के आगे वाले दांतों के पीछे मसूड़े से लगाएं। मुंह से "हूस" आवाज के साथ पूरी सांस बाहर निकालें।',
        'मुंह बंद करें और दोनों नथुनों से ४ सेकंड शांत भाव से सांस अंदर भरें (पूरक)।',
        'सांस को ७ सेकंड तक बिना तनाव के भीतर रोककर रखें (कुंभक)।',
        'मुंह से होंठ सिकोड़कर ८ सेकंड में "हूस" की धीमी आवाज के साथ पूरी सांस छोड़ें (रेचक)।',
      ],
      en: [
        'Place the tip of your tongue behind your upper front teeth. Exhale completely through your mouth with a whoosh sound.',
        'Close your mouth and inhale quietly through your nose for 4s (Puraka).',
        'Hold your breath calmly for 7s without straining (Kumbhaka).',
        'Exhale completely through your mouth with a steady whoosh sound for 8s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ଛାଡ଼ିବା ସମୟ ନେବାର ଦୁଇ ଗୁଣ ଲମ୍ବା।',
        'ଧ୍ୟାନ ଗଣନାରେ ରହେ; ମନ ଭଟକିଲେ ଫେରିବା ସହଜ।',
        'ମାତ୍ର ଚାରି ଥର, ପ୍ରାୟ ଦୁଇ ମିନିଟ୍‌ରେ ଶେଷ।',
      ],
      hi: [
        'छोड़ना भरने से दुगुना लंबा रहता है।',
        'ध्यान गिनती पर रहता है; मन भटके तो लौटना आसान है।',
        'सिर्फ़ चार दौर, करीब दो मिनट में पूरा।',
      ],
      en: [
        'The out-breath is twice as long as the in-breath.',
        'The count gives the mind one thing to come back to.',
        'Only four rounds, done in about two minutes.',
      ],
    },
  },
];

