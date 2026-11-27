import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { Building2, Crown, Download, Loader2, MessageCircle, Printer, X } from 'lucide-react';

type CertThemeKey = 'saffron' | 'indigo' | 'emerald' | 'sindoor';

const PLAY_STORE_QR_URL = 'https://play.google.com/store/apps/details?id=in.kaliapanjika.pro';

const CERT_THEMES: Record<
  CertThemeKey,
  {
    border: string;
    headerBg: string;
    boxBg: string;
    boxBorder: string;
    titleInk: string;
    dot: string;
    label: { or: string; hi: string; en: string };
  }
> = {
  saffron: {
    border: 'border-amber-700',
    headerBg: 'linear-gradient(135deg, #7c2d12, #c2410c, #b45309)',
    boxBg: 'bg-amber-50/75',
    boxBorder: 'border-amber-400/70',
    titleInk: 'text-amber-900',
    dot: 'from-amber-400 to-orange-600',
    label: { or: 'କାଶୀ କେଶରୀ', hi: 'काशी केसरिया', en: 'Kashi Saffron' },
  },
  indigo: {
    border: 'border-indigo-900',
    headerBg: 'linear-gradient(135deg, #0f172a, #1e1b4b, #312e81)',
    boxBg: 'bg-indigo-50/75',
    boxBorder: 'border-indigo-300',
    titleInk: 'text-indigo-900',
    dot: 'from-indigo-600 to-blue-900',
    label: { or: 'କସ୍ମିକ୍ ନୀଳ', hi: 'कॉस्मिक नील', en: 'Royal Indigo' },
  },
  emerald: {
    border: 'border-emerald-800',
    headerBg: 'linear-gradient(135deg, #064e3b, #047857, #0f766e)',
    boxBg: 'bg-emerald-50/75',
    boxBorder: 'border-emerald-300',
    titleInk: 'text-emerald-900',
    dot: 'from-emerald-500 to-teal-700',
    label: { or: 'ଶୁଭ ମରକତ', hi: 'शुभ मरकत', en: 'Emerald Shubha' },
  },
  sindoor: {
    border: 'border-rose-800',
    headerBg: 'linear-gradient(135deg, #7f1d1d, #be123c, #9a3412)',
    boxBg: 'bg-rose-50/75',
    boxBorder: 'border-rose-300',
    titleInk: 'text-rose-900',
    dot: 'from-rose-500 to-red-700',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
};

interface Props {
  open: boolean;
  onClose: () => void;
  mode: 'single' | 'couple_kundali';
  nativeName: string;
  handContextLabel: string;
  cityLabel: string;
  dateLabel: string;
  elementLabel: string;
  overallSummary: string;
  lines: { key: string; title: string; phala: string; upay?: string }[];
  mountsSummary: string;
  yogas: { badge: string; title: string; meaning: string }[];
  palmPhotoUrl?: string;
  coupleHeadline?: string;
  kundaliSummary?: string;
}

export const PalmPatrikaPdfModal: React.FC<Props> = ({
  open,
  onClose,
  mode,
  nativeName,
  handContextLabel,
  cityLabel,
  dateLabel,
  elementLabel,
  overallSummary,
  lines,
  mountsSummary,
  yogas,
  palmPhotoUrl,
  coupleHeadline,
  kundaliSummary,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<CertThemeKey>('saffron');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [pendingWhatsApp, setPendingWhatsApp] = useState(false);
  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const certKey = `palm|${mode}|${dateLabel}|${(nativeName || 'jataka').trim().toLowerCase()}`;
  const baseAccess = entitlementService.getPalmPatrikaAccess(certKey);
  const coupleUnlocked = entitlementService.canUsePalmCoupleOrKundaliSync();
  const access =
    mode === 'couple_kundali' && coupleUnlocked
      ? { allowed: true, watermark: false, via: 'sachet' as const }
      : baseAccess;

  const activeTheme = CERT_THEMES[theme];
  const acharyaBrand = entitlementService.getActiveAcharyaBranding();
  const panditQuota = entitlementService.getKundaliPanditQuota();
  const qrValue = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone) || PLAY_STORE_QR_URL
    : PLAY_STORE_QR_URL;

  const runExport = async (shareViaWhatsApp: boolean) => {
    const el = pdfRef.current;
    if (!el) return;
    if (access.via === 'pandit_pack') {
      entitlementService.consumeKundaliPanditPrint();
    }
    setPdfBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(el, {
        scale: 2.1,
        backgroundColor: '#fffdf7',
        useCORS: true,
        logging: false,
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL('image/png', 0.98);
      const ratio = Math.min((pdfW - 12) / canvas.width, (pdfH - 12) / canvas.height);
      const drawW = canvas.width * ratio;
      const drawH = canvas.height * ratio;
      pdf.addImage(imgData, 'PNG', (pdfW - drawW) / 2, (pdfH - drawH) / 2, drawW, drawH, undefined, 'FAST');
      const fileName = `DivyaJyoti_Samudrika_Patrika_${dateLabel}.pdf`;
      const pdfBlob = pdf.output('blob');

      if (shareViaWhatsApp && navigator.share && typeof File === 'function') {
        const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title: fileName, files: [file] });
          return;
        }
      }
      pdf.save(fileName);
      if (shareViaWhatsApp) {
        const msg = `${L('📜 ଦିବ୍ୟଜ୍ୟୋତି ସାମୁଦ୍ରିକ ହସ୍ତରେଖା ପତ୍ରିକା:', '📜 दिव्यज्योति सामुद्रिक हस्तरेखा पत्रिका:', '📜 DivyaJyoti Samudrika Patrika:')} *${nativeName || 'Report'}* (${cityLabel})\n${PLAY_STORE_QR_URL}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      }
    } catch {
      window.print();
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportClick = (shareViaWhatsApp: boolean) => {
    if (!access.allowed) {
      setPendingWhatsApp(shareViaWhatsApp);
      setRewardOpen(true);
      return;
    }
    void runExport(shareViaWhatsApp);
  };

  const buySku = mode === 'couple_kundali' ? 'palm_couple_kundali_49' : 'palm_cert_19';

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        style={{ zIndex: 10030 }}
        onClick={e => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[10030] bg-black/85 backdrop-blur-md flex flex-col items-center justify-start p-3 sm:p-6 overflow-y-auto"
      >
        <div className="w-full max-w-2xl bg-slate-900 border border-amber-400/40 rounded-2xl p-3 mb-3 space-y-2.5 print:hidden shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-300">
              ✋ {L('ରାଜକୀୟ ସାମୁଦ୍ରିକ ପତ୍ରିକା PDF ଷ୍ଟୁଡିଓ', 'शाही सामुद्रिक पत्रिका PDF स्टूडियो', 'Royal Samudrika Patrika PDF Studio')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="palm-pdf-download-btn"
                disabled={pdfBusy}
                onClick={() => handleExportClick(false)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {pdfBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>
                  {access.allowed
                    ? L('PDF ଡାଉନଲୋଡ୍', 'PDF डाउनलोड', 'Download PDF')
                    : L('ମାଗଣା PDF (୧ ବିଜ୍ଞାପନ)', 'मुफ्त PDF (१ विज्ञापन)', 'Free PDF (1 Ad)')}
                </span>
              </button>

              {(!access.allowed || access.watermark) && (
                <button
                  type="button"
                  data-testid="palm-pdf-buy-btn"
                  onClick={() => void entitlementService.purchasePlan(buySku, certKey)}
                  className="px-3 py-1.5 rounded-xl bg-pink-500/20 border border-pink-400/45 text-pink-100 font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {mode === 'couple_kundali'
                      ? L('₹୪୯ ଦମ୍ପତି+କୁଣ୍ଡଳୀ PDF', '₹४९ दंपति+कुण्डली PDF', '₹49 Couple+Kundali PDF')
                      : L('₹୧୯ ବିନା ୱାଟରମାର୍କ', '₹१९ क्लीन PDF', '₹19 Clean PDF')}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={pdfBusy}
                onClick={() => handleExportClick(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-200 font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-white/10 text-slate-200 hover:bg-rose-500/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(CERT_THEMES) as CertThemeKey[]).map(tk => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setTheme(tk)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold cursor-pointer ${
                    theme === tk
                      ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CERT_THEMES[tk].dot}`} />
                  <span>{CERT_THEMES[tk].label[language]}</span>
                </button>
              ))}
            </div>

            {!panditQuota.hasUnlimited && (
              <button
                type="button"
                onClick={() => void entitlementService.purchasePlan('kundali_pandit_print_5')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold cursor-pointer"
              >
                <Building2 className="w-3 h-3" />
                <span>
                  {panditQuota.remaining > 0
                    ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                    : L('ପଣ୍ଡିତ / ଜ୍ୟୋତିଷ ୫-ପ୍ରିଣ୍ଟ ₹୯୯', 'पंडित / ज्योतिष ५-प्रिंट ₹९९', 'Astro Shop 5-Pack ₹99')}
                </span>
              </button>
            )}
          </div>
        </div>

        <div
          ref={pdfRef}
          className={`relative w-full max-w-2xl bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-6 shadow-2xl space-y-4 overflow-hidden shrink-0`}
        >
          {access.watermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.055] select-none"
            >
              <span className="text-4xl font-black uppercase tracking-widest -rotate-12 text-stone-900">
                DIVYAJYOTI SAMUDRIKA STUDIO
              </span>
            </div>
          )}

          <div
            className="flex items-center justify-between gap-3 rounded-xl p-3.5 text-white shadow"
            style={{ background: activeTheme.headerBg }}
          >
            <img
              src={acharyaBrand?.logoDataUrl || brandLogoUrl}
              alt="Logo"
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-300 bg-[#050738] shrink-0"
            />
            <div className="text-center flex-1 min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-200">
                {acharyaBrand?.tagline ||
                  L('ଗରୁଡ଼ ପୁରାଣ (ଅଧ୍ୟାୟ ୬୩-୬୫) • ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର', 'गरुड़ पुराण (अध्याय ६३-६५) • सामुद्रिक शास्त्र', 'GARUDA PURANA • SAMUDRIKA SHASTRA')}
              </div>
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {acharyaBrand?.studioName ||
                  L('ଦିବ୍ୟଜ୍ୟୋତି ହସ୍ତରେଖା ସାମୁଦ୍ରିକ ପତ୍ରିକା', 'दिव्यज्योति हस्तरेखा सामुद्रिक पत्रिका', 'DivyaJyoti Samudrika Hasta-Rekha Patrika')}
              </h2>
              {acharyaBrand && (
                <div className="text-[10px] font-bold text-amber-100 truncate">
                  {[acharyaBrand.astrologerName, acharyaBrand.address, acharyaBrand.phone].filter(Boolean).join(' • ')}
                </div>
              )}
            </div>
            <div className="bg-white rounded-lg p-1 shrink-0">
              <OfflineQrBadge
                value={qrValue}
                size={46}
                caption={acharyaBrand ? L('ସମ୍ପର୍କ', 'संपर्क', 'CONTACT') : L('ଆପ୍ ପାଆନ୍ତୁ', 'ऐप पाएं', 'GET APP')}
              />
            </div>
          </div>

          <div className={`rounded-xl ${activeTheme.boxBg} border ${activeTheme.boxBorder} p-3.5 text-xs space-y-2 relative`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-[200px]">
                <div><strong className="text-stone-600">{L('ଜାତକ ନାମ:', 'जातक नाम:', 'Seeker Name:')}</strong> <span className="font-black text-stone-900">{nativeName.trim() || L('ସାଧକ', 'साधक', 'Guest')}</span></div>
                <div><strong className="text-stone-600">{L('ହସ୍ତ ବିଭାଗ:', 'हस्त विभाग:', 'Hand & Tradition:')}</strong> <span className="font-bold">{handContextLabel}</span></div>
                <div><strong className="text-stone-600">{L('ହସ୍ତ ତତ୍ତ୍ୱ:', 'हस्त तत्त्व:', 'Elemental Type:')}</strong> <span className={`font-black ${activeTheme.titleInk}`}>{elementLabel}</span></div>
                <div><strong className="text-stone-600">{L('ସ୍ଥାନ ଓ ତାରିଖ:', 'स्थान एवं दिनांक:', 'City & Date:')}</strong> <span className="font-bold">{cityLabel} • {formatNumber(dateLabel)}</span></div>
              </div>
              {palmPhotoUrl && (
                <img
                  src={palmPhotoUrl}
                  alt="Scanned Palm"
                  className="w-20 h-24 object-cover rounded-lg border-2 border-amber-500/60 shadow shrink-0"
                />
              )}
            </div>
          </div>

          <div className="rounded-xl bg-stone-100/90 border border-stone-300 p-3 text-xs space-y-1">
            <div className={`font-black ${activeTheme.titleInk}`}>{L('ସମଗ୍ର ସାମୁଦ୍ରିକ ନିର୍ଣ୍ଣୟ:', 'समग्र सामुद्रिक निर्णय:', 'Holistic Verdict:')}</div>
            <p className="text-stone-800 leading-relaxed">{overallSummary}</p>
          </div>

          {yogas.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs space-y-1.5">
              <div className="font-black text-amber-900">{L('ସକ୍ରିୟ ସାମୁଦ୍ରିକ ରାଜଯୋଗ:', 'सक्रिय सामुद्रिक राजयोग:', 'Active Samudrika Yogas:')}</div>
              {yogas.map((yg, i) => (
                <div key={i} className="text-stone-800">
                  <strong>{yg.badge} — {yg.title}:</strong> {yg.meaning}
                </div>
              ))}
            </div>
          )}

          {(coupleHeadline || kundaliSummary) && (
            <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-xs space-y-1">
              <div className="font-black text-indigo-900">{L('ଦମ୍ପତି ମିଳନ ଓ କୁଣ୍ଡଳୀ ସମନ୍ୱୟ:', 'दंपति मिलन व कुण्डली समन्वय:', 'Couple & Kundali Shadbala Sync:')}</div>
              {coupleHeadline && <p className="text-indigo-950 font-semibold">{coupleHeadline}</p>}
              {kundaliSummary && <p className="text-stone-800">{kundaliSummary}</p>}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            {lines.slice(0, 7).map(ln => (
              <div key={ln.key} className="rounded-lg border border-stone-200 bg-white p-2.5 space-y-0.5">
                <div className={`font-black ${activeTheme.titleInk}`}>{ln.title}</div>
                <div className="text-stone-700 leading-snug">{ln.phala}</div>
                {ln.upay && <div className="text-emerald-800 font-semibold">{ln.upay}</div>}
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-[11px] text-stone-700">
            <strong>{L('୯ ଗ୍ରହ ପର୍ବତ ସାରାଂଶ:', '९ ग्रह पर्वत सारांश:', '9 Planetary Mounts Summary:')}</strong> {mountsSummary}
          </div>

          <div
            data-disclaimer="jyotish"
            className="border-t border-stone-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[9px] text-stone-600"
          >
            <DivyaJyotiCoBrandStamp language={language} />
            <span>{L('ଶାସ୍ତ୍ରୀୟ ସାମୁଦ୍ରିକ ଓ ପଞ୍ଚାଙ୍ଗ ଗଣନା', 'शास्त्रीय सामुद्रिक एवं पंचांग गणना', 'DivyaJyoti Certified Record')}</span>
          </div>
        </div>
      </div>

      <RewardedAdModal
        open={rewardOpen}
        passKey={mode === 'couple_kundali' ? 'palm_couple_ad' : 'palm_patrika_pdf_ad'}
        rewardTitle={
          mode === 'couple_kundali'
            ? L('ଦମ୍ପତି ମିଳନ ଓ କୁଣ୍ଡଳୀ PDF ଅନଲକ୍ କରନ୍ତୁ', 'दंपति मिलन व कुण्डली PDF अनलॉक करें', 'Unlock Couple & Kundali Palm PDF')
            : L('ସାମୁଦ୍ରିକ ହସ୍ତରେଖା ପତ୍ରିକା PDF ଅନଲକ୍ କରନ୍ତୁ', 'सामुद्रिक हस्तरेखा पत्रिका PDF अनलॉक करें', 'Unlock Samudrika Patrika PDF (Free)')
        }
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          void runExport(pendingWhatsApp);
        }}
      />
    </>,
    document.body
  );
};
