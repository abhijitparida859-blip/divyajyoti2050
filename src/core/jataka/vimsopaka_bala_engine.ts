import { PlanetName, PlanetPosition, VargaType, VargaInfo, VimsopakaBalaData, PlanetVimsopaka, ShadbalaSummary } from '../../types/jataka';
import { evaluatePlanetSignDignity } from './jataka_localization';

const VARGA_WEIGHTS: Record<VargaType, number> = {
  D1: 3.5,
  D2: 1.0,
  D3: 1.0,
  D4: 0.5,
  D7: 0.5,
  D9: 3.0,
  D10: 0.5,
  D12: 0.5,
  D16: 2.0,
  D20: 0.5,
  D24: 0.5,
  D27: 0.5,
  D30: 1.0,
  D40: 0.5,
  D45: 0.5,
  D60: 4.0
};

// Parashari Vimsopaka ratio per Varga dignity (20/20 = 1.0, 18 = 0.9, 15 = 0.75, 10 = 0.5, 5 = 0.25, 2 = 0.1)
const DIGNITY_TO_VIM_RATIO: Record<PlanetPosition['dignity'], number> = {
  Exalted: 1.0,
  Moolatrikona: 1.0,
  Own: 1.0,
  Friendly: 0.75,
  Neutral: 0.5,
  Enemy: 0.25,
  Debilitated: 0.1
};

// Planetary Exaltation Degrees
const EXALTATION_DEGREES: Record<PlanetName, number> = {
  Surya: 10,       // Mesha 10°
  Chandra: 33,     // Vrishabha 3°
  Mangala: 298,    // Makara 28°
  Budha: 165,      // Kanya 15°
  Guru: 95,        // Karka 5°
  Shukra: 357,     // Meena 27°
  Shani: 200,      // Tula 20°
  Rahu: 45,        // Vrishabha 15°
  Ketu: 225        // Vrischika 15°
};

export function calculateVimsopakaBala(
  typedPlanets: Record<PlanetName, PlanetPosition>,
  vargas: Record<VargaType, VargaInfo>,
  shadbala?: ShadbalaSummary
): VimsopakaBalaData {
  const planets: Record<PlanetName, PlanetVimsopaka> = {} as Record<PlanetName, PlanetVimsopaka>;

  const planetList: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  let highestVimScore = -1;
  let highestVimPlanet: PlanetName = 'Guru';
  let highestIshtaScore = -1;
  let highestIshtaPlanet: PlanetName = 'Guru';

  const sunLon = typedPlanets.Surya?.longitude ?? 0;

  planetList.forEach((pName) => {
    const p = typedPlanets[pName];
    let weightedPoints = 0;

    // Evaluate each planet's actual dignity INSIDE each of the 16 Vargas (D1..D60)
    (Object.keys(vargas) as VargaType[]).forEach((vType) => {
      const vInfo = vargas[vType];
      const weight = VARGA_WEIGHTS[vType] || 0.5;

      let vargaSignIdx = p.signIndex;
      if (vInfo && vInfo.houses) {
        for (const h of vInfo.houses) {
          if (h.planets.includes(pName)) {
            vargaSignIdx = h.signIndex;
            break;
          }
        }
      }

      const vargaDignity = evaluatePlanetSignDignity(
        pName,
        vargaSignIdx,
        vType === 'D1' ? p.degreeInSign : undefined
      );
      const dignityRatio = DIGNITY_TO_VIM_RATIO[vargaDignity] ?? 0.5;
      weightedPoints += weight * dignityRatio;
    });

    const vimsopakaScore = Math.round(weightedPoints * 10) / 10;

    // Grade
    let vimsopakaGrade: 'Purna' | 'Uttama' | 'Madhyama' | 'Heena' = 'Madhyama';
    let gradeName = { en: 'Medium', hi: 'मध्यम', or: 'ମଧ୍ୟମ' };

    if (vimsopakaScore >= 16) {
      vimsopakaGrade = 'Purna';
      gradeName = { en: 'Full', hi: 'पूर्ण', or: 'ପୂର୍ଣ୍ଣ' };
    } else if (vimsopakaScore >= 12) {
      vimsopakaGrade = 'Uttama';
      gradeName = { en: 'Good', hi: 'उत्तम', or: 'ଉତ୍ତମ' };
    } else if (vimsopakaScore < 8) {
      vimsopakaGrade = 'Heena';
      gradeName = { en: 'Low', hi: 'कम', or: 'କମ୍' };
    }

    // Ishta & Kashta Phala calculation (0 to 60)
    // 1. Uchcha Bala (Exaltation distance from debilitation point)
    const exaltLon = EXALTATION_DEGREES[pName] || 0;
    const debilLon = (exaltLon + 180) % 360;
    const distFromDebil = (p.longitude - debilLon + 360) % 360;
    const effectiveDist = distFromDebil > 180 ? 360 - distFromDebil : distFromDebil;
    const uchchaBala = (effectiveDist / 180) * 60; // 0 to 60

    // 2. Real Chesta Bala from Shadbala (or solar elongation fallback for Rahu/Ketu)
    let chestaBala = shadbala?.planets?.[pName]?.chestaBala;
    if (chestaBala === undefined) {
      const sunDist = Math.abs((p.longitude - sunLon + 360) % 360);
      const effSunDist = sunDist > 180 ? 360 - sunDist : sunDist;
      chestaBala = p.isRetrograde ? 54 : Math.round((effSunDist / 180) * 45 + 15);
    }
    chestaBala = Math.max(0, Math.min(60, chestaBala));

    // Parashari formula: Ishta = sqrt(Uchcha * Chesta), Kashta = sqrt((60 - Uchcha) * (60 - Chesta))
    const ishtaPhala = Math.round(Math.sqrt(Math.max(0, uchchaBala * chestaBala)) * 10) / 10;
    const kashtaPhala = Math.round(Math.sqrt(Math.max(0, (60 - uchchaBala) * (60 - chestaBala))) * 10) / 10;

    // Ishta and Kashta come from Uchcha and Chesta Bala, which the books give for the seven planets only.
    const node = pName === 'Rahu' || pName === 'Ketu';
    let sigEn = `Vimsopaka Bala ${vimsopakaScore} of 20: ${gradeName.en}.`;
    let sigHi = `विंशोपक बल 20 में से ${vimsopakaScore}: ${gradeName.hi}।`;
    let sigOr = `ବିଂଶୋପକ ବଳ 20ରୁ ${vimsopakaScore}: ${gradeName.or}।`;
    if (!node) {
      const more = ishtaPhala >= kashtaPhala;
      sigEn += more ? ' Ishta is more than Kashta: tradition calls the dasha of such a planet easier.' : ' Kashta is more than Ishta: tradition calls the dasha of such a planet one of effort and patience.';
      sigHi += more ? ' इष्ट, कष्ट से अधिक है: परंपरा में ऐसे ग्रह की दशा सहज मानी जाती है।' : ' कष्ट, इष्ट से अधिक है: परंपरा में ऐसे ग्रह की दशा परिश्रम और धैर्य की मानी जाती है।';
      sigOr += more ? ' ଇଷ୍ଟ, କଷ୍ଟଠାରୁ ଅଧିକ: ପରମ୍ପରାରେ ଏପରି ଗ୍ରହର ଦଶା ସହଜ ମାନନ୍ତି।' : ' କଷ୍ଟ, ଇଷ୍ଟଠାରୁ ଅଧିକ: ପରମ୍ପରାରେ ଏପରି ଗ୍ରହର ଦଶା ପରିଶ୍ରମ ଓ ଧୈର୍ଯ୍ୟର ମାନନ୍ତି।';
    } else {
      sigEn += ' Ishta and Kashta are worked out for the seven planets only.';
      sigHi += ' इष्ट और कष्ट केवल सात ग्रहों के निकाले जाते हैं।';
      sigOr += ' ଇଷ୍ଟ ଓ କଷ୍ଟ କେବଳ ସାତ ଗ୍ରହଙ୍କର ବାହାର କରାଯାଏ।';
    }

    planets[pName] = {
      planet: pName,
      vimsopakaScore,
      vimsopakaGrade,
      gradeName,
      ishtaPhala,
      kashtaPhala,
      significance: {
        en: sigEn,
        hi: sigHi,
        or: sigOr
      }
    };

    if (vimsopakaScore > highestVimScore) {
      highestVimScore = vimsopakaScore;
      highestVimPlanet = pName;
    }
    if (!node && ishtaPhala > highestIshtaScore) {
      highestIshtaScore = ishtaPhala;
      highestIshtaPlanet = pName;
    }
  });

  return {
    planets,
    highestVimsopakaPlanet: highestVimPlanet,
    highestIshtaPlanet: highestIshtaPlanet
  };
}
