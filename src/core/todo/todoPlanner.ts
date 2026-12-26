// Pure planning helpers for the Vedic Tasks page.
// All time windows, Panjika Tithi/Nakshatra, Choghadiya, and Planetary Hora derive
// from the real astronomical engines — NOAA sun times (calculateSunTimes),
// Surya Siddhanta ephemeris (calculatePanjika), and Odisha Choghadiya / Hora.
// No fake or hardcoded schedules anywhere.
import { calculateSunTimes } from '../astronomy/solar_lunar';
import {
  IST_OFFSET_MINUTES,
  civilDate,
  getCivilDateParts,
  istInstantFromMinutes,
} from '../astronomy/istTime';
import { calculateMuhurtas } from '../panjika/muhurta';
import { calculatePanjika } from '../panjika/panjika_engine';
import {
  calculateChoghadiya,
  calculatePlanetaryHoras,
} from '../panjika/odia_calendar_engine';
import {
  findNearestOdishaCity,
  getRepresentativeLocationForState,
  getSavedUserLocation,
} from '../geo/mobileLocationService';
import {
  NAKSHATRA_MAP,
  TITHI_NAME_MAP,
  YOGA_MAP,
} from '../../localization/i18n';
import type {
  MuhurtaKey,
  TaskCategory,
  TaskFrequency,
  VedicTask,
} from '../../types/todo';

export interface ActiveLocationInfo {
  lat: number;
  lon: number;
  name: { or: string; hi: string; en: string };
}

export interface DayWindows {
  sunrise: string;
  sunset: string;
  brahma: { start: string; end: string };
  abhijit: { start: string; end: string; isAuspicious: boolean };
  vijaya: { start: string; end: string };
  godhuli: { start: string; end: string };
  rahu: { start: string; end: string };
  yamaganda: { start: string; end: string };
  gulika: { start: string; end: string };
  locationName: { or: string; hi: string; en: string };
  lat: number;
  lon: number;
}

export function getActiveLocationInfo(preferredLang?: 'or' | 'hi' | 'en'): ActiveLocationInfo {
  try {
    const savedCity = getSavedUserLocation();
    if (
      savedCity &&
      typeof savedCity.lat === 'number' &&
      typeof savedCity.lon === 'number'
    ) {
      return {
        lat: savedCity.lat,
        lon: savedCity.lon,
        name: {
          or: savedCity.nameOr,
          hi: savedCity.nameHi,
          en: savedCity.nameEn,
        },
      };
    }

    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('divyajyoti_user_location');
      if (raw) {
        const p = JSON.parse(raw) as {
          lat?: number;
          lon?: number;
          latitude?: number;
          longitude?: number;
          name?: string;
        };
        const lat = p.lat ?? p.latitude;
        const lon = p.lon ?? p.longitude;
        if (typeof lat === 'number' && typeof lon === 'number') {
          const nearest = findNearestOdishaCity(lat, lon);
          return {
            lat,
            lon,
            name: p.name
              ? { or: p.name, hi: p.name, en: p.name }
              : { or: nearest.nameOr, hi: nearest.nameHi, en: nearest.nameEn },
          };
        }
      }
    }
  } catch {
    /* SSR / private mode */
  }

  // Pan-India smart fallback: use New Delhi when app language is Hindi/English (or unset, as English is default), or Puri for Odia
  try {
    const storedLang =
      typeof localStorage !== 'undefined' ? localStorage.getItem('divyajyoti_lang') : null;
    const activeLang = preferredLang || (storedLang as 'or' | 'hi' | 'en' | null) || 'en';
    const targetState = activeLang === 'or' ? 'Odisha' : 'Delhi';
    const rep = getRepresentativeLocationForState(targetState);
    return {
      lat: rep.lat,
      lon: rep.lon,
      name: {
        or: rep.nameOr,
        hi: rep.nameHi,
        en: rep.nameEn,
      },
    };
  } catch {
    /* ignore */
  }

  // Fallback New Delhi
  return {
    lat: 28.6139,
    lon: 77.2090,
    name: {
      or: 'ନୂଆଦିଲ୍ଲୀ (ଦିଲ୍ଲୀ)',
      hi: 'नई दिल्ली (दिल्ली)',
      en: 'New Delhi',
    },
  };
}

export function getDefaultLocation(): { lat: number; lon: number } {
  const { lat, lon } = getActiveLocationInfo();
  return { lat, lon };
}

/** Format minutes since midnight (0..1439, wraps cleanly) into "hh:mm AM/PM". */
export function formatMinutesTo12hTime(totalMinutes: number): string {
  let m = Math.round(totalMinutes) % 1440;
  if (m < 0) m += 1440;
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(displayHours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getTodayWindows(
  date: Date = new Date(),
  preferredLang?: 'or' | 'hi' | 'en'
): DayWindows {
  const loc = getActiveLocationInfo(preferredLang);
  const carrier = civilDate(date.getFullYear(), date.getMonth(), date.getDate());
  const sun = calculateSunTimes(carrier, loc.lat, loc.lon, IST_OFFSET_MINUTES);
  const m = calculateMuhurtas(carrier, sun.sunrise, sun.sunset);

  const sunriseMin = timeStrToMinutes(sun.sunrise);
  const sunsetMin = timeStrToMinutes(sun.sunset);
  const dayDuration = (sunsetMin - sunriseMin + 1440) % 1440;
  const fifteenthPart = dayDuration / 15;

  // Vijay Muhurta = 11th of 15 daytime Muhurtas (classical time for decisive karma/work)
  const vijayaStart = sunriseMin + 10 * fifteenthPart;
  const vijayaEnd = sunriseMin + 11 * fifteenthPart;

  // Godhuli Muhurta = 24 min before sunset to 24 min after sunset
  const godhuliStart = sunsetMin - 24;
  const godhuliEnd = sunsetMin + 24;

  return {
    sunrise: sun.sunrise,
    sunset: sun.sunset,
    brahma: { start: m.brahmaMuhurta.start, end: m.brahmaMuhurta.end },
    abhijit: {
      start: m.abhijit.start,
      end: m.abhijit.end,
      isAuspicious: m.abhijit.isAuspicious,
    },
    vijaya: {
      start: formatMinutesTo12hTime(vijayaStart),
      end: formatMinutesTo12hTime(vijayaEnd),
    },
    godhuli: {
      start: formatMinutesTo12hTime(godhuliStart),
      end: formatMinutesTo12hTime(godhuliEnd),
    },
    rahu: { start: m.rahuKaal.start, end: m.rahuKaal.end },
    yamaganda: { start: m.yamaganda.start, end: m.yamaganda.end },
    gulika: { start: m.gulika.start, end: m.gulika.end },
    locationName: loc.name,
    lat: loc.lat,
    lon: loc.lon,
  };
}

/** "04:30 AM" or "04:30" -> minutes since midnight. Returns -1 on bad input. */
export function timeStrToMinutes(timeStr: string): number {
  if (!timeStr) return -1;
  const parts = timeStr.trim().split(/[:\s]/);
  if (parts.length < 2) return -1;
  let hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return -1;
  const period = (parts[2] || '').toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/** The longest part of a good time that lies outside Rahu Kaal and Yamagandam; null when under five minutes are left. */
export function goodPart(w: DayWindows, from: number, to: number): { from: number; to: number } | null {
  let parts = [{ from, to }];
  for (const bad of [w.rahu, w.yamaganda]) {
    const a = timeStrToMinutes(bad.start);
    const b = timeStrToMinutes(bad.end);
    if (a < 0 || b < 0) continue;
    parts = parts.flatMap((p) =>
      b <= p.from || a >= p.to ? [p] : [{ from: p.from, to: a }, { from: b, to: p.to }].filter((x) => x.to > x.from)
    );
  }
  const best = parts.sort((x, y) => y.to - y.from - (x.to - x.from))[0];
  return best && best.to - best.from >= 5 ? best : null;
}

/**
 * When a muhurta is really good on that day: its first minute outside Rahu Kaal and Yamagandam. Null when no part
 * is left (Abhijit on a Wednesday; Vijaya always lies inside Rahu Kaal on a Thursday and Yamagandam on a Saturday).
 */
export function muhurtaStart(w: DayWindows, key: 'brahma' | 'abhijit' | 'vijaya' | 'godhuli'): string | null {
  if (key === 'abhijit' && !w.abhijit.isAuspicious) return null;
  const from = timeStrToMinutes(w[key].start);
  const to = timeStrToMinutes(w[key].end);
  if (from < 0 || to <= from) return from < 0 ? null : w[key].start;
  const part = goodPart(w, from, to);
  return part ? formatMinutesTo12hTime(part.from) : null;
}

export type NowKind = 'auspicious' | 'inauspicious' | 'neutral';

export interface NowStatus {
  kind: NowKind;
  windowName:
    | 'brahma'
    | 'abhijit'
    | 'vijaya'
    | 'godhuli'
    | 'rahu'
    | 'yamaganda'
    | 'gulika'
    | null;
  endsInMin: number;
}

/** Classify the current moment against the day's real windows. */
export function nowStatus(w: DayWindows, now: Date = new Date()): NowStatus {
  const n = now.getHours() * 60 + now.getMinutes();
  const inWin = (s: string, e: string) => {
    const a = timeStrToMinutes(s);
    const b = timeStrToMinutes(e);
    if (a < 0 || b < 0) return -1;
    if (a <= b) return n >= a && n < b ? b - n : -1;
    return n >= a || n < b ? (n >= a ? 1440 - n + b : b - n) : -1;
  };
  // Rahu Kaal and Yamagandam first: no moment inside them is ever called good (Abhijit can begin inside one)
  const checks: Array<[NowStatus['windowName'], string, string, NowKind]> = [
    ['rahu', w.rahu.start, w.rahu.end, 'inauspicious'],
    ['yamaganda', w.yamaganda.start, w.yamaganda.end, 'inauspicious'],
    ['brahma', w.brahma.start, w.brahma.end, 'auspicious'],
    [
      'abhijit',
      w.abhijit.start,
      w.abhijit.end,
      w.abhijit.isAuspicious ? 'auspicious' : 'neutral',
    ],
    ['vijaya', w.vijaya.start, w.vijaya.end, 'auspicious'],
    ['godhuli', w.godhuli.start, w.godhuli.end, 'auspicious'],
    ['gulika', w.gulika.start, w.gulika.end, 'neutral'],
  ];
  for (const [name, s, e, kind] of checks) {
    const left = inWin(s, e);
    if (left < 0) continue;
    // A good time is over where a bad one begins
    const untilBad = [w.rahu.start, w.yamaganda.start].map(timeStrToMinutes).filter(m => m > n).map(m => m - n);
    return { kind, windowName: name, endsInMin: kind === 'auspicious' ? Math.min(left, ...untilBad) : left };
  }
  return { kind: 'neutral', windowName: null, endsInMin: 0 };
}

export interface NextWindow {
  name: 'brahma' | 'abhijit' | 'vijaya';
  startsInMin: number;
  start: string;
}

/** Next upcoming auspicious window start after `now` (null if none left today). */
export function nextAuspicious(
  w: DayWindows,
  now: Date = new Date()
): NextWindow | null {
  const n = now.getHours() * 60 + now.getMinutes();
  const cands: NextWindow[] = [];
  for (const name of ['brahma', 'abhijit', 'vijaya'] as const) {
    const start = muhurtaStart(w, name);
    const m = start ? timeStrToMinutes(start) : -1;
    if (start && m > n) cands.push({ name, startsInMin: m - n, start });
  }
  cands.sort((x, y) => x.startsInMin - y.startsInMin);
  return cands[0] || null;
}

export function suggestMuhurtaKey(
  energy: VedicTask['energyAlignment']
): MuhurtaKey {
  if (energy === 'Sattva') return 'brahma';
  if (energy === 'Rajas') return 'abhijit';
  return 'any';
}

// ── Real Panchanga Summary (Tithi, Nakshatra, Yoga) ──

export interface DayPanchangaSummary {
  dateKey: string;
  tithiNumber: number;
  paksha: 'Shukla' | 'Krishna';
  lunarIlluminationPct: number;
  tithiLabel: { or: string; hi: string; en: string };
  shortTithi: { or: string; hi: string; en: string };
  tithiEndTime: string;
  tithiPercentage: number;
  nakshatraLabel: { or: string; hi: string; en: string };
  nakshatraRuler: string;
  yogaLabel: { or: string; hi: string; en: string };
  sunrise: string;
  sunset: string;
}

export function getDayPanchangaSummary(
  date: Date = new Date(),
  useLiveInstant = false,
  preferredLang?: 'or' | 'hi' | 'en'
): DayPanchangaSummary {
  const loc = getActiveLocationInfo(preferredLang);
  const parts = getCivilDateParts(date);
  const carrier = civilDate(parts.year, parts.month, parts.day);
  const sun = calculateSunTimes(carrier, loc.lat, loc.lon, IST_OFFSET_MINUTES);
  const queryInstant = useLiveInstant
    ? date
    : istInstantFromMinutes(parts, Math.round(sun.sunriseMinutes));

  const p = calculatePanjika(queryInstant, loc.lat, loc.lon);

  const [pakshaRaw, ...tithiRest] = p.tithi.nameKey.split(' ');
  const paksha: 'Shukla' | 'Krishna' = pakshaRaw === 'Shukla' ? 'Shukla' : 'Krishna';
  const tithiRawName = tithiRest.join(' ') || p.tithi.nameKey;
  const pakshaOr = paksha === 'Shukla' ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ';
  const pakshaHi = paksha === 'Shukla' ? 'शुक्ल' : 'कृष्ण';
  const tithiNameOr = TITHI_NAME_MAP[tithiRawName]?.or || tithiRawName;
  const tithiNameHi = TITHI_NAME_MAP[tithiRawName]?.hi || tithiRawName;

  const nakOr = NAKSHATRA_MAP[p.nakshatra.nameKey]?.or || p.nakshatra.nameKey;
  const nakHi = NAKSHATRA_MAP[p.nakshatra.nameKey]?.hi || p.nakshatra.nameKey;

  const yogaOr = YOGA_MAP[p.yoga.nameKey]?.or || p.yoga.nameKey;
  const yogaHi = YOGA_MAP[p.yoga.nameKey]?.hi || p.yoga.nameKey;

  // Real astronomical lunar illumination derived from exact synodic tithi progress (1..30)
  const synodicProgress = ((Math.max(1, Math.min(30, p.tithi.number)) - 1 + (p.tithi.percentage || 0) / 100) / 30);
  const lunarIlluminationPct = Math.max(
    0,
    Math.min(100, Math.round(0.5 * (1 - Math.cos(synodicProgress * Math.PI * 2)) * 100))
  );

  return {
    dateKey: dayKey(date),
    tithiNumber: p.tithi.number,
    paksha,
    lunarIlluminationPct,
    tithiLabel: {
      or: `${pakshaOr} ${tithiNameOr}`,
      hi: `${pakshaHi} ${tithiNameHi}`,
      en: p.tithi.nameKey,
    },
    shortTithi: {
      or: `${paksha === 'Shukla' ? 'ଶୁ.' : 'କୃ.'} ${tithiNameOr}`,
      hi: `${paksha === 'Shukla' ? 'शु.' : 'कृ.'} ${tithiNameHi}`,
      en: `${paksha === 'Shukla' ? 'S.' : 'K.'} ${tithiRawName}`,
    },
    tithiEndTime: p.tithi.endTime,
    tithiPercentage: p.tithi.percentage,
    nakshatraLabel: {
      or: nakOr,
      hi: nakHi,
      en: p.nakshatra.nameKey,
    },
    nakshatraRuler: p.nakshatra.ruler,
    yogaLabel: {
      or: yogaOr,
      hi: yogaHi,
      en: p.yoga.nameKey,
    },
    sunrise: sun.sunrise,
    sunset: sun.sunset,
  };
}

export interface TaskTimeSafety {
  level: 'auspicious' | 'caution' | 'neutral';
  reasonKey:
    | 'brahma'
    | 'abhijit'
    | 'vijaya'
    | 'godhuli'
    | 'rahu'
    | 'yamaganda'
    | 'choghadiya_shubh'
    | 'choghadiya_ashubh'
    | 'picked'
    | 'neutral';
  label: { or: string; hi: string; en: string };
  suggestedTime24?: string;
  suggestedTime12?: string;
  suggestedLabel?: { or: string; hi: string; en: string };
}

export function formatMinutesTo24hTime(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Evaluates a scheduled task's due time against real astronomical Muhurtas,
 * Rahu Kaal, Yamaganda, and daytime Choghadiya — proposing the nearest real
 * auspicious slot whenever a conflict with Rahu/Yamaganda/Ashubha Choghadiya occurs.
 */
export function evaluateTaskTimeSafety(
  dueTime: string | undefined,
  windows: DayWindows,
  chronometry?: LiveAstroChronometry
): TaskTimeSafety | null {
  if (!dueTime) return null;
  const mins = timeStrToMinutes(dueTime);
  if (mins < 0) return null;

  const inRange = (startStr: string, endStr: string) => {
    const s = timeStrToMinutes(startStr);
    const e = timeStrToMinutes(endStr);
    if (s < 0 || e < 0) return false;
    return s <= e ? mins >= s && mins < e : mins >= s || mins < e;
  };

  const rahuStart = timeStrToMinutes(windows.rahu.start);
  const rahuEnd = timeStrToMinutes(windows.rahu.end);
  const yamaStart = timeStrToMinutes(windows.yamaganda.start);
  const yamaEnd = timeStrToMinutes(windows.yamaganda.end);

  const isAvoid = (m: number) =>
    (rahuStart >= 0 && m >= rahuStart && m < rahuEnd) ||
    (yamaStart >= 0 && m >= yamaStart && m < yamaEnd);

  const findNearestSafeSlot = (): {
    time24: string;
    time12: string;
    label: { or: string; hi: string; en: string };
  } => {
    const candidates: Array<{
      min: number;
      label: { or: string; hi: string; en: string };
    }> = [];

    for (const [key, label] of [
      ['abhijit', { or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', hi: 'अभिजित मुहूर्त', en: 'Abhijit Muhurta' }],
      ['vijaya', { or: 'ବିଜୟ ମୁହୂର୍ତ୍ତ', hi: 'विजय मुहूर्त', en: 'Vijaya Muhurta' }],
      ['godhuli', { or: 'ଗୋଧୂଳି ବେଳା', hi: 'गोधूलि बेला', en: 'Godhuli Muhurta' }],
    ] as const) {
      const start = muhurtaStart(windows, key);
      if (start) candidates.push({ min: timeStrToMinutes(start), label });
    }
    if (chronometry) {
      for (const slot of chronometry.dayChoghadiya) {
        if (slot.kind === 'auspicious' && !isAvoid(slot.startMin + 5)) {
          candidates.push({
            min: slot.startMin + 5,
            label: {
              or: `${slot.name.or} ଚୌଘଡ଼ିଆ`,
              hi: `${slot.name.hi} चौघड़िया`,
              en: `${slot.name.en} Choghadiya`,
            },
          });
        }
      }
    }
    const bMin = timeStrToMinutes(windows.brahma.start);
    if (bMin >= 0 && !isAvoid(bMin)) {
      candidates.push({
        min: bMin,
        label: { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', hi: 'ब्रह्म मुहूर्त', en: 'Brahma Muhurta' },
      });
    }

    // Prefer nearest safe slot AFTER current dueTime, else closest overall
    const after = candidates
      .filter(c => c.min > mins)
      .sort((a, b) => a.min - b.min);
    const best =
      after[0] ||
      candidates.sort((a, b) => Math.abs(a.min - mins) - Math.abs(b.min - mins))[0] || {
        min: Math.max(0, rahuEnd + 5),
        label: { or: 'ଶୁଭ ସମୟ', hi: 'शुभ समय', en: 'Safe Slot' },
      };

    return {
      time24: formatMinutesTo24hTime(best.min),
      time12: formatMinutesTo12hTime(best.min),
      label: best.label,
    };
  };

  // Check inauspicious Rahu & Yamaganda first so warnings are never masked
  if (inRange(windows.rahu.start, windows.rahu.end)) {
    const sug = findNearestSafeSlot();
    return {
      level: 'caution',
      reasonKey: 'rahu',
      label: {
        or: 'ରାହୁ କାଳରେ ପଡ଼ୁଛି',
        hi: 'राहु काल में पड़ रहा है',
        en: 'Overlaps Rahu Kaal',
      },
      suggestedTime24: sug.time24,
      suggestedTime12: sug.time12,
      suggestedLabel: sug.label,
    };
  }
  if (inRange(windows.yamaganda.start, windows.yamaganda.end)) {
    const sug = findNearestSafeSlot();
    return {
      level: 'caution',
      reasonKey: 'yamaganda',
      label: {
        or: 'ଯମଗଣ୍ଡ କାଳରେ ପଡ଼ୁଛି',
        hi: 'यमगण्ड काल में पड़ रहा है',
        en: 'Overlaps Yamaganda',
      },
      suggestedTime24: sug.time24,
      suggestedTime12: sug.time12,
      suggestedLabel: sug.label,
    };
  }

  // Peak auspicious Muhurtas
  if (inRange(windows.brahma.start, windows.brahma.end)) {
    return {
      level: 'auspicious',
      reasonKey: 'brahma',
      label: { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', hi: 'ब्रह्म मुहूर्त', en: 'Brahma Muhurta' },
    };
  }
  if (windows.abhijit.isAuspicious && inRange(windows.abhijit.start, windows.abhijit.end)) {
    return {
      level: 'auspicious',
      reasonKey: 'abhijit',
      label: { or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', hi: 'अभिजित मुहूर्त', en: 'Abhijit Muhurta' },
    };
  }
  if (inRange(windows.vijaya.start, windows.vijaya.end)) {
    return {
      level: 'auspicious',
      reasonKey: 'vijaya',
      label: { or: 'ବିଜୟ ମୁହୂର୍ତ୍ତ', hi: 'विजय मुहूर्त', en: 'Vijaya Muhurta' },
    };
  }
  if (inRange(windows.godhuli.start, windows.godhuli.end)) {
    return {
      level: 'auspicious',
      reasonKey: 'godhuli',
      label: { or: 'ଗୋଧୂଳି ବେଳା', hi: 'गोधूलि बेला', en: 'Godhuli Muhurta' },
    };
  }

  // Real Choghadiya slot check
  if (chronometry) {
    const slot = chronometry.dayChoghadiya.find(
      s => mins >= s.startMin && mins < s.endMin
    );
    if (slot) {
      if (slot.kind === 'auspicious') {
        return {
          level: 'auspicious',
          reasonKey: 'choghadiya_shubh',
          label: {
            or: `${slot.name.or} ଚୌଘଡ଼ିଆ`,
            hi: `${slot.name.hi} चौघड़िया`,
            en: `${slot.name.en} Choghadiya`,
          },
        };
      }
      if (slot.kind === 'inauspicious') {
        const sug = findNearestSafeSlot();
        return {
          level: 'caution',
          reasonKey: 'choghadiya_ashubh',
          label: {
            or: `${slot.name.or} ଚୌଘଡ଼ିଆ (ସତର୍କ)`,
            hi: `${slot.name.hi} चौघड़िया (सतर्क)`,
            en: `${slot.name.en} Choghadiya`,
          },
          suggestedTime24: sug.time24,
          suggestedTime12: sug.time12,
          suggestedLabel: sug.label,
        };
      }
    }
  }

  return {
    level: 'neutral',
    reasonKey: 'neutral',
    label: { or: 'ସାଧାରଣ ସମୟ', hi: 'सामान्य समय', en: 'Standard Slot' },
  };
}

/**
 * The same for a task: inside the good time its user took over from the Panchang or the Calendar it is that good
 * time. A ceremony day is found by its own rules, which do not look at the Choghadiya. Rahu Kaal and Yamagandam still count.
 */
export function evaluateTaskTime(
  task: Pick<VedicTask, 'dueTime' | 'goodTime'>,
  day: Date,
  windows: DayWindows,
  chronometry?: LiveAstroChronometry
): TaskTimeSafety | null {
  const v = evaluateTaskTimeSafety(task.dueTime, windows, chronometry);
  const g = task.goodTime;
  if (!v || !g || v.level === 'auspicious' || v.reasonKey === 'rahu' || v.reasonKey === 'yamaganda' || g.date !== dayKey(day)) return v;
  const at = timeStrToMinutes(task.dueTime!);
  if (at < g.from || at >= g.to) return v;
  return { level: 'auspicious', reasonKey: 'picked', label: { or: 'ବାଛିଥିବା ଶୁଭ ସମୟ', hi: 'चुना हुआ शुभ समय', en: 'Good time you picked' } };
}

// ── Real Daytime & Live Choghadiya + Planetary Hora + Prahara ──

export interface ChoghadiyaEntry {
  index: number;
  period: 'day' | 'night';
  nameKey: string;
  name: { or: string; hi: string; en: string };
  kind: NowKind;
  startTime: string;
  endTime: string;
  startMin: number;
  endMin: number;
  ruler: { or: string; hi: string; en: string };
  guidance: { or: string; hi: string; en: string };
  isCurrent: boolean;
}

export interface PlanetaryHoraEntry {
  index: number;
  hourOfSunrise: number;
  period: 'day' | 'night';
  planetKey: string;
  planet: { or: string; hi: string; en: string };
  kind: NowKind;
  startTime: string;
  endTime: string;
  guidance: { or: string; hi: string; en: string };
  isCurrent: boolean;
}

export interface DishashoolInfo {
  weekdayIndex: number;
  directionKey: 'east' | 'north' | 'west' | 'south';
  avoidDirection: { or: string; hi: string; en: string };
  safeDirections: { or: string; hi: string; en: string };
  remedy: { or: string; hi: string; en: string };
}

export interface LiveAstroChronometry {
  isDaytime: boolean;
  prahara: number; // 1..4 daytime, 5..8 nighttime
  dayProgressPct: number; // 0..100 within 24h solar day starting sunrise
  dayChoghadiya: ChoghadiyaEntry[];
  nightChoghadiya: ChoghadiyaEntry[];
  currentChoghadiya: ChoghadiyaEntry;
  dayHoras: PlanetaryHoraEntry[];
  nightHoras: PlanetaryHoraEntry[];
  allHoras: PlanetaryHoraEntry[];
  currentHora: PlanetaryHoraEntry;
  dishashool: DishashoolInfo;
}

const CHOG_RULER_HI: Record<string, string> = {
  Moon: 'चन्द्र',
  Jupiter: 'बृहस्पति',
  Mercury: 'बुध',
  Venus: 'शुक्र',
  Sun: 'सूर्य',
  Mars: 'मंगल',
  Saturn: 'शनि',
};

const DISHASHOOL_BY_WEEKDAY: Record<number, DishashoolInfo> = {
  0: {
    weekdayIndex: 0,
    directionKey: 'west',
    avoidDirection: { or: 'ପଶ୍ଚିମ ଦିଗ', hi: 'पश्चिम दिशा', en: 'West Direction' },
    safeDirections: { or: 'ପୂର୍ବ ଓ ଉତ୍ତର ଶୁଭ', hi: 'पूर्व व उत्तर शुभ', en: 'East & North Auspicious' },
    remedy: {
      or: 'ପାନ ବା ଘୃତ ସେବନ କରି ୫ ପାଦ ପଛକୁ ଚାଲି ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ.',
      hi: 'पान या घी ग्रहण कर ५ कदम पीछे चलकर यात्रा आरंभ करें।',
      en: 'Take betel leaf or pure ghee before essential Westward travel.',
    },
  },
  1: {
    weekdayIndex: 1,
    directionKey: 'east',
    avoidDirection: { or: 'ପୂର୍ବ ଦିଗ', hi: 'पूर्व दिशा', en: 'East Direction' },
    safeDirections: { or: 'ଉତ୍ତର ଓ ପଶ୍ଚିମ ଶୁଭ', hi: 'उत्तर व पश्चिम शुभ', en: 'North & West Auspicious' },
    remedy: {
      or: 'ଦର୍ପଣରେ ମୁଖ ଦର୍ଶନ ଓ କ୍ଷୀର/ଦହି ସେବନ କରି ପ୍ରସ୍ଥାନ କରନ୍ତୁ.',
      hi: 'दर्पण में मुख देखकर या दूध पीकर प्रस्थान करें।',
      en: 'Look in a mirror or sip milk before essential Eastward travel.',
    },
  },
  2: {
    weekdayIndex: 2,
    directionKey: 'north',
    avoidDirection: { or: 'ଉତ୍ତର ଦିଗ', hi: 'उत्तर दिशा', en: 'North Direction' },
    safeDirections: { or: 'ପୂର୍ବ ଓ ଦକ୍ଷିଣ ଶୁଭ', hi: 'पूर्व व दक्षिण शुभ', en: 'East & South Auspicious' },
    remedy: {
      or: 'ଗୁଡ଼ ସେବନ କରି ହନୁମାନଙ୍କୁ ସ୍ମରଣ ପୂର୍ବକ ଯାତ୍ରା କରନ୍ତୁ.',
      hi: 'गुड़ खाकर श्री हनुमान जी का स्मरण कर प्रस्थान करें।',
      en: 'Take jaggery (gud) and remember Lord Hanuman before departing.',
    },
  },
  3: {
    weekdayIndex: 3,
    directionKey: 'north',
    avoidDirection: { or: 'ଉତ୍ତର ଦିଗ', hi: 'उत्तर दिशा', en: 'North Direction' },
    safeDirections: { or: 'ପୂର୍ବ ଓ ପଶ୍ଚିମ ଶୁଭ', hi: 'पूर्व व पश्चिम शुभ', en: 'East & West Auspicious' },
    remedy: {
      or: 'ଧନିଆ ବା ତିଳ ସେବନ କରି ଶ୍ରୀ ଗଣେଶଙ୍କୁ ପ୍ରଣାମ କରି ବାହାରନ୍ତୁ.',
      hi: 'धनिया या तिल ग्रहण कर श्री गणेश स्मरण के साथ निकलें।',
      en: 'Take coriander seeds or sesame and invoke Lord Ganesha.',
    },
  },
  4: {
    weekdayIndex: 4,
    directionKey: 'south',
    avoidDirection: { or: 'ଦକ୍ଷିଣ ଦିଗ', hi: 'दक्षिण दिशा', en: 'South Direction' },
    safeDirections: { or: 'ପୂର୍ବ ଓ ଉତ୍ତର ଶୁଭ', hi: 'पूर्व व उत्तर शुभ', en: 'East & North Auspicious' },
    remedy: {
      or: 'ଦହି ବା ଜିରା ସେବନ କରି ଗୁରୁ/ବିଷ୍ଣୁ ସ୍ମରଣ ସହ ଯାତ୍ରା କରନ୍ତୁ.',
      hi: 'दही या जीरा ग्रहण कर श्री हरि स्मरण सहित प्रस्थान करें।',
      en: 'Take curd (dahi) or cumin seeds before essential Southward travel.',
    },
  },
  5: {
    weekdayIndex: 5,
    directionKey: 'west',
    avoidDirection: { or: 'ପଶ୍ଚିମ ଦିଗ', hi: 'पश्चिम दिशा', en: 'West Direction' },
    safeDirections: { or: 'ପୂର୍ବ ଓ ଦକ୍ଷିଣ ଶୁଭ', hi: 'पूर्व व दक्षिण शुभ', en: 'East & South Auspicious' },
    remedy: {
      or: 'ଯଅ ବା ମିଶ୍ରି-ଦହି ସେବନ କରି ମହାଲକ୍ଷ୍ମୀ ସ୍ମରଣ ସହ ବାହାରନ୍ତୁ.',
      hi: 'जौ या दही-मिश्री ग्रहण कर माँ लक्ष्मी का स्मरण करें।',
      en: 'Take sweet curd or barley grains before essential Westward travel.',
    },
  },
  6: {
    weekdayIndex: 6,
    directionKey: 'east',
    avoidDirection: { or: 'ପୂର୍ବ ଦିଗ', hi: 'पूर्व दिशा', en: 'East Direction' },
    safeDirections: { or: 'ପଶ୍ଚିମ ଓ ଦକ୍ଷିଣ ଶୁଭ', hi: 'पश्चिम व दक्षिण शुभ', en: 'West & South Auspicious' },
    remedy: {
      or: 'ଅଦା ବା କଳା ରାଶି ସେବନ କରି ଶନି/ହନୁମାନ ସ୍ମରଣ ପୂର୍ବକ ବାହାରନ୍ତୁ.',
      hi: 'अदरक या काले तिल ग्रहण कर प्रस्थान करें।',
      en: 'Take ginger or black sesame seeds before essential Eastward travel.',
    },
  },
};

const CHOGHADIYA_GUIDANCE: Record<
  string,
  { or: string; hi: string; en: string }
> = {
  amrita: {
    or: 'ସମସ୍ତ ଶୁଭ କର୍ମ, ସାଧନା ଓ ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ ନିଷ୍ପତ୍ତି ପାଇଁ ସର୍ବୋତ୍ତମ।',
    hi: 'सभी शुभ कार्य, साधना व महत्वपूर्ण निर्णयों के लिए सर्वोत्तम।',
    en: 'Best for sacred Sadhana, key decisions & creative deep work.',
  },
  shubha: {
    or: 'ଶିକ୍ଷା, ଯୋଜନା, ପୂଜା ଓ ନୂତନ ଶୁଭାରମ୍ଭ ପାଇଁ ଅତ୍ୟନ୍ତ ପ୍ରଶସ୍ତ।',
    hi: 'शिक्षा, योजना, पूजा व नए शुभ आरंभ के लिए अत्यंत श्रेष्ठ।',
    en: 'Auspicious for learning, strategy, study & new launches.',
  },
  labha: {
    or: 'ବ୍ୟବସାୟ, ଆର୍ଥିକ କାରବାର, କ୍ୟାରିୟର ଓ ଲାଭଜନକ କର୍ମ ପାଇଁ ଶୁଭ।',
    hi: 'व्यापार, आर्थिक लेन-देन, करियर व लाभकारी कर्म के लिए शुभ।',
    en: 'Favorable for business, finance, client calls & productive output.',
  },
  chara: {
    or: 'ଯାତ୍ରା, ଯୋଗାଯୋଗ, ଗତିଶୀଳ କାର୍ଯ୍ୟ ଓ ବୈଠକ ପାଇଁ ଅନୁକୂଳ।',
    hi: 'यात्रा, संवाद, गतिशील कार्य व बैठकों के लिए अनुकूल।',
    en: 'Dynamic energy for travel, meetings, outreach & communication.',
  },
  udvega: {
    or: 'ମାନସିକ ଚାପ ସମ୍ଭାବନା; ପ୍ରଶାସନିକ କାମ ଛଡ଼ା ନୂଆ କାମ ଟାଳନ୍ତୁ।',
    hi: 'मानसिक चिंता की संभावना; प्रशासनिक कार्य छोड़ नया काम टालें।',
    en: 'Restless period — prefer routine admin or calm pranayama.',
  },
  roga: {
    or: 'ବିବାଦ ଓ କ୍ଳାନ୍ତି ଏଡ଼ାନ୍ତୁ; ସ୍ୱାସ୍ଥ୍ୟ ବିଶ୍ରାମ ଓ ମନ୍ତ୍ର ସ୍ମରଣ କରନ୍ତୁ।',
    hi: 'विवाद व थकान से बचें; विश्राम व मंत्र स्मरण करें।',
    en: 'Avoid conflicts or risk; ideal for maintenance & mindful pause.',
  },
  kaala: {
    or: 'ମନ୍ଦ କାଳ; ଶୁଭାରମ୍ଭ ନ କରି ଦୈନନ୍ଦିନ ସଫେଇ ଓ ସମୀକ୍ଷା କରନ୍ତୁ।',
    hi: 'प्रतिकूल काल; नया शुभ कार्य न कर दैनिक समीक्षा करें।',
    en: 'Cautionary slot — avoid major launches, focus on cleanup.',
  },
};

const HORA_GUIDANCE: Record<
  string,
  { or: string; hi: string; en: string }
> = {
  sun: {
    or: 'ନେତୃତ୍ୱ, ପ୍ରଶାସନିକ କାର୍ଯ୍ୟ, ସୂର୍ଯ୍ୟ ଉପାସନା ଓ ଦୃଢ଼ ସଂକଳ୍ପ ପାଇଁ ଉତ୍ତମ।',
    hi: 'नेतृत्व, सरकारी कार्य, सूर्य उपासना व दृढ़ संकल्प के लिए उत्तम।',
    en: 'Authority, leadership decisions, Surya Sadhana & vitality.',
  },
  venus: {
    or: 'ସୃଜନଶୀଳ ଡିଜାଇନ୍, କଳା, ସମ୍ପର୍କ ସୁଧାର ଓ ଆର୍ଥିକ ଯୋଜନା ପାଇଁ ଶୁଭ।',
    hi: 'सृजनात्मक कार्य, कला, संबंध व आर्थिक समृद्धि के लिए शुभ।',
    en: 'Creative design, harmony, aesthetics & joyful collaboration.',
  },
  mercury: {
    or: 'କୋଡିଂ, ଲେଖନ, ହିସାବ-କିତାବ, ଅଧ୍ୟୟନ ଓ ବୌଦ୍ଧିକ ବାର୍ତ୍ତାଳାପ ପାଇଁ ଶ୍ରେଷ୍ଠ।',
    hi: 'लेखन, गणना, अध्ययन, व्यापार व बौद्धिक संवाद के लिए श्रेष्ठ।',
    en: 'Peak focus for analysis, writing, study, trade & agreements.',
  },
  moon: {
    or: 'ଶାନ୍ତ ଚିନ୍ତନ, ପରିବାର ସେବା, ଧ୍ୟାନ ଓ ସେବାମୂଳକ କାର୍ଯ୍ୟ ପାଇଁ ଅନୁକୂଳ।',
    hi: 'शांत चिंतन, परिवार सेवा, ध्यान व जल/रचनात्मक कार्यों के लिए अनुकूल।',
    en: 'Calm reflection, nurturing, intuition & mindful planning.',
  },
  saturn: {
    or: 'ଧୈର୍ଯ୍ୟ, ଶୃଙ୍ଖଳା, ଦୀର୍ଘକାଳୀନ ରକ୍ଷଣାବେକ୍ଷଣ ଓ କଠିନ ଅଭ୍ୟାସ ପାଇଁ ଠିକ୍।',
    hi: 'धैर्य, अनुशासन, शोध व दीर्घकालीन समीक्षा के लिए उपयुक्त।',
    en: 'Slow disciplined work, auditing, long-term patience & service.',
  },
  jupiter: {
    or: 'ସର୍ବଶ୍ରେଷ୍ଠ ଗୁରୁ ହୋରା — ଜ୍ଞାନ, ନିବେଶ, ଗୁରୁଜନ ପରାମର୍ଶ ଓ ଶୁଭ କର୍ମ।',
    hi: 'सर्वश्रेष्ठ गुरु होरा — ज्ञान, निवेश, मार्गदर्शन व शुभ आरंभ।',
    en: 'Most auspicious Guru Hora — wisdom, mentoring, finance & growth.',
  },
  mars: {
    or: 'ଶାରୀରିକ ବ୍ୟାୟାମ, ଦୃଢ଼ ପରିଶ୍ରମ ଓ ବକେୟା ସମାଧାନ; କ୍ରୋଧ ନିୟନ୍ତ୍ରଣ ରଖନ୍ତୁ।',
    hi: 'शारीरिक व्यायाम, साहसिक कार्य व अधूरे काम निपटाने हेतु उपयुक्त।',
    en: 'High physical/execution energy; tackle tough chores, avoid anger.',
  },
};

export function getLiveAstroChronometry(
  now: Date,
  windows: DayWindows
): LiveAstroChronometry {
  const sunriseMin = timeStrToMinutes(windows.sunrise);
  const sunsetMin = timeStrToMinutes(windows.sunset);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const dayDuration = Math.max(1, (sunsetMin - sunriseMin + 1440) % 1440);
  const nightDuration = Math.max(1, 1440 - dayDuration);

  const isDaytime = nowMin >= sunriseMin && nowMin < sunsetMin;
  // Vedic weekday starts at sunrise: before sunrise belongs to previous weekday's night
  const vedicWeekdayIdx =
    nowMin < sunriseMin ? (now.getDay() + 6) % 7 : now.getDay();

  // Compute today's daytime slots for the active date being inspected
  const dateWeekdayIdx = now.getDay();
  const dayChogRaw = calculateChoghadiya(
    sunriseMin,
    sunsetMin,
    dateWeekdayIdx,
    nowMin
  );
  const liveChogRaw = calculateChoghadiya(
    sunriseMin,
    sunsetMin,
    vedicWeekdayIdx,
    nowMin
  );

  const mapChog = (
    slot: ReturnType<typeof calculateChoghadiya>['dayChoghadiya'][number],
    forceCurrent = false
  ): ChoghadiyaEntry => ({
    index: slot.index,
    period: slot.period,
    nameKey: slot.nameKey,
    name: { or: slot.nameOr, hi: slot.nameHi, en: slot.nameEn },
    kind:
      slot.nature === 'shubh'
        ? 'auspicious'
        : slot.nature === 'ashubh'
          ? 'inauspicious'
          : 'neutral',
    startTime: formatMinutesTo12hTime(slot.startMinutes),
    endTime: formatMinutesTo12hTime(slot.endMinutes),
    startMin: slot.startMinutes,
    endMin: slot.endMinutes,
    ruler: {
      or: slot.rulerOr,
      hi: CHOG_RULER_HI[slot.rulerEn] || slot.rulerEn,
      en: slot.rulerEn,
    },
    guidance: CHOGHADIYA_GUIDANCE[slot.nameKey] || CHOGHADIYA_GUIDANCE.chara,
    isCurrent: forceCurrent || !!slot.isCurrent,
  });

  const dayChoghadiya = dayChogRaw.dayChoghadiya.map(s => mapChog(s));
  const nightChoghadiya = dayChogRaw.nightChoghadiya.map(s => mapChog(s));
  const combinedLiveChog = [
    ...liveChogRaw.dayChoghadiya,
    ...liveChogRaw.nightChoghadiya,
  ];
  const matchedChog =
    combinedLiveChog.find(s => s.isCurrent) ||
    (isDaytime ? dayChogRaw.dayChoghadiya[0] : liveChogRaw.nightChoghadiya[0]);
  const currentChoghadiya = mapChog(matchedChog, true);

  // Planetary Hora
  const dateHorasRaw = calculatePlanetaryHoras(
    sunriseMin,
    sunsetMin,
    dateWeekdayIdx,
    nowMin
  );
  const liveHorasRaw = calculatePlanetaryHoras(
    sunriseMin,
    sunsetMin,
    vedicWeekdayIdx,
    nowMin
  );

  const mapHora = (
    h: ReturnType<typeof calculatePlanetaryHoras>[number],
    forceCurrent = false
  ): PlanetaryHoraEntry => ({
    index: h.index,
    hourOfSunrise: h.hourOfSunrise,
    period: h.period,
    planetKey: h.planetKey,
    planet: { or: h.planetNameOr, hi: h.planetNameHi, en: h.planetNameEn },
    kind:
      h.nature === 'shubh'
        ? 'auspicious'
        : h.nature === 'ashubh'
          ? 'inauspicious'
          : 'neutral',
    startTime: formatMinutesTo12hTime(h.startMinutes),
    endTime: formatMinutesTo12hTime(h.endMinutes),
    guidance: HORA_GUIDANCE[h.planetKey] || HORA_GUIDANCE.jupiter,
    isCurrent: forceCurrent || !!h.isCurrent,
  });

  const dayHoras = dateHorasRaw.slice(0, 12).map(h => mapHora(h));
  const nightHoras = dateHorasRaw.slice(12, 24).map(h => mapHora(h));
  const allHoras = dateHorasRaw.map(h => mapHora(h));
  const matchedHora = liveHorasRaw.find(h => h.isCurrent) || liveHorasRaw[0];
  const currentHora = mapHora(matchedHora, true);

  // Vedic Prahara (1..4 during day, 5..8 during night)
  let prahara = 1;
  if (isDaytime) {
    prahara = Math.min(
      4,
      Math.max(1, Math.floor(((nowMin - sunriseMin) / dayDuration) * 4) + 1)
    );
  } else {
    const nightElapsed =
      nowMin >= sunsetMin ? nowMin - sunsetMin : 1440 - sunsetMin + nowMin;
    prahara = Math.min(
      8,
      Math.max(5, Math.floor((nightElapsed / nightDuration) * 4) + 5)
    );
  }

  const elapsed24 = (nowMin - sunriseMin + 1440) % 1440;
  const dayProgressPct = Math.round((elapsed24 / 1440) * 100);
  const dishashool = DISHASHOOL_BY_WEEKDAY[vedicWeekdayIdx] || DISHASHOOL_BY_WEEKDAY[dateWeekdayIdx] || DISHASHOOL_BY_WEEKDAY[0];

  return {
    isDaytime,
    prahara,
    dayProgressPct,
    dayChoghadiya,
    nightChoghadiya,
    currentChoghadiya,
    dayHoras,
    nightHoras,
    allHoras,
    currentHora,
    dishashool,
  };
}

/** YYYY-MM-DD in local time. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Check if a task is marked completed on a specific target date. */
export function isTaskCompletedOnDate(
  task: VedicTask,
  targetDate: Date = new Date()
): boolean {
  const freq: TaskFrequency =
    task.frequency ?? (task.dueDate ? 'specific_date' : 'daily');
  if (freq === 'specific_date') {
    return !!task.completed;
  }
  const key = dayKey(targetDate);
  if (Array.isArray(task.completedDates) && task.completedDates.length > 0) {
    return task.completedDates.includes(key);
  }
  // Backward compatibility with legacy tasks lacking `completedDates`
  return !!task.completed && (!task.completedAt || task.completedAt.slice(0, 10) === key);
}

/** Toggle a task's completion cleanly for `targetDate` while keeping `completed` synced to `today`. */
export function toggleTaskCompletionOnDate(
  task: VedicTask,
  targetDate: Date = new Date(),
  today: Date = new Date()
): VedicTask {
  const targetKey = dayKey(targetDate);
  const todayKey = dayKey(today);
  const freq: TaskFrequency =
    task.frequency ?? (task.dueDate ? 'specific_date' : 'daily');

  if (freq === 'specific_date') {
    const nextDone = !task.completed;
    return {
      ...task,
      completed: nextDone,
      completedAt: nextDone ? targetKey : undefined,
      completedDates: nextDone ? [targetKey] : [],
    };
  }

  const existing = new Set(task.completedDates ?? []);
  if (
    existing.size === 0 &&
    task.completed &&
    task.completedAt &&
    task.completedAt.slice(0, 10) === todayKey
  ) {
    existing.add(todayKey);
  }

  if (existing.has(targetKey)) {
    existing.delete(targetKey);
  } else {
    existing.add(targetKey);
  }

  const updatedDates = Array.from(existing).sort();
  const doneToday = existing.has(todayKey);
  return {
    ...task,
    completed: doneToday,
    completedAt: doneToday ? todayKey : updatedDates[updatedDates.length - 1],
    completedDates: updatedDates,
  };
}

/**
 * Consecutive-day streak ending today (or yesterday if today has no
 * completion yet). `dayKeys` = YYYY-MM-DD strings with >=1 completion.
 */
export function computeStreak(
  dayKeys: string[],
  today: Date = new Date()
): number {
  const set = new Set(dayKeys);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  for (let i = 0; i < 3660; i++) {
    if (set.has(dayKey(cursor))) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    } else break;
  }
  return count;
}

const PRIORITY_RANK: Record<VedicTask['priority'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/** Incomplete first (priority -> dueTime/dueDate -> created), completed last. Pure + stable. */
export function sortTasks(
  tasks: VedicTask[],
  targetDate?: Date
): VedicTask[] {
  return [...tasks].sort((a, b) => {
    const aDone = targetDate ? isTaskCompletedOnDate(a, targetDate) : a.completed;
    const bDone = targetDate ? isTaskCompletedOnDate(b, targetDate) : b.completed;
    if (aDone !== bDone) return aDone ? 1 : -1;

    const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pr !== 0) return pr;

    const ta = a.dueTime ? timeStrToMinutes(a.dueTime) : 9999;
    const tb = b.dueTime ? timeStrToMinutes(b.dueTime) : 9999;
    if (ta !== tb) return ta - tb;

    const da = a.dueDate || '9999-99-99';
    const db = b.dueDate || '9999-99-99';
    if (da !== db) return da < db ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

// ── 7 Weekdays Metadata ──
export const WEEKDAY_METADATA: Array<{
  index: number;
  name: { or: string; hi: string; en: string };
  short: { or: string; hi: string; en: string };
  deity: { or: string; hi: string; en: string };
}> = [
  {
    index: 0,
    name: { or: 'ରବିବାର', hi: 'रविवार', en: 'Sunday' },
    short: { or: 'ରବି', hi: 'रवि', en: 'Sun' },
    deity: { or: 'ସୂର୍ଯ୍ୟଦେବ', hi: 'सूर्य देव', en: 'Surya Deva' },
  },
  {
    index: 1,
    name: { or: 'ସୋମବାର', hi: 'सोमवार', en: 'Monday' },
    short: { or: 'ସୋମ', hi: 'सोम', en: 'Mon' },
    deity: { or: 'ଭଗବାନ ଶିବ', hi: 'भगवान शिव', en: 'Lord Shiva' },
  },
  {
    index: 2,
    name: { or: 'ମଙ୍ଗଳବାର', hi: 'मंगलवार', en: 'Tuesday' },
    short: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Tue' },
    deity: { or: 'ହନୁମାନଜୀ / ମଙ୍ଗଳ', hi: 'हनुमान जी', en: 'Lord Hanuman' },
  },
  {
    index: 3,
    name: { or: 'ବୁଧବାର', hi: 'बुधवार', en: 'Wednesday' },
    short: { or: 'ବୁଧ', hi: 'बुध', en: 'Wed' },
    deity: { or: 'ଗଣେଶ ଦେବ', hi: 'गणेश देव', en: 'Lord Ganesha' },
  },
  {
    index: 4,
    name: { or: 'ଗୁରୁବାର', hi: 'गुरुवार', en: 'Thursday' },
    short: { or: 'ଗୁରୁ', hi: 'गुरु', en: 'Thu' },
    deity: { or: 'ମହାଲକ୍ଷ୍ମୀ / ବୃହସ୍ପତି', hi: 'महालक्ष्मी / बृहस्पति', en: 'Goddess Mahalakshmi' },
  },
  {
    index: 5,
    name: { or: 'ଶୁକ୍ରବାର', hi: 'शुक्रवार', en: 'Friday' },
    short: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Fri' },
    deity: { or: 'ସନ୍ତୋଷୀ ମାତା / ଦେବୀ', hi: 'संतोषी माता / देवी', en: 'Divine Mother Durga' },
  },
  {
    index: 6,
    name: { or: 'ଶନିବାର', hi: 'शनिवार', en: 'Saturday' },
    short: { or: 'ଶନି', hi: 'शनि', en: 'Sat' },
    deity: { or: 'ଶନିଦେବ / ହନୁମାନ', hi: 'शनिदेव / हनुमान', en: 'Lord Shani / Hanuman' },
  },
];

/** Check if a task is scheduled to run on a specific target date. */
export function isTaskScheduledForDate(
  task: VedicTask,
  targetDate: Date
): boolean {
  const freq: TaskFrequency =
    task.frequency ?? (task.dueDate ? 'specific_date' : 'daily');
  const targetKey = dayKey(targetDate);

  if (freq === 'daily' || freq === 'muhurta_sync') {
    return true;
  }

  if (freq === 'weekly') {
    const dayOfWeek = targetDate.getDay();
    if (Array.isArray(task.weekdays) && task.weekdays.length > 0) {
      return task.weekdays.includes(dayOfWeek);
    }
    const createdDate = new Date(`${(task.createdAt || targetKey).slice(0, 10)}T00:00:00`);
    return createdDate.getDay() === dayOfWeek;
  }

  if (freq === 'specific_date') {
    if (!task.dueDate) return true;
    return task.dueDate === targetKey;
  }

  return true;
}

/** Check if an alarm should fire right now for this task. */
export function isTaskAlarmDue(task: VedicTask, now: Date): boolean {
  if (!task.alarmEnabled || isTaskCompletedOnDate(task, now)) return false;
  if (!task.dueTime) return false;
  if (task.snoozeUntil && now.getTime() < task.snoozeUntil) return false;
  if (!isTaskScheduledForDate(task, now)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const taskMinutes = timeStrToMinutes(task.dueTime);
  if (taskMinutes < 0) return false;

  return currentMinutes === taskMinutes;
}

/** An alarm put off rings within this time after its end; later (the page was closed) it is only cleared. */
export const SNOOZE_GRACE_MS = 5 * 60 * 1000;

/** The day an alarm that rings (or is put off) at this moment belongs to: one of 11:58 PM answered after midnight is yesterday's. */
export function alarmDay(task: Pick<VedicTask, 'dueTime'>, at: Date): Date {
  const due = task.dueTime ? timeStrToMinutes(task.dueTime) : -1;
  const m = at.getHours() * 60 + at.getMinutes();
  return new Date(at.getFullYear(), at.getMonth(), at.getDate() - (due - m > 720 ? 1 : 0), 12);
}

/** "In 5 minutes" was pressed and those minutes are over. */
export function isSnoozeOver(task: VedicTask, now: Date): boolean {
  if (!task.snoozeUntil || !task.alarmEnabled) return false;
  const late = now.getTime() - task.snoozeUntil;
  return late >= 0 && late < SNOOZE_GRACE_MS && !isTaskCompletedOnDate(task, alarmDay(task, now));
}

/**
 * Classical Surya Siddhanta Kaala Pramana elapsed from sunrise:
 * - 1 Ghati (Danda) = 24 minutes (60 Ghati = 24 hours)
 * - 1 Pala (Vighati / Vinadi) = 24 seconds (60 Pala = 1 Ghati)
 * - 1 Vipala = 0.4 seconds (60 Vipala = 1 Pala)
 */
export function getVedicGhatiVighati(
  now: Date,
  sunriseStr: string
): { ghati: number; vighati: number; pala: number; vipala: number; elapsedMin: number } {
  const sunriseMin = timeStrToMinutes(sunriseStr);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (sunriseMin < 0) return { ghati: 0, vighati: 0, pala: 0, vipala: 0, elapsedMin: 0 };

  let elapsedMin = nowMin - sunriseMin;
  if (elapsedMin < 0) elapsedMin += 1440;

  const totalSecSinceSunrise =
    elapsedMin * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
  const ghati = Math.floor(totalSecSinceSunrise / 1440) % 60;
  const remAfterGhatiSec = totalSecSinceSunrise % 1440;
  const pala = Math.floor(remAfterGhatiSec / 24) % 60;
  const remAfterPalaSec = remAfterGhatiSec % 24;
  const vipala = Math.floor((remAfterPalaSec / 24) * 60) % 60;

  return { ghati, vighati: pala, pala, vipala, elapsedMin };
}

// ── Dynamic Shastric & All-Day Productivity Presets (Resolved Against Real Sun/Muhurta Times) ──

export type SolarAnchor =
  | 'brahma_start'
  | 'sunrise'
  | 'sunrise_plus_60'
  | 'morning_work'
  | 'abhijit_start'
  | 'vijaya_start'
  | 'sunset_minus_15'
  | 'sunset'
  | 'fixed';

export interface SadhanaPreset {
  id: string;
  title: { or: string; hi: string; en: string };
  category: TaskCategory;
  energy: VedicTask['energyAlignment'];
  priority: VedicTask['priority'];
  frequency: TaskFrequency;
  weekdays?: number[];
  solarAnchor: SolarAnchor;
  dueTime: string; // fallback only when window missing
  muhurtaKey: MuhurtaKey;
  estimatedMinutes: number;
  ringtoneId: string;
  tags: string[];
}

function addMinsToTimeStr(baseStr: string, deltaMin: number): string {
  const m = timeStrToMinutes(baseStr);
  if (m < 0) return baseStr;
  return formatMinutesTo12hTime(m + deltaMin);
}

/** Dynamically resolves a preset's actual clock time from today's astronomical DayWindows. */
export function resolvePresetDueTime(
  preset: Pick<SadhanaPreset, 'solarAnchor' | 'dueTime' | 'muhurtaKey'>,
  windows: DayWindows
): string {
  switch (preset.solarAnchor) {
    case 'brahma_start':
      return windows.brahma.start || preset.dueTime;
    case 'sunrise':
      return windows.sunrise || preset.dueTime;
    case 'sunrise_plus_60':
      return addMinsToTimeStr(windows.sunrise, 60);
    case 'morning_work':
      return addMinsToTimeStr(windows.sunrise, 180);
    case 'abhijit_start':
      return muhurtaStart(windows, 'abhijit') || windows.abhijit.start || preset.dueTime;
    case 'vijaya_start':
      return muhurtaStart(windows, 'vijaya') || windows.vijaya.start || preset.dueTime;
    case 'sunset_minus_15':
      return addMinsToTimeStr(windows.sunset, -15);
    case 'sunset':
      return windows.sunset || preset.dueTime;
    case 'fixed':
    default:
      if (preset.muhurtaKey === 'brahma' && windows.brahma.start) {
        return windows.brahma.start;
      }
      if (preset.muhurtaKey === 'abhijit' && windows.abhijit.start) {
        return windows.abhijit.start;
      }
      if (preset.muhurtaKey === 'vijaya' && windows.vijaya.start) {
        return windows.vijaya.start;
      }
      return preset.dueTime;
  }
}

export const SADHANA_PRESETS: SadhanaPreset[] = [
  {
    id: 'p-brahma',
    title: {
      or: 'ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ ପ୍ରାଣାୟାମ ଓ ଧ୍ୟାନ',
      hi: 'ब्राह्म मुहूर्त प्राणायाम व ध्यान',
      en: 'Brahma Muhurta Dhyana & Pranayama',
    },
    category: 'sadhana',
    energy: 'Sattva',
    priority: 'high',
    frequency: 'daily',
    solarAnchor: 'brahma_start',
    dueTime: '04:30 AM',
    muhurtaKey: 'brahma',
    estimatedMinutes: 24,
    ringtoneId: 'raga_bhupali',
    tags: ['BrahmaMuhurta', 'Dhyana'],
  },
  {
    id: 'p-surya',
    title: {
      or: 'ସୂର୍ଯ୍ୟୋଦୟ ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ ଓ ଗାୟତ୍ରୀ ଜପ',
      hi: 'सूर्योदय सूर्य अर्घ्य व गायत्री जप',
      en: 'Surya Namaskar & Gayatri Japa',
    },
    category: 'sadhana',
    energy: 'Sattva',
    priority: 'high',
    frequency: 'daily',
    solarAnchor: 'sunrise',
    dueTime: '05:54 AM',
    muhurtaKey: 'brahma',
    estimatedMinutes: 24,
    ringtoneId: 'bell',
    tags: ['Sadhana', 'Surya', 'Daily'],
  },
  {
    id: 'p-deepwork-am',
    title: {
      or: 'ପ୍ରାତଃ ଗଭୀର କାର୍ଯ୍ୟ ବ୍ଲକ୍ (Deep Work)',
      hi: 'प्रातः गहन कार्य व लक्ष्य समीक्षा',
      en: 'Morning Deep Work & Priority Sprint',
    },
    category: 'work',
    energy: 'Rajas',
    priority: 'high',
    frequency: 'daily',
    solarAnchor: 'morning_work',
    dueTime: '09:00 AM',
    muhurtaKey: 'any',
    estimatedMinutes: 48,
    ringtoneId: 'chime',
    tags: ['Career', 'Focus'],
  },
  {
    id: 'p-abhijit-satkarma',
    title: {
      or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କର୍ମ ଓ ନିଷ୍ପତ୍ତି',
      hi: 'अभिजित मुहूर्त महत्वपूर्ण निर्णय व कार्य',
      en: 'Abhijit Muhurta Key Execution & Review',
    },
    category: 'work',
    energy: 'Rajas',
    priority: 'high',
    frequency: 'daily',
    solarAnchor: 'abhijit_start',
    dueTime: '11:45 AM',
    muhurtaKey: 'abhijit',
    estimatedMinutes: 48,
    ringtoneId: 'chime',
    tags: ['Career', 'Abhijit', 'Satkarma'],
  },
  {
    id: 'p-vijaya-study',
    title: {
      or: 'ବିଜୟ ମୁହୂର୍ତ୍ତ କୌଶଳ ଅଧ୍ୟୟନ ଓ ପ୍ରଗତି',
      hi: 'विजय मुहूर्त कौशल अध्ययन व प्रगति',
      en: 'Vijaya Muhurta Skill Study & Breakthrough',
    },
    category: 'study',
    energy: 'Sattva',
    priority: 'medium',
    frequency: 'daily',
    solarAnchor: 'vijaya_start',
    dueTime: '02:00 PM',
    muhurtaKey: 'vijaya',
    estimatedMinutes: 25,
    ringtoneId: 'flute',
    tags: ['Study', 'VijayaMuhurta'],
  },
  {
    id: 'p-sandhya-deepa',
    title: {
      or: 'ଗୋଧୂଳି ସନ୍ଧ୍ୟା ଆରତୀ ଓ କୃତଜ୍ଞତା ଧ୍ୟାନ',
      hi: 'गोधूलि संध्या आरती व दिन समीक्षा',
      en: 'Evening Sandhya Vandanam & Day Wrap-Up',
    },
    category: 'sadhana',
    energy: 'Sattva',
    priority: 'medium',
    frequency: 'daily',
    solarAnchor: 'sunset',
    dueTime: '06:00 PM',
    muhurtaKey: 'any',
    estimatedMinutes: 20,
    ringtoneId: 'bell',
    tags: ['Sandhya', 'Aarti'],
  },
  {
    id: 'p-health-walk',
    title: {
      or: 'ପ୍ରାତଃ ବ୍ୟାୟାମ, ଯୋଗ ଓ ଜଳପାନ ସନ୍ତୁଳନ',
      hi: 'प्रातः योग, व्यायाम व स्वास्थ्य दिनचर्या',
      en: 'Morning Yoga, Fitness & Hydration Routine',
    },
    category: 'health',
    energy: 'Rajas',
    priority: 'medium',
    frequency: 'daily',
    solarAnchor: 'sunrise_plus_60',
    dueTime: '06:50 AM',
    muhurtaKey: 'any',
    estimatedMinutes: 30,
    ringtoneId: 'bowl',
    tags: ['Health', 'Yoga'],
  },
  {
    id: 'p-finance-review',
    title: {
      or: 'ଆର୍ଥିକ ହିସାବ, ସଞ୍ଚୟ ଓ ବଜେଟ୍ ସମୀକ୍ଷା',
      hi: 'दैनिक आय-व्यय व बजट समीक्षा',
      en: 'Financial Ledger & Expense Review',
    },
    category: 'finance',
    energy: 'Rajas',
    priority: 'medium',
    frequency: 'weekly',
    weekdays: [5],
    solarAnchor: 'abhijit_start',
    dueTime: '11:45 AM',
    muhurtaKey: 'abhijit',
    estimatedMinutes: 25,
    ringtoneId: 'chime',
    tags: ['Finance', 'Shukravara'],
  },
  {
    id: 'p-tulasi',
    title: {
      or: 'ପ୍ରାତଃ ସ୍ନାନ ଓ ତୁଳସୀ ଜଳଦାନ ପରିକ୍ରମା',
      hi: 'प्रातः स्नान व तुलसी जलदान परिक्रमा',
      en: 'Pratah Snana & Tulasi Seva',
    },
    category: 'sadhana',
    energy: 'Sattva',
    priority: 'medium',
    frequency: 'daily',
    solarAnchor: 'sunrise_plus_60',
    dueTime: '07:00 AM',
    muhurtaKey: 'any',
    estimatedMinutes: 15,
    ringtoneId: 'santoor_sunrise',
    tags: ['Tulasi', 'NityaKarma'],
  },
  {
    id: 'p-shiva-mon',
    title: {
      or: 'ସୋମବାର ଶିବ ଲିଙ୍ଗ ଜଳାଭିଷେକ ଓ ସ୍ତୋତ୍ର',
      hi: 'सोमवार शिव अभिषेक व स्तोत्र पाठ',
      en: 'Monday Shiva Abhisheka & Stotra',
    },
    category: 'sadhana',
    energy: 'Sattva',
    priority: 'high',
    frequency: 'weekly',
    weekdays: [1],
    solarAnchor: 'sunrise_plus_60',
    dueTime: '07:15 AM',
    muhurtaKey: 'any',
    estimatedMinutes: 24,
    ringtoneId: 'bell',
    tags: ['Shiva', 'Somavara'],
  },
  {
    id: 'p-lakshmi-thu',
    title: {
      or: 'ଗୁରୁବାର ମହାଲକ୍ଷ୍ମୀ ପୁରାଣ ଓ ଦୀପାରାଧନା',
      hi: 'गुरुवार महालक्ष्मी पूजन व दीप आराधना',
      en: 'Thursday Mahalakshmi Purana & Deepa',
    },
    category: 'family',
    energy: 'Sattva',
    priority: 'high',
    frequency: 'weekly',
    weekdays: [4],
    solarAnchor: 'sunset',
    dueTime: '06:00 PM',
    muhurtaKey: 'any',
    estimatedMinutes: 30,
    ringtoneId: 'chime',
    tags: ['Lakshmi', 'Guruvara'],
  },
  {
    id: 'p-night-tamas',
    title: {
      or: 'ରାତ୍ରି ଡିଜିଟାଲ୍ ଡିଟକ୍ସ, ଆସନ୍ତା କାଲିର ଯୋଜନା ଓ ବିଶ୍ରାମ',
      hi: 'रात्रि विश्राम, कल की योजना व शांत निद्रा',
      en: 'Evening Shutdown, Next-Day Plan & Deep Rest',
    },
    category: 'health',
    energy: 'Tamas',
    priority: 'low',
    frequency: 'daily',
    solarAnchor: 'fixed',
    dueTime: '09:30 PM',
    muhurtaKey: 'any',
    estimatedMinutes: 15,
    ringtoneId: 'bowl',
    tags: ['Sleep', 'Planning'],
  },
];

/**
 * Generates clean, uncompleted starter tasks synced to real Sunrise, Brahma,
 * Abhijit, Vijaya, and Sunset astronomical windows (never pre-completed fake state!).
 */
export function buildRealInitialTasks(windows: DayWindows): VedicTask[] {
  const today = dayKey(new Date());
  const starterIds = [
    'p-brahma',
    'p-surya',
    'p-deepwork-am',
    'p-abhijit-satkarma',
    'p-sandhya-deepa',
    'p-tulasi',
  ];

  return starterIds
    .map((id, idx) => {
      const p = SADHANA_PRESETS.find(item => item.id === id);
      if (!p) return null;
      const due = resolvePresetDueTime(p, windows);
      const muhurtaLabel =
        p.muhurtaKey === 'brahma'
          ? `Brahma (${windows.brahma.start})`
          : p.muhurtaKey === 'abhijit'
            ? `Abhijit (${windows.abhijit.start})`
            : p.muhurtaKey === 'vijaya'
              ? `Vijaya (${windows.vijaya.start})`
              : undefined;

      const task: VedicTask = {
        id: `real-init-${p.id}`,
        title: p.title.en,
        titleI18n: { ...p.title },
        completed: false,
        completedDates: [],
        priority: p.priority,
        category: p.category,
        energyAlignment: p.energy,
        muhurtaKey: p.muhurtaKey,
        auspiciousMuhurtaSuggested: muhurtaLabel,
        frequency: p.frequency,
        weekdays: p.weekdays ? [...p.weekdays] : undefined,
        dueTime: due,
        estimatedMinutes: p.estimatedMinutes,
        alarmEnabled: true,
        ringtoneId: p.ringtoneId,
        tags: [...p.tags],
        createdAt: today,
        subtasks:
          idx === 2
            ? [
                {
                  id: 'st-1',
                  text: 'Top 3 priorities chosen',
                  textI18n: {
                    or: 'ଆଜିର ଶ୍ରେଷ୍ଠ ୩ଟି ଲକ୍ଷ୍ୟ ଚୟନ',
                    hi: 'आज की शीर्ष ३ प्राथमिकताएँ चुनीं',
                    en: 'Top 3 priorities chosen',
                  },
                  done: false,
                },
                {
                  id: 'st-2',
                  text: '24-min 1-Ghati deep focus block completed',
                  textI18n: {
                    or: '୨୪-ମିନିଟ୍ (୧ ଘଡ଼ି) ଏକାଗ୍ର କର୍ମ ସମ୍ପୂର୍ଣ୍ଣ',
                    hi: '२४-मिनट (१ घटी) एकाग्र कार्य पूर्ण',
                    en: '24-min 1-Ghati deep focus block completed',
                  },
                  done: false,
                },
              ]
            : undefined,
      };
      return task;
    })
    .filter((t): t is VedicTask => t !== null);
}
