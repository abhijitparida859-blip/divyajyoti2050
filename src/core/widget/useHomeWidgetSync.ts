// Android app only: sends the home screen widget its days a few seconds after the app opens,
// again when the city or the language changes, and when the app comes back on a new day.
import { useEffect, useRef } from 'react';
import { LOCATION_CHANGED_EVENT } from '../geo/mobileLocationService';
import { dailyPlace, dateKey, type Lang } from '../daily/dailyCommon';
import { buildWidgetPayload, widgetBridge, type WidgetWords } from './homeWidget';

export function useHomeWidgetSync(language: Lang, words: WidgetWords): void {
  const ref = useRef({ language, words });
  ref.current = { language, words };

  useEffect(() => {
    if (!widgetBridge()) return;
    let timer = 0;
    let lastDay = '';
    const run = () => {
      const bridge = widgetBridge();
      if (!bridge?.setDays) return;
      const now = new Date();
      const today = { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
      try {
        const payload = buildWidgetPayload(dailyPlace(), today, ref.current.language, ref.current.words);
        bridge.setDays(JSON.stringify(payload));
        lastDay = dateKey(now);
      } catch {
        // The widget keeps what it had; it asks to open the app when its days run out.
      }
    };
    const later = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, ms);
    };
    later(7000);
    const onChange = () => later(1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && dateKey(new Date()) !== lastDay) later(3000);
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, onChange);
    window.addEventListener('dj-widget-refresh', onChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(LOCATION_CHANGED_EVENT, onChange);
      window.removeEventListener('dj-widget-refresh', onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (widgetBridge()) window.setTimeout(() => window.dispatchEvent(new Event('dj-widget-refresh')), 300);
  }, [language]);
}
