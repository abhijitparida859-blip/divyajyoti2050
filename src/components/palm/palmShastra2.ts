// PART-2: trilingual Parvat + Hasta/Anguli + Samudrika Yogas + Sacred Chinhas
import {
  ParvatKey,
  ParvatObs,
  RekhaKey,
  RekhaObs,
  ShastraVerdict,
  HastaType,
  AnguliTip,
  PalmLang,
} from './palmShastra1';
export type { ParvatKey, ParvatObs, ShastraVerdict, HastaType, AnguliTip, PalmLang };

const T = (lang: PalmLang, or: string, hi: string, en: string) =>
  lang === 'or' ? or : lang === 'hi' ? hi : en;

export const PARVAT_T: Record<ParvatKey, Record<PalmLang, string>> = {
  guru: {
    or: 'ଗୁରୁ ପର୍ବତ (ତର୍ଜନୀ ତଳେ)',
    hi: 'गुरु पर्वत (तर्जनी नीचे)',
    en: 'Jupiter mount (under index)',
  },
  shani: {
    or: 'ଶନି ପର୍ବତ (ମଧ୍ୟମା ତଳେ)',
    hi: 'शनि पर्वत (मध्यमा नीचे)',
    en: 'Saturn mount (under middle)',
  },
  surya: {
    or: 'ସୂର୍ଯ୍ୟ ପର୍ବତ (ଅନାମିକା ତଳେ)',
    hi: 'सूर्य पर्वत (अनामिका नीचे)',
    en: 'Sun mount (under ring)',
  },
  budha: {
    or: 'ବୁଧ ପର୍ବତ (କନିଷ୍ଠା ତଳେ)',
    hi: 'बुध पर्वत (कनिष्ठा नीचे)',
    en: 'Mercury mount (under little)',
  },
  mangalPos: {
    or: 'ମଙ୍ଗଳ + (ଉଚ୍ଚ ମଙ୍ଗଳ)',
    hi: 'मंगल + (उच्च मंगल)',
    en: 'Mars + (upper)',
  },
  mangalNeg: {
    or: 'ମଙ୍ଗଳ − (ନୀଚ ମଙ୍ଗଳ)',
    hi: 'मंगल − (निम्न मंगल)',
    en: 'Mars − (middle)',
  },
  chandra: {
    or: 'ଚନ୍ଦ୍ର ପର୍ବତ (ପାପୁଲି କଡ଼)',
    hi: 'चंद्र पर्वत (हथेली किनारा)',
    en: 'Moon mount (edge)',
  },
  shukra: {
    or: 'ଶୁକ୍ର ପର୍ବତ (ବୃଦ୍ଧାଙ୍ଗୁଳି ତଳେ)',
    hi: 'शुक्र पर्वत (अंगूठा नीचे)',
    en: 'Venus mount (under thumb)',
  },
  ketuRahu: {
    or: 'କେତୁ-ରାହୁ କ୍ଷେତ୍ର (କର-ମଧ୍ୟ)',
    hi: 'केतु-राहु क्षेत्र (कर-मध्य)',
    en: 'Ketu-Rahu zone',
  },
};

export const PARVAT_SHLOKA: Record<ParvatKey, Record<PalmLang, string>> = {
  guru: {
    or: '“ତର୍ଜନୀମୂଳଦେଶେ ତୁ ଗୁରୁସ୍ଥାନଂ ପ୍ରକୀର୍ତ୍ତିତମ୍ । ଉନ୍ନତେ ରାଜସମ୍ମାନଂ ଧର୍ମଜ୍ଞାନଂ ଚ ବିନ୍ଦତି ॥”',
    hi: '“तर्जनीमूलदेशे तु गुरुस्थानं प्रकीर्तितम् । उन्नते राजसम्मानं धर्मज्ञानं च विन्दति ॥”',
    en: '“Tarjanimuladeshe tu gurusthanam prakirtitam, unnate rajasammanam dharmajnanam cha vindati.”',
  },
  shani: {
    or: '“ମଧ୍ୟମାମୂଳଗଂ ସ୍ଥାନଂ ଶନୈଶ୍ଚର-ନିବେଶିତମ୍ । ତପଃ-କର୍ମ-ଦୃଢ଼ତ୍ୱଂ ଚ ଦୀର୍ଘାୟୁଷ୍ୟଂ ପ୍ରୟଚ୍ଛତି ॥”',
    hi: '“मध्यमामूलगं स्थानं शनैश्चर-निवेशितम् । तपः-कर्म-दृढ़त्वं च दीर्घायुष्यं प्रयच्छति ॥”',
    en: '“Madhyamamulagam sthanam shanaishchara-niveshitam, tapah-karma-dridhatvam cha dirghayushyam prayacchati.”',
  },
  surya: {
    or: '“ଅନାମିକାତଳେ ସୂର୍ଯ୍ୟଃ ତେଜୋ-ରାଜ୍ୟ-ପ୍ରଦାୟକଃ । କୀର୍ତ୍ତିଂ ବିଦ୍ୟାଂ ଧନଂ ଚୈବ ଦଦାତି ସୁସମୁନ୍ନତଃ ॥”',
    hi: '“अनामिकातले सूर्यः तेजो-राज्य-प्रदायकः । कीर्तिं विद्यां धनं चैव ददाति सुसमुन्नतः ॥”',
    en: '“Anamikatale suryah tejo-rajya-pradayakah, kirtim vidyam dhanam chaiva dadati susamunnatah.”',
  },
  budha: {
    or: '“କନିଷ୍ଠାମୂଳଗୋ ବୁଧଃ ବାଣିଜ୍ୟ-ଗଣିତ-ପ୍ରିୟଃ । ବାକ୍-ଚାତୁର୍ଯ୍ୟଂ ଚ ବିଜ୍ଞାନଂ ପ୍ରଦଦାତି ଶୁଭସ୍ଥିତଃ ॥”',
    hi: '“कनिष्ठामूलगो बुधः वाणिज्य-गणित-प्रियः । वाक्-चातुर्यं च विज्ञानं प्रददाति शुभस्थितः ॥”',
    en: '“Kanishthamulago budhah vanijya-ganita-priyah, vak-chaturyam cha vijnanam pradadati shubhasthitah.”',
  },
  mangalPos: {
    or: '“ଉଚ୍ଚ-ଭୌମସ୍ଥଳଂ ଧୈର୍ଯ୍ୟଂ ସଙ୍କଟେ ଅବିଚଳଂ ମନଃ । ଶତ୍ରୁ-ଜୟଂ ଚ ବୀରତ୍ୱଂ ଦଦାତି ବଳସଂଯୁତମ୍ ॥”',
    hi: '“उच्च-भौमस्थलं धैर्यं संकटे अविचलं मनः । शत्रु-जयं च वीरत्वं ददाति बलसंयुतम् ॥”',
    en: '“Uchcha-bhaumasthalam dhairyam sankate avichalam manah, shatru-jayam cha viratvam dadati balasamyutam.”',
  },
  mangalNeg: {
    or: '“ଅଙ୍ଗୁଷ୍ଠ-ତର୍ଜନୀ-ମଧ୍ୟେ ଭୌମ-କ୍ଷେତ୍ରଂ ପରାକ୍ରମମ୍ । ଉତ୍ସାହଂ ଭୂମି-ଲାଭଂ ଚ ପ୍ରୟଚ୍ଛତି ସମୁନ୍ନତମ୍ ॥”',
    hi: '“अंगुष्ठ-तर्जनी-मध्ये भौम-क्षेत्रं पराक्रमम् । उत्साहं भूमि-लाभं च प्रयच्छति समुन्नतम् ॥”',
    en: '“Angushtha-tarjani-madhye bhauma-kshetram parakramam, utsaham bhumi-labham cha prayacchati samunnatam.”',
  },
  chandra: {
    or: '“କରପାର୍ଶ୍ୱେ ସ୍ଥିତଶ୍ଚନ୍ଦ୍ରଃ କଳ୍ପନା-ରସ-ସାଗରଃ । ସମୁଦ୍ର-ଯାତ୍ରାଂ କାବ୍ୟଂ ଚ ମନଃ-ଶାନ୍ତିଂ ପ୍ରୟଚ୍ଛତି ॥”',
    hi: '“करपार्श्वे स्थितश्चन्द्रः कल्पना-रस-सागरः । समुद्र-यात्रां काव्यं च मनः-शांतिं प्रयच्छति ॥”',
    en: '“Karaparshve sthitashchandrah kalpana-rasa-sagarah, samudra-yatram kavyam cha manah-shantim prayacchati.”',
  },
  shukra: {
    or: '“ଅଙ୍ଗୁଷ୍ଠମୂଳଦେଶେ ତୁ ଶୁକ୍ର-କ୍ଷେତ୍ରଂ ମନୋହରମ୍ । ସୌନ୍ଦର୍ଯ୍ୟଂ ପ୍ରେମ-ସୌଭାଗ୍ୟଂ ଭୋଗୈଶ୍ୱର୍ଯ୍ୟଂ ଦଦାତି ହି ॥”',
    hi: '“अंगुष्ठमूलदेशे तु शुक्र-क्षेत्रं मनोहरम् । सौन्दर्यं प्रेम-सौभाग्यं भोगैश्वर्यं ददाति हि ॥”',
    en: '“Angushthamuladeshe tu shukra-kshetram manoharam, saundaryam prema-saubhagyam bhogaishvaryam dadati hi.”',
  },
  ketuRahu: {
    or: '“କରମଧ୍ୟେ ସ୍ଥିତୋ ରାହୁଃ ମଣିବନ୍ଧେ ଚ କେତୁକଃ । ଆକସ୍ମିକ-ଧନ-ପ୍ରାପ୍ତିଂ ମୋକ୍ଷ-ଜ୍ଞାନଂ ପ୍ରୟଚ୍ଛତି ॥”',
    hi: '“करमध्ये स्थितो राहुः मणिबन्धे च केतुकः । आकस्मिक-धन-प्राप्तिं मोक्ष-ज्ञानं प्रयच्छति ॥”',
    en: '“Karamadhye sthito rahuh manibandhe cha ketukah, akasmika-dhana-praptim moksha-jnanam prayacchati.”',
  },
};

const PARVAT_LEVEL_PHALA: Record<ParvatKey, Record<ParvatObs['level'], Record<PalmLang, string>>> = {
  guru: {
    raised: {
      or: 'ଧର୍ମ-ନେତୃତ୍ୱ ଓ ପ୍ରଶାସନିକ କ୍ଷମତା ପ୍ରବଳ; ସମାଜରେ ଉଚ୍ଚ ସମ୍ମାନ, ଗୁରୁ-କୃପା ଓ ସାତ୍ତ୍ୱିକ ଅଧିକାର ପ୍ରାପ୍ତି।',
      hi: 'धर्म-नेतृत्व व प्रशासनिक क्षमता प्रबल; समाज में उच्च सम्मान, गुरु-कृपा व सात्त्विक अधिकार प्राप्ति।',
      en: 'Strong dharma-leadership and administrative authority; high social honor and spiritual wisdom.',
    },
    normal: {
      or: 'ଧର୍ମ-ନେତୃତ୍ୱ ସନ୍ତୁଳିତ; ନୀତିବାନ ଆଚରଣ, ଶିକ୍ଷା ଓ ପରିବାରରେ ଆଦର-ସମ୍ମାନ ଲାଭ।',
      hi: 'धर्म-नेतृत्व संतुलित; नीतिवान आचरण, शिक्षा व परिवार में आदर-सम्मान लाभ।',
      en: 'Balanced dharma-leadership; ethical conduct, steady career respect, and family harmony.',
    },
    flat: {
      or: 'ଧର୍ମ-ନେତୃତ୍ୱ ମଧ୍ୟମ; ଆତ୍ମବିଶ୍ୱାସ ବୃଦ୍ଧି ଓ ଗୁରୁଜନଙ୍କ ପରାମର୍ଶ ଗ୍ରହଣ କଲେ ଉନ୍ନତି।',
      hi: 'धर्म-नेतृत्व मध्यम; आत्मविश्वास वृद्धि व गुरुजनों के परामर्श से उन्नति।',
      en: 'Moderate ambition; cultivating self-confidence and mentorship unlocks leadership potential.',
    },
    depressed: {
      or: 'ଧର୍ମ-ନେତୃତ୍ୱ କ୍ଷେତ୍ରରେ ସଂକୋଚ ବା ଆତ୍ମବିଶ୍ୱାସ କ୍ଷୀଣ; ବୃହସ୍ପତି ଉପାସନା ଓ ହଳଦିଆ ବସ୍ତୁ ଦାନ ଶୁଭ।',
      hi: 'धर्म-नेतृत्व क्षेत्र में संकोच या आत्मविश्वास क्षीण; बृहस्पति उपासना व पीत वस्तु दान शुभ।',
      en: 'Hesitation in leadership or weak confidence; Jupiter mantra and yellow charity restore strength.',
    },
  },
  shani: {
    raised: {
      or: 'କର୍ମ-ଧୈର୍ଯ୍ୟ, ଗଭୀର ତତ୍ତ୍ୱଜ୍ଞାନ, ଭୂମି-ଖଣି-ଅର୍ଥନୀତିରେ ସଫଳତା ଓ ଦୃଢ଼ ଏକାଗ୍ରତା ଯୋଗ।',
      hi: 'कर्म-धैर्य, गंभीर तत्त्वज्ञान, भूमि-खनिज-अर्थनीति में सफलता व दृढ़ एकाग्रता योग।',
      en: 'Deep karma-patience, philosophical wisdom, mastery in finance/land, and unwavering focus.',
    },
    normal: {
      or: 'କର୍ମ-ଧୈର୍ଯ୍ୟ ଓ ଅନୁଶାସନ ସନ୍ତୁଳିତ; ସ୍ୱ-ପରିଶ୍ରମରୁ ସ୍ଥାୟୀ ଧନ ଓ ଦାୟିତ୍ୱବୋଧ।',
      hi: 'कर्म-धैर्य व अनुशासन संतुलित; स्व-परिश्रम से स्थायी धन व दायित्वबोध।',
      en: 'Balanced karma-patience and discipline; steady wealth creation through honest perseverance.',
    },
    flat: {
      or: 'କର୍ମ-ଧୈର୍ଯ୍ୟ ସାଧାରଣ; କାର୍ଯ୍ୟରେ ନିୟମିତତା ଓ ସମୟାନୁବର୍ତ୍ତିତା ରଖିଲେ ଭାଗ୍ୟୋଦୟ।',
      hi: 'कर्म-धैर्य सामान्य; कार्य में नियमितता व समयपालन रखने से भाग्योदय।',
      en: 'Moderate persistence; structured daily routine accelerates long-term destiny.',
    },
    depressed: {
      or: 'କର୍ମ-ଧୈର୍ଯ୍ୟରେ ବିଳମ୍ବ ବା ଅକାରଣ ଚିନ୍ତା; ଶନିବାର ଦୀପଦାନ ଓ ଶ୍ରମିକ ସେବାରୁ ଶୁଭଫଳ।',
      hi: 'कर्म-धैर्य में विलंब या अकारण चिंता; शनिवार दीपदान व श्रमिक सेवा से शुभफल।',
      en: 'Delays or brooding tendencies; Saturday sesame lamp and service bring inner steadiness.',
    },
  },
  surya: {
    raised: {
      or: 'ଯଶ-କଳା, ରାଜ-ସମ୍ମାନ, ଉଚ୍ଚ ପଦବୀ ଓ ସର୍ଜନାତ୍ମକ ପ୍ରତିଭାରୁ ସମାଜରେ ବିଶେଷ ଖ୍ୟାତି ଯୋଗ।',
      hi: 'यश-कला, राज-सम्मान, उच्च पद व सृजनात्मक प्रतिभा से समाज में विशेष ख्याति योग।',
      en: 'Fame-art, public renown, leadership charisma, and radiant creative success.',
    },
    normal: {
      or: 'ଯଶ-କଳା ଓ ଆତ୍ମ-ମର୍ଯ୍ୟାଦା ସନ୍ତୁଳିତ; କାର୍ଯ୍ୟକ୍ଷେତ୍ରରେ ସ୍ୱୀକୃତି ଓ ସୌମ୍ୟ ବ୍ୟକ୍ତିତ୍ୱ।',
      hi: 'यश-कला व आत्म-मर्यादा संतुलित; कार्यक्षेत्र में स्वीकृति व सौम्य व्यक्तित्व।',
      en: 'Balanced fame-art and dignity; respected reputation and steady professional recognition.',
    },
    flat: {
      or: 'ଯଶ-କଳା କ୍ଷେତ୍ରରେ ପରିଶ୍ରମ ଅନୁପାତରେ ବିଳମ୍ବିତ ଶ୍ରେୟ; ପ୍ରଭାତ ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟରୁ ତେଜ ବୃଦ୍ଧି।',
      hi: 'यश-कला क्षेत्र में परिश्रम अनुपात में विलंबित श्रेय; प्रातः सूर्य अर्घ्य से तेज वृद्धि।',
      en: 'Delayed credit for hard work; morning Sun Arghya amplifies personal radiance and recognition.',
    },
    depressed: {
      or: 'ଯଶ-କଳା ବା ପ୍ରତିଷ୍ଠାରେ ପ୍ରତିବନ୍ଧକ; ଆଦିତ୍ୟ ହୃଦୟ ସ୍ତୋତ୍ର ପାଠ ଓ ତମ୍ବା ଦାନ ବିଶେଷ ଫଳପ୍ରଦ।',
      hi: 'यश-कला या प्रतिष्ठा में अवरोध; आदित्य हृदय स्तोत्र पाठ व ताम्र दान विशेष फलप्रद।',
      en: 'Obstacles in recognition; Aditya Hridaya Stotra and copper charity clear career blocks.',
    },
  },
  budha: {
    raised: {
      or: 'ବାଣୀ-ବ୍ୟାପାର, ଗଣିତ, ବିଜ୍ଞାନ, କୂଟନୀତି ଓ ବାକପଟୁତାରେ ଅଦ୍ଭୁତ କୌଶଳ ଓ ବାଣିଜ୍ୟ ଲାଭ।',
      hi: 'वाणी-व्यापार, गणित, विज्ञान, कूटनीति व वाक्पटुता में अद्भुत कौशल व वाणिज्य लाभ।',
      en: 'Speech-trade mastery, sharp commercial acumen, scientific wit, and persuasive eloquence.',
    },
    normal: {
      or: 'ବାଣୀ-ବ୍ୟାପାର ଓ ବ୍ୟବହାରିକ ବୁଦ୍ଧି ସନ୍ତୁଳିତ; ସଫଳ ଯୋଗାଯୋଗ ଓ ସୁଚାରୁ ଅର୍ଥ-ପ୍ରବନ୍ଧନ।',
      hi: 'वाणी-व्यापार व व्यावहारिक बुद्धि संतुलित; सफल संवाद व सुचारु अर्थ-प्रबंधन।',
      en: 'Balanced speech-trade and practical intellect; clear communication and sound financial sense.',
    },
    flat: {
      or: 'ବାଣୀ-ବ୍ୟାପାର କ୍ଷେତ୍ରରେ ସରଳତା; ଲିଖିତ ଚୁକ୍ତି ଓ ହିସାବରେ ସତର୍କ ରହିଲେ ଲାଭ।',
      hi: 'वाणी-व्यापार क्षेत्र में सरलता; लिखित अनुबंध व हिसाब में सतर्क रहने से लाभ।',
      en: 'Simple commercial nature; careful documentation in business dealings ensures safety.',
    },
    depressed: {
      or: 'ବାଣୀ-ବ୍ୟାପାରରେ ଦ୍ୱନ୍ଦ୍ୱ ବା ସଙ୍କୋଚ; ବୁଧବାର ବିଷ୍ଣୁ ସହସ୍ରନାମ ଓ ସବୁଜ ବସ୍ତୁ ଦାନ ଶୁଭ।',
      hi: 'वाणी-व्यापार में द्वंद्व या संकोच; बुधवार विष्णु सहस्रनाम व हरित वस्तु दान शुभ।',
      en: 'Hesitation in speech or trade; Wednesday Vishnu Sahasranama sharpens commercial clarity.',
    },
  },
  mangalPos: {
    raised: {
      or: 'ସାହସ-ଊର୍ଜା ଓ ମାନସିକ ଦୃଢ଼ତା ଅତୁଳନୀୟ; ବିପଦ ସମୟରେ ଅବିଚଳିତ ରହି ବିଜୟୀ ହେବାର ଯୋଗ।',
      hi: 'साहस-ऊर्जा व मानसिक दृढ़ता अतुलनीय; संकट काल में अविचलित रहकर विजयी होने का योग।',
      en: 'Courage-energy and moral resilience; unshakeable composure under pressure and victory over obstacles.',
    },
    normal: {
      or: 'ସାହସ-ଊର୍ଜା ଓ ଆତ୍ମରକ୍ଷା ବଳ ସନ୍ତୁଳିତ; ନ୍ୟାୟପ୍ରିୟ ଓ ଧୈର୍ଯ୍ୟଶୀଳ କର୍ମଶୈଳୀ।',
      hi: 'साहस-ऊर्जा व आत्मरक्षा बल संतुलित; न्यायप्रिय व धैर्यशील कार्यशैली।',
      en: 'Balanced courage-energy; fair-minded endurance and steady protective strength.',
    },
    flat: {
      or: 'ସାହସ-ଊର୍ଜା ସାଧାରଣ; ଶାରୀରିକ ବ୍ୟାୟାମ ଓ ପ୍ରାଣାୟାମ ଦ୍ୱାରା ମନୋବଳ ବୃଦ୍ଧି।',
      hi: 'साहस-ऊर्जा सामान्य; शारीरिक व्यायाम व प्राणायाम द्वारा मनोबल वृद्धि।',
      en: 'Moderate assertive drive; physical exercise and pranayama build inner fortitude.',
    },
    depressed: {
      or: 'ସାହସ-ଊର୍ଜା କ୍ଷୀଣ ବା ଶୀଘ୍ର କ୍ଳାନ୍ତି; ହନୁମାନ ଚାଳିସା ପାଠରୁ ଅଭୟ ଓ ଶକ୍ତି ପ୍ରାପ୍ତି।',
      hi: 'साहस-ऊर्जा क्षीण या शीघ्र थकान; हनुमान चालीसा पाठ से अभय व शक्ति प्राप्ति।',
      en: 'Low stamina under conflict; Hanuman Chalisa recitation restores fearless vitality.',
    },
  },
  mangalNeg: {
    raised: {
      or: 'ଧୈର୍ଯ୍ୟ-ସଂଯମ ସହ ପ୍ରବଳ କର୍ମ-ଉତ୍ସାହ; ଭୂମି, ପ୍ରତିରକ୍ଷା, କ୍ରୀଡ଼ା ଓ ଯାନ୍ତ୍ରିକ କ୍ଷେତ୍ରରେ ସଫଳତା।',
      hi: 'धैर्य-संयम सहित प्रबल कर्म-उत्साह; भूमि, रक्षा, क्रीड़ा व यांत्रिक क्षेत्र में सफलता।',
      en: 'Patience-restraint combined with dynamic initiative; success in land, engineering, and athletics.',
    },
    normal: {
      or: 'ଧୈର୍ଯ୍ୟ-ସଂଯମ ଓ ପରାକ୍ରମ ସନ୍ତୁଳିତ; ଉଚିତ ସମୟରେ ସଠିକ ପଦକ୍ଷେପ ନେବାର କ୍ଷମତା।',
      hi: 'धैर्य-संयम व पराक्रम संतुलित; उचित समय पर सटीक कदम उठाने की क्षमता।',
      en: 'Balanced patience-restraint and initiative; timely action without reckless impulse.',
    },
    flat: {
      or: 'ଧୈର୍ଯ୍ୟ-ସଂଯମ ମଧ୍ୟମ; କାର୍ଯ୍ୟ ଆରମ୍ଭ କରିବାରେ ଆଳସ୍ୟ ତ୍ୟାଗ କଲେ ଶୀଘ୍ର ସିଦ୍ଧି।',
      hi: 'धैर्य-संयम मध्यम; कार्य आरंभ करने में आलस्य त्यागने से शीघ्र सिद्धि।',
      en: 'Gentle temperament; overcoming initial hesitation brings rapid accomplishment.',
    },
    depressed: {
      or: 'ଧୈର୍ଯ୍ୟ-ସଂଯମ ଅଭାବରୁ ଉତାବଳାପଣ ବା କ୍ରୋଧ; ମଙ୍ଗଳବାର ଦୀପଦାନ ଓ ମୌନ-ଧ୍ୟାନ ଶୁଭ।',
      hi: 'धैर्य-संयम अभाव से उतावलापन या क्रोध; मंगलवार दीपदान व मौन-ध्यान शुभ।',
      en: 'Patience-restraint needed against haste; mindfulness and Tuesday charity harmonize Mars.',
    },
  },
  chandra: {
    raised: {
      or: 'କଳ୍ପନା-ମନ, କାବ୍ୟ-ସଙ୍ଗୀତ-କଳା, ତୀର୍ଥ/ବିଦେଶ ଯାତ୍ରା ଓ ପ୍ରବଳ ଅନ୍ତର୍ଦୃଷ୍ଟି (Intuition) ଯୋଗ।',
      hi: 'कल्पना-मन, काव्य-संगीत-कला, तीर्थ/विदेश यात्रा व प्रबल अंतर्दृष्टि (Intuition) योग।',
      en: 'Imagination-mind, poetic creativity, auspicious long journeys, and deep intuitive insight.',
    },
    normal: {
      or: 'କଳ୍ପନା-ମନ ଓ ଭାବନାତ୍ମକ ସ୍ଥିରତା ସନ୍ତୁଳିତ; ପ୍ରକୃତି-ପ୍ରେମ ଓ ଶାନ୍ତ ମାନସିକତା।',
      hi: 'कल्पना-मन व भावनात्मक स्थिरता संतुलित; प्रकृति-प्रेम व शांत मानसिकता।',
      en: 'Balanced imagination-mind and emotional serenity; empathetic and peaceful disposition.',
    },
    flat: {
      or: 'କଳ୍ପନା-ମନ ଅପେକ୍ଷା ବାସ୍ତବବାଦୀ ଦୃଷ୍ଟିଭଙ୍ଗୀ ଅଧିକ; ସଙ୍ଗୀତ ଓ ଧ୍ୟାନରୁ ମାନସିକ ସଜୀବତା।',
      hi: 'कल्पना-मन की अपेक्षा यथार्थवादी दृष्टिकोण अधिक; संगीत व ध्यान से मानसिक सजीवता।',
      en: 'Pragmatic outlook over fantasy; meditation and music nourish emotional richness.',
    },
    depressed: {
      or: 'କଳ୍ପନା-ମନରେ ଚଞ୍ଚଳତା ବା ଅକାରଣ ଭାବୁକତା; ସୋମବାର ଶିବ-ଅଭିଷେକ ଓ ରୂପା ପାତ୍ର ଜଳ ଶୁଭ।',
      hi: 'कल्पना-मन में चंचलता या अकारण भावुकता; सोमवार शिव-अभिषेक व रजत पात्र जल शुभ।',
      en: 'Emotional restlessness; Monday Shiva Abhishek and drinking water from silver calm the mind.',
    },
  },
  shukra: {
    raised: {
      or: 'ପ୍ରେମ-ସୁଖ, କଳା-ସୌନ୍ଦର୍ଯ୍ୟ, ଆକର୍ଷଣୀୟ ବ୍ୟକ୍ତିତ୍ୱ, ବାହନ-ବୈଭବ ଓ ସୁଖମୟ ଦାମ୍ପତ୍ୟ ଯୋଗ।',
      hi: 'प्रेम-सुख, कला-सौन्दर्य, आकर्षक व्यक्तित्व, वाहन-वैभव व सुखमय दाम्पत्य योग।',
      en: 'Love-comfort, artistic grace, magnetic warmth, material luxury, and domestic bliss.',
    },
    normal: {
      or: 'ପ୍ରେମ-ସୁଖ, ସ୍ନେହ ଓ ପାରିବାରିକ ସମନ୍ୱୟ ସନ୍ତୁଳିତ; ସୁରୁଚିପୂର୍ଣ୍ଣ ଓ ସାତ୍ତ୍ୱିକ ଜୀବନଶୈଳୀ।',
      hi: 'प्रेम-सुख, स्नेह व पारिवारिक समन्वय संतुलित; सुरुचिपूर्ण व सात्त्विक जीवनशैली।',
      en: 'Balanced love-comfort and affection; warm family bonds and refined taste.',
    },
    flat: {
      or: 'ପ୍ରେମ-ସୁଖ କ୍ଷେତ୍ରରେ ସାଧାରଣ ଭାବ; ପରିବାରକୁ ସମୟ ଦେଲେ ଓ ଶୁକ୍ରବାର ଲକ୍ଷ୍ମୀ ପୂଜାରୁ ଶ୍ରୀବୃଦ୍ଧି।',
      hi: 'प्रेम-सुख क्षेत्र में सादगी; परिवार को समय देने व शुक्रवार लक्ष्मी पूजा से श्रीवृद्धि।',
      en: 'Simple, austere lifestyle; Friday Mahalakshmi worship enhances warmth and vitality.',
    },
    depressed: {
      or: 'ପ୍ରେମ-ସୁଖ ବା ଜୀବନୀ-ଶକ୍ତିରେ କ୍ଷୀଣତା; ଶୁକ୍ରବାର ଦହି-ଚାଉଳ ଦାନ ଓ ଗୋ-ସେବା ବିଶେଷ ମଙ୍ଗଳକାରୀ।',
      hi: 'प्रेम-सुख या जीवनी-शक्ति में क्षीणता; शुक्रवार दही-चावल दान व गौ-सेवा विशेष मंगलकारी।',
      en: 'Reduced vitality or domestic strain; Friday white food charity and cow service restore harmony.',
    },
  },
  ketuRahu: {
    raised: {
      or: 'ଭାଗ୍ୟ-ମୂଳ ଓ ଆଧ୍ୟାତ୍ମିକ ରହସ୍ୟ-ଜ୍ଞାନ ସୁଦୃଢ଼; ଆକସ୍ମିକ ଉନ୍ନତି ଓ ପୂର୍ବଜନ୍ମ ପୁଣ୍ୟ-ଫଳ ପ୍ରାପ୍ତି।',
      hi: 'भाग्य-मूल व आध्यात्मिक रहस्य-ज्ञान सुदृढ़; आकस्मिक उन्नति व पूर्वजन्म पुण्य-फल प्राप्ति।',
      en: 'Fate-root and spiritual intuition strong; sudden breakthroughs and past-life merit.',
    },
    normal: {
      or: 'ଭାଗ୍ୟ-ମୂଳ ଓ ରେଖା ଉଦଗମ ସ୍ଥଳ ସନ୍ତୁଳିତ; ପରିବର୍ତ୍ତନଶୀଳ ପରିସ୍ଥିତିରେ ସ୍ଥିର ବୁଦ୍ଧି।',
      hi: 'भाग्य-मूल व रेखा उद्गम स्थल संतुलित; परिवर्तनशील परिस्थितियों में स्थिर बुद्धि।',
      en: 'Fate-root and line origin zone balanced; steady adaptability through life transitions.',
    },
    flat: {
      or: 'ଭାଗ୍ୟ-ମୂଳ ସାଧାରଣ; ସ୍ୱ-ଉଦ୍ୟମ ଓ ଇଷ୍ଟ-ସ୍ମରଣ ଦ୍ୱାରା ଜୀବନର ପ୍ରାରମ୍ଭିକ ସଂଘର୍ଷ ଦୂର ହୁଏ।',
      hi: 'भाग्य-मूल सामान्य; स्व-उद्यम व इष्ट-स्मरण द्वारा जीवन का प्रारंभिक संघर्ष दूर होता है।',
      en: 'Standard fate-root; self-effort and devotion smooth out early-life fluctuations.',
    },
    depressed: {
      or: 'ଭାଗ୍ୟ-ମୂଳରେ ଆକସ୍ମିକ ଉତ୍ଥାନ-ପତନ; ଗଣେଶ-ଦୁର୍ଗା ଆରାଧନା ଓ ପକ୍ଷୀ/ଶ୍ୱାନଙ୍କୁ ଅନ୍ନ ଦାନ ଶୁଭ।',
      hi: 'भाग्य-मूल में आकस्मिक उतार-चढ़ाव; गणेश-दुर्गा आराधना व पक्षी/श्वान को अन्न दान शुभ।',
      en: 'Sudden fluctuations in early fortune; Ganesha-Durga worship and feeding birds stabilize destiny.',
    },
  },
};

const PARVAT_UPAY_MAP: Record<ParvatKey, Record<PalmLang, string>> = {
  guru: {
    or: 'ଗୁରୁବାର ଚଣା-ଡାଲି, ହଳଦୀ ଦାନ ଓ “ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ” ଜପ।',
    hi: 'गुरुवार चना-दाल, हल्दी दान व “ॐ बृं बृहस्पतये नमः” जप।',
    en: 'Thursday yellow gram charity & “Om Brim Brihaspataye Namah” japa.',
  },
  shani: {
    or: 'ଶନିବାର ଅଶ୍ୱତ୍ଥ ବୃକ୍ଷ ମୂଳେ ଦୀପଦାନ ଓ “ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ” ଜପ।',
    hi: 'शनिवार पीपल वृक्ष के नीचे दीपदान व “ॐ शं शनैश्चराय नमः” जप।',
    en: 'Saturday Peepal lamp offering & “Om Sham Shanaishcharaya Namah” japa.',
  },
  surya: {
    or: 'ପ୍ରଭାତ ସୂର୍ଯ୍ୟ-ଅର୍ଘ୍ୟ, ଗହମ/ଗୁଡ଼ ଦାନ ଓ “ଓଁ ଘୃଣିଃ ସୂର୍ଯ୍ୟାୟ ନମଃ” ଜପ।',
    hi: 'प्रातः सूर्य-अर्घ्य, गेहूं/गुड़ दान व “ॐ घृणिः सूर्याय नमः” जप।',
    en: 'Morning Sun water offering & “Om Ghrinih Suryaya Namah” japa.',
  },
  budha: {
    or: 'ବୁଧବାର ତୁଳସୀ ପୂଜା, ସବୁଜ ମୁଗ ଦାନ ଓ “ଓଁ ବୁଂ ବୁଧାୟ ନମଃ” ଜପ।',
    hi: 'बुधवार तुलसी पूजा, हरी मूंग दान व “ॐ बुं बुधाय नमः” जप।',
    en: 'Wednesday Tulsi care, green gram charity & “Om Bum Budhaya Namah” japa.',
  },
  mangalPos: {
    or: 'ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିସା ପାଠ ଓ “ଓଁ କ୍ରାଂ କ୍ରୀଂ କ୍ରୌଂ ସଃ ଭୌମାୟ ନମଃ” ଜପ।',
    hi: 'मंगलवार हनुमान चालीसा पाठ व “ॐ क्रां क्रीं क्रौं सः भौमाय नमः” जप।',
    en: 'Tuesday Hanuman Chalisa & “Om Kram Kreem Kroum Sah Bhaumaya Namah” japa.',
  },
  mangalNeg: {
    or: 'ମଙ୍ଗଳବାର ନାଲି ମସୁର/ଗୁଡ଼ ଦାନ ଓ ପ୍ରାଣାୟାମ-ଧ୍ୟାନ ଅଭ୍ୟାସ।',
    hi: 'मंगलवार लाल मसूर/गुड़ दान व प्राणायाम-ध्यान अभ्यास।',
    en: 'Tuesday red lentil charity & daily Pranayama breath control.',
  },
  chandra: {
    or: 'ସୋମବାର ଶିବଲିଙ୍ଗରେ ଦୁଗ୍ଧ-ଜଳ ଅଭିଷେକ ଓ “ଓଁ ସୋଂ ସୋମାୟ ନମଃ” ଜପ।',
    hi: 'सोमवार शिवलिंग पर दुग्ध-जल अभिषेक व “ॐ सों सोमाय नमः” जप।',
    en: 'Monday Shiva water-milk abhishek & “Om Som Somaya Namah” japa.',
  },
  shukra: {
    or: 'ଶୁକ୍ରବାର ମହାଲକ୍ଷ୍ମୀ ସ୍ତୋତ୍ର, ଗୋ-ସେବା ଓ “ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ” ଜପ।',
    hi: 'शुक्रवार महालक्ष्मी स्तोत्र, गौ-सेवा व “ॐ शुं शुक्राय नमः” जप।',
    en: 'Friday Mahalakshmi Stotra, cow care & “Om Shum Shukraya Namah” japa.',
  },
  ketuRahu: {
    or: 'ଶ୍ରୀଗଣେଶ ଓ ମା’ ଦୁର୍ଗାଙ୍କ ସ୍ମରଣ, ପକ୍ଷୀଙ୍କୁ ସପ୍ତଧାନ୍ୟ ଦାନ।',
    hi: 'श्रीगणेश व माँ दुर्गा का स्मरण, पक्षियों को सप्तधान्य दान।',
    en: 'Sri Ganesha & Maa Durga prayer, seven-grain offering to birds.',
  },
};

export function judgeParvat(key: ParvatKey, o: ParvatObs, lang: PalmLang): ShastraVerdict {
  const SRC: Record<ParvatKey, string> = {
    guru: 'Samudrika Tilaka (Guru-Sthana)',
    shani: 'Samudrika Parvat-Adhyaya',
    surya: 'Samudrika Yash-Vichara',
    budha: 'Samudrika Parvat-Lakshana',
    mangalPos: 'Brihat Samudrika / K.C. Sen Mounts',
    mangalNeg: 'Brihat Samudrika / K.C. Sen Mounts',
    chandra: 'Samudrika Chandra-Lakshana',
    shukra: 'Samudrika Shukra-Vichara',
    ketuRahu: 'Paramparik Hasta-Chitra / Garuda Purana',
  };
  const lvl = T(
    lang,
    o.level === 'raised'
      ? 'ଉନ୍ନତ (Raised)'
      : o.level === 'depressed'
      ? 'ଦବା (Depressed)'
      : o.level === 'flat'
      ? 'ଚପଟା (Flat)'
      : 'ସାମାନ୍ୟ (Normal)',
    o.level === 'raised'
      ? 'उन्नत (Raised)'
      : o.level === 'depressed'
      ? 'दबा (Depressed)'
      : o.level === 'flat'
      ? 'चपटा (Flat)'
      : 'सामान्य (Normal)',
    o.level
  );

  const phala = PARVAT_LEVEL_PHALA[key][o.level]?.[lang] || PARVAT_LEVEL_PHALA[key].normal[lang];
  return {
    key,
    title: PARVAT_T[key][lang],
    lakshana: T(lang, 'ସ୍ଥିତି: ', 'स्थिति: ', 'State: ') + lvl,
    phala,
    source: SRC[key],
    upay: PARVAT_UPAY_MAP[key][lang],
    shloka: PARVAT_SHLOKA[key][lang],
  };
}

export function judgeHasta(
  h: HastaType,
  flex: string,
  tip: AnguliTip,
  knots: string,
  lang: PalmLang
): ShastraVerdict[] {
  const H: Record<HastaType, string> = {
    vayu: T(
      lang,
      'ବାୟୁ-ହସ୍ତ — ଆୟତାକାର ପାପୁଲି ଓ ଦୀର୍ଘ ଅଙ୍ଗୁଳି; ବିଚାର-ପ୍ରଧାନ, ତାର୍କିକ ଓ ବୌଦ୍ଧିକ କୁଶଳତା।',
      'वायु-हस्त — आयताकार हथेली व लंबी अंगुलियां; विचार-प्रधान, तार्किक व बौद्धिक कुशलता।',
      'Air hand — rectangular palm with long fingers; intellectual, analytical, and communicative.'
    ),
    agni: T(
      lang,
      'ଅଗ୍ନି-ହସ୍ତ — ଦୀର୍ଘ ପାପୁଲି ଓ ତେଜସ୍ୱୀ ଗଠନ; ଊର୍ଜାବାନ ନେତା, ସାହସୀ ଓ କର୍ମ-ଉତ୍ସାହୀ।',
      'अग्नि-हस्त — लंबी हथेली व तेजस्वी गठन; ऊर्जावान नेता, साहसी व कर्म-उत्साही।',
      'Fire hand — firm elongated palm; energetic leader, courageous, and visionary.'
    ),
    jala: T(
      lang,
      'ଜଳ-ହସ୍ତ — କୋମଳ ଦୀର୍ଘ ପାପୁଲି ଓ ସୁନ୍ଦର ଅଙ୍ଗୁଳି; ଭାବୁକ ଅନ୍ତର୍ଦୃଷ୍ଟି, କଳାପ୍ରେମୀ ଓ ସହୃଦୟ।',
      'जल-हस्त — कोमल लंबी हथेली व सुंदर अंगुलियां; भावुक अंतर्दृष्टि, कलाप्रेमी व सहृदय।',
      'Water hand — graceful oval palm; emotional insight, artistic sensitivity, and deep intuition.'
    ),
    prithvi: T(
      lang,
      'ପୃଥ୍ୱୀ-ହସ୍ତ — ସମଚତୁର୍ଭୁଜ ସୁଦୃଢ଼ ପାପୁଲି; ବ୍ୟାବହାରିକ ପରିଶ୍ରମୀ, ଧୈର୍ଯ୍ୟଶୀଳ ଓ ଭୂମି-ସମ୍ପଦ ଯୁକ୍ତ।',
      'पृथ्वी-हस्त — चौकोर सुदृढ़ हथेली; व्यावहारिक परिश्रमी, धैर्यशील व भूमि-संपदा युक्त।',
      'Earth hand — square solid palm; practical worker, grounded, reliable, and materially steady.'
    ),
    akasha: T(
      lang,
      'ମିଶ୍ର/ଆକାଶ-ହସ୍ତ — ସନ୍ତୁଳିତ ପାପୁଲି ଅନୁପାତ; ବହୁମୁଖୀ ପ୍ରତିଭା ଓ ପରିସ୍ଥିତି ଅନୁଯାୟୀ କୁଶଳ।',
      'मिश्र/आकाश-हस्त — संतुलित हथेली अनुपात; बहुमुखी प्रतिभा व परिस्थिति अनुसार कुशल।',
      'Mixed/Ether hand — balanced proportions; versatile, adaptable across diverse fields.'
    ),
  };

  const TIP_DESC: Record<AnguliTip, string> = {
    pointed: T(
      lang,
      'ନୁକିଲା ଅଗ୍ର (Pointed) — ଆଧ୍ୟାତ୍ମିକ ଅନ୍ତର୍ଦୃଷ୍ଟି ଓ ଆଦର୍ଶବାଦୀ ଚିନ୍ତନ',
      'नुकीला अग्र (Pointed) — आध्यात्मिक अंतर्दृष्टि व आदर्शवादी चिंतन',
      'Pointed tip — spiritual intuition and idealistic vision'
    ),
    conic: T(
      lang,
      'ଶଙ୍ଖାକାର ଅଗ୍ର (Conic) — କଳା-ସୌନ୍ଦର୍ଯ୍ୟ ବୋଧ ଓ ତ୍ୱରିତ ଗ୍ରହଣଶୀଳତା',
      'शंखाकार अग्र (Conic) — कला-सौन्दर्य बोध व त्वरित ग्रहणशीलता',
      'Conic tip — artistic appreciation and quick mental synthesis'
    ),
    square: T(
      lang,
      'ଚତୁଃସ୍କନ୍ଧ ଅଗ୍ର (Square) — ଶୃଙ୍ଖଳିତ, ନିୟମନିଷ୍ଠ ଓ ବ୍ୟବହାରିକ ଦକ୍ଷତା',
      'चौकोर अग्र (Square) — अनुशासित, नियमनिष्ठ व व्यावहारिक दक्षता',
      'Square tip — methodical, orderly, and practical precision'
    ),
    spatulate: T(
      lang,
      'ଚାପଟା ଅଗ୍ର (Spatulate) — ଅଭିନବ ଉଦ୍ଭାବନ ଶକ୍ତି ଓ ନିରନ୍ତର କର୍ମଶୀଳତା',
      'चपटा अग्र (Spatulate) — अभिनव आविष्कार शक्ति व निरंतर कर्मशीलता',
      'Spatulate tip — inventive originality and dynamic action'
    ),
    mixed: T(
      lang,
      'ମିଶ୍ର ଅଗ୍ର (Mixed) — ବହୁମୁଖୀ ଓ ବ୍ୟବହାରିକ ସମନ୍ୱୟ',
      'मिश्र अग्र (Mixed) — बहुमुखी व व्यावहारिक समन्वय',
      'Mixed tip — versatile and adaptable approach'
    ),
  };

  const KNOT_DESC =
    knots === 'knotted'
      ? T(lang, 'ଗ୍ରନ୍ଥିଯୁକ୍ତ (ତାର୍କିକ ଓ ଗବେଷଣାତ୍ମକ)', 'ग्रंथियुक्त (तार्किक व शोधपरक)', 'Knotted (analytical & research-oriented)')
      : knots === 'smooth'
      ? T(lang, 'ମସୃଣ (ସହଜ ବୋଧ ଓ ତ୍ୱରିତ ନିର୍ଣ୍ଣୟ)', 'मुलायम (सहज बोध व त्वरित निर्णय)', 'Smooth (spontaneous & intuitive)')
      : T(lang, 'ସନ୍ତୁଳିତ ଗ୍ରନ୍ଥି (ତର୍କ ଓ ଅନୁଭୂତିର ମିଶ୍ରଣ)', 'संतुलित ग्रंथि (तर्क व अनुभूति का समन्वय)', 'Balanced knots (logic + intuition)');

  return [
    {
      key: 'hasta',
      title: T(lang, 'ହସ୍ତ ପ୍ରକୃତି (ପଞ୍ଚଭୂତ ତତ୍ତ୍ୱ)', 'हस्त प्रकृति (पंचभूत तत्त्व)', 'Hand type (Pancha-Bhuta)'),
      lakshana: H[h],
      phala: T(
        lang,
        'ପଞ୍ଚଭୂତ ସ୍ୱଭାବ ସଙ୍କେତ — ଆୟୁର୍ବେଦ ଓ ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର ଅନୁସାରେ ଏହା ଜାତକର ମୂଳ କର୍ମ-ପ୍ରବୃତ୍ତି ନିର୍ଦ୍ଧାରଣ କରେ।',
        'पंचभूत स्वभाव संकेत — आयुर्वेद व सामुद्रिक शास्त्र अनुसार यह जातक की मूल कर्म-प्रवृत्ति निर्धारित करता है।',
        'Elemental nature sign — defines core constitutional temperament and natural career inclination.'
      ),
      source: 'Samudrika hasta-prakarana; Sen',
      upay: T(
        lang,
        'ନିଜ ତତ୍ତ୍ୱ-ପ୍ରକୃତି ଅନୁସାରେ ବୃତ୍ତି ଓ ସାତ୍ତ୍ୱିକ ଦିନଚର୍ଯ୍ୟା ଚୟନ କରନ୍ତୁ।',
        'अपनी तत्त्व-प्रकृति अनुसार वृत्ति व सात्त्विक दिनचर्या चुनें।',
        'Align career and daily routine with your elemental constitution.'
      ),
    },
    {
      key: 'thumb',
      title: T(lang, 'ବୃଦ୍ଧାଙ୍ଗୁଳି (ସଂକଳ୍ପ ଓ ଇଚ୍ଛାଶକ୍ତି)', 'अंगूठा (संकल्प व इच्छाशक्ति)', 'Thumb (will & logic)'),
      lakshana:
        flex === 'flexible'
          ? T(
              lang,
              'ନମନୀୟ — ଉଦାର, ମିଷ୍ଟଭାଷୀ ଓ ପ୍ରତ୍ୟେକ ପରିସ୍ଥିତିରେ ସହଜ ଅନୁକୂଳନ।',
              'लचीला — उदार, मिष्टभाषी व प्रत्येक परिस्थिति में सहज अनुकूलन।',
              'Flexible — adaptable, generous, and diplomatic.'
            )
          : flex === 'stiff'
          ? T(
              lang,
              'କଠିନ — ଅଟଳ ନିଷ୍ଠା, ଦୃଢ଼ ସଂକଳ୍ପ ଓ ଆତ୍ମନିୟନ୍ତ୍ରଣ (ଅତି-ଜିଦ୍ ବର୍ଜନୀୟ)।',
              'कड़ा — अटल निष्ठा, दृढ़ संकल्प व आत्मनियंत्रण (अति-हठ वर्जनीय)।',
              'Stiff — firm determination and self-control, avoid stubbornness.'
            )
          : T(
              lang,
              'ମଧ୍ୟମ — ଇଚ୍ଛାଶକ୍ତି ଓ ତର୍କଶକ୍ତିର ଉତ୍ତମ ସନ୍ତୁଳନ।',
              'मध्यम — इच्छाशक्ति व तर्कशक्ति का उत्तम संतुलन।',
              'Medium — balanced willpower and logical reasoning.'
            ),
      phala: T(
        lang,
        'ଅଙ୍ଗୁଠି ବଳ = ସଂକଳ୍ପ ବଳ; ପ୍ରଥମ ପର୍ବ ଇଚ୍ଛାଶକ୍ତି ଓ ଦ୍ୱିତୀୟ ପର୍ବ ତର୍କଶକ୍ତିର ପ୍ରତୀକ।',
        'अंगूठा बल = संकल्प बल; प्रथम पर्व इच्छाशक्ति व द्वितीय पर्व तर्कशक्ति का प्रतीक है।',
        'Thumb = will power; top phalanx governs will, second phalanx governs logic.'
      ),
      source: 'Benham/Sen',
      upay: T(
        lang,
        'ପ୍ରଭାତ ସୂର୍ଯ୍ୟ-ନମସ୍କାର ଓ ତ୍ରାଟକ/ଧ୍ୟାନ ଦ୍ୱାରା ସଂକଳ୍ପ ଶକ୍ତି ସୁଦୃଢ଼ ହୁଏ।',
        'प्रातः सूर्य-नमस्कार व ध्यान द्वारा संकल्प शक्ति सुदृढ़ होती है।',
        'Sun salutation + meditation strengthens willpower.'
      ),
    },
    {
      key: 'fingers',
      title: T(lang, 'ଅଙ୍ଗୁଳି ଅଗ୍ର + ଗ୍ରନ୍ଥି ଗଠନ', 'अंगुली अग्र + ग्रंथि गठन', 'Fingertips + knots'),
      lakshana: `${TIP_DESC[tip]} • ${KNOT_DESC}`,
      phala: T(
        lang,
        'ସ୍ୱଭାବ ସଙ୍କେତ — ଅଙ୍ଗୁଳିର ଅଗ୍ରଭାଗ ଗ୍ରହ-ରଶ୍ମି ଗ୍ରହଣ କରେ ଏବଂ ଗ୍ରନ୍ଥି ବିଚାର-ପ୍ରକ୍ରିୟାକୁ ନିୟନ୍ତ୍ରିତ କରେ।',
        'स्वभाव संकेत — अंगुली का अग्रभाग ग्रह-रश्मि ग्रहण करता है तथा ग्रंथि विचार-प्रक्रिया को नियंत्रित करती है।',
        'Nature sign — fingertips channel planetary rays while knuckles modulate analytical depth.'
      ),
      source: 'Sen Fingers ch.',
      upay: T(
        lang,
        'ଦୁର୍ବଳ ଗ୍ରହ-ବୀଜ ମନ୍ତ୍ର ଓ ହସ୍ତ-ମୁଦ୍ରା (ଜ୍ଞାନ ମୁଦ୍ରା / ପ୍ରାଣ ମୁଦ୍ରା) ଅଭ୍ୟାସ।',
        'दुर्बल ग्रह-बीज मंत्र व हस्त-मुद्रा (ज्ञान मुद्रा / प्राण मुद्रा) अभ्यास।',
        'Weak planet seed mantra & daily Gyan/Prana Mudra practice.'
      ),
    },
  ];
}

export interface SamudrikaYoga {
  id: string;
  badge: string;
  title: string;
  shloka: string;
  meaning: string;
  source: string;
  color: string;
}

export function detectSamudrikaYogas(
  rekhaMap: Record<RekhaKey, RekhaObs>,
  parvatMap: Record<ParvatKey, ParvatObs>,
  hasta: HastaType,
  manibandhaCount: number,
  lang: PalmLang
): SamudrikaYoga[] {
  const yogas: SamudrikaYoga[] = [];

  // 1. Bhagya + Surya Clear -> Rajayoga / Mahabhagya Yoga
  if (
    (rekhaMap.bhagya?.visible === 'clear' || parvatMap.shani?.level === 'raised') &&
    (rekhaMap.surya?.visible === 'clear' || parvatMap.surya?.level === 'raised')
  ) {
    yogas.push({
      id: 'rajayoga',
      badge: T(lang, '👑 ରାଜଯୋଗ', '👑 राजयोग', '👑 Raja Yoga'),
      title: T(
        lang,
        'ସୂର୍ଯ୍ୟ-ଶନି ମହାଭାଗ୍ୟ ରାଜଯୋଗ',
        'सूर्य-शनि महाभाग्य राजयोग',
        'Surya-Shani Mahabhagya Raja Yoga'
      ),
      shloka: T(
        lang,
        '“ମଣିବନ୍ଧାଦୂର୍ଦ୍ଧ୍ୱରେଖା ସୂର୍ଯ୍ୟରେଖା-ସମନ୍ୱିତା । ରାଜସମ୍ମାନ-ଲକ୍ଷ୍ମୀଂ ଚ ଦଦାତି ପୁରୁଷୋତ୍ତମଃ ॥”',
        '“मणिबन्धादूर्ध्वरेखा सूर्यरेखा-समन्विता । राजसम्मान-लक्ष्मीं च ददाति पुरुषोत्तमः ॥”',
        '“Manibandhad-urdhvarekha suryarekha-samanvita, rajasammana-lakshmim cha dadati purushottamah.”'
      ),
      meaning: T(
        lang,
        'ଭାଗ୍ୟ ରେଖା ଓ ସୂର୍ଯ୍ୟ ରେଖା/ପର୍ବତର ଶୁଭ ସଂଯୋଗରୁ ଜାତକ ସ୍ୱ-ପରାକ୍ରମ ଦ୍ୱାରା ଉଚ୍ଚ ପଦବୀ, ପ୍ରଶାସନିକ ସମ୍ମାନ ଓ ସ୍ଥାୟୀ ଐଶ୍ୱର୍ଯ୍ୟ ଲାଭ କରେ।',
        'भाग्य रेखा एवं सूर्य रेखा/पर्वत के शुभ संयोग से जातक स्व-पराक्रम द्वारा उच्च पद, प्रशासनिक सम्मान व स्थायी ऐश्वर्य प्राप्त करता है।',
        'Harmony of Fate Line and Sun Line/Mount bestows self-made authority, public honor, and enduring prosperity.'
      ),
      source: 'Garuda Purana (Adhyaya 64)',
      color: '#f59e0b',
    });
  }

  // 2. Guru + Shukra Raised -> Gajalakshmi / Hamsa-Malavya Yoga
  if (parvatMap.guru?.level === 'raised' && parvatMap.shukra?.level === 'raised') {
    yogas.push({
      id: 'gajalakshmi',
      badge: T(lang, '🪷 ଗଜଲକ୍ଷ୍ମୀ ଯୋଗ', '🪷 गजलक्ष्मी योग', '🪷 Gajalakshmi Yoga'),
      title: T(
        lang,
        'ଗୁରୁ-ଶୁକ୍ର ଗଜଲକ୍ଷ୍ମୀ ସୌଭାଗ୍ୟ ଯୋଗ',
        'गुरु-शुक्र गजलक्ष्मी सौभाग्य योग',
        'Guru-Shukra Gajalakshmi Saubhagya Yoga'
      ),
      shloka: T(
        lang,
        '“ଗୁରୁ-ଶୁକ୍ର-ସମୁନ୍ନତ୍ୟୋଃ ଲକ୍ଷ୍ମୀ-ସରସ୍ୱତୀ-ଯୁତିଃ । ଗୃହେ ଧନ-ସମୃଦ୍ଧିଶ୍ଚ ବିଦ୍ୟା-କୀର୍ତ୍ତିଃ ପ୍ରବର୍ତ୍ତତେ ॥”',
        '“गुरु-शुक्र-समुन्नत्योः लक्ष्मी-सरस्वती-युतिः । गृहे धन-समृद्धिश्च विद्या-कीर्तिः प्रवर्तते ॥”',
        '“Guru-shukra-samunnatyoh lakshmi-sarasvati-yutih, grihe dhana-samriddhishcha vidya-kirtih pravartate.”'
      ),
      meaning: T(
        lang,
        'ବୃହସ୍ପତି ଓ ଶୁକ୍ର ପର୍ବତ ଉନ୍ନତ ହେବାରୁ ଜ୍ଞାନ (ସରସ୍ୱତୀ) ଓ ବୈଭବ (ମହାଲକ୍ଷ୍ମୀ) ଉଭୟଙ୍କ କୃପା ରହେ; ପରିବାରରେ ସୁଖ-ଶାନ୍ତି ଓ ଆଦର ବୃଦ୍ଧି ପାଏ।',
        'बृहस्पति एवं शुक्र पर्वत उन्नत होने से ज्ञान (सरस्वती) व वैभव (महालक्ष्मी) दोनों की कृपा रहती है।',
        'Elevated Jupiter and Venus mounts unite wisdom (Saraswati) and abundance (Lakshmi) in household life.'
      ),
      source: 'Samudrika Tilaka',
      color: '#eab308',
    });
  }

  // 3. Ayu + Buddhi + Hridaya Clear -> Trisutra Deerghayu & Medha Yoga
  if (
    rekhaMap.ayu?.visible === 'clear' &&
    rekhaMap.buddhi?.visible === 'clear' &&
    rekhaMap.hridaya?.visible === 'clear'
  ) {
    yogas.push({
      id: 'trisutra',
      badge: T(lang, '🔱 ତ୍ରିସୂତ୍ର ସିଦ୍ଧି ଯୋଗ', '🔱 त्रिसूत्र सिद्धि योग', '🔱 Trisutra Siddhi Yoga'),
      title: T(
        lang,
        'ଆୟୁ-ବୁଦ୍ଧି-ହୃଦୟ ତ୍ରିସୂତ୍ର ପୂର୍ଣ୍ଣଯୋଗ',
        'आयु-बुद्धि-हृदय त्रिसूत्र पूर्णयोग',
        'Ayu-Buddhi-Hridaya Trisutra Harmony Yoga'
      ),
      shloka: T(
        lang,
        '“ତିସ୍ରୋ ରେଖାଃ ସୁସଂପୂର୍ଣ୍ଣାଃ ଅଛିନ୍ନାଃ ଶୁଭଲକ୍ଷଣାଃ । ଆରୋଗ୍ୟଂ ପ୍ରଜ୍ଞା-ସୌଭାଗ୍ୟଂ ଦଦତି ଶତବର୍ଷିକମ୍ ॥”',
        '“तिस्रो रेखाः सुसंपूर्णाः अच्छिन्नाः शुभलक्षणाः । आरोग्यं प्रज्ञा-सौभाग्यं ददति शतवार्षिकम् ॥”',
        '“Tisro rekhah susampurnah acchinnah shubhalakshanah, arogyam prajna-saubhagyam dadati shatavarshikam.”'
      ),
      meaning: T(
        lang,
        'ପାପୁଲିର ତିନି ପ୍ରଧାନ ରେଖା (ଆୟୁ, ବୁଦ୍ଧି, ହୃଦୟ) ସ୍ପଷ୍ଟ ଓ ଅଖଣ୍ଡ ରହିବା ଦ୍ୱାରା ଶାରୀରିକ ବଳ, ମାନସିକ ପ୍ରଜ୍ଞା ଓ ଭାବନାତ୍ମକ ସନ୍ତୁଳନର ଅପୂର୍ବ ସମନ୍ୱୟ ଘଟେ।',
        'हथेली की तीनों प्रधान रेखाएं (आयु, बुद्धि, हृदय) स्पष्ट व अखंड होने से शारीरिक बल, मानसिक प्रज्ञा व भावनात्मक संतुलन का समन्वय होता है।',
        'Clarity across all three primary lines (Life, Head, Heart) creates exceptional harmony of body, mind, and spirit.'
      ),
      source: 'Garuda Purana (Adhyaya 65)',
      color: '#10b981',
    });
  }

  // 4. Budha + Buddhi Strong -> Budhaditya / Vigyan-Vanijya Yoga
  if (
    rekhaMap.buddhi?.visible === 'clear' &&
    (parvatMap.budha?.level === 'raised' || parvatMap.surya?.level === 'raised')
  ) {
    yogas.push({
      id: 'budhaditya',
      badge: T(lang, '☿ ବୁଧାଦିତ୍ୟ ମେଧା ଯୋଗ', '☿ बुधादित्य मेधा योग', '☿ Budhaditya Medha Yoga'),
      title: T(
        lang,
        'ବୁଧ-ଶୀର୍ଷ ବାଣିଜ୍ୟ ଓ ବିଜ୍ଞାନ ଯୋଗ',
        'बुध-शीर्ष वाणिज्य एवं विज्ञान योग',
        'Budha-Shirsha Analytical & Commercial Yoga'
      ),
      shloka: T(
        lang,
        '“ବୁଧ-ସୂର୍ଯ୍ୟ-ବଳୋପେତା ଶୀର୍ଷରେଖା ସୁନିର୍ମଳା । ବାଣିଜ୍ୟେ ଗଣିତେ ଶାସ୍ତ୍ରେ ସିଦ୍ଧିଂ ଦଦାତି ନିଶ୍ଚିତମ୍ ॥”',
        '“बुध-सूर्य-बलोपेता शीर्षरेखा सुनिर्मला । वाणिज्ये गणिते शास्त्रे सिद्धिं ददाति निश्चितम् ॥”',
        '“Budha-surya-balopeta shirsharekha sunirmala, vanijye ganite shastre siddhim dadati nishchitam.”'
      ),
      meaning: T(
        lang,
        'ସ୍ପଷ୍ଟ ବୁଦ୍ଧି ରେଖା ସହ ବୁଧ/ସୂର୍ଯ୍ୟ ବଳଶାଳୀ ହେବାରୁ ବ୍ୟାପାର, ଗଣିତ, ଟେକ୍ନୋଲୋଜି ଓ ନିର୍ଣ୍ଣୟ କ୍ଷମତାରେ ବିଶେଷ ପାରଦର୍ଶିତା ମିଳେ।',
        'स्पष्ट बुद्धि रेखा के साथ बुध/सूर्य बलशाली होने से व्यापार, गणित, तकनीकी व निर्णय क्षमता में विशेष निपुणता मिलती है।',
        'A clear Head Line backed by Mercury/Sun strength grants mastery in analytics, strategy, commerce, and technology.'
      ),
      source: 'Samudrika Rahasya',
      color: '#38bdf8',
    });
  }

  // 5. Manibandha Bracelet Yoga (only when bracelet lines are actually detected/configured)
  const hastaLabelOr =
    hasta === 'agni' ? 'ଅଗ୍ନି' : hasta === 'vayu' ? 'ବାୟୁ' : hasta === 'jala' ? 'ଜଳ' : hasta === 'prithvi' ? 'ପୃଥ୍ୱୀ' : 'ଆକାଶ';
  if (manibandhaCount >= 1) {
    yogas.push({
      id: 'manibandha',
      badge: T(
        lang,
        `📿 ମଣିବନ୍ଧ (${manibandhaCount} ସୂତ୍ର)`,
        `📿 मणिबन्ध (${manibandhaCount} सूत्र)`,
        `📿 Manibandha (${manibandhaCount} ${manibandhaCount === 1 ? 'Line' : 'Lines'})`
      ),
      title: T(
        lang,
        `ମଣିବନ୍ଧ ଆୟୁ-ଐଶ୍ୱର୍ଯ୍ୟ ଯୋଗ (${manibandhaCount} ରେଖା)`,
        `मणिबन्ध आयु-ऐश्वर्य योग (${manibandhaCount} रेखा)`,
        `Manibandha Bracelet Vitality Yoga (${manibandhaCount} ${manibandhaCount === 1 ? 'Line' : 'Lines'})`
      ),
      shloka: T(
        lang,
        '“ମଣିବନ୍ଧେ ତ୍ରିରେଖା ଚେତ୍ ଶୁଭା ଭୋଗ-ସମନ୍ୱିତା । ଆରୋଗ୍ୟଂ ଧନଧାନ୍ୟଞ୍ଚ ପୁଣ୍ୟକର୍ମ-ଫଳପ୍ରଦା ॥”',
        '“मणिबन्धे त्रिरेखा चेत् शुभा भोग-समन्विता । आरोग्यं धनधान्यञ्च पुण्यकर्म-फलप्रदा ॥”',
        '“Manibandhe trirekha chet shubha bhoga-samanvita, arogyam dhanadhanyancha punyakarma-phalaprada.”'
      ),
      meaning: T(
        lang,
        `କଚଟି (ମଣିବନ୍ଧ)ରେ ${manibandhaCount}ଟି ସ୍ପଷ୍ଟ ବଳୟ ରେଖା ପ୍ରାଣ-ଊର୍ଜା, ସୁଦୃଢ଼ ଅସ୍ଥି-ଧାତୁ ଏବଂ କର୍ମ-ଅର୍ଜିତ ସ୍ଥିର ସମ୍ପତ୍ତିର ପ୍ରମାଣ ଅଟେ। (ହସ୍ତ ତତ୍ତ୍ୱ: ${hastaLabelOr})`,
        `कलाई (मणिबन्ध) पर ${manibandhaCount} स्पष्ट वलय रेखाएं प्राण-ऊर्जा, सुदृढ़ धातु तथा कर्म-अर्जित स्थिर संपत्ति का प्रमाण हैं।`,
        `Presence of ${manibandhaCount} distinct wrist bracelet ${manibandhaCount === 1 ? 'line' : 'lines'} signifies constitutional resilience, pranic stamina, and earned wealth.`
      ),
      source: 'Garuda Purana / Samudrika Tilaka',
      color: '#c084fc',
    });
  }

  return yogas;
}

export interface SacredChinhaInfo {
  id: string;
  symbol: string;
  name: Record<PalmLang, string>;
  mount: Record<PalmLang, string>;
  phala: Record<PalmLang, string>;
}

export const AUSPICIOUS_CHINHAS: SacredChinhaInfo[] = [
  {
    id: 'matsya',
    symbol: '🐟',
    name: { or: 'ମତ୍ସ୍ୟ ଚିହ୍ନ (Fish Sign)', hi: 'मत्स्य चिह्न (Fish Sign)', en: 'Matsya Chinha (Sacred Fish)' },
    mount: { or: 'କେତୁ / ଚନ୍ଦ୍ର / ଭାଗ୍ୟ ମୂଳ', hi: 'केतु / चंद्र / भाग्य मूल', en: 'Ketu / Moon / Base of Fate Line' },
    phala: {
      or: 'ଗରୁଡ଼ ପୁରାଣ ଅନୁସାରେ ପାପୁଲି ମୂଳରେ ମତ୍ସ୍ୟ ଚିହ୍ନ ଅତ୍ୟନ୍ତ ଶୁଭ; ଏହା ଅକ୍ଷୟ ଧନ, ବିଦେଶ ଯାତ୍ରା, ଧାର୍ମିକ ନିଷ୍ଠା ଓ ଜୀବନର ଉତ୍ତରାର୍ଦ୍ଧରେ ମହା-ସମୃଦ୍ଧି ପ୍ରଦାନ କରେ।',
      hi: 'गरुड़ पुराण अनुसार हथेली के मूल में मत्स्य चिह्न अत्यंत शुभ है; यह अक्षय धन, विदेश यात्रा, धार्मिक निष्ठा व उत्तरार्ध में महा-समृद्धि देता है।',
      en: 'Per Garuda Purana, the Fish sign at the base of the palm bestows abundant wealth, spiritual merit, and late-life prosperity.',
    },
  },
  {
    id: 'padma',
    symbol: '🪷',
    name: { or: 'ପଦ୍ମ ଚିହ୍ନ (Lotus Sign)', hi: 'पद्म चिह्न (Lotus Sign)', en: 'Padma Chinha (Sacred Lotus)' },
    mount: { or: 'ଗୁରୁ / ସୂର୍ଯ୍ୟ / ଶୁକ୍ର ପର୍ବତ', hi: 'गुरु / सूर्य / शुक्र पर्वत', en: 'Jupiter / Sun / Venus Mount' },
    phala: {
      or: 'ପଦ୍ମ ଚିହ୍ନ ମହାଲକ୍ଷ୍ମୀ ଓ ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ କୃପାର ପ୍ରତୀକ; ଜାତକ ଶୁଦ୍ଧ ଚରିତ୍ର, ରାଜ-ସମ୍ମାନ ଓ ଐଶ୍ୱର୍ଯ୍ୟଶାଳୀ ଜୀବନ ଲାଭ କରେ।',
      hi: 'पद्म चिह्न महालक्ष्मी व श्रीजगन्नाथ कृपा का प्रतीक है; जातक शुद्ध चरित्र, राज-सम्मान व ऐश्वर्यशाली जीवन पाता है।',
      en: 'Symbol of Mahalakshmi; grants pure character, high honor, and divine grace.',
    },
  },
  {
    id: 'shankha',
    symbol: '🐚',
    name: { or: 'ଶଙ୍ଖ ଚିହ୍ନ (Conch Sign)', hi: 'शंख चिह्न (Conch Sign)', en: 'Shankha Chinha (Sacred Conch)' },
    mount: { or: 'ଅଙ୍ଗୁଳି ପୋର / ଗୁରୁ ପର୍ବତ', hi: 'अंगुली पोर / गुरु पर्वत', en: 'Fingertips / Jupiter Mount' },
    phala: {
      or: 'ସାମୁଦ୍ରିକ ତିଳକ ମତରେ ଶଙ୍ଖ ଚିହ୍ନ ବିଦ୍ୱତ୍ତା, ବାଗ୍ମିତା, ଶାସ୍ତ୍ର-ଜ୍ଞାନ ଓ ଦେବ-କୃପାରୁ ସର୍ବତ୍ର ବିଜୟ ସୂଚିତ କରେ।',
      hi: 'सामुद्रिक तिलक मतानुसार शंख चिह्न विद्वत्ता, वाग्मिता, शास्त्र-ज्ञान व देव-कृपा से सर्वत्र विजय सूचित करता है।',
      en: 'Signifies scholarship, eloquence, spiritual protection, and victory in righteous endeavors.',
    },
  },
  {
    id: 'chakra',
    symbol: '☸️',
    name: { or: 'ଚକ୍ର ଚିହ୍ନ (Sudarshana Discus)', hi: 'चक्र चिह्न (Sudarshana Discus)', en: 'Chakra Chinha (Sacred Wheel)' },
    mount: { or: 'ସୂର୍ଯ୍ୟ ପର୍ବତ / ଅଙ୍ଗୁଳି ଅଗ୍ର', hi: 'सूर्य पर्वत / अंगुली अग्र', en: 'Sun Mount / Finger Whorls' },
    phala: {
      or: 'ଚକ୍ର ଚିହ୍ନ ତେଜସ୍ୱୀ ନେତୃତ୍ୱ, ସ୍ୱାଧୀନ ଚିନ୍ତାଧାରା ଓ ଉଚ୍ଚ ପ୍ରଶାସନିକ କ୍ଷମତାର ରାଜ-ଲକ୍ଷଣ ଅଟେ।',
      hi: 'चक्र चिह्न तेजस्वी नेतृत्व, स्वतंत्र चिंतन तथा उच्च प्रशासनिक क्षमता का राज-लक्षण है।',
      en: 'Classical royal mark indicating sovereign leadership, independent intellect, and wide authority.',
    },
  },
  {
    id: 'trishula',
    symbol: '🔱',
    name: { or: 'ତ୍ରିଶୂଳ ଚିହ୍ନ (Trident Sign)', hi: 'त्रिशूल चिह्न (Trident Sign)', en: 'Trishula Chinha (Sacred Trident)' },
    mount: { or: 'ଭାଗ୍ୟ / ସୂର୍ଯ୍ୟ / ହୃଦୟ ରେଖା ଅଗ୍ର', hi: 'भाग्य / सूर्य / हृदय रेखा अग्र', en: 'End of Fate / Sun / Heart Line' },
    phala: {
      or: 'ରେଖାର ଅଗ୍ରଭାଗରେ ତ୍ରିଶୂଳ ଆକୃତି (ଧନ, ମାନ, ଆଧ୍ୟାତ୍ମିକ ଶାନ୍ତି) ତ୍ରିବିଧ ସିଦ୍ଧି ଓ ମହାଦେବଙ୍କ ଅଭୟ ରକ୍ଷା ପ୍ରଦାନ କରେ।',
      hi: 'रेखा के अग्रभाग में त्रिशूल आकृति (धन, मान, आध्यात्मिक शांति) त्रिविध सिद्धि व महादेव की रक्षा प्रदान करती है।',
      en: 'A trident termination brings threefold blessing: wealth, honor, and spiritual protection.',
    },
  },
  {
    id: 'dhvaja',
    symbol: '🚩',
    name: { or: 'ଧ୍ୱଜ ଚିହ୍ନ (Temple Flag)', hi: 'ध्वज चिह्न (Temple Flag)', en: 'Dhvaja Chinha (Victory Banner)' },
    mount: { or: 'ଗୁରୁ / ଶନି / ସୂର୍ଯ୍ୟ କ୍ଷେତ୍ର', hi: 'गुरु / शनि / सूर्य क्षेत्र', en: 'Jupiter / Saturn / Sun Zone' },
    phala: {
      or: 'ଧ୍ୱଜ ଚିହ୍ନ ଅକ୍ଷୟ କୀର୍ତ୍ତି, ଧର୍ମ-ପ୍ରତିଷ୍ଠା ଓ କଠିନ ପରିସ୍ଥିତିରୁ ଉଠି ଶୀର୍ଷ ସ୍ଥାନ ପ୍ରାପ୍ତିର ସଙ୍କେତ ଦିଏ।',
      hi: 'ध्वज चिह्न अक्षय कीर्ति, धर्म-प्रतिष्ठा व कठिन परिस्थितियों से उठकर शीर्ष स्थान प्राप्ति का संकेत देता है।',
      en: 'Indicates lasting fame, spiritual leadership, and rising to eminence through perseverance.',
    },
  },
];

export function overallNirnaya(rekhaV: ShastraVerdict[], lang: PalmLang): string {
  const broken = rekhaV.filter(
    (v) =>
      v.lakshana.includes('ଖଣ୍ଡିତ') ||
      v.lakshana.includes('खंडित') ||
      v.lakshana.includes('broken') ||
      v.lakshana.includes('Broken')
  ).length;
  const clearCount = rekhaV.filter(
    (v) =>
      v.lakshana.includes('clear') ||
      v.lakshana.includes('Clear') ||
      v.lakshana.includes('ସ୍ପଷ୍ଟ') ||
      v.lakshana.includes('स्पष्ट')
  ).length;

  if (broken >= 3) {
    return T(
      lang,
      'ଅନେକ ରେଖା ଖଣ୍ଡିତ — ଜୀବନରେ ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ ମୋଡ଼ ଓ ପରିବର୍ତ୍ତନ ଯୋଗ; ନିୟମିତ ବୈଦିକ ଉପାୟ, ଇଷ୍ଟ-ସାଧନା ଓ ଧୈର୍ଯ୍ୟରୁ ପୂର୍ଣ୍ଣ ସନ୍ତୁଳନ ମିଳିବ। କର୍ମ ପ୍ରଧାନ।',
      'कई रेखा खंडित — जीवन में महत्त्वपूर्ण मोड़ व परिवर्तन योग; नियमित वैदिक उपाय, इष्ट-साधना व धैर्य से पूर्ण संतुलन मिलेगा। कर्म प्रधान।',
      'Several lines broken — life turns and transformative phases; balance via Vedic remedy and steady discipline. Karma rules.'
    );
  }
  if (clearCount >= 5) {
    return T(
      lang,
      'ପ୍ରଧାନ ରେଖାଗୁଡ଼ିକ ସୁସ୍ପଷ୍ଟ ଓ ଗଭୀର — ଶାସ୍ତ୍ରୋକ୍ତ ମହା-ଶୁଭ ଲକ୍ଷଣ; ଉତ୍ତମ ପ୍ରାଣଶକ୍ତି, ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି ଓ ସ୍ୱ-ପରାକ୍ରମରୁ ନିଶ୍ଚିତ ଭାଗ୍ୟୋଦୟ ଯୋଗ।',
      'प्रधान रेखाएं सुस्पष्ट व गंभीर — शास्त्रोक्त महा-शुभ लक्षण; उत्तम प्राणशक्ति, तीक्ष्ण बुद्धि व स्व-पराक्रम से निश्चित भाग्योदय योग।',
      'Primary lines are clear and deep — highly auspicious Shastric configuration; strong vitality, intellect, and self-made fortune.'
    );
  }
  return T(
    lang,
    'ସ୍ପଷ୍ଟ ରେଖା ଶୁଭ; କ୍ଷୀଣ କ୍ଷେତ୍ରରେ ନିୟମିତ ବୈଦିକ ଉପାୟ ଓ ସାତ୍ତ୍ୱିକ କର୍ମ ଦ୍ୱାରା ଉତ୍ତରୋତ୍ତର ଉନ୍ନତି।',
    'स्पष्ट रेखा शुभ; क्षीण क्षेत्र में नियमित वैदिक उपाय व सात्त्विक कर्म द्वारा उत्तरोत्तर उन्नति।',
    'Clear lines good; remedy for weak zones and disciplined karma bring steady elevation.'
  );
}
