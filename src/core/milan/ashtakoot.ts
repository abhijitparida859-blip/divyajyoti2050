import { KootaResult, KundaliMilanResult } from '../../types/milan';
import { calculateMangalDosha } from './mangal_dosha';

// 27 Nakshatras Gana mapping (0: Deva, 1: Manushya, 2: Rakshasa)
const NAKSHATRA_GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
];

// 27 Nakshatras Nadi mapping (0: Aadi, 1: Madhya, 2: Antya)
const NAKSHATRA_NADI = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];

// Authentic 27 Nakshatras Yoni mapping (14 animal types)
const NAKSHATRA_YONI = [
  0, 1, 2, 3, 3, 4, 5, 2, 5,
  6, 6, 7, 8, 9, 8, 9, 10, 10,
  4, 11, 12, 11, 13, 0, 13, 7, 1,
];

const YONI_MATRIX: number[][] = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

// Varna of 12 Zodiac signs: 0: Brahmana(Water), 1: Kshatriya(Fire), 2: Vaishya(Earth), 3: Shudra(Air)
const SIGN_VARNA = [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0];

// Sign Vashya group (sign-level fallback: 0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta)
const SIGN_VASHYA = [0, 0, 1, 2, 3, 1, 1, 4, 1, 2, 1, 2];
const VASHYA_MATRIX: number[][] = [
  [2.0, 1.0, 1.0, 0.0, 1.0],
  [1.0, 2.0, 0.5, 0.0, 1.0],
  [1.0, 0.5, 2.0, 1.0, 1.0],
  [0.0, 0.0, 1.0, 2.0, 0.0],
  [1.0, 1.0, 1.0, 0.0, 2.0],
];

const SIGN_LORDS = ['Mangala', 'Shukra', 'Budha', 'Chandra', 'Surya', 'Budha', 'Shukra', 'Mangala', 'Guru', 'Shani', 'Shani', 'Guru'];
const FRIENDS: Record<string, string[]> = {
  Surya: ['Chandra', 'Mangala', 'Guru'],
  Chandra: ['Surya', 'Budha'],
  Mangala: ['Surya', 'Chandra', 'Guru'],
  Budha: ['Surya', 'Shukra'],
  Guru: ['Surya', 'Chandra', 'Mangala'],
  Shukra: ['Budha', 'Shani'],
  Shani: ['Budha', 'Shukra'],
};
const ENEMIES: Record<string, string[]> = {
  Surya: ['Shukra', 'Shani'],
  Chandra: [],
  Mangala: ['Budha'],
  Budha: ['Chandra'],
  Guru: ['Budha', 'Shukra'],
  Shukra: ['Surya', 'Chandra'],
  Shani: ['Surya', 'Chandra', 'Mangala'],
};

const relStatus = (a: string, b: string): 'friend' | 'enemy' | 'neutral' => {
  if (a === b || FRIENDS[a]?.includes(b)) return 'friend';
  if (ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
};

/**
 * 36-Guna Classical Ashtakoot Matching Engine (authentic BPHS tables).
 */
export function calculateAshtakootMilan(
  groomNakshatraIdx: number, // 0 to 26
  groomSignIdx: number,      // 0 to 11
  brideNakshatraIdx: number, // 0 to 26
  brideSignIdx: number,      // 0 to 11
  groomName: string = 'Groom',
  brideName: string = 'Bride',
  groomMarsHouses: number[] = [],
  brideMarsHouses: number[] = [],
  groomPada?: number,
  bridePada?: number
): KundaliMilanResult {
  const gNak = ((groomNakshatraIdx % 27) + 27) % 27;
  const bNak = ((brideNakshatraIdx % 27) + 27) % 27;
  const gSign = ((groomSignIdx % 12) + 12) % 12;
  const bSign = ((brideSignIdx % 12) + 12) % 12;

  const kootas: KootaResult[] = [];

  // 1. Varna Koota (1 Point)
  const varnaPts = SIGN_VARNA[gSign] <= SIGN_VARNA[bSign] ? 1 : 0;
  kootas.push({
    name: 'Varna',
    obtainedPoints: varnaPts,
    maxPoints: 1,
    description: varnaPts === 1 ? 'Excellent spiritual and ego compatibility' : 'Moderate spiritual harmony',
    status: varnaPts === 1 ? 'excellent' : 'average',
  });

  // 2. Vashya Koota (2 Points)
  const vashyaPts = VASHYA_MATRIX[SIGN_VASHYA[gSign]][SIGN_VASHYA[bSign]];
  kootas.push({
    name: 'Vashya',
    obtainedPoints: vashyaPts,
    maxPoints: 2,
    description: vashyaPts === 2 ? 'Strong mutual attraction and mutual respect' : vashyaPts >= 1 ? 'Balanced mutual influence' : 'Conscious patience helps attraction balance',
    status: vashyaPts >= 1.5 ? 'excellent' : vashyaPts >= 1 ? 'good' : 'average',
  });

  // 3. Tara Koota (3 Points)
  const countBtoG = ((gNak - bNak + 27) % 27) + 1;
  const countGtoB = ((bNak - gNak + 27) % 27) + 1;
  const badTaras = [3, 5, 7];
  const badG = badTaras.includes(countBtoG % 9);
  const badB = badTaras.includes(countGtoB % 9);
  const taraPts = !badG && !badB ? 3 : badG && badB ? 0 : 1.5;
  kootas.push({
    name: 'Tara',
    obtainedPoints: taraPts,
    maxPoints: 3,
    description: taraPts === 3 ? 'Auspicious destiny and health harmony' : taraPts === 1.5 ? 'Average destiny balance' : 'Tara Dosha present',
    status: taraPts === 3 ? 'excellent' : taraPts === 1.5 ? 'average' : 'dosha',
  });

  // 4. Yoni Koota (4 Points)
  const yoniPts = YONI_MATRIX[NAKSHATRA_YONI[gNak]][NAKSHATRA_YONI[bNak]];
  kootas.push({
    name: 'Yoni',
    obtainedPoints: yoniPts,
    maxPoints: 4,
    description: yoniPts >= 3 ? 'High biological harmony and emotional intimacy' : yoniPts >= 2 ? 'Compatible instinctive harmony' : 'Temperamental care recommended',
    status: yoniPts >= 3 ? 'excellent' : yoniPts >= 2 ? 'good' : yoniPts === 1 ? 'average' : 'dosha',
  });

  // 5. Graha Maitri (5 Points)
  const gLord = SIGN_LORDS[gSign];
  const bLord = SIGN_LORDS[bSign];
  const rAB = relStatus(gLord, bLord);
  const rBA = relStatus(bLord, gLord);
  let maitriPts = 3;
  if (gLord === bLord || (rAB === 'friend' && rBA === 'friend')) maitriPts = 5;
  else if ((rAB === 'friend' && rBA === 'neutral') || (rAB === 'neutral' && rBA === 'friend')) maitriPts = 4;
  else if (rAB === 'neutral' && rBA === 'neutral') maitriPts = 3;
  else if ((rAB === 'friend' && rBA === 'enemy') || (rAB === 'enemy' && rBA === 'friend')) maitriPts = 1;
  else if ((rAB === 'neutral' && rBA === 'enemy') || (rAB === 'enemy' && rBA === 'neutral')) maitriPts = 0.5;
  else maitriPts = 0;

  kootas.push({
    name: 'Graha Maitri',
    obtainedPoints: maitriPts,
    maxPoints: 5,
    description: maitriPts >= 4 ? 'Deep friendship, intellectual sync and mutual trust' : maitriPts >= 3 ? 'Compatible worldview' : 'Nurture open mutual communication',
    status: maitriPts >= 4 ? 'excellent' : maitriPts >= 3 ? 'good' : maitriPts > 0 ? 'average' : 'dosha',
  });

  // 6. Gana Koota (6 Points — Classical BPHS / Muhurta Chintamani)
  const gGana = NAKSHATRA_GANA[gNak];
  const bGana = NAKSHATRA_GANA[bNak];
  let ganaPts = 0;
  if (gGana === bGana) ganaPts = 6;
  else if (gGana === 0 && bGana === 1) ganaPts = 6;
  else if (gGana === 1 && bGana === 0) ganaPts = 5;
  else if (gGana === 2 && bGana === 0) ganaPts = 1;
  kootas.push({
    name: 'Gana',
    obtainedPoints: ganaPts,
    maxPoints: 6,
    description: ganaPts >= 5 ? 'Excellent temperament and psychological compatibility' : 'Temperament mismatch (Gana Dosha)',
    status: ganaPts >= 5 ? 'excellent' : 'dosha',
  });

  // 7. Bhakoot Koota (7 Points)
  const relativeDistance = ((bSign - gSign + 12) % 12) + 1;
  const inauspiciousDistances = [2, 12, 6, 8, 9, 5];
  let bhakootPts = 7;
  if (inauspiciousDistances.includes(relativeDistance)) {
    if (gLord === bLord || (maitriPts >= 5 && !(relativeDistance === 6 || relativeDistance === 8))) {
      bhakootPts = 7;
    } else {
      bhakootPts = 0;
    }
  }
  kootas.push({
    name: 'Bhakoot',
    obtainedPoints: bhakootPts,
    maxPoints: 7,
    description: bhakootPts === 7 ? 'Prosperous domestic life and emotional longevity' : 'Bhakoot Dosha (emotional conflicts possible)',
    status: bhakootPts === 7 ? 'excellent' : 'dosha',
  });

  // 8. Nadi Koota (8 Points)
  const gNadi = NAKSHATRA_NADI[gNak];
  const bNadi = NAKSHATRA_NADI[bNak];
  let nadiPts = 8;
  if (gNadi === bNadi) {
    const cancelledBySameRashiDiffNak = gSign === bSign && gNak !== bNak;
    const cancelledBySameNakDiffRashi = gNak === bNak && gSign !== bSign;
    const cancelledByDiffPada =
      gNak === bNak && typeof groomPada === 'number' && typeof bridePada === 'number' && groomPada !== bridePada;
    nadiPts = (cancelledBySameRashiDiffNak || cancelledBySameNakDiffRashi || cancelledByDiffPada) ? 8 : 0;
  }
  kootas.push({
    name: 'Nadi',
    obtainedPoints: nadiPts,
    maxPoints: 8,
    description: nadiPts === 8 ? 'Exceptional genetic, physiological, and progeny health' : 'Nadi Dosha detected (same elemental constitution)',
    status: nadiPts === 8 ? 'excellent' : 'dosha',
  });

  const totalScore = Math.round(kootas.reduce((sum, k) => sum + k.obtainedPoints, 0) * 10) / 10;
  const percentage = Math.round((totalScore / 36) * 100);

  let verdict: KundaliMilanResult['verdict'] = 'Not Recommended';
  if (totalScore >= 28) verdict = 'Excellent';
  else if (totalScore >= 21) verdict = 'Very Good';
  else if (totalScore >= 18) verdict = 'Average';

  const groomManglik = calculateMangalDosha(groomMarsHouses, gSign);
  const brideManglik = calculateMangalDosha(brideMarsHouses, bSign);

  const remedies: string[] = [];
  if (nadiPts === 0) remedies.push('Perform Maha Mrityunjaya Japa and Gold donation to balance Nadi Dosha.');
  if (bhakootPts === 0) remedies.push('Chant Vishnu Sahasranama together to neutralize Bhakoot disparity.');
  if ((groomManglik.hasDosha && !groomManglik.isCancelled) || (brideManglik.hasDosha && !brideManglik.isCancelled)) {
    remedies.push('Kumbha Vivaha or regular Tuesday Hanuman Chalisa recitation.');
  }

  return {
    groomName,
    brideName,
    totalScore,
    maxScore: 36,
    percentage,
    verdict,
    kootas,
    groomManglik,
    brideManglik,
    remedies,
  };
}
