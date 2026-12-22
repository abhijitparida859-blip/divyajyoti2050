import { PlanetName, PlanetPosition, HouseInfo, DashaPeriod, ComprehensiveLifeDomainsData, DomainPredictionItem } from '../../types/jataka';
import { RASHI_LORDS } from './kundali_engine';
import { AREA_RULE, houseFacts, type Tri } from './traditionWords';

/** Ages at which a dasha or antardasha of these planets begins: read from the dates, never filled up. */
function dashaStartAges(
  keyPlanets: PlanetName[],
  dashas?: DashaPeriod[],
  birthDate?: Date
): number[] {
  if (!dashas || !birthDate || dashas.length === 0) return [];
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
  // Pick up to 5 well-spaced milestone ages
  const picked: number[] = [];
  for (const a of sorted) {
    if (picked.length === 0 || a - picked[picked.length - 1] >= 3) {
      picked.push(a);
    }
    if (picked.length >= 5) break;
  }
  return picked;
}

export function calculateComprehensiveLifeDomains(
  typedPlanets: Record<PlanetName, PlanetPosition>,
  houses: HouseInfo[],
  ascSignIndex: number,
  sarvashtakavarga: number[],
  dashas?: DashaPeriod[],
  birthDate?: Date
): ComprehensiveLifeDomainsData {
  const domains: DomainPredictionItem[] = [];
  // Helper to get house lord
  const getHouseLord = (hNum: number): PlanetName => {
    const sign = houses[hNum - 1]?.sign || 'Mesha';
    return RASHI_LORDS[sign];
  };

  const facts = (h: number): Tri => houseFacts(h, getHouseLord(h), typedPlanets, houses, sarvashtakavarga, ascSignIndex);
  const join = (...parts: Tri[]): Tri => ({
    en: parts.map((p) => p.en).join(' '),
    hi: parts.map((p) => p.hi).join(' '),
    or: parts.map((p) => p.or).join(' '),
  });
  const uniq = (ps: PlanetName[]) => Array.from(new Set(ps));
  const add = (
    domainId: DomainPredictionItem['domainId'],
    title: Tri,
    readHouses: number[],
    karakas: PlanetName[],
    auspiciousHouses: number[],
    strategicRemedy: Tri
  ) => {
    const keyPlanets = uniq([...readHouses.map(getHouseLord), ...karakas]);
    domains.push({
      domainId,
      title,
      keyPlanets,
      auspiciousHouses,
      analysis: join(...readHouses.map(facts), AREA_RULE[domainId]),
      // Never ages for the body: that would be read as a forecast of illness.
      milestoneYears: domainId === 'health' ? [] : dashaStartAges(keyPlanets, dashas, birthDate),
      strategicRemedy,
    });
  };

  add('career', { en: 'Work & livelihood', hi: 'कर्म व आजीविका', or: 'କର୍ମ ଓ ଆଜୀବିକା' }, [10], ['Surya', 'Shani'], [10], {
    en: 'Water to the rising Sun.',
    hi: 'उगते सूर्य को जल अर्पित करना।',
    or: 'ଉଦୟ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ପଣ।',
  });
  add('wealth', { en: 'Savings & income', hi: 'धन व आय', or: 'ଧନ ଓ ଆୟ' }, [2, 11], ['Guru'], [2, 11], {
    en: 'Lakshmi worship and Kanakadhara Stotra on Fridays.',
    hi: 'शुक्रवार को लक्ष्मी पूजा और कनकधारा स्तोत्र।',
    or: 'ଶୁକ୍ରବାର ଲକ୍ଷ୍ମୀ ପୂଜା ଓ କନକଧାରା ସ୍ତୋତ୍ର।',
  });
  add('marriage', { en: 'Marriage', hi: 'विवाह व जीवनसाथी', or: 'ବିବାହ ଓ ଜୀବନସାଥୀ' }, [7], ['Shukra'], [7], {
    en: 'Worship of Lakshmi and Narayana together.',
    hi: 'लक्ष्मी और नारायण की साथ में पूजा।',
    or: 'ଲକ୍ଷ୍ମୀ ଓ ନାରାୟଣଙ୍କ ଏକତ୍ର ପୂଜା।',
  });
  add('health', { en: 'Body & vitality (tradition)', hi: 'शरीर व जीवन-शक्ति (परंपरा)', or: 'ଶରୀର ଓ ଜୀବନଶକ୍ତି (ପରମ୍ପରା)' }, [1], ['Surya'], [1], {
    en: 'Maha Mrityunjaya Japa.',
    hi: 'महामृत्युंजय मंत्र का जप।',
    or: 'ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର ଜପ।',
  });
  add('education', { en: 'Learning', hi: 'विद्या', or: 'ବିଦ୍ୟା' }, [5, 4], ['Budha', 'Guru'], [4, 5], {
    en: 'Saraswati worship and Gayatri Japa in the early morning.',
    hi: 'सरस्वती वंदना और प्रातः गायत्री जप।',
    or: 'ସରସ୍ୱତୀ ବନ୍ଦନା ଓ ପ୍ରାତଃ ଗାୟତ୍ରୀ ଜପ।',
  });
  add('spirituality', { en: 'Far journeys & Moksha', hi: 'दूर यात्रा व मोक्ष', or: 'ଦୂର ଯାତ୍ରା ଓ ମୋକ୍ଷ' }, [12], ['Ketu'], [12], {
    en: 'Pilgrimage and gifts of food.',
    hi: 'तीर्थ दर्शन और अन्नदान।',
    or: 'ତୀର୍ଥ ଦର୍ଶନ ଓ ଅନ୍ନଦାନ।',
  });

  return { domains };
}
