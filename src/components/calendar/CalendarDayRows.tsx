// Days as rows: the week view, the month list, the festivals of the month and the search results
// of the year all use the same row. Tapping a row picks that date.
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import type { MonthlyVrat } from '../../core/panjika/monthlyVrats';
import { awayLabel, DayTag } from './CalendarDayCard';
import { festName, pickTri, solarDateLine, WEEKDAY_SHORT, MONTH_NAMES } from './calendarShared';

export interface DayRow {
  day: DynamicOdiaDayInfo;
  vrats: MonthlyVrat[];
}

interface Props {
  rows: DayRow[];
  isOdisha: boolean;
  today: Date;
  selected?: Date;
  /** Show the month under the date (rows of several months). */
  showMonth?: boolean;
  /** 'days': Tithi, Nakshatra and sunrise of every day. 'parva': only names, for festival lists. */
  kind: 'days' | 'parva';
  onSelect: (day: DynamicOdiaDayInfo) => void;
  testId: string;
}

const sameDay = (a: Date, b?: Date) => Boolean(b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate());
export const daysFrom = (from: Date, to: Date) =>
  Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000);

export const CalendarDayRows: React.FC<Props> = ({ rows, isOdisha, today, selected, showMonth, kind, onSelect, testId }) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tNakshatra } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  return (
    <ul data-testid={testId} className="space-y-1.5">
      {rows.map(({ day, vrats }) => {
        const isToday = sameDay(day.date, today);
        const picked = sameDay(day.date, selected);
        const away = daysFrom(today, day.date);
        return (
          <li key={day.dateStr}>
            <button
              type="button"
              data-testid={`calendar-row-${day.dateStr}`}
              aria-pressed={picked}
              onClick={() => onSelect(day)}
              className={`flex w-full items-center gap-3 rounded-2xl border px-2 py-2 text-left text-dj-text cursor-pointer active:scale-[0.99] ${
                kind === 'parva' ? 'border-x-transparent border-t-transparent ' : ''
              }${
                picked ? 'border-dj-accent bg-dj-accent/15' : isToday ? 'border-dj-good/60 bg-dj-good/10' : 'border-dj-line bg-dj-surface-2'
              }`}
            >
              <span className="flex w-[3.75rem] shrink-0 flex-col items-center rounded-xl bg-dj-surface px-0.5 py-1.5 text-center">
                <span className={`text-xl font-bold leading-none tabular-nums ${day.weekdayIdx === 0 || day.festivals.some((f) => f.isGovernmentHoliday) ? 'text-dj-bad' : 'text-dj-accent'}`}>
                  {formatNumber(day.dayOfMonth)}
                </span>
                {showMonth && <span className="mt-0.5 max-w-full break-words text-[0.6875rem] font-semibold leading-tight">{MONTH_NAMES[language][day.gregorianMonth]}</span>}
                <span className="mt-0.5 text-[0.6875rem] leading-tight text-dj-muted">{WEEKDAY_SHORT[language][day.weekdayIdx]}</span>
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                {kind === 'days' && (
                  <>
                    <span className="block text-sm font-semibold leading-snug">
                      {tTithiFromKey(day.panjika.tithi.nameKey)} · {tNakshatra(day.panjika.nakshatra.nameKey)}
                    </span>
                    <span className="block text-xs leading-snug text-dj-muted tabular-nums">
                      {[solarDateLine(day, isOdisha, language, formatNumber), `${formatTime(day.panjika.sunrise)} – ${formatTime(day.panjika.sunset)}`].filter(Boolean).join(' · ')}
                    </span>
                  </>
                )}
                {day.festivals.map((f) => (
                  <span key={f.id} className={`block font-semibold leading-snug break-words ${kind === 'parva' ? 'text-base' : 'text-sm text-dj-accent'}`}>
                    {festName(f, language)}
                    {f.isGovernmentHoliday && <> <DayTag tone="bad">{L('ଛୁଟି', 'छुट्टी', 'Holiday')}</DayTag></>}
                  </span>
                ))}
                {vrats.map((v) => (
                  <span key={v.id} className={`block leading-snug ${kind === 'parva' ? 'text-sm font-semibold' : 'text-sm text-dj-accent'}`}>
                    {v.name[language]}
                    {v.moonrise && <span className="text-xs font-normal text-dj-muted"> · {L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')} {formatTime(v.moonrise)}</span>}
                  </span>
                ))}
                {isOdisha && day.jagannathBesha && <span className="block text-xs leading-snug text-dj-muted">{day.jagannathBesha[language]}</span>}
                {kind === 'parva' && (
                  <span className="block text-xs leading-snug text-dj-muted">
                    {awayLabel(language, formatNumber, away)} · {tTithiFromKey(day.panjika.tithi.nameKey)}
                  </span>
                )}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
};
