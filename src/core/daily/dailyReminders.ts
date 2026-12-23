// Gentle reminders in the Android app: Family Tithi dates (7 days before, the evening before and
// that morning) and, only when the user turns it on, one morning note a day with that day's vrat or
// festival and the ready Shubh Sandesh, and the daily Rashifal of the saved Kundali. The whole list is sent to the native side
// (AndroidAlarmBridge.setReminders), which keeps it apart from Planner alarms and shows each as an
// ordinary notification even with the app closed. In a browser there is no bridge and nothing is sent.
import { calculateOdiaCalendarDay } from '../panjika/odia_calendar_engine';
import { calculatePanjika } from '../panjika/panjika_engine';
import { getBellRingtoneSettings } from '../audio/sacredRingtoneEngine';
import { loadTithiYaad, tithiYaadReminders, type PlannedReminder } from '../family/tithiYaad';
import { vratsOfDay } from './sadhanaJourney';
import { splashDayLine } from '../ui/welcomeSplash';
import { buildBriefingFromSavedProfile, buildDailyDestinyBriefing, dailyNoteText, loadDailyNotifPrefs, loadPrimaryDailyProfile } from '../jataka/daily_horoscope_service';
import { type DailyPlace, type Lang, addDays, dateKey, dailyPlace, fromKey, localDigits, readJson, writeJson, announceDailyChange } from './dailyCommon';

export const DAILY_REMINDER_KEY = 'divyajyoti_daily_reminder_v1';
export const MORNING_DAYS = 14;

export interface DailyReminderSettings {
  /** One note each morning (off until the user turns it on). */
  morning: boolean;
  /** 'HH:MM', 24-hour. */
  morningTime: string;
  /** Family Tithi dates (on until the user turns them all off; each date also has its own switch). */
  family: boolean;
}

export const MORNING_TIMES = ['05:30', '06:00', '06:30', '07:00', '07:30', '08:00'] as const;

export function loadDailyReminderSettings(): DailyReminderSettings {
  const s = readJson<Partial<DailyReminderSettings>>(DAILY_REMINDER_KEY, {});
  const time = typeof s.morningTime === 'string' && /^\d{2}:\d{2}$/.test(s.morningTime) ? s.morningTime : '06:30';
  return { morning: s.morning === true, morningTime: time, family: s.family !== false };
}

export function saveDailyReminderSettings(s: DailyReminderSettings): void {
  writeJson(DAILY_REMINDER_KEY, s);
  announceDailyChange();
}

const GREETING: Record<Lang, string> = { or: 'ଶୁଭ ପ୍ରଭାତ', hi: 'शुभ प्रभात', en: 'Good morning' };

/** One note per morning for `MORNING_DAYS` days, each from that day's Panchang at the saved place. */
export function morningReminders(lang: Lang, now: Date, place: DailyPlace, time: string, most = MORNING_DAYS + 1): PlannedReminder[] {
  const [h, m] = time.split(':').map(Number);
  const out: PlannedReminder[] = [];
  for (let i = 0; i < MORNING_DAYS + 1 && out.length < most; i++) {
    const d = addDays(now, i);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0).getTime();
    if (at <= now.getTime()) continue;
    const key = dateKey(d);
    const day = calculateOdiaCalendarDay(fromKey(key), place.lat, place.lon, place.editionId, place.stateEn);
    const p = calculatePanjika(new Date(at), place.lat, place.lon);
    const line = splashDayLine(lang, p.vaara, p.tithi.nameKey);
    const vrats = vratsOfDay(day, place.lat, place.lon);
    const fest = day.festivals.find((f) => f.type === 'major' || f.type === 'puja' || f.type === 'jatra');
    const festName = fest ? (lang === 'or' ? fest.nameOr : lang === 'hi' ? fest.nameHi : fest.nameEn) : '';
    const title = vrats.length
      ? `${lang === 'or' ? 'ଆଜି' : lang === 'hi' ? 'आज' : 'Today'}: ${vrats[0].name[lang]}`
      : festName
        ? `${lang === 'or' ? 'ଆଜି' : lang === 'hi' ? 'आज' : 'Today'}: ${festName}`
        : `${GREETING[lang]} · ${line}`;
    const ready =
      lang === 'or'
        ? 'ଆଜିର ପାଞ୍ଜି ଓ ଶୁଭ ବାର୍ତ୍ତା ପ୍ରସ୍ତୁତ'
        : lang === 'hi'
          ? 'आज का पंचांग और शुभ संदेश तैयार है'
          : 'Today’s Panchang and greeting are ready';
    out.push({ id: `morning:${key}`, at, title, body: vrats.length || festName ? `${line} · ${ready}` : ready });
  }
  return out;
}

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

/** Everything to send: Family Tithi dates plus the morning notes when turned on. */
export function buildDailyReminders(lang: Lang, now: Date, place: DailyPlace = dailyPlace()): PlannedReminder[] {
  const s = loadDailyReminderSettings();
  const list = s.family ? [...tithiYaadReminders(lang, loadTithiYaad(), now, place)] : [];
  if (s.morning) list.push(...morningReminders(lang, now, place, s.morningTime));
  list.push(...rashifalReminders(lang, now));
  return list.sort((a, b) => a.at - b.at).slice(0, 120);
}

interface ReminderBridge {
  setReminders?: (payload: string) => boolean;
  getStatus?: () => string;
  requestNotifications?: () => void;
}

function bridge(): ReminderBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { AndroidAlarmBridge?: ReminderBridge }).AndroidAlarmBridge;
  return b && typeof b.setReminders === 'function' ? b : null;
}

/** True in the Android app build that can show reminders with the app closed. */
export const hasNativeReminders = (): boolean => bridge() !== null;

/** Whether the phone lets the app show notifications (true outside the Android app). */
export function remindersAllowed(): boolean {
  const b = bridge();
  if (!b?.getStatus) return true;
  try {
    return JSON.parse(b.getStatus()).notifications !== false;
  } catch {
    return true;
  }
}

export function askNotificationPermission(): void {
  bridge()?.requestNotifications?.();
}

const LABELS: Record<Lang, { reminderChannel: string; reminderChannelDesc: string }> = {
  or: { reminderChannel: 'ମନେ ପକାଇବା', reminderChannelDesc: 'ପରିବାରର ତିଥି, ସକାଳର ବାର୍ତ୍ତା ଓ ରାଶିଫଳ' },
  hi: { reminderChannel: 'याद दिलाना', reminderChannelDesc: 'परिवार की तिथियाँ, सुबह का संदेश और राशिफल' },
  en: { reminderChannel: 'Reminders', reminderChannelDesc: 'Family Tithi dates, the morning note and the Rashifal' },
};

/** Sends the list to the phone. Returns how many were planned (0 in a browser). */
export function syncDailyReminders(lang: Lang, now: Date = new Date()): number {
  const b = bridge();
  if (!b?.setReminders) return 0;
  try {
    const list = buildDailyReminders(lang, now);
    const { activeToneId: sound } = getBellRingtoneSettings();
    b.setReminders(JSON.stringify({ labels: LABELS[lang], reminders: list.map((r) => ({ ...r, tab: r.id.startsWith('rashifal:') ? 'jataka' : 'panjika', sound })) }));
    return list.length;
  } catch {
    return 0;
  }
}

/** "6:30 AM" / "ସକାଳ ୬:୩୦" for the time picker. */
export function morningTimeLabel(lang: Lang, t: string): string {
  const [h, m] = t.split(':').map(Number);
  const h12 = h % 12 || 12;
  const mm = String(m).padStart(2, '0');
  if (lang === 'en') return `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
  return `${lang === 'or' ? 'ସକାଳ' : 'सुबह'} ${localDigits(lang, `${h12}:${mm}`)}`;
}
