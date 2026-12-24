// Android app only: keeps the home screen widget right. A few seconds after the app opens it sends
// the coming days, unless the phone still holds enough of them for this place, tradition, language
// and build. A change of place, tradition or language sends today and tomorrow at once and the rest
// a day at a time while the app is idle; a change of colours sends only the colours.
import { useEffect, useRef } from 'react';
import {
  LOCATION_CHANGED_EVENT,
  PANJIKA_EDITION_CHANGED_EVENT,
  getSavedUserLocation,
  isSavedLocationGuess,
} from '../geo/mobileLocationService';
import { getIstCivilDateParts, type CivilDateParts } from '../astronomy/istTime';
import { dailyPlace, placeKey, type Lang } from '../daily/dailyCommon';
import { APPEARANCE_CHANGED_EVENT } from '../ui/appearance';
import {
  WIDGET_DATA_VERSION,
  widgetBridge,
  widgetInfo,
  widgetListIsFresh,
  widgetNeedsPlace,
  widgetPayloadMaker,
  type WidgetWords,
} from './homeWidget';
import { WIDGET_LOOK_EVENT, widgetLookJson } from './widgetLook';

/** Name of the built script: it changes with every build, so an update of the engine is sent anew. */
function buildTag(): string {
  try {
    return (document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '').split('/').pop() ?? '';
  } catch {
    return '';
  }
}

const dayId = (p: CivilDateParts) => p.year * 10000 + p.month * 100 + p.day;

/** Runs `job` when the page has nothing else to do; at the latest after a second. */
function whenIdle(job: () => void): () => void {
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(job, { timeout: 1000 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(job, 40);
  return () => window.clearTimeout(id);
}

export function useHomeWidgetSync(language: Lang, words: WidgetWords): void {
  const ref = useRef({ language, words });
  ref.current = { language, words };
  const kick = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!widgetBridge()) return;
    let timer = 0;
    let stopIdle: (() => void) | null = null;
    let lastDay = 0;
    let waiting = false;
    /** Works out all the days that are still missing and sends them; null when nothing is missing. */
    let finish: (() => void) | null = null;

    const run = () => {
      window.clearTimeout(timer);
      stopIdle?.();
      finish = null;
      waiting = false;
      const bridge = widgetBridge();
      if (!bridge) return;
      try {
        const { language: lang, words: w } = ref.current;
        const today = getIstCivilDateParts(new Date());
        lastDay = dayId(today);
        bridge.setLook?.(widgetLookJson());
        const saved = getSavedUserLocation();
        // No place, or only the stand-in of the first launch: no times that could be taken for the user's
        if (!saved || isSavedLocationGuess()) {
          bridge.setDays(JSON.stringify(widgetNeedsPlace(lang, 'no-place')));
          return;
        }
        const place = dailyPlace();
        const sig = [WIDGET_DATA_VERSION, lang, placeKey(place), place.name[lang], buildTag()].join('|');
        const info = widgetInfo(bridge);
        if (widgetListIsFresh(info, sig, today)) return; // setLook has drawn it again
        const maker = widgetPayloadMaker(place, today, lang, w, undefined, sig);
        const send = () => bridge.setDays(JSON.stringify(maker.payload()));
        if (info?.sig !== sig) {
          // Another place or language: the old list must not stay while the new one is worked out
          maker.step();
          maker.step();
          send();
        }
        finish = () => {
          finish = null;
          stopIdle?.();
          try {
            while (!maker.step());
            send();
          } catch {
            /* the widget keeps what it has */
          }
        };
        const next = () => {
          try {
            if (maker.step()) {
              finish = null;
              send();
            } else stopIdle = whenIdle(next);
          } catch {
            finish = null;
          }
        };
        stopIdle = whenIdle(next);
      } catch {
        // The widget keeps what it had; it asks to open the app when its days run out.
      }
    };
    const later = (ms: number) => {
      window.clearTimeout(timer);
      waiting = true;
      timer = window.setTimeout(run, ms);
    };
    later(5000);
    const onChange = () => later(400);
    const onLook = () => {
      try {
        widgetBridge()?.setLook?.(widgetLookJson());
      } catch {
        /* the old colours stay */
      }
    };
    const onVisible = () => {
      // Closed right after a change of place: send every day before the app sleeps (nobody sees it work)
      if (document.visibilityState === 'hidden') {
        if (waiting) run();
        finish?.();
      } else if (dayId(getIstCivilDateParts(new Date())) !== lastDay) later(3000);
    };
    kick.current = onChange;
    window.addEventListener(LOCATION_CHANGED_EVENT, onChange);
    window.addEventListener(PANJIKA_EDITION_CHANGED_EVENT, onChange);
    window.addEventListener(APPEARANCE_CHANGED_EVENT, onLook);
    window.addEventListener(WIDGET_LOOK_EVENT, onLook);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      stopIdle?.();
      kick.current = null;
      window.removeEventListener(LOCATION_CHANGED_EVENT, onChange);
      window.removeEventListener(PANJIKA_EDITION_CHANGED_EVENT, onChange);
      window.removeEventListener(APPEARANCE_CHANGED_EVENT, onLook);
      window.removeEventListener(WIDGET_LOOK_EVENT, onLook);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else kick.current?.();
  }, [language]);
}
