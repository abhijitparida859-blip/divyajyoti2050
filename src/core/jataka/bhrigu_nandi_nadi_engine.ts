import { PlanetName, PlanetPosition, BhriguNandiNadiData, NadiCombination } from '../../types/jataka';
import { getLocalizedPlanet, getLocalizedSign } from './jataka_localization';
import type { Tri } from './traditionWords';

/**
 * Bhrigu Nandi Nadi reads planets that stand in one sign or in signs of one
 * element (trines, 1-5-9). Here: which of the nine pairs are linked in this
 * chart, how, and what the tradition reads from the two planets. No ages and no
 * promises (see traditionWords.ts).
 */
const PAIRS: { id: string; planets: [PlanetName, PlanetName]; name: Tri; matters: Tri }[] = [
  {
    id: 'guru_shani',
    planets: ['Guru', 'Shani'],
    name: { en: 'Dharma and Karma', hi: 'धर्म-कर्म', or: 'ଧର୍ମ-କର୍ମ' },
    matters: {
      en: 'In the Nadi tradition Jupiter stands for the person (Jiva) and Saturn for work (Karma). Their link is read for work and responsibility.',
      hi: 'नाड़ी परंपरा में गुरु जीव (स्वयं) के और शनि कर्म के कारक हैं। इनके संबंध से काम और ज़िम्मेदारी का विचार होता है।',
      or: 'ନାଡ଼ୀ ପରମ୍ପରାରେ ଗୁରୁ ଜୀବ (ନିଜ)ର ଓ ଶନି କର୍ମର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ କାମ ଓ ଦାୟିତ୍ୱର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'guru_mangala',
    planets: ['Guru', 'Mangala'],
    name: { en: 'Wisdom and Courage', hi: 'ज्ञान-साहस', or: 'ଜ୍ଞାନ-ସାହସ' },
    matters: {
      en: 'Jupiter stands for wisdom, Mars for courage, land and brothers. Their link is read for these matters.',
      hi: 'गुरु ज्ञान के, मंगल साहस, भूमि और भाई के कारक हैं। इनके संबंध से इन्हीं विषयों का विचार होता है।',
      or: 'ଗୁରୁ ଜ୍ଞାନର, ମଙ୍ଗଳ ସାହସ, ଭୂମି ଓ ଭାଇର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ଏହି ବିଷୟର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'guru_budha',
    planets: ['Guru', 'Budha'],
    name: { en: 'Learning and Speech', hi: 'विद्या-वाणी', or: 'ବିଦ୍ୟା-ବାଣୀ' },
    matters: {
      en: 'Jupiter stands for knowledge, Mercury for speech, writing and trade. Their link is read for learning.',
      hi: 'गुरु ज्ञान के, बुध वाणी, लेखन और व्यापार के कारक हैं। इनके संबंध से विद्या का विचार होता है।',
      or: 'ଗୁରୁ ଜ୍ଞାନର, ବୁଧ ବାଣୀ, ଲେଖା ଓ ବ୍ୟବସାୟର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ବିଦ୍ୟାର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'guru_shukra',
    planets: ['Guru', 'Shukra'],
    name: { en: 'The two Gurus', hi: 'दोनों गुरु', or: 'ଦୁଇ ଗୁରୁ' },
    matters: {
      en: 'Jupiter is the guru of the Devas, Venus of the Asuras. Jupiter stands for wisdom, Venus for marriage, comfort and art.',
      hi: 'गुरु देवताओं के और शुक्र असुरों के गुरु हैं। गुरु ज्ञान के, शुक्र विवाह, सुख और कला के कारक हैं।',
      or: 'ଗୁରୁ ଦେବତାଙ୍କର ଓ ଶୁକ୍ର ଅସୁରଙ୍କର ଗୁରୁ। ଗୁରୁ ଜ୍ଞାନର, ଶୁକ୍ର ବିବାହ, ସୁଖ ଓ କଳାର କାରକ।',
    },
  },
  {
    id: 'surya_budha',
    planets: ['Surya', 'Budha'],
    name: { en: 'Budhaditya', hi: 'बुधादित्य', or: 'ବୁଧାଦିତ୍ୟ' },
    matters: {
      en: 'The Sun stands for the self, the father and office, Mercury for intellect. Their link is read for understanding and office.',
      hi: 'सूर्य आत्मबल, पिता और पद के, बुध बुद्धि के कारक हैं। इनके संबंध से समझ और पद का विचार होता है।',
      or: 'ସୂର୍ଯ୍ୟ ଆତ୍ମବଳ, ପିତା ଓ ପଦର, ବୁଧ ବୁଦ୍ଧିର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ବୁଝିବା ଶକ୍ତି ଓ ପଦର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'shani_rahu',
    planets: ['Shani', 'Rahu'],
    name: { en: 'Work and new paths', hi: 'कर्म-नई राह', or: 'କର୍ମ-ନୂଆ ବାଟ' },
    matters: {
      en: 'Saturn stands for work, Rahu for foreign lands and unusual things. Their link is read for the kind of work.',
      hi: 'शनि कर्म के, राहु विदेश और अलग बातों के कारक माने जाते हैं। इनके संबंध से काम के प्रकार का विचार होता है।',
      or: 'ଶନି କର୍ମର, ରାହୁ ବିଦେଶ ଓ ଅଲଗା କଥାର କାରକ ବୋଲି ମାନନ୍ତି। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ କାମର ପ୍ରକାରର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'shani_ketu',
    planets: ['Shani', 'Ketu'],
    name: { en: 'Work and detachment', hi: 'कर्म-वैराग्य', or: 'କର୍ମ-ବୈରାଗ୍ୟ' },
    matters: {
      en: 'Saturn stands for work, Ketu for detachment and inner search. Their link is read for deep study and Moksha.',
      hi: 'शनि कर्म के, केतु वैराग्य और आत्म-चिंतन के कारक माने जाते हैं। इनके संबंध से गहरे अध्ययन और मोक्ष का विचार होता है।',
      or: 'ଶନି କର୍ମର, କେତୁ ବୈରାଗ୍ୟ ଓ ଆତ୍ମଚିନ୍ତନର କାରକ ବୋଲି ମାନନ୍ତି। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ଗଭୀର ଅଧ୍ୟୟନ ଓ ମୋକ୍ଷର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'shukra_mangala',
    planets: ['Shukra', 'Mangala'],
    name: { en: 'Bhrigu-Mangala', hi: 'भृगु-मंगल', or: 'ଭୃଗୁ-ମଙ୍ଗଳ' },
    matters: {
      en: 'Venus stands for marriage, comfort and art, Mars for energy and land. Their link is read for married life and land.',
      hi: 'शुक्र विवाह, सुख और कला के, मंगल ऊर्जा और भूमि के कारक हैं। इनके संबंध से दांपत्य और भूमि का विचार होता है।',
      or: 'ଶୁକ୍ର ବିବାହ, ସୁଖ ଓ କଳାର, ମଙ୍ଗଳ ଶକ୍ତି ଓ ଭୂମିର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ଦାମ୍ପତ୍ୟ ଓ ଭୂମିର ବିଚାର ହୁଏ।',
    },
  },
  {
    id: 'chandra_guru',
    planets: ['Chandra', 'Guru'],
    name: { en: 'Mind and Jiva', hi: 'मन-जीव', or: 'ମନ-ଜୀବ' },
    matters: {
      en: 'The Moon stands for the mind and the mother, Jupiter for the person (Jiva). Their link is read for the state of mind and journeys.',
      hi: 'चंद्र मन और माता के, गुरु जीव (स्वयं) के कारक हैं। इनके संबंध से मन की स्थिति और यात्रा का विचार होता है।',
      or: 'ଚନ୍ଦ୍ର ମନ ଓ ମାତାଙ୍କର, ଗୁରୁ ଜୀବ (ନିଜ)ର କାରକ। ଏମାନଙ୍କ ସମ୍ବନ୍ଧରୁ ମନର ସ୍ଥିତି ଓ ଯାତ୍ରାର ବିଚାର ହୁଏ।',
    },
  },
];

const LANGS = ['en', 'hi', 'or'] as const;

export function calculateBhriguNandiNadi(typedPlanets: Record<PlanetName, PlanetPosition>): BhriguNandiNadiData {
  const combinations: NadiCombination[] = [];

  for (const pair of PAIRS) {
    const [a, b] = pair.planets;
    // Signs of one element are 4 or 8 signs apart.
    const diff = (typedPlanets[b].signIndex - typedPlanets[a].signIndex + 12) % 12;
    if (diff !== 0 && diff !== 4 && diff !== 8) continue;

    const n = Object.fromEntries(
      LANGS.map((l) => [
        l,
        {
          a: getLocalizedPlanet(a, l),
          b: getLocalizedPlanet(b, l),
          sa: getLocalizedSign(typedPlanets[a].sign, l),
          sb: getLocalizedSign(typedPlanets[b].sign, l),
        },
      ])
    ) as Record<(typeof LANGS)[number], { a: string; b: string; sa: string; sb: string }>;

    combinations.push({
      id: pair.id,
      title: {
        en: `${n.en.a} - ${n.en.b} (${pair.name.en})`,
        hi: `${n.hi.a} - ${n.hi.b} (${pair.name.hi})`,
        or: `${n.or.a} - ${n.or.b} (${pair.name.or})`,
      },
      planets: [a, b],
      type: diff === 0 ? 'Conjunction' : 'Trinal',
      karmicManifestation:
        diff === 0
          ? {
              en: `${n.en.a} and ${n.en.b} stand together in ${n.en.sa}.`,
              hi: `${n.hi.a} और ${n.hi.b} एक ही राशि ${n.hi.sa} में हैं।`,
              or: `${n.or.a} ଓ ${n.or.b} ଗୋଟିଏ ରାଶି ${n.or.sa}ରେ ଅଛନ୍ତି।`,
            }
          : {
              en: `${n.en.a} in ${n.en.sa} and ${n.en.b} in ${n.en.sb} stand in trine (1-5-9).`,
              hi: `${n.hi.a} ${n.hi.sa} में और ${n.hi.b} ${n.hi.sb} में हैं: दोनों त्रिकोण (1-5-9) में।`,
              or: `${n.or.a} ${n.or.sa}ରେ ଓ ${n.or.b} ${n.or.sb}ରେ ଅଛନ୍ତି: ଉଭୟ ତ୍ରିକୋଣ (1-5-9)ରେ।`,
            },
      destinyPattern: pair.matters,
    });
  }

  const count = combinations.length;
  return {
    combinations,
    karmicMissionSummary:
      count > 0
        ? {
            en: `Of the ${PAIRS.length} pairs read here, ${count} ${count === 1 ? 'is' : 'are'} linked in your chart: in one sign or in trine.`,
            hi: `यहाँ देखी जाने वाली ${PAIRS.length} जोड़ियों में से ${count} आपकी कुंडली में जुड़ी हैं: एक ही राशि में या त्रिकोण में।`,
            or: `ଏଠାରେ ଦେଖାଯାଉଥିବା ${PAIRS.length}ଟି ଯୋଡ଼ିରୁ ${count}ଟି ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ଯୋଡ଼ି ହୋଇଛି: ଗୋଟିଏ ରାଶିରେ ବା ତ୍ରିକୋଣରେ।`,
          }
        : {
            en: `None of the ${PAIRS.length} pairs read here stands in one sign or in trine in your chart.`,
            hi: `यहाँ देखी जाने वाली ${PAIRS.length} जोड़ियों में से कोई भी आपकी कुंडली में एक राशि या त्रिकोण में नहीं है।`,
            or: `ଏଠାରେ ଦେଖାଯାଉଥିବା ${PAIRS.length}ଟି ଯୋଡ଼ିରୁ କୌଣସିଟି ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ଗୋଟିଏ ରାଶିରେ ବା ତ୍ରିକୋଣରେ ନାହିଁ।`,
          },
  };
}
