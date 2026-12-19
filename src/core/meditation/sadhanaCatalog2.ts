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
    name: { or: 'କପାଳଭାତି (ଅଗ୍ନି ଶୁଦ୍ଧି)', hi: 'कपालभाति (अग्नि शुद्धि)', en: 'Kapalabhati (Skull Shining Breath)' },
    goal: { or: 'ମସ୍ତିଷ୍କ ସତେଜତା ଓ ପାଚନ ଶକ୍ତି ଜାଗୃତି।', hi: 'मस्तिष्क स्फूर्ति एवं जठराग्नि प्रदीप्ति।', en: 'Mental clarity and invigorating abdominal breath.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୩୫–୨.୩୭', hi: 'हठयोग प्रदीपिका २.३५–२.३७', en: 'Hatha-Yoga-Pradipika 2.35–2.37' },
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
        '୧. ପେଟକୁ ଭିତରକୁ ସଙ୍କୁଚିତ କରି ନାକପୁଡ଼ା ଦେଇ ଝଟ୍‌କା ସହ ଶ୍ୱାସ ବାହାରକୁ ଫିଙ୍ଗନ୍ତୁ (ସକ୍ରିୟ ରେଚକ)।',
        '୨. ଶ୍ୱାସ ଗ୍ରହଣ ସ୍ୱତଃସ୍ଫୂର୍ତ୍ତ (ନିଷ୍କ୍ରିୟ ପୂରକ) ହେବାକୁ ଦିଅନ୍ତୁ — କେବଳ ଛାଡ଼ିବା ଉପରେ ଧ୍ୟାନ ଦିଅନ୍ତୁ।',
        '୩. ପ୍ରତି ଚକ୍ରରେ ମଣ୍ଡଳ ସହ ୧୫ ଟି ଛନ୍ଦବଦ୍ଧ ଷ୍ଟ୍ରୋକ୍ କରନ୍ତୁ ଏବଂ ୨୦ ସେକେଣ୍ଡ ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      ],
      hi: [
        '१. पेट की मांसपेशियों को रीढ़ की ओर झटका देकर नाक से तीव्र गति से श्वास बाहर फेंकें (सक्रिय रेचक)।',
        '२. श्वास अंदर स्वतः आने दें — भरने के लिए प्रयास न करें, केवल बाहर फेंकने पर ध्यान रखें।',
        '३. प्रत्येक दौर में मंडल के साथ १५ लयबद्ध स्ट्रोक करें और २० सेकंड शांत विश्राम लें।',
      ],
      en: [
        '1. Briskly exhale through both nostrils by contracting your lower abdominal wall inward.',
        '2. Allow inhalation to occur passively as the belly naturally relaxes.',
        '3. Complete 15 paced strokes per round with the orb, followed by a calm 20s rest.',
      ],
    },
    benefits: {
      or: [
        'ଆଳସ୍ୟ ଓ ତନ୍ଦ୍ରା ଦୂର କରି ସକାଳୁ ମନରେ ସତେଜତା ଓ ସ୍ପଷ୍ଟତା ଆଣେ।',
        'ପ୍ରତି ଝଟକା ନିଃଶ୍ୱାସରେ ପେଟର ମାଂସପେଶୀ କାମ କରେ।',
        'ନାକ ଓ ଶ୍ୱାସପଥକୁ ପରିଷ୍କାର ଓ ମୁକ୍ତ ରଖିବାରେ ସାହାଯ୍ୟ କରେ।',
      ],
      hi: [
        'आलस्य व सुस्ती दूर कर मन में स्फूर्ति और स्पष्टता लाता है।',
        'हर झटकेदार सांस में पेट की मांसपेशियाँ काम करती हैं।',
        'नासा मार्ग और श्वसन पथ को स्वच्छ रखने में मदद करता है।',
      ],
      en: [
        'Dispels morning sluggishness and promotes crisp mental alertness.',
        'Each sharp out-breath works the belly muscles.',
        'Helps clear nasal passages through rhythmic brisk exhalation.',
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
    goal: { or: 'ଜିଭ ଦେଇ ଥଣ୍ଡା ଶ୍ୱାସ ନେଇ ଶାନ୍ତ ହେବା।', hi: 'जीभ से ठंडी सांस लेकर शांत होना।', en: 'Breathe in cool air over the tongue and settle down.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୫୪–୨.୫୬', hi: 'हठयोग प्रदीपिका २.५४–२.५६', en: 'Hatha-Yoga-Pradipika 2.54–2.56' },
    posture: {
      or: 'ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ। ହାତ କୋଳରେ ରଖନ୍ତୁ।',
      hi: 'सुखासन में आरामदायक मुद्रा में बैठें। हाथ गोद में रखें।',
      en: 'Sit comfortably in Sukhasana with hands resting in your lap.',
    },
    bestTime: {
      or: 'ଗ୍ରୀଷ୍ମ ଋତୁରେ, ମଧ୍ୟାହ୍ନରେ କିମ୍ବା ଶରୀରରେ ଉତ୍ତାପ ଅନୁଭବ ହେଲେ।',
      hi: 'गर्मी के मौसम में, दोपहर या शरीर में अतिरिक्त ऊष्मा होने पर।',
      en: 'During warm weather, mid-day, or after vigorous activity.',
    },
    steps: {
      or: [
        '୧. ଜିଭକୁ ପାଟିରୁ ସାମାନ୍ୟ ବାହାର କରି ଏକ ନଳୀ ଆକାରରେ ଗୋଲ କରନ୍ତୁ।',
        '୨. ସେହି ଜିଭ ନଳୀ ମାଧ୍ୟମରେ ୫ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ଥଣ୍ଡା ପବନ ଧୀରେ ଭିତରକୁ ନିଅନ୍ତୁ।',
        '୩. ମୁହଁ ବନ୍ଦ କରି ୫ ସେକେଣ୍ଡ ଶ୍ୱାସ ରୋକନ୍ତୁ (କୁମ୍ଭକ)।',
        '୪. ଉଭୟ ନାକପୁଡ଼ା ଦ୍ୱାରା ୬ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ସମ୍ପୂର୍ଣ୍ଣ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        '१. जीभ को थोड़ा बाहर निकालकर एक नली की तरह गोल मोड़ें।',
        '२. जीभ की नली से ५ सेकंड तक ठंडी वायु धीरे-धीरे अंदर खींचें।',
        '३. मुंह बंद करें और ५ सेकंड तक शांत भाव से सांस रोकें (कुंभक)।',
        '४. दोनों नथुनों से ६ सेकंड में धीरे-धीरे पूरी सांस छोड़ें (रेचक)।',
      ],
      en: [
        '1. Extend your tongue slightly past your lips and curl its sides into an O-shaped straw.',
        '2. Inhale cool air through the curled tongue for 5s, noticing the cooling sensation.',
        '3. Close your mouth and hold your breath peacefully for 5s (Kumbhaka).',
        '4. Exhale smoothly through both nostrils over 6s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ଗ୍ରୀଷ୍ମକାଳୀନ ଉତ୍ତାପ ଓ ଶୁଷ୍କତା ପରେ ମନ ଓ ଶରୀରକୁ ଶୀତଳତା ପ୍ରଦାନ କରେ।',
        'ଅତ୍ୟଧିକ ଉତ୍ତେଜନା ଓ କ୍ରୋଧ ଶାନ୍ତ କରି ମାନସିକ ପ୍ରସନ୍ନତା ଆଣେ।',
        'ଧୀର ଓ ଶୀତଳ ଶ୍ୱାସକ୍ରିୟା ମାଧ୍ୟମରେ ସ୍ନାୟୁତନ୍ତ୍ରକୁ ଆରାମ ଦିଏ।',
      ],
      hi: [
        'ग्रीष्म की ऊष्मा और थकान के बाद शरीर व मन को शीतलता प्रदान करता है।',
        'क्रोध, चिड़चिड़ापन और मानसिक आवेश को शांत कर प्रसन्नता देता है।',
        'धीमी श्वसन लय द्वारा तंत्रिका तंत्र को विश्राम प्रदान करता है।',
      ],
      en: [
        'Creates a noticeable evaporative cooling sensation in breath and throat.',
        'Calms heated irritability, frustration, and emotional agitation.',
        'Supports slower breathing cadence and parasympathetic relaxation.',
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
    goal: { or: 'ଚାରି ପର୍ଯ୍ୟାୟର ସମାନ ଛନ୍ଦ ଦ୍ୱାରା ମନକୁ ସ୍ଥିର କରିବା।', hi: 'समान चतुष्कोण लय द्वारा चित्त वृत्तियों को शांत करना।', en: 'Equal 4-part rhythm for grounded mental composure.' },
    source: { or: 'ପାତଞ୍ଜଳ ଯୋଗସୂତ୍ର ୨.୫୦ • ସମବୃତ୍ତି ପ୍ରାଣାୟାମ', hi: 'पातंजल योगसूत्र २.५० • समवृत्ति प्राणायाम', en: 'Patanjali Yoga-Sutras 2.50 • Sama-Vritti' },
    posture: {
      or: 'ମେରୁଦଣ୍ଡ ସଳଖ ରଖି ଯେକୌଣସି ଆସନରେ ସ୍ଥିର ଭାବେ ବସନ୍ତୁ।',
      hi: 'रीढ़ सीधी रखकर किसी भी आरामदायक आसन में बैठें।',
      en: 'Sit upright with a tall, grounded posture in any comfortable seat.',
    },
    bestTime: {
      or: 'ପରୀକ୍ଷା, ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ ନିଷ୍ପତ୍ତି ପୂର୍ବରୁ କିମ୍ବା ଅତ୍ୟଧିକ ଚାପ ସମୟରେ।',
      hi: 'परीक्षा, महत्वपूर्ण निर्णय से पूर्व या अत्यधिक तनाव के क्षणों में।',
      en: 'Before focused study, key decisions, or during busy stress.',
    },
    steps: {
      or: [
        '୧. ନାକ ଦ୍ୱାରା ୪ ସେକେଣ୍ଡରେ ସୁଗମ ଭାବେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (ପୂରକ)।',
        '୨. ଫୁସଫୁସ ପୂର୍ଣ୍ଣ ରଖି ୪ ସେକେଣ୍ଡ ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ (ଆନ୍ତଃ କୁମ୍ଭକ)।',
        '୩. ୪ ସେକେଣ୍ଡରେ ନିୟନ୍ତ୍ରିତ ଭାବେ ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
        '୪. ଫୁସଫୁସ ଖାଲି ଅବସ୍ଥାରେ ୪ ସେକେଣ୍ଡ ବାହାରେ ଶ୍ୱାସ ରୋକନ୍ତୁ (ବାହ୍ୟ କୁମ୍ଭକ)।',
      ],
      hi: [
        '१. दोनों नथुनों से ४ सेकंड में शांत भाव से श्वास अंदर भरें (पूरक)।',
        '२. फेफड़े भरकर ४ सेकंड बिना तनाव श्वास अंदर रोकें (आंतरिक कुंभक)।',
        '३. ४ सेकंड में धीरे-धीरे पूरी श्वास बाहर छोड़ें (रेचक)।',
        '४. फेफड़े खाली रखकर ४ सेकंड श्वास बाहर ही रोकें (बाह्य कुंभक)।',
      ],
      en: [
        '1. Inhale smoothly through your nose for 4s (Puraka).',
        '2. Hold your breath calmly with full lungs for 4s (Internal Kumbhaka).',
        '3. Exhale steadily through your nose for 4s (Rechaka).',
        '4. Hold empty with relaxed lungs for 4s (External Kumbhaka).',
      ],
    },
    benefits: {
      or: [
        'ହୃଦୟ ଓ ଶ୍ୱାସକ୍ରିୟାର ଗତିକୁ ସମାନ କରି ମାନସିକ ଚାପ ହ୍ରାସ କରେ।',
        'ଆକସ୍ମିକ ଘବରାହଟ ଓ ଉଦ୍‌ବେଗରୁ ମୁକ୍ତି ଦେଇ ସ୍ପଷ୍ଟ ଚିନ୍ତନ ଆଣେ।',
        'ମନର ଅସ୍ଥିରତା କମାଇ ଧ୍ୟାନ ପାଇଁ ପ୍ରସ୍ତୁତ କରେ।',
      ],
      hi: [
        'श्वसन और हृदय लय को संतुलित कर मानसिक तनाव कम करता है।',
        'घबराहट व आवेश के क्षणों में मानसिक स्पष्टता व धैर्य प्रदान करता है।',
        'चित्त की चंचलता शांत कर ध्यान का सुगम मार्ग प्रशस्त करता है।',
      ],
      en: [
        'Steadies rapid breathing and lowers heightened stress reactivity.',
        'Builds calm clarity and emotional poise before demanding tasks.',
        'Prepares the mind for a quiet sit.',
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
    name: { or: 'ଭସ୍ତ୍ରିକା (ଧମନୀ / କମାର ଭାତି)', hi: 'भस्त्रिका (धौंकनी प्राणायाम)', en: 'Bhastrika (Bellows Breath)' },
    goal: { or: 'ପ୍ରାଣ ଶକ୍ତି ଜାଗୃତି ଓ ଆଳସ୍ୟ ନିବାରଣ।', hi: 'प्राण ऊर्जा जागरण एवं आलस्य निवारण।', en: 'Awaken vitality and clear stagnant lethargy.' },
    source: { or: 'ହଠଯୋଗ ପ୍ରଦୀପିକା ୨.୫୯–୨.୬୭', hi: 'हठयोग प्रदीपिका २.५९–२.६७', en: 'Hatha-Yoga-Pradipika 2.59–2.67' },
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
      or: 'ଶୀତ ଋତୁରେ କିମ୍ବା ପ୍ରାତଃକାଳରେ ଶରୀରରେ ଆଳସ୍ୟ ଥିଲେ।',
      hi: 'शीत ऋतु में या प्रातःकाल जब शरीर में सुस्ती व आलस्य हो।',
      en: 'Early morning or cool weather to dispel lethargy.',
    },
    steps: {
      or: [
        '୧. କମାରର ଭାତି ପରି ଛାତି ଫୁଲାଇ ସମାନ ବେଗରେ ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ (୧ ସେ) ଓ ଛାଡ଼ନ୍ତୁ (୧ ସେ)।',
        '୨. ମଣ୍ଡଳ ସହ ୧୨ ଟି ଛନ୍ଦବଦ୍ଧ ଶ୍ୱାସ ନେବା ପରେ ଶେଷରେ ଏକ ଗଭୀର ଶ୍ୱାସ ନିଅନ୍ତୁ।',
        '୩. ଶ୍ୱାସକୁ ୮ ସେକେଣ୍ଡ ପର୍ଯ୍ୟନ୍ତ ଭିତରେ ସ୍ଥିର ଭାବେ ଧରି ରଖନ୍ତୁ (କୁମ୍ଭକ)।',
        '୪. ଧୀରେ ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ି ୨୦ ସେକେଣ୍ଡ ପୂର୍ଣ୍ଣ ବିଶ୍ରାମ ନିଅନ୍ତୁ।',
      ],
      hi: [
        '१. लुहार की धौंकनी की तरह छाती फुलाकर समान गति से श्वास अंदर भरें (१ से) और बाहर छोड़ें (१ से)।',
        '२. मंडल के साथ १२ तीव्र श्वासों के बाद अंत में एक गहरी श्वास अंदर खींचें।',
        '३. श्वास को ८ सेकंड तक शांत भाव से रोककर रखें (कुंभक)।',
        '४. धीरे-धीरे पूरी श्वास छोड़ें और २० सेकंड तक परम शांति का अनुभव करें।',
      ],
      en: [
        '1. Rhythmically breathe in and out with gentle bellows-like bellows vigor (1s in / 1s out).',
        '2. Follow the orb through 12 brisk cycles, finishing with one full deep inhalation.',
        '3. Retain the breath calmly for 8s (Kumbhaka) with an upright spine.',
        '4. Exhale smoothly and rest quietly for 20s before the next round.',
      ],
    },
    benefits: {
      or: [
        'ଶରୀରରେ ଉଷ୍ମତା ଓ ତାଜା ପ୍ରାଣ ଶକ୍ତି ସଞ୍ଚାର କରେ।',
        'ବାତ, ପିତ୍ତ ଓ କଫ — ତ୍ରିଦୋଷ ସନ୍ତୁଳନରେ ଆୟୁର୍ବେଦିକ ଭାବେ ସହାୟକ।',
        'ତନ୍ଦ୍ରା ଓ ମାନସିକ କ୍ଳାନ୍ତି ଦୂର କରି ଉତ୍ସାହ ବୃଦ୍ଧି କରେ।',
      ],
      hi: [
        'शरीर में स्फूर्ति और ताजा प्राण ऊर्जा का संचार करता है।',
        'आयुर्वेद के अनुसार वात, पित्त और कफ संतुलन में सहायक माना गया है।',
        'सुस्ती और मानसिक थकान दूर कर उत्साह बढ़ाता है।',
      ],
      en: [
        'Brings a feeling of alertness and warmth on sluggish mornings.',
        'Traditionally valued in Ayurveda for balancing Vata, Pitta, and Kapha.',
        'Clears nasal pathways and energizes body and attention.',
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
    goal: { or: 'ଦାନ୍ତ ମାଧ୍ୟମରେ ଶରୀର ଓ ମନକୁ ଥଣ୍ଡା ଓ ଶାନ୍ତ ରଖିବା।', hi: 'दांतों के माध्यम से शीतलता का संचार व पित्त शांति।', en: 'Cooling breath practice via gentle dental airflow.' },
    source: { or: 'ଘେରଣ୍ଡ ସଂହିତା ୫.୮୦–୫.୮୨', hi: 'घेरंड संहिता ५.८०–५.८२', en: 'Gheranda-Samhita 5.80–5.82' },
    posture: {
      or: 'ସୁଖାସନରେ ସଳଖ ବସି ମୁଖମଣ୍ଡଳକୁ ସହଜ ରଖନ୍ତୁ।',
      hi: 'सुखासन में सीधे बैठें और चेहरे की मांसपेशियों को ढीला रखें।',
      en: 'Sit upright with an easy spine and relaxed facial muscles.',
    },
    bestTime: {
      or: 'ଗ୍ରୀଷ୍ମ ଋତୁ କିମ୍ବା ଶରୀରରେ ଜଳାପୋଡ଼ା / କ୍ରୋଧ ଅନୁଭବ ହେଲେ।',
      hi: 'गर्मी के दिनों में या शरीर में उष्णता, प्यास अथवा क्रोध के समय।',
      en: 'Warm afternoons or when feeling flushed, heated, or agitated.',
    },
    steps: {
      or: [
        '୧. ଉପର ଓ ତଳ ଦାନ୍ତକୁ ପରସ୍ପର ସହ ହାଲୁକା ଭାବେ ଛୁଆଇଁ ରଖନ୍ତୁ ଏବଂ ଓଠ ଖୋଲନ୍ତୁ।',
        '୨. ଦାନ୍ତ ସନ୍ଧି ଦେଇ "ସୀ-ସୀ..." ଶବ୍ଦ କରି ୪ ସେକେଣ୍ଡ ଥଣ୍ଡା ପବନ ଭିତରକୁ ଟାଣନ୍ତୁ।',
        '୩. ମୁହଁ ବନ୍ଦ କରି ୬ ସେକେଣ୍ଡ ଶ୍ୱାସ ରୋକନ୍ତୁ (କୁମ୍ଭକ)।',
        '୪. ଉଭୟ ନାକପୁଡ଼ା ଦ୍ୱାରା ୬ ସେକେଣ୍ଡରେ ଧୀରେ ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ (ରେଚକ)।',
      ],
      hi: [
        '१. ऊपर और नीचे के दांतों को हल्का सा जोड़ें और होंठों को खुला रखें।',
        '२. दांतों के बीच से "सी-सी..." की ध्वनि के साथ ४ सेकंड ठंडी हवा अंदर खींचें।',
        '३. मुंह बंद करके ६ सेकंड तक श्वास रोककर रखें (कुंभक)।',
        '४. दोनों नथुनों से ६ सेकंड में शांत भाव से श्वास बाहर छोड़ें (रेचक)।',
      ],
      en: [
        '1. Lightly touch your upper and lower teeth together while parting your lips gently.',
        '2. Inhale cool air through the gaps of your teeth with a soft hissing sound for 4s.',
        '3. Close your mouth and hold your breath peacefully for 6s (Kumbhaka).',
        '4. Exhale smoothly and slowly through both nostrils for 6s (Rechaka).',
      ],
    },
    benefits: {
      or: [
        'ଶୀତଳୀ ପ୍ରାଣାୟାମ ଯେଉଁମାନେ ଜିଭ ମୋଡ଼ି ପାରନ୍ତି ନାହିଁ, ସେମାନଙ୍କ ପାଇଁ ଏହା ସର୍ବୋତ୍ତମ ବିକଳ୍ପ।',
        'ମୁଖ ଓ କଣ୍ଠରେ ଶୀତଳ ଓ ଆରାମଦାୟକ ଅନୁଭବ ସୃଷ୍ଟି କରେ।',
        'ଭାବପ୍ରବଣତା, କ୍ରୋଧ ଓ ଉତ୍ତେଜନାକୁ ପ୍ରଶମିତ କରେ।',
      ],
      hi: [
        'जो लोग जीभ गोल नहीं मोड़ पाते, उनके लिए यह शीतली का सर्वोत्तम विकल्प है।',
        'मुख और कंठ में शीतल एवं शांत अनुभूति प्रदान करता है।',
        'क्रोध, तनाव और बेचैनी को शांत करने में सहायक है।',
      ],
      en: [
        'Accessible cooling alternative for anyone who cannot roll their tongue for Sheetali.',
        'Creates a cool, soothing sensation along the palate and throat.',
        'Helps settle emotional heat and restless agitation.',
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
    goal: { or: 'ଫୁସଫୁସର ପୂର୍ଣ୍ଣ ପ୍ରସାରଣ ଓ ଗଭୀର ସ୍ଥିରତା।', hi: 'फेफड़ों का पूर्ण विस्तार व गहन विश्राम।', en: 'Full 3-chamber lung expansion and restorative calm.' },
    source: { or: 'ପାତଞ୍ଜଳ ଯୋଗସୂତ୍ର ୨.୪୯–୨.୫୧', hi: 'पातंजल योगसूत्र २.४९–२.५१', en: 'Patanjali Yoga-Sutras 2.49–2.51' },
    posture: {
      or: 'ଶବାସନରେ ଶୋଇ କିମ୍ବା ଆରାମଦାୟକ ଆସନରେ ବସନ୍ତୁ। ଗୋଟିଏ ହାତ ପେଟରେ ଓ ଅନ୍ୟଟି ଛାତିରେ ରଖନ୍ତୁ।',
      hi: 'शवासन में लेटकर या आरामदायक आसन में बैठें। एक हाथ पेट पर व दूसरा छाती पर रखें।',
      en: 'Lie down in Shavasana or sit comfortably. Place one hand on belly, one on chest.',
    },
    bestTime: {
      or: 'ଦିନର ଯେକୌଣସି ସମୟରେ, ବିଶେଷକରି କ୍ଳାନ୍ତି ବା ଚିନ୍ତା ସମୟରେ।',
      hi: 'दिन में कभी भी, विशेषकर थकान या मानसिक तनाव के समय।',
      en: 'Any time of day to decompress, reset energy, or unwind before sleep.',
    },
    steps: {
      or: [
        '୧. ୬ ସେକେଣ୍ଡର ପୂରକକୁ ୩ ଭାଗରେ ନିଅନ୍ତୁ: ପ୍ରଥମେ ନାଭି/ପେଟ ଫୁଲାନ୍ତୁ, ପରେ ପଞ୍ଜରା କାନ୍ଥ ପ୍ରସାରିତ କରନ୍ତୁ, ଶେଷରେ ଉପର ଛାତି ଭରନ୍ତୁ।',
        '୨. ୬ ସେକେଣ୍ଡର ରେଚକ ଓଲଟା କ୍ରମରେ କରନ୍ତୁ: ପ୍ରଥମେ ଉପର ଛାତି ଖାଲି କରନ୍ତୁ, ପରେ ପଞ୍ଜରା, ଓ ଶେଷରେ ପେଟ ଭିତରକୁ ନିଅନ୍ତୁ।',
        '୩. ଶ୍ୱାସ ପ୍ରକ୍ରିୟାକୁ ଏକ ସୁମଧୁର ତରଙ୍ଗ ପରି ସୁଗମ ରଖନ୍ତୁ।',
      ],
      hi: [
        '१. ६ सेकंड के पूरक को ३ चरणों में भरें: पहले नाभि/पेट फुलाएं, फिर पसलियां, अंत में ऊपरी छाती।',
        '२. ६ सेकंड के रेचक को उल्टे क्रम में छोड़ें: पहले छाती खाली करें, फिर पसलियां, अंत में पेट अंदर खींचें।',
        '३. पूरी प्रक्रिया को एक शांत समुद्री लहर की भांति सहज व निर्बाध रखें।',
      ],
      en: [
        '1. Inhale continuously over 6s in 3 fluid zones: expand lower belly, widen middle ribcage, and lift upper chest.',
        '2. Exhale smoothly over 6s in reverse: relax upper collarbones, narrow ribcage, and draw navel toward spine.',
        '3. Let the breath move like a gentle ocean wave without any jerking.',
      ],
    },
    benefits: {
      or: [
        'ଫୁସଫୁସର ନିମ୍ନ ଭାଗ ପର୍ଯ୍ୟନ୍ତ ଗଭୀର ଅମ୍ଳଜାନ ପ୍ରବାହ ପହଞ୍ଚାଇ ପୂର୍ଣ୍ଣ ପ୍ରାଣ ଶକ୍ତି ଦିଏ।',
        'କାନ୍ଧ ଓ ଛାତିର ମାଂସପେଶୀ ଚାପକୁ ଶିଥିଳ କରେ।',
        'ମନକୁ ବର୍ତ୍ତମାନ ମୁହୂର୍ତ୍ତରେ ସ୍ଥିର କରିବା ପାଇଁ ସର୍ବୋତ୍ତମ ମୂଳଦୁଆ।',
      ],
      hi: [
        'फेफड़ों के निचले हिस्सों तक गहरी सांस पहुंचाकर संतुलित प्राण ऊर्जा देता है।',
        'कंधे व छाती की मांसपेशियों का तनाव और खिंचाव शांत करता है।',
        'मन को वर्तमान क्षण में स्थिर करने के लिए प्राणायाम का सर्वश्रेष्ठ आधार।',
      ],
      en: [
        'Encourages deep diaphragmatic breathing into the lower lung regions.',
        'Lets the shoulders and chest loosen.',
        'Foundational yogic practice that anchors attention effortlessly into the present.',
      ],
    },
  },
];

export const PHASE_ACTION_HINT: Record<BreathPhaseKind, Record<'or' | 'hi' | 'en', string>> = {
  inhale: {
    or: 'ଶ୍ୱାସ ଭିତରକୁ ନିଅନ୍ତୁ ↗',
    hi: 'श्वास अंदर भरें ↗',
    en: 'Breathe In ↗',
  },
  hold: {
    or: 'ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ ⏸',
    hi: 'श्वास रोक कर रखें ⏸',
    en: 'Hold Breath ⏸',
  },
  exhale: {
    or: 'ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ ↘',
    hi: 'श्वास बाहर छोड़ें ↘',
    en: 'Breathe Out ↘',
  },
  holdEmpty: {
    or: 'ବାହାରେ ରୋକି ରଖନ୍ତୁ ⏸',
    hi: 'श्वास बाहर रोकें ⏸',
    en: 'Hold Empty ⏸',
  },
  rest: {
    or: 'ସାଧାରଣ ଶ୍ୱାସ ଓ ବିଶ୍ରାମ 🌿',
    hi: 'सामान्य श्वास व विश्राम 🌿',
    en: 'Relax & Breathe Normally 🌿',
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
