// ============================================================================
//  FESTIVALS & VRATS — coming days of the Panchang page, one row per day
//  • Every festival of the state's calendar plus the monthly vrats (Ekadashi, Pradosh,
//    Sankashti, Shivaratri, Purnima, Amavasya) from core/panjika/monthlyVrats.ts
//  • All / Festivals / Vrats filter; more days on request
//  • Days are worked out a few at a time so the screen never freezes on a small phone
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, ChevronDown, ChevronRight, Moon } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { calculateOdiaCalendarDay } from '../../core/panjika/odia_calendar_engine';
import { extraVratsOf, isVratFestival } from '../../core/panjika/monthlyVrats';
import { addCivilDays, civilDate, getIstCivilDateParts, type CivilDateParts } from '../../core/astronomy/istTime';
import type { NavTab } from '../layout/NavigationBar';
import { SevaBadge } from '../layout/SevaIcons';
import { TwinkleStars } from '../common/TwinkleStars';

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
  };
}

const MONTHS: Tr[] = [
  { or: 'ଜାନୁଆରୀ', hi: 'जनवरी', en: 'Jan' }, { or: 'ଫେବୃଆରୀ', hi: 'फ़रवरी', en: 'Feb' }, { or: 'ମାର୍ଚ୍ଚ', hi: 'मार्च', en: 'Mar' },
  { or: 'ଏପ୍ରିଲ୍', hi: 'अप्रैल', en: 'Apr' }, { or: 'ମେ', hi: 'मई', en: 'May' }, { or: 'ଜୁନ୍', hi: 'जून', en: 'Jun' },
  { or: 'ଜୁଲାଇ', hi: 'जुलाई', en: 'Jul' }, { or: 'ଅଗଷ୍ଟ', hi: 'अगस्त', en: 'Aug' }, { or: 'ସେପ୍ଟେମ୍ବର', hi: 'सितंबर', en: 'Sep' },
  { or: 'ଅକ୍ଟୋବର', hi: 'अक्टूबर', en: 'Oct' }, { or: 'ନଭେମ୍ବର', hi: 'नवंबर', en: 'Nov' }, { or: 'ଡିସେମ୍ବର', hi: 'दिसंबर', en: 'Dec' },
];
const WEEKDAYS: Tr[] = [
  { or: 'ରବିବାର', hi: 'रविवार', en: 'Sun' }, { or: 'ସୋମବାର', hi: 'सोमवार', en: 'Mon' }, { or: 'ମଙ୍ଗଳବାର', hi: 'मंगलवार', en: 'Tue' },
  { or: 'ବୁଧବାର', hi: 'बुधवार', en: 'Wed' }, { or: 'ଗୁରୁବାର', hi: 'गुरुवार', en: 'Thu' }, { or: 'ଶୁକ୍ରବାର', hi: 'शुक्रवार', en: 'Fri' },
  { or: 'ଶନିବାର', hi: 'शनिवार', en: 'Sat' },
];

type Filter = 'all' | 'fest' | 'vrat';
const FIRST_DAYS = 8; // drawn at once
const STEP = 4; // days per slice after that
const PAGE = 60; // days per "more" tap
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

      <ul className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-2">
        {rows.map((d) => (
          <li key={d.iso}>
            <button
              type="button"
              data-testid={`upcoming-festival-${d.iso}`}
              onClick={() => onSelectDate?.(d.iso)}
              className={`flex h-full w-full items-start gap-3 rounded-2xl border p-2.5 text-left cursor-pointer transition-colors hover:border-dj-accent/60 active:scale-[0.99] ${
                d.daysAway === 0 ? 'border-dj-good/50 bg-dj-good/10' : 'border-dj-line bg-dj-surface-2'
              }`}
            >
              <span className="flex w-[4.25rem] shrink-0 flex-col items-center rounded-xl bg-dj-surface px-1 py-1.5 text-center">
                <span className="text-xl font-bold leading-none tabular-nums text-dj-accent">{formatNumber(d.parts.day)}</span>
                <span className="mt-0.5 text-[0.6875rem] font-semibold leading-tight">{MONTHS[d.parts.month][language]}</span>
                {d.parts.year !== todayParts.year && (
                  <span className="text-[0.6875rem] leading-tight text-dj-muted tabular-nums">{formatNumber(d.parts.year)}</span>
                )}
                <span className="text-[0.6875rem] leading-tight text-dj-muted">{WEEKDAYS[d.weekday][language]}</span>
              </span>
              <span className="min-w-0 flex-1 space-y-1.5">
                <span className="block text-xs font-semibold text-dj-muted leading-snug">
                  <span className={d.daysAway <= 1 ? 'text-dj-good' : ''}>{away(d.daysAway)}</span>
                  {' · '}
                  <Moon className="inline h-3 w-3 -mt-0.5" aria-hidden="true" /> {tTithiFromKey(d.tithiKey)}
                </span>
                {d.entries.map((e) => (
                  <span key={e.id} className="block">
                    <span className="text-base font-semibold leading-snug break-words">{e.name[language]}</span>
                    {e.isHoliday && (
                      <span className="ml-1.5 inline-block rounded-full bg-dj-bad/15 px-2 text-xs font-semibold text-dj-bad align-middle">
                        {L('ସରକାରୀ ଛୁଟି', 'सरकारी छुट्टी', 'Govt holiday')}
                      </span>
                    )}
                    {e.note[language] && <span className="text-sm text-dj-muted leading-snug line-clamp-3">{e.note[language]}</span>}
                    {e.moonrise && (
                      <span className="block text-sm leading-snug tabular-nums">
                        {L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')}: {formatTime(e.moonrise)}
                      </span>
                    )}
                  </span>
                ))}
                <span className="block text-xs text-dj-muted leading-snug break-words">
                  {d.isSolarMonth ? L('ସୌର ମାସ', 'सौर मास', 'Solar date') : L('ଚାନ୍ଦ୍ର ମାସ', 'चंद्र मास', 'Lunar month')}: {d.monthLine[language]}
                </span>
              </span>
              <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {rows.length === 0 && !loading && (
        <p className="mt-3 text-sm text-dj-muted">{L('ଏହି ଦିନମାନଙ୍କରେ କିଛି ନାହିଁ।', 'इन दिनों में कुछ नहीं है।', 'Nothing in these days.')}</p>
      )}
      {loading ? (
        <div data-testid="festivals-loading" className="mt-2 h-14 rounded-2xl bg-dj-surface-2 animate-pulse" aria-hidden="true" />
      ) : (
        limit < MAX_DAYS && (
          <button
            type="button"
            data-testid="festivals-more"
            onClick={() => setLimit((v) => Math.min(MAX_DAYS, v + PAGE))}
            className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dj-line px-3 min-h-[2.75rem] text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer"
          >
            {L('ଆହୁରି ୨ ମାସ ଦେଖନ୍ତୁ', 'अगले २ महीने और देखें', 'Show 2 more months')}
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )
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
