// One page of the calendar book: month heading, weekday row and the dates. Always the same height
// (a month with five weeks gets taller rows), so nothing below moves when the page turns. While a
// month is still being worked out its dates are already there and the Panchang fills in.
import React from 'react';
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

interface Props {
  index: number;
  data: MonthData | undefined;
  isOdisha: boolean;
  filter: DayFilter;
  /** Day number picked on this page (0 = none here). */
  selectedDay: number;
  /** Day number of today on this page (0 = not this month). */
  todayDay: number;
  onSelect: (day: number) => void;
  /** False for a page that is only part of the turn. */
  live: boolean;
}

export const CalendarMonthPage: React.FC<Props> = React.memo(({ index, data, isOdisha, filter, selectedDay, todayDay, onSelect, live }) => {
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
    const tithi = day ? tTithiFromKey(day.panjika.tithi.nameKey) : '';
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
        className={`relative flex min-h-0 min-w-0 flex-col items-center overflow-hidden rounded-lg border px-0.5 pt-1 pb-0.5 text-center cursor-pointer md:items-start md:rounded-xl md:px-1.5 md:text-left ${
          selected ? 'border-dj-accent bg-dj-accent/20 ring-2 ring-dj-accent' : d === todayDay ? 'border-dj-good bg-dj-good/10' : 'border-dj-line/60'
        } ${!selected && d !== todayDay ? (day && !day.isShukla ? 'bg-dj-surface-2' : 'bg-dj-accent/10') : ''} ${match ? '' : 'opacity-30'}`}
      >
        <span className="flex w-full items-start justify-center gap-1 md:justify-between">
          <span className={`text-lg font-bold leading-none tabular-nums ${holiday || weekday === 0 ? 'text-dj-bad' : 'text-dj-text'}`}>{formatNumber(d)}</span>
          {solar !== undefined && (
            <span className="absolute right-1 top-0.5 text-[0.625rem] leading-none tabular-nums text-dj-muted max-[374px]:hidden md:static md:text-xs" aria-hidden="true">
              {formatNumber(solar)}
            </span>
          )}
        </span>
        <span className="mt-0.5 w-full truncate text-[min(0.6875rem,3vw)] leading-tight text-dj-muted md:text-xs">
          {day ? cellTithiName(day.panjika.tithi.number, tithi, language) : ' '}
        </span>
        {names.length > 0 && (
          <span className="mt-0.5 hidden w-full text-xs font-semibold leading-tight text-dj-accent md:line-clamp-2">{compactLabel(names[0])}</span>
        )}
        <span className="mt-auto flex h-2.5 items-center justify-center gap-0.5 md:absolute md:bottom-1 md:right-1.5">
          {day && (day.isPurnima || day.isAmavasya) && <MoonGlyph full={day.isPurnima} className="h-2.5 w-2.5" />}
          {day &&
            (filter === 'all'
              ? dotsOf(day, isOdisha)
              : match && filter !== 'purnima_amavasya'
                ? [filter]
                : []
            ).map((id) => <span key={id} className="h-1.5 w-1.5 rounded-full" style={{ background: colorOf(id) }} />)}
        </span>
      </button>
    );
  };

  return (
    <div className="flex h-full flex-col border border-dj-line bg-dj-surface px-1.5 pb-2 pt-2 sm:px-3" data-testid={live ? 'calendar-month-page' : undefined}>
      <div className="flex min-h-[3.25rem] flex-col items-center justify-center px-11 text-center">
        <span className="text-xl font-bold leading-tight text-dj-accent">
          {MONTH_NAMES[language][month]} {formatNumber(year)}
        </span>
        <span className="line-clamp-2 text-xs leading-snug text-dj-muted">{sub || ' '}</span>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5 text-center text-xs font-semibold md:gap-1" aria-hidden="true">
        {WEEKDAY_SHORT[language].map((w, i) => (
          <span key={w} className={`py-1 leading-none ${i === 0 ? 'text-dj-bad' : 'text-dj-muted'}`}>{w}</span>
        ))}
      </div>
      <div
        className="grid h-[21rem] flex-none auto-rows-fr grid-cols-7 gap-0.5 md:h-[34rem] md:gap-1"
        role="group"
        aria-label={`${MONTH_NAMES[language][month]} ${formatNumber(year)}`}
      >
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: total }, (_, i) => cell(i + 1))}
      </div>
      <p className="mt-1.5 flex items-center justify-center gap-4 text-[0.6875rem] leading-tight text-dj-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dj-line bg-dj-accent/20" aria-hidden="true" />{L('ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla paksha')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dj-line bg-dj-surface-2" aria-hidden="true" />{L('କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna paksha')}</span>
      </p>
    </div>
  );
});
CalendarMonthPage.displayName = 'CalendarMonthPage';
