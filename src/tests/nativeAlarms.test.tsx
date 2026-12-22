import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { VedicTask } from '../types/todo';
import {
  applyNativeAlarmActions,
  buildNativeAlarmPlan,
  readNativeAlarmStatus,
  sendNativeAlarms,
  takeNativeAlarmActions,
} from '../core/todo/nativeAlarms';
import { isTaskCompletedOnDate } from '../core/todo/todoPlanner';
import { I18nProvider } from '../localization/i18n';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';

// Planner alarms that ring with the app closed (owner, 14 Dec 2026: "Alarm shuru karo").

const task = (over: Partial<VedicTask>): VedicTask => ({
  id: 't1',
  title: 'Puja',
  completed: false,
  completedDates: [],
  priority: 'medium',
  energyAlignment: 'Sattva',
  tags: [],
  createdAt: '2026-12-01',
  frequency: 'daily',
  alarmEnabled: true,
  dueTime: '06:30 AM',
  ...over,
});

const opts = { title: (t: VedicTask) => t.title, body: () => 'b' };
const now = new Date(2026, 11, 14, 10, 0); // Mon 14 Dec 2026, 10:00

type Bridge = {
  setAlarms: (p: string) => boolean;
  getStatus: () => string;
  takePendingActions: () => string;
  requestNotifications: () => void;
  openExactAlarmSettings: () => void;
  openFullScreenSettings: () => void;
};

function installWindow(bridge?: Partial<Bridge>) {
  const store = new Map<string, string>();
  const ls: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: k => (store.has(k) ? store.get(k)! : null),
    key: i => Array.from(store.keys())[i] ?? null,
    removeItem: k => void store.delete(k),
    setItem: (k, v) => void store.set(k, String(v)),
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = ls;
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: ls,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout,
    ...(bridge ? { AndroidAlarmBridge: bridge } : {}),
  };
}

describe('native alarm plan', () => {
  it('a daily task rings every coming day at its time, not today when the time has passed', () => {
    const plan = buildNativeAlarmPlan([task({})], now, { ...opts, days: 3 });
    expect(plan.map(a => a.id)).toEqual(['t1@2026-12-15T06:30', 't1@2026-12-16T06:30', 't1@2026-12-17T06:30']);
    expect(plan[0].at).toBe(new Date(2026, 11, 15, 6, 30).getTime());
    expect(plan[0].date).toBe('2026-12-15');
  });

  it('later today is included; alarm off, no time or a done day are left out', () => {
    const plan = buildNativeAlarmPlan(
      [
        task({ id: 'eve', dueTime: '06:00 PM', completedDates: ['2026-12-15'] }),
        task({ id: 'off', alarmEnabled: false }),
        task({ id: 'notime', dueTime: undefined }),
      ],
      now,
      { ...opts, days: 2 }
    );
    expect(plan.map(a => a.id)).toEqual(['eve@2026-12-14T18:00', 'eve@2026-12-16T18:00']);
  });

  it('weekly tasks ring only on their weekdays and a dated task only on its date', () => {
    const plan = buildNativeAlarmPlan(
      [
        task({ id: 'w', frequency: 'weekly', weekdays: [3] }), // Wednesday
        task({ id: 'd', frequency: 'specific_date', dueDate: '2026-12-20', dueTime: '09:00 AM' }),
      ],
      now,
      { ...opts, days: 10 }
    );
    expect(plan.map(a => a.id)).toEqual(['w@2026-12-16T06:30', 'd@2026-12-20T09:00', 'w@2026-12-23T06:30']);
  });

  it('a snooze rings at its end and keeps the task quiet until then', () => {
    const until = new Date(2026, 11, 15, 7, 0).getTime();
    const plan = buildNativeAlarmPlan([task({ snoozeUntil: until })], now, { ...opts, days: 2 });
    expect(plan.map(a => a.id)).toEqual([`t1@snooze@${until}`, 't1@2026-12-16T06:30']);
  });

  it('keeps at most `max` alarms, earliest first', () => {
    const many = Array.from({ length: 20 }, (_, i) => task({ id: `t${i}` }));
    const plan = buildNativeAlarmPlan(many, now, { ...opts, days: 30, max: 50 });
    expect(plan).toHaveLength(50);
    for (let i = 1; i < plan.length; i++) expect(plan[i].at).toBeGreaterThanOrEqual(plan[i - 1].at);
  });
});

describe('phone presses while the app was closed', () => {
  it('done marks that day done once, snooze sets the later end, unknown tasks are ignored', () => {
    const until = now.getTime() + 300000;
    const out = applyNativeAlarmActions(
      [task({}), task({ id: 't2' })],
      [
        { type: 'done', taskId: 't1', date: '2026-12-14' },
        { type: 'done', taskId: 't1', date: '2026-12-14' },
        { type: 'snooze', taskId: 't2', until },
        { type: 'done', taskId: 'gone', date: '2026-12-14' },
      ],
      now
    );
    expect(isTaskCompletedOnDate(out[0], new Date(2026, 11, 14, 12))).toBe(true);
    expect(out[0].completedDates).toEqual(['2026-12-14']);
    expect(out[1].snoozeUntil).toBe(until);
  });
});

describe('bridge', () => {
  afterEach(() => installWindow());

  it('does nothing in a browser', () => {
    installWindow();
    expect(sendNativeAlarms([], { done: '', snooze: '', stop: '', channel: '', channelDesc: '', alarmTitle: '' })).toBe(false);
    expect(readNativeAlarmStatus()).toBeNull();
    expect(takeNativeAlarmActions()).toEqual([]);
  });

  it('sends labels and alarms as one JSON payload and reads status and actions back', () => {
    let sent = '';
    installWindow({
      setAlarms: p => {
        sent = p;
        return true;
      },
      getStatus: () => '{"notifications":false,"exact":true,"fullScreen":true,"scheduled":3}',
      takePendingActions: () =>
        '[{"type":"done","taskId":"t1","date":"2026-12-14"},{"type":"snooze","taskId":"x","until":"bad"},{"type":"hack"}]',
    });
    const plan = buildNativeAlarmPlan([task({})], now, { ...opts, days: 1 });
    expect(sendNativeAlarms(plan, { done: 'D', snooze: 'S', stop: 'X', channel: 'C', channelDesc: 'CD', alarmTitle: 'A' })).toBe(true);
    const payload = JSON.parse(sent);
    expect(payload.labels.done).toBe('D');
    expect(payload.alarms[0].id).toBe('t1@2026-12-15T06:30');
    expect(readNativeAlarmStatus()).toMatchObject({ notifications: false, exact: true, fullScreen: true, scheduled: 3 });
    expect(takeNativeAlarmActions()).toEqual([{ type: 'done', taskId: 't1', date: '2026-12-14' }]);
  });
});

describe('Planner permission card', () => {
  beforeEach(() => {
    installWindow({
      setAlarms: () => true,
      getStatus: () => '{"notifications":false,"exact":false,"fullScreen":false,"scheduled":0}',
      takePendingActions: () => '[]',
    });
    localStorage.setItem('divyajyoti_lang', 'hi');
  });

  const render = () =>
    renderToStaticMarkup(
      <I18nProvider>
        <SmartVedicTodo />
      </I18nProvider>
    );

  it('shows only when there is a task with an alarm', () => {
    expect(render()).not.toContain('data-testid="todo-alarm-permission"');
    localStorage.setItem('divyajyoti_vedic_tasks', JSON.stringify([task({})]));
    const html = render();
    expect(html).toContain('data-testid="todo-alarm-permission"');
    expect(html).toContain('ऐप बंद होने पर अलार्म नहीं बजेगा');
    for (const id of ['notifications', 'exact', 'fullScreen']) expect(html).toContain(`todo-alarm-fix-${id}`);
  });

  it('never shows in a browser', () => {
    installWindow();
    localStorage.setItem('divyajyoti_vedic_tasks', JSON.stringify([task({})]));
    expect(render()).not.toContain('todo-alarm-permission');
  });
});

describe('Android app files', () => {
  const root = 'android/app/src/main';
  const java = (f: string) => readFileSync(`${root}/java/in/divyajyoti/panchang/${f}`, 'utf8');

  it('the manifest has the alarm permissions, receivers and the lock-screen alarm screen', () => {
    const m = readFileSync(`${root}/AndroidManifest.xml`, 'utf8');
    for (const p of ['POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'USE_FULL_SCREEN_INTENT', 'RECEIVE_BOOT_COMPLETED']) {
      expect(m).toContain(`android.permission.${p}`);
    }
    expect(m).toContain('android:name=".AlarmReceiver"');
    expect(m).toContain('android:name=".AlarmBootReceiver"');
    expect(m).toContain('android.intent.action.BOOT_COMPLETED');
    expect(m).toContain('android:name=".AlarmActivity"');
    expect(m).toContain('android:launchMode="singleTask"');
  });

  it('the native sources are the ones kept in native/android and MainActivity has the bridge', () => {
    for (const f of ['AlarmStore', 'AlarmScheduler', 'AlarmReceiver', 'AlarmNotifier', 'AlarmTone', 'AlarmActivity', 'AlarmBootReceiver']) {
      expect(java(`${f}.java`)).toBe(readFileSync(`native/android/java/${f}.java`, 'utf8'));
    }
    const main = java('MainActivity.java');
    expect(main).toContain('addJavascriptInterface(new AndroidAlarmBridge(), "AndroidAlarmBridge")');
    for (const m of ['setAlarms', 'getStatus', 'takePendingActions', 'requestNotifications', 'openExactAlarmSettings', 'openFullScreenSettings']) {
      expect(main).toContain(`public ${m === 'setAlarms' ? 'boolean' : m === 'getStatus' || m === 'takePendingActions' ? 'String' : 'void'} ${m}(`);
    }
    expect(main).toContain('setMediaPlaybackRequiresUserGesture(false)');
    expect(main).toContain('public boolean startTone()');
    expect(java('AlarmScheduler.java')).toContain('setAlarmClock');
    expect(java('AlarmNotifier.java')).toContain('FLAG_INSISTENT');
    expect(existsSync(`${root}/res/drawable/ic_stat_alarm.xml`)).toBe(true);
    expect(existsSync('android/settings.gradle')).toBe(true);
    expect(existsSync('android/gradlew.bat')).toBe(true);
  });
});
