// The four things of 26 Dec 2026: tasks left over from the last days, changing the day / repeat / kind of a task,
// "Keep a task at this time" from the Panchang and the Calendar, and opening Mala or Meditation from a task.
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import type { VedicTask } from '../types/todo';
import { applyTaskEdit, missedTasks, moveToToday, startInGoodTime, weekdaysOf, whenOf, type TaskEdit } from '../core/todo/taskPlan';
import { practicePageOf } from '../core/todo/practicePage';
import { loadTasks, saveTasks } from '../core/todo/taskStore';
import { dayRecord } from '../core/todo/plannerView';
import { evaluateTaskTime, evaluateTaskTimeSafety, formatMinutesTo12hTime, getLiveAstroChronometry, getTodayWindows, isTaskCompletedOnDate, isTaskScheduledForDate, SADHANA_PRESETS } from '../core/todo/todoPlanner';
import { requestPlannerTask, takePlannerTask } from '../core/ui/plannerTarget';
import { PlannerMissedLine } from '../components/todo/PlannerExtras';
import { canPlanAt, PanjikaShubhAshubhCard, type TimingItem } from '../components/panjika/PanjikaTodayCards';
import { calculateMonthMuhurtas } from '../core/panjika/odia_calendar_engine';

const now = new Date(2026, 11, 26, 10, 0);
const day = (d: number) => new Date(2026, 11, d);
const task = (o: Partial<VedicTask> = {}): VedicTask => ({
  id: 't', title: 'Pay the bill', completed: false, completedDates: [], priority: 'medium', energyAlignment: 'Sattva', tags: [],
  category: 'work', frequency: 'specific_date', dueDate: '2026-12-25', dueTime: '05:00 PM', muhurtaKey: 'any', alarmEnabled: true, createdAt: '2026-12-20', ...o,
});
const edit = (o: Partial<TaskEdit> = {}): TaskEdit => ({ title: 'Pay the bill', category: 'work', when: 'today', date: '2026-12-25', weekdays: [1], muhurta: 'brahma', time: '05:00 PM', ...o });

describe('tasks left over', () => {
  it('only one-day tasks of the last seven days that were never ticked, latest first', () => {
    const list = [
      task({ id: 'old', dueDate: '2026-12-21' }), task({ id: 'yes' }), task({ id: 'done', completed: true }), task({ id: 'today', dueDate: '2026-12-26' }),
      task({ id: 'ages', dueDate: '2026-12-10' }), task({ id: 'left', leftBehind: true }), task({ id: 'daily', frequency: 'daily', dueDate: undefined }),
    ];
    expect(missedTasks(list, now).map((t) => t.id)).toEqual(['yes', 'old']);
  });
  it('moves to today; a time that is gone goes, one still ahead stays with its alarm', () => {
    expect(moveToToday(task(), now)).toMatchObject({ dueDate: '2026-12-26', dueTime: '05:00 PM', alarmEnabled: true });
    expect(moveToToday(task({ dueTime: '08:00 AM' }), now)).toMatchObject({ dueDate: '2026-12-26', dueTime: undefined, alarmEnabled: false });
  });
  it('"Leave them" is remembered after the app is closed', () => {
    const kept = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
    saveTasks([task({ leftBehind: true })]);
    expect(missedTasks(loadTasks(), now)).toEqual([]);
  });
  it('is one line in three languages', () => {
    const line = (lang: string, tasks: VedicTask[]) => {
      (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => (k === 'divyajyoti_lang' ? lang : null), setItem() {}, removeItem() {} };
      return renderToStaticMarkup(
        <I18nProvider><PlannerMissedLine now={now} tasks={tasks} getTitle={(t) => t.title} dayLabel={String} onToday={() => {}} onDone={() => {}} onLeave={() => {}} /></I18nProvider>
      );
    };
    expect(line('en', [])).toBe('');
    expect(line('en', [task()])).toContain('1 task left from yesterday');
    expect(line('en', [task(), task({ id: 'b', dueDate: '2026-12-22' })])).toContain('2 tasks left from earlier');
    expect(line('hi', [task()])).toContain('कल का');
    expect(line('or', [task()])).toContain('କାଲିର');
  });
});
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

describe('changing a task', () => {
  it('reads the present day or repeat', () => {
    expect(whenOf(task({ dueDate: '2026-12-26' }), now)).toBe('today');
    expect(whenOf(task({ dueDate: '2026-12-27' }), now)).toBe('tomorrow');
    expect(whenOf(task(), now)).toBe('date');
    expect(whenOf(task({ frequency: 'muhurta_sync', muhurtaKey: 'vijaya' }), now)).toBe('muhurta');
    expect(weekdaysOf(task({ frequency: 'weekly', dueDate: undefined }))).toEqual([0]); // made on Sunday, 20 December
  });
  it('another date opens a finished task again; the same date leaves the tick', () => {
    const done = task({ dueDate: '2026-12-26', completed: true, completedAt: '2026-12-26', completedDates: ['2026-12-26'] });
    expect(applyTaskEdit(done, edit({ category: 'finance' }), done.title, now)).toMatchObject({ completed: true, category: 'finance', dueDate: '2026-12-26' });
    const moved = applyTaskEdit(done, edit({ when: 'date', date: '2026-12-30' }), done.title, now);
    expect(moved).toMatchObject({ completed: false, dueDate: '2026-12-30' });
    expect(isTaskScheduledForDate(moved, day(30))).toBe(true);
    expect(isTaskScheduledForDate(moved, day(26))).toBe(false);
  });
  it('one day to every day: a finished day stays done, no day before shows as missed', () => {
    const t = task({ completed: true, completedAt: '2026-12-25', completedDates: ['2026-12-25'] });
    const daily = applyTaskEdit(t, edit({ when: 'daily' }), t.title, now);
    expect(isTaskCompletedOnDate(daily, day(25))).toBe(true);
    expect(isTaskCompletedOnDate(daily, now)).toBe(false);
    expect(dayRecord([daily], day(24))).toMatchObject({ scheduled: 0 });
    expect(dayRecord([daily], day(25))).toMatchObject({ scheduled: 1, done: 1 });
  });
  it('every day to one day: done today only when it was, the ticked days are kept', () => {
    const t = task({ frequency: 'daily', dueDate: undefined, completedDates: ['2026-12-24', '2026-12-26'], completed: true });
    expect(applyTaskEdit(t, edit({ when: 'today' }), t.title, now)).toMatchObject({ completed: true, dueDate: '2026-12-26', completedDates: ['2026-12-24', '2026-12-26'] });
    expect(applyTaskEdit(t, edit({ when: 'tomorrow' }), t.title, now)).toMatchObject({ completed: false, dueDate: '2026-12-27' });
  });
  it('weekdays and muhurta; a preset keeps its name in three languages until it is changed', () => {
    const p = task({ title: 'A', titleI18n: { or: 'a', hi: 'b', en: 'A' }, frequency: 'daily', dueDate: undefined });
    const weekly = applyTaskEdit(p, edit({ title: 'A', when: 'weekly', weekdays: [1, 4] }), 'A', now);
    expect(weekly).toMatchObject({ frequency: 'weekly', weekdays: [1, 4], titleI18n: p.titleI18n });
    expect(applyTaskEdit(p, edit({ title: 'A', when: 'muhurta', muhurta: 'vijaya' }), 'A', now)).toMatchObject({ frequency: 'muhurta_sync', muhurtaKey: 'vijaya' });
    expect(applyTaskEdit(p, edit({ title: 'New' }), 'A', now)).toMatchObject({ title: 'New', titleI18n: undefined });
    expect(applyTaskEdit(p, edit({ title: '  ' }), 'A', now).title).toBe('A');
  });
});

describe('keep a task at this time', () => {
  const windowsOf = (d: Date) => getTodayWindows(d, 'en');
  it('starts outside Rahu Kaal and Yamagandam, on the right day', () => {
    for (let d = 1; d <= 28; d++) {
      const w = windowsOf(day(d));
      const s = startInGoodTime({ date: `2026-12-${String(d).padStart(2, '0')}`, from: 420, to: 1020 }, new Date(2026, 10, 1), windowsOf);
      expect(evaluateTaskTimeSafety(formatMinutesTo12hTime(s.minutes), w)?.level).not.toBe('caution');
    }
    expect(startInGoodTime({ date: '2026-12-31', from: 1500, to: 1600 }, now, windowsOf)).toEqual({ minutes: 60, goodTime: { date: '2027-01-01', from: 60, to: 160 } });
  });
  it('a good time that is running now starts a little after now, never before', () => {
    const late = new Date(2026, 11, 26, 18, 32);
    expect(startInGoodTime({ date: '2026-12-26', from: 1080, to: 1200 }, late, windowsOf).minutes).toBe(1115);
  });
  it('a long good time starts with its first free part, not its longest', () => {
    for (let d = 1; d <= 28; d++) expect(startInGoodTime({ date: `2026-12-${String(d).padStart(2, '0')}`, from: 330, to: 1700 }, new Date(2026, 10, 1), windowsOf).minutes).toBe(330);
  });
  it('a ceremony time is not called bad for its Choghadiya, but Rahu Kaal still counts', () => {
    const d = day(30);
    const w = windowsOf(d);
    const c = getLiveAstroChronometry(new Date(2026, 11, 30, 10), w);
    const goodTime = { date: '2026-12-30', from: 0, to: 1440 };
    const seen = new Set<string>();
    for (let m = 0; m < 1440; m += 5) {
      const dueTime = formatMinutesTo12hTime(m);
      const plain = evaluateTaskTimeSafety(dueTime, w, c)!;
      const own = evaluateTaskTime({ dueTime, goodTime }, d, w, c)!;
      seen.add(plain.reasonKey);
      expect(own.level).toBe(plain.reasonKey === 'rahu' || plain.reasonKey === 'yamaganda' ? 'caution' : 'auspicious');
      expect(evaluateTaskTime({ dueTime, goodTime }, day(29), w, c)).toEqual(plain); // moved to another day
    }
    expect(seen.has('choghadiya_ashubh') && seen.has('rahu')).toBe(true);
  });
  it('the request is read once', () => {
    requestPlannerTask({ date: '2026-12-26', from: 1, to: 2 });
    expect(takePlannerTask()?.from).toBe(1);
    expect(takePlannerTask()).toBeNull();
  });
  it('Panchang: only on good times that are not over and not wholly inside a bad one', () => {
    const it0 = (key: string, tone: TimingItem['tone'], startMin: number, endMin: number): TimingItem => ({ key, label: key, tone, window: '', startMin, endMin });
    const items = [it0('abhijit', 'good', 700, 745), it0('vijaya', 'good', 850, 890), it0('brahma', 'good', 280, 330), it0('rahu', 'bad', 840, 900)];
    expect(items.map((i) => canPlanAt(i, items))).toEqual([true, false, true, false]);
    const html = (planDate?: string) => renderToStaticMarkup(<PanjikaShubhAshubhCard language="en" formatNumber={String} items={items} isViewingToday nowIstMinutes={600} planDate={planDate} />);
    expect(html('2026-12-26').match(/panjika-keep-task-\w+/g)).toEqual(['panjika-keep-task-abhijit']);
    expect(html()).not.toContain('panjika-keep-task');
  });
  it('Calendar: every ceremony day carries the start of its time', () => {
    const list = calculateMonthMuhurtas(2026, 1, 20.2961, 85.8245);
    expect(list.length).toBeGreaterThan(0);
    for (const m of list) {
      expect(m.startMinutes).toBeLessThan(m.endMinutes!);
      const [h, min] = [Math.floor((m.startMinutes! % 1440) / 60) % 12 || 12, m.startMinutes! % 60];
      expect(m.timeWindowEn!).toMatch(new RegExp(`^0?${h}:0?${min} `));
    }
  });
});

describe('start japa or meditation from a task', () => {
  const page = (title: string, category: VedicTask['category'] = 'work') => practicePageOf({ title, category });
  it('knows the words, and what is something else', () => {
    for (const t of ['Subah ka jap', 'जप करना', 'गायत्री जाप', 'ଗାୟତ୍ରୀ ଜପ', '108 Japa']) expect(page(t), t).toBe('mala');
    for (const t of ['Dhyan karna', 'शाम का ध्यान', 'ଧ୍ୟାନ', 'Pranayama', 'Morning meditation', 'प्राणायाम']) expect(page(t), t).toBe('meditation');
    for (const t of ['Japan ka visa', 'जापान की टिकट', 'फूल माला लाना', 'माँ का ध्यान रखना', 'ध्यान देना', 'Dhyan rakhna', 'ଧ୍ୟାନ ଦେବା', 'Bank']) expect(page(t), t).toBeNull();
    expect(page('हनुमान मंत्र', 'sadhana')).toBe('mala');
  });
  it('the ready routines', () => {
    const of = (id: string) => { const p = SADHANA_PRESETS.find((x) => x.id === id)!; return practicePageOf({ title: p.title.en, titleI18n: p.title, category: p.category }); };
    expect(of('p-brahma')).toBe('meditation');
    expect(of('p-surya')).toBe('mala');
    expect(of('p-health-walk')).toBeNull();
    expect(of('p-sandhya-deepa')).toBeNull();
  });
});
