// Finds days for one kind of work that suit the user's own Rashi and Nakshatra, with a one-page
// sheet to print or send. Used on the Calendar page and in the Planner.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n, VAARA_MAP } from '../../localization/i18n';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { useCommerce } from '../../core/commerce/useCommerce';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { entitlementService } from '../../core/commerce/entitlementService';
import { NAKSHATRA_NAMES_TRILINGUAL, SIGN_NAMES_TRILINGUAL } from '../../core/jataka/jataka_localization';
import {
  MuhurtaEventType,
  MuhurtaRecommendation,
  findPersonalMuhurtas,
  isTraditionEvent,
  DAY_LIST_KIND,
} from '../../core/muhurta/muhurta_finder_engine';
import { PUJA_CARD_COLOURS, PUJA_CARD_H, PUJA_CARD_W, type PujaCardColour } from '../../core/panjika/pujaCard';
import { renderMuhurtaSheet, type MuhurtaSheetInput } from '../../core/muhurta/muhurtaSheet';
import { getPreviewStampText } from '../../core/social/royalWishCatalog';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { hasSavedUserRashi, loadSavedUserRashiIndex } from '../../core/panjika/dailyRashiEngine';
import { resolveStateFromCoordinatesSync } from '../../core/panjika/indianStateFestivals';
import { isSimhasthaGuru, keepsSimhasthaGuru, SIMHASTHA_NOTE } from '../../core/panjika/samskaraMuhurta';
import { ruleNoteFor } from '../../core/panjika/ruleNote';
import { timeRange } from '../../core/ui/timeRange';
import { BookScreen } from '../book/BookScreen';
import { CertificateActions, CertificatePanel } from '../book/CertificateControls';
import { printImageDataUrl, savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import { Baby, Briefcase, Car, Coins, Gem, Hammer, Heart, Home, Landmark, Lock, Plane, Play, Printer } from 'lucide-react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { brandQrs, printedBrand } from '../../core/commerce/acharyaBrand';

interface Props {
  lat: number;
  lon: number;
  cityLabel?: string;
  defaultYear?: number;
  defaultMonth?: number; // 0..11
  /** Planner free preview: every scan length and a clean sheet, with no price, ad or lock. */
  allFree?: boolean;
}

const EVENT_CARDS: {
  id: MuhurtaEventType;
  icon: React.FC<{ className?: string }>;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'vivaha', icon: Heart, label: { or: 'ବିବାହ', hi: 'विवाह', en: 'Marriage' } },
  { id: 'griha_pravesh', icon: Home, label: { or: 'ଗୃହପ୍ରବେଶ', hi: 'गृह प्रवेश', en: 'Housewarming' } },
  { id: 'vehicle', icon: Car, label: { or: 'ଗାଡ଼ି କିଣା', hi: 'वाहन खरीद', en: 'Vehicle' } },
  { id: 'gold', icon: Gem, label: { or: 'ସୁନା କିଣା', hi: 'सोना खरीद', en: 'Gold' } },
  { id: 'property', icon: Landmark, label: { or: 'ଜମି / ଘର କିଣା', hi: 'ज़मीन / मकान ख़रीद', en: 'Land / house' } },
  { id: 'bhoomi_puja', icon: Hammer, label: { or: 'ଭୂମି ପୂଜା', hi: 'भूमि पूजन', en: 'Bhoomi Puja' } },
  { id: 'business', icon: Briefcase, label: { or: 'ବ୍ୟବସାୟ ଆରମ୍ଭ', hi: 'व्यापार आरंभ', en: 'Business' } },
  { id: 'naming', icon: Baby, label: { or: 'ନାମକରଣ', hi: 'नामकरण', en: 'Naming' } },
  { id: 'travel', icon: Plane, label: { or: 'ଯାତ୍ରା', hi: 'यात्रा', en: 'Travel' } },
  { id: 'finance', icon: Coins, label: { or: 'ଟଙ୍କା ଜମା', hi: 'धन जमा', en: 'Savings' } },
];

/** Days on screen before "Show more". */
const FIRST_DAYS = 8;

/** Work with a rite shows the Kalash on the sheet. */
const RITES: ReadonlySet<MuhurtaEventType> = new Set<MuhurtaEventType>(['vivaha', 'griha_pravesh', 'bhoomi_puja', 'naming']);

/** Tailwind dots of the colour buttons (classes must be written out in full). */
const COLOUR_DOTS: Record<PujaCardColour, string> = {
  kesar: 'from-amber-700 to-yellow-400',
  sindoor: 'from-rose-800 to-amber-400',
  marakat: 'from-emerald-800 to-amber-300',
  neel: 'from-indigo-900 to-sky-400',
  gulab: 'from-pink-800 to-pink-300',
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
  allFree = isAppAllFree(),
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
  const [scanDays, setScanDays] = useState<number>(allFree ? 30 : 7);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [certificateItem, setCertificateItem] = useState<MuhurtaRecommendation | null>(null);
  const [certTheme, setCertTheme] = useState<PujaCardColour>('kesar');
  const [sheetUrl, setSheetUrl] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [certError, setCertError] = useState('');
  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'muhurta_30d_pass', title: '' });

  const can30d = allFree || entitlementService.canScanMuhurtaDays(30);
  const canLongScan = allFree || entitlementService.canScanMuhurtaDays(90);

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
      }),
    [eventType, startDateObj, effectiveDays, lat, lon, natalNakIdx, natalRashiIdx]
  );

  // Today's good time may be over already; the rest is shown a few days at a time.
  const days = result.candidates.filter((c) => c.endsAt > nowTick.getTime() || startDateObj.getMonth() !== istNowParts.month || startDateObj.getFullYear() !== istNowParts.year);
  const [shown, setShown] = useState(FIRST_DAYS);
  useEffect(() => setShown(FIRST_DAYS), [result]);

  const ruleNote = isTraditionEvent(eventType) ? null : ruleNoteFor(DAY_LIST_KIND[eventType], resolveStateFromCoordinatesSync(lat, lon) ?? '');

  /** Where the days come from; above the list for gold, travel and savings. */
  const listNote = (
    <p data-testid="muhurta-finder-note" className="text-xs leading-snug text-dj-muted">
      {isTraditionEvent(eventType)
        ? L(
            'ଏହା ପରମ୍ପରାର ନକ୍ଷତ୍ର, ତିଥି ଓ ବାରରୁ ବାହାରିଛି; ଏପରି ଦିନର କୌଣସି ଛପା ତାଲିକା ସହ ମିଳାଯାଇ ନାହିଁ। ଲାଭ-କ୍ଷତିର ନିଷ୍ପତ୍ତି ଏହା ଦେଖି ନିଅନ୍ତୁ ନାହିଁ।',
            'ये दिन परंपरा के नक्षत्र, तिथि और वार से निकले हैं; ऐसे दिनों की किसी छपी सूची से मिलाए नहीं गए। पैसे का फ़ैसला इन्हें देखकर न करें।',
            'These days come from the traditional nakshatras, Tithis and weekdays; they were not compared with any printed list. Do not base a money decision on them.'
          )
        : L(
            'ଏହି ଦିନ “ମାସର ଶୁଭ ଦିନ” ତାଲିକାର; ଜନ୍ମ ରାଶି ବା ନକ୍ଷତ୍ର ଦେଲେ ଖରାପ ତାରା ଏବଂ ୪, ୮, ୧୨ ଚନ୍ଦ୍ରର ଦିନ ହଟିଯାଏ।',
            'ये दिन “महीने के शुभ दिन” वाली सूची के हैं; जन्म राशि या नक्षत्र देने पर बुरे तारा और चौथे, आठवें, बारहवें चंद्र के दिन हट जाते हैं।',
            'These are days of the “Good days of the month” list; once you give your birth Rashi or Nakshatra, days of a bad Tara or the 4th, 8th or 12th Moon are left out.'
          )}
    </p>
  );

  /** Odisha: no wedding day while Guru is in Simha, so a short or empty list says why. */
  const simhastha = useMemo(
    () =>
      eventType === 'vivaha' &&
      keepsSimhasthaGuru(resolveStateFromCoordinatesSync(lat, lon)) &&
      [0, effectiveDays].some((d) => isSimhasthaGuru(startDateObj.getTime() + d * 86400000)),
    [eventType, startDateObj, effectiveDays, lat, lon]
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

  const activeBrand = entitlementService.getActiveAcharyaBranding();
  const acharyaBrand = activeBrand && printedBrand(activeBrand); // a pandit without a centre: the own name on top
  const activeEventCard = EVENT_CARDS.find((e) => e.id === eventType) || EVENT_CARDS[0];

  const certKey = certificateItem ? `${eventType}|${certificateItem.dateStr}|${devoteeName.trim().toLowerCase()}` : 'muhurta';
  const certAccessFor = (key: string): ReturnType<typeof entitlementService.getMuhurtaCertificateAccess> =>
    allFree ? { allowed: true, watermark: false, via: 'pro' } : entitlementService.getMuhurtaCertificateAccess(key);
  const certAccess = certAccessFor(certKey);
  const panditQuota = entitlementService.getKundaliPanditQuota();
  /** The good time; past midnight with the date it ends on. */
  const goodTime = (item: MuhurtaRecommendation) => {
    const [from, to] = item.auspiciousWindow.split('–').map((t) => t.trim());
    // Sunrise to sunrise reads like no time at all ("06:23 – 06:23"), so it is said in words.
    if (from === to && item.windowEndDate) {
      return L(`ସାରା ଦିନ ଓ ରାତି, ${formatNumber(item.windowEndDate)} ତାରିଖ ${formatTime(to)} ପର୍ଯ୍ୟନ୍ତ`, `पूरा दिन और रात, ${formatNumber(item.windowEndDate)} तारीख ${formatTime(to)} तक`, `All day and night, until ${formatTime(to)} on date ${item.windowEndDate}`);
    }
    // Across midnight both times keep their part of the day: "09:21 – 06:47 AM" would mislead.
    const across = item.windowEndDate && !item.windowAfterMidnight;
    return (across ? `${formatTime(from)} – ${formatTime(to)}` : fmtWin(item.auspiciousWindow)) + (item.windowEndDate ? ` (${
          item.windowAfterMidnight
            ? L(`${formatNumber(item.windowEndDate)} ତାରିଖ`, `${formatNumber(item.windowEndDate)} तारीख`, `on date ${item.windowEndDate}`)
            : L(`${formatNumber(item.windowEndDate)} ତାରିଖରେ ଶେଷ`, `${formatNumber(item.windowEndDate)} तारीख को समाप्त`, `ends on date ${item.windowEndDate}`)
        })` : '');
  };

  const fmtWin = (winStr: string) => {
    const parts = winStr.split('–').map(s => s.trim());
    if (parts.length === 2) return timeRange(formatTime(parts[0]), formatTime(parts[1]));
    return formatTime(winStr);
  };

  const exportCertificatePdf = async (shareAfter = false) => {
    if (!certificateItem || !sheet || pdfBusy) return;
    const access = certAccessFor(certKey);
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
      const { jsPDF } = await import('jspdf');
      const canvas = await renderMuhurtaSheet(sheet);
      if (!canvas) throw new Error('muhurta sheet: no canvas');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

      const fileName = `DivyaJyoti-Muhurta-${eventType}-${certificateItem.dateStr}.pdf`;
      const blob = pdf.output('blob');
      if (shareAfter) {
        const res = await sharePdfBlob({
          blob,
          fileName,
          title: fileName,
          caption: `${activeEventCard.label[language]}: ${formatIsoDateLocalized(certificateItem.dateStr)}\n${L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time')}: ${goodTime(certificateItem)}${certificateItem.rahuInside ? `\n${leaveOutText(certificateItem)}` : ''}\n${cityLabel ? `${cityLabel}\n` : ''}${APP_PLAY_STORE_URL}`,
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

  const isCertOpen = Boolean(certificateItem);
  const closeCertificate = useCallback(() => {
    setCertificateItem(null);
    setSheetUrl('');
    setCertError('');
  }, []);

  const leaveOutText = (item: MuhurtaRecommendation) =>
    L(`ଏଥିରୁ ରାହୁ କାଳ ଛାଡ଼ନ୍ତୁ: ${fmtWin(item.rahuKaal)}`, `इसमें से राहु काल छोड़ें: ${fmtWin(item.rahuKaal)}`, `Leave out Rahu Kaal: ${fmtWin(item.rahuKaal)}`);

  const sheet = useMemo<MuhurtaSheetInput | null>(() => {
    const item = certificateItem;
    if (!item) return null;
    const work = activeEventCard.label[language];
    const contact = acharyaBrand ? [acharyaBrand.astrologerName, acharyaBrand.phone, acharyaBrand.address].map((t) => (t || '').trim()).filter(Boolean).join(' · ') : '';
    return {
      colour: certTheme,
      ceremony: RITES.has(eventType),
      title: L(`${work}: ଶୁଭ ମୁହୂର୍ତ୍ତ`, `${work}: शुभ मुहूर्त`, `${work}: a good time`),
      hint: [acharyaBrand?.tagline, cityLabel].filter(Boolean).join(' · '),
      nameLabel: L('ଯଜମାନ', 'यजमान', 'For'),
      name: devoteeName.trim(),
      date: formatIsoDateLocalized(item.dateStr),
      weekday: Object.values(VAARA_MAP)[item.weekdayIndex][language].replace(/ \(.*/, ''),
      timeLabel: L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time'),
      time: goodTime(item),
      leaveOut: item.rahuInside ? leaveOutText(item) : undefined,
      facts: [
        { label: L('ତିଥି', 'तिथि', 'Tithi'), value: `${item.paksha === 'Shukla' ? L('ଶୁକ୍ଳ', 'शुक्ल', 'Shukla') : L('କୃଷ୍ଣ', 'कृष्ण', 'Krishna')} ${item.tithiName[language]}` },
        { label: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: item.nakshatraName[language] },
        { label: L('ସୂର୍ଯ୍ୟୋଦୟ – ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय – सूर्यास्त', 'Sunrise – sunset'), value: `${formatTime(item.sunrise)} – ${formatTime(item.sunset)}` },
        { label: L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), value: fmtWin(item.rahuKaal) },
      ],
      whyLabel: L('ଏହି ଦିନ କାହିଁକି', 'यह दिन क्यों', 'Why this day'),
      why: [...item.reasons[language].split(' • '), ...item.shuddhiTag[language].split(' • ')].map((t) => formatNumber(t)),
      handLines: [L('ପଣ୍ଡିତଙ୍କ ଦେଇଥିବା ଲଗ୍ନ:', 'पंडित जी का दिया लग्न:', 'Lagna given by the priest:'), L('ଟିପ୍ପଣୀ:', 'टिप्पणी:', 'Notes:')],
      brand: acharyaBrand?.studioName || L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang'),
      brandLine: contact || L('ଲାହିଡ଼ୀ ଅୟନାଂଶରେ ଗଣନା', 'लाहिड़ी अयनांश से गणना', 'Calculated with the Lahiri Ayanamsha'),
      qr: (acharyaBrand && brandQrs(acharyaBrand).find((q) => q.id !== 'upi')?.value) || APP_PLAY_STORE_URL,
      logo: acharyaBrand?.logoDataUrl,
      signature: acharyaBrand?.signatureDataUrl ? { image: acharyaBrand.signatureDataUrl, label: L('ସ୍ୱାକ୍ଷର', 'हस्ताक्षर', 'Signature') } : undefined,
      stamp: certAccess.watermark ? getPreviewStampText(language) : undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certificateItem, certTheme, eventType, language, cityLabel, devoteeName, certAccess.watermark, JSON.stringify(acharyaBrand)]);

  useEffect(() => {
    if (!sheet) return undefined;
    let off = false;
    const timer = window.setTimeout(() => {
      void renderMuhurtaSheet(sheet).then((c) => {
        if (!off && c) setSheetUrl(c.toDataURL('image/jpeg', 0.92));
      });
    }, 150);
    return () => {
      off = true;
      window.clearTimeout(timer);
    };
  }, [sheet]);

  const handlePrintCertificate = () => {
    if (!certificateItem || !sheetUrl) return;
    const access = certAccessFor(certKey);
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
    printImageDataUrl(sheetUrl, `DivyaJyoti-Muhurta-${certificateItem.dateStr}`, () => window.print());
  };

  const buyCleanCert19 = async () => {
    await entitlementService.purchasePlan('muhurta_cert_19', certKey);
  };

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

      {simhastha && (
        <p data-testid="muhurta-finder-simhastha" className="rounded-2xl bg-dj-surface-2 p-3 text-sm leading-snug">{SIMHASTHA_NOTE[language]}</p>
      )}
      {isTraditionEvent(eventType) && listNote}
      {days.length === 0 ? (
        <p data-testid="muhurta-finder-none" className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm leading-snug text-dj-muted">
          {L(
            `ଏହି ${formatNumber(effectiveDays)} ଦିନରେ ଏହି କାମ ପାଇଁ ଶୁଭ ଦିନ ମିଳିଲା ନାହିଁ। ଅନ୍ୟ ମାସ ବା ଅଧିକ ଦିନ ଦେଖନ୍ତୁ।`,
            `इन ${formatNumber(effectiveDays)} दिनों में इस काम के लिए शुभ दिन नहीं मिला। दूसरा महीना या ज़्यादा दिन देखें।`,
            `No good day for this work in these ${effectiveDays} days. Try another month or more days.`
          )}
        </p>
      ) : (
        <>
        <p data-testid="muhurta-finder-count" className="text-sm text-dj-muted">
          {L(`${formatNumber(days.length)}ଟି ଦିନ, ତାରିଖ କ୍ରମରେ`, `${formatNumber(days.length)} दिन, तारीख के क्रम में`, `${days.length} ${days.length === 1 ? 'day' : 'days'}, in order of date`)}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {days.slice(0, shown).map((item) => (
            <article key={item.dateStr} className="flex flex-col gap-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-base font-bold leading-snug text-dj-accent">{formatIsoDateLocalized(item.dateStr)}</h4>
                {item.fit && (
                  <span data-testid="muhurta-finder-fit" className={`shrink-0 text-sm font-bold ${item.fit === 'good' ? 'text-dj-good' : 'text-dj-accent'}`}>
                    {item.fit === 'good' ? L('ଆପଣଙ୍କ ପାଇଁ ଶୁଭ', 'आपके लिए शुभ', 'Good for you') : L('ମଧ୍ୟମ', 'मध्यम', 'Middling')}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold leading-snug">{item.tithiName[language]} · {item.nakshatraName[language]}</p>
              <p className="text-sm leading-snug text-dj-good">
                <span className="font-semibold">{L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time')}:</span> {goodTime(item)}
              </p>
              {item.rahuInside && <p className="text-sm leading-snug text-dj-bad">{leaveOutText(item)}</p>}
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
        {days.length > shown && (
          <button
            type="button"
            data-testid="muhurta-finder-more"
            onClick={() => setShown(shown + 12)}
            className="inline-flex min-h-[2.75rem] w-full items-center justify-center rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold text-dj-accent cursor-pointer"
          >
            {L(`ଆଉ ${formatNumber(days.length - shown)}ଟି ଦିନ ଦେଖନ୍ତୁ`, `${formatNumber(days.length - shown)} दिन और देखें`, `Show ${days.length - shown} more`)}
          </button>
        )}
        </>
      )}
      {!isTraditionEvent(eventType) && listNote}
      {ruleNote && <p data-testid="muhurta-finder-rule" className="text-xs leading-snug text-dj-muted">{ruleNote[language]}</p>}

      <BookScreen
        open={isCertOpen}
        onClose={closeCertificate}
        title={L('ମୁହୂର୍ତ୍ତ ପତ୍ର', 'मुहूर्त पत्र', 'Muhurta sheet')}
        subtitle={activeEventCard.label[language]}
        testId="muhurta-sheet"
        backKey="djMuhurtaSheet"
        pages={{
          total: 1,
          width: PUJA_CARD_W,
          height: PUJA_CARD_H,
          render: () => (sheetUrl ? <img src={sheetUrl} alt={L('ମୁହୂର୍ତ୍ତ ପତ୍ର', 'मुहूर्त पत्र', 'Muhurta sheet')} draggable={false} className="block h-full w-full" /> : <div className="h-full w-full bg-dj-surface-2" />),
          title: () => activeEventCard.label[language],
        }}
        notice={certError ? { good: false, text: certError } : null}
        actions={<CertificateActions busy={pdfBusy} allowed={certAccess.allowed} onSave={() => void exportCertificatePdf(false)} onShare={() => void exportCertificatePdf(true)} onPrint={handlePrintCertificate} />}
        panelLabel={L('ନାମ ଓ ରଙ୍ଗ', 'नाम व रंग', 'Name & colour')}
        panel={
          <CertificatePanel
            themes={PUJA_CARD_COLOURS.map((c) => ({ id: c.id, dot: COLOUR_DOTS[c.id], label: c.label[language] }))}
            theme={certTheme}
            onTheme={(id) => setCertTheme(id as PujaCardColour)}
            buy={
              !certAccess.allowed || certAccess.watermark
                ? { label: L(`ଛାପ ବିନା ${fmtSkuPrice('muhurta_cert_19')}`, `बिना छाप ${fmtSkuPrice('muhurta_cert_19')}`, `No stamp ${fmtSkuPrice('muhurta_cert_19')}`), onClick: () => void buyCleanCert19() }
                : undefined
            }
            pandit={
              allFree || panditQuota.hasUnlimited
                ? undefined
                : {
                    onClick: () => void entitlementService.purchasePlan('kundali_pandit_print_5'),
                    label:
                      panditQuota.remaining > 0
                        ? L(`ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)})`, `पंडित पैक (${formatNumber(panditQuota.remaining)})`, `Pandit (${panditQuota.remaining})`)
                        : L(`ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ୍ ${fmtSkuPrice('kundali_pandit_print_5')}`, `पंडित ५-प्रिंट ${fmtSkuPrice('kundali_pandit_print_5')}`, `Pandit 5-Pack ${fmtSkuPrice('kundali_pandit_print_5')}`),
                  }
            }
          >
            <input
              value={devoteeName}
              onChange={(e) => setDevoteeName(e.target.value)}
              placeholder={L('ନାମ (ପତ୍ରରେ ଲେଖାହେବ)', 'नाम (पत्र पर छपेगा)', 'Name (printed on the sheet)')}
              aria-label={L('ନାମ', 'नाम', 'Name')}
              className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base placeholder:text-dj-muted"
            />
          </CertificatePanel>
        }
      />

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
