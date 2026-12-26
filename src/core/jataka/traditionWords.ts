// ============================================================================
//  WORDS OF THE KUNDALI READINGS
//  Every reading says two things only: what stands in this chart (house, lord,
//  sign, planets, bindus) and what the tradition reads from that place. Nothing
//  is promised: no ages, no scores of our own, no "you will get".
// ============================================================================
import type { HouseInfo, PlanetName, PlanetPosition } from '../../types/jataka';
import { formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from './jataka_localization';

export type Tri = { en: string; hi: string; or: string };

/** The average of the 12 signs in Sarvashtakavarga: 337 bindus over 12 signs. */
export const SAV_AVERAGE = 28;

const DIGNITY: Record<string, Tri> = {
  Exalted: { en: 'exalted', hi: 'उच्च', or: 'ଉଚ୍ଚ' },
  Moolatrikona: { en: 'in its Moolatrikona', hi: 'मूलत्रिकोण में', or: 'ମୂଳତ୍ରିକୋଣରେ' },
  Own: { en: 'in its own sign', hi: 'स्वराशि में', or: 'ସ୍ୱରାଶିରେ' },
  Friendly: { en: "in a friend's sign", hi: 'मित्र राशि में', or: 'ମିତ୍ର ରାଶିରେ' },
  Neutral: { en: 'in a neutral sign', hi: 'सम राशि में', or: 'ସମ ରାଶିରେ' },
  Enemy: { en: "in an enemy's sign", hi: 'शत्रु राशि में', or: 'ଶତ୍ରୁ ରାଶିରେ' },
  Debilitated: { en: 'debilitated', hi: 'नीच', or: 'ନୀଚ' },
};

/** "Moon in the 6th house (Pisces), in a friend's sign" */
export function placeOf(p: PlanetName, planets: Record<PlanetName, PlanetPosition> | undefined): Tri {
  const pos = planets?.[p];
  if (!pos) return { en: getLocalizedPlanet(p, 'en'), hi: getLocalizedPlanet(p, 'hi'), or: getLocalizedPlanet(p, 'or') };
  const d = DIGNITY[pos.dignity];
  return {
    en: `${getLocalizedPlanet(p, 'en')} in the ${formatHouseOrdinal(pos.house, 'en')} house (${getLocalizedSign(pos.sign, 'en')}${d ? `, ${d.en}` : ''})`,
    hi: `${getLocalizedPlanet(p, 'hi')} ${formatHouseOrdinal(pos.house, 'hi')} भाव में (${getLocalizedSign(pos.sign, 'hi')}${d ? `, ${d.hi}` : ''})`,
    or: `${getLocalizedPlanet(p, 'or')} ${formatHouseOrdinal(pos.house, 'or')} ଭାବରେ (${getLocalizedSign(pos.sign, 'or')}${d ? `, ${d.or}` : ''})`,
  };
}

/** What stands in one house: its lord's place, the planets in it, its bindus. */
export function houseFacts(
  house: number,
  lord: PlanetName,
  planets: Record<PlanetName, PlanetPosition>,
  houses: HouseInfo[],
  sav: number[],
  ascSignIndex: number
): Tri {
  const place = placeOf(lord, planets);
  const inHouse = (Object.values(planets) as PlanetPosition[]).filter((p) => p.house === house).map((p) => p.planet);
  const names = (l: 'en' | 'hi' | 'or') => inHouse.map((p) => getLocalizedPlanet(p, l)).join(', ');
  const n = sav[(ascSignIndex + house - 1) % 12];
  const sign = houses[house - 1]?.sign;
  const s = (l: 'en' | 'hi' | 'or') => (sign ? getLocalizedSign(sign, l) : '');
  const bindu = Number.isFinite(n);
  return {
    en: `${s('en')} rises in the ${formatHouseOrdinal(house, 'en')} house. Its lord: ${place.en}. ${inHouse.length ? `Planets in it: ${names('en')}.` : 'No planet stands in it.'}${bindu ? ` Sarvashtakavarga: ${n} bindus (average ${SAV_AVERAGE}).` : ''}`,
    hi: `${formatHouseOrdinal(house, 'hi')} भाव में ${s('hi')} है। स्वामी: ${place.hi}। ${inHouse.length ? `इस भाव में ग्रह: ${names('hi')}।` : 'इस भाव में कोई ग्रह नहीं है।'}${bindu ? ` सर्वाष्टकवर्ग: ${n} बिंदु (औसत ${SAV_AVERAGE})।` : ''}`,
    or: `${formatHouseOrdinal(house, 'or')} ଭାବରେ ${s('or')} ଅଛି। ସ୍ୱାମୀ: ${place.or}। ${inHouse.length ? `ଏହି ଭାବରେ ଗ୍ରହ: ${names('or')}।` : 'ଏହି ଭାବରେ କୌଣସି ଗ୍ରହ ନାହିଁ।'}${bindu ? ` ସର୍ବାଷ୍ଟକବର୍ଗ: ${n} ବିନ୍ଦୁ (ହାରାହାରି ${SAV_AVERAGE})।` : ''}`,
  };
}

/** What the tradition reads for each area of life, and from where. */
export const AREA_RULE: Record<'nature' | 'career' | 'wealth' | 'marriage' | 'health' | 'education' | 'spirituality' | 'dharma', Tri> = {
  nature: {
    en: 'By tradition the nature is read from the Lagna, its lord and the Moon.',
    hi: 'परंपरा में स्वभाव का विचार लग्न, लग्नेश और चंद्र से होता है।',
    or: 'ପରମ୍ପରାରେ ସ୍ୱଭାବର ବିଚାର ଲଗ୍ନ, ଲଗ୍ନେଶ ଓ ଚନ୍ଦ୍ରଙ୍କଠାରୁ ହୁଏ।',
  },
  career: {
    en: 'By tradition work and livelihood are read from the 10th house, its lord, the Sun and Saturn.',
    hi: 'परंपरा में कर्म और आजीविका का विचार दशम भाव, दशमेश, सूर्य और शनि से होता है।',
    or: 'ପରମ୍ପରାରେ କର୍ମ ଓ ଆଜୀବିକାର ବିଚାର ଦଶମ ଭାବ, ଦଶମେଶ, ସୂର୍ଯ୍ୟ ଓ ଶନିଙ୍କଠାରୁ ହୁଏ।',
  },
  wealth: {
    en: 'By tradition savings are read from the 2nd house, income from the 11th, and both with Jupiter.',
    hi: 'परंपरा में संचित धन का विचार द्वितीय भाव से, आय का एकादश भाव से और दोनों का गुरु के साथ होता है।',
    or: 'ପରମ୍ପରାରେ ସଞ୍ଚିତ ଧନର ବିଚାର ଦ୍ୱିତୀୟ ଭାବରୁ, ଆୟର ଏକାଦଶ ଭାବରୁ ଏବଂ ଉଭୟର ଗୁରୁଙ୍କ ସହିତ ହୁଏ।',
  },
  marriage: {
    en: 'By tradition marriage is read from the 7th house, its lord and Venus. For a marriage, the two charts are matched together.',
    hi: 'परंपरा में विवाह का विचार सप्तम भाव, सप्तमेश और शुक्र से होता है। विवाह के लिए दोनों की कुंडली साथ मिलाई जाती है।',
    or: 'ପରମ୍ପରାରେ ବିବାହର ବିଚାର ସପ୍ତମ ଭାବ, ସପ୍ତମେଶ ଓ ଶୁକ୍ରଙ୍କଠାରୁ ହୁଏ। ବିବାହ ପାଇଁ ଉଭୟଙ୍କ କୁଣ୍ଡଳୀ ଏକାଠି ମିଳାଯାଏ।',
  },
  health: {
    en: 'By tradition the body and vitality are read from the Lagna, its lord and the Sun. This is not a health finding: for any health question see a doctor.',
    hi: 'परंपरा में शरीर व जीवन-शक्ति का विचार लग्न, लग्नेश और सूर्य से होता है। यह स्वास्थ्य की जाँच नहीं है: स्वास्थ्य के हर प्रश्न पर डॉक्टर से मिलें।',
    or: 'ପରମ୍ପରାରେ ଶରୀର ଓ ଜୀବନଶକ୍ତିର ବିଚାର ଲଗ୍ନ, ଲଗ୍ନେଶ ଓ ସୂର୍ଯ୍ୟଙ୍କଠାରୁ ହୁଏ। ଏହା ସ୍ୱାସ୍ଥ୍ୟ ପରୀକ୍ଷା ନୁହେଁ: ସ୍ୱାସ୍ଥ୍ୟର ପ୍ରତ୍ୟେକ ପ୍ରଶ୍ନରେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
  },
  education: {
    en: 'By tradition learning is read from the 4th and 5th houses, with Mercury and Jupiter.',
    hi: 'परंपरा में विद्या का विचार चतुर्थ और पंचम भाव से, बुध और गुरु के साथ होता है।',
    or: 'ପରମ୍ପରାରେ ବିଦ୍ୟାର ବିଚାର ଚତୁର୍ଥ ଓ ପଞ୍ଚମ ଭାବରୁ, ବୁଧ ଓ ଗୁରୁଙ୍କ ସହିତ ହୁଏ।',
  },
  spirituality: {
    en: 'By tradition far journeys, spending and Moksha are read from the 12th house, its lord and Ketu.',
    hi: 'परंपरा में दूर की यात्रा, व्यय और मोक्ष का विचार द्वादश भाव, द्वादशेश और केतु से होता है।',
    or: 'ପରମ୍ପରାରେ ଦୂର ଯାତ୍ରା, ବ୍ୟୟ ଓ ମୋକ୍ଷର ବିଚାର ଦ୍ୱାଦଶ ଭାବ, ଦ୍ୱାଦଶେଶ ଓ କେତୁଙ୍କଠାରୁ ହୁଏ।',
  },
  dharma: {
    en: 'By tradition dharma, the guru and pilgrimage are read from the 9th house, its lord and Jupiter.',
    hi: 'परंपरा में धर्म, गुरु और तीर्थ का विचार नवम भाव, नवमेश और गुरु से होता है।',
    or: 'ପରମ୍ପରାରେ ଧର୍ମ, ଗୁରୁ ଓ ତୀର୍ଥର ବିଚାର ନବମ ଭାବ, ନବମେଶ ଓ ଗୁରୁଙ୍କଠାରୁ ହୁଏ।',
  },
};

const dashaRow = (en: string, hi: string, or: string): Tri => ({ en, hi, or });

/** Said after the matters of a dasha; in a list of dashas only once. */
export const DASHA_JUDGED: Tri = {
  en: 'How it turns out is judged by the house, sign and strength of the planet in your own chart.',
  hi: 'फल का विचार आपकी कुंडली में इस ग्रह के भाव, राशि और बल से होता है।',
  or: 'ଫଳର ବିଚାର ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ଏହି ଗ୍ରହର ଭାବ, ରାଶି ଓ ବଳରୁ ହୁଏ।',
};

/** What the tradition links with the period of each planet: the natural matters (karaka) of the planet. */
export const DASHA_SUBJECTS: Record<PlanetName, Tri> = {
  Surya: dashaRow(
    'By tradition the period of the Sun brings up the matters of the Sun: the self, the father, office and honour. Worship named for it: water to the rising Sun, Aditya Hridaya.',
    'परंपरा में सूर्य की दशा सूर्य के विषयों से जुड़ी है: आत्मबल, पिता, पद और मान। इसकी उपासना: उगते सूर्य को अर्घ्य, आदित्य हृदय स्तोत्र।',
    'ପରମ୍ପରାରେ ସୂର୍ଯ୍ୟଙ୍କ ଦଶା ସୂର୍ଯ୍ୟଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ଆତ୍ମବଳ, ପିତା, ପଦ ଓ ମାନ। ଏହାର ଉପାସନା: ଉଦୟ ସୂର୍ଯ୍ୟଙ୍କୁ ଅର୍ଘ୍ୟ, ଆଦିତ୍ୟ ହୃଦୟ ସ୍ତୋତ୍ର।'
  ),
  Chandra: dashaRow(
    'By tradition the period of the Moon brings up the matters of the Moon: the mind, the mother, water and travel. Worship named for it: Shiva on Mondays.',
    'परंपरा में चंद्र की दशा चंद्र के विषयों से जुड़ी है: मन, माता, जल और यात्रा। इसकी उपासना: सोमवार को शिव पूजा।',
    'ପରମ୍ପରାରେ ଚନ୍ଦ୍ରଙ୍କ ଦଶା ଚନ୍ଦ୍ରଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ମନ, ମାତା, ଜଳ ଓ ଯାତ୍ରା। ଏହାର ଉପାସନା: ସୋମବାର ଶିବ ପୂଜା।'
  ),
  Mangala: dashaRow(
    'By tradition the period of Mars brings up the matters of Mars: courage, brothers and sisters, land, and anger. Worship named for it: Hanuman on Tuesdays.',
    'परंपरा में मंगल की दशा मंगल के विषयों से जुड़ी है: साहस, भाई-बहन, भूमि और क्रोध। इसकी उपासना: मंगलवार को हनुमान चालीसा।',
    'ପରମ୍ପରାରେ ମଙ୍ଗଳଙ୍କ ଦଶା ମଙ୍ଗଳଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ସାହସ, ଭାଇଭଉଣୀ, ଭୂମି ଓ କ୍ରୋଧ। ଏହାର ଉପାସନା: ମଙ୍ଗଳବାର ହନୁମାନ ଚାଳିଶା।'
  ),
  Budha: dashaRow(
    'By tradition the period of Mercury brings up the matters of Mercury: speech, learning, writing and trade. Worship named for it: Vishnu Sahasranama on Wednesdays.',
    'परंपरा में बुध की दशा बुध के विषयों से जुड़ी है: वाणी, विद्या, लेखन और व्यापार। इसकी उपासना: बुधवार को विष्णु सहस्रनाम।',
    'ପରମ୍ପରାରେ ବୁଧଙ୍କ ଦଶା ବୁଧଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ବାଣୀ, ବିଦ୍ୟା, ଲେଖା ଓ ବ୍ୟବସାୟ। ଏହାର ଉପାସନା: ବୁଧବାର ବିଷ୍ଣୁ ସହସ୍ରନାମ।'
  ),
  Guru: dashaRow(
    'By tradition the period of Jupiter brings up the matters of Jupiter: knowledge, dharma, children and teachers. Worship named for it: Vishnu and Brihaspati on Thursdays.',
    'परंपरा में गुरु की दशा गुरु के विषयों से जुड़ी है: ज्ञान, धर्म, संतान और गुरुजन। इसकी उपासना: गुरुवार को विष्णु व बृहस्पति पूजा।',
    'ପରମ୍ପରାରେ ଗୁରୁଙ୍କ ଦଶା ଗୁରୁଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ଜ୍ଞାନ, ଧର୍ମ, ସନ୍ତାନ ଓ ଗୁରୁଜନ। ଏହାର ଉପାସନା: ଗୁରୁବାର ବିଷ୍ଣୁ ଓ ବୃହସ୍ପତି ପୂଜା।'
  ),
  Shukra: dashaRow(
    'By tradition the period of Venus brings up the matters of Venus: marriage, comfort, vehicles, music and art. Worship named for it: Mahalakshmi on Fridays.',
    'परंपरा में शुक्र की दशा शुक्र के विषयों से जुड़ी है: विवाह, सुख, वाहन, संगीत और कला। इसकी उपासना: शुक्रवार को महालक्ष्मी पूजा।',
    'ପରମ୍ପରାରେ ଶୁକ୍ରଙ୍କ ଦଶା ଶୁକ୍ରଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ବିବାହ, ସୁଖ, ଯାନବାହନ, ସଙ୍ଗୀତ ଓ କଳା। ଏହାର ଉପାସନା: ଶୁକ୍ରବାର ମହାଲକ୍ଷ୍ମୀ ପୂଜା।'
  ),
  Shani: dashaRow(
    'By tradition the period of Saturn brings up the matters of Saturn: labour, patience, delay and service. Worship named for it: a sesame-oil lamp on Saturday evening.',
    'परंपरा में शनि की दशा शनि के विषयों से जुड़ी है: परिश्रम, धैर्य, विलंब और सेवा। इसकी उपासना: शनिवार शाम तिल के तेल का दीपक।',
    'ପରମ୍ପରାରେ ଶନିଙ୍କ ଦଶା ଶନିଙ୍କ ବିଷୟ ସହ ଜଡ଼ିତ: ପରିଶ୍ରମ, ଧୈର୍ଯ୍ୟ, ବିଳମ୍ବ ଓ ସେବା। ଏହାର ଉପାସନା: ଶନିବାର ସନ୍ଧ୍ୟାରେ ରାଶି ତେଲର ଦୀପ।'
  ),
  Rahu: dashaRow(
    'By tradition the period of Rahu is linked with foreign lands, new and unusual things, and confusion. Worship named for it: Durga.',
    'परंपरा में राहु की दशा विदेश, नई व अलग बातों और भ्रम से जुड़ी मानी जाती है। इसकी उपासना: माँ दुर्गा।',
    'ପରମ୍ପରାରେ ରାହୁଙ୍କ ଦଶା ବିଦେଶ, ନୂଆ ଓ ଅଲଗା କଥା ଏବଂ ଭ୍ରମ ସହ ଜଡ଼ିତ ବୋଲି ମାନନ୍ତି। ଏହାର ଉପାସନା: ମା’ ଦୁର୍ଗା।'
  ),
  Ketu: dashaRow(
    'By tradition the period of Ketu is linked with detachment, inner search and Moksha. Worship named for it: Ganesha.',
    'परंपरा में केतु की दशा वैराग्य, आत्म-चिंतन और मोक्ष से जुड़ी मानी जाती है। इसकी उपासना: श्री गणेश।',
    'ପରମ୍ପରାରେ କେତୁଙ୍କ ଦଶା ବୈରାଗ୍ୟ, ଆତ୍ମଚିନ୍ତନ ଓ ମୋକ୍ଷ ସହ ଜଡ଼ିତ ବୋଲି ମାନନ୍ତି। ଏହାର ଉପାସନା: ଶ୍ରୀ ଗଣେଶ।'
  ),
};

/** The same with the closing sentence, for a place that speaks of one dasha only. */
export const DASHA_MATTERS = Object.fromEntries(
  Object.entries(DASHA_SUBJECTS).map(([p, t]) => [p, { en: `${t.en} ${DASHA_JUDGED.en}`, hi: `${t.hi} ${DASHA_JUDGED.hi}`, or: `${t.or} ${DASHA_JUDGED.or}` }])
) as Record<PlanetName, Tri>;

/** Said once, before the yogas and the Nadi links. */
export const TRADITION_NOTE: Tri = {
  en: 'The planets below stand like this in your chart. The results beside them are what the tradition says of such a yoga; they are not a promise.',
  hi: 'नीचे के ग्रह-योग आपकी कुंडली में बने हैं। साथ में लिखे फल वे हैं जो परंपरा में ऐसे योग के कहे जाते हैं; ये कोई वादा नहीं हैं।',
  or: 'ତଳର ଗ୍ରହ-ଯୋଗ ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ଅଛି। ସାଙ୍ଗରେ ଲେଖା ଫଳ ହେଉଛି ପରମ୍ପରାରେ ଏପରି ଯୋଗ ବିଷୟରେ କୁହାଯାଉଥିବା କଥା; ଏହା କୌଣସି ପ୍ରତିଶ୍ରୁତି ନୁହେଁ।',
};

/** What each house stands for. The common list of the tradition, in few words. */
export const HOUSE_MATTERS: Tri[] = [
  { en: 'body, nature and vigour', hi: 'शरीर, स्वभाव और ओज', or: 'ଶରୀର, ସ୍ୱଭାବ ଓ ତେଜ' },
  { en: 'savings, family and speech', hi: 'संचित धन, कुटुंब और वाणी', or: 'ସଞ୍ଚିତ ଧନ, କୁଟୁମ୍ବ ଓ ବାଣୀ' },
  { en: 'courage, effort and younger brothers and sisters', hi: 'साहस, परिश्रम और छोटे भाई-बहन', or: 'ସାହସ, ପରିଶ୍ରମ ଓ ସାନ ଭାଇଭଉଣୀ' },
  { en: 'mother, home, land and vehicles', hi: 'माता, घर, भूमि और वाहन', or: 'ମାତା, ଘର, ଭୂମି ଓ ଯାନବାହନ' },
  { en: 'children, learning and mantra', hi: 'संतान, विद्या और मंत्र', or: 'ସନ୍ତାନ, ବିଦ୍ୟା ଓ ମନ୍ତ୍ର' },
  { en: 'rivals, debt, illness and service', hi: 'शत्रु, ऋण, रोग और सेवा', or: 'ଶତ୍ରୁ, ଋଣ, ରୋଗ ଓ ସେବା' },
  { en: 'marriage and partnership', hi: 'विवाह और साझेदारी', or: 'ବିବାହ ଓ ସହଭାଗିତା' },
  { en: 'hidden matters, research and sudden change', hi: 'गुप्त विषय, शोध और अचानक बदलाव', or: 'ଗୁପ୍ତ ବିଷୟ, ଗବେଷଣା ଓ ହଠାତ୍ ପରିବର୍ତ୍ତନ' },
  { en: 'dharma, father, guru and pilgrimage', hi: 'धर्म, पिता, गुरु और तीर्थ', or: 'ଧର୍ମ, ପିତା, ଗୁରୁ ଓ ତୀର୍ଥ' },
  { en: 'work, office and honour', hi: 'कर्म, पद और मान', or: 'କର୍ମ, ପଦ ଓ ମାନ' },
  { en: 'income, gains and friends', hi: 'आय, लाभ और मित्र', or: 'ଆୟ, ଲାଭ ଓ ବନ୍ଧୁ' },
  { en: 'spending, far journeys and Moksha', hi: 'व्यय, दूर की यात्रा और मोक्ष', or: 'ବ୍ୟୟ, ଦୂର ଯାତ୍ରା ଓ ମୋକ୍ଷ' },
];

/** The nine Taras counted from the birth star, and what the tradition does on them. */
export const TARA_WORDS: { type: string; name: Tri; good: boolean; use: Tri }[] = [
  {
    type: 'Janma', good: false,
    name: { en: 'Janma Tara', hi: 'जन्म तारा', or: 'ଜନ୍ମ ତାରା' },
    use: { en: 'By tradition mixed: new work and travel are put off.', hi: 'परंपरा में मिला-जुला: नया काम और यात्रा टालते हैं।', or: 'ପରମ୍ପରାରେ ମିଶା: ନୂଆ କାମ ଓ ଯାତ୍ରା ଟାଳନ୍ତି।' },
  },
  {
    type: 'Sampat', good: true,
    name: { en: 'Sampat Tara', hi: 'संपत तारा', or: 'ସମ୍ପତ୍ ତାରା' },
    use: { en: 'By tradition good, above all for money matters.', hi: 'परंपरा में शुभ, विशेषकर धन के कामों के लिए।', or: 'ପରମ୍ପରାରେ ଶୁଭ, ବିଶେଷ କରି ଧନ ସମ୍ବନ୍ଧୀୟ କାମ ପାଇଁ।' },
  },
  {
    type: 'Vipat', good: false,
    name: { en: 'Vipat Tara', hi: 'विपत तारा', or: 'ବିପତ୍ ତାରା' },
    use: { en: 'By tradition not good: new work is not begun.', hi: 'परंपरा में शुभ नहीं: नया काम शुरू नहीं करते।', or: 'ପରମ୍ପରାରେ ଶୁଭ ନୁହେଁ: ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତି ନାହିଁ।' },
  },
  {
    type: 'Kshema', good: true,
    name: { en: 'Kshema Tara', hi: 'क्षेम तारा', or: 'କ୍ଷେମ ତାରା' },
    use: { en: 'By tradition good, for well-being and home.', hi: 'परंपरा में शुभ, कुशल-क्षेम और घर के कामों के लिए।', or: 'ପରମ୍ପରାରେ ଶୁଭ, କୁଶଳ ଓ ଘର କାମ ପାଇଁ।' },
  },
  {
    type: 'Pratyari', good: false,
    name: { en: 'Pratyari Tara', hi: 'प्रत्यरि तारा', or: 'ପ୍ରତ୍ୟରି ତାରା' },
    use: { en: 'By tradition not good: disputes and new agreements are avoided.', hi: 'परंपरा में शुभ नहीं: विवाद और नए समझौते टालते हैं।', or: 'ପରମ୍ପରାରେ ଶୁଭ ନୁହେଁ: ବିବାଦ ଓ ନୂଆ ଚୁକ୍ତି ଟାଳନ୍ତି।' },
  },
  {
    type: 'Sadhaka', good: true,
    name: { en: 'Sadhaka Tara', hi: 'साधक तारा', or: 'ସାଧକ ତାରା' },
    use: { en: 'By tradition good for beginning work.', hi: 'परंपरा में काम शुरू करने के लिए शुभ।', or: 'ପରମ୍ପରାରେ କାମ ଆରମ୍ଭ ପାଇଁ ଶୁଭ।' },
  },
  {
    type: 'Vadha', good: false,
    name: { en: 'Vadha Tara', hi: 'वध तारा', or: 'ବଧ ତାରା' },
    use: { en: 'By tradition the least good: auspicious work is not done.', hi: 'परंपरा में सबसे कम शुभ: मांगलिक काम नहीं करते।', or: 'ପରମ୍ପରାରେ ସବୁଠାରୁ କମ୍ ଶୁଭ: ମାଙ୍ଗଳିକ କାମ କରନ୍ତି ନାହିଁ।' },
  },
  {
    type: 'Mitra', good: true,
    name: { en: 'Mitra Tara', hi: 'मित्र तारा', or: 'ମିତ୍ର ତାରା' },
    use: { en: 'By tradition good for meeting people and working together.', hi: 'परंपरा में मेल-मिलाप और साझे काम के लिए शुभ।', or: 'ପରମ୍ପରାରେ ମିଳାମିଶା ଓ ମିଳିତ କାମ ପାଇଁ ଶୁଭ।' },
  },
  {
    type: 'Ati-Mitra', good: true,
    name: { en: 'Parama Mitra Tara', hi: 'परम मित्र तारा', or: 'ପରମ ମିତ୍ର ତାରା' },
    use: { en: 'By tradition good for every auspicious work.', hi: 'परंपरा में हर मांगलिक काम के लिए शुभ।', or: 'ପରମ୍ପରାରେ ପ୍ରତ୍ୟେକ ମାଙ୍ଗଳିକ କାମ ପାଇଁ ଶୁଭ।' },
  },
];

/**
 * Colour, number and direction of the lord of each weekday (Sunday first). Colour and direction: Brihat Jataka
 * 2.5 (white of Venus: Brihat Samhita 104.47). The number is from today's number lore, no old book was found.
 */
export const WEEKDAY_LORD_SIGNS: { color: Tri & { hex: string }; number: number; direction: Tri }[] = [
  { color: { en: 'Copper red', hi: 'ताँबई लाल', or: 'ତମ୍ବା ଲାଲ', hex: '#c2662d' }, number: 1, direction: { en: 'East', hi: 'पूर्व', or: 'ପୂର୍ବ' } },
  { color: { en: 'White', hi: 'सफेद', or: 'ଧଳା', hex: '#e2e8f0' }, number: 2, direction: { en: 'North-West', hi: 'उत्तर-पश्चिम (वायव्य)', or: 'ଉତ୍ତର-ପଶ୍ଚିମ (ବାୟବ୍ୟ)' } },
  { color: { en: 'Red', hi: 'लाल', or: 'ଲାଲ', hex: '#dc2626' }, number: 9, direction: { en: 'South', hi: 'दक्षिण', or: 'ଦକ୍ଷିଣ' } },
  { color: { en: 'Green', hi: 'हरा', or: 'ସବୁଜ', hex: '#10b981' }, number: 5, direction: { en: 'North', hi: 'उत्तर', or: 'ଉତ୍ତର' } },
  { color: { en: 'Yellow', hi: 'पीला', or: 'ହଳଦିଆ', hex: '#f59e0b' }, number: 3, direction: { en: 'North-East', hi: 'उत्तर-पूर्व (ईशान)', or: 'ଉତ୍ତର-ପୂର୍ବ (ଐଶାନ୍ୟ)' } },
  { color: { en: 'White / Silver', hi: 'सफेद / चाँदी', or: 'ଧଳା / ରୂପା', hex: '#cbd5e1' }, number: 6, direction: { en: 'South-East', hi: 'दक्षिण-पूर्व (आग्नेय)', or: 'ଦକ୍ଷିଣ-ପୂର୍ବ (ଆଗ୍ନେୟ)' } },
  { color: { en: 'Black', hi: 'काला', or: 'କଳା', hex: '#1f2937' }, number: 8, direction: { en: 'West', hi: 'पश्चिम', or: 'ପଶ୍ଚିମ' } },
];

/** Where the Moon stands counted from the birth Moon, and what the tradition does then. */
export function moonHouseWords(house: number): Tri {
  const good = [1, 3, 6, 7, 10, 11].includes(house);
  const o = (l: 'en' | 'hi' | 'or') => formatHouseOrdinal(house, l);
  if (house === 8)
    return {
      en: 'The Moon is in the 8th sign from your birth Moon (Ashtama Chandra). By tradition new work, long journeys and big decisions are put off.',
      hi: 'चंद्र आपकी जन्म राशि से अष्टम (8) राशि में हैं (अष्टम चंद्र)। परंपरा में नया काम, लंबी यात्रा और बड़े फैसले टालते हैं।',
      or: 'ଚନ୍ଦ୍ର ଆପଣଙ୍କ ଜନ୍ମ ରାଶିରୁ ଅଷ୍ଟମ (8) ରାଶିରେ ଅଛନ୍ତି (ଅଷ୍ଟମ ଚନ୍ଦ୍ର)। ପରମ୍ପରାରେ ନୂଆ କାମ, ଲମ୍ବା ଯାତ୍ରା ଓ ବଡ଼ ନିଷ୍ପତ୍ତି ଟାଳନ୍ତି।',
    };
  return good
    ? {
        en: `The Moon is in the ${o('en')} sign from your birth Moon: by tradition a good place.`,
        hi: `चंद्र आपकी जन्म राशि से ${o('hi')} राशि में हैं: परंपरा में यह शुभ स्थान है।`,
        or: `ଚନ୍ଦ୍ର ଆପଣଙ୍କ ଜନ୍ମ ରାଶିରୁ ${o('or')} ରାଶିରେ ଅଛନ୍ତି: ପରମ୍ପରାରେ ଏହା ଶୁଭ ସ୍ଥାନ।`,
      }
    : {
        en: `The Moon is in the ${o('en')} sign from your birth Moon: by tradition not counted among the good places.`,
        hi: `चंद्र आपकी जन्म राशि से ${o('hi')} राशि में हैं: परंपरा में इसे शुभ स्थानों में नहीं गिनते।`,
        or: `ଚନ୍ଦ୍ର ଆପଣଙ୍କ ଜନ୍ମ ରାଶିରୁ ${o('or')} ରାଶିରେ ଅଛନ୍ତି: ପରମ୍ପରାରେ ଏହାକୁ ଶୁଭ ସ୍ଥାନରେ ଗଣନ୍ତି ନାହିଁ।`,
      };
}

/**
 * A day is only counted, never scored: how many of the three things tradition looks at are good
 * at sunrise (Tara, place of the Moon, Tithi). Ashtama Chandra stands apart.
 */
export const DAY_CLASS: Record<'Excellent' | 'Good' | 'Average' | 'Caution' | 'Avoid', Tri> = {
  Excellent: { en: 'All three good', hi: 'तीनों शुभ', or: 'ତିନୋଟି ଶୁଭ' },
  Good: { en: 'Two good', hi: 'दो शुभ', or: 'ଦୁଇଟି ଶୁଭ' },
  Average: { en: 'One good', hi: 'एक शुभ', or: 'ଗୋଟିଏ ଶୁଭ' },
  Caution: { en: 'None good', hi: 'कोई शुभ नहीं', or: 'କେହି ଶୁଭ ନୁହେଁ' },
  Avoid: { en: 'Ashtama Moon', hi: 'अष्टम चंद्र', or: 'ଅଷ୍ଟମ ଚନ୍ଦ୍ର' },
};

/** What is counted for a day. Said wherever the count is shown. */
export const DAY_COUNT_NOTE: Tri = {
  en: 'Three things are counted at sunrise: a good Tara, the Moon in the 1st, 3rd, 6th, 7th, 10th or 11th sign from your birth Moon, and a Tithi that is neither Rikta nor Amavasya. The Moon in the 8th sign (Ashtama Chandra) is named apart. This is the rule of the tradition for beginning new work, not a forecast.',
  hi: 'सूर्योदय के समय तीन बातें गिनी जाती हैं: तारा शुभ हो, चंद्र जन्म राशि से 1, 3, 6, 7, 10 या 11वीं राशि में हो, और तिथि रिक्ता या अमावस्या न हो। आठवीं राशि का चंद्र (अष्टम चंद्र) अलग लिखा है। यह नया काम शुरू करने की परंपरा का नियम है, भविष्यवाणी नहीं।',
  or: 'ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ତିନୋଟି କଥା ଗଣାଯାଏ: ତାରା ଶୁଭ, ଚନ୍ଦ୍ର ଜନ୍ମ ରାଶିରୁ 1, 3, 6, 7, 10 ବା 11 ନମ୍ବର ରାଶିରେ, ଏବଂ ତିଥି ରିକ୍ତା ବା ଅମାବାସ୍ୟା ନୁହେଁ। ଅଷ୍ଟମ ରାଶିର ଚନ୍ଦ୍ର (ଅଷ୍ଟମ ଚନ୍ଦ୍ର) ଅଲଗା ଲେଖାଯାଇଛି। ଏହା ନୂଆ କାମ ଆରମ୍ଭ କରିବାର ପରମ୍ପରାର ନିୟମ, ଭବିଷ୍ୟବାଣୀ ନୁହେଁ।',
};

/** How the effect of a planet in transit is named. Said under the table. */
export const GOCHARA_RULE: Tri = {
  en: 'Good = a good place from the birth Moon (Phaladeepika) and 28 or more bindus in the Sarvashtakavarga; Middling = only one of the two; Caution = neither, and also Sade Sati, Dhaiya and Ashtama Chandra.',
  hi: 'शुभ = जन्म चंद्र से शुभ स्थान (फलदीपिका) और सर्वाष्टकवर्ग में 28 या अधिक बिंदु; मध्यम = दोनों में से एक; सतर्क = दोनों नहीं, और साढ़ेसाती, ढैया व अष्टम चंद्र।',
  or: 'ଶୁଭ = ଜନ୍ମ ଚନ୍ଦ୍ରରୁ ଶୁଭ ସ୍ଥାନ (ଫଳଦୀପିକା) ଏବଂ ସର୍ବାଷ୍ଟକବର୍ଗରେ 28 ବା ଅଧିକ ବିନ୍ଦୁ; ମଧ୍ୟମ = ଦୁଇଟିରୁ ଗୋଟିଏ; ସତର୍କ = ଦୁଇଟି ନାହିଁ, ଏବଂ ସାଢ଼େସାତୀ, ଢାୟା ଓ ଅଷ୍ଟମ ଚନ୍ଦ୍ର।',
};
