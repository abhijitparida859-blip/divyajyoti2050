import type { HastaType, PalmLang, ParvatKey, ParvatObs, RekhaKey, RekhaObs } from './palmShastra1';
import { calculateBirthChart } from '../../core/jataka/kundali_engine';
import { getLocalizedSign } from '../../core/jataka/jataka_localization';
import type { PlanetName } from '../../types/jataka';
import type { VaultKundaliProfile } from '../../core/commerce/entitlementService';
import type { OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';

const HASTA_LABELS: Record<HastaType, Record<PalmLang, string>> = {
  agni: { or: 'ଅଗ୍ନି', hi: 'अग्नि', en: 'Fire' },
  vayu: { or: 'ବାୟୁ', hi: 'वायु', en: 'Air' },
  jala: { or: 'ଜଳ', hi: 'जल', en: 'Water' },
  prithvi: { or: 'ପୃଥ୍ୱୀ', hi: 'पृथ्वी', en: 'Earth' },
  akasha: { or: 'ଆକାଶ', hi: 'आकाश', en: 'Ether' },
};

function fmtDigits(n: number | string, lang: PalmLang): string {
  const s = String(n);
  if (lang === 'or') return s.replace(/\d/g, d => '୦୧୨୩୪୫୬୭୮୯'[Number(d)]);
  if (lang === 'hi') return s.replace(/\d/g, d => '०१२३४५६७८९'[Number(d)]);
  return s;
}

export type PalmHandSide = 'right' | 'left';
export type PalmGender = 'male' | 'female';
export type LifeQuestionKey = 'vivaha' | 'career' | 'wealth' | 'timeline';

export const FREE_PALM_REKHA_KEYS = new Set<RekhaKey>(['ayu', 'buddhi', 'hridaya']);

export function isFreePalmRekha(key: RekhaKey): boolean {
  return FREE_PALM_REKHA_KEYS.has(key);
}

export function getHandGenderContext(hand: PalmHandSide, gender: PalmGender, lang: PalmLang): {
  title: string;
  desc: string;
} {
  const T = (orText: string, hiText: string, enText: string) =>
    lang === 'or' ? orText : lang === 'hi' ? hiText : enText;

  if (gender === 'female') {
    if (hand === 'left') {
      return {
        title: T('ବାମାଙ୍ଗ ବାମ ହସ୍ତ (ନାରୀ ମୁଖ୍ୟ)', 'वामांग बायाँ हाथ (स्त्री मुख्य)', 'Left Hand • Vaamanga Destiny'),
        desc: T(
          'ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର ଅନୁସାରେ ନାରୀଙ୍କ ବାମ ହାତରେ ଜନ୍ମଗତ ଭାଗ୍ୟ ଓ ସ୍ୱଭାବ ସ୍ପଷ୍ଟ ଦେଖାଯାଏ।',
          'सामुद्रिक शास्त्र अनुसार स्त्रियों के बाएँ हाथ में जन्मगत भाग्य व सौभाग्य प्रमुख होता है।',
          'Per Samudrika Shastra, the left hand represents primary innate destiny and temperament.'
        ),
      };
    }
    return {
      title: T('ଦକ୍ଷିଣାଙ୍ଗ ଡାହାଣ ହସ୍ତ (କର୍ମ ଫଳ)', 'दक्षिणांग दायाँ हाथ (कर्म फल)', 'Right Hand • Active Karma'),
      desc: T(
        'ଡାହାଣ ହାତ ବର୍ତ୍ତମାନର କର୍ମ, କ୍ୟାରିଅର୍ ଓ ନିଜ ଉଦ୍ୟମ ଦ୍ୱାରା ଅର୍ଜିତ ପରିବର୍ତ୍ତନ ଦେଖାଏ।',
        'दायाँ हाथ वर्तमान कर्म, करियर और स्वयं के प्रयास से अर्जित बदलाव दर्शाता है।',
        'Shows present effort, career evolution, and active karma shaped through decisions.'
      ),
    };
  }

  if (hand === 'right') {
    return {
      title: T('ଦକ୍ଷିଣାଙ୍ଗ ଡାହାଣ ହସ୍ତ (ପୁରୁଷ ମୁଖ୍ୟ)', 'दक्षिणांग दायाँ हाथ (पुरुष मुख्य)', 'Right Hand • Active Karma'),
      desc: T(
        'ପୁରୁଷଙ୍କ ଡାହାଣ ହାତ ସକ୍ରିୟ କର୍ମ, ଉଦ୍ୟମ ଓ ବର୍ତ୍ତମାନ ଜୀବନ ଗତିପଥକୁ ସୂଚିତ କରେ।',
        'पुरुषों का दायाँ हाथ सक्रिय कर्म, पुरुषार्थ और वर्तमान जीवन-दिशा को प्रकट करता है।',
        'Primary active hand reflecting current karma, achievements, and real-world trajectory.'
      ),
    };
  }
  return {
    title: T('ବାମ ହସ୍ତ (ଜନ୍ମ-ସଂସ୍କାର ଓ ମୂଳ ଭାଗ୍ୟ)', 'बायाँ हाथ (जन्म-संस्कार व मूल भाग्य)', 'Left Hand • Birth Potential'),
    desc: T(
      'ବାମ ହାତ ଜନ୍ମଜାତ ପ୍ରତିଭା, ପୈତୃକ ସଂସ୍କାର ଓ ଆନ୍ତରିକ ସମ୍ଭାବନାକୁ ପ୍ରକାଶ କରେ।',
      'बायाँ हाथ जन्मजात प्रतिभा, पैतृक संस्कार व आंतरिक संभावनाओं को प्रकट करता है।',
      'Reflects inherited traits, birth potential, and subtle subconscious tendencies.'
    ),
  };
}

export interface LifeQuestionVerdict {
  key: LifeQuestionKey;
  title: string;
  headline: string;
  detail: string;
  remedy: string;
}

export function computeLifeQuestionInsights(
  rekha: Record<RekhaKey, RekhaObs>,
  parvat: Record<ParvatKey, ParvatObs>,
  hasta: HastaType,
  manibandhaCount: number,
  lang: PalmLang
): LifeQuestionVerdict[] {
  const T = (orText: string, hiText: string, enText: string) =>
    lang === 'or' ? orText : lang === 'hi' ? hiText : enText;

  const hasClearVivaha = rekha.vivaha?.visible === 'clear' && parvat.shukra?.level !== 'depressed';
  const hasStrongCareer =
    (rekha.bhagya?.visible === 'clear' || parvat.shani?.level === 'raised') &&
    (rekha.surya?.visible === 'clear' || parvat.surya?.level === 'raised');
  const hasWealthSigns =
    parvat.guru?.level === 'raised' ||
    parvat.chandra?.level === 'raised' ||
    rekha.buddhi?.marks?.includes('triangle') ||
    manibandhaCount >= 3;

  return [
    {
      key: 'vivaha',
      title: T('💞 ବିବାହ, ପ୍ରେମ ଓ ଦାମ୍ପତ୍ୟ', '💞 विवाह, प्रेम व दांपत्य', '💞 Love, Marriage & Harmony'),
      headline: hasClearVivaha
        ? T('ସୁଦୃଢ଼ ଶୁକ୍ର-ବିବାହ ଯୋଗ (ସୁଖମୟ ସହଭାଗିତା)', 'सुदृढ़ शुक्र-विवाह योग (सुखद दांपत्य)', 'Harmonious Venus & Vivaha Resonance')
        : T('ଧୈର୍ଯ୍ୟ ଓ ସତର୍କ ସାଥୀ ଚୟନ ପରାମର୍ଶ', 'धैर्य एवं संतुलित जीवनसाथी चयन सलाह', 'Careful Partner Alignment Advised'),
      detail: hasClearVivaha
        ? T(
            'ହୃଦୟ ରେଖା ଓ ଶୁକ୍ର ପର୍ବତ ସନ୍ତୁଳିତ ଅଛି — ପ୍ରେମ କିମ୍ବା ପାରିବାରିକ ସମ୍ମତି ବିବାହରେ ସ୍ନେହ, ବୁଝାମଣା ଓ ସ୍ଥିରତା ରହେ।',
            'हृदय रेखा व शुक्र पर्वत संतुलित हैं — प्रेम या पारिवारिक विवाह में स्नेह, समझ और स्थिरता रहती है।',
            'Balanced Heart Line and Venus mount signify sincere affection, mutual respect, and steady partnership.'
          )
        : T(
            'ବିବାହ ବା ହୃଦୟ ରେଖାରେ କ୍ଷୀଣ/ଖଣ୍ଡିତ ଚିହ୍ନ ଥିଲେ ବିବାହ ପୂର୍ବରୁ କୁଣ୍ଡଳୀ ଓ ହସ୍ତ ମିଳନ କରିବା ଅତ୍ୟନ୍ତ ଉପକାରୀ।',
            'विवाह या हृदय रेखा क्षीण/खंडित हो तो विवाह से पूर्व कुण्डली व हस्त मिलान अत्यंत लाभकारी रहता है।',
            'Delicate markings advise thoughtful communication and checking couple Kundali/Palm harmony before commitment.'
          ),
      remedy: T('ଶୁକ୍ରବାର ଶୁକ୍ଳ ବସ୍ତ୍ର/ଧଳା ମିଠା ଦାନ ଓ #milan ରେ ସାଥୀ ମେଳକ ଦେଖନ୍ତୁ।', 'शुक्रवार को सफेद मिठाई दान व #milan में जोड़ी मिलान जाँचें।', 'Check Partner Compatibility in Milan tab; chant Om Shukraya Namah on Fridays.'),
    },
    {
      key: 'career',
      title: T('🏛️ କ୍ୟାରିଅର୍, ସରକାରୀ ପଦ ଓ ବ୍ୟବସାୟ', '🏛️ करियर, सरकारी पद व व्यापार', '🏛️ Career, Govt Role & Enterprise'),
      headline: hasStrongCareer
        ? T('ଉଚ୍ଚ ପ୍ରଶାସନିକ ଓ ସ୍ୱ-ଉଦ୍ୟମ ରାଜଯୋଗ', 'उच्च प्रशासनिक व स्व-उद्यम राजयोग', 'Strong Authority & Self-Made Progress')
        : T('କ୍ରମିକ ଉନ୍ନତି ଓ କୌଶଳ-ଆଧାରିତ ସଫଳତା', 'क्रमिक उन्नति व कौशल-आधारित सफलता', 'Steady Skill-Built Career Growth'),
      detail: hasStrongCareer
        ? T(
            'ଭାଗ୍ୟ ଓ ସୂର୍ଯ୍ୟ ରେଖାର ସକ୍ରିୟ ଉପସ୍ଥିତି ସରକାରୀ ସେବା, ନେତୃତ୍ୱ, ମ୍ୟାନେଜମେଣ୍ଟ ବା ପ୍ରତିଷ୍ଠିତ ବ୍ୟବସାୟରେ ସଫଳତା ଦିଏ।',
            'भाग्य व सूर्य रेखा की शुभ स्थिति सरकारी पद, प्रशासन, नेतृत्व या प्रतिष्ठित व्यापार में सफलता दिलाती है।',
            'Clear Fate and Sun lines highlight public recognition, leadership roles, or independent enterprise success.'
          )
        : T(
            'ବୁଧ ଓ ବୁଦ୍ଧି ରେଖା ଅନୁଯାୟୀ ଟେକ୍ନୋଲୋଜି, ବାଣିଜ୍ୟ, ଶିକ୍ଷା କିମ୍ବା ଦକ୍ଷତା-ଭିତ୍ତିକ ପେସାରେ ୩୦ ବର୍ଷ ପରେ ଦ୍ରୁତ ଉନ୍ନତି ହେବ।',
            'बुध व बुद्धि रेखा अनुसार तकनीकी, वाणिज्य, शिक्षण या कौशल-आधारित क्षेत्र में ३० वर्ष उपरांत अच्छी प्रगति होती है।',
            'Mercury and Head Line indicators favor structured planning, consulting, education, or technology careers.'
          ),
      remedy: T('ରବିବାର ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ ଓ ବୁଧବାର ସବୁଜ ମୁଗ ଦାନ ଶୁଭଫଳ ଦିଏ।', 'रविवार को सूर्य अर्घ्य व बुधवार को मूंग दान से करियर बाधा दूर होती है।', 'Offer morning water to Sun on Sundays; chant Gayatri 108 times.'),
    },
    {
      key: 'wealth',
      title: T('🪙 ଧନ, ସମ୍ପତ୍ତି ଓ ବିଦେଶ ଯାତ୍ରା', '🪙 धन, संपत्ति व विदेश यात्रा', '🪙 Wealth, Property & Travel'),
      headline: hasWealthSigns
        ? T('ବହୁ-ଉତ୍ସ ଧନ ଓ ଦୂର ଯାତ୍ରା ସୂଚନା', 'बहु-स्रोत धन व दूर यात्रा संकेत', 'Multi-Source Prosperity & Distant Travel')
        : T('ସଞ୍ଚୟ ଶୃଙ୍ଖଳା ଓ ଭୂମି-ସମ୍ପତ୍ତି ଯୋଗ', 'संचय अनुशासन व भूमि-संपत्ति योग', 'Disciplined Wealth Building'),
      detail:
        parvat.chandra?.level === 'raised'
          ? T(
              'ଉନ୍ନତ ଚନ୍ଦ୍ର ପର୍ବତ ଓ ମଣିବନ୍ଧ ବଳୟ ବିଦେଶ ଯାତ୍ରା, ଜଳପଥ/ଦୂର ବାଣିଜ୍ୟ ଓ ସୃଜନାତ୍ମକ ଆୟର ପ୍ରବଳ ସଂକେତ ଦିଏ।',
              'उन्नत चंद्र पर्वत व मणिबन्ध रेखाएं विदेश यात्रा, दूर देश कार्य व रचनात्मक आय का संकेत देती हैं।',
              'Prominent Moon Mount indicates long-distance/overseas travel and income via creative or advisory fields.'
            )
          : T(
              `ଆପଣଙ୍କ ${HASTA_LABELS[hasta][lang]} ହସ୍ତ ତତ୍ତ୍ୱ ଅନୁସାରେ ସ୍ଥିର ନିବେଶ, ଗୃହ ସମ୍ପତ୍ତି ଓ ପରିବାର ସମର୍ଥନରୁ ଧନ ସଞ୍ଚୟ ବଢ଼େ।`,
              `आपकी ${HASTA_LABELS[hasta][lang]} हस्त प्रकृति के अनुसार दीर्घकालिक निवेश व अचल संपत्ति से स्थायी समृद्धि मिलती है।`,
              `Consistent savings habits and property/gold accumulation suit your ${HASTA_LABELS[hasta].en} hand element.`
            ),
      remedy: T('ଗୁରୁବାର ହଳଦୀ ତିଳକ ଓ “ଓଁ ନମୋ ଭଗବତେ ବାସୁଦେବାୟ” ଜପ କରନ୍ତୁ।', 'गुरुवार को हल्दी तिलक व “ॐ नमो भगवते वासुदेवाय” जप लाभदायक है।', 'Cultivate Thursday gratitude; listen to 528 Hz / 183.58 Hz Guru drone.'),
    },
    {
      key: 'timeline',
      title: T('⏳ ବୟସ ଓ କାଳଚକ୍ର ସୋପାନ (୨୦–୭୦ ବର୍ଷ)', '⏳ आयु व कालचक्र सोपान (२०–७० वर्ष)', '⏳ Age Milestones (20–70 Years)'),
      headline: T('ଆୟୁ-ଭାଗ୍ୟ ରେଖା ଆଧାରିତ ପ୍ରମୁଖ ପର୍ଯ୍ୟାୟ', 'आयु-भाग्य रेखा आधारित प्रमुख कालखंड', 'Key Samudrika Life Phases'),
      detail: T(
        `• ୨୨–୨୮ ବର୍ଷ: ଦିଶା ନିର୍ଦ୍ଧାରଣ ଓ ଶିକ୍ଷା/କ୍ୟାରିଅର୍ ଆରମ୍ଭ | • ୨୯–୩୮ ବର୍ଷ: ${rekha.bhagya?.visible === 'clear' ? 'ଭାଗ୍ୟ ଉଦୟ ଓ ସ୍ଥାୟୀ ପ୍ରତିଷ୍ଠା' : 'ଧୈର୍ଯ୍ୟପୂର୍ଣ୍ଣ କର୍ମ ଓ କୌଶଳ ବୃଦ୍ଧି'} | • ୪୦+ ବର୍ଷ: ପରିପକ୍ୱ ଐଶ୍ୱର୍ଯ୍ୟ ଓ ପାରିବାରିକ ଶାନ୍ତି।`,
        `• २२–२८ वर्ष: दिशा निर्धारण व प्रारंभिक निर्माण | • २९–३८ वर्ष: ${rekha.bhagya?.visible === 'clear' ? 'भाग्योदय व स्थायी प्रतिष्ठा' : 'पुरुषार्थ द्वारा स्थिर उन्नति'} | • ४०+ वर्ष: परिपक्व समृद्धि व सम्मान।`,
        `• Ages 22–28: Foundation & learning | • Ages 29–38: ${rekha.bhagya?.visible === 'clear' ? 'Rise in authority & stability' : 'Steady skill consolidation'} | • Ages 40+: Maturity, assets & family peace.`
      ),
      remedy: T('ପ୍ରତି ସକାଳେ “କରାଗ୍ରେ ବସତେ ଲକ୍ଷ୍ମୀଃ” ଦର୍ଶନ କରି ନିତ୍ୟ କର୍ମ ଆରମ୍ଭ କରନ୍ତୁ।', 'प्रातः करदर्शन श्लोक व प्राणायाम से प्रतिदिन नई ऊर्जा जाग्रत होती है।', 'Begin mornings with Karadarshana contemplation and Nadi Shodhana.'),
    },
  ];
}

export interface CouplePalmCompatibility {
  tierLabel: string;
  elementMatchTitle: string;
  heartSyncSummary: string;
  venusGuruSummary: string;
  blessing: string;
}

export function computeCouplePalmCompatibility(
  handA: { rekha: Record<RekhaKey, RekhaObs>; parvat: Record<ParvatKey, ParvatObs>; hasta: HastaType },
  handB: { rekha: Record<RekhaKey, RekhaObs>; parvat: Record<ParvatKey, ParvatObs>; hasta: HastaType },
  lang: PalmLang
): CouplePalmCompatibility {
  const T = (orText: string, hiText: string, enText: string) =>
    lang === 'or' ? orText : lang === 'hi' ? hiText : enText;

  const sameEl = handA.hasta === handB.hasta;
  const compPairs = new Set(['agni|vayu', 'vayu|agni', 'prithvi|jala', 'jala|prithvi', 'akasha|vayu', 'vayu|akasha']);
  const elemComplementary = sameEl || compPairs.has(`${handA.hasta}|${handB.hasta}`);

  const bothHeartGood =
    handA.rekha.hridaya?.visible !== 'broken' && handB.rekha.hridaya?.visible !== 'broken';
  const bothVenusStrong =
    handA.parvat.shukra?.level === 'raised' || handB.parvat.shukra?.level === 'raised';
  const guruBalanced =
    handA.parvat.guru?.level !== 'depressed' && handB.parvat.guru?.level !== 'depressed';

  const tierLabel =
    elemComplementary && bothHeartGood && guruBalanced
      ? T('✨ ଉତ୍ତମ ସାମୁଦ୍ରିକ ଯୋଡ଼ି (Uttama Harmony)', '✨ उत्तम सामुद्रिक जोड़ी (Uttama Harmony)', '✨ Uttama Samudrika Harmony')
      : bothHeartGood || elemComplementary
      ? T('🪷 ଶୁଭ ମଧ୍ୟମ ଯୋଡ଼ି (Balanced Match)', '🪷 शुभ मध्यम जोड़ी (Balanced Match)', '🪷 Balanced Couple Alignment')
      : T('🙏 ସଚେତନ ସୌହାର୍ଦ୍ଦ୍ୟ (Needs Gentle Care)', '🙏 सचेत सौहार्द (समझ आवश्यक)', '🙏 Mindful Harmony Advised');

  return {
    tierLabel,
    elementMatchTitle: elemComplementary
      ? T(
          `ପଞ୍ଚଭୂତ ମୈତ୍ରୀ (${HASTA_LABELS[handA.hasta].or} + ${HASTA_LABELS[handB.hasta].or}): ପ୍ରାକୃତିକ ତାଳମେଳ`,
          `पंचभूत मैत्री (${HASTA_LABELS[handA.hasta].hi} + ${HASTA_LABELS[handB.hasta].hi}): प्राकृतिक तालमेल`,
          `Element Harmony (${HASTA_LABELS[handA.hasta].en} + ${HASTA_LABELS[handB.hasta].en}): Natural Synergy`
        )
      : T(
          `ପଞ୍ଚଭୂତ ଭିନ୍ନତା (${HASTA_LABELS[handA.hasta].or} + ${HASTA_LABELS[handB.hasta].or}): ପରସ୍ପର ପୂରକ`,
          `पंचभूत भिन्नता (${HASTA_LABELS[handA.hasta].hi} + ${HASTA_LABELS[handB.hasta].hi}): धैर्य से संतुलन`,
          `Element Contrast (${HASTA_LABELS[handA.hasta].en} + ${HASTA_LABELS[handB.hasta].en}): Complementary Balance`
        ),
    heartSyncSummary: bothHeartGood
      ? T(
          'ଉଭୟ ହାତରେ ହୃଦୟ ଓ ବିବାହ ରେଖା ସ୍ଥିର — ସମ୍ପର୍କରେ ବିଶ୍ୱାସ ଓ ଆନ୍ତରିକ ସ୍ନେହ ଦୃଢ଼ ରହେ।',
          'दोनों हाथों में हृदय व विवाह रेखा स्थिर हैं — रिश्ते में विश्वास व स्नेह बना रहता है।',
          'Steady Heart Lines in both palms promote loyalty, empathy, and emotional durability.'
        )
      : T(
          'ଜଣଙ୍କ ହୃଦୟ ରେଖା ଅତ୍ୟଧିକ ଭାବପ୍ରବଣ କିମ୍ବା ଖଣ୍ଡିତ — କଥାବାର୍ତ୍ତାରେ ଧୈର୍ଯ୍ୟ ଓ ସ୍ପଷ୍ଟତା ଜରୁରୀ।',
          'एक हाथ में हृदय रेखा अति भावुक/खंडित है — संवाद में धैर्य व कोमलता रखें।',
          'One Heart Line reflects heightened sensitivity — clear communication strengthens bond.'
        ),
    venusGuruSummary:
      bothVenusStrong && guruBalanced
        ? T(
            'ଶୁକ୍ର-ଗୁରୁ ପର୍ବତ ସକ୍ରିୟ — ଦାମ୍ପତ୍ୟ ଆକର୍ଷଣ ସହ ପାରିବାରିକ ସମ୍ମାନ ଓ ଧାର୍ମିକ ମୂଲ୍ୟବୋଧ ମିଳେ।',
            'शुक्र-गुरु पर्वत सक्रिय हैं — दांपत्य आकर्षण के साथ पारिवारिक मान-सम्मान व शुभता रहती है।',
            'Active Venus and Jupiter mounts combine romantic warmth with shared family values.'
          )
        : T(
            'ଗୁରୁ ଓ ଶୁକ୍ର ଶାନ୍ତି ପାଇଁ ଶୁକ୍ରବାର ସୌହାର୍ଦ୍ଦ୍ୟ ଦାନ ଓ ନିୟମିତ ପ୍ରାର୍ଥନା ଉପକାରୀ।',
            'गुरु व शुक्र शांति हेतु प्रतिदिन मधुर संवाद व शुक्रवार उपाय लाभकारी रहेगा।',
            'Joint kindness and Friday prayers harmonize Jupiter & Venus mount energies.'
          ),
    blessing: T(
      'ସମ୍ପୂର୍ଣ୍ଣ ୩୬-ଗୁଣ ଅଷ୍ଟକୂଟ ଯାଞ୍ଚ ପାଇଁ ଦିବ୍ୟଜ୍ୟୋତି ମିଳନ ଟ୍ୟାବ୍‌ରେ ଜନ୍ମ କୁଣ୍ଡଳୀ ମଧ୍ୟ ମିଳାନ୍ତୁ।',
      'संपूर्ण ३६-गुण अष्टकूट मिलान हेतु दिव्यज्योति मिलन टैब में कुण्डली मिलान अवश्य करें।',
      'For complete 36-Guna verification, also match birth charts in the Milan tab.'
    ),
  };
}

export interface PalmKundaliRow {
  parvatKey: ParvatKey;
  graha: PlanetName;
  palmLevel: string;
  shadbalaPct: number;
  aligned: boolean;
  note: string;
}

export interface PalmKundaliCrossCheckResult {
  hasChart: boolean;
  nativeName?: string;
  moonSign?: string;
  rows: PalmKundaliRow[];
  summary: string;
}

const PARVAT_TO_GRAHA: Record<ParvatKey, PlanetName> = {
  guru: 'Guru',
  shani: 'Shani',
  surya: 'Surya',
  budha: 'Budha',
  mangalPos: 'Mangala',
  mangalNeg: 'Mangala',
  chandra: 'Chandra',
  shukra: 'Shukra',
  ketuRahu: 'Rahu',
};

export function computePalmKundaliCrossCheck(
  parvat: Record<ParvatKey, ParvatObs>,
  vaultProfile: VaultKundaliProfile | undefined,
  activeLocation: OdishaCityLocation,
  lang: PalmLang
): PalmKundaliCrossCheckResult {
  const T = (orText: string, hiText: string, enText: string) =>
    lang === 'or' ? orText : lang === 'hi' ? hiText : enText;

  if (!vaultProfile || !vaultProfile.dob) {
    return {
      hasChart: false,
      rows: [],
      summary: T(
        'ଆପଣଙ୍କ ହାତର ୯ ପର୍ବତକୁ ନିଜ ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସହ ମିଳାଇବା ପାଇଁ ପ୍ରଥମେ “ଜନ୍ମ କୁଣ୍ଡଳୀ” ଟ୍ୟାବ୍‌ରେ ପ୍ରୋଫାଇଲ୍ ସେଭ୍ କରନ୍ତୁ।',
        'हथेली के ९ पर्वतों का जन्म कुण्डली षड्बल से मिलान देखने हेतु “जन्म कुण्डली” टैब में प्रोफ़ाइल सहेजें।',
        'Save a profile in the Birth Kundali tab first to cross-verify your 9 Palm Mounts against exact Shadbala planets.'
      ),
    };
  }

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

  const keys: ParvatKey[] = ['surya', 'chandra', 'guru', 'shukra', 'budha', 'shani', 'mangalPos'];
  const rows: PalmKundaliRow[] = keys.map(pk => {
    const graha = PARVAT_TO_GRAHA[pk];
    const sb = chart.shadbala.planets[graha];
    const pct = Math.round(sb?.strengthPercentage ?? 95);
    const palmLvl = parvat[pk]?.level || 'normal';
    const strongKundali = pct >= 100;
    const strongPalm = palmLvl === 'raised' || palmLvl === 'normal';
    const aligned = strongKundali === strongPalm;

    const note = aligned
      ? T('କୁଣ୍ଡଳୀ ଓ ହସ୍ତ ଉଭୟ ସମାନ ବଳ ଦେଖାଉଛନ୍ତି।', 'कुण्डली और हथेली दोनों में समान बल है।', 'Kundali Shadbala & Palm Mount agree.')
      : strongPalm && !strongKundali
      ? T('କର୍ମ-ହସ୍ତରେ ଉନ୍ନତି: ଜନ୍ମ ଦୁର୍ବଳତା କର୍ମ ଦ୍ୱାରା ସୁଧୁରିଛି।', 'हस्त में उन्नति: पुरुषार्थ से ग्रह मजबूत हुआ है।', 'Palm rises stronger than birth chart — self-effort overcomes delay.')
      : T('କୁଣ୍ଡଳୀରେ ବଳ ଅଛି; ହସ୍ତରେ ଅଧିକ ସ୍ଥିର ପ୍ରୟାସ ଦରକାର।', 'कुण्डली में बल अच्छा है; हस्त अनुसार सतत अभ्यास जरूरी है।', 'Birth chart strong — focus steady action to manifest full mount.')
      ;

    return { parvatKey: pk, graha, palmLevel: palmLvl, shadbalaPct: pct, aligned, note };
  });

  const matchCount = rows.filter(r => r.aligned).length;
  const moonSignLocalized = chart.planets.Chandra?.sign
    ? getLocalizedSign(chart.planets.Chandra.sign, lang)
    : '';
  return {
    hasChart: true,
    nativeName: vaultProfile.nativeName,
    moonSign: moonSignLocalized,
    rows,
    summary: T(
      `${vaultProfile.nativeName}ଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ (ଚନ୍ଦ୍ର ରାଶି: ${moonSignLocalized}) ସହ ${fmtDigits(7, 'or')} ଗ୍ରହ ପର୍ବତରୁ ${fmtDigits(matchCount, 'or')}ଟି ପ୍ରତ୍ୟକ୍ଷ ସମନ୍ୱୟ ଦେଖାଉଛନ୍ତି।`,
      `${vaultProfile.nativeName} की जन्म कुण्डली (चंद्र राशि: ${moonSignLocalized}) से ${fmtDigits(7, 'hi')} ग्रह पर्वतों में से ${fmtDigits(matchCount, 'hi')} का प्रत्यक्ष समन्वय मिला है।`,
      `${matchCount} of 7 core planetary mounts directly mirror ${vaultProfile.nativeName}'s Vedic Shadbala birth strengths.`
    ),
  };
}
