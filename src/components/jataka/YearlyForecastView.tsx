import React, { useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData } from '../../types/jataka';
import { calculateTajikaVarshaphala, calculateYearlyForecast } from '../../core/jataka/yearly_forecast_engine';
import { getCivilDateInTimezone, getLocalDateStr } from '../../core/jataka/daily_horoscope_service';
import { formatHouseOrdinal } from '../../core/jataka/jataka_localization';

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
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'Excellent' | 'Good' | 'Average' | 'Caution' | 'Avoid'>('all');
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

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
  const yearAvgScore = Math.round(
    data.days.reduce((sum, d) => sum + d.score, 0) / Math.max(1, data.days.length)
  );

  const ratingLabel = (r: string) => {
    if (r === 'Excellent') return pick({ en: 'Excellent', hi: 'उत्तम', or: 'ଉତ୍ତମ' });
    if (r === 'Good') return pick({ en: 'Good', hi: 'शुभ', or: 'ଶୁଭ' });
    if (r === 'Average') return pick({ en: 'Average', hi: 'सामान्य', or: 'ସାମାନ୍ୟ' });
    if (r === 'Caution') return pick({ en: 'Caution', hi: 'सावधानी', or: 'ସତର୍କ' });
    return pick({ en: 'Avoid', hi: 'त्याज्य', or: 'ବର୍ଜନୀୟ' });
  };

  const q = query.trim().toLowerCase();
  const list = data.days.filter(d => {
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

  const visibleList = showAll ? list : list.slice(0, 120);

  const colorOf = (r: string) =>
    r === 'Excellent' ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/10'
    : r === 'Good' ? 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10'
    : r === 'Average' ? 'text-amber-300 border-amber-400/40 bg-amber-500/10'
    : r === 'Caution' ? 'text-orange-300 border-orange-400/50 bg-orange-500/10'
    : 'text-rose-300 border-rose-400/50 bg-rose-500/10';

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-amber-500/15 via-cosmic-950 to-cosmic-950 border border-amber-400/40 rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-100 flex items-center gap-2 font-serif">
              <CalendarDays className="w-5 h-5 text-cosmic-gold" />
              <span>
                {pick({
                  en: `${selectedYear} Complete Day-by-Day Varshaphala (365 Days)`,
                  hi: `सन् ${formatNumber(selectedYear)} — संपूर्ण ३६५-दिन वार्षिक भविष्यफल`,
                  or: `ସନ୍ ${formatNumber(selectedYear)} — ସମ୍ପୂର୍ଣ୍ଣ ୩୬୫-ଦିନ ବାର୍ଷିକ ଫଳାଫଳ`,
                })}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {pick({
                en: 'Select any year (1900–2150) for authentic Tajika Muntha, Guru/Shani transits, daily dress color, Abhijit Muhurta, Do/Avoid & remedies.',
                hi: '१९००–२१५० तक कोई भी वर्ष चुनें: मुंथा फल, गुरु-शनि गोचर, शुभ रंग, अभिजित् मुहूर्त, क्या करें/न करें व उपाय।',
                or: '୧୯୦୦–୨୧୫୦ ମଧ୍ୟରେ ଯେକୌଣସି ବର୍ଷ ବାଛନ୍ତୁ: ତାଜିକ ମୁନ୍ଥା, ଗୁରୁ-ଶନି ଗୋଚର, ଶୁଭ ରଙ୍ଗ, ଅଭିଜିତ୍ ଓ ଦୈନିକ କର୍ମ।',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="bg-slate-950 border border-cosmic-gold/50 rounded-xl px-3 py-2 text-xs font-black text-cosmic-gold cursor-pointer focus:outline-none"
            >
              {yearOptions.map(y => (
                <option key={y} value={y}>{formatNumber(y)}</option>
              ))}
            </select>
            {onExportYearPdf && (
              <button
                type="button"
                onClick={() => onExportYearPdf(selectedYear)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow cursor-pointer hover:brightness-105"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{pick({ en: `Export ${selectedYear} PDF`, hi: `${formatNumber(selectedYear)} PDF प्रिंट`, or: `${formatNumber(selectedYear)} PDF` })}</span>
              </button>
            )}
          </div>
        </div>

        {/* Tajika Muntha & Mid-Year Major Transits Panel */}
        <div className="rounded-2xl border border-indigo-400/30 bg-indigo-950/30 p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-black text-amber-300 flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>
                {pick({
                  en: `Tajika Muntha: ${tRashi(tajika.munthaSign)} (${formatHouseOrdinal(tajika.munthaHouseFromLagna, 'en')} House · Lord ${tGraha(tajika.munthaLord)})`,
                  hi: `ताजिक मुंथा: ${tRashi(tajika.munthaSign)} (${formatHouseOrdinal(tajika.munthaHouseFromLagna, 'hi')} भाव · स्वामी ${tGraha(tajika.munthaLord)})`,
                  or: `ତାଜିକ ମୁନ୍ଥା: ${tRashi(tajika.munthaSign)} (${formatHouseOrdinal(tajika.munthaHouseFromLagna, 'or')} ଭାବ · ସ୍ୱାମୀ ${tGraha(tajika.munthaLord)})`,
                })}
              </span>
            </div>
            <span className="rounded-lg border border-white/15 bg-slate-950/70 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-200">
              {pick({ en: 'Age', hi: 'आयु', or: 'ବୟସ' })} {formatNumber(tajika.ageCompleted)} • {tGraha(tajika.yearMaha)} / {tGraha(tajika.yearAntar)}
            </span>
          </div>
          <p className="text-slate-200 text-[11px]">{tajika.munthaHouseInterpretation[langKey]}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {tajika.majorTransits.map(tr => (
              <div
                key={tr.planet}
                className={`rounded-xl border px-2.5 py-2 text-[10.5px] ${
                  tr.isFavorable ? 'border-emerald-400/35 bg-emerald-950/25 text-emerald-100' : 'border-amber-400/30 bg-slate-950/70 text-slate-200'
                }`}
              >
                <div className="font-black text-amber-300">{tGraha(tr.planet)} · {tRashi(tr.transitSign)}</div>
                <div className="mt-0.5">{tr.verdict[langKey]}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {([
            ['Excellent', data.excellent, 'text-emerald-300'],
            ['Good', data.good, 'text-cyan-300'],
            ['Average', data.average, 'text-amber-300'],
            ['Caution', data.caution, 'text-orange-300'],
            ['Avoid', data.avoid, 'text-rose-300']
          ] as const).map(([k, v, c], idx) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(filter === k ? 'all' : k)}
              className={`${idx === 0 ? 'col-span-2 sm:col-span-1' : ''} rounded-2xl border border-slate-700/70 bg-cosmic-950/75 p-2.5 text-center cursor-pointer hover:border-cosmic-gold/50 transition-colors ${filter === k ? 'ring-2 ring-cosmic-gold/70' : ''}`}
            >
              <div className={`text-lg font-black ${c}`}>{formatNumber(v)}</div>
              <div className="text-[10px] text-slate-300 font-bold uppercase">{ratingLabel(k)}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3 text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-cosmic-900 border border-slate-700 text-slate-300 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
            {pick({ en: 'Best Months', hi: 'श्रेष्ठ मास', or: 'ଶ୍ରେଷ୍ଠ ମାସ' })}: {data.bestMonths.map(m => formatYmMonth(m.month)).join(' • ')}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-cosmic-900 border border-slate-700 text-slate-300 flex items-center gap-1">
            <Star className="w-3 h-3 text-amber-400 shrink-0" />
            {todayDayEntry
              ? `${pick({ en: 'Today', hi: 'आज', or: 'ଆଜି' })}: ${formatNumber(todayDayEntry.score)}/${formatNumber(100)}`
              : `${pick({ en: `${selectedYear} Avg`, hi: `${formatNumber(selectedYear)} औसत`, or: `${formatNumber(selectedYear)} ହାରାହାରି` })}: ${formatNumber(yearAvgScore)}/${formatNumber(100)}`}
          </span>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={pick({
            en: 'Search date, month, or nakshatra…',
            hi: 'तिथि, मास या नक्षत्र खोजें…',
            or: 'ତାରିଖ, ମାସ ବା ନକ୍ଷତ୍ର ଖୋଜନ୍ତୁ…'
          })}
          className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-cosmic-950 border border-slate-700 text-sm text-slate-100 outline-none focus:border-cosmic-gold/60"
        />
      </div>

      <div className="space-y-2 md:max-h-[640px] md:overflow-y-auto pr-1 cosmic-scrollbar">
        {visibleList.map(d => (
          <div key={d.dateStr} className="rounded-2xl border border-slate-800 bg-cosmic-950/75 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenDate(openDate === d.dateStr ? null : d.dateStr)}
              className="w-full p-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${colorOf(d.rating)}`}>
                    {ratingLabel(d.rating)}
                  </span>
                  <span className="font-mono text-xs text-slate-200 font-bold shrink-0">{formatNumber(d.dateStr)}</span>
                  <span className="text-xs text-slate-300 truncate hidden sm:inline">{d.headline[language]}</span>
                </div>
                <div className="text-[11px] text-slate-300 truncate sm:hidden mt-1">{d.headline[language]}</div>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 shrink-0">
                <span className="font-black text-cosmic-gold">{formatNumber(d.score)}</span>
                <span>{openDate === d.dateStr ? '▲' : '▼'}</span>
              </div>
            </button>
            {openDate === d.dateStr && (
              <div className="border-t border-slate-800/70 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-cosmic-900/65 border border-slate-800 p-2.5">
                  <div className="font-bold text-slate-100 mb-1">📜 {pick({ en: 'Summary', hi: 'विवरण', or: 'ବିବରଣୀ' })}</div>
                  <div className="text-slate-300">{d.detail[language]}</div>
                </div>
                <div className="rounded-xl bg-cosmic-900/65 border border-slate-800 p-2.5">
                  <div className="font-bold text-slate-100 mb-1">💼 {pick({ en: 'Career', hi: 'कर्मक्षेत्र', or: 'କର୍ମକ୍ଷେତ୍ର' })}</div>
                  <div className="text-slate-300">{d.career[language]}</div>
                </div>
                <div className="rounded-xl bg-cosmic-900/65 border border-slate-800 p-2.5">
                  <div className="font-bold text-slate-100 mb-1">💰 {pick({ en: 'Wealth', hi: 'धन-लाभ', or: 'ଧନ-ଲାଭ' })}</div>
                  <div className="text-slate-300">{d.wealth[language]}</div>
                </div>
                <div className="rounded-xl bg-cosmic-900/65 border border-slate-800 p-2.5">
                  <div className="font-bold text-slate-100 mb-1">🧘 {pick({ en: 'Health', hi: 'स्वास्थ्य', or: 'ସ୍ୱାସ୍ଥ୍ୟ' })}</div>
                  <div className="text-slate-300">{d.health[language]}</div>
                </div>
                <div className="rounded-xl bg-cosmic-900/65 border border-slate-800 p-2.5">
                  <div className="font-bold text-slate-100 mb-1">❤️ {pick({ en: 'Relations', hi: 'संबंध', or: 'ସମ୍ପର୍କ' })}</div>
                  <div className="text-slate-300">{d.relation[language]}</div>
                </div>
                <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-2.5">
                  <div className="font-bold text-emerald-300 mb-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {pick({ en: 'Do Today', hi: 'आज क्या करें', or: 'ଆଜି କ’ଣ କରିବେ' })}
                  </div>
                  <div className="text-slate-200">{d.whatToDo[langKey]}</div>
                </div>
                <div className="rounded-xl bg-rose-950/35 border border-rose-500/35 p-2.5">
                  <div className="font-bold text-rose-300 mb-1 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> {pick({ en: 'Avoid Today', hi: 'क्या टालें', or: 'କ’ଣ ଟାଳିବେ' })}
                  </div>
                  <div className="text-slate-200">{d.whatToAvoid[langKey]}</div>
                </div>
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2 flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: d.luckyColor.hex }} />
                    <span className="truncate font-bold text-amber-200">{d.luckyColor[langKey]}</span>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-mono font-bold text-emerald-300 truncate">{formatNumber(d.bestTimeWindow)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="font-mono font-bold text-rose-300 truncate">{formatNumber(d.avoidTimeWindow)}</span>
                  </div>
                </div>
                <div className="sm:col-span-2 rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5">
                  <div className="font-bold text-amber-200 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> {pick({ en: 'Remedy & Guidance', hi: 'उपाय व मंत्र', or: 'ଉପଚାର ଓ ମନ୍ତ୍ର' })}
                  </div>
                  <div className="text-slate-200">{d.remedy[langKey]}</div>
                </div>
                <div className="sm:col-span-2 text-[11px] text-slate-400">
                  {pick({ en: 'Dasha', hi: 'दशा', or: 'ଦଶା' })}: {tGraha(d.maha)} / {tGraha(d.antar)} / {tGraha(d.prat)} •{' '}
                  {pick({ en: 'Nakshatra', hi: 'नक्षत्र', or: 'ନକ୍ଷତ୍ର' })}: {tNakshatra(d.nakshatra)} •{' '}
                  {pick({
                    en: `Moon in ${formatHouseOrdinal(d.chandraHouse, 'en')} from natal`,
                    hi: `जन्म राशि से ${formatHouseOrdinal(d.chandraHouse, 'hi')} चंद्र`,
                    or: `ଜନ୍ମ ରାଶିରୁ ${formatHouseOrdinal(d.chandraHouse, 'or')} ଚନ୍ଦ୍ର`
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
        {list.length > 120 && (
          <div className="text-center py-2">
            <button
              type="button"
              onClick={() => setShowAll(prev => !prev)}
              className="px-4 py-1.5 rounded-xl bg-cosmic-900 border border-cosmic-gold/40 text-xs font-bold text-cosmic-gold hover:bg-cosmic-gold/15 transition-colors cursor-pointer"
            >
              {showAll
                ? pick({ en: 'Show Compact (First 120 Days)', hi: 'संक्षिप्त सूची (प्रथम १२० दिन)', or: 'ସଂକ୍ଷିପ୍ତ ତାଲିକା (ପ୍ରଥମ ୧୨୦ ଦିନ)' })
                : pick({
                    en: `Show All ${list.length} Days`,
                    hi: `सभी ${formatNumber(list.length)} दिन देखें`,
                    or: `ସମସ୍ତ ${formatNumber(list.length)} ଦିନ ଦେଖନ୍ତୁ`
                  })}
            </button>
          </div>
        )}
        {list.length === 0 && (
          <div className="text-center text-sm text-slate-400 py-8 flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{pick({ en: 'No matching days found', hi: 'कोई मेल खाने वाला दिन नहीं मिला', or: 'କୌଣସି ମେଳ ଖାଉଥିବା ଦିନ ମିଳିଲା ନାହିଁ' })}</span>
          </div>
        )}
      </div>
    </div>
  );
};
