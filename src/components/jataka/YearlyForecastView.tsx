import { DAY_CLASS, DAY_COUNT_NOTE } from '../../core/jataka/traditionWords';
import React, { useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData } from '../../types/jataka';
import { calculateTajikaVarshaphala, calculateYearlyForecast } from '../../core/jataka/yearly_forecast_engine';
import { getCivilDateInTimezone, getLocalDateStr } from '../../core/jataka/daily_horoscope_service';
import { formatHouseOrdinal } from '../../core/jataka/jataka_localization';
import { FlowBook } from '../book/FlowBook';
import { BottomSheet } from '../ui/BottomSheet';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

const MONTH_SHORT_TRILINGUAL: Record<'en' | 'hi' | 'or', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'],
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରି', 'ମେ', 'ଜୁନ୍', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
};
import {
  CalendarDays, Search, Star, TrendingUp, AlertTriangle, Sparkles,
  Printer, Compass, Shirt, Clock, ShieldAlert, CheckCircle2, XCircle,
} from 'lucide-react';

interface Props {
  chartData: BirthChartData;
  onExportYearPdf?: (year: number) => void;
}

export const YearlyForecastView: React.FC<Props> = ({ chartData, onExportYearPdf }) => {
  const { language, tGraha, tNakshatra, tRashi, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const birthYear = Number(chartData.dateTime.slice(0, 4)) || 1990;
  const currentYear = new Date().getFullYear();
  const [pickedYear, setSelectedYear] = useState<number>(currentYear);
  // Free: the days of the running month (and Muntha of this year); the rest is behind the lock
  const yearOpen = useToolOpen('kundali:varsh');
  const selectedYear = yearOpen ? pickedYear : currentYear;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'Excellent' | 'Good' | 'Average' | 'Caution' | 'Avoid'>('all');
  const [openDate, setOpenDate] = useState<string | null>(null);

  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[langKey] || obj.or;

  const yearOptions = useMemo(() => {
    const startY = Math.min(1900, birthYear);
    const arr: number[] = [];
    for (let y = startY; y <= 2150; y++) arr.push(y);
    return arr;
  }, [birthYear]);

  const data = useMemo(
    () =>
      calculateYearlyForecast(
        chartData.planets.Chandra.signIndex,
        chartData.planets.Chandra.nakshatraIndex - 1,
        chartData.dashas,
        new Date(selectedYear, 0, 1),
        chartData.latitude,
        chartData.longitude,
        chartData.timezone,
        365
      ),
    [
      chartData.planets.Chandra.signIndex,
      chartData.planets.Chandra.nakshatraIndex,
      chartData.dashas,
      chartData.latitude,
      chartData.longitude,
      chartData.timezone,
      selectedYear,
    ]
  );

  const tajika = useMemo(
    () => calculateTajikaVarshaphala(chartData, selectedYear),
    [chartData.ascendantSignIndex, chartData.planets.Chandra.signIndex, chartData.dateTime, chartData.dashas, selectedYear]
  );

  const formatYmMonth = (ym: string) => {
    const [yy, mm] = ym.split('-').map(Number);
    const monthIdx = Math.max(0, Math.min(11, (mm || 1) - 1));
    const mName = MONTH_SHORT_TRILINGUAL[langKey]?.[monthIdx] || MONTH_SHORT_TRILINGUAL.en[monthIdx];
    return `${mName} ${formatNumber(yy || selectedYear)}`;
  };

  const todayIso = getLocalDateStr(getCivilDateInTimezone(chartData.timezone));
  const todayDayEntry = selectedYear === currentYear ? data.days.find(d => d.dateStr === todayIso) : undefined;
  const ratingLabel = (r: keyof typeof DAY_CLASS) => DAY_CLASS[r][langKey];

  const q = query.trim().toLowerCase();
  const list = data.days.filter(d => {
    if (!yearOpen) return d.dateStr.slice(0, 7) === todayIso.slice(0, 7);
    if (filter !== 'all' && d.rating !== filter) return false;
    if (!q) return true;
    return (
      d.dateStr.toLowerCase().includes(q) ||
      d.nakshatra.toLowerCase().includes(q) ||
      tNakshatra(d.nakshatra).toLowerCase().includes(q) ||
      d.headline[language].toLowerCase().includes(q) ||
      d.tithiName.toLowerCase().includes(q)
    );
  });

  const dayLabel = (dateStr: string) => {
    const [, mm, dd] = dateStr.split('-').map(Number);
    return `${formatNumber(dd)} ${MONTH_SHORT_TRILINGUAL[langKey]?.[(mm || 1) - 1] ?? ''}`;
  };
  // Tithi and nakshatra of the day (the engine's own detail line, without its date)
  const dayLine = (detail: string) => {
    const body = detail.includes(': ') ? detail.slice(detail.indexOf(': ') + 2) : detail;
    return body.split(/[,،]\s*/).slice(0, 2).join(' • ').replace(/\d+/g, n => formatNumber(Number(n)));
  };
  const openDay = openDate ? data.days.find(d => d.dateStr === openDate) : undefined;

  const colorOf = (r: string) =>
    r === 'Excellent' ? 'text-dj-good border-dj-good/50 bg-dj-good/10'
    : r === 'Good' ? 'text-dj-info border-dj-info/40 bg-dj-info/10'
    : r === 'Average' ? 'text-dj-accent border-dj-accent/40 bg-dj-accent/10'
    : r === 'Caution' ? 'text-dj-accent border-dj-accent/50 bg-dj-accent-2/10'
    : 'text-dj-bad border-dj-bad/50 bg-dj-bad/10';

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-dj-accent/15 via-dj-surface to-dj-surface border border-dj-accent/40 rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-dj-text flex items-center gap-2 font-serif">
              <CalendarDays className="w-5 h-5 text-dj-accent" />
              <span>
                {pick({
                  en: `${selectedYear}: the 365 days, one by one`,
                  hi: `सन् ${formatNumber(selectedYear)}: ३६५ दिन, एक-एक करके`,
                  or: `ସନ୍ ${formatNumber(selectedYear)}: ୩୬୫ ଦିନ, ଗୋଟିଏ ପରେ ଗୋଟିଏ`,
                })}
              </span>
            </h3>
            <p className="text-[0.6875rem] text-dj-muted mt-0.5">
              {pick({
                en: 'Pick a year (1900–2150): Muntha, Guru and Shani, and for each day the Tara, Moon, Tithi and Abhijit time.',
                hi: '१९००–२१५० तक कोई भी वर्ष चुनें: मुंथा, गुरु-शनि, और हर दिन का तारा, चंद्र, तिथि व अभिजित् समय।',
                or: '୧୯୦୦–୨୧୫୦ ମଧ୍ୟରେ ଯେକୌଣସି ବର୍ଷ ବାଛନ୍ତୁ: ମୁନ୍ଥା, ଗୁରୁ-ଶନି, ଏବଂ ପ୍ରତିଦିନର ତାରା, ଚନ୍ଦ୍ର, ତିଥି ଓ ଅଭିଜିତ୍ ସମୟ।',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {yearOpen && (
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="min-h-[2.75rem] bg-dj-surface border border-dj-accent/50 rounded-xl px-3 py-2 text-xs font-black text-dj-accent cursor-pointer focus:outline-none"
            >
              {yearOptions.map(y => (
                <option key={y} value={y}>{formatNumber(y)}</option>
              ))}
            </select>
            )}
            {onExportYearPdf && (
              <button
                type="button"
                onClick={() => onExportYearPdf(selectedYear)}
                className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent px-3.5 py-2 text-xs font-black text-dj-on-accent shadow cursor-pointer hover:brightness-105"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{pick({ en: `Export ${selectedYear} PDF`, hi: `${formatNumber(selectedYear)} PDF प्रिंट`, or: `${formatNumber(selectedYear)} PDF` })}</span>
              </button>
            )}
          </div>
        </div>

        {/* Tajika Muntha & Mid-Year Major Transits Panel */}
        <div className="rounded-2xl border border-dj-info/30 bg-dj-info/10 p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-black text-dj-accent flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>
                {pick({
                  en: `Tajika Muntha: ${tRashi(tajika.munthaSign)} (${formatHouseOrdinal(tajika.munthaHouseFromLagna, 'en')} House · Lord ${tGraha(tajika.munthaLord)})`,
                  hi: `ताजिक मुंथा: ${tRashi(tajika.munthaSign)} (${formatNumber(formatHouseOrdinal(tajika.munthaHouseFromLagna, 'hi'))} भाव · स्वामी ${tGraha(tajika.munthaLord)})`,
                  or: `ତାଜିକ ମୁନ୍ଥା: ${tRashi(tajika.munthaSign)} (${formatHouseOrdinal(tajika.munthaHouseFromLagna, 'or')} ଭାବ · ସ୍ୱାମୀ ${tGraha(tajika.munthaLord)})`,
                })}
              </span>
            </div>
            <span className="rounded-lg border border-dj-text/15 bg-dj-surface/70 px-2.5 py-0.5 text-[0.6875rem] font-bold text-dj-text">
              {pick({ en: 'Age', hi: 'आयु', or: 'ବୟସ' })} {formatNumber(tajika.ageCompleted)} • {tGraha(tajika.yearMaha)} / {tGraha(tajika.yearAntar)}
            </span>
          </div>
          <p className="text-dj-text text-[0.6875rem]">{tajika.munthaHouseInterpretation[langKey]}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {tajika.majorTransits.map(tr => (
              <div
                key={tr.planet}
                className={`rounded-xl border px-2.5 py-2 text-[0.6875rem] ${
                  tr.isFavorable ? 'border-dj-good/35 bg-dj-good/10 text-dj-good' : 'border-dj-accent/30 bg-dj-surface/70 text-dj-text'
                }`}
              >
                <div className="font-black text-dj-accent">{tGraha(tr.planet)} · {tRashi(tr.transitSign)}</div>
                <div className="mt-0.5">{formatNumber(tr.verdict[langKey])}</div>
              </div>
            ))}
          </div>
        </div>

        {yearOpen && (
        <>
        <div data-testid="kundali-year-counts" className="grid grid-cols-5 gap-1.5">
          {([
            ['Excellent', data.excellent, 'text-dj-good'],
            ['Good', data.good, 'text-dj-info'],
            ['Average', data.average, 'text-dj-accent'],
            ['Caution', data.caution, 'text-dj-accent'],
            ['Avoid', data.avoid, 'text-dj-bad']
          ] as const).map(([k, v, c]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(filter === k ? 'all' : k)}
              aria-pressed={filter === k}
              className={`min-h-[2.75rem] rounded-xl border border-dj-line/70 bg-dj-surface/75 px-1 py-1.5 text-center cursor-pointer hover:border-dj-accent/50 transition-colors ${filter === k ? 'ring-2 ring-dj-accent/70' : ''}`}
            >
              <div className={`text-base font-black leading-tight ${c}`}>{formatNumber(v)}</div>
              <div className="text-[0.6875rem] leading-tight text-dj-muted font-bold">{ratingLabel(k)}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3 text-[0.6875rem]">
          <span className="px-2.5 py-1 rounded-full bg-dj-surface-2 border border-dj-line text-dj-muted flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-dj-good shrink-0" />
            {pick({ en: 'Most days with all three good', hi: 'तीनों शुभ वाले सबसे अधिक दिन', or: 'ତିନୋଟି ଶୁଭ ଥିବା ସର୍ବାଧିକ ଦିନ' })}: {data.bestMonths.map(m => `${formatYmMonth(m.month)} (${formatNumber(m.goodDays)})`).join(' • ')}
          </span>
          {todayDayEntry && (
            <span className="px-2.5 py-1 rounded-full bg-dj-surface-2 border border-dj-line text-dj-muted flex items-center gap-1">
              <Star className="w-3 h-3 text-dj-accent shrink-0" />
              {pick({ en: 'Today', hi: 'आज', or: 'ଆଜି' })}: {ratingLabel(todayDayEntry.rating)}
            </span>
          )}
        </div>
        </>
        )}
        <p className="text-[0.75rem] leading-snug text-dj-muted">{formatNumber(DAY_COUNT_NOTE[langKey])}</p>
      </div>

      {yearOpen && (
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-dj-muted" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={pick({
            en: 'Search date, month, or nakshatra…',
            hi: 'तिथि, मास या नक्षत्र खोजें…',
            or: 'ତାରିଖ, ମାସ ବା ନକ୍ଷତ୍ର ଖୋଜନ୍ତୁ…'
          })}
          className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-dj-surface border border-dj-line text-sm text-dj-text outline-none focus:border-dj-accent/60"
        />
      </div>
      )}

      {/* The days of the year as a small book: one month after another, today's page first */}
      {list.length > 0 && (
        <FlowBook
          key={`${selectedYear}|${filter}|${q}|${yearOpen}`}
          testId="kundali-year-book"
          items={list.map(d => ({
            key: d.dateStr,
            group: d.dateStr.slice(5, 7),
            node: (
              <button
                type="button"
                data-testid={`kundali-year-day-${d.dateStr}`}
                onClick={() => setOpenDate(d.dateStr)}
                className={`w-full min-h-[2.75rem] rounded-xl border px-2.5 py-1.5 flex items-center gap-2 text-left cursor-pointer ${
                  d.dateStr === todayIso ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2/60'
                }`}
              >
                <span className="w-14 shrink-0 text-sm font-bold text-dj-text">{dayLabel(d.dateStr)}</span>
                <span className="min-w-0 flex-1">
                  <span className={`inline-block text-[0.6875rem] font-black px-2 py-px rounded-full border ${colorOf(d.rating)}`}>{ratingLabel(d.rating)}</span>
                  <span className="block truncate text-xs text-dj-muted mt-0.5">{dayLine(d.detail[language])}</span>
                </span>
                <span className="shrink-0 text-sm font-black text-dj-accent">{formatNumber(`${d.goodCount}/3`)}</span>
              </button>
            ),
          }))}
          startKey={list.some(d => d.dateStr === todayIso) ? todayIso : undefined}
          groupTitle={g => formatYmMonth(`${selectedYear}-${g}`)}
          groupTab={g => MONTH_SHORT_TRILINGUAL[langKey]?.[Number(g) - 1] ?? g}
        />
      )}

      {!yearOpen && <LockCard id="kundali:varsh" />}

      <BottomSheet
        open={Boolean(openDay)}
        onClose={() => setOpenDate(null)}
        backKey="kundali-year-day"
        testId="kundali-year-day-sheet"
        title={openDay ? `${dayLabel(openDay.dateStr)} ${formatNumber(selectedYear)} • ${ratingLabel(openDay.rating)}` : ''}
        closeLabel={pick({ en: 'Close', hi: 'बंद करें', or: 'ବନ୍ଦ କରନ୍ତୁ' })}
      >
        {openDay && (
          <div data-testid="kundali-year-day-detail" className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-dj-surface-2/65 border border-dj-line p-2.5">
                  <div className="font-bold text-dj-text mb-1">{pick({ en: 'Dasha', hi: 'दशा', or: 'ଦଶା' })}</div>
                  <div className="text-dj-muted">{formatNumber(openDay.dashaFact[language])}</div>
                </div>
                <div className="rounded-xl bg-dj-surface-2/65 border border-dj-line p-2.5">
                  <div className="font-bold text-dj-text mb-1">{pick({ en: 'Tara', hi: 'तारा', or: 'ତାରା' })}</div>
                  <div className="text-dj-muted">{formatNumber(openDay.taraFact[language])}</div>
                </div>
                <div className="rounded-xl bg-dj-surface-2/65 border border-dj-line p-2.5">
                  <div className="font-bold text-dj-text mb-1">{pick({ en: 'Moon', hi: 'चंद्र बल', or: 'ଚନ୍ଦ୍ର ବଳ' })}</div>
                  <div className="text-dj-muted">{formatNumber(openDay.moonFact[language])}</div>
                </div>
                <div className="rounded-xl bg-dj-surface-2/65 border border-dj-line p-2.5">
                  <div className="font-bold text-dj-text mb-1">{pick({ en: 'Tithi', hi: 'तिथि', or: 'ତିଥି' })}</div>
                  <div className="text-dj-muted">{formatNumber(openDay.tithiFact[language])}</div>
                </div>
                <div className="rounded-xl bg-dj-good/10 border border-dj-good/35 p-2.5">
                  <div className="font-bold text-dj-good mb-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {pick({ en: 'Taken as good', hi: 'क्या शुभ माना जाता है', or: 'କ’ଣ ଶୁଭ ମାନନ୍ତି' })}
                  </div>
                  <div className="text-dj-text">{formatNumber(openDay.whatToDo[langKey])}</div>
                </div>
                <div className="rounded-xl bg-dj-bad/10 border border-dj-bad/35 p-2.5">
                  <div className="font-bold text-dj-bad mb-1 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> {pick({ en: 'Put off', hi: 'क्या टालते हैं', or: 'କ’ଣ ଟାଳନ୍ତି' })}
                  </div>
                  <div className="text-dj-text">{formatNumber(openDay.whatToAvoid[langKey])}</div>
                </div>
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[0.6875rem]">
                  <div className="rounded-xl bg-dj-surface-2/90 border border-dj-line px-2.5 py-2 flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-dj-accent shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full border border-dj-text/40 shrink-0" style={{ backgroundColor: openDay.luckyColor.hex }} />
                    <span className="truncate font-bold text-dj-accent">{openDay.luckyColor[langKey]}</span>
                  </div>
                  <div className="rounded-xl bg-dj-surface-2/90 border border-dj-line px-2.5 py-2 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-dj-good shrink-0" />
                    <span className="font-mono font-bold text-dj-good truncate">{formatNumber(openDay.bestTimeWindow)}</span>
                  </div>
                  <div className="rounded-xl bg-dj-surface-2/90 border border-dj-line px-2.5 py-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-dj-bad shrink-0" />
                    <span className="font-mono font-bold text-dj-bad truncate">{formatNumber(openDay.avoidTimeWindow)}</span>
                  </div>
                </div>
                <div className="sm:col-span-2 rounded-xl bg-dj-accent/10 border border-dj-accent/30 p-2.5">
                  <div className="font-bold text-dj-accent mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> {pick({ en: 'Worship by tradition', hi: 'परंपरा की पूजा', or: 'ପରମ୍ପରାର ପୂଜା' })}
                  </div>
                  <div className="text-dj-text">{openDay.remedy[langKey]}</div>
                </div>
                <p className="sm:col-span-2 text-[0.75rem] leading-snug text-dj-muted">{formatNumber(DAY_COUNT_NOTE[langKey])}</p>
                <div className="sm:col-span-2 text-[0.6875rem] text-dj-muted">
                  {pick({ en: 'Dasha', hi: 'दशा', or: 'ଦଶା' })}: {tGraha(openDay.maha)} / {tGraha(openDay.antar)} / {tGraha(openDay.prat)} •{' '}
                  {pick({ en: 'Nakshatra', hi: 'नक्षत्र', or: 'ନକ୍ଷତ୍ର' })}: {tNakshatra(openDay.nakshatra)} •{' '}
                  {pick({
                    en: `Moon in ${formatHouseOrdinal(openDay.chandraHouse, 'en')} from natal`,
                    hi: `जन्म राशि से ${formatNumber(formatHouseOrdinal(openDay.chandraHouse, 'hi'))} चंद्र`,
                    or: `ଜନ୍ମ ରାଶିରୁ ${formatHouseOrdinal(openDay.chandraHouse, 'or')} ଚନ୍ଦ୍ର`
                  })}
                </div>
              </div>
        )}
      </BottomSheet>

      <div>
        {list.length === 0 && (
          <div className="text-center text-sm text-dj-muted py-8 flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{pick({ en: 'No matching days found', hi: 'कोई मेल खाने वाला दिन नहीं मिला', or: 'କୌଣସି ମେଳ ଖାଉଥିବା ଦିନ ମିଳିଲା ନାହିଁ' })}</span>
          </div>
        )}
      </div>
    </div>
  );
};
