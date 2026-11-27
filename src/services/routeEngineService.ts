/**
 * 100% Offline Mathematical Route & Navigation Estimator
 * Powered purely by Haversine & Spherical Great-Circle Geodesic Geometry.
 * Zero external routing APIs (no OSRM, no paid distance-matrix calls).
 * Live turn-by-turn road navigation hands off directly to Google Maps App via free deep link.
 * Complete Tri-Lingual Support: Odia, Hindi, English
 */

export interface RouteOption {
  id: 'fastest' | 'shortest' | 'walking';
  titleOr: string;
  titleHi: string;
  titleEn: string;
  badgeOr: string;
  badgeHi: string;
  badgeEn: string;
  distanceKm: number;
  straightLineKm?: number;
  durationMinutes: number;
  formattedDurationOr: string;
  formattedDurationHi: string;
  formattedDurationEn: string;
  viaRoadOr: string;
  viaRoadHi: string;
  viaRoadEn: string;
  coordinates: [number, number][]; // [lat, lon] array along geodesic arc
  steps: { instruction: string; distanceM: number }[];
  isRecommended: boolean;
  walkingStats?: {
    caloriesKcal: number;
    stepsCount: number;
    dailyStagesCount: number;
    adviceOr: string;
    adviceHi: string;
    adviceEn: string;
  };
}

export interface MultiRouteResult {
  options: RouteOption[];
  selectedRouteIndex: number;
  bearingDegrees: number;
  compassDirectionOr: string;
  compassDirectionHi: string;
  compassDirectionEn: string;
  googleMapsUrl: string;
}

// Great circle distance helper (Haversine formula in km)
export function computeDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function computeInitialBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function getTrilingualCompass(deg: number): { or: string; hi: string; en: string } {
  const dirs = [
    { or: 'ଉତ୍ତର (North)', hi: 'उत्तर (North)', en: 'North' },
    { or: 'ଉତ୍ତର-ପୂର୍ବ (ଈଶାନ)', hi: 'उत्तर-पूर्व (ईशान)', en: 'North-East' },
    { or: 'ପୂର୍ବ (East)', hi: 'पूर्व (East)', en: 'East' },
    { or: 'ଦକ୍ଷିଣ-ପୂର୍ବ (ଆଗ୍ନେୟ)', hi: 'दक्षिण-पूर्व (आग्नेय)', en: 'South-East' },
    { or: 'ଦକ୍ଷିଣ (South)', hi: 'दक्षिण (South)', en: 'South' },
    { or: 'ଦକ୍ଷିଣ-ପଶ୍ଚିମ (ନୈଋତ)', hi: 'दक्षिण-पश्चिम (नैऋत्य)', en: 'South-West' },
    { or: 'ପଶ୍ଚିମ (West)', hi: 'पश्चिम (West)', en: 'West' },
    { or: 'ଉତ୍ତର-ପଶ୍ଚିମ (ବାୟବ୍ୟ)', hi: 'उत्तर-पश्चिम (वायव्य)', en: 'North-West' },
  ];
  return dirs[Math.round(deg / 45) % 8];
}

function generateGreatCircleArc(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  pointsCount: number
): [number, number][] {
  const phi1 = (lat1 * Math.PI) / 180;
  const lam1 = (lon1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const lam2 = (lon2 * Math.PI) / 180;

  const sinDPhi = Math.sin((phi2 - phi1) / 2);
  const sinDLam = Math.sin((lam2 - lam1) / 2);
  const h = sinDPhi * sinDPhi + Math.cos(phi1) * Math.cos(phi2) * sinDLam * sinDLam;
  const delta = 2 * Math.asin(Math.min(1, Math.sqrt(h)));

  const coords: [number, number][] = [];
  if (delta < 1e-6 || Math.sin(delta) < 1e-6) {
    for (let i = 0; i <= pointsCount; i++) {
      const f = i / pointsCount;
      coords.push([lat1 + (lat2 - lat1) * f, lon1 + (lon2 - lon1) * f]);
    }
    return coords;
  }

  for (let i = 0; i <= pointsCount; i++) {
    const f = i / pointsCount;
    const A = Math.sin((1 - f) * delta) / Math.sin(delta);
    const B = Math.sin(f * delta) / Math.sin(delta);
    const x = A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
    const y = A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    const lat = (Math.atan2(z, Math.sqrt(x * x + y * y)) * 180) / Math.PI;
    const lon = (Math.atan2(y, x) * 180) / Math.PI;
    coords.push([lat, lon]);
  }
  return coords;
}

// Format duration into readable Odia / Hindi / English (supporting days, hours, mins)
export function formatDurationHuman(
  totalMinutes: number,
  _language: string = 'or'
): { or: string; hi: string; en: string } {
  const days = Math.floor(totalMinutes / (24 * 60));
  const remainingMinsAfterDays = totalMinutes % (24 * 60);
  const hours = Math.floor(remainingMinsAfterDays / 60);
  const mins = remainingMinsAfterDays % 60;

  if (days > 0) {
    const orStr = `${days} ଦିନ ${hours > 0 ? `${hours} ଘଣ୍ଟା ` : ''}${mins > 0 ? `${mins} ମିନିଟ୍` : ''}`.trim();
    const hiStr = `${days} दिन ${hours > 0 ? `${hours} घंटे ` : ''}${mins > 0 ? `${mins} मिनट` : ''}`.trim();
    const enStr = `${days} d ${hours > 0 ? `${hours} hr ` : ''}${mins > 0 ? `${mins} min` : ''}`.trim();
    return { or: orStr, hi: hiStr, en: enStr };
  }

  if (hours > 0) {
    const orStr = `${hours} ଘଣ୍ଟା ${mins > 0 ? `${mins} ମିନିଟ୍` : ''}`.trim();
    const hiStr = `${hours} घंटे ${mins > 0 ? `${mins} मिनट` : ''}`.trim();
    const enStr = `${hours} hr ${mins > 0 ? `${mins} min` : ''}`.trim();
    return { or: orStr, hi: hiStr, en: enStr };
  }

  const orStr = `${Math.max(1, mins)} ମିନିଟ୍`;
  const hiStr = `${Math.max(1, mins)} मिनट`;
  const enStr = `${Math.max(1, mins)} mins`;
  return { or: orStr, hi: hiStr, en: enStr };
}

function buildOfflineDirectionalSteps(
  distanceKm: number,
  bearingDeg: number,
  compDir: { or: string; hi: string; en: string },
  language: string
): { instruction: string; distanceM: number }[] {
  const b = Math.round(bearingDeg);
  const totalM = Math.max(200, Math.round(distanceKm * 1000));
  const departM = Math.min(500, Math.round(totalM * 0.1));
  const arriveM = Math.min(500, Math.round(totalM * 0.1));
  const midM = Math.max(0, totalM - departM - arriveM);

  const dirName = language === 'or' ? compDir.or : language === 'hi' ? compDir.hi : compDir.en;

  return [
    {
      instruction:
        language === 'or'
          ? `${dirName} (${b}°) ଦିଗରେ ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ`
          : language === 'hi'
          ? `${dirName} (${b}°) दिशा में प्रस्थान करें`
          : `Head toward ${dirName} (${b}°)`,
      distanceM: departM,
    },
    {
      instruction:
        language === 'or'
          ? `ଅଫ୍‌ଲାଇନ୍ ଗଣିତ ପଥ (~${distanceKm} କି.ମି.) — ସଠିକ୍ ସଡ଼କ ମାର୍ଗ ପାଇଁ Google Maps ବ୍ୟବହାର କରନ୍ତୁ`
          : language === 'hi'
          ? `ऑफ़लाइन अनुमानित दूरी (~${distanceKm} किमी) — लाइव सड़क मार्ग हेतु Google Maps खोलें`
          : `Continue ~${distanceKm} km toward destination (Open Google Maps for turn-by-turn roads)`,
      distanceM: midM,
    },
    {
      instruction:
        language === 'or'
          ? 'ଗନ୍ତବ୍ୟ ତୀର୍ଥ ସ୍ଥଳ ନିକଟରେ ପହଞ୍ଚିଲେ'
          : language === 'hi'
          ? 'गंतव्य तीर्थ स्थल के निकट पहुंचे'
          : 'Arrive near sacred destination',
      distanceM: arriveM,
    },
  ];
}

/**
 * Computes 100% offline route estimates via Haversine distance + great-circle coordinates.
 */
export async function calculateMultiRoutes(
  origLat: number,
  origLon: number,
  destLat: number,
  destLon: number,
  language: string = 'or'
): Promise<RouteOption[]> {
  const straightDistanceKm = computeDistanceKm(origLat, origLon, destLat, destLon);
  const straightLineRounded = Number(straightDistanceKm.toFixed(1));
  const bearingDeg = computeInitialBearing(origLat, origLon, destLat, destLon);
  const compDir = getTrilingualCompass(bearingDeg);

  const arcPointsCount = Math.max(16, Math.min(48, Math.round(Math.max(16, straightDistanceKm / 8))));
  const baseCoords = generateGreatCircleArc(origLat, origLon, destLat, destLon, arcPointsCount);

  // ==========================================
  // OPTION 1: Fastest Highway Estimate (ଦ୍ରୁତତମ ରାଜପଥ ଆକଳନ)
  // ==========================================
  const fastestDistanceKm = Number(Math.max(0.2, straightDistanceKm * 1.24).toFixed(1));
  const fastestDurationMins = Math.max(
    1,
    Math.round((fastestDistanceKm / 54) * 60),
    Math.round(fastestDistanceKm * 1.1)
  );
  const fastestDurHuman = formatDurationHuman(fastestDurationMins, language);
  const fastestSteps = buildOfflineDirectionalSteps(fastestDistanceKm, bearingDeg, compDir, language);

  const fastestOption: RouteOption = {
    id: 'fastest',
    titleOr: 'ଦ୍ରୁତତମ ରାଜପଥ',
    titleHi: 'सबसे तेज राजमार्ग',
    titleEn: 'Fastest Highway',
    badgeOr: 'ଦ୍ରୁତତମ',
    badgeHi: 'सबसे तेज',
    badgeEn: 'Fastest',
    distanceKm: fastestDistanceKm,
    straightLineKm: straightLineRounded,
    durationMinutes: fastestDurationMins,
    formattedDurationOr: fastestDurHuman.or,
    formattedDurationHi: fastestDurHuman.hi,
    formattedDurationEn: fastestDurHuman.en,
    viaRoadOr: 'ଅଫ୍‌ଲାଇନ୍ ଗଣିତ ଆକଳନ (ରାଜପଥ)',
    viaRoadHi: 'ऑफ़लाइन गणित अनुमान (राजमार्ग)',
    viaRoadEn: 'Offline Math Estimate (Highway)',
    coordinates: baseCoords,
    steps: fastestSteps,
    isRecommended: true,
  };

  // ==========================================
  // OPTION 2: Shortest Direct Distance Estimate (କ୍ଷୁଦ୍ରତମ ଦୂରତା ଆକଳନ)
  // ==========================================
  const candidateShortestKm = Number(Math.max(straightDistanceKm, fastestDistanceKm * 0.91).toFixed(1));
  const shortestDistanceKm =
    candidateShortestKm < fastestDistanceKm
      ? candidateShortestKm
      : Number(Math.max(0.1, fastestDistanceKm - 0.1).toFixed(1));
  const shortestDurationMins = Math.max(1, Math.round((shortestDistanceKm / 42) * 60));
  const shortestDurHuman = formatDurationHuman(shortestDurationMins, language);
  const shortestSteps = buildOfflineDirectionalSteps(shortestDistanceKm, bearingDeg, compDir, language);

  const shortestOption: RouteOption = {
    id: 'shortest',
    titleOr: 'କ୍ଷୁଦ୍ରତମ ଦୂରତା',
    titleHi: 'सबसे छोटा मार्ग',
    titleEn: 'Shortest Distance',
    badgeOr: 'କମ୍ କି.ମି.',
    badgeHi: 'कम दूरी',
    badgeEn: 'Shorter',
    distanceKm: shortestDistanceKm,
    straightLineKm: straightLineRounded,
    durationMinutes: shortestDurationMins,
    formattedDurationOr: shortestDurHuman.or,
    formattedDurationHi: shortestDurHuman.hi,
    formattedDurationEn: shortestDurHuman.en,
    viaRoadOr: 'ଅଫ୍‌ଲାଇନ୍ ସର୍ବନିମ୍ନ ଦୂରତା ଆକଳନ',
    viaRoadHi: 'ऑफ़लाइन न्यूनतम दूरी अनुमान',
    viaRoadEn: 'Offline Direct Distance Estimate',
    coordinates: baseCoords,
    steps: shortestSteps,
    isRecommended: false,
  };

  // ==========================================
  // OPTION 3: Sacred Walking Route Estimate (4.5 km/h pedestrian math)
  // ==========================================
  const walkingDistanceKm = Number((fastestDistanceKm * 0.94).toFixed(1));
  const walkingSpeedKmh = 4.5;
  const walkingDurationMins = Math.max(1, Math.round((walkingDistanceKm / walkingSpeedKmh) * 60));
  const walkingDurHuman = formatDurationHuman(walkingDurationMins, language);

  const walkingCalories = Math.round(walkingDistanceKm * 65);
  const walkingSteps = Math.round(walkingDistanceKm * 1320);
  const stagesCount = Math.max(1, Math.ceil(walkingDistanceKm / 28));

  const walkingAdviceOr =
    stagesCount > 1
      ? `🚶 ପଦଯାତ୍ରା ଦୂରତା ${walkingDistanceKm} କି.ମି.। ଏହାକୁ ପ୍ରାୟ ${stagesCount} ଦିନିଆ ପର୍ଯ୍ୟାୟରେ ବିଭକ୍ତ କରି ପଥିକ ବିଶ୍ରାମ ଛତ୍ର ବା ଆଶ୍ରମରେ ରାତ୍ରି ଯାପନ କରି ଯାତ୍ରା କରିବା ଉଚିତ୍। ପ୍ରତି ଘଣ୍ଟାରେ ଜଳପାନ କରନ୍ତୁ।`
      : `🚶 ଏହି ପଦଯାତ୍ରା ପ୍ରାୟ ${walkingDurHuman.or} ସମୟ ନେବ। ସାଙ୍ଗରେ ପାନୀୟ ଜଳ ରଖନ୍ତୁ।`;

  const walkingAdviceHi =
    stagesCount > 1
      ? `🚶 पदयात्रा दूरी ${walkingDistanceKm} किमी है। इसे लगभग ${stagesCount} दिवसीय चरणों में विभाजित कर विश्राम छत्र या आश्रम में रात्रि विश्राम करके यात्रा करें। हर घंटे पानी पिएं।`
      : `🚶 इस पदयात्रा में लगभग ${walkingDurHuman.hi} का समय लगेगा। साथ में पीने का पानी रखें।`;

  const walkingAdviceEn =
    stagesCount > 1
      ? `🚶 Walking distance is ${walkingDistanceKm} km. It is recommended to divide this into ${stagesCount} daily stages with halts at pilgrim rest shelters or ashrams. Hydrate regularly.`
      : `🚶 This walking pilgrimage will take approximately ${walkingDurHuman.en}. Keep potable water with you.`;

  const walkingOption: RouteOption = {
    id: 'walking',
    titleOr: 'ପବିତ୍ର ପଦଯାତ୍ରା ମାର୍ଗ',
    titleHi: 'पवित्र पदयात्रा मार्ग',
    titleEn: 'Sacred Walking Trail',
    badgeOr: 'ପାଦଚଲା',
    badgeHi: 'पैदल',
    badgeEn: 'Pedestrian',
    distanceKm: walkingDistanceKm,
    straightLineKm: straightLineRounded,
    durationMinutes: walkingDurationMins,
    formattedDurationOr: walkingDurHuman.or,
    formattedDurationHi: walkingDurHuman.hi,
    formattedDurationEn: walkingDurHuman.en,
    viaRoadOr: 'ଅଫ୍‌ଲାଇନ୍ ପଦଯାତ୍ରା ଗଣିତ ଆକଳନ',
    viaRoadHi: 'ऑफ़लाइन पदयात्रा गणित अनुमान',
    viaRoadEn: 'Offline Walking Math Estimate',
    coordinates: baseCoords,
    steps: [
      {
        instruction:
          language === 'or'
            ? 'ପବିତ୍ର ପଦଯାତ୍ରା ସଂକଳ୍ପ ସହ ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ'
            : language === 'hi'
            ? 'पवित्र पदयात्रा संकल्प के साथ प्रस्थान करें'
            : 'Begin pilgrimage walk with sacred prayer',
        distanceM: 0,
      },
      ...fastestSteps,
      {
        instruction:
          language === 'or'
            ? 'ଗନ୍ତବ୍ୟ ତୀର୍ଥ ପୀଠରେ ପହଞ୍ଚି ନମନ କରନ୍ତୁ'
            : language === 'hi'
            ? 'तीर्थ धाम पहुंचकर नमन करें'
            : 'Arrive and pay homage at destination',
        distanceM: 0,
      },
    ],
    isRecommended: false,
    walkingStats: {
      caloriesKcal: walkingCalories,
      stepsCount: walkingSteps,
      dailyStagesCount: stagesCount,
      adviceOr: walkingAdviceOr,
      adviceHi: walkingAdviceHi,
      adviceEn: walkingAdviceEn,
    },
  };

  return [fastestOption, shortestOption, walkingOption];
}
