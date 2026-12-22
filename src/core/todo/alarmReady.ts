/**
 * Will a Planner alarm really ring with the app closed? What the phone still has to allow, the
 * result of the user's own test, and where each phone maker keeps its "let the app run" setting.
 * Android gives no way to read that last setting, so it is offered only after an alarm or the
 * test did not ring on time, or when Android itself says the app is restricted.
 */
import type { NativeAlarmStatus } from './nativeAlarms';

export const ALARM_TEST_SECONDS = 20;
/** A test that rings later than this was held back by the phone. */
export const ALARM_TEST_LATE_MS = 30_000;

export type AlarmStepId = 'notifications' | 'exact' | 'fullScreen';

export interface AlarmStep {
  id: AlarmStepId;
  done: boolean;
  /** Without it an alarm stays silent or comes late; the lock-screen view is only nicer. */
  must: boolean;
}

export function alarmSteps(s: NativeAlarmStatus): AlarmStep[] {
  return [
    { id: 'notifications', done: s.notifications, must: true },
    { id: 'exact', done: s.exact, must: true },
    { id: 'fullScreen', done: s.fullScreen, must: false },
  ];
}

export function alarmIsAllowed(s: NativeAlarmStatus): boolean {
  return s.notifications && s.exact;
}

export type AlarmTestState = 'none' | 'waiting' | 'ok' | 'failed';

export function alarmTestState(s: NativeAlarmStatus, now: number): AlarmTestState {
  const at = s.testAt || 0;
  if (!at) return 'none';
  const rang = s.testRangAt || 0;
  if (rang >= at - 2000) return rang - at <= ALARM_TEST_LATE_MS ? 'ok' : 'failed';
  return now <= at + ALARM_TEST_LATE_MS ? 'waiting' : 'failed';
}

type Lang = 'or' | 'hi' | 'en';

export function formatClockTime(ms: number, lang: Lang): string {
  return new Date(ms).toLocaleTimeString(lang === 'or' ? 'or-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** The page that opens is the phone's "App info" page of DivyaJyoti; these are the taps on it. */
export function backgroundHelp(maker: string): Record<Lang, string> {
  const m = maker.toLowerCase();
  if (/realme|oppo|oneplus/.test(m)) {
    return {
      en: 'Tap "Battery usage", then turn on "Allow auto launch" and "Allow background activity".',
      hi: '"Battery usage" दबाएँ, फिर "Allow auto launch" और "Allow background activity" चालू करें।',
      or: '"Battery usage" ଦବାନ୍ତୁ, ତାପରେ "Allow auto launch" ଓ "Allow background activity" ଅନ୍ କରନ୍ତୁ।',
    };
  }
  if (/xiaomi|redmi|poco/.test(m)) {
    return {
      en: 'Turn on "Autostart", then tap "Battery saver" and pick "No restrictions".',
      hi: '"Autostart" चालू करें, फिर "Battery saver" में "No restrictions" चुनें।',
      or: '"Autostart" ଅନ୍ କରନ୍ତୁ, ତାପରେ "Battery saver"ରେ "No restrictions" ବାଛନ୍ତୁ।',
    };
  }
  if (/vivo|iqoo/.test(m)) {
    return {
      en: 'Tap "Battery" and allow background use. If "Autostart" is under "Permissions", turn it on.',
      hi: '"Battery" में बैकग्राउंड की अनुमति दें। "Permissions" में "Autostart" हो तो चालू करें।',
      or: '"Battery"ରେ ବ୍ୟାକଗ୍ରାଉଣ୍ଡ ଅନୁମତି ଦିଅନ୍ତୁ। "Permissions"ରେ "Autostart" ଥିଲେ ଅନ୍ କରନ୍ତୁ।',
    };
  }
  return {
    en: 'Tap "Battery" and pick "Unrestricted".',
    hi: '"Battery" दबाएँ और "Unrestricted" चुनें।',
    or: '"Battery" ଦବାନ୍ତୁ ଓ "Unrestricted" ବାଛନ୍ତୁ।',
  };
}
