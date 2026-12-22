import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { alarmIsAllowed, alarmTestState, backgroundHelp } from '../core/todo/alarmReady';
import type { NativeAlarmStatus } from '../core/todo/nativeAlarms';
import { AlarmReadyBody } from '../components/todo/AlarmReadySheet';
import { I18nProvider } from '../localization/i18n';

const base: NativeAlarmStatus = { notifications: true, exact: true, fullScreen: true, scheduled: 1 };
const T = 1_800_000_000_000;
const html = (s: Partial<NativeAlarmStatus>, now = T) =>
  renderToStaticMarkup(
    <I18nProvider>
      <AlarmReadyBody status={{ ...base, ...s }} onRefresh={() => {}} now={now} />
    </I18nProvider>
  );

describe('alarm ready steps', () => {
  it('asks for one permission at a time, notifications first, and offers no test before both are there', () => {
    const none = html({ notifications: false, exact: false });
    expect(none).toContain('alarm-allow-notifications');
    expect(none).not.toContain('alarm-allow-exact');
    expect(none).not.toContain('alarm-test-btn');
    expect(html({ exact: false })).toContain('alarm-allow-exact');
    expect(html({})).toContain('alarm-test-btn');
    expect(alarmIsAllowed({ ...base, notifications: false })).toBe(false);
  });

  it('judges the test by the time it really rang', () => {
    expect(alarmTestState(base, T)).toBe('none');
    expect(alarmTestState({ ...base, testAt: T + 9000 }, T)).toBe('waiting');
    expect(alarmTestState({ ...base, testAt: T, testRangAt: T + 1500 }, T + 9e5)).toBe('ok');
    expect(alarmTestState({ ...base, testAt: T, testRangAt: T + 90_000 }, T + 9e5)).toBe('failed');
    expect(alarmTestState({ ...base, testAt: T }, T + 60_000)).toBe('failed');
  });

  it('shows the phone setting only when the phone held an alarm back', () => {
    expect(html({})).not.toContain('alarm-background-help');
    expect(html({ testAt: T - 90_000 })).toContain('alarm-background-help');
    expect(html({ restricted: true })).toContain('alarm-background-help');
    expect(html({ missedAt: T - 5e6, missedWhy: 'late' })).toContain('alarm-background-help');
    expect(html({ missedAt: T - 5e6, missedWhy: 'blocked' })).not.toContain('alarm-background-help');
    expect(html({ missedAt: T - 5e6, missedWhy: 'blocked' })).toContain('alarm-missed-note');
    expect(backgroundHelp('realme').en).toContain('auto launch');
    expect(backgroundHelp('samsung').en).toContain('Unrestricted');
  });

  it('the Android side has the test, the missed note and the settings page', () => {
    const setup = readFileSync('setup_android.cjs', 'utf8');
    for (const m of ['testAlarm(', 'clearMissed()', 'openBackgroundSettings()']) expect(setup).toContain(m);
    expect(readFileSync('native/android/java/AlarmReceiver.java', 'utf8')).toContain('noteRing');
  });
});
