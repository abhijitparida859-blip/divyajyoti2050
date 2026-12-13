// ============================================================================
//  PANCHANG BOOK READER — read the day's Panchang like a book, save it as PDF
//  • Phones: one page at a time; tablets (≥ 768px): two pages side by side
//  • Every page has the same size (the tallest page's height at this width / text size)
//  • Pages turn like real paper: the page swings round the spine in 3D, with
//    shading and a shadow on the page below (maths in bookFlip.ts). Drag with a
//    finger and the page follows it; let go past a third (or flick) to turn,
//    otherwise it falls back. ‹ › buttons, arrow keys and the contents page turn
//    it too. A soft paper sound (speaker button) plays with each turn.
//    With "reduce motion" on, pages change at once.
//  • Android back button / Esc closes the book (history entry while open)
//  • PDF: A5 pages rendered off-screen (html2canvas + jsPDF), saved or shared;
//    PRO or one rewarded ad (24-hour pass) like the app's other PDFs.
//    Reading on screen is always free.
// ============================================================================
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ListOrdered,
  Loader2,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { PanchangBookData } from './panchangBook';
import { BOOK_PAPER, PanchangBookBlankPage, PanchangBookPage } from './PanchangBookPages';
import {
  type BookFlip,
  type FlipDir,
  type SheetPage,
  flipDurationMs,
  flipEase,
  flipLayout,
  flipPose,
  shouldCompleteDrag,
} from './bookFlip';
import { PANCHANG_BOOK_PDF_PASS, entitlementService } from '../../core/commerce/entitlementService';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import { isPageTurnSoundOn, playPageTurnSound, setPageTurnSoundOn } from '../../core/audio/pageTurnSound';

type Tr = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tr) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

export interface PanchangBookReaderProps {
  open: boolean;
  data: PanchangBookData | null;
  language: Language;
  formatNumber: (n: number | string) => string;
  onClose: () => void;
  /** Opened from the "Save as PDF" button: start the PDF flow right away. */
  autoPdf?: boolean;
}

type PdfAction = 'save' | 'share';
type TurnRequest = { step: FlipDir } | { jump: number };
interface DragState {
  id: number;
  x0: number;
  y0: number;
  /** pending = not yet sure it is a sideways drag; off = it was a scroll (or nothing to turn). */
  state: 'pending' | 'drag' | 'off';
  dir: FlipDir;
  /** Finger travel (px) that turns the page fully. */
  span: number;
  lastX: number;
  lastT: number;
  /** Speed towards the turn, px per ms (smoothed). */
  v: number;
  animate: boolean;
}

const noop = () => {};
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Half the gap between the two pages of a spread (gap-1.5 = 0.375rem): the spine runs through it. */
const SPINE_HALF_GAP = '0.1875rem';
const FACE_STYLE: React.CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
/** Shadow the lifted page throws on the paper below (drawn from the spine outwards). */
const SHADOW_STRIP =
  'linear-gradient(to right, rgb(40 25 10 / 0.34), rgb(40 25 10 / 0.14) 10%, rgb(40 25 10 / 0) 30%)';
/** The fold of the binding near the spine. */
const GUTTER = 'linear-gradient(to right, rgb(70 45 20 / 0.16), rgb(70 45 20 / 0) 100%)';
/** Turning leaf: darker towards its free edge on the face, towards the spine on the back. */
const shadeFrom = (dark: 'left' | 'right') =>
  `linear-gradient(to ${dark}, rgb(0 0 0 / 0.05), rgb(0 0 0 / 0.3))`;

/** The binding fold on a turning page, so it matches the pages lying open. */
const LeafGutter: React.FC<{ spineOnRight: boolean }> = ({ spineOnRight }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.5rem]"
    style={spineOnRight ? { transform: 'scaleX(-1)' } : undefined}
  >
    <div className="absolute inset-y-0 left-0 w-[7%]" style={{ background: GUTTER }} />
  </div>
);

const PanchangBookReader: React.FC<PanchangBookReaderProps> = ({ open, data, language, formatNumber, onClose, autoPdf }) => {
  const L = (or: string, hi: string, en: string) => pick(language, { or, hi, en });
  const total = data?.pages.length ?? 0;

  const [isSpread, setIsSpread] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : false
  );
  const [index, setIndex] = useState(0);
  const [flip, setFlip] = useState<BookFlip | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isPageTurnSoundOn());
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);
  const [renderPrint, setRenderPrint] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const pendingActionRef = useRef<PdfAction>('save');
  const printRootRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const autoPdfDoneRef = useRef(false);

  const step = isSpread ? 2 : 1;
  const firstOfView = (i: number) => (isSpread ? i - (i % 2) : i);
  const viewStart = firstOfView(index);
  const canPrev = viewStart > 0;
  const canNext = viewStart + step < total;

  // ── Page-turn engine: refs only, so 60 fps updates never re-render React ──
  const liveRef = useRef({ viewStart, step, total, spread: isSpread });
  liveRef.current = { viewStart, step, total, spread: isSpread };
  const flipRef = useRef<BookFlip | null>(null);
  const flipIdRef = useRef(0);
  const progressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  /** Turns asked for while a page is still moving: steps (+next / −prev) or one jump. */
  const queueRef = useRef<{ steps: number; jump: number | null }>({ steps: 0, jump: null });
  const leafRef = useRef<HTMLDivElement | null>(null);
  const frontShadeRef = useRef<HTMLDivElement | null>(null);
  const backShadeRef = useRef<HTMLDivElement | null>(null);
  const castRef = useRef<HTMLDivElement | null>(null);
  const landRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const paint = useCallback((p: number) => {
    const f = flipRef.current;
    const leaf = leafRef.current;
    if (!f || !leaf) return;
    const pose = flipPose(p, f.dir, liveRef.current.spread);
    leaf.style.transform = `rotateY(${pose.rotateDeg.toFixed(2)}deg)`;
    const shade = pose.leafShade.toFixed(3);
    if (frontShadeRef.current) frontShadeRef.current.style.opacity = shade;
    if (backShadeRef.current) backShadeRef.current.style.opacity = shade;
    if (castRef.current) {
      castRef.current.style.transform = `translateX(${(pose.castX * 100).toFixed(2)}%)`;
      castRef.current.style.opacity = pose.castOpacity.toFixed(3);
    }
    if (landRef.current) {
      landRef.current.style.transform = `translateX(${(pose.landX * 100).toFixed(2)}%)`;
      landRef.current.style.opacity = pose.landOpacity.toFixed(3);
    }
  }, []);

  const animTokenRef = useRef(0);
  const animTimerRef = useRef<number | undefined>(undefined);
  const stopAnim = useCallback(() => {
    animTokenRef.current += 1;
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (typeof window !== 'undefined') window.clearTimeout(animTimerRef.current);
  }, []);

  const animateTo = useCallback(
    (target: number, duration: number, ease: (t: number) => number, onDone: () => void) => {
      stopAnim();
      const token = animTokenRef.current;
      const start = progressRef.current;
      const finish = () => {
        if (animTokenRef.current !== token) return;
        stopAnim();
        progressRef.current = target;
        paint(target);
        onDone();
      };
      if (duration <= 0 || typeof requestAnimationFrame !== 'function') {
        finish();
        return;
      }
      let t0: number | null = null;
      const tick = (now: number) => {
        if (animTokenRef.current !== token) return;
        if (t0 === null) t0 = now;
        const k = Math.min(1, (now - t0) / duration);
        if (k >= 1) {
          finish();
          return;
        }
        const p = start + (target - start) * ease(k);
        progressRef.current = p;
        paint(p);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      // Safety net: if the phone pauses animation frames, the page still lands.
      animTimerRef.current = window.setTimeout(finish, duration + 400);
    },
    [paint, stopAnim]
  );

  const beginFlip = useCallback((dir: FlipDir, from: number, to: number, mode: BookFlip['mode'], quick?: boolean) => {
    const f: BookFlip = { id: ++flipIdRef.current, dir, from, to, mode, quick };
    flipRef.current = f;
    progressRef.current = 0;
    setFlip(f);
    playPageTurnSound();
  }, []);

  /** Next queued turn (as the first page of its view), or null. */
  const takeQueued = useCallback((): number | null => {
    const q = queueRef.current;
    const live = liveRef.current;
    if (q.jump !== null) {
      const target = q.jump;
      q.jump = null;
      q.steps = 0;
      return target === live.viewStart ? null : target;
    }
    if (q.steps !== 0) {
      const dir = Math.sign(q.steps);
      q.steps -= dir;
      const target = live.viewStart + dir * live.step;
      if (target < 0 || target >= live.total) {
        q.steps = 0;
        return null;
      }
      return target;
    }
    return null;
  }, []);

  const runQueuedOrSettle = useCallback(() => {
    const from = liveRef.current.viewStart;
    const next = takeQueued();
    if (next !== null) beginFlip(next > from ? 'next' : 'prev', from, next, 'auto', true);
    else setFlip(null);
  }, [beginFlip, takeQueued]);

  /** The page has landed: the view moves to the new pages. */
  const finishFlip = useCallback(() => {
    const f = flipRef.current;
    if (!f) return;
    stopAnim();
    flipRef.current = null;
    progressRef.current = 0;
    liveRef.current.viewStart = f.to;
    setIndex(f.to);
    if (f.mode === 'drag') scrollRef.current?.scrollTo?.({ top: 0 });
    runQueuedOrSettle();
  }, [runQueuedOrSettle, stopAnim]);

  /** A dragged page that was let go too early falls back flat. */
  const cancelFlip = useCallback(() => {
    stopAnim();
    flipRef.current = null;
    progressRef.current = 0;
    runQueuedOrSettle();
  }, [runQueuedOrSettle, stopAnim]);

  /** Ends any turn at once (layout change, book closed). */
  const settleNow = useCallback(() => {
    const f = flipRef.current;
    stopAnim();
    dragRef.current = null;
    queueRef.current = { steps: 0, jump: null };
    if (f && (f.mode === 'auto' || progressRef.current >= 0.5)) setIndex(f.to);
    flipRef.current = null;
    progressRef.current = 0;
    setFlip(null);
  }, [stopAnim]);

  // A new leaf is on screen: draw its first frame before the browser paints, then animate.
  useIsoLayoutEffect(() => {
    const f = flipRef.current;
    if (!flip || !f || f.id !== flip.id) return;
    paint(progressRef.current);
    if (f.mode === 'auto') {
      const spread = liveRef.current.spread;
      animateTo(1, flipDurationMs(spread, f.quick), (t) => flipEase(t, f.dir, spread), finishFlip);
    }
  }, [flip?.id]);

  useEffect(() => () => stopAnim(), [stopAnim]);

  const requestTurn = useCallback(
    (req: TurnRequest) => {
      const live = liveRef.current;
      if (!live.total) return;
      const normalize = (i: number) => {
        const c = Math.max(0, Math.min(live.total - 1, i));
        return live.spread ? c - (c % 2) : c;
      };
      if (flipRef.current) {
        const q = queueRef.current;
        if ('jump' in req) {
          q.jump = normalize(req.jump);
          q.steps = 0;
        } else {
          q.jump = null;
          q.steps = Math.max(-6, Math.min(6, q.steps + (req.step === 'next' ? 1 : -1)));
        }
        return;
      }
      const from = live.viewStart;
      const to = 'jump' in req ? normalize(req.jump) : from + (req.step === 'next' ? live.step : -live.step);
      if (to === from || to < 0 || to >= live.total) return;
      scrollRef.current?.scrollTo?.({ top: 0 });
      if (prefersReducedMotion()) {
        live.viewStart = to;
        setIndex(to);
        return;
      }
      beginFlip(to > from ? 'next' : 'prev', from, to, 'auto');
    },
    [beginFlip]
  );
  const goNext = useCallback(() => requestTurn({ step: 'next' }), [requestTurn]);
  const goPrev = useCallback(() => requestTurn({ step: 'prev' }), [requestTurn]);
  const jumpTo = useCallback((target: number) => requestTurn({ jump: target }), [requestTurn]);

  // Tablet ↔ phone layout follows the window width (a turn in progress lands at once).
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 768px)');
    // Only a real switch between one page and two pages matters (phones also fire
    // "resize" when the address bar slides, which must not stop a turn).
    const sync = () => {
      const spread = mq.matches;
      if (spread === liveRef.current.spread) return;
      if (flipRef.current) settleNow();
      setIsSpread(spread);
    };
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, [open, settleNow]);

  // Fresh book opens on its cover.
  useEffect(() => {
    if (open) {
      settleNow();
      setIndex(0);
      setNotice(null);
    } else {
      autoPdfDoneRef.current = false;
    }
  }, [open, settleNow]);

  // Page scroll lock + focus while the book is open.
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Android back button (and browser back) closes the book instead of leaving the page.
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof history === 'undefined') return;
    const state = history.state as { djPanchangBook?: boolean } | null;
    if (!state?.djPanchangBook) {
      try {
        history.pushState({ ...(state || {}), djPanchangBook: true }, '');
      } catch {
        /* history unavailable */
      }
    }
    const onPop = () => onCloseRef.current();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [open]);

  // A double tap on ✕ (or Esc pressed twice) must step back only once: history.back() is
  // async, so the marker is still on top until popstate arrives.
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (open) closingRef.current = false;
  }, [open]);
  useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const state = typeof history !== 'undefined' ? (history.state as { djPanchangBook?: boolean } | null) : null;
    if (state?.djPanchangBook) {
      history.back(); // popstate → onClose
      // Safety net if a WebView never delivers popstate (closing twice is harmless).
      closeTimerRef.current = window.setTimeout(() => onCloseRef.current(), 700);
    } else {
      onCloseRef.current();
    }
  }, []);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (rewardOpen) return;
      if (ev.key === 'ArrowRight') goNext();
      else if (ev.key === 'ArrowLeft') goPrev();
      else if (ev.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, goNext, goPrev, requestClose, rewardOpen]);

  const runPdf = useCallback(
    async (action: PdfAction) => {
      if (!data || pdfProgress) return;
      setNotice(null);
      setRenderPrint(true);
      setPdfProgress({ done: 0, total: data.pages.length });
      try {
        // Let the off-screen pages mount and the fonts settle before capturing them.
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        try {
          await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
        } catch {
          /* fonts API missing */
        }
        const root = printRootRef.current;
        const nodes = root ? Array.from(root.querySelectorAll<HTMLElement>('[data-book-print-page]')) : [];
        if (!nodes.length) throw new Error('no pages');
        const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5', compress: true });
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        document.documentElement.classList.add('dj-page-capture'); // text sits right in the PDF, see index.css
        for (let i = 0; i < nodes.length; i++) {
          const canvas = await html2canvas(nodes[i], {
            scale: 2,
            backgroundColor: BOOK_PAPER,
            useCORS: true,
            logging: false,
          });
          if (i > 0) doc.addPage('a5', 'portrait');
          doc.setFillColor(255, 251, 241);
          doc.rect(0, 0, pw, ph, 'F');
          const ratio = Math.min(pw / canvas.width, ph / canvas.height);
          const w = canvas.width * ratio;
          const h = canvas.height * ratio;
          doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h, undefined, 'FAST');
          setPdfProgress({ done: i + 1, total: nodes.length });
        }
        const blob = doc.output('blob') as Blob;
        if (action === 'share') {
          const res = await sharePdfBlob({
            blob,
            fileName: data.fileName,
            title: `${data.title} · ${data.dateLabel}`,
            caption: `${data.title} — ${data.weekdayLabel}, ${data.dateLabel} · ${data.placeLabel}`,
          });
          if (res === 'cancelled') {
            setNotice({ tone: 'bad', text: L('ସେୟାର ବାତିଲ୍ ହେଲା।', 'शेयर रद्द किया गया।', 'Share cancelled.') });
          } else if (res === 'downloaded') {
            setNotice({
              tone: 'good',
              text: L(
                `PDF "${data.fileName}" ସେଭ୍ ହେଲା — WhatsApp ରେ ଫାଇଲ୍ ଭାବେ ପଠାନ୍ତୁ।`,
                `PDF "${data.fileName}" सेव हुई — WhatsApp में फ़ाइल की तरह भेजें।`,
                `PDF "${data.fileName}" saved — attach it in WhatsApp to send.`
              ),
            });
          } else {
            setNotice({ tone: 'good', text: L('PDF ସେୟାର ପାଇଁ ପ୍ରସ୍ତୁତ।', 'PDF शेयर के लिए तैयार।', 'PDF ready to share.') });
          }
        } else {
          await savePdfBlob(blob, data.fileName);
          setNotice({
            tone: 'good',
            text: L(`PDF "${data.fileName}" ସେଭ୍ ହେଲା।`, `PDF "${data.fileName}" सेव हो गई।`, `PDF "${data.fileName}" saved.`),
          });
        }
      } catch {
        setNotice({
          tone: 'bad',
          text: L('PDF ତିଆରି ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'PDF नहीं बन सकी। फिर से कोशिश करें।', "Couldn't make the PDF. Try again."),
        });
      } finally {
        document.documentElement.classList.remove('dj-page-capture');
        setRenderPrint(false);
        setPdfProgress(null);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, pdfProgress, language]
  );

  const startPdf = useCallback(
    (action: PdfAction) => {
      if (!data || pdfProgress) return;
      if (!entitlementService.getPanchangBookPdfAccess().allowed) {
        pendingActionRef.current = action;
        setRewardOpen(true);
        return;
      }
      void runPdf(action);
    },
    [data, pdfProgress, runPdf]
  );

  // "Save as PDF" on the Panchang page opens the book and starts the PDF flow once.
  useEffect(() => {
    if (!open || !autoPdf || !data || autoPdfDoneRef.current) return;
    autoPdfDoneRef.current = true;
    startPdf('save');
  }, [open, autoPdf, data, startPdf]);

  if (!open || typeof document === 'undefined') return null;

  // ── Finger drag: the page follows the finger; vertical moves still scroll the page ──
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragRef.current?.state === 'drag') return;
    dragRef.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      state: 'pending',
      dir: 'next',
      span: 1,
      lastX: e.clientX,
      lastT: e.timeStamp,
      v: 0,
      animate: !prefersReducedMotion(),
    };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || d.state === 'off') return;
    if (e.pointerType === 'mouse' && e.buttons === 0 && d.state !== 'drag') {
      dragRef.current = null;
      return;
    }
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.state === 'pending') {
      if (!d.animate) return; // reduced motion: a plain swipe, decided when the finger lifts
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        d.state = 'off';
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const live = liveRef.current;
      const dir: FlipDir = dx < 0 ? 'next' : 'prev';
      const to = live.viewStart + (dir === 'next' ? live.step : -live.step);
      if (flipRef.current || to < 0 || to >= live.total) {
        d.state = 'off';
        return;
      }
      const width = bookRef.current?.getBoundingClientRect().width || 320;
      d.span = live.spread ? width * 0.7 : width;
      d.state = 'drag';
      d.dir = dir;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture unsupported */
      }
      beginFlip(dir, live.viewStart, to, 'drag');
    }
    if (d.state === 'drag') {
      const toward = (x: number) => (d.dir === 'next' ? -x : x);
      const dt = e.timeStamp - d.lastT;
      if (dt > 0) d.v = d.v * 0.6 + (toward(e.clientX - d.lastX) / dt) * 0.4;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      const p = Math.max(0, Math.min(1, toward(dx) / d.span));
      progressRef.current = p;
      paint(p);
    }
  };
  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.state === 'drag') {
      // The lifted finger must not also "click" a contents entry under it.
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const p = progressRef.current;
      const done = !cancelled && shouldCompleteDrag(p, d.v);
      const rest = done ? 1 - p : p;
      const ms = Math.max(140, rest * (liveRef.current.spread ? 620 : 480));
      animateTo(done ? 1 : 0, ms, easeOutCubic, done ? finishFlip : cancelFlip);
      return;
    }
    if (d.state === 'pending' && !d.animate && !cancelled) {
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.5) requestTurn({ step: dx < 0 ? 'next' : 'prev' });
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setPageTurnSoundOn(next);
    setSoundOn(next);
    if (next) playPageTurnSound();
  };

  const sizerLayer = data ? (
    <div
      aria-hidden="true"
      className={`invisible pointer-events-none [grid-area:1/1] grid ${isSpread ? 'grid-cols-2 gap-1.5' : 'grid-cols-1'}`}
    >
      {data.pages.map((pg, i) => (
        <div key={pg.id} className="[grid-area:1/1] grid min-w-0 grid-cols-1">
          <PanchangBookPage data={data} index={i} formatNumber={formatNumber} variant="screen" sizer onJump={noop} />
        </div>
      ))}
    </div>
  ) : null;

  const layout = flip && data ? flipLayout(flip, total, isSpread) : null;
  const baseSheets: SheetPage[] = layout
    ? layout.base
    : isSpread
      ? [viewStart, viewStart + 1 < total ? viewStart + 1 : null]
      : [viewStart];

  const renderSheet = (pg: SheetPage, live: boolean) =>
    pg === null || !data ? (
      <PanchangBookBlankPage />
    ) : (
      <PanchangBookPage
        data={data}
        index={pg}
        formatNumber={formatNumber}
        variant="screen"
        sizer={!live}
        onJump={live ? jumpTo : noop}
      />
    );

  const pagesInView = data ? (isSpread ? [viewStart, viewStart + 1].filter((i) => i < total) : [viewStart]) : [];
  const lastInView = pagesInView[pagesInView.length - 1] ?? 0;
  const pageLabel =
    pagesInView.length > 1
      ? L(
          `ପୃଷ୍ଠା ${formatNumber(viewStart + 1)}–${formatNumber(lastInView + 1)} / ${formatNumber(total)}`,
          `पृष्ठ ${formatNumber(viewStart + 1)}–${formatNumber(lastInView + 1)} / ${formatNumber(total)}`,
          `Pages ${viewStart + 1}–${lastInView + 1} of ${total}`
        )
      : L(
          `ପୃଷ୍ଠା ${formatNumber(viewStart + 1)} / ${formatNumber(total)}`,
          `पृष्ठ ${formatNumber(viewStart + 1)} / ${formatNumber(total)}`,
          `Page ${viewStart + 1} of ${total}`
        );
  const progressPct = total ? Math.round(((lastInView + 1) / total) * 100) : 0;

  const iconBtn =
    'shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-dj-text hover:bg-dj-surface-2 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer active:scale-95';
  const columns = isSpread ? 'grid-cols-2 gap-1.5' : 'grid-cols-1';

  return createPortal(
    <>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={data ? `${data.title} · ${data.dateLabel}` : L('ପାଞ୍ଜି ପୁସ୍ତକ', 'पंचांग पुस्तक', 'Panchang book')}
        tabIndex={-1}
        data-testid="panchang-book-reader"
        className="fixed inset-0 z-[10050] flex flex-col bg-dj-bg text-dj-text outline-none"
      >
        {/* Top bar: close · title · sound · contents */}
        <div className="flex items-center gap-1.5 border-b border-dj-line bg-dj-surface px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
          <button
            type="button"
            data-testid="panchang-book-close"
            onClick={requestClose}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className={iconBtn}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-base font-semibold leading-snug">
              <BookOpen className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
              <span className="truncate">{data?.title ?? L('ପାଞ୍ଜି ପୁସ୍ତକ', 'पंचांग पुस्तक', 'Panchang book')}</span>
            </div>
            {data && (
              <div className="truncate text-xs text-dj-muted leading-snug">
                {data.dateLabel} · {data.placeLabel}
              </div>
            )}
          </div>
          <button
            type="button"
            data-testid="panchang-book-sound"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={L('ପୃଷ୍ଠା ଓଲଟାଇବା ଶବ୍ଦ', 'पन्ना पलटने की आवाज़', 'Page-turn sound')}
            className={iconBtn}
          >
            {soundOn ? (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-5 w-5 text-dj-muted" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-testid="panchang-book-contents"
            onClick={() => jumpTo(1)}
            disabled={!data}
            aria-label={L('ସୂଚୀପତ୍ର', 'अनुक्रमणिका', 'Contents')}
            className={iconBtn}
          >
            <ListOrdered className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* The book: sideways drags turn the page, up/down still scrolls */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 sm:px-6 touch-pan-y touch-pinch-zoom select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endPointer(e, false)}
          onPointerCancel={(e) => endPointer(e, true)}
          onClickCapture={(e) => {
            if (suppressClickRef.current) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {!data ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-dj-muted">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              {L('ପୁସ୍ତକ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'पुस्तक तैयार हो रही है…', 'Preparing the book…')}
            </div>
          ) : (
            <div ref={bookRef} className={`mx-auto grid ${isSpread ? 'max-w-[60rem]' : 'max-w-[30rem]'}`}>
              {/* Every page, stacked invisibly in one cell: the book keeps the height of its
                  tallest page, so all pages are the same size (short ones keep space at the bottom). */}
              {sizerLayer}

              {/* Pages lying open (during a turn: the pages under the moving leaf) */}
              <div data-testid="panchang-book-view" className={`[grid-area:1/1] grid items-stretch ${columns}`}>
                {baseSheets.map((pg, col) => {
                  // Where this page meets the spine: its left edge on phones / right page, right edge on the left page.
                  const spineOnRight = isSpread && col === 0;
                  return (
                    <div key={pg === null ? `blank-${col}` : `page-${pg}`} className="relative grid min-w-0 grid-cols-1 items-stretch">
                      {renderSheet(pg, true)}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.5rem]"
                        style={spineOnRight ? { transform: 'scaleX(-1)' } : undefined}
                      >
                        <div className="absolute inset-y-0 left-0 w-[7%]" style={{ background: GUTTER }} />
                        {layout && col === layout.revealedCol && (
                          <div ref={castRef} className="absolute inset-0 opacity-0" style={{ background: SHADOW_STRIP }} />
                        )}
                        {layout && col === layout.landingCol && (
                          <div ref={landRef} className="absolute inset-0 opacity-0" style={{ background: SHADOW_STRIP }} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* The turning leaf: a sheet with a page on each side, swinging round the spine */}
              {layout && flip && (
                <div
                  key={flip.id}
                  aria-hidden="true"
                  data-testid="panchang-book-leaf"
                  className={`pointer-events-none [grid-area:1/1] grid items-stretch ${columns}`}
                  style={{ perspective: isSpread ? '2600px' : '1700px' }}
                >
                  <div
                    ref={leafRef}
                    className="relative grid min-w-0 grid-cols-1 items-stretch"
                    style={{
                      gridColumn: layout.leafCol + 1,
                      gridRow: 1,
                      transformStyle: 'preserve-3d',
                      transformOrigin: layout.hingeRight
                        ? `calc(100% + ${SPINE_HALF_GAP}) 50%`
                        : isSpread
                          ? `-${SPINE_HALF_GAP} 50%`
                          : '0% 50%',
                      willChange: 'transform',
                    }}
                  >
                    <div className="relative grid min-w-0 grid-cols-1 items-stretch [grid-area:1/1]" style={FACE_STYLE}>
                      {renderSheet(layout.front, false)}
                      <LeafGutter spineOnRight={layout.hingeRight} />
                      <div
                        ref={frontShadeRef}
                        className="absolute inset-0 rounded-[0.5rem] opacity-0"
                        style={{ background: shadeFrom(layout.hingeRight ? 'left' : 'right') }}
                      />
                    </div>
                    <div
                      className="relative grid min-w-0 grid-cols-1 items-stretch [grid-area:1/1]"
                      style={{ ...FACE_STYLE, transform: 'rotateY(180deg)' }}
                    >
                      {renderSheet(layout.back, false)}
                      {/* Seen from behind, the spine is on the other side of this face. */}
                      <LeafGutter spineOnRight={!layout.hingeRight} />
                      <div
                        ref={backShadeRef}
                        className="absolute inset-0 rounded-[0.5rem] opacity-0"
                        style={{ background: shadeFrom(layout.hingeRight ? 'left' : 'right') }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom bar: page turn + PDF */}
        <div className="border-t border-dj-line bg-dj-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {notice && (
            <p
              role="status"
              data-testid="panchang-book-notice"
              className={`mb-2 rounded-xl px-3 py-2 text-sm leading-snug ${
                notice.tone === 'good' ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-bad/15 text-dj-bad'
              }`}
            >
              {notice.text}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="panchang-book-prev"
              onClick={goPrev}
              disabled={!canPrev}
              aria-label={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पृष्ठ', 'Previous page')}
              className={`${iconBtn} border border-dj-line bg-dj-surface-2`}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <div data-testid="panchang-book-page-label" className="text-sm font-semibold tabular-nums leading-snug">
                {pageLabel}
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-dj-line" aria-hidden="true">
                <div className="h-full rounded-full bg-dj-accent transition-[width] duration-300" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <button
              type="button"
              data-testid="panchang-book-next"
              onClick={goNext}
              disabled={!canNext}
              aria-label={L('ପରବର୍ତ୍ତୀ ପୃଷ୍ଠା', 'अगला पृष्ठ', 'Next page')}
              className={`${iconBtn} border border-dj-line bg-dj-surface-2`}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="panchang-book-save-pdf"
              onClick={() => startPdf('save')}
              disabled={!data || Boolean(pdfProgress)}
              className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full bg-dj-accent px-3 text-sm font-semibold text-dj-on-accent disabled:opacity-60 cursor-pointer active:scale-[0.98]"
            >
              {pdfProgress ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="truncate">
                {pdfProgress
                  ? L(
                      `PDF ${formatNumber(pdfProgress.done)}/${formatNumber(pdfProgress.total)}…`,
                      `PDF ${formatNumber(pdfProgress.done)}/${formatNumber(pdfProgress.total)}…`,
                      `PDF ${pdfProgress.done}/${pdfProgress.total}…`
                    )
                  : L('PDF ସେଭ୍', 'PDF सेव करें', 'Save PDF')}
              </span>
            </button>
            <button
              type="button"
              data-testid="panchang-book-share-pdf"
              onClick={() => startPdf('share')}
              disabled={!data || Boolean(pdfProgress)}
              className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold text-dj-text disabled:opacity-60 cursor-pointer active:scale-[0.98]"
            >
              <Share2 className="h-4 w-4 text-dj-accent" aria-hidden="true" />
              <span className="truncate">{L('PDF ସେୟାର', 'PDF शेयर करें', 'Share PDF')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Off-screen A5 pages for the PDF (fixed size, independent of the user's text size) */}
      {renderPrint && data && (
        <div
          ref={printRootRef}
          aria-hidden="true"
          style={{ position: 'fixed', left: '-10000px', top: 0, width: '520px', pointerEvents: 'none', zIndex: -1 }}
        >
          {data.pages.map((pg, i) => (
            <div key={pg.id} style={{ marginBottom: '24px' }}>
              <PanchangBookPage data={data} index={i} formatNumber={formatNumber} variant="print" />
            </div>
          ))}
        </div>
      )}

      <RewardedAdModal
        open={rewardOpen}
        passKey={PANCHANG_BOOK_PDF_PASS}
        rewardTitle={L(
          'ପାଞ୍ଜି ପୁସ୍ତକ PDF (୨୪ ଘଣ୍ଟା ମାଗଣା)',
          'पंचांग पुस्तक PDF (२४ घंटे मुफ्त)',
          'Panchang book PDF (free for 24 hours)'
        )}
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          void runPdf(pendingActionRef.current);
        }}
      />
    </>,
    document.body
  );
};

export default PanchangBookReader;
