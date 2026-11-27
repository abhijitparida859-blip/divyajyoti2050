import { PlanetName, PlanetPosition, BhavaCuspInfo, BhavaChalitData } from '../../types/jataka';
import { ZODIAC_SIGNS } from './kundali_engine';
import { normalizeDegrees } from '../astronomy/ephemeris';

function circularMidpoint(a: number, b: number): number {
  const diff = normalizeDegrees(b - a);
  return normalizeDegrees(a + diff / 2);
}

/**
 * Computes Sripati Bhava Sphuta cusps when Sidereal Midheaven (MC / Dashama Madhya) is supplied;
 * falls back to Equal-House Bhava Chalit (30° intervals around Ascendant) when MC is omitted.
 */
export function calculateBhavaChalit(
  ascendantDegree: number,
  planets: Record<PlanetName, PlanetPosition>,
  mcSiderealDegree?: number
): BhavaChalitData {
  const cusps: BhavaCuspInfo[] = [];
  const shiftedPlanets: BhavaChalitData['shiftedPlanets'] = [];

  const h1 = normalizeDegrees(ascendantDegree);
  let madhyas: number[];

  if (mcSiderealDegree !== undefined && Number.isFinite(mcSiderealDegree)) {
    const h10 = normalizeDegrees(mcSiderealDegree);
    const h7 = normalizeDegrees(h1 + 180);
    const h4 = normalizeDegrees(h10 + 180);

    // Quadrant trisection (Sripati / Porphyry): H1->H4 and H4->H7
    const arc1to4 = normalizeDegrees(h4 - h1);
    const arc4to7 = normalizeDegrees(h7 - h4);

    // Guard against degenerate polar quadrants (< 15° or > 165°)
    if (arc1to4 >= 15 && arc1to4 <= 165 && arc4to7 >= 15 && arc4to7 <= 165) {
      const h2 = normalizeDegrees(h1 + arc1to4 / 3);
      const h3 = normalizeDegrees(h1 + (2 * arc1to4) / 3);
      const h5 = normalizeDegrees(h4 + arc4to7 / 3);
      const h6 = normalizeDegrees(h4 + (2 * arc4to7) / 3);
      const h8 = normalizeDegrees(h2 + 180);
      const h9 = normalizeDegrees(h3 + 180);
      const h11 = normalizeDegrees(h5 + 180);
      const h12 = normalizeDegrees(h6 + 180);
      madhyas = [h1, h2, h3, h4, h5, h6, h7, h8, h9, h10, h11, h12];
    } else {
      madhyas = Array.from({ length: 12 }, (_, idx) => normalizeDegrees(h1 + idx * 30));
    }
  } else {
    madhyas = Array.from({ length: 12 }, (_, idx) => normalizeDegrees(h1 + idx * 30));
  }

  // Raw Sandhi bounds (midpoint between adjacent Bhava Madhyas) for exact gapless assignment
  const rawBounds: { arambha: number; anta: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const prevMadhya = madhyas[(i + 11) % 12];
    const currMadhya = madhyas[i];
    const nextMadhya = madhyas[(i + 1) % 12];
    const arambha = circularMidpoint(prevMadhya, currMadhya);
    const anta = circularMidpoint(currMadhya, nextMadhya);
    rawBounds.push({ arambha, anta });

    const signIdx = Math.floor(currMadhya / 30) % 12;
    cusps.push({
      houseNumber: i + 1,
      bhavaArambha: Math.round(arambha * 100) / 100,
      bhavaMadhya: Math.round(currMadhya * 100) / 100,
      bhavaAnta: Math.round(anta * 100) / 100,
      sign: ZODIAC_SIGNS[signIdx],
      signIndex: signIdx,
      planetsInBhava: []
    });
  }

  // Assign planets to Bhava Chalit using exact floating-point Sandhi bounds
  for (const [pName, pPos] of Object.entries(planets)) {
    const p = pName as PlanetName;
    const long = normalizeDegrees(pPos.longitude);

    let assignedBhava = 1;
    for (let i = 0; i < 12; i++) {
      const { arambha, anta } = rawBounds[i];
      const inBounds = arambha < anta
        ? (long >= arambha && long < anta)
        : (long >= arambha || long < anta);

      if (inBounds) {
        assignedBhava = i + 1;
        break;
      }
    }

    cusps[assignedBhava - 1].planetsInBhava.push(p);

    if (assignedBhava !== pPos.house) {
      shiftedPlanets.push({
        planet: p,
        rashiHouse: pPos.house,
        chalitHouse: assignedBhava
      });
    }
  }

  return {
    cusps,
    shiftedPlanets
  };
}
