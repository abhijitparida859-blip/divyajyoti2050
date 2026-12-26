// Moving tasks about: what was left over from the last days, changing the day, repeat and kind of a task, and
// the first minute of a good time a new task can stand at. Pure functions, no React.
import type { MuhurtaKey, PickedGoodTime, TaskCategory, VedicTask } from '../../types/todo';
import type { PlannerTaskStart } from '../ui/plannerTarget';
import { dayKey, goodPart, isTaskCompletedOnDate, timeStrToMinutes, type DayWindows } from './todoPlanner';

export type NamedMuhurta = Exclude<MuhurtaKey, 'any'>;
export type TaskWhen = 'today' | 'tomorrow' | 'date' | 'daily' | 'weekly' | 'muhurta';

const freqOf = (t: VedicTask) => t.frequency ?? (t.dueDate ? 'specific_date' : 'daily');
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dateOfKey = (key: string) => new Date(`${key}T00:00:00`);

// ---- Left over
/** Older ones are not asked about any more; they stay in the list of all tasks. */
export const MISSED_DAYS = 7;

/** One-day tasks of the last seven days that were never ticked, latest day first. */
export function missedTasks(tasks: VedicTask[], now: Date): VedicTask[] {
  const today = dayKey(now);
  const first = dayKey(addDays(now, -MISSED_DAYS));
  return tasks
    .filter((t) => freqOf(t) === 'specific_date' && !!t.dueDate && t.dueDate < today && t.dueDate >= first && !t.leftBehind && !t.completed)
    .sort((a, b) => (a.dueDate! > b.dueDate! ? -1 : a.dueDate! < b.dueDate! ? 1 : 0));
}

/** The task on today: its time stays only when it is still ahead, for an alarm of the past would never ring. */
export function moveToToday(task: VedicTask, now: Date): VedicTask {
  const at = task.dueTime ? timeStrToMinutes(task.dueTime) : -1;
  const ahead = at > now.getHours() * 60 + now.getMinutes();
  return { ...task, dueDate: dayKey(now), dueTime: ahead ? task.dueTime : undefined, alarmEnabled: ahead && !!task.alarmEnabled, snoozeUntil: undefined };
}

// ---- Changing a task
export interface TaskEdit {
  title: string;
  category: TaskCategory;
  when: TaskWhen;
  /** For 'date'. */
  date: string;
  weekdays: number[];
  muhurta: NamedMuhurta;
  /** "hh:mm AM", or undefined without a time. */
  time?: string;
}

export function whenOf(task: VedicTask, now: Date): TaskWhen {
  const f = freqOf(task);
  if (f === 'weekly') return 'weekly';
  if (f === 'muhurta_sync') return task.muhurtaKey && task.muhurtaKey !== 'any' ? 'muhurta' : 'daily';
  if (f === 'daily') return 'daily';
  if (!task.dueDate || task.dueDate === dayKey(now)) return 'today';
  return task.dueDate === dayKey(addDays(now, 1)) ? 'tomorrow' : 'date';
}

export function weekdaysOf(task: VedicTask): number[] {
  if (task.weekdays?.length) return [...task.weekdays];
  // A weekly task without days is due on the weekday it was made
  return [dateOfKey((task.dueDate || task.createdAt).slice(0, 10)).getDay()];
}

const REPEAT = { daily: 'daily', weekly: 'weekly', muhurta: 'muhurta_sync' } as const;

/** Name, kind, day and time in one go. Ticks of days that are over stay, and no past day gets new open tasks. */
export function applyTaskEdit(task: VedicTask, edit: TaskEdit, shownTitle: string, now: Date): VedicTask {
  const today = dayKey(now);
  const name = edit.title.replace(/\s+/g, ' ').trim();
  let next: VedicTask = { ...task, category: edit.category, dueTime: edit.time };
  if (name && name !== shownTitle) next = { ...next, title: name, titleI18n: undefined };
  if (edit.time !== task.dueTime) next.snoozeUntil = undefined;
  // A task that had no time gets its alarm with it, as in the form for a new one
  if (edit.time && !task.dueTime) next.alarmEnabled = true;

  if (edit.when === 'today' || edit.when === 'tomorrow' || edit.when === 'date') {
    const date = edit.when === 'today' ? today : edit.when === 'tomorrow' ? dayKey(addDays(now, 1)) : edit.date || today;
    if (freqOf(task) === 'specific_date' && (task.dueDate || today) === date) return { ...next, dueDate: date, frequency: 'specific_date' };
    const wasRepeating = freqOf(task) !== 'specific_date';
    // Ticked today and kept for today: still done. On another day it is open again.
    const done = wasRepeating && date === today && isTaskCompletedOnDate(task, now);
    return {
      ...next,
      frequency: 'specific_date',
      dueDate: date,
      weekdays: undefined,
      muhurtaKey: 'any',
      completed: done,
      completedAt: done ? today : undefined,
      // Kept for the days in a row; an open one-day task goes by `completed` alone
      completedDates: done && !task.completedDates?.includes(today) ? [...(task.completedDates ?? []), today] : (task.completedDates ?? []),
      snoozeUntil: undefined,
      leftBehind: undefined,
    };
  }

  const frequency = REPEAT[edit.when];
  const weekdays = edit.when === 'weekly' ? edit.weekdays : undefined;
  const muhurtaKey = edit.when === 'muhurta' ? edit.muhurta : 'any';
  const was = freqOf(task);
  const same = was === frequency && (edit.when !== 'weekly' || weekdaysOf(task).join() === edit.weekdays.join());
  if (same) return { ...next, frequency, weekdays: edit.when === 'weekly' ? edit.weekdays : task.weekdays, muhurtaKey };
  const doneDays = task.completedDates?.length ? task.completedDates : was === 'specific_date' && task.completed && task.dueDate ? [task.dueDate] : [];
  return {
    ...next,
    frequency,
    weekdays,
    muhurtaKey,
    dueDate: undefined,
    completedDates: doneDays,
    completed: doneDays.includes(today),
    completedAt: doneDays.includes(today) ? today : undefined,
    // The new repeat counts from today, so the days before are not shown as missed
    createdAt: today,
    snoozeUntil: undefined,
    leftBehind: undefined,
  };
}

// ---- A good time of the Panchang or the Calendar
export interface PlannedStart {
  /** 0..1439 of `goodTime.date`. */
  minutes: number;
  goodTime: PickedGoodTime;
}

/** The first minute of a good time with a quarter of an hour outside Rahu Kaal and Yamagandam, else its longest free part. */
function firstFree(w: DayWindows, from: number, to: number): number {
  const bad = [w.rahu, w.yamaganda].map((x) => [timeStrToMinutes(x.start), timeStrToMinutes(x.end)]).filter(([a, b]) => a >= 0 && b > a);
  for (const at of [from, ...bad.map(([, b]) => b)].filter((m) => m >= from && m < to).sort((a, b) => a - b)) {
    if (bad.some(([a, b]) => at >= a && at < b)) continue;
    if (Math.min(to, ...bad.filter(([a]) => a > at).map(([a]) => a)) - at >= 15) return at;
  }
  return goodPart(w, from, to)?.from ?? from;
}

/**
 * The day and minute a task for this good time starts: outside Rahu Kaal and Yamagandam, and still ahead when the
 * good time is running now. `windowsOf` gives the windows of a day.
 */
export function startInGoodTime(s: PlannerTaskStart, now: Date, windowsOf: (d: Date) => DayWindows): PlannedStart {
  const shift = Math.floor(s.from / 1440);
  const day = addDays(dateOfKey(s.date), shift);
  const from = s.from - shift * 1440;
  const to = Math.max(from, s.to - shift * 1440);
  let first = from;
  if (dayKey(day) === dayKey(now)) {
    const soon = Math.ceil((now.getHours() * 60 + now.getMinutes() + 3) / 5) * 5;
    if (soon > from && soon < to) first = soon;
  }
  const w = windowsOf(day);
  const minutes = firstFree(w, first, to);
  // The two pages may round the start of the same muhurta to minutes next to each other
  const rounded = [w.brahma, w.abhijit, w.vijaya, w.godhuli].some((x) => timeStrToMinutes(x.start) === minutes + 1);
  return { minutes: Math.min(1439, rounded ? minutes + 1 : minutes), goodTime: { date: dayKey(day), from, to } };
}
