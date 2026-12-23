import { BirthChartData, PlanetName, ZodiacSign } from '../../types/jataka';
import { calculateBirthChart, parseDateTimeWithTimezone } from './kundali_engine';
import { calculateYearlyForecast, YearlyDayForecast } from './yearly_forecast_engine';
import { DAY_CLASS } from './traditionWords';
import { getBellRingtoneSettings, startRingtonePreview } from '../audio/sacredRingtoneEngine';
import { announceDailyChange } from '../daily/dailyCommon';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from './jataka_localization';

import { bigStore } from '../storage/bigStore';

export const PRIMARY_PROFILE_KEY = 'divyajyoti_primary_jataka_profile_v1';
export const DAILY_NOTIF_PREFS_KEY = 'divyajyoti_daily_notif_prefs_v1';

export interface PrimaryDailyProfile {
  nativeName: string;
  dob: string;
  tob: string;
  gender: 'male' | 'female' | 'other';
  locId: string;
  locName: string;
  lat: number;
  lon: number;
  tz: number;
  /** IANA zone of a birth outside India (summer time on the birth date). */
  tzName?: string;
  /** Mumbai / Kolkata births of the old city-clock years: the clock the time was written in. */
  birthClock?: 'local' | 'ist';
  photoDataUrl?: string;
  savedAt: string;
}

export interface DailyNotificationPrefs {
  enabled: boolean;
  timeHHMM: string; // e.g. '07:00'
  lastNotifiedDate?: string; // YYYY-MM-DD in local time
}

export const DEFAULT_NOTIF_PREFS: DailyNotificationPrefs = {
  enabled: false,
  timeHHMM: '07:00',
};

export interface DailyDestinyBriefing {
  dateStr: string;
  weekday: number;
  /** How many of Tara, Moon and Tithi are good at sunrise (0 to 3). */
  goodCount: number;
  rating: YearlyDayForecast['rating'];
  headline: { en: string; hi: string; or: string };
  transitMoonSign: ZodiacSign;
  transitMoonNakshatra: string;
  taraType: string;
  taraGood: boolean;
  chandraHouse: number;
  isChandrashtama: boolean;
  activeMaha: PlanetName;
  activeAntar: PlanetName;
  activePrat: PlanetName;
  wearColor: { en: string; hi: string; or: string; hex: string };
  luckyNumber: number;
  luckyDirection: { en: string; hi: string; or: string };
  bestTimeWindow: string;
  avoidTimeWindow: string;
  whatToDo: { en: string; hi: string; or: string };
  whatToAvoid: { en: string; hi: string; or: string };
  dashaFact: { en: string; hi: string; or: string };
  taraFact: { en: string; hi: string; or: string };
  moonFact: { en: string; hi: string; or: string };
  tithiFact: { en: string; hi: string; or: string };
  remedy: { en: string; hi: string; or: string };
  mantra: { en: string; hi: string; or: string };
  next7Days: {
    dateStr: string;
    weekday: number;
    goodCount: number;
    rating: YearlyDayForecast['rating'];
    isChandrashtama: boolean;
    wearColorHex: string;
  }[];
}

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

export function loadPrimaryDailyProfile(): PrimaryDailyProfile | null {
  try {
    const store = getStorage();
    if (!store) return null;
    const raw = bigStore.getItem(PRIMARY_PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && typeof p.dob === 'string' && typeof p.tob === 'string' && typeof p.lat === 'number' && typeof p.lon === 'number') {
      return p as PrimaryDailyProfile;
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrimaryDailyProfile(profile: PrimaryDailyProfile): void {
  try {
    const store = getStorage();
    if (!store) return;
    bigStore.setItem(PRIMARY_PROFILE_KEY, JSON.stringify(profile));
  } catch { /* ignore quota errors */ }
  announceDailyChange();
}

export function clearPrimaryDailyProfile(): void {
  try {
    const store = getStorage();
    if (!store) return;
    bigStore.removeItem(PRIMARY_PROFILE_KEY);
  } catch { /* ignore */ }
  announceDailyChange();
}

export function loadDailyNotifPrefs(): DailyNotificationPrefs {
  try {
    const store = getStorage();
    if (!store) return DEFAULT_NOTIF_PREFS;
    const raw = store.getItem(DAILY_NOTIF_PREFS_KEY);
    if (!raw) return DEFAULT_NOTIF_PREFS;
    const parsed = JSON.parse(raw);
    // Only what is still used: an own ringtone (up to 2 MB) of older versions is let go.
    return {
      enabled: parsed?.enabled === true,
      timeHHMM: /^\d{2}:\d{2}$/.test(parsed?.timeHHMM) ? parsed.timeHHMM : DEFAULT_NOTIF_PREFS.timeHHMM,
      ...(typeof parsed?.lastNotifiedDate === 'string' ? { lastNotifiedDate: parsed.lastNotifiedDate } : {}),
    };
  } catch {
    return DEFAULT_NOTIF_PREFS;
  }
}

export function saveDailyNotifPrefs(prefs: DailyNotificationPrefs): void {
  try {
    const store = getStorage();
    if (!store) return;
    store.setItem(DAILY_NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* ignore */ }
  announceDailyChange();
}

export function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCivilDateInTimezone(tzOffsetHours: number = 5.5, now: Date = new Date()): Date {
  const offsetMs = Math.round((Number.isFinite(tzOffsetHours) ? tzOffsetHours : 5.5) * 3600000);
  const shifted = new Date(now.getTime() + offsetMs);
  return new Date(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}

export function shouldFireTodayNotification(prefs: DailyNotificationPrefs, now: Date = new Date()): boolean {
  if (!prefs.enabled) return false;
  const todayStr = getLocalDateStr(now);
  if (prefs.lastNotifiedDate === todayStr) return false;
  const [targetH, targetM] = (prefs.timeHHMM || '07:00').split(':').map(n => Number(n) || 0);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const targetMins = targetH * 60 + targetM;
  return nowMins >= targetMins;
}

export function markTodayNotified(todayStr: string = getLocalDateStr()): DailyNotificationPrefs {
  const prefs = loadDailyNotifPrefs();
  const next = { ...prefs, lastNotifiedDate: todayStr };
  saveDailyNotifPrefs(next);
  return next;
}

export function buildDailyDestinyBriefing(chartData: BirthChartData, forDate?: Date): DailyDestinyBriefing {
  const targetDate = forDate ?? getCivilDateInTimezone(chartData.timezone);
  const forecast = calculateYearlyForecast(
    chartData.planets.Chandra.signIndex,
    chartData.planets.Chandra.nakshatraIndex - 1,
    chartData.dashas as any[],
    targetDate,
    chartData.latitude,
    chartData.longitude,
    chartData.timezone,
    7
  );
  const today = forecast.days[0];
  const guide = chartData.dailyGuide;
  const ordEn = formatHouseOrdinal(today.chandraHouse, 'en');
  const ordHi = formatHouseOrdinal(today.chandraHouse, 'hi');
  const ordOr = formatHouseOrdinal(today.chandraHouse, 'or');
  const mEn = getLocalizedSign(today.moonSign, 'en');
  const mHi = getLocalizedSign(today.moonSign, 'hi');
  const mOr = getLocalizedSign(today.moonSign, 'or');
  const dEn = `${getLocalizedPlanet(today.maha, 'en')}/${getLocalizedPlanet(today.antar, 'en')}`;
  const dHi = `${getLocalizedPlanet(today.maha, 'hi')}/${getLocalizedPlanet(today.antar, 'hi')}`;
  const dOr = `${getLocalizedPlanet(today.maha, 'or')}/${getLocalizedPlanet(today.antar, 'or')}`;

  return {
    dateStr: today.dateStr,
    weekday: today.weekday,
    goodCount: today.goodCount,
    rating: today.rating,
    headline: {
      en: `At sunrise: ${today.headline.en} · Moon in ${mEn} (${ordEn}), Dasha ${dEn}`,
      hi: `सूर्योदय पर: ${today.headline.hi} · चंद्र ${mHi} (${ordHi} भाव), दशा ${dHi}`,
      or: `ସୂର୍ଯ୍ୟୋଦୟ ବେଳେ: ${today.headline.or} · ଚନ୍ଦ୍ର ${mOr} (${ordOr}), ଦଶା ${dOr}`,
    },
    transitMoonSign: today.moonSign,
    transitMoonNakshatra: today.nakshatra,
    taraType: today.taraType,
    taraGood: today.taraGood,
    chandraHouse: today.chandraHouse,
    isChandrashtama: today.chandraHouse === 8,
    activeMaha: today.maha,
    activeAntar: today.antar,
    activePrat: today.prat,
    wearColor: today.luckyColor,
    luckyNumber: today.luckyNumber,
    luckyDirection: today.luckyDirection,
    bestTimeWindow: today.bestTimeWindow,
    avoidTimeWindow: today.avoidTimeWindow,
    whatToDo: today.whatToDo,
    whatToAvoid: today.whatToAvoid,
    dashaFact: today.dashaFact,
    taraFact: today.taraFact,
    moonFact: today.moonFact,
    tithiFact: today.tithiFact,
    remedy: today.remedy,
    mantra: guide.luckyGuidelines.mantraLocalized || {
      en: guide.luckyGuidelines.mantra,
      hi: guide.luckyGuidelines.mantra,
      or: guide.luckyGuidelines.mantra,
    },
    next7Days: forecast.days.map(d => ({
      dateStr: d.dateStr,
      weekday: d.weekday,
      goodCount: d.goodCount,
      rating: d.rating,
      isChandrashtama: d.chandraHouse === 8,
      wearColorHex: d.luckyColor.hex,
    })),
  };
}

export function buildBriefingFromSavedProfile(
  profile: PrimaryDailyProfile,
  forDate: Date = new Date()
): { chartData: BirthChartData; briefing: DailyDestinyBriefing } {
  const birthUtc = parseDateTimeWithTimezone(profile.dob, profile.tob, profile.tz);
  const chartData = calculateBirthChart(
    profile.nativeName,
    birthUtc,
    profile.lat,
    profile.lon,
    profile.locName,
    profile.gender,
    profile.tz
  );
  return {
    chartData,
    briefing: buildDailyDestinyBriefing(chartData, forDate),
  };
}

export function getNotificationPermissionState(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestDailyNotificationPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function localizeDigits(val: string | number, lang: 'or' | 'hi' | 'en'): string {
  const s = String(val);
  if (lang === 'or') {
    const map = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
    return s.replace(/\d/g, (d) => map[Number(d)]);
  }
  if (lang === 'hi') {
    const map = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
    return s.replace(/\d/g, (d) => map[Number(d)]);
  }
  return s;
}

/** Title and words of the daily note. */
export function dailyNoteText(
  briefing: DailyDestinyBriefing,
  nativeName: string,
  lang: 'or' | 'hi' | 'en'
): { title: string; body: string } {
  const fallbackName = lang === 'or' ? 'ଜାତକ' : lang === 'hi' ? 'जातक' : 'Native';
  const safeName = (nativeName || '').trim() || fallbackName;
  const localizedName = getLocalizedNativeName(safeName, lang) || safeName;
  const dayClass = DAY_CLASS[briefing.rating][lang];
  const title =
    lang === 'or'
      ? `✨ ${localizedName} • ଆଜି: ${dayClass}`
      : lang === 'hi'
      ? `✨ ${localizedName} • आज: ${dayClass}`
      : `✨ ${localizedName} • Today: ${dayClass}`;

  const body =
    lang === 'or'
      ? `${localizeDigits(briefing.taraFact.or, lang)} ${localizeDigits(briefing.whatToDo.or, lang)}`
      : lang === 'hi'
      ? `${localizeDigits(briefing.taraFact.hi, lang)} ${localizeDigits(briefing.whatToDo.hi, lang)}`
      : `${briefing.taraFact.en} ${briefing.whatToDo.en}`;

  return { title, body };
}

/** Shows the note now, with the notification bell of Settings unless `silent`. */
export function fireDailyHoroscopeAlert(
  briefing: DailyDestinyBriefing,
  nativeName: string,
  lang: 'or' | 'hi' | 'en',
  { markNotified = true, silent = false } = {}
): { title: string; body: string } {
  const { title, body } = dailyNoteText(briefing, nativeName, lang);
  if (!silent) startRingtonePreview(getBellRingtoneSettings().activeToneId);

  if (typeof window !== 'undefined' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body,
        icon: '/textures/jataka_royal_seal.jpg',
        tag: `divyajyoti-daily-${briefing.dateStr}`,
      });
      notif.onclick = () => {
        try {
          window.focus();
          window.location.hash = 'jataka';
        } catch { /* ignore */ }
      };
    } catch { /* ignore notification constructor errors in restricted browsers */ }
  }

  if (markNotified) {
    markTodayNotified(briefing.dateStr);
  }
  return { title, body };
}

export function downloadDailyReminderIcs(prefs: DailyNotificationPrefs, nativeName: string, lang: 'or' | 'hi' | 'en'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const [hh, mm] = (prefs.timeHHMM || '07:00').split(':').map(n => Number(n) || 0);
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const stamp = `${ymd}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm + 15);
  const endStamp = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, '0')}${String(endDate.getDate()).padStart(2, '0')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`;
  const appLink = `${window.location.origin}${window.location.pathname}#jataka`;
  const fallbackName = lang === 'or' ? 'ଜାତକ' : lang === 'hi' ? 'जातक' : 'Native';
  const safeName = (nativeName || '').trim() || fallbackName;
  const localizedName = getLocalizedNativeName(safeName, lang) || safeName;
  const summary =
    lang === 'or'
      ? `ଦିବ୍ୟଜ୍ୟୋତି ଦୈନିକ ରାଶିଫଳ — ${localizedName}`
      : lang === 'hi'
      ? `दिव्यज्योति दैनिक राशिफल — ${localizedName}`
      : `DivyaJyoti Daily Rashifala — ${localizedName}`;
  const descText =
    lang === 'or'
      ? `ଆଜିର ତାରାବଳ, ଚନ୍ଦ୍ରବଳ, ଶୁଭ ରଙ୍ଗ ଓ ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ ଦେଖନ୍ତୁ: ${appLink}`
      : lang === 'hi'
      ? `आज का ताराबल, चंद्रबल, शुभ रंग व अभिजित् मुहूर्त देखें: ${appLink}`
      : `See today's Tarabala, Chandrabala and Abhijit Muhurta: ${appLink}`;

  // Android WebView & mobile phones cannot save raw blob: .ics files cleanly — open Google Calendar recurring reminder
  const isAndroidOrMobile =
    Boolean((window as unknown as { AndroidShareBridge?: unknown; AndroidPrintBridge?: unknown }).AndroidShareBridge) ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  if (isAndroidOrMobile) {
    const gcalUrl =
      `https://calendar.google.com/calendar/render?action=TEMPLATE` +
      `&text=${encodeURIComponent(summary)}` +
      `&dates=${stamp}/${endStamp}` +
      `&recur=${encodeURIComponent('RRULE:FREQ=DAILY')}` +
      `&details=${encodeURIComponent(descText)}`;
    window.open(gcalUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DivyaJyoti Vedic Panchang//Daily Horoscope//EN',
    'BEGIN:VEVENT',
    `UID:divyajyoti-daily-${stamp}@divyajyoti.app`,
    `DTSTART:${stamp}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${descText}`,
    `URL:${appLink}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'DivyaJyoti-Daily-Rashifala-Reminder.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
