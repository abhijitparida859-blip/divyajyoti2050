// "My vrat and japa journey" (मेरा व्रत और जप का सफ़र): one place that adds up what the user
// really did on this phone. Japa counts come from the Mala's day history, meditation seconds from
// the Meditation page, and vrats from the ticks the user gives here ("I kept it"). Nothing is
// guessed: a day with no entry is a day with nothing, and every milestone is a plain sum.
//
// Coming vrats and fast days come from the app's own calendar engine at the saved place.
import { calculateOdiaCalendarDay, type DynamicOdiaDayInfo } from '../panjika/odia_calendar_engine';
import { isVratFestival, extraVratsOf } from '../panjika/monthlyVrats';
import { loadJapaDailyHistory } from '../japa/anushthanaEngine';
import { longestJapaStreak } from '../japa/japaHistory';
import { cleanDhyanaDays, dhyanaMinutes, longestDhyanaStreak } from '../meditation/dhyanaHistory';
import { type DailyPlace, type Tri, addDays, dateKey, fromKey, readJson, writeJson, announceDailyChange } from './dailyCommon';

export const VRAT_KEPT_KEY = 'divyajyoti_vrat_kept_v1';

export interface DayVrat {
  /** Stable id for the tick: the vrat id or the festival id. */
  id: string;
  name: Tri;
}

/** Fast days of one date (Ekadashi, Pradosh, Sankashti, Purnima…, and festivals that are fasts). */
export function vratsOfDay(day: DynamicOdiaDayInfo, lat: number, lon: number): DayVrat[] {
  const out: DayVrat[] = [];
  for (const f of day.festivals) {
    if (isVratFestival(f)) out.push({ id: `f:${f.id}`, name: { or: f.nameOr, hi: f.nameHi, en: f.nameEn } });
  }
  // Ekadashi, Pradosh… that no festival of the day already names
  for (const v of extraVratsOf(day, lat, lon)) out.push({ id: `v:${v.id}`, name: v.name });
  return out;
}

export function vratsOn(key: string, place: DailyPlace): DayVrat[] {
  const day = calculateOdiaCalendarDay(fromKey(key), place.lat, place.lon, place.editionId, place.stateEn);
  return vratsOfDay(day, place.lat, place.lon);
}

export interface UpcomingVratDay {
  date: string;
  vrats: DayVrat[];
}

/** Fast days from `fromKey` for `days` days (today included). */
export function upcomingVrats(from: string, days: number, place: DailyPlace): UpcomingVratDay[] {
  const out: UpcomingVratDay[] = [];
  const start = fromKey(from);
  for (let i = 0; i < days; i++) {
    const key = dateKey(addDays(start, i));
    const v = vratsOn(key, place);
    if (v.length) out.push({ date: key, vrats: v });
  }
  return out;
}

export type VratKept = Record<string, string[]>;

export function loadVratKept(): VratKept {
  const raw = readJson<VratKept>(VRAT_KEPT_KEY, {});
  const out: VratKept = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) {
      const ids = v.filter((x) => typeof x === 'string' && x.length < 80);
      if (ids.length) out[k] = Array.from(new Set(ids));
    }
  }
  return out;
}

/** Ticks or unticks "I kept this vrat" for one day. Only today and past days can be ticked. */
export function toggleVratKept(key: string, id: string, today: string): VratKept {
  const all = loadVratKept();
  if (key > today) return all;
  const list = new Set(all[key] || []);
  if (list.has(id)) list.delete(id);
  else list.add(id);
  if (list.size) all[key] = Array.from(list);
  else delete all[key];
  writeJson(VRAT_KEPT_KEY, all);
  announceDailyChange();
  return all;
}

export function loadDhyanaDays(): Record<string, number> {
  const s = readJson<{ days?: Record<string, number> }>('dj_sadhana_v1', {});
  return cleanDhyanaDays(s && typeof s === 'object' ? s.days : null);
}

export interface JourneyDay {
  key: string;
  japa: number;
  dhyanSec: number;
  vrats: number;
}

export interface Milestone {
  id: string;
  name: Tri;
  /** How much is done towards it (same unit as goal). */
  done: number;
  goal: number;
  reached: boolean;
}

export interface Journey {
  days: JourneyDay[];
  totals: { japa: number; dhyanMin: number; vrats: number; activeDays: number };
  streaks: { japa: number; dhyan: number; any: number; current: number };
  milestones: Milestone[];
}

const M = (id: string, name: Tri, done: number, goal: number): Milestone => ({ id, name, done: Math.min(done, goal), goal, reached: done >= goal });

/** Longest and current run of days with any japa, meditation or vrat. */
function anyStreaks(active: Set<string>, today: string): { longest: number; current: number } {
  const keys = Array.from(active).sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const k of keys) {
    run = prev && dateKey(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  let current = 0;
  let d = fromKey(today);
  // Today may still be empty: the run counts from yesterday then.
  if (!active.has(today)) d = addDays(d, -1);
  while (active.has(dateKey(d))) {
    current++;
    d = addDays(d, -1);
  }
  return { longest: best, current };
}

/** The whole journey from the phone's own records; `n` = days shown on the year map. */
export function buildJourney(
  today: string,
  n = 365,
  src: { japa?: Record<string, number>; dhyan?: Record<string, number>; vrat?: VratKept } = {}
): Journey {
  const japa = src.japa ?? loadJapaDailyHistory();
  const dhyan = src.dhyan ?? loadDhyanaDays();
  const vrat = src.vrat ?? loadVratKept();
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

  const days: JourneyDay[] = [];
  const start = addDays(fromKey(today), -(n - 1));
  for (let i = 0; i < n; i++) {
    const key = dateKey(addDays(start, i));
    days.push({ key, japa: num(japa[key]), dhyanSec: num(dhyan[key]), vrats: (vrat[key] || []).length });
  }

  let japaTotal = 0;
  for (const v of Object.values(japa)) japaTotal += num(v);
  let dhyanSec = 0;
  for (const v of Object.values(dhyan)) dhyanSec += num(v);
  let vratTotal = 0;
  for (const v of Object.values(vrat)) vratTotal += v.length;

  const active = new Set<string>();
  for (const [k, v] of Object.entries(japa)) if (num(v) > 0) active.add(k);
  for (const [k, v] of Object.entries(dhyan)) if (num(v) > 0) active.add(k);
  for (const [k, v] of Object.entries(vrat)) if (v.length) active.add(k);
  const any = anyStreaks(active, today);

  const japaStreak = longestJapaStreak(japa);
  const dhyanStreak = longestDhyanaStreak(dhyan);
  // Same rounding as the Meditation page, so both show the same minutes (a short sit is 1 minute, not 0)
  const dhyanMin = dhyanaMinutes(dhyanSec);
  const ekadashis = Object.values(vrat).reduce((s, ids) => s + ids.filter((x) => /ekadashi/i.test(x)).length, 0);

  const milestones: Milestone[] = [
    M('japa108', { or: 'ପ୍ରଥମ ୧୦୮ ଜପ', hi: 'पहले १०८ जप', en: 'First 108 chants' }, japaTotal, 108),
    M('japa1008', { or: '୧,୦୦୮ ଜପ', hi: '१,००८ जप', en: '1,008 chants' }, japaTotal, 1008),
    M('japa11k', { or: '୧୧,୦୦୦ ଜପ', hi: '११,००० जप', en: '11,000 chants' }, japaTotal, 11000),
    M('japa1L', { or: 'ଏକ ଲକ୍ଷ ଜପ', hi: 'एक लाख जप', en: 'One lakh chants' }, japaTotal, 100000),
    M('japa21', { or: '୨୧ ଦିନ ଲଗାତାର ଜପ', hi: '२१ दिन लगातार जप', en: 'Japa 21 days in a row' }, japaStreak, 21),
    M('dhyan7', { or: '୭ ଦିନ ଲଗାତାର ଧ୍ୟାନ', hi: '७ दिन लगातार ध्यान', en: 'Meditation 7 days in a row' }, dhyanStreak, 7),
    M('dhyan10h', { or: '୧୦ ଘଣ୍ଟା ଧ୍ୟାନ', hi: '१० घंटे ध्यान', en: '10 hours of meditation' }, Math.floor(dhyanMin / 60), 10),
    M('vrat1', { or: 'ପ୍ରଥମ ବ୍ରତ', hi: 'पहला व्रत', en: 'First vrat kept' }, vratTotal, 1),
    M('ekadashi11', { or: '୧୧ ଏକାଦଶୀ', hi: '११ एकादशी', en: '11 Ekadashis' }, ekadashis, 11),
    M('ekadashi24', { or: '୨୪ ଏକାଦଶୀ (ଏକ ବର୍ଷ)', hi: '२४ एकादशी (एक वर्ष)', en: '24 Ekadashis (a year)' }, ekadashis, 24),
  ];

  return {
    days,
    totals: { japa: japaTotal, dhyanMin, vrats: vratTotal, activeDays: active.size },
    streaks: { japa: japaStreak, dhyan: dhyanStreak, any: any.longest, current: any.current },
    milestones,
  };
}
