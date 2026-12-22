import { PlanetName, PlanetPosition, VargaType, VargaInfo, VimsopakaBalaData, PlanetVimsopaka, ShadbalaSummary } from '../../types/jataka';
import { evaluatePlanetSignDignity } from './jataka_localization';
import { relationToSignLord } from './shadbala_engine';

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

// Points of 20 in one varga (Brihat Parashara Hora Shastra 7.21-25): own 20, great friend 18, friend 15,
// neutral 10, enemy 7, great enemy 5. Exaltation counts in full (7.9-12). The friendship is the
// five-fold one of this chart.
const VARGA_POINTS: Record<ReturnType<typeof relationToSignLord>, number> = {
  own: 20, adhiMitra: 18, mitra: 15, sama: 10, shatru: 7, adhiShatru: 5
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
  shadbala: ShadbalaSummary,
  ayanamsha: number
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

      const exalted = evaluatePlanetSignDignity(pName, vargaSignIdx) === 'Exalted';
      const relation = relationToSignLord(pName, vargaSignIdx, (q) => typedPlanets[q].signIndex);
      weightedPoints += (weight * (exalted ? 20 : VARGA_POINTS[relation])) / 20;
    });

    const vimsopakaScore = Math.round(weightedPoints * 10) / 10;

    // Grade
    let vimsopakaGrade: PlanetVimsopaka['vimsopakaGrade'] = 'Madhyama';
    let gradeName = { en: 'Medium', hi: 'मध्यम', or: 'ମଧ୍ୟମ' };

    // Above 15 wholly good, up to 15 middling, up to 10 a little, below 5 none (7.26-27)
    if (vimsopakaScore > 15) {
      vimsopakaGrade = 'Purna';
      gradeName = { en: 'Full', hi: 'पूर्ण', or: 'ପୂର୍ଣ୍ଣ' };
    } else if (vimsopakaScore < 5) {
      vimsopakaGrade = 'Heena';
      gradeName = { en: 'Very low', hi: 'बहुत कम', or: 'ବହୁତ କମ୍' };
    } else if (vimsopakaScore <= 10) {
      vimsopakaGrade = 'Alpa';
      gradeName = { en: 'Low', hi: 'कम', or: 'କମ୍' };
    }

    // Ishta & Kashta Phala calculation (0 to 60)
    // 1. Uchcha Bala (Exaltation distance from debilitation point)
    const exaltLon = EXALTATION_DEGREES[pName] || 0;
    const debilLon = (exaltLon + 180) % 360;
    const distFromDebil = (p.longitude - debilLon + 360) % 360;
    const effectiveDist = distFromDebil > 180 ? 360 - distFromDebil : distFromDebil;
    const uchchaBala = (effectiveDist / 180) * 60; // 0 to 60

    // 2. Chesta: from the Shadbala for Mars to Saturn; for the Sun the arc of (tropical Sun + 3 signs)
    // and for the Moon her distance from the Sun (Brihat Parashara Hora Shastra 28.3-4).
    const third = (deg: number) => { const d = ((deg % 360) + 360) % 360; return (d > 180 ? 360 - d : d) / 3; };
    const chestaBala = pName === 'Surya' ? third(p.longitude + ayanamsha + 90)
      : pName === 'Chandra' ? third(p.longitude - sunLon)
      : shadbala.planets[pName]?.parts.chesta ?? 0;

    // Ishta = half the sum of the two, Kashta = what is left of 60 (28.5-6)
    const ishtaPhala = Math.round(((uchchaBala + chestaBala) / 2) * 10) / 10;
    const kashtaPhala = Math.round((60 - ishtaPhala) * 10) / 10;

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

    // The verses give points to the seven planets; Rahu and Ketu are never named the best.
    if (!node && vimsopakaScore > highestVimScore) {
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
