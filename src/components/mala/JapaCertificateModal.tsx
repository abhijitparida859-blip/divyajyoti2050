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

type CertThemeKey = 'saffron' | 'sindoor' | 'indigo' | 'emerald';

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
  sindoor: {
    border: 'border-rose-800',
    headerBg: 'linear-gradient(135deg, #7f1d1d, #be123c, #9a3412)',
    boxBg: 'bg-rose-50/75',
    boxBorder: 'border-rose-300',
    titleInk: 'text-rose-900',
    dot: 'from-rose-500 to-red-700',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
  indigo: {
    border: 'border-indigo-900',
    headerBg: 'linear-gradient(135deg, #0f172a, #1e1b4b, #312e81)',
    boxBg: 'bg-indigo-50/75',
    boxBorder: 'border-indigo-300',
    titleInk: 'text-indigo-900',
    dot: 'from-indigo-600 to-blue-900',
    label: { or: 'ରାଜକୀୟ ନୀଳ', hi: 'राजसी नील', en: 'Royal Indigo' },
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
};

interface Props {
  open: boolean;
  onClose: () => void;
  mantraId: string;
  mantraName: string;
  devataName: string;
  rishiName?: string;
  verifiedChants: number;
  streakDays: number;
  devoteeName: string;
  gotra: string;
  cityLabel: string;
  tithiLabel: string;
  nakshatraLabel: string;
  dateLabel: string;
}

export const JapaCertificateModal: React.FC<Props> = ({
  open,
  onClose,
  mantraId,
  mantraName,
  devataName,
  rishiName,
  verifiedChants,
  streakDays,
  devoteeName,
  gotra,
  cityLabel,
  tithiLabel,
  nakshatraLabel,
  dateLabel,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<CertThemeKey>('saffron');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [pendingWhatsApp, setPendingWhatsApp] = useState(false);
  const certRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const certKey = `japa|${mantraId}|${dateLabel}|${(devoteeName || 'sadhaka').trim().toLowerCase()}`;
  const access = entitlementService.getJapaCertificateAccess(certKey);
  const activeTheme = CERT_THEMES[theme];
  const acharyaBrand = entitlementService.getActiveAcharyaBranding();
  const panditQuota = entitlementService.getKundaliPanditQuota();
  const qrValue = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone) || PLAY_STORE_QR_URL
    : PLAY_STORE_QR_URL;

  const runExport = async (shareViaWhatsApp: boolean) => {
    const el = certRef.current;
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
        scale: 2.2,
        backgroundColor: '#fffdf7',
        useCORS: true,
        logging: false,
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL('image/png', 0.98);
      const ratio = Math.min((pdfW - 14) / canvas.width, (pdfH - 14) / canvas.height);
      const drawW = canvas.width * ratio;
      const drawH = canvas.height * ratio;
      pdf.addImage(imgData, 'PNG', (pdfW - drawW) / 2, (pdfH - drawH) / 2, drawW, drawH, undefined, 'FAST');
      const fileName = `DivyaJyoti_Japa_Siddhi_${mantraId}_${dateLabel}.pdf`;
      const pdfBlob = pdf.output('blob');

      if (shareViaWhatsApp && navigator.share && typeof File === 'function') {
        const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title: mantraName, files: [file] });
          return;
        }
      }
      pdf.save(fileName);
      if (shareViaWhatsApp) {
        const msg = `${L('📜 ଶାସ୍ତ୍ରୀୟ ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର:', '📜 शास्त्रीय जप सिद्धि प्रमाणपत्र:', '📜 Shastric Japa Siddhi Certificate:')} *${mantraName}* — ${formatNumber(verifiedChants)} Chants (${cityLabel})\n${PLAY_STORE_QR_URL}`;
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

  return createPortal(
    <>
      <div
        style={{ zIndex: 10015 }}
        onClick={e => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[10015] bg-black/85 backdrop-blur-md flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 overflow-y-auto"
      >
        <div className="w-full max-w-2xl bg-slate-900 border border-amber-400/40 rounded-2xl p-3 mb-3 space-y-2.5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-300">
              📜 {L('ସଂସ୍କୃତ ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର ଷ୍ଟୁଡିଓ', 'संस्कृत जप सिद्धि प्रमाणपत्र स्टूडियो', 'Sanskrit Japa Siddhi Certificate Studio')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="japa-cert-download-btn"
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
                  data-testid="japa-cert-buy19-btn"
                  onClick={() => void entitlementService.purchasePlan('japa_cert_19', certKey)}
                  className="px-3 py-1.5 rounded-xl bg-pink-500/20 border border-pink-400/45 text-pink-100 font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>{L('₹୧୯ ବିନା ୱାଟରମାର୍କ', '₹१९ क्लीन PDF', '₹19 Clean PDF')}</span>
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
                    : L('ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ ₹୯୯', 'पंडित ५-प्रिंट ₹९९', 'Pandit 5-Pack ₹99')}
                </span>
              </button>
            )}
          </div>
        </div>

        <div
          ref={certRef}
          className={`relative w-full max-w-2xl bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-6 shadow-2xl space-y-4 overflow-hidden`}
        >
          {access.watermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.055] select-none"
            >
              <span className="text-4xl font-black uppercase tracking-widest -rotate-12 text-stone-900">
                DIVYAJYOTI SADHANA MANDAPA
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
                {acharyaBrand?.tagline || L('॥ ଓଁ ତତ୍ ସତ୍ • ଶୁଭ ମନ୍ତ୍ର ସାଧନା ସିଦ୍ଧି ॥', '॥ ॐ तत् सत् • शुभ मंत्र साधना सिद्धि ॥', '|| OM TAT SAT • SACRED JAPA SIDDHI ||')}
              </div>
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {acharyaBrand?.studioName || L('ଦିବ୍ୟଜ୍ୟୋତି ଶାସ୍ତ୍ରୀୟ ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର', 'दिव्यज्योति शास्त्रीय जप सिद्धि प्रमाणपत्र', 'DivyaJyoti Shastric Japa Siddhi Certificate')}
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

          <div className={`rounded-xl ${activeTheme.boxBg} border ${activeTheme.boxBorder} p-4 space-y-2 text-xs relative`}>
            {devoteeName.trim() && (
              <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                <span className="font-bold text-stone-600">{L('ସାଧକଙ୍କ ନାମ:', 'साधक का नाम:', 'Devotee Name:')}</span>
                <span className="font-black text-stone-900">
                  {devoteeName.trim()}{gotra.trim() ? ` (${gotra.trim()})` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପବିତ୍ର ମନ୍ତ୍ର / ସ୍ତୋତ୍ର:', 'पावन मंत्र / स्तोत्र:', 'Sacred Mantra:')}</span>
              <span className={`font-black ${activeTheme.titleInk}`}>{mantraName}</span>
            </div>
            <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ଅଧିଷ୍ଠାତା ଦେବତା:', 'अधिष्ठाता देवता:', 'Presiding Deity:')}</span>
              <span className="font-bold text-stone-900">{devataName}{rishiName ? ` • ${rishiName}` : ''}</span>
            </div>
            <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପ୍ରମାଣିତ ଜପ ସଂଖ୍ୟା:', 'प्रमाणित जप संख्या:', 'Verified Mantra Count:')}</span>
              <span className="font-black text-emerald-800 text-sm">{formatNumber(verifiedChants)} {L('ମନ୍ତ୍ର ଜପ', 'मंत्र जप', 'Chants')}</span>
            </div>
            <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ସ୍ଥାନ ଓ ତାରିଖ:', 'स्थान एवं दिनांक:', 'Location & Date:')}</span>
              <span className="font-bold text-stone-900">{cityLabel} • {formatNumber(dateLabel)}</span>
            </div>
            <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପଞ୍ଚାଙ୍ଗ ଯୋଗ:', 'पंचांग योग:', 'Panchanga Tithi & Star:')}</span>
              <span className="font-bold text-stone-900">{tithiLabel} • {nakshatraLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-stone-600">{L('ନିୟମିତ ସାଧନା ଧାରା:', 'नियमित साधना स्ट्रीक:', 'Daily Sadhana Streak:')}</span>
              <span className={`font-black ${activeTheme.titleInk}`}>
                🔥 {formatNumber(streakDays)} {L('ଦିନ ନିରନ୍ତର', 'दिन निरंतर', 'Consecutive Days')}
              </span>
            </div>
          </div>

          <p className="text-xs text-stone-700 leading-relaxed italic">
            ✦ {L('“ଶ୍ରଦ୍ଧୟା ସତ୍ୟମାପ୍ୟତେ” — ଶାସ୍ତ୍ରୀୟ ବିଧି ଓ ଭକ୍ତି ସହିତ ସମ୍ପନ୍ନ ଏହି ମନ୍ତ୍ର ଅନୁଷ୍ଠାନ ସାଧକ ଓ ପରିବାର ପାଇଁ ଶାନ୍ତି, ଆରୋଗ୍ୟ ଓ ସୌଭାଗ୍ୟ ପ୍ରଦାୟକ ହେଉ।', '“श्रद्धया सत्यमाप्यते” — श्रद्धा एवं नियमपूर्वक पूर्ण यह मंत्र साधना साधक व परिवार के लिए शांति, आरोग्य व शुभ फल प्रदान करे।', 'May this disciplined mantra sadhana completed with devotion confer serenity, clarity, and grace upon the devotee and family.')}
          </p>

          <div
            data-disclaimer="jyotish"
            className="border-t border-stone-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[9px] text-stone-600"
          >
            <DivyaJyotiCoBrandStamp language={language} />
            <span>{L('ଶାସ୍ତ୍ରୀୟ ପଞ୍ଚାଙ୍ଗ ଓ ଜପ ଗଣନା', 'शास्त्रीय पंचांग एवं जप गणना', 'DivyaJyoti Certified Record')}</span>
          </div>
        </div>
      </div>

      <RewardedAdModal
        open={rewardOpen}
        passKey="mala_cert_ad"
        rewardTitle={L('ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର PDF ଅନଲକ୍ କରନ୍ତୁ', 'जप सिद्धि प्रमाणपत्र PDF अनलॉक करें', 'Unlock Japa Siddhi Certificate PDF')}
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
