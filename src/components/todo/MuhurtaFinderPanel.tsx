// Finds days for one kind of work that suit the user's own Rashi and Nakshatra, with a one-page
// sheet to print or send. Used on the Calendar page and in the Planner.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n, VAARA_MAP } from '../../localization/i18n';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { useCommerce } from '../../core/commerce/useCommerce';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { entitlementService, MUHURTA_LONG_SCAN_AD } from '../../core/commerce/entitlementService';
import { NAKSHATRA_NAMES_TRILINGUAL, SIGN_NAMES_TRILINGUAL } from '../../core/jataka/jataka_localization';
import {
  MuhurtaEventType,
  MuhurtaRecommendation,
  findPersonalMuhurtas,
} from '../../core/muhurta/muhurta_finder_engine';
import { PUJA_CARD_COLOURS, PUJA_CARD_H, PUJA_CARD_W, type PujaCardColour } from '../../core/panjika/pujaCard';
import { renderMuhurtaSheet, type MuhurtaSheetInput } from '../../core/muhurta/muhurtaSheet';
import { getPreviewStampText } from '../../core/social/royalWishCatalog';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { useAdPdf } from '../commerce/useAdPdf';
import { hasSavedUserRashi, loadSavedUserRashiIndex } from '../../core/panjika/dailyRashiEngine';
import { resolveStateFromCoordinatesSync } from '../../core/panjika/indianStateFestivals';
import { isSimhasthaGuru, keepsSimhasthaGuru, SIMHASTHA_NOTE } from '../../core/panjika/samskaraMuhurta';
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
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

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
  const [scanDays, setScanDays] = useState<number>(30);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [certificateItem, setCertificateItem] = useState<MuhurtaRecommendation | null>(null);
  const [certTheme, setCertTheme] = useState<PujaCardColour>('kesar');
  const [sheetUrl, setSheetUrl] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [certError, setCertError] = useState('');
  /** The longer range the user asked for: it opens after one ad. */
  const [wantDays, setWantDays] = useState<number | null>(null);

  const canLongScan = allFree || entitlementService.canScanMuhurtaDays(90);

  const effectiveDays = scanDays > 30 && !canLongScan ? 30 : scanDays;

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

  /** Odisha: no wedding day while Guru is in Simha, so a short or empty list says why. */
  const simhastha = useMemo(
    () =>
      eventType === 'vivaha' &&
      keepsSimhasthaGuru(resolveStateFromCoordinatesSync(lat, lon)) &&
      [0, effectiveDays].some((d) => isSimhasthaGuru(startDateObj.getTime() + d * 86400000)),
    [eventType, startDateObj, effectiveDays, lat, lon]
  );

  const handleRangeClick = (days: number) => (days > 30 && !canLongScan ? setWantDays(days) : setScanDays(days));

  const activeBrand = entitlementService.getActiveAcharyaBranding();
  const acharyaBrand = activeBrand && printedBrand(activeBrand); // a pandit without a centre: the own name on top
  const activeEventCard = EVENT_CARDS.find((e) => e.id === eventType) || EVENT_CARDS[0];

  const certKey = certificateItem ? `${eventType}|${certificateItem.dateStr}|${devoteeName.trim().toLowerCase()}` : 'muhurta';
  const sheetTitle = L('ଶୁଭ ମୁହୂର୍ତ୍ତ ପତ୍ର (PDF)', 'शुभ मुहूर्त पत्र (PDF)', 'Muhurta sheet (PDF)');
  const { access: certAccess, guard: guardSheet, adWindow } = useAdPdf('muhurta', certKey, sheetTitle);
  /** The good time; past midnight with the date it ends on. */
  const goodTime = (item: MuhurtaRecommendation) =>
    fmtWin(item.auspiciousWindow) + (item.windowEndDate ? ` (${
          item.windowAfterMidnight
            ? L(`${formatNumber(item.windowEndDate)} ତାରିଖ`, `${formatNumber(item.windowEndDate)} तारीख`, `on date ${item.windowEndDate}`)
            : L(`${formatNumber(item.windowEndDate)} ତାରିଖରେ ଶେଷ`, `${formatNumber(item.windowEndDate)} तारीख को समाप्त`, `ends on date ${item.windowEndDate}`)
        })` : '');

  const fmtWin = (winStr: string) => {
    const parts = winStr.split('–').map(s => s.trim());
    if (parts.length === 2) return timeRange(formatTime(parts[0]), formatTime(parts[1]));
    return formatTime(winStr);
  };

  const exportCertificatePdf = async (shareAfter = false) => {
    if (!certificateItem || !sheet || pdfBusy) return;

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
    printImageDataUrl(sheetUrl, `DivyaJyoti-Muhurta-${certificateItem.dateStr}`, () => window.print());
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
            const isAdTier = d > 30 && !canLongScan;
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
                  {isAdTier && <Play className="h-3 w-3 text-dj-good" aria-hidden="true" />}
                  {formatNumber(d)} {L('ଦିନ', 'दिन', 'days')}
                </span>
                {isAdTier && <span className="text-[0.6875rem] font-normal text-dj-muted">{L('୧ ବିଜ୍ଞାପନ', '१ विज्ञापन', '1 ad')}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {simhastha && (
        <p data-testid="muhurta-finder-simhastha" className="rounded-2xl bg-dj-surface-2 p-3 text-sm leading-snug">{SIMHASTHA_NOTE[language]}</p>
      )}
      {result.candidates.length === 0 ? (
        <p data-testid="muhurta-finder-none" className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm leading-snug text-dj-muted">
          {L(
            `ଏହି ${formatNumber(effectiveDays)} ଦିନରେ ଏହି କାମ ପାଇଁ ଶୁଭ ଦିନ ମିଳିଲା ନାହିଁ। ଅନ୍ୟ ମାସ ବା ଅଧିକ ଦିନ ଦେଖନ୍ତୁ।`,
            `इन ${formatNumber(effectiveDays)} दिनों में इस काम के लिए शुभ दिन नहीं मिला। दूसरा महीना या ज़्यादा दिन देखें।`,
            `No good day for this work in these ${effectiveDays} days. Try another month or more days.`
          )}
        </p>
      ) : (
        <>
        <p className="text-sm text-dj-muted">{L('ସବୁଠୁ ଭଲ ଦିନ ଆଗରେ', 'सबसे अच्छे दिन पहले', 'Best days first')}</p>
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
        </>
      )}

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
        actions={<CertificateActions busy={pdfBusy} allowed={certAccess.allowed} onSave={() => guardSheet(() => void exportCertificatePdf(false))} onShare={() => guardSheet(() => void exportCertificatePdf(true))} onPrint={() => guardSheet(handlePrintCertificate)} />}
        panelLabel={L('ନାମ ଓ ରଙ୍ଗ', 'नाम व रंग', 'Name & colour')}
        panel={
          <CertificatePanel
            themes={PUJA_CARD_COLOURS.map((c) => ({ id: c.id, dot: COLOUR_DOTS[c.id], label: c.label[language] }))}
            theme={certTheme}
            onTheme={(id) => setCertTheme(id as PujaCardColour)}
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

      {adWindow}
      <RewardedAdModal
        open={wantDays !== null}
        passKey={MUHURTA_LONG_SCAN_AD}
        rewardTitle={L('ବର୍ଷ ଯାଏ ଶୁଭ ଦିନ ଖୋଜା', 'साल भर तक शुभ दिन की खोज', 'Search good days up to a year')}
        onClose={() => setWantDays(null)}
        onUnlocked={() => {
          if (wantDays) setScanDays(wantDays);
          setWantDays(null);
        }}
      />
    </section>
  );
};
