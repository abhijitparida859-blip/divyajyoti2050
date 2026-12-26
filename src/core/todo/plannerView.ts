// Small pure helpers for the Planner screens (Dec 2026 redesign, owner-approved mockup).
// No React here, so every rule is easy to test.
import type { TaskSubtask, VedicTask } from '../../types/todo';
import { dayKey, isTaskCompletedOnDate, isTaskScheduledForDate, muhurtaStart, timeStrToMinutes, type DayWindows } from './todoPlanner';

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

/** Tasks that were planned on a day. A task counts only from the day it was added (or when it was ticked that day). */
export function plannedOn(tasks: VedicTask[], day: Date): VedicTask[] {
  const key = dayKey(day);
  return tasks.filter(
    t => isTaskScheduledForDate(t, day) && (!t.createdAt || t.createdAt.slice(0, 10) <= key || isTaskCompletedOnDate(t, day))
  );
}

export interface DayCount {
  done: number;
  scheduled: number;
}

export interface DayRecord extends DayCount {
  byGuna: Record<VedicTask['energyAlignment'], DayCount>;
}

/** Planned and done on one day, in all and for each guna. */
export function dayRecord(tasks: VedicTask[], day: Date): DayRecord {
  const planned = plannedOn(tasks, day);
  const count = (list: VedicTask[]): DayCount => ({ scheduled: list.length, done: list.filter(t => isTaskCompletedOnDate(t, day)).length });
  return {
    ...count(planned),
    byGuna: {
      Sattva: count(planned.filter(t => t.energyAlignment === 'Sattva')),
      Rajas: count(planned.filter(t => t.energyAlignment === 'Rajas')),
      Tamas: count(planned.filter(t => t.energyAlignment === 'Tamas')),
    },
  };
}

/** Colour of each guna, readable on the dark velvet, and of the focus minutes. */
export const GUNA_COLOR: Record<VedicTask['energyAlignment'], string> = { Sattva: '#6fc3ff', Rajas: '#ffb84d', Tamas: '#ff9db8' };
export const FOCUS_COLOR = '#c79bff';

export const GUNA_LABEL: Record<VedicTask['energyAlignment'], { or: string; hi: string; en: string }> = {
  Sattva: { or: 'ସତ୍ତ୍ୱ', hi: 'सत्त्व', en: 'Sattva' },
  Rajas: { or: 'ରଜଃ', hi: 'रजः', en: 'Rajas' },
  Tamas: { or: 'ତମଃ', hi: 'तमः', en: 'Tamas' },
};

export type ArcMark = { key: 'brahma' | 'sunrise' | 'abhijit' | 'vijaya' | 'godhuli'; time: string; minutes: number };

/** The marks on the Dincharya sun path, in time order. A muhurta stands at its first minute outside Rahu Kaal and Yamagandam, or not at all. */
export function dayArcMarks(w: DayWindows): ArcMark[] {
  const marks: Array<[ArcMark['key'], string | null]> = [
    ['brahma', muhurtaStart(w, 'brahma')],
    ['sunrise', w.sunrise],
    ['abhijit', muhurtaStart(w, 'abhijit')],
    ['vijaya', muhurtaStart(w, 'vijaya')],
    ['godhuli', muhurtaStart(w, 'godhuli')],
  ];
  return marks
    .map(([key, time]) => ({ key, time: time ?? '', minutes: timeStrToMinutes(time ?? '') }))
    .filter(m => m.minutes >= 0)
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

/** Colour of a kind of task: fill of its badge (white icon on it). */
export const CATEGORY_COLOR: Record<NonNullable<VedicTask['category']>, string> = {
  sadhana: '#7c6cf0',
  work: '#d9741a',
  study: '#2f8fe6',
  health: '#1a9a66',
  family: '#e0527a',
  finance: '#0f9488',
};

/** The same colours, light enough to read as text on the dark velvet. */
export const CATEGORY_TINT: Record<NonNullable<VedicTask['category']>, string> = {
  sadhana: '#bdb4ff',
  work: '#ffb972',
  study: '#8accff',
  health: '#77e3b0',
  family: '#ffa6bd',
  finance: '#66dfd0',
};

export const CATEGORY_LABEL: Record<NonNullable<VedicTask['category']>, { or: string; hi: string; en: string }> = {
  sadhana: { or: 'ସାଧନା', hi: 'साधना', en: 'Sadhana' },
  work: { or: 'କାମ', hi: 'काम', en: 'Work' },
  study: { or: 'ପଢ଼ା', hi: 'पढ़ाई', en: 'Study' },
  health: { or: 'ସ୍ୱାସ୍ଥ୍ୟ', hi: 'सेहत', en: 'Health' },
  family: { or: 'ପରିବାର', hi: 'परिवार', en: 'Family' },
  finance: { or: 'ଟଙ୍କା', hi: 'पैसा', en: 'Money' },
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

/** A step of a one-time task stays ticked; that of a repeating task only on the day of the tick. */
export function isStepDone(task: Pick<VedicTask, 'frequency' | 'dueDate'>, step: TaskSubtask, day: Date): boolean {
  const once = (task.frequency ?? (task.dueDate ? 'specific_date' : 'daily')) === 'specific_date';
  return step.done && (once || step.doneOn === dayKey(day));
}

/** The time a task has on a day with these windows: one bound to a muhurta goes with it, any other keeps its own. */
export function taskTimeOn(task: VedicTask, w: DayWindows): string | undefined {
  const key = task.muhurtaKey;
  if (task.frequency !== 'muhurta_sync' || !key || key === 'any') return task.dueTime;
  return muhurtaStart(w, key) || w[key].start || task.dueTime;
}

/** Tasks bound to Brahma, Abhijit or Vijaya Muhurta get that day's time. The same list comes back when nothing moved. */
export function retimeMuhurtaTasks(tasks: VedicTask[], w: DayWindows): VedicTask[] {
  let moved = false;
  const next = tasks.map(t => {
    const dueTime = taskTimeOn(t, w);
    if (dueTime === t.dueTime) return t;
    moved = true;
    return { ...t, dueTime };
  });
  return moved ? next : tasks;
}
