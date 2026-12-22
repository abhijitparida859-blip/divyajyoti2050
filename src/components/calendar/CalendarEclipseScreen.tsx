// Solar and lunar eclipses of a year as seen from the user's place (core/panjika/eclipse_engine.ts).
import React, { useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { calculateEclipsesForYear } from '../../core/panjika/eclipse_engine';
import { PANJIKA_MAX_YEAR, PANJIKA_MIN_YEAR } from '../../core/panjika/odia_calendar_engine';
import { awayLabel, DayTag } from './CalendarDayCard';
import { daysFrom } from './CalendarDayRows';
import { cardClass, rowButtonClass, Stepper } from './calendarUi';
import { MONTH_NAMES, pickTri, type CalendarPlace } from './calendarShared';

interface Props {
  place: CalendarPlace;
  placeLabel: string;
  year: number;
  today: Date;
  onSelectDate: (date: Date) => void;
}

/** Simple drawing: the covered Sun, or the Moon in the Earth's shadow. */
const EclipseArt: React.FC<{ solar: boolean }> = ({ solar }) => (
  <svg viewBox="0 0 48 48" className="h-14 w-14 shrink-0" aria-hidden="true">
    <rect width="48" height="48" rx="14" fill="#0b1026" />
    {solar ? (
      <>
        <circle cx="24" cy="24" r="14" fill="#ffd35a" />
        <circle cx="24" cy="24" r="17" fill="none" stroke="#ffb13d" strokeOpacity="0.5" strokeWidth="2" />
        <circle cx="29" cy="21" r="13" fill="#0b1026" />
      </>
    ) : (
      <>
        <circle cx="24" cy="24" r="14" fill="#f3ead2" />
        <path d="M24 10a14 14 0 0 1 0 28 18 18 0 0 0 0-28Z" fill="#b4532a" />
        <circle cx="19" cy="19" r="2" fill="#d8cba8" />
        <circle cx="16" cy="27" r="1.6" fill="#d8cba8" />
      </>
    )}
  </svg>
);

export const CalendarEclipseScreen: React.FC<Props> = ({ place, placeLabel, year: startYear, today, onSelectDate }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  // Late in the year, when its eclipses are over, the next year's list is the useful one
  const [year, setYear] = useState(() => {
    if (startYear !== today.getFullYear() || startYear >= PANJIKA_MAX_YEAR) return startYear;
    const ahead = calculateEclipsesForYear(startYear, place.lat, place.lon).some((e) => new Date(`${e.dateStr}T23:59:59`) >= today);
    return ahead ? startYear : startYear + 1;
  });
  const list = useMemo(
    () => calculateEclipsesForYear(year, place.lat, place.lon, place.editionId === 'amanta_west_south'),
    [year, place.lat, place.lon, place.editionId]
  );
  const pick = (or?: string, hi?: string, en?: string) => (language === 'or' ? or : language === 'hi' ? hi || en || or : en || or) || '';

  return (
    <div className="space-y-3" data-testid="eclipses-panel">
      <Stepper
        testId="eclipse-year"
        title={formatNumber(year)}
        prevLabel={L('ପୂର୍ବ ବର୍ଷ', 'पिछला साल', 'Previous year')}
        nextLabel={L('ପରବର୍ଷ', 'अगला साल', 'Next year')}
        canPrev={year > PANJIKA_MIN_YEAR}
        canNext={year < PANJIKA_MAX_YEAR}
        onPrev={() => setYear(year - 1)}
        onNext={() => setYear(year + 1)}
      />
      <p className="text-sm leading-snug text-dj-muted">
        {L(
          `"ଦେଖାଯିବ କି ନାହିଁ" ଏବଂ ଦେଖାଯାଉଥିବା ସୂର୍ଯ୍ୟ ଗ୍ରହଣର ସମୟ ${placeLabel} ପାଇଁ ଗଣନା ହୋଇଛି। ଚନ୍ଦ୍ର ଗ୍ରହଣର ସମୟ ସାରା ଭାରତରେ ସମାନ। ଉପଛାୟା ଚନ୍ଦ୍ର ଗ୍ରହଣ ଏହି ସୂଚୀରେ ନାହିଁ, କାରଣ ସେଥିରେ ସୂତକ ଲାଗେ ନାହିଁ।`,
          `"दिखेगा या नहीं" और दिखने वाले सूर्य ग्रहण का समय ${placeLabel} के लिए निकाला गया है। चंद्र ग्रहण का समय पूरे भारत में एक ही होता है। उपच्छाया चंद्र ग्रहण इस सूची में नहीं है, क्योंकि उसमें सूतक नहीं लगता।`,
          `"Visible or not", and the times of a solar eclipse you can see, are worked out for ${placeLabel}. A lunar eclipse has the same times all over India. Penumbral lunar eclipses are not listed, because no Sutak is kept for them.`
        )}
      </p>
      {list.length === 0 && (
        <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">
          {L(`${formatNumber(year)}ରେ କୌଣସି ଗ୍ରହଣ ନାହିଁ।`, `${formatNumber(year)} में कोई ग्रहण नहीं है।`, `No eclipse in ${year}.`)}
        </p>
      )}
      {list.map((e) => {
        const [y, m, d] = e.dateStr.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        const times: Array<[string, string]> = [
          [L('ସ୍ପର୍ଶ (ଆରମ୍ଭ)', 'स्पर्श (शुरू)', 'Begins (Sparsha)'), pick(e.sparshaTime, e.sparshaTimeHi, e.sparshaTimeEn)],
          [L('ମଧ୍ୟ', 'मध्य', 'Middle'), pick(e.madhyaTime, e.madhyaTimeHi, e.madhyaTimeEn)],
          [L('ମୋକ୍ଷ (ଶେଷ)', 'मोक्ष (समाप्त)', 'Ends (Moksha)'), pick(e.mokshaTime, e.mokshaTimeHi, e.mokshaTimeEn)],
        ];
        const sutak = pick(e.pakatyagaTime, e.pakatyagaTimeHi, e.pakatyagaTimeEn);
        return (
          <article key={e.id} data-testid="eclipse-card" className={cardClass}>
            <div className="flex items-start gap-3">
              <EclipseArt solar={e.type === 'solar'} />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold leading-tight">{pick(e.typeOr, e.typeHi, e.typeEn)}</h3>
                <p className="text-sm text-dj-muted">{pick(e.subTypeOr, e.subTypeHi, e.subTypeEn)}</p>
                <p className="mt-0.5 text-base font-semibold leading-snug">
                  {formatNumber(d)} {MONTH_NAMES[language][m - 1]} {formatNumber(y)}{' '}
                  <span className="text-sm font-normal text-dj-muted">· {awayLabel(language, formatNumber, daysFrom(today, date))}</span>
                </p>
                <p className="text-sm text-dj-muted">{pick(e.tithiOr, e.tithiHi, e.tithiEn)}</p>
                <p className="mt-1">
                  {e.visibleInOdisha ? (
                    <DayTag tone="good"><Eye className="inline h-3.5 w-3.5 -mt-0.5" aria-hidden="true" /> {L('ଏଠାରେ ଦେଖାଯିବ', 'यहाँ दिखेगा', 'Visible here')}</DayTag>
                  ) : (
                    <DayTag tone="info"><EyeOff className="inline h-3.5 w-3.5 -mt-0.5" aria-hidden="true" /> {L('ଏଠାରେ ଦେଖାଯିବ ନାହିଁ', 'यहाँ नहीं दिखेगा', 'Not visible here')}</DayTag>
                  )}
                </p>
              </div>
            </div>
            {e.visibleInOdisha && e.hereEn && (
              <p data-testid="eclipse-here" className="mt-2 text-sm font-semibold leading-snug">{pick(e.hereOr, e.hereHi, e.hereEn)}</p>
            )}
            {!e.visibleInOdisha && e.type === 'solar' && (
              <p className="mt-2 text-sm leading-snug text-dj-muted">
                {L('ତଳ ସମୟ ସାରା ପୃଥିବୀ ପାଇଁ (ଭାରତୀୟ ସମୟରେ)।', 'नीचे के समय पूरी पृथ्वी के लिए हैं (भारतीय समय में)।', 'The times below are for the whole Earth (in Indian time).')}
              </p>
            )}
            <dl className="mt-3 space-y-1 rounded-2xl bg-dj-surface-2 px-3 py-2 text-sm">
              {times.map(([name, value]) => (
                <div key={name} className="flex flex-wrap justify-between gap-x-3">
                  <dt className="text-dj-muted">{name}</dt>
                  <dd className="font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
              {sutak && (
                <div className="border-t border-dj-line pt-1">
                  <dt className="text-dj-muted">{L('ସୂତକ / ପାକତ୍ୟାଗ', 'सूतक / पाकत्याग', 'Sutak / Pakatyaga')}</dt>
                  <dd className="font-semibold leading-snug">{sutak}</dd>
                </div>
              )}
            </dl>
            {e.visibleInOdisha && <p className="mt-2 text-sm leading-snug text-dj-muted">{pick(e.guidelinesOr, e.guidelinesHi, e.guidelinesEn)}</p>}
            <button type="button" onClick={() => onSelectDate(date)} className={`${rowButtonClass} mt-2 w-full text-dj-accent`}>
              {L('କ୍ୟାଲେଣ୍ଡରରେ ଏହି ଦିନ ଦେଖନ୍ତୁ', 'कैलेंडर में यह दिन देखें', 'See this day in the calendar')}
            </button>
          </article>
        );
      })}
    </div>
  );
};
