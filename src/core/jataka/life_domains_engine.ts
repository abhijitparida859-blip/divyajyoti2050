import { PlanetName, PlanetPosition, HouseInfo, DashaPeriod, ComprehensiveLifeDomainsData, DomainPredictionItem } from '../../types/jataka';
import { RASHI_LORDS } from './kundali_engine';
import { getLocalizedPlanet } from './jataka_localization';

function computeDynamicMilestones(
  keyPlanets: PlanetName[],
  dashas?: DashaPeriod[],
  birthDate?: Date,
  fallbackAges: number[] = [24, 30, 36, 42]
): number[] {
  if (!dashas || !birthDate || dashas.length === 0) return fallbackAges;
  const birthMs = birthDate.getTime();
  const MS_PER_YEAR = 365.2425 * 86400000;
  const ages = new Set<number>();

  for (const md of dashas) {
    const mdStart = typeof md.startMs === 'number' ? md.startMs : Date.parse(md.startDate + 'T00:00:00Z');
    const mdAge = Math.round((mdStart - birthMs) / MS_PER_YEAR);
    if (keyPlanets.includes(md.planet) && mdAge >= 16 && mdAge <= 76) {
      ages.add(mdAge);
    }
    for (const ad of md.subDashas ?? []) {
      if (keyPlanets.includes(ad.planet) || keyPlanets.includes(md.planet)) {
        const adStart = typeof ad.startMs === 'number' ? ad.startMs : Date.parse(ad.startDate + 'T00:00:00Z');
        const adAge = Math.round((adStart - birthMs) / MS_PER_YEAR);
        if (adAge >= 18 && adAge <= 72 && keyPlanets.includes(ad.planet)) {
          ages.add(adAge);
        }
      }
    }
  }

  const sorted = Array.from(ages).sort((a, b) => a - b);
  if (sorted.length < 3) return fallbackAges;
  // Pick up to 5 well-spaced milestone ages
  const picked: number[] = [];
  for (const a of sorted) {
    if (picked.length === 0 || a - picked[picked.length - 1] >= 3) {
      picked.push(a);
    }
    if (picked.length >= 5) break;
  }
  return picked.length >= 2 ? picked : fallbackAges;
}

export function calculateComprehensiveLifeDomains(
  typedPlanets: Record<PlanetName, PlanetPosition>,
  houses: HouseInfo[],
  ascSignIndex: number,
  sarvashtakavarga: number[],
  dashas?: DashaPeriod[],
  birthDate?: Date,
  gender: string = 'male'
): ComprehensiveLifeDomainsData {
  const domains: DomainPredictionItem[] = [];
  const pEn = (p: PlanetName) => getLocalizedPlanet(p, 'en');
  const pHi = (p: PlanetName) => getLocalizedPlanet(p, 'hi');
  const pOr = (p: PlanetName) => getLocalizedPlanet(p, 'or');

  // Helper to get house lord
  const getHouseLord = (hNum: number): PlanetName => {
    const sign = houses[hNum - 1]?.sign || 'Mesha';
    return RASHI_LORDS[sign];
  };

  // Helper to calculate rating (1 to 5) based on SAV and Lord placement
  const getDomainScore = (hNum: number, primaryPlanet: PlanetName): number => {
    const signIdx = (ascSignIndex + hNum - 1) % 12;
    const sav = sarvashtakavarga[signIdx] || 28;
    const lord = getHouseLord(hNum);
    const lordDignity = typedPlanets[lord]?.dignity || 'Neutral';
    const planetDignity = typedPlanets[primaryPlanet]?.dignity || 'Neutral';

    let score = 3;
    if (sav >= 32) score += 1;
    if (sav < 25) score -= 1;
    if (lordDignity === 'Exalted' || lordDignity === 'Own' || lordDignity === 'Moolatrikona') score += 1;
    if (planetDignity === 'Exalted' || planetDignity === 'Own' || planetDignity === 'Moolatrikona') score += 1;
    if (lordDignity === 'Debilitated' || planetDignity === 'Debilitated') score -= 1;

    return Math.max(1, Math.min(5, score));
  };

  // 1. Career & Professional Legacy
  const careerScore = getDomainScore(10, 'Surya');
  const careerLord = getHouseLord(10);
  const careerTone = careerScore >= 4
    ? {
        en: 'Strong karmic configurations confer natural administrative resilience, executive authority, and sustained recognition.',
        hi: 'प्रबल कर्मयोग के कारण प्रशासनिक क्षमता, नेतृत्व और दीर्घकालिक ख्याति के उत्तम योग हैं।',
        or: 'ବଳବାନ କର୍ମଯୋଗ ଯୋଗୁଁ ଉତ୍ତମ ନେତୃତ୍ୱ, ପ୍ରଶାସନିକ ଦକ୍ଷତା ଓ ଦୀର୍ଘସ୍ଥାୟୀ ପ୍ରତିଷ୍ଠା ପ୍ରାପ୍ତ ହେବ।'
      }
    : careerScore <= 2
      ? {
          en: 'Professional growth matures through steady patience, upskilling, and disciplined perseverance over early hurdles.',
          hi: 'प्रारंभिक चुनौतियों के बाद धैर्य, कौशल विकास और अनुशासित परिश्रम से करियर में ठोस सफलता मिलेगी।',
          or: 'ପ୍ରାରମ୍ଭିକ ପରୀକ୍ଷା ପରେ ଧୈର୍ଯ୍ୟ, ଦକ୍ଷତା ବୃଦ୍ଧି ଓ ନିଷ୍ଠାପର ପରିଶ୍ରମ ଦ୍ୱାରା କର୍ମକ୍ଷେତ୍ରରେ ସଫଳତା ମିଳିବ।'
        }
      : {
          en: 'Balanced karmic promise rewards consistent leadership in management, engineering, advisory, or independent enterprise.',
          hi: 'संतुलित कर्म योग प्रबंधन, तकनीक, परामर्श अथवा स्वतंत्र व्यवसाय में निरंतर उन्नति प्रदान करेगा।',
          or: 'ସନ୍ତୁଳିତ କର୍ମଯୋଗ ପ୍ରବନ୍ଧନ, ବୈଷୟିକ ବିଦ୍ୟା, ପରାମର୍ଶ କିମ୍ବା ସ୍ୱାଧୀନ ବ୍ୟବସାୟରେ ନିରନ୍ତର ଉନ୍ନତି ଦେବ।'
        };
  domains.push({
    domainId: 'career',
    title: { en: 'Career & Professional Eminence', hi: 'आजीविका, पद एवं प्रतिष्ठा', or: 'କର୍ମ, ପଦବୀ ଓ ଆଜୀବିକା' },
    keyPlanets: [careerLord, 'Surya', 'Shani'],
    auspiciousHouses: [1, 10, 11],
    rating: careerScore,
    analysis: {
      en: `10th house is governed by ${pEn(careerLord)}. ${careerTone.en}`,
      hi: `दशम भाव के अधिपति ${pHi(careerLord)} हैं। ${careerTone.hi}`,
      or: `୧୦ମ ଭାବର ଅଧିପତି ${pOr(careerLord)} ଅଟନ୍ତି। ${careerTone.or}`
    },
    milestoneYears: computeDynamicMilestones([careerLord, 'Surya', 'Shani'], dashas, birthDate, [24, 28, 32, 36, 42]),
    strategicRemedy: {
      en: 'Honor the rising Sun with Arghya and maintain uncompromising professional ethics.',
      hi: 'प्रातःकाल सूर्य को तांबे के लोटे से जल अर्पित करें और कार्यस्थल पर सत्यनिष्ठा बनाए रखें।',
      or: 'ପ୍ରାତଃ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳଦାନ କରନ୍ତୁ ଏବଂ କର୍ମକ୍ଷେତ୍ରରେ ସର୍ବଦା ନୈତିକତା ବଜାୟ ରଖନ୍ତୁ।'
    }
  });

  // 2. Wealth & Financial Prosperity
  const wealthScore = getDomainScore(2, 'Guru');
  const wealthLord = getHouseLord(2);
  const gainsLord = getHouseLord(11);
  const wealthTone = wealthScore >= 4
    ? {
        en: 'Favorable Dhana strength supports expanding reserves, property acquisitions, and compounding long-term prosperity.',
        hi: 'उत्तम धनयोग के कारण भूमि, दीर्घकालीन निवेश एवं व्यापार से सशक्त आर्थिक विस्तार होगा।',
        or: 'ଉତ୍ତମ ଧନଯୋଗ ଯୋଗୁଁ ଭୂସମ୍ପତ୍ତି, ଦୀର୍ଘମିଆଦୀ ନିବେଶ ଓ ବ୍ୟବସାୟରୁ ପ୍ରଚୁର ଆର୍ଥିକ ସମୃଦ୍ଧି ଘଟିବ।'
      }
    : wealthScore <= 2
      ? {
          en: 'Avoid speculative impulses; structured savings, conservative budgeting, and steady compounding build lasting security.',
          hi: 'आकस्मिक जोखिम से बचें; नियमित बचत व सुयोजित बजट से स्थायी आर्थिक सुरक्षा निर्मित होगी।',
          or: 'ଅତ୍ୟଧିକ ଆର୍ଥିକ ବିପଦରୁ ଦୂରେଇ ରୁହନ୍ତୁ; ସୁଚିନ୍ତିତ ସଞ୍ଚୟ ଓ ଯୋଜନାବଦ୍ଧ ନିବେଶ ଦ୍ୱାରା ଧନ ସ୍ଥିର ରହିବ।'
        }
      : {
          en: 'Reliable revenue streams develop steadily through disciplined savings, property, and diversified enterprise.',
          hi: 'नियमित बचत, भूमि और संतुलित निवेश से स्थिर आर्थिक उन्नति प्राप्त होगी।',
          or: 'ନିୟମିତ ସଞ୍ଚୟ, ଜମିବାଡ଼ି ଓ ସୁଚିନ୍ତିତ ନିବେଶ ଦ୍ୱାରା ସ୍ଥିର ଧନବୃଦ୍ଧି ଘଟିବ।'
        };
  domains.push({
    domainId: 'wealth',
    title: { en: 'Wealth, Assets & Financial Expansion', hi: 'धन, समृद्धि एवं संचित पूंजी', or: 'ଧନ, ସମ୍ପତ୍ତି ଓ ଆର୍ଥିକ ସମୃଦ୍ଧି' },
    keyPlanets: [wealthLord, gainsLord, 'Guru', 'Shukra'],
    auspiciousHouses: [2, 11, 4],
    rating: wealthScore,
    analysis: {
      en: `2nd House ruled by ${pEn(wealthLord)} and 11th House ruled by ${pEn(gainsLord)}. ${wealthTone.en}`,
      hi: `द्वितीय भाव के स्वामी ${pHi(wealthLord)} और एकादश भाव के स्वामी ${pHi(gainsLord)} हैं। ${wealthTone.hi}`,
      or: `୨ୟ ଭାବପତି ${pOr(wealthLord)} ଓ ୧୧ଶ ଭାବପତି ${pOr(gainsLord)} ଅଟନ୍ତି। ${wealthTone.or}`
    },
    milestoneYears: computeDynamicMilestones([wealthLord, gainsLord, 'Guru'], dashas, birthDate, [25, 29, 34, 41, 48]),
    strategicRemedy: {
      en: 'Chant Kanakadhara Stotra on Fridays and cultivate compassionate charity.',
      hi: 'शुक्रवार को कनकधारा स्तोत्र का पाठ करें और अन्न दान करें।',
      or: 'ଶୁକ୍ରବାର ଦିନ କନକଧାରା ସ୍ତୋତ୍ର ପାଠ କରନ୍ତୁ ଓ ଦରିଦ୍ରଙ୍କୁ ଅନ୍ନଦାନ କରନ୍ତୁ।'
    }
  });

  // 3. Marriage & Harmonious Relationships
  const marriageScore = getDomainScore(7, 'Shukra');
  const marriageLord = getHouseLord(7);
  const spouseAdjOr = gender === 'female'
    ? 'ସୁଶୀଳ, ବୁଦ୍ଧିମାନ ଓ ସଂସ୍କାରୀ'
    : gender === 'male'
      ? 'ସୁଶୀଳା, ବୁଦ୍ଧିମତୀ ଓ ସଂସ୍କାରୀ'
      : 'ସୁଶୀଳ, ବୁଦ୍ଧିମାନ ଓ ସଂସ୍କାରୀ';
  domains.push({
    domainId: 'marriage',
    title: { en: 'Marriage, Spouse & Alliances', hi: 'विवाह, जीवनसाथी एवं सामंजस्य', or: 'ବିବାହ, ଜୀବନସାଥୀ ଓ ଦାମ୍ପତ୍ୟ' },
    keyPlanets: [marriageLord, 'Shukra', 'Guru'],
    auspiciousHouses: [7, 2, 4],
    rating: marriageScore,
    analysis: {
      en: `7th house ruled by ${pEn(marriageLord)} ${marriageScore >= 4 ? 'strongly blesses' : marriageScore <= 2 ? 'invites mindful patience for' : 'highlights'} a companion of intellect, refined aesthetics, and loyal family values. Mutual transparency and respect deepen marital contentment.`,
      hi: `सप्तम भाव के स्वामी ${pHi(marriageLord)} बुद्धिमान और सुरुचिपूर्ण जीवनसाथी का संकेत देते हैं। ${marriageScore <= 2 ? 'धैर्य, संवाद और पारस्परिक समझ से दांपत्य संबंध सुदृढ़ होगा।' : 'परस्पर विश्वास और सम्मान से दांपत्य जीवन सुखद रहेगा।'}`,
      or: `୭ମ ଭାବର ଅଧିପତି ${pOr(marriageLord)} ${spouseAdjOr} ଜୀବନସାଥୀଙ୍କ ସୂଚନା ଦିଅନ୍ତି। ${marriageScore <= 2 ? 'ଧୈର୍ଯ୍ୟ, ସ୍ପଷ୍ଟ ବୁଝାମଣା ଓ ପରସ୍ପର ପ୍ରତି ସମ୍ମାନ ଦାମ୍ପତ୍ୟ ଜୀବନକୁ ମଧୁର କରିବ।' : 'ପରସ୍ପର ପ୍ରତି ସମ୍ମାନ ଓ ବିଶ୍ୱାସ ଦ୍ୱାରା ଦାମ୍ପତ୍ୟ ଜୀବନ ସୁଖମୟ ହେବ।'}`
    },
    milestoneYears: computeDynamicMilestones([marriageLord, 'Shukra', 'Guru'], dashas, birthDate, [25, 28, 31, 34]),
    strategicRemedy: {
      en: 'Worship Goddess Lakshmi and Lord Narayan (Vishnu); keep peaceful mutual respect during arguments.',
      hi: 'माता लक्ष्मी और भगवान श्रीनारायण की उपासना करें तथा क्रोध से बचें।',
      or: 'ମାତା ଲକ୍ଷ୍ମୀ ଓ ପ୍ରଭୁ ଶ୍ରୀନାରାୟଣଙ୍କ ଆରାଧନା କରନ୍ତୁ ଏବଂ କ୍ରୋଧରୁ ଦୂରେଇ ରୁହନ୍ତୁ।'
    }
  });

  // 4. Health, Vitality & Longevity
  const healthScore = getDomainScore(1, 'Surya');
  const ascLord = getHouseLord(1);
  domains.push({
    domainId: 'health',
    title: { en: 'Health, Vitality & Physical Longevity', hi: 'आरोग्य, जीवन शक्ति एवं दीर्घायु', or: 'ସ୍ୱାସ୍ଥ୍ୟ, ଶାରୀରିକ ତେଜ ଓ ଆୟୁଷ' },
    keyPlanets: [ascLord, 'Surya', 'Mangala'],
    auspiciousHouses: [1, 5, 9],
    rating: healthScore,
    analysis: {
      en: `Ascendant lord ${pEn(ascLord)} ${healthScore >= 4 ? 'bestows robust recuperative endurance and strong Ojas' : healthScore <= 2 ? 'advises attentive preventative care, rest, and steady sleep hygiene' : 'supports steady physical stamina'}. Balancing metabolism and avoiding overwork preserves vitality.`,
      hi: `लग्नेश ${pHi(ascLord)} ${healthScore <= 2 ? 'नियमित स्वास्थ्य जांच, विश्राम और संतुलित दिनचर्या की सलाह देते हैं।' : 'उत्तम रोग प्रतिरोधक क्षमता प्रदान करते हैं। नियमित दिनचर्या, प्राणायाम और सुपाच्य भोजन से स्वास्थ्य सदा उत्तम रहेगा।'}`,
      or: `ଲଗ୍ନାଧିପତି ${pOr(ascLord)} ${healthScore <= 2 ? 'ନିୟମିତ ସ୍ୱାସ୍ଥ୍ୟ ଯତ୍ନ, ପର୍ଯ୍ୟାପ୍ତ ବିଶ୍ରାମ ଓ ସନ୍ତୁଳିତ ଜୀବନଶୈଳୀ ଅବଲମ୍ବନ କରିବାକୁ ସୂଚିତ କରନ୍ତି।' : 'ଶରୀରରେ ଉତ୍ତମ ରୋଗ ପ୍ରତିରୋଧକ ଶକ୍ତି ପ୍ରଦାନ କରନ୍ତି। ନିୟମିତ ଯୋଗ, ପ୍ରାଣାୟାମ ଓ ସ୍ନିଗ୍ଧ ଆହାର ଦ୍ୱାରା ସ୍ୱାସ୍ଥ୍ୟ ସଦା ଉତ୍ତମ ରହିବ।'}`
    },
    milestoneYears: computeDynamicMilestones([ascLord, 'Surya', 'Shani'], dashas, birthDate, [21, 36, 45, 58, 70]),
    strategicRemedy: {
      en: 'Practice daily Pranayama, consume pure water, and chant Maha Mrityunjaya mantra.',
      hi: 'प्रतिदिन महामृत्युंजय मंत्र का जप करें और नियमित व्यायाम करें।',
      or: 'ନିୟମିତ ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ ଏବଂ ଶୁଦ୍ଧ ଜୀବନଶୈଳୀ ପାଳନ କରନ୍ତୁ।'
    }
  });

  // 5. Higher Intellect & Education
  const eduScore = getDomainScore(5, 'Budha');
  const eduLord = getHouseLord(5);
  domains.push({
    domainId: 'education',
    title: { en: 'Higher Intellect, Wisdom & Learning', hi: 'उच्च विद्या, प्रज्ञा एवं अनुसंधान', or: 'ଉଚ୍ଚ ଶିକ୍ଷା, ପ୍ରଜ୍ଞା ଓ ବୌଦ୍ଧିକ ପ୍ରତିଭା' },
    keyPlanets: [eduLord, 'Budha', 'Guru'],
    auspiciousHouses: [5, 4, 9],
    rating: eduScore,
    analysis: {
      en: `5th house governed by ${pEn(eduLord)} confers sharp analytical grasping power, creative insight, and scholarly depth. ${eduScore >= 4 ? 'Outstanding' : 'Consistent'} prospects for higher degrees, certifications, and specialized mastery.`,
      hi: `पंचम भाव के स्वामी ${pHi(eduLord)} तीव्र बुद्धि और शोध क्षमता प्रदान करते हैं। उच्च शिक्षा, तकनीकी डिग्री और परामर्श में विशेष सफलता मिलेगी।`,
      or: `୫ମ ଭାବପତି ${pOr(eduLord)} ପ୍ରଖର ବୁଦ୍ଧି ଓ ଅନୁସନ୍ଧାନ କ୍ଷମତା ଦିଅନ୍ତି। ଉଚ୍ଚ ଡିଗ୍ରୀ, ବିଦେଶୀ ଶିକ୍ଷା ଓ ବିଶେଷଜ୍ଞ ଜ୍ଞାନ ଅର୍ଜନରେ କୃତିତ୍ୱ ହାସଲ ହେବ।`
    },
    milestoneYears: computeDynamicMilestones([eduLord, 'Budha', 'Guru'], dashas, birthDate, [18, 22, 26, 32]),
    strategicRemedy: {
      en: 'Worship Goddess Saraswati and chant Gayatri Mantra during Brahma Muhurta.',
      hi: 'ब्रह्म मुहूर्त में गायत्री मंत्र का जप करें और मां सरस्वती की वंदना करें।',
      or: 'ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତରେ ଗାୟତ୍ରୀ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ ଓ ମାତା ସରସ୍ୱତୀଙ୍କ ଧ୍ୟାନ କରନ୍ତୁ।'
    }
  });

  // 6. Foreign Travel & Spiritual Moksha
  const spiritScore = getDomainScore(12, 'Ketu');
  const foreignLord = getHouseLord(12);
  domains.push({
    domainId: 'spirituality',
    title: { en: 'Foreign Travels, Pilgrimages & Moksha', hi: 'विदेश यात्रा, तीर्थाटन एवं मोक्ष', or: 'ବିଦେଶ ଯାତ୍ରା, ତୀର୍ଥାଟନ ଓ ମୋକ୍ଷ ସାଧନା' },
    keyPlanets: [foreignLord, 'Ketu', 'Guru'],
    auspiciousHouses: [9, 12, 8],
    rating: spiritScore,
    analysis: {
      en: `12th house governed by ${pEn(foreignLord)} combined with 9th house spiritual connections confirms deep affinity for distant journeys, sacred shrines, and philosophical introspection.`,
      hi: `द्वादश भाव के स्वामी ${pHi(foreignLord)} विदेश यात्राओं और आध्यात्मिक तीर्थाटन का सुंदर योग बनाते हैं। अंतर्मुखी साधना से असीम मानसिक शांति मिलेगी।`,
      or: `୧୨ଶ ଭାବପତି ${pOr(foreignLord)} ବିଦେଶ ଭ୍ରମଣ, ପବିତ୍ର ତୀର୍ଥାଟନ ଓ ଗୂଢ଼ ଆଧ୍ୟାତ୍ମିକ ସାଧନାର ଯୋଗ ସୃଷ୍ଟି କରନ୍ତି। ଈଶ୍ୱର ଚିନ୍ତନ ଦ୍ୱାରା ପରମ ଶାନ୍ତି ମିଳିବ।`
    },
    milestoneYears: computeDynamicMilestones([foreignLord, 'Ketu', 'Guru'], dashas, birthDate, [27, 34, 42, 52, 62]),
    strategicRemedy: {
      en: 'Visit sacred Jyotirlinga / Char Dham / Ishta Devata shrines and support educational or anna-daana charity.',
      hi: 'पावन तीर्थ एवं इष्ट देव के दर्शन करें और अन्नदान व विद्यादान में सहयोग करें।',
      or: 'ପବିତ୍ର ତୀର୍ଥ ଓ ଇଷ୍ଟଦେବଙ୍କ ଦର୍ଶନ କରନ୍ତୁ ଏବଂ ଅନ୍ନଦାନ ଓ ବିଦ୍ୟାଦାନରେ ସହଯୋଗ କରନ୍ତୁ।'
    }
  });

  const topDomain = domains.reduce((best, d) => (d.rating > best.rating ? d : best), domains[0]);

  return {
    domains,
    primeFocusDomain: topDomain.title.en,
    primeFocusDomainLocalized: topDomain.title
  };
}
