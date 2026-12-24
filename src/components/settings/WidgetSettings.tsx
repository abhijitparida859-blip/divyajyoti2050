// Settings → Colours and text → Home screen widget: a small picture of it with today's own values,
// its colours, the extra lines, and the way onto the home screen. The widget itself lives in the
// Android app (core/widget/, native/android/java/PanchangWidget.java).
import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { MoonPhase } from '../common/MoonPhase';
import { dailyPlace } from '../../core/daily/dailyCommon';
import { getSavedUserLocation, isSavedLocationGuess } from '../../core/geo/mobileLocationService';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { buildWidgetPayload, widgetBridge, widgetInfo, widgetNeedsPlace, widgetNow } from '../../core/widget/homeWidget';
import { loadWidgetLook, saveWidgetLook, type WidgetColours, type WidgetExtra } from '../../core/widget/widgetLook';

type Tri = { or: string; hi: string; en: string };

const COLOURS: { id: WidgetColours; label: Tri }[] = [
  { id: 'app', label: { or: 'ଆପ୍ ଭଳି ରଙ୍ଗ', hi: 'ऐप जैसा रंग', en: 'Like the app' } },
  { id: 'phone', label: { or: 'ଫୋନ୍ ଭଳି (ଆଲୁଅ / ଗାଢ଼)', hi: 'फ़ोन जैसा (हल्का / गहरा)', en: 'Like the phone (light / dark)' } },
];
const EXTRAS: { id: WidgetExtra; label: Tri }[] = [
  { id: 'fest', label: { or: 'ପର୍ବ ଓ ବ୍ରତ', hi: 'पर्व और व्रत', en: 'Festivals and vrats' } },
  { id: 'sun', label: { or: 'ସୂର୍ଯ୍ୟୋଦୟ ଓ ସୂର୍ଯ୍ୟାସ୍ତ', hi: 'सूर्योदय और सूर्यास्त', en: 'Sunrise and sunset' } },
  { id: 'nak', label: { or: 'ନକ୍ଷତ୍ର', hi: 'नक्षत्र', en: 'Nakshatra' } },
];
const chip = (on: boolean) =>
  `min-h-[2.75rem] cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold leading-snug ${on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-bg text-dj-text'}`;

export const WidgetSettings: React.FC = () => {
  const { language, tTithiFromKey, tNakshatra, formatTime, formatNumber } = useI18n();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);
  const [look, setLook] = useState(loadWidgetLook);
  const [info, setInfo] = useState(() => widgetInfo());
  const inApp = widgetBridge() !== null;

  // Back from the phone's own "add" window, or from the home screen: count the widgets again
  useEffect(() => {
    if (!inApp) return;
    const count = () => setInfo(widgetInfo());
    const id = window.setInterval(count, 2000);
    return () => window.clearInterval(id);
  }, [inApp]);

  const payload = useMemo(() => {
    if (!getSavedUserLocation() || isSavedLocationGuess()) return widgetNeedsPlace(language);
    return buildWidgetPayload(dailyPlace(), getIstCivilDateParts(new Date()), language, { tTithiFromKey, tNakshatra, formatTime, formatNumber }, 2);
    // The words change only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);
  const now = widgetNow(payload, Date.now());

  return (
    <>
      <div data-testid="settings-widget-picture" className="space-y-1.5 rounded-[1.4rem] border border-dj-accent/50 bg-dj-surface-2 px-4 py-3">
        {now ? (
          <>
            <p className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-bold text-dj-accent">{now.head}</span>
              <span className="min-w-0 truncate text-dj-muted">{now.place}</span>
            </p>
            <div className="flex items-center gap-3">
              <MoonPhase tithi={now.tithiNo} size={40} />
              <div className="min-w-0">
                <p className="text-lg font-bold leading-snug">{now.tithi}</p>
                <p className="text-sm leading-snug text-dj-muted">{now.until}</p>
              </div>
            </div>
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl bg-dj-bad/15 px-3 py-1.5 text-sm font-bold">
              <span className="text-dj-bad">{now.rahuLabel}</span>
              <span>{now.rahu}</span>
            </p>
            {look.fest && now.fest && <p className="text-sm font-semibold leading-snug text-dj-accent-2">{now.fest}</p>}
            {look.nak && <p className="text-xs leading-snug text-dj-muted">{now.nakshatra}</p>}
            {look.sun && <p className="text-xs leading-snug text-dj-muted">{now.sun}</p>}
          </>
        ) : (
          <p className="py-3 text-center text-base font-semibold leading-snug">{payload.need ?? payload.stale}</p>
        )}
      </div>
      <p className="text-sm leading-snug text-dj-muted">
        {pick({
          or: 'ଛୋଟ ଆକାରରେ କେବଳ ତିଥି ଓ ରାହୁ କାଳ ଦେଖାଯାଏ, ବଡ଼ରେ ଅଧିକ।',
          hi: 'छोटे आकार में सिर्फ़ तिथि और राहु काल दिखते हैं, बड़े में ज़्यादा।',
          en: 'A small widget shows only the Tithi and Rahu Kaal, a large one more.',
        })}
      </p>

      <div className="grid grid-cols-2 gap-2">
        {COLOURS.map((c) => (
          <button key={c.id} type="button" data-testid={`settings-widget-colours-${c.id}`} aria-pressed={look.colours === c.id} onClick={() => setLook(saveWidgetLook({ colours: c.id }))} className={chip(look.colours === c.id)}>
            {pick(c.label)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {EXTRAS.map((x) => (
          <button key={x.id} type="button" role="switch" data-testid={`settings-widget-show-${x.id}`} aria-checked={look[x.id]} onClick={() => setLook(saveWidgetLook({ [x.id]: !look[x.id] }))} className={`inline-flex items-center gap-1.5 ${chip(look[x.id])}`}>
            {look[x.id] ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
            {pick(x.label)}
          </button>
        ))}
      </div>

      {!inApp ? (
        <p data-testid="settings-widget-web" className="text-sm leading-snug">
          {pick({ or: 'ୱିଜେଟ୍ କେବଳ Android ଆପ୍‌ରେ ମିଳେ।', hi: 'विजेट सिर्फ़ Android ऐप में मिलता है।', en: 'The widget comes only with the Android app.' })}
        </p>
      ) : (
        <>
          {info && info.count > 0 && (
            <p data-testid="settings-widget-on" className="text-sm font-semibold text-dj-good">
              {pick({ or: 'ୱିଜେଟ୍ ହୋମ୍ ସ୍କ୍ରିନ୍‌ରେ ଲାଗିଛି', hi: 'विजेट होम स्क्रीन पर लगा है', en: 'The widget is on your home screen' })}
            </p>
          )}
          {info?.canPin && info.count === 0 && (
            <button type="button" data-testid="settings-widget-pin" onClick={() => widgetBridge()?.pin?.()} className="min-h-[3rem] w-full cursor-pointer rounded-xl bg-dj-accent px-3 text-base font-semibold text-dj-on-accent">
              {pick({ or: 'ହୋମ୍ ସ୍କ୍ରିନ୍‌ରେ ଲଗାନ୍ତୁ', hi: 'होम स्क्रीन पर लगाएँ', en: 'Put it on the home screen' })}
            </button>
          )}
          <p className="text-sm leading-snug text-dj-muted">
            {pick({
              or: 'ନିଜେ ଲଗାଇବାକୁ: ହୋମ୍ ସ୍କ୍ରିନ୍‌ର ଖାଲି ଜାଗା ଦବାଇ ରଖନ୍ତୁ, “ୱିଜେଟ୍” ବାଛନ୍ତୁ, ତା’ପରେ DivyaJyoti। ଆକାର ବଦଳାଇବାକୁ ୱିଜେଟ୍‌କୁ ଦବାଇ ରଖି ଧାର ଟାଣନ୍ତୁ।',
              hi: 'खुद लगाने के लिए: होम स्क्रीन की खाली जगह दबाए रखें, “विजेट” चुनें, फिर DivyaJyoti। आकार बदलने के लिए विजेट को दबाए रखकर किनारा खींचें।',
              en: 'To add it yourself: press and hold an empty part of the home screen, pick “Widgets”, then DivyaJyoti. To change its size, press and hold the widget and drag an edge.',
            })}
          </p>
        </>
      )}
    </>
  );
};
