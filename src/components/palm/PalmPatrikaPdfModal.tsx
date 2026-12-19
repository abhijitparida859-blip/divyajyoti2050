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

type CertThemeKey = 'saffron' | 'indigo' | 'emerald' | 'sindoor';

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

  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);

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
    setNotice(null);
    try {
      const { jsPDF } = await import('jspdf');
      const canvas = await capturePage(el, {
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

      if (shareViaWhatsApp) {
        const msg = `${L('📜 ଦିବ୍ୟଜ୍ୟୋତି ସାମୁଦ୍ରିକ ହସ୍ତରେଖା ପତ୍ରିକା:', '📜 दिव्यज्योति सामुद्रिक हस्तरेखा पत्रिका:', '📜 DivyaJyoti Samudrika Patrika:')} *${nativeName || 'Report'}* (${cityLabel})\n${PLAY_STORE_QR_URL}`;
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

  const buySku = mode === 'couple_kundali' ? 'palm_couple_kundali_49' : 'palm_cert_19';

  const themes = (Object.keys(CERT_THEMES) as CertThemeKey[]).map((id) => ({ id, dot: CERT_THEMES[id].dot, label: CERT_THEMES[id].label[language] }));
  return (
    <>
      <BookScreen
        open={open}
        onClose={onClose}
        title={L('ହସ୍ତରେଖା ପତ୍ରିକା', 'हस्तरेखा पत्रिका', 'Palm report')}
        testId="palm-book"
        backKey="djPalmBook"
        pageSelector="[data-book-sheet]"
        notice={notice}
        actions={
          <CertificateActions
            busy={pdfBusy}
            allowed={access.allowed}
            saveTestId="palm-pdf-download-btn"
            onSave={() => handleExportClick(false)}
            onShare={() => handleExportClick(true)}
            onPrint={() => triggerNativeOrBrowserPrint(`DivyaJyoti_Samudrika_${dateLabel}`, () => window.print())}
          />
        }
        panel={
          <CertificatePanel
            themes={themes}
            theme={theme}
            onTheme={(id) => setTheme(id as CertThemeKey)}
            buy={!access.allowed || access.watermark ? { testId: 'palm-pdf-buy-btn', label: mode === 'couple_kundali' ? L('₹୪୯ ଦମ୍ପତି+କୁଣ୍ଡଳୀ PDF', '₹४९ दंपति+कुण्डली PDF', '₹49 Couple+Kundali PDF') : L('₹୧୯ ବିନା ଛାପ', '₹१९ बिना छाप', '₹19 without stamp'), onClick: () => void entitlementService.purchasePlan(buySku, certKey) } : undefined}
            pandit={
              panditQuota.hasUnlimited
                ? undefined
                : {
                    onClick: () => void entitlementService.purchasePlan('kundali_pandit_print_5'),
                    label:
                      panditQuota.remaining > 0
                        ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                        : L('ପଣ୍ଡିତ / ଜ୍ୟୋତିଷ ୫-ପ୍ରିଣ୍ଟ ₹୯୯', 'पंडित / ज्योतिष ५-प्रिंट ₹९९', 'Astro Shop 5-Pack ₹99'),
                  }
            }
          />
        }
        source={
        <div
          ref={pdfRef}
          data-book-sheet=""
          className={`relative w-[672px] bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-6 space-y-4 overflow-hidden`}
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
              <h2 className="text-lg font-black leading-snug text-white break-words">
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

          <div className="grid grid-cols-2 gap-2 text-[11px]">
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
        }
      />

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
    </>
  );
};
