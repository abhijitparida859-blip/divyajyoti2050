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
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

type CertThemeKey = 'saffron' | 'sindoor' | 'indigo' | 'emerald';

const PLAY_STORE_QR_URL = APP_PLAY_STORE_URL;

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

  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);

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
      const fileName = `DivyaJyoti_Japa_Siddhi_${mantraId}_${dateLabel}.pdf`;
      const pdfBlob = pdf.output('blob');

      if (shareViaWhatsApp) {
        const msg = `${L('📜 ଶାସ୍ତ୍ରୀୟ ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର:', '📜 शास्त्रीय जप सिद्धि प्रमाणपत्र:', '📜 Shastric Japa Siddhi Certificate:')} *${mantraName}* — ${formatNumber(verifiedChants)} Chants (${cityLabel})\n${PLAY_STORE_QR_URL}`;
        const result = await sharePdfBlob({ blob: pdfBlob, fileName, title: mantraName, caption: msg });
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

  // A certificate only for Japa that was really counted: no saving, sharing or printing before that
  const nothingYet = verifiedChants <= 0;
  const themes = (Object.keys(CERT_THEMES) as CertThemeKey[]).map((id) => ({ id, dot: CERT_THEMES[id].dot, label: CERT_THEMES[id].label[language] }));
  return (
    <>
      <BookScreen
        open={open}
        onClose={onClose}
        title={L('ଜପ ପ୍ରମାଣପତ୍ର', 'जप प्रमाणपत्र', 'Japa certificate')}
        testId="japa-cert"
        backKey="djJapaCert"
        pageSelector="[data-book-sheet]"
        notice={
          nothingYet
            ? { good: false, text: L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଜପ ଗଣା ହୋଇନାହିଁ। ମାଳାରେ ଜପ କରନ୍ତୁ, ତାପରେ ପ୍ରମାଣପତ୍ର ସେଭ୍ ହେବ।', 'अभी कोई जप दर्ज नहीं है। माला पर जप करें, फिर प्रमाणपत्र सेव होगा।', 'No Japa counted yet. Chant on the Mala first, then the certificate can be saved.') }
            : notice
        }
        actions={
          nothingYet ? undefined : <CertificateActions
            busy={pdfBusy}
            allowed={access.allowed}
            saveTestId="japa-cert-download-btn"
            onSave={() => handleExportClick(false)}
            onShare={() => handleExportClick(true)}
            onPrint={() => triggerNativeOrBrowserPrint(`DivyaJyoti_Japa_${dateLabel}`, () => window.print())}
          />
        }
        panel={
          <CertificatePanel
            themes={themes}
            theme={theme}
            onTheme={(id) => setTheme(id as CertThemeKey)}
            buy={!access.allowed || access.watermark ? { testId: 'japa-cert-buy19-btn', label: L('₹୧୯ ବିନା ଛାପ', '₹१९ बिना छाप', '₹19 without stamp'), onClick: () => void entitlementService.purchasePlan('japa_cert_19', certKey) } : undefined}
            pandit={
              panditQuota.hasUnlimited
                ? undefined
                : {
                    onClick: () => void entitlementService.purchasePlan('kundali_pandit_print_5'),
                    label:
                      panditQuota.remaining > 0
                        ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                        : L('ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ ₹୯୯', 'पंडित ५-प्रिंट ₹९९', 'Pandit 5-Pack ₹99'),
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
              <h2 className="text-lg font-black leading-snug text-white break-words">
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
              <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
                <span className="font-bold text-stone-600">{L('ସାଧକଙ୍କ ନାମ:', 'साधक का नाम:', 'Devotee Name:')}</span>
                <span className="font-black text-stone-900">
                  {devoteeName.trim()}{gotra.trim() ? ` (${gotra.trim()})` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପବିତ୍ର ମନ୍ତ୍ର / ସ୍ତୋତ୍ର:', 'पावन मंत्र / स्तोत्र:', 'Sacred Mantra:')}</span>
              <span className={`font-black ${activeTheme.titleInk}`}>{mantraName}</span>
            </div>
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ଅଧିଷ୍ଠାତା ଦେବତା:', 'अधिष्ठाता देवता:', 'Presiding Deity:')}</span>
              <span className="font-bold text-stone-900">{devataName}{rishiName ? ` • ${rishiName}` : ''}</span>
            </div>
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ପ୍ରମାଣିତ ଜପ ସଂଖ୍ୟା:', 'प्रमाणित जप संख्या:', 'Verified Mantra Count:')}</span>
              <span className="font-black text-emerald-800 text-sm">{formatNumber(verifiedChants)} {L('ମନ୍ତ୍ର ଜପ', 'मंत्र जप', 'Chants')}</span>
            </div>
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
              <span className="font-bold text-stone-600">{L('ସ୍ଥାନ ଓ ତାରିଖ:', 'स्थान एवं दिनांक:', 'Location & Date:')}</span>
              <span className="font-bold text-stone-900">{cityLabel} • {formatNumber(dateLabel)}</span>
            </div>
            <div className="flex justify-between gap-3 [&>:last-child]:text-right border-b border-stone-300/70 pb-1.5">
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
        }
      />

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
    </>
  );
};
