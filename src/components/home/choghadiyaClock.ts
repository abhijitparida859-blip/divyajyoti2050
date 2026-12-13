// ============================================================================
//  CHOGHADIYA CLOCK — shared, pure IST-anchored Day/Night Choghadiya slots
//  Used by ChoghadiyaHUD (full 16-slot view) and the Panjika "Now" card, so
//  both always agree on the live slot.
//  • Real sunrise/sunset split into 8 equal day slots and 8 equal night slots
//  • Authentic Varapravritti: 00:00–Sunrise belongs to the PREVIOUS weekday's night
// ============================================================================
import type { DayPanjika } from '../../types/panjika';
import { WEEKDAYS } from '../../core/panjika/panjika_engine';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { clockToIstInstant } from './divineTime';

export const DAY_CYCLE = ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
export const DAY_START = [0, 3, 6, 2, 5, 1, 4]; // Ravivara..Shanivara
export const NIGHT_CYCLE = ['Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg'];
export const NIGHT_START = [0, 2, 4, 6, 1, 3, 5];

export type ChoghadiyaQuality = 'good' | 'travel' | 'bad';

export const CHOGHADIYA_QUALITY: Record<string, ChoghadiyaQuality> = {
  Amrit: 'good',
  Shubh: 'good',
  Labh: 'good',
  Chal: 'travel',
  Udveg: 'bad',
  Rog: 'bad',
  Kaal: 'bad',
};

export const CHOGHADIYA_NAME_TR: Record<string, Record<'or' | 'hi' | 'en', string>> = {
  Amrit: { or: 'ଅମୃତ ଚୌଘଡ଼ିଆ', hi: 'अमृत चौघड़िया', en: 'Amrit Choghadiya' },
  Shubh: { or: 'ଶୁଭ ଚୌଘଡ଼ିଆ', hi: 'शुभ चौघड़िया', en: 'Shubh Choghadiya' },
  Labh: { or: 'ଲାଭ ଚୌଘଡ଼ିଆ', hi: 'लाभ चौघड़िया', en: 'Labh Choghadiya' },
  Chal: { or: 'ଚଳ ଚୌଘଡ଼ିଆ', hi: 'चल चौघड़िया', en: 'Chal Choghadiya' },
  Udveg: { or: 'ଉଦ୍ବେଗ ଚୌଘଡ଼ିଆ', hi: 'उद्वेग चौघड़िया', en: 'Udveg Choghadiya' },
  Rog: { or: 'ରୋଗ ଚୌଘଡ଼ିଆ', hi: 'रोग चौघड़िया', en: 'Rog Choghadiya' },
  Kaal: { or: 'କାଳ ଚୌଘଡ଼ିଆ', hi: 'काल चौघड़िया', en: 'Kaal Choghadiya' },
};

export const CHOGHADIYA_RULER_TR: Record<string, Record<'or' | 'hi' | 'en', string>> = {
  Amrit: { or: 'ଚନ୍ଦ୍ର (ସର୍ବଶ୍ରେଷ୍ଠ)', hi: 'चंद्र (सर्वश्रेष्ठ)', en: 'Moon · Best' },
  Shubh: { or: 'ଗୁରୁ (ମଙ୍ଗଳକାରୀ)', hi: 'गुरु (मंगलकारी)', en: 'Jupiter · Auspicious' },
  Labh: { or: 'ବୁଧ (ଧନ ଓ ବିଦ୍ୟା)', hi: 'बुध (धन व विद्या)', en: 'Mercury · Gain' },
  Chal: { or: 'ଶୁକ୍ର (ଯାତ୍ରା ଶୁଭ)', hi: 'शुक्र (यात्रा शुभ)', en: 'Venus · Travel' },
  Udveg: { or: 'ସୂର୍ଯ୍ୟ (ଉଦ୍ବେଗ)', hi: 'सूर्य (उद्वेग)', en: 'Sun · Avoid' },
  Rog: { or: 'ମଙ୍ଗଳ (କଷ୍ଟକାରକ)', hi: 'मंगल (कष्टकारक)', en: 'Mars · Avoid' },
  Kaal: { or: 'ଶନି (ବିଘ୍ନକାରକ)', hi: 'शनि (विघ्नकारक)', en: 'Saturn · Avoid' },
};

export interface ChoghadiyaClockSlot {
  name: string;
  start: Date;
  end: Date;
  live: boolean;
  progressPct: number;
  remainingSec: number;
}

export interface ChoghadiyaClock {
  isViewingToday: boolean;
  inDay: boolean;
  inNight: boolean;
  /** Pre-dawn: the running night started at yesterday's sunset. */
  morningNight: boolean;
  daySlots: ChoghadiyaClockSlot[];
  nightSlots: ChoghadiyaClockSlot[];
  activeSlots: ChoghadiyaClockSlot[];
  liveIdx: number;
  activeIdx: number;
  activeSlot: ChoghadiyaClockSlot | null;
}

/** True when `targetIso` (YYYY-MM-DD) is today's IST civil date (empty target counts as today). */
export function isIstToday(targetIso: string | undefined, now: Date): boolean {
  const ist = getIstCivilDateParts(now);
  const todayIso = `${ist.year}-${String(ist.month + 1).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;
  return !targetIso || targetIso === todayIso;
}

export function buildChoghadiyaClock(args: {
  panjika: DayPanjika;
  tomorrowSunrise: string;
  yesterdaySunset: string;
  selectedDate?: string;
  now: Date;
}): ChoghadiyaClock {
  const { panjika, tomorrowSunrise, yesterdaySunset, selectedDate, now } = args;
  const target = selectedDate || panjika.date;
  const isViewingToday = isIstToday(target, now);

  const targetParts = (() => {
    if (!isViewingToday && target) {
      const [y, m, d] = target.split('-').map(Number);
      if (y && m && d) return { year: y, month: m - 1, day: d };
    }
    return getIstCivilDateParts(now);
  })();

  const sunrise = clockToIstInstant(targetParts, panjika.sunrise, 0);
  const sunset = clockToIstInstant(targetParts, panjika.sunset, 0);
  let nextRise = clockToIstInstant(targetParts, tomorrowSunrise, 1);
  if (nextRise && sunset && nextRise <= sunset) nextRise = new Date(nextRise.getTime() + 86400000);
  let prevSet = clockToIstInstant(targetParts, yesterdaySunset, -1);
  if (prevSet && sunrise && prevSet >= sunrise) prevSet = new Date(prevSet.getTime() - 86400000);

  const wdIdx = Math.max(0, WEEKDAYS.indexOf(panjika.vaara));
  const inDay = isViewingToday && !!(sunrise && sunset && now >= sunrise && now < sunset);
  const morningNight = isViewingToday && !!(sunrise && now < sunrise);
  const nightFrom = morningNight
    ? prevSet ?? (sunset ? new Date(sunset.getTime() - 86400000) : null)
    : sunset;
  const nightTo = morningNight ? sunrise : nextRise;
  const inNight = isViewingToday && !!(nightFrom && nightTo && now >= nightFrom && now < nightTo);

  // Authentic Vedic Varapravritti: pre-dawn hours (00:00–Sunrise) belong to the PREVIOUS weekday's night!
  const nightWdIdx = morningNight ? (wdIdx + 6) % 7 : wdIdx;

  const build = (
    from: Date | null,
    to: Date | null,
    cycle: string[],
    startIdx: number,
    liveNow: boolean
  ): ChoghadiyaClockSlot[] => {
    if (!from || !to || to <= from) return [];
    const slotLen = (to.getTime() - from.getTime()) / 8;
    // Edges on the full minute, rounded like Rahu Kaal and the Horas, so one moment never shows two times
    const edge = (i: number) => new Date(Math.round((from.getTime() + i * slotLen) / 60000) * 60000);
    return Array.from({ length: 8 }, (_, i) => {
      const start = edge(i);
      const end = edge(i + 1);
      const isLive = liveNow && now >= start && now < end;
      const progressPct = isLive
        ? Math.min(100, Math.max(0, Math.round(((now.getTime() - start.getTime()) / slotLen) * 100)))
        : liveNow && now >= end
          ? 100
          : 0;
      const remainingSec = isLive ? Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000)) : 0;
      return {
        name: cycle[(startIdx + i) % cycle.length],
        start,
        end,
        live: isLive,
        progressPct,
        remainingSec,
      };
    });
  };

  const daySlots = build(sunrise, sunset, DAY_CYCLE, DAY_START[wdIdx], inDay);
  const nightSlots = build(nightFrom, nightTo, NIGHT_CYCLE, NIGHT_START[nightWdIdx], inNight);

  const activeSlots = isViewingToday ? (inDay ? daySlots : nightSlots) : daySlots;
  const liveIdx = activeSlots.findIndex((s) => s.live);
  const activeIdx = liveIdx >= 0 ? liveIdx : 0;
  const activeSlot = activeSlots[activeIdx] || null;

  return {
    isViewingToday,
    inDay,
    inNight,
    morningNight,
    daySlots,
    nightSlots,
    activeSlots,
    liveIdx,
    activeIdx,
    activeSlot,
  };
}
