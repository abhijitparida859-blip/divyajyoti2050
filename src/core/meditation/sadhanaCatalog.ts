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
    goal: { or: 'ଇଡ଼ା-ପିଙ୍ଗଳା ନାଡ଼ୀ ଓ ମନର ପୂର୍ଣ୍ଣ ସନ୍ତୁଳନ।', hi: 'इड़ा-पिंगला नाड़ी एवं मन का पूर्ण संतुलन।', en: 'Balance Ida-Pingala subtle channels and calm the mind.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୭–୨.୩୦', hi: 'हठयोग प्रदीपिका २.७–२.३०', en: 'Hatha-Yoga-Pradipika 2.7–2.30' },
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
        '୧. ଡାହାଣ ହାତରେ ବିଷ୍ଣୁ ମୁଦ୍ରା (ତର୍ଜନୀ ଓ ମଧ୍ୟମା ବନ୍ଦ) ଧରନ୍ତୁ ଏବଂ ବାମ ହାତ ଜ୍ଞାନ ମୁଦ୍ରାରେ ଆଣ୍ଠୁ ଉପରେ ରଖନ୍ତୁ।',
        '୨. ଡାହାଣ ବୁଢ଼ା ଆଙ୍ଗୁଠିରେ ଡାହାଣ ନାକପୁଡ଼ା ବନ୍ଦ କରି ବାମ ନାକପୁଡ଼ା ଦେଇ ୪ ସେକେଣ୍ଡ ଧୀରେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        '୩. ଅନାମିକା ଓ ବୁଢ଼ା ଆଙ୍ଗୁଠି ଦ୍ୱାରା ଉଭୟ ନାକପୁଡ଼ା ବନ୍ଦ କରି ୮ ସେକେଣ୍ଡ ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        '୪. ଡାହାଣ ନାକପୁଡ଼ା ଖୋଲି ୮ ସେକେଣ୍ଡରେ ନିୟନ୍ତ୍ରିତ ଭାବେ ଶ୍ୱାସ ସମ୍ପୂର୍ଣ୍ଣ ଛାଡ଼ନ୍ତୁ (ରେଚକ)। ପରବର୍ତ୍ତୀ ଚକ୍ରରେ ଡାହାଣରୁ ନେଇ ବାମରେ ଛାଡ଼ନ୍ତୁ।',
      ],
      hi: [
        '१. दाहिने हाथ से विष्णु मुद्रा बनाएं तथा बाएं हाथ को ज्ञान मुद्रा में घुटने पर रखें।',
        '२. दाहिने अंगूठे से दाहिना नथुना बंद करें और बाएं नथुने से ४ सेकंड धीरे-धीरे श्वास अंदर भरें (पूरक)।',
        '३. दोनों नथुने बंद करके ८ सेकंड तक श्वास को शांत भाव से रोककर रखें (कुंभक)।',
        '४. दाहिना नथुना खोलकर ८ सेकंड में धीरे-धीरे श्वास पूरी बाहर निकालें (रेचक)। अगले चक्र में दाहिने से भरें और बाएं से छोड़ें।',
      ],
      en: [
        '1. Adopt Vishnu Mudra with your right hand; rest your left hand on your knee in Jnana Mudra.',
        '2. Close your right nostril with your thumb and inhale smoothly through the left nostril for 4s (Puraka).',
        '3. Close both nostrils gently with thumb and ring finger; hold the breath calmly for 8s (Kumbhaka).',
        '4. Release the right nostril and exhale completely over 8s (Rechaka). Switch sides on the next round.',
      ],
    },
    benefits: {
      or: [
        'ମାନସିକ ଚଞ୍ଚଳତା, ଚିନ୍ତା ଓ ଅସ୍ଥିରତାକୁ ଶାନ୍ତ କରି ଏକାଗ୍ରତା ବଢ଼ାଏ।',
        'ଶ୍ୱାସକ୍ରିୟା ଓ ହୃଦ୍‌ସ୍ପନ୍ଦନର ଲୟକୁ ଧୀର ଓ ସ୍ଥିର କରିବାରେ ସହାୟକ।',
        'ଯୋଗ ପରମ୍ପରା ଅନୁଯାୟୀ ନାଡ଼ୀ ସନ୍ତୁଳନ ଓ ପ୍ରାଣ ଶକ୍ତି ସଞ୍ଚାର କରେ।',
      ],
      hi: [
        'मानसिक चंचलता, तनाव और घबराहट शांत कर एकाग्रता बढ़ाता है।',
        'श्वसन लय और हृदय गति को शांत व स्थिर बनाने में सहायक है।',
        'योग परंपरा के अनुसार नाड़ी संतुलन और प्राण ऊर्जा का संचार करता है।',
      ],
      en: [
        'Calms mental restlessness and encourages balanced, focused awareness.',
        'Supports a slower breathing cadence and steady resting heart rhythm.',
        'Tradition holds it harmonizes subtle Ida-Pingala breath channels.',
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
    goal: { or: 'ସ୍ନାୟୁ ମଣ୍ଡଳକୁ ତତକ୍ଷଣାତ୍ ଶାନ୍ତ କରିବା ଓ ମସ୍ତିଷ୍କ କମ୍ପନ।', hi: 'तंत्रिका तंत्र को तुरंत शांत करना व मानसिक शांति।', en: 'Instantly soothe nerves and induce deep vibrational calm.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୬୮', hi: 'हठयोग प्रदीपिका २.६८', en: 'Hatha-Yoga-Pradipika 2.68' },
    posture: {
      or: 'ପଦ୍ମାସନ ବା ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ। କାନ୍ଧ ଢିଲା ଓ ଆଖି ବନ୍ଦ ରଖନ୍ତୁ।',
      hi: 'पद्मासन या सुखासन में बैठें। कंधे ढीले और आंखें कोमलता से बंद रखें।',
      en: 'Sit upright with relaxed shoulders and gently closed eyes.',
    },
    bestTime: {
      or: 'ରାତ୍ରିରେ ଶୋଇବା ପୂର୍ବରୁ କିମ୍ବା ଯେକୌଣସି ସମୟରେ ମାନସିକ ଚାପ ଥିଲେ।',
      hi: 'रात को सोने से पूर्व या मानसिक तनाव होने पर कभी भी।',
      en: 'Before bedtime for restful relaxation, or whenever feeling overwhelmed.',
    },
    steps: {
      or: [
        '୧. ଦୁଇ ହାତର ବୁଢ଼ା ଆଙ୍ଗୁଠି ଦ୍ୱାରା ଦୁଇ କାନର ବାହ୍ୟ ଛୋଟ ପରଦାକୁ ହାଲୁକା ଭାବେ ଚାପି ବାହ୍ୟ ଶବ୍ଦ କମାନ୍ତୁ।',
        '୨. ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡ ଗଭୀର ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ।',
        '୩. ମୁହଁ ବନ୍ଦ ରଖି ଶ୍ୱାସ ଛାଡ଼ିବା ସମୟରେ ୮ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ମହୁମାଛି ପରି ମଧୁର "ମ୍‌ମ୍‌ମ୍‌ମ୍..." ଗୁଞ୍ଜନ ନାଦ କରନ୍ତୁ।',
        '୪. ସେହି କମ୍ପନକୁ ମସ୍ତିଷ୍କ ଓ ଆଜ୍ଞା ଚକ୍ରରେ ଅନୁଭବ କରନ୍ତୁ।',
      ],
      hi: [
        '१. दोनों अंगूठों से कानों के छोटे छिद्र-पटल को हल्का दबाकर बाहरी आवाजें बंद करें।',
        '२. दोनों नथुनों से ४ सेकंड गहरी सांस अंदर भरें।',
        '३. मुंह बंद रखकर ८ सेकंड तक सांस छोड़ते हुए भौंरे की तरह मधुर "म्-म्-म्..." गुंजन ध्वनि करें।',
        '४. इस पावन ध्वनि कंपन को मस्तिष्क के केंद्र में महसूस करें।',
      ],
      en: [
        '1. Close your ears gently with your thumbs to block outside noise.',
        '2. Inhale deeply through your nose for 4s.',
        '3. Keeping lips gently closed, exhale over 8s while making a resonant humming "Mmmmmm" sound.',
        '4. Feel the soothing vibration reverberate through your head and third eye.',
      ],
    },
    benefits: {
      or: [
        'ମାନସିକ ଚଞ୍ଚଳତା କମାଇ ଗାଢ଼ ଓ ଶାନ୍ତିପୂର୍ଣ୍ଣ ନିଦ୍ରାରେ ସହାୟକ ହୁଏ।',
        'ନାକ ଗହ୍ୱରରେ ପ୍ରାକୃତିକ ନାଇଟ୍ରିକ୍ ଅକ୍ସାଇଡ୍ ପ୍ରବାହ ବୃଦ୍ଧି କରି ଶ୍ୱାସପଥ ସୁଗମ କରେ।',
        'କ୍ରୋଧ, ଭୟ ଓ ମାନସିକ ଚାପରୁ ଶୀଘ୍ର ଆଶ୍ୱସ୍ତି ଦିଏ।',
      ],
      hi: [
        'मानसिक अशांति कम कर गहरी और सुकून भरी नींद में सहायक होता है।',
        'नासा मार्ग में नाइट्रिक ऑक्साइड का प्राकृतिक प्रवाह बढ़ाकर श्वसन मार्ग सुगम बनाता है।',
        'क्रोध, बेचैनी और मानसिक तनाव को शीघ्र शांत करता है।',
      ],
      en: [
        'Calms rapid thoughts and prepares mind and body for restful sleep.',
        'Supports healthy sinus airflow and natural nasal nitric oxide release during humming.',
        'Helps ease anger, agitation, and mental fatigue through resonant sound.',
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
    goal: { or: 'ଧ୍ୟାନରେ ଗଭୀର ଏକାଗ୍ରତା ଓ କଣ୍ଠ ବିଶୁଦ୍ଧି।', hi: 'ध्यान में गहरा ठहराव व कंठ विशुद्धि।', en: 'Deep meditative absorption and throat chakra purification.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୫୧–୨.୫୩', hi: 'हठयोग प्रदीपिका २.५१–२.५३', en: 'Hatha-Yoga-Pradipika 2.51–2.53' },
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
        '୧. ମୁହଁ ବନ୍ଦ ରଖନ୍ତୁ। କଣ୍ଠନଳୀର ପଛ ଭାଗ (ସ୍ୱରଯନ୍ତ୍ର) କୁ ସାମାନ୍ୟ ସଙ୍କୁଚିତ କରନ୍ତୁ।',
        '୨. ନାକ ଦ୍ୱାରା ୫ ସେକେଣ୍ଡ ଧୀରେ ଶ୍ୱାସ ନିଅନ୍ତୁ, ଯେପରି ସମୁଦ୍ର ଢେଉ ପରି ଏକ ମୃଦୁ ଶବ୍ଦ ହେବ।',
        '୩. ସମାନ କଣ୍ଠ ସଙ୍କୋଚନ ସହ ନାକ ଦ୍ୱାରା ୫ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।',
      ],
      hi: [
        '१. मुंह बंद रखें। कंठ (गले के छिद्र) को हल्का सा सिकोड़ें।',
        '२. दोनों नथुनों से ५ सेकंड श्वास अंदर खींचें; समुद्र की लहर जैसी शांत फुसफुसाहट गूंजेगी।',
        '३. उसी तरह कंठ संकुचन बनाए रखते हुए ५ सेकंड में धीरे-धीरे श्वास छोड़ें।',
      ],
      en: [
        '1. Keep your mouth closed and slightly contract the glottis at the back of your throat.',
        '2. Inhale through your nose for 5s, producing a soft, soothing ocean-wave whisper.',
        '3. Exhale with the same throat whisper for 5s, keeping the breath silky and continuous.',
      ],
    },
    benefits: {
      or: [
        'କଣ୍ଠ (ବିଶୁଦ୍ଧ ଚକ୍ର) ଅଞ୍ଚଳରେ ମୃଦୁ କମ୍ପନ ସୃଷ୍ଟି କରି ଶ୍ୱାସ ଲୟକୁ ସୁଗମ ରଖେ।',
        'ହୃଦୟ ଓ ମନର ଗତିକୁ ଶାନ୍ତ କରି ଗଭୀର ଧ୍ୟାନରେ ସହାୟକ ହୁଏ।',
        'ଧୀର ଓ ଗଭୀର ଶ୍ୱାସକ୍ରିୟା ମାଧ୍ୟମରେ ଫୁସଫୁସର କାର୍ଯ୍ୟକ୍ଷମତା ବଢ଼ାଏ।',
      ],
      hi: [
        'कंठ (विशुद्ध चक्र) क्षेत्र में कोमल स्पंदन कर श्वसन गति को संतुलित रखता है।',
        'हृदय गति को स्थिर कर मन को एकाग्र व अंतर्मुखी बनाता है।',
        'धीमी व गहरी सांस द्वारा फेफड़ों की कार्यक्षमता बढ़ाने में सहायक है।',
      ],
      en: [
        'Gently stimulates the throat region (Vishuddha) and encourages mindful breath rhythm.',
        'Slows respiratory frequency and supports calm mental absorption.',
        'Anchors the wandering mind effortlessly into meditative stillness.',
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
    goal: { or: 'ସ୍ନାୟୁ ମଣ୍ଡଳକୁ ପ୍ରଶାନ୍ତ କରି ଶାନ୍ତି ଓ ଚିନ୍ତାମୁକ୍ତି।', hi: 'तंत्रिका तंत्र को शांत कर विश्राम व चिंतामुक्ति।', en: 'Activate calming parasympathetic breath rhythm before sleep or rest.' },
    source: { or: 'ଡା. ଆଣ୍ଡ୍ରୁ ୱେଲ୍ (ପ୍ରାଣାୟାମ ଆଧାରିତ)', hi: 'डॉ. एंड्रयू वेल (प्राणायाम आधारित)', en: 'Dr. Andrew Weil (Pranayama-Inspired Adaptation)' },
    posture: {
      or: 'ବିଛଣାରେ ଶୋଇ କିମ୍ବା ଚେୟାରରେ ଆରାମରେ ବସି କାନ୍ଧ ଢିଲା ରଖନ୍ତୁ।',
      hi: 'बिस्तर पर लेटकर या कुर्सी पर पीठ सीधी और कंधे शिथिल रखकर बैठें।',
      en: 'Sit comfortably upright or lie on your bed with relaxed shoulders.',
    },
    bestTime: {
      or: 'ରାତ୍ରିରେ ଶୋଇବା ପୂର୍ବରୁ କିମ୍ବା ଉଦ୍‌ବେଗ/ଅସ୍ଥିରତା ସମୟରେ।',
      hi: 'रात को सोने से तुरंत पहले या घबराहट/तनाव के समय।',
      en: 'Before going to sleep, or whenever experiencing restlessness or tension.',
    },
    steps: {
      or: [
        '୧. ଜିଭର ଅଗ୍ରଭାଗକୁ ଉପର ଆଗ ଦାନ୍ତ ପଛ ମାଢ଼ି ସହ ଲଗାଇ ରଖନ୍ତୁ। ପାଟିରୁ "ହୁସ୍..." ଶବ୍ଦ କରି ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।',
        '୨. ପାଟି ବନ୍ଦ କରି ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡ ଶାନ୍ତ ଭାବେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        '୩. ଶ୍ୱାସକୁ ୭ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ସମ୍ପୂର୍ଣ୍ଣ ସ୍ଥିର ଭାବେ ରୋକି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        '୪. ପାଟି ଖୋଲି ଓଠ ଗୋଲ କରି ୮ ସେକେଣ୍ଡ ଯାଏଁ ଧୀରେ "ହୁସ୍..." ଶବ୍ଦ କରି ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        '१. जीभ की नोक को ऊपर के आगे वाले दांतों के पीछे मसूड़े से लगाएं। मुंह से "हूस" आवाज के साथ पूरी सांस बाहर निकालें।',
        '२. मुंह बंद करें और दोनों नथुनों से ४ सेकंड शांत भाव से सांस अंदर भरें (पूरक)।',
        '३. सांस को ७ सेकंड तक बिना तनाव के भीतर रोककर रखें (कुंभक)।',
        '४. मुंह से होंठ सिकोड़कर ८ सेकंड में "हूस" की धीमी आवाज के साथ पूरी सांस छोड़ें (रेचक)।',
      ],
      en: [
        '1. Place the tip of your tongue behind your upper front teeth. Exhale completely through your mouth with a whoosh sound.',
        '2. Close your mouth and inhale quietly through your nose for 4s (Puraka).',
        '3. Hold your breath calmly for 7s without straining (Kumbhaka).',
        '4. Exhale completely through your mouth with a steady whoosh sound for 8s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ପାରାସିମ୍ପାଥେଟିକ୍ ସ୍ନାୟୁତନ୍ତ୍ରକୁ ସକ୍ରିୟ କରି ଶରୀରକୁ ଶିଥିଳ ଓ ଶାନ୍ତ ନିଦ୍ରାରେ ସହାୟକ ହୁଏ।',
        'ଦୀର୍ଘ ରେଚକ ଦ୍ୱାରା ହୃଦ୍‌ସ୍ପନ୍ଦନ ଧୀର କରି ମାନସିକ ଉଦ୍‌ବେଗ କମାଏ।',
        'ମନର ଅତ୍ୟଧିକ ଚିନ୍ତାଧାରାକୁ ଶାନ୍ତ କରି ବର୍ତ୍ତମାନରେ ସ୍ଥିର କରେ।',
      ],
      hi: [
        'पैरासिम्पेथेटिक तंत्रिका तंत्र को सक्रिय कर विश्राम व शांतिपूर्ण नींद में सहायक होता है।',
        'धीमे रेचक से हृदय की गति व बेचैनी को शांत करने में मदद मिलती है।',
        'अत्यधिक मानसिक विचारों को शांत कर मन को वर्तमान में स्थिर करता है।',
      ],
      en: [
        'Encourages the parasympathetic relaxation response to ease evening restlessness.',
        'Longer exhalation helps slow breathing cadence and calm racing thoughts.',
        'A simple paced breath count useful before rest or after stressful moments.',
      ],
    },
  },
];

