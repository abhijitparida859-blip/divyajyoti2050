import { PlanetName, PlanetPosition, VedicYoga, KalaSarpaInfo, ManglikInfo, SadeSatiInfo, ZodiacSign } from '../../types/jataka';
import { normalizeDegrees, calculatePlanetaryPositions } from '../astronomy/ephemeris';
import { SIGN_LORDS_BY_INDEX, formatHouseOrdinal, getLocalizedSign } from './jataka_localization';

const SIGNS: ZodiacSign[] = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrischika','Dhanu','Makara','Kumbha','Meena'];

const VIPAREETA_NAMES: Record<string, { hi: string; or: string }> = {
  Harsha: { hi: 'हर्ष', or: 'ହର୍ଷ' },
  Sarala: { hi: 'सरल', or: 'ସରଳ' },
  Vimala: { hi: 'विमल', or: 'ବିମଳ' },
};

const isStrongMahapurushaDignity = (dignity: PlanetPosition['dignity']) =>
  dignity === 'Exalted' || dignity === 'Moolatrikona' || dignity === 'Own';

export function calculateAdvancedYogasAndDoshas(
  planets: Record<PlanetName, PlanetPosition>,
  ascSignIndex: number,
  moonSignIndex: number
): {
  yogas: VedicYoga[];
  kalaSarpa: KalaSarpaInfo;
  manglik: ManglikInfo;
  sadeSati: SadeSatiInfo;
} {
  const yogas: VedicYoga[] = [];

  const sunH = planets.Surya.house;
  const moonH = planets.Chandra.house;
  const marsH = planets.Mangala.house;
  const mercH = planets.Budha.house;
  const jupH = planets.Guru.house;
  const venH = planets.Shukra.house;
  const satH = planets.Shani.house;
  const rahuH = planets.Rahu.house;
  const ketuH = planets.Ketu.house;

  // 1. Pancha Mahapurusha Yogas (BPHS Ch. 75: Exalted, Moolatrikona, or Own in Kendra)
  const kendras = [1, 4, 7, 10];
  if (kendras.includes(marsH) && isStrongMahapurushaDignity(planets.Mangala.dignity)) {
    yogas.push({
      id: 'ruchaka',
      name: { en: 'Ruchaka Mahapurusha Yoga', hi: 'रुचक महापुरुष योग', or: 'ରୁଚକ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "Mars stands in a Kendra house in its own, Moolatrikona or exalted sign.", hi: "मंगल केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।", or: "ମଙ୍ଗଳ କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: ['Mangala'],
      effect: { en: "By tradition linked with courage, leadership and land.", hi: "परंपरा में इसे साहस, नेतृत्व और भूमि से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ସାହସ, ନେତୃତ୍ୱ ଓ ଭୂମି ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  if (kendras.includes(mercH) && isStrongMahapurushaDignity(planets.Budha.dignity)) {
    yogas.push({
      id: 'bhadra',
      name: { en: 'Bhadra Mahapurusha Yoga', hi: 'भद्र महापुरुष योग', or: 'ଭଦ୍ର ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "Mercury stands in a Kendra house in its own, Moolatrikona or exalted sign.", hi: "बुध केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।", or: "ବୁଧ କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: ['Budha'],
      effect: { en: "By tradition linked with intellect, speech and trade.", hi: "परंपरा में इसे बुद्धि, वाणी और व्यापार से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ବୁଦ୍ଧି, ବାଣୀ ଓ ବ୍ୟବସାୟ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  if (kendras.includes(jupH) && isStrongMahapurushaDignity(planets.Guru.dignity)) {
    yogas.push({
      id: 'hamsa',
      name: { en: 'Hamsa Mahapurusha Yoga', hi: 'हंस महापुरुष योग', or: 'ହଂସ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "Jupiter stands in a Kendra house in its own, Moolatrikona or exalted sign.", hi: "गुरु केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।", or: "ଗୁରୁ କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: ['Guru'],
      effect: { en: "By tradition linked with learning and dharma.", hi: "परंपरा में इसे विद्या और धर्म से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ବିଦ୍ୟା ଓ ଧର୍ମ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  if (kendras.includes(venH) && isStrongMahapurushaDignity(planets.Shukra.dignity)) {
    yogas.push({
      id: 'malavya',
      name: { en: 'Malavya Mahapurusha Yoga', hi: 'मालव्य महापुरुष योग', or: 'ମାଲବ୍ୟ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "Venus stands in a Kendra house in its own, Moolatrikona or exalted sign.", hi: "शुक्र केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।", or: "ଶୁକ୍ର କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: ['Shukra'],
      effect: { en: "By tradition linked with comfort, art and married life.", hi: "परंपरा में इसे सुख, कला और दांपत्य से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ସୁଖ, କଳା ଓ ଦାମ୍ପତ୍ୟ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  if (kendras.includes(satH) && isStrongMahapurushaDignity(planets.Shani.dignity)) {
    yogas.push({
      id: 'shasha',
      name: { en: 'Shasha Mahapurusha Yoga', hi: 'शश महापुरुष योग', or: 'ଶଶ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "Saturn stands in a Kendra house in its own, Moolatrikona or exalted sign.", hi: "शनि केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।", or: "ଶନି କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: ['Shani'],
      effect: { en: "By tradition linked with firmness, labour and office.", hi: "परंपरा में इसे दृढ़ता, परिश्रम और पद से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ଦୃଢ଼ତା, ପରିଶ୍ରମ ଓ ପଦ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 2. Gajakesari Yoga
  const jupFromMoon = ((jupH - moonH + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(jupFromMoon)) {
    yogas.push({
      id: 'gaja_kesari',
      name: { en: "Gaja Kesari Yoga", hi: "गजकेसरी योग", or: "ଗଜକେଶରୀ ଯୋଗ" },
      type: 'Rajayoga',
      description: { en: `Jupiter is in the ${formatHouseOrdinal(jupFromMoon, 'en')} place from the Moon: a Kendra.`, hi: `गुरु चंद्र से ${formatHouseOrdinal(jupFromMoon, 'hi')} स्थान में हैं: यह केंद्र है।`, or: `ଗୁରୁ ଚନ୍ଦ୍ରଙ୍କଠାରୁ ${formatHouseOrdinal(jupFromMoon, 'or')} ସ୍ଥାନରେ ଅଛନ୍ତି: ଏହା କେନ୍ଦ୍ର।` },
      planetsInvolved: ['Guru', 'Chandra'],
      effect: { en: "By tradition linked with good name, good sense and respect.", hi: "परंपरा में इसे यश, सद्बुद्धि और मान से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ଯଶ, ସଦବୁଦ୍ଧି ଓ ସମ୍ମାନ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 3. Budhaditya Yoga (Distinguishes full Rajayoga vs Combust/Dusthana Mild Yoga per BPHS)
  if (sunH === mercH) {
    const isMercCombust = planets.Budha.isCombust;
    const inDusthana = [6, 8, 12].includes(sunH);
    const isFullBudhaditya = !isMercCombust && !inDusthana;
    yogas.push({
      id: 'budhaditya',
      name: isFullBudhaditya
        ? { en: 'Budhaditya Rajayoga', hi: 'बुधादित्य राजयोग', or: 'ବୁଧାଦିତ୍ୟ ରାଜଯୋଗ' }
        : { en: 'Budhaditya Yoga (Mild / Nipuna)', hi: 'बुधादित्य निपुण योग (सौम्य)', or: 'ବୁଧାଦିତ୍ୟ ନିପୁଣ ଯୋଗ (ସୌମ୍ୟ)' },
      type: isFullBudhaditya ? 'Rajayoga' : 'Auspicious',
      description: { en: `The Sun and Mercury stand together in the ${formatHouseOrdinal(sunH, 'en')} house${isFullBudhaditya ? ', and Mercury is not combust.' : isMercCombust ? '; Mercury is combust, so the yoga is counted as mild.' : '; this is a Trik house, so the yoga is counted as mild.'}`, hi: `सूर्य और बुध ${formatHouseOrdinal(sunH, 'hi')} भाव में साथ हैं${isFullBudhaditya ? ' और बुध अस्त नहीं है।' : isMercCombust ? '; बुध अस्त है, इसलिए योग सौम्य माना जाता है।' : '; यह त्रिक भाव है, इसलिए योग सौम्य माना जाता है।'}`, or: `ସୂର୍ଯ୍ୟ ଓ ବୁଧ ${formatHouseOrdinal(sunH, 'or')} ଭାବରେ ସାଙ୍ଗରେ ଅଛନ୍ତି${isFullBudhaditya ? ' ଏବଂ ବୁଧ ଅସ୍ତ ନୁହନ୍ତି।' : isMercCombust ? '; ବୁଧ ଅସ୍ତ ଅଛନ୍ତି, ତେଣୁ ଯୋଗ ସୌମ୍ୟ ବୋଲି ଧରାଯାଏ।' : '; ଏହା ତ୍ରିକ ଭାବ, ତେଣୁ ଯୋଗ ସୌମ୍ୟ ବୋଲି ଧରାଯାଏ।'}` },
      planetsInvolved: ['Surya', 'Budha'],
      effect: { en: "By tradition linked with intelligence and skill in work.", hi: "परंपरा में इसे बुद्धि और कार्य-कुशलता से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ବୁଦ୍ଧି ଓ କାର୍ଯ୍ୟ-କୁଶଳତା ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 4. Chandra-Mangala Yoga
  if (moonH === marsH) {
    yogas.push({
      id: 'chandra_mangala',
      name: { en: "Chandra-Mangala Yoga", hi: "चंद्र-मंगल योग", or: "ଚନ୍ଦ୍ର-ମଙ୍ଗଳ ଯୋଗ" },
      type: 'Auspicious',
      description: { en: `The Moon and Mars stand together in the ${formatHouseOrdinal(moonH, 'en')} house.`, hi: `चंद्र और मंगल ${formatHouseOrdinal(moonH, 'hi')} भाव में साथ हैं।`, or: `ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳ ${formatHouseOrdinal(moonH, 'or')} ଭାବରେ ସାଙ୍ଗରେ ଅଛନ୍ତି।` },
      planetsInvolved: ['Chandra', 'Mangala'],
      effect: { en: "By tradition linked with enterprise and earning.", hi: "परंपरा में इसे उद्यम और धन कमाने से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ଉଦ୍ୟମ ଓ ଧନ ଅର୍ଜନ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 5. Vipareeta Rajayoga (Harsha: 6L in 6/8/12, Sarala: 8L in 6/8/12, Vimala: 12L in 6/8/12)
  const dusthanas = [6, 8, 12];
  const sixthLord = SIGN_LORDS_BY_INDEX[(ascSignIndex + 5) % 12];
  const eighthLord = SIGN_LORDS_BY_INDEX[(ascSignIndex + 7) % 12];
  const twelfthLord = SIGN_LORDS_BY_INDEX[(ascSignIndex + 11) % 12];
  const vipareetaPlanets: PlanetName[] = [];
  const vipareetaNames: string[] = [];
  if (dusthanas.includes(planets[sixthLord].house)) {
    vipareetaPlanets.push(sixthLord);
    vipareetaNames.push('Harsha');
  }
  if (dusthanas.includes(planets[eighthLord].house)) {
    vipareetaPlanets.push(eighthLord);
    vipareetaNames.push('Sarala');
  }
  if (dusthanas.includes(planets[twelfthLord].house)) {
    vipareetaPlanets.push(twelfthLord);
    vipareetaNames.push('Vimala');
  }
  const uniqueVipareetaPlanets = Array.from(new Set(vipareetaPlanets));
  if (uniqueVipareetaPlanets.length > 0) {
    const subtypeLabel = vipareetaNames.join(' / ');
    yogas.push({
      id: 'vipareeta_rajayoga',
      name: { en: `Vipareeta Rajayoga (${subtypeLabel})`, hi: `विपरीत राजयोग (${vipareetaNames.map((n) => VIPAREETA_NAMES[n].hi).join(' / ')})`, or: `ବିପରୀତ ରାଜଯୋଗ (${vipareetaNames.map((n) => VIPAREETA_NAMES[n].or).join(' / ')})` },
      type: 'Rajayoga',
      description: { en: "A lord of the 6th, 8th or 12th house stands in one of these same houses.", hi: "षष्ठ, अष्टम या द्वादश भाव का स्वामी इन्हीं तीन भावों में से एक में है।", or: "ଷଷ୍ଠ, ଅଷ୍ଟମ ବା ଦ୍ୱାଦଶ ଭାବର ସ୍ୱାମୀ ଏହି ତିନି ଭାବରୁ ଗୋଟିଏରେ ଅଛନ୍ତି।" },
      planetsInvolved: uniqueVipareetaPlanets,
      effect: { en: "By tradition linked with rising again after difficulty.", hi: "परंपरा में इसे कठिनाई के बाद उठने से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ କଷ୍ଟ ପରେ ଉଠିବା ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 6. Amala Yoga (Benefic in 10th from Lagna or Moon)
  const amalaJupFromMoon = ((jupH - moonH + 12) % 12) + 1;
  const amalaVenFromMoon = ((venH - moonH + 12) % 12) + 1;
  const amalaMercFromMoon = ((mercH - moonH + 12) % 12) + 1;
  const amalaPlanets: PlanetName[] = [];
  if (jupH === 10 || amalaJupFromMoon === 10) amalaPlanets.push('Guru');
  if (venH === 10 || amalaVenFromMoon === 10) amalaPlanets.push('Shukra');
  if (mercH === 10 || amalaMercFromMoon === 10) amalaPlanets.push('Budha');
  if (amalaPlanets.length > 0) {
    yogas.push({
      id: 'amala_yoga',
      name: { en: 'Amala Yoga', hi: 'अमला योग', or: 'ଅମଳା ଯୋଗ' },
      type: 'Auspicious',
      description: { en: "Mercury, Jupiter or Venus is in the 10th place from the Lagna or from the Moon.", hi: "लग्न या चंद्र से दशम स्थान में बुध, गुरु या शुक्र हैं।", or: "ଲଗ୍ନ ବା ଚନ୍ଦ୍ରଠାରୁ ଦଶମ ସ୍ଥାନରେ ବୁଧ, ଗୁରୁ ବା ଶୁକ୍ର ଅଛନ୍ତି।" },
      planetsInvolved: amalaPlanets,
      effect: { en: "By tradition linked with a clean name and kindness.", hi: "परंपरा में इसे निर्मल यश और परोपकार से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ନିର୍ମଳ ଯଶ ଓ ପରୋପକାର ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 7. Dharma-Karmadhipati Rajayoga (9th Lord & 10th Lord conjunction or mutual exchange)
  const ninthLord = SIGN_LORDS_BY_INDEX[(ascSignIndex + 8) % 12];
  const tenthLord = SIGN_LORDS_BY_INDEX[(ascSignIndex + 9) % 12];
  const h9Pos = planets[ninthLord];
  const h10Pos = planets[tenthLord];
  const isDharmaKarma =
    ninthLord !== tenthLord &&
    (h9Pos.house === h10Pos.house ||
      (h9Pos.signIndex === (ascSignIndex + 9) % 12 && h10Pos.signIndex === (ascSignIndex + 8) % 12));
  if (isDharmaKarma) {
    yogas.push({
      id: 'dharma_karmadhipati',
      name: { en: 'Dharma-Karmadhipati Rajayoga', hi: 'धर्म-कर्माधिपति राजयोग', or: 'ଧର୍ମ-କର୍ମାଧିପତି ରାଜଯୋଗ' },
      type: 'Rajayoga',
      description: { en: "The lords of the 9th and the 10th house stand together or in each other's sign.", hi: "नवमेश और दशमेश साथ हैं या एक-दूसरे की राशि में हैं।", or: "ନବମେଶ ଓ ଦଶମେଶ ସାଙ୍ଗରେ ଅଛନ୍ତି ବା ପରସ୍ପରର ରାଶିରେ ଅଛନ୍ତି।" },
      planetsInvolved: [ninthLord, tenthLord],
      effect: { en: "By tradition linked with work, office and dharma going together.", hi: "परंपरा में इसे कर्म, पद और धर्म के मेल से जोड़ा जाता है।", or: "ପରମ୍ପରାରେ ଏହାକୁ କର୍ମ, ପଦ ଓ ଧର୍ମର ମେଳ ସହ ଯୋଡ଼ାଯାଏ।" }
    });
  }

  // 8. Classical Kemadruma Yoga & Kemadruma Bhanga (2nd & 12th from Moon check)
  const nonSunNodes: PlanetName[] = ['Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
  const hasSunaphaAnapha = nonSunNodes.some(p => {
    const d = ((planets[p].signIndex - moonSignIndex + 12) % 12);
    return d === 1 || d === 11;
  });
  if (!hasSunaphaAnapha) {
    const hasKendraSupport = nonSunNodes.some(p => {
      const fromLagna = [1, 4, 7, 10].includes(planets[p].house);
      const fromMoon = [0, 3, 6, 9].includes((planets[p].signIndex - moonSignIndex + 12) % 12);
      return fromLagna || fromMoon;
    });
    if (hasKendraSupport) {
      yogas.push({
        id: 'kemadruma_bhanga',
        name: { en: "Kemadruma Bhanga Yoga", hi: "केमद्रुम भंग योग", or: "କେମଦ୍ରୁମ ଭଙ୍ଗ ଯୋଗ" },
      type: 'Auspicious',
        description: { en: "No planet (Sun, Rahu and Ketu are not counted) is in the 2nd or 12th from the Moon, but a planet stands in a Kendra from the Lagna or the Moon.", hi: "चंद्र से दूसरे और बारहवें स्थान में कोई ग्रह नहीं (सूर्य, राहु, केतु नहीं गिनते), पर लग्न या चंद्र से केंद्र में ग्रह है।", or: "ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱିତୀୟ ଓ ଦ୍ୱାଦଶ ସ୍ଥାନରେ କୌଣସି ଗ୍ରହ ନାହିଁ (ସୂର୍ଯ୍ୟ, ରାହୁ, କେତୁ ଗଣାଯାଆନ୍ତି ନାହିଁ), କିନ୍ତୁ ଲଗ୍ନ ବା ଚନ୍ଦ୍ରଠାରୁ କେନ୍ଦ୍ରରେ ଗ୍ରହ ଅଛି।" },
      planetsInvolved: ['Chandra'],
      effect: { en: "By tradition this cancels Kemadruma.", hi: "परंपरा में इससे केमद्रुम भंग माना जाता है।", or: "ପରମ୍ପରାରେ ଏଥିରେ କେମଦ୍ରୁମ ଭଙ୍ଗ ମାନାଯାଏ।" }
      });
    } else {
      yogas.push({
        id: 'kemadruma_dosha',
        name: { en: "Kemadruma Yoga", hi: "केमद्रुम योग", or: "କେମଦ୍ରୁମ ଯୋଗ" },
      type: 'Inauspicious',
        description: { en: "No planet (Sun, Rahu and Ketu are not counted) is in the 2nd or 12th from the Moon, or in a Kendra.", hi: "चंद्र से दूसरे और बारहवें स्थान में और केंद्र में कोई ग्रह नहीं है (सूर्य, राहु, केतु नहीं गिनते)।", or: "ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱିତୀୟ ଓ ଦ୍ୱାଦଶ ସ୍ଥାନରେ ଏବଂ କେନ୍ଦ୍ରରେ କୌଣସି ଗ୍ରହ ନାହିଁ (ସୂର୍ଯ୍ୟ, ରାହୁ, କେତୁ ଗଣାଯାଆନ୍ତି ନାହିଁ)।" },
      planetsInvolved: ['Chandra'],
      effect: { en: "By tradition linked with loneliness of the mind; the worship named for it is Shiva on Mondays.", hi: "परंपरा में इसे मन के अकेलेपन से जोड़ा जाता है; इसके लिए सोमवार की शिव पूजा कही गई है।", or: "ପରମ୍ପରାରେ ଏହାକୁ ମନର ଏକାକୀପଣ ସହ ଯୋଡ଼ାଯାଏ; ଏଥିପାଇଁ ସୋମବାର ଶିବ ପୂଜା କୁହାଯାଇଛି।" }
      });
    }
  }

  // 9. Grahan Yoga (Solar / Lunar Nodal Eclipse Conjunction within 15 deg)
  const sunNodeDist = Math.min(
    Math.min(normalizeDegrees(planets.Surya.longitude - planets.Rahu.longitude), normalizeDegrees(planets.Rahu.longitude - planets.Surya.longitude)),
    Math.min(normalizeDegrees(planets.Surya.longitude - planets.Ketu.longitude), normalizeDegrees(planets.Ketu.longitude - planets.Surya.longitude))
  );
  const moonNodeDist = Math.min(
    Math.min(normalizeDegrees(planets.Chandra.longitude - planets.Rahu.longitude), normalizeDegrees(planets.Rahu.longitude - planets.Chandra.longitude)),
    Math.min(normalizeDegrees(planets.Chandra.longitude - planets.Ketu.longitude), normalizeDegrees(planets.Ketu.longitude - planets.Chandra.longitude))
  );
  if (sunNodeDist <= 14 || moonNodeDist <= 14) {
    const involved: PlanetName[] = [];
    if (sunNodeDist <= 14) involved.push('Surya', sunH === rahuH ? 'Rahu' : 'Ketu');
    if (moonNodeDist <= 14) involved.push('Chandra', moonH === rahuH ? 'Rahu' : 'Ketu');
    yogas.push({
      id: 'grahan_dosha',
      name: { en: "Grahan Yoga", hi: "ग्रहण योग", or: "ଗ୍ରହଣ ଯୋଗ" },
      type: 'Inauspicious',
      description: { en: "The Sun or the Moon stands within 14 degrees of Rahu or Ketu.", hi: "सूर्य या चंद्र राहु या केतु से 14 अंश के भीतर हैं।", or: "ସୂର୍ଯ୍ୟ ବା ଚନ୍ଦ୍ର ରାହୁ ବା କେତୁଙ୍କଠାରୁ 14 ଅଂଶ ଭିତରେ ଅଛନ୍ତି।" },
      planetsInvolved: Array.from(new Set(involved)),
      effect: { en: "The worship named for it by tradition: water to the rising Sun, and japa of Shiva.", hi: "परंपरा में इसके लिए सूर्य को अर्घ्य और शिव जप कहा गया है।", or: "ପରମ୍ପରାରେ ଏଥିପାଇଁ ସୂର୍ଯ୍ୟଙ୍କୁ ଅର୍ଘ୍ୟ ଓ ଶିବ ଜପ କୁହାଯାଇଛି।" }
    });
  }

  // ==========================================
  // KALA SARPA DOSHA CHECK (All 12 types)
  // ==========================================
  const KALA_SARPA_TYPES = [
    { name: { en: 'Ananta Kala Sarpa', hi: 'अनन्त कालसर्प योग', or: 'ଅନନ୍ତ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Kulika Kala Sarpa', hi: 'कुलिक कालसर्प योग', or: 'କୁଳିକ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Vasuki Kala Sarpa', hi: 'वासुकि कालसर्प योग', or: 'ବାସୁକି କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Shankhapala Kala Sarpa', hi: 'शंखपाल कालसर्प योग', or: 'ଶଙ୍ଖପାଳ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Padma Kala Sarpa', hi: 'पद्म कालसर्प योग', or: 'ପଦ୍ମ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Mahapadma Kala Sarpa', hi: 'महापद्म कालसर्प योग', or: 'ମହାପଦ୍ମ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Takshaka Kala Sarpa', hi: 'तक्षक कालसर्प योग', or: 'ତକ୍ଷକ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Karkotaka Kala Sarpa', hi: 'कर्कोटक कालसर्प योग', or: 'କର୍କୋଟକ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Shankhachuda Kala Sarpa', hi: 'शंखचूड़ कालसर्प योग', or: 'ଶଙ୍ଖଚୂଡ଼ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Ghataka Kala Sarpa', hi: 'घातक कालसर्प योग', or: 'ଘାତକ କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Vishadhara Kala Sarpa', hi: 'विषधर कालसर्प योग', or: 'ବିଷଧର କାଳସର୍ପ ଯୋଗ' } },
    { name: { en: 'Sheshanaga Kala Sarpa', hi: 'शेषनाग कालसर्प योग', or: 'ଶେଷନାଗ କାଳସର୍ପ ଯୋଗ' } }
  ];

  const rLong = planets.Rahu.longitude;
  const rahuTypeIdx = Math.max(0, Math.min(11, rahuH - 1));
  const ksType = KALA_SARPA_TYPES[rahuTypeIdx];

  // Check whether all 7 visible grahas are hemmed on one Rahu-Ketu semicircular arc (including nodal boundary)
  let onUditArc = 0;
  let onAnuditArc = 0;
  for (const p of ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'] as PlanetName[]) {
    const diffR = normalizeDegrees(planets[p].longitude - rLong);
    if (diffR === 0 || Math.abs(diffR - 180) < 0.0001) {
      onUditArc++;
      onAnuditArc++;
    } else if (diffR > 0 && diffR < 180) {
      onUditArc++;
    } else {
      onAnuditArc++;
    }
  }

  const isRealKalaSarpa = onUditArc === 7 || onAnuditArc === 7;
  const kalaSarpa: KalaSarpaInfo = {
    hasDosha: isRealKalaSarpa,
    type: isRealKalaSarpa ? ksType.name.en : undefined,
    name: isRealKalaSarpa ? ksType.name : { en: 'No Kala Sarpa Yoga', hi: 'कालसर्प योग नहीं', or: 'କାଳସର୍ପ ଯୋଗ ନାହିଁ' },
    direction: isRealKalaSarpa ? (onUditArc === 7 ? 'Udit' : 'Anudit') : 'None',
    description: isRealKalaSarpa
      ? {
          en: `Rahu is in the ${formatHouseOrdinal(rahuH, 'en')} house, Ketu in the ${formatHouseOrdinal(ketuH, 'en')}, and all seven grahas are on one side of them. Not every astrologer counts this yoga.`,
          hi: `राहु ${formatHouseOrdinal(rahuH, 'hi')} भाव में, केतु ${formatHouseOrdinal(ketuH, 'hi')} भाव में और सातों ग्रह इनके एक ही ओर हैं। इस योग को सभी ज्योतिषी नहीं मानते।`,
          or: `ରାହୁ ${formatHouseOrdinal(rahuH, 'or')} ଭାବରେ, କେତୁ ${formatHouseOrdinal(ketuH, 'or')} ଭାବରେ ଏବଂ ସାତଟି ଗ୍ରହ ଏମାନଙ୍କ ଗୋଟିଏ ପାଖରେ ଅଛନ୍ତି। ଏହି ଯୋଗକୁ ସମସ୍ତ ଜ୍ୟୋତିଷ ମାନନ୍ତି ନାହିଁ।`,
        }
      : {
          en: 'The seven grahas are not all on one side of Rahu and Ketu, so this yoga is not formed.',
          hi: 'सातों ग्रह राहु-केतु के एक ही ओर नहीं हैं, इसलिए यह योग नहीं बनता।',
          or: 'ସାତଟି ଗ୍ରହ ରାହୁ-କେତୁଙ୍କ ଗୋଟିଏ ପାଖରେ ନାହାନ୍ତି, ତେଣୁ ଏହି ଯୋଗ ହୁଏ ନାହିଁ।',
        },
    isCancelled: isRealKalaSarpa && ([planets.Guru.house, planets.Shukra.house].includes(rahuH) || [planets.Guru.house, planets.Shukra.house].includes(ketuH)),
    remedy: {
      en: 'The worship named for it by tradition: Maha Mrityunjaya japa, and water and bilva leaves to Shiva on Mondays.',
      hi: 'परंपरा में इसके लिए महामृत्युंजय जप और सोमवार को शिवलिंग पर जल व बेलपत्र कहा गया है।',
      or: 'ପରମ୍ପରାରେ ଏଥିପାଇଁ ମହାମୃତ୍ୟୁଞ୍ଜୟ ଜପ ଏବଂ ସୋମବାର ଶିବଲିଙ୍ଗରେ ଜଳ ଓ ବେଲପତ୍ର କୁହାଯାଇଛି।'
    }
  };

  // ==========================================
  // MANGLIK / KUJA DOSHA CHECK
  // ==========================================
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const fromLagna = manglikHouses.includes(marsH);
  const marsFromMoon = ((marsH - moonH + 12) % 12) + 1;
  const fromMoon = manglikHouses.includes(marsFromMoon);
  const marsFromVenus = ((marsH - venH + 12) % 12) + 1;
  const fromVenus = manglikHouses.includes(marsFromVenus);

  const cancellationReasons: ManglikInfo['cancellationReasons'] = [];
  if (fromLagna || fromMoon) {
    // Classical Kuja Dosha Bhanga (Phaladeepika & Muhurta Chintamani)
    if (marsH === 1 && planets.Mangala.sign === 'Mesha') {
      cancellationReasons.push({ en: 'Mars in Aries in 1st house cancels Kuja Dosha.', hi: 'मेष लग्न में मंगल प्रथम भाव में होने से दोष भंग होता है।', or: 'ମେଷ ଲଗ୍ନରେ ମଙ୍ଗଳ ପ୍ରଥମେ ଥିବାରୁ କୁଜ ଦୋଷ ଭଙ୍ଗ ହୁଏ।' });
    }
    if (marsH === 4 && planets.Mangala.sign === 'Vrischika') {
      cancellationReasons.push({ en: 'Mars in Scorpio in 4th house neutralizes Dosha.', hi: 'वृश्चिक का मंगल चतुर्थ भाव में दोष निष्प्रभावी करता है।', or: 'ବିଛା ରାଶିର ମଙ୍ଗଳ ଚତୁର୍ଥରେ ଥିବାରୁ ଦୋଷ ଖଣ୍ଡନ ହୁଏ।' });
    }
    if (marsH === 7 && planets.Mangala.sign === 'Makara') {
      cancellationReasons.push({ en: 'Exalted Mars in 7th house creates Ruchaka yoga rather than affliction.', hi: 'सप्तम में उच्च का मंगल रुचक योग बनाता है, दोष नहीं।', or: 'ସପ୍ତମରେ ଉଚ୍ଚ ମଙ୍ଗଳ ରୁଚକ ଯୋଗ କରାଏ, ଦୋଷ ନୁହେଁ।' });
    }
    if (['Mesha', 'Vrischika', 'Makara'].includes(planets.Mangala.sign) && cancellationReasons.length === 0) {
      cancellationReasons.push({ en: 'Mars in own or exalted sign (Aries, Scorpio, or Capricorn) significantly mitigates Kuja Dosha.', hi: 'स्वराशि अथवा उच्च राशि (मेष, वृश्चिक, मकर) का मंगल कुज दोष को शांत करता है।', or: 'ସ୍ୱରାଶି ବା ଉଚ୍ଚ ରାଶିରେ (ମେଷ, ବିଛା, ମକର) ମଙ୍ଗଳ ଥିବାରୁ କୁଜ ଦୋଷ ଶାନ୍ତ ହୁଏ।' });
    }
    // Jupiter conjunction (0) or Parashari full aspects (5th = diff 4, 7th = diff 6, 9th = diff 8)
    const marsFromJup = (marsH - jupH + 12) % 12;
    if (marsFromJup === 0 || marsFromJup === 4 || marsFromJup === 6 || marsFromJup === 8) {
      cancellationReasons.push({ en: 'Jupiter is with Mars or aspects it (5th, 7th or 9th): by tradition this cancels Manglik Dosha.', hi: 'गुरु की युति अथवा पूर्ण दृष्टि (पंचम, सप्तम या नवम) मंगल पर है: परंपरा में इससे मंगल दोष भंग माना जाता है।', or: 'ଗୁରୁଙ୍କ ଯୁତି ବା ପୂର୍ଣ୍ଣ ଦୃଷ୍ଟି (୫ମ, ୭ମ ବା ୯ମ) ମଙ୍ଗଳ ଉପରେ: ପରମ୍ପରାରେ ଏଥିରେ ମଙ୍ଗଳ ଦୋଷ ଭଙ୍ଗ ମାନାଯାଏ।' });
    }
  }

  const isManglik = (fromLagna || fromMoon) && cancellationReasons.length === 0;
  const severity: ManglikInfo['severity'] = !fromLagna && !fromMoon ? 'None' : cancellationReasons.length > 0 ? 'Mild' : (fromLagna && fromMoon) ? 'High' : 'Moderate';

  const manglik: ManglikInfo = {
    isManglik,
    fromLagna,
    fromMoon,
    fromVenus,
    severity,
    cancellationReasons,
    description: isManglik
      ? fromLagna && fromMoon
        ? { en: 'Mars is in house 1, 2, 4, 7, 8 or 12 counted from both the Lagna and the Moon, with no cancellation. Tradition checks this when matching for marriage; it is one point of the match, not a verdict.', hi: 'मंगल लग्न और चन्द्र दोनों से १, २, ४, ७, ८ या १२वें भाव में है और कोई भंग नियम नहीं लगता। परंपरा में यह विवाह मिलान में देखा जाता है; यह मिलान की एक बात है, फैसला नहीं।', or: 'ମଙ୍ଗଳ ଲଗ୍ନ ଓ ଚନ୍ଦ୍ର ଉଭୟରୁ ୧, ୨, ୪, ୭, ୮ ବା ୧୨ ଭାବରେ ଅଛନ୍ତି ଓ କୌଣସି ଭଙ୍ଗ ନିୟମ ଲାଗୁ ନାହିଁ। ପରମ୍ପରାରେ ଏହା ବିବାହ ମେଳକରେ ଦେଖାଯାଏ; ଏହା ମେଳକର ଗୋଟିଏ କଥା, ନିଷ୍ପତ୍ତି ନୁହେଁ।' }
        : fromLagna
          ? { en: 'Mars is in house 1, 2, 4, 7, 8 or 12 counted from the Lagna (not from the Moon), with no cancellation. Tradition checks this when matching for marriage; it is one point of the match, not a verdict.', hi: 'मंगल लग्न से (चन्द्र से नहीं) १, २, ४, ७, ८ या १२वें भाव में है और कोई भंग नियम नहीं लगता। परंपरा में यह विवाह मिलान में देखा जाता है; यह मिलान की एक बात है, फैसला नहीं।', or: 'ମଙ୍ଗଳ ଲଗ୍ନରୁ (ଚନ୍ଦ୍ରରୁ ନୁହେଁ) ୧, ୨, ୪, ୭, ୮ ବା ୧୨ ଭାବରେ ଅଛନ୍ତି ଓ କୌଣସି ଭଙ୍ଗ ନିୟମ ଲାଗୁ ନାହିଁ। ପରମ୍ପରାରେ ଏହା ବିବାହ ମେଳକରେ ଦେଖାଯାଏ; ଏହା ମେଳକର ଗୋଟିଏ କଥା, ନିଷ୍ପତ୍ତି ନୁହେଁ।' }
          : { en: 'Mars is in house 1, 2, 4, 7, 8 or 12 counted only from the Moon (not from the Lagna), with no cancellation. Many families count the Lagna first; tradition checks this when matching for marriage.', hi: 'मंगल केवल चन्द्र से (लग्न से नहीं) १, २, ४, ७, ८ या १२वें भाव में है और कोई भंग नियम नहीं लगता। बहुत से परिवार पहले लग्न से देखते हैं; परंपरा में यह विवाह मिलान में देखा जाता है।', or: 'ମଙ୍ଗଳ କେବଳ ଚନ୍ଦ୍ରରୁ (ଲଗ୍ନରୁ ନୁହେଁ) ୧, ୨, ୪, ୭, ୮ ବା ୧୨ ଭାବରେ ଅଛନ୍ତି ଓ କୌଣସି ଭଙ୍ଗ ନିୟମ ଲାଗୁ ନାହିଁ। ଅନେକ ପରିବାର ପ୍ରଥମେ ଲଗ୍ନରୁ ଦେଖନ୍ତି; ପରମ୍ପରାରେ ଏହା ବିବାହ ମେଳକରେ ଦେଖାଯାଏ।' }
      : cancellationReasons.length > 0
        ? { en: 'Mars is in a Manglik house, but a cancellation rule applies (below).', hi: 'मंगल मांगलिक भाव में है, पर एक भंग नियम लागू होता है (नीचे देखें)।', or: 'ମଙ୍ଗଳ ମାଙ୍ଗଳିକ ଭାବରେ ଅଛନ୍ତି, କିନ୍ତୁ ଗୋଟିଏ ଭଙ୍ଗ ନିୟମ ଲାଗୁ ହୁଏ (ତଳେ ଦେଖନ୍ତୁ)।' }
        : { en: 'Mars is not in house 1, 2, 4, 7, 8 or 12 from the Lagna or the Moon.', hi: 'मंगल लग्न या चन्द्र से १, २, ४, ७, ८ या १२वें भाव में नहीं है।', or: 'ମଙ୍ଗଳ ଲଗ୍ନ ବା ଚନ୍ଦ୍ରରୁ ୧, ୨, ୪, ୭, ୮ ବା ୧୨ ଭାବରେ ନାହାଁନ୍ତି।' }
  };

  // ==========================================
  // SADE SATI CHRONOMETER — REAL ephemeris (no hardcoding)
  // ==========================================
  // True transit Saturn longitude TODAY from the same JPL engine
  const todayPos = calculatePlanetaryPositions(new Date());
  const saturnNow = ((todayPos.saturn % 360) + 360) % 360;
  const saturnSignIndex = Math.floor(saturnNow / 30) % 12;
  const diffFromMoon = ((saturnSignIndex - moonSignIndex + 12) % 12);

  let phase: SadeSatiInfo['phase'] = 'Not Active';
  let phaseHi = 'निष्क्रिय';
  let phaseOr = 'ବର୍ତ୍ତମାନ ସାଢ଼େସାତୀ ଚାଲୁନାହିଁ';
  if (diffFromMoon === 11) {
    phase = 'Rising (12th)';
    phaseHi = 'प्रथम चरण (१२वां भाव)';
    phaseOr = 'ଆରମ୍ଭ ପର୍ଯ୍ୟାୟ (୧୨ଶ ଭାବରେ ଶନି)';
  } else if (diffFromMoon === 0) {
    phase = 'Peak (Janma)';
    phaseHi = 'शिखर चरण (जन्म राशि)';
    phaseOr = 'ଶିଖର ପର୍ଯ୍ୟାୟ (ଜନ୍ମ ରାଶିରେ ଶନି)';
  } else if (diffFromMoon === 1) {
    phase = 'Setting (2nd)';
    phaseHi = 'अंतिम चरण (२रा भाव)';
    phaseOr = 'ଉତ୍ତରଣ ପର୍ଯ୍ୟାୟ (୨ୟ ଭାବରେ ଶନି)';
  }

  const isKantakaShani = [3, 7].includes(diffFromMoon); // 4th or 8th
  const isAshtamaShani = diffFromMoon === 7; // 8th

  const tri = (z: ZodiacSign) => ({ en: getLocalizedSign(z, 'en'), hi: getLocalizedSign(z, 'hi'), or: getLocalizedSign(z, 'or') });
  const satSign = tri(SIGNS[saturnSignIndex]);
  const moonSign = tri(planets.Chandra.sign);

  const sadeSati: SadeSatiInfo = {
    isActive: phase !== 'Not Active',
    phase,
    phaseOr,
    phaseLocalized: { en: phase, hi: phaseHi, or: phaseOr },
    saturnCurrentSign: SIGNS[saturnSignIndex],
    saturnDegree: Math.round((saturnNow % 30) * 100) / 100,
    moonSign: planets.Chandra.sign,
    isKantakaShani,
    isAshtamaShani,
    description: phase !== 'Not Active'
      ? {
          en: `Saturn is now in ${satSign.en}, your birth Moon in ${moonSign.en}: ${phase}. By tradition Sade Sati is a time for patience, labour and service.`,
          hi: `शनि अभी ${satSign.hi} में हैं और आपका जन्म चंद्र ${moonSign.hi} में: ${phaseHi}। परंपरा में साढ़ेसाती को धैर्य, परिश्रम और सेवा का समय कहा गया है।`,
          or: `ଶନି ବର୍ତ୍ତମାନ ${satSign.or}ରେ ଅଛନ୍ତି ଓ ଆପଣଙ୍କ ଜନ୍ମ ଚନ୍ଦ୍ର ${moonSign.or}ରେ: ${phaseOr}। ପରମ୍ପରାରେ ସାଢ଼େସାତୀକୁ ଧୈର୍ଯ୍ୟ, ପରିଶ୍ରମ ଓ ସେବାର ସମୟ କୁହାଯାଏ।`,
        }
      : {
          en: `Saturn is now in ${satSign.en}, the ${formatHouseOrdinal(diffFromMoon + 1, 'en')} from your birth Moon in ${moonSign.en}: Sade Sati is not running${isKantakaShani ? '; this is the place of Dhaiya' : ''}.`,
          hi: `शनि अभी ${satSign.hi} में हैं, आपके जन्म चंद्र (${moonSign.hi}) से ${formatHouseOrdinal(diffFromMoon + 1, 'hi')} स्थान: साढ़ेसाती नहीं चल रही${isKantakaShani ? '; यह ढैया का स्थान है' : ''}।`,
          or: `ଶନି ବର୍ତ୍ତମାନ ${satSign.or}ରେ ଅଛନ୍ତି, ଆପଣଙ୍କ ଜନ୍ମ ଚନ୍ଦ୍ର (${moonSign.or})ଠାରୁ ${formatHouseOrdinal(diffFromMoon + 1, 'or')} ସ୍ଥାନ: ସାଢ଼େସାତୀ ଚାଲୁନାହିଁ${isKantakaShani ? '; ଏହା ଢାୟାର ସ୍ଥାନ' : ''}।`,
        },
    remedy: {
      en: 'The worship named for it by tradition: an oil lamp under a Peepal tree on Saturday evening, and the Shani Stotra of Dasharatha.',
      hi: 'परंपरा में इसके लिए शनिवार शाम पीपल के नीचे तेल का दीपक और दशरथकृत शनि स्तोत्र कहा गया है।',
      or: 'ପରମ୍ପରାରେ ଏଥିପାଇଁ ଶନିବାର ସନ୍ଧ୍ୟାରେ ଅଶ୍ୱତ୍ଥ ମୂଳେ ତେଲ ଦୀପ ଓ ଦଶରଥକୃତ ଶନି ସ୍ତୋତ୍ର କୁହାଯାଇଛି।'
    }
  };

  return {
    yogas,
    kalaSarpa,
    manglik,
    sadeSati
  };
}
