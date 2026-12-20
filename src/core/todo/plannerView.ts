// Small pure helpers for the Planner screens (Dec 2026 redesign, owner-approved mockup).
// No React here, so every rule is easy to test.
import type { VedicTask } from '../../types/todo';
import { dayKey, isTaskCompletedOnDate, isTaskScheduledForDate, timeStrToMinutes, type DayWindows } from './todoPlanner';

/** How full a guna bar is: the share of that guna's tasks that are done (0 when it has none). */
export function gunaFillPct(done: number, total: number): number {
  if (!total || total <= 0) return 0;
  const pct = Math.round((Math.max(0, done) / total) * 100);
  return Math.min(100, Math.max(0, pct));
}

export type DayPart = 'morning' | 'day' | 'evening' | 'anytime';

/** Morning until 11:00, day until 16:30, then evening; tasks without a time go to "anytime". */
export function dayPartOf(dueTime?: string): DayPart {
  const m = dueTime ? timeStrToMinutes(dueTime) : -1;
  if (m < 0) return 'anytime';
  if (m < 11 * 60) return 'morning';
  if (m < 16 * 60 + 30) return 'day';
  return 'evening';
}

export const DAY_PART_ORDER: DayPart[] = ['morning', 'day', 'evening', 'anytime'];

/** Groups an already sorted list by part of the day, keeping the list's own order inside each group. */
export function groupByDayPart<T extends Pick<VedicTask, 'dueTime'>>(tasks: T[]): Array<{ part: DayPart; items: T[] }> {
  const map = new Map<DayPart, T[]>();
  for (const t of tasks) {
    const p = dayPartOf(t.dueTime);
    const arr = map.get(p);
    if (arr) arr.push(t);
    else map.set(p, [t]);
  }
  return DAY_PART_ORDER.filter(p => map.has(p)).map(part => ({ part, items: map.get(part)! }));
}

/** A swipe to the right past this many pixels ticks the task (or opens it again). */
export const SWIPE_DONE_PX = 90;
export const SWIPE_MAX_PX = 160;

export function clampSwipe(dx: number): number {
  if (!Number.isFinite(dx)) return 0;
  return Math.max(0, Math.min(SWIPE_MAX_PX, dx));
}

export function swipeTicks(dx: number): boolean {
  return clampSwipe(dx) >= SWIPE_DONE_PX;
}

/** Planned and done on one past day. A task counts only from the day it was added (or when it was ticked that day). */
export function dayRecord(tasks: VedicTask[], day: Date): WeekChartRow {
  const key = dayKey(day);
  const planned = tasks.filter(
    t => isTaskScheduledForDate(t, day) && (!t.createdAt || t.createdAt.slice(0, 10) <= key || isTaskCompletedOnDate(t, day))
  );
  return { scheduled: planned.length, done: planned.filter(t => isTaskCompletedOnDate(t, day)).length };
}

export interface WeekChartRow {
  done: number;
  scheduled: number;
}

export interface WeekChartPoint {
  /** Bar height in chart units (0..plotH). */
  barH: number;
  /** Share done, 0..100. */
  pct: number;
  x: number;
  cx: number;
  /** y of the line point. */
  py: number;
}

/** Bars and the percent line for the 7-day chart. A day with nothing planned stays empty. */
export function buildWeekChart(
  rows: WeekChartRow[],
  opts: { width: number; plotTop: number; plotBottom: number; barW: number }
): { points: WeekChartPoint[]; line: string; area: string; avgPct: number } {
  const { width, plotTop, plotBottom, barW } = opts;
  const plotH = plotBottom - plotTop;
  const n = Math.max(1, rows.length);
  const step = width / n;
  const points = rows.map((r, i) => {
    const pct = r.scheduled > 0 ? Math.round((Math.min(r.done, r.scheduled) / r.scheduled) * 100) : 0;
    const barH = pct === 0 ? 0 : Math.max(6, Math.round((plotH * pct) / 100));
    const x = Math.round(i * step + (step - barW) / 2);
    const cx = x + barW / 2;
    return { barH, pct, x, cx, py: plotBottom - Math.round((plotH * pct) / 100) };
  });
  const line = points.length ? 'M' + points.map(p => `${p.cx} ${p.py}`).join(' L') : '';
  const area = points.length
    ? `M${points[0].cx} ${plotBottom} L` + points.map(p => `${p.cx} ${p.py}`).join(' L') + ` L${points[points.length - 1].cx} ${plotBottom} Z`
    : '';
  const sumDone = rows.reduce((a, r) => a + Math.min(r.done, r.scheduled), 0);
  const sumAll = rows.reduce((a, r) => a + r.scheduled, 0);
  return { points, line, area, avgPct: sumAll ? Math.round((sumDone / sumAll) * 100) : 0 };
}

export type ArcMark = { key: 'brahma' | 'sunrise' | 'abhijit' | 'vijaya' | 'godhuli'; time: string; minutes: number };

/** The five marks on the Dincharya sun path, in time order, from the day's real windows. */
export function dayArcMarks(w: DayWindows): ArcMark[] {
  const marks: Array<[ArcMark['key'], string]> = [
    ['brahma', w.brahma.start],
    ['sunrise', w.sunrise],
    ['abhijit', w.abhijit.start],
    ['vijaya', w.vijaya.start],
    ['godhuli', w.godhuli.start],
  ];
  return marks
    .map(([key, time]) => ({ key, time, minutes: timeStrToMinutes(time) }))
    // On a Wednesday Abhijit is not a good time, so it gets no mark.
    .filter(m => m.minutes >= 0 && (m.key !== 'abhijit' || w.abhijit.isAuspicious))
    .sort((a, b) => a.minutes - b.minutes);
}

/** Position (0..1) of a time between the first and last minute given. */
export function fractionOfDay(minutes: number, startMin: number, endMin: number): number {
  if (endMin <= startMin) return 0;
  return Math.min(1, Math.max(0, (minutes - startMin) / (endMin - startMin)));
}

/** Point on the quadratic sun path from (x0,y0) over (xc,yc) to (x1,y1). */
export function pointOnArc(t: number, x0: number, y0: number, xc: number, yc: number, x1: number, y1: number) {
  const u = 1 - t;
  return { x: u * u * x0 + 2 * u * t * xc + t * t * x1, y: u * u * y0 + 2 * u * t * yc + t * t * y1 };
}

/** Category colours, the same as the task cards on Mere kaam. */
export const CATEGORY_COLOR: Record<NonNullable<VedicTask['category']>, string> = {
  sadhana: '#6366f1',
  work: '#d97706',
  study: '#0284c7',
  health: '#059669',
  family: '#e11d48',
  finance: '#0d9488',
};

export const CATEGORY_LABEL: Record<NonNullable<VedicTask['category']>, { or: string; hi: string; en: string }> = {
  sadhana: { or: 'ସାଧନା', hi: 'साधना', en: 'Sadhana' },
  work: { or: 'କାର୍ଯ୍ୟ', hi: 'कार्य', en: 'Work' },
  study: { or: 'ଅଧ୍ୟୟନ', hi: 'अध्ययन', en: 'Study' },
  health: { or: 'ସ୍ୱାସ୍ଥ୍ୟ', hi: 'स्वास्थ्य', en: 'Health' },
  family: { or: 'ପରିବାର', hi: 'परिवार', en: 'Family' },
  finance: { or: 'ଅର୍ଥ', hi: 'वित्त', en: 'Finance' },
};

export type NextTaskLine =
  | { kind: 'task'; task: VedicTask }
  | { kind: 'empty' }
  | { kind: 'allDone' };

/**
 * What the "Next task" box shows: the next timed open task, else the first open task without
 * a time, else whether the day is empty or all done (never a bare dash).
 */
export function nextTaskLine(
  agenda: VedicTask[],
  isDone: (t: VedicTask) => boolean,
  nextTimed: VedicTask | null
): NextTaskLine {
  if (nextTimed) return { kind: 'task', task: nextTimed };
  const open = agenda.find(t => !isDone(t));
  if (open) return { kind: 'task', task: open };
  return agenda.length === 0 ? { kind: 'empty' } : { kind: 'allDone' };
}
