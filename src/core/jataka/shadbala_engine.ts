import { PlanetName, PlanetPosition, PlanetShadbala, ShadbalaSummary, VargaInfo, VargaType } from '../../types/jataka';
import { calculatePlanetarySpeeds, normalizeDegrees } from '../astronomy/ephemeris';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { getJulianDay } from '../astronomy/julian';
import { getLahiriAyanamsha } from '../astronomy/ayanamsha';
import { evaluatePlanetSignDignity } from './jataka_localization';

const DEBILITATION_POINTS: Record<PlanetName, number> = {
  Surya: 190, Chandra: 213, Mangala: 118, Budha: 345,
  Guru: 275, Shukra: 177, Shani: 20, Rahu: 260, Ketu: 80
};

const NAISARGIKA_BALA: Record<PlanetName, number> = {
  Surya: 60.0, Chandra: 51.43, Shukra: 42.86, Guru: 34.29,
  Budha: 25.71, Mangala: 17.14, Shani: 8.57, Rahu: 15.0, Ketu: 15.0
};

const MIN_REQUIRED_RUPAS: Record<PlanetName, number> = {
  Surya: 6.5, Chandra: 6.0, Mangala: 5.0, Budha: 7.0,
  Guru: 6.5, Shukra: 5.5, Shani: 5.0, Rahu: 5.0, Ketu: 5.0
};

// Mean sidereal daily orbital speeds (deg/day) for Parashari Chesta Bala
const MEAN_DAILY_SPEED: Partial<Record<PlanetName, number>> = {
  Surya: 0.9856,
  Chandra: 13.1764,
  Mangala: 0.5240,
  Budha: 1.3833,
  Guru: 0.0831,
  Shukra: 1.2000,
  Shani: 0.0335
};

const HORA_LORD_ORDER: PlanetName[] = ['Surya', 'Shukra', 'Budha', 'Chandra', 'Shani', 'Guru', 'Mangala'];
const WEEKDAY_LORDS: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

const DIGNITY_SAPTA_VIRUPAS: Record<PlanetPosition['dignity'], number> = {
  Exalted: 30,
  Moolatrikona: 25,
  Own: 22,
  Friendly: 18,
  Neutral: 12,
  Enemy: 7,
  Debilitated: 3
};

/**
 * Computes genuine BPHS Saptavargaja Bala across D1, D2, D3, D7, D9, D12, D30 when Vargas are available.
 */
function computeSaptavargajaBala(
  p: PlanetName,
  pos: PlanetPosition,
  vargas?: Record<VargaType, VargaInfo>
): number {
  const saptaVargas: VargaType[] = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'];
  if (!vargas) {
    const baseDignity = evaluatePlanetSignDignity(p, pos.signIndex, pos.degreeInSign);
    return Math.round((DIGNITY_SAPTA_VIRUPAS[baseDignity] ?? 12) * 4.5);
  }
  let total = 0;
  for (const vCode of saptaVargas) {
    const vInfo = vargas[vCode];
    let sIdx = pos.signIndex;
    if (vInfo) {
      const found = vInfo.houses.find((h) => h.planets.includes(p));
      if (found) sIdx = found.signIndex;
    }
    const dig = evaluatePlanetSignDignity(p, sIdx, vCode === 'D1' ? pos.degreeInSign : undefined);
    total += DIGNITY_SAPTA_VIRUPAS[dig] ?? 12;
  }
  return Math.round(total);
}

/**
 * Computes true BPHS Graha Drishti (Aspectual) strength in Virupas.
 */
function computeDrikBala(
  target: PlanetName,
  targetHouse: number,
  planets: Record<PlanetName, PlanetPosition>,
  isMoonWaxing: boolean
): number {
  let drikSum = 0;
  const benefics: PlanetName[] = isMoonWaxing
    ? ['Guru', 'Shukra', 'Budha', 'Chandra']
    : ['Guru', 'Shukra', 'Budha'];
  const malefics: PlanetName[] = isMoonWaxing
    ? ['Surya', 'Mangala', 'Shani']
    : ['Surya', 'Mangala', 'Shani', 'Chandra'];

  for (const [otherName, otherPos] of Object.entries(planets) as [PlanetName, PlanetPosition][]) {
    if (otherName === target || otherName === 'Rahu' || otherName === 'Ketu') continue;
    const houseDiff = ((targetHouse - otherPos.house + 12) % 12) + 1;
    let aspectRupas = 0;
    if (houseDiff === 7) aspectRupas = 60;
    else if (houseDiff === 4 || houseDiff === 8) aspectRupas = otherName === 'Mangala' ? 60 : 45;
    else if (houseDiff === 5 || houseDiff === 9) aspectRupas = otherName === 'Guru' ? 60 : 30;
    else if (houseDiff === 3 || houseDiff === 10) aspectRupas = otherName === 'Shani' ? 60 : 15;

    if (aspectRupas === 0) continue;
    const drishtiContribution = aspectRupas / 4; // Classic quartered Drishti Pinda
    if (benefics.includes(otherName)) drikSum += drishtiContribution;
    else if (malefics.includes(otherName)) drikSum -= drishtiContribution;
  }
  return Math.round(drikSum * 10) / 10;
}

export function calculateShadbala(
  planets: Record<PlanetName, PlanetPosition>,
  birthDateUTC: Date,
  ascendantDegree: number,
  latitude: number = 20.2961,
  longitude: number = 85.8245,
  tzOffsetHours: number = 5.5,
  vargas?: Record<VargaType, VargaInfo>
): ShadbalaSummary {
  const mainPlanets: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
  const planetShadbalas: Partial<Record<PlanetName, PlanetShadbala>> = {};

  const solar = getLocalSolarDayInfo(birthDateUTC, latitude, longitude, tzOffsetHours);
  const isDayTime = solar.isDayBirth;
  const varaLord = WEEKDAY_LORDS[solar.vedicWeekday];

  // Planetary Hora (Chaldean sequence from Sunrise lord of Vedic Vara)
  const hoursFromSunrise = Math.floor(solar.minutesFromSunrise / 60);
  const startHoraIdx = HORA_LORD_ORDER.indexOf(varaLord);
  const horaLord = HORA_LORD_ORDER[(startHoraIdx + hoursFromSunrise) % 7];

  // Tribhaga Bala (1/3rd segments of Day or Night from actual local solar arc)
  const dayLen = Math.max(1, solar.dayLengthMinutes);
  const nightLen = Math.max(1, solar.nightLengthMinutes);
  const tribhagaLord: PlanetName = isDayTime
    ? (['Budha', 'Surya', 'Shani'] as PlanetName[])[Math.min(2, Math.floor((solar.minutesFromSunrise / dayLen) * 3))]
    : (['Chandra', 'Shukra', 'Mangala'] as PlanetName[])[Math.min(2, Math.floor((((solar.birthMinutesInTz - solar.sunsetMinutes + 1440) % 1440) / nightLen) * 3))];

  const speeds = calculatePlanetarySpeeds(birthDateUTC);
  const ayanamsa = getLahiriAyanamsha(getJulianDay(birthDateUTC));
  const sunLong = planets.Surya.longitude;
  const moonLong = planets.Chandra.longitude;
  const elongation = normalizeDegrees(moonLong - sunLong);
  const isShuklaPaksha = elongation < 180;
  const pakshaFactor = isShuklaPaksha ? elongation / 180 : (360 - elongation) / 180;

  // Continuous solar noon / midnight proximity for Natonnata Bala (BPHS Ch. 27)
  const localNoonMin = (solar.sunriseMinutes + solar.sunsetMinutes) / 2;
  const distFromNoon = Math.min(
    Math.abs(solar.birthMinutesInTz - localNoonMin),
    1440 - Math.abs(solar.birthMinutesInTz - localNoonMin)
  );
  const unnataBala = Math.max(0, Math.min(60, (1 - distFromNoon / 720) * 60)); // 60 at noon, 0 at midnight
  const nataBala = 60 - unnataBala; // 60 at midnight, 0 at noon

  for (const p of mainPlanets) {
    const pos = planets[p];
    const long = pos.longitude;

    // 1. Sthana Bala (Uccha + Kendradi + Saptavargaja + Ojayugma + Drekkana)
    const debLong = DEBILITATION_POINTS[p];
    let diff = Math.abs(long - debLong);
    if (diff > 180) diff = 360 - diff;
    const ucchaBala = Math.round((diff / 3) * 10) / 10;

    let kendradiBala = 15;
    if ([1, 4, 7, 10].includes(pos.house)) kendradiBala = 60;
    else if ([2, 5, 8, 11].includes(pos.house)) kendradiBala = 30;

    // Ojayugma Bala (15 virupas: Moon/Venus in even sign, others in odd sign)
    const isEvenSign = (pos.signIndex + 1) % 2 === 0;
    const ojayugmaBala = (['Chandra', 'Shukra'].includes(p) ? isEvenSign : !isEvenSign) ? 15 : 0;

    // Drekkana Bala (15 virupas: male 1st, neutral 2nd, female 3rd decanate)
    const decan = Math.floor(pos.degreeInSign / 10);
    const drekkanaBala =
      (['Surya', 'Mangala', 'Guru'].includes(p) && decan === 0) ||
      (['Budha', 'Shani'].includes(p) && decan === 1) ||
      (['Chandra', 'Shukra'].includes(p) && decan === 2)
        ? 15
        : 0;

    const saptavargajaBala = computeSaptavargajaBala(p, pos, vargas);
    const sthanaBala = Math.round(ucchaBala + kendradiBala + saptavargajaBala + ojayugmaBala + drekkanaBala);

    // 2. Dig Bala (Directional Strength from exact horizon)
    let idealDigDegree = ascendantDegree;
    if (p === 'Surya' || p === 'Mangala') idealDigDegree = normalizeDegrees(ascendantDegree + 270);
    else if (p === 'Shani') idealDigDegree = normalizeDegrees(ascendantDegree + 180);
    else if (p === 'Chandra' || p === 'Shukra') idealDigDegree = normalizeDegrees(ascendantDegree + 90);

    let digDiff = Math.abs(long - idealDigDegree);
    if (digDiff > 180) digDiff = 360 - digDiff;
    const digBala = Math.round((1 - digDiff / 180) * 60 * 10) / 10;

    // 3. Kaala Bala (Continuous Natonnata + Paksha [2x for Moon] + Vara + Hora + Tribhaga + Ayana)
    let natonnata = 30;
    if (p === 'Budha') natonnata = 60;
    else if (['Surya', 'Guru', 'Shukra'].includes(p)) natonnata = Math.round(unnataBala);
    else if (['Chandra', 'Mangala', 'Shani'].includes(p)) natonnata = Math.round(nataBala);

    const isBenefic = ['Chandra', 'Guru', 'Shukra', 'Budha'].includes(p);
    const rawPaksha = Math.round((isBenefic ? pakshaFactor : 1 - pakshaFactor) * 60);
    // BPHS Ch. 27: Moon's Paksha Bala is doubled
    const pakshaBala = p === 'Chandra' ? rawPaksha * 2 : rawPaksha;
    const tribhagaBala = p === 'Guru' || p === tribhagaLord ? 60 : 0;
    const varaBala = p === varaLord ? 45 : 0;
    const horaBala = p === horaLord ? 60 : 0;
    // Ayana Bala from exact Lahiri Ayanamsha + tropical declination
    const pTropDeg = normalizeDegrees(long + ayanamsa);
    const pDeclSin = Math.sin((pTropDeg * Math.PI) / 180);
    const northPlanets = ['Surya', 'Mangala', 'Guru', 'Shukra'];
    const ayanaBala = p === 'Budha'
      ? Math.round(30 + Math.abs(pDeclSin) * 30)
      : Math.round(30 + (northPlanets.includes(p) ? pDeclSin : -pDeclSin) * 30);
    const kaalaBala = Math.round(natonnata + pakshaBala + tribhagaBala + varaBala + horaBala + ayanaBala);

    // 4. Chesta Bala (True geocentric orbital motion & solar declination/elongation)
    const speedKeyMap: Partial<Record<PlanetName, 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn'>> = {
      Surya: 'sun', Chandra: 'moon', Mangala: 'mars', Budha: 'mercury',
      Guru: 'jupiter', Shukra: 'venus', Shani: 'saturn'
    };
    const speedKey = speedKeyMap[p];
    const dailyMotion = speedKey ? speeds[speedKey] : 0;
    const meanSpeed = MEAN_DAILY_SPEED[p] || 1;
    let chestaBala = 30;
    if (p === 'Surya') {
      // BPHS: Surya Chesta Bala equals its Ayana Bala (true Lahiri Ayanamsha)
      chestaBala = Math.max(10, Math.min(60, ayanaBala));
    } else if (p === 'Chandra') {
      const motionRatio = Math.max(0.7, Math.min(1.25, dailyMotion / meanSpeed));
      chestaBala = Math.max(10, Math.min(60, Math.round(pakshaFactor * 42 + (motionRatio - 0.7) * 32)));
    } else if (dailyMotion < -0.02 || pos.isRetrograde) {
      // Vakri (Retrograde) attains peak 60 virupas
      chestaBala = 60;
    } else if (Math.abs(dailyMotion) < meanSpeed * 0.12) {
      // Stambhi / stationary transition
      chestaBala = 18;
    } else {
      // Slow-moving Manda gets higher Chesta than Atichara fast direct motion
      const speedRatio = Math.max(0.2, Math.min(1.8, dailyMotion / meanSpeed));
      chestaBala = Math.round(Math.max(15, Math.min(54, 48 - speedRatio * 14)));
    }

    // 5. Naisargika Bala
    const naisargikaBala = Math.round(NAISARGIKA_BALA[p] * 10) / 10;

    // 6. Drik Bala (True BPHS Graha Drishti aspects)
    const drikBala = computeDrikBala(p, pos.house, planets, isShuklaPaksha);

    const totalVirupas = Math.round(sthanaBala + digBala + kaalaBala + chestaBala + naisargikaBala + drikBala);
    const totalRupas = Math.round((totalVirupas / 60) * 100) / 100;
    const requiredRupas = MIN_REQUIRED_RUPAS[p];
    const strengthPercentage = Math.round((totalRupas / requiredRupas) * 100);

    planetShadbalas[p] = {
      planet: p,
      sthanaBala,
      digBala,
      kaalaBala,
      chestaBala,
      naisargikaBala,
      drikBala,
      totalVirupas,
      totalRupas,
      requiredRupas,
      strengthPercentage,
      isStrong: totalRupas >= requiredRupas,
      rank: 1
    };
  }

  const sorted = Object.values(planetShadbalas).sort((a, b) => (b?.strengthPercentage ?? 0) - (a?.strengthPercentage ?? 0));
  sorted.forEach((item, idx) => {
    if (item && planetShadbalas[item.planet]) {
      planetShadbalas[item.planet]!.rank = idx + 1;
    }
  });

  return {
    planets: planetShadbalas as Record<PlanetName, PlanetShadbala>,
    strongestPlanet: sorted[0]?.planet || 'Guru',
    weakestPlanet: sorted[sorted.length - 1]?.planet || 'Shani'
  };
}
