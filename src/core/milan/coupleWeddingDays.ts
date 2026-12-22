// ============================================================================
//  GOOD WEDDING DAYS FOR ONE COUPLE
//  The day list is the Calendar's own (`ceremonyWindow('vivaha')`: season, Chaturmas, Adhika,
//  Guru / Shukra visible, real hours of nakshatra and tithi), so Milan, the Calendar and the
//  wedding card never name different days. On top of it only the couple's own Tara and Moon are
//  checked: no Vipat / Pratyari / Vadha Tara and no 8th or 12th Moon for either of the two.
//  No score: a day either passes or it does not.
// ============================================================================
import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import { addCivilDays, getCivilWeekday, getIstCivilDateParts, istInstantFromMinutes } from '../astronomy/istTime';
import { ceremonyWindow } from '../muhurta/muhurta_finder_engine';
import type { SamskaraWindow } from '../panjika/samskaraMuhurta';

export interface WeddingPlace {
  lat: number;
  lon: number;
}

export interface CoupleMoon {
  /** 0 = Ashwini, 0 = Mesha. */
  groomNak: number;
  groomSign: number;
  brideNak: number;
  brideSign: number;
  /** Birth time not known: every Moon of that birth day. A day must then suit all of them. */
  groomMoons?: BirthMoon[];
  brideMoons?: BirthMoon[];
}

export interface BirthMoon {
  nak: number;
  sign: number;
}

export interface CoupleWeddingDay {
  /** Civil day the good hours belong to (month 0–11). */
  day: { year: number; month: number; day: number };
  weekday: number;
  nakshatra: number;
  /** 1–30 */
  tithi: number;
  /** Tara of each partner, 0 = Janma … 8 = Parama Mitra. */
  groomTara: number;
  brideTara: number;
  /** Start and end in minutes from this day's midnight (over 1440 = next date). */
  fromMinutes: number;
  toMinutes: number;
}

const BAD_TARAS = new Set([2, 4, 6]); // Vipat, Pratyari, Vadha
const BAD_MOON_HOUSES = new Set([8, 12]);
const NAK = 360 / 27;
/** The Calendar's hours are read in steps of 2 minutes, so the true change of star lies up to this far inside an edge. */
const EDGE_MINUTES = 3;

/** The place-wide list is worked out once per day and place; only days really looked at are kept. */
const windowCache = new Map<string, SamskaraWindow | null>();

function vivahaWindow(day: CoupleWeddingDay['day'], weekday: number, place: WeddingPlace): SamskaraWindow | null {
  const key = `${day.year}-${day.month}-${day.day}|${place.lat.toFixed(2)}|${place.lon.toFixed(2)}`;
  const hit = windowCache.get(key);
  if (hit !== undefined) return hit;
  if (windowCache.size > 1500) windowCache.clear();
  const win = ceremonyWindow('vivaha', day, weekday, place.lat, place.lon);
  windowCache.set(key, win);
  return win;
}

const taraOf = (dayNak: number, birthNak: number) => ((dayNak - birthNak + 27) % 27) % 9;

/** The next good wedding days (from tomorrow) for this couple at this place, in date order. */
export function coupleWeddingDays(moon: CoupleMoon, place: WeddingPlace, count = 6, now: Date = new Date(), maxDays = 365): CoupleWeddingDay[] {
  const today = getIstCivilDateParts(now);
  const out: CoupleWeddingDay[] = [];
  const births: BirthMoon[] = [
    ...(moon.groomMoons?.length ? moon.groomMoons : [{ nak: moon.groomNak, sign: moon.groomSign }]),
    ...(moon.brideMoons?.length ? moon.brideMoons : [{ nak: moon.brideNak, sign: moon.brideSign }]),
  ];
  for (let i = 1; i <= maxDays && out.length < count; i++) {
    const day = addCivilDays(today, i);
    const weekday = getCivilWeekday(day);
    const win = vivahaWindow(day, weekday, place);
    if (!win) continue;
    // The Moon can pass into the next nakshatra or sign inside the window: all of it must suit both partners.
    const fits = (ms: number) => {
      const lon = normalizeDegrees(calculatePlanetaryPositions(new Date(ms)).moon);
      const nak = Math.floor(lon / NAK) % 27;
      const sign = Math.floor(lon / 30) % 12;
      return births.every(
        (m) => !BAD_TARAS.has(taraOf(nak, m.nak)) && !BAD_MOON_HOUSES.has(((sign - m.sign + 12) % 12) + 1)
      );
    };
    // Judged a few minutes inside both edges and in the middle: an edge that only touches another star
    // neither loses a good day nor saves a bad one. The hours named are those that really suit.
    const midnight = istInstantFromMinutes(day, 0).getTime();
    const at = (minute: number) => fits(midnight + minute * 60000);
    const start = Math.ceil((win.from - midnight) / 60000);
    const end = Math.floor((win.to - midnight) / 60000);
    if (![start + EDGE_MINUTES, Math.round((start + end) / 2), end - EDGE_MINUTES].every(at)) continue;
    let fromMinutes = start + EDGE_MINUTES;
    while (fromMinutes > start && at(fromMinutes - 1)) fromMinutes--;
    let toMinutes = end - EDGE_MINUTES;
    while (toMinutes < end && at(toMinutes + 1)) toMinutes++;
    out.push({
      day: { year: day.year, month: day.month, day: day.day },
      weekday,
      nakshatra: win.nakshatra,
      tithi: win.tithi,
      groomTara: taraOf(win.nakshatra, moon.groomNak),
      brideTara: taraOf(win.nakshatra, moon.brideNak),
      fromMinutes,
      toMinutes,
    });
  }
  return out;
}
