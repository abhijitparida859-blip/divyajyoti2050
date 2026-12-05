import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { BirthChartData } from '../../types/jataka';
import { KundaliPdfTheme, PrintOrientation } from './KundaliPrintView';
import { useCommerce } from '../../core/commerce/useCommerce';
import { buildProfileKey, entitlementService } from '../../core/commerce/entitlementService';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { savePdfBlob, sharePdfBlob, triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import {
  FileText,
  BookOpen,
  CalendarDays,
  MessageCircle,
  Send,
  Mail,
  Share2,
  Printer,
  Download,
  RectangleVertical,
  RectangleHorizontal,
  Lock,
  Palette,
  Sparkles,
  Store,
} from 'lucide-react';

export type PrintMode = 'short' | 'full' | 'year';
type ShareChannel = 'download' | 'share' | 'whatsapp' | 'telegram' | 'gmail';

export interface ShareProfileMeta {
  dob: string;
  tob: string;
  gender: 'male' | 'female' | 'other';
  locId: string;
  lat: number;
  lon: number;
  tz: number;
  locName: string;
}

interface Props {
  chartData: BirthChartData;
  mode: PrintMode;
  year: number;
  orientation?: PrintOrientation;
  pdfTheme?: KundaliPdfTheme;
  onModeChange: (m: PrintMode) => void;
  onYearChange: (y: number) => void;
  onOrientationChange?: (o: PrintOrientation) => void;
  onPdfThemeChange?: (t: KundaliPdfTheme) => void;
  onOpenViralCard?: () => void;
  onPrint: () => void;
  isPreviewModal?: boolean;
  shareProfile?: ShareProfileMeta;
  ensureOffscreenSheet?: () => Promise<HTMLElement | null>;
  releaseOffscreenSheet?: () => void;
}

const PDF_THEME_OPTIONS: {
  id: KundaliPdfTheme;
  dot: string;
  label: { or: string; hi: string; en: string };
}[] = [
  {
    id: 'sindoor_gold',
    dot: 'bg-[#991b1b] border-[#fbbf24]',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
  {
    id: 'kashi_saffron',
    dot: 'bg-[#ea580c] border-[#fde047]',
    label: { or: 'କାଶୀ କେଶର', hi: 'काशी केसर', en: 'Kashi Saffron' },
  },
  {
    id: 'royal_indigo',
    dot: 'bg-[#1e3a8a] border-[#fbbf24]',
    label: { or: 'ରାଜ ନୀଳମ', hi: 'राज नीलम', en: 'Royal Indigo' },
  },
  {
    id: 'ivory_maroon',
    dot: 'bg-[#fef3c7] border-[#7f1d1d]',
    label: { or: 'ଆଇଭରୀ ମେରୁନ୍', hi: 'शाही आइवरी', en: 'Ivory Maroon' },
  },
];

/**
 * PrintControls — Edition pills (Short / Full Life / Year), Portrait vs Landscape orientation selector,
 * 4 Royal A4 PDF Color Themes, ₹29 Ad-Free Short PDF + ₹99 Pandit/Shop 5-Client Print Pack,
 * 100% direct PDF Share Suite (WhatsApp / Telegram / Gmail / System Share — zero Copy/Link URLs),
 * and offscreen 1:1 multi-page A4 html2canvas + jsPDF engine.
 */
export const PrintControls: React.FC<Props> = ({
  chartData,
  mode,
  year,
  orientation = 'portrait',
  pdfTheme = 'sindoor_gold',
  onModeChange,
  onYearChange,
  onOrientationChange,
  onPdfThemeChange,
  onOpenViralCard,
  onPrint,
  isPreviewModal = false,
  shareProfile,
  ensureOffscreenSheet,
  releaseOffscreenSheet,
}) => {
  const { language, tRashi, tNakshatra, formatNumber } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [pdfBusy, setPdfBusy] = useState<'none' | 'download' | 'share'>('none');
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const [pdfErr, setPdfErr] = useState('');
  const [shareNotice, setShareNotice] = useState('');
  const [pendingShortAction, setPendingShortAction] = useState<ShareChannel | null>(null);
  const [panditPanelOpen, setPanditPanelOpen] = useState(false);
  const [packCheckoutBusy, setPackCheckoutBusy] = useState(false);

  const profileKey = buildProfileKey(
    chartData.nativeName,
    shareProfile?.dob || chartData.dateTime.slice(0, 10),
    shareProfile?.tob || chartData.dateTime.slice(11, 16)
  );
  const exportAccess = entitlementService.canExportKundaliPdf(mode, profileKey, year);
  const panditQuota = entitlementService.getKundaliPanditQuota();
  const activeBrandingProfile = panditQuota.hasUnlimited ? commerce.acharyaBranding : panditQuota.profile;
  const updateBrandingProfile = (patch: Partial<typeof activeBrandingProfile>) => {
    if (panditQuota.hasUnlimited) {
      entitlementService.updateAcharyaBranding({ enabled: true, ...patch });
    } else {
      entitlementService.updateKundaliPanditProfile({ enabled: true, ...patch });
    }
  };
  const priceLabel = (sku: 'kundali_short_pdf_29' | 'pdf_full_life' | 'pdf_year_365' | 'kundali_pandit_print_5') => {
    const plan = getPlanBySku(sku);
    return plan ? formatNumber(formatPlanPrice(plan, commerce.currency)) : '';
  };

  const localizedNative = getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName;

  const title = L(
    `ଦିବ୍ୟଜ୍ୟୋତି ଜାତକ — ${localizedNative}`,
    `दिव्यज्योति कुण्डली — ${localizedNative}`,
    `DivyaJyoti Kundali — ${localizedNative}`
  );
  const summary = L(
    `${title} • ${tRashi(chartData.ascendantSign)} ଲଗ୍ନ • ${tRashi(chartData.planets.Chandra.sign)} ରାଶି • ${tNakshatra(chartData.planets.Chandra.nakshatra)} ନକ୍ଷତ୍ର (${chartData.dateTime.slice(0, 10)})`,
    `${title} • ${tRashi(chartData.ascendantSign)} लग्न • ${tRashi(chartData.planets.Chandra.sign)} राशि • ${tNakshatra(chartData.planets.Chandra.nakshatra)} नक्षत्र (${chartData.dateTime.slice(0, 10)})`,
    `${title} • ${tRashi(chartData.ascendantSign)} Lagna • ${tRashi(chartData.planets.Chandra.sign)} Rashi • ${tNakshatra(chartData.planets.Chandra.nakshatra)} (${chartData.dateTime.slice(0, 10)})`
  );

  const enc = encodeURIComponent;
  const openExternal = (u: string) => window.open(u, '_blank', 'noopener,noreferrer');

  const birthYear = Number(chartData.dateTime.slice(0, 4)) || 1990;
  const years: number[] = [];
  const startYear = Math.min(1900, birthYear);
  const endYear = 2150;
  for (let y = startYear; y <= endYear; y++) years.push(y);

  const findBookEl = async (): Promise<HTMLElement | null> => {
    if (ensureOffscreenSheet) {
      const staged = await ensureOffscreenSheet();
      if (staged) return staged;
    }
    const inModal = document.querySelector<HTMLElement>('.odia-print-modal-overlay .kundali-report-sheet');
    if (inModal) return inModal;
    const inRoot = document.querySelector<HTMLElement>('#root .kundali-report-sheet');
    if (inRoot) return inRoot;
    return document.querySelector<HTMLElement>('.kundali-report-sheet');
  };

  const pdfFileName = () => {
    const safeName = (localizedNative || 'Kundali')
      .normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_')
      .replace(/^_+|_+$/g, '') || 'Kundali';
    const suffix = mode === 'year' ? `year-${year}` : mode;
    return `DivyaJyoti-Kundali-${safeName}-${suffix}-${orientation}.pdf`;
  };

  const generatePdfBlob = async (): Promise<Blob | null> => {
    setPdfErr('');
    const book = await findBookEl();
    if (!book) {
      releaseOffscreenSheet?.();
      return null;
    }

    if (typeof document !== 'undefined' && 'fonts' in document) {
      try {
        await (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready;
      } catch {
        /* ignore */
      }
    }

    const imgs = Array.from(book.querySelectorAll<HTMLImageElement>('img'));
    if (imgs.length > 0) {
      await Promise.all(
        imgs.map(async (img) => {
          if (!img.complete) {
            await new Promise<void>((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              setTimeout(done, 2500);
            });
          }
          try {
            if (typeof img.decode === 'function') await img.decode();
          } catch {
            /* ignore decode fallback */
          }
        })
      );
    }

    const pageNodes = Array.from(book.querySelectorAll<HTMLElement>('.kundali-sheet-page'));
    if (pageNodes.length === 0) {
      releaseOffscreenSheet?.();
      return null;
    }

    const restoredScales: {
      pg: HTMLElement;
      hadSpacious: boolean;
      el: HTMLElement;
      prevTransform: string;
      prevOrigin: string;
      prevWidth: string;
      prevMarginBottom: string;
    }[] = [];
    const targetPxW = orientation === 'landscape' ? 1123 : 794;
    const targetPxH = orientation === 'landscape' ? 794 : 1123;

    for (const pg of pageNodes) {
      const frame = pg.querySelector<HTMLElement>('.kundali-page-border-frame');
      const fit = pg.querySelector<HTMLElement>('.kundali-page-content-fit');
      const inner = pg.querySelector<HTMLElement>('.kundali-page-inner');
      const footer = pg.querySelector<HTMLElement>('.kundali-page-footer');
      if (!frame || !fit) continue;

      restoredScales.push({
        pg,
        hadSpacious: pg.classList.contains('kundali-page-spacious'),
        el: fit,
        prevTransform: fit.style.transform,
        prevOrigin: fit.style.transformOrigin,
        prevWidth: fit.style.width,
        prevMarginBottom: fit.style.marginBottom,
      });

      pg.classList.remove('kundali-page-spacious');
      fit.style.transform = '';
      fit.style.transformOrigin = 'top left';
      fit.style.width = '';
      fit.style.marginBottom = '';

      const cs = window.getComputedStyle(frame);
      const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const padH = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const footerH = footer ? footer.offsetHeight + 10 : 28;
      const availH = Math.max(120, frame.clientHeight - padV - footerH);
      const availW = Math.max(120, frame.clientWidth - padH);

      const naturalH = inner ? inner.scrollHeight : fit.scrollHeight;
      if (pg.dataset.pageId !== 'cover' && naturalH < availH * 0.80) {
        pg.classList.add('kundali-page-spacious');
      }

      let scale = Math.min(1, (availH - 4) / Math.max(1, fit.scrollHeight), (availW - 2) / Math.max(1, fit.scrollWidth));
      if (scale < 0.995) {
        fit.style.transform = `scale(${scale.toFixed(4)})`;
        fit.style.width = `${(100 / scale).toFixed(3)}%`;
        const reflowH = fit.scrollHeight * scale;
        const reflowW = fit.scrollWidth * scale;
        if (reflowH > availH - 2 || reflowW > availW - 1) {
          const corr = Math.min((availH - 3) / Math.max(1, fit.scrollHeight), (availW - 2) / Math.max(1, fit.scrollWidth));
          if (corr < scale) {
            scale = corr;
            fit.style.transform = `scale(${scale.toFixed(4)})`;
            fit.style.width = `${(100 / scale).toFixed(3)}%`;
          }
        }
        fit.style.marginBottom = `-${Math.ceil(fit.scrollHeight * (1 - scale))}px`;
      }
    }

    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const pdfOrient = orientation === 'landscape' ? 'landscape' : 'portrait';
    const pdfW = orientation === 'landscape' ? 297 : 210;
    const pdfH = orientation === 'landscape' ? 210 : 297;
    const doc = new jsPDF({ orientation: pdfOrient, unit: 'mm', format: 'a4', compress: true });
    const isMobileDevice =
      typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    // Memory-safe adaptive raster DPI so 40+ page Full Life Grantha never OOM-crashes Android WebView
    const renderScale =
      pageNodes.length > 25
        ? (isMobileDevice ? 1.25 : 1.55)
        : pageNodes.length > 12
        ? (isMobileDevice ? 1.5 : 1.75)
        : 2.0;
    const jpegQuality = pageNodes.length > 25 ? 0.88 : 0.93;

    try {
      for (let i = 0; i < pageNodes.length; i++) {
        setPdfProgress({ current: i + 1, total: pageNodes.length });
        const pageEl = pageNodes[i];
        const canvas = await html2canvas(pageEl, {
          scale: renderScale,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#ffffff',
          width: targetPxW,
          height: targetPxH,
          windowWidth: targetPxW,
          windowHeight: targetPxH,
          scrollX: 0,
          scrollY: 0,
          logging: false,
          onclone: (clonedDoc) => {
            const rootSheet = clonedDoc.querySelector<HTMLElement>('.kundali-report-sheet');
            if (rootSheet) {
              rootSheet.style.zoom = '1';
              rootSheet.style.transform = 'none';
              rootSheet.style.fontFamily = "'Outfit', 'Noto Sans Oriya', 'Noto Sans Devanagari', sans-serif";
            }
            clonedDoc.querySelectorAll<HTMLElement>('.kundali-sheet-page').forEach(el => {
              el.style.margin = '0';
              el.style.boxShadow = 'none';
              el.style.borderRadius = '0';
            });
          },
        });
        const imgData = canvas.toDataURL('image/jpeg', jpegQuality);
        canvas.width = 0;
        canvas.height = 0;
        if (i > 0) doc.addPage('a4', pdfOrient);
        doc.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
        await new Promise(r => setTimeout(r, isMobileDevice ? 16 : 6));
      }
      return doc.output('blob');
    } finally {
      for (const item of restoredScales) {
        if (item.hadSpacious) item.pg.classList.add('kundali-page-spacious');
        else item.pg.classList.remove('kundali-page-spacious');
        item.el.style.transform = item.prevTransform;
        item.el.style.transformOrigin = item.prevOrigin;
        item.el.style.width = item.prevWidth;
        item.el.style.marginBottom = item.prevMarginBottom;
      }
      releaseOffscreenSheet?.();
      setPdfProgress(null);
    }
  };

  const commitCreditAfterSuccess = (via: 'pro' | 'pandit_pack' | 'credit' | 'sachet' | 'rewarded' | 'locked') => {
    if (via === 'pandit_pack') {
      entitlementService.consumeKundaliPanditPrint();
    } else if (via === 'credit') {
      entitlementService.consumeReferralPdfCredit(profileKey);
    }
  };

  const runPdfDownloadNow = async (viaOverride?: 'pro' | 'pandit_pack' | 'credit' | 'sachet' | 'rewarded' | 'locked') => {
    if (pdfBusy !== 'none') return;
    setPdfBusy('download');
    setShareNotice('');
    try {
      const freshVia = viaOverride ?? entitlementService.canExportKundaliPdf(mode, profileKey, year).via;
      const blob = await generatePdfBlob();
      if (!blob) return;
      const fileName = pdfFileName();
      const saveResult = await savePdfBlob(blob, fileName);
      commitCreditAfterSuccess(freshVia);
      setShareNotice(
        saveResult === 'native_android'
          ? L(
              `✓ "${fileName}" ଫୋନ୍‌ର Downloads/DivyaJyoti ରେ ସେଭ୍ ହେଲା।`,
              `✓ "${fileName}" फ़ोन के Downloads/DivyaJyoti में सहेजा गया।`,
              `✓ Saved "${fileName}" to Downloads/DivyaJyoti.`
            )
          : L(`✓ "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା।`, `✓ "${fileName}" डाउनलोड हो गया।`, `✓ Downloaded "${fileName}".`)
      );
    } catch {
      setPdfErr(L('PDF ତିଆରିରେ ତ୍ରୁଟି ହେଲା — ଦୟାକରି ପ୍ରିଣ୍ଟ / Save PDF ବ୍ୟବହାର କରନ୍ତୁ।', 'PDF निर्माण में समस्या आई — कृपया प्रिंट / Save PDF चुनें।', 'PDF export encountered an error — try Print / Save PDF.'));
    } finally {
      setPdfBusy('none');
      setPdfProgress(null);
    }
  };

  const runPdfShareVia = async (
    channel: 'share' | 'whatsapp' | 'telegram' | 'gmail',
    viaOverride?: 'pro' | 'pandit_pack' | 'credit' | 'sachet' | 'rewarded' | 'locked'
  ) => {
    if (pdfBusy !== 'none') return;
    setPdfBusy('share');
    setShareNotice('');
    try {
      const freshVia = viaOverride ?? entitlementService.canExportKundaliPdf(mode, profileKey, year).via;
      const blob = await generatePdfBlob();
      if (!blob) return;
      const fileName = pdfFileName();

      const pdfAttachNote = L(
        `📄 ${summary}\n(ସମ୍ପୂର୍ଣ୍ଣ A4 ଜାତକ PDF ଫାଇଲ୍ "${fileName}" ସଂଲଗ୍ନ ଅଛି)`,
        `📄 ${summary}\n(संपूर्ण A4 कुण्डली PDF फ़ाइल "${fileName}" संलग्न है)`,
        `📄 ${summary}\n(Exact A4 PDF file "${fileName}" attached)`
      );

      const isTouchMobile =
        typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const hasNativeBridge =
        typeof window !== 'undefined' &&
        typeof (window as unknown as { AndroidShareBridge?: { sharePdfFile?: unknown } }).AndroidShareBridge?.sharePdfFile === 'function';

      if (hasNativeBridge || channel === 'share' || isTouchMobile) {
        const res = await sharePdfBlob({ blob, fileName, title, caption: pdfAttachNote });
        if (res === 'cancelled') {
          setShareNotice(L('PDF ସେୟାର ବାତିଲ୍ କରାଗଲା — କୌଣସି କ୍ରେଡିଟ୍ କଟିନାହିଁ।', 'PDF शेयर रद्द — कोई क्रेडिट नहीं कटा।', 'Share cancelled — no PDF credit deducted.'));
          return;
        }
        commitCreditAfterSuccess(freshVia);
        if (res === 'native_android' || res === 'web_share') {
          setShareNotice(L('✓ A4 PDF ସେୟାର ସିଟ୍ ଖୋଲାଗଲା!', '✓ A4 PDF शेयर शीट खुल गई!', '✓ A4 PDF ready in share sheet!'));
          return;
        }
      } else {
        await savePdfBlob(blob, fileName);
        commitCreditAfterSuccess(freshVia);
      }

      if (channel === 'whatsapp') {
        openExternal(`https://api.whatsapp.com/send?text=${enc(pdfAttachNote)}`);
        setShareNotice(L(
          `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! WhatsApp ରେ ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`,
          `✓ PDF "${fileName}" डाउनलोड हुआ! WhatsApp में फ़ाइल अटैच कर भेजें।`,
          `✓ PDF "${fileName}" downloaded! Attach it in WhatsApp to send.`
        ));
      } else if (channel === 'telegram') {
        openExternal(`https://t.me/share/url?url=${enc(' ')}&text=${enc(pdfAttachNote)}`);
        setShareNotice(L(
          `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! Telegram ରେ ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`,
          `✓ PDF "${fileName}" डाउनलोड हुआ! Telegram में फ़ाइल अटैच कर भेजें।`,
          `✓ PDF "${fileName}" downloaded! Attach it in Telegram to send.`
        ));
      } else if (channel === 'gmail') {
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${enc(title)}&body=${enc(pdfAttachNote)}`;
        const win = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          window.location.href = `mailto:?subject=${enc(title)}&body=${enc(pdfAttachNote)}`;
        }
        setShareNotice(L(
          `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! Gmail ରେ ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`,
          `✓ PDF "${fileName}" डाउनलोड हुआ! Gmail में फ़ाइल अटैच कर भेजें।`,
          `✓ PDF "${fileName}" downloaded! Attach it in Gmail to send.`
        ));
      } else {
        setShareNotice(L(
          `✓ A4 PDF "${fileName}" ପ୍ରସ୍ତୁତ — ଯେକୌଣସି ଆପ୍‌ରେ ଆଟାଚ୍ କରି ସେୟାର କରନ୍ତୁ।`,
          `✓ A4 PDF "${fileName}" तैयार — किसी भी ऐप में अटैच कर शेयर करें।`,
          `✓ A4 PDF "${fileName}" saved and ready to share on any app.`
        ));
      }
    } catch {
      setPdfErr(L('PDF ସେୟାରରେ ତ୍ରୁଟି ହେଲା।', 'PDF शेयर में त्रुटि हुई।', 'Could not share PDF file.'));
    } finally {
      setPdfBusy('none');
      setPdfProgress(null);
    }
  };

  const guardExportAction = (action: ShareChannel) => {
    const access = entitlementService.canExportKundaliPdf(mode, profileKey, year);
    if (access.allowed) {
      if (action === 'download') void runPdfDownloadNow(access.via);
      else void runPdfShareVia(action, access.via);
      return;
    }
    if (mode === 'short') {
      setPendingShortAction(action);
      return;
    }
    const fullPrice = priceLabel('pdf_full_life');
    const yearPrice = priceLabel('pdf_year_365');
    const proPlan = getPlanBySku('pro_annual');
    const proPrice = proPlan ? formatNumber(formatPlanPrice(proPlan, commerce.currency)) : '';
    entitlementService.openModal({
      tab: 'plans',
      focusSku: mode === 'full' ? 'pdf_full_life' : 'pdf_year_365',
      profileKey: mode === 'year' ? `${profileKey}|${year}` : profileKey,
      reason:
        mode === 'full'
          ? L(
              `ସମ୍ପୂର୍ଣ୍ଣ ୧୮-ଅଧ୍ୟାୟ ଜୀବନ ଗ୍ରନ୍ଥ PDF ପାଇଁ ${fullPrice} ସିଙ୍ଗଲ୍ ଅନଲକ୍ କିମ୍ବା ${proPrice}/ବର୍ଷ PRO ନିଅନ୍ତୁ।`,
              `संपूर्ण १८-अध्याय जीवन ग्रंथ PDF हेतु ${fullPrice} सिंगल अनलॉक या ${proPrice}/वर्ष PRO लें।`,
              `Unlock this Complete 18-Chapter Full Life Grantha PDF for ${fullPrice} one-time or unlimited with PRO (${proPrice}/yr).`
            )
          : L(
              `ସନ୍ ${formatNumber(year)} ର ୩୬୫-ଦିନ PDF ପାଇଁ ${yearPrice} ସିଙ୍ଗଲ୍ ଅନଲକ୍ କିମ୍ବା PRO ନିଅନ୍ତୁ।`,
              `सन् ${formatNumber(year)} की ३६५-दिन PDF हेतु ${yearPrice} सिंगल अनलॉक या PRO लें।`,
              `Unlock the ${year} 365-Day Varshaphala PDF for ${yearPrice} one-time or unlimited with PRO.`
            ),
    });
  };

  const handleNativeOrBrowserPrint = () => {
    if (!isPreviewModal) {
      // Inside inline Print tab, open the clean Print Preview modal first (prevents printing dark app chrome via AndroidPrintBridge)
      onPrint();
      return;
    }
    triggerNativeOrBrowserPrint(pdfFileName().replace(/\.pdf$/i, ''), onPrint);
  };

  const handleBuyShort29 = async () => {
    if (packCheckoutBusy) return;
    setPackCheckoutBusy(true);
    try {
      const res = await entitlementService.purchasePlan('kundali_short_pdf_29', profileKey);
      if (res.success) {
        const act = pendingShortAction || 'download';
        setPendingShortAction(null);
        if (act === 'download') void runPdfDownloadNow();
        else void runPdfShareVia(act);
      }
    } finally {
      setPackCheckoutBusy(false);
    }
  };

  const handleBuyPanditPack99 = async () => {
    if (packCheckoutBusy) return;
    setPackCheckoutBusy(true);
    try {
      const res = await entitlementService.purchasePlan('kundali_pandit_print_5');
      if (res.success) {
        setPanditPanelOpen(true);
        const packPrice = priceLabel('kundali_pandit_print_5');
        setShareNotice(
          L(
            `✓ ${packPrice} ପଣ୍ଡିତ ୫-କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍ ସକ୍ରିୟ ହେଲା! ନିଜ କେନ୍ଦ୍ରର ନାମ ଓ ଫୋନ୍ ଲେଖନ୍ତୁ।`,
            `✓ ${packPrice} पंडित ५-कुण्डली प्रिंट पैक सक्रिय हुआ! अपने केंद्र का नाम व फ़ोन भरें।`,
            `✓ ${packPrice} Pandit 5-Client Print Pack unlocked! Enter your Studio Name & Phone below.`
          )
        );
      }
    } finally {
      setPackCheckoutBusy(false);
    }
  };

  const downloadPdf = () => guardExportAction('download');
  const sharePdf = () => guardExportAction('share');

  const T = {
    short: L('ସଂକ୍ଷିପ୍ତ (୫P)', 'संक्षिप्त (५P)', 'Short (5P)'),
    full: L('ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ', 'संपूर्ण जीवन', 'Full Life'),
    year: L('ବର୍ଷ', 'वर्ष', 'Year'),
    portrait: L('ଭୂଲମ୍ବ (Portrait)', 'ऊर्ध्वाधर (Portrait)', 'Portrait'),
    landscape: L('ଭୂସମାନ୍ତର (Landscape)', 'क्षैतिज (Landscape)', 'Landscape'),
    shortHint: L('୫ଟି ରଙ୍ଗୀନ A4 ପୃଷ୍ଠା: କବର, ପଞ୍ଚାଙ୍ଗ, D1/D9, ଦଶା, ଯୋଗ, ବଳ ଓ ଜୀବନ ସାରାଂଶ', '५ रंगीन A4 पृष्ठ: कवर, पंचांग, D1/D9, दशा, योग, बल व भविष्यवाणी', '5 colorful A4 pages: Cover, Panchanga, D1/D9, Dasha, Yogas, Strength & Predictions'),
    fullHint: L('ସମ୍ପୂର୍ଣ୍ଣ ୧୨୦-ବର୍ଷ ଜୀବନ ଦଶା ରୋଡମ୍ୟାପ୍ + ୧୮ ଅଧ୍ୟାୟ + SVG ଗ୍ରାଫ୍ + ୩୬୫-ଦିନ ଫଳ', 'संपूर्ण १२०-वर्ष जीवन दशा रोडमैप + १८ अध्याय + SVG ग्राफ + ३६५-दिन फल', 'Complete 120-Year Lifetime Roadmap + 18 chapters + SVG graphs + 365-day Varshaphala'),
    yearHint: (y: number) => L(`ସନ୍ ${formatNumber(y)}ର ତାଜିକ ମୁନ୍ଥା, ପ୍ରତିଦିନର ରଙ୍ଗ, ଶୁଭ ସମୟ, କରଣୀୟ/ବର୍ଜନୀୟ ଓ ଉପାୟ`, `सन् ${formatNumber(y)} की ताजिक मुंथा व हर दिन का रंग, शुभ समय, क्या करें/न करें`, `${y} Tajika Muntha & daily dress color, Abhijit, Rahu Kaal, Do/Avoid & remedies`),
    more: L('ଅଧିକ', 'अधिक', 'More'),
    pdfDl: L('A4 PDF ଡାଉନଲୋଡ୍', 'A4 PDF डाउनलोड', 'Download A4 PDF'),
    pdfShare: L('PDF ସେୟାର', 'PDF शेयर', 'Share PDF'),
    pdfBusy: pdfProgress
      ? `${L('ପୃଷ୍ଠା', 'पृष्ठ', 'Page')} ${formatNumber(pdfProgress.current)}/${formatNumber(pdfProgress.total)}`
      : L('PDF ପ୍ରସ୍ତୁତ…', 'PDF तैयार…', 'Building PDF…'),
    print: L('ପ୍ରିଣ୍ଟ / Save PDF', 'प्रिंट / Save PDF', 'Print / Save PDF'),
    fy: L('ବର୍ଷ ବାଛନ୍ତୁ', 'वर्ष चुनें', 'Select year'),
  };

  const modes: { id: PrintMode; icon: React.FC<{ className?: string }>; label: string; hint: string }[] = [
    { id: 'short', icon: FileText, label: T.short, hint: T.shortHint },
    { id: 'full', icon: BookOpen, label: T.full, hint: T.fullHint },
    { id: 'year', icon: CalendarDays, label: T.year, hint: T.yearHint(year) },
  ];

  const pill = (active: boolean) =>
    `flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] text-[11px] sm:text-xs font-black transition-colors cursor-pointer ${
      active
        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
        : 'bg-[#090f20] text-slate-100 hover:bg-slate-800'
    }`;

  const shareBtn =
    'flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-white/5 border border-white/10 hover:border-cosmic-gold/50 hover:bg-white/10 text-slate-200 text-[11px] font-bold transition-all cursor-pointer';

  return (
    <div className="space-y-2.5">
      {/* Row 1: Edition Switcher + A4 Orientation + Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl overflow-hidden border border-cosmic-gold/40">
            {modes.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => onModeChange(m.id)}
                title={m.hint}
                className={`${pill(mode === m.id)} border-r border-cosmic-gold/20 last:border-r-0`}
              >
                <m.icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {mode === 'year' && (
            <select
              value={year}
              onChange={e => onYearChange(Number(e.target.value))}
              aria-label={T.fy}
              className="bg-cosmic-950 border border-cosmic-gold/40 rounded-xl px-2.5 py-1.5 text-xs font-black text-cosmic-gold cursor-pointer focus:outline-none focus:border-cosmic-gold"
            >
              {years.map(y => (
                <option key={y} value={y}>{formatNumber(y)}</option>
              ))}
            </select>
          )}

          {onOrientationChange && (
            <div className="flex rounded-xl overflow-hidden border border-amber-500/35">
              <button
                type="button"
                onClick={() => onOrientationChange('portrait')}
                className={`${pill(orientation === 'portrait')} border-r border-amber-500/20`}
              >
                <RectangleVertical className="w-3.5 h-3.5" />
                <span>{T.portrait}</span>
              </button>
              <button
                type="button"
                onClick={() => onOrientationChange('landscape')}
                className={pill(orientation === 'landscape')}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
                <span>{T.landscape}</span>
              </button>
            </div>
          )}
        </div>

        {/* Authoritative Action Group */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] sm:text-xs font-black hover:bg-amber-500/30 transition-all cursor-pointer ${pdfBusy !== 'none' ? 'opacity-70 pointer-events-none' : ''}`}
            onClick={downloadPdf}
          >
            {exportAccess.allowed ? (
              <Download className={`w-3.5 h-3.5 text-amber-400 ${pdfBusy === 'download' ? 'animate-pulse' : ''}`} />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{pdfBusy === 'download' ? T.pdfBusy : T.pdfDl}</span>
            {!exportAccess.allowed && (
              <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-extrabold">
                {mode === 'short'
                  ? L(`ମାଗଣା Ad / ${priceLabel('kundali_short_pdf_29')}`, `मुफ्त Ad / ${priceLabel('kundali_short_pdf_29')}`, `Free Ad / ${priceLabel('kundali_short_pdf_29')}`)
                  : mode === 'full'
                  ? priceLabel('pdf_full_life')
                  : priceLabel('pdf_year_365')}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-[11px] sm:text-xs font-bold hover:bg-emerald-500/25 transition-all cursor-pointer ${pdfBusy !== 'none' ? 'opacity-70 pointer-events-none' : ''}`}
            onClick={sharePdf}
          >
            <Send className={`w-3.5 h-3.5 text-emerald-400 ${pdfBusy === 'share' ? 'animate-pulse' : ''}`} />
            <span>{pdfBusy === 'share' ? T.pdfBusy : T.pdfShare}</span>
          </button>

          <button
            type="button"
            onClick={handleNativeOrBrowserPrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-yellow-400 text-cosmic-950 font-black text-[11px] sm:text-xs cursor-pointer shadow-lg hover:scale-[1.02] transition-all"
          >
            <Printer className="w-3.5 h-3.5" /><span>{T.print}</span>
          </button>
        </div>
      </div>

      {/* Row 2: 4 Royal PDF Color Themes + Pandit/Shop 5-Print B2B Pack */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        {onPdfThemeChange && (
          <div className="flex flex-wrap items-center gap-1.5" data-testid="kundali-pdf-theme-picker">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300/90 inline-flex items-center gap-1 mr-0.5">
              <Palette className="w-3 h-3" />
              <span>{L('ରଙ୍ଗ ଥିମ୍:', 'रंग थीम:', 'PDF Theme:')}</span>
            </span>
            {PDF_THEME_OPTIONS.map((th) => {
              const active = pdfTheme === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  data-testid={`pdf-theme-${th.id}`}
                  onClick={() => onPdfThemeChange(th.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-sm'
                      : 'bg-cosmic-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full border ${th.dot}`} />
                  <span>{th.label[language]}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'short' && !exportAccess.allowed && (
            <button
              type="button"
              disabled={packCheckoutBusy}
              onClick={() => void handleBuyShort29()}
              data-testid="buy-short-pdf-29-btn"
              className="flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10.5px] font-extrabold cursor-pointer"
            >
              <span>{L(`${priceLabel('kundali_short_pdf_29')} ବିନା Ad ୫P PDF`, `${priceLabel('kundali_short_pdf_29')} बिना Ad ५P PDF`, `${priceLabel('kundali_short_pdf_29')} Ad-Free 5P PDF`)}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="pandit-kundali-pack-btn"
            onClick={() => setPanditPanelOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-200 text-[10.5px] font-extrabold cursor-pointer"
          >
            <Store className="w-3 h-3 text-purple-300" />
            <span>
              {panditQuota.hasUnlimited
                ? L('ଆଚାର୍ଯ୍ୟ ବ୍ରାଣ୍ଡିଂ (ଅସୀମିତ)', 'आचार्य ब्रांडिंग (असीमित)', 'Acharya Branding (Unlimited)')
                : panditQuota.remaining > 0
                ? L(
                    `ପଣ୍ଡିତ ବ୍ରାଣ୍ଡିଂ (${formatNumber(panditQuota.remaining)}/${formatNumber(panditQuota.total)} ବାକି)`,
                    `पंडित ब्रांडिंग (${formatNumber(panditQuota.remaining)}/${formatNumber(panditQuota.total)} शेष)`,
                    `Pandit Pack (${panditQuota.remaining}/${panditQuota.total} left)`
                  )
                : L(`ପଣ୍ଡିତ / ଦୋକାନ ୫-ପ୍ରିଣ୍ଟ ${priceLabel('kundali_pandit_print_5')}`, `पंडित / दुकान ५-प्रिंट ${priceLabel('kundali_pandit_print_5')}`, `Pandit/Shop 5-Prints ${priceLabel('kundali_pandit_print_5')}`)}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Pandit / Cyber-Cafe Co-Branding Studio Panel */}
      {panditPanelOpen && (
        <div
          data-testid="pandit-branding-panel"
          className="rounded-2xl border border-purple-400/40 bg-cosmic-950/95 p-3.5 space-y-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-black text-purple-200">
                {L(
                  'ପଣ୍ଡିତ / ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର / ସାଇବର କାଫେ ଗ୍ରାହକ ପ୍ରିଣ୍ଟ ବ୍ରାଣ୍ଡିଂ',
                  'पंडित / ज्योतिष केंद्र / साइबर कैफ़े ग्राहक प्रिंट ब्रांडिंग',
                  'Pandit / Astro Shop / Cyber-Cafe Client Kundali Branding'
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                {L(
                  'PDF କଭର୍ ଓ ପ୍ରତି ପୃଷ୍ଠାରେ ଆପଣଙ୍କ ନାମ, ଫୋନ୍, ଠିକଣା ଓ WhatsApp QR + ଦିବ୍ୟଜ୍ୟୋତି ପ୍ରମାଣିତ ମୋହର ରହିବ।',
                  'PDF कवर व हर पृष्ठ पर आपका नाम, फ़ोन, पता व WhatsApp QR + दिव्यज्योति प्रमाणित मुहर छपेगी।',
                  'Prints your Studio Name, Phone, Address & WhatsApp QR on Cover & Footer + Certified DivyaJyoti Seal.'
                )}
              </div>
            </div>
            {!panditQuota.hasUnlimited && panditQuota.remaining <= 0 && (
              <button
                type="button"
                disabled={packCheckoutBusy}
                onClick={() => void handleBuyPanditPack99()}
                data-testid="activate-pandit-pack-99-btn"
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-xs cursor-pointer shadow-md"
              >
                {L(`${priceLabel('kundali_pandit_print_5')} ରେ ୫ ଗ୍ରାହକ ପ୍ରିଣ୍ଟ କିଣନ୍ତୁ`, `${priceLabel('kundali_pandit_print_5')} में ५ ग्राहक प्रिंट लें`, `Unlock 5 Client Prints — ${priceLabel('kundali_pandit_print_5')}`)}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={activeBrandingProfile.studioName}
              onChange={(e) => updateBrandingProfile({ studioName: e.target.value })}
              placeholder={L('ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର / ଦୋକାନ ନାମ', 'ज्योतिष केंद्र / दुकान का नाम', 'Astro Center / Shop Name')}
              className="bg-cosmic-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
            />
            <input
              type="text"
              value={activeBrandingProfile.astrologerName}
              onChange={(e) => updateBrandingProfile({ astrologerName: e.target.value })}
              placeholder={L('ପଣ୍ଡିତ / ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ', 'पंडित / आचार्य का नाम', 'Pandit / Astrologer Name')}
              className="bg-cosmic-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
            />
            <input
              type="text"
              value={activeBrandingProfile.phone}
              onChange={(e) => updateBrandingProfile({ phone: e.target.value })}
              placeholder={L('ମୋବାଇଲ୍ / WhatsApp ନମ୍ବର', 'मोबाइल / WhatsApp नंबर', 'Mobile / WhatsApp Number')}
              className="bg-cosmic-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={activeBrandingProfile.address}
              onChange={(e) => updateBrandingProfile({ address: e.target.value })}
              placeholder={L('ଠିକଣା / ସହର', 'पता / शहर', 'Shop Address / City')}
              className="bg-cosmic-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
            />
            <input
              type="text"
              value={activeBrandingProfile.qrLink || ''}
              onChange={(e) => updateBrandingProfile({ qrLink: e.target.value })}
              placeholder={L('UPI ID କିମ୍ବା ୱେବସାଇଟ୍ (ଐଚ୍ଛିକ)', 'UPI ID या वेबसाइट (वैकल्पिक)', 'Optional UPI ID or Website for QR')}
              className="bg-cosmic-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
            />
          </div>
        </div>
      )}

      {/* Row 3: Direct PDF Share Strip (WhatsApp / Telegram / Gmail / Share PDF — Zero Copy/Link URLs) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-0.5">
            {L('PDF ସେୟାର:', 'PDF शेयर:', 'Share PDF:')}
          </span>
          <button
            type="button"
            disabled={pdfBusy !== 'none'}
            className={shareBtn}
            title="WhatsApp PDF"
            onClick={() => guardExportAction('whatsapp')}
          >
            <MessageCircle className="w-3.5 h-3.5 text-green-400" /><span>WhatsApp</span>
          </button>
          <button
            type="button"
            disabled={pdfBusy !== 'none'}
            className={shareBtn}
            title="Telegram PDF"
            onClick={() => guardExportAction('telegram')}
          >
            <Send className="w-3.5 h-3.5 text-sky-400" /><span>Telegram</span>
          </button>
          <button
            type="button"
            disabled={pdfBusy !== 'none'}
            className={shareBtn}
            title="Gmail PDF"
            onClick={() => guardExportAction('gmail')}
          >
            <Mail className="w-3.5 h-3.5 text-red-400" /><span>Gmail</span>
          </button>
          <button
            type="button"
            disabled={pdfBusy !== 'none'}
            className={shareBtn}
            title={T.more}
            onClick={() => guardExportAction('share')}
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">{T.more}</span>
          </button>
          {onOpenViralCard && (
            <button
              type="button"
              onClick={onOpenViralCard}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500/25 text-emerald-200 text-[11px] font-extrabold transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>{L('ଷ୍ଟାଟସ୍ କାର୍ଡ', 'स्टेटस कार्ड', 'Status Card')}</span>
            </button>
          )}
        </div>

        <p className="text-[10.5px] text-slate-400 leading-snug">
          {pdfErr ? (
            <span className="text-rose-300 font-bold">{pdfErr}</span>
          ) : shareNotice ? (
            <span className="text-emerald-300 font-bold">{shareNotice}</span>
          ) : (
            modes.find(m => m.id === mode)?.hint
          )}
        </p>
      </div>

      <RewardedAdModal
        open={pendingShortAction !== null}
        passKey="short_pdf"
        rewardTitle={L('୫-ପୃଷ୍ଠା ସଂକ୍ଷିପ୍ତ କୁଣ୍ଡଳୀ PDF (ମାଗଣା ଡାଉନଲୋଡ୍)', '५-पृष्ठ संक्षिप्त कुण्डली PDF (मुफ्त डाउनलोड)', '5-Page Short Kundali A4 PDF (Free Download)')}
        onClose={() => setPendingShortAction(null)}
        onUnlocked={() => {
          const act = pendingShortAction;
          setPendingShortAction(null);
          if (act === 'download') void runPdfDownloadNow();
          else if (act) void runPdfShareVia(act);
        }}
      />
    </div>
  );
};
