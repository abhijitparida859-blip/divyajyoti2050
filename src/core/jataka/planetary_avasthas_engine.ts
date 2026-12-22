import { PlanetName, PlanetPosition, PlanetAvastha, PlanetaryAvasthasData } from '../../types/jataka';
import { getLocalizedPlanet } from './jataka_localization';

export const FRUIT_SHARE: Record<'Bala' | 'Kumara' | 'Yuva' | 'Vriddha' | 'Mrita', { en: string; hi: string; or: string }> = {
  Bala: { en: 'a quarter', hi: 'एक चौथाई', or: 'ଏକ ଚତୁର୍ଥାଂଶ' },
  Kumara: { en: 'half', hi: 'आधा', or: 'ଅଧା' },
  Yuva: { en: 'the full share', hi: 'पूरा', or: 'ପୂରା' },
  Vriddha: { en: 'very little', hi: 'बहुत कम', or: 'ବହୁତ କମ୍' },
  Mrita: { en: 'none', hi: 'कोई नहीं', or: 'କିଛି ନାହିଁ' },
};

export function calculatePlanetaryAvasthas(
  typedPlanets: Record<PlanetName, PlanetPosition>
): PlanetaryAvasthasData {
  const avasthas: Record<PlanetName, PlanetAvastha> = {} as Record<PlanetName, PlanetAvastha>;

  (Object.keys(typedPlanets) as PlanetName[]).forEach((pName) => {
    const p = typedPlanets[pName];
    const degInSign = p.degreeInSign;
    const isOddSign = p.signIndex % 2 === 0; // 0-based: 0 (Mesha, odd), 2 (Mithuna, odd), etc.

    // 1. Baladi Avastha
    let baladiAvastha: 'Bala' | 'Kumara' | 'Yuva' | 'Vriddha' | 'Mrita' = 'Yuva';
    let baladiName = { en: 'Yuva (Adult / Prime)', hi: 'युवा अवस्था (पूर्ण फल)', or: 'ଯୁବା ଅବସ୍ଥା (ପୂର୍ଣ୍ଣ ଫଳ)' };
    let fruitPercentage = 100;

    const spanIdx = Math.min(4, Math.floor(degInSign / 6));

    if (isOddSign) {
      if (spanIdx === 0) {
        baladiAvastha = 'Bala';
        baladiName = { en: 'Bala (Infant State)', hi: 'बाल्यावस्था (चौथाई फल)', or: 'ବାଲ୍ୟାବସ୍ଥା (ଚତୁର୍ଥାଂଶ ଫଳ)' };
        fruitPercentage = 25;
      } else if (spanIdx === 1) {
        baladiAvastha = 'Kumara';
        baladiName = { en: 'Kumara (Adolescent State)', hi: 'कुमारावस्था (आधा फल)', or: 'କୁମାରାବସ୍ଥା (ଅଧା ଫଳ)' };
        fruitPercentage = 50;
      } else if (spanIdx === 2) {
        baladiAvastha = 'Yuva';
        baladiName = { en: 'Yuva (Prime Adult State)', hi: 'युवावस्था (पूरा फल)', or: 'ଯୁବାବସ୍ଥା (ପୂରା ଫଳ)' };
        fruitPercentage = 100;
      } else if (spanIdx === 3) {
        baladiAvastha = 'Vriddha';
        baladiName = { en: 'Vriddha (Elderly State)', hi: 'वृद्धावस्था (बहुत कम फल)', or: 'ବୃଦ୍ଧାବସ୍ଥା (ବହୁତ କମ୍ ଫଳ)' };
        fruitPercentage = 10;
      } else {
        baladiAvastha = 'Mrita';
        baladiName = { en: 'Mrita (Dormant State)', hi: 'मृतावस्था (फल नहीं)', or: 'ମୃତାବସ୍ଥା (ଫଳ ନାହିଁ)' };
        fruitPercentage = 0;
      }
    } else {
      // Even Sign: reversed progression
      if (spanIdx === 0) {
        baladiAvastha = 'Mrita';
        baladiName = { en: 'Mrita (Dormant State)', hi: 'मृतावस्था (फल नहीं)', or: 'ମୃତାବସ୍ଥା (ଫଳ ନାହିଁ)' };
        fruitPercentage = 0;
      } else if (spanIdx === 1) {
        baladiAvastha = 'Vriddha';
        baladiName = { en: 'Vriddha (Elderly State)', hi: 'वृद्धावस्था (बहुत कम फल)', or: 'ବୃଦ୍ଧାବସ୍ଥା (ବହୁତ କମ୍ ଫଳ)' };
        fruitPercentage = 10;
      } else if (spanIdx === 2) {
        baladiAvastha = 'Yuva';
        baladiName = { en: 'Yuva (Prime Adult State)', hi: 'युवावस्था (पूरा फल)', or: 'ଯୁବାବସ୍ଥା (ପୂରା ଫଳ)' };
        fruitPercentage = 100;
      } else if (spanIdx === 3) {
        baladiAvastha = 'Kumara';
        baladiName = { en: 'Kumara (Adolescent State)', hi: 'कुमारावस्था (आधा फल)', or: 'କୁମାରାବସ୍ଥା (ଅଧା ଫଳ)' };
        fruitPercentage = 50;
      } else {
        baladiAvastha = 'Bala';
        baladiName = { en: 'Bala (Infant State)', hi: 'बाल्यावस्था (चौथाई फल)', or: 'ବାଲ୍ୟାବସ୍ଥା (ଚତୁର୍ଥାଂଶ ଫଳ)' };
        fruitPercentage = 25;
      }
    }

    // 2. Deeptadi Avastha (Radiance & Mood)
    let deeptadiAvastha: 'Deepta' | 'Swastha' | 'Mudita' | 'Shanta' | 'Dina' | 'Vikala' | 'Khala' = 'Shanta';
    let deeptadiName = { en: 'Shanta (Peaceful / Neutral)', hi: 'शान्त (संतुलित प्रभाव)', or: 'ଶାନ୍ତ (ସନ୍ତୁଳିତ ପ୍ରଭାବ)' };

    if (p.isCombust && pName !== 'Surya') {
      deeptadiAvastha = 'Vikala';
      deeptadiName = { en: 'Vikala (Combust / Agitated)', hi: 'विकल (अस्त / व्यथित)', or: 'ବିକଳ (ଅସ୍ତ / ବ୍ୟଥିତ)' };
    } else if (p.dignity === 'Exalted') {
      deeptadiAvastha = 'Deepta';
      deeptadiName = { en: 'Deepta (Luminous / Exalted)', hi: 'दीप्त (प्रदीप्त / उच्च)', or: 'ଦୀପ୍ତ (ପ୍ରଦୀପ୍ତ / ଉଚ୍ଚ)' };
    } else if (p.dignity === 'Own' || p.dignity === 'Moolatrikona') {
      deeptadiAvastha = 'Swastha';
      deeptadiName = { en: 'Swastha (Content / In Own Sign)', hi: 'स्वस्थ (संतुष्ट / स्वगृही)', or: 'ସ୍ୱସ୍ଥ (ସନ୍ତୁଷ୍ଟ / ସ୍ୱକ୍ଷେତ୍ରୀ)' };
    } else if (p.dignity === 'Friendly') {
      deeptadiAvastha = 'Mudita';
      deeptadiName = { en: 'Mudita (Joyful / In Friendly Sign)', hi: 'मुदित (हर्षित / मित्रगृही)', or: 'ମୁଦିତ (ଆନନ୍ଦିତ / ମିତ୍ରକ୍ଷେତ୍ରୀ)' };
    } else if (p.dignity === 'Debilitated') {
      deeptadiAvastha = 'Khala';
      deeptadiName = { en: 'Khala (Distressed / Debilitated)', hi: 'खल (नीच / कष्टप्रद)', or: 'ଖଳ (ନୀଚ / କଷ୍ଟପ୍ରଦ)' };
    } else if (p.dignity === 'Enemy') {
      deeptadiAvastha = 'Dina';
      deeptadiName = { en: 'Dina (Anxious / In Enemy Sign)', hi: 'दीन (चिंतित / शत्रुगृही)', or: 'ଦୀନ (ଚିନ୍ତିତ / ଶତ୍ରୁକ୍ଷେତ୍ରୀ)' };
    }

    // 3. Jagradadi Avastha (Awakening / Consciousness — governed by sign dignity per BPHS Ch. 45)
    let jagradadiAvastha: 'Jagrata' | 'Swapna' | 'Sushupti' = 'Swapna';
    let jagradadiName = { en: 'Swapna (Dreaming)', hi: 'स्वप्न अवस्था', or: 'ସ୍ୱପ୍ନ ଅବସ୍ଥା' };

    if (['Exalted', 'Moolatrikona', 'Own'].includes(p.dignity)) {
      jagradadiAvastha = 'Jagrata';
      jagradadiName = { en: 'Jagrata (Awake)', hi: 'जाग्रत अवस्था', or: 'ଜାଗ୍ରତ ଅବସ୍ଥା' };
    } else if (['Debilitated', 'Enemy'].includes(p.dignity)) {
      jagradadiAvastha = 'Sushupti';
      jagradadiName = { en: 'Sushupti (Deep Sleep / Dormant)', hi: 'सुषुप्ति अवस्था (सुप्त / विश्रामरत)', or: 'ସୁଷୁପ୍ତି ଅବସ୍ଥା (ସୁପ୍ତ / ବିଶ୍ରାମରତ)' };
    }

    // Multilingual Interpretation using localized planet names
    const pEn = getLocalizedPlanet(pName, 'en');
    const pHi = getLocalizedPlanet(pName, 'hi');
    const pOr = getLocalizedPlanet(pName, 'or');
    // Share of results by Baladi state: Bala a quarter, Kumara half, Yuva full, Vriddha very little, Mrita none
    // (BPHS ch. 45, as summed up on astrobix.com "Baladi Avasthas").
    const share = FRUIT_SHARE[baladiAvastha];
    const none = baladiAvastha === 'Mrita';
    const interpEn = `${pEn} is in ${baladiName.en.split(' (')[0]}: by tradition it gives ${share.en} of its results. ${deeptadiName.en.split(' (')[0]} and ${jagradadiName.en.split(' (')[0]} are its other two states.`;
    const interpHi = `${pHi} ${baladiName.hi.split(' (')[0]} में है: परंपरा के अनुसार यह ${none ? 'कोई फल नहीं देता' : `अपना ${share.hi} फल देता है`}। इसकी दूसरी दो अवस्थाएँ ${deeptadiName.hi.split(' (')[0]} और ${jagradadiName.hi.split(' (')[0]} हैं।`;
    const interpOr = `${pOr} ${baladiName.or.split(' (')[0]}ରେ ଅଛନ୍ତି: ପରମ୍ପରା ଅନୁସାରେ ଏହା ${none ? 'କୌଣସି ଫଳ ଦିଏ ନାହିଁ' : `ନିଜର ${share.or} ଫଳ ଦିଏ`}। ଏହାର ଅନ୍ୟ ଦୁଇ ଅବସ୍ଥା ${deeptadiName.or.split(' (')[0]} ଓ ${jagradadiName.or.split(' (')[0]}।`;

    avasthas[pName] = {
      planet: pName,
      baladiAvastha,
      baladiName,
      fruitPercentage,
      deeptadiAvastha,
      deeptadiName,
      jagradadiAvastha,
      jagradadiName,
      interpretation: {
        en: interpEn,
        hi: interpHi,
        or: interpOr
      }
    };
  });

  return { avasthas };
}
