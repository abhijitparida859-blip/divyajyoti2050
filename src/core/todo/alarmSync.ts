// The alarm plan of the Android app: 30 days of alarms, each with its own day's time (a task bound to Brahma
// Muhurta rings when that muhurta begins on that day). The Planner sends it while it is open; on every other
// page useAlarmPlanSync renews it from the saved list, so alarms go on for a user who never opens the Planner.
import type { VedicTask } from '../../types/todo';
import { applyNativeAlarmActions, buildNativeAlarmPlan, hasNativeAlarms, sendNativeAlarms, takeNativeAlarmActions } from './nativeAlarms';
import { taskTimeOn } from './plannerView';
import { loadTasks, saveTasks } from './taskStore';
import { dayKey, getTodayWindows, type DayWindows } from './todoPlanner';

type Lang = 'or' | 'hi' | 'en';

export function sendAlarmPlan(tasks: VedicTask[], lang: Lang, fmtT: (time: string) => string, now: Date = new Date()): boolean {
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
  const days = new Map<string, DayWindows>();
  const windowsOf = (day: Date) => {
    const key = dayKey(day);
    let w = days.get(key);
    if (!w) days.set(key, (w = getTodayWindows(day, lang)));
    return w;
  };
  const name = L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarm');
  const plan = buildNativeAlarmPlan(tasks, now, {
    title: (task) => task.titleI18n?.[lang] || task.titleI18n?.en || task.title,
    body: (_, time) => `${name} · ${fmtT(time)}`,
    timeOn: (task, day) => (task.frequency === 'muhurta_sync' ? taskTimeOn(task, windowsOf(day)) : task.dueTime),
  });
  return sendNativeAlarms(plan, {
    done: L('ହୋଇଗଲା', 'हो गया', 'Done'),
    snooze: L('୫ ମିନିଟ ପରେ', '५ मिनट बाद', 'Snooze 5 min'),
    stop: L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop'),
    channel: L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarms'),
    channelDesc: L(
      'ଆପଣଙ୍କ କାମର ସମୟରେ ବାଜେ, ଆପ୍ ବନ୍ଦ ଥିଲେ ମଧ୍ୟ',
      'आपके काम के समय पर बजता है, ऐप बंद हो तब भी',
      'Rings at the time of your tasks, even with the app closed'
    ),
    alarmTitle: name,
  });
}

/** Only while the Planner page is not open: that page keeps the list itself. */
export function renewAlarmPlan(lang: Lang, fmtT: (time: string) => string, now: Date = new Date()): boolean {
  if (!hasNativeAlarms()) return false;
  const saved = loadTasks();
  // "Done" and "In 5 minutes" pressed on the phone are read once, so they go into the list here
  const tasks = applyNativeAlarmActions(saved, takeNativeAlarmActions(), now);
  if (tasks !== saved) saveTasks(tasks);
  return sendAlarmPlan(tasks, lang, fmtT, now);
}
