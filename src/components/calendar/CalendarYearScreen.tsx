// Festivals, vrats and holidays of a whole year, with filters and a name search. Months are worked
// out one after the other, so the list starts at once and grows while the user reads.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { PANJIKA_MAX_YEAR, PANJIKA_MIN_YEAR, type DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { isVratFestival } from '../../core/panjika/monthlyVrats';
import { CalendarDayRows, daysFrom, type DayRow } from './CalendarDayRows';
import { FlowBook } from '../book/FlowBook';
import { Chips, SearchBox, Stepper } from './calendarUi';
import { buildMonth, MONTH_NAMES, monthIndex, pickTri, type CalendarPlace } from './calendarShared';

export type YearFilter = 'all' | 'festival' | 'vrat' | 'ekadashi' | 'purnima' | 'sankranti' | 'holiday' | 'besha';

const has = (text: string | undefined, q: string) => Boolean(text && text.toLowerCase().includes(q));

/** Keeps of a day only what the filter and the search ask for; null when nothing is left. */
export function filterYearDay(row: DayRow, filter: YearFilter, query: string, isOdisha: boolean): DayRow | null {
  const { day } = row;
  let festivals = day.festivals;
  let vrats = row.vrats;
  let besha = isOdisha ? day.jagannathBesha : undefined;
  if (filter !== 'all') {
    if (filter === 'festival') festivals = festivals.filter((f) => f.type !== 'vrata');
    else if (filter === 'vrat') festivals = festivals.filter((f) => isVratFestival(f));
    else if (filter === 'holiday') festivals = festivals.filter((f) => f.isGovernmentHoliday);
    else if (
      (filter === 'ekadashi' && !day.isEkadashi) ||
      (filter === 'purnima' && !day.isPurnima && !day.isAmavasya) ||
      (filter === 'sankranti' && !day.isSankranti) ||
      (filter === 'besha' && !besha)
    ) return null;
    if (filter === 'festival' || filter === 'holiday' || filter === 'sankranti') vrats = [];
    if (filter !== 'besha') besha = undefined;
    else {
      festivals = [];
      vrats = [];
    }
  } else {
    besha = undefined;
  }
  const q = query.trim().toLowerCase();
  if (q) {
    festivals = festivals.filter((f) => has(f.nameOr, q) || has(f.nameHi, q) || has(f.nameEn, q));
    vrats = vrats.filter((v) => has(v.name.or, q) || has(v.name.hi, q) || has(v.name.en, q));
    if (besha && !has(besha.or, q) && !has(besha.hi, q) && !has(besha.en, q)) besha = undefined;
  }
  if (!festivals.length && !vrats.length && !besha) return null;
  return { day: { ...day, festivals, jagannathBesha: besha } as DynamicOdiaDayInfo, vrats };
}

interface Props {
  place: CalendarPlace;
  year: number;
  today: Date;
  isOdisha: boolean;
  initialFilter?: YearFilter;
  onSelect: (day: DynamicOdiaDayInfo) => void;
}

export const CalendarYearScreen: React.FC<Props> = ({ place, year: startYear, today, isOdisha, initialFilter = 'all', onSelect }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const [year, setYear] = useState(startYear);
  const [filter, setFilter] = useState<YearFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const key = `${place.lat},${place.lon},${place.editionId},${place.stateEn},${year}`;
  const monthsRef = useRef<{ key: string; months: Map<number, DayRow[]> }>({ key: '', months: new Map() });
  const [, redraw] = useState(0);
  if (monthsRef.current.key !== key) monthsRef.current = { key, months: new Map() };
  const months = monthsRef.current.months;
  const thisYear = year === today.getFullYear();

  useEffect(() => {
    const store = monthsRef.current.months;
    // This year: from the present month on, the past months after that.
    const first = thisYear ? today.getMonth() : 0;
    const order = Array.from({ length: 12 }, (_, i) => (first + i) % 12);
    let timer = 0;
    const next = () => {
      const m = order.find((x) => !store.has(x));
      if (m === undefined) return;
      const data = buildMonth(place, monthIndex(year, m));
      store.set(m, data.days.map((day, i) => ({ day, vrats: data.vrats[i] })));
      redraw((n) => n + 1);
      timer = window.setTimeout(next, 30);
    };
    timer = window.setTimeout(next, 30);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loaded = months.size;
  const groups = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => {
        const rows = (months.get(m) || [])
          .map((r) => filterYearDay(r, filter, query, isOdisha))
          .filter((r): r is DayRow => r !== null);
        return { month: m, rows };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loaded, key, filter, query, isOdisha]
  );
  const visible = groups.filter((g) => g.rows.length > 0);
  // This year's book opens at the next day; the days gone by are the pages before it.
  const items = useMemo(
    () =>
      visible.flatMap((g) =>
        g.rows.map((r) => ({
          key: `${r.day.dateStr}|${[...r.day.festivals, ...r.vrats].map((x) => x.id).join()}`,
          group: String(g.month),
          ahead: daysFrom(today, r.day.date) >= 0,
          node: <CalendarDayRows kind="parva" testId={`calendar-year-day-${r.day.dateStr}`} rows={[r]} isOdisha={isOdisha} today={today} onSelect={onSelect} />,
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, language]
  );
  const startKey = thisYear ? items.find((i) => i.ahead)?.key : undefined;

  const filters: Array<{ id: YearFilter; label: string }> = [
    { id: 'all', label: L('ସବୁ', 'सभी', 'All') },
    { id: 'festival', label: L('ପର୍ବ', 'पर्व', 'Festivals') },
    { id: 'vrat', label: L('ବ୍ରତ', 'व्रत', 'Vrats') },
    { id: 'holiday', label: L('ସରକାରୀ ଛୁଟି', 'सरकारी छुट्टी', 'Govt holidays') },
    { id: 'ekadashi', label: L('ଏକାଦଶୀ', 'एकादशी', 'Ekadashi') },
    { id: 'purnima', label: L('ପୂର୍ଣ୍ଣିମା-ଅମାବାସ୍ୟା', 'पूर्णिमा-अमावस्या', 'Purnima-Amavasya') },
    { id: 'sankranti', label: L('ସଂକ୍ରାନ୍ତି', 'संक्रांति', 'Sankranti') },
    ...(isOdisha ? [{ id: 'besha' as const, label: L('ଶ୍ରୀମନ୍ଦିର ବେଶ', 'श्रीमंदिर वेश', 'Srimandir Besha') }] : []),
  ];

  return (
    <div className="space-y-3" data-testid="calendar-year-list">
      <Stepper
        testId="calendar-year-step"
        title={formatNumber(year)}
        prevLabel={L('ପୂର୍ବ ବର୍ଷ', 'पिछला साल', 'Previous year')}
        nextLabel={L('ପରବର୍ଷ', 'अगला साल', 'Next year')}
        canPrev={year > PANJIKA_MIN_YEAR}
        canNext={year < PANJIKA_MAX_YEAR}
        onPrev={() => setYear(year - 1)}
        onNext={() => setYear(year + 1)}
      />
      <SearchBox
        testId="calendar-year-search"
        value={query}
        onChange={setQuery}
        placeholder={L('ପର୍ବର ନାଁ ଖୋଜନ୍ତୁ', 'पर्व का नाम खोजें', 'Search a festival')}
        clearLabel={L('ଖୋଜା ହଟାନ୍ତୁ', 'खोज हटाएँ', 'Clear search')}
      />
      <Chips scroll items={filters} value={filter} onChange={setFilter} label={L('ବାଛନ୍ତୁ', 'छाँटें', 'Filter')} testId="calendar-year-filter" />

      <FlowBook
        key={`${key}|${filter}|${query.trim()}`}
        testId="calendar-year-book"
        items={items}
        startKey={startKey}
        loading={loaded < 12}
        groupTitle={(g) => `${MONTH_NAMES[language][Number(g)]} ${formatNumber(year)}`}
        groupTab={(g) => MONTH_NAMES[language][Number(g)]}
      />

      {loaded < 12 && items.length === 0 ? (
        <p data-testid="calendar-year-loading" className="animate-pulse rounded-2xl bg-dj-surface-2 p-3 text-center text-sm text-dj-muted">
          {L(`ଗଣନା ଚାଲିଛି… ${formatNumber(loaded)}/${formatNumber(12)} ମାସ`, `गणना चल रही है… ${formatNumber(loaded)}/${formatNumber(12)} महीने`, `Working out… ${loaded}/12 months`)}
        </p>
      ) : (
        visible.length === 0 && (
          <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">
            {query.trim()
              ? L('ଏହି ନାଁରେ କିଛି ମିଳିଲା ନାହିଁ।', 'इस नाम से कुछ नहीं मिला।', 'Nothing found with this name.')
              : L('ଏହି ବାଛଣାରେ କିଛି ନାହିଁ।', 'इस चुनाव में कुछ नहीं है।', 'Nothing here with this choice.')}
          </p>
        )
      )}
    </div>
  );
};
