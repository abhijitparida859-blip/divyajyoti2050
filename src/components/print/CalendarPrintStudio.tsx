// ============================================================================
//  PRINT CALENDAR — full screen, opened from any page with openPrintStudio()
//  One print credit = one calendar (a month or 12 months, for one name and place);
//  the same calendar can then be saved, shared and printed again without paying.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Download, ImagePlus, Loader2, MapPin, Printer, Share2, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { CALENDAR_PRINT_PACKS, formatPlanPrice, type CalendarPrintPackSku } from '../../core/commerce/plans';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { getSavedPanjikaEdition, getSavedUserLocation } from '../../core/geo/mobileLocationService';
import { savePdfBlob, sharePdfBlob, sharePosterImage, triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import {
  ALL_PANCHANG_EDITIONS,
  ODIA_PANJIKA_EDITIONS,
  ODIA_SOLAR_MONTHS,
  ODISHA_CITIES,
  PANJIKA_MAX_YEAR,
  PANJIKA_MIN_YEAR,
  formatCityWithState,
  getRecommendedPanjikaForState,
  getStateTrilingualName,
  inferStateFromLocation,
  isPanIndiaPanchangId,
  type OdishaCityLocation,
} from '../../core/panjika/odia_calendar_engine';
import { printStudioStart } from '../../core/ui/printStudio';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { emptyShop, isShopEmpty, loadPrintShops, savePrintShops, type PrintShop } from '../../core/print/printShops';
import { localScriptFor } from '../../core/print/localScript';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { OdiaPrintableWallCalendar, type CalendarPrintThemeId } from '../calendar/OdiaPrintableWallCalendar';
import { MAX_MONTH_INDEX, MIN_MONTH_INDEX, MONTH_NAMES, buildMonth, clampMonthIndex, monthIndex, monthOf, useCalendarMonths, type CalendarPlace, type MonthData } from '../calendar/calendarShared';
import { Segments, Stepper, cardClass, rowButtonClass } from '../calendar/calendarUi';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { SevaBadge } from '../layout/SevaIcons';
import { BookScreen } from '../book/BookScreen';
import { BottomSheet } from '../ui/BottomSheet';
import { DetailScreen } from '../ui/DetailScreen';
import { BigPage, NameBand, PAGE_H, PAGE_W, PICTURE_BOX, PicturePage, SLIPS_PER_PAGE, SlipsPage, type PrintOwner } from './CalendarPrintPages';
import { DesignSketch, OwnerCard, Switch } from './PrintStudioParts';
import { PRINT_DESIGNS, PRINT_INKS, buildPrintMonth, defaultPrintYear, printStyleFor, REGION_INK, slipRows, suggestedDesign, type PrintDesignId } from './calendarPrint';
import { RegionalPage } from './CalendarPrintRegional';
import { capturePage } from '../../core/ui/capturePage';
import { birdScenePicture, cropPicture, readPicture, toPaper } from './printPictures';

type OwnerKind = PrintOwner['kind'];
type Action = 'save' | 'share' | 'print' | 'photo';
type Scope = 'month' | 'year';

const PREFS_KEY = 'divyajyoti_print_studio_v1';
const PAID_KEY = 'divyajyoti_print_paid_v1';
const TABLE_W = 1150;
const TABLE_THEME: Record<string, CalendarPrintThemeId> = { sindoor: 'crimson_gold', neel: 'royal_indigo', tulsi: 'emerald_sandal', kesar: 'saffron_maroon', jamun: 'royal_plum' };

interface Prefs {
  ink: string;
  kind: OwnerKind;
  family: string;
  shopId: string;
  paper: 'a4' | 'a3';
  /** Weekdays and month also in the state's own script. */
  local: boolean;
  /** १ २ ३ instead of 1 2 3 (Hindi / Odia). */
  localNums: boolean;
}
const DEFAULT_PREFS: Prefs = { ink: '', kind: 'home', family: '', shopId: '', paper: 'a4', local: true, localNums: true };

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or full: the choice simply is not remembered */
  }
}
const loadPrefs = (): Prefs => {
  const p = { ...DEFAULT_PREFS, ...readJson<Partial<Prefs>>(PREFS_KEY, {}) };
  return {
    ...p,
    // '' = not chosen yet: the page takes its region's own colour (REGION_INK)
    ink: PRINT_INKS.some((i) => i.id === p.ink) ? p.ink : '',
    kind: ['home', 'shop', 'blank'].includes(p.kind) ? p.kind : 'home',
    paper: p.paper === 'a3' ? 'a3' : 'a4',
  };
};
/** The user's own tradition where it belongs to this state, else the state's usual one. */
const editionFor = (stateEn: string) => {
  const home = getSavedUserLocation();
  const saved = home && inferStateFromLocation(home) === stateEn ? getSavedPanjikaEdition() : null;
  const id: string = stateEn === 'Odisha' ? ODIA_PANJIKA_EDITIONS[0].id : saved && ALL_PANCHANG_EDITIONS.some((e) => e.id === saved && isPanIndiaPanchangId(e.id)) ? saved : getRecommendedPanjikaForState(stateEn);
  return ALL_PANCHANG_EDITIONS.find((e) => e.id === id) || ODIA_PANJIKA_EDITIONS[0];
};
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

const Title: React.FC<{ icon: React.ComponentProps<typeof SevaBadge>['id']; children: React.ReactNode }> = ({ icon, children }) => (
  <h3 className="mb-2.5 flex items-center gap-2 text-base font-semibold">
    <SevaBadge id={icon} />
    {children}
  </h3>
);

export const CalendarPrintStudio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tNakshatra } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const commerce = useCommerce();
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const badPicture = () => setNotice({ good: false, text: L('ଏହି ଫଟୋ ଖୋଲିଲା ନାହିଁ।', 'यह फ़ोटो नहीं खुली।', 'This picture could not be opened.') });

  // ── Place ──
  const [city, setCity] = useState<OdishaCityLocation>(() => getSavedUserLocation() || ODISHA_CITIES[0]);
  const [pickPlace, setPickPlace] = useState(false);
  const stateEn = useMemo(() => inferStateFromLocation(city), [city]);
  const edition = useMemo(() => editionFor(stateEn), [stateEn]);
  const place: CalendarPlace = useMemo(() => ({ lat: city.lat, lon: city.lon, editionId: edition.id, stateEn }), [city.lat, city.lon, edition.id, stateEn]);
  const cityLabel = L(city.nameOr, city.nameHi, city.nameEn);
  const placeLabel = formatCityWithState(cityLabel, getStateTrilingualName(stateEn)[language]);

  // ── What to print ──
  const today = useMemo(() => {
    const p = getIstCivilDateParts(new Date());
    return new Date(p.year, p.month, p.day);
  }, []);
  const [scope, setScope] = useState<Scope>('month');
  const [index, setIndex] = useState(() => clampMonthIndex(printStudioStart() ?? monthIndex(today.getFullYear(), today.getMonth())));
  const [part, setPart] = useState(0); // which sheet of daily slips
  const { year, month } = monthOf(index);
  const monthAt = useCalendarMonths(place, index);
  const [designPick, setDesignPick] = useState<PrintDesignId | null>(null);
  const suggested = suggestedDesign(stateEn);
  const printStyle = printStyleFor(stateEn);
  const design = designPick ?? suggested;
  const monthOnly = Boolean(PRINT_DESIGNS.find((d) => d.id === design)?.monthOnly);
  const pickScope = (s: Scope) => {
    setScope(s);
    setPart(0);
    setIndex(s === 'year' ? monthIndex(Math.min(PANJIKA_MAX_YEAR, defaultPrintYear(today)), 0) : clampMonthIndex(monthIndex(today.getFullYear(), today.getMonth())));
  };
  // Daily slips are made for one month at a time
  useEffect(() => {
    setPart(0);
    if (monthOnly) setScope('month');
  }, [monthOnly]);

  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const setPref = (patch: Partial<Prefs>) =>
    setPrefs((p) => {
      const next = { ...p, ...patch };
      writeJson(PREFS_KEY, next);
      return next;
    });
  const ink = PRINT_INKS.find((i) => i.id === prefs.ink) || PRINT_INKS.find((i) => i.id === REGION_INK[printStyle.id]) || PRINT_INKS[0];
  const [gray, setGray] = useState(false);

  // ── Names that go on the calendar ──
  const [shops, setShops] = useState<PrintShop[]>(loadPrintShops);
  const shop = shops.find((s) => s.id === prefs.shopId) || shops[0];
  const [editing, setEditing] = useState(false);
  const keepShops = (list: PrintShop[]) => {
    setShops(list);
    if (!savePrintShops(list)) {
      setNotice({ good: false, text: L('ଫୋନରେ ଜାଗା କମ୍; ଲୋଗୋ କିମ୍ବା ଫଟୋ ହଟାନ୍ତୁ।', 'फ़ोन में जगह कम है; लोगो या फ़ोटो हटाएँ।', 'No room left on the phone; remove a logo or photo.') });
    }
  };
  const addShop = () => {
    const fresh = emptyShop(`shop-${Date.now()}`);
    keepShops([...shops.filter((s) => !isShopEmpty(s)), fresh]);
    setPref({ shopId: fresh.id, kind: 'shop' });
    setEditing(true);
  };
  const owner: PrintOwner =
    prefs.kind === 'shop' ? { kind: 'shop', shop: shop || emptyShop('none') } : prefs.kind === 'blank' ? { kind: 'blank' } : { kind: 'home', family: prefs.family };

  // ── Picture ──
  const [photo, setPhoto] = useState<string | null>(null);
  const [focus, setFocus] = useState(0.35);
  const [cropped, setCropped] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!photo) {
      setCropped({});
      return;
    }
    let live = true;
    const t = window.setTimeout(async () => {
      const [picture, big, regional] = await Promise.all([
        cropPicture(photo, PICTURE_BOX.picture.w, PICTURE_BOX.picture.h, focus),
        cropPicture(photo, PICTURE_BOX.big.w, PICTURE_BOX.big.h, focus),
        cropPicture(photo, PICTURE_BOX.regional.w, PICTURE_BOX.regional.h, focus),
      ]);
      if (live) setCropped({ picture, big, regional });
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [photo, focus]);
  const pictureFor = (m: number): string => {
    if (design !== 'picture' && design !== 'big' && design !== 'regional') return '';
    if (photo) return cropped[design] || '';
    // The app's own drawing: the landscape of the reader's region, birds, and the month's season
    return birdScenePicture(printStyle.id, m, PICTURE_BOX[design].w, PICTURE_BOX[design].h);
  };

  // ── One page ──
  const num = useCallback((n: number | string) => (prefs.localNums ? formatNumber(n) : String(n)), [prefs.localNums, formatNumber]);
  const sheetsIn = (data: MonthData) => (design === 'daily' ? Math.ceil(data.days.length / SLIPS_PER_PAGE) : 1);
  const renderPage = (data: MonthData, sheet: number): React.ReactElement => {
    const at = monthOf(data.index);
    if (design === 'table') {
      return (
        <div style={{ width: TABLE_W, background: '#ffffff', padding: 8, boxSizing: 'border-box' }}>
          <OdiaPrintableWallCalendar
            embedded
            orientation="landscape"
            themeId={TABLE_THEME[ink.id]}
            currentYear={at.year}
            currentMonth={at.month}
            selectedCity={city}
            selectedPanjika={edition}
            monthDays={data.days}
            monthMuhurtas={data.muhurtas}
            primaryOdiaSolarMonth={data.days[14]?.odiaSolarMonth || ODIA_SOLAR_MONTHS[0]}
            language={language}
          />
          <div style={{ marginTop: 8 }}>
            <NameBand owner={owner} ink={ink} lang={language} height={104} width={TABLE_W - 16} />
          </div>
        </div>
      );
    }
    const m = buildPrintMonth(data, { stateEn, language, num, tithiName: tTithiFromKey, nakshatraName: tNakshatra, useLocalScript: prefs.local, time: formatTime });
    if (design === 'daily') {
      const from = sheet * SLIPS_PER_PAGE;
      const slips = m.days.slice(from, from + SLIPS_PER_PAGE).map((day, i) => ({
        day,
        rows: slipRows(data.days[from + i], { language, time: formatTime, tithiName: tTithiFromKey, nakshatraName: tNakshatra }),
      }));
      return <SlipsPage m={m} slips={slips} ink={ink} lang={language} owner={owner} place={cityLabel} />;
    }
    if (design === 'regional') {
      return <RegionalPage m={m} ink={ink} lang={language} owner={owner} place={cityLabel} picture={pictureFor(at.month)} style={printStyle} />;
    }
    const Page = design === 'big' ? BigPage : PicturePage;
    return <Page m={m} ink={ink} lang={language} owner={owner} place={cityLabel} picture={pictureFor(at.month)} />;
  };

  const shown = monthAt(index);
  const sheets = shown ? sheetsIn(shown) : 1;
  const sheetNo = Math.min(part, sheets - 1);
  const step = (by: 1 | -1) => {
    if (sheetNo + by >= 0 && sheetNo + by < sheets) {
      setPart(sheetNo + by);
      return;
    }
    setPart(0);
    setIndex((i) => clampMonthIndex(i + by));
  };

  // ── Preview size ──
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageW, setStageW] = useState(320);
  const [large, setLarge] = useState(false);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setStageW(Math.max(220, el.clientWidth - 2)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const natural = design === 'table' ? TABLE_W : PAGE_W;
  const monthTitle = `${MONTH_NAMES[language][month]} ${formatNumber(year)}`;
  const fitZoom = Math.min(1, stageW / natural);
  const zoom = large ? 1 : fitZoom;

  // ── The whole calendar as a book ──
  const [bookOpen, setBookOpen] = useState(false);
  const closeBook = useCallback(() => setBookOpen(false), []);
  const builtRef = useRef<{ place: CalendarPlace; map: Map<number, MonthData> } | null>(null);
  /** A month the book jumps to may not be ready yet. */
  const bookMonth = (i: number): MonthData => {
    const ready = monthAt(i);
    if (ready) return ready;
    if (builtRef.current?.place !== place) builtRef.current = { place, map: new Map() };
    const map = builtRef.current.map;
    const data = map.get(i) ?? buildMonth(place, i);
    map.set(i, data);
    return data;
  };
  const inYear = scope === 'year';
  const bookPages = {
    total: inYear ? 12 : sheets,
    width: natural,
    height: design === 'table' ? Math.round((TABLE_W * 210) / 297) : PAGE_H,
    title: (i: number) => (inYear ? `${MONTH_NAMES[language][i]} ${formatNumber(year)}` : `${monthTitle} · ${formatNumber(i * SLIPS_PER_PAGE + 1)}–${formatNumber(Math.min((i + 1) * SLIPS_PER_PAGE, shown?.days.length ?? 31))}`),
    render: (i: number) => (
      <div className="relative" style={{ filter: gray ? 'grayscale(1)' : undefined }}>
        {inYear ? renderPage(bookMonth(monthIndex(year, i)), 0) : shown && renderPage(shown, i)}
        {!canExport && sampleStamp}
      </div>
    ),
  };

  // ── Paying: one credit = one calendar ──
  const quota = entitlementService.getCalendarPrintQuota();
  const tier = prefs.kind === 'home' ? 'personal' : 'business';
  const left = quota.hasUnlimitedBusiness ? Infinity : tier === 'business' ? quota.businessRemaining : quota.personalRemaining;
  const [paid, setPaid] = useState<string[]>(() => {
    const list = readJson<unknown>(PAID_KEY, []);
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  });
  const calendarKey = JSON.stringify([tier, prefs.kind === 'shop' ? shop?.name.trim() ?? '' : '', city.id, stateEn, scope, scope === 'year' ? year : index]);
  const isPaid = paid.includes(calendarKey);
  const canExport = isPaid || left > 0;
  const plan = CALENDAR_PRINT_PACKS[tier === 'business' ? 1 : 0];
  const price = formatNumber(formatPlanPrice(plan, commerce.currency));
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [adOpen, setAdOpen] = useState(false);
  const [buying, setBuying] = useState(false);
  const spend = () => {
    if (isPaid) return;
    entitlementService.consumeCalendarPrintCredit(tier);
    const next = [...paid, calendarKey].slice(-60);
    setPaid(next);
    writeJson(PAID_KEY, next);
  };

  const sampleStamp = (
    <div data-testid="print-sample-stamp" aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around overflow-hidden">
      {[0, 1, 2].map((i) => (
        <span key={i} className="-rotate-[24deg] whitespace-nowrap text-3xl font-bold text-rose-900 opacity-20">
          {L('ନମୁନା · ଦିବ୍ୟଜ୍ୟୋତି', 'नमूना · दिव्यज्योति', 'SAMPLE · DivyaJyoti')}
        </span>
      ))}
    </div>
  );

  // ── Making the pages ──
  const captureRef = useRef<HTMLDivElement | null>(null);
  const [job, setJob] = useState<{ data: MonthData; sheet: number } | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [printImages, setPrintImages] = useState<string[]>([]);

  const makePages = async (shownOnly: boolean, each: (page: HTMLCanvasElement) => void) => {
    const phone = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const scale = (prefs.paper === 'a3' && !phone ? 3.6 : 3) * (design === 'table' ? 0.72 : 1);
    const list = scope === 'year' && !shownOnly ? Array.from({ length: 12 }, (_, i) => monthIndex(year, i)) : [index];
    const total = shownOnly ? 1 : list.length * sheets;
    let done = 0;
    setProgress({ done, total });
    for (const i of list) {
      const data = monthAt(i) ?? buildMonth(place, i);
      const from = shownOnly ? sheetNo : 0;
      const to = shownOnly ? sheetNo + 1 : sheetsIn(data);
      for (let s = from; s < to; s++) {
        setJob({ data, sheet: s });
        await wait(80); // the page is drawn off-screen first
        await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
        const node = captureRef.current;
        if (!node) throw new Error('page');
        await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.decode().catch(() => undefined)));
        const raw = await capturePage(node, { scale, backgroundColor: '#ffffff', logging: false, useCORS: true });
        each(toPaper(raw, gray, design === 'table'));
        done += 1;
        setProgress({ done, total });
      }
    }
  };

  const fileBase = () => {
    const who = (prefs.kind === 'shop' && shop?.name.trim() ? shop.name : city.nameEn).replace(/\s*\(.*?\)/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
    return `Calendar-${who || 'DivyaJyoti'}-${year}${scope === 'year' ? '' : `-${String(month + 1).padStart(2, '0')}`}`;
  };

  const run = async (action: Action) => {
    if (progress) return;
    if (!canExport) {
      setUnlockOpen(true);
      return;
    }
    setNotice(null);
    const done = (text: string) => {
      spend();
      setNotice({ good: true, text });
    };
    const title = `${L('କ୍ୟାଲେଣ୍ଡର', 'कैलेंडर', 'Calendar')} ${scope === 'year' ? '' : `${MONTH_NAMES[language][month]} `}${formatNumber(year)}`;
    const caption = `${title} — ${placeLabel}`;
    try {
      if (action === 'photo') {
        let url = '';
        await makePages(true, (p) => {
          url = p.toDataURL('image/png');
        });
        const res = await sharePosterImage({ dataUrl: url, fileName: `${fileBase()}.png`, title, caption });
        if (res !== 'cancelled') done(L('ଫଟୋ ପ୍ରସ୍ତୁତ।', 'फ़ोटो तैयार है।', 'The photo is ready.'));
        return;
      }
      if (action === 'print') {
        const images: string[] = [];
        await makePages(false, (p) => images.push(p.toDataURL('image/jpeg', 0.92)));
        setPrintImages(images);
        await wait(500); // the printer gets these pictures, so they must be in the page
        spend();
        triggerNativeOrBrowserPrint(fileBase(), () => window.print());
        return;
      }
      const { jsPDF } = await import('jspdf');
      const shape = design === 'table' ? 'landscape' : 'portrait';
      const doc = new jsPDF({ orientation: shape, unit: 'mm', format: prefs.paper, compress: true });
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      let n = 0;
      await makePages(false, (p) => {
        if (n++) doc.addPage(prefs.paper, shape);
        doc.addImage(p.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, ph, undefined, 'FAST');
      });
      const blob = doc.output('blob') as Blob;
      const fileName = `${fileBase()}.pdf`;
      if (action === 'share') {
        const res = await sharePdfBlob({ blob, fileName, title, caption });
        if (res !== 'cancelled') done(L('PDF ପ୍ରସ୍ତୁତ।', 'PDF तैयार है।', 'The PDF is ready.'));
      } else {
        await savePdfBlob(blob, fileName);
        done(L(`"${fileName}" ସେଭ୍ ହେଲା।`, `"${fileName}" सेव हो गई।`, `"${fileName}" saved.`));
      }
    } catch {
      setNotice({ good: false, text: L('ପୃଷ୍ଠା ତିଆରି ହେଲା ନାହିଁ; କିଛି କଟିନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'पन्ना नहीं बना; कुछ नहीं कटा। फिर कोशिश करें।', 'The page could not be made; nothing was used up. Try again.') });
    } finally {
      setJob(null);
      setProgress(null);
    }
  };

  const buy = async () => {
    setBuying(true);
    try {
      const res = await entitlementService.purchasePlan(plan.sku as CalendarPrintPackSku);
      if (res.success) {
        setUnlockOpen(false);
        setNotice({ good: true, text: L('୫ଟି କ୍ୟାଲେଣ୍ଡର ଯୋଡ଼ାଗଲା। ଏବେ ସେଭ୍ କିମ୍ବା ପ୍ରିଣ୍ଟ କରନ୍ତୁ।', '५ कैलेंडर जुड़ गए। अब सेव या प्रिंट करें।', '5 calendars added. Now save or print.') });
      }
    } finally {
      setBuying(false);
    }
  };
  const closeUnlock = useCallback(() => setUnlockOpen(false), []);
  useBackToClose(adOpen, 'djPrintAd', () => setAdOpen(false));

  const script = localScriptFor(stateEn, language);
  const actionClass = 'inline-flex min-h-[3rem] flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 text-sm font-semibold cursor-pointer active:scale-[0.98] disabled:opacity-60';

  return (
    <DetailScreen
      language={language}
      title={L('କ୍ୟାଲେଣ୍ଡର ଛାପନ୍ତୁ', 'कैलेंडर छापें', 'Print calendar')}
      subtitle={placeLabel}
      onClose={onClose}
      testId="print-studio"
      wide
      footer={
        <>
          {notice && (
            <p role="status" data-testid="print-notice" className={`mb-1.5 text-center text-sm font-semibold ${notice.good ? 'text-dj-good' : 'text-dj-bad'}`}>
              {notice.text}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" data-testid="print-save" disabled={Boolean(progress)} onClick={() => void run('save')} className={`${actionClass} bg-dj-accent text-dj-on-accent`}>
              {progress ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Download className="h-5 w-5 shrink-0" aria-hidden="true" />}
              {progress ? `${formatNumber(progress.done)} / ${formatNumber(progress.total)}` : L('PDF ସେଭ୍', 'PDF सेव', 'Save PDF')}
            </button>
            <button type="button" data-testid="print-share" disabled={Boolean(progress)} onClick={() => void run('share')} className={`${actionClass} border border-dj-line bg-dj-surface-2`}>
              <Share2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              {L('PDF ପଠାନ୍ତୁ', 'PDF भेजें', 'Send PDF')}
            </button>
            <button type="button" data-testid="print-now" disabled={Boolean(progress)} onClick={() => void run('print')} className={`${actionClass} border border-dj-line bg-dj-surface-2`}>
              <Printer className="h-5 w-5 shrink-0" aria-hidden="true" />
              {L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}
            </button>
          </div>
        </>
      }
    >
      <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
        {/* Preview */}
        <section data-testid="print-preview-card" className={cardClass}>
          <Stepper
            title={
              <>
                {monthTitle}
                {sheets > 1 && (
                  <span className="block text-xs font-normal text-dj-muted">
                    {L('ପୃଷ୍ଠା', 'पन्ना', 'Page')} {formatNumber(sheetNo + 1)} / {formatNumber(sheets)}
                  </span>
                )}
              </>
            }
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            canPrev={sheetNo > 0 || (scope === 'year' ? month > 0 : index > MIN_MONTH_INDEX)}
            canNext={sheetNo < sheets - 1 || (scope === 'year' ? month < 11 : index < MAX_MONTH_INDEX)}
            prevLabel={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पन्ना', 'Previous page')}
            nextLabel={L('ପର ପୃଷ୍ଠା', 'अगला पन्ना', 'Next page')}
            testId="print-page"
          />
          <div ref={stageRef} className="relative mt-2.5">
            <div className={`rounded-lg border border-dj-line bg-white ${large ? 'max-h-[75vh] overflow-auto' : 'overflow-hidden'}`} data-testid="print-preview">
              <div style={{ width: natural, zoom, filter: gray ? 'grayscale(1)' : undefined }} aria-hidden="true">
                {shown ? renderPage(shown, sheetNo) : <div style={{ width: natural, height: PAGE_H }} />}
              </div>
            </div>
            {!canExport && sampleStamp}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {bookPages.total > 1 && (
              <button type="button" data-testid="print-open-book" onClick={() => setBookOpen(true)} className={`${rowButtonClass} w-full`}>
                <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
                {L(`ବହି ଭଳି ଦେଖନ୍ତୁ (${formatNumber(bookPages.total)} ପୃଷ୍ଠା)`, `किताब की तरह देखें (${formatNumber(bookPages.total)} पन्ने)`, `See it as a book (${bookPages.total} pages)`)}
              </button>
            )}
            <button type="button" data-testid="print-zoom" onClick={() => setLarge((v) => !v)} className={`${rowButtonClass} flex-1`}>
              {large ? <ZoomOut className="h-5 w-5 shrink-0" aria-hidden="true" /> : <ZoomIn className="h-5 w-5 shrink-0" aria-hidden="true" />}
              {large ? L('ଛୋଟ କରନ୍ତୁ', 'छोटा करें', 'Fit') : L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'Look closer')}
            </button>
            <button type="button" data-testid="print-photo" disabled={Boolean(progress)} onClick={() => void run('photo')} className={`${rowButtonClass} flex-1`}>
              <Share2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              {L('ଫଟୋ ପଠାନ୍ତୁ', 'फ़ोटो भेजें', 'Send as photo')}
            </button>
          </div>
        </section>

        <div className="space-y-3">
          <OwnerCard
            language={language}
            formatNumber={formatNumber}
            kind={prefs.kind}
            onKind={(kind) => {
              if (kind === 'shop' && !shops.length) addShop();
              else setPref({ kind });
            }}
            family={prefs.family}
            onFamily={(family) => setPref({ family })}
            shops={shops}
            shop={shop}
            onPick={(shopId) => setPref({ shopId })}
            onAdd={addShop}
            onChange={(patch) => shop && keepShops(shops.map((s) => (s.id === shop.id ? { ...s, ...patch } : s)))}
            onDelete={() => {
              if (shop) keepShops(shops.filter((s) => s.id !== shop.id));
              setEditing(false);
            }}
            editing={editing}
            onEditing={setEditing}
            onBadPicture={badPicture}
            price={price}
            title={<Title icon="family">{L('କାହା ନାମରେ?', 'किसके नाम से?', 'In whose name?')}</Title>}
          />

          {/* Design */}
          <section data-testid="print-design-card" className={cardClass}>
            <Title icon="print">{L('ଡିଜାଇନ୍', 'डिज़ाइन', 'Design')}</Title>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
              {PRINT_DESIGNS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={design === d.id}
                  data-testid={`print-design-${d.id}`}
                  onClick={() => setDesignPick(d.id)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center cursor-pointer active:scale-[0.98] ${
                    d.id === 'regional' ? 'col-span-2 sm:col-span-4 lg:col-span-2' : ''
                  } ${design === d.id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'}`}
                >
                  <DesignSketch id={d.id} color={ink.main} />
                  <span className="text-sm font-semibold leading-tight">{d.id === 'regional' ? printStyle.name[language] : d.name[language]}</span>
                  <span className="text-xs leading-tight text-dj-muted" data-testid={d.id === 'regional' ? 'print-style-note' : undefined}>
                    {d.id === 'regional' ? printStyle.note[language] : d.note[language]}
                  </span>
                  {suggested === d.id && (
                    <span className="rounded-full border border-dj-good px-2 py-0.5 text-xs font-semibold text-dj-good">
                      {L('ଆପଣଙ୍କ ରାଜ୍ୟ ପାଇଁ', 'आपके राज्य के लिए', 'For your state')}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Month or year, and the place */}
          <section data-testid="print-scope-card" className={cardClass}>
            <Title icon="calendar">{L('କେତେ ମାସ?', 'कितने महीने?', 'How many months?')}</Title>
            {monthOnly ? (
              <p className="text-sm text-dj-muted">{L('ଏହି ଡିଜାଇନ୍ ଥରକେ ଗୋଟିଏ ମାସର ହୁଏ।', 'यह डिज़ाइन एक बार में एक महीने का बनता है।', 'This design is made one month at a time.')}</p>
            ) : (
              <Segments<Scope>
                label={L('କେତେ ମାସ', 'कितने महीने', 'How many months')}
                testId="print-scope"
                value={scope}
                onChange={pickScope}
                items={[
                  { id: 'month', label: L('୧ ମାସ', '१ महीना', '1 month') },
                  { id: 'year', label: L('ପୂରା ବର୍ଷ', 'पूरा साल', 'Full year') },
                ]}
              />
            )}
            {scope === 'year' && (
              <div className="mt-2.5">
                <Stepper
                  title={
                    <>
                      {formatNumber(year)}
                      <span className="block text-xs font-normal text-dj-muted">{L('୧୨ ପୃଷ୍ଠା', '१२ पन्ने', '12 pages')}</span>
                    </>
                  }
                  onPrev={() => setIndex(index - 12)}
                  onNext={() => setIndex(index + 12)}
                  canPrev={year > PANJIKA_MIN_YEAR}
                  canNext={year < PANJIKA_MAX_YEAR}
                  prevLabel={L('ପୂର୍ବ ବର୍ଷ', 'पिछला साल', 'Previous year')}
                  nextLabel={L('ପର ବର୍ଷ', 'अगला साल', 'Next year')}
                  testId="print-year"
                />
              </div>
            )}
            <button type="button" data-testid="print-place" onClick={() => setPickPlace(true)} className={`${rowButtonClass} mt-2.5 w-full !justify-start py-2 text-left`}>
              <MapPin className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {placeLabel}
                <span className="block text-xs font-normal text-dj-muted">
                  {L('ଅନ୍ୟ ସହର ବା ରାଜ୍ୟ ପାଇଁ ଛାପିବେ? ଏଠାରେ ବଦଳାନ୍ତୁ', 'दूसरे शहर या राज्य के लिए छापना है? यहाँ बदलें', 'Printing for another town or state? Change it here')}
                </span>
              </span>
            </button>
          </section>

          {/* Look */}
          <section data-testid="print-look-card" className={cardClass}>
            <Title icon="rashi">{L('ରଙ୍ଗ ଓ ଚିତ୍ର', 'रंग व चित्र', 'Colour & picture')}</Title>
            <div role="group" aria-label={L('ରଙ୍ଗ', 'रंग', 'Colour')} className="flex flex-wrap gap-2">
              {PRINT_INKS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={ink.id === i.id}
                  aria-label={i.name[language]}
                  data-testid={`print-ink-${i.id}`}
                  onClick={() => setPref({ ink: i.id })}
                  className={`h-12 w-12 rounded-full border-4 cursor-pointer ${ink.id === i.id ? 'border-dj-accent' : 'border-dj-surface-2'}`}
                  style={{ background: `linear-gradient(135deg, ${i.main} 62%, ${i.gold} 62%)` }}
                />
              ))}
            </div>
            {(design === 'picture' || design === 'big' || design === 'regional') && (
              <div className="mt-3 space-y-2">
                <label className={`${rowButtonClass} w-full py-2`}>
                  <ImagePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {photo ? L('ଅନ୍ୟ ଫଟୋ ବାଛନ୍ତୁ', 'दूसरी फ़ोटो चुनें', 'Pick another photo') : L('ନିଜ ଫଟୋ ଲଗାନ୍ତୁ: ଭଗବାନ, ପରିବାର, ଦୋକାନ', 'अपनी फ़ोटो लगाएँ: भगवान, परिवार, दुकान', 'Use your photo: deity, family, shop')}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    data-testid="print-own-photo"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        setPhoto(await readPicture(file, 2000));
                      } catch {
                        badPicture();
                      }
                    }}
                  />
                </label>
                {photo && (
                  <>
                    <label className="block text-sm font-semibold">
                      {L('ଫଟୋର କେଉଁ ଅଂଶ ଦେଖାଯିବ', 'फ़ोटो का कौन सा हिस्सा दिखे', 'Which part of the photo shows')}
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(focus * 100)}
                        data-testid="print-photo-focus"
                        onChange={(e) => setFocus(Number(e.target.value) / 100)}
                        className="h-11 w-full accent-[rgb(var(--dj-accent))]"
                      />
                    </label>
                    <button type="button" onClick={() => setPhoto(null)} className={`${rowButtonClass} w-full`}>
                      {L('ଆପ୍‌ର ଚିତ୍ର ରଖନ୍ତୁ', 'ऐप का चित्र रखें', 'Use the app’s picture')}
                    </button>
                  </>
                )}
              </div>
            )}
            <div className="mt-2 divide-y divide-dj-line">
              {script && design !== 'table' && (
                <Switch
                  testId="print-local-script"
                  on={prefs.local}
                  onChange={(local) => setPref({ local })}
                  label={script.name}
                  note={L('ବାର ଓ ମାସର ନାମ ଏହି ଲିପିରେ ମଧ୍ୟ', 'वार और महीने के नाम इस लिपि में भी', 'Weekday and month names in this script too')}
                />
              )}
              {language !== 'en' && design !== 'table' && (
                <Switch testId="print-local-nums" on={prefs.localNums} onChange={(localNums) => setPref({ localNums })} label={L('ଅଙ୍କ ୧ ୨ ୩', 'अंक १ २ ३', '1 2 3')} note={L('ବନ୍ଦ କଲେ 1 2 3 ଛପିବ', 'बंद करने पर 1 2 3 छपेगा', '')} />
              )}
              <Switch testId="print-gray" on={gray} onChange={setGray} label={L('କଳା-ଧଳା', 'काला-सफ़ेद', 'Black and white')} note={L('ଶସ୍ତା ପ୍ରିଣ୍ଟ ପାଇଁ', 'सस्ते प्रिंट के लिए', 'For a cheaper print')} />
              <Switch
                testId="print-a3"
                on={prefs.paper === 'a3'}
                onChange={(v) => setPref({ paper: v ? 'a3' : 'a4' })}
                label={L('ବଡ଼ କାଗଜର PDF (A3)', 'बड़े काग़ज़ की PDF (A3)', 'PDF for large paper (A3)')}
                note={L('A4 ର ଦୁଇଗୁଣ; ପ୍ରିଣ୍ଟ ଦୋକାନରେ ଛପାନ୍ତୁ', 'A4 से दुगुना; प्रिंट की दुकान पर छपवाएँ', 'Twice A4; have it printed at a print shop')}
              />
            </div>
          </section>
        </div>
      </div>

      <BookScreen
        open={bookOpen}
        onClose={closeBook}
        title={`${L('କ୍ୟାଲେଣ୍ଡର', 'कैलेंडर', 'Calendar')} ${inYear ? formatNumber(year) : monthTitle}`}
        subtitle={placeLabel}
        testId="print-book"
        backKey="djPrintBook"
        pages={bookPages}
        onPage={(i) => (inYear ? setIndex(monthIndex(year, i)) : setPart(i))}
      />

      {/* The page being made into a picture, off-screen */}
      {job &&
        createPortal(
          <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, zIndex: -1, pointerEvents: 'none' }}>
            <div ref={captureRef} style={{ width: natural }}>
              {renderPage(job.data, job.sheet)}
            </div>
          </div>,
          document.body
        )}
      {/* What the printer gets (index.css shows only this while printing) */}
      {printImages.length > 0 &&
        createPortal(
          <div className={`dj-print-sheets ${design === 'table' ? 'dj-print-wide' : ''}`} aria-hidden="true">
            <style>{`@media print { @page { size: A4 ${design === 'table' ? 'landscape' : 'portrait'}; margin: 0; } }`}</style>
            {printImages.map((src, i) => (
              <img key={i} src={src} alt="" />
            ))}
          </div>,
          document.body
        )}

      <AllIndiaLocationPickerModal
        open={pickPlace}
        onClose={() => setPickPlace(false)}
        language={language}
        currentLocation={city}
        allowGps={false}
        onSelectLocation={(loc) => {
          setCity(loc);
          setPickPlace(false);
        }}
      />

      <BottomSheet
        open={unlockOpen && !adOpen}
        onClose={closeUnlock}
        backKey="djPrintUnlock"
        title={tier === 'business' ? L('ନିଜ ନାମର କ୍ୟାଲେଣ୍ଡର', 'अपने नाम का कैलेंडर', 'Calendar in your name') : L('କ୍ୟାଲେଣ୍ଡର ନିଅନ୍ତୁ', 'कैलेंडर लें', 'Get the calendar')}
        closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
        testId="print-unlock"
      >
        <div className="space-y-2.5">
          <p className="text-sm">
            {L(
              'ଗୋଟିଏ କ୍ୟାଲେଣ୍ଡର (୧ ମାସ କିମ୍ବା ପୂରା ବର୍ଷ) କୁ PDF, ଫଟୋ ଓ ପ୍ରିଣ୍ଟରେ ଯେତେଥର ଇଚ୍ଛା ନେଇପାରିବେ। ଡିଜାଇନ୍ ଓ ରଙ୍ଗ ବଦଳାଇଲେ ପୁଣି ପଇସା ଲାଗିବ ନାହିଁ।',
              'एक कैलेंडर (१ महीना या पूरा साल) को PDF, फ़ोटो और प्रिंट में जितनी बार चाहें ले सकते हैं। डिज़ाइन और रंग बदलने पर दोबारा पैसे नहीं लगेंगे।',
              'One calendar (a month or the full year) can be taken as PDF, photo and print as often as you like. Changing its design or colours costs nothing more.'
            )}
          </p>
          <button type="button" data-testid="print-buy" disabled={buying} onClick={() => void buy()} className={`${actionClass} w-full bg-dj-accent text-dj-on-accent`}>
            {L(`${price} ରେ ୫ଟି କ୍ୟାଲେଣ୍ଡର`, `${price} में ५ कैलेंडर`, `5 calendars for ${price}`)}
          </button>
          {tier === 'personal' && (
            <button type="button" data-testid="print-watch-ad" onClick={() => setAdOpen(true)} className={`${actionClass} w-full border border-dj-line bg-dj-surface-2`}>
              {L('୧ଟି ବିଜ୍ଞାପନ ଦେଖି ୧ଟି କ୍ୟାଲେଣ୍ଡର ମାଗଣା', '१ विज्ञापन देखकर १ कैलेंडर मुफ़्त', 'Watch 1 ad for 1 free calendar')}
            </button>
          )}
        </div>
      </BottomSheet>
      <RewardedAdModal
        open={adOpen}
        passKey="calendar_trial_print_1"
        rewardKind="one_item"
        rewardTitle={L('୧ଟି କ୍ୟାଲେଣ୍ଡର ମାଗଣା', '१ कैलेंडर मुफ़्त', '1 free calendar')}
        onClose={() => setAdOpen(false)}
        onUnlocked={() => {
          entitlementService.grantRewardedTrialCalendarPrint();
          setAdOpen(false);
          setUnlockOpen(false);
          setNotice({ good: true, text: L('୧ଟି କ୍ୟାଲେଣ୍ଡର ମିଳିଲା। ଏବେ ସେଭ୍ କିମ୍ବା ପ୍ରିଣ୍ଟ କରନ୍ତୁ।', '१ कैलेंडर मिला। अब सेव या प्रिंट करें।', '1 calendar added. Now save or print.') });
        }}
      />
    </DetailScreen>
  );
};

export default CalendarPrintStudio;
