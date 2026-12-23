import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData } from '../../types/jataka';
import { PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  buildDailyDestinyBriefing,
  DailyDestinyBriefing,
  DailyNotificationPrefs,
  downloadDailyReminderIcs,
  fireDailyHoroscopeAlert,
  getCivilDateInTimezone,
  getLocalDateStr,
  getNotificationPermissionState,
  loadDailyNotifPrefs,
  PrimaryDailyProfile,
  requestDailyNotificationPermission,
  saveDailyNotifPrefs,
} from '../../core/jataka/daily_horoscope_service';
import { DAY_CLASS, DAY_COUNT_NOTE } from '../../core/jataka/traditionWords';
import { dateText } from '../../core/jataka/jataka_localization';
import { askNotificationPermission, hasNativeReminders, remindersAllowed } from '../../core/daily/dailyReminders';
import { BellPicker, NOTIFICATION_SOUND_TITLE } from '../settings/BellPicker';
import {
  Bell,
  BellRing,
  BookmarkCheck,
  BookmarkPlus,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Shirt,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';

interface Props {
  chartData: BirthChartData;
  nativeName: string;
  birthDateStr: string;
  birthTimeStr: string;
  gender: 'male' | 'female' | 'other';
  selectedLocation: PlaceLocation;
  savedProfile: PrimaryDailyProfile | null;
  onSaveAsPrimary: () => void;
  onClearPrimary: () => void;
  compact?: boolean;
}

const WEEKDAY_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const RATING_BADGE: Record<DailyDestinyBriefing['rating'], string> = {
  Excellent: 'bg-dj-good/20 border-dj-good/50 text-dj-good',
  Good: 'bg-dj-info/20 border-dj-info/50 text-dj-info',
  Average: 'bg-dj-accent/20 border-dj-accent/50 text-dj-accent',
  Caution: 'bg-dj-accent-2/20 border-dj-accent/50 text-dj-accent',
  Avoid: 'bg-dj-bad/20 border-dj-bad/50 text-dj-bad',
};

export const DailyDestinyWidget: React.FC<Props> = ({
  chartData,
  nativeName,
  birthDateStr,
  birthTimeStr,
  gender,
  selectedLocation,
  savedProfile,
  onSaveAsPrimary,
  onClearPrimary,
  compact = false,
}) => {
  const { language, tRashi, tNakshatra, tGraha, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const L = (orText: string, hiText: string, enText: string) =>
    langKey === 'or' ? orText : langKey === 'hi' ? hiText : enText;

  const [expanded, setExpanded] = useState(Boolean(savedProfile) || compact);
  const [notifOpen, setNotifOpen] = useState(false);
  const [watchOpen, setWatchOpen] = useState(false);
  const [watchDialMode, setWatchDialMode] = useState<'hour' | 'minute'>('hour');
  const [prefs, setPrefs] = useState<DailyNotificationPrefs>(() => loadDailyNotifPrefs());
  const [permState, setPermState] = useState(() => getNotificationPermissionState());
  const [statusToast, setStatusToast] = useState('');
  // The Android app rings with the app closed; a browser can only while the page is open.
  const native = hasNativeReminders();
  const watchDialGradId = `watchDialBg_${useId().replace(/:/g, '_')}`;
  const todayCivilKey = getLocalDateStr(getCivilDateInTimezone(chartData.timezone));

  const [rawH24, rawMin] = (prefs.timeHHMM || '07:00').split(':').map(n => Number(n));
  const safeH24 = Number.isFinite(rawH24) ? Math.max(0, Math.min(23, rawH24)) : 7;
  const safeMin = Number.isFinite(rawMin) ? Math.max(0, Math.min(59, rawMin)) : 0;
  const isAlarmPM = safeH24 >= 12;
  const alarmH12 = safeH24 % 12 || 12;

  const setAlarmParts = (newH12: number, newMin: number, pm: boolean) => {
    const h24 = pm ? (newH12 === 12 ? 12 : newH12 + 12) : (newH12 === 12 ? 0 : newH12);
    const nextHHMM = `${String(h24).padStart(2, '0')}:${String(newMin).padStart(2, '0')}`;
    updatePrefs({ ...prefs, timeHHMM: nextHHMM });
  };

  const formattedAlarmLabel = `${formatNumber(String(alarmH12).padStart(2, '0'))}:${formatNumber(String(safeMin).padStart(2, '0'))} ${
    isAlarmPM ? L('ଅପରାହ୍ନ (PM)', 'अपराह्न (PM)', 'PM') : L('ପୂର୍ବାହ୍ନ (AM)', 'पूर्वाह्न (AM)', 'AM')
  }`;

  // Light real-time today briefing (only computes 7 days via numDays=7, <2ms; decoupled from name typing!)
  const briefing: DailyDestinyBriefing = useMemo(
    () =>
      buildDailyDestinyBriefing(chartData, new Date()),
    [
      chartData.planets.Chandra.signIndex,
      chartData.planets.Chandra.nakshatraIndex,
      chartData.dashas,
      chartData.latitude,
      chartData.longitude,
      chartData.timezone,
      todayCivilKey,
    ]
  );

  const isCurrentSavedAsPrimary = Boolean(
    savedProfile &&
      savedProfile.dob === birthDateStr &&
      savedProfile.tob.slice(0, 5) === birthTimeStr.slice(0, 5) &&
      savedProfile.gender === gender &&
      Math.abs(savedProfile.lat - selectedLocation.latitude) < 0.01 &&
      Math.abs(savedProfile.lon - selectedLocation.longitude) < 0.01
  );

  const updatePrefs = (next: DailyNotificationPrefs) => {
    setPrefs(next);
    saveDailyNotifPrefs(next);
  };

  const handleToggleNotif = async () => {
    const nextEnabled = !prefs.enabled;
    if (nextEnabled && native && !remindersAllowed()) {
      askNotificationPermission();
    } else if (nextEnabled && permState === 'default') {
      const res = await requestDailyNotificationPermission();
      setPermState(res);
    }
    updatePrefs({ ...prefs, enabled: nextEnabled });
    if (nextEnabled && !savedProfile) {
      onSaveAsPrimary();
    }
    setStatusToast(
      nextEnabled
        ? L(
            `✓ ଦୈନିକ ${formatNumber(prefs.timeHHMM)} ରେ ରାଶିଫଳ ଆଲାର୍ମ ସେଟ୍ ହେଲା!`,
            `✓ प्रतिदिन ${formatNumber(prefs.timeHHMM)} का राशिफल अलार्म चालू!`,
            `✓ Daily ${prefs.timeHHMM} horoscope alert enabled!`
          )
        : L('ଦୈନିକ ନୋଟିଫିକେସନ୍ ବନ୍ଦ ହେଲା।', 'दैनिक सूचना बंद की गई।', 'Daily notification paused.')
    );
    setTimeout(() => setStatusToast(''), 3200);
  };

  const handleTestAlertNow = async () => {
    if (permState === 'default') {
      const p = await requestDailyNotificationPermission();
      setPermState(p);
    }
    const payload = fireDailyHoroscopeAlert(briefing, chartData.nativeName, langKey, { markNotified: false });
    setStatusToast(`🔔 ${payload.title} — ${payload.body}`);
    setTimeout(() => setStatusToast(''), 6500);
  };

  const ratingCls = RATING_BADGE[briefing.rating];
  const ringOffset = 2 * Math.PI * 26 * (1 - briefing.goodCount / 3);

  return (
    <div className="print:hidden rounded-3xl border border-dj-accent/40 bg-gradient-to-br from-dj-surface via-dj-surface to-dj-surface p-4 sm:p-5 shadow-lg space-y-4">
      {/* Top Bar: Profile Save CTA + Notification Studio Trigger + Score */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Circular Energy Ring */}
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-14 h-14 -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#1e293b" strokeWidth="5" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke={briefing.rating === 'Avoid' ? '#f43f5e' : briefing.goodCount >= 2 ? '#10b981' : '#fbbf24'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 26}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm font-black text-dj-accent leading-none">{formatNumber(briefing.goodCount)}</span>
              <span className="text-[0.6875rem] font-bold text-dj-muted">/{formatNumber(3)}</span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-dj-accent/15 border border-dj-accent/35 px-2.5 py-0.5 text-[0.6875rem] font-black text-dj-accent">
                <Sun className="w-3 h-3 text-dj-accent" />
                {L('ଆଜିର ଦିନ, ଆପଣଙ୍କ କୁଣ୍ଡଳୀରୁ', 'आज का दिन, आपकी कुंडली से', 'Today, from your chart')}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-black ${ratingCls}`}>
                {DAY_CLASS[briefing.rating][langKey]}
              </span>
              {briefing.isChandrashtama && (
                <span className="inline-flex items-center gap-1 rounded-full bg-dj-bad/20 border border-dj-bad/50 px-2 py-0.5 text-[0.6875rem] font-black text-dj-bad">
                  <ShieldAlert className="w-3 h-3" />
                  {L('ଅଷ୍ଟମ ଚନ୍ଦ୍ର', 'अष्टम चंद्र', 'Ashtama Chandra')}
                </span>
              )}
            </div>

            <h3 className="text-xs sm:text-base font-black text-dj-text mt-1 leading-snug break-words">
              {chartData.nativeName} • {formatNumber(dateText(briefing.dateStr, langKey))} • {tRashi(briefing.transitMoonSign)} ({tNakshatra(briefing.transitMoonNakshatra)})
            </h3>
            <p className="text-[0.6875rem] text-dj-muted leading-snug break-words">{formatNumber(briefing.headline[langKey])}</p>
          </div>
        </div>

        {/* Action Buttons: Save Daily Profile + Ringtone/Notification Studio + Expand */}
        <div className="flex flex-wrap items-center gap-2">
          {isCurrentSavedAsPrimary ? (
            <div className="inline-flex items-center gap-1 rounded-xl border border-dj-good/45 bg-dj-good/15 px-3 py-1.5 text-[0.6875rem] font-black text-dj-good">
              <BookmarkCheck className="w-3.5 h-3.5 text-dj-good" />
              <span>{L('ଦୈନିକ ପ୍ରୋଫାଇଲ୍ ସେଭ୍ ଅଛି', 'दैनिक प्रोफ़ाइल सहेजी है', 'Daily Profile Saved')}</span>
              <button
                type="button"
                onClick={onClearPrimary}
                title={L('ସେଭ୍ ହଟାନ୍ତୁ', 'सहेजी प्रोफ़ाइल हटाएं', 'Clear saved profile')}
                className="ml-1 text-dj-muted hover:text-dj-bad cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSaveAsPrimary}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl bg-gradient-to-r from-dj-good to-dj-good px-3 py-1.5 text-[0.6875rem] font-black text-dj-on-accent shadow-md hover:brightness-105 transition cursor-pointer active:scale-95"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>{L('ମୋର ଦୈନିକ ରାଶିଫଳ ପାଇଁ ସେଭ୍', 'दैनिक राशिफल हेतु सहेजें', 'Save for Daily Horoscope')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotifOpen(v => !v)}
            className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[0.6875rem] font-black transition cursor-pointer ${
              prefs.enabled
                ? 'border-dj-accent/60 bg-dj-accent/20 text-dj-accent'
                : 'border-dj-text/15 bg-dj-text/5 text-dj-text hover:border-dj-accent/45'
            }`}
          >
            {prefs.enabled ? <BellRing className="w-3.5 h-3.5 text-dj-accent animate-pulse" /> : <Bell className="w-3.5 h-3.5 text-dj-accent" />}
            <span>{L(`ସୂଚନାର ଧ୍ୱନି`, `सूचना की ध्वनि`, `Notification sound`)}</span>
          </button>

          {!compact && (
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2/80 px-3 py-1.5 text-[0.6875rem] font-bold text-dj-text hover:border-dj-accent/50 cursor-pointer"
            >
              <span>{expanded ? L('ସଂକ୍ଷିପ୍ତ', 'छोटा करें', 'Hide') : L('ଆଜିର ବିସ୍ତୃତ ଫଳ', 'विस्तार देखें', 'Today Guide')}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {statusToast && (
        <div className="rounded-2xl border border-dj-accent/45 bg-dj-accent/15 px-3.5 py-2 text-xs font-bold text-dj-accent">
          {statusToast}
        </div>
      )}

      {/* ============ DAILY NOTE: TIME AND BELL ============ */}
      {notifOpen && (
        <div className="rounded-2xl border border-dj-accent/40 bg-dj-surface p-4 space-y-4 shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dj-text/10 pb-3">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-dj-accent" />
              <div>
                <h4 className="text-xs sm:text-sm font-black text-dj-text">
                  {L('ଦୈନିକ ରାଶିଫଳର ସୂଚନା', 'दैनिक राशिफल की सूचना', 'Daily Rashifal note')}
                </h4>
                <p className="text-[0.6875rem] text-dj-muted">
                  {native
                    ? L(
                        'ଆପଣ ବାଛିଥିବା ସମୟରେ ଆଜିର ରାଶିଫଳ ଆସିବ, ଆପ୍ ବନ୍ଦ ଥିଲେ ମଧ୍ୟ।',
                        'आपके चुने समय पर आज का राशिफल आएगा, ऐप बंद हो तब भी।',
                        'Today’s Rashifal comes at the time you choose, even with the app closed.'
                      )
                    : L(
                        'ବ୍ରାଉଜରରେ ଏହି ସୂଚନା କେବଳ ଆପ୍ ଖୋଲା ଥିଲେ ଆସେ। ବନ୍ଦ ଥିଲେ ମଧ୍ୟ ପାଇବାକୁ Android ଆପ୍ ଦରକାର।',
                        'ब्राउज़र में यह सूचना तभी आती है जब ऐप खुला हो। बंद होने पर भी पाने के लिए Android ऐप चाहिए।',
                        'In a browser this note comes only while the app is open. To get it with the app closed you need the Android app.'
                      )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-alarm-watch-trigger="true"
                onClick={() => setWatchOpen(w => !w)}
                title={L('ଆଲାର୍ମ ଘଣ୍ଟା ଖୋଲନ୍ତୁ', 'अलार्म घड़ी खोलें', 'Open Exact Alarm Watch')}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                  watchOpen
                    ? 'border-dj-accent bg-dj-accent/20 text-dj-accent shadow'
                    : 'border-dj-accent/45 bg-dj-surface text-dj-text hover:border-dj-accent'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-dj-accent" />
                <span>{formattedAlarmLabel}</span>
                {watchOpen ? <ChevronUp className="w-3.5 h-3.5 text-dj-accent" /> : <ChevronDown className="w-3.5 h-3.5 text-dj-accent" />}
              </button>

              <button
                type="button"
                onClick={handleToggleNotif}
                className={`rounded-xl px-3.5 py-2 text-xs font-black transition cursor-pointer ${
                  prefs.enabled
                    ? 'bg-dj-good text-dj-on-accent shadow'
                    : 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent'
                }`}
              >
                {prefs.enabled
                  ? L('✓ ଦୈନିକ ସୂଚନା ଚାଲୁ ଅଛି', '✓ नोटिफिकेशन चालू है', '✓ Alert Active')
                  : L('🔔 ଦୈନିକ ସୂଚନା ଚାଲୁ କରନ୍ତୁ', '🔔 नोटिफिकेशन चालू करें', '🔔 Enable Daily Alert')}
              </button>
            </div>
          </div>

          {/* Interactive Luxury Analog Watch + Exact 1-Minute Alarm Picker */}
          {watchOpen && (
            <div className="rounded-2xl border border-dj-accent/40 bg-gradient-to-br from-dj-surface via-dj-surface to-dj-surface p-3.5 sm:p-4 shadow-xl">
              <div className="grid grid-cols-1 md:grid-cols-[172px_1fr] gap-4 items-center">
                {/* Interactive Analog Golden Watch */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex rounded-lg overflow-hidden border border-dj-accent/35 text-[0.6875rem] font-black">
                    <button
                      type="button"
                      onClick={() => setWatchDialMode('hour')}
                      className={`px-2.5 py-1 cursor-pointer ${
                        watchDialMode === 'hour' ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface text-dj-muted'
                      }`}
                    >
                      {L('ଘଣ୍ଟା', 'घंटा', 'Hour')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWatchDialMode('minute')}
                      className={`px-2.5 py-1 cursor-pointer ${
                        watchDialMode === 'minute' ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface text-dj-muted'
                      }`}
                    >
                      {L('ମିନିଟ୍', 'मिनट', 'Min')}
                    </button>
                  </div>

                  <svg viewBox="0 0 148 148" width="148" height="148" className="select-none drop-shadow-[0_6px_18px_rgba(245,158,11,0.18)]">
                    <defs>
                      <radialGradient id={watchDialGradId} cx="50%" cy="45%" r="55%">
                        <stop offset="0%" stopColor="#172042" />
                        <stop offset="100%" stopColor="#050814" />
                      </radialGradient>
                    </defs>
                    <circle cx="74" cy="74" r="70" fill={`url(#${watchDialGradId})`} stroke="#f59e0b" strokeWidth="2.4" />
                    <circle cx="74" cy="74" r="64" fill="none" stroke="#d97706" strokeWidth="0.7" strokeDasharray="2 2.5" strokeOpacity="0.65" />

                    {/* Live Hour & Minute Hands */}
                    {(() => {
                      const hourAngle = (((alarmH12 % 12) + safeMin / 60) * 30 - 90) * (Math.PI / 180);
                      const minAngle = (safeMin * 6 - 90) * (Math.PI / 180);
                      return (
                        <>
                          <line
                            x1="74"
                            y1="74"
                            x2={74 + 31 * Math.cos(hourAngle)}
                            y2={74 + 31 * Math.sin(hourAngle)}
                            stroke="#fbbf24"
                            strokeWidth="3.4"
                            strokeLinecap="round"
                          />
                          <line
                            x1="74"
                            y1="74"
                            x2={74 + 46 * Math.cos(minAngle)}
                            y2={74 + 46 * Math.sin(minAngle)}
                            stroke="#38bdf8"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </>
                      );
                    })()}
                    <circle cx="74" cy="74" r="4" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />

                    {/* 12 Interactive Dial Markers */}
                    {Array.from({ length: 12 }).map((_, i) => {
                      const valHour = i === 0 ? 12 : i;
                      const valMin = i * 5;
                      const angleRad = ((i * 30 - 90) * Math.PI) / 180;
                      const mx = 74 + 52 * Math.cos(angleRad);
                      const my = 74 + 52 * Math.sin(angleRad);
                      const isActive =
                        watchDialMode === 'hour'
                          ? alarmH12 === valHour
                          : Math.floor(safeMin / 5) * 5 === valMin;
                      const label = watchDialMode === 'hour'
                        ? formatNumber(valHour)
                        : formatNumber(String(valMin).padStart(2, '0'));
                      return (
                        <g
                          key={i}
                          className="cursor-pointer"
                          onClick={() => {
                            if (watchDialMode === 'hour') {
                              setAlarmParts(valHour, safeMin, isAlarmPM);
                              setWatchDialMode('minute');
                            } else {
                              setAlarmParts(alarmH12, valMin, isAlarmPM);
                            }
                          }}
                        >
                          <circle
                            cx={mx}
                            cy={my}
                            r="10.5"
                            fill={isActive ? '#f59e0b' : 'rgba(15,23,42,0.75)'}
                            stroke={isActive ? '#fef3c7' : 'rgba(245,158,11,0.22)'}
                            strokeWidth="1"
                          />
                          <text
                            x={mx}
                            y={my + 3.2}
                            textAnchor="middle"
                            fontSize={watchDialMode === 'minute' ? '7.5' : '8.5'}
                            fontWeight="800"
                            fill={isActive ? '#0f172a' : '#fef3c7'}
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Exact 1-Minute Dropdowns, AM/PM Segmented Toggle & Quick Vedic Presets */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-dj-accent">
                        {L('ଆଲାର୍ମ ସମୟ ବାଛନ୍ତୁ', 'अलार्म का समय चुनें', 'Set Exact Daily Alarm Watch')}
                      </div>
                      <div className="text-[0.6875rem] text-dj-muted">
                        {L('ଘଣ୍ଟା-ମିନିଟ୍ ଡାଏଲ୍ ଉପରେ କ୍ଲିକ୍ କରନ୍ତୁ କିମ୍ବା ତଳୁ ସଠିକ୍ ମିନିଟ୍ ବାଛନ୍ତୁ', 'घड़ी डायल पर क्लिक करें या नीचे से सटीक समय चुनें', 'Tap watch dial numbers or dial exact Hour : Minute & AM/PM')}
                      </div>
                    </div>
                    <span className="text-[0.6875rem] font-mono font-bold px-2 py-0.5 rounded bg-dj-surface-2 border border-dj-line text-dj-accent">
                      {formatNumber(prefs.timeHHMM)} ({L('୨୪ଘ', '२४घं', '24h')})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={L('ଘଣ୍ଟା', 'घंटा', 'Hour')}
                      value={alarmH12}
                      onChange={e => setAlarmParts(Number(e.target.value), safeMin, isAlarmPM)}
                      className="rounded-xl border border-dj-accent/40 bg-dj-surface px-3 py-2 text-sm font-black text-dj-accent cursor-pointer outline-none"
                    >
                      {Array.from({ length: 12 }, (_, k) => k + 1).map(h => (
                        <option key={h} value={h}>{formatNumber(String(h).padStart(2, '0'))}</option>
                      ))}
                    </select>
                    <span className="text-lg font-black text-dj-accent">:</span>
                    <select
                      aria-label={L('ମିନିଟ୍', 'मिनट', 'Minute')}
                      value={safeMin}
                      onChange={e => setAlarmParts(alarmH12, Number(e.target.value), isAlarmPM)}
                      className="rounded-xl border border-dj-accent/40 bg-dj-surface px-3 py-2 text-sm font-black text-dj-accent cursor-pointer outline-none"
                    >
                      {Array.from({ length: 60 }, (_, m) => (
                        <option key={m} value={m}>{formatNumber(String(m).padStart(2, '0'))}</option>
                      ))}
                    </select>

                    <div className="flex shrink-0 rounded-xl overflow-hidden border border-dj-accent/45">
                      <button
                        type="button"
                        onClick={() => setAlarmParts(alarmH12, safeMin, false)}
                        title={L('ପୂର୍ବାହ୍ନ (AM)', 'पूर्वाह्न (AM)', 'AM')}
                        className={`px-3 py-2 text-xs font-black cursor-pointer transition whitespace-nowrap ${
                          !isAlarmPM ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface text-dj-muted'
                        }`}
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlarmParts(alarmH12, safeMin, true)}
                        title={L('ଅପରାହ୍ନ (PM)', 'अपराह्न (PM)', 'PM')}
                        className={`px-3 py-2 text-xs font-black cursor-pointer transition whitespace-nowrap ${
                          isAlarmPM ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface text-dj-muted'
                        }`}
                      >
                        PM
                      </button>
                    </div>
                  </div>

                  {/* Quick Vedic Time Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { t: '05:30', label: L('୦୫:୩୦ ବ୍ରହ୍ମ', '०५:३० ब्रह्म', '5:30 AM Brahma') },
                      { t: '06:00', label: L('୦୬:୦୦ ସୂର୍ଯ୍ୟୋଦୟ', '०६:०० सूर्योदय', '6:00 AM Sunrise') },
                      { t: '07:00', label: L('୦୭:୦୦ ପ୍ରାତଃ', '०७:०० प्रातः', '7:00 AM Morning') },
                      { t: '08:30', label: L('୦୮:୩୦ କାର୍ଯ୍ୟ', '०८:३० कार्य', '8:30 AM Work') },
                      { t: '21:00', label: L('୦୯:୦୦ ରାତି', '०९:०० रात्रि', '9:00 PM Night') },
                    ].map(preset => (
                      <button
                        key={preset.t}
                        type="button"
                        onClick={() => updatePrefs({ ...prefs, timeHHMM: preset.t })}
                        className={`px-2.5 py-1 rounded-lg text-[0.6875rem] font-bold border cursor-pointer transition ${
                          prefs.timeHHMM === preset.t
                            ? 'border-dj-accent bg-dj-accent/20 text-dj-accent'
                            : 'border-dj-text/10 bg-dj-surface-2/90 text-dj-muted hover:border-dj-accent/40'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setWatchOpen(false)}
                      className="ml-auto px-3 py-1 rounded-lg bg-dj-good text-dj-on-accent text-[0.6875rem] font-black cursor-pointer"
                    >
                      ✓ {L('ସେଟ୍ ହେଲା', 'सेट हो गया', 'Done')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* The same six bells as in Settings */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-[0.6875rem] font-extrabold text-dj-accent">{NOTIFICATION_SOUND_TITLE[langKey]}</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestAlertNow}
                  className="inline-flex items-center gap-1 rounded-lg border border-dj-good/45 bg-dj-good/20 px-2.5 py-1 text-[0.6875rem] font-black text-dj-good hover:bg-dj-good/30 cursor-pointer"
                >
                  <BellRing className="w-3 h-3" />
                  <span>{L('ଟେଷ୍ଟ ସୂଚନା + ଶବ୍ଦ', 'टेस्ट अलर्ट चलाएं', 'Test Alert + Sound')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadDailyReminderIcs(prefs, nativeName, langKey)}
                  className="inline-flex items-center gap-1 rounded-lg border border-dj-accent/40 bg-dj-accent/15 px-2.5 py-1 text-[0.6875rem] font-bold text-dj-accent hover:bg-dj-accent/25 cursor-pointer"
                >
                  <CalendarPlus className="w-3 h-3" />
                  <span>{L('ଦୈନିକ କ୍ୟାଲେଣ୍ଡର ଆଲାର୍ମ (Google Cal)', 'दैनिक कैलेंडर अलार्म (Google Cal)', 'Daily Calendar Alarm (Google Cal)')}</span>
                </button>
              </div>
            </div>

            <BellPicker language={langKey} idPrefix="daily-bell" />

            {!native && permState === 'denied' && (
              <p className="mt-2 text-[0.6875rem] text-dj-bad">
                ⚠ {L('ବ୍ରାଉଜର୍ ନୋଟିଫିକେସନ୍ ଅନୁମତି ବ୍ଲକ୍ ଅଛି — ବ୍ରାଉଜର୍ ଲକ୍ ଆଇକନ୍ ରୁ Allow କରନ୍ତୁ କିମ୍ବା .ics କ୍ୟାଲେଣ୍ଡର ଆଲାର୍ମ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।', 'ब्राउज़र नोटिफिकेशन अनुमति ब्लॉक है — ब्राउज़र से Allow करें या .ics कैलेंडर अलार्म डाउनलोड करें।', 'Browser notifications blocked — enable in browser settings or download the .ics Calendar Alarm.')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ============ EXPANDED DAILY RASHIFALA BRIEFING (WHAT TO WEAR, DO, AVOID, TIMINGS) ============ */}
      {expanded && (
        <div className="space-y-3 pt-1 border-t border-dj-text/10">
          {/* 5 Action Telemetry Pills: Wear Color, Best Window, Avoid Rahu Kaal, Lucky No & Direction */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="rounded-2xl border border-dj-accent/25 bg-dj-surface/80 p-3">
              <div className="text-[0.6875rem] font-bold text-dj-muted flex items-center gap-1 mb-1">
                <Shirt className="w-3 h-3 text-dj-accent" />
                {L('ବାରର ରଙ୍ଗ', 'वार का रंग', 'Colour of the weekday')}
              </div>
              <div className="flex items-center gap-1.5 font-extrabold text-dj-accent">
                <span className="w-3 h-3 rounded-full border border-dj-text/40 shrink-0" style={{ backgroundColor: briefing.wearColor.hex }} />
                <span className="truncate">{briefing.wearColor[langKey]}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-dj-good/25 bg-dj-surface/80 p-3">
              <div className="text-[0.6875rem] font-bold text-dj-muted flex items-center gap-1 mb-1">
                <Clock className="w-3 h-3 text-dj-good" />
                {L('ଅଭିଜିତ୍', 'अभिजित्', 'Abhijit')}
              </div>
              <div className="font-mono font-black text-dj-good">{formatNumber(briefing.bestTimeWindow)}</div>
              {briefing.weekday === 3 && (
                <div className="mt-0.5 text-[0.6875rem] text-dj-muted">{L('ବୁଧବାର ନିଅନ୍ତି ନାହିଁ', 'बुधवार को नहीं लेते', 'Not taken on a Wednesday')}</div>
              )}
            </div>

            <div className="rounded-2xl border border-dj-bad/25 bg-dj-surface/80 p-3">
              <div className="text-[0.6875rem] font-bold text-dj-muted flex items-center gap-1 mb-1">
                <ShieldAlert className="w-3 h-3 text-dj-bad" />
                {L('ବର୍ଜନୀୟ (ରାହୁକାଳ)', 'वर्जित समय (राहुकाल)', 'Avoid (Rahu Kaal)')}
              </div>
              <div className="font-mono font-black text-dj-bad">{formatNumber(briefing.avoidTimeWindow)}</div>
            </div>

            <div className="rounded-2xl border border-dj-info/25 bg-dj-surface/80 p-3">
              <div className="text-[0.6875rem] font-bold text-dj-muted flex items-center gap-1 mb-1">
                <Compass className="w-3 h-3 text-dj-info" />
                {L('ବାରର ଦିଗ', 'वार की दिशा', 'Direction of the weekday')}
              </div>
              <div className="font-extrabold text-dj-info truncate">{briefing.luckyDirection[langKey]}</div>
            </div>

            <div className="rounded-2xl border border-dj-info/25 bg-dj-surface/80 p-3">
              <div className="text-[0.6875rem] font-bold text-dj-muted flex items-center gap-1 mb-1">
                <Sparkles className="w-3 h-3 text-dj-info" />
                {L('ବାରର ଅଙ୍କ ଓ ଦଶା', 'वार का अंक व दशा', 'Weekday number & dasha')}
              </div>
              <div className="font-black text-dj-info">
                {formatNumber(briefing.luckyNumber)} · {tGraha(briefing.activeAntar)}
              </div>
            </div>
          </div>

          {/* Side-by-Side: What to Do Today vs What NOT to Do Today */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-dj-good/35 bg-dj-good/10 p-3.5 space-y-1">
              <div className="font-black text-dj-good flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{L('ଆଜି କ’ଣ ଶୁଭ ମାନନ୍ତି', 'आज क्या शुभ माना जाता है', 'Taken as good today')}</span>
              </div>
              <p className="text-dj-text leading-relaxed">{formatNumber(briefing.whatToDo[langKey])}</p>
            </div>

            <div className="rounded-2xl border border-dj-bad/35 bg-dj-bad/10 p-3.5 space-y-1">
              <div className="font-black text-dj-bad flex items-center gap-1.5">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{L('ଆଜି କ’ଣ ଟାଳନ୍ତି', 'आज क्या टालते हैं', 'Put off today')}</span>
              </div>
              <p className="text-dj-text leading-relaxed">{formatNumber(briefing.whatToAvoid[langKey])}</p>
            </div>
          </div>

          {/* The four facts behind the day */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {([
              ['dasha', L('ଦଶା', 'दशा', 'Dasha'), briefing.dashaFact],
              ['tara', L('ତାରା', 'तारा', 'Tara'), briefing.taraFact],
              ['moon', L('ଚନ୍ଦ୍ର ବଳ', 'चंद्र बल', 'Moon'), briefing.moonFact],
              ['tithi', L('ତିଥି', 'तिथि', 'Tithi'), briefing.tithiFact],
            ] as const).map(([id, label, fact]) => (
              <div key={id} data-testid={`day-fact-${id}`} className="rounded-xl border border-dj-line bg-dj-surface/75 p-3">
                <div className="font-bold text-dj-accent mb-1">{label}</div>
                <div className="text-dj-muted leading-relaxed">{formatNumber(fact[langKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[0.75rem] leading-snug text-dj-muted">{formatNumber(DAY_COUNT_NOTE[langKey])}</p>

          {/* Mantra + Upaya + 7-Day Real Planner Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-3 items-stretch">
            <div className="rounded-2xl border border-dj-accent/30 bg-dj-accent/[0.08] px-3.5 py-2.5 flex flex-col justify-center gap-1 text-xs">
              <div className="text-dj-accent font-bold">
                {L('ପରମ୍ପରାର ମନ୍ତ୍ର ଓ ପୂଜା:', 'परंपरा का मंत्र व पूजा:', 'Mantra and worship by tradition:')}
              </div>
              <div className="text-dj-text font-semibold">
                {briefing.mantra[langKey]} • {briefing.remedy[langKey]}
              </div>
            </div>

            <div className="rounded-2xl border border-dj-text/10 bg-dj-surface/75 px-3 py-2 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
              {briefing.next7Days.map((d, i) => (
                <div
                  key={d.dateStr}
                  className={`flex flex-col items-center rounded-xl px-2 py-1 min-w-[44px] border ${
                    i === 0
                      ? 'border-dj-accent/60 bg-dj-accent/15'
                      : d.isChandrashtama
                      ? 'border-dj-bad/40 bg-dj-bad/10'
                      : 'border-dj-text/5 bg-dj-text/[0.03]'
                  }`}
                >
                  <span className="text-[0.6875rem] font-bold text-dj-muted">{WEEKDAY_SHORT[langKey][d.weekday]}</span>
                  <span className="text-[0.6875rem] font-black text-dj-text">{formatNumber(d.dateStr.slice(8))}</span>
                  <span
                    className={`text-[0.6875rem] font-black ${
                      d.isChandrashtama ? 'text-dj-bad' : d.goodCount >= 2 ? 'text-dj-good' : 'text-dj-accent'
                    }`}
                  >
                    {formatNumber(`${d.goodCount}/3`)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
