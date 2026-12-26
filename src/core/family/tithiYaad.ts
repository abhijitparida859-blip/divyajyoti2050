// "Family Tithi dates" (परिवार की तिथि याद): birthdays, wedding days and yearly Shraddha of the
// family, kept by their Hindu Tithi. The date of each year comes only from the app's own
// engine (vedicTithiAnniversaries: Tithi of the Nija lunar month, Udaya rule for a birthday
// or wedding, Aparahna rule for Shraddha) at the user's saved place and tradition.
//
// Kept on the phone only (localStorage). The first time, the names already entered in the
// Calendar's family list are copied in, so nobody types them twice.
import { vedicTithiAnniversaries, type TithiOccasionMode } from '../panjika/tithiAnniversaryEngine';
import {
  type DailyPlace,
  type Lang,
  type Tri,
  addDays,
  dateKey,
  daysBetween,
  fromKey,
  localDigits,
  longDate,
  placeKey,
  readJson,
  writeJson,
} from '../daily/dailyCommon';

export type TithiYaadKind = 'janmatithi' | 'vivah' | 'shraddha';

export interface TithiYaadEntry {
  id: string;
  name: string;
  /** Free words such as "Father" or "Dadi" (optional). */
  relation?: string;
  kind: TithiYaadKind;
  /** The day it happened: birth, wedding or passing (YYYY-MM-DD). */
  sourceDateStr: string;
  /** Remind 7 days before, the evening before and on the morning (default on). */
  remind: boolean;
}

export interface TithiYaadDate {
  /** YYYY-MM-DD of the day to keep in that year. */
  date: string;
  tithi: Tri;
  month: Tri;
}

export const TITHI_YAAD_KEY = 'divyajyoti_tithi_yaad_v1';
export const TITHI_YAAD_CACHE_KEY = 'divyajyoti_tithi_yaad_dates_v1';
const FAMILY_SHEET_KEY = 'divyajyoti_family_tithi_sheet_v1';
const IMPORTED_KEY = 'divyajyoti_tithi_yaad_imported_v1';
export const TITHI_YAAD_MAX = 40;

export const KIND_LABEL: Record<TithiYaadKind, Tri> = {
  janmatithi: { or: 'ଜନ୍ମ ତିଥି', hi: 'जन्म तिथि', en: 'Tithi birthday' },
  vivah: { or: 'ବିବାହ ତିଥି', hi: 'विवाह तिथि', en: 'Wedding Tithi' },
  shraddha: { or: 'ଶ୍ରାଦ୍ଧ ତିଥି', hi: 'श्राद्ध तिथि', en: 'Shraddha Tithi' },
};

/** What the source date is called in the form. */
export const KIND_SOURCE_LABEL: Record<TithiYaadKind, Tri> = {
  janmatithi: { or: 'ଜନ୍ମ ତାରିଖ', hi: 'जन्म की तारीख', en: 'Date of birth' },
  vivah: { or: 'ବିବାହ ତାରିଖ', hi: 'विवाह की तारीख', en: 'Wedding date' },
  shraddha: { or: 'ଦେହାନ୍ତ ତାରିଖ', hi: 'देहांत की तारीख', en: 'Date of passing' },
};

const modeOf = (k: TithiYaadKind): TithiOccasionMode => (k === 'shraddha' ? 'shraddha' : 'janmatithi');

const validDate = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const y = +s.slice(0, 4);
  if (y < 1900 || y > 2150) return false;
  const d = fromKey(s);
  return dateKey(d) === s;
};

function clean(list: unknown): TithiYaadEntry[] {
  if (!Array.isArray(list)) return [];
  const out: TithiYaadEntry[] = [];
  const seen = new Map<string, string>();
  for (const x of list) {
    if (!x || typeof x !== 'object') continue;
    const e = x as Partial<TithiYaadEntry>;
    if (typeof e.id !== 'string' || typeof e.name !== 'string' || !e.name.trim()) continue;
    if (e.kind !== 'janmatithi' && e.kind !== 'vivah' && e.kind !== 'shraddha') continue;
    if (!validDate(e.sourceDateStr)) continue;
    // Two entries with one id would be edited and removed together: a true copy is left out,
    // another name gets its own id (the same one at every load), so no name is ever lost.
    const what = `${e.name.trim()}|${e.kind}|${e.sourceDateStr}`;
    let id = e.id;
    for (let n = 2; seen.has(id) && seen.get(id) !== what; n += 1) id = `${e.id}~${n}`;
    if (seen.has(id)) continue;
    seen.set(id, what);
    out.push({
      id,
      name: e.name.trim().slice(0, 60),
      relation: typeof e.relation === 'string' && e.relation.trim() ? e.relation.trim().slice(0, 40) : undefined,
      kind: e.kind,
      sourceDateStr: e.sourceDateStr,
      remind: e.remind !== false,
    });
  }
  return out.slice(0, TITHI_YAAD_MAX);
}

/** The family list. The first time, the Calendar's family list is copied in (names only it has). */
export function loadTithiYaad(): TithiYaadEntry[] {
  const own = readJson<unknown>(TITHI_YAAD_KEY, null);
  if (own !== null) return clean(own);
  if (readJson<boolean>(IMPORTED_KEY, false)) return [];
  const old = readJson<unknown[]>(FAMILY_SHEET_KEY, []);
  const copied = clean(
    (Array.isArray(old) ? old : []).map((o, i) => {
      const r = (o || {}) as { id?: string; name?: string; mode?: string; sourceDateStr?: string };
      // An old entry without an id still gets its own one
      return { id: typeof r.id === 'string' && r.id ? `cal-${r.id}` : `cal-${i}`, name: r.name, kind: r.mode === 'shraddha' ? 'shraddha' : 'janmatithi', sourceDateStr: r.sourceDateStr, remind: true };
    })
  );
  writeJson(IMPORTED_KEY, true);
  if (copied.length) writeJson(TITHI_YAAD_KEY, copied);
  return copied;
}

export function saveTithiYaad(list: TithiYaadEntry[]): void {
  writeJson(TITHI_YAAD_KEY, clean(list));
}

export function newTithiYaadId(): string {
  return `ty-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type Cache = Record<string, TithiYaadDate[]>;
/** Goes up when the rule for the day changes, so that dates saved by an older version are worked out anew. */
const RULE = 2;
const cacheId = (e: TithiYaadEntry, year: number, place: DailyPlace) => `${modeOf(e.kind)}|${e.sourceDateStr}|${year}|${placeKey(place)}|${RULE}`;

/** Results already worked out (the engine reads a whole year, so each is kept). */
function readCache(): Cache {
  const c = readJson<Cache>(TITHI_YAAD_CACHE_KEY, {});
  return c && typeof c === 'object' ? c : {};
}

/** The days to keep in `year`: one as a rule; for a Tithi of December or January also two or none. */
export function tithiYaadDays(e: TithiYaadEntry, year: number, place: DailyPlace, cache: Cache = readCache()): TithiYaadDate[] {
  if (year < 1900 || year > 2150) return [];
  const id = cacheId(e, year, place);
  return (cache[id] ??= vedicTithiAnniversaries({
    mode: modeOf(e.kind),
    sourceDateStr: e.sourceDateStr,
    targetYear: year,
    lat: place.lat,
    lon: place.lon,
    editionId: place.editionId,
    stateEn: place.stateEn,
  }).map((r) => ({ date: r.matchedDateStr, tithi: r.tithiLabel, month: r.lunarMonthLabel })));
}

/** The years to look in for the next day: when this year's day is over, next year can have none. */
const yearsAhead = (today: string) => [0, 1, 2].map((n) => +today.slice(0, 4) + n);
/** The day of the first year comes after the event itself. */
const nextIn = (days: TithiYaadDate[], e: TithiYaadEntry, today: string) => days.find((v) => v.date >= today && v.date > e.sourceDateStr);

/** True when the next date is already saved, so showing it costs nothing. */
export function isTithiYaadKnown(e: TithiYaadEntry, today: string, place: DailyPlace): boolean {
  const c = readCache();
  for (const year of yearsAhead(today)) {
    const days = c[cacheId(e, year, place)];
    if (!days) return false;
    if (nextIn(days, e, today)) return true;
  }
  return true;
}

export interface NextTithiYaad extends TithiYaadDate {
  daysLeft: number;
}

/**
 * The days to keep in `year` for the given entries (used by the printed calendar). Results the
 * engine works out are saved, like those of nextTithiYaad; a day before the event itself is left out.
 */
export function tithiYaadForYear(list: TithiYaadEntry[], year: number, place: DailyPlace): { entry: TithiYaadEntry; day: TithiYaadDate }[] {
  const cache = readCache();
  const before = Object.keys(cache).length;
  const out: { entry: TithiYaadEntry; day: TithiYaadDate }[] = [];
  for (const e of list) {
    for (const day of tithiYaadDays(e, year, place, cache)) if (day.date > e.sourceDateStr) out.push({ entry: e, day });
  }
  if (Object.keys(cache).length !== before) writeJson(TITHI_YAAD_CACHE_KEY, cache);
  return out;
}

/** The next day to keep, today included. */
export function nextTithiYaad(e: TithiYaadEntry, today: string, place: DailyPlace): NextTithiYaad | null {
  const cache = readCache();
  const before = Object.keys(cache).length;
  let hit: TithiYaadDate | undefined;
  for (const year of yearsAhead(today)) {
    hit = nextIn(tithiYaadDays(e, year, place, cache), e, today);
    if (hit) break;
  }
  if (Object.keys(cache).length !== before) writeJson(TITHI_YAAD_CACHE_KEY, trimCache(cache, today));
  return hit ? { ...hit, daysLeft: daysBetween(today, hit.date) } : null;
}

/** Keeps only this year's and later results, so the saved list stays small. */
function trimCache(c: Cache, today: string): Cache {
  const y = +today.slice(0, 4);
  const out: Cache = {};
  for (const [k, v] of Object.entries(c)) {
    const year = +k.split('|')[2];
    if (year >= y) out[k] = v;
  }
  return out;
}

/** "3rd Shraddha" style count: how many years since the event (for the card, never guessed). */
export function yearsSince(e: TithiYaadEntry, nextDate: string): number {
  return +nextDate.slice(0, 4) - +e.sourceDateStr.slice(0, 4);
}

export function displayName(e: TithiYaadEntry): string {
  return e.relation ? `${e.name} (${e.relation})` : e.name;
}

/** "पिताजी की श्राद्ध तिथि" / "Father's Shraddha Tithi". */
export function occasionLine(lang: Lang, e: TithiYaadEntry): string {
  const k = KIND_LABEL[e.kind][lang];
  if (lang === 'hi') return `${e.name} की ${k}`;
  if (lang === 'or') return `${e.name}ଙ୍କ ${k}`;
  return `${e.name}'s ${k}`;
}

export interface PlannedReminder {
  id: string;
  /** Epoch ms of the notification. */
  at: number;
  title: string;
  body: string;
}

const at = (key: string, h: number, m: number) => {
  const d = fromKey(key);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0).getTime();
};

/**
 * Notifications for the next day of every entry that asks for them: 7 days before at 9 AM,
 * the evening before at 7 PM and on the day at 6:30 AM. Only dates already worked out are used,
 * so building the list never makes the phone wait.
 */
export function tithiYaadReminders(
  lang: Lang,
  list: TithiYaadEntry[],
  now: Date,
  place: DailyPlace,
  horizonDays = 60
): PlannedReminder[] {
  const today = dateKey(now);
  const out: PlannedReminder[] = [];
  for (const e of list) {
    if (!e.remind || !isTithiYaadKnown(e, today, place)) continue;
    const n = nextTithiYaad(e, today, place);
    if (!n || n.daysLeft > horizonDays) continue;
    const what = occasionLine(lang, e);
    const tithi = `${n.month[lang]} · ${n.tithi[lang]}`;
    const when = longDate(lang, n.date);
    const steps: { key: string; h: number; m: number; title: string; tag: string }[] = [
      {
        key: dateKey(addDays(fromKey(n.date), -7)),
        h: 9,
        m: 0,
        tag: 'w',
        title: lang === 'or' ? `${localDigits(lang, 7)} ଦିନ ପରେ: ${what}` : lang === 'hi' ? `${localDigits(lang, 7)} दिन बाद: ${what}` : `In 7 days: ${what}`,
      },
      {
        key: dateKey(addDays(fromKey(n.date), -1)),
        h: 19,
        m: 0,
        tag: 'e',
        title: lang === 'or' ? `କାଲି: ${what}` : lang === 'hi' ? `कल: ${what}` : `Tomorrow: ${what}`,
      },
      { key: n.date, h: 6, m: 30, tag: 'd', title: lang === 'or' ? `ଆଜି: ${what}` : lang === 'hi' ? `आज: ${what}` : `Today: ${what}` },
    ];
    for (const s of steps) {
      const t = at(s.key, s.h, s.m);
      if (t <= now.getTime()) continue;
      out.push({ id: `tithi:${e.id}:${n.date}:${s.tag}`, at: t, title: s.title, body: `${when} · ${tithi}` });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
