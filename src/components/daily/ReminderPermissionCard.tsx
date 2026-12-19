// Shown in the Android app only, when reminders are wanted but the phone does not let the app show
// notifications: one line and one button that opens the phone's own permission prompt.
import React, { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { askNotificationPermission, hasNativeReminders, remindersAllowed } from '../../core/daily/dailyReminders';

export const ReminderPermissionCard: React.FC<{ show: boolean }> = ({ show }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    if (!hasNativeReminders()) return;
    const check = () => setAllowed(remindersAllowed());
    check();
    // The phone's prompt or settings screen returns here.
    const onVis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVis);
    const w = window as unknown as { __djOnAlarmStatus?: () => void };
    const prev = w.__djOnAlarmStatus;
    w.__djOnAlarmStatus = () => {
      prev?.();
      check();
    };
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      w.__djOnAlarmStatus = prev;
    };
  }, []);
  if (!show || allowed || !hasNativeReminders()) return null;
  return (
    <section data-testid="reminder-permission" className="flex items-center gap-3 rounded-2xl border border-dj-accent/60 bg-dj-surface p-3">
      <BellRing className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
      <p className="flex-1 text-sm">
        {L('ମନେ ପକାଇବା ପାଇଁ ଫୋନରେ ସୂଚନା ଚାଲୁ କରନ୍ତୁ।', 'याद दिलाने के लिए फ़ोन में सूचनाएँ चालू करें।', 'Turn on notifications so the reminders can reach you.')}
      </p>
      <button
        type="button"
        data-testid="reminder-permission-btn"
        onClick={askNotificationPermission}
        className="min-h-[2.75rem] shrink-0 rounded-xl bg-dj-accent px-3 text-sm font-bold text-dj-on-accent cursor-pointer"
      >
        {L('ଚାଲୁ କରନ୍ତୁ', 'चालू करें', 'Turn on')}
      </button>
    </section>
  );
};
