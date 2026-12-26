// Planner audit (26 Dec 2026): alarms of one minute, putting off, days of the alarm, muhurta times that move,
// and no "good time" inside Rahu Kaal or Yamagandam on any weekday.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { VedicTask } from '../types/todo';
import {
  SADHANA_PRESETS,
  alarmDay,
  dayKey,
  evaluateTaskTimeSafety,
  getTodayWindows,
  isSnoozeOver,
  muhurtaStart,
  nextAuspicious,
  nowStatus,
  resolvePresetDueTime,
  timeStrToMinutes,
} from '../core/todo/todoPlanner';
import { buildNativeAlarmPlan } from '../core/todo/nativeAlarms';
import { renewAlarmPlan, sendAlarmPlan } from '../core/todo/alarmSync';
import { TASKS_KEY, loadTasks } from '../core/todo/taskStore';
import { dayArcMarks, isStepDone, taskTimeOn } from '../core/todo/plannerView';
import { onIndianClock } from '../core/geo/indianClock';

const task = (o: Partial<VedicTask>): VedicTask => ({
  id: 't', title: 'x', completed: false, completedDates: [], priority: 'medium', energyAlignment: 'Sattva', tags: [],
  createdAt: '2026-01-01', frequency: 'daily', alarmEnabled: true, dueTime: '10:00 AM', ...o,
});
const week = (from: Date) => Array.from({ length: 7 }, (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 9));
const WEEKS = [...week(new Date(2026, 11, 20)), ...week(new Date(2026, 5, 14))];
const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  vi.stubGlobal('window', globalThis);
});

describe('good times on every weekday', () => {
  it('a muhurta that is offered never begins inside Rahu Kaal or Yamagandam', () => {
    for (const d of WEEKS) {
      const w = getTodayWindows(d);
      const names = dayArcMarks(w).filter((m) => m.key !== 'sunrise');
      for (const m of names) expect(evaluateTaskTimeSafety(m.time, w)?.level, `${dayKey(d)} ${m.key}`).toBe('auspicious');
      for (let h = 0; h < 24; h++) {
        const next = nextAuspicious(w, new Date(d.getFullYear(), d.getMonth(), d.getDate(), h));
        if (next) expect(evaluateTaskTimeSafety(next.start, w)?.level).toBe('auspicious');
      }
    }
  });

  it('Friday: Abhijit counts from the end of Rahu Kaal; Thursday and Saturday: no Vijaya', () => {
    const fri = getTodayWindows(new Date(2026, 11, 25, 9));
    expect(timeStrToMinutes(fri.abhijit.start)).toBeLessThan(timeStrToMinutes(fri.rahu.end));
    expect(muhurtaStart(fri, 'abhijit')).toBe(fri.rahu.end);
    expect(muhurtaStart(getTodayWindows(new Date(2026, 11, 24, 9)), 'vijaya')).toBeNull();
    expect(muhurtaStart(getTodayWindows(new Date(2026, 11, 26, 9)), 'vijaya')).toBeNull();
    expect(muhurtaStart(getTodayWindows(new Date(2026, 11, 23, 9)), 'abhijit')).toBeNull();
  });

  it('"Right now" never says good while Rahu Kaal or Yamagandam runs, and a good time ends where one begins', () => {
    for (const d of WEEKS) {
      const w = getTodayWindows(d);
      for (let m = 0; m < 1440; m += 3) {
        const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m);
        const s = nowStatus(w, at);
        const bad = [w.rahu, w.yamaganda].some((p) => m >= timeStrToMinutes(p.start) && m < timeStrToMinutes(p.end));
        expect(s.kind === 'inauspicious').toBe(bad);
        if (s.kind !== 'auspicious') continue;
        const last = nowStatus(w, new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m + s.endsInMin - 1));
        expect(last.kind).toBe('auspicious');
      }
    }
  });

  it('a ready routine for Abhijit takes the free part of Abhijit', () => {
    const p = SADHANA_PRESETS.find((x) => x.id === 'p-abhijit-satkarma')!;
    for (const d of WEEKS.filter((x) => x.getDay() !== 3)) {
      const w = getTodayWindows(d);
      expect(evaluateTaskTimeSafety(resolvePresetDueTime(p, w), w)?.reasonKey).toBe('abhijit');
    }
  });
});

describe('alarms', () => {
  const at = (h: number, m: number, day = 26) => new Date(2026, 11, day, h, m);

  it('put off by five minutes rings again, once, and not when the task was ticked', () => {
    const t = task({ snoozeUntil: at(10, 5).getTime() });
    expect(isSnoozeOver(t, at(10, 4))).toBe(false);
    expect(isSnoozeOver(t, at(10, 5))).toBe(true);
    expect(isSnoozeOver(t, at(10, 30))).toBe(false);
    expect(isSnoozeOver({ ...t, completedDates: ['2026-12-26'] }, at(10, 5))).toBe(false);
  });

  it('an alarm of 11:58 PM answered after midnight belongs to the evening before', () => {
    const t = task({ dueTime: '11:58 PM' });
    expect(dayKey(alarmDay(t, at(23, 58)))).toBe('2026-12-26');
    expect(dayKey(alarmDay(t, at(0, 3, 27)))).toBe('2026-12-26');
    expect(dayKey(alarmDay(task({ dueTime: '12:05 AM' }), at(0, 10, 27)))).toBe('2026-12-27');
    const words = { title: () => '', body: () => '' };
    const plan = buildNativeAlarmPlan([{ ...t, snoozeUntil: at(0, 3, 27).getTime() }], at(23, 59), { ...words, days: 0 });
    expect(plan.map((p) => p.date)).toEqual(['2026-12-26']);
    const ticked = { ...t, completedDates: ['2026-12-26'], snoozeUntil: at(0, 3, 27).getTime() };
    expect(buildNativeAlarmPlan([ticked], at(23, 59), { ...words, days: 0 })).toEqual([]);
  });

  it('the month ahead: a muhurta task rings at the muhurta of each day, a weekly one on its days over the month end', () => {
    const sent: string[] = [];
    vi.stubGlobal('AndroidAlarmBridge', { setAlarms: (p: string) => sent.push(p) > 0 });
    const brahma = task({ id: 'b', frequency: 'muhurta_sync', muhurtaKey: 'brahma' });
    const weekly = task({ id: 'w', frequency: 'weekly', weekdays: [0] });
    expect(sendAlarmPlan([brahma, weekly], 'hi', (s) => s, at(9, 0))).toBe(true);
    const { alarms } = JSON.parse(sent[0]) as { alarms: Array<{ taskId: string; date: string; at: number; body: string }> };
    const mine = alarms.filter((a) => a.taskId === 'b');
    expect(mine.length).toBe(30);
    for (const a of [mine[0], mine[14], mine[29]]) {
      const w = getTodayWindows(new Date(`${a.date}T09:00:00`));
      const d = new Date(a.at);
      expect(d.getHours() * 60 + d.getMinutes()).toBe(timeStrToMinutes(w.brahma.start));
      expect(a.body).toContain(w.brahma.start);
    }
    expect(new Set(mine.map((a) => a.body)).size).toBeGreaterThan(3);
    expect(alarms.filter((a) => a.taskId === 'w').map((a) => a.date)).toEqual(['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24']);
  });

  it('is renewed from the saved list while the Planner is closed, with "Done" pressed on the phone kept', () => {
    const sent: string[] = [];
    store.set(TASKS_KEY, JSON.stringify([task({ id: 'a' })]));
    vi.stubGlobal('AndroidAlarmBridge', {
      setAlarms: (p: string) => sent.push(p) > 0,
      takePendingActions: () => JSON.stringify([{ type: 'done', taskId: 'a', date: '2026-12-26' }]),
    });
    expect(renewAlarmPlan('en', (s) => s, at(9, 0))).toBe(true);
    expect(loadTasks()[0].completedDates).toEqual(['2026-12-26']);
    expect(JSON.parse(sent[0]).alarms[0].date).toBe('2026-12-27');
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain("useAlarmPlanSync(activeTab === 'todo'");
  });
});

describe('small things', () => {
  it('steps of a daily task are open again the next day, those of a one-time task stay', () => {
    const step = { id: 's', text: 'x', done: true, doneOn: '2026-12-26' };
    expect(isStepDone(task({}), step, new Date(2026, 11, 26))).toBe(true);
    expect(isStepDone(task({}), step, new Date(2026, 11, 27))).toBe(false);
    expect(isStepDone(task({ frequency: 'specific_date', dueDate: '2026-12-26' }), { ...step, doneOn: undefined }, new Date(2026, 11, 28))).toBe(true);
  });

  it('a task keeps its own time unless it is bound to a muhurta', () => {
    const w = getTodayWindows(new Date(2026, 11, 26, 9));
    expect(taskTimeOn(task({ muhurtaKey: 'abhijit' }), w)).toBe('10:00 AM');
    expect(taskTimeOn(task({ muhurtaKey: 'abhijit', frequency: 'muhurta_sync' }), w)).toBe(w.abhijit.start);
  });

  it('reads the Indian clock on a phone abroad', () => {
    const d = onIndianClock(new Date('2026-12-25T20:00:00Z'));
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([26, 1, 30]);
  });
});
