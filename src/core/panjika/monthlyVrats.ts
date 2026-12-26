// ============================================================================
//  MONTHLY VRATS — Ekadashi, Pradosh, Sankashti, Masik Shivaratri, Purnima, Amavasya
//  Each vrat has its own time of the day that decides the date (kala vyapti):
//  • Ekadashi, Purnima, Amavasya: the sunrise rule of the calendar engine (day flags)
//  • Pradosh: Trayodashi in the first fifth of the night after sunset
//  • Sankashti Chaturthi: Krishna Chaturthi at moonrise
//  • Masik Shivaratri: Krishna Chaturdashi at Nishitha (middle fifteenth of the night)
//  When the tithi covers that time on two days, the day with more of it is taken (equal: Sankashti
//  the first day, the others the second); when it covers neither, the day whose sunrise has the tithi.
//  Checked against the dates published for New Delhi 2026 (see src/tests/panchangFinal.test.tsx).
// ============================================================================
import { calculateSunMoonSidereal, normalizeDegrees } from '../astronomy/ephemeris';
import { IST_OFFSET_MINUTES, addCivilDays, civilDate, istInstantFromTotalMinutes, type CivilDateParts } from '../astronomy/istTime';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import { calculatePanjika } from './panjika_engine';
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';

type Tr = { or: string; hi: string; en: string };
export type MonthlyVratId = 'ekadashi' | 'pradosh' | 'sankashti' | 'masik_shivaratri' | 'purnima' | 'amavasya';

export interface MonthlyVrat {
  id: MonthlyVratId;
  name: Tr;
  /** What people do on this day, one short line. */
  note: Tr;
  /** Sankashti: moonrise clock ("08:14 PM") after which the fast is broken. */
  moonrise?: string;
}

/** Running tithi 1…30 at an instant. */
export function tithiNumberAt(at: Date): number {
  const p = calculateSunMoonSidereal(at);
  return Math.floor(normalizeDegrees(p.moon - p.sun) / 12) + 1;
}

const clockMin = (s: string): number => {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(s);
  if (!m) return 0;
  return (parseInt(m[1], 10) % 12) * 60 + parseInt(m[2], 10) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
};

interface DayBounds {
  parts: CivilDateParts;
  sunrise: number;
  sunset: number;
  night: number;
}

function boundsOf(parts: CivilDateParts, lat: number, lon: number): DayBounds {
  const s = calculateSunTimes(civilDate(parts.year, parts.month, parts.day), lat, lon, IST_OFFSET_MINUTES);
  const sunrise = s.sunriseMinutes; // the exact moment, as in the calendar engine
  const sunset = s.sunsetMinutes;
  return { parts, sunrise, sunset, night: 1440 - (sunset - sunrise) };
}

/** Share (0…1) of the window [from, to] (minutes of the civil day) that has one of the tithis. */
function share(parts: CivilDateParts, from: number, to: number, tithis: readonly number[]): number {
  const N = 12;
  let hit = 0;
  for (let i = 0; i <= N; i++) {
    if (tithis.includes(tithiNumberAt(istInstantFromTotalMinutes(parts, from + ((to - from) * i) / N)))) hit++;
  }
  return hit / (N + 1);
}

function decidedBy(
  day: DayBounds,
  tithis: readonly number[],
  lat: number,
  lon: number,
  cover: (b: DayBounds) => number,
  tie: 'first' | 'second'
): boolean {
  const here = cover(day);
  const prev = cover(boundsOf(addCivilDays(day.parts, -1), lat, lon));
  const next = cover(boundsOf(addCivilDays(day.parts, 1), lat, lon));
  if (here > 0) return tie === 'second' ? here >= prev && here > next : here > prev && here >= next;
  if (prev > 0 || next > 0) return false;
  return tithis.includes(tithiNumberAt(istInstantFromTotalMinutes(day.parts, day.sunrise)));
}

const PRADOSH_BY_WEEKDAY: Record<number, Tr> = {
  1: { or: 'ସୋମ ପ୍ରଦୋଷ ବ୍ରତ', hi: 'सोम प्रदोष व्रत', en: 'Som Pradosh Vrat' },
  2: { or: 'ଭୌମ ପ୍ରଦୋଷ ବ୍ରତ', hi: 'भौम प्रदोष व्रत', en: 'Bhaum Pradosh Vrat' },
  6: { or: 'ଶନି ପ୍ରଦୋଷ ବ୍ରତ', hi: 'शनि प्रदोष व्रत', en: 'Shani Pradosh Vrat' },
};

/** Vrats of one day. `day` is the calendar engine's result for the same place. */
export function monthlyVratsOf(day: DynamicOdiaDayInfo, lat: number, lon: number): MonthlyVrat[] {
  const out: MonthlyVrat[] = [];
  const parts: CivilDateParts = { year: day.gregorianYear, month: day.gregorianMonth, day: day.dayOfMonth };
  const at = day.panjika.tithi.number; // at sunrise
  const b = boundsOf(parts, lat, lon);

  if (day.isEkadashi) {
    // Ekadashi at sunrise and Dwadashi over before the next one: Puri and the Vaishnavas fast on this day (2 Nov 2025),
    // the Smarta lists of the north name the day before (1 Nov 2025, 18 Jan 2027). Both are said.
    const tomorrow = boundsOf(addCivilDays(parts, 1), lat, lon);
    const smartaBefore =
      (at === 11 || at === 26) && tithiNumberAt(istInstantFromTotalMinutes(tomorrow.parts, tomorrow.sunrise)) === at + 2;
    out.push({
      id: 'ekadashi',
      name: day.ekadashiName ?? { or: 'ଏକାଦଶୀ ବ୍ରତ', hi: 'एकादशी व्रत', en: 'Ekadashi Vrat' },
      note: smartaBefore
        ? {
            or: 'ବିଷ୍ଣୁ ଉପବାସ, ପରଦିନ ପାରଣ। ସ୍ମାର୍ତ୍ତ ପଞ୍ଜିରେ ଗୋଟିଏ ଦିନ ଆଗରୁ।',
            hi: 'विष्णु का उपवास, अगले दिन पारण। स्मार्त पंचांग में एक दिन पहले।',
            en: 'Vishnu fast, broken the next morning. Smarta almanacs give the day before.',
          }
        : {
            or: 'ଭଗବାନ ବିଷ୍ଣୁଙ୍କ ଉପବାସ; ପରଦିନ ସକାଳେ ପାରଣ।',
            hi: 'भगवान विष्णु का उपवास; अगले दिन सुबह पारण।',
            en: 'Fast for Lord Vishnu; it is broken the next morning.',
          },
    });
  }
  if ([12, 13, 27, 28].includes(at)) {
    const T = [13, 28];
    if (decidedBy(b, T, lat, lon, (d) => share(d.parts, d.sunset, d.sunset + d.night / 5, T), 'second')) {
      out.push({
        id: 'pradosh',
        name: PRADOSH_BY_WEEKDAY[day.weekdayIdx] ?? { or: 'ପ୍ରଦୋଷ ବ୍ରତ', hi: 'प्रदोष व्रत', en: 'Pradosh Vrat' },
        note: { or: 'ସୂର୍ଯ୍ୟାସ୍ତ ପରେ ଶିବ ପୂଜା।', hi: 'सूर्यास्त के बाद शिव पूजा।', en: 'Shiva puja just after sunset.' },
      });
    }
  }
  if ([18, 19].includes(at)) {
    const T = [19];
    const moonriseOf = (d: DayBounds): { min: number; clock: string } | null => {
      const p = calculatePanjika(civilDate(d.parts.year, d.parts.month, d.parts.day), lat, lon);
      return p.noMoonrise || !p.moonrise ? null : { min: clockMin(p.moonrise) + (p.moonriseNextDay ? 1440 : 0), clock: p.moonrise };
    };
    const cover = (d: DayBounds) => {
      const m = moonriseOf(d);
      return m && tithiNumberAt(istInstantFromTotalMinutes(d.parts, m.min)) === 19 ? 1 : 0;
    };
    if (decidedBy(b, T, lat, lon, cover, 'first')) {
      out.push({
        id: 'sankashti',
        name: { or: 'ସଙ୍କଷ୍ଟୀ ଚତୁର୍ଥୀ', hi: 'संकष्टी चतुर्थी', en: 'Sankashti Chaturthi' },
        note: {
          or: 'ଗଣେଶ ବ୍ରତ; ଚନ୍ଦ୍ର ଦର୍ଶନ ପରେ ଭୋଜନ।',
          hi: 'गणेश व्रत; चंद्र दर्शन के बाद भोजन।',
          en: 'Ganesha fast; food after seeing the Moon.',
        },
        moonrise: moonriseOf(b)?.clock,
      });
    }
  }
  if ([28, 29].includes(at) && !day.festivals.some((f) => /shivaratri/i.test(`${f.id} ${f.nameEn}`))) {
    const T = [29];
    const cover = (d: DayBounds) => share(d.parts, d.sunset + (d.night * 7) / 15, d.sunset + (d.night * 8) / 15, T);
    if (decidedBy(b, T, lat, lon, cover, 'second')) {
      out.push({
        id: 'masik_shivaratri',
        name: { or: 'ମାସିକ ଶିବରାତ୍ରି', hi: 'मासिक शिवरात्रि', en: 'Masik Shivaratri' },
        note: { or: 'ମଧ୍ୟରାତ୍ରିରେ ଶିବ ପୂଜା।', hi: 'मध्यरात्रि में शिव पूजा।', en: 'Shiva puja around midnight.' },
      });
    }
  }
  // Purnima vrat: the first day that has Purnima at midday; with none at any midday, the sunrise Purnima.
  // Published 2026 list: 1 Apr, 30 May, 29 Jun, 27 Aug, 25 Oct, 23 Dec.
  if (
    [14, 15].includes(at) &&
    decidedBy(b, [15], lat, lon, (d) => (tithiNumberAt(istInstantFromTotalMinutes(d.parts, (d.sunrise + d.sunset) / 2)) === 15 ? 1 : 0), 'first')
  ) {
    out.push({
      id: 'purnima',
      name: { or: 'ପୂର୍ଣ୍ଣିମା ବ୍ରତ', hi: 'पूर्णिमा व्रत', en: 'Purnima Vrat' },
      note: { or: 'ସତ୍ୟନାରାୟଣ ପୂଜା ଓ ଚନ୍ଦ୍ର ଅର୍ଘ୍ୟ।', hi: 'सत्यनारायण पूजा व चंद्र अर्घ्य।', en: 'Satyanarayan puja and an offering to the Moon.' },
    });
  }
  // An Amavasya at two sunrises fills the first day, so the first day is the one kept (2 Sep 2024).
  const yesterdayTithi = () => {
    const y = boundsOf(addCivilDays(parts, -1), lat, lon);
    return tithiNumberAt(istInstantFromTotalMinutes(y.parts, y.sunrise));
  };
  if (day.isAmavasya && !(at === 30 && yesterdayTithi() === 30)) {
    out.push({
      id: 'amavasya',
      name: { or: 'ଅମାବାସ୍ୟା', hi: 'अमावस्या', en: 'Amavasya' },
      note: { or: 'ପିତୃ ତର୍ପଣ ଓ ଦାନ।', hi: 'पितरों के लिए तर्पण व दान।', en: 'Tarpan for ancestors and charity.' },
    });
  }
  return out;
}

const SAME_AS_FESTIVAL: Record<MonthlyVratId, RegExp> = {
  ekadashi: /ekadashi/i,
  pradosh: /pradosh/i,
  sankashti: /sankash|karva|karwa|sakat|bahula/i,
  masik_shivaratri: /shivaratri/i,
  purnima: /purnima|purnami/i,
  amavasya: /amavasya|diwali|deepavali/i,
};

/** Vrats that no festival of the same day already names. */
export function extraVratsOf(day: DynamicOdiaDayInfo, lat: number, lon: number): MonthlyVrat[] {
  return monthlyVratsOf(day, lat, lon).filter((v) => !day.festivals.some((f) => SAME_AS_FESTIVAL[v.id].test(`${f.id} ${f.nameEn}`)));
}

/** True for a festival that is itself a fast day. */
export function isVratFestival(f: { id: string; nameEn: string; type: string }): boolean {
  return f.type === 'vrata' || Object.values(SAME_AS_FESTIVAL).some((re) => re.test(`${f.id} ${f.nameEn}`)) || /\bvrat/i.test(f.nameEn);
}
