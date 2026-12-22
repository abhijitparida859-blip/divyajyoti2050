// ============================================================================
//  YOGINI DASHA (36 years a round)
//  Traditional rule: count the birth nakshatra from Ashwini (= 1), add 3, divide by 8;
//  the remainder names the first Yogini (1 Mangala … 7 Siddha, 0 Sankata). The periods last
//  1 to 8 years, together 36. What is left of the first one is the part of the birth nakshatra
//  the Moon has still to cross. Each period is shared among the eight in the same proportion,
//  beginning with its own Yogini. Checked against several published descriptions (Dec 2026);
//  the verse in an old book was not seen, so the app calls it "the traditional rule" only.
// ============================================================================
import type { PlanetName } from '../../types/jataka';
import type { Tri } from './traditionWords';

export const YOGINIS: { name: Tri; lord: PlanetName; years: number }[] = [
  { name: { hi: 'मंगला', or: 'ମଙ୍ଗଳା', en: 'Mangala' }, lord: 'Chandra', years: 1 },
  { name: { hi: 'पिंगला', or: 'ପିଙ୍ଗଳା', en: 'Pingala' }, lord: 'Surya', years: 2 },
  { name: { hi: 'धान्या', or: 'ଧାନ୍ୟା', en: 'Dhanya' }, lord: 'Guru', years: 3 },
  { name: { hi: 'भ्रामरी', or: 'ଭ୍ରାମରୀ', en: 'Bhramari' }, lord: 'Mangala', years: 4 },
  { name: { hi: 'भद्रिका', or: 'ଭଦ୍ରିକା', en: 'Bhadrika' }, lord: 'Budha', years: 5 },
  { name: { hi: 'उल्का', or: 'ଉଲ୍କା', en: 'Ulka' }, lord: 'Shani', years: 6 },
  { name: { hi: 'सिद्धा', or: 'ସିଦ୍ଧା', en: 'Siddha' }, lord: 'Shukra', years: 7 },
  { name: { hi: 'संकटा', or: 'ସଙ୍କଟା', en: 'Sankata' }, lord: 'Rahu', years: 8 },
];

/** The same year length as the Vimshottari dasha of the app. */
const MS_PER_YEAR = 365.2425 * 86400000;

export interface YoginiPeriod {
  /** 0 Mangala … 7 Sankata. */
  yogini: number;
  startMs: number;
  endMs: number;
  /** The eight sub-periods; those over before the birth are left out. */
  subs: { yogini: number; startMs: number; endMs: number }[];
}

export function yoginiAtBirth(nakshatraNumber: number): number {
  return (nakshatraNumber + 3 + 7) % 8;
}

/** Periods from the birth on, `count` of them (27 = a little over a hundred years). */
export function yoginiDashas(moonLongitude: number, birthMs: number, count = 27): YoginiPeriod[] {
  const span = 360 / 27;
  const moon = ((moonLongitude % 360) + 360) % 360;
  const nak = Math.min(26, Math.floor(moon / span));
  const gone = (moon - nak * span) / span;
  const first = yoginiAtBirth(nak + 1);
  let cursor = birthMs - gone * YOGINIS[first].years * MS_PER_YEAR;
  return Array.from({ length: count }, (_, i) => {
    const yogini = (first + i) % 8;
    const years = YOGINIS[yogini].years;
    const from = cursor;
    let at = from;
    const subs = Array.from({ length: 8 }, (_, k) => {
      const y = (yogini + k) % 8;
      const start = at;
      at += (years * YOGINIS[y].years * MS_PER_YEAR) / 36;
      return { yogini: y, startMs: start, endMs: at };
    }).filter((s) => s.endMs > birthMs);
    cursor = from + years * MS_PER_YEAR;
    if (subs.length) subs[0].startMs = Math.max(subs[0].startMs, birthMs);
    return { yogini, startMs: Math.max(from, birthMs), endMs: cursor, subs };
  });
}