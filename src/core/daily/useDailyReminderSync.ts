// Android app only: keeps the gentle reminders planned. A few seconds after the app opens (never
// while the welcome screen or the first page is drawing) it works out any Family Tithi date that is
// not known yet, one at a time, then sends the list to the phone. It sends again when the family
// list, a vrat tick, the reminder setting, the city or the language changes, and when the app comes
// back to the front on a new day.
import { useEffect, useRef } from 'react';
import { LOCATION_CHANGED_EVENT } from '../geo/mobileLocationService';
import { isTithiYaadKnown, loadTithiYaad, nextTithiYaad } from '../family/tithiYaad';
import { DAILY_DATA_CHANGED_EVENT, type Lang, dailyPlace, dateKey } from './dailyCommon';
import { hasNativeReminders, syncDailyReminders } from './dailyReminders';
import { RINGTONE_CHANGED_EVENT } from '../audio/sacredRingtoneEngine';

export function useDailyReminderSync(language: Lang): void {
  const langRef = useRef(language);
  langRef.current = language;

  useEffect(() => {
    if (!hasNativeReminders()) return;
    let timer = 0;
    let stop = false;
    let lastDay = '';

    const run = () => {
      if (stop) return;
      const today = dateKey(new Date());
      const place = dailyPlace();
      const missing = loadTithiYaad().filter((e) => e.remind && !isTithiYaadKnown(e, today, place));
      if (missing.length) {
        // One entry per step, so the page stays smooth.
        nextTithiYaad(missing[0], today, place);
        timer = window.setTimeout(run, 250);
        return;
      }
      lastDay = today;
      void syncDailyReminders(langRef.current);
    };
    const later = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, ms);
    };

    later(6000);
    const onChange = () => later(800);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && dateKey(new Date()) !== lastDay) later(3000);
    };
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
    window.addEventListener(LOCATION_CHANGED_EVENT, onChange);
    window.addEventListener(RINGTONE_CHANGED_EVENT, onChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop = true;
      window.clearTimeout(timer);
      window.removeEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
      window.removeEventListener(LOCATION_CHANGED_EVENT, onChange);
      window.removeEventListener(RINGTONE_CHANGED_EVENT, onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // A new language: the same reminders in the new words.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (hasNativeReminders()) window.setTimeout(() => void syncDailyReminders(language), 500);
  }, [language]);
}
