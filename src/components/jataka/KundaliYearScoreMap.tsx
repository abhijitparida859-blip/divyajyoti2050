// ============================================================================
//  365-DAY COLOUR MAP OF THE YEAR (Kundali year and whole-life books)
//  One row per month, one small square per day, coloured by the day's rating from the
//  yearly forecast engine. Nothing is added here: a missing day stays an empty square.
//  HTML squares (not SVG), so the month names use the page's own Odia / Hindi font.
// ============================================================================
import React from 'react';

export type DayRating = 'Excellent' | 'Good' | 'Average' | 'Caution' | 'Avoid';

export const RATING_FILL: Record<DayRating, string> = {
  Excellent: '#059669',
  Good: '#38bdf8',
  Average: '#fbbf24',
  Caution: '#fb923c',
  Avoid: '#e11d48',
};

interface Props {
  /** Month key (yyyy-mm) and its days, in order. */
  months: [string, { dateStr: string; rating: string; score: number }[]][];
  monthName: (ym: string) => string;
  ratingName: (r: DayRating) => string;
  formatNumber: (v: string | number) => string;
  title: string;
}

const ORDER: DayRating[] = ['Excellent', 'Good', 'Average', 'Caution', 'Avoid'];

export const YearScoreMap: React.FC<Props> = ({ months, monthName, ratingName, formatNumber, title }) => {
  if (months.length === 0) return null;
  const counts: Record<DayRating, number> = { Excellent: 0, Good: 0, Average: 0, Caution: 0, Avoid: 0 };
  months.forEach(([, days]) => days.forEach((d) => {
    if (d.rating in counts) counts[d.rating as DayRating] += 1;
  }));
  return (
    <div data-testid="kundali-year-score-map" className="mt-2">
      <div className="book-subhead">{title}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(31, minmax(0, 1fr))', gap: 2, alignItems: 'center' }}>
        <span />
        {Array.from({ length: 31 }, (_, i) => (
          <span key={i} style={{ fontSize: 6.8, textAlign: 'center', color: '#78716c', fontWeight: 700, lineHeight: 1.1 }}>
            {i % 5 === 0 || i === 30 ? formatNumber(i + 1) : ''}
          </span>
        ))}
        {months.map(([ym, days]) => {
          const byDay = new Map(days.map((d) => [Number(d.dateStr.slice(8, 10)), d]));
          return (
            <React.Fragment key={ym}>
              <span style={{ fontSize: 8.2, fontWeight: 800, color: '#44403c', whiteSpace: 'nowrap', overflow: 'hidden', lineHeight: 1.3 }}>{monthName(ym)}</span>
              {Array.from({ length: 31 }, (_, i) => {
                const d = byDay.get(i + 1);
                return (
                  <span
                    key={i}
                    title={d ? `${d.dateStr} • ${formatNumber(d.score)}` : undefined}
                    style={{
                      display: 'block',
                      height: 11,
                      borderRadius: 2,
                      background: d ? RATING_FILL[(d.rating as DayRating)] ?? '#e7e5e4' : '#f5f5f4',
                      border: d ? '0.5px solid #ffffff' : '0.5px dashed #e7e5e4',
                    }}
                  />
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 5, fontSize: 8.6, color: '#44403c', fontWeight: 700 }}>
        {ORDER.map((r) => (
          <span key={r} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: RATING_FILL[r], display: 'inline-block' }} />
            {ratingName(r)} {formatNumber(counts[r])}
          </span>
        ))}
      </div>
    </div>
  );
};
