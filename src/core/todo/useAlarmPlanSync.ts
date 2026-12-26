// Android app only: renews the Planner's alarm plan while another page is open: some seconds after the app
// opens, on leaving the Planner, on a new day, and when the city or the language changes.
import { useEffect, useRef } from 'react';
import { LOCATION_CHANGED_EVENT } from '../geo/mobileLocationService';
import { hasNativeAlarms } from './nativeAlarms';

export function useAlarmPlanSync(plannerOpen: boolean, language: 'or' | 'hi' | 'en', formatTime: (time: string) => string): void {
  const words = useRef({ language, formatTime });
  words.current = { language, formatTime };

  const wasOpen = useRef(false);

  useEffect(() => {
    if (plannerOpen) wasOpen.current = true;
    if (plannerOpen || !hasNativeAlarms()) return;
    let timer = 0;
    let gone = false;
    let day = '';
    const later = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // The Planner's rules are no part of the first file of the app
        void import('./alarmSync').then((m) => {
          if (gone) return;
          m.renewAlarmPlan(words.current.language, words.current.formatTime);
          day = new Date().toDateString();
        });
      }, ms);
    };
    // Just left the Planner: its last change goes out at once
    later(wasOpen.current ? 300 : 5000);
    const onPlace = () => later(1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && new Date().toDateString() !== day) later(3000);
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, onPlace);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.removeEventListener(LOCATION_CHANGED_EVENT, onPlace);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [plannerOpen, language]);
}
