// "For you today" (आज आपके लिए), in the pull-up sheet of the Panchang page: today's ready
// greeting (one tap into Shubh Sandesh), today's vrat with an "I kept it" tick or the next one,
// family Tithi dates of the coming week, the user's own run of japa / meditation / vrat days and,
// in the Android app, an optional morning note. Every line comes from the engine at the saved place
// or from what the user did on this phone; a line with nothing to say is left out.
import React, { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Check, ChevronRight } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { SevaIcon } from '../layout/SevaIcons';
import { TwinkleStars } from '../common/TwinkleStars';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { splashDayLine } from '../../core/ui/welcomeSplash';
import { openJourney, openTithiYaad } from '../../core/ui/dailyScreens';
import { DAILY_DATA_CHANGED_EVENT, dailyPlace, dateKey, daysBetween, localDigits, shortDate, whenWords } from '../../core/daily/dailyCommon';
import { buildJourney, loadVratKept, toggleVratKept, upcomingVrats, type UpcomingVratDay } from '../../core/daily/sadhanaJourney';
import { isTithiYaadKnown, loadTithiYaad, nextTithiYaad, occasionLine } from '../../core/family/tithiYaad';
import {
  MORNING_TIMES,
  hasNativeReminders,
  loadDailyReminderSettings,
  morningTimeLabel,
  saveDailyReminderSettings,
} from '../../core/daily/dailyReminders';
import { ReminderPermissionCard } from './ReminderPermissionCard';
import { FestivalTodayBlock } from './FestivalTodayBlock';

const GREET: Record<Language, [string, string, string, string]> = {
  or: ['ଶୁଭ ପ୍ରଭାତ', 'ନମସ୍କାର', 'ଶୁଭ ସନ୍ଧ୍ୟା', 'ନମସ୍କାର'],
  hi: ['शुभ प्रभात', 'नमस्कार', 'शुभ संध्या', 'नमस्कार'],
  en: ['Good morning', 'Namaste', 'Good evening', 'Namaste'],
};

export function greetingFor(language: Language, hour: number): string {
  const part = hour >= 4 && hour < 12 ? 0 : hour >= 12 && hour < 17 ? 1 : hour >= 17 && hour < 21 ? 2 : 3;
  return GREET[language][part];
}

const rowClass = 'flex min-h-[3rem] w-full items-center gap-3 rounded-xl bg-dj-surface-2 px-3 py-2 text-left cursor-pointer active:scale-[0.99]';

export const ForYouTodayCard: React.FC<{
  language: Language;
  onOpenStatus: () => void;
  /** Festival day: open the Puja guide / today's good times. */
  onOpenPuja?: () => void;
  onOpenShubh?: () => void;
}> = ({ language, onOpenStatus, onOpenPuja, onOpenShubh }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const now = useMemo(() => new Date(), []);
  const today = dateKey(now);
  const place = useMemo(() => dailyPlace(), []);
  const dayLine = useMemo(() => {
    const p = calculatePanjika(now, place.lat, place.lon);
    return splashDayLine(language, p.vaara, p.tithi.nameKey);
  }, [now, place, language]);
  const [rev, setRev] = useState(0);
  const [vrats, setVrats] = useState<UpcomingVratDay[] | null>(null);
  const [settings, setSettings] = useState(loadDailyReminderSettings);
  const native = hasNativeReminders();

  useEffect(() => {
    const onChange = () => setRev((r) => r + 1);
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
  }, []);
  useEffect(() => {
    // After the sheet has drawn: the fast days of the next two weeks.
    const t = window.setTimeout(() => setVrats(upcomingVrats(today, 15, place)), 80);
    return () => window.clearTimeout(t);
  }, [today, place]);

  const kept = useMemo(() => loadVratKept(), [rev]);
  const journey = useMemo(() => buildJourney(today, 1), [today, rev]);
  const family = useMemo(() => {
    const out: { id: string; line: string; days: number }[] = [];
    const list = loadTithiYaad();
    for (const e of list) {
      if (!isTithiYaadKnown(e, today, place)) continue;
      const n = nextTithiYaad(e, today, place);
      if (n && n.daysLeft <= 7) out.push({ id: e.id, line: occasionLine(language, e), days: n.daysLeft });
    }
    return { soon: out.sort((a, b) => a.days - b.days).slice(0, 3), count: list.length };
  }, [today, place, language, rev]);

  const todayVrats = vrats?.find((d) => d.date === today)?.vrats ?? [];
  const nextVrat = vrats?.find((d) => d.date > today);
  const todayRec = journey.days[journey.days.length - 1];
  const n = (v: number) => localDigits(language, v);

  return (
    <section data-testid="for-you-today" className="dj-gloss dj-gloss-still rounded-2xl border border-dj-line bg-dj-surface p-3 shadow-sm">
      <h3 className="mb-2 flex items-center gap-2 text-base font-bold" data-card-title="">
        {L('ଆଜି ଆପଣଙ୍କ ପାଇଁ', 'आज आपके लिए', 'For you today')}
        <TwinkleStars seed={7} />
      </h3>

      {/* Festival day: what to do today */}
      <FestivalTodayBlock language={language} place={place} now={now} skipNames={todayVrats.map((v) => v.name.en)} onOpenPuja={onOpenPuja} onOpenShubh={onOpenShubh} />

      {/* Today's greeting, ready to send */}
      <button type="button" data-testid="for-you-sandesh" onClick={onOpenStatus} className="mb-2 flex w-full items-center gap-3 rounded-2xl border border-dj-accent/50 bg-dj-accent/10 p-3 text-left cursor-pointer active:scale-[0.99]">
        <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
          <SevaIcon id="status" className="h-9 w-9" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold leading-tight">{greetingFor(language, now.getHours())}</span>
          <span className="block text-sm text-dj-muted">{dayLine}</span>
          <span className="mt-0.5 block text-xs font-semibold text-dj-accent">
            {L('ଆଜିର ଶୁଭ ବାର୍ତ୍ତା ପ୍ରସ୍ତୁତ · ପଠାନ୍ତୁ', 'आज का शुभ संदेश तैयार है · भेजें', 'Today’s greeting is ready · Send')}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
      </button>

      <div className="space-y-1.5">
        {/* Today's vrat with a tick, or the next one */}
        {todayVrats.map((v) => {
          const on = (kept[today] || []).includes(v.id);
          return (
            <div key={v.id} className="flex min-h-[3rem] items-center gap-3 rounded-xl bg-dj-surface-2 px-3 py-2" data-testid={`for-you-vrat-${v.id}`}>
              <SevaIcon id="festivals" className="h-7 w-7 shrink-0" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block text-xs text-dj-muted">{L('ଆଜି', 'आज', 'Today')}</span>
                <span className="block font-semibold break-words">{v.name[language]}</span>
              </span>
              <button
                type="button"
                aria-pressed={on}
                data-testid={`for-you-tick-${v.id}`}
                onClick={() => toggleVratKept(today, v.id, today)}
                className={`inline-flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
                  on ? 'border-dj-good bg-dj-good/15 text-dj-good' : 'border-dj-line'
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {on ? L('ରଖିଲି', 'रखा', 'Kept') : L('ମୁଁ ରଖିଲି', 'मैंने रखा', 'I kept it')}
              </button>
            </div>
          );
        })}
        {vrats && !todayVrats.length && nextVrat && (
          <button type="button" data-testid="for-you-next-vrat" onClick={openJourney} className={rowClass}>
            <SevaIcon id="festivals" className="h-7 w-7 shrink-0" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block text-xs text-dj-muted">
                {L('ପରବର୍ତ୍ତୀ ବ୍ରତ', 'अगला व्रत', 'Next vrat')} · {shortDate(language, nextVrat.date)} ({whenWords(language, daysBetween(today, nextVrat.date))})
              </span>
              <span className="block font-semibold break-words">{nextVrat.vrats[0].name[language]}</span>
            </span>
          </button>
        )}

        {/* Family Tithi dates of the coming week */}
        {family.soon.map((f) => (
          <button key={f.id} type="button" data-testid={`for-you-family-${f.id}`} onClick={openTithiYaad} className={rowClass}>
            <SevaIcon id="family" className="h-7 w-7 shrink-0" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block font-semibold break-words">{f.line}</span>
              <span className={`block text-xs font-bold ${f.days <= 1 ? 'text-dj-accent' : 'text-dj-muted'}`}>{whenWords(language, f.days)}</span>
            </span>
          </button>
        ))}

        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" data-testid="for-you-open-family" onClick={openTithiYaad} className={`${rowClass} !gap-2`}>
            <SevaIcon id="family" className="h-7 w-7 shrink-0" />
            <span className="min-w-0 text-sm font-semibold leading-tight">
              {family.count ? L('ପରିବାରର ତିଥି', 'परिवार की तिथियाँ', 'Family Tithi dates') : L('ପରିବାରର ତିଥି ଯୋଡ଼ନ୍ତୁ', 'परिवार की तिथि जोड़ें', 'Add family dates')}
            </span>
          </button>
          <button type="button" data-testid="for-you-open-journey" onClick={openJourney} className={`${rowClass} !gap-2`}>
            <SevaIcon id="journey" className="h-7 w-7 shrink-0" />
            <span className="min-w-0 text-sm leading-tight">
              <span className="block font-semibold">{L('ମୋ ଯାତ୍ରା', 'मेरा सफ़र', 'My journey')}</span>
              {journey.streaks.current > 0 ? (
                <span className="block text-xs text-dj-muted" data-testid="for-you-streak">
                  {L(`${n(journey.streaks.current)} ଦିନ ଲଗାତାର`, `${n(journey.streaks.current)} दिन लगातार`, `${n(journey.streaks.current)} days in a row`)}
                </span>
              ) : todayRec && todayRec.japa > 0 ? (
                <span className="block text-xs text-dj-muted">{L(`ଆଜି ${n(todayRec.japa)} ଜପ`, `आज ${n(todayRec.japa)} जप`, `${n(todayRec.japa)} chants today`)}</span>
              ) : null}
            </span>
          </button>
        </div>

        {/* Android app: an optional note every morning */}
        {native && (
          <>
            <button
              type="button"
              aria-pressed={settings.morning}
              data-testid="for-you-morning"
              onClick={() => {
                const next = { ...settings, morning: !settings.morning };
                setSettings(next);
                saveDailyReminderSettings(next);
              }}
              className={rowClass}
            >
              {settings.morning ? <Bell className="h-5 w-5 text-dj-accent" aria-hidden="true" /> : <BellOff className="h-5 w-5 text-dj-muted" aria-hidden="true" />}
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">{L('ପ୍ରତି ସକାଳେ ମନେ ପକାନ୍ତୁ', 'हर सुबह याद दिलाएँ', 'A note every morning')}</span>
                <span className="block text-xs text-dj-muted">
                  {settings.morning ? morningTimeLabel(language, settings.morningTime) : L('ବନ୍ଦ', 'बंद', 'Off')}
                </span>
              </span>
            </button>
            {settings.morning && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar" data-testid="for-you-morning-times">
                {MORNING_TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={settings.morningTime === t}
                    onClick={() => {
                      const next = { ...settings, morningTime: t };
                      setSettings(next);
                      saveDailyReminderSettings(next);
                    }}
                    className={`min-h-[2.75rem] shrink-0 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
                      settings.morningTime === t ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface'
                    }`}
                  >
                    {morningTimeLabel(language, t)}
                  </button>
                ))}
              </div>
            )}
            <ReminderPermissionCard show={settings.morning} />
          </>
        )}
      </div>
    </section>
  );
};
