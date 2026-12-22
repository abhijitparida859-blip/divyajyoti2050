// The switches of the gentle Android reminders, drawn once: in "For you today" (morning note) and
// on Settings → Notifications (both). One saved setting, so a change in one place shows in the other.
import React, { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { DAILY_DATA_CHANGED_EVENT } from '../../core/daily/dailyCommon';
import { MORNING_TIMES, loadDailyReminderSettings, morningTimeLabel, saveDailyReminderSettings, type DailyReminderSettings } from '../../core/daily/dailyReminders';

const rowClass = 'flex min-h-[3rem] w-full items-center gap-3 rounded-xl bg-dj-surface-2 px-3 py-2 text-left cursor-pointer active:scale-[0.99]';

/** The saved reminder settings, kept in step with every other switch on screen. */
export function useReminderSettings(): [DailyReminderSettings, (patch: Partial<DailyReminderSettings>) => void] {
  const [s, setS] = useState(loadDailyReminderSettings);
  useEffect(() => {
    const onChange = () => setS(loadDailyReminderSettings());
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
  }, []);
  return [
    s,
    (patch) => {
      const next = { ...loadDailyReminderSettings(), ...patch };
      setS(next);
      saveDailyReminderSettings(next);
    },
  ];
}

const Knob: React.FC<{ on: boolean }> = ({ on }) => (
  <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-dj-accent' : 'bg-dj-line'}`}>
    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-6' : 'left-1'}`} />
  </span>
);

/** `noTimes`: the time is picked elsewhere on the same page (Settings has the Sun for it). */
export const MorningNoteSwitch: React.FC<{ testId: string; noTimes?: boolean }> = ({ testId, noTimes }) => {
  const { language } = useI18n();
  const [s, save] = useReminderSettings();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <>
      <button type="button" role="switch" aria-checked={s.morning} data-testid={testId} onClick={() => save({ morning: !s.morning })} className={rowClass}>
        {s.morning ? <Bell className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" /> : <BellOff className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />}
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">{L('ପ୍ରତି ସକାଳେ ମନେ ପକାନ୍ତୁ', 'हर सुबह याद दिलाएँ', 'A note every morning')}</span>
          <span className="block text-xs text-dj-muted">{s.morning ? morningTimeLabel(language, s.morningTime) : L('ବନ୍ଦ', 'बंद', 'Off')}</span>
        </span>
        <Knob on={s.morning} />
      </button>
      {s.morning && !noTimes && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar" data-testid={`${testId}-times`}>
          {MORNING_TIMES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={s.morningTime === t}
              onClick={() => save({ morningTime: t })}
              className={`min-h-[2.75rem] shrink-0 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
                s.morningTime === t ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface'
              }`}
            >
              {morningTimeLabel(language, t)}
            </button>
          ))}
        </div>
      )}
    </>
  );
};

export const FamilyDatesSwitch: React.FC<{ testId: string }> = ({ testId }) => {
  const { language } = useI18n();
  const [s, save] = useReminderSettings();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <button type="button" role="switch" aria-checked={s.family} data-testid={testId} onClick={() => save({ family: !s.family })} className={rowClass}>
      {s.family ? <Bell className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" /> : <BellOff className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />}
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold">{L('ପରିବାର ତିଥି ମନେ ପକାନ୍ତୁ', 'परिवार की तिथि याद दिलाएँ', 'Remind me of family dates')}</span>
        <span className="block text-xs text-dj-muted">
          {s.family ? L('୭ ଦିନ ଆଗରୁ, ପୂର୍ବ ସନ୍ଧ୍ୟାରେ ଓ ସେହି ସକାଳେ', '७ दिन पहले, पिछली शाम और उसी सुबह', '7 days before, the evening before and that morning') : L('ବନ୍ଦ', 'बंद', 'Off')}
        </span>
      </span>
      <Knob on={s.family} />
    </button>
  );
};
