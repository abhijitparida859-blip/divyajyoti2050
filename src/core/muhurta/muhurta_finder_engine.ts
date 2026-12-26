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
import { isChaturmasDay, isPitruPakshaDay, localAlmanacOf, lunarMonthAt, samskaraWindows, type SamskaraKind, type SamskaraWindow } from '../panjika/samskaraMuhurta';
import { moonHouseFit, taraFit } from '../panjika/moonHouse';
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
  /** How the day suits the user: only when the birth Rashi or Nakshatra is known (a bad fit is never offered). */
  fit?: 'good' | 'middling';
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
  /** The same window in minutes from 00:00 IST of the day (over 1440: after midnight). */
  windowMinutes: [number, number];
  /** Epoch ms at which the good time is over. */
  endsAt: number;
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

/**
 * Buying gold, travel and savings have no day list of their own: the favourable nakshatras and weekdays of the
 * common almanacs. No published list of such days could be compared, and the screen says so.
 */
export type TraditionEventType = 'gold' | 'travel' | 'finance';
const TRADITION_RULES: Record<TraditionEventType, { nakshatras: ReadonlySet<number>; weekdays: ReadonlySet<number> }> = {
  // Ashwini, Rohini, Punarvasu, Pushya, Uttara Phalguni, Hasta, Chitra, Swati, Anuradha, Shravana, Dhanishta, Revati
  gold: { nakshatras: new Set([0, 3, 6, 7, 11, 12, 13, 14, 16, 21, 22, 26]), weekdays: new Set([0, 1, 3, 4, 5]) },
  // Ashwini, Mrigashira, Punarvasu, Pushya, Hasta, Anuradha, Mula, Shravana, Dhanishta, Revati
  travel: { nakshatras: new Set([0, 4, 6, 7, 12, 16, 18, 21, 22, 26]), weekdays: new Set([0, 1, 3, 4, 5]) },
  // Rohini, Punarvasu, Pushya, Uttara Phalguni, Hasta, Swati, Anuradha, Uttara Ashadha, Shravana, Revati
  finance: { nakshatras: new Set([3, 6, 7, 11, 12, 14, 16, 20, 21, 26]), weekdays: new Set([1, 3, 4, 5]) },
};
export const isTraditionEvent = (e: MuhurtaEventType): e is TraditionEventType => e in TRADITION_RULES;

/** Kinds of work whose days come from the same day list as the Calendar page. */
export const DAY_LIST_KIND: Record<Exclude<MuhurtaEventType, TraditionEventType>, SamskaraKind> = {
  vivaha: 'vivaha',
  griha_pravesh: 'gruhapravesha',
  vehicle: 'vahana',
  property: 'sampatti',
  bhoomi_puja: 'bhoomipuja',
  business: 'vyavasaya',
  naming: 'namakarana',
};

// Rikta tithis (4, 9, 14, 19, 24, 29) and Amavasya (30) avoided for auspicious starts
const RIKTA_AND_AVOID_TITHIS = new Set([4, 9, 14, 19, 24, 29, 30]);

/** Yogas left out as in the day lists (1-based): Shula, Ganda, Vajra, Vyatipata, Parigha, Vaidhriti. */
const BAD_YOGAS = new Set([9, 10, 15, 17, 19, 27]);
/** The day list's hours are read in steps of 2 minutes: a new star or sign may begin this far inside an edge. */
const EDGE_MINUTES = 3;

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
    almanac: localAlmanacOf(resolveStateFromCoordinatesSync(lat, lon)),
    amantaMonth: month.amantaMonth,
    lagnas: needsLagna
      ? calculateDailyLagnas(carrier, lat, lon, parseClockMinutes(sun.sunrise)).map((l) => ({ sign: l.rashiIdx, from: midnight + l.startMinutes * 60000, to: midnight + l.endMinutes * 60000 }))
      : undefined,
  })[kind];
}

/**
 * The coming good days for one kind of work, in date order: the Calendar's own day list (gold, travel and
 * savings: TRADITION_RULES) without the days of a bad Tara or Moon, when the birth Nakshatra or Rashi is known.
 * No points: a day passes or it does not, and every reason is shown.
 */
export function findPersonalMuhurtas(options: {
  eventType: MuhurtaEventType;
  startDate?: Date;
  scanDays: number; // 7 Free, 30 Rewarded Ad, 90/365 Muhurta Pack or PRO
  lat: number;
  lon: number;
  natalNakshatraIndex?: number; // 0..26
  natalMoonSignIndex?: number; // 0..11
  /** Stops after so many days. */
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
    maxResults = Infinity,
  } = options;

  const baseCivil = startDate
    ? isDateCarrier(startDate)
      ? getCivilDateParts(startDate)
      : getIstCivilDateParts(startDate)
    : getIstCivilDateParts(new Date());

  const clampedDays = Math.max(7, Math.min(365, Math.round(scanDays)));
  const candidates: MuhurtaRecommendation[] = [];

  const tradition = isTraditionEvent(eventType) ? TRADITION_RULES[eventType] : undefined;
  const dayListKind = isTraditionEvent(eventType) ? undefined : DAY_LIST_KIND[eventType];
  const tamilWedding = eventType === 'vivaha' && localAlmanacOf(resolveStateFromCoordinatesSync(lat, lon)) === 'tamil';

  /** Tara and Moon of a moment for the user; 0 = not known. */
  const personal = (at: Date) => {
    const p = calculatePlanetaryPositions(at);
    const moon = ((p.moon % 360) + 360) % 360;
    const elongation = (((p.moon - p.sun) % 360) + 360) % 360;
    const tara = typeof natalNakshatraIndex === 'number' ? ((Math.floor((moon * 27) / 360) - natalNakshatraIndex + 27) % 9) + 1 : 0;
    const house = typeof natalMoonSignIndex === 'number' ? ((Math.floor(moon / 30) - natalMoonSignIndex + 12) % 12) + 1 : 0;
    const fits = [...(tara ? [taraFit(tara)] : []), ...(house ? [moonHouseFit(house, elongation < 180)] : [])];
    return { tara, house, fits };
  };
  const suitsUser = (at: Date) => !personal(at).fits.includes('bad');

  for (let offset = 0; offset < clampedDays && candidates.length < maxResults; offset++) {
    const dayCivil = addCivilDays(baseCivil, offset);
    const weekday = getCivilWeekday(dayCivil);
    if (tradition && !tradition.weekdays.has(weekday)) continue;
    const ceremony = dayListKind ? ceremonyWindow(dayListKind, dayCivil, weekday, lat, lon) : null;
    if (dayListKind && !ceremony) continue;
    const midnight = istInstantFromMinutes(dayCivil, 0).getTime();
    const minutesOf = (ms: number) => (ms - midnight) / 60000;
    const times = dayTimes(dayCivil, weekday, lat, lon);
    let win: [number, number] | undefined;
    if (ceremony) {
      win = [Math.ceil(minutesOf(ceremony.from)), Math.floor(minutesOf(ceremony.to))];
      // The Moon can pass into the next nakshatra or sign inside the window: all of it must suit
      const checks = [win[0] + EDGE_MINUTES, (win[0] + win[1]) / 2, win[1] - EDGE_MINUTES];
      if (!checks.every((minute) => suitsUser(istInstantFromMinutes(dayCivil, minute)))) continue;
    } else {
      // The first good stretch that keeps a favourable nakshatra, a clean Tithi and yoga, without Bhadra, from start to end
      win = times.slots.find((slot) =>
        [slot[0] + 1, slot[1] - 1].every((minute) => {
          const at = istInstantFromMinutes(dayCivil, minute);
          const q = calculatePanjika(at, lat, lon);
          return (
            tradition!.nakshatras.has((q.nakshatra.number || 1) - 1) &&
            !RIKTA_AND_AVOID_TITHIS.has(q.tithi.number) &&
            !BAD_YOGAS.has(q.yoga.number) &&
            q.karana.nameKey !== 'Vishti' &&
            suitsUser(at)
          );
        })
      );
      if (!win) continue;
    }
    // The day is named by the middle of its own good time.
    const dtIst = istInstantFromMinutes(dayCivil, (win[0] + win[1]) / 2);
    const p = calculatePanjika(dtIst, lat, lon);
    const tithiNum = p.tithi.number; // 1..30
    const nakIdx = Math.max(0, Math.min(26, (p.nakshatra.number || 1) - 1));
    const sunSignIdx = Math.floor((((calculatePlanetaryPositions(dtIst).sun % 360) + 360) % 360) / 30);
    const own = personal(dtIst);
    const tarabalaGroup = own.tara || undefined;
    const chandrabalaHouse = own.house || undefined;
    const fit = own.fits.length === 0 ? undefined : own.fits.includes('middling') ? 'middling' : 'good';

    const nakTri = NAKSHATRA_NAMES_TRILINGUAL[nakIdx] || { en: p.nakshatra.nameKey, hi: p.nakshatra.nameKey, or: p.nakshatra.nameKey };
    const tithiBaseKey = p.tithi.nameKey.replace(/^(Shukla|Krishna)\s+/i, '').trim();
    const tithiTri = TITHI_NAMES_TRILINGUAL[tithiBaseKey] || { en: p.tithi.nameKey, hi: p.tithi.nameKey, or: p.tithi.nameKey };
    const taraTri = tarabalaGroup ? TARA_LABELS[tarabalaGroup] : undefined;

    const windowEndDate = win[1] > 1440 ? addCivilDays(dayCivil, 1).day : undefined;
    const windowAfterMidnight = win[0] >= 1440;

    // Only what was really checked for this kind of work is said. The hours of a day list may hold Rahu Kaal
    // (shown beside them), so only the hours of gold, travel and savings are called free of it.
    const isGuruRaviPushya = nakIdx === 7 && (weekday === 4 || weekday === 0);
    const guruShukraChecked = (eventType === 'vivaha' && !tamilWedding) || eventType === 'griha_pravesh';
    const tags: Array<{ en: string; hi: string; or: string }> = [];
    if (isGuruRaviPushya) {
      tags.push(
        weekday === 4
          ? { en: 'Guru Pushya', hi: 'गुरु पुष्य', or: 'ଗୁରୁ ପୁଷ୍ୟା' }
          : { en: 'Ravi Pushya', hi: 'रवि पुष्य', or: 'ରବି ପୁଷ୍ୟା' }
      );
    } else if (guruShukraChecked) {
      tags.push({ en: 'Guru and Shukra visible', hi: 'गुरु-शुक्र उदित', or: 'ଗୁରୁ-ଶୁକ୍ର ଉଦିତ' });
      if (sunSignIdx !== 8 && sunSignIdx !== 11) tags.push({ en: 'Not in Kharmas', hi: 'खरमास नहीं', or: 'ଖରମାସ ନୁହେଁ' });
    } else {
      tags.push({ en: 'Good Tithi and Nakshatra', hi: 'शुभ तिथि-नक्षत्र', or: 'ଶୁଭ ତିଥି-ନକ୍ଷତ୍ର' });
    }
    if (tradition) tags.push({ en: 'Outside Rahu Kaal', hi: 'राहु काल से बाहर', or: 'ରାହୁ କାଳ ବାହାରେ' });

    const reasons = {
      en: [`Good Nakshatra for this work (${nakTri.en})`, taraTri?.en, chandrabalaHouse && `Moon in house ${chandrabalaHouse} from your Rashi`],
      hi: [`इस काम के लिए शुभ नक्षत्र (${nakTri.hi})`, taraTri?.hi, chandrabalaHouse && `आपकी राशि से चंद्र भाव ${chandrabalaHouse}`],
      or: [`ଏହି କାମ ପାଇଁ ଶୁଭ ନକ୍ଷତ୍ର (${nakTri.or})`, taraTri?.or, chandrabalaHouse && `ଆପଣଙ୍କ ରାଶିରୁ ଚନ୍ଦ୍ର ଭାବ ${chandrabalaHouse}`],
    };
    const line = (parts: Array<string | number | undefined>) => parts.filter(Boolean).join(' • ');

    candidates.push({
      dateStr: formatCivilYMD(dayCivil),
      weekdayIndex: weekday,
      fit,
      tithiNum,
      paksha: p.tithi.paksha,
      tithiName: tithiTri,
      nakshatraIndex: nakIdx,
      nakshatraName: nakTri,
      tarabalaGroup,
      chandrabalaHouse,
      auspiciousWindow: `${fmtMins12h(win[0])} – ${fmtMins12h(win[1])}`,
      windowMinutes: win,
      endsAt: midnight + win[1] * 60000,
      windowEndDate,
      windowAfterMidnight,
      rahuKaal: times.rahuLabel,
      rahuInside: Math.max(win[0], times.rahu[0]) < Math.min(win[1], times.rahu[1]),
      sunrise: times.sunrise,
      sunset: times.sunset,
      shuddhiTag: { en: line(tags.map((t) => t.en)), hi: line(tags.map((t) => t.hi)), or: line(tags.map((t) => t.or)) },
      reasons: { en: line(reasons.en), hi: line(reasons.hi), or: line(reasons.or) },
    });
  }

  return { eventType, scannedDays: clampedDays, candidates };
}
