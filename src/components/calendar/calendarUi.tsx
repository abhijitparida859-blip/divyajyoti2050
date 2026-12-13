// Small controls used on the Calendar page and its screens.
import React from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

export const cardClass = 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-3.5 text-dj-text sm:p-5';
export const rowButtonClass =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]';

/** Equal-width choice (one is always on). */
export function Segments<T extends string>({ items, value, onChange, label, testId }: {
  items: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  label: string;
  testId: string;
}) {
  return (
    <div role="tablist" aria-label={label} data-testid={testId} className="flex gap-1 rounded-2xl border border-dj-line bg-dj-surface-2 p-1">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="tab"
          aria-selected={value === it.id}
          data-testid={`${testId}-${it.id}`}
          onClick={() => onChange(it.id)}
          className={`min-h-[2.75rem] min-w-0 flex-1 rounded-xl px-1.5 text-sm font-semibold leading-tight cursor-pointer ${
            value === it.id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text'
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Choice chips that wrap (or scroll sideways in one row). */
export function Chips<T extends string>({ items, value, onChange, label, testId, scroll }: {
  items: ReadonlyArray<{ id: T; label: string; color?: string; count?: string }>;
  value: T;
  onChange: (id: T) => void;
  label: string;
  testId: string;
  scroll?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-testid={testId}
      className={scroll ? 'no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1' : 'flex flex-wrap gap-1.5'}
    >
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          aria-pressed={value === it.id}
          data-testid={`${testId}-${it.id}`}
          onClick={() => onChange(it.id)}
          className={`inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
            value === it.id ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
          }`}
        >
          {it.color && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: it.color }} aria-hidden="true" />}
          {it.label}
          {it.count !== undefined && <span className="text-xs font-normal tabular-nums opacity-80">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** ‹ title › */
export const Stepper: React.FC<{
  title: React.ReactNode;
  onPrev: () => void;
  onNext: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  prevLabel: string;
  nextLabel: string;
  testId: string;
}> = ({ title, onPrev, onNext, canPrev = true, canNext = true, prevLabel, nextLabel, testId }) => (
  <div data-testid={testId} className="flex items-center gap-1 rounded-2xl border border-dj-line bg-dj-surface-2 p-1">
    <button type="button" onClick={onPrev} disabled={!canPrev} aria-label={prevLabel} data-testid={`${testId}-prev`} className="inline-flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer disabled:opacity-30">
      <ChevronLeft className="h-6 w-6" aria-hidden="true" />
    </button>
    <div className="min-w-0 flex-1 text-center text-base font-bold leading-tight text-dj-accent" aria-live="polite">{title}</div>
    <button type="button" onClick={onNext} disabled={!canNext} aria-label={nextLabel} data-testid={`${testId}-next`} className="inline-flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer disabled:opacity-30">
      <ChevronRight className="h-6 w-6" aria-hidden="true" />
    </button>
  </div>
);

export const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string; clearLabel: string; testId: string }> = ({ value, onChange, placeholder, clearLabel, testId }) => (
  <div className="relative">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
    <input
      type="search"
      value={value}
      data-testid={testId}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 pl-10 pr-11 text-base text-dj-text placeholder:text-dj-muted [&::-webkit-search-cancel-button]:hidden"
    />
    {value && (
      <button type="button" onClick={() => onChange('')} aria-label={clearLabel} className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full cursor-pointer">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    )}
  </div>
);
