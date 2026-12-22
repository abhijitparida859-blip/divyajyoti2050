// One page of the calendar book: a printed-page frame, month heading with two small paintings and the
// month's main festivals, weekday row with graha colour lines and the dates (days of the months before
// and after fill the grid). Always the same height
// (a month with five weeks gets taller rows), so nothing below moves when the page turns. While a
// month is still being worked out its dates are already there and the Panchang fills in.
import React, { Suspense, lazy } from 'react';
import type { ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { sceneForFestival, sceneForState } from '../../core/ui/regionalScenes';
import { useI18n } from '../../localization/i18n';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import {
  cellTithiName,
  compactLabel,
  daysInMonth,
  dotsOf,
  festName,
  FILTERS,
  isGovtHoliday,
  matchesFilter,
  MONTH_NAMES,
  monthOf,
  monthSpan,
  pickTri,
  solarDayNumber,
  WEEKDAY_SHORT,
  type DayFilter,
  type MonthData,
} from './calendarShared';

/** Small moon with its lit part (no gradients: there can be many on a page). */
export const MoonGlyph: React.FC<{ full: boolean; className?: string }> = ({ full, className }) => (
  <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill={full ? '#fcd34d' : '#1e293b'} stroke={full ? '#d4a017' : '#94a3b8'} strokeWidth="1.6" />
  </svg>
);

const colorOf = (id: DayFilter) => FILTERS.find((f) => f.id === id)?.color;

const CalendarMonthArt = lazy(() => import('./CalendarMonthArt'));

/** Two scenes per month, chosen by season. Odisha pages may show Puri / Konark / Chilika. */
const SEASON_SCENES: ReadonlyArray<[ScenicLandscapeKind, ScenicLandscapeKind]> = [
  ['sunflower_meadow', 'kalash_aarti'],
  ['bansuri_plume', 'rose_jharokha'],
  ['peacock_garden', 'parijat_blossom'],
  ['marigold_arch', 'himalayan_dawn'],
  ['lotus_pond', 'sunflower_meadow'],
  ['lotus_pond', 'bamboo_birds'],
  ['peacock_garden', 'bamboo_birds'],
  ['bansuri_plume', 'hibiscus_temple'],
  ['hibiscus_temple', 'sharad_cranes'],
  ['sharad_cranes', 'kalash_aarti'],
  ['marigold_arch', 'moonlit_jasmine'],
  ['tulsi_chaura', 'moonlit_jasmine'],
];
const ODISHA_SCENES: Partial<Record<number, [ScenicLandscapeKind, ScenicLandscapeKind]>> = {
  4: ['lotus_pond', 'konark_beach'],
  5: ['puri_sunrise', 'bamboo_birds'],
  6: ['puri_sunrise', 'chilika_swans'],
  10: ['varanasi_ghat', 'chilika_swans'],
};

function monthScenes(month: number, isOdisha: boolean): [ScenicLandscapeKind, ScenicLandscapeKind] {
  return (isOdisha && ODISHA_SCENES[month]) || SEASON_SCENES[month] || SEASON_SCENES[0];
}

/** Picture of each heading festival: the festival's own scene, else the state's, else the season's. */
function headScenes(
  month: number,
  stateEn: string,
  heads: Array<{ key: string }>
): [ScenicLandscapeKind, ScenicLandscapeKind] {
  const season = monthScenes(month, stateEn === 'Odisha');
  const state = sceneForState(month, stateEn);
  const out: ScenicLandscapeKind[] = [];
  for (let i = 0; i < 2; i++) {
    const want = sceneForFestival(heads[i]?.key, stateEn) ?? (i === 0 ? state : null) ?? season[i];
    out.push(out.includes(want) ? (season[i] !== want ? season[i] : season[1 - i]) : want);
  }
  return [out[0], out[1]];
}


/** Colour of each weekday's graha (Ravi, Soma, Mangala, Budha, Guru, Shukra, Shani): a thin line under its name. */
const GRAHA_STRIPE = ['#e4572e', '#a3aab5', '#d62839', '#2f9e44', '#e0a800', '#e64980', '#4c5fd5'];

/** Under a small picture a long name keeps its first part: "Gandhi Jayanti & Lal Bahadur…" -> "Gandhi Jayanti". */
function headName(name: string): string {
  const full = compactLabel(name);
  if (full.length <= 18) return full;
  const first = full.split(/\s*[,;•]\s*|\s+(?:ଓ|एवं|व|और|&|and)\s+/)[0].trim();
  if (first.length < 5) return full;
  const birthday = /(ଜୟନ୍ତୀ|जयंती|Jayanti)$/.exec(full)?.[1];
  return birthday && !first.includes(birthday) ? `${first} ${birthday}` : first;
}

/** Up to two festivals of the month for the pictures: holidays and Sankranti first, then the rest. */
function headlineDays(data: MonthData | undefined, language: 'or' | 'hi' | 'en'): Array<{ day: number; name: string; key: string }> {
  if (!data) return [];
  const scored = data.days
    .filter((d) => d.festivals.length > 0)
    .map((d) => ({
      day: d.dayOfMonth,
      name: headName(festName(d.festivals[0], language)),
      key: d.festivals[0].nameEn,
      score: (isGovtHoliday(d) ? 2 : 0) + (d.isSankranti ? 1 : 0),
    }));
  const picked = [...scored].sort((a, b) => b.score - a.score || a.day - b.day).slice(0, 2);
  return picked.sort((a, b) => a.day - b.day);
}


interface Props {
  index: number;
  data: MonthData | undefined;
  isOdisha: boolean;
  /** State of the place in the top bar: picks the pictures. */
  stateEn: string;
  filter: DayFilter;
  /** Day number picked on this page (0 = none here). */
  selectedDay: number;
  /** Day number of today on this page (0 = not this month). */
  todayDay: number;
  onSelect: (day: number) => void;
  /** False for a page that is only part of the turn. */
  live: boolean;
}

export const CalendarMonthPage: React.FC<Props> = React.memo(({ index, data, isOdisha, stateEn, filter, selectedDay, todayDay, onSelect, live }) => {
  const { language, formatNumber, tTithiFromKey } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const { year, month } = monthOf(index);
  const total = daysInMonth(year, month);
  const lead = new Date(year, month, 1).getDay();
  const span = data ? monthSpan(data, isOdisha, language) : null;
  const sub = span ? [span.solar, span.lunar].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ') : '';

  const cell = (d: number) => {
    const day: DynamicOdiaDayInfo | undefined = data?.days[d - 1];
    const weekday = (lead + d - 1) % 7;
    const holiday = Boolean(day && isGovtHoliday(day));
    const match = !day || matchesFilter(day, data, filter, isOdisha);
    const selected = d === selectedDay;
    const isToday = d === todayDay;
    const shukla = Boolean(day?.isShukla);
    const tithi = day ? tTithiFromKey(day.panjika.tithi.nameKey) : '';
    const cellName = day ? cellTithiName(day.panjika.tithi.number, tithi, language) : '';
    const solar = day ? solarDayNumber(day, isOdisha) : undefined;
    const names = day ? day.festivals.map((f) => festName(f, language)) : [];
    return (
      <button
        key={d}
        type="button"
        tabIndex={live ? 0 : -1}
        data-testid={live ? `calendar-day-${d}` : undefined}
        aria-pressed={selected}
        aria-current={d === todayDay ? 'date' : undefined}
        aria-label={`${formatNumber(d)} ${MONTH_NAMES[language][month]}${tithi ? `, ${tithi}` : ''}${names.length ? `, ${names.join(', ')}` : ''}`}
        onClick={() => onSelect(d)}
        className={`relative flex min-h-0 min-w-0 flex-col items-center overflow-hidden rounded-lg border px-0 pt-1 pb-0.5 text-center cursor-pointer md:items-start md:rounded-xl md:px-1.5 md:text-left ${
          isToday
            ? 'border-dj-accent bg-dj-accent shadow-md'
            : selected
              ? 'border-dj-accent bg-dj-accent/15 ring-2 ring-dj-accent'
              : 'border-dj-line/50 bg-dj-surface-2'
        } ${match ? '' : 'opacity-30'}`}
      >
        <span className={`flex w-full items-start justify-center gap-1 md:justify-between ${solar !== undefined && d >= 10 ? 'min-[375px]:max-md:pr-2.5' : ''}`}>
          <span className={`text-[min(1.125rem,4.9vw)] font-bold leading-none tabular-nums md:text-lg ${isToday ? 'text-dj-on-accent' : holiday || weekday === 0 ? 'text-dj-bad' : 'text-dj-text'}`}>{formatNumber(d)}</span>
          {solar !== undefined && (
            <span className={`absolute right-0.5 top-0.5 text-[min(0.625rem,2.5vw)] leading-none tabular-nums max-[374px]:hidden md:static md:text-xs ${isToday ? 'text-dj-on-accent/80' : 'text-dj-muted'}`} aria-hidden="true">
              {formatNumber(solar)}
            </span>
          )}
        </span>
        <span className={`mt-1 w-full overflow-hidden whitespace-nowrap leading-tight md:text-xs md:tracking-normal ${cellName.length >= 8 && language !== 'hi' ? 'text-[min(0.6875rem,2.72vw)] tracking-[-0.03em]' : 'text-[min(0.6875rem,2.95vw)] tracking-[-0.015em]'} ${isToday ? 'text-dj-on-accent' : shukla ? 'text-dj-accent' : 'text-dj-muted'}`}>
          {day ? cellName : ' '}
        </span>
        {names.length > 0 && (
          <span className="mt-0.5 hidden w-full text-xs font-semibold leading-tight text-dj-accent md:line-clamp-3">{compactLabel(names[0])}</span>
        )}
        <span className="mt-auto flex h-2.5 items-center justify-center gap-0.5 md:absolute md:bottom-1 md:right-1.5">
          {day && (day.isPurnima || day.isAmavasya) && <MoonGlyph full={day.isPurnima} className="h-2.5 w-2.5" />}
          {day &&
            (filter === 'all'
              ? dotsOf(day, isOdisha)
              : match && filter !== 'purnima_amavasya'
                ? [filter]
                : []
            ).map((id) => <span key={id} className={`h-1.5 w-1.5 rounded-full ${isToday ? 'ring-1 ring-dj-on-accent' : ''}`} style={{ background: isToday && id === 'festival' ? 'rgb(var(--dj-on-accent))' : colorOf(id) }} />)}
        </span>
      </button>
    );
  };

  const heads = headlineDays(data, language);
  const scenes = headScenes(month, stateEn, heads);
  const rows = Math.ceil((lead + total) / 7);
  const prevTotal = daysInMonth(month === 0 ? year - 1 : year, month === 0 ? 11 : month - 1);
  const trail = rows * 7 - lead - total;

  const medallion = (side: 0 | 1) => {
    const h = heads[side];
    const pic = (
      <span className="block aspect-[13/10] w-full overflow-hidden rounded-lg border border-dj-accent/40 bg-dj-surface-2 shadow-sm">
        <Suspense fallback={null}>
          <CalendarMonthArt kind={scenes[side] as ScenicLandscapeKind} />
        </Suspense>
      </span>
    );
    const caption = h ? (
      <span className="mt-0.5 line-clamp-4 text-center text-[min(0.6875rem,3.2vw)] font-semibold md:line-clamp-3 leading-tight text-dj-text">
        <span className="text-dj-accent">{formatNumber(h.day)}</span> {h.name}
      </span>
    ) : null;
    if (!h) return <span className="flex w-full flex-col">{pic}</span>;
    return (
      <button
        type="button"
        tabIndex={live ? 0 : -1}
        data-testid={live ? `calendar-head-${side}` : undefined}
        onClick={() => onSelect(h.day)}
        aria-label={`${formatNumber(h.day)} ${MONTH_NAMES[language][month]}: ${h.name}`}
        className="flex w-full flex-col items-stretch cursor-pointer active:scale-[0.98]"
      >
        {pic}
        {caption}
      </button>
    );
  };

  return (
    <div
      className="flex h-full flex-col rounded-2xl border-2 border-dj-accent/45 bg-dj-surface px-0.5 pb-2 pt-2 shadow-[inset_0_0_0_3px_rgb(var(--dj-surface)),inset_0_0_0_4px_rgb(var(--dj-accent)/0.3)] sm:px-3"
      data-testid={live ? 'calendar-month-page' : undefined}
    >
      <div className="grid grid-cols-[min(4.75rem,21vw)_minmax(0,1fr)_min(4.75rem,21vw)] items-start gap-1.5 px-1.5 pt-1 md:grid-cols-[minmax(0,7rem)_minmax(0,1fr)_minmax(0,7rem)]">
        {medallion(0)}
        <div className="flex min-h-[3.25rem] flex-col items-center justify-center pt-1 text-center">
          <span className="text-[min(1.375rem,6.1vw)] font-bold leading-tight text-dj-accent md:text-2xl" data-testid={live ? 'calendar-page-title' : undefined}>
            {MONTH_NAMES[language][month]} {formatNumber(year)}
          </span>
          <span className="line-clamp-4 text-[min(0.75rem,3.4vw)] font-semibold leading-snug text-dj-text md:line-clamp-3 md:text-xs">{sub || ' '}</span>
          {span?.era ? <span className="line-clamp-2 text-[0.6875rem] leading-snug text-dj-muted">{span.era}</span> : null}
        </div>
        {medallion(1)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-px min-[400px]:gap-0.5 text-center text-xs font-semibold md:gap-1" aria-hidden="true">
        {WEEKDAY_SHORT[language].map((w, i) => (
          <span key={w} className={`flex flex-col items-center gap-1 pb-1 leading-none ${i === 0 ? 'text-dj-bad' : 'text-dj-text'}`}>
            {w}
            <span className="h-[3px] w-4/5 rounded-full" style={{ background: GRAHA_STRIPE[i] }} />
          </span>
        ))}
      </div>
      <div
        className="grid h-[21rem] flex-none auto-rows-fr grid-cols-7 gap-px min-[400px]:gap-0.5 md:h-[34rem] md:gap-1"
        role="group"
        aria-label={`${MONTH_NAMES[language][month]} ${formatNumber(year)}`}
      >
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} aria-hidden="true" className="flex items-start justify-center pt-1.5 text-lg font-semibold leading-none tabular-nums text-dj-muted/40">
            {formatNumber(prevTotal - lead + i + 1)}
          </span>
        ))}
        {Array.from({ length: total }, (_, i) => cell(i + 1))}
        {Array.from({ length: trail }, (_, i) => (
          <span key={`a${i}`} aria-hidden="true" className="flex items-start justify-center pt-1.5 text-lg font-semibold leading-none tabular-nums text-dj-muted/40">
            {formatNumber(i + 1)}
          </span>
        ))}
      </div>
      <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-1 text-[0.6875rem] leading-tight text-dj-muted">
        <span className="font-semibold text-dj-accent">{L('ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla paksha')}</span>
        <span className="font-semibold">{L('କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna paksha')}</span>
        <span>{L('ତାରିଖ ଦବାନ୍ତୁ: ତଳେ ସେଦିନର ପାଞ୍ଜି', 'तारीख़ दबाएँ: नीचे उस दिन का पंचांग', 'Tap a date: its Panchang shows below')}</span>
      </p>
    </div>
  );
});
CalendarMonthPage.displayName = 'CalendarMonthPage';
