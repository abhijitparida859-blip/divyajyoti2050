// The books of one page (Kundali: 4, Milan: 3), side by side above the open book: all in view on a
// 360 px phone, the open one filled with colour. The filled one that also has a year opens the list
// of years when it is tapped again.
import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface BookChoice {
  id: string;
  label: string;
  /** One short fact under the name: pages, chapters, the year. */
  sub?: string;
  /** A second choice inside this book, e.g. its year. */
  more?: { label: string; value: number; options: readonly number[]; text: (v: number) => string; onPick: (v: number) => void };
}

export interface BookChoices {
  /** Says what is picked here, for screen readers. */
  label: string;
  value: string;
  items: readonly BookChoice[];
  onPick: (id: string) => void;
}

const COLS: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' };

export const BookPicker: React.FC<BookChoices & { testId: string }> = ({ label, value, items, onPick, testId }) => (
  <div className="border-b border-dj-line bg-dj-surface px-2 pb-1.5 pt-1.5 print:hidden">
    <div role="radiogroup" aria-label={label} data-testid={`${testId}-books`} className={`mx-auto grid max-w-3xl gap-1.5 ${COLS[items.length] ?? 'grid-cols-2'}`}>
      {items.map((b) => {
        const on = b.id === value;
        const more = on ? b.more : undefined;
        return (
          <div key={b.id} className="relative flex min-w-0">
            <button
              type="button"
              role="radio"
              aria-checked={on}
              data-testid={`${testId}-book-${b.id}`}
              onClick={() => {
                if (!on) onPick(b.id);
              }}
              className={`flex min-h-[3.25rem] w-full min-w-0 flex-col items-center justify-center rounded-xl border-2 px-0.5 py-1 text-center leading-tight cursor-pointer active:scale-[0.98] ${
                on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
              }`}
            >
              <span className="max-w-full text-[0.8125rem] font-bold [overflow-wrap:anywhere]">{b.label}</span>
              {b.sub && (
                <span className={`mt-0.5 inline-flex max-w-full items-center gap-0.5 text-[0.75rem] tabular-nums ${on ? '' : 'text-dj-muted'}`}>
                  {b.sub}
                  {more && <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </span>
              )}
            </button>
            {more && (
              <select
                data-testid={`${testId}-book-${b.id}-more`}
                aria-label={more.label}
                value={more.value}
                onChange={(e) => more.onPick(Number(e.target.value))}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                {more.options.map((v) => (
                  <option key={v} value={v}>
                    {more.text(v)}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
