/**
 * Planner alarms that ring when the app is closed (Android app only).
 *
 * The web Planner can only ring while its page is open. In the Android app the native side
 * (native/android/java: AlarmStore, AlarmScheduler, AlarmReceiver, AlarmNotifier, AlarmActivity)
 * keeps a list of coming alarms and sets them in Android's AlarmManager, so they ring with the
 * app closed and again after the phone restarts. This file builds that list from the tasks and
 * talks to `window.AndroidAlarmBridge` (added in setup_android.cjs). In a browser the bridge is
 * missing and every function here does nothing.
 *
 * Alarms are planned NATIVE_ALARM_DAYS ahead and the list is sent again whenever the tasks change
 * and whenever the app opens, on any page (alarmSync.ts), so recurring tasks keep moving forward.
 */
import type { VedicTask } from '../../types/todo';
import {
  alarmDay,
  dayKey,
  isTaskCompletedOnDate,
  isTaskScheduledForDate,
  timeStrToMinutes,
  toggleTaskCompletionOnDate,
} from './todoPlanner';

export const NATIVE_ALARM_DAYS = 30;
export const NATIVE_ALARM_MAX = 300;

export interface NativeAlarm {
  /** Stable id: `${taskId}@${YYYY-MM-DD}T${HH:MM}` or `${taskId}@snooze@${epochMs}` */
  id: string;
  taskId: string;
  /** Local date the alarm belongs to (YYYY-MM-DD) */
  date: string;
  /** Exact ring time, epoch ms */
  at: number;
  title: string;
  body: string;
}

export interface NativeAlarmLabels {
  done: string;
  snooze: string;
  stop: string;
  channel: string;
  channelDesc: string;
  alarmTitle: string;
}

export interface NativeAlarmStatus {
  notifications: boolean;
  exact: boolean;
  fullScreen: boolean;
  scheduled: number;
  /** Phone maker in small letters, to name the right setting. */
  maker?: string;
  /** Android itself says the user or the phone restricted this app in the background. */
  restricted?: boolean;
  /** The user's own test (AlarmReadySheet): when it was due and when it rang. */
  testAt?: number;
  testRangAt?: number;
  /** The last alarm that did not ring on time: no notification permission, or the phone was off / held the app. */
  missedAt?: number;
  missedWhy?: 'blocked' | 'late';
}

export type NativeAlarmAction =
  | { type: 'done'; taskId: string; date: string; time?: number }
  | { type: 'snooze'; taskId: string; until: number; time?: number };

interface AndroidAlarmBridge {
  isSupported?: () => boolean;
  setAlarms: (payload: string) => boolean;
  getStatus: () => string;
  takePendingActions: () => string;
  requestNotifications: () => void;
  openExactAlarmSettings: () => void;
  openFullScreenSettings: () => void;
  /** startTone rings the phone's alarm sound when the media volume may not be heard; true when it rings. */
  openBackgroundSettings?: () => void;
  testAlarm?: (title: string, seconds: number) => boolean;
  clearMissed?: () => void;
  startTone?: () => boolean;
  stopTone?: () => void;
}

export function getAndroidAlarmBridge(): AndroidAlarmBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { AndroidAlarmBridge?: AndroidAlarmBridge }).AndroidAlarmBridge;
  return b && typeof b.setAlarms === 'function' ? b : null;
}

export function hasNativeAlarms(): boolean {
  return getAndroidAlarmBridge() !== null;
}

/** True when the phone rings its own alarm sound, so the page's tune is not needed. */
export function startNativeAlarmTone(): boolean {
  try {
    return getAndroidAlarmBridge()?.startTone?.() === true;
  } catch {
    return false;
  }
}

export function stopNativeAlarmTone(): void {
  try {
    getAndroidAlarmBridge()?.stopTone?.();
  } catch {
    /* an older app without this call */
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Every alarm of these tasks from `now` up to `days` days ahead, earliest first, at most `max`.
 * Follows the same rules as the in-app alarm (isTaskAlarmDue): alarm on, a time set, scheduled
 * that day, not done that day, and quiet while snoozed (the snooze end rings instead).
 */
export function buildNativeAlarmPlan(
  tasks: VedicTask[],
  now: Date,
  opts: {
    days?: number;
    max?: number;
    title: (task: VedicTask) => string;
    body: (task: VedicTask, time: string) => string;
    /** The time of the task on that day; without it every day has `task.dueTime`. */
    timeOn?: (task: VedicTask, day: Date) => string | undefined;
  }
): NativeAlarm[] {
  const days = opts.days ?? NATIVE_ALARM_DAYS;
  const max = opts.max ?? NATIVE_ALARM_MAX;
  const nowMs = now.getTime();
  const out: NativeAlarm[] = [];

  for (const task of tasks) {
    if (!task.alarmEnabled || !task.dueTime) continue;
    if (timeStrToMinutes(task.dueTime) < 0) continue;
    const snoozeUntil = typeof task.snoozeUntil === 'number' ? task.snoozeUntil : 0;
    const title = opts.title(task);

    const snoozeDay = snoozeUntil > nowMs ? alarmDay(task, new Date(snoozeUntil)) : null;
    if (snoozeDay && !isTaskCompletedOnDate(task, snoozeDay)) {
      out.push({
        id: `${task.id}@snooze@${snoozeUntil}`,
        taskId: task.id,
        date: dayKey(snoozeDay),
        at: snoozeUntil,
        title,
        body: opts.body(task, task.dueTime),
      });
    }

    for (let i = 0; i <= days; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (!isTaskScheduledForDate(task, day) || isTaskCompletedOnDate(task, day)) continue;
      const time = opts.timeOn?.(task, day) ?? task.dueTime;
      const minutes = timeStrToMinutes(time);
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60, 0, 0);
      const atMs = at.getTime();
      if (atMs <= nowMs) continue;
      if (snoozeUntil > nowMs && atMs < snoozeUntil) continue;
      const key = dayKey(day);
      out.push({
        id: `${task.id}@${key}T${pad2(at.getHours())}:${pad2(at.getMinutes())}`,
        taskId: task.id,
        date: key,
        at: atMs,
        title,
        body: opts.body(task, time),
      });
    }
  }

  out.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  return out.slice(0, max);
}

/** Sends the plan to the phone. Returns false outside the Android app or when the call fails. */
export function sendNativeAlarms(alarms: NativeAlarm[], labels: NativeAlarmLabels): boolean {
  const bridge = getAndroidAlarmBridge();
  if (!bridge) return false;
  try {
    return bridge.setAlarms(JSON.stringify({ labels, alarms })) !== false;
  } catch {
    return false;
  }
}

export function readNativeAlarmStatus(): NativeAlarmStatus | null {
  const bridge = getAndroidAlarmBridge();
  if (!bridge) return null;
  try {
    const s = JSON.parse(bridge.getStatus() || '{}') as Partial<NativeAlarmStatus>;
    return {
      notifications: s.notifications !== false,
      exact: s.exact !== false,
      fullScreen: s.fullScreen !== false,
      scheduled: typeof s.scheduled === 'number' ? s.scheduled : 0,
      maker: typeof s.maker === 'string' ? s.maker : '',
      restricted: s.restricted === true,
      testAt: Number(s.testAt) || 0,
      testRangAt: Number(s.testRangAt) || 0,
      missedAt: Number(s.missedAt) || 0,
      missedWhy: s.missedWhy === 'blocked' ? 'blocked' : 'late',
    };
  } catch {
    return null;
  }
}

/** Done / snooze presses made on the phone while the app was closed (read once, then cleared). */
export function takeNativeAlarmActions(): NativeAlarmAction[] {
  const bridge = getAndroidAlarmBridge();
  if (!bridge) return [];
  try {
    const list = JSON.parse(bridge.takePendingActions() || '[]') as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter((a): a is NativeAlarmAction => {
      if (!a || typeof a !== 'object') return false;
      const x = a as Record<string, unknown>;
      if (typeof x.taskId !== 'string') return false;
      if (x.type === 'done') return typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
      if (x.type === 'snooze') return typeof x.until === 'number' && Number.isFinite(x.until);
      return false;
    });
  } catch {
    return [];
  }
}

/** Applies those presses to the task list (unknown tasks are ignored; done is never undone). */
export function applyNativeAlarmActions(
  tasks: VedicTask[],
  actions: NativeAlarmAction[],
  now: Date
): VedicTask[] {
  if (actions.length === 0) return tasks;
  let next = tasks;
  for (const action of actions) {
    next = next.map(task => {
      if (task.id !== action.taskId) return task;
      if (action.type === 'done') {
        const [y, m, d] = action.date.split('-').map(Number);
        const day = new Date(y, m - 1, d, 12, 0, 0);
        if (isTaskCompletedOnDate(task, day)) return task;
        return { ...toggleTaskCompletionOnDate(task, day, now), snoozeUntil: undefined };
      }
      const current = typeof task.snoozeUntil === 'number' ? task.snoozeUntil : 0;
      return action.until > current ? { ...task, snoozeUntil: action.until } : task;
    });
  }
  return next;
}
