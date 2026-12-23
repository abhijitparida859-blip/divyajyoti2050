import { BREATH_PROGRAMS } from './sadhanaCatalog';
import type { BreathProgram, BreathPhaseKind, SoundProgram } from './sadhanaCatalog';

export const MORE_BREATH: BreathProgram[] = [
  {
    id: 'kapalabhati',
    rounds: 3,
    cyclesPerRound: 15,
    restSec: 20,
    phases: [
      { kind: 'inhale', seconds: 1 },
      { kind: 'exhale', seconds: 1 },
    ],
    name: { or: 'କପାଳଭାତି (ଝଟକାରେ ରେଚକ)', hi: 'कपालभाति (झटके से रेचक)', en: 'Kapalabhati (Skull Shining Breath)' },
    goal: { or: 'ଝଟକାରେ ଶ୍ୱାସ ବାହାରକୁ, ଭିତରକୁ ଆପେ।', hi: 'झटके से साँस बाहर, भीतर अपने आप।', en: 'A sharp breath out; the breath in comes by itself.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    caution: {
      or: 'ଗର୍ଭାବସ୍ଥା, ଉଚ୍ଚ ରକ୍ତଚାପ, ହାର୍ନିଆ କିମ୍ବା ହୃଦରୋଗ ଥିଲେ ଏହି ତୀବ୍ର ଅଭ୍ୟାସ ବର୍ଜନ କରନ୍ତୁ।',
      hi: 'गर्भावस्था, उच्च रक्तचाप, हर्निया या हृदय रोग में इसका अभ्यास न करें।',
      en: 'Avoid in pregnancy, high blood pressure, hernia, or heart disease.',
    },
    posture: {
      or: 'ପଦ୍ମାସନ କିମ୍ବା ବଜ୍ରାସନରେ ସିଧା ବସନ୍ତୁ। ହାତ ଜ୍ଞାନ ମୁଦ୍ରାରେ ଆଣ୍ଠୁ ଉପରେ।',
      hi: 'पद्मासन या वज्रासन में रीढ़ सीधी रखें। हाथ ज्ञान मुद्रा में घुटनों पर।',
      en: 'Sit upright in Padmasana or Vajrasana with hands in Jnana Mudra.',
    },
    bestTime: {
      or: 'କେବଳ ସକାଳୁ ଖାଲି ପେଟରେ ଶୌଚ ପରେ।',
      hi: 'केवल प्रातःकाल शौच के पश्चात खाली पेट।',
      en: 'Strictly early morning on an empty stomach.',
    },
    steps: {
      or: [
        'ପେଟକୁ ଭିତରକୁ ସଙ୍କୁଚିତ କରି ନାକପୁଡ଼ା ଦେଇ ଝଟ୍‌କା ସହ ଶ୍ୱାସ ବାହାରକୁ ଫିଙ୍ଗନ୍ତୁ (ସକ୍ରିୟ ରେଚକ)।',
        'ଶ୍ୱାସ ଗ୍ରହଣ ସ୍ୱତଃସ୍ଫୂର୍ତ୍ତ (ନିଷ୍କ୍ରିୟ ପୂରକ) ହେବାକୁ ଦିଅନ୍ତୁ — କେବଳ ଛାଡ଼ିବା ଉପରେ ଧ୍ୟାନ ଦିଅନ୍ତୁ।',
        'ପ୍ରତି ଥର ଗଣନା ସହ ୧୫ ଥର କରନ୍ତୁ, ପରେ ୨୦ ସେକେଣ୍ଡ ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      ],
      hi: [
        'पेट की मांसपेशियों को रीढ़ की ओर झटका देकर नाक से तीव्र गति से श्वास बाहर फेंकें (सक्रिय रेचक)।',
        'श्वास अंदर स्वतः आने दें — भरने के लिए प्रयास न करें, केवल बाहर फेंकने पर ध्यान रखें।',
        'हर दौर में गिनती के साथ १५ बार करें, फिर २० सेकंड आराम करें।',
      ],
      en: [
        'Briskly exhale through both nostrils by contracting your lower abdominal wall inward.',
        'Allow inhalation to occur passively as the belly naturally relaxes.',
        'Do 15 strokes a round with the count, then rest for 20s.',
      ],
    },
    benefits: {
      or: [
        'ପେଟର ମାଂସପେଶୀ ଦ୍ୱାରା ଶ୍ୱାସ ବାହାର କରିବା ଶିଖାଏ।',
        'ପ୍ରତି ଥର ପନ୍ଦର ବାର, ପରେ କୋଡ଼ିଏ ସେକେଣ୍ଡ ବିଶ୍ରାମ।',
        'ହଠଯୋଗ ପରମ୍ପରାରେ ଏହା ଶରୀର-ଶୁଦ୍ଧିର ଛଅ କ୍ରିୟା ମଧ୍ୟରୁ ଗୋଟିଏ।',
      ],
      hi: [
        'पेट की मांसपेशियों से साँस बाहर निकालना सिखाता है।',
        'हर दौर में पंद्रह बार, फिर बीस सेकंड आराम।',
        'हठयोग परंपरा में यह शरीर-शुद्धि की छह क्रियाओं में से एक है।',
      ],
      en: [
        'Trains the belly muscles to push the breath out.',
        'Fifteen strokes a round, then twenty seconds of rest.',
        'Hatha yoga counts it among its six cleansing practices.',
      ],
    },
  },
  {
    id: 'sheetali',
    rounds: 9,
    restSec: 8,
    phases: [
      { kind: 'inhale', seconds: 5 },
      { kind: 'hold', seconds: 5 },
      { kind: 'exhale', seconds: 6 },
    ],
    name: { or: 'ଶୀତଳୀ (ଶୀତଳକାରୀ ପ୍ରାଣାୟାମ)', hi: 'शीतली (शीतलता प्रदायक प्राणायाम)', en: 'Sheetali (Cooling Breath)' },
    goal: { or: 'ଜିଭ ନଳୀରୁ ଥଣ୍ଡା ପବନ ନେବା।', hi: 'जीभ की नली से ठंडी हवा भरना।', en: 'Breathe cool air in through the rolled tongue.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    posture: {
      or: 'ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ। ହାତ କୋଳରେ ରଖନ୍ତୁ।',
      hi: 'सुखासन में आरामदायक मुद्रा में बैठें। हाथ गोद में रखें।',
      en: 'Sit comfortably in Sukhasana with hands resting in your lap.',
    },
    bestTime: {
      or: 'ଗ୍ରୀଷ୍ମ ଋତୁରେ କିମ୍ବା ଦ୍ୱିପହରେ। ଥଣ୍ଡା ଦିନରେ ବା ସର୍ଦ୍ଦି-କାଶରେ କରନ୍ତୁ ନାହିଁ।',
      hi: 'गर्मी के मौसम में या दोपहर को। ठंड में या सर्दी-खाँसी में न करें।',
      en: 'In warm weather or at midday. Leave it out in the cold or with a cough.',
    },
    steps: {
      or: [
        'ଜିଭକୁ ପାଟିରୁ ସାମାନ୍ୟ ବାହାର କରି ଏକ ନଳୀ ଆକାରରେ ଗୋଲ କରନ୍ତୁ।',
        'ସେହି ଜିଭ ନଳୀ ମାଧ୍ୟମରେ ୫ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ଥଣ୍ଡା ପବନ ଧୀରେ ଭିତରକୁ ନିଅନ୍ତୁ।',
        'ମୁହଁ ବନ୍ଦ କରି ୫ ସେକେଣ୍ଡ ଶ୍ୱାସ ରୋକନ୍ତୁ (କୁମ୍ଭକ)।',
        'ଉଭୟ ନାକପୁଡ଼ା ଦ୍ୱାରା ୬ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ସମ୍ପୂର୍ଣ୍ଣ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        'जीभ को थोड़ा बाहर निकालकर एक नली की तरह गोल मोड़ें।',
        'जीभ की नली से ५ सेकंड तक ठंडी वायु धीरे-धीरे अंदर खींचें।',
        'मुंह बंद करें और ५ सेकंड तक शांत भाव से सांस रोकें (कुंभक)।',
        'दोनों नथुनों से ६ सेकंड में धीरे-धीरे पूरी सांस छोड़ें (रेचक)।',
      ],
      en: [
        'Extend your tongue slightly past your lips and curl its sides into an O-shaped straw.',
        'Inhale cool air through the curled tongue for 5s, noticing the cooling sensation.',
        'Close your mouth and hold your breath peacefully for 5s (Kumbhaka).',
        'Exhale smoothly through both nostrils over 6s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ଜିଭ ଉପରୁ ଆସୁଥିବା ପବନ ପାଟିରେ ଥଣ୍ଡା ଲାଗେ।',
        'ପାଟିରୁ ନେବା, ନାକରୁ ଛାଡ଼ିବା: ଫରକ ସ୍ପଷ୍ଟ ଜଣାପଡ଼େ।',
        'ଜିଭ ନ ମୋଡ଼ିଲେ ଶୀତ୍କାରୀ କରନ୍ତୁ।',
      ],
      hi: [
        'जीभ पर से आती हवा मुँह में ठंडी लगती है।',
        'भरना मुँह से, छोड़ना नाक से: फ़र्क साफ़ महसूस होता है।',
        'जीभ न मुड़े तो शीत्कारी करें।',
      ],
      en: [
        'Air drawn over the tongue feels cool in the mouth.',
        'In through the mouth, out through the nose: the difference is easy to feel.',
        'If your tongue does not roll, do Sheetkari instead.',
      ],
    },
  },
  {
    id: 'sama-vritti',
    rounds: 10,
    restSec: 6,
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
      { kind: 'holdEmpty', seconds: 4 },
    ],
    name: { or: 'ସମବୃତ୍ତି (ଚତୁର୍ଭୁଜ ଶ୍ୱାସ ୪-୪-୪-୪)', hi: 'समवृत्ति (चतुष्कोण श्वास ४-४-४-४)', en: 'Sama-Vritti (Box Breathing 4-4-4-4)' },
    goal: { or: 'ଚାରି ଧାପ ସମାନ: ନିଅନ୍ତୁ, ଧରନ୍ତୁ, ଛାଡ଼ନ୍ତୁ, ରୋକନ୍ତୁ।', hi: 'चारों चरण बराबर: भरें, रोकें, छोड़ें, ठहरें।', en: 'Four equal steps: in, hold, out, stay empty.' },
    source: { or: 'ସମାନ ଗଣନାର ପ୍ରଚଳିତ ଶ୍ୱାସ (ବକ୍ସ ବ୍ରିଦିଂ)', hi: 'बराबर गिनती की प्रचलित साँस (बॉक्स ब्रीदिंग)', en: 'The widely taught equal count (box breathing)' },
    posture: {
      or: 'ମେରୁଦଣ୍ଡ ସଳଖ ରଖି ଯେକୌଣସି ଆସନରେ ସ୍ଥିର ଭାବେ ବସନ୍ତୁ।',
      hi: 'रीढ़ सीधी रखकर किसी भी आरामदायक आसन में बैठें।',
      en: 'Sit upright with a tall, grounded posture in any comfortable seat.',
    },
    bestTime: {
      or: 'ପଢ଼ା କିମ୍ବା କାମ ଆରମ୍ଭ ପୂର୍ବରୁ।',
      hi: 'पढ़ाई या काम शुरू करने से पहले।',
      en: 'Before you start to study or work.',
    },
    steps: {
      or: [
        'ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡରେ ସୁଗମ ଭାବେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        'ଫୁସଫୁସ ପୂର୍ଣ୍ଣ ରଖି ୪ ସେକେଣ୍ଡ ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ (ଆନ୍ତଃ କୁମ୍ଭକ)।',
        '୪ ସେକେଣ୍ଡରେ ନିୟନ୍ତ୍ରିତ ଭାବେ ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
        'ଫୁସଫୁସ ଖାଲି ଅବସ୍ଥାରେ ୪ ସେକେଣ୍ଡ ବାହାରେ ଶ୍ୱାସ ରୋକନ୍ତୁ (ବାହ୍ୟ କୁମ୍ଭକ)।',
      ],
      hi: [
        'दोनों नथुनों से ४ सेकंड में शांत भाव से श्वास अंदर भरें (पूरक)।',
        'फेफड़े भरकर ४ सेकंड बिना तनाव श्वास अंदर रोकें (आंतरिक कुंभक)।',
        '४ सेकंड में धीरे-धीरे पूरी श्वास बाहर छोड़ें (रेचक)।',
        'फेफड़े खाली रखकर ४ सेकंड श्वास बाहर ही रोकें (बाह्य कुंभक)।',
      ],
      en: [
        'Inhale smoothly through your nose for 4s (Puraka).',
        'Hold your breath calmly with full lungs for 4s (Internal Kumbhaka).',
        'Exhale steadily through your nose for 4s (Rechaka).',
        'Hold empty with relaxed lungs for 4s (External Kumbhaka).',
      ],
    },
    benefits: {
      or: [
        'ପ୍ରତି ଧାପରେ ଗଣନା ସମାନ, ମନେ ରଖିବା ସହଜ।',
        'ଚେୟାରରେ ବସି, ଆଖି ଖୋଲା ରଖି ମଧ୍ୟ କରିହେବ।',
        'ଶ୍ୱାସ ଭରା ଓ ଖାଲି, ଦୁଇ ଅବସ୍ଥାରେ ଟିକେ ରହିବା ଶିଖାଏ।',
      ],
      hi: [
        'हर चरण की गिनती एक ही है, याद रखना आसान।',
        'कुर्सी पर बैठकर, आँखें खुली रखकर भी कर सकते हैं।',
        'साँस भरी हो या खाली, दोनों में थोड़ा ठहरना सिखाता है।',
      ],
      en: [
        'The count is the same in every step, so it is easy to keep.',
        'You can do it on a chair with your eyes open.',
        'Trains a short stay both full and empty.',
      ],
    },
  },
  {
    id: 'bhastrika',
    rounds: 3,
    cyclesPerRound: 12,
    holdAfterCyclesSec: 8,
    restSec: 20,
    phases: [
      { kind: 'inhale', seconds: 1 },
      { kind: 'exhale', seconds: 1 },
    ],
    name: { or: 'ଭସ୍ତ୍ରିକା (ଭାତି ଶ୍ୱାସ)', hi: 'भस्त्रिका (धौंकनी प्राणायाम)', en: 'Bhastrika (Bellows Breath)' },
    goal: { or: 'ଭାତି ପରି ଦ୍ରୁତ ଓ ସମାନ ଶ୍ୱାସ।', hi: 'धौंकनी जैसी तेज़ और बराबर साँस।', en: 'Quick, even breaths like a bellows.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    caution: {
      or: 'ହୃଦରୋଗ, ଉଚ୍ଚ ରକ୍ତଚାପ, ହାର୍ନିଆ କିମ୍ବା ମୁଣ୍ଡ ବୁଲାଇବା ସମସ୍ୟା ଥିଲେ ବର୍ଜନ।',
      hi: 'हृदयरोग, उच्च रक्तचाप, हर्निया या चक्कर आने पर यह तीव्र अभ्यास न करें।',
      en: 'Avoid in heart disease, severe hypertension, hernia, or vertigo.',
    },
    posture: {
      or: 'ବଜ୍ରାସନ ବା ପଦ୍ମାସନରେ ସମ୍ପୂର୍ଣ୍ଣ ସଳଖ ଓ ଦୃଢ଼ ଭାବେ ବସନ୍ତୁ।',
      hi: 'वज्रासन या पद्मासन में रीढ़ व छाती सीधी रखकर बैठें।',
      en: 'Sit upright with a tall chest in Vajrasana or Padmasana.',
    },
    bestTime: {
      or: 'ସକାଳେ ଖାଲି ପେଟରେ।',
      hi: 'सुबह खाली पेट।',
      en: 'In the morning on an empty stomach.',
    },
    steps: {
      or: [
        'କମାରର ଭାତି ପରି ସମାନ ବଳରେ ଶ୍ୱାସ ନିଅନ୍ତୁ (୧ ସେ) ଓ ଛାଡ଼ନ୍ତୁ (୧ ସେ)।',
        'ଗଣନା ସହ ୧୨ ଟି ଦ୍ରୁତ ଶ୍ୱାସ ନିଅନ୍ତୁ।',
        'ଶେଷ ଶ୍ୱାସକୁ ୮ ସେକେଣ୍ଡ ଧରି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        'ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ି ୨୦ ସେକେଣ୍ଡ ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      ],
      hi: [
        'लुहार की धौंकनी की तरह बराबर ज़ोर से साँस भरें (१ से) और छोड़ें (१ से)।',
        'गिनती के साथ १२ तेज़ साँसें लें।',
        'आख़िरी साँस को ८ सेकंड रोकें (कुंभक)।',
        'धीरे-धीरे साँस छोड़ें और २० सेकंड आराम करें।',
      ],
      en: [
        'Breathe in and out with equal force, like a bellows (1s in, 1s out).',
        'Take 12 quick breaths with the count.',
        'Hold the last breath for 8s (Kumbhaka).',
        'Breathe out slowly and rest for 20s.',
      ],
    },
    benefits: {
      or: [
        'ନେବା ଓ ଛାଡ଼ିବା, ଦୁହିଁରେ ସମାନ ବଳ ଦେବା ଶିଖାଏ।',
        'ବାର ଦ୍ରୁତ ଶ୍ୱାସ, ଆଠ ସେକେଣ୍ଡ ଧରିବା, ପରେ ବିଶ୍ରାମ।',
        'ନାମ "ଭସ୍ତ୍ରା" ରୁ, ଅର୍ଥାତ୍ କମାରର ଭାତି।',
      ],
      hi: [
        'भरने और छोड़ने में बराबर ज़ोर लगाना सिखाता है।',
        'बारह तेज़ साँसें, आठ सेकंड रुकना, फिर आराम।',
        'नाम "भस्त्रा" से है, यानी लुहार की धौंकनी।',
      ],
      en: [
        'Trains equal effort on the in-breath and the out-breath.',
        'Twelve quick breaths, eight seconds of hold, then rest.',
        'The name comes from bhastra, the bellows of a smith.',
      ],
    },
  },
  {
    id: 'sheetkari',
    rounds: 9,
    restSec: 8,
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 6 },
      { kind: 'exhale', seconds: 6 },
    ],
    name: { or: 'ଶୀତ୍କାରୀ (ଶୀତଳ ସୀତ୍କାର)', hi: 'शीत्कारी (शीतकारी प्राणायाम)', en: 'Sheetkari (Hissing Cooling Breath)' },
    goal: { or: 'ଦାନ୍ତ ମଝିରୁ ଥଣ୍ଡା ପବନ ନେବା।', hi: 'दाँतों के बीच से ठंडी हवा भरना।', en: 'Breathe cool air in between the teeth.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା, ଅଧ୍ୟାୟ ୨ (ସେକେଣ୍ଡର ଗଣନା ଆପର)', hi: 'हठयोग प्रदीपिका, अध्याय २ (सेकंड की गिनती ऐप की)', en: 'Hatha Yoga Pradipika, chapter 2 (the seconds are the app’s own)' },
    posture: {
      or: 'ସୁଖାସନରେ ସଳଖ ବସି ମୁଖମଣ୍ଡଳକୁ ସହଜ ରଖନ୍ତୁ।',
      hi: 'सुखासन में सीधे बैठें और चेहरे की मांसपेशियों को ढीला रखें।',
      en: 'Sit upright with an easy spine and relaxed facial muscles.',
    },
    bestTime: {
      or: 'ଗ୍ରୀଷ୍ମ ଋତୁରେ କିମ୍ବା ଦ୍ୱିପହରେ। ଥଣ୍ଡା ଦିନରେ ବା ସର୍ଦ୍ଦି-କାଶରେ କରନ୍ତୁ ନାହିଁ।',
      hi: 'गर्मी के मौसम में या दोपहर को। ठंड में या सर्दी-खाँसी में न करें।',
      en: 'In warm weather or at midday. Leave it out in the cold or with a cough.',
    },
    steps: {
      or: [
        'ଉପର ଓ ତଳ ଦାନ୍ତକୁ ପରସ୍ପର ସହ ହାଲୁକା ଭାବେ ଛୁଆଇଁ ରଖନ୍ତୁ ଏବଂ ଓଠ ଖୋଲନ୍ତୁ।',
        'ଦାନ୍ତ ସନ୍ଧି ଦେଇ "ସୀ-ସୀ..." ଶବ୍ଦ କରି ୪ ସେକେଣ୍ଡ ଥଣ୍ଡା ପବନ ଭିତରକୁ ଟାଣନ୍ତୁ।',
        'ମୁହଁ ବନ୍ଦ କରି ୬ ସେକେଣ୍ଡ ଶ୍ୱାସ ରୋକନ୍ତୁ (କୁମ୍ଭକ)।',
        'ଉଭୟ ନାକପୁଡ଼ା ଦ୍ୱାରା ୬ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        'ऊपर और नीचे के दांतों को हल्का सा जोड़ें और होंठों को खुला रखें।',
        'दांतों के बीच से "सी-सी..." की ध्वनि के साथ ४ सेकंड ठंडी हवा अंदर खींचें।',
        'मुंह बंद करके ६ सेकंड तक श्वास रोककर रखें (कुंभक)।',
        'दोनों नथुनों से ६ सेकंड में शांत भाव से श्वास बाहर छोड़ें (रेचक)।',
      ],
      en: [
        'Lightly touch your upper and lower teeth together while parting your lips gently.',
        'Inhale cool air through the gaps of your teeth with a soft hissing sound for 4s.',
        'Close your mouth and hold your breath peacefully for 6s (Kumbhaka).',
        'Exhale smoothly and slowly through both nostrils for 6s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ଦାନ୍ତ ମଝିରୁ ଆସୁଥିବା ପବନ ପାଟିରେ ଥଣ୍ଡା ଲାଗେ।',
        'ଯାହାଙ୍କ ଜିଭ ମୋଡ଼େ ନାହିଁ, ସେମାନେ ଶୀତଳୀ ବଦଳରେ ଏହା କରିପାରିବେ।',
        '"ସୀ" ର ମୃଦୁ ଶବ୍ଦରୁ ଶ୍ୱାସର ଗତି ଜଣାପଡ଼େ।',
      ],
      hi: [
        'दाँतों के बीच से आती हवा मुँह में ठंडी लगती है।',
        'जिनकी जीभ नहीं मुड़ती, वे शीतली की जगह इसे कर सकते हैं।',
        '"सी" की धीमी आवाज़ से साँस की गति पता चलती है।',
      ],
      en: [
        'Air drawn between the teeth feels cool in the mouth.',
        'A choice for those whose tongue does not roll for Sheetali.',
        'The soft hiss tells you how fast the air comes in.',
      ],
    },
  },
  {
    id: 'dirgha',
    rounds: 7,
    restSec: 6,
    phases: [
      { kind: 'inhale', seconds: 6 },
      { kind: 'exhale', seconds: 6 },
    ],
    name: { or: 'ଦୀର୍ଘ ଶ୍ୱାସ (ତ୍ରିଭାଗୀୟ ଯୌଗିକ ଶ୍ୱାସ)', hi: 'दीर्घ श्वास (त्रि-स्तरीय यौगिक श्वास)', en: 'Dirgha (Three-Part Yogic Breath)' },
    goal: { or: 'ପେଟ, ପଞ୍ଜରା ଓ ଛାତି: ତିନି ଭାଗରେ ପୂରା ଶ୍ୱାସ।', hi: 'पेट, पसलियाँ और छाती: तीन हिस्सों में पूरी साँस।', en: 'A full breath in three parts: belly, ribs, chest.' },
    source: { or: 'ଆଜିର ଯୋଗ ଶ୍ରେଣୀରେ ଶିଖାଯାଉଥିବା ପୂର୍ଣ୍ଣ ଶ୍ୱାସ', hi: 'आज की योग कक्षाओं में सिखाई जाने वाली पूरी साँस', en: 'The full breath as taught in yoga classes today' },
    posture: {
      or: 'ଶବାସନରେ ଶୋଇ କିମ୍ବା ଆରାମଦାୟକ ଆସନରେ ବସନ୍ତୁ। ଗୋଟିଏ ହାତ ପେଟରେ ଓ ଅନ୍ୟଟି ଛାତିରେ ରଖନ୍ତୁ।',
      hi: 'शवासन में लेटकर या आरामदायक आसन में बैठें। एक हाथ पेट पर व दूसरा छाती पर रखें।',
      en: 'Lie down in Shavasana or sit comfortably. Place one hand on belly, one on chest.',
    },
    bestTime: {
      or: 'ଦିନର ଯେକୌଣସି ସମୟରେ; ଶୋଇ ମଧ୍ୟ କରିହେବ।',
      hi: 'दिन में कभी भी; लेटकर भी कर सकते हैं।',
      en: 'Any time of day; you can also do it lying down.',
    },
    steps: {
      or: [
        '୬ ସେକେଣ୍ଡର ପୂରକକୁ ୩ ଭାଗରେ ନିଅନ୍ତୁ: ପ୍ରଥମେ ନାଭି/ପେଟ ଫୁଲାନ୍ତୁ, ପରେ ପଞ୍ଜରା କାନ୍ଥ ପ୍ରସାରିତ କରନ୍ତୁ, ଶେଷରେ ଉପର ଛାତି ଭରନ୍ତୁ।',
        '୬ ସେକେଣ୍ଡର ରେଚକ ଓଲଟା କ୍ରମରେ କରନ୍ତୁ: ପ୍ରଥମେ ଉପର ଛାତି ଖାଲି କରନ୍ତୁ, ପରେ ପଞ୍ଜରା, ଓ ଶେଷରେ ପେଟ ଭିତରକୁ ନିଅନ୍ତୁ।',
        'ଶ୍ୱାସ ପ୍ରକ୍ରିୟାକୁ ଏକ ସୁମଧୁର ତରଙ୍ଗ ପରି ସୁଗମ ରଖନ୍ତୁ।',
      ],
      hi: [
        '६ सेकंड के पूरक को ३ चरणों में भरें: पहले नाभि/पेट फुलाएं, फिर पसलियां, अंत में ऊपरी छाती।',
        '६ सेकंड के रेचक को उल्टे क्रम में छोड़ें: पहले छाती खाली करें, फिर पसलियां, अंत में पेट अंदर खींचें।',
        'पूरी प्रक्रिया को एक शांत समुद्री लहर की भांति सहज व निर्बाध रखें।',
      ],
      en: [
        'Inhale continuously over 6s in 3 fluid zones: expand lower belly, widen middle ribcage, and lift upper chest.',
        'Exhale smoothly over 6s in reverse: relax upper collarbones, narrow ribcage, and draw navel toward spine.',
        'Let the breath move like a gentle ocean wave without any jerking.',
      ],
    },
    benefits: {
      or: [
        'ନୂଆ ଲୋକଙ୍କ ପାଇଁ ସହଜ: ଶ୍ୱାସ ଧରିବାକୁ ପଡ଼େ ନାହିଁ।',
        'ଶ୍ୱାସ ପେଟରୁ ଆରମ୍ଭ ହୋଇ ଉପରକୁ ଯାଏ, ଏହା ଅନୁଭବ କରିବା ଶିଖାଏ।',
        'ନେବା ଓ ଛାଡ଼ିବା ସମାନ, ଛଅ ସେକେଣ୍ଡ ଲେଖାଏଁ।',
      ],
      hi: [
        'नए लोगों के लिए आसान: साँस रोकनी नहीं पड़ती।',
        'साँस पेट से शुरू होकर ऊपर जाती है, यह महसूस करना सिखाता है।',
        'भरना और छोड़ना बराबर, छह-छह सेकंड।',
      ],
      en: [
        'Easy for beginners: there is no holding.',
        'Teaches you to feel the breath rise from the belly.',
        'In and out are equal, six seconds each.',
      ],
    },
  },
];

export const PHASE_ACTION_HINT: Record<BreathPhaseKind, Record<'or' | 'hi' | 'en', string>> = {
  inhale: {
    or: 'ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ',
    hi: 'श्वास अंदर भरें',
    en: 'Breathe In',
  },
  hold: {
    or: 'ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ',
    hi: 'श्वास रोक कर रखें',
    en: 'Hold Breath',
  },
  exhale: {
    or: 'ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ',
    hi: 'श्वास बाहर छोड़ें',
    en: 'Breathe Out',
  },
  holdEmpty: {
    or: 'ବାହାରେ ରୋକି ରଖନ୍ତୁ',
    hi: 'श्वास बाहर रोकें',
    en: 'Hold Empty',
  },
  rest: {
    or: 'ସାଧାରଣ ଶ୍ୱାସ ଓ ବିଶ୍ରାମ',
    hi: 'सामान्य श्वास व विश्राम',
    en: 'Relax & Breathe Normally',
  },
};

// Plain tones made on the phone by the app's own synthesiser (core/audio/meditation_synthesizer).
// The pitch numbers (carrierHz / beatHz) only tell the synthesiser what to play: no healing,
// "frequency" or brain-wave claim is made for any of them on screen. Each tone is named by the
// use it is offered for (a chakra to keep in mind, rest, japa), never by its pitch.
const APP_TONE = { or: 'ଆପ୍‌ରେ ତିଆରି ସ୍ୱର', hi: 'ऐप में बना स्वर', en: 'Made by the app' };
const CHAKRA_CUSTOM = {
  or: 'ଆପ୍‌ରେ ତିଆରି ସ୍ୱର • ଚକ୍ର ସହ ଯୋଡ଼ିବା ଆଧୁନିକ ଧ୍ୟାନ ରୀତି',
  hi: 'ऐप में बना स्वर • चक्र से जोड़ना आज की ध्यान-रीति है',
  en: 'Made by the app • pairing a tone with a chakra is a modern meditation custom',
};

export const SOUND_PROGRAMS: SoundProgram[] = [
  {
    id: 'om-136',
    carrierHz: 136.1,
    volume: 0.35,
    name: { or: 'ଓଁକାର ସ୍ୱର', hi: 'ओंकार स्वर', en: 'Om drone' },
    desc: { or: 'ଗମ୍ଭୀର ସ୍ଥିର ସ୍ୱର, ଓଁ ଉଚ୍ଚାରଣ ସହ ମିଶେ।', hi: 'गहरा, स्थिर स्वर जो ॐ के उच्चारण के साथ मिलता है।', en: 'A deep, steady drone that sits under a chanted Om.' },
    source: APP_TONE,
    category: 'cosmic',
    chakra: { or: 'ଓଁକାର ଓ ଜପ', hi: 'ओंकार व जप', en: 'Om & japa' },
    benefit: { or: 'ଚୁପ୍ ବସିବା, ଜପ ଓ ଓଁ ଉଚ୍ଚାରଣ ସମୟରେ ବଜାନ୍ତୁ।', hi: 'मौन बैठने, जप और ॐ उच्चारण के समय बजाएँ।', en: 'Play it while sitting quietly, doing japa or chanting Om.' },
    color: '#EAB308',
    icon: '🕉️',
  },
  {
    id: 'schumann',
    carrierHz: 432,
    beatHz: 7.83,
    volume: 0.3,
    name: { or: 'ଦୁଇ-କାନ ସ୍ୱର', hi: 'दो-कान स्वर', en: 'Two-ear tone' },
    desc: { or: 'ବାମ ଓ ଡାହାଣ କାନକୁ ଅଳ୍ପ ଭିନ୍ନ ସ୍ୱର ଯାଏ, ତେଣୁ ଏକ ଧୀର ଲହରୀ ଶୁଣାଯାଏ।', hi: 'बाएँ और दाएँ कान में थोड़े अलग स्वर जाते हैं, इसलिए एक धीमी लहर सुनाई देती है।', en: 'Each ear gets a slightly different pitch, so you hear a slow wave.' },
    source: APP_TONE,
    category: 'cosmic',
    chakra: { or: 'ଇୟରଫୋନ୍ ଲଗାନ୍ତୁ', hi: 'ईयरफ़ोन लगाएँ', en: 'Use earphones' },
    benefit: { or: 'କେବଳ ଇୟରଫୋନ୍‌ରେ ଶୁଣାଯାଏ; ସ୍ପିକରରେ ସାଧାରଣ ସ୍ୱର ପରି ଲାଗେ।', hi: 'लहर सिर्फ़ ईयरफ़ोन में सुनाई देती है; स्पीकर पर साधारण स्वर लगता है।', en: 'The wave is heard only with earphones; on a speaker it is a plain tone.' },
    color: '#38BDF8',
    icon: '🎧',
  },
  {
    id: 's396',
    carrierHz: 396,
    volume: 0.32,
    name: { or: 'ମୂଳାଧାର ଧ୍ୟାନ ସ୍ୱର', hi: 'मूलाधार ध्यान स्वर', en: 'Muladhara focus tone' },
    desc: { or: 'ମେରୁଦଣ୍ଡର ମୂଳରେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ ନିମ୍ନ ସ୍ୱର।', hi: 'रीढ़ के मूल पर ध्यान रखते समय के लिए धीमा स्वर।', en: 'A low tone for keeping attention at the base of the spine.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ମୂଳାଧାର • ୧ମ ଚକ୍ର', hi: 'मूलाधार • पहला चक्र', en: 'Muladhara • 1st chakra' },
    benefit: { or: 'ସ୍ଥିର ହୋଇ ବସି ଧୀରେ ଶ୍ୱାସ ନେବା ସମୟରେ ବଜାନ୍ତୁ।', hi: 'स्थिर बैठकर धीमी सांस लेते समय बजाएँ।', en: 'Play it while sitting still and breathing slowly.' },
    color: '#EF4444',
    icon: '🔴',
  },
  {
    id: 's417',
    carrierHz: 417,
    volume: 0.32,
    name: { or: 'ସ୍ୱାଧିଷ୍ଠାନ ଧ୍ୟାନ ସ୍ୱର', hi: 'स्वाधिष्ठान ध्यान स्वर', en: 'Swadhisthana focus tone' },
    desc: { or: 'ନାଭି ତଳେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ କୋମଳ ସ୍ୱର।', hi: 'नाभि के नीचे ध्यान रखते समय के लिए कोमल स्वर।', en: 'A soft tone for keeping attention just below the navel.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ସ୍ୱାଧିଷ୍ଠାନ • ୨ୟ ଚକ୍ର', hi: 'स्वाधिष्ठान • दूसरा चक्र', en: 'Swadhisthana • 2nd chakra' },
    benefit: { or: 'ଦିନ ଆରମ୍ଭ ପୂର୍ବରୁ ଅଳ୍ପ ସମୟ ଚୁପ୍ ବସିବା ପାଇଁ।', hi: 'दिन शुरू करने से पहले थोड़ी देर शांत बैठने के लिए।', en: 'For a short quiet sit before the day begins.' },
    color: '#F97316',
    icon: '🟠',
  },
  {
    id: 's528',
    carrierHz: 528,
    volume: 0.3,
    name: { or: 'ମୈତ୍ରୀ ଧ୍ୟାନ ସ୍ୱର', hi: 'मैत्री ध्यान स्वर', en: 'Kindness meditation tone' },
    desc: { or: 'ମଧ୍ୟମ, ଉଷ୍ମ ସ୍ୱର, ମୈତ୍ରୀ ଓ କରୁଣା ଧ୍ୟାନ ପାଇଁ।', hi: 'मध्यम, गर्म स्वर, मैत्री और करुणा ध्यान के लिए।', en: 'A warm middle tone for a kindness and compassion meditation.' },
    source: APP_TONE,
    category: 'chakra',
    chakra: { or: 'ମୈତ୍ରୀ ଧ୍ୟାନ', hi: 'मैत्री ध्यान', en: 'Kindness meditation' },
    benefit: { or: 'ସମସ୍ତଙ୍କ ମଙ୍ଗଳ କାମନା କରି ବସିବା ସମୟରେ ବଜାନ୍ତୁ।', hi: 'सबके मंगल की कामना करते हुए बैठें, तब बजाएँ।', en: 'Play it while you sit wishing well to everyone.' },
    color: '#FACC15',
    icon: '✨',
  },
  {
    id: 's639',
    carrierHz: 639,
    volume: 0.3,
    name: { or: 'ଅନାହତ ଧ୍ୟାନ ସ୍ୱର', hi: 'अनाहत ध्यान स्वर', en: 'Anahata focus tone' },
    desc: { or: 'ଛାତି ମଝିରେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ ସ୍ପଷ୍ଟ ସ୍ୱର।', hi: 'छाती के बीच ध्यान रखते समय के लिए साफ़ स्वर।', en: 'A clear tone for keeping attention at the centre of the chest.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ଅନାହତ • ୪ର୍ଥ ଚକ୍ର', hi: 'अनाहत • चौथा चक्र', en: 'Anahata • 4th chakra' },
    benefit: { or: 'କ୍ଷମା ଓ କୃତଜ୍ଞତା ବିଷୟରେ ଚିନ୍ତନ କରିବା ସମୟରେ।', hi: 'क्षमा और कृतज्ञता पर मनन करते समय।', en: 'While reflecting on forgiveness and gratitude.' },
    color: '#10B981',
    icon: '💚',
  },
  {
    id: 's741',
    carrierHz: 741,
    volume: 0.3,
    name: { or: 'ବିଶୁଦ୍ଧ ଧ୍ୟାନ ସ୍ୱର', hi: 'विशुद्ध ध्यान स्वर', en: 'Vishuddha focus tone' },
    desc: { or: 'କଣ୍ଠରେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ ଉଜ୍ଜ୍ୱଳ ସ୍ୱର।', hi: 'कंठ पर ध्यान रखते समय के लिए उजला स्वर।', en: 'A bright tone for keeping attention at the throat.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ବିଶୁଦ୍ଧ • ୫ମ ଚକ୍ର', hi: 'विशुद्ध • पाँचवाँ चक्र', en: 'Vishuddha • 5th chakra' },
    benefit: { or: 'ଉଜ୍ଜାୟୀ ବା ମନ୍ତ୍ର ଉଚ୍ଚାରଣ ସହ ବଜାନ୍ତୁ।', hi: 'उज्जायी या मंत्र उच्चारण के साथ बजाएँ।', en: 'Play it with Ujjayi breath or while chanting.' },
    color: '#0EA5E9',
    icon: '🔷',
  },
  {
    id: 's852',
    carrierHz: 852,
    volume: 0.3,
    name: { or: 'ଆଜ୍ଞା ଧ୍ୟାନ ସ୍ୱର', hi: 'आज्ञा ध्यान स्वर', en: 'Ajna focus tone' },
    desc: { or: 'ଭ୍ରୂମଧ୍ୟରେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ ଘଣ୍ଟି ପରି ଉଚ୍ଚ ସ୍ୱର।', hi: 'भ्रूमध्य पर ध्यान रखते समय के लिए घंटी जैसा ऊँचा स्वर।', en: 'A high, bell-like tone for keeping attention between the eyebrows.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ଆଜ୍ଞା • ୬ଷ୍ଠ ଚକ୍ର', hi: 'आज्ञा • छठा चक्र', en: 'Ajna • 6th chakra' },
    benefit: { or: 'ତ୍ରାଟକ ବା ଆଖି ବନ୍ଦ କରି ବସିବା ସମୟରେ।', hi: 'त्राटक या आँखें बंद करके बैठते समय।', en: 'During Trataka or a sit with closed eyes.' },
    color: '#6366F1',
    icon: '👁️',
  },
  {
    id: 's963',
    carrierHz: 963,
    volume: 0.28,
    name: { or: 'ସହସ୍ରାର ଧ୍ୟାନ ସ୍ୱର', hi: 'सहस्रार ध्यान स्वर', en: 'Sahasrara focus tone' },
    desc: { or: 'ମୁଣ୍ଡ ଉପରେ ଧ୍ୟାନ ରଖିବା ସମୟ ପାଇଁ ସୂକ୍ଷ୍ମ ଉଚ୍ଚ ସ୍ୱର।', hi: 'सिर के ऊपर ध्यान रखते समय के लिए महीन ऊँचा स्वर।', en: 'A fine high tone for keeping attention at the crown of the head.' },
    source: CHAKRA_CUSTOM,
    category: 'chakra',
    chakra: { or: 'ସହସ୍ରାର • ୭ମ ଚକ୍ର', hi: 'सहस्रार • सातवाँ चक्र', en: 'Sahasrara • 7th chakra' },
    benefit: { or: 'ମୌନ ଧ୍ୟାନ ପାଇଁ ବହୁତ ଧୀମା ଭଲ୍ୟୁମ୍‌ରେ ବଜାନ୍ତୁ।', hi: 'मौन ध्यान के लिए बहुत धीमी आवाज़ में बजाएँ।', en: 'Keep it very low for a silent sit.' },
    color: '#A855F7',
    icon: '👑',
  },
  {
    id: 's174',
    carrierHz: 174,
    volume: 0.3,
    name: { or: 'ଗମ୍ଭୀର ବିଶ୍ରାମ ସ୍ୱର', hi: 'गहरा विश्राम स्वर', en: 'Low rest tone' },
    desc: { or: 'ଶରୀରକୁ ଢିଲା କରି ଶୋଇବା ସମୟ ପାଇଁ ବହୁତ ନିମ୍ନ ସ୍ୱର।', hi: 'शरीर ढीला छोड़कर लेटने के समय के लिए बहुत धीमा, गहरा स्वर।', en: 'A very low tone for lying down and letting the body go loose.' },
    source: APP_TONE,
    category: 'healing',
    chakra: { or: 'ଶବାସନ ଓ ବିଶ୍ରାମ', hi: 'शवासन व विश्राम', en: 'Shavasana & rest' },
    benefit: { or: 'ଶବାସନ ବା ରାତିରେ ଶୋଇବା ପୂର୍ବରୁ ବଜାନ୍ତୁ।', hi: 'शवासन में या रात को सोने से पहले बजाएँ।', en: 'Play it in Shavasana or before sleep.' },
    color: '#14B8A6',
    icon: '🌿',
  },
  {
    id: 's285',
    carrierHz: 285,
    volume: 0.3,
    name: { or: 'କୋମଳ ବିଶ୍ରାମ ସ୍ୱର', hi: 'कोमल विश्राम स्वर', en: 'Soft rest tone' },
    desc: { or: 'ଦିନର କାମ ପରେ ଚୁପ୍ ବସିବା ପାଇଁ କୋମଳ ସ୍ୱର।', hi: 'दिन के काम के बाद शांत बैठने के लिए कोमल स्वर।', en: 'A gentle tone for sitting quietly after the day’s work.' },
    source: APP_TONE,
    category: 'healing',
    chakra: { or: 'ସନ୍ଧ୍ୟା ବିଶ୍ରାମ', hi: 'संध्या विश्राम', en: 'Evening rest' },
    benefit: { or: 'ଧୀରେ ଶ୍ୱାସ ଅଭ୍ୟାସ ସହ ବଜାନ୍ତୁ।', hi: 'धीमे श्वास अभ्यास के साथ बजाएँ।', en: 'Play it with a slow breathing practice.' },
    color: '#06B6D4',
    icon: '💎',
  },
  {
    id: 'gayatri-108',
    carrierHz: 108,
    volume: 0.32,
    name: { or: 'ଜପ ଆଧାର ସ୍ୱର', hi: 'जप आधार स्वर', en: 'Japa drone' },
    desc: { or: '୧୦୮ ମାଳା ଜପ ତଳେ ବାଜୁଥିବା ଗମ୍ଭୀର ଆଧାର ସ୍ୱର।', hi: '१०८ मनकों के जप के नीचे बजने वाला गहरा आधार स्वर।', en: 'A deep base tone to keep under a 108-bead japa.' },
    source: APP_TONE,
    category: 'cosmic',
    chakra: { or: 'ଓଁକାର ଓ ଜପ', hi: 'ओंकार व जप', en: 'Om & japa' },
    benefit: { or: 'ମାଳା ଜପ, ଗାୟତ୍ରୀ ଓ ସକାଳ ପ୍ରାର୍ଥନା ସମୟରେ।', hi: 'माला जप, गायत्री और प्रातः प्रार्थना के समय।', en: 'During mala japa, the Gayatri and morning prayer.' },
    color: '#F59E0B',
    icon: '📿',
  },
];

export function totalProgramSeconds(p: BreathProgram): number {
  const cycleSec = p.phases.reduce((s, x) => s + x.seconds, 0) * (p.cyclesPerRound ?? 1) + (p.holdAfterCyclesSec ?? 0);
  return cycleSec * p.rounds + Math.max(0, p.rounds - 1) * p.restSec;
}

export const PHASE_LABEL: Record<BreathPhaseKind, Record<'or' | 'hi' | 'en', string>> = {
  inhale: { or: 'ପୂରକ', hi: 'पूरक', en: 'Inhale' },
  hold: { or: 'କୁମ୍ଭକ', hi: 'कुंभक', en: 'Hold' },
  exhale: { or: 'ରେଚକ', hi: 'रेचक', en: 'Exhale' },
  holdEmpty: { or: 'ବାହ୍ୟ କୁମ୍ଭକ', hi: 'बाह्य कुंभक', en: 'Hold empty' },
  rest: { or: 'ବିଶ୍ରାମ', hi: 'विश्राम', en: 'Rest' },
};

export const ALL_BREATH = { BREATH_PROGRAMS, MORE_BREATH };
