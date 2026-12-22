// ============================================================================
//  PULL-UP SHEET OF THE PANCHANG PAGE (phones and tablets)
//  Closed: nothing is seen; the page's own "See all" tile opens it. (Without
//  `edgeHidden`: a small page edge above the bottom bar that says "swipe up".)
//  Open: the sheet with the picture tiles.
//  Opens with: a drag or tap on the edge, or a further swipe / wheel up when the page is at
//  its end. Closes with: a drag down, ✕, a tap outside, Esc, or back (the owner of `open`
//  adds useBackToClose).
// ============================================================================
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronsUp, X } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { SevaIcon, type SevaIconId } from '../layout/SevaIcons';

interface Props {
  language: Language;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Height of the fixed app header: the open sheet stops below it. */
  topPx: number;
  /** No page edge while closed: the page has its own button for the sheet. */
  edgeHidden?: boolean;
  children: React.ReactNode;
}

const PEEK_ICONS: SevaIconId[] = ['choghadiya', 'dosha', 'book', 'print'];
const DRAG_START = 6;

/** Where a released drag ends. `pulled` = how far it was moved towards the other state (px). */
export function pullSheetEndsOpen(wasOpen: boolean, pulled: number, speed: number, height: number): boolean {
  const flick = speed > 0.45 && pulled > 20;
  const far = pulled > Math.min(140, height * 0.25);
  return flick || far ? !wasOpen : wasOpen;
}

/** True when the page cannot scroll further down. */
const atPageEnd = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
const inOverlay = (t: EventTarget | null) => t instanceof Element && Boolean(t.closest('[role="dialog"],[data-testid="panjika-pull-sheet"]'));

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const PanjikaPullSheet: React.FC<Props> = ({ language, open, onOpenChange, topPx, edgeHidden = false, children }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const peekRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const changeRef = useRef(onOpenChange);
  changeRef.current = onOpenChange;
  /** The contents are only shown (and reachable) while open or being dragged. */
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; x: number; at: number; lastY: number; speed: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  // The page leaves room for the closed edge (App.tsx adds --dj-peek-h to its bottom padding)
  useIsoLayoutEffect(() => {
    const el = peekRef.current;
    if (!el || typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => root.style.setProperty('--dj-peek-h', edgeHidden ? '0px' : `${Math.ceil(el.getBoundingClientRect().height)}px`);
    sync();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.removeProperty('--dj-peek-h');
    };
  }, [edgeHidden]);

  // Page locked behind the open sheet; Esc closes
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]:not([data-testid="panjika-pull-sheet"])')) changeRef.current(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
    };
  }, [open]);

  // Swipe up (or wheel down) on the page itself once there is nothing more to scroll
  useEffect(() => {
    if (open || typeof window === 'undefined') return;
    let start: { x: number; y: number; scroll: number } | null = null;
    const onStart = (e: TouchEvent) => {
      start = e.touches.length === 1 && !inOverlay(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, scroll: window.scrollY } : null;
    };
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!start || !t) return;
      const up = start.y - t.clientY;
      const extra = up - Math.max(0, window.scrollY - start.scroll);
      if (extra > 56 && up > Math.abs(t.clientX - start.x) * 1.5 && atPageEnd()) changeRef.current(true);
      start = null;
    };
    let lastMove = 0;
    let pull = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY <= 0 || inOverlay(e.target) || !atPageEnd()) {
        pull = 0;
        lastMove = Date.now();
        return;
      }
      // The wheel movement that brought the page to its end does not open the sheet as well
      if (pull === 0 && Date.now() - lastMove < 350) {
        lastMove = Date.now();
        return;
      }
      pull += e.deltaY;
      if (pull >= 100) {
        pull = 0;
        changeRef.current(true);
      }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('wheel', onWheel);
    };
  }, [open]);

  /** Way the panel travels between closed and open. */
  const travel = () => (panelRef.current?.offsetHeight ?? 0) - (edgeHidden ? 0 : (peekRef.current?.offsetHeight ?? 0));
  const place = (closedBy: number) => {
    const el = panelRef.current;
    if (!el) return;
    el.style.transition = 'none';
    el.style.transform = `translateY(${closedBy}px)`;
  };
  const release = () => {
    const el = panelRef.current;
    if (!el) return;
    el.style.transition = '';
    el.style.transform = '';
  };

  const begin = (x: number, y: number) => {
    drag.current = { x, y, at: Date.now(), lastY: y, speed: 0, moved: false };
  };
  const move = (y: number) => {
    const d = drag.current;
    if (!d) return;
    const dy = y - d.y;
    if (!d.moved && Math.abs(dy) < DRAG_START) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
    }
    const now = Date.now();
    if (now > d.at) d.speed = (y - d.lastY) / (now - d.at);
    d.at = now;
    d.lastY = y;
    const max = travel();
    place(Math.min(max, Math.max(0, (open ? 0 : max) + dy)));
  };
  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const sign = open ? 1 : -1;
    const next = pullSheetEndsOpen(open, (d.lastY - d.y) * sign, d.speed * sign, travel());
    release();
    setDragging(false);
    if (next !== open) onOpenChange(next);
  };

  if (typeof document === 'undefined') return null;
  const shown = open || dragging;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        data-testid="panjika-pull-backdrop"
        onClick={() => onOpenChange(false)}
        className={`fixed inset-0 z-[44] bg-black/60 transition-opacity duration-300 print:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <div
        ref={panelRef}
        data-testid="panjika-pull-sheet"
        data-open={open}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? L('ଆହୁରି ସୁବିଧା', 'और सुविधाएँ', 'More features') : undefined}
        style={{ bottom: 'var(--dj-bottom-nav-h, 4.5rem)', ['--dj-sheet-top' as string]: `${topPx}px` }}
        className={`dj-page fixed inset-x-0 z-[45] mx-auto flex w-full max-w-3xl flex-col rounded-t-3xl border border-b-0 border-dj-accent/50 bg-dj-bg text-dj-text shadow-[0_-10px_30px_rgba(0,0,0,0.35)] will-change-transform transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none print:hidden max-h-[calc(100vh-var(--dj-sheet-top)-var(--dj-bottom-nav-h,4.5rem)-0.5rem)] supports-[height:100dvh]:max-h-[calc(100dvh-var(--dj-sheet-top)-var(--dj-bottom-nav-h,4.5rem)-0.5rem)] ${
          open ? 'translate-y-0' : `translate-y-[calc(100%-var(--dj-peek-h,4rem))] ${edgeHidden && !dragging ? 'invisible' : ''}`
        }`}
      >
        <div
          ref={peekRef}
          className="dj-gloss relative shrink-0 touch-none select-none overflow-hidden rounded-t-3xl bg-dj-surface"
          onPointerDown={(e) => {
            if (e.button !== 0 || (e.target as Element).closest('[data-no-drag]')) return;
            swallowClick.current = false;
            begin(e.clientX, e.clientY);
            // On the window: a quick pull leaves this strip before the first move event
            const onMove = (ev: PointerEvent) => void move(ev.clientY);
            const onUp = () => {
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
              window.removeEventListener('pointercancel', onUp);
              swallowClick.current = Boolean(drag.current?.moved);
              end();
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
          }}
        >
          <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-12 -translate-x-1/2 rounded-full bg-dj-muted/60" />
          <div className="flex items-center">
            <button
              type="button"
              data-testid="panjika-more-handle"
              aria-expanded={open}
              aria-controls="panjika-more"
              onClick={() => {
                if (swallowClick.current) swallowClick.current = false;
                else onOpenChange(!open);
              }}
              className="flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-3 px-4 pb-2 pt-3 text-left cursor-pointer"
            >
              <ChevronsUp
                aria-hidden="true"
                className={`h-6 w-6 shrink-0 text-dj-accent transition-transform ${open ? 'rotate-180' : 'motion-safe:animate-bounce'}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold leading-tight">
                  {open ? L('ଆହୁରି ସୁବିଧା', 'और सुविधाएँ', 'More features') : L('ଉପରକୁ ଟାଣନ୍ତୁ', 'ऊपर खिसकाएँ', 'Swipe up')}
                </span>
                <span className="block text-xs leading-tight text-dj-muted">
                  {open
                    ? L('ଗୋଟିଏ ବାଛନ୍ତୁ', 'कोई एक चुनें', 'Pick one')
                    : L('ଚୌଘଡ଼ିଆ, ପଞ୍ଚକ, ବହି, ଛପା ଓ ଆହୁରି', 'चौघड़िया, पंचक, पुस्तक, छपाई और भी', 'Choghadiya, Panchak, book, print and more')}
                </span>
              </span>
              {!open && (
                <span aria-hidden="true" className="hidden shrink-0 items-center -space-x-2 min-[350px]:flex">
                  {PEEK_ICONS.map((id) => (
                    <span key={id} className="rounded-full border-2 border-dj-surface bg-[#fff1d6] p-1">
                      <SevaIcon id={id} className="h-5 w-5" />
                    </span>
                  ))}
                </span>
              )}
            </button>
            {open && (
              <button
                type="button"
                data-no-drag
                data-testid="panjika-pull-close"
                onClick={() => onOpenChange(false)}
                aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
                className="mr-2 mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-muted hover:bg-dj-surface-2 cursor-pointer active:scale-95"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div
          id="panjika-more"
          ref={bodyRef}
          className={`min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain border-t border-dj-line px-3 pb-5 pt-3 ${shown ? '' : 'invisible'}`}
          onTouchStart={(e) => {
            // From the top of the list the sheet itself follows the finger down
            if (e.touches.length === 1 && (bodyRef.current?.scrollTop ?? 0) <= 0) begin(e.touches[0].clientX, e.touches[0].clientY);
          }}
          onTouchMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const t = e.touches[0];
            if (!d.moved && (t.clientY < d.y || Math.abs(t.clientX - d.x) > Math.abs(t.clientY - d.y))) drag.current = null;
            else move(t.clientY);
          }}
          onTouchEnd={end}
          onTouchCancel={end}
        >
          {children}
        </div>
      </div>
    </>,
    document.body
  );
};
