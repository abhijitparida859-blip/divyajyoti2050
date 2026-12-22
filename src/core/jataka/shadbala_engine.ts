// ============================================================================
//  SHADBALA — the six-fold strength of the seven planets.
//
//  The rules are those of B. V. Raman's "Graha and Bhava Balas", which follows Brihat
//  Parashara Hora Shastra ch. 26-27. They were checked against the printed example of that
//  book (16 October 1918; see shadbala.test.ts): Uchcha, Saptavargaja, Ojayugma, Kendra,
//  Drekkana, Dig, Kaala and Drik Bala.
//
//  Where the books differ, and what is done here:
//  · Saptavargaja points: Raman 45 / 30 / 22.5 / 15 / 7.5 / 3.75 / 1.875, some editions of
//    Parashara 45 / 30 / 20 / 15 / 10 / 4 / 2. Raman's are used.
//  · Drekkana: Raman gives the middle part to Mercury and Saturn and the last to the Moon and
//    Venus; some editions of Parashara the other way round. Raman's is used.
//  · Sun and Moon: Raman doubles the Sun's Ayana Bala and the Moon's Paksha Bala. Parashara
//    (27.18) calls the same two figures their Chesta Bala. So one share is shown under Kaala
//    and the other under Chesta: the total is Raman's.
//  · A war between planets (Yuddha Bala) is not added: the books read do not agree on it.
// ============================================================================
import { PlanetName, PlanetPosition, PlanetShadbala, ShadbalaParts, ShadbalaSummary, VargaType } from '../../types/jataka';
import { calculateMeanLongitudes, normalizeDegrees } from '../astronomy/ephemeris';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { getJulianDay } from '../astronomy/julian';
import { getLahiriAyanamsha } from '../astronomy/ayanamsha';
import { evaluatePlanetSignDignity, SIGN_LORDS_BY_INDEX } from './jataka_localization';
import { naturalRelation, panchadhaRelation, temporaryRelation, type PanchadhaRelation } from './grahaMaitri';
import { calculateVargaSign } from './shodashavarga_engine';

export const SHADBALA_PLANETS: readonly PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

/** Deepest fall: the point opposite the exaltation degree (Brihat Parashara Hora Shastra 3.49-50). */
const FALL_POINT: Partial<Record<PlanetName, number>> = {
  Surya: 190, Chandra: 213, Mangala: 118, Budha: 345, Guru: 275, Shukra: 177, Shani: 20,
};

/** One rupa in seven steps (27.14). */
const NAISARGIKA: Partial<Record<PlanetName, number>> = {
  Shani: 60 / 7, Mangala: 120 / 7, Budha: 180 / 7, Guru: 240 / 7, Shukra: 300 / 7, Chandra: 360 / 7, Surya: 60,
};

/** Least strength in rupas, as Raman gives it for this way of adding up. */
const NEEDED_RUPAS: Partial<Record<PlanetName, number>> = {
  Surya: 5, Chandra: 6, Mangala: 5, Budha: 7, Guru: 6.5, Shukra: 5.5, Shani: 5,
};

const SAPTA_POINTS: Record<PanchadhaRelation, number> = { adhiMitra: 22.5, mitra: 15, sama: 7.5, shatru: 3.75, adhiShatru: 1.875 };
const SAPTA_VARGAS: VargaType[] = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'];

const HORA_ORDER: PlanetName[] = ['Surya', 'Shukra', 'Budha', 'Chandra', 'Shani', 'Guru', 'Mangala'];
const WEEKDAY_LORDS: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

/** The shorter arc between two points of the circle, 0 to 180. */
const arc = (a: number, b: number): number => {
  const d = normalizeDegrees(a - b);
  return d > 180 ? 360 - d : d;
};

/** The five-fold friendship of a planet with the lord of a sign, in this chart. */
export function relationToSignLord(p: PlanetName, sign: number, signOf: (p: PlanetName) => number): PanchadhaRelation | 'own' {
  const lord = SIGN_LORDS_BY_INDEX[sign];
  if (lord === p) return 'own';
  return panchadhaRelation(naturalRelation(p, lord), temporaryRelation(signOf(p), signOf(lord)));
}

/**
 * Strength of an aspect in virupas from the exact distance (aspected minus aspecting planet).
 * Saturn, Jupiter and Mars get their special aspects on top (ch. 26; Raman).
 */
export function drishtiVirupas(from: PlanetName, distance: number): number {
  const d = normalizeDegrees(distance);
  let v = 0;
  if (d > 30 && d <= 60) v = (d - 30) / 2;
  else if (d > 60 && d <= 90) v = d - 60 + 15;
  else if (d > 90 && d <= 120) v = (120 - d) / 2 + 30;
  else if (d > 120 && d <= 150) v = 150 - d;
  else if (d > 150 && d <= 180) v = (d - 150) * 2;
  else if (d > 180 && d <= 300) v = (300 - d) / 2;
  if (from === 'Shani' && ((d > 60 && d <= 90) || (d > 270 && d <= 300))) v += 45;
  if (from === 'Guru' && ((d > 120 && d <= 150) || (d > 240 && d <= 270))) v += 30;
  if (from === 'Mangala' && ((d > 90 && d <= 120) || (d > 210 && d <= 240))) v += 15;
  return v;
}

/**
 * Lords of the 360-day year and the 30-day month: days counted from the epoch 2 May 1827, a Wednesday
 * (day 1), which begins a whole 360-day year and 30-day month of the full Ahargana.
 * `dayNumber` = days since 1 January 1970 of the day that began at the last sunrise.
 */
export function yearAndMonthLords(dayNumber: number): { year: PlanetName; month: PlanetName } {
  const count = dayNumber - Date.UTC(1827, 4, 2) / 86400000 + 1;
  const lord = (n: number) => WEEKDAY_LORDS[(((n + 2) % 7) + 7) % 7]; // 1 = Wednesday
  return { year: lord(Math.floor(count / 360) * 3 + 1), month: lord(Math.floor(count / 30) * 2 + 1) };
}

export interface ShadbalaSky {
  /** Sidereal longitudes of the seven planets (Rahu and Ketu may be there). */
  longitudes: Partial<Record<PlanetName, number>>;
  lagna: number;
  /** Sidereal midheaven; the 4th cusp is opposite. */
  midheaven: number;
  ayanamsha: number;
  obliquity: number;
  /** Minutes of apparent solar time from midnight. */
  apparentMinutes: number;
  tribhagaLord: PlanetName;
  yearLord: PlanetName;
  monthLord: PlanetName;
  dayLord: PlanetName;
  horaLord: PlanetName;
  /** Mean sidereal longitude and Seeghrochcha of Mars to Saturn. */
  motion: Partial<Record<PlanetName, { mean: number; apex: number }>>;
}

/** All parts of the Shadbala of one sky, unrounded. */
export function shadbalaParts(sky: ShadbalaSky): Record<string, ShadbalaParts> {
  const lon = (p: PlanetName) => normalizeDegrees(sky.longitudes[p] ?? 0);
  const signOf = (p: PlanetName) => Math.floor(lon(p) / 30) % 12;
  const elongation = normalizeDegrees(lon('Chandra') - lon('Surya'));
  const waxing = elongation < 180;
  // Mercury is benefic unless it stands with a malefic (Brihat Parashara Hora Shastra 3.11).
  const malefic = (p: PlanetName): boolean =>
    ['Surya', 'Mangala', 'Shani', 'Rahu', 'Ketu'].includes(p) ||
    (p === 'Chandra' && !waxing) ||
    (p === 'Budha' && (Object.keys(sky.longitudes) as PlanetName[]).some((q) => q !== 'Budha' && signOf(q) === signOf('Budha') && malefic(q)));

  const lagnaSign = Math.floor(normalizeDegrees(sky.lagna) / 30) % 12;
  const fromMidnight = Math.min(sky.apparentMinutes, 1440 - sky.apparentMinutes) / 12; // 60 at noon
  const paksha = arc(lon('Chandra'), lon('Surya')) / 3;

  const out: Record<string, ShadbalaParts> = {};
  for (const p of SHADBALA_PLANETS) {
    const l = lon(p);
    const sign = signOf(p);
    const deg = l - sign * 30;

    const uchcha = arc(l, FALL_POINT[p]!) / 3;
    let saptavargaja = 0;
    for (const v of SAPTA_VARGAS) {
      if (v === 'D1' && evaluatePlanetSignDignity(p, sign, deg) === 'Moolatrikona') { saptavargaja += 45; continue; }
      const rel = relationToSignLord(p, calculateVargaSign(l, v).signIndex, signOf);
      saptavargaja += rel === 'own' ? 30 : SAPTA_POINTS[rel];
    }
    const evenLover = p === 'Chandra' || p === 'Shukra';
    const suits = (s: number) => ((s % 2 === 1) === evenLover ? 15 : 0);
    const ojayugma = suits(sign) + suits(calculateVargaSign(l, 'D9').signIndex);
    const kendra = [60, 30, 15][(((sign - lagnaSign) % 12) + 12) % 3];
    const part = ['Surya', 'Mangala', 'Guru'].includes(p) ? 0 : ['Budha', 'Shani'].includes(p) ? 1 : 2;
    const drekkana = Math.floor(deg / 10) === part ? 15 : 0;

    // Dig Bala: the arc from the point where the planet has none.
    const weakest = p === 'Surya' || p === 'Mangala' ? sky.midheaven + 180
      : p === 'Chandra' || p === 'Shukra' ? sky.midheaven
      : p === 'Shani' ? sky.lagna : sky.lagna + 180;
    const dig = arc(l, weakest) / 3;

    const nathonnatha = p === 'Budha' ? 60 : ['Surya', 'Guru', 'Shukra'].includes(p) ? fromMidnight : 60 - fromMidnight;
    const pakshaBala = p === 'Chandra' ? paksha : malefic(p) ? 60 - paksha : paksha;
    const tribhaga = p === 'Guru' || p === sky.tribhagaLord ? 60 : 0;
    const abda = p === sky.yearLord ? 15 : 0;
    const masa = p === sky.monthLord ? 30 : 0;
    const vara = p === sky.dayLord ? 45 : 0;
    const hora = p === sky.horaLord ? 60 : 0;
    const rad = Math.PI / 180;
    const declination = Math.asin(Math.sin(sky.obliquity * rad) * Math.sin((l + sky.ayanamsha) * rad)) / rad;
    const signed = p === 'Budha' ? Math.abs(declination) : p === 'Chandra' || p === 'Shani' ? -declination : declination;
    const ayana = Math.max(0, Math.min(60, ((24 + signed) / 48) * 60));

    let chesta: number;
    if (p === 'Surya') chesta = ayana;
    else if (p === 'Chandra') chesta = paksha;
    else {
      const m = sky.motion[p]!;
      // Half way between the mean and the true place, along the shorter side.
      const mid = m.mean + (normalizeDegrees(l - m.mean + 180) - 180) / 2;
      chesta = arc(m.apex, mid) / 3;
    }

    let drik = 0;
    for (const q of SHADBALA_PLANETS) {
      if (q === p) continue;
      drik += (drishtiVirupas(q, l - lon(q)) / 4) * (malefic(q) ? -1 : 1);
    }

    out[p] = {
      uchcha, saptavargaja, ojayugma, kendra, drekkana, dig, nathonnatha, paksha: pakshaBala, tribhaga,
      abda, masa, vara, hora, ayana, chesta, naisargika: NAISARGIKA[p]!, drik,
    };
  }
  return out;
}

export function calculateShadbala(
  planets: Record<PlanetName, PlanetPosition>,
  birthDateUTC: Date,
  ascendantDegree: number,
  latitude: number = 20.2961,
  longitude: number = 85.8245,
  tzOffsetHours: number = 5.5,
  midheavenSidereal: number = normalizeDegrees(ascendantDegree + 270)
): ShadbalaSummary {
  const solar = getLocalSolarDayInfo(birthDateUTC, latitude, longitude, tzOffsetHours);
  const dayLord = WEEKDAY_LORDS[solar.vedicWeekday];
  const horaLord = HORA_ORDER[(HORA_ORDER.indexOf(dayLord) + Math.floor(solar.minutesFromSunrise / 60)) % 7];

  const third = (minutes: number, length: number) => Math.min(2, Math.floor((minutes / Math.max(1, length)) * 3));
  const sinceSunset = (solar.birthMinutesInTz - solar.sunsetMinutes + 1440) % 1440;
  const tribhagaLord = solar.isDayBirth
    ? (['Budha', 'Surya', 'Shani'] as PlanetName[])[third(solar.minutesFromSunrise, solar.dayLengthMinutes)]
    : (['Chandra', 'Shukra', 'Mangala'] as PlanetName[])[third(sinceSunset, solar.nightLengthMinutes)];

  // The day that began at the last sunrise, on the calendar of the birth place.
  const civilDay = Math.floor((birthDateUTC.getTime() + tzOffsetHours * 3600000) / 86400000);
  const { year, month } = yearAndMonthLords(solar.birthMinutesInTz < solar.sunriseMinutes ? civilDay - 1 : civilDay);

  const jd = getJulianDay(birthDateUTC);
  const mean = calculateMeanLongitudes(birthDateUTC);
  const longitudes: Partial<Record<PlanetName, number>> = {};
  for (const [p, pos] of Object.entries(planets) as [PlanetName, PlanetPosition][]) longitudes[p] = pos.longitude;
  const noon = (solar.sunriseMinutes + solar.sunsetMinutes) / 2;

  const parts = shadbalaParts({
    longitudes,
    lagna: ascendantDegree,
    midheaven: midheavenSidereal,
    ayanamsha: getLahiriAyanamsha(jd),
    obliquity: 23.4392911 - (0.0130042 * (jd - 2451545)) / 36525,
    apparentMinutes: (((solar.birthMinutesInTz - noon + 720) % 1440) + 1440) % 1440,
    tribhagaLord,
    yearLord: year,
    monthLord: month,
    dayLord,
    horaLord,
    // Outer planets: apex = the mean Sun. Mercury and Venus: their mean place is the mean Sun and
    // the apex is their own place round the Sun.
    motion: {
      Mangala: { mean: mean.mars, apex: mean.sun },
      Guru: { mean: mean.jupiter, apex: mean.sun },
      Shani: { mean: mean.saturn, apex: mean.sun },
      Budha: { mean: mean.sun, apex: mean.mercury },
      Shukra: { mean: mean.sun, apex: mean.venus },
    },
  });

  const one = (n: number) => Math.round(n * 10) / 10;
  const result: Partial<Record<PlanetName, PlanetShadbala>> = {};
  for (const p of SHADBALA_PLANETS) {
    const b = parts[p];
    // Every column is rounded to one place and the total is the sum of what is shown.
    const sthanaBala = one(b.uchcha + b.saptavargaja + b.ojayugma + b.kendra + b.drekkana);
    const digBala = one(b.dig);
    const kaalaBala = one(b.nathonnatha + b.paksha + b.tribhaga + b.abda + b.masa + b.vara + b.hora + b.ayana);
    const chestaBala = one(b.chesta);
    const naisargikaBala = one(b.naisargika);
    const drikBala = one(b.drik) || 0;
    const totalVirupas = one(sthanaBala + digBala + kaalaBala + chestaBala + naisargikaBala + drikBala);
    const totalRupas = Math.round((totalVirupas / 60) * 100) / 100;
    const requiredRupas = NEEDED_RUPAS[p]!;
    result[p] = {
      planet: p, sthanaBala, digBala, kaalaBala, chestaBala, naisargikaBala, drikBala,
      totalVirupas, totalRupas, requiredRupas,
      strengthPercentage: Math.round((totalVirupas / 60 / requiredRupas) * 100),
      isStrong: totalVirupas >= requiredRupas * 60,
      rank: 1,
      parts: b,
    };
  }

  const share = (s: PlanetShadbala) => s.totalVirupas / s.requiredRupas;
  const sorted = (Object.values(result) as PlanetShadbala[]).sort((a, b) => share(b) - share(a));
  sorted.forEach((item, i) => { item.rank = i + 1; });

  return {
    planets: result as Record<PlanetName, PlanetShadbala>,
    strongestPlanet: sorted[0].planet,
    weakestPlanet: sorted[sorted.length - 1].planet,
  };
}
