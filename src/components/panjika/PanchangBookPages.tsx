// ============================================================================
//  PANCHANG BOOK PAGES — one printed-panchang style page (cream paper, brown ink)
//  Used twice: on screen inside PanchangBookReader and off-screen for the PDF.
//  Sizes are in em: on screen the page font is 1rem (follows the user's text size),
//  for the PDF it is a fixed pixel size so every saved PDF looks the same.
//  The page keeps its paper colours in every app theme, like a real book.
// ============================================================================
import React from 'react';
import type { BookPage, BookRow, BookTone, PanchangBookData } from './panchangBook';

export const BOOK_PAPER = '#FFFBF1';
const INK = '#3B2614';
const MUTED = '#6F5134';
const ACCENT = '#9A3412';
const RULE = '#E6D2AC';
const VERSE_BG = '#FBF1DD';
const TONE_COLOR: Record<BookTone, string> = {
  good: '#15803D',
  bad: '#B91C1C',
  info: '#1D4ED8',
  neutral: MUTED,
};

/**
 * Rows whose value is a sentence are shown under their label instead of beside it.
 * Counted in visible letters (Odia / Devanagari vowel signs and viramas do not add width);
 * the wider PDF page keeps time ranges beside their label.
 */
const STACK_VALUE_OVER = { screen: 26, print: 40 };
const visibleLength = (s: string) => s.replace(/\p{M}/gu, '').length;

const SunMandala: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
    <circle cx="60" cy="60" r="56" fill="none" stroke={ACCENT} strokeWidth="1.2" strokeDasharray="2 3" />
    <circle cx="60" cy="60" r="40" fill="none" stroke={ACCENT} strokeWidth="1" />
    {Array.from({ length: 16 }, (_, i) => {
      const a = (i * 22.5 * Math.PI) / 180;
      const r1 = i % 2 === 0 ? 24 : 28;
      return (
        <line
          key={i}
          x1={60 + r1 * Math.cos(a)}
          y1={60 + r1 * Math.sin(a)}
          x2={60 + 40 * Math.cos(a)}
          y2={60 + 40 * Math.sin(a)}
          stroke={ACCENT}
          strokeWidth="1"
        />
      );
    })}
    <circle cx="60" cy="60" r="18" fill="#F5C76B" stroke={ACCENT} strokeWidth="1.2" />
    <circle cx="60" cy="60" r="7" fill={ACCENT} />
  </svg>
);

const Diamond: React.FC = () => (
  <svg viewBox="0 0 10 10" aria-hidden="true" className="h-[0.55em] w-[0.55em] shrink-0">
    <path d="M5 0L10 5L5 10L0 5Z" fill={ACCENT} />
  </svg>
);

/** `dense` (PDF pages) uses tighter row spacing so the long tables fit one A5 page. */
const Row: React.FC<{ row: BookRow; dense?: boolean }> = ({ row, dense }) => {
  const stacked = visibleLength(row.value) > STACK_VALUE_OVER[dense ? 'print' : 'screen'];
  const valueColor = row.tone && row.tone !== 'neutral' ? TONE_COLOR[row.tone] : INK;
  const dot = row.tone ? (
    <span
      aria-hidden="true"
      className="mt-[0.42em] inline-block h-[0.5em] w-[0.5em] shrink-0 rounded-full"
      style={{ background: TONE_COLOR[row.tone] }}
    />
  ) : null;
  return (
    <li className={dense ? 'py-[0.24em]' : 'py-[0.34em]'} data-book-row="" style={{ borderBottom: `1px dotted ${RULE}` }}>
      <div className="flex items-start gap-[0.5em]">
        {dot}
        <div className="min-w-0 flex-1">
          {stacked ? (
            <>
              <div className="text-[0.875em] font-medium leading-snug">{row.label}</div>
              <div className="mt-[0.1em] text-[0.875em] font-semibold leading-snug break-words" style={{ color: valueColor }}>
                {row.value}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-x-[0.75em]">
              <span className="min-w-0 text-[0.875em] font-medium leading-snug break-words">{row.label}</span>
              {row.value && (
                <span
                  className="ml-auto text-right text-[0.875em] font-semibold leading-snug tabular-nums"
                  style={{ color: valueColor }}
                >
                  {row.value}
                </span>
              )}
            </div>
          )}
          {row.note && (
            <p className="mt-[0.12em] text-[0.75em] leading-snug break-words" style={{ color: MUTED }}>
              {row.note}
            </p>
          )}
        </div>
      </div>
    </li>
  );
};

export interface PanchangBookPageProps {
  data: PanchangBookData;
  index: number;
  formatNumber: (n: number | string) => string;
  /** 'print' renders the fixed-size page used for the PDF. */
  variant: 'screen' | 'print';
  /** Contents page: jump to a page (screen only). */
  onJump?: (index: number) => void;
  /** Invisible copy used only to give every page the height of the tallest one (no test ids). */
  sizer?: boolean;
}

export const PanchangBookPage: React.FC<PanchangBookPageProps> = ({ data, index, formatNumber, variant, onJump, sizer }) => {
  const page: BookPage = data.pages[index];
  if (!page) return null;
  const isPrint = variant === 'print';

  const header =
    page.kind === 'cover' ? null : (
      <header className="text-center">
        <div className="text-[0.75em] leading-snug" style={{ color: MUTED }}>
          {data.brandLine}
        </div>
        <div className="mt-[0.3em] flex items-center gap-[0.5em]">
          <span className="h-px flex-1" style={{ background: RULE }} />
          <Diamond />
          <h2 className="text-[1.05em] font-semibold leading-snug" style={{ color: ACCENT }}>
            {page.chapter}
          </h2>
          <Diamond />
          <span className="h-px flex-1" style={{ background: RULE }} />
        </div>
      </header>
    );

  let body: React.ReactNode = null;
  if (page.kind === 'cover') {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-[0.45em] py-[0.5em] text-center">
        <SunMandala className="h-[5.5em] w-[5.5em]" />
        <div className="mt-[0.4em] text-[0.8125em]" style={{ color: MUTED }}>
          {data.brandLine}
        </div>
        <h1 className="text-[1.9em] font-bold leading-tight" style={{ color: ACCENT }}>
          {data.title}
        </h1>
        <span className="my-[0.2em] h-px w-2/3" style={{ background: RULE }} />
        <p className="text-[1.1em] font-semibold leading-snug">
          {data.weekdayLabel}, {data.dateLabel}
        </p>
        <p className="text-[0.9375em] leading-snug">{data.tithiLine}</p>
        {data.regionalDateLine && (
          <p className="text-[0.8125em] leading-snug" style={{ color: MUTED }}>
            {data.regionalDateLine}
          </p>
        )}
        <p className="mt-[0.5em] text-[0.9375em] font-medium leading-snug">{data.placeLabel}</p>
        <p className="text-[0.75em] leading-snug" style={{ color: MUTED }}>
          {data.paddhatiLabel}
        </p>
      </div>
    );
  } else if (page.kind === 'contents') {
    body = (
      <ol className="mt-[0.5em]">
        {data.pages.map((pg, i) => {
          if (i < 2) return null;
          const inner = (
            <>
              <span className="w-[1.7em] shrink-0 font-semibold" style={{ color: ACCENT }}>
                {formatNumber(i - 1)}.
              </span>
              <span className="min-w-0 flex-1 leading-snug">{pg.chapter}</span>
              <span className="shrink-0 tabular-nums" style={{ color: MUTED }}>
                {formatNumber(i + 1)}
              </span>
            </>
          );
          return (
            <li key={pg.id} style={{ borderBottom: `1px dotted ${RULE}` }}>
              {onJump && !isPrint ? (
                <button
                  type="button"
                  tabIndex={sizer ? -1 : undefined}
                  data-testid={sizer ? undefined : `panchang-book-toc-${pg.id}`}
                  onClick={() => onJump(i)}
                  className="flex w-full min-h-[2.75rem] items-center gap-[0.5em] text-left text-[0.9375em] cursor-pointer active:opacity-70"
                >
                  {inner}
                </button>
              ) : (
                <div className="flex items-center gap-[0.5em] py-[0.42em] text-[0.9375em]">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  } else if (page.kind === 'shloka') {
    body = (
      <div className="mt-[0.3em]">
        {(page.shlokas || []).map((s, i) => (
          <div
            key={i}
            className="mt-[0.7em] rounded-[0.4em] p-[0.75em]"
            style={{ background: VERSE_BG, border: `1px solid ${RULE}` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-[0.5em] text-[0.75em] font-semibold" style={{ color: ACCENT }}>
              <span>{s.heading}</span>
              <span>{s.reference}</span>
            </div>
            <p className="mt-[0.45em] whitespace-pre-line text-center font-serif text-[1em] leading-relaxed">{s.sanskrit}</p>
            <p className="mt-[0.45em] text-[0.8125em] italic leading-snug" style={{ color: MUTED }}>
              “{s.meaning}”
            </p>
          </div>
        ))}
      </div>
    );
  } else if (page.kind === 'back') {
    body = (
      <div className="mt-[0.6em] flex flex-1 flex-col">
        {(page.paragraphs || []).map((para, i) => (
          <p key={i} className="mt-[0.6em] text-[0.875em] leading-relaxed">
            {para}
          </p>
        ))}
        <div className="mt-auto flex flex-col items-center gap-[0.3em] pt-[1em] text-center">
          <SunMandala className="h-[3.2em] w-[3.2em]" />
          <div className="text-[0.9375em] font-semibold" style={{ color: ACCENT }}>
            {data.language === 'or' ? '॥ ଶୁଭମସ୍ତୁ ॥' : data.language === 'hi' ? '॥ शुभमस्तु ॥' : '॥ Shubham Astu ॥'}
          </div>
          <div className="text-[0.75em]" style={{ color: MUTED }}>
            {data.brandLine}
          </div>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="mt-[0.3em]">
        {page.intro && (
          <p className="mt-[0.35em] text-[0.8125em] leading-snug" style={{ color: MUTED }}>
            {page.intro}
          </p>
        )}
        {(page.sections || []).map((s, si) => (
          <section key={si} className="mt-[0.6em]">
            {s.title && (
              <h3 className="mb-[0.15em] text-[0.875em] font-semibold" style={{ color: ACCENT }}>
                {s.title}
              </h3>
            )}
            <ul>
              {s.rows.map((r, ri) => (
                <Row key={ri} row={r} dense={isPrint} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <article
      data-testid={sizer ? undefined : `panchang-book-page-${page.id}`}
      data-book-print-page={isPrint ? page.id : undefined}
      className="relative flex flex-col rounded-[0.5em]"
      style={{
        background: BOOK_PAPER,
        color: INK,
        aspectRatio: '1 / 1.414',
        fontSize: isPrint ? '13.5px' : '1rem',
        width: isPrint ? '520px' : '100%',
        boxShadow: isPrint ? 'none' : '0 18px 40px -22px rgb(0 0 0 / 0.6)',
      }}
    >
      <div className="m-[0.45em] flex flex-1 flex-col rounded-[0.35em] p-[0.2em]" style={{ border: `1px solid ${RULE}` }}>
        <div
          className="flex flex-1 flex-col rounded-[0.3em] px-[0.9em] pb-[0.6em] pt-[0.75em]"
          style={{ border: `1px solid ${RULE}` }}
        >
          {header}
          {body}
          {/* Pushes the footer to the bottom; the cover centres its own body instead. */}
          <div className={page.kind === 'cover' ? 'min-h-[0.7em]' : 'min-h-[0.7em] flex-1'} aria-hidden="true" />
          <footer
            className="flex items-center gap-[0.5em] pt-[0.5em] text-[0.75em]"
            style={{ color: MUTED, borderTop: `1px solid ${RULE}` }}
          >
            <span className="min-w-0 flex-1 leading-snug">{data.dateLabel}</span>
            <span className="shrink-0 font-semibold" style={{ color: ACCENT }}>
              — {formatNumber(index + 1)} —
            </span>
            <span className="min-w-0 flex-1 text-right leading-snug">{data.placeLabel}</span>
          </footer>
        </div>
      </div>
    </article>
  );
};
