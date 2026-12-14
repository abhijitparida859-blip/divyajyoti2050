// The closed book that opens: shown the moment a book is tapped, while its pages are
// being laid out underneath, then its hard cover swings open round the spine.
//  • Shows at once, so a heavy book (the 43-page Kundali) never looks stuck.
//  • The cover only moves with `transform` / `opacity`, which the phone's graphics
//    chip draws by itself: the opening stays smooth even while the pages are copied.
//  • 3D Lite, calm motion (`html[data-dj-motion='calm']`) and "reduce motion": a short fade.
//  • Leather, gold and cream are the colours of the book itself (like the white pages),
//    so they stay the same in every app theme.
import React, { useEffect, useRef, useState } from 'react';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';

/** How long the cover takes to swing open (ms). */
export const BOOK_OPEN_MS = 900;
const CALM_MS = 260;
/** A short rest once the pages are ready, so the cover is seen closed for a moment. */
const SETTLE_MS = 140;

export function isBookMotionCalm(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return true;
  if (document.documentElement.dataset.djMotion === 'calm') return true;
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

const LEATHER =
  'radial-gradient(ellipse at 28% 22%, rgb(255 255 255 / 0.14), rgb(255 255 255 / 0) 55%),' +
  'linear-gradient(90deg, rgb(0 0 0 / 0.5) 0, rgb(0 0 0 / 0.16) 4%, rgb(255 230 190 / 0.1) 5.5%, rgb(0 0 0 / 0) 10%),' +
  'repeating-radial-gradient(circle at 40% 60%, rgb(0 0 0 / 0.05) 0 1px, rgb(0 0 0 / 0) 1px 3px),' +
  'linear-gradient(155deg, #64130f 0%, #8a2214 48%, #a63f19 100%)';
const ENDPAPER =
  'radial-gradient(circle at 50% 50%, rgb(180 120 40 / 0.14) 0 2px, rgb(180 120 40 / 0) 2.5px) 0 0 / 18px 18px,' +
  'linear-gradient(90deg, #f3e6c6, #fbf3df 70%, #efdfb8)';
const GOLD = '#e2b04f';

const Corner: React.FC<{ at: string }> = ({ at }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={`absolute h-[8%] w-[8%] min-h-4 min-w-4 ${at}`}>
    <path d="M2 2h10M2 2v10M2 2l7 7" fill="none" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="11" cy="11" r="2.2" fill={GOLD} />
  </svg>
);

interface Props {
  testId: string;
  title: string;
  subtitle?: string;
  /** Small word above the logo: "Kundali", "Panchang"… */
  label?: string;
  /** The pages are laid out under the cover: it may open now. */
  ready: boolean;
  /** Size of one page in px; without it the cover takes a page-like size of its own. */
  width?: number;
  height?: number;
  /** Two pages side by side: the closed book lies on the right page and opens to the left. */
  spread?: boolean;
  /** Gap between the two pages of a spread (px). */
  gap?: number;
  /** Shown under the title while the pages are being made. */
  waitText: string;
  onDone: () => void;
}

export const BookOpening: React.FC<Props> = ({ testId, title, subtitle, label, ready, width, height, spread = false, gap = 6, waitText, onDone }) => {
  const [phase, setPhase] = useState<'closed' | 'opening'>('closed');
  const calm = useRef(isBookMotionCalm()).current;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!ready || typeof window === 'undefined') return;
    let raf = 0;
    let t1 = 0;
    let t2 = 0;
    // Two frames: the pages under the cover are painted before it moves.
    raf = window.requestAnimationFrame(() => {
      raf = window.requestAnimationFrame(() => {
        t1 = window.setTimeout(() => setPhase('opening'), calm ? 0 : SETTLE_MS);
        t2 = window.setTimeout(() => doneRef.current(), (calm ? CALM_MS : SETTLE_MS + BOOK_OPEN_MS) + 60);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [ready, calm]);

  const opening = phase === 'opening';
  const sized = width && height;
  const boxStyle: React.CSSProperties = sized
    ? { width, height, transform: spread ? `translateX(${(width + gap) / 2}px)` : undefined, transition: 'transform 260ms ease-out' }
    : { width: 'min(24rem, calc(100% - 1.5rem))', aspectRatio: '1 / 1.414', maxHeight: 'calc(100% - 1.5rem)', transform: spread ? 'translateX(calc(50% + 3px))' : undefined };
  const leafStyle: React.CSSProperties = calm
    ? { opacity: opening ? 0 : 1, transition: `opacity ${CALM_MS}ms ease-out` }
    : {
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
        transform: opening ? 'rotateY(-176deg)' : 'rotateY(0deg)',
        opacity: opening ? 0 : 1,
        transition: `transform ${BOOK_OPEN_MS}ms cubic-bezier(0.45, 0.05, 0.2, 1), opacity 260ms ease-in ${BOOK_OPEN_MS - 240}ms`,
        willChange: 'transform',
      };
  const face: React.CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

  return (
    <div
      data-testid={`${testId}-cover`}
      data-phase={phase}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden print:hidden"
      style={{ perspective: '1800px' }}
    >
      {/* The desk under the closed book: fades as the book lies open */}
      <div
        className="absolute inset-0 bg-dj-bg"
        style={{ opacity: opening ? 0 : 1, transition: `opacity ${calm ? CALM_MS : 620}ms ease-out ${calm ? 0 : 160}ms` }}
      />
      <div className="relative" style={boxStyle}>
        {/* The page block: the book's thickness, seen at its edges */}
        <div
          className="absolute inset-0 rounded-[0.35rem_0.6rem_0.6rem_0.35rem]"
          style={{
            transform: 'translate(5px, 5px)',
            background: 'repeating-linear-gradient(90deg, #fbf4e2 0 1px, #e7dabd 1px 2px)',
            boxShadow: '0 22px 44px -14px rgb(0 0 0 / 0.55)',
            opacity: opening ? 0 : 1,
            transition: `opacity 300ms ease-out ${calm ? 0 : 200}ms`,
          }}
        />
        <div className="absolute inset-0" style={leafStyle}>
          {/* Inside of the cover */}
          <div className="absolute inset-0 rounded-[0.6rem_0.35rem_0.35rem_0.6rem]" style={{ ...face, transform: 'rotateY(180deg)', background: ENDPAPER }} />
          {/* Front of the cover */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[0.35rem_0.6rem_0.6rem_0.35rem] px-[12%] text-center"
            style={{ ...face, background: LEATHER, boxShadow: 'inset 0 0 0 1px rgb(255 210 140 / 0.25), 0 6px 14px rgb(0 0 0 / 0.35)' }}
          >
            <div className="absolute inset-[5%] rounded-[0.3rem] border-2" style={{ borderColor: GOLD }} />
            <div className="absolute inset-[7%] rounded-[0.2rem] border" style={{ borderColor: 'rgb(226 176 79 / 0.55)' }} />
            <Corner at="left-[8.5%] top-[8.5%]" />
            <Corner at="right-[8.5%] top-[8.5%] -scale-x-100" />
            <Corner at="bottom-[8.5%] left-[8.5%] -scale-y-100" />
            <Corner at="bottom-[8.5%] right-[8.5%] -scale-100" />
            {label && <div className="relative mb-3 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: GOLD }}>{label}</div>}
            <img
              src={brandLogoUrl}
              alt=""
              className="relative aspect-square w-[30%] max-w-[7.5rem] rounded-full object-cover"
              style={{ boxShadow: `0 0 0 3px ${GOLD}, 0 0 0 6px rgb(100 20 14 / 0.9), 0 0 0 7px rgb(226 176 79 / 0.6), 0 6px 18px rgb(0 0 0 / 0.45)` }}
            />
            <div className="relative mt-5 line-clamp-3 font-serif text-[1.375rem] font-bold leading-snug" style={{ color: '#f8d98f', textShadow: '0 1px 0 rgb(60 10 5 / 0.8)' }}>
              {title}
            </div>
            {subtitle && (
              <div className="relative mt-1.5 line-clamp-2 text-sm leading-snug" style={{ color: '#f3e4c4' }}>
                {subtitle}
              </div>
            )}
            <div className="relative mt-5 h-px w-1/2" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
            <div className="relative mt-3 min-h-[1.25rem] text-xs" style={{ color: '#f3e4c4', opacity: ready ? 0 : 0.85, transition: 'opacity 200ms' }}>
              <span className={ready || calm ? '' : 'animate-pulse'}>{waitText}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

let openBooks = 0;
/**
 * While a book is open the page behind it is not drawn and its animations rest
 * (`html[data-dj-book-open]`, index.css): the phone spends its time on the book.
 */
export function useBookOpenOnPage(open: boolean): void {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const root = document.documentElement;
    openBooks += 1;
    root.dataset.djBookOpen = '1';
    return () => {
      openBooks = Math.max(0, openBooks - 1);
      if (!openBooks) delete root.dataset.djBookOpen;
    };
  }, [open]);
}
