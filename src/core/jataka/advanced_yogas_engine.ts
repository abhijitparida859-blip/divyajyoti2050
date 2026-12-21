import { PlanetName, PlanetPosition, VedicYoga, KalaSarpaInfo, ManglikInfo, SadeSatiInfo, ZodiacSign } from '../../types/jataka';
import { normalizeDegrees, calculatePlanetaryPositions } from '../astronomy/ephemeris';
import { SIGN_LORDS_BY_INDEX } from './jataka_localization';

const SIGNS: ZodiacSign[] = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrischika','Dhanu','Makara','Kumbha','Meena'];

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
      description: { en: 'Mars in Kendra in own/moolatrikona/exalted sign grants extraordinary physical vitality, heroic courage, executive authority, and large land ownership.', hi: 'मंगल का केंद्र में स्वराशि/मूलत्रिकोण या उच्च होना अदम्य साहस, भूमि लाभ एवं उच्च सैन्य/प्रशासनिक अधिकार देता है।', or: 'ମଙ୍ଗଳଙ୍କ କେନ୍ଦ୍ରରେ ସ୍ୱକ୍ଷେତ୍ରୀ/ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ଅବସ୍ଥାନ ଅପାର ସାହସ, ଭୂସମ୍ପତ୍ତି ଓ ପ୍ରଶାସନିକ ଅଧିକାର ପ୍ରଦାନ କରେ।' },
      planetsInvolved: ['Mangala'],
      effect: { en: 'Supreme leadership, fearlessness in crisis, real-estate prosperity.', hi: 'नेतृत्व क्षमता एवं शत्रुओं पर अखंड विजय।', or: 'ଉଚ୍ଚ ନେତୃତ୍ୱ ଓ ବିଜୟ ପ୍ରାପ୍ତି।' }
    });
  }

  if (kendras.includes(mercH) && isStrongMahapurushaDignity(planets.Budha.dignity)) {
    yogas.push({
      id: 'bhadra',
      name: { en: 'Bhadra Mahapurusha Yoga', hi: 'भद्र महापुरुष योग', or: 'ଭଦ୍ର ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Mercury exalted, moolatrikona, or in own sign in Kendra bestows unmatched analytical genius, oratorical elegance, and scholarly fame.', hi: 'बुध का केंद्र में स्वराशि/मूलत्रिकोण/उच्च होना अद्वितीय बुद्धिमत्ता, वाक्-चातुर्य एवं व्यापारिक दूरदर्शिता देता है।', or: 'ବୁଧଙ୍କ କେନ୍ଦ୍ରରେ ବଳବାନ ସ୍ଥିତି ଅସାଧାରଣ ବୁଦ୍ଧି, ପାଣ୍ଡିତ୍ୟ ଓ ବାଗ୍ମିତା ପ୍ରଦାନ କରେ।' },
      planetsInvolved: ['Budha'],
      effect: { en: 'Mathematical mastery, diplomatic eloquence, successful enterprise.', hi: 'वाणिज्यिक सफलता एवं बौद्धिक ख्याति।', or: 'ବାଣିଜ୍ୟିକ ସଫଳତା ଓ ପ୍ରଖର ପ୍ରତିଭା।' }
    });
  }

  if (kendras.includes(jupH) && isStrongMahapurushaDignity(planets.Guru.dignity)) {
    yogas.push({
      id: 'hamsa',
      name: { en: 'Hamsa Mahapurusha Yoga', hi: 'हंस महापुरुष योग', or: 'ହଂସ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Jupiter in Kendra in own/moolatrikona/exalted sign gives pure spiritual aura, revered counsel, ethical majesty, and enduring fortune.', hi: 'बृहस्पति की केंद्र में उच्च/मूलत्रिकोण/स्वराशि स्थिति सात्विक तेज, धर्मात्मा चरित्र एवं उच्च सम्मान देती है।', or: 'ଗୁରୁଙ୍କ କେନ୍ଦ୍ରରେ ଉଚ୍ଚ/ମୂଳତ୍ରିକୋଣ ବା ସ୍ୱକ୍ଷେତ୍ରୀ ଅବସ୍ଥାନ ସାତ୍ତ୍ୱିକ ଜ୍ଞାନ, ଧର୍ମନିଷ୍ଠା ଓ ସମାଜରେ ଶ୍ରେଷ୍ଠ ସମ୍ମାନ ଦିଏ।' },
      planetsInvolved: ['Guru'],
      effect: { en: 'Esteemed preceptor, moral purity, spiritual awakening.', hi: 'धार्मिक प्रतिष्ठा एवं सर्वमान्य नेतृत्व।', or: 'ଧାର୍ମିକ ଜୀବନ ଓ ନିର୍ମଳ ଯଶ।' }
    });
  }

  if (kendras.includes(venH) && isStrongMahapurushaDignity(planets.Shukra.dignity)) {
    yogas.push({
      id: 'malavya',
      name: { en: 'Malavya Mahapurusha Yoga', hi: 'मालव्य महापुरुष योग', or: 'ମାଲବ୍ୟ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Venus in Kendra in own/moolatrikona/exalted sign brings extraordinary artistic refinement, luxury, matrimonial grace, and personal magnetism.', hi: 'शुक्र का केंद्र में बलवान होना जीवन में समस्त भौतिक ऐश्वर्य, कलात्मक सुरुचि एवं दांपत्य सुख देता है।', or: 'ଶୁକ୍ରଙ୍କ କେନ୍ଦ୍ରରେ ବଳବାନ ସ୍ଥିତି ଅପାର ଭୋଗବିଳାସ, କଳାତ୍ମକ ପ୍ରତିଭା ଓ ଆକର୍ଷଣୀୟ ବ୍ୟକ୍ତିତ୍ୱ ପ୍ରଦାନ କରେ।' },
      planetsInvolved: ['Shukra'],
      effect: { en: 'Exquisite aesthetic taste, wealth of conveyances, blissful marriage.', hi: 'सुखी दांपत्य एवं भौतिक समृद्धि।', or: 'ସୁଖମୟ ଦାମ୍ପତ୍ୟ ଓ ପ୍ରଚୁର ଐଶ୍ୱର୍ଯ୍ୟ।' }
    });
  }

  if (kendras.includes(satH) && isStrongMahapurushaDignity(planets.Shani.dignity)) {
    yogas.push({
      id: 'shasha',
      name: { en: 'Shasha Mahapurusha Yoga', hi: 'शश महापुरुष योग', or: 'ଶଶ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Saturn in Kendra in own/moolatrikona/exalted sign produces an iron will, mastery over people, long-lived authority, and political acumen.', hi: 'शनि का केंद्र में स्वराशि/मूलत्रिकोण/उच्च होना दृढ़ संकल्प, जनसमूह का नेतृत्व एवं दीर्घायु प्रदान करता है।', or: 'ଶନିଙ୍କ କେନ୍ଦ୍ରରେ ଉଚ୍ଚ/ମୂଳତ୍ରିକୋଣ/ସ୍ୱକ୍ଷେତ୍ରୀ ହେବା ଦ୍ୱାରା ଦୃଢ଼ ଇଚ୍ଛାଶକ୍ତି, ଜନନେତୃତ୍ୱ ଓ ଦୀର୍ଘାୟୁ ପ୍ରାପ୍ତି ହୁଏ।' },
      planetsInvolved: ['Shani'],
      effect: { en: 'Unshakable perseverance, judicial or political power.', hi: 'अटल धैर्य एवं जन-प्रतिनिधित्व।', or: 'ଅସୀମ ଧୈର୍ଯ୍ୟ ଓ ଶାସନ କ୍ଷମତା।' }
    });
  }

  // 2. Gajakesari Yoga
  const jupFromMoon = ((jupH - moonH + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(jupFromMoon)) {
    yogas.push({
      id: 'gaja_kesari',
      name: { en: 'Gaja Kesari Mahayoga', hi: 'गजकेसरी महायोग', or: 'ଗଜକେଶରୀ ମହାଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Jupiter in Kendra from Moon grants unassailable wisdom, lion-like courage over obstacles, and universal goodwill.', hi: 'चन्द्र से केंद्र में गुरु की स्थिति सिंह जैसा पराक्रम, सद्बुद्धि और अक्षय कीर्ति देती है।', or: 'ଚନ୍ଦ୍ରଙ୍କ ଠାରୁ କେନ୍ଦ୍ରରେ ଗୁରୁ। ସିଂହ ସଦୃଶ ନିର୍ଭୀକତା, ଜ୍ଞାନ ଓ ଅକ୍ଷୟ କୀର୍ତ୍ତି ପ୍ରାପ୍ତି।' },
      planetsInvolved: ['Guru', 'Chandra'],
      effect: { en: 'Destroys thousands of afflictions, builds noble legacy.', hi: 'सर्व दोष नाशक एवं यशस्वी जीवन।', or: 'ସର୍ବ ଦୋଷ ବିନାଶକ ଓ ଆଦର୍ଶ ଜୀବନ।' }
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
      description: isFullBudhaditya
        ? {
            en: 'Uncombust Mercury conjunct Sun in an auspicious house bestows luminous intellect, administrative authority, and scholarly renown.',
            hi: 'शुभ भाव में अस्त-मुक्त बुध व सूर्य की युति तीक्ष्ण विवेक, प्रशासनिक कौशल और उच्च मान-सम्मान देती है।',
            or: 'ଶୁଭ ଭାବରେ ଅସ୍ତ-ମୁକ୍ତ ବୁଧ ଓ ସୂର୍ଯ୍ୟଙ୍କ ଯୁତି ପ୍ରଖର ବୁଦ୍ଧି, ପ୍ରଶାସନିକ ଦକ୍ଷତା ଓ ଉଚ୍ଚ ସମ୍ମାନ ପ୍ରଦାନ କରେ।',
          }
        : {
            en: `Sun and Mercury unite in house ${sunH}${isMercCombust ? ' (Mercury combust near Sun)' : ''}, giving analytical skill that matures steadily through patience and written precision.`,
            hi: `भाव ${sunH} में सूर्य-बुध युति${isMercCombust ? ' (बुध अस्त अवस्था में)' : ''} विश्लेषणात्मक योग्यता देती है जो धैर्य व अभ्यास से परिपक्व होती है।`,
            or: `${sunH}ମ ଭାବରେ ସୂର୍ଯ୍ୟ-ବୁଧ ଯୁତି${isMercCombust ? ' (ବୁଧ ଅସ୍ତ ଅବସ୍ଥାରେ)' : ''} ବିଶ୍ଳେଷଣ କ୍ଷମତା ଦିଏ ଯାହା ଧୈର୍ଯ୍ୟ ଓ ଅଭ୍ୟାସ ଦ୍ୱାରା ପୂର୍ଣ୍ଣ ଫଳ ଦିଏ।`,
          },
      planetsInvolved: ['Surya', 'Budha'],
      effect: { en: 'Intellectual brilliance, analytical skill, and administrative clarity.', hi: 'बौद्धिक प्रखरता एवं प्रशासनिक दक्षता।', or: 'ବୌଦ୍ଧିକ ପ୍ରଖରତା ଓ କାର୍ଯ୍ୟ ଦକ୍ଷତା।' }
    });
  }

  // 4. Chandra-Mangala Yoga
  if (moonH === marsH) {
    yogas.push({
      id: 'chandra_mangala',
      name: { en: 'Chandra-Mangala Dhana Yoga', hi: 'चन्द्र-मंगल धन योग', or: 'ଚନ୍ଦ୍ର-ମଙ୍ଗଳ ଧନ ଯୋଗ' },
      type: 'Auspicious',
      description: { en: 'Moon and Mars conjunction generates extraordinary commercial resourcefulness and entrepreneurial asset creation.', hi: 'चन्द्र-मंगल की युति व्यापारिक चतुराई और स्वप्रयासों से अकूत धन लाभ कराती है।', or: 'ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳଙ୍କ ମିଳନ ଉଦ୍ୟୋଗଶୀଳତା ଓ ପ୍ରଚୁର ଧନଲାଭ କରାଏ।' },
      planetsInvolved: ['Chandra', 'Mangala'],
      effect: { en: 'Financial compounding, self-made empire.', hi: 'व्यापारिक उन्नति एवं धन-धान्य।', or: 'ବ୍ୟବସାୟରେ ଉନ୍ନତି ଓ ଧନଲାଭ।' }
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
      name: {
        en: `Vipareeta Rajayoga (${subtypeLabel})`,
        hi: 'विपरीत राजयोग (हर्ष / सरल / विमल)',
        or: 'ବିପରୀତ ରାଜଯୋଗ (ହର୍ଷ / ସରଳ / ବିମଳ)'
      },
      type: 'Rajayoga',
      description: {
        en: `Dusthana lord(s) placed in trik houses (6th, 8th, or 12th) form ${subtypeLabel} Vipareeta Rajayoga, converting sudden obstacles into remarkable breakthroughs.`,
        hi: 'त्रिक भावों (षष्ठ, अष्टम या द्वादश) के स्वामियों का त्रिक भाव में बैठना आकस्मिक संकट को महान विजय में बदल देता है।',
        or: 'ଦୁଃସ୍ଥାନର (୬ଷ୍ଠ, ୮ମ ବା ୧୨ଶ) ସ୍ୱାମୀ ଦୁଃସ୍ଥାନରେ ରହିବା ଦ୍ୱାରା ବିପଦରୁ ଅପ୍ରତ୍ୟାଶିତ ସଫଳତା ମିଳେ।'
      },
      planetsInvolved: uniqueVipareetaPlanets,
      effect: { en: 'Rise to glory following intense competition or upheaval.', hi: 'संघर्षोपरांत अप्रत्याशित राजसी उन्नति।', or: 'ସଂଘର୍ଷ ପରେ ଅପ୍ରତ୍ୟାଶିତ ଉନ୍ନତି।' }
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
      description: { en: 'Natural benefic in the 10th house from Lagna or Moon grants a spotless professional reputation, charitable soul, and unblemished honor.', hi: 'लग्न या चंद्र से दशम भाव में शुभ ग्रह निष्कलंक कीर्ति, परोपकार एवं स्थायी प्रतिष्ठा प्रदान करता है।', or: 'ଲଗ୍ନ ବା ଚନ୍ଦ୍ରଠାରୁ ଦଶମ ଭାବରେ ଶୁଭଗ୍ରହ ନିଷ୍କଳଙ୍କ କୀର୍ତ୍ତି, ଧର୍ମନିଷ୍ଠା ଓ ସ୍ଥାୟୀ ସମ୍ମାନ ଦିଏ।' },
      planetsInvolved: amalaPlanets,
      effect: { en: 'Pure career reputation, beloved by society.', hi: 'निर्दोष यश एवं सर्वप्रिय व्यक्तित्व।', or: 'ନିର୍ମଳ ଯଶ ଓ ସର୍ବପ୍ରିୟତା।' }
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
      description: {
        en: 'Union or exchange of the 9th Lord of Fortune and 10th Lord of Career creates high executive authority, righteous fame, and lasting prosperity.',
        hi: 'नवमेश (भाग्य) एवं दशमेश (कर्म) का संबंध उच्च राजयोग, पद-प्रतिष्ठा एवं स्थायी समृद्धि प्रदान करता है।',
        or: 'ନବମେଶ (ଭାଗ୍ୟ) ଓ ଦଶମେଶ (କର୍ମ)ଙ୍କ ସଂଯୋଗ ଉଚ୍ଚ ରାଜଯୋଗ, ପଦ-ମର୍ଯ୍ୟାଦା ଓ ସ୍ଥାୟୀ ସମୃଦ୍ଧି ପ୍ରଦାନ କରେ।',
      },
      planetsInvolved: [ninthLord, tenthLord],
      effect: { en: 'High professional stature, fortune-backed career rise.', hi: 'भाग्य और कर्म का श्रेष्ठ संगम, उच्च पद प्राप्ति।', or: 'ଭାଗ୍ୟ ଓ କର୍ମର ଶ୍ରେଷ୍ଠ ସମନ୍ୱୟ, ଉଚ୍ଚ ପଦବୀ ଲାଭ।' },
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
        name: { en: 'Kemadruma Bhanga Rajayoga', hi: 'केमद्रुम भंग शुभ योग', or: 'କେମଦ୍ରୁମ ଭଙ୍ଗ ଶୁଭ ଯୋଗ' },
        type: 'Auspicious',
        description: {
          en: 'Although 2nd and 12th from Moon are unoccupied, strong Kendra planetary support cancels Kemadruma and builds resilient self-made success.',
          hi: 'चंद्र के दोनों ओर ग्रह न होने पर भी केंद्र में ग्रह बल से केमद्रुम भंग होकर स्व-परिश्रम से उच्च उन्नति होती है।',
          or: 'ଚନ୍ଦ୍ରଙ୍କ ଉଭୟ ପାର୍ଶ୍ୱ ଖାଲି ଥିଲେ ମଧ୍ୟ କେନ୍ଦ୍ରରେ ଗ୍ରହ ବଳ ଯୋଗୁଁ କେମଦ୍ରୁମ ଭଙ୍ଗ ହୋଇ ସ୍ୱ-ଉଦ୍ୟମରେ ଉନ୍ନତି ହୁଏ।',
        },
        planetsInvolved: ['Chandra'],
        effect: { en: 'Self-made resilience, steady emotional maturity.', hi: 'स्वप्रयासों से स्थायी उन्नति एवं मानसिक दृढ़ता।', or: 'ନିଜ ପରିଶ୍ରମରେ ସ୍ଥାୟୀ ସଫଳତା ଓ ମାନସିକ ଦୃଢ଼ତା।' },
      });
    } else {
      yogas.push({
        id: 'kemadruma_dosha',
        name: { en: 'Kemadruma Yoga (Mindfulness Needed)', hi: 'केमद्रुम योग (मनोबल साधना आवश्यक)', or: 'କେମଦ୍ରୁମ ଯୋଗ (ମାନସିକ ସାଧନା ଆବଶ୍ୟକ)' },
        type: 'Inauspicious',
        description: {
          en: 'No visible planets flank Moon or occupy Kendras; regular Monday Shiva worship and disciplined savings stabilize mind and finances.',
          hi: 'चंद्रमा के द्वितीय-द्वादश एवं केंद्र में ग्रह समर्थन कम होने से सोमवार शिव आराधना व नियमित बचत अत्यंत हितकारी है।',
          or: 'ଚନ୍ଦ୍ରଙ୍କ ଦ୍ୱିତୀୟ-ଦ୍ୱାଦଶରେ ଗ୍ରହ ନଥିବାରୁ ସୋମବାର ଶିବ ଉପାସନା ଓ ନିୟମିତ ସଞ୍ଚୟ ମାନସିକ ଓ ଆର୍ଥିକ ସ୍ଥିରତା ଦେବ।',
        },
        planetsInvolved: ['Chandra'],
        effect: { en: 'Strengthen Moon through meditation and Somavara Shiva Jalabhishekam.', hi: 'सोमवार शिव जलाभिषेक एवं ध्यान से पूर्ण शांति।', or: 'ସୋମବାର ଶିବ ଜଳାଭିଷେକ ଓ ଧ୍ୟାନ ଦ୍ୱାରା ଶାନ୍ତି।' },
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
      name: { en: 'Surya/Chandra Grahan Yoga', hi: 'सूर्य/चन्द्र ग्रहण दोष विचार', or: 'ସୂର୍ଯ୍ୟ/ଚନ୍ଦ୍ର ଗ୍ରହଣ ଯୋଗ ବିଚାର' },
      type: 'Inauspicious',
      description: {
        en: 'Close nodal proximity to Sun or Moon heightens sensitivity and deep intuition; Aditya Hridaya or Shiva mantra brings clarity and confidence.',
        hi: 'सूर्य या चंद्रमा का राहु-केतु के निकट होना संवेदनशीलता व गूढ़ अंतर्दृष्टि देता है; आदित्य हृदय या शिव मंत्र जप से आत्मबल बढ़ता है।',
        or: 'ସୂର୍ଯ୍ୟ ବା ଚନ୍ଦ୍ରଙ୍କ ରାହୁ-କେତୁ ନିକଟତା ଯୋଗୁଁ ଆଦିତ୍ୟ ହୃଦୟ ବା ଶିବ ମନ୍ତ୍ର ଜପ ଆତ୍ମବିଶ୍ୱାସ ଓ ମାନସିକ ଶାନ୍ତି ଦିଏ।',
      },
      planetsInvolved: Array.from(new Set(involved)),
      effect: { en: 'Regular Surya Arghya, Pitru respect, and Shiva mantra dissolve mental fog.', hi: 'सूर्य अर्घ्य, पितृ सम्मान व शिव जप से पूर्ण शुभता।', or: 'ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ, ପିତୃ ସମ୍ମାନ ଓ ଶିବ ଜପ ଦ୍ୱାରା ଶୁଭଫଳ।' },
    });
  }

  // ==========================================
  // KALA SARPA DOSHA CHECK (All 12 types)
  // ==========================================
  const KALA_SARPA_TYPES = [
    { name: { en: 'Ananta Kala Sarpa', hi: 'अनन्त कालसर्प योग', or: 'ଅନନ୍ତ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 1st, Ketu in 7th. Challenges in self-identity and marital patience.', hi: 'प्रथम भाव में राहु, सप्तम में केतु। वैवाहिक जीवन में धैर्य अपेक्षित।', or: 'ପ୍ରଥମେ ରାହୁ, ସପ୍ତମେ କେତୁ। ଦାମ୍ପତ୍ୟ ଜୀବନରେ ଧୈର୍ଯ୍ୟ ଆବଶ୍ୟକ।' } },
    { name: { en: 'Kulika Kala Sarpa', hi: 'कुलिक कालसर्प योग', or: 'କୁଳିକ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 2nd, Ketu in 8th. Requires prudent financial stewardship and gentle speech.', hi: 'द्वितीय में राहु, अष्टम में केतु। आर्थिक संतुलन एवं मधुर वाणी रखें।', or: 'ଦ୍ୱିତୀୟେ ରାହୁ, ଅଷ୍ଟମେ କେତୁ। ଆର୍ଥିକ ସନ୍ତୁଳନ ରକ୍ଷା କରନ୍ତୁ।' } },
    { name: { en: 'Vasuki Kala Sarpa', hi: 'वासुकि कालसर्प योग', or: 'ବାସୁକି କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 3rd, Ketu in 9th. Great courage leads to fortune after age 28.', hi: 'तृतीय में राहु, नवम में केतु। पुरुषार्थ से 28 वर्ष बाद भाग्योदय।', or: 'ତୃତୀୟେ ରାହୁ, ନବମେ କେତୁ। ପୁରୁଷାର୍ଥ ବଳରେ ୨୮ ବର୍ଷ ପରେ ଭାଗ୍ୟୋଦୟ।' } },
    { name: { en: 'Shankhapala Kala Sarpa', hi: 'शंखपाल कालसर्प योग', or: 'ଶଙ୍ଖପାଳ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 4th, Ketu in 10th. Need focus on mother\'s wellness and domestic peace.', hi: 'चतुर्थ में राहु, दशम में केतु। माता के स्वास्थ्य का ध्यान रखें।', or: 'ଚତୁର୍ଥେ ରାହୁ, ଦଶମେ କେତୁ। ପାରିବାରିକ ଶାନ୍ତି ରକ୍ଷା କରନ୍ତୁ।' } },
    { name: { en: 'Padma Kala Sarpa', hi: 'पद्म कालसर्प योग', or: 'ପଦ୍ମ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 5th, Ketu in 11th. Intense intellect, delays in higher studies overcome by sadhana.', hi: 'पंचम में राहु, एकादश में केतु। विद्या साधना से पूर्ण सफलता।', or: 'ପଞ୍ଚମେ ରାହୁ, ଏକାଦଶେ କେତୁ। ସାଧନା ଦ୍ୱାରା ଉଚ୍ଚ ବିଦ୍ୟା ଲାଭ।' } },
    { name: { en: 'Mahapadma Kala Sarpa', hi: 'महापद्म कालसर्प योग', or: 'ମହାପଦ୍ମ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 6th, Ketu in 12th. Complete victory over rivals and litigations.', hi: 'षष्ठ में राहु, द्वादश में केतु। शत्रुओं पर निश्चित विजय।', or: 'ଷଷ୍ଠେ ରାହୁ, ଦ୍ୱାଦଶେ କେତୁ। ଶତ୍ରୁ ଉପରେ ବିଜୟ।' } },
    { name: { en: 'Takshaka Kala Sarpa', hi: 'तक्षक कालसर्प योग', or: 'ତକ୍ଷକ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 7th, Ketu in 1st. Seek spiritually aligned partner and partnership transparency.', hi: 'सप्तम में राहु, लग्न में केतु। साझेदारी में स्पष्टता रखें।', or: 'ସପ୍ତମେ ରାହୁ, ଲଗ୍ନେ କେତୁ। ସହଭାଗିତାରେ ସ୍ୱଚ୍ଛତା ରଖନ୍ତୁ।' } },
    { name: { en: 'Karkotaka Kala Sarpa', hi: 'कर्कोटक कालसर्प योग', or: 'କର୍କୋଟକ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 8th, Ketu in 2nd. Mystical occult depth; regular Shiva abhishekam is a shield.', hi: 'अष्टम में राहु, द्वितीय में केतु। शिव आराधना कवच का कार्य करती है।', or: 'ଅଷ୍ଟମେ ରାହୁ, ଦ୍ୱିତୀୟେ କେତୁ। ଶିବ ଆରାଧନା କବଚ ସଦୃଶ।' } },
    { name: { en: 'Shankhachuda Kala Sarpa', hi: 'शंखचूड़ कालसर्प योग', or: 'ଶଙ୍ଖଚୂଡ଼ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 9th, Ketu in 3rd. Dharmic tests in youth turn into deep philosophical wisdom.', hi: 'नवम में राहु, तृतीय में केतु। धर्म-निष्ठा से पूर्ण भाग्योदय।', or: 'ନବମେ ରାହୁ, ତୃତୀୟେ କେତୁ। ଧର୍ମନିଷ୍ଠା ଯୋଗୁଁ ଭାଗ୍ୟୋଦୟ।' } },
    { name: { en: 'Ghataka Kala Sarpa', hi: 'घातक कालसर्प योग', or: 'ଘାତକ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 10th, Ketu in 4th. Dramatic swings in career stabilizing into high political stature.', hi: 'दशम में राहु, चतुर्थ में केतु। कर्मक्षेत्र में विशिष्ट पहचान।', or: 'ଦଶମେ ରାହୁ, ଚତୁର୍ଥେ କେତୁ। କର୍ମକ୍ଷେତ୍ରରେ ଉଚ୍ଚ ପ୍ରତିଷ୍ଠା।' } },
    { name: { en: 'Vishadhara Kala Sarpa', hi: 'विषधर कालसर्प योग', or: 'ବିଷଧର କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 11th, Ketu in 5th. Multiple sudden wealth streams from non-traditional routes.', hi: 'एकादश में राहु, पंचम में केतु। अप्रत्याशित धन लाभ के योग।', or: 'ଏକାଦଶେ ରାହୁ, ପଞ୍ଚମେ କେତୁ। ଅପ୍ରତ୍ୟାଶିତ ଧନ ପ୍ରାପ୍ତି।' } },
    { name: { en: 'Sheshanaga Kala Sarpa', hi: 'शेषनाग कालसर्प योग', or: 'ଶେଷନାଗ କାଳସର୍ପ ଯୋଗ' }, desc: { en: 'Rahu in 12th, Ketu in 6th. Immense international triumph and eventual moksha inclination.', hi: 'द्वादश में राहु, षष्ठ में केतु। विदेश यात्रा एवं मोक्ष की ओर झुकाव।', or: 'ଦ୍ୱାଦଶେ ରାହୁ, ଷଷ୍ଠେ କେତୁ। ବିଦେଶ ଯାତ୍ରା ଓ ମୋକ୍ଷ ଆଭିମୁଖ୍ୟ।' } }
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
    name: isRealKalaSarpa ? ksType.name : { en: 'No Kala Sarpa Dosha', hi: 'कालसर्प दोष मुक्त', or: 'କାଳସର୍ପ ଦୋଷ ମୁକ୍ତ' },
    direction: isRealKalaSarpa ? (onUditArc === 7 ? 'Udit' : 'Anudit') : 'None',
    description: isRealKalaSarpa ? ksType.desc : { en: 'All planets are free from Rahu-Ketu nodal entrapment. Excellent karmic flow.', hi: 'सभी ग्रह राहु-केतु के बंधन से मुक्त हैं। उत्तम ग्रह स्थिति।', or: 'ସମସ୍ତ ଗ୍ରହ ରାହୁ-କେତୁଙ୍କ ବନ୍ଧନରୁ ମୁକ୍ତ। ଶୁଭ ଗ୍ରହ ସ୍ଥିତି।' },
    isCancelled: isRealKalaSarpa && ([planets.Guru.house, planets.Shukra.house].includes(rahuH) || [planets.Guru.house, planets.Shukra.house].includes(ketuH)),
    remedy: {
      en: 'Perform regular Maha Mrityunjaya Japa (108 times daily) and offering bilva leaves to Lord Shiva on Mondays.',
      hi: 'प्रतिदिन 108 बार महामृत्युंजय मंत्र जप करें और सोमवार को शिवलिंग पर जल व बेलपत्र अर्पित करें।',
      or: 'ପ୍ରତିଦିନ ୧୦୮ ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ ଏବଂ ସୋମବାର ଶିବଲିଙ୍ଗରେ ବେଲପତ୍ର ଅର୍ପଣ କରନ୍ତୁ।'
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
      ? { en: `Active Saturn Sade Sati: ${phase}. Demands discipline, patience, and ethical integrity. Purifies past karma into enduring wisdom.`, hi: `शनि की साढ़ेसाती का ${phaseHi} प्रभाव। संयम, सेवा एवं धर्मनिष्ठा से कष्ट दूर होकर महान सफलता मिलती है।`, or: `ଶନିଙ୍କ ସାଢ଼େସାତୀର ${phaseOr}। ଧୈର୍ଯ୍ୟ, ଶିଷ୍ଟାଚାର ଓ ସେବା ମନୋଭାବ ଦ୍ୱାରା ଶନିଦେବ ପ୍ରସନ୍ନ ହୋଇ ଶୁଭଫଳ ଦିଅନ୍ତି।` }
      : { en: 'Saturn\'s 7.5-year cycle is currently dormant for your Rashi. Favorable period for steady growth.', hi: 'वर्तमान में आपकी राशि पर साढ़ेसाती का प्रभाव नहीं है। प्रगति का उत्तम काल।', or: 'ବର୍ତ୍ତମାନ ଆପଣଙ୍କ ରାଶି ଉପରେ ସାଢ଼େସାତୀର ପ୍ରଭାବ ନାହିଁ। ଉନ୍ନତିର ଅନୁକୂଳ ସମୟ।' },
    remedy: {
      en: 'Light a mustard oil lamp under a Peepal tree on Saturdays and recite Dasharatha Shani Stotra.',
      hi: 'शनिवार की संध्या पीपल के वृक्ष के नीचे सरसों के तेल का दीपक प्रज्वलित करें एवं दशरथकृत शनि स्तोत्र का पाठ करें।',
      or: 'ଶନିବାର ସନ୍ଧ୍ୟାରେ ଅଶ୍ୱତ୍ଥ ବୃକ୍ଷ ମୂଳେ ରାଶିତେଲର ଦୀପ ଦିଅନ୍ତୁ ଓ ଦଶରଥ ଶନି ସ୍ତୋତ୍ର ପାଠ କରନ୍ତୁ।'
    }
  };

  return {
    yogas,
    kalaSarpa,
    manglik,
    sadeSati
  };
}
