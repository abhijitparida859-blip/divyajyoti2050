// ============================================================================
//  PANCHANG BOOK PAGES — one printed-panchang style page (cream paper, brown ink)
//  Used twice: on screen inside PanchangBookReader and off-screen for the PDF.
//  Sizes are in em: on screen the page font is 1rem (follows the user's text size),
//  for the PDF it is a fixed pixel size so every saved PDF looks the same.
//  The page keeps its paper colours in every app theme, like a real book.
// ============================================================================
import React from 'react';
import type { BookPage, BookRow, BookTone, PanchangBookData } from './panchangBook';
import { PanchangDayWheel } from './PanchangDayWheel';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';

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

/** Every chapter has its own colour: header ribbon, section titles and its number in the contents. */
const CHAPTER_COLOR: Record<string, string> = {
  limbs: '#9A3412',
  'sun-moon': '#A16207',
  timings: '#166534',
  'day-wheel': '#0F766E',
  rules: '#1D4ED8',
  choghadiya: '#6D28D9',
  'hora-day': '#C2410C',
  'hora-night': '#3730A3',
  lagna: '#0E7490',
  rashifal: '#BE185D',
  festivals: '#B91C1C',
  gita: '#854D0E',
};
const chapterColor = (id: string) => CHAPTER_COLOR[id] ?? ACCENT;

/**
 * Rows whose value is a sentence are shown under their label instead of beside it.
 * Counted in visible letters (Odia / Devanagari vowel signs and viramas do not add width);
 * the wider PDF page keeps time ranges beside their label.
 */
const STACK_VALUE_OVER = { screen: 26, print: 40 };
const visibleLength = (s: string) => s.replace(/\p{M}/gu, '').length;

const LOGO_RING = '#C8963E';

/**
 * The app's own logo (gold Om on deep purple) in a thin gold ring, like a publisher's seal.
 * A plain square <img> with border-radius, so html2canvas draws it the same in the PDF.
 */
const BookLogo: React.FC<{ size: string; sizer?: boolean }> = ({ size, sizer }) => (
  <span
    className="inline-flex shrink-0 items-center justify-center rounded-full"
    style={{
      width: size,
      height: size,
      padding: '0.18em',
      background: `linear-gradient(145deg, #F6DC9A, ${LOGO_RING} 55%, #8A5A1C)`,
      boxShadow: '0 0.35em 0.8em -0.35em rgb(59 38 20 / 0.55)',
    }}
  >
    <img
      src={brandLogoUrl}
      alt=""
      aria-hidden="true"
      data-testid={sizer ? undefined : 'panchang-book-logo'}
      draggable={false}
      loading="eager"
      decoding="sync"
      className="block h-full w-full rounded-full"
    />
  </span>
);

const Diamond: React.FC<{ color?: string }> = ({ color = LOGO_RING }) => (
  <svg viewBox="0 0 10 10" aria-hidden="true" className="h-[0.55em] w-[0.55em] shrink-0">
    <path d="M5 0L10 5L5 10L0 5Z" fill={color} />
  </svg>
);

/** Lotus mandala behind the logo on the cover and the last page. */
const Mandala: React.FC<{ size: string; children: React.ReactNode }> = ({ size, children }) => {
  const ring = (n: number, from: number, to: number, w: number, fill: string, turn = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i * 360) / n + turn) * (Math.PI / 180);
      const p = (r: number, side: number) =>
        `${(100 + r * Math.sin(a) + side * Math.cos(a)).toFixed(1)} ${(100 - r * Math.cos(a) + side * Math.sin(a)).toFixed(1)}`;
      const mid = from + (to - from) * 0.45;
      return (
        <path
          key={`${fill}${i}`}
          d={`M${p(from, 0)}C${p(mid, -w)} ${p(mid + (to - mid) * 0.5, -w * 0.8)} ${p(to, 0)}C${p(mid + (to - mid) * 0.5, w * 0.8)} ${p(mid, w)} ${p(from, 0)}Z`}
          fill={fill}
          stroke="#FFFBF1"
          strokeWidth="1"
        />
      );
    });
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>
        {ring(16, 44, 97, 13, '#F6C667')}
        {ring(16, 44, 86, 12, '#E8793A', 11.25)}
        {ring(16, 44, 74, 9, '#B4232A')}
        {Array.from({ length: 32 }, (_, i) => {
          const a = (i * Math.PI) / 16;
          return <circle key={i} cx={100 + 98 * Math.sin(a)} cy={100 - 98 * Math.cos(a)} r={i % 2 ? 1.4 : 0.8} fill="#B4232A" />;
        })}
        <circle cx="100" cy="100" r="52" fill={BOOK_PAPER} />
      </svg>
      <span className="relative inline-flex">{children}</span>
    </span>
  );
};

/**
 * Space above and below a row of the PDF page, in em: tight for the long tables so they fit
 * one A5 page, wider for the short ones so half the page is not left empty.
 */
export function printRowPadding(page: Pick<BookPage, 'intro' | 'sections'>): number {
  const sections = page.sections || [];
  const rows = sections.flatMap((s) => s.rows);
  if (!rows.length) return 0.24;
  const lines = rows.reduce(
    (sum, r) => sum + 1.25 + (visibleLength(r.value) > STACK_VALUE_OVER.print ? 1.3 * Math.ceil(visibleLength(r.value) / 55) : 0) + (r.note ? 1.15 * Math.ceil(visibleLength(r.note) / 65) : 0),
    (page.intro ? 2.6 : 0) + sections.length * 0.7 + sections.filter((s) => s.title).length * 1.7
  );
  return Math.min(0.62, Math.max(0.24, (39 - lines) / rows.length / 2));
}

/** `pad` is set for PDF pages (see `printRowPadding`). */
const Row: React.FC<{ row: BookRow; pad?: number }> = ({ row, pad }) => {
  const dense = pad !== undefined;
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
    <li
      className={dense ? undefined : 'py-[0.34em]'}
      data-book-row=""
      style={{ borderBottom: `1px dotted ${RULE}`, ...(dense ? { paddingTop: `${pad}em`, paddingBottom: `${pad}em` } : null) }}
    >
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
  /**
   * A copy that is only decoration: the invisible height sizer, or the page drawn on a
   * turning leaf. No test ids and nothing focusable.
   */
  sizer?: boolean;
}

/** Plain paper with the book's double rule: the back of a single page, or an empty side. */
export const PanchangBookBlankPage: React.FC = () => (
  <div
    aria-hidden="true"
    className="relative flex flex-col rounded-[0.5em]"
    style={{ background: BOOK_PAPER, fontSize: '1rem', width: '100%', boxShadow: '0 18px 40px -22px rgb(0 0 0 / 0.6)' }}
  >
    <div className="m-[0.45em] flex flex-1 flex-col rounded-[0.35em] p-[0.2em]" style={{ border: `1px solid ${RULE}` }}>
      <div className="flex-1 rounded-[0.3em]" style={{ border: `1px solid ${RULE}` }} />
    </div>
  </div>
);

export const PanchangBookPage: React.FC<PanchangBookPageProps> = ({ data, index, formatNumber, variant, onJump, sizer }) => {
  const page: BookPage = data.pages[index];
  if (!page) return null;
  const isPrint = variant === 'print';
  const tint = chapterColor(page.id);

  const header =
    page.kind === 'cover' ? null : (
      <header className="text-center">
        <div className="text-[0.75em] leading-snug" style={{ color: MUTED }}>
          {data.brandLine}
        </div>
        <div className="mt-[0.35em] flex items-center justify-center gap-[0.5em] rounded-[0.4em] px-[0.6em] py-[0.3em]" style={{ background: tint }}>
          <Diamond color="#F6DC9A" />
          <h2 className="text-[1.05em] font-semibold leading-snug" style={{ color: '#FFFBF1' }}>
            {page.chapter}
          </h2>
          <Diamond color="#F6DC9A" />
        </div>
      </header>
    );

  let body: React.ReactNode = null;
  if (page.kind === 'cover') {
    body = (
      <div className={`flex flex-1 flex-col items-center justify-center gap-[0.45em] py-[0.5em] text-center ${isPrint ? '' : 'max-md:justify-start max-md:pt-[2.5em]'}`}>
        <Mandala size="13em">
          <BookLogo size="6em" sizer={sizer} />
        </Mandala>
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
              <span
                className="flex h-[1.8em] w-[1.8em] shrink-0 items-center justify-center rounded-full text-[0.8125em] font-bold leading-none"
                style={{ background: chapterColor(pg.id), color: '#FFFBF1' }}
              >
                {formatNumber(i - 1)}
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
                <div className="flex items-center gap-[0.6em] py-[0.3em] text-[0.9375em]">{inner}</div>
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
          <BookLogo size="3.6em" sizer={sizer} />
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
        {page.wheel && <PanchangDayWheel wheel={page.wheel} formatNumber={formatNumber} print={isPrint} />}
        {(page.sections || []).map((s, si) => (
          <section key={si} className="mt-[0.6em]">
            {s.title && (
              <h3
                className="mb-[0.15em] rounded-r-[0.3em] px-[0.5em] py-[0.12em] text-[0.875em] font-semibold"
                style={{ color: tint, background: VERSE_BG, borderLeft: `3px solid ${tint}` }}
              >
                {s.title}
              </h3>
            )}
            <ul>
              {s.rows.map((r, ri) => (
                <Row key={ri} row={r} pad={isPrint ? printRowPadding(page) : undefined} />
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
