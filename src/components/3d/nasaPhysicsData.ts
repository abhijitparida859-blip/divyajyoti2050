// NASA JPL Physical & Orbital Constants for Real Scientists & Students
export interface NasaPlanetPhysics {
  name: string;
  symbol: string;
  semiMajorAxisAU: number; // AU
  semiMajorAxisKm: number; // Millions of km
  orbitalPeriodDays: number; // Days
  orbitalSpeedKmS: number; // km/s
  eccentricity: number; // e
  inclinationDeg: number; // degrees to ecliptic
  meanLongitudeJ2000Deg?: number; // J2000 mean longitude (deg)
  longitudeOfPerihelionDeg?: number; // J2000 longitude of perihelion (deg)
  longitudeOfNodeDeg?: number; // J2000 longitude of ascending node (deg)
  dailyMotionDeg?: number; // mean daily motion (deg/day)
  equatorialRadiusKm: number; // km
  massKg: string; // kg in scientific notation
  massEarths: number; // relative to Earth
  surfaceGravityMs2: number; // m/s^2
  escapeVelocityKmS: number; // km/s
  rotationPeriodHours: number; // hours
  axialTiltDeg: number; // degrees
  meanTempC: number; // Celsius
  surfacePressureBar: number; // bar
  albedo: number; // Bond albedo
  moonsCount: number;
  solarIrradianceWm2: number; // W/m^2
  atmosphereComposition: string;
  isroNasaMissions: string;
}

export const NASA_SOLAR_PHYSICS: Record<string, NasaPlanetPhysics> = {
  Surya: {
    name: 'Sun (Surya)',
    symbol: '☀️',
    semiMajorAxisAU: 0,
    semiMajorAxisKm: 0,
    orbitalPeriodDays: 84000000000, // 230M years galactic
    orbitalSpeedKmS: 220, // around galactic center
    eccentricity: 0.07,
    inclinationDeg: 7.25,
    equatorialRadiusKm: 696340,
    massKg: '1.9885 × 10³⁰ kg',
    massEarths: 332946,
    surfaceGravityMs2: 274.0,
    escapeVelocityKmS: 617.7,
    rotationPeriodHours: 609.12, // 25.4 days equator
    axialTiltDeg: 7.25,
    meanTempC: 5505, // surface (core 15,000,000°C)
    surfacePressureBar: 0.125, // photosphere
    albedo: 0,
    moonsCount: 0, // 8 major planets (not moons)
    solarIrradianceWm2: 1361, // at 1 AU
    atmosphereComposition: '73.46% H, 24.85% He, 0.77% O, 0.29% C, 0.16% Fe, 0.12% Ne',
    isroNasaMissions: 'ISRO Aditya-L1 (Halo L1), NASA Parker Solar Probe, SOHO, SDO'
  },
  Budha: {
    name: 'Mercury (Budha)',
    symbol: '☿',
    semiMajorAxisAU: 0.3871,
    semiMajorAxisKm: 57.91,
    orbitalPeriodDays: 87.97,
    orbitalSpeedKmS: 47.36,
    eccentricity: 0.2056,
    inclinationDeg: 7.00,
    meanLongitudeJ2000Deg: 252.25032350,
    longitudeOfPerihelionDeg: 77.45779628,
    longitudeOfNodeDeg: 48.33076593,
    dailyMotionDeg: 4.09233878,
    equatorialRadiusKm: 2439.7,
    massKg: '3.3011 × 10²³ kg',
    massEarths: 0.0553,
    surfaceGravityMs2: 3.7,
    escapeVelocityKmS: 4.25,
    rotationPeriodHours: 1407.6, // 58.65 days
    axialTiltDeg: 0.034,
    meanTempC: 167, // -180°C to +430°C
    surfacePressureBar: 1e-15,
    albedo: 0.068,
    moonsCount: 0,
    solarIrradianceWm2: 9082.7,
    atmosphereComposition: 'Trace Exosphere: 42% O₂, 29% Na, 22% H₂, 6% He, 0.5% K',
    isroNasaMissions: 'NASA MESSENGER, Mariner 10, ESA/JAXA BepiColombo'
  },
  Shukra: {
    name: 'Venus (Shukra)',
    symbol: '♀',
    semiMajorAxisAU: 0.7233,
    semiMajorAxisKm: 108.21,
    orbitalPeriodDays: 224.70,
    orbitalSpeedKmS: 35.02,
    eccentricity: 0.0067,
    inclinationDeg: 3.39,
    meanLongitudeJ2000Deg: 181.97909950,
    longitudeOfPerihelionDeg: 131.60246718,
    longitudeOfNodeDeg: 76.67984255,
    dailyMotionDeg: 1.60213047,
    equatorialRadiusKm: 6051.8,
    massKg: '4.8675 × 10²⁴ kg',
    massEarths: 0.815,
    surfaceGravityMs2: 8.87,
    escapeVelocityKmS: 10.36,
    rotationPeriodHours: -5832.5, // 243 days retrograde
    axialTiltDeg: 177.36, // upside down
    meanTempC: 464, // hottest due to greenhouse
    surfacePressureBar: 92.0, // 92 atm
    albedo: 0.77,
    moonsCount: 0,
    solarIrradianceWm2: 2601.3,
    atmosphereComposition: '96.5% CO₂, 3.5% N₂, 0.015% SO₂, H₂SO₄ clouds',
    isroNasaMissions: 'ISRO Shukrayaan (Planned), NASA Magellan, Pioneer, Soviet Venera'
  },
  Prithvi: {
    name: 'Earth (Prithvi)',
    symbol: '🌍',
    semiMajorAxisAU: 1.0000,
    semiMajorAxisKm: 149.60,
    orbitalPeriodDays: 365.256,
    orbitalSpeedKmS: 29.78,
    eccentricity: 0.0167,
    inclinationDeg: 0.00, // reference ecliptic
    meanLongitudeJ2000Deg: 100.46457166,
    longitudeOfPerihelionDeg: 102.93768193,
    longitudeOfNodeDeg: 0.0,
    dailyMotionDeg: 0.98560910,
    equatorialRadiusKm: 6378.1,
    massKg: '5.9722 × 10²⁴ kg',
    massEarths: 1.000,
    surfaceGravityMs2: 9.807,
    escapeVelocityKmS: 11.19,
    rotationPeriodHours: 23.934,
    axialTiltDeg: 23.44,
    meanTempC: 15,
    surfacePressureBar: 1.013,
    albedo: 0.306,
    moonsCount: 1,
    solarIrradianceWm2: 1361.0,
    atmosphereComposition: '78.08% N₂, 20.95% O₂, 0.93% Ar, 0.04% CO₂, H₂O vapor',
    isroNasaMissions: 'ISRO NavIC, EOS, NASA Landsat, Terra, Aqua, NOAA'
  },
  Chandra: {
    name: 'Moon (Chandra)',
    symbol: '🌙',
    semiMajorAxisAU: 0.00257, // from Earth
    semiMajorAxisKm: 0.3844, // 384,400 km
    orbitalPeriodDays: 27.322,
    orbitalSpeedKmS: 1.022,
    eccentricity: 0.0549,
    inclinationDeg: 5.14,
    equatorialRadiusKm: 1737.4,
    massKg: '7.342 × 10²² kg',
    massEarths: 0.0123,
    surfaceGravityMs2: 1.62,
    escapeVelocityKmS: 2.38,
    rotationPeriodHours: 655.7, // synchronous tidally locked
    axialTiltDeg: 6.68,
    meanTempC: -20, // -130°C night, +120°C day
    surfacePressureBar: 3e-15,
    albedo: 0.12,
    moonsCount: 0,
    solarIrradianceWm2: 1361.0,
    atmosphereComposition: 'Exosphere: He, Ne, H₂, Ar, trace Radon/Polonium',
    isroNasaMissions: 'ISRO Chandrayaan-1, 2, 3 (Historic South Pole Landing), NASA Apollo, Artemis'
  },
  Mangala: {
    name: 'Mars (Mangala)',
    symbol: '♂',
    semiMajorAxisAU: 1.5237,
    semiMajorAxisKm: 227.92,
    orbitalPeriodDays: 686.98,
    orbitalSpeedKmS: 24.07,
    eccentricity: 0.0934,
    inclinationDeg: 1.85,
    meanLongitudeJ2000Deg: 355.44656795,
    longitudeOfPerihelionDeg: 336.05637041,
    longitudeOfNodeDeg: 49.55953891,
    dailyMotionDeg: 0.52403293,
    equatorialRadiusKm: 3396.2,
    massKg: '6.4171 × 10²³ kg',
    massEarths: 0.107,
    surfaceGravityMs2: 3.72,
    escapeVelocityKmS: 5.03,
    rotationPeriodHours: 24.623,
    axialTiltDeg: 25.19,
    meanTempC: -63, // -140°C to +20°C
    surfacePressureBar: 0.00636, // 6.36 mbar
    albedo: 0.25,
    moonsCount: 2, // Phobos & Deimos
    solarIrradianceWm2: 586.2,
    atmosphereComposition: '95.32% CO₂, 2.6% N₂, 1.9% Ar, 0.13% O₂, 0.08% CO',
    isroNasaMissions: 'ISRO Mangalyaan (MOM - First attempt record), NASA Perseverance, Curiosity'
  },
  Guru: {
    name: 'Jupiter (Guru)',
    symbol: '♃',
    semiMajorAxisAU: 5.2044,
    semiMajorAxisKm: 778.57,
    orbitalPeriodDays: 4332.59, // 11.86 yrs
    orbitalSpeedKmS: 13.07,
    eccentricity: 0.0489,
    inclinationDeg: 1.30,
    meanLongitudeJ2000Deg: 34.39644051,
    longitudeOfPerihelionDeg: 14.72847983,
    longitudeOfNodeDeg: 100.47390909,
    dailyMotionDeg: 0.08308682,
    equatorialRadiusKm: 71492,
    massKg: '1.8982 × 10²⁷ kg',
    massEarths: 317.83,
    surfaceGravityMs2: 24.79,
    escapeVelocityKmS: 59.5,
    rotationPeriodHours: 9.925,
    axialTiltDeg: 3.13,
    meanTempC: -108,
    surfacePressureBar: 1.0, // at 1 bar level
    albedo: 0.52,
    moonsCount: 95, // Europa, Ganymede, Io, Callisto
    solarIrradianceWm2: 50.26,
    atmosphereComposition: '89.8% H₂, 10.2% He, 0.3% CH₄, 0.026% NH₃',
    isroNasaMissions: 'NASA Juno, Galileo, Voyager 1 & 2, ESA JUICE'
  },
  Shani: {
    name: 'Saturn (Shani)',
    symbol: '♄',
    semiMajorAxisAU: 9.5826,
    semiMajorAxisKm: 1433.53,
    orbitalPeriodDays: 10759.22, // 29.46 yrs
    orbitalSpeedKmS: 9.69,
    eccentricity: 0.0565,
    inclinationDeg: 2.49,
    meanLongitudeJ2000Deg: 49.95424423,
    longitudeOfPerihelionDeg: 92.59887831,
    longitudeOfNodeDeg: 113.66242448,
    dailyMotionDeg: 0.03347000,
    equatorialRadiusKm: 60268,
    massKg: '5.6834 × 10²⁶ kg',
    massEarths: 95.16,
    surfaceGravityMs2: 10.44,
    escapeVelocityKmS: 35.5,
    rotationPeriodHours: 10.656,
    axialTiltDeg: 26.73,
    meanTempC: -139,
    surfacePressureBar: 1.0,
    albedo: 0.47,
    moonsCount: 146, // Titan, Enceladus, Mimas
    solarIrradianceWm2: 14.82,
    atmosphereComposition: '96.3% H₂, 3.25% He, 0.45% CH₄, 0.0125% NH₃',
    isroNasaMissions: 'NASA/ESA Cassini-Huygens, Voyager 1 & 2, Pioneer 11'
  },
  Rahu: {
    name: 'North Lunar Node (Rahu)',
    symbol: '☊',
    semiMajorAxisAU: 0.00257,
    semiMajorAxisKm: 0.3844,
    orbitalPeriodDays: 6793.5, // 18.5996 years retrograde cycle
    orbitalSpeedKmS: 1.022,
    eccentricity: 0.0549,
    inclinationDeg: 5.145, // Moon orbital plane inclination to ecliptic
    equatorialRadiusKm: 0,
    massKg: '0 (Mathematical Point)',
    massEarths: 0, // Rahu is a mathematical lunar node, not a physical body
    surfaceGravityMs2: 0,
    escapeVelocityKmS: 0,
    rotationPeriodHours: 0, // Nodal regression period: ~18.6 years
    axialTiltDeg: 5.14,
    meanTempC: -270.42,
    surfacePressureBar: 0,
    albedo: 0,
    moonsCount: 0,
    solarIrradianceWm2: 1361.0,
    atmosphereComposition: 'Gravitational Celestial Node: Ascending intersection of Lunar Orbit with Ecliptic Plane (Eclipse Syzygy Alignment)',
    isroNasaMissions: 'NASA DE440/DE441 Ephemerides, ISRO Chandrayaan Trajectory Optimization, Surya Siddhanta'
  },
  Ketu: {
    name: 'South Lunar Node (Ketu)',
    symbol: '☋',
    semiMajorAxisAU: 0.00257,
    semiMajorAxisKm: 0.3844,
    orbitalPeriodDays: 6793.5, // 18.5996 years retrograde cycle
    orbitalSpeedKmS: 1.022,
    eccentricity: 0.0549,
    inclinationDeg: 5.145,
    equatorialRadiusKm: 0,
    massKg: '0 (Mathematical Point)',
    massEarths: 0, // Ketu is a mathematical lunar node, not a physical body
    surfaceGravityMs2: 0,
    escapeVelocityKmS: 0,
    rotationPeriodHours: 0, // Nodal regression period: ~18.6 years
    axialTiltDeg: 5.14,
    meanTempC: -270.42,
    surfacePressureBar: 0,
    albedo: 0,
    moonsCount: 0,
    solarIrradianceWm2: 1361.0,
    atmosphereComposition: 'Descending Celestial Node: Exactly 180° opposite to Rahu, determining Total Solar & Lunar Eclipses',
    isroNasaMissions: 'NASA JPL Horizons System, Lunar Reconnaissance Orbiter (LRO), Ancient Astronomical Treatises'
  },
  Aruna: {
    name: 'Uranus (Aruna)',
    symbol: '♅',
    semiMajorAxisAU: 19.1913,
    semiMajorAxisKm: 2872.5,
    orbitalPeriodDays: 30688.5,
    orbitalSpeedKmS: 6.80,
    eccentricity: 0.0472,
    inclinationDeg: 0.77,
    meanLongitudeJ2000Deg: 313.23810451,
    longitudeOfPerihelionDeg: 170.95427630,
    longitudeOfNodeDeg: 74.01692503,
    dailyMotionDeg: 0.01173120,
    equatorialRadiusKm: 25559,
    massKg: '8.681 × 10²⁵',
    massEarths: 14.54,
    surfaceGravityMs2: 8.87,
    escapeVelocityKmS: 21.3,
    rotationPeriodHours: -17.24,
    axialTiltDeg: 97.77,
    meanTempC: -195,
    surfacePressureBar: 1.0,
    albedo: 0.300,
    moonsCount: 28,
    solarIrradianceWm2: 3.69,
    atmosphereComposition: '82.5% H₂, 15.2% He, 2.3% CH₄ (Methane ice giant haze)',
    isroNasaMissions: 'NASA Voyager 2 (1986), Hubble, JWST NIRCam'
  },
  Varuna: {
    name: 'Neptune (Varuna)',
    symbol: '♆',
    semiMajorAxisAU: 30.0690,
    semiMajorAxisKm: 4495.1,
    orbitalPeriodDays: 60195.0,
    orbitalSpeedKmS: 5.43,
    eccentricity: 0.0086,
    inclinationDeg: 1.77,
    meanLongitudeJ2000Deg: 304.87997031,
    longitudeOfPerihelionDeg: 44.96476227,
    longitudeOfNodeDeg: 131.78422574,
    dailyMotionDeg: 0.00598109,
    equatorialRadiusKm: 24764,
    massKg: '1.024 × 10²⁶',
    massEarths: 17.15,
    surfaceGravityMs2: 11.15,
    escapeVelocityKmS: 23.5,
    rotationPeriodHours: 16.11,
    axialTiltDeg: 28.32,
    meanTempC: -201,
    surfacePressureBar: 1.0,
    albedo: 0.290,
    moonsCount: 16,
    solarIrradianceWm2: 1.51,
    atmosphereComposition: '80% H₂, 19% He, 1.5% CH₄ (Supersonic 2,100 km/h winds)',
    isroNasaMissions: 'NASA Voyager 2 (1989), Hubble, JWST NIRCam/MIRI'
  }
};

export interface HeliocentricState {
  longitudeDeg: number;
  latitudeDeg: number;
  radiusAU: number;
  speedKmS: number;
  trueAnomalyDeg: number;
  meanAnomalyDeg: number;
  xEclAU: number;
  yEclAU: number;
  zEclAU: number;
}

const normalizeDegrees = (deg: number): number => {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
};

/**
 * Computes Keplerian heliocentric orbital state (J2000.0 NASA JPL Standish elements)
 * for major solar system planets at a given UTC Date.
 */
export function computeHeliocentricState(
  planetKey: string,
  date: Date = new Date()
): HeliocentricState | null {
  const p = NASA_SOLAR_PHYSICS[planetKey];
  if (
    !p ||
    p.meanLongitudeJ2000Deg === undefined ||
    p.longitudeOfPerihelionDeg === undefined ||
    p.longitudeOfNodeDeg === undefined ||
    p.dailyMotionDeg === undefined ||
    p.semiMajorAxisAU <= 0
  ) {
    return null;
  }

  const julianDate = date.getTime() / 86400000 + 2440587.5;
  const d = julianDate - 2451545.0;

  const meanLongDeg = normalizeDegrees(p.meanLongitudeJ2000Deg + p.dailyMotionDeg * d);
  const meanAnomalyDeg = normalizeDegrees(meanLongDeg - p.longitudeOfPerihelionDeg);
  const meanAnomalyRad = (meanAnomalyDeg * Math.PI) / 180;

  const e = p.eccentricity;
  let eccentricAnomalyRad = meanAnomalyRad + e * Math.sin(meanAnomalyRad);
  for (let iter = 0; iter < 6; iter++) {
    const f = eccentricAnomalyRad - e * Math.sin(eccentricAnomalyRad) - meanAnomalyRad;
    const fPrime = 1 - e * Math.cos(eccentricAnomalyRad);
    eccentricAnomalyRad -= f / fPrime;
  }

  const sinHalfE = Math.sin(eccentricAnomalyRad / 2);
  const cosHalfE = Math.cos(eccentricAnomalyRad / 2);
  const trueAnomalyRad = 2 * Math.atan2(
    Math.sqrt(1 + e) * sinHalfE,
    Math.sqrt(1 - e) * cosHalfE
  );

  const a = p.semiMajorAxisAU;
  const radiusAU = a * (1 - e * Math.cos(eccentricAnomalyRad));
  const speedKmS = 29.7847 * Math.sqrt(Math.max(0, 2 / radiusAU - 1 / a));

  const omegaDeg = p.longitudeOfPerihelionDeg - p.longitudeOfNodeDeg;
  const uRad = (omegaDeg * Math.PI) / 180 + trueAnomalyRad;
  const omegaBigRad = (p.longitudeOfNodeDeg * Math.PI) / 180;
  const incRad = (p.inclinationDeg * Math.PI) / 180;

  const cosO = Math.cos(omegaBigRad);
  const sinO = Math.sin(omegaBigRad);
  const cosU = Math.cos(uRad);
  const sinU = Math.sin(uRad);
  const cosI = Math.cos(incRad);
  const sinI = Math.sin(incRad);

  const xEclAU = radiusAU * (cosO * cosU - sinO * sinU * cosI);
  const yEclAU = radiusAU * (sinO * cosU + cosO * sinU * cosI);
  const zEclAU = radiusAU * (sinU * sinI);

  const longitudeDeg = normalizeDegrees((Math.atan2(yEclAU, xEclAU) * 180) / Math.PI);
  const rXY = Math.hypot(xEclAU, yEclAU);
  const latitudeDeg = (Math.atan2(zEclAU, rXY) * 180) / Math.PI;

  return {
    longitudeDeg,
    latitudeDeg,
    radiusAU,
    speedKmS,
    trueAnomalyDeg: normalizeDegrees((trueAnomalyRad * 180) / Math.PI),
    meanAnomalyDeg,
    xEclAU,
    yEclAU,
    zEclAU
  };
}