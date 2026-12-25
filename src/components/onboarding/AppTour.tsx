import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { APP_TOUR_STEPS, placeTourCard, type Box, type TourStep } from '../../core/ui/appTour';

// ============================================================================
//  First-time app tour: dims the screen, cuts a lit window around one real control
//  at a time (city, date, Panchang sections, bottom tabs, Settings) and explains it
//  in a small card. Steps whose control is not on screen are left out. Android back,
//  Esc or "Skip" end it; arrow keys move between steps.
// ============================================================================

type Lang = 'or' | 'hi' | 'en';
type Tri = { or: string; hi: string; en: string };

const T: Record<'skip' | 'back' | 'next' | 'start' | 'done' | 'label', Tri> = {
  skip: { or: 'ଛାଡ଼ନ୍ତୁ', hi: 'छोड़ें', en: 'Skip' },
  back: { or: 'ପଛକୁ', hi: 'पीछे', en: 'Back' },
  next: { or: 'ଆଗକୁ', hi: 'आगे', en: 'Next' },
  start: { or: 'ଦେଖାନ୍ତୁ', hi: 'दिखाइए', en: 'Show me' },
  done: { or: 'ଠିକ୍ ଅଛି', hi: 'ठीक है', en: 'Got it' },
  label: { or: 'ଆପ୍ ଗାଇଡ୍', hi: 'ऐप गाइड', en: 'App guide' },
};

/** useLayoutEffect in the browser (measure before paint); plain useEffect on the server. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Room left around the spotlighted control. */
const PAD = 6;
const FIXED_CHROME = '[data-testid="app-sticky-header"], [data-testid="dj-bottom-nav"]';

function measureTarget(selector: string): Box | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

function sameBox(a: Box | null, b: Box | null): boolean {
  if (!a || !b) return a === b;
  return (
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export interface AppTourCardProps {
  lang: Lang;
  step: TourStep;
  index: number;
  total: number;
  formatNumber: (n: number) => string;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  nextRef?: React.Ref<HTMLButtonElement>;
  cardRef?: React.Ref<HTMLDivElement>;
  style?: React.CSSProperties;
}

/** The explanation card (kept separate so it can be rendered on its own in tests). */
export const AppTourCard: React.FC<AppTourCardProps> = ({
  lang,
  step,
  index,
  total,
  formatNumber,
  onBack,
  onNext,
  onSkip,
  nextRef,
  cardRef,
  style,
}) => {
  const pick = (t: Tri) => t[lang];
  const isLast = index >= total - 1;
  const nextLabel = isLast ? T.done : index === 0 && !step.target ? T.start : T.next;
  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="true"
      aria-label={pick(T.label)}
      aria-describedby="dj-tour-body"
      data-testid="app-tour-card"
      data-step={step.id}
      className="fixed rounded-2xl border border-dj-line bg-dj-surface text-dj-text shadow-2xl p-4"
      style={{ width: 'min(22rem, calc(100vw - 24px))', ...style }}
    >
      <div className="flex items-center justify-between gap-2">
        <span data-testid="app-tour-count" className="text-[0.75rem] font-semibold text-dj-muted tabular-nums">
          {formatNumber(index + 1)} / {formatNumber(total)}
        </span>
        <button
          type="button"
          data-testid="app-tour-skip"
          onClick={onSkip}
          className="-mr-2 min-h-[44px] min-w-[44px] px-3 rounded-xl text-[0.875rem] font-semibold text-dj-muted hover:text-dj-text hover:bg-dj-surface-2 cursor-pointer"
        >
          {pick(T.skip)}
        </button>
      </div>

      {!step.target && (
        <span
          aria-hidden="true"
          className="mb-2 w-12 h-12 rounded-2xl bg-dj-accent/15 text-dj-accent flex items-center justify-center"
        >
          <Sparkles className="w-6 h-6" />
        </span>
      )}
      <h2 data-testid="app-tour-title" className="text-[1.0625rem] font-bold leading-snug">
        {pick(step.title)}
      </h2>
      <p id="dj-tour-body" data-testid="app-tour-body" className="mt-1.5 text-[0.9375rem] leading-relaxed text-dj-muted">
        {pick(step.body)}
      </p>

      <div aria-hidden="true" className="mt-3 flex items-center gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-dj-accent' : 'w-1.5 bg-dj-line'}`}
          />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {index > 0 && (
          <button
            type="button"
            data-testid="app-tour-back"
            onClick={onBack}
            className="min-h-[44px] px-4 rounded-xl border border-dj-line bg-dj-surface text-[0.9375rem] font-semibold text-dj-text hover:bg-dj-surface-2 cursor-pointer"
          >
            {pick(T.back)}
          </button>
        )}
        <button
          ref={nextRef}
          type="button"
          data-testid="app-tour-next"
          onClick={onNext}
          className="flex-1 min-h-[44px] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-[0.9375rem] font-bold shadow-md active:scale-[0.98] cursor-pointer"
        >
          {pick(nextLabel)}
        </button>
      </div>
    </div>
  );
};

interface AppTourProps {
  open: boolean;
  /** Called once when the tour ends (finished, skipped, Esc or Android back). */
  onClose: () => void;
}

export const AppTour: React.FC<AppTourProps> = ({ open, onClose }) => {
  const { language, formatNumber } = useI18n();
  const lang: Lang = language === 'or' || language === 'hi' ? language : 'en';

  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Box | null>(null);
  const [view, setView] = useState(() =>
    typeof window !== 'undefined' ? { width: window.innerWidth, height: window.innerHeight } : { width: 360, height: 640 }
  );
  const [cardSize, setCardSize] = useState({ width: 320, height: 230 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Which steps can be shown: the controls that are on screen when the tour opens.
  useEffect(() => {
    if (!open) {
      setSteps(null);
      setRect(null);
      return;
    }
    setSteps(APP_TOUR_STEPS.filter((s) => !s.target || measureTarget(s.target) !== null));
    setIndex(0);
  }, [open]);

  const total = steps ? steps.length : 0;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const step = steps && total > 0 ? steps[safeIndex] : null;

  const remeasure = useCallback(() => {
    if (typeof window === 'undefined') return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    setView((v) => (v.width === w && v.height === h ? v : { width: w, height: h }));
    const next = step?.target ? measureTarget(step.target) : null;
    setRect((prev) => (sameBox(prev, next) ? prev : next));
  }, [step]);

  // Each step: bring the control into view (page controls only), measure it, focus "Next".
  useEffect(() => {
    if (!open || !step || typeof window === 'undefined') return;
    if (step.target) {
      const el = document.querySelector(step.target);
      if (el instanceof HTMLElement && !el.closest(FIXED_CHROME)) {
        const r = el.getBoundingClientRect();
        const headerBottom = document.querySelector('[data-testid="app-sticky-header"]')?.getBoundingClientRect().bottom ?? 0;
        const navTop = document.querySelector('[data-testid="dj-bottom-nav"]')?.getBoundingClientRect().top ?? window.innerHeight;
        if (r.top < headerBottom || r.bottom > navTop) {
          el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }
    }
    remeasure();
    const settle = window.setTimeout(remeasure, 400);
    try {
      nextRef.current?.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
    return () => window.clearTimeout(settle);
  }, [open, step, remeasure]);

  // Follow the control while the page scrolls or the window resizes / rotates.
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const on = () => remeasure();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('scroll', on, true);
    };
  }, [open, remeasure]);

  // Real card size, so it is placed fully on screen.
  useIsoLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w > 0 && h > 0) setCardSize((c) => (c.width === w && c.height === h ? c : { width: w, height: h }));
  });

  // Android back (and browser back) ends the tour instead of leaving the page.
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof history === 'undefined') return;
    closingRef.current = false;
    const state = history.state as { djAppTour?: boolean } | null;
    if (!state?.djAppTour) {
      try {
        history.pushState({ ...(state || {}), djAppTour: true }, '');
      } catch {
        /* history unavailable */
      }
    }
    const onPop = () => onCloseRef.current();
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.clearTimeout(closeTimerRef.current);
    };
  }, [open]);

  // history.back() is async, so a double tap must step back only once.
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const state = typeof history !== 'undefined' ? (history.state as { djAppTour?: boolean } | null) : null;
    if (state?.djAppTour) {
      history.back(); // popstate → onClose
      // Safety net if a WebView never delivers popstate (closing twice is harmless).
      closeTimerRef.current = window.setTimeout(() => onCloseRef.current(), 700);
    } else {
      onCloseRef.current();
    }
  }, []);

  const goNext = useCallback(() => {
    if (safeIndex >= total - 1) requestClose();
    else setIndex(safeIndex + 1);
  }, [safeIndex, total, requestClose]);
  const goBack = useCallback(() => {
    if (safeIndex > 0) setIndex(safeIndex - 1);
  }, [safeIndex]);

  // Keyboard: Esc ends, ← → move, Tab stays inside the card.
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      } else if (e.key === 'Tab') {
        const card = cardRef.current;
        if (!card) return;
        const items = Array.from(card.querySelectorAll<HTMLElement>('button'));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!card.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, goNext, goBack, requestClose]);

  if (!open || !step || typeof document === 'undefined') return null;

  const hole: Box = rect
    ? { left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
    : { left: view.width / 2, top: view.height / 2, width: 0, height: 0 };
  const place = placeTourCard(rect ? hole : null, cardSize, view);

  return createPortal(
    <div
      data-testid="app-tour"
      className="fixed inset-0 z-[10080] print:hidden"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        aria-hidden="true"
        data-testid="app-tour-spotlight"
        className="dj-tour-move fixed rounded-2xl pointer-events-none"
        style={{
          ...hole,
          boxShadow: '0 0 0 9999px rgb(0 0 0 / 0.78)',
          border: rect ? '2px solid rgb(var(--dj-accent))' : 'none',
        }}
      >
        {rect && <div className="dj-tour-ring absolute inset-0 rounded-2xl" />}
      </div>
      <AppTourCard
        lang={lang}
        step={step}
        index={safeIndex}
        total={total}
        formatNumber={(n) => formatNumber(n)}
        onBack={goBack}
        onNext={goNext}
        onSkip={requestClose}
        nextRef={nextRef}
        cardRef={cardRef}
        style={{ left: place.left, top: place.top }}
      />
    </div>,
    document.body
  );
};
