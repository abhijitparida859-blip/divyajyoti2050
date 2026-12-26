// Brings the Kundali engine with it: loaded only when the daily Rashifal note is switched on.
import { buildBriefingFromSavedProfile, buildDailyDestinyBriefing, dailyNoteText } from '../jataka/daily_horoscope_service';
import { loadDailyNotifPrefs, loadPrimaryDailyProfile } from '../jataka/dailyProfile';
import type { PlannedReminder } from '../family/tithiYaad';
import { MORNING_DAYS } from './dailyReminders';
import { type Lang, addDays, dateKey } from './dailyCommon';

/** The daily Rashifal of the saved Kundali at the time the user set, for the coming `MORNING_DAYS` days. */
export function rashifalReminders(lang: Lang, now: Date): PlannedReminder[] {
  const prefs = loadDailyNotifPrefs();
  const profile = prefs.enabled ? loadPrimaryDailyProfile() : null;
  if (!profile) return [];
  const [h, m] = prefs.timeHHMM.split(':').map(Number);
  const { chartData } = buildBriefingFromSavedProfile(profile, now);
  const out: PlannedReminder[] = [];
  for (let i = 0; i <= MORNING_DAYS; i++) {
    const d = addDays(now, i);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
    if (at.getTime() <= now.getTime()) continue;
    out.push({ id: `rashifal:${dateKey(d)}`, at: at.getTime(), ...dailyNoteText(buildDailyDestinyBriefing(chartData, at), profile.nativeName, lang) });
  }
  return out;
}
