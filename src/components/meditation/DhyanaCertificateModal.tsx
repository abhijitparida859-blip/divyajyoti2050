import React, { useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { savePdfBlob, sharePdfBlob, triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import { capturePage } from '../../core/ui/capturePage';
import { BookScreen } from '../book/BookScreen';
import { CertificateActions, CertificatePanel } from '../book/CertificateControls';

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
  indigo: {
    border: 'border-indigo-900',
    headerBg: 'linear-gradient(135deg, #0f172a, #1e1b4b, #312e81)',
    boxBg: 'bg-indigo-50/75',
    boxBorder: 'border-indigo-300',
    titleInk: 'text-indigo-900',
    dot: 'from-indigo-600 to-blue-900',
    label: { or: 'କସ୍ମିକ୍ ନୀଳ', hi: 'कॉस्मिक नील', en: 'Cosmic Indigo' },
  },
  saffron: {
    border: 'border-amber-700',
    headerBg: 'linear-gradient(135deg, #7c2d12, #c2410c, #b45309)',
    boxBg: 'bg-amber-50/75',
    boxBorder: 'border-amber-400/70',
    titleInk: 'text-amber-900',
    dot: 'from-amber-400 to-orange-600',
    label: { or: 'କାଶୀ କେଶରୀ', hi: 'काशी केसरिया', en: 'Kashi Saffron' },
  },
  emerald: {
    border: 'border-emerald-800',
    headerBg: 'linear-gradient(135deg, #064e3b, #047857, #0f766e)',
    boxBg: 'bg-emerald-50/75',
    boxBorder: 'border-emerald-300',
    titleInk: 'text-emerald-900',
    dot: 'from-emerald-500 to-teal-700',
    label: { or: 'ତପୋବନ ମରକତ', hi: 'तपोवन मरकत', en: 'Tapovan Emerald' },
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
  mode: 'diploma' | 'graha_rx';
  practitionerName: string;
  cityLabel: string;
  dateLabel: string;
  tithiLabel: string;
  nakshatraLabel: string;
  totalMinutes: number;
  sessionsCount: number;
  streakDays: number;
  sankalpaDays: number;
  programName: string;
  grahaTitle?: string;
  grahaFreqLabel?: string;
  grahaMantra?: string;
  grahaAdvice?: string;
}

export const DhyanaCertificateModal: React.FC<Props> = ({
  open,
  onClose,
  mode,
  practitionerName,
  cityLabel,
  dateLabel,
  tithiLabel,
  nakshatraLabel,
  totalMinutes,
  sessionsCount,
  streakDays,
  sankalpaDays,
  programName,
  grahaTitle,
  grahaFreqLabel,
  grahaMantra,
  grahaAdvice,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<CertThemeKey>(mode === 'graha_rx' ? 'saffron' : 'indigo');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [pendingWhatsApp, setPendingWhatsApp] = useState(false);
  const certRef = useRef<HTMLDivElement>(null);

  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);

  const certKey = `dhyana|${mode}|${dateLabel}|${(practitionerName || 'sadhaka').trim().toLowerCase()}`;
  const diplomaAccess = entitlementService.getDhyanaCertificateAccess(certKey);
  const grahaUnlocked = entitlementService.canUseGrahaDhyana();
  const access =
    mode === 'graha_rx'
      ? grahaUnlocked
        ? { allowed: true, watermark: false, via: 'sachet' as const }
        : diplomaAccess
      : diplomaAccess;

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
    setNotice(null);
    try {
      const { jsPDF } = await import('jspdf');
      const canvas = await capturePage(el, {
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
      const fileName = `DivyaJyoti_${mode === 'graha_rx' ? 'Graha_Dhyana_Rx' : 'Dhyana_Diploma'}_${dateLabel}.pdf`;
      const pdfBlob = pdf.output('blob');

      if (shareViaWhatsApp) {
        const msg = `${L('📜 ଦିବ୍ୟଜ୍ୟୋତି ଧ୍ୟାନ ସାଧନା ପ୍ରମାଣପତ୍ର:', '📜 दिव्यज्योति ध्यान साधना प्रमाणपत्र:', '📜 DivyaJyoti Dhyana Certificate:')} *${practitionerName || 'Sadhaka'}* — ${formatNumber(totalMinutes)} min (${cityLabel})\n${PLAY_STORE_QR_URL}`;
        const result = await sharePdfBlob({ blob: pdfBlob, fileName, title: fileName, caption: msg });
        if (result === 'downloaded') window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      } else {
        await savePdfBlob(pdfBlob, fileName);
        setNotice({ good: true, text: L(`"${fileName}" ସେଭ୍ ହେଲା।`, `"${fileName}" सेव हो गई।`, `"${fileName}" saved.`) });
      }
    } catch {
      setNotice({ good: false, text: L('PDF ତିଆରି ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'PDF नहीं बन सकी। फिर कोशिश करें।', "Couldn't make the PDF. Try again.") });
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

  const buySku = mode === 'graha_rx' ? 'graha_dhyana_49' : 'dhyana_cert_19';

  // A certificate only for meditation that was really done (the Graha-Shanti sheet is a plan, not a certificate)
  const nothingYet = mode !== 'graha_rx' && sessionsCount <= 0;
  const themes = (Object.keys(CERT_THEMES) as CertThemeKey[]).map((id) => ({ id, dot: CERT_THEMES[id].dot, label: CERT_THEMES[id].label[language] }));
  return (
    <>
      <BookScreen
        open={open}
        onClose={onClose}
        title={mode === 'graha_rx' ? L('ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୟାନ', 'ग्रह-शांति ध्यान', 'Graha-Shanti Dhyana') : L('ଧ୍ୟାନ ପ୍ରମାଣପତ୍ର', 'ध्यान प्रमाणपत्र', 'Dhyana certificate')}
        testId="dhyana-cert"
        backKey="djDhyanaCert"
        pageSelector="[data-book-sheet]"
        notice={
          nothingYet
            ? { good: false, text: L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଧ୍ୟାନ ସତ୍ର ହୋଇନାହିଁ। ଗୋଟିଏ ସତ୍ର ପୂରା କରନ୍ତୁ, ତାପରେ ପ୍ରମାଣପତ୍ର ସେଭ୍ ହେବ।', 'अभी कोई ध्यान सत्र दर्ज नहीं है। एक सत्र पूरा करें, फिर प्रमाणपत्र सेव होगा।', 'No meditation session yet. Finish one session first, then the certificate can be saved.') }
            : notice
        }
        actions={
          nothingYet ? undefined : <CertificateActions
            busy={pdfBusy}
            allowed={access.allowed}
            saveTestId="dhyana-cert-download-btn"
            onSave={() => handleExportClick(false)}
            onShare={() => handleExportClick(true)}
            onPrint={() => triggerNativeOrBrowserPrint(`DivyaJyoti_Dhyana_${dateLabel}`, () => window.print())}
          />
        }
        panel={
          <CertificatePanel
            themes={themes}
            theme={theme}
            onTheme={(id) => setTheme(id as CertThemeKey)}
            buy={!access.allowed || access.watermark ? { testId: 'dhyana-cert-buy-btn', label: mode === 'graha_rx' ? L('₹୪୯ ଗ୍ରହ-ଶାନ୍ତି PDF', '₹४९ ग्रह-शांति PDF', '₹49 Graha PDF') : L('₹୧୯ ବିନା ଛାପ', '₹१९ बिना छाप', '₹19 without stamp'), onClick: () => void entitlementService.purchasePlan(buySku, certKey) } : undefined}
            pandit={
              panditQuota.hasUnlimited
                ? undefined
                : {
                    onClick: () => void entitlementService.purchasePlan('kundali_pandit_print_5'),
                    label:
                      panditQuota.remaining > 0
                        ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                        : L('ପଣ୍ଡିତ / ଯୋଗ ଷ୍ଟୁଡିଓ ₹୯୯', 'पंडित / योग स्टूडियो ₹९९', 'Yoga Studio 5-Pack ₹99'),
                  }
            }
          />
        }
        source={
        <div
          ref={certRef}
          data-book-sheet=""
          className={`relative w-[480px] bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-6 space-y-4 overflow-hidden`}
        >
          {access.watermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.055] select-none"
            >
              <span className="text-4xl font-black uppercase tracking-widest -rotate-12 text-stone-900">
                DIVYAJYOTI DHYANA STUDIO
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
                  L('ଓଁ ଶାନ୍ତି • ଶାସ୍ତ୍ରୀୟ ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ', 'ॐ शांति • शास्त्रीय ध्यान एवं प्राणायाम', 'OM SHANTI • VEDIC DHYANA & PRANAYAMA')}
              </div>
              <h2 className="text-lg font-black leading-snug text-white break-words">
                {acharyaBrand?.studioName ||
                  (mode === 'graha_rx'
                    ? L('କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୱନି ଚିକିତ୍ସା ପ୍ରେସକ୍ରିପସନ୍', 'कुण्डली ग्रह-शांति ध्वनि चिकित्सा रिपोर्ट', 'Kundali Graha-Shanti Sound Therapy Rx')
                    : L('ଦିବ୍ୟଜ୍ୟୋତି ଧ୍ୟାନ ସାଧନା ଡିପ୍ଲୋମା', 'दिव्यज्योति ध्यान साधना डिप्लोमा', 'DivyaJyoti Verified Dhyana Sadhana Diploma'))}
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
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ସାଧକଙ୍କ ନାମ:', 'साधक का नाम:', 'Practitioner:')}</span>
              <span className="font-black text-stone-900">{practitionerName.trim() || L('ଆଧ୍ୟାତ୍ମିକ ସାଧକ', 'आध्यात्मिक साधक', 'Dhyana Sadhaka')}</span>
            </div>

            {mode === 'graha_rx' ? (
              <>
                <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ମୁଖ୍ୟ ସନ୍ତୁଳନ ଗ୍ରହ:', 'मुख्य संतुलन ग्रह:', 'Recommended Graha Focus:')}</span>
                  <span className={`font-black ${activeTheme.titleInk}`}>{grahaTitle}</span>
                </div>
                <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('କସ୍ମିକ୍ ନାଦ ଆବୃତ୍ତି:', 'कॉस्मिक नाद आवृत्ति:', 'Cosmic Octave Frequency:')}</span>
                  <span className="font-black text-emerald-800">{grahaFreqLabel}</span>
                </div>
                {grahaMantra && (
                  <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                    <span className="font-bold text-stone-600">{L('ଗ୍ରହ-ଶାନ୍ତି ବୀଜ ମନ୍ତ୍ର:', 'ग्रह-शांति बीज मंत्र:', 'Balancing Mantra:')}</span>
                    <span className="font-bold text-stone-900">{grahaMantra}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ମୋଟ ଧ୍ୟାନ ସମୟ:', 'कुल ध्यान समय:', 'Total Dhyana Minutes:')}</span>
                  <span className="font-black text-emerald-800 text-sm">
                    {formatNumber(totalMinutes)} {L('ମିନିଟ୍', 'मिनट', 'Minutes')} ({formatNumber(sessionsCount)} {L('ସେସନ୍', 'सत्र', 'Sessions')})
                  </span>
                </div>
                <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ନିୟମିତ ସାଧନା ଧାରା:', 'नियमित साधना स्ट्रीक:', 'Sankalpa Streak Progress:')}</span>
                  <span className={`font-black ${activeTheme.titleInk}`}>
                    🔥 {formatNumber(streakDays)} / {formatNumber(sankalpaDays)} {L('ଦିନ', 'दिन', 'Days')}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପ୍ରାଣାୟାମ ଅଭ୍ୟାସ:', 'प्राणायाम अभ्यास:', 'Core Breath Practice:')}</span>
              <span className="font-bold text-stone-900">{programName}</span>
            </div>
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ସ୍ଥାନ ଓ ତାରିଖ:', 'स्थान एवं दिनांक:', 'Location & Date:')}</span>
              <span className="font-bold text-stone-900">{cityLabel} • {formatNumber(dateLabel)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-stone-600">{L('ପଞ୍ଚାଙ୍ଗ ଯୋଗ:', 'पंचांग योग:', 'Panchanga Tithi & Star:')}</span>
              <span className="font-bold text-stone-900">{tithiLabel} • {nakshatraLabel}</span>
            </div>
          </div>

          <p className="text-xs text-stone-700 leading-relaxed italic">
            ✦{' '}
            {mode === 'graha_rx' && grahaAdvice
              ? grahaAdvice
              : L(
                  'ପ୍ରାଣାୟାମ, ଶାନ୍ତ ନାଦ ଏବଂ ନିୟମିତ ଧ୍ୟାନ ଅଭ୍ୟାସ ଦ୍ୱାରା ଚିତ୍ତ ସ୍ଥିର, ବୁଦ୍ଧି ପ୍ରସନ୍ନ ଓ ଜୀବନ ଶାନ୍ତିମୟ ହୁଏ।',
                  'प्राणायाम, शांत नाद व नियमित ध्यान अभ्यास से चित्त स्थिर, बुद्धि प्रसन्न व जीवन शांतिमय होता है।',
                  'Through regular breathwork, resonant stillness, and disciplined meditation, awareness grows radiant and calm.'
                )}
          </p>

          <div
            data-disclaimer="jyotish"
            className="border-t border-stone-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[9px] text-stone-600"
          >
            <DivyaJyotiCoBrandStamp language={language} />
            <span>{L('ଶାସ୍ତ୍ରୀୟ ଧ୍ୟାନ ଓ ପଞ୍ଚାଙ୍ଗ ପ୍ରମାଣ', 'शास्त्रीय ध्यान एवं पंचांग प्रमाण', 'DivyaJyoti Certified Record')}</span>
          </div>
        </div>
        }
      />

      <RewardedAdModal
        open={rewardOpen}
        passKey={mode === 'graha_rx' ? 'dhyana_graha_24h' : 'dhyana_cert_ad'}
        rewardTitle={
          mode === 'graha_rx'
            ? L('ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୟାନ PDF ଅନଲକ୍ କରନ୍ତୁ', 'ग्रह-शांति ध्यान PDF अनलॉक करें', 'Unlock Graha-Shanti Sound Rx PDF')
            : L('ଧ୍ୟାନ ସାଧନା ଡିପ୍ଲୋମା PDF ଅନଲକ୍ କରନ୍ତୁ', 'ध्यान साधना डिप्लोमा PDF अनलॉक करें', 'Unlock Dhyana Diploma PDF')
        }
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          void runExport(pendingWhatsApp);
        }}
      />
    </>
  );
};
