// Auspicious days: the list of a month by kind of work, and the finder for the user's own Rashi
// and Nakshatra (todo/MuhurtaFinderPanel, shared with the Planner).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { forgetWeddingDays, wantsWeddingDays } from '../../core/ui/calendarTarget';
import { FlowBook } from '../book/FlowBook';
import { CalendarPlus, Heart, Mail } from 'lucide-react';
import { openVivahStudio } from '../../core/ui/vivahStudio';
import { useI18n } from '../../localization/i18n';
import { isSimhasthaGuru, keepsSimhasthaGuru, localAlmanacOf, SIMHASTHA_NOTE } from '../../core/panjika/samskaraMuhurta';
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
  { id: 'sampatti', label: { or: 'ଜମି / ଘର କିଣା', hi: 'ज़मीन / मकान', en: 'Land / house' } },
  { id: 'vyavasaya', label: { or: 'ବ୍ୟବସାୟ ଆରମ୍ଭ', hi: 'व्यापार आरंभ', en: 'Business' } },
  { id: 'bhoomipuja', label: { or: 'ଭୂମି ପୂଜା', hi: 'भूमि पूजन', en: 'Bhoomi Puja' } },
  { id: 'bratopanayana', label: { or: 'ବ୍ରତଘର (ଉପନୟନ)', hi: 'उपनयन (जनेऊ)', en: 'Sacred thread' } },
  { id: 'namakarana', label: { or: 'ନାମକରଣ', hi: 'नामकरण', en: 'Naming' } },
  { id: 'mundana', label: { or: 'ମୁଣ୍ଡନ', hi: 'मुंडन', en: 'Mundan' } },
  { id: 'karnavedha', label: { or: 'କର୍ଣ୍ଣବେଧ', hi: 'कर्णवेध', en: 'Ear piercing' } },
];

/** How far "Find the next good day" looks. */
const SEARCH_MONTHS = 18;

/** Whose rule the days follow, wherever printed lists do not agree with one another. */
function ruleNoteFor(kind: Kind, stateEn: string): Tri | null {
  const local = localAlmanacOf(stateEn);
  const weddings = kind === 'vivaha' || kind === 'all';
  if (weddings && local === 'tamil') {
    return {
      or: 'ବିବାହ ଦିନ ତାମିଲ ପାଞ୍ଜି ନିୟମରେ: ଆଡି, ପୁରଟ୍ଟାସି, ମାର୍ଗଳିରେ ନାହିଁ; ମଙ୍ଗଳବାର ଓ ଶନିବାର ନାହିଁ। ଛପା ତାମିଲ ତାଲିକାରେ ଏଥିରୁ କିଛି କମ୍ ଦିନ ଥାଏ।',
      hi: 'विवाह के दिन तमिल पंचांग के नियम से हैं: आडि, पुरट्टासि और मार्गळि में नहीं; मंगलवार और शनिवार नहीं। छपी तमिल सूचियों में इनसे कुछ कम दिन होते हैं।',
      en: 'Wedding days follow the Tamil almanac rule: none in Aadi, Purattasi and Margazhi, none on Tuesday or Saturday. Printed Tamil lists give somewhat fewer days.',
    };
  }
  if (weddings && local === 'malayalam') {
    return {
      or: 'ଏହି ବିବାହ ଦିନ ସାଧାରଣ (ଉତ୍ତର ଭାରତୀୟ) ନିୟମରେ। କେରଳର ଛପା ପଞ୍ଚାଙ୍ଗ ଅଲଗା ନିୟମ ମାନେ ଓ ବହୁତ କମ୍ ଦିନ ଦିଏ, ତେଣୁ ସ୍ଥାନୀୟ ଜ୍ୟୋତିଷଙ୍କୁ ପଚାରନ୍ତୁ।',
      hi: 'ये विवाह के दिन सामान्य (उत्तर भारतीय) नियम से हैं। केरल के छपे पंचांग अलग नियम मानते हैं और बहुत कम दिन देते हैं, इसलिए स्थानीय ज्योतिषी से पूछें।',
      en: 'These wedding days follow the common (north Indian) rule. Printed Kerala almanacs keep other rules and give far fewer days, so ask a local astrologer.',
    };
  }
  if (local === 'odia' && kind === 'vivaha') {
    return {
      or: 'ବିବାହ ଦିନ ଓଡ଼ିଆ ପାଞ୍ଜି ନିୟମରେ। ଛପା ଓଡ଼ିଆ ତାଲିକାଗୁଡ଼ିକ ନିଜେ ଅଲଗା ଅଲଗା: ୨୦୨୭ରେ କେଉଁଥିରେ ୩୮ ଦିନ, କେଉଁଥିରେ ୭୬। ତେଣୁ ଦିନ ସ୍ଥିର କରିବା ପୂର୍ବରୁ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।',
      hi: 'विवाह के दिन ओड़िआ पंचांग के नियम से हैं। छपी ओड़िआ सूचियाँ आपस में ही अलग हैं: २०२७ में किसी में ३८ दिन, किसी में ७६। इसलिए दिन तय करने से पहले अपने पंडित से पूछें।',
      en: 'Wedding days follow the Odia almanac rule. Printed Odia lists differ among themselves: 38 days in one for 2027, 76 in another. So ask your priest before you fix a day.',
    };
  }
  if (local === 'odia' && kind === 'gruhapravesha') {
    return {
      or: 'ଏହି ଦିନ ସାଧାରଣ (ଉତ୍ତର ଭାରତୀୟ) ନିୟମରେ। ଛପା ଓଡ଼ିଆ ପାଞ୍ଜିର ଗୃହପ୍ରତିଷ୍ଠା ଦିନ ଏଥିରୁ ଅଧିକାଂଶ ଅଲଗା, ତେଣୁ ନିଜ ପାଞ୍ଜି ବା ପଣ୍ଡିତଙ୍କ ସହ ମିଳାନ୍ତୁ।',
      hi: 'ये दिन सामान्य (उत्तर भारतीय) नियम से हैं। छपे ओड़िआ पंचांग के गृह प्रतिष्ठा के दिन इनसे ज़्यादातर अलग हैं, इसलिए अपने पंचांग या पंडित से मिला लें।',
      en: 'These days follow the common (north Indian) rule. The Gruha Pratistha days of the printed Odia almanac are mostly different, so check with your own almanac or priest.',
    };
  }
  if (kind === 'vivaha' || kind === 'gruhapravesha') {
    return {
      or: 'ରାଜ୍ୟର ଛପା ପାଞ୍ଜିରେ କିଛି ଦିନ ଅଲଗା ହୋଇପାରେ, କାରଣ ନିୟମ ସବୁଠି ଏକା ନୁହେଁ।',
      hi: 'राज्य के छपे पंचांग में कुछ दिन अलग हो सकते हैं, क्योंकि नियम हर जगह एक नहीं हैं।',
      en: 'The printed almanac of your state may give some other days, because the rules are not the same everywhere.',
    };
  }
  if (kind === 'bratopanayana' || kind === 'vyavasaya') {
    return {
      or: 'ଏହି କାମ ପାଇଁ ଛପା ତାଲିକାଗୁଡ଼ିକ ନିଜେ ଅଲଗା ଅଲଗା। ଏଠାରେ କଡ଼ା ନିୟମର ଅଳ୍ପ ଦିନ ଅଛି; ଅନ୍ୟ ତାଲିକାରେ ଅଧିକ ଦିନ ମିଳିପାରେ।',
      hi: 'इस काम की छपी सूचियाँ आपस में ही अलग हैं। यहाँ कड़े नियम के थोड़े दिन हैं; दूसरी सूची में ज़्यादा दिन मिल सकते हैं।',
      en: 'Printed lists for this work differ among themselves. Here are the few days of the strict rule; another list may have more.',
    };
  }
  return null;
}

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
  const [kind, setKind] = useState<Kind>(() => (wantsWeddingDays() ? 'vivaha' : 'all'));
  useEffect(() => forgetWeddingDays(), []);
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
  /** The good time itself is over (a night window may end on the next date). */
  const isOver = (m: ShubhaMuhurta) => m.date.getTime() + (m.endMinutes ?? 1440) * 60000 <= Date.now();
  const past = all.filter(isOver);
  const fold = past.length > 0 && index === monthIndex(today.getFullYear(), today.getMonth()) && !showPast;
  const list = fold ? all.filter((m) => !isOver(m)) : all;

  /** Guru in Simha: Odisha's almanacs give no wedding or Upanayana day then. */
  const simhastha =
    (kind === 'vivaha' || kind === 'bratopanayana' || kind === 'all') && keepsSimhasthaGuru(place.stateEn) && [2, 15, 27].some((day) => isSimhasthaGuru(Date.UTC(year, month, day, 6)));

  const ruleNote = ruleNoteFor(kind, place.stateEn);

  // Some ceremonies have only a few days a year: look through the coming months, one at a time.
  const [search, setSearch] = useState<'idle' | 'busy' | 'none'>('idle');
  const searchTimer = useRef(0);
  const stopSearch = () => window.clearTimeout(searchTimer.current);
  useEffect(() => stopSearch, []);
  useEffect(() => {
    stopSearch();
    setSearch('idle');
  }, [index, kind]);
  const findNext = () => {
    setSearch('busy');
    // From a month that is over, the next good day starts with the present one
    const first = Math.max(index + 1, monthIndex(today.getFullYear(), today.getMonth()));
    const step = (i: number) => {
      if (i >= first + SEARCH_MONTHS || i > MAX_MONTH_INDEX) {
        setSearch('none');
        return;
      }
      const found = (monthAt(i) ?? buildMonth(place, i)).muhurtas.some((m) => (kind === 'all' || m.type === kind) && !isOver(m));
      if (found) setIndex(i);
      else searchTimer.current = window.setTimeout(() => step(i + 1), 20);
    };
    searchTimer.current = window.setTimeout(() => step(first), 30);
  };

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
            <div className="space-y-3 rounded-2xl bg-dj-surface-2 p-4">
              <p data-testid="muhurta-none" className="text-center text-sm leading-snug text-dj-muted">
                {L(
                  'ଏହି ମାସରେ ଏହି କାମ ପାଇଁ (ଆଉ) ଶୁଭ ଦିନ ନାହିଁ। ମଳମାସ, ଖରମାସ ବା ଚାତୁର୍ମାସ୍ୟରେ ଅନେକ ଶୁଭ କାମ ବନ୍ଦ ରହେ।',
                  'इस महीने इस काम के लिए (अब) शुभ दिन नहीं है। अधिकमास, खरमास या चातुर्मास में कई शुभ काम नहीं होते।',
                  'No (more) good days for this work in this month. Many ceremonies are not held in Adhika Masa, Kharmas or Chaturmasya.'
                )}
              </p>
              <button type="button" data-testid="muhurta-find-next" disabled={search !== 'idle'} onClick={findNext} className={`${rowButtonClass} w-full text-dj-accent`}>
                {search === 'busy'
                  ? L('ଖୋଜା ଚାଲିଛି…', 'खोज रहे हैं…', 'Looking…')
                  : search === 'none'
                    ? L('ଆଗାମୀ ୧୮ ମାସରେ ମିଳିଲା ନାହିଁ', 'अगले १८ महीनों में नहीं मिला', 'None in the next 18 months')
                    : L('ପରବର୍ତ୍ତୀ ଶୁଭ ଦିନ ଖୋଜନ୍ତୁ', 'अगला शुभ दिन खोजें', 'Find the next good day')}
              </button>
            </div>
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
                <article data-testid="muhurta-card" className={`rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5 ${isOver(m) ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="flex w-[3.1rem] shrink-0 flex-col items-center rounded-xl bg-dj-accent/10 px-0.5 py-1.5 text-center text-dj-accent">
                      <span className="text-2xl font-bold leading-none tabular-nums">{formatNumber(m.date.getDate())}</span>
                      <span className="mt-1 text-[0.6875rem] font-semibold leading-tight">{WEEKDAY_SHORT[language][m.date.getDay()]}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold leading-snug">{type}{isOver(m) && <span className="ml-1.5 text-xs font-semibold text-dj-muted">{L('(ସମୟ ବିତିଗଲା)', '(समय बीत गया)', '(over)')}</span>}</h3>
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
                  {m.type === 'vivaha' && !isOver(m) && (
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
          {data && simhastha && (
            <p data-testid="muhurta-simhastha-note" className="rounded-2xl bg-dj-surface-2 p-3 text-sm leading-snug">
              {SIMHASTHA_NOTE[language]}
            </p>
          )}
          {(kind === 'vahana' || kind === 'sampatti') && (
            <p data-testid="muhurta-rahu-note" className="text-sm leading-snug">
              {L(
                'ଏହି ସମୟ ଭିତରେ ରାହୁ କାଳ ପଡ଼ିପାରେ। “ଏହି ଦିନ ଦେଖନ୍ତୁ”ରୁ ସେହି ଦିନର ରାହୁ କାଳ ଦେଖି ତାହା ଛାଡ଼ନ୍ତୁ।',
                'इस समय के बीच राहु काल आ सकता है। “यह दिन देखें” से उस दिन का राहु काल देखकर उसे छोड़ दें।',
                'Rahu Kaal may fall inside this time. Open “See this day” for the Rahu Kaal of that day and leave it out.'
              )}
            </p>
          )}
          {kind === 'mundana' && (
            <p data-testid="muhurta-mundan-note" className="text-sm leading-snug">
              {L(
                'ଏଠାରେ କେବଳ ସବୁ ନିୟମ ପୂରଣ କରୁଥିବା ଦିନ ଅଛି, ତେଣୁ ବର୍ଷକୁ ଅଳ୍ପ ଦିନ ମିଳେ। ପରିବାରର ପରମ୍ପରା ଅନୁସାରେ ପଣ୍ଡିତ ଅନ୍ୟ ଦିନ ମଧ୍ୟ ଦେଇପାରନ୍ତି।',
                'यहाँ केवल वही दिन हैं जो सब नियम पूरे करते हैं, इसलिए साल में थोड़े ही दिन मिलते हैं। परिवार की परंपरा के अनुसार पंडित जी दूसरे दिन भी दे सकते हैं।',
                'Only days that keep every rule are listed, so there are few in a year. Your priest may give other days by your family tradition.'
              )}
            </p>
          )}
          {ruleNote && <p data-testid="muhurta-rule-note" className="text-xs leading-snug text-dj-muted">{ruleNote[language]}</p>}
          <p className="text-xs leading-snug text-dj-muted">
            {L(
              'ଏହା ସାଧାରଣ ତାଲିକା। ବିବାହ, ବ୍ରତଘର, ଗୃହପ୍ରବେଶ ଓ ଶିଶୁ ସଂସ୍କାର ପୂର୍ବରୁ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।',
              'यह सामान्य सूची है। विवाह, उपनयन, गृह प्रवेश और शिशु संस्कार से पहले अपने पंडित जी से पूछें।',
              'This is a general list. Ask your own priest before a wedding, Upanayana, housewarming or a child ceremony.'
            )}
          </p>
        </>
      )}
    </div>
  );
};
