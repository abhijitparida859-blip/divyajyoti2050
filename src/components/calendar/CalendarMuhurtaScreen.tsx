// Auspicious days: the list of a month by kind of work, and the finder for the user's own Rashi
// and Nakshatra (todo/MuhurtaFinderPanel, shared with the Planner).
import React, { useEffect, useMemo, useState } from 'react';
import { FlowBook } from '../book/FlowBook';
import { CalendarPlus, Heart, Mail } from 'lucide-react';
import { openVivahStudio } from '../../core/ui/vivahStudio';
import { useI18n } from '../../localization/i18n';
import type { ShubhaMuhurta } from '../../core/panjika/odia_calendar_engine';
import { MuhurtaFinderPanel } from '../todo/MuhurtaFinderPanel';
import { Chips, rowButtonClass, Segments, Stepper } from './calendarUi';
import { addToCalendar, buildMonth, clampMonthIndex, MAX_MONTH_INDEX, MIN_MONTH_INDEX, MONTH_NAMES, monthIndex, monthOf, pickTri, WEEKDAY_SHORT, type CalendarPlace, type MonthData, type Tri } from './calendarShared';

const isoDay = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

type Kind = 'all' | ShubhaMuhurta['type'];
const KINDS: ReadonlyArray<{ id: Kind; label: Tri }> = [
  { id: 'all', label: { or: 'ସବୁ', hi: 'सभी', en: 'All' } },
  { id: 'vivaha', label: { or: 'ବିବାହ', hi: 'विवाह', en: 'Marriage' } },
  { id: 'gruhapravesha', label: { or: 'ଗୃହପ୍ରବେଶ', hi: 'गृह प्रवेश', en: 'Housewarming' } },
  { id: 'vahana', label: { or: 'ଗାଡ଼ି କିଣା', hi: 'वाहन खरीद', en: 'Vehicle' } },
  { id: 'vyavasaya', label: { or: 'ବ୍ୟବସାୟ ଆରମ୍ଭ', hi: 'व्यापार आरंभ', en: 'Business' } },
  { id: 'bhoomipuja', label: { or: 'ଭୂମି ପୂଜା', hi: 'भूमि पूजन', en: 'Bhoomi Puja' } },
  { id: 'bratopanayana', label: { or: 'ବ୍ରତଘର (ଉପନୟନ)', hi: 'उपनयन (जनेऊ)', en: 'Sacred thread' } },
  { id: 'namakarana', label: { or: 'ନାମକରଣ', hi: 'नामकरण', en: 'Naming' } },
];

interface Props {
  place: CalendarPlace;
  placeLabel: string;
  index: number;
  monthAt: (index: number) => MonthData | undefined;
  today: Date;
  onSelectDate: (date: Date) => void;
  onOpenMilan: () => void;
}

export const CalendarMuhurtaScreen: React.FC<Props> = ({ place, placeLabel, index: start, monthAt, today, onSelectDate, onOpenMilan }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const pick = (or?: string, hi?: string, en?: string) => (language === 'or' ? or : language === 'hi' ? hi || en || or : en || or) || '';
  const [part, setPart] = useState<'month' | 'mine'>('month');
  const [index, setIndex] = useState(start);
  const [kind, setKind] = useState<Kind>('all');
  const [data, setData] = useState<MonthData | undefined>(() => monthAt(start));

  useEffect(() => {
    const ready = monthAt(index);
    if (ready) {
      setData(ready);
      return;
    }
    setData(undefined);
    const t = window.setTimeout(() => setData(buildMonth(place, index)), 30);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, place.lat, place.lon, place.editionId, place.stateEn]);

  const { year, month } = monthOf(index);
  const all = useMemo(() => (data?.muhurtas || []).filter((m) => kind === 'all' || m.type === kind), [data, kind]);
  // This month: days that are over are folded away.
  const [showPast, setShowPast] = useState(false);
  const past = all.filter((m) => m.date < today);
  const fold = past.length > 0 && index === monthIndex(today.getFullYear(), today.getMonth()) && !showPast;
  const list = fold ? all.filter((m) => m.date >= today) : all;

  return (
    <div className="space-y-3">
      <Segments
        testId="muhurta-part"
        label={L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}
        value={part}
        onChange={setPart}
        items={[
          { id: 'month', label: L('ମାସର ଶୁଭ ଦିନ', 'महीने के शुभ दिन', 'Good days of the month') },
          { id: 'mine', label: L('ମୋ ରାଶି ପାଇଁ', 'मेरी राशि के लिए', 'For my Rashi') },
        ]}
      />

      {part === 'mine' ? (
        <MuhurtaFinderPanel lat={place.lat} lon={place.lon} cityLabel={placeLabel} defaultYear={year} defaultMonth={month} />
      ) : (
        <>
          <Stepper
            testId="muhurta-month"
            title={`${MONTH_NAMES[language][month]} ${formatNumber(year)}`}
            prevLabel={L('ପୂର୍ବ ମାସ', 'पिछला महीना', 'Previous month')}
            nextLabel={L('ପରମାସ', 'अगला महीना', 'Next month')}
            canPrev={index > MIN_MONTH_INDEX}
            canNext={index < MAX_MONTH_INDEX}
            onPrev={() => setIndex(clampMonthIndex(index - 1))}
            onNext={() => setIndex(clampMonthIndex(index + 1))}
          />
          <Chips
            testId="muhurta-kind"
            label={L('କାମର ପ୍ରକାର', 'काम का प्रकार', 'Kind of work')}
            value={kind}
            onChange={setKind}
            items={KINDS.map((k) => ({ id: k.id, label: k.label[language] }))}
          />
          {fold && (
            <button type="button" data-testid="muhurta-show-past" onClick={() => setShowPast(true)} className={`${rowButtonClass} w-full text-dj-accent`}>
              {L(`ବିତିଯାଇଥିବା ${formatNumber(past.length)}ଟି ମଧ୍ୟ ଦେଖନ୍ତୁ`, `बीते हुए ${formatNumber(past.length)} भी देखें`, `Show ${past.length} that are over`)}
            </button>
          )}
          {!data ? (
            <p className="animate-pulse rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଗଣନା ଚାଲିଛି…', 'गणना चल रही है…', 'Working out…')}</p>
          ) : list.length === 0 ? (
            <p data-testid="muhurta-none" className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm leading-snug text-dj-muted">
              {L(
                'ଏହି ମାସରେ ଏହି କାମ ପାଇଁ (ଆଉ) ଶୁଭ ଦିନ ନାହିଁ। ମଳମାସ, ଖରମାସ ବା ଚାତୁର୍ମାସ୍ୟରେ ଅନେକ ଶୁଭ କାମ ବନ୍ଦ ରହେ।',
                'इस महीने इस काम के लिए (अब) शुभ दिन नहीं है। अधिकमास, खरमास या चातुर्मास में कई शुभ काम नहीं होते।',
                'No (more) good days for this work in this month. Many ceremonies are not held in Adhika Masa, Kharmas or Chaturmasya.'
              )}
            </p>
          ) : (
            <FlowBook
              key={`${index}|${kind}|${showPast}`}
              testId="muhurta-book"
              groupTitle={() => `${MONTH_NAMES[language][month]} ${formatNumber(year)}`}
              items={list.map((m) => {
              const type = pick(m.typeOr, m.typeHi, m.typeEn);
              const time = pick(m.timeWindow, m.timeWindowHi, m.timeWindowEn);
              const rows: Array<[string, string]> = [
                [L('ସମୟ', 'समय', 'Time'), time],
                [L('ଲଗ୍ନ', 'लग्न', 'Lagna'), pick(m.shubhaLagna, m.shubhaLagnaHi, m.shubhaLagnaEn)],
                [L('ତିଥି', 'तिथि', 'Tithi'), pick(m.tithiNameOr, m.tithiNameHi, m.tithiNameEn)],
                [L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), pick(m.nakshatraNameOr, m.nakshatraNameHi, m.nakshatraNameEn)],
              ];
              return { key: m.id, group: 'month', node: (
                <article data-testid="muhurta-card" className={`rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5 ${m.date < today ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="flex w-[3.1rem] shrink-0 flex-col items-center rounded-xl bg-dj-accent/10 px-0.5 py-1.5 text-center text-dj-accent">
                      <span className="text-2xl font-bold leading-none tabular-nums">{formatNumber(m.date.getDate())}</span>
                      <span className="mt-1 text-[0.6875rem] font-semibold leading-tight">{WEEKDAY_SHORT[language][m.date.getDay()]}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold leading-snug">{type}</h3>
                      <p className="text-sm font-semibold leading-snug text-dj-good">{time}</p>
                      <p className="text-sm leading-snug">
                        {rows.slice(1).map(([k, v], i) => (
                          <React.Fragment key={k}>
                            {i > 0 && ' · '}
                            <span className="text-dj-muted">{k}:</span> {v}
                          </React.Fragment>
                        ))}
                      </p>
                      <p className="text-xs leading-snug text-dj-muted">{language === 'or' ? m.odiaSolarDate : pick('', m.solarDateHi, m.solarDateEn)}</p>
                    </div>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onSelectDate(m.date)} className={`${rowButtonClass} text-dj-accent`}>
                      {L('ଏହି ଦିନ ଦେଖନ୍ତୁ', 'यह दिन देखें', 'See this day')}
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCalendar(type, m.date, rows.map(([k, v]) => `${k}: ${v}`).join('\n'), placeLabel)}
                      className={rowButtonClass}
                    >
                      <CalendarPlus className="h-4 w-4 text-dj-info" aria-hidden="true" />
                      {L('ମନେ ପକାଅ', 'याद दिलाएँ', 'Add reminder')}
                    </button>
                  </div>
                  {m.type === 'vivaha' && m.date >= today && (
                    <button
                      type="button"
                      data-testid="muhurta-make-invite"
                      onClick={() => openVivahStudio({ date: isoDay(m.date) })}
                      className={`${rowButtonClass} mt-2 w-full`}
                    >
                      <Mail className="h-4 w-4 text-dj-bad" aria-hidden="true" />
                      {L('ଏହି ଦିନର ନିମନ୍ତ୍ରଣ କାର୍ଡ ତିଆରି କରନ୍ତୁ', 'इस दिन का निमंत्रण बनाएँ', 'Make an invitation for this day')}
                    </button>
                  )}
                </article>
              ) };
            })}
            />
          )}
          {list.some((m) => m.type === 'vivaha') && (
            <button type="button" data-testid="muhurta-open-milan" onClick={onOpenMilan} className={`${rowButtonClass} w-full`}>
              <Heart className="h-4 w-4 text-dj-bad" aria-hidden="true" />
              {L('ବର-କନ୍ୟା ଗୁଣ ମିଳନ', 'वर-कन्या गुण मिलान', 'Match the couple (Guna Milan)')}
            </button>
          )}
          <p className="text-xs leading-snug text-dj-muted">
            {L(
              'ଏହା ସାଧାରଣ ତାଲିକା। ବିବାହ, ବ୍ରତଘର ଓ ଗୃହପ୍ରବେଶ ପୂର୍ବରୁ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।',
              'यह सामान्य सूची है। विवाह, उपनयन और गृह प्रवेश से पहले अपने पंडित जी से पूछें।',
              'This is a general list. Ask your own priest before a wedding, Upanayana or housewarming.'
            )}
          </p>
        </>
      )}
    </div>
  );
};
