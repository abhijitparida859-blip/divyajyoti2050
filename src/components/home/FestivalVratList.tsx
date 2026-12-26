// ============================================================================
//  FESTIVALS & VRATS — coming days of the Panchang page, one row per day
//  • Every festival of the state's calendar plus the monthly vrats (Ekadashi, Pradosh,
//    Sankashti, Shivaratri, Purnima, Amavasya) from core/panjika/monthlyVrats.ts
//  • All / Festivals / Vrats filter; read as a small book, one month after the other
//  • Days are worked out a few at a time so the screen never freezes on a small phone
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Calendar, ChevronRight } from 'lucide-react';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
import { useI18n } from '../../localization/i18n';
import { calculateOdiaCalendarDay } from '../../core/panjika/odia_calendar_engine';
import { extraVratsOf, isVratFestival } from '../../core/panjika/monthlyVrats';
import { paranaOfDay, type EkadashiParana } from '../../core/panjika/ekadashiParana';
import { ParanaLine } from '../common/ParanaLine';
import { addCivilDays, civilDate, getIstCivilDateParts, type CivilDateParts } from '../../core/astronomy/istTime';
import type { NavTab } from '../layout/navTab';
import { SevaBadge } from '../layout/SevaIcons';
import { TwinkleStars } from '../common/TwinkleStars';
import { FlowBook } from '../book/FlowBook';

type Tr = { or: string; hi: string; en: string };

export interface ParvaEntry {
  id: string;
  name: Tr;
  note: Tr;
  isVrat: boolean;
  isFestival: boolean;
  isHoliday: boolean;
  moonrise?: string;
}

export interface ParvaDay {
  iso: string;
  parts: CivilDateParts;
  weekday: number;
  daysAway: number;
  tithiKey: string;
  /** Month line: solar date in solar-calendar states, else the lunar month. */
  monthLine: Tr;
  isSolarMonth: boolean;
  entries: ParvaEntry[];
  /** When the fast of an Ekadashi on this day is broken. */
  parana?: EkadashiParana | null;
}

const isoOf = (p: CivilDateParts) => `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;

/** Festivals and vrats of one day (null when there is none). */
export function parvaDayAt(args: {
  base: CivilDateParts;
  offset: number;
  latitude: number;
  longitude: number;
  editionId: string;
  stateEn: string;
}): ParvaDay | null {
  const parts = addCivilDays(args.base, args.offset);
  const day = calculateOdiaCalendarDay(civilDate(parts.year, parts.month, parts.day), args.latitude, args.longitude, args.editionId, args.stateEn);
  const entries: ParvaEntry[] = day.festivals.map((f) => ({
    id: f.id,
    name: { or: f.nameOr, hi: f.nameHi || f.nameEn, en: f.nameEn },
    note: { or: f.descriptionOr, hi: f.descriptionHi || f.descriptionEn, en: f.descriptionEn },
    isVrat: isVratFestival(f),
    isFestival: f.type !== 'vrata',
    isHoliday: Boolean(f.isGovernmentHoliday),
  }));
  for (const v of extraVratsOf(day, args.latitude, args.longitude)) {
    entries.push({ id: v.id, name: v.name, note: v.note, isVrat: true, isFestival: false, isHoliday: false, moonrise: v.moonrise });
  }
  if (entries.length === 0) return null;
  const rc = day.regionalCalendar;
  return {
    iso: isoOf(parts),
    parts,
    weekday: day.weekdayIdx,
    daysAway: args.offset,
    tithiKey: day.panjika.tithi.nameKey,
    monthLine: rc?.isSolarPrimary ? rc.fullDateLine : day.lunarMonthName,
    isSolarMonth: Boolean(rc?.isSolarPrimary),
    entries,
    parana: paranaOfDay(day, args.latitude, args.longitude),
  };
}

const MONTHS: Tr[] = [
  { or: 'ଜାନୁଆରୀ', hi: 'जनवरी', en: 'Jan' }, { or: 'ଫେବୃଆରୀ', hi: 'फ़रवरी', en: 'Feb' }, { or: 'ମାର୍ଚ୍ଚ', hi: 'मार्च', en: 'Mar' },
  { or: 'ଏପ୍ରିଲ୍', hi: 'अप्रैल', en: 'Apr' }, { or: 'ମେ', hi: 'मई', en: 'May' }, { or: 'ଜୁନ୍', hi: 'जून', en: 'Jun' },
  { or: 'ଜୁଲାଇ', hi: 'जुलाई', en: 'Jul' }, { or: 'ଅଗଷ୍ଟ', hi: 'अगस्त', en: 'Aug' }, { or: 'ସେପ୍ଟେମ୍ବର', hi: 'सितंबर', en: 'Sep' },
  { or: 'ଅକ୍ଟୋବର', hi: 'अक्टूबर', en: 'Oct' }, { or: 'ନଭେମ୍ବର', hi: 'नवंबर', en: 'Nov' }, { or: 'ଡିସେମ୍ବର', hi: 'दिसंबर', en: 'Dec' },
];
const WEEKDAYS_SHORT: Tr[] = [
  { or: 'ରବି', hi: 'रवि', en: 'Sun' }, { or: 'ସୋମ', hi: 'सोम', en: 'Mon' }, { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Tue' },
  { or: 'ବୁଧ', hi: 'बुध', en: 'Wed' }, { or: 'ଗୁରୁ', hi: 'गुरु', en: 'Thu' }, { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Fri' }, { or: 'ଶନି', hi: 'शनि', en: 'Sat' },
];

type Filter = 'all' | 'fest' | 'vrat';
const FIRST_DAYS = 8; // drawn at once
const STEP = 4; // days per slice after that
const PAGE = 60; // days worked out ahead of the open page
const MAX_DAYS = 360;

interface Props {
  latitude: number;
  longitude: number;
  selectedDate?: string;
  editionId?: string;
  stateEn?: string;
  onNavigate?: (tab: NavTab) => void;
  onSelectDate?: (dateIso: string) => void;
}

export const FestivalVratList: React.FC<Props> = React.memo(({
  latitude,
  longitude,
  selectedDate,
  editionId = 'srimandir',
  stateEn = 'Odisha',
  onNavigate,
  onSelectDate,
}) => {
  const { language, formatNumber, formatTime, tTithiFromKey } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const todayParts = getIstCivilDateParts(new Date());
  const todayIso = isoOf(todayParts);
  const baseIso = selectedDate || todayIso;
  const fromToday = baseIso === todayIso;

  const scan = useMemo(() => {
    const [y, m, d] = baseIso.split('-').map(Number);
    const base = { year: y, month: m - 1, day: d };
    return (from: number, to: number): ParvaDay[] => {
      const out: ParvaDay[] = [];
      for (let i = from; i < to; i++) {
        try {
          const day = parvaDayAt({ base, offset: i, latitude, longitude, editionId, stateEn });
          if (day) out.push(day);
        } catch {
          // a day outside 1900–2150: nothing to show
        }
      }
      return out;
    };
  }, [baseIso, latitude, longitude, editionId, stateEn]);

  const first = useMemo(() => scan(0, FIRST_DAYS), [scan]);
  const [state, setState] = useState<{ key: unknown; days: ParvaDay[]; scanned: number }>({ key: scan, days: first, scanned: FIRST_DAYS });
  const [limit, setLimit] = useState(PAGE);
  const [filter, setFilter] = useState<Filter>('all');
  const current = state.key === scan ? state : { key: scan, days: first, scanned: FIRST_DAYS };

  useEffect(() => {
    if (current.scanned >= limit) return;
    const timer = window.setTimeout(() => {
      const to = Math.min(limit, current.scanned + STEP);
      setState({ key: scan, days: [...current.days, ...scan(current.scanned, to)], scanned: to });
    }, 16);
    return () => window.clearTimeout(timer);
  });

  const keep = (e: ParvaEntry) => filter === 'all' || (filter === 'vrat' ? e.isVrat : e.isFestival);
  const rows = current.days.map((d) => ({ ...d, entries: d.entries.filter(keep) })).filter((d) => d.entries.length > 0);
  const loading = current.scanned < limit;

  const away = (n: number) =>
    fromToday
      ? n === 0
        ? L('ଆଜି', 'आज', 'Today')
        : n === 1
          ? L('କାଲି', 'कल', 'Tomorrow')
          : L(`${formatNumber(n)} ଦିନ ପରେ`, `${formatNumber(n)} दिन बाद`, `in ${n} days`)
      : n === 0
        ? L('ଏହି ଦିନ', 'इसी दिन', 'This day')
        : L(`+${formatNumber(n)} ଦିନ`, `+${formatNumber(n)} दिन`, `+${n} d`);

  const filters: Array<{ id: Filter; label: string }> = [
    { id: 'all', label: L('ସବୁ', 'सभी', 'All') },
    { id: 'fest', label: L('ପର୍ବ', 'पर्व', 'Festivals') },
    { id: 'vrat', label: L('ବ୍ରତ', 'व्रत', 'Vrats') },
  ];

  return (
    <section
      data-testid="upcoming-festivals-card"
      className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-3.5 sm:p-5"
    >
      <h3 data-card-title="" className="mb-3 flex items-center gap-2 text-base font-semibold">
        <SevaBadge id="festivals" />
        {L('ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'आगामी पर्व व व्रत', 'Coming festivals & vrats')}
        <TwinkleStars seed={23} />
      </h3>

      <div role="tablist" aria-label={L('ବାଛନ୍ତୁ', 'छाँटें', 'Filter')} className="flex gap-1 rounded-full border border-dj-line bg-dj-surface-2 p-1">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            data-testid={`festivals-filter-${f.id}`}
            onClick={() => setFilter(f.id)}
            className={`flex-1 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold cursor-pointer transition-colors ${
              filter === f.id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text hover:bg-dj-surface'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <FlowBook
          key={`${baseIso}|${filter}`}
          testId="festivals-book"
          loading={loading}
          onNearEnd={() => setLimit((v) => Math.min(MAX_DAYS, v + PAGE))}
          groupTitle={(g) => `${MONTHS[Number(g.slice(5)) - 1][language]} ${formatNumber(Number(g.slice(0, 4)))}`}
          groupTab={(g) => MONTHS[Number(g.slice(5)) - 1][language]}
          items={rows.map((d) => ({ key: `${d.iso}|${d.entries.map((e) => e.id).join()}`, group: d.iso.slice(0, 7), node: (
            <button
              type="button"
              data-testid={`upcoming-festival-${d.iso}`}
              onClick={() => onSelectDate?.(d.iso)}
              className={`flex w-full items-start gap-2.5 rounded-xl border-b p-2 text-left cursor-pointer transition-colors hover:bg-dj-surface-2 active:scale-[0.99] ${
                d.daysAway === 0 ? 'border-dj-good/50 bg-dj-good/10' : 'border-dj-line'
              }`}
            >
              <span className={`flex w-[3.1rem] shrink-0 flex-col items-center rounded-xl px-0.5 py-1.5 text-center ${d.entries.some((e) => e.isHoliday) || d.weekday === 0 ? 'bg-dj-bad/10 text-dj-bad' : 'bg-dj-accent/10 text-dj-accent'}`}>
                <span className="text-2xl font-bold leading-none tabular-nums">{formatNumber(d.parts.day)}</span>
                <span className="mt-1 text-[0.6875rem] font-semibold leading-tight">{WEEKDAYS_SHORT[d.weekday][language]}</span>
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                {d.entries.map((e) => (
                  <span key={e.id} className="block">
                    <span className="text-base font-semibold leading-snug break-words">{e.name[language]}</span>
                    {e.isHoliday && (
                      <span className="ml-1.5 inline-block rounded-full bg-dj-bad/15 px-2 text-xs font-semibold text-dj-bad align-middle">
                        {L('ସରକାରୀ ଛୁଟି', 'सरकारी छुट्टी', 'Govt holiday')}
                      </span>
                    )}
                    {e.note[language] && <span className={`text-sm text-dj-muted leading-snug whitespace-pre-line ${e.note[language].includes('\n') ? 'line-clamp-3' : 'line-clamp-2'}`}>{e.note[language]}</span>}
                    {e.moonrise && (
                      <span className="block text-sm leading-snug tabular-nums">
                        {L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')}: {formatTime(e.moonrise)}
                      </span>
                    )}
                  </span>
                ))}
                {d.parana && <ParanaLine parana={d.parana} testId={`festival-parana-${d.iso}`} />}
                <span className="block text-xs leading-snug text-dj-muted break-words">
                  <span className={`font-semibold ${d.daysAway <= 1 ? 'text-dj-good' : 'text-dj-text'}`}>{away(d.daysAway)}</span>
                  {' · '}
                  {tTithiFromKey(d.tithiKey)} · {d.monthLine[language]}
                </span>
              </span>
              <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
            </button>
          ) }))}
        />
      </div>

      {rows.length === 0 && !loading && (
        <p className="mt-3 text-sm text-dj-muted">{L('ଏହି ଦିନମାନଙ୍କରେ କିଛି ନାହିଁ।', 'इन दिनों में कुछ नहीं है।', 'Nothing in these days.')}</p>
      )}
      {loading && rows.length === 0 && <div data-testid="festivals-loading" className="mt-2 h-14 rounded-2xl bg-dj-surface-2 animate-pulse" aria-hidden="true" />}
      {onNavigate && (
        <button
          type="button"
          data-testid="festivals-full-year"
          onClick={() => {
            requestCalendarScreen('year');
            onNavigate('calendar');
          }}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-dj-accent px-3 min-h-[3rem] text-base font-semibold text-dj-on-accent cursor-pointer active:scale-[0.98]"
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          {L('ପୂରା ବର୍ଷର ପର୍ବ', 'पूरे साल के पर्व', 'Festivals of the whole year')}
        </button>
      )}
      {onNavigate && (
        <button
          type="button"
          data-testid="festivals-bridge-calendar"
          onClick={() => onNavigate('calendar')}
          className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dj-info/40 bg-dj-info/10 px-3 min-h-[2.75rem] text-sm font-semibold text-dj-info cursor-pointer"
        >
          <Calendar className="h-4 w-4" aria-hidden="true" />
          {L('ପୂରା ମାସିକ କ୍ୟାଲେଣ୍ଡର', 'पूरा मासिक कैलेंडर', 'Full monthly calendar')}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
});

export default FestivalVratList;
