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
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ListOrdered,
  Loader2,
  Search,
  Settings2,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { PanchangBookData } from './panchangBook';
import { BOOK_PAPER, PanchangBookBlankPage, PanchangBookPage } from './PanchangBookPages';
import type { SheetPage } from './bookFlip';
import { BookStage } from '../book/BookStage';
import { BookOpening, useBookOpenOnPage } from '../book/BookOpening';
import { useBookTurn } from '../book/useBookTurn';
import { PANCHANG_BOOK_PDF_PASS, entitlementService } from '../../core/commerce/entitlementService';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import { capturePage } from '../../core/ui/capturePage';
import { playPageTurnSound, savePageSound, usePageSound } from '../../core/audio/pageTurnSound';
import { askForLens } from '../../core/ui/zoomLens';
import { BookSettingsSheet } from '../book/BookSettings';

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

const noop = () => {};

const PanchangBookReader: React.FC<PanchangBookReaderProps> = ({ open, data, language, formatNumber, onClose, autoPdf }) => {
  const L = (or: string, hi: string, en: string) => pick(language, { or, hi, en });
  const total = data?.pages.length ?? 0;

  const turn = useBookTurn({ open, total, warm: true });
  const { isSpread, viewStart, canPrev, canNext, goNext, goPrev, jumpTo, scrollRef } = turn;
  const soundOn = usePageSound().on;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);
  const [renderPrint, setRenderPrint] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const pendingActionRef = useRef<PdfAction>('save');
  const printRootRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const autoPdfDoneRef = useRef(false);
  useBookOpenOnPage(open);
  const [coverOn, setCoverOn] = useState(true);
  useEffect(() => {
    if (!open) setCoverOn(true);
  }, [open]);

  useEffect(() => {
    if (open) setNotice(null);
    else autoPdfDoneRef.current = false;
  }, [open]);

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
    const onPop = () => {
      if ((history.state as { djPanchangBook?: boolean } | null)?.djPanchangBook) return; // only its settings were closed
      onCloseRef.current();
    };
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
    if (settingsOpen) return setSettingsOpen(false); // Esc closes the settings first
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
  }, [settingsOpen]);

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
        const { jsPDF } = await import('jspdf');
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5', compress: true });
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        for (let i = 0; i < nodes.length; i++) {
          const canvas = await capturePage(nodes[i], {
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

  const toggleSound = () => {
    const next = !soundOn;
    savePageSound({ on: next });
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
        {/* Top bar: close · title · sound · contents · settings */}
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
          <button
            type="button"
            data-testid="panchang-book-settings"
            onClick={() => setSettingsOpen(true)}
            aria-label={L('ବହିର ସେଟିଂସ', 'किताब की सेटिंग', 'Book settings')}
            className={iconBtn}
          >
            <Settings2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* The book: sideways drags turn the page, up/down still scrolls */}
        <div className="dj-book-desk relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y touch-pinch-zoom select-none"
          {...turn.dragProps}
        >
          {!data ? null : (
            /* Clipped here: a swinging page comes nearer to the eye and would make the desk scroll for a moment. */
            <div className="min-h-full overflow-clip px-3 py-4 sm:px-6">
              <BookStage
                turn={turn}
                total={total}
                testId="panchang-book"
                sizer={sizerLayer}
                renderSheet={renderSheet}
                onClick={turn.edgeTap}
                className={isSpread ? 'max-w-[60rem]' : 'max-w-[30rem]'}
              />
            </div>
          )}
        </div>
        {coverOn && (
          <BookOpening
            testId="panchang-book"
            label={L('ପାଞ୍ଜି', 'पंचांग', 'Panchang')}
            title={data?.title ?? L('ପାଞ୍ଜି ପୁସ୍ତକ', 'पंचांग पुस्तक', 'Panchang book')}
            subtitle={data ? `${data.dateLabel} · ${data.placeLabel}` : undefined}
            ready={!!data}
            spread={isSpread}
            waitText={L('ପୁସ୍ତକ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'पुस्तक तैयार हो रही है…', 'Preparing the book…')}
            onDone={() => setCoverOn(false)}
          />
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
              data-testid="panchang-book-lens"
              onClick={() => {
                const area = scrollRef.current?.getBoundingClientRect();
                if (area) askForLens(area.left + area.width / 2, area.top + area.height * 0.35);
              }}
              aria-label={L('ଜୁମ୍ ଲେନ୍ସ', 'ज़ूम लेंस', 'Zoom lens')}
              className={`${iconBtn} border border-dj-line bg-dj-surface-2`}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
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

      <BookSettingsSheet open={settingsOpen} onClose={closeSettings} backKey="djPanchangBookSet" zClass="z-[10060]" />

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
