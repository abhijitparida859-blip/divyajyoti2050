// ============================================================================
//  GRAHA MAITRI — the friendship of the seven planets (Brihat Parashara Hora
//  Shastra, ch. 3). Natural (Naisargika) friendship is fixed; temporary
//  (Tatkalika) friendship comes from where two planets stand in this chart; the
//  two together give the five-fold (Panchadha) friendship.
// ============================================================================
import type { PlanetName } from '../../types/jataka';
import { NAISARGIKA_MAITRI } from './jataka_localization';

export const MAITRI_PLANETS: readonly PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

export type NaturalRelation = 'friend' | 'neutral' | 'enemy';
export type TemporaryRelation = 'friend' | 'enemy';
export type PanchadhaRelation = 'adhiMitra' | 'mitra' | 'sama' | 'shatru' | 'adhiShatru';

export function naturalRelation(of: PlanetName, to: PlanetName): NaturalRelation {
  const row = NAISARGIKA_MAITRI[of];
  if (row.friends.includes(to)) return 'friend';
  if (row.enemies.includes(to)) return 'enemy';
  return 'neutral';
}

/**
 * A planet standing in the 2nd, 3rd, 4th, 10th, 11th or 12th sign counted from another is its
 * temporary friend; in the same sign or the 5th to 9th it is a temporary enemy.
 */
export function temporaryRelation(ofSign: number, toSign: number): TemporaryRelation {
  const house = ((((toSign - ofSign) % 12) + 12) % 12) + 1;
  return [2, 3, 4, 10, 11, 12].includes(house) ? 'friend' : 'enemy';
}

export function panchadhaRelation(n: NaturalRelation, t: TemporaryRelation): PanchadhaRelation {
  if (n === 'friend') return t === 'friend' ? 'adhiMitra' : 'sama';
  if (n === 'neutral') return t === 'friend' ? 'mitra' : 'shatru';
  return t === 'friend' ? 'sama' : 'adhiShatru';
}

export interface MaitriRow {
  planet: PlanetName;
  /** The other six planets, in the order of MAITRI_PLANETS. */
  cells: { other: PlanetName; natural: NaturalRelation; temporary: TemporaryRelation; panchadha: PanchadhaRelation }[];
}

/** The friendship table of one chart, from each planet's sign (0 = Mesha … 11 = Meena). */
export function buildMaitriTable(signOf: Record<PlanetName, number>): MaitriRow[] {
  return MAITRI_PLANETS.map(planet => ({
    planet,
    cells: MAITRI_PLANETS.filter(o => o !== planet).map(other => {
      const natural = naturalRelation(planet, other);
      const temporary = temporaryRelation(signOf[planet], signOf[other]);
      return { other, natural, temporary, panchadha: panchadhaRelation(natural, temporary) };
    }),
  }));
}
