import { calculatePanjika } from '../panjika/panjika_engine';
import { calculatePlanetaryPositions } from '../astronomy/ephemeris';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import {
  IST_OFFSET_MINUTES,
  addCivilDays,
  civilDate,
  getCivilDateParts,
  getCivilWeekday,
  getIstCivilDateParts,
  isDateCarrier,
  istInstantFromMinutes,
} from '../astronomy/istTime';
import { resolveStateFromCoordinatesSync } from '../panjika/indianStateFestivals';
import { isChaturmasDay, isPitruPakshaDay, keepsSimhasthaGuru, lunarMonthAt, samskaraWindows, type SamskaraKind, type SamskaraWindow } from '../panjika/samskaraMuhurta';
import { calculateMuhurtas } from '../panjika/muhurta';
import { calculateChoghadiya, calculateDailyLagnas } from '../panjika/odia_calendar_engine';
import { TITHI_NAMES_TRILINGUAL, NAKSHATRA_NAMES_TRILINGUAL } from '../jataka/jataka_localization';

export type MuhurtaEventType =
  | 'vivaha'
  | 'griha_pravesh'
  | 'vehicle'
  | 'gold'
  | 'property'
  | 'bhoomi_puja'
  | 'business'
  | 'naming'
  | 'travel'
  | 'finance';

export interface MuhurtaRecommendation {
  dateStr: string; // YYYY-MM-DD
  weekdayIndex: number; // 0=Sun..6=Sat
  score: number; // 0..100
  rating: 'Excellent' | 'Good' | 'Average';
  tithiNum: number;
  paksha: 'Shukla' | 'Krishna';
  tithiName: { en: string; hi: string; or: string };
  nakshatraIndex: number; // 0..26
  nakshatraName: { en: string; hi: string; or: string };
  /** 1..9; left out when the birth Nakshatra is not known. */
  tarabalaGroup?: number;
  /** 1..12; left out when the birth Rashi is not known. */
  chandrabalaHouse?: number;
  auspiciousWindow: string; // from the local sunrise: Choghadiya / Abhijit outside Rahu Kaal and Yamaganda, or the ceremony window
  /** Day of the month on which the window ends, when it runs past midnight. */
  windowEndDate?: number;
  /** The whole window is after midnight, not only its end. */
  windowAfterMidnight?: boolean;
  rahuKaal: string;
  /** Rahu Kaal lies inside the good time and has to be left out of it. */
  rahuInside: boolean;
  sunrise: string;
  sunset: string;
  shuddhiTag: { en: string; hi: string; or: string };
  reasons: { en: string; hi: string; or: string };
}

export interface MuhurtaSearchResult {
  eventType: MuhurtaEventType;
  scannedDays: number;
  candidates: MuhurtaRecommendation[];
}

// Classical Muhurta Chintamani auspicious Nakshatra indices (0-based: 0=Ashwini .. 26=Revati)
const EVENT_FAVORABLE_NAKSHATRAS: Record<MuhurtaEventType, number[]> = {
  // Rohini(3), Mrigashira(4), Magha(9), Uttara Phalguni(11), Hasta(12), Swati(14), Anuradha(16), Mula(18), Uttara Ashadha(20), Uttara Bhadrapada(25), Revati(26)
  vivaha: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26],
  // Rohini(3), Mrigashira(4), Uttara Phalguni(11), Chitra(13), Anuradha(16), Uttara Ashadha(20), Shatabhisha(23), Uttara Bhadrapada(25), Revati(26)
  griha_pravesh: [3, 4, 11, 13, 16, 20, 23, 25, 26],
  // Vehicle, property, Bhoomi Puja and naming: the nakshatras of samskaraMuhurta.ts
  vehicle: [3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26],
  // Pushya(7 - Gurupushya/Ravipushya!), Rohini(3), Uttara Phalguni(11), Hasta(12), Chitra(13), Swati(14), Anuradha(16), Shravana(21), Dhanishta(22), Revati(26), Ashwini(0)
  gold: [0, 3, 6, 7, 11, 12, 13, 14, 16, 21, 22, 26],
  property: [4, 6, 8, 10, 15, 16, 18, 19, 24, 26],
  bhoomi_puja: [3, 4, 11, 12, 13, 16, 20, 25],
  // Ashwini(0), Rohini(3), Punarvasu(6), Pushya(7), Uttara Phalguni(11), Hasta(12), Chitra(13), Swati(14), Anuradha(16), Shravana(21), Dhanishta(22), Revati(26)
  business: [0, 3, 6, 7, 11, 12, 13, 14, 16, 21, 22, 26],
  naming: [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26],
  // Ashwini(0), Mrigashira(4), Punarvasu(6), Pushya(7), Hasta(12), Anuradha(16), Mula(18), Shravana(21), Dhanishta(22), Revati(26)
  travel: [0, 4, 6, 7, 12, 16, 18, 21, 22, 26],
  // Rohini(3), Punarvasu(6), Pushya(7), Uttara Phalguni(11), Hasta(12), Swati(14), Anuradha(16), Uttara Ashadha(20), Shravana(21), Revati(26)
  finance: [3, 6, 7, 11, 12, 14, 16, 20, 21, 26],
};

// Auspicious weekdays per Muhurta Chintamani (0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat)
const EVENT_FAVORABLE_WEEKDAYS: Record<MuhurtaEventType, number[]> = {
  vivaha: [1, 3, 4, 5],
  griha_pravesh: [1, 3, 4, 5, 6],
  vehicle: [0, 1, 3, 4, 5],
  gold: [0, 1, 3, 4, 5],
  property: [4, 5],
  bhoomi_puja: [1, 3, 4, 5],
  business: [0, 1, 3, 4, 5],
  naming: [1, 3, 4, 5],
  travel: [0, 1, 3, 4, 5],
  finance: [1, 3, 4, 5],
};

/** Kinds of work whose days come from the same day list as the Calendar page. */
const DAY_LIST_KIND: Partial<Record<MuhurtaEventType, SamskaraKind>> = {
  vivaha: 'vivaha',
  griha_pravesh: 'gruhapravesha',
  vehicle: 'vahana',
  property: 'sampatti',
  bhoomi_puja: 'bhoomipuja',
  naming: 'namakarana',
};

// Rikta tithis (4, 9, 14, 19, 24, 29) and Amavasya (30) avoided for auspicious starts
const RIKTA_AND_AVOID_TITHIS = new Set([4, 9, 14, 19, 24, 29, 30]);

// Tarabala groups (1-based): 2=Sampat, 4=Kshema, 6=Sadhaka, 8=Mitra, 9=Parama-Mitra are good, 1=Janma is middling.
const GOOD_TARAS = new Set([2, 4, 6, 8, 9]);
/** Vipat, Pratyari, Vadha and the 8th / 12th Moon: such a time is never offered (same rule as coupleWeddingDays.ts). */
const BAD_TARAS = new Set([3, 5, 7]);
const BAD_CHANDRA_HOUSES = new Set([8, 12]);

// Auspicious Chandrabala houses from Natal Moon
const GOOD_CHANDRA_HOUSES = new Set([1, 2, 3, 5, 6, 7, 9, 10, 11]);

const TARA_LABELS: Record<number, { en: string; hi: string; or: string }> = {
  1: { en: 'Janma Tara', hi: 'जन्म तारा', or: 'ଜନ୍ମ ତାରା' },
  2: { en: 'Sampat Tara (Wealth)', hi: 'सम्पत् तारा (समृद्धि)', or: 'ସମ୍ପତ୍ ତାରା (ସମୃଦ୍ଧି)' },
  3: { en: 'Vipat Tara', hi: 'विपत् तारा', or: 'ବିପତ୍ ତାରା' },
  4: { en: 'Kshema Tara (Wellbeing)', hi: 'क्षेम तारा (कल्याण)', or: 'କ୍ଷେମ ତାରା (ମଙ୍ଗଳ)' },
  5: { en: 'Pratyari Tara', hi: 'प्रत्यरि तारा', or: 'ପ୍ରତ୍ୟରି ତାରା' },
  6: { en: 'Sadhaka Tara (Success)', hi: 'साधक तारा (सिद्धि)', or: 'ସାଧକ ତାରା (ସିଦ୍ଧି)' },
  7: { en: 'Vadha Tara', hi: 'वध तारा', or: 'ବଧ ତାରା' },
  8: { en: 'Mitra Tara (Harmony)', hi: 'मित्र तारा (सौहार्द)', or: 'ମିତ୍ର ତାରା (ସୌହାର୍ଦ୍ଦ୍ୟ)' },
  9: { en: 'Parama-Mitra Tara (Supreme)', hi: 'परम-मित्र तारा (सर्वोत्तम)', or: 'ପରମ-ମିତ୍ର ତାରା (ସର୍ବୋତ୍ତମ)' },
};

function formatCivilYMD(parts: { year: number; month: number; day: number }): string {
  const m = String(parts.month + 1).padStart(2, '0');
  const day = String(parts.day).padStart(2, '0');
  return `${parts.year}-${m}-${day}`;
}

function parseClockMinutes(s?: string): number {
  if (!s) return -1;
  const parts = s.trim().split(/[:\s]/);
  if (parts.length < 2) return -1;
  let hh = parseInt(parts[0], 10);
  const mm = parseInt(parts[1], 10);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return -1;
  const ap = (parts[2] || '').toUpperCase();
  if (ap === 'PM' && hh < 12) hh += 12;
  if (ap === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function fmtMins12h(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  const hh24 = Math.floor(m / 60);
  const mm = m % 60;
  const ap = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${String(hh12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ap}`;
}

function angularDistDeg(a: number, b: number): number {
  const diff = Math.abs(((a % 360) + 360) % 360 - (((b % 360) + 360) % 360));
  return diff > 180 ? 360 - diff : diff;
}

interface DayTimes {
  /** Good stretches of the day in the order they are preferred, minutes from midnight. */
  slots: Array<[number, number]>;
  rahu: [number, number];
  rahuLabel: string;
  sunrise: string;
  sunset: string;
}

/**
 * The day at this place: the Amrita, Shubha and Labha Choghadiyas and Abhijit that touch neither
 * Rahu Kaal nor Yamaganda. A day without one has no good time to offer.
 */
function dayTimes(civilParts: { year: number; month: number; day: number }, weekday: number, lat: number, lon: number): DayTimes {
  const carrier = civilDate(civilParts.year, civilParts.month, civilParts.day);
  const sun = calculateSunTimes(carrier, lat, lon, IST_OFFSET_MINUTES);
  const muh = calculateMuhurtas(carrier, sun.sunrise, sun.sunset);
  const span = (r: { start: string; end: string }): [number, number] => [parseClockMinutes(r.start), parseClockMinutes(r.end)];
  const sr = parseClockMinutes(sun.sunrise);
  const ss = parseClockMinutes(sun.sunset);
  const rahu = span(muh.rahuKaal);
  const bad = [rahu, span(muh.yamaganda)];
  const clear = (a: number, b: number) => bad.every(([s, e]) => s < 0 || e < 0 || Math.max(a, s) >= Math.min(b, e));
  const slots: Array<[number, number]> = [];
  if (sr > 0 && ss > sr) {
    for (const slot of calculateChoghadiya(sr, ss, weekday, sr + 60).dayChoghadiya) {
      if (['amrita', 'shubha', 'labha'].includes(slot.nameKey) && clear(slot.startMinutes + 2, slot.endMinutes - 2)) slots.push([slot.startMinutes, slot.endMinutes]);
    }
    const abhijit = span(muh.abhijit);
    if (muh.abhijit.isAuspicious && abhijit[0] > 0 && clear(...abhijit)) slots.push(abhijit);
  }
  return { slots, rahu, rahuLabel: `${muh.rahuKaal.start} – ${muh.rahuKaal.end}`, sunrise: sun.sunrise, sunset: sun.sunset };
}

/**
 * Weddings, housewarming and the kinds above use the same day list as the calendar (samskaraMuhurta.ts): season,
 * Adhika Masa, Chaturmas, Guru / Shukra and the real hours of the nakshatra and tithi.
 */
export function ceremonyWindow(kind: SamskaraKind, dayCivil: { year: number; month: number; day: number }, weekday: number, lat: number, lon: number): SamskaraWindow | null {
  const carrier = civilDate(dayCivil.year, dayCivil.month, dayCivil.day);
  const sun = calculateSunTimes(carrier, lat, lon, IST_OFFSET_MINUTES);
  const at = (minutes: number) => istInstantFromMinutes(dayCivil, minutes).getTime();
  const sunrise = at(parseClockMinutes(sun.sunrise));
  const month = lunarMonthAt(sunrise);
  const midnight = at(0);
  const needsLagna = kind === 'namakarana' || kind === 'mundana' || kind === 'karnavedha';
  return samskaraWindows({
    sunrise,
    sunset: at(parseClockMinutes(sun.sunset)),
    nextSunrise: sunrise + 86400000,
    weekday,
    isAdhikaMasa: month.isAdhikaMasa,
    isChaturmas: isChaturmasDay(month.amantaMonth, month.tithi),
    isPitruPaksha: isPitruPakshaDay(month.amantaMonth, month.tithi),
    keepsSimhastha: keepsSimhasthaGuru(resolveStateFromCoordinatesSync(lat, lon)),
    amantaMonth: month.amantaMonth,
    lagnas: needsLagna
      ? calculateDailyLagnas(carrier, lat, lon, parseClockMinutes(sun.sunrise)).map((l) => ({ sign: l.rashiIdx, from: midnight + l.startMinutes * 60000, to: midnight + l.endMinutes * 60000 }))
      : undefined,
  })[kind];
}

/**
 * Scans the coming days with the Panjika engine for one kind of work and, when they are known,
 * the user's birth Nakshatra and Moon sign (Tarabala, Chandrabala).
 */
export function findPersonalMuhurtas(options: {
  eventType: MuhurtaEventType;
  startDate?: Date;
  scanDays: number; // 7 Free, 30 Rewarded Ad, 90/365 Muhurta Pack or PRO
  lat: number;
  lon: number;
  natalNakshatraIndex?: number; // 0..26 (optional; defaults to universal scoring)
  natalMoonSignIndex?: number; // 0..11
  maxResults?: number;
}): MuhurtaSearchResult {
  const {
    eventType,
    startDate,
    scanDays,
    lat,
    lon,
    natalNakshatraIndex,
    natalMoonSignIndex,
    maxResults = 15,
  } = options;

  const baseCivil = startDate
    ? isDateCarrier(startDate)
      ? getCivilDateParts(startDate)
      : getIstCivilDateParts(startDate)
    : getIstCivilDateParts(new Date());

  const clampedDays = Math.max(7, Math.min(365, Math.round(scanDays)));
  const favNaks = new Set(EVENT_FAVORABLE_NAKSHATRAS[eventType]);
  const favDays = new Set(EVENT_FAVORABLE_WEEKDAYS[eventType]);
  const candidates: MuhurtaRecommendation[] = [];

  const dayListKind = DAY_LIST_KIND[eventType];
  // Only these are checked for Guru / Shukra and Kharmas.
  const needsMajorSamskaraShuddhi = eventType === 'vivaha' || eventType === 'griha_pravesh';

  for (let offset = 0; offset < clampedDays; offset++) {
    const dayCivil = addCivilDays(baseCivil, offset);
    // Anchor strictly at 09:30 AM IST (570 min) so results are 100% identical in every host timezone!
    const weekday = getCivilWeekday(dayCivil);
    const ceremony = dayListKind ? ceremonyWindow(dayListKind, dayCivil, weekday, lat, lon) : null;
    if (dayListKind && !ceremony) continue;
    const midnight = istInstantFromMinutes(dayCivil, 0).getTime();
    const minutesOf = (ms: number) => (ms - midnight) / 60000;
    const times = dayTimes(dayCivil, weekday, lat, lon);
    const suitsUser = (moonLon: number) => {
      const moon = ((moonLon % 360) + 360) % 360;
      const tara = typeof natalNakshatraIndex === 'number' ? ((Math.floor((moon * 27) / 360) - natalNakshatraIndex + 27) % 9) + 1 : 0;
      const house = typeof natalMoonSignIndex === 'number' ? ((Math.floor(moon / 30) - natalMoonSignIndex + 12) % 12) + 1 : 0;
      return !BAD_TARAS.has(tara) && !BAD_CHANDRA_HOUSES.has(house);
    };
    let win: [number, number] | undefined;
    if (ceremony) {
      win = [Math.ceil(minutesOf(ceremony.from)), Math.floor(minutesOf(ceremony.to))];
      // The Moon can pass into the next nakshatra or sign inside the window: both ends must suit
      if (![ceremony.from, ceremony.to].every((ms) => suitsUser(calculatePlanetaryPositions(new Date(ms)).moon))) continue;
    } else {
      // The first good stretch that keeps a favourable nakshatra and a clean Tithi, without Bhadra, from start to end
      win = times.slots.find((slot) =>
        [slot[0] + 1, slot[1] - 1].every((minute) => {
          const at = istInstantFromMinutes(dayCivil, minute);
          const q = calculatePanjika(at, lat, lon);
          return (
            favNaks.has((q.nakshatra.number || 1) - 1) &&
            !RIKTA_AND_AVOID_TITHIS.has(q.tithi.number) &&
            q.karana.nameKey !== 'Vishti' &&
            suitsUser(calculatePlanetaryPositions(at).moon)
          );
        })
      );
      if (!win) continue;
    }
    // The day is judged in the middle of its own good time.
    const dtIst = istInstantFromMinutes(dayCivil, (win[0] + win[1]) / 2);
    const p = calculatePanjika(dtIst, lat, lon);
    const planets = calculatePlanetaryPositions(dtIst);
    const tithiNum = p.tithi.number; // 1..30
    const nakIdx = Math.max(0, Math.min(26, (p.nakshatra.number || 1) - 1));
    const transitMoonSignIdx = Math.floor((((planets.moon % 360) + 360) % 360) / 30);
    const sunLon = ((planets.sun % 360) + 360) % 360;
    const sunSignIdx = Math.floor(sunLon / 30);

    // 1. Hard Vedic exclusions for auspicious ceremonies (Rikta Tithis & Amavasya)
    if (RIKTA_AND_AVOID_TITHIS.has(tithiNum)) continue;
    if (eventType === 'vivaha' && (weekday === 2 || weekday === 6)) continue;

    // 2. Kharmas (Sun in Dhanu=8 or Meena=11) and Guru/Shukra, for the label below; ceremonies were checked above
    const isKharmas = sunSignIdx === 8 || sunSignIdx === 11;
    const guruCombust = angularDistDeg(sunLon, planets.jupiter) < 11;
    const shukraCombust = angularDistDeg(sunLon, planets.venus) < 9.5;
    // 3. Panchaka caution on Griha Pravesh (last 5 Nakshatras 22..26 penalized heavily for housewarming)
    const isPanchaka = nakIdx >= 22;

    // Tarabala (1..9) and Chandrabala (1..12), only when the birth star or sign is known
    const tarabalaGroup = typeof natalNakshatraIndex === 'number' ? ((nakIdx - natalNakshatraIndex + 27) % 9) + 1 : undefined;
    const chandrabalaHouse = typeof natalMoonSignIndex === 'number' ? ((transitMoonSignIdx - natalMoonSignIndex + 12) % 12) + 1 : undefined;

    // Points only put the days in order; what must not be was left out above
    let score = 46;
    if (favNaks.has(nakIdx)) score += 22;
    if (favDays.has(weekday)) score += 12;
    if (p.tithi.paksha === 'Shukla') score += 7;
    if ([2, 3, 5, 7, 10, 11, 13].includes(tithiNum % 15 || 15)) score += 6;

    // Special Guru-Pushya / Ravi-Pushya Yoga bonus for Gold, Business, Property & Finance!
    const isGuruRaviPushya = nakIdx === 7 && (weekday === 4 || weekday === 0);
    if (isGuruRaviPushya && ['gold', 'business', 'property', 'finance', 'vehicle'].includes(eventType)) {
      score += 10;
    }

    if (eventType === 'griha_pravesh' && isPanchaka) {
      score -= 10;
    }

    if (tarabalaGroup) score += GOOD_TARAS.has(tarabalaGroup) ? 10 : -4;
    if (chandrabalaHouse) score += GOOD_CHANDRA_HOUSES.has(chandrabalaHouse) ? 7 : -6;

    // Penalize Ashubha Yogas (Vyatipata=17, Vaidhriti=27, Vishkambha=1, Atiganda=6, Shula=9, Ganda=10, Vyaghata=13, Vajra=15, Parigha=19)
    const badYogaIndices = new Set([1, 6, 9, 10, 13, 15, 17, 19, 27]);
    if (badYogaIndices.has(p.yoga.number)) score -= 12;

    score = Math.max(25, Math.min(99, score));
    if (score < 64) continue;

    const rating: 'Excellent' | 'Good' | 'Average' =
      score >= 86 ? 'Excellent' : score >= 74 ? 'Good' : 'Average';

    const nakTri = NAKSHATRA_NAMES_TRILINGUAL[nakIdx] || { en: p.nakshatra.nameKey, hi: p.nakshatra.nameKey, or: p.nakshatra.nameKey };
    const tithiBaseKey = p.tithi.nameKey.replace(/^(Shukla|Krishna)\s+/i, '').trim();
    const tithiTri = TITHI_NAMES_TRILINGUAL[tithiBaseKey] || { en: p.tithi.nameKey, hi: p.tithi.nameKey, or: p.tithi.nameKey };
    const taraTri = tarabalaGroup ? TARA_LABELS[tarabalaGroup] : undefined;

    const windowEndDate = win[1] > 1440 ? addCivilDays(dayCivil, 1).day : undefined;
    const windowAfterMidnight = win[0] >= 1440;

    // The window of a day list may hold Rahu Kaal (shown beside it): never call it Rahu-free.
    const shuddhiTag = dayListKind && !needsMajorSamskaraShuddhi
      ? isGuruRaviPushya
        ? { en: 'Pushya Nakshatra', hi: 'पुष्य नक्षत्र', or: 'ପୁଷ୍ୟା ନକ୍ଷତ୍ର' }
        : { en: 'Good Tithi and Nakshatra', hi: 'शुभ तिथि-नक्षत्र', or: 'ଶୁଭ ତିଥି-ନକ୍ଷତ୍ର' }
      : isGuruRaviPushya
      ? {
          en: 'Siddha Pushya Yoga • Rahu-Free',
          hi: 'सिद्ध पुष्य महायोग • राहु-मुक्त',
          or: 'ସିଦ୍ଧ ପୁଷ୍ୟ ମହାଯୋଗ • ରାହୁ-ମୁକ୍ତ',
        }
      : (ceremony && needsMajorSamskaraShuddhi) || (!guruCombust && !shukraCombust && !isKharmas)
      ? {
          en: 'Guru-Shukra Udaya • Kharmas-Free',
          hi: 'गुरु-शुक्र उदय • खरमास-मुक्त',
          or: 'ଗୁରୁ-ଶୁକ୍ର ଉଦୟ • ଖରମାସ-ମୁକ୍ତ',
        }
      : {
          en: 'Tithi-Nakshatra Shuddha • Rahu-Free',
          hi: 'तिथि-नक्षत्र शुद्ध • राहु-मुक्त',
          or: 'ତିଥି-ନକ୍ଷତ୍ର ଶୁଦ୍ଧ • ରାହୁ-ମୁକ୍ତ',
        };

    const good = favNaks.has(nakIdx);
    const reasons = {
      en: [`${good ? 'Good Nakshatra for this work' : 'Nakshatra'} (${nakTri.en})`, taraTri?.en, chandrabalaHouse && `Moon in house ${chandrabalaHouse} from your Rashi`],
      hi: [`${good ? 'इस काम के लिए शुभ नक्षत्र' : 'नक्षत्र'} (${nakTri.hi})`, taraTri?.hi, chandrabalaHouse && `आपकी राशि से चंद्र भाव ${chandrabalaHouse}`],
      or: [`${good ? 'ଏହି କାମ ପାଇଁ ଶୁଭ ନକ୍ଷତ୍ର' : 'ନକ୍ଷତ୍ର'} (${nakTri.or})`, taraTri?.or, chandrabalaHouse && `ଆପଣଙ୍କ ରାଶିରୁ ଚନ୍ଦ୍ର ଭାବ ${chandrabalaHouse}`],
    };
    const line = (parts: Array<string | number | undefined>) => parts.filter(Boolean).join(' • ');

    candidates.push({
      dateStr: formatCivilYMD(dayCivil),
      weekdayIndex: weekday,
      score,
      rating,
      tithiNum,
      paksha: p.tithi.paksha,
      tithiName: tithiTri,
      nakshatraIndex: nakIdx,
      nakshatraName: nakTri,
      tarabalaGroup,
      chandrabalaHouse,
      auspiciousWindow: `${fmtMins12h(win[0])} – ${fmtMins12h(win[1])}`,
      windowEndDate,
      windowAfterMidnight,
      rahuKaal: times.rahuLabel,
      rahuInside: Math.max(win[0], times.rahu[0]) < Math.min(win[1], times.rahu[1]),
      sunrise: times.sunrise,
      sunset: times.sunset,
      shuddhiTag,
      reasons: { en: line(reasons.en), hi: line(reasons.hi), or: line(reasons.or) },
    });
  }

  candidates.sort((a, b) => b.score - a.score || a.dateStr.localeCompare(b.dateStr));

  return {
    eventType,
    scannedDays: clampedDays,
    candidates: candidates.slice(0, maxResults),
  };
}
