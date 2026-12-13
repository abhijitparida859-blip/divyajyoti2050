// Finds days for one kind of work that suit the user's own Rashi and Nakshatra, with a one-page
// sheet to print or send. Used on the Calendar page and in the Planner.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { useCommerce } from '../../core/commerce/useCommerce';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { entitlementService } from '../../core/commerce/entitlementService';
import { NAKSHATRA_NAMES_TRILINGUAL, SIGN_NAMES_TRILINGUAL } from '../../core/jataka/jataka_localization';
import {
  MuhurtaEventType,
  MuhurtaRecommendation,
  findPersonalMuhurtas,
} from '../../core/muhurta/muhurta_finder_engine';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { hasSavedUserRashi, loadSavedUserRashiIndex } from '../../core/panjika/dailyRashiEngine';
import { timeRange } from '../../core/ui/timeRange';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import { Baby, Briefcase, Building2, Car, Coins, Crown, Download, Gem, Heart, Home, Landmark, Loader2, Lock, MessageCircle, Plane, Play, Printer, X } from 'lucide-react';

interface Props {
  lat: number;
  lon: number;
  cityLabel?: string;
  defaultYear?: number;
  defaultMonth?: number; // 0..11
}

type CertThemeKey = 'saffron' | 'sindoor' | 'indigo' | 'emerald';

const PLAY_STORE_QR_URL = 'https://play.google.com/store/apps/details?id=in.kaliapanjika.pro';

const EVENT_CARDS: {
  id: MuhurtaEventType;
  icon: React.FC<{ className?: string }>;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'vivaha', icon: Heart, label: { or: 'ବିବାହ', hi: 'विवाह', en: 'Marriage' } },
  { id: 'griha_pravesh', icon: Home, label: { or: 'ଗୃହପ୍ରବେଶ', hi: 'गृह प्रवेश', en: 'Housewarming' } },
  { id: 'vehicle', icon: Car, label: { or: 'ଗାଡ଼ି କିଣା', hi: 'वाहन खरीद', en: 'Vehicle' } },
  { id: 'gold', icon: Gem, label: { or: 'ସୁନା କିଣା', hi: 'सोना खरीद', en: 'Gold' } },
  { id: 'property', icon: Landmark, label: { or: 'ଜମି ଓ ଭୂମି ପୂଜା', hi: 'ज़मीन व भूमि पूजन', en: 'Land & Bhoomi Puja' } },
  { id: 'business', icon: Briefcase, label: { or: 'ବ୍ୟବସାୟ ଆରମ୍ଭ', hi: 'व्यापार आरंभ', en: 'Business' } },
  { id: 'naming', icon: Baby, label: { or: 'ନାମକରଣ ଓ ବିଦ୍ୟାରମ୍ଭ', hi: 'नामकरण व विद्यारंभ', en: 'Naming & first lessons' } },
  { id: 'travel', icon: Plane, label: { or: 'ଯାତ୍ରା', hi: 'यात्रा', en: 'Travel' } },
  { id: 'finance', icon: Coins, label: { or: 'ଟଙ୍କା ଜମା', hi: 'धन जमा', en: 'Savings' } },
];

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
    headerBg: 'linear-gradient(135deg, #7c2d12 0%, #b45309 55%, #d97706 100%)',
    boxBg: 'bg-amber-50/90',
    boxBorder: 'border-amber-300',
    titleInk: 'text-amber-950',
    dot: 'from-amber-700 to-yellow-400',
    label: { or: 'କାଶୀ କେଶରୀ', hi: 'काशी केसरिया', en: 'Kashi Saffron' },
  },
  sindoor: {
    border: 'border-rose-800',
    headerBg: 'linear-gradient(135deg, #690b22 0%, #9f1239 55%, #be123c 100%)',
    boxBg: 'bg-rose-50/85',
    boxBorder: 'border-rose-300',
    titleInk: 'text-rose-950',
    dot: 'from-rose-800 to-amber-400',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
  indigo: {
    border: 'border-indigo-900',
    headerBg: 'linear-gradient(135deg, #1e1b4b 0%, #1d4ed8 60%, #1e3a8a 100%)',
    boxBg: 'bg-indigo-50/85',
    boxBorder: 'border-indigo-300',
    titleInk: 'text-indigo-950',
    dot: 'from-indigo-900 to-sky-400',
    label: { or: 'ରାଜକୀୟ ନୀଳମ', hi: 'राजसी नीलम', en: 'Royal Indigo' },
  },
  emerald: {
    border: 'border-emerald-800',
    headerBg: 'linear-gradient(135deg, #064e3b 0%, #047857 55%, #0f766e 100%)',
    boxBg: 'bg-emerald-50/85',
    boxBorder: 'border-emerald-300',
    titleInk: 'text-emerald-950',
    dot: 'from-emerald-800 to-amber-300',
    label: { or: 'ମରକତ ଶୁଭ', hi: 'मरकत शुभ', en: 'Emerald Shubha' },
  },
};

const MONTHS_TRILINGUAL = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
};

export const MuhurtaFinderPanel: React.FC<Props> = ({
  lat,
  lon,
  cityLabel,
  defaultYear,
  defaultMonth,
}) => {
  const { language, formatNumber, formatTime } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const fmtSkuPrice = (sku: 'muhurta_pack' | 'muhurta_cert_19' | 'kundali_pandit_print_5') => {
    const plan = getPlanBySku(sku);
    return plan ? formatNumber(formatPlanPrice(plan, commerce.currency)) : '';
  };

  const formatIsoDateLocalized = (isoStr: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoStr);
    if (!m) return formatNumber(isoStr);
    const yr = Number(m[1]);
    const moIdx = Number(m[2]) - 1;
    const dy = Number(m[3]);
    const moName = MONTHS_TRILINGUAL[language][moIdx] || m[2];
    return `${formatNumber(dy)} ${moName} ${formatNumber(yr)}`;
  };

  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  useVisibilitySafeInterval(() => setNowTick(new Date()), 60000);
  const istNowParts = useMemo(() => getIstCivilDateParts(nowTick), [nowTick]);
  const [eventType, setEventType] = useState<MuhurtaEventType>('vivaha');
  const [natalNakIdx, setNatalNakIdx] = useState<number>(-1);
  const [natalRashiIdx, setNatalRashiIdx] = useState<number>(() => (hasSavedUserRashi() ? loadSavedUserRashiIndex() : -1));
  const [scanYear, setScanYear] = useState<number>(defaultYear ?? istNowParts.year);
  const [scanMonth, setScanMonth] = useState<number>(defaultMonth ?? istNowParts.month);
  useEffect(() => {
    if (typeof defaultYear === 'number') setScanYear(defaultYear);
  }, [defaultYear]);
  useEffect(() => {
    if (typeof defaultMonth === 'number') setScanMonth(defaultMonth);
  }, [defaultMonth]);
  const [scanDays, setScanDays] = useState<number>(7);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [certificateItem, setCertificateItem] = useState<MuhurtaRecommendation | null>(null);
  const [certTheme, setCertTheme] = useState<CertThemeKey>('saffron');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [certError, setCertError] = useState('');
  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'muhurta_30d_pass', title: '' });

  const certSheetRef = useRef<HTMLDivElement>(null);

  const can30d = entitlementService.canScanMuhurtaDays(30);
  const canLongScan = entitlementService.canScanMuhurtaDays(90);

  const effectiveDays =
    scanDays > 30 && !canLongScan
      ? can30d
        ? 30
        : 7
      : scanDays > 7 && !can30d
        ? 7
        : scanDays;

  const startDateObj = useMemo(() => {
    const isCurrentMonth =
      scanYear === istNowParts.year && scanMonth === istNowParts.month;
    return new Date(scanYear, scanMonth, isCurrentMonth ? istNowParts.day : 1);
  }, [scanYear, scanMonth, istNowParts]);

  const result = useMemo(
    () =>
      findPersonalMuhurtas({
        eventType,
        startDate: startDateObj,
        scanDays: effectiveDays,
        lat,
        lon,
        natalNakshatraIndex: natalNakIdx >= 0 ? natalNakIdx : undefined,
        natalMoonSignIndex: natalRashiIdx >= 0 ? natalRashiIdx : undefined,
        maxResults: effectiveDays >= 90 ? 12 : effectiveDays >= 30 ? 8 : 4,
      }),
    [eventType, startDateObj, effectiveDays, lat, lon, natalNakIdx, natalRashiIdx]
  );

  const handleRangeClick = (days: number) => {
    if (days === 30 && !can30d) {
      setRewardModal({
        open: true,
        passKey: 'muhurta_30d_pass',
        title: L(
          '୩୦ ଦିନ ମଧ୍ୟରେ ଶୁଭ ଦିନ ଖୋଜା',
          '३० दिन में शुभ दिन की खोज',
          'Search good days in 30 days'
        ),
        onUnlocked: () => setScanDays(30),
      });
      return;
    }

    if (days > 30 && !canLongScan) {
      entitlementService.openModal({
        tab: 'plans',
        focusSku: 'muhurta_pack',
        reason: L(
          `୯୦ ବା ୩୬୫ ଦିନର ବ୍ୟକ୍ତିଗତ ମୁହୂର୍ତ୍ତ ସନ୍ଧାନ ଓ ମୁହୂର୍ତ୍ତ ପତ୍ର ପାଇଁ ମୁହୂର୍ତ୍ତ ପ୍ୟାକ୍ (${fmtSkuPrice('muhurta_pack')}) ବା PRO ନିଅନ୍ତୁ।`,
          `९० या ३६५ दिन की व्यक्तिगत मुहूर्त खोज व मुहूर्त पत्र हेतु मुहूर्त पैक (${fmtSkuPrice('muhurta_pack')}) या PRO लें।`,
          `Unlock 90–365 day personalized Muhurta scans & clean sheets with Muhurta Pack (${fmtSkuPrice('muhurta_pack')}) or PRO.`
        ),
      });
      return;
    }
    setScanDays(days);
  };

  const acharyaBrand = entitlementService.getActiveAcharyaBranding();
  const qrValue = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone) || PLAY_STORE_QR_URL
    : PLAY_STORE_QR_URL;
  const activeEventCard = EVENT_CARDS.find((e) => e.id === eventType) || EVENT_CARDS[0];

  const certKey = certificateItem ? `${eventType}|${certificateItem.dateStr}|${devoteeName.trim().toLowerCase()}` : 'muhurta';
  const certAccess = entitlementService.getMuhurtaCertificateAccess(certKey);
  const panditQuota = entitlementService.getKundaliPanditQuota();
  /** The good time; past midnight with the date it ends on. */
  const goodTime = (item: MuhurtaRecommendation) =>
    fmtWin(item.auspiciousWindow) + (item.windowEndDate ? ` (${L(`${formatNumber(item.windowEndDate)} ତାରିଖ`, `${formatNumber(item.windowEndDate)} तारीख`, `date ${item.windowEndDate}`)})` : '');

  const fmtWin = (winStr: string) => {
    const parts = winStr.split('–').map(s => s.trim());
    if (parts.length === 2) return timeRange(formatTime(parts[0]), formatTime(parts[1]));
    return formatTime(winStr);
  };

  const exportCertificatePdf = async (shareAfter = false) => {
    if (!certificateItem || !certSheetRef.current || pdfBusy) return;
    const access = entitlementService.getMuhurtaCertificateAccess(certKey);
    if (!access.allowed) {
      setRewardModal({
        open: true,
        passKey: 'muhurta_cert_ad',
        title: L(
          'ଶୁଭ ମୁହୂର୍ତ୍ତ ପତ୍ର (PDF)',
          'शुभ मुहूर्त पत्र (PDF)',
          'Muhurta sheet (PDF)'
        ),
        onUnlocked: () => { void exportCertificatePdf(shareAfter); },
      });
      return;
    }

    setPdfBusy(true);
    setCertError('');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const { jsPDF } = await import('jspdf');
      const canvas = await html2canvas(certSheetRef.current, {
        scale: 2.3,
        useCORS: true,
        backgroundColor: '#fffdf7',
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const ratio = Math.min((pw - 16) / canvas.width, (ph - 16) / canvas.height);
      const w = canvas.width * ratio;
      const h = canvas.height * ratio;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', (pw - w) / 2, 8, w, h);

      const fileName = `DivyaJyoti-Muhurta-${eventType}-${certificateItem.dateStr}.pdf`;
      const blob = pdf.output('blob');
      if (shareAfter) {
        const res = await sharePdfBlob({
          blob,
          fileName,
          title: fileName,
          caption: `📜 ${activeEventCard.label[language]} — ${formatIsoDateLocalized(certificateItem.dateStr)} (${goodTime(certificateItem)}) • ${PLAY_STORE_QR_URL}`,
        });
        if (res === 'cancelled') return;
      } else {
        await savePdfBlob(blob, fileName);
      }
      if (access.via === 'pandit_pack') {
        entitlementService.consumeKundaliPanditPrint();
      }
    } catch {
      setCertError(
        L(
          'PDF ତିଆରି ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
          'PDF नहीं बन सका। कृपया फिर कोशिश करें।',
          'The PDF could not be made. Please try again.'
        )
      );
    } finally {
      setPdfBusy(false);
    }
  };

  // While the certificate is open, printing shows only the certificate. It stays so until the certificate
  // is closed: the Android print dialog reads the page late and sends no "afterprint".
  const isCertOpen = Boolean(certificateItem);
  useBackToClose(isCertOpen, 'djMuhurtaSheet', () => setCertificateItem(null));
  useEffect(() => {
    if (!isCertOpen) return undefined;
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-muhurta-cert-print-style', '1');
    styleEl.textContent = `
      @media print {
        body[data-muhurta-cert-printing="1"] > *:not([data-muhurta-cert-portal="1"]) { display: none !important; }
        body[data-muhurta-cert-printing="1"] .odia-print-standalone-host { display: none !important; }
        body[data-muhurta-cert-printing="1"] [data-muhurta-cert-portal="1"] {
          position: static !important;
          inset: auto !important;
          background: #ffffff !important;
          padding: 0 !important;
        }
      }
    `;
    document.head.appendChild(styleEl);
    document.body.setAttribute('data-muhurta-cert-printing', '1');
    return () => {
      document.body.removeAttribute('data-muhurta-cert-printing');
      styleEl.remove();
      setCertError('');
    };
  }, [isCertOpen]);

  const handlePrintCertificate = () => {
    if (!certificateItem || !certSheetRef.current) return;
    const access = entitlementService.getMuhurtaCertificateAccess(certKey);
    if (!access.allowed) {
      setRewardModal({
        open: true,
        passKey: 'muhurta_cert_ad',
        title: L(
          'ଶୁଭ ମୁହୂର୍ତ୍ତ ପତ୍ର ପ୍ରିଣ୍ଟ୍',
          'शुभ मुहूर्त पत्र का प्रिंट',
          'Print the Muhurta sheet'
        ),
        onUnlocked: () => { handlePrintCertificate(); },
      });
      return;
    }
    if (access.via === 'pandit_pack') {
      entitlementService.consumeKundaliPanditPrint();
    }
    window.print();
  };

  const buyCleanCert19 = async () => {
    await entitlementService.purchasePlan('muhurta_cert_19', certKey);
  };

  const activeTheme = CERT_THEMES[certTheme];

  const selectClass = 'mt-1 min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-2.5 text-base font-semibold text-dj-text';
  return (
    <section data-testid="personal-muhurta-finder" className="dj-gloss space-y-3 rounded-3xl border border-dj-line bg-dj-surface p-3.5 text-dj-text sm:p-5">
      <div>
        <h3 className="text-base font-semibold">{L('ନିଜ ରାଶି ଅନୁସାରେ ଶୁଭ ଦିନ', 'अपनी राशि के अनुसार शुभ दिन', 'Good days for your own Rashi')}</h3>
        <p className="text-sm leading-snug text-dj-muted">
          {L('କାମ ଓ ନିଜ ରାଶି-ନକ୍ଷତ୍ର ବାଛନ୍ତୁ; ତାରା ଓ ଚନ୍ଦ୍ର ବଳ ଦେଖି ଦିନ ଦିଆଯାଏ।', 'काम और अपनी राशि-नक्षत्र चुनें; तारा और चंद्र बल देखकर दिन बताए जाते हैं।', 'Choose the work and your Rashi and Nakshatra; days are picked with Tara and Chandra strength.')}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {EVENT_CARDS.map((ev) => {
          const Icon = ev.icon;
          const active = eventType === ev.id;
          return (
            <button
              key={ev.id}
              type="button"
              aria-pressed={active}
              data-testid={`muhurta-event-${ev.id}`}
              onClick={() => setEventType(ev.id)}
              className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-sm font-semibold cursor-pointer ${active ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'}`}
            >
              <Icon className="h-4 w-4" />
              {ev.label[language]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="block text-sm font-semibold">
          {L('ମାସ', 'महीना', 'Month')}
          <select value={scanMonth} onChange={(e) => setScanMonth(Number(e.target.value))} className={selectClass}>
            {MONTHS_TRILINGUAL[language].map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          {L('ବର୍ଷ', 'साल', 'Year')}
          <select value={scanYear} onChange={(e) => setScanYear(Number(e.target.value))} className={selectClass}>
            {Array.from({ length: 251 }, (_, i) => 1900 + i).map((yr) => <option key={yr} value={yr}>{formatNumber(yr)}</option>)}
          </select>
        </label>
        <label className="block min-w-0 text-sm font-semibold">
          {L('ଜନ୍ମ ରାଶି', 'जन्म राशि', 'Birth Rashi')}
          <select value={natalRashiIdx} onChange={(e) => setNatalRashiIdx(Number(e.target.value))} className={selectClass}>
            <option value={-1}>{L('ଜଣା ନାହିଁ', 'पता नहीं', 'Not known')}</option>
            {Object.values(SIGN_NAMES_TRILINGUAL).map((rs, i) => <option key={i} value={i}>{rs[language]}</option>)}
          </select>
        </label>
        <label className="block min-w-0 text-sm font-semibold">
          {L('ଜନ୍ମ ନକ୍ଷତ୍ର', 'जन्म नक्षत्र', 'Birth Nakshatra')}
          <select value={natalNakIdx} onChange={(e) => setNatalNakIdx(Number(e.target.value))} className={selectClass}>
            <option value={-1}>{L('ଜଣା ନାହିଁ', 'पता नहीं', 'Not known')}</option>
            {NAKSHATRA_NAMES_TRILINGUAL.map((nk, i) => <option key={i} value={i}>{nk[language]}</option>)}
          </select>
        </label>
      </div>

      <div>
        <p className="mb-1 text-sm font-semibold">{L('କେତେ ଦିନ ମଧ୍ୟରେ?', 'कितने दिनों में?', 'Within how many days?')}</p>
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-dj-line bg-dj-surface-2 p-1">
          {[7, 30, 90, 365].map((d) => {
            const isAdTier = d === 30 && !can30d;
            const lockedPaid = d > 30 && !canLongScan;
            const active = effectiveDays === d;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={active}
                data-testid={`muhurta-scan-${d}d-btn`}
                onClick={() => handleRangeClick(d)}
                className={`flex min-h-[2.75rem] flex-col items-center justify-center rounded-xl px-1 text-sm font-semibold leading-tight cursor-pointer ${active ? 'bg-dj-accent text-dj-on-accent' : ''}`}
              >
                <span className="inline-flex items-center gap-1">
                  {isAdTier ? <Play className="h-3 w-3 text-dj-good" aria-hidden="true" /> : lockedPaid ? <Lock className="h-3 w-3 text-dj-accent" aria-hidden="true" /> : null}
                  {formatNumber(d)} {L('ଦିନ', 'दिन', 'days')}
                </span>
                {(isAdTier || lockedPaid) && <span className="text-[0.6875rem] font-normal text-dj-muted">{isAdTier ? L('୧ ବିଜ୍ଞାପନ', '१ विज्ञापन', '1 ad') : fmtSkuPrice('muhurta_pack')}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {result.candidates.length === 0 ? (
        <p data-testid="muhurta-finder-none" className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm leading-snug text-dj-muted">
          {L(
            `ଏହି ${formatNumber(effectiveDays)} ଦିନରେ ଏହି କାମ ପାଇଁ ଶୁଭ ଦିନ ମିଳିଲା ନାହିଁ। ଅନ୍ୟ ମାସ ବା ଅଧିକ ଦିନ ଦେଖନ୍ତୁ।`,
            `इन ${formatNumber(effectiveDays)} दिनों में इस काम के लिए शुभ दिन नहीं मिला। दूसरा महीना या ज़्यादा दिन देखें।`,
            `No good day for this work in these ${effectiveDays} days. Try another month or more days.`
          )}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {result.candidates.map((item) => (
            <article key={item.dateStr} className="flex flex-col gap-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-base font-bold leading-snug text-dj-accent">{formatIsoDateLocalized(item.dateStr)}</h4>
                <span className={`shrink-0 text-sm font-bold ${item.rating === 'Excellent' ? 'text-dj-good' : 'text-dj-accent'}`}>
                  {item.rating === 'Excellent' ? L('ବହୁତ ଶୁଭ', 'बहुत शुभ', 'Very good') : L('ଶୁଭ', 'शुभ', 'Good')}
                </span>
              </div>
              <p className="text-sm font-semibold leading-snug">{item.tithiName[language]} · {item.nakshatraName[language]}</p>
              <p className="text-sm leading-snug text-dj-good">
                <span className="font-semibold">{L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time')}:</span> {goodTime(item)}
              </p>
              <p className="text-sm leading-snug text-dj-muted">{formatNumber(item.reasons[language])}</p>
              <button
                type="button"
                onClick={() => setCertificateItem(item)}
                className="mt-auto inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold cursor-pointer"
              >
                <Printer className="h-4 w-4 text-dj-info" aria-hidden="true" />
                {L('ମୁହୂର୍ତ୍ତ ପତ୍ର', 'मुहूर्त पत्र', 'Muhurta sheet')}
              </button>
            </article>
          ))}
        </div>
      )}

      {/* 1-Page Printable & Downloadable Royal Shubha Muhurta Certificate Modal */}
      {certificateItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div data-muhurta-cert-portal="1" role="dialog" aria-modal="true" aria-label={L('ମୁହୂର୍ତ୍ତ ପତ୍ର', 'मुहूर्त पत्र', 'Muhurta sheet')} className="dj-page fixed inset-0 z-[10050] flex flex-col items-center overflow-y-auto bg-dj-bg p-3 text-dj-text sm:p-6">
            <div className="mb-3 w-full max-w-2xl space-y-2 print:hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-bold">{L('ମୁହୂର୍ତ୍ତ ପତ୍ର', 'मुहूर्त पत्र', 'Muhurta sheet')}</span>
                <button type="button" onClick={() => setCertificateItem(null)} aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-dj-line bg-dj-surface cursor-pointer">
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <input
                value={devoteeName}
                onChange={(e) => setDevoteeName(e.target.value)}
                placeholder={L('ନାମ (ପତ୍ରରେ ଲେଖାହେବ)', 'नाम (पत्र पर छपेगा)', 'Name (printed on the sheet)')}
                aria-label={L('ନାମ', 'नाम', 'Name')}
                className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base placeholder:text-dj-muted"
              />
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CERT_THEMES) as CertThemeKey[]).map((tk) => (
                  <button
                    key={tk}
                    type="button"
                    aria-pressed={certTheme === tk}
                    onClick={() => setCertTheme(tk)}
                    className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-sm font-semibold cursor-pointer ${certTheme === tk ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface'}`}
                  >
                    <span className={`h-3 w-3 rounded-full bg-gradient-to-br ${CERT_THEMES[tk].dot}`} />
                    {CERT_THEMES[tk].label[language]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button type="button" disabled={pdfBusy} onClick={() => void exportCertificatePdf(true)} className="inline-flex min-h-[3rem] items-center justify-center gap-1.5 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer disabled:opacity-50">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />WhatsApp
                </button>
                <button type="button" disabled={pdfBusy} onClick={() => void exportCertificatePdf(false)} className="inline-flex min-h-[3rem] items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold cursor-pointer disabled:opacity-50">
                  {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
                  {certAccess.allowed ? 'PDF' : L('PDF (୧ ବିଜ୍ଞାପନ)', 'PDF (१ विज्ञापन)', 'PDF (1 ad)')}
                </button>
                <button type="button" onClick={handlePrintCertificate} className="col-span-2 inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold cursor-pointer sm:col-span-1">
                  <Printer className="h-4 w-4" aria-hidden="true" />{L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
                </button>
              </div>
              {certError && <p role="alert" className="text-sm font-bold text-dj-bad">{certError}</p>}
              <div className="flex flex-wrap gap-2 text-sm">
                {(!certAccess.allowed || certAccess.watermark) && (
                  <button type="button" onClick={() => void buyCleanCert19()} className="inline-flex min-h-[2.75rem] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-3 font-semibold cursor-pointer">
                    <Crown className="h-4 w-4 text-dj-accent" aria-hidden="true" />
                    {L(`ଛାପ ବିନା ${fmtSkuPrice('muhurta_cert_19')}`, `बिना छाप ${fmtSkuPrice('muhurta_cert_19')}`, `No stamp ${fmtSkuPrice('muhurta_cert_19')}`)}
                  </button>
                )}
                {!panditQuota.hasUnlimited && (
                  <button type="button" onClick={() => void entitlementService.purchasePlan('kundali_pandit_print_5')} className="inline-flex min-h-[2.75rem] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-3 font-semibold cursor-pointer">
                    <Building2 className="h-4 w-4 text-dj-info" aria-hidden="true" />
                    {panditQuota.remaining > 0
                      ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                      : L(`ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ୍ ${fmtSkuPrice('kundali_pandit_print_5')}`, `पंडित ५-प्रिंट ${fmtSkuPrice('kundali_pandit_print_5')}`, `Pandit 5-Pack ${fmtSkuPrice('kundali_pandit_print_5')}`)}
                  </button>
                )}
              </div>
            </div>

            <div
              ref={certSheetRef}
              data-muhurta-cert-sheet="1"
              className={`relative w-full max-w-2xl bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-3 sm:p-6 shadow-2xl space-y-4 shrink-0 overflow-hidden`}
            >
              {certAccess.watermark && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.055] select-none"
                >
                  <span className="text-4xl font-black uppercase tracking-widest -rotate-12 text-stone-900">
                    {L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DIVYAJYOTI VEDIC PANCHANG')}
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
                    {acharyaBrand?.tagline || L('॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭମସ୍ତୁ ॥', '॥ श्री गणेशाय नमः • शुभमस्तु ॥', '|| Om Sri Ganeshaya Namah ||')}
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-white leading-snug break-words">
                    {acharyaBrand?.studioName || L('ଦିବ୍ୟଜ୍ୟୋତି ଶୁଭ ମୁହୂର୍ତ୍ତ ପତ୍ର', 'दिव्यज्योति शुभ मुहूर्त पत्र', 'DivyaJyoti Muhurta Sheet')}
                  </h2>
                  {acharyaBrand && (
                    <div className="text-[10px] font-bold text-amber-100 break-words">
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
                <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                  <span className="font-bold text-stone-600">{L('ଶୁଭ କାର୍ଯ୍ୟ:', 'मांगलिक कार्य:', 'Occasion:')}</span>
                  <span className={`font-black ${activeTheme.titleInk}`}>{activeEventCard.label[language]}</span>
                </div>
                {devoteeName.trim() && (
                  <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                    <span className="font-bold text-stone-600">{L('ଯଜମାନଙ୍କ ନାମ:', 'यजमान का नाम:', 'Prepared For:')}</span>
                    <span className="font-black text-stone-900">{devoteeName.trim()}</span>
                  </div>
                )}
                {cityLabel && (
                  <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                    <span className="font-bold text-stone-600">{L('ସ୍ଥାନ:', 'स्थान:', 'Location:')}</span>
                    <span className="font-bold text-stone-900">{cityLabel}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                  <span className="font-bold text-stone-600">{L('ନିର୍ଦ୍ଧାରିତ ଶୁଭ ତାରିଖ:', 'निर्धारित शुभ दिनांक:', 'Auspicious Date:')}</span>
                  <span className="font-black text-emerald-800 text-sm">{formatIsoDateLocalized(certificateItem.dateStr)}</span>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                  <span className="font-bold text-stone-600">{L('ଶୁଭ ସମୟ ବେଳା (ରାହୁ-ମୁକ୍ତ):', 'प्रशस्त शुभ समय (राहु-मुक्त):', 'Auspicious Window (Rahu-Free):')}</span>
                  <span className="font-black text-emerald-900">{goodTime(certificateItem)}</span>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                  <span className="font-bold text-stone-600">{L('ବର୍ଜନୀୟ ରାହୁ କାଳ:', 'वर्जनीय राहु काल:', 'Avoid Rahu Kaal:')}</span>
                  <span className="font-bold text-rose-800">{fmtWin(certificateItem.rahuKaal)}</span>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-300/70 pb-1.5 [&>:last-child]:text-right">
                  <span className="font-bold text-stone-600">{L('ତିଥି ଓ ନକ୍ଷତ୍ର:', 'तिथि एवं नक्षत्र:', 'Tithi & Nakshatra:')}</span>
                  <span className="font-bold text-stone-900">
                    {certificateItem.tithiName[language]} • {certificateItem.nakshatraName[language]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-stone-600">{L('ଶୁଦ୍ଧି:', 'शुद्धि:', 'Shuddhi:')}</span>
                  <span className={`font-black ${activeTheme.titleInk}`}>
                    {formatNumber(certificateItem.score)} / {formatNumber(100)} • {certificateItem.shuddhiTag[language]}
                  </span>
                </div>
              </div>

              <p className="text-xs text-stone-700 leading-relaxed italic">
                ✦ {formatNumber(certificateItem.reasons[language])}
              </p>

              <div
                data-disclaimer="jyotish"
                className="border-t border-stone-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[9px] text-stone-600"
              >
                <DivyaJyotiCoBrandStamp language={language} />
                <span>{L('ଲାହିଡ଼ୀ ଅୟନାଂଶ ସିଦ୍ଧାନ୍ତ ଗଣନା', 'लाहिड़ी अयनांश सिद्धांत गणना', 'Lahiri Sidereal Ephemeris')}</span>
              </div>
            </div>
          </div>,
          document.body
        )}

      <RewardedAdModal
        open={rewardModal.open}
        passKey={rewardModal.passKey}
        rewardTitle={rewardModal.title}
        onClose={() => setRewardModal(prev => ({ ...prev, open: false }))}
        onUnlocked={() => {
          const cb = rewardModal.onUnlocked;
          setRewardModal(prev => ({ ...prev, open: false, onUnlocked: undefined }));
          cb?.();
        }}
      />
    </section>
  );
};
