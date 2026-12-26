import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import type { Language } from '../../localization/i18n';

interface Props {
  language: Language;
  title: string;
  /** Second line in the bar, e.g. the date whose Panchang is shown. */
  subtitle?: string;
  onClose: () => void;
  testId: string;
  /** Uses the whole width of a computer screen (default: one reading column). */
  wide?: boolean;
  /** Buttons that stay at the bottom. */
  footer?: React.ReactNode;
  /** Stacking layer; a screen opened from another full screen (z 10030–10035) passes a higher one. */
  zClass?: string;
  /** Extra class of the whole screen, for a look of its own (index.css). */
  skin?: string;
  children: React.ReactNode;
}

/**
 * One topic on its own full screen, opened from a picture tile. The page below keeps its
 * place. The bar already names the topic, so a card title marked data-card-title is hidden
 * inside (index.css). The owner of the open/closed state adds useBackToClose() for the Android back button.
 */
export const DetailScreen: React.FC<Props> = ({ language, title, subtitle, onClose, testId, wide, footer, zClass = 'z-[10030]', skin, children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Another tool of the same screen: it opens at its top, and its chip is in view in the row
  const chip = useRef<Element | null>(null);
  useEffect(() => {
    const now = ref.current?.querySelector<HTMLElement>('.dj-hub-chip[aria-current="true"]') ?? null;
    if (now === chip.current) return;
    const first = chip.current === null;
    chip.current = now;
    const row = now?.parentElement;
    if (!now || !row) return;
    row.scrollLeft += now.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - now.offsetWidth) / 2;
    if (!first && body.current) body.current.scrollTop = 0;
  });

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      data-testid={testId}
      onKeyDown={(e) => {
        // A key pressed in a book or sheet on top comes through here too (portal): that one closes, not this
        if (e.key === 'Escape' && e.currentTarget.contains(e.target as Node)) onClose();
      }}
      data-detail-screen=""
      className={`dj-page fixed inset-0 ${zClass} flex flex-col bg-dj-bg text-dj-text outline-none print:hidden ${skin ?? ''}`}
    >
      <div data-detail-bar="" className="flex items-center gap-1 border-b border-dj-line bg-dj-surface px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <button
          type="button"
          data-testid={`${testId}-back`}
          onClick={onClose}
          aria-label={language === 'or' ? 'ପଛକୁ ଯାଆନ୍ତୁ' : language === 'hi' ? 'वापस जाएँ' : 'Go back'}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-dj-surface-2 cursor-pointer active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-lg font-semibold leading-tight">{title}</h2>
          {subtitle && <div className="truncate text-xs text-dj-muted">{subtitle}</div>}
        </div>
      </div>
      <div ref={body} className="flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className={`mx-auto w-full space-y-3 ${wide ? 'max-w-6xl' : 'max-w-2xl'}`}>{children}</div>
      </div>
      {footer && (
        <div className="border-t border-dj-line bg-dj-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className={`mx-auto w-full ${wide ? 'max-w-6xl' : 'max-w-2xl'}`}>{footer}</div>
        </div>
      )}
    </div>,
    document.body
  );
};
