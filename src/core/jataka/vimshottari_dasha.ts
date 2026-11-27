import { PlanetName, DashaPeriod } from '../../types/jataka';

export const DASHA_LORDS: { planet: PlanetName; years: number }[] = [
  { planet: 'Ketu', years: 7 },
  { planet: 'Shukra', years: 20 },
  { planet: 'Surya', years: 6 },
  { planet: 'Chandra', years: 10 },
  { planet: 'Mangala', years: 7 },
  { planet: 'Rahu', years: 18 },
  { planet: 'Guru', years: 16 },
  { planet: 'Shani', years: 19 },
  { planet: 'Budha', years: 17 },
];

export type DashaLevel = 'Mahadasha' | 'Antardasha' | 'Pratyantardasha' | 'Sookshmasha' | 'Pranadasha';

// Exact Gregorian Tropical Solar Year (365.2425 days — standard across Jagannatha Hora & Indian Drik Panchang for 1900–2150)
const MS_PER_YEAR = 365.2425 * 86400000;

/**
 * Formats an epoch timestamp into YYYY-MM-DD in the specified birth timezone offset
 * (never relying on the host browser/machine timezone).
 */
const formatDateInTz = (ms: number, tzOffsetHours: number): string => {
  const shifted = new Date(ms + Math.round(tzOffsetHours * 3600000));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function buildPranaDashas(
  sLordIdx: number,
  sStartMs: number,
  sYears: number,
  tzOffsetHours: number,
  birthMs: number
): DashaPeriod[] {
  const pranaDashas: DashaPeriod[] = [];
  let cursor = sStartMs;
  for (let n = 0; n < 9; n++) {
    const nLordIdx = (sLordIdx + n) % 9;
    const nLord = DASHA_LORDS[nLordIdx];
    const nYears = (sYears * nLord.years) / 120;
    const nStartMs = cursor;
    const nEndMs = cursor + nYears * MS_PER_YEAR;
    cursor = nEndMs;
    pranaDashas.push({
      planet: nLord.planet,
      startDate: formatDateInTz(nStartMs, tzOffsetHours),
      endDate: formatDateInTz(nEndMs, tzOffsetHours),
      startMs: nStartMs,
      endMs: nEndMs,
      isPreBirth: nEndMs <= birthMs,
      durationYears: Math.round(nYears * 10000) / 10000,
      level: 'Pranadasha'
    });
  }
  return pranaDashas;
}

function buildSookshmaDashas(
  pLordIdx: number,
  pStartMs: number,
  pYears: number,
  tzOffsetHours: number,
  birthMs: number
): DashaPeriod[] {
  const sookshmaDashas: DashaPeriod[] = [];
  let cursor = pStartMs;
  for (let m = 0; m < 9; m++) {
    const sLordIdx = (pLordIdx + m) % 9;
    const sLord = DASHA_LORDS[sLordIdx];
    const sYears = (pYears * sLord.years) / 120;
    const sStartMs = cursor;
    const sEndMs = cursor + sYears * MS_PER_YEAR;
    cursor = sEndMs;

    const sObj: DashaPeriod = {
      planet: sLord.planet,
      startDate: formatDateInTz(sStartMs, tzOffsetHours),
      endDate: formatDateInTz(sEndMs, tzOffsetHours),
      startMs: sStartMs,
      endMs: sEndMs,
      isPreBirth: sEndMs <= birthMs,
      durationYears: Math.round(sYears * 10000) / 10000,
      level: 'Sookshmasha'
    };

    let cachedPranas: DashaPeriod[] | undefined;
    Object.defineProperty(sObj, 'subDashas', {
      enumerable: true,
      configurable: true,
      get() {
        if (!cachedPranas) {
          cachedPranas = buildPranaDashas(sLordIdx, sStartMs, sYears, tzOffsetHours, birthMs);
        }
        return cachedPranas;
      }
    });

    sookshmaDashas.push(sObj);
  }
  return sookshmaDashas;
}

/**
 * Vimshottari Dasha Engine (120-Year Natural Cycle, 5 Tiers: Maha → Antar → Pratyantar → Sookshma → Prana)
 * Tiers 4–5 are lazily computed & cached on first access (81x faster chart generation, zero memory bloat).
 */
export function calculateVimshottariDashas(
  moonLongitude: number,
  birthDate: Date,
  tzOffsetHours: number = 5.5
): DashaPeriod[] {
  const normMoon = ((moonLongitude % 360) + 360) % 360;
  const nakshatraSpan = 360 / 27; // 13° 20' = 13.333333°
  const nakshatraIndex = Math.min(26, Math.floor(normMoon / nakshatraSpan)); // 0 to 26
  const fractionElapsed = (normMoon - nakshatraIndex * nakshatraSpan) / nakshatraSpan;

  // The ruler index in the 9-planet Vimshottari sequence
  const startingLordIndex = nakshatraIndex % 9;
  const initialLord = DASHA_LORDS[startingLordIndex];

  // Remaining balance of the initial Mahadasha at birth
  const remainingFraction = 1 - fractionElapsed;
  const initialRemainingYears = initialLord.years * remainingFraction;

  const birthMs = birthDate.getTime();
  const result: DashaPeriod[] = [];
  let currentMs = birthMs;

  for (let i = 0; i < 9; i++) {
    const lordIdx = (startingLordIndex + i) % 9;
    const lord = DASHA_LORDS[lordIdx];
    const durationYears = i === 0 ? initialRemainingYears : lord.years;

    const startMs = currentMs;
    const endMs = currentMs + durationYears * MS_PER_YEAR;
    currentMs = endMs;

    // For the birth balance Mahadasha (i === 0), anchor sub-dashas to its true full cycle start
    // (elapsed before birth) so Antardasha/Pratyantardasha boundaries align exactly with endMs.
    const fullMahaStartMs = i === 0
      ? startMs - (lord.years - durationYears) * MS_PER_YEAR
      : startMs;

    const subDashas: DashaPeriod[] = [];
    let subCursor = fullMahaStartMs;

    for (let j = 0; j < 9; j++) {
      const subLordIdx = (lordIdx + j) % 9;
      const subLord = DASHA_LORDS[subLordIdx];
      const subYears = (lord.years * subLord.years) / 120;
      const subStartMs = subCursor;
      const subEndMs = subCursor + subYears * MS_PER_YEAR;
      subCursor = subEndMs;

      const pratyantarDashas: DashaPeriod[] = [];
      let pCursor = subStartMs;

      for (let k = 0; k < 9; k++) {
        const pLordIdx = (subLordIdx + k) % 9;
        const pLord = DASHA_LORDS[pLordIdx];
        const pYears = (subYears * pLord.years) / 120;
        const pStartMs = pCursor;
        const pEndMs = pCursor + pYears * MS_PER_YEAR;
        pCursor = pEndMs;

        const pObj: DashaPeriod = {
          planet: pLord.planet,
          startDate: formatDateInTz(pStartMs, tzOffsetHours),
          endDate: formatDateInTz(pEndMs, tzOffsetHours),
          startMs: pStartMs,
          endMs: pEndMs,
          isPreBirth: pEndMs <= birthMs,
          durationYears: Math.round(pYears * 1000) / 1000,
          level: 'Pratyantardasha'
        };

        let cachedSookshmas: DashaPeriod[] | undefined;
        Object.defineProperty(pObj, 'subDashas', {
          enumerable: true,
          configurable: true,
          get() {
            if (!cachedSookshmas) {
              cachedSookshmas = buildSookshmaDashas(pLordIdx, pStartMs, pYears, tzOffsetHours, birthMs);
            }
            return cachedSookshmas;
          }
        });

        pratyantarDashas.push(pObj);
      }

      subDashas.push({
        planet: subLord.planet,
        startDate: formatDateInTz(subStartMs, tzOffsetHours),
        endDate: formatDateInTz(subEndMs, tzOffsetHours),
        startMs: subStartMs,
        endMs: subEndMs,
        isPreBirth: subEndMs <= birthMs,
        durationYears: Math.round(subYears * 100) / 100,
        level: 'Antardasha',
        subDashas: pratyantarDashas
      });
    }

    result.push({
      planet: lord.planet,
      startDate: formatDateInTz(startMs, tzOffsetHours),
      endDate: formatDateInTz(endMs, tzOffsetHours),
      startMs,
      endMs,
      isPreBirth: false,
      durationYears: Math.round(durationYears * 10) / 10,
      level: 'Mahadasha',
      subDashas
    });
  }

  return result;
}
