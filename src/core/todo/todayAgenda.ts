// ============================================================================
//  TODAY AGENDA — data helpers for the phone-first "Aaj ke kaam" card (#todo)
//  • buildTodayAgenda: tasks scheduled for a date, open first (by clock time,
//    untimed last), finished ones at the bottom
//  • buildQuickTask: a one-line task for one day (optionally with a time + alarm)
//  • nextOpenTimedTask: the next unfinished task that still has its time ahead
//  Pure functions, no React, so they are unit-tested in src/tests/todoToday.test.ts
// ============================================================================
import type { VedicTask } from '../../types/todo';
import {
  dayKey,
  isTaskCompletedOnDate,
  isTaskScheduledForDate,
  timeStrToMinutes,
} from './todoPlanner';
import { DEFAULT_RINGTONE_ID } from './vedicAlarmAudio';

const minutesOf = (t?: string): number => {
  if (!t) return -1;
  return timeStrToMinutes(t);
};

/** Tasks scheduled on `date`: open ones by clock time (untimed after timed), then finished ones. */
export function buildTodayAgenda(tasks: VedicTask[], date: Date): VedicTask[] {
  const scheduled = tasks.filter(task => isTaskScheduledForDate(task, date));
  return scheduled
    .map((task, idx) => ({ task, idx, done: isTaskCompletedOnDate(task, date), min: minutesOf(task.dueTime) }))
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const am = a.min < 0 ? Number.MAX_SAFE_INTEGER : a.min;
      const bm = b.min < 0 ? Number.MAX_SAFE_INTEGER : b.min;
      if (am !== bm) return am - bm;
      return a.idx - b.idx;
    })
    .map(row => row.task);
}

export interface TodayProgress {
  done: number;
  total: number;
  /** 0..100 */
  pct: number;
}

export function computeTodayProgress(agenda: VedicTask[], date: Date): TodayProgress {
  const total = agenda.length;
  const done = agenda.filter(task => isTaskCompletedOnDate(task, date)).length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Next unfinished task on `now`'s day whose time is still ahead (null if none). */
export function nextOpenTimedTask(agenda: VedicTask[], now: Date): VedicTask | null {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (const task of agenda) {
    if (isTaskCompletedOnDate(task, now)) continue;
    const m = minutesOf(task.dueTime);
    if (m >= 0 && m >= nowMin) return task;
  }
  return null;
}

export interface QuickTaskInput {
  title: string;
  /** Day the task belongs to. */
  date: Date;
  /** "hh:mm AM" style time, or undefined for an untimed task. */
  dueTime?: string;
  /** Used for a unique id; defaults to Date.now(). */
  nowMs?: number;
}

/**
 * One-line task for a single day. The alarm is on only when a time is given.
 * Returns null for an empty title, so the caller can simply ignore the tap.
 */
export function buildQuickTask(input: QuickTaskInput): VedicTask | null {
  const title = input.title.replace(/\s+/g, ' ').trim();
  if (!title) return null;
  const key = dayKey(input.date);
  const ms = input.nowMs ?? Date.now();
  const dueTime = input.dueTime?.trim() || undefined;
  return {
    id: `quick-${ms}`,
    title,
    completed: false,
    completedDates: [],
    priority: 'medium',
    category: 'work',
    energyAlignment: 'Sattva',
    frequency: 'specific_date',
    dueDate: key,
    dueTime,
    muhurtaKey: 'any',
    alarmEnabled: !!dueTime,
    ringtoneId: DEFAULT_RINGTONE_ID,
    tags: [],
    createdAt: key,
  };
}
