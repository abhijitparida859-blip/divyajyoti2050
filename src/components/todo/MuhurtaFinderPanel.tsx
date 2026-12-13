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
import { savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import {
  Sparkles,
  CalendarDays,
  Clock,
  Lock,
  Crown,
  Heart,
  Home,
  Car,
  Briefcase,
  Baby,
  Printer,
  X,
  Gem,
  Landmark,
  Plane,
  Coins,
  Download,
  MessageCircle,
  Play,
  Loader2,
  Building2,
} from 'lucide-react';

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
  { id: 'vehicle', icon: Car, label: { or: 'ଯାନବାହାନ କ୍ରୟ', hi: 'वाहन क्रय', en: 'Vehicle Delivery' } },
  { id: 'gold', icon: Gem, label: { or: 'ସୁନା / ଆଭୂଷଣ', hi: 'स्वर्ण / आभूषण', en: 'Gold / Jewellery' } },
  { id: 'property', icon: Landmark, label: { or: 'ଜମି / ଭୂମି ପୂଜନ', hi: 'भूमि पूजन / रजिस्ट्री', en: 'Property / Registry' } },
  { id: 'business', icon: Briefcase, label: { or: 'ବ୍ୟବସାୟ / ଦୋକାନ', hi: 'व्यापार / दुकान', en: 'Business / Shop' } },
  { id: 'naming', icon: Baby, label: { or: 'ନାମକରଣ / ବିଦ୍ୟା', hi: 'नामकरण / विद्यारंभ', en: 'Naming / Study' } },
  { id: 'travel', icon: Plane, label: { or: 'ଶୁଭ ଯାତ୍ରା', hi: 'शुभ यात्रा', en: 'Auspicious Travel' } },
  { id: 'finance', icon: Coins, label: { or: 'ନିବେଶ / ବ୍ୟାଙ୍କ', hi: 'निवेश / वित्त', en: 'Investment / Loan' } },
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
  const [eventType, setEventType] = useState<MuhurtaEventType>('business');
  const [natalNakIdx, setNatalNakIdx] = useState<number>(-1);
  const [natalRashiIdx, setNatalRashiIdx] = useState<number>(-1);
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
          '୩୦ ଦିନର ବ୍ୟକ୍ତିଗତ ଶୁଭ ମୁହୂର୍ତ୍ତ ସ୍କାନ୍ ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ',
          '३० दिन की व्यक्तिगत शुभ मुहूर्त खोज निःशुल्क अनलॉक करें',
          'Unlock 30-Day Personal Shubha Muhurta Scan Free'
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
          `୯୦ ବା ୩୬୫ ଦିନର ବ୍ୟକ୍ତିଗତ ମୁହୂର୍ତ୍ତ ସନ୍ଧାନ ଓ ପ୍ରମାଣପତ୍ର ପାଇଁ ମୁହୂର୍ତ୍ତ ପ୍ୟାକ୍ (${fmtSkuPrice('muhurta_pack')}) ବା PRO ନିଅନ୍ତୁ।`,
          `९० या ३६५ दिन की व्यक्तिगत मुहूर्त खोज व प्रमाणपत्र हेतु मुहूर्त पैक (${fmtSkuPrice('muhurta_pack')}) या PRO लें।`,
          `Unlock 90–365 day personalized Muhurta scans & clean certificates with Muhurta Pack (${fmtSkuPrice('muhurta_pack')}) or PRO.`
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

  const fmtWin = (winStr: string) => {
    const parts = winStr.split('–').map(s => s.trim());
    if (parts.length === 2) return `${formatTime(parts[0])} – ${formatTime(parts[1])}`;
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
          '୧-ପୃଷ୍ଠା ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର PDF ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ',
          '१-पृष्ठ शुभ मुहूर्त प्रमाणपत्र PDF निःशुल्क अनलॉक करें',
          'Unlock 1-Page Shubha Muhurta Certificate PDF Free'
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
          caption: `📜 ${activeEventCard.label[language]} — ${formatIsoDateLocalized(certificateItem.dateStr)} (${fmtWin(certificateItem.auspiciousWindow)}) • ${PLAY_STORE_QR_URL}`,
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
          '୧-ପୃଷ୍ଠା ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର ପ୍ରିଣ୍ଟ ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ',
          '१-पृष्ठ शुभ मुहूर्त प्रमाणपत्र प्रिंट निःशुल्क अनलॉक करें',
          'Unlock 1-Page Shubha Muhurta Certificate Print Free'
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

  return (
    <section
      data-testid="personal-muhurta-finder"
      className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#0e162e]/95 via-[#080d1d]/95 to-[#050814]/95 p-4 sm:p-6 shadow-2xl space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300">
            <Sparkles className="w-3 h-3" />
            <span>
              {L(
                'ବ୍ୟକ୍ତିଗତ ଶୁଭ ମୁହୂର୍ତ୍ତ ଇଞ୍ଜିନ୍ (୧୯୦୦–୨୧୫୦)',
                'व्यक्तिगत शुभ मुहूर्त इंजन (१९००–२१५०)',
                'Personal Vedic Muhurta Engine (1900–2150)'
              )}
            </span>
          </div>
          <h3 className="text-base sm:text-xl font-extrabold text-amber-100 mt-1">
            {L(
              '୯ଟି ଶୁଭ କାର୍ଯ୍ୟ ପାଇଁ ରାଶି-ନକ୍ଷତ୍ର ଶୁଦ୍ଧ ତାରିଖ ଓ ପ୍ରମାଣପତ୍ର',
              '९ मांगलिक कार्यों हेतु राशि-नक्षत्र शुद्ध तिथि व प्रमाणपत्र',
              '9 Life & Business Muhurtas Matched to Your Rashi & Nakshatra'
            )}
          </h3>
        </div>

        {/* 4-Tier Scan Switcher (7d Free • 30d Free Ad • 90d/365d ₹49 Pack) */}
        <div className="flex flex-wrap items-center gap-1 bg-black/50 border border-white/15 p-1 rounded-xl text-[11px] font-bold">
          {[7, 30, 90, 365].map((d) => {
            const isAdTier = d === 30 && !can30d;
            const lockedPaid = d > 30 && !canLongScan;
            const active = effectiveDays === d;
            return (
              <button
                key={d}
                type="button"
                data-testid={`muhurta-scan-${d}d-btn`}
                onClick={() => handleRangeClick(d)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black'
                    : 'text-slate-300 hover:text-amber-200'
                }`}
              >
                {isAdTier ? (
                  <Play className="w-3 h-3 text-emerald-400 fill-current" />
                ) : lockedPaid ? (
                  <Lock className="w-3 h-3 text-amber-400" />
                ) : null}
                <span>
                  {formatNumber(d)} {L('ଦିନ', 'दिन', 'Days')}
                  {isAdTier ? ` (${L('ମାଗଣା', 'मुफ्त', 'Ad')})` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Row 1: 9 All-India Event Type Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {EVENT_CARDS.map((ev) => {
          const Icon = ev.icon;
          const active = eventType === ev.id;
          return (
            <button
              key={ev.id}
              type="button"
              data-testid={`muhurta-event-${ev.id}`}
              onClick={() => setEventType(ev.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-amber-400 text-cosmic-950 font-black shadow'
                  : 'bg-white/5 border border-white/10 text-slate-300 hover:border-amber-400/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{ev.label[language]}</span>
            </button>
          );
        })}
      </div>

      {/* Controls Row 2: 1900–2150 Year + Month + Rashi + Nakshatra + Name */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
        <select
          aria-label={L('ଆରମ୍ଭ ବର୍ଷ', 'आरंभ वर्ष', 'Start Year')}
          value={scanYear}
          onChange={(e) => setScanYear(Number(e.target.value))}
          className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-200 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          {Array.from({ length: 251 }, (_, i) => 1900 + i).map((yr) => (
            <option key={yr} value={yr} className="bg-slate-950 text-white">
              {formatNumber(yr)}
            </option>
          ))}
        </select>

        <select
          aria-label={L('ଆରମ୍ଭ ମାସ', 'आरंभ माह', 'Start Month')}
          value={scanMonth}
          onChange={(e) => setScanMonth(Number(e.target.value))}
          className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-200 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          {MONTHS_TRILINGUAL[language].map((mLbl, mIdx) => (
            <option key={mIdx} value={mIdx} className="bg-slate-950 text-white">
              {mLbl}
            </option>
          ))}
        </select>

        <select
          aria-label={L('ଜନ୍ମ ରାଶି', 'जन्म राशि', 'Moon Sign (Rashi)')}
          value={natalRashiIdx}
          onChange={(e) => setNatalRashiIdx(Number(e.target.value))}
          className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-bold text-cyan-200 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value={-1} className="bg-slate-950 text-white">
            {L('ସମସ୍ତ ରାଶି', 'सभी राशियाँ', 'All Moon Signs')}
          </option>
          {Object.values(SIGN_NAMES_TRILINGUAL).map((rs, idx) => (
            <option key={idx} value={idx} className="bg-slate-950 text-white">
              {formatNumber(idx + 1)}. {rs[language]}
            </option>
          ))}
        </select>

        <select
          aria-label={L('ଜନ୍ମ ନକ୍ଷତ୍ର', 'जन्म नक्षत्र', 'Janma Nakshatra')}
          value={natalNakIdx}
          onChange={(e) => setNatalNakIdx(Number(e.target.value))}
          className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-200 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value={-1} className="bg-slate-950 text-white">
            {L('ସମସ୍ତ ନକ୍ଷତ୍ର', 'सभी नक्षत्र', 'All Birth Stars')}
          </option>
          {NAKSHATRA_NAMES_TRILINGUAL.map((nk, idx) => (
            <option key={idx} value={idx} className="bg-slate-950 text-white">
              {formatNumber(idx + 1)}. {nk[language]}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={devoteeName}
          onChange={(e) => setDevoteeName(e.target.value)}
          placeholder={L('ଯଜମାନଙ୍କ ନାମ (ପ୍ରମାଣପତ୍ର)', 'यजमान का नाम (प्रमाणपत्र)', 'Your Name (for Certificate)')}
          className="col-span-2 sm:col-span-1 bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      {/* Results Grid */}
      {result.candidates.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/35 p-5 text-center space-y-2.5">
          <p className="text-xs text-slate-300">
            {L(
              `ଏହି ${formatNumber(effectiveDays)} ଦିନ ମଧ୍ୟରେ ଶୁଦ୍ଧ ମୁହୂର୍ତ୍ତ ମିଳିଲା ନାହିଁ (ଖରମାସ/ଅସ୍ତ/ରିକ୍ତା ବର୍ଜିତ) — ୩୦ ବା ୯୦ ଦିନ ସ୍କାନ୍ ଦେଖନ୍ତୁ।`,
              `चयनित ${formatNumber(effectiveDays)} दिनों में शुद्ध मुहूर्त नहीं मिला (खरमास/अस्त/रिक्ता वर्जित) — ३० या ९० दिन का स्कैन देखें।`,
              `No Shastra-pure Muhurta in this ${effectiveDays}-day window (Kharmas/Combustion/Rikta excluded) — try 30 or 90 days.`
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!can30d && (
              <button
                type="button"
                onClick={() => handleRangeClick(30)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-400 text-cosmic-950 font-black text-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{L('୩୦-ଦିନ ମାଗଣା ସ୍କାନ୍ (୧ ବିଜ୍ଞାପନ)', '३०-दिन मुफ्त स्कैन (१ विज्ञापन)', 'Free 30-Day Scan (1 Ad)')}</span>
              </button>
            )}
            {!canLongScan && (
              <button
                type="button"
                onClick={() => handleRangeClick(90)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 text-cosmic-950 font-black text-xs cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{L(`୩୬୫-ଦିନ ସ୍କାନ୍ ଅନଲକ୍ (${fmtSkuPrice('muhurta_pack')})`, `३६५-दिन स्कैन अनलॉक (${fmtSkuPrice('muhurta_pack')})`, `Unlock 365-Day Scan (${fmtSkuPrice('muhurta_pack')})`)}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {result.candidates.map((item) => (
            <div
              key={item.dateStr}
              className="rounded-2xl border border-white/12 bg-white/[0.03] hover:border-amber-400/40 p-3.5 flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
                    <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
                    <span>{formatIsoDateLocalized(item.dateStr)}</span>
                  </span>
                  <span
                    className={`text-[10.5px] font-black px-2 py-0.5 rounded-full ${
                      item.rating === 'Excellent'
                        ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200'
                        : 'bg-amber-500/20 border border-amber-400/45 text-amber-200'
                    }`}
                  >
                    {formatNumber(item.score)}/{formatNumber(100)}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-100">
                  {item.tithiName[language]} • {item.nakshatraName[language]}
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1">
                  <span className="flex items-center gap-1 font-bold">
                    <Clock className="w-3 h-3" /> {L('ଶୁଭ ସମୟ:', 'शुभ समय:', 'Shubha:')}
                  </span>
                  <span className="font-mono font-bold">{fmtWin(item.auspiciousWindow)}</span>
                </div>
                <div className="text-[10px] font-bold text-amber-300/90">
                  ✓ {item.shuddhiTag[language]}
                </div>
                <p className="text-[10.5px] text-slate-400 leading-snug">{formatNumber(item.reasons[language])}</p>
              </div>

              <button
                type="button"
                onClick={() => setCertificateItem(item)}
                className="w-full mt-1 py-1.5 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{L('ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର PDF', 'शुभ मुहूर्त प्रमाणपत्र PDF', 'Muhurta Certificate PDF')}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 1-Page Printable & Downloadable Royal Shubha Muhurta Certificate Modal */}
      {certificateItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div data-muhurta-cert-portal="1" className="fixed inset-0 z-[260] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="w-full max-w-2xl bg-slate-900 border border-amber-400/40 rounded-2xl p-3 mb-3 space-y-2.5 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-300">
                  📜 {L('ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର ଷ୍ଟୁଡିଓ', 'शुभ मुहूर्त प्रमाणपत्र स्टूडियो', 'Shubha Muhurta Certificate Studio')}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pdfBusy}
                    onClick={() => void exportCertificatePdf(false)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {pdfBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    <span>
                      {certAccess.allowed
                        ? L('PDF ଡାଉନଲୋଡ୍', 'PDF डाउनलोड', 'Download PDF')
                        : L('ମାଗଣା PDF (୧ ବିଜ୍ଞାପନ)', 'मुफ्त PDF (१ विज्ञापन)', 'Free PDF (1 Ad)')}
                    </span>
                  </button>

                  {(!certAccess.allowed || certAccess.watermark) && (
                    <button
                      type="button"
                      onClick={() => void buyCleanCert19()}
                      className="px-3 py-1.5 rounded-xl bg-pink-500/20 border border-pink-400/45 text-pink-100 font-black text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-300" />
                      <span>{L(`${fmtSkuPrice('muhurta_cert_19')} ବିନା ୱାଟରମାର୍କ`, `${fmtSkuPrice('muhurta_cert_19')} क्लीन PDF`, `${fmtSkuPrice('muhurta_cert_19')} Clean PDF`)}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={pdfBusy}
                    onClick={() => void exportCertificatePdf(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintCertificate}
                    className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-200 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCertificateItem(null)}
                    aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
                    className="p-1.5 rounded-xl bg-white/10 text-slate-200 hover:bg-rose-500/30 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {certError && (
                <p role="alert" className="text-xs font-bold text-rose-200">{certError}</p>
              )}

              {/* 4 Theme Swatches + Pandit Pack Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(Object.keys(CERT_THEMES) as CertThemeKey[]).map(tk => (
                    <button
                      key={tk}
                      type="button"
                      onClick={() => setCertTheme(tk)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold cursor-pointer ${
                        certTheme === tk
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
                        : L(`ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ ${fmtSkuPrice('kundali_pandit_print_5')}`, `पंडित ५-प्रिंट ${fmtSkuPrice('kundali_pandit_print_5')}`, `Pandit 5-Pack ${fmtSkuPrice('kundali_pandit_print_5')}`)}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div
              ref={certSheetRef}
              data-muhurta-cert-sheet="1"
              className={`relative w-full max-w-2xl bg-[#fffdf7] text-stone-900 border-4 border-double ${activeTheme.border} rounded-2xl p-6 shadow-2xl space-y-4 overflow-hidden`}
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
                    {acharyaBrand?.studioName || L('ଦିବ୍ୟଜ୍ୟୋତି ଶାସ୍ତ୍ରୀୟ ଶୁଭ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର', 'दिव्यज्योति शास्त्रीय शुभ मुहूर्त प्रमाणपत्र', 'DivyaJyoti Shastric Shubha Muhurta Certificate')}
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
                <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ଶୁଭ କାର୍ଯ୍ୟ:', 'मांगलिक कार्य:', 'Occasion:')}</span>
                  <span className={`font-black ${activeTheme.titleInk}`}>{activeEventCard.label[language]}</span>
                </div>
                {devoteeName.trim() && (
                  <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                    <span className="font-bold text-stone-600">{L('ଯଜମାନଙ୍କ ନାମ:', 'यजमान का नाम:', 'Prepared For:')}</span>
                    <span className="font-black text-stone-900">{devoteeName.trim()}</span>
                  </div>
                )}
                {cityLabel && (
                  <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                    <span className="font-bold text-stone-600">{L('ସ୍ଥାନ:', 'स्थान:', 'Location:')}</span>
                    <span className="font-bold text-stone-900">{cityLabel}</span>
                  </div>
                )}
                <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ନିର୍ଦ୍ଧାରିତ ଶୁଭ ତାରିଖ:', 'निर्धारित शुभ दिनांक:', 'Auspicious Date:')}</span>
                  <span className="font-black text-emerald-800 text-sm">{formatIsoDateLocalized(certificateItem.dateStr)}</span>
                </div>
                <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ଶୁଭ ସମୟ ବେଳା (ରାହୁ-ମୁକ୍ତ):', 'प्रशस्त शुभ समय (राहु-मुक्त):', 'Auspicious Window (Rahu-Free):')}</span>
                  <span className="font-black text-emerald-900">{fmtWin(certificateItem.auspiciousWindow)}</span>
                </div>
                <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ବର୍ଜନୀୟ ରାହୁ କାଳ:', 'वर्जनीय राहु काल:', 'Avoid Rahu Kaal:')}</span>
                  <span className="font-bold text-rose-800">{fmtWin(certificateItem.rahuKaal)}</span>
                </div>
                <div className="flex justify-between border-b border-stone-300/70 pb-1.5">
                  <span className="font-bold text-stone-600">{L('ତିଥି ଓ ନକ୍ଷତ୍ର:', 'तिथि एवं नक्षत्र:', 'Tithi & Nakshatra:')}</span>
                  <span className="font-bold text-stone-900">
                    {certificateItem.tithiName[language]} • {certificateItem.nakshatraName[language]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-stone-600">{L('ଶାସ୍ତ୍ରୀୟ ଶୁଦ୍ଧି ସ୍କୋର:', 'शास्त्रीय शुद्धि स्कोर:', 'Shastric Shuddhi Score:')}</span>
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
