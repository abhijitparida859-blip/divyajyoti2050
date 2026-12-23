import { PlanetName, PlanetPosition, BhinnaAshtakavarga, FullAshtakavargaData } from '../../types/jataka';

// ─────────────────────────────────────────────────────────────
// Authentic Parāshari Bhinna-Aṣṭakavarga (BPHS Ch. 66) tables.
// For each TARGET planet (row owner), 8 contributors (Sun..Saturn + Lagna)
// each award a bindu in the listed houses counted FROM the contributor.
// Canonical unreduced totals: Surya 48, Chandra 49, Mangala 39,
// Budha 54, Guru 56, Shukra 52, Shani 39 → grand total 337.
// ─────────────────────────────────────────────────────────────
type Contributor = Exclude<PlanetName, 'Rahu' | 'Ketu'> | 'Lagna';

const CONTRIBUTORS: Contributor[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Lagna'];

// Target → contributor → benefic houses (1-12, counted from contributor)
const BAV_RULES: Record<string, Record<Contributor, number[]>> = {
  Surya: {
    Surya: [1, 2, 4, 7, 8, 9, 10, 11],
    Chandra: [3, 6, 10, 11],
    Mangala: [1, 2, 4, 7, 8, 9, 10, 11],
    Budha: [3, 5, 6, 9, 10, 11, 12],
    Guru: [5, 6, 9, 11],
    Shukra: [6, 7, 12],
    Shani: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Chandra: {
    Surya: [3, 6, 7, 8, 10, 11],
    Chandra: [1, 3, 6, 7, 10, 11],
    Mangala: [2, 3, 5, 6, 9, 10, 11],
    Budha: [1, 3, 4, 5, 7, 8, 10, 11],
    Guru: [1, 4, 7, 8, 10, 11, 12],
    Shukra: [3, 4, 5, 7, 9, 10, 11],
    Shani: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mangala: {
    Surya: [3, 5, 6, 10, 11],
    Chandra: [3, 6, 11],
    Mangala: [1, 2, 4, 7, 8, 10, 11],
    Budha: [3, 5, 6, 11],
    Guru: [6, 10, 11, 12],
    Shukra: [6, 8, 11, 12],
    Shani: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Budha: {
    Surya: [5, 6, 9, 11, 12],
    Chandra: [2, 4, 6, 8, 10, 11],
    Mangala: [1, 2, 4, 7, 8, 9, 10, 11],
    Budha: [1, 3, 5, 6, 9, 10, 11, 12],
    Guru: [6, 8, 11, 12],
    Shukra: [1, 2, 3, 4, 5, 8, 9, 11],
    Shani: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Guru: {
    Surya: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Chandra: [2, 5, 7, 9, 11],
    Mangala: [1, 2, 4, 7, 8, 10, 11],
    Budha: [1, 2, 4, 5, 6, 9, 10, 11],
    Guru: [1, 2, 3, 4, 7, 8, 10, 11],
    Shukra: [2, 5, 6, 9, 10, 11],
    Shani: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Shukra: {
    Surya: [8, 11, 12],
    Chandra: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mangala: [3, 5, 6, 9, 11, 12],
    Budha: [3, 5, 6, 9, 11],
    Guru: [5, 8, 9, 10, 11],
    Shukra: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Shani: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Shani: {
    Surya: [1, 2, 4, 7, 8, 10, 11],
    Chandra: [3, 6, 11],
    Mangala: [3, 5, 6, 10, 11, 12],
    Budha: [6, 8, 9, 10, 11, 12],
    Guru: [5, 6, 11, 12],
    Shukra: [6, 11, 12],
    Shani: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

export const BAV_CANONICAL_TOTALS: Record<string, number> = {
  Surya: 48, Chandra: 49, Mangala: 39, Budha: 54, Guru: 56, Shukra: 52, Shani: 39,
};

// Sign index (0-11, Mesha=0) of each contributor: 7 planets + Lagna.
function contributorSignIndex(c: Contributor, planets: Record<PlanetName, PlanetPosition>, lagnaSignIndex: number): number {
  if (c === 'Lagna') return lagnaSignIndex;
  return planets[c].signIndex;
}

export function calculateBhinnaForTarget(
  target: string,
  planets: Record<PlanetName, PlanetPosition>,
  lagnaSignIndex: number
): number[] {
  const rules = BAV_RULES[target];
  const bindus = new Array(12).fill(0);
  for (const c of CONTRIBUTORS) {
    const refSign = contributorSignIndex(c, planets, lagnaSignIndex);
    for (const house of rules[c]) {
      const signIdx = (refSign + house - 1) % 12;
      bindus[signIdx] += 1;
    }
  }
  return bindus;
}

const TRINES = [[0, 4, 8], [1, 5, 9], [2, 6, 10], [3, 7, 11]];
const ONE_LORD: [number, number][] = [[0, 7], [1, 6], [2, 5], [8, 11], [9, 10]];

/**
 * Trikona and Ekadhipatya Shodhana of ONE graha's table (Phaladeepika 24.16-22, tr. V. Subrahmanya
 * Sastri): they are done "in any Ashtakavarga", the Sarvashtakavarga itself is only added up.
 * `occupied` = signs that hold one of the seven grahas; the book does not say whether Rahu and Ketu
 * count, so they are left out.
 */
export function reduceBindus(bindus: number[], occupied: ReadonlySet<number>): { trikona: number[]; ekadhipatya: number[] } {
  const trikona = [...bindus];
  for (const group of TRINES) {
    const empty = group.filter((i) => bindus[i] === 0).length;
    // One empty sign: nothing is taken away. Two empty: the third is removed too.
    if (empty === 1) continue;
    const less = empty === 2 ? 99 : Math.min(...group.map((i) => bindus[i]));
    for (const i of group) trikona[i] = Math.max(0, bindus[i] - less);
  }
  const ekadhipatya = [...trikona];
  for (const [a, b] of ONE_LORD) {
    const va = trikona[a];
    const vb = trikona[b];
    if (va === 0 || vb === 0 || (occupied.has(a) && occupied.has(b))) continue;
    if (!occupied.has(a) && !occupied.has(b)) {
      ekadhipatya[a] = ekadhipatya[b] = va === vb ? 0 : Math.min(va, vb);
      continue;
    }
    const [full, bare] = occupied.has(a) ? [a, b] : [b, a];
    ekadhipatya[bare] = trikona[bare] <= trikona[full] ? 0 : trikona[full];
  }
  return { trikona, ekadhipatya };
}

export function calculateFullAshtakavarga(
  planets: Record<PlanetName, PlanetPosition>,
  lagnaSignIndex?: number
): FullAshtakavargaData {
  const mainPlanets: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
  // Derive lagna sign reliably from Surya's signIndex and house if not explicitly supplied
  const derivedLagna = planets.Surya
    ? ((planets.Surya.signIndex - (planets.Surya.house - 1)) % 12 + 12) % 12
    : 0;
  const lagna = lagnaSignIndex !== undefined ? ((lagnaSignIndex % 12) + 12) % 12 : derivedLagna;
  const bavRecord: Partial<Record<PlanetName, BhinnaAshtakavarga>> = {};
  const sarvashtakavarga: number[] = new Array(12).fill(0);
  const occupied = new Set<number>(mainPlanets.map((p) => planets[p].signIndex));

  for (const p of mainPlanets) {
    const bindus = calculateBhinnaForTarget(p, planets, lagna);
    const total = bindus.reduce((s, b) => s + b, 0);
    bavRecord[p] = { planet: p, bindus, totalBindus: total, ...reduceBindus(bindus, occupied) };
    for (let h = 0; h < 12; h++) sarvashtakavarga[h] += bindus[h];
  }

  // The totals after the reductions: plain sums of the seven reduced tables
  const sumOf = (key: 'trikona' | 'ekadhipatya') =>
    sarvashtakavarga.map((_, i) => mainPlanets.reduce((sum, p) => sum + bavRecord[p]![key][i], 0));
  const trikonaShodhana = sumOf('trikona');
  const ekadhipatyaShodhana = sumOf('ekadhipatya');

  const totalBindus = sarvashtakavarga.reduce((sum, val) => sum + val, 0);

  return {
    bav: bavRecord as Record<PlanetName, BhinnaAshtakavarga>,
    sarvashtakavarga,
    trikonaShodhana,
    ekadhipatyaShodhana,
    totalBindus
  };
}

