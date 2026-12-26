// Palm report as a book and an A4 PDF. Three pages: (1) the person and the hand as an old
// engraving with what was picked written beside it, (2) the lines, (3) mounts, hand shape, marks, the books
// every meaning comes from and the notice. What was not picked is only named, in one line.
// It holds only what the reading holds; each item says whether the photo or the user gave it.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { useAdPdf } from '../commerce/useAdPdf';
import { priceOf } from '../../core/commerce/bookShop';
import { savePdfBlob, sharePdfBlob, triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import { capturePage } from '../../core/ui/capturePage';
import { BookScreen } from '../book/BookScreen';
import { CertificateActions, CertificatePanel } from '../book/CertificateControls';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { paperPictures, type PalmPaperPictures } from './look/handPicture';
import type { PalmReading } from './palmReading';
import type { ParvatKey, RekhaKey } from './palmShastra1';

type CertThemeKey = 'saffron' | 'indigo' | 'emerald' | 'sindoor';

const CERT_THEMES: Record<CertThemeKey, { border: string; headerBg: string; ink: string; dot: string; label: { or: string; hi: string; en: string } }> = {
  saffron: { border: 'border-amber-700', headerBg: 'linear-gradient(135deg, #7c2d12, #c2410c, #b45309)', ink: 'text-amber-900', dot: 'from-amber-400 to-orange-600', label: { or: 'କେଶରୀ', hi: 'केसरिया', en: 'Saffron' } },
  indigo: { border: 'border-indigo-900', headerBg: 'linear-gradient(135deg, #0f172a, #1e1b4b, #312e81)', ink: 'text-indigo-900', dot: 'from-indigo-600 to-blue-900', label: { or: 'ନୀଳ', hi: 'नीला', en: 'Indigo' } },
  emerald: { border: 'border-emerald-800', headerBg: 'linear-gradient(135deg, #064e3b, #047857, #0f766e)', ink: 'text-emerald-900', dot: 'from-emerald-500 to-teal-700', label: { or: 'ସବୁଜ', hi: 'हरा', en: 'Green' } },
  sindoor: { border: 'border-rose-800', headerBg: 'linear-gradient(135deg, #7f1d1d, #be123c, #9a3412)', ink: 'text-rose-900', dot: 'from-rose-500 to-red-700', label: { or: 'ସିନ୍ଦୂର', hi: 'सिंदूरी', en: 'Sindoor' } },
};

export interface PalmPdfItem {
  key: string;
  title: string;
  /** The reader picked it, or the photo measured it. */
  known: boolean;
  seen: string;
  origin: string;
  meaning?: string;
  refs?: string[];
  leftOut?: string;
}

interface Props {
  reading: PalmReading;
  open: boolean;
  onClose: () => void;
  nativeName: string;
  handLabel: string;
  dateLabel: string;
  summary: string;
  lines: PalmPdfItem[];
  mounts: PalmPdfItem[];
  shape: PalmPdfItem[];
  marks: string[];
  books: string[];
  notice: string[];
  never: string[];
  palmPhotoUrl?: string;
}

const SHEET = 'relative w-[672px] min-h-[950px] bg-[#fffdf7] text-stone-900 border-4 border-double rounded-2xl p-6 space-y-3 overflow-hidden';

export const PalmPatrikaPdfModal: React.FC<Props> = ({ reading, open, onClose, nativeName, handLabel, dateLabel, summary, lines, mounts, shape, marks, books, notice, never, palmPhotoUrl }) => {
  const { language, formatNumber } = useI18n();
  const L = (o: string, h: string, e: string) => (language === 'or' ? o : language === 'hi' ? h : e);

  const [theme, setTheme] = useState<CertThemeKey>('saffron');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [notice2, setNotice2] = useState<{ good: boolean; text: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [pics, setPics] = useState<PalmPaperPictures | null>(null);
  const known = (list: PalmPdfItem[]) => list.filter(it => it.known);
  useEffect(() => {
    if (!open) return;
    let gone = false;
    paperPictures(reading, language, known(lines).map(it => it.key as RekhaKey), known(mounts).map(it => it.key as ParvatKey)).then(
      p => !gone && setPics(p),
      () => !gone && setPics(null)
    );
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reading, language]);

  const certKey = `palm|single|${reading.id}`;
  const { access, guard, adWindow } = useAdPdf('palm', certKey, L('ମୋ ହାତର PDF', 'मेरी हथेली की PDF', 'PDF of my palm'));
  /** A sheet that was really saved, sent or printed takes its place in the pack of ten. */
  const noteDone = () => entitlementService.takeFromPasses({ of: 'palm', doc: certKey });
  const pack = priceOf('palm_pdf_10_29', formatNumber);
  const ink = CERT_THEMES[theme];
  const acharyaBrand = entitlementService.getActiveAcharyaBranding();
  const qrValue = acharyaBrand ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone) || APP_PLAY_STORE_URL : APP_PLAY_STORE_URL;
  const name = nativeName.trim() || L('ମୋ ହାତ', 'मेरी हथेली', 'My palm');

  const runExport = async (share: boolean) => {
    const root = rootRef.current;
    if (!root) return;
    setPdfBusy(true);
    setNotice2(null);
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const sheets = Array.from(root.querySelectorAll<HTMLElement>('[data-book-sheet]'));
      for (let i = 0; i < sheets.length; i++) {
        const canvas = await capturePage(sheets[i], { scale: 2.1, backgroundColor: '#fffdf7', useCORS: true, logging: false });
        if (i > 0) pdf.addPage();
        const ratio = Math.min((pdfW - 12) / canvas.width, (pdfH - 12) / canvas.height);
        const w = canvas.width * ratio;
        const h = canvas.height * ratio;
        pdf.addImage(canvas.toDataURL('image/png', 0.98), 'PNG', (pdfW - w) / 2, (pdfH - h) / 2, w, h, undefined, 'FAST');
      }
      const fileName = `DivyaJyoti_Palm_${reading.date}.pdf`;
      const blob = pdf.output('blob');
      if (share) {
        const msg = `${L('ମୋ ହାତର ପଢ଼ା (ସାମୁଦ୍ରିକ ପରମ୍ପରା)', 'मेरी हथेली की पढ़ाई (सामुद्रिक परंपरा)', 'My palm reading (Samudrika tradition)')}: ${name}\n${APP_PLAY_STORE_URL}`;
        if ((await sharePdfBlob({ blob, fileName, title: fileName, caption: msg })) === 'cancelled') return;
      } else {
        await savePdfBlob(blob, fileName);
        setNotice2({ good: true, text: L(`"${fileName}" ସେଭ୍ ହେଲା।`, `"${fileName}" सेव हो गई।`, `"${fileName}" saved.`) });
      }
      noteDone();
    } catch {
      setNotice2({ good: false, text: L('PDF ତିଆରି ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'PDF नहीं बन सकी। फिर कोशिश करें।', "Couldn't make the PDF. Try again.") });
    } finally {
      setPdfBusy(false);
    }
  };

  const onExport = (share: boolean) => guard(() => void runExport(share));

  const item = (it: PalmPdfItem, pic?: string, big?: boolean) => (
    <div key={it.key} className={`flex gap-3 rounded-lg border border-stone-200 bg-white leading-snug ${big ? 'p-3 text-[0.8125rem]' : 'p-2 text-[0.6875rem]'}`}>
      {pic && <img src={pic} alt="" className={`shrink-0 self-start rounded-md border border-stone-300 ${big ? 'h-[95px] w-[75px]' : 'h-[57px] w-[45px]'}`} />}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className={`font-black ${ink.ink}`}>{it.title}</span>
          <span className="shrink-0 text-[0.6875rem] text-stone-500">{it.origin}</span>
        </div>
        <div className="font-bold text-stone-900">{it.seen}</div>
        {it.meaning && <div className="text-stone-700">{it.meaning}</div>}
        {it.leftOut && <div className="text-stone-500">{it.leftOut}</div>}
        {it.refs && it.refs.length > 0 && <div className="text-[0.6875rem] text-stone-500">{it.refs.join(' · ')}</div>}
      </div>
    </div>
  );

  /** What was not picked: only the names, in one line. */
  const rest = (list: PalmPdfItem[]) => {
    const open_ = list.filter(it => !it.known);
    return open_.length ? (
      <p className="text-[0.6875rem] leading-snug text-stone-500">
        {L('ଏ ପର୍ଯ୍ୟନ୍ତ ବଛାଯାଇ ନାହିଁ', 'अभी चुना नहीं', 'Not picked yet')}: {open_.map(it => it.title).join(', ')}
      </p>
    ) : null;
  };
  const heading = (text: string) => <div className={`text-base font-black ${ink.ink}`}>{text}</div>;

  const Head: React.FC<{ title: string }> = ({ title }) => (
    <div className="flex items-center justify-between gap-3 rounded-xl p-3 text-white" style={{ background: ink.headerBg }}>
      <img src={acharyaBrand?.logoDataUrl || brandLogoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full border-2 border-amber-300 bg-[#050738] object-cover" />
      <div className="min-w-0 flex-1 text-center">
        <div className="text-[0.6875rem] font-bold uppercase tracking-wide text-amber-200">{L('ସାମୁଦ୍ରିକ ପରମ୍ପରା', 'सामुद्रिक परंपरा', 'Samudrika tradition')}</div>
        <h2 className="break-words text-base font-black leading-snug">{acharyaBrand?.studioName || title}</h2>
        {acharyaBrand && <div className="truncate text-[0.6875rem] font-bold text-amber-100">{[acharyaBrand.astrologerName, acharyaBrand.phone].filter(Boolean).join(' · ')}</div>}
      </div>
      <div className="shrink-0 rounded-lg bg-white p-1">
        <OfflineQrBadge value={qrValue} size={44} caption={acharyaBrand ? L('ସମ୍ପର୍କ', 'संपर्क', 'CONTACT') : L('ଆପ୍', 'ऐप', 'APP')} />
      </div>
    </div>
  );

  const Foot: React.FC<{ n: number }> = ({ n }) => (
    <div className="absolute inset-x-6 bottom-4 flex items-center justify-between gap-2 border-t border-stone-300 pt-2 text-[0.6875rem] text-stone-600">
      <DivyaJyotiCoBrandStamp language={language} />
      <span>{formatNumber(String(n))} / {formatNumber('3')}</span>
    </div>
  );

  const watermark = access.watermark ? (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex select-none items-center justify-center opacity-[0.055]">
      <span className="-rotate-12 text-4xl font-black uppercase tracking-widest text-stone-900">DivyaJyoti</span>
    </div>
  ) : null;

  const themes = (Object.keys(CERT_THEMES) as CertThemeKey[]).map(id => ({ id, dot: CERT_THEMES[id].dot, label: CERT_THEMES[id].label[language] }));

  return (
    <>
      <BookScreen
        open={open}
        onClose={onClose}
        title={L('ହାତର ପଢ଼ା', 'हथेली की पढ़ाई', 'Palm report')}
        testId="palm-book"
        backKey="djPalmBook"
        pageSelector="[data-book-sheet]"
        notice={notice2}
        actions={
          <CertificateActions
            busy={pdfBusy}
            allowed={access.allowed}
            saveTestId="palm-pdf-download-btn"
            onSave={() => onExport(false)}
            onShare={() => onExport(true)}
            onPrint={() =>
              guard(() => {
                triggerNativeOrBrowserPrint(`DivyaJyoti_Palm_${reading.date}`, () => window.print());
                noteDone();
              })
            }
          />
        }
        panel={
          <CertificatePanel
            themes={themes}
            theme={theme}
            onTheme={id => setTheme(id as CertThemeKey)}
            buy={
              access.allowed
                ? undefined
                : {
                    testId: 'palm-pack-buy',
                    label: L(`ବିନା ବିଜ୍ଞାପନ: ୧୦ଟି PDF ${pack}`, `बिना विज्ञापन: १० PDF ${pack}`, `No ads: 10 PDFs for ${pack}`),
                    onClick: () => entitlementService.openModal({ tab: 'plans', focusSku: 'palm_pdf_10_29' }),
                  }
            }
          />
        }
        source={
          <div ref={rootRef} className="space-y-4">
            <div data-book-sheet="" data-testid="palm-pdf-page-1" className={`${SHEET} ${ink.border} pb-14`}>
              {watermark}
              <Head title={L('ହାତର ପଢ଼ା', 'हथेली की पढ़ाई', 'Palm reading')} />
              <div className="flex items-start justify-between gap-3 rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="break-words text-base font-black text-stone-900">{name}</div>
                  <div className="font-semibold text-stone-700">{handLabel} · {dateLabel}</div>
                  <div className="text-stone-800">{summary}</div>
                </div>
                {palmPhotoUrl && <img src={palmPhotoUrl} alt="" className="h-24 w-20 shrink-0 rounded-lg border-2 border-stone-300 object-cover" />}
              </div>
              <div className={`overflow-hidden rounded-xl border-2 bg-[#f8e9c6] ${ink.border}`} style={{ aspectRatio: '1240 / 1180' }}>
                {pics && <img src={pics.whole} alt="" className="block h-full w-full" data-testid="palm-pdf-hand" />}
              </div>
              <p className="text-center text-[0.6875rem] leading-snug text-stone-500">{L('ଚିତ୍ରରେ କେବଳ ତାହା ଅଛି ଯାହା ଏହି ହାତ ପାଇଁ ବଛାଯାଇଛି। ହାତର ଚିତ୍ର ଏକ ନମୁନା।', 'चित्र में केवल वही है जो इस हाथ के लिए चुना गया। हाथ का चित्र नमूना है।', 'The picture shows only what was picked for this hand. The drawn hand is a model.')}</p>
              <Foot n={1} />
            </div>

            <div data-book-sheet="" data-testid="palm-pdf-page-2" className={`${SHEET} ${ink.border} pb-14`}>
              {watermark}
              {heading(L('ରେଖା', 'रेखाएँ', 'Lines'))}
              <div className="space-y-2">{known(lines).map(it => item(it, pics?.line[it.key as RekhaKey], true))}</div>
              {rest(lines)}
              <Foot n={2} />
            </div>

            <div data-book-sheet="" data-testid="palm-pdf-page-3" className={`${SHEET} ${ink.border} pb-14`}>
              {watermark}
              {heading(L('ପର୍ବତ', 'पर्वत', 'Mounts'))}
              {known(mounts).length > 0 && <div className="grid grid-cols-2 gap-2">{known(mounts).map(it => item(it, pics?.mount[it.key as ParvatKey]))}</div>}
              {rest(mounts)}
              {heading(L('ହାତର ଗଢ଼ଣ', 'हाथ की बनावट', 'Hand shape'))}
              {known(shape).length > 0 && <div className="grid grid-cols-2 gap-2">{known(shape).map(it => item(it))}</div>}
              {rest(shape)}
              {marks.length > 0 && (
                <div className="rounded-lg border border-stone-200 bg-white p-2.5 text-[0.6875rem] text-stone-800">
                  <strong className={ink.ink}>{L('ଚିହ୍ନ', 'निशान', 'Marks')}:</strong> {marks.join(' · ')}
                </div>
              )}
              {/* side by side: a page with every mount picked stays near A4, so the print keeps its letters large */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-stone-300 bg-stone-50 p-2.5 text-[0.6875rem] text-stone-700 space-y-1">
                  <div className={`font-black ${ink.ink}`}>{L('ଏହି ଅର୍ଥ କେଉଁଠୁ', 'ये अर्थ कहाँ से', 'Where these meanings come from')}</div>
                  {books.map(b => <div key={b}>• {b}</div>)}
                </div>
                <div className="rounded-lg border border-stone-300 bg-white p-2.5 text-[0.6875rem] text-stone-700 space-y-1" data-disclaimer="palm">
                  {notice.map(n => <div key={n}>{n}</div>)}
                  {never.map(n => <div key={n}>• {n}</div>)}
                </div>
              </div>
              <Foot n={3} />
            </div>
          </div>
        }
      />

      {adWindow}
    </>
  );
};
