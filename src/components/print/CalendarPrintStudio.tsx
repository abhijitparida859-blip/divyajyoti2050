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
import { PURCHASE_FAILED } from '../../core/commerce/billingBridge';
import { isAppAllFree } from '../../core/commerce/freeForNow';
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
import { SHOP_BACK_DESIGNS, emptyShop, isShopEmpty, loadPrintShops, savePrintShops, shopForMonth, type PrintShop, type ShopBackDesign } from '../../core/print/printShops';
import { localScriptFor } from '../../core/print/localScript';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { MAX_MONTH_INDEX, MIN_MONTH_INDEX, MONTH_NAMES, buildMonth, clampMonthIndex, monthIndex, monthOf, useCalendarMonths, type CalendarPlace, type MonthData } from '../calendar/calendarShared';
import { Segments, Stepper, cardClass, rowButtonClass } from '../calendar/calendarUi';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { SevaBadge } from '../layout/SevaIcons';
import { BookScreen } from '../book/BookScreen';
import { BottomSheet } from '../ui/BottomSheet';
import { DetailScreen } from '../ui/DetailScreen';
import { BigPage, PAGE_H, PAGE_W, PICTURE_BOX, PicturePage, pictureSafe, SLIPS_PER_PAGE, SlipsPage, type PrintOwner } from './CalendarPrintPages';
import { BackPage, CoverPage, NotesPage, YearGlancePage, coverBoxFor, type FamilyDate } from './CalendarPrintBook';
import { KIND_LABEL, loadTithiYaad, tithiYaadForYear } from '../../core/family/tithiYaad';
import { DesignSketch, OwnerCard, ShopBatchCard, Switch } from './PrintStudioParts';
import {
  BLEED_MM,
  MARK_ROOM_MM,
  PRINT_DESIGNS,
  PRINT_INKS,
  PRINT_PAPERS,
  PRINT_SHOW_KEYS,
  STATE_NEW_YEAR,
  REGION_INK,
  buildGlance,
  buildPrintMonth,
  defaultPrintYear,
  defaultShow,
  isNewYearDay,
  paperOf,
  printStyleFor,
  slipRows,
  suggestedDesign,
  type PrintDesignId,
  type PrintMonth,
  type PrintPaperId,
  type PrintShow,
  type PrintShowKey,
  type PrintYearStart,
} from './calendarPrint';
import { RegionalPage } from './CalendarPrintRegional';
import { AgentPage } from './CalendarPrintAgent';
import { capturePage } from '../../core/ui/capturePage';
import { birdScenePicture, cropPicture, loadImage, readPicture, toPaper } from './printPictures';
import { PhotoFocusCard } from './PhotoFocusCard';
import { CENTRE_FOCUS, findPhotoFocus, type PhotoFocus } from '../../core/photo/photoFocus';

type OwnerKind = PrintOwner['kind'];
type Action = 'save' | 'share' | 'print' | 'photo';
type Scope = 'month' | 'year';
/** One printed page: a month (or one sheet of daily slips) or one of the book's own pages. */
type Job = { kind: 'month'; i: number; sheet: number } | { kind: 'cover' | 'glance' | 'notes' | 'back' };
/** Designs with a picture of their own and a real small page on the design card. */
type PageDesign = 'regional' | 'agent' | 'picture' | 'big';
const isPageDesign = (d: PrintDesignId): d is PageDesign => d === 'regional' || d === 'agent' || d === 'picture' || d === 'big';
type Step = 'design' | 'owner' | 'content' | 'paper';
const STEPS: Step[] = ['design', 'owner', 'content', 'paper'];

const PREFS_KEY = 'divyajyoti_print_studio_v1';
const PAID_KEY = 'divyajyoti_print_paid_v1';

interface Prefs {
  ink: string;
  kind: OwnerKind;
  family: string;
  shopId: string;
  paper: PrintPaperId;
  /** Cut marks and 3 mm bleed for a print shop (PDF only). */
  marks: boolean;
  /** Where the 12 months of a year calendar start. */
  yearStart: PrintYearStart;
  /** Cover, year at a glance, notes and back page around the 12 months. */
  extras: boolean;
  /** What goes in the day boxes; a key not set takes the state style's own choice. */
  show: Partial<PrintShow>;
  /** Weekdays and month also in the state's own script. */
  local: boolean;
  /** १ २ ३ instead of 1 2 3 (Hindi / Odia). */
  localNums: boolean;
  /** The shop's back page in a 12-month book. */
  backDesign: ShopBackDesign;
}
const DEFAULT_PREFS: Prefs = { ink: '', kind: 'home', family: '', shopId: '', paper: 'a4', marks: false, yearStart: 'january', extras: true, show: {}, local: true, localNums: true, backDesign: 'year' };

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
    paper: PRINT_PAPERS.some((x) => x.id === p.paper) ? p.paper : 'a4',
    marks: p.marks === true,
    yearStart: (['january', 'chaitra', 'state'] as const).includes(p.yearStart) ? p.yearStart : 'january',
    extras: p.extras !== false,
    backDesign: SHOP_BACK_DESIGNS.includes(p.backDesign) ? p.backDesign : 'year',
    show: p.show && typeof p.show === 'object' ? Object.fromEntries(Object.entries(p.show).filter(([k, v]) => PRINT_SHOW_KEYS.includes(k as PrintShowKey) && typeof v === 'boolean')) : {},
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
const rgbOf = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16) || 0) as [number, number, number];
};
const grayOf = (hex: string): [number, number, number] => {
  const [r, g, b] = rgbOf(hex);
  const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  return [y, y, y];
};
/** Thin cut marks 3 mm outside each corner of the trimmed page (where a press cuts). */
export function drawCutMarks(doc: { setDrawColor: (r: number, g: number, b: number) => unknown; setLineWidth: (w: number) => unknown; line: (x1: number, y1: number, x2: number, y2: number) => unknown }, room: number, w: number, h: number): void {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.2);
  const gap = BLEED_MM;
  const len = room - gap - 1;
  for (const x of [room, room + w]) {
    for (const y of [room, room + h]) {
      const sx = x === room ? -1 : 1;
      const sy = y === room ? -1 : 1;
      doc.line(x + sx * gap, y, x + sx * (gap + len), y);
      doc.line(x, y + sy * gap, x, y + sy * (gap + len));
    }
  }
}

const Title: React.FC<{ icon: React.ComponentProps<typeof SevaBadge>['id']; children: React.ReactNode }> = ({ icon, children }) => (
  <h3 className="mb-2.5 flex items-center gap-2 text-base font-semibold">
    <SevaBadge id={icon} />
    {children}
  </h3>
);

export const CalendarPrintStudio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tNakshatra } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  useCommerce();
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
  /** Which page is on screen: the sheet of daily slips (one month) or the page of the year book. */
  const [part, setPart] = useState(0);
  const { year, month } = monthOf(index);
  const monthAt = useCalendarMonths(place, index);
  const [designPick, setDesignPick] = useState<PrintDesignId | null>(null);
  const suggested = suggestedDesign(stateEn);
  const printStyle = printStyleFor(stateEn);
  const design = designPick ?? suggested;
  const monthOnly = Boolean(PRINT_DESIGNS.find((d) => d.id === design)?.monthOnly);
  const [bookYear, setBookYear] = useState(() => Math.min(PANJIKA_MAX_YEAR, defaultPrintYear(today)));
  const pickScope = (s: Scope) => {
    setScope(s);
    setPart(0);
    if (s === 'month') setIndex(clampMonthIndex(monthIndex(today.getFullYear(), today.getMonth())));
    else setBookYear(Math.min(PANJIKA_MAX_YEAR, defaultPrintYear(today)));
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
  const showFor = (d: PrintDesignId): PrintShow => ({ ...defaultShow(printStyle, d), ...prefs.show });
  const show = showFor(design);
  const paper = paperOf(prefs.paper);
  const num = useCallback((n: number | string) => (prefs.localNums ? formatNumber(n) : String(n)), [prefs.localNums, formatNumber]);
  const [step, setStep] = useState<Step>('design');

  // ── Months that are not on screen (the book, the year page, the PDF) ──
  const builtRef = useRef<{ place: CalendarPlace; map: Map<number, MonthData> } | null>(null);
  const bookMonth = (i: number): MonthData => {
    const ready = monthAt(i);
    if (ready) return ready;
    if (builtRef.current?.place !== place) builtRef.current = { place, map: new Map() };
    const map = builtRef.current.map;
    const data = map.get(i) ?? buildMonth(place, i);
    map.set(i, data);
    return data;
  };

  // ── Where the 12 months start ──
  const newYear = STATE_NEW_YEAR[printStyle.id];
  const startKind = prefs.yearStart === 'chaitra' ? 'chaitra' : prefs.yearStart === 'state' ? newYear?.kind ?? 'chaitra' : null;
  const startIndex = useMemo(() => {
    if (!startKind || scope !== 'year') return monthIndex(bookYear, 0);
    // The month whose days hold the new year's day, found in the engine's own days
    const candidates = startKind === 'chaitra' ? [2, 3] : startKind === 'mesha' ? [3] : startKind === 'simha' ? [7, 8] : [9, 10];
    const last = MAX_MONTH_INDEX - 11;
    for (const m of candidates) {
      const i = monthIndex(bookYear, m);
      if (i > last) break;
      if (bookMonth(i).days.some((d) => isNewYearDay(d, startKind))) return i;
    }
    return Math.min(last, monthIndex(bookYear, candidates[0]));
    // bookMonth reads the place it was built for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startKind, bookYear, scope, place]);
  const crossesYear = scope === 'year' && monthOf(startIndex).month > 0;
  const yearLabel = crossesYear ? `${num(bookYear)}–${num(String((bookYear + 1) % 100).padStart(2, '0'))}` : num(scope === 'year' ? bookYear : year);
  const yearMonths = Array.from({ length: 12 }, (_, k) => startIndex + k);
  const extras = scope === 'year' && prefs.extras && isPageDesign(design);
  useEffect(() => {
    if (scope !== 'year') return;
    setIndex(startIndex);
    setPart(0);
  }, [scope, startIndex]);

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
  // While several shops' calendars are made one after another, the pages carry that shop
  const [batchShop, setBatchShop] = useState<PrintShop | null>(null);
  const activeShop = batchShop || shop;
  const owner: PrintOwner =
    prefs.kind === 'shop' ? { kind: 'shop', shop: activeShop || emptyShop('none') } : prefs.kind === 'blank' ? { kind: 'blank' } : { kind: 'home', family: prefs.family };
  /** A month page shows that month's own offer when the shop gave one. */
  const ownerForMonth = (month: number): PrintOwner => (owner.kind === 'shop' ? { kind: 'shop', shop: shopForMonth(owner.shop, month) } : owner);

  // ── Picture ──
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoSize, setPhotoSize] = useState({ w: 1, h: 1 });
  const [focus, setFocus] = useState<PhotoFocus>(CENTRE_FOCUS);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [looking, setLooking] = useState(false);
  const found = useRef<PhotoFocus>(CENTRE_FOCUS);
  const [cropped, setCropped] = useState<Record<string, string>>({});
  const coverBoxName = prefs.kind === 'home' ? 'coverHome' : prefs.kind === 'shop' ? 'coverShop' : 'cover';
  const coverBox = coverBoxFor(prefs.kind);
  const photoAsk = useRef(0);
  /** Reads the photo, then finds its faces (or its main part) once; the user can move it afterwards. */
  const takePhoto = async (file: File) => {
    const ask = ++photoAsk.current;
    try {
      const url = await readPicture(file, 2000);
      const img = await loadImage(url);
      if (ask !== photoAsk.current) return;
      setPhotoSize({ w: img.naturalWidth, h: img.naturalHeight });
      setPhotoZoom(1);
      setLooking(true);
      setFocus(CENTRE_FOCUS);
      setPhoto(url);
      const best = await findPhotoFocus(img);
      if (ask !== photoAsk.current) return;
      found.current = best;
      setFocus((now) => (now.kind === 'mine' ? now : best));
      setLooking(false);
    } catch {
      if (ask === photoAsk.current) setLooking(false);
      badPicture();
    }
  };
  const agentSides = `${owner.kind === 'shop' && owner.shop.logo ? 1 : 0}${owner.kind === 'shop' && owner.shop.photo ? 1 : 0}`;
  useEffect(() => {
    if (!photo) {
      setCropped({});
      return;
    }
    let live = true;
    const t = window.setTimeout(async () => {
      const cut = (box: keyof typeof PICTURE_BOX) => cropPicture(photo, PICTURE_BOX[box].w, PICTURE_BOX[box].h, focus, pictureSafe(box, owner), photoZoom);
      const [picture, big, regional, agent, cover] = await Promise.all([cut('picture'), cut('big'), cut('regional'), cut('agent'), cut(coverBoxName)]);
      if (live) setCropped({ picture, big, regional, agent, cover });
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // `owner` is new on every draw; of it only the shop's two side pictures matter here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, focus, photoZoom, coverBoxName, agentSides]);
  const pictureFor = (m: number, d: PrintDesignId = design): string => {
    if (!isPageDesign(d)) return '';
    if (photo) return cropped[d] || '';
    // The app's own drawing: the landscape of the reader's region, birds, and the month's season
    return birdScenePicture(printStyle.id, m, PICTURE_BOX[d].w, PICTURE_BOX[d].h);
  };
  const coverPicture = (m: number): string => (photo ? cropped.cover || '' : birdScenePicture(printStyle.id, m, coverBox.w, coverBox.h));

  // ── The family's Tithi dates (home calendars) ──
  const dailyPlace = useMemo(() => ({ lat: city.lat, lon: city.lon, stateEn, editionId: edition.id, name: { or: city.nameOr, hi: city.nameHi, en: city.nameEn } }), [city, stateEn, edition.id]);
  const wantFamily = prefs.kind === 'home' && show.family;
  const familyYears = scope === 'year' ? (crossesYear ? [bookYear, bookYear + 1] : [bookYear]) : [year];
  const familyKey = wantFamily ? `${dailyPlace.lat},${dailyPlace.lon},${dailyPlace.editionId}|${familyYears.join(',')}` : '';
  const [familyHits, setFamilyHits] = useState<{ key: string; list: { date: string; name: string; what: string }[] }>({ key: '', list: [] });
  useEffect(() => {
    if (!familyKey) return;
    const entries = loadTithiYaad();
    const jobs = familyYears.flatMap((y) => entries.map((e) => ({ y, e })));
    const list: { date: string; name: string; what: string }[] = [];
    let live = true;
    let k = 0;
    // One entry at a time: the engine reads a whole year for each
    const next = () => {
      if (!live) return;
      if (k >= jobs.length) {
        setFamilyHits({ key: familyKey, list: list.sort((a, b) => a.date.localeCompare(b.date)) });
        return;
      }
      const { y, e } = jobs[k++];
      for (const hit of tithiYaadForYear([e], y, dailyPlace)) {
        list.push({ date: hit.day.date, name: e.name, what: `${KIND_LABEL[e.kind][language]} · ${hit.day.tithi[language]}, ${hit.day.month[language]}${e.relation ? ` · ${e.relation}` : ''}` });
      }
      window.setTimeout(next, 0);
    };
    const t = window.setTimeout(next, 30);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // familyKey holds the place and the years
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyKey, language]);
  const family = familyHits.key === familyKey ? familyHits.list : [];
  const familyOf = (data: MonthData): Record<number, string[]> | undefined => {
    if (!wantFamily || !family.length) return undefined;
    const first = data.days[0];
    const prefix = `${first.gregorianYear}-${String(first.gregorianMonth + 1).padStart(2, '0')}-`;
    const out: Record<number, string[]> = {};
    for (const f of family) if (f.date.startsWith(prefix)) (out[Number(f.date.slice(8, 10))] ||= []).push(f.name);
    return out;
  };

  // ── One page ──
  const sheetsIn = (data: MonthData) => (design === 'daily' ? Math.ceil(data.days.length / SLIPS_PER_PAGE) : 1);
  const toPrintMonth = (data: MonthData): PrintMonth =>
    buildPrintMonth(data, { stateEn, language, num, tithiName: tTithiFromKey, nakshatraName: tNakshatra, useLocalScript: prefs.local, time: formatTime, family: familyOf(data) });
  const renderPage = (data: MonthData, sheet: number, d: PrintDesignId = design): React.ReactElement => {
    const at = monthOf(data.index);
    const owner = ownerForMonth(at.month);
    const m = toPrintMonth(data);
    if (d === 'daily') {
      const from = sheet * SLIPS_PER_PAGE;
      const slips = m.days.slice(from, from + SLIPS_PER_PAGE).map((day, i) => ({
        day,
        rows: slipRows(data.days[from + i], { language, time: formatTime, tithiName: tTithiFromKey, nakshatraName: tNakshatra }),
      }));
      return <SlipsPage m={m} slips={slips} ink={ink} lang={language} owner={owner} place={cityLabel} />;
    }
    if (d === 'regional') {
      return <RegionalPage m={m} ink={ink} lang={language} owner={owner} place={cityLabel} picture={pictureFor(at.month, d)} style={printStyle} show={showFor(d)} />;
    }
    if (d === 'agent') {
      return <AgentPage m={m} ink={ink} lang={language} owner={owner} place={cityLabel} picture={pictureFor(at.month, d)} style={printStyle} show={showFor(d)} />;
    }
    const Page = d === 'big' ? BigPage : PicturePage;
    return <Page m={m} ink={ink} lang={language} owner={owner} place={cityLabel} picture={pictureFor(at.month, d)} show={showFor(d)} />;
  };

  // ── The year on one page (built a month at a time, so the screen never stops) ──
  const glanceKey = extras ? JSON.stringify([place, startIndex, language, prefs.localNums, prefs.local]) : '';
  const glanceRef = useRef<{ key: string; months: PrintMonth[] }>({ key: '', months: [] });
  const [, glanceReady] = useState(0);
  useEffect(() => {
    if (!glanceKey || glanceRef.current.key === glanceKey) return;
    const months: PrintMonth[] = [];
    let live = true;
    let t = 0;
    const next = () => {
      if (!live) return;
      if (months.length === 12) {
        glanceRef.current = { key: glanceKey, months };
        glanceReady((n) => n + 1);
        return;
      }
      months.push(toPrintMonth(bookMonth(startIndex + months.length)));
      t = window.setTimeout(next, 0);
    };
    t = window.setTimeout(next, 60);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // glanceKey holds what the year page depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glanceKey]);
  /** The year page's months; `now` builds what is missing at once (for the PDF). */
  const glanceMonths = (now: boolean): PrintMonth[] | null => {
    if (glanceRef.current.key === glanceKey) return glanceRef.current.months;
    if (!now) return null;
    const months = yearMonths.map((i) => toPrintMonth(bookMonth(i)));
    glanceRef.current = { key: glanceKey, months };
    return months;
  };

  // ── Every page of this calendar ──
  const shown = monthAt(index);
  const sheets = shown ? sheetsIn(shown) : 1;
  const jobs: Job[] =
    scope === 'year'
      ? [
          ...(extras ? ([{ kind: 'cover' }, { kind: 'glance' }] as Job[]) : []),
          ...yearMonths.map((i): Job => ({ kind: 'month', i, sheet: 0 })),
          ...(extras ? ([{ kind: 'notes' }, { kind: 'back' }] as Job[]) : []),
        ]
      : Array.from({ length: sheets }, (_, sheet): Job => ({ kind: 'month', i: index, sheet }));
  const pos = Math.min(part, jobs.length - 1);
  const job = jobs[pos];
  // In a year book the month on screen follows the page
  useEffect(() => {
    if (job?.kind === 'month' && job.i !== index) setIndex(job.i);
  }, [job, index]);
  const familyList: FamilyDate[] = family.map((f) => {
    const [y, mo, d] = f.date.split('-').map(Number);
    return { when: `${num(d)} ${MONTH_NAMES[language][mo - 1]} ${num(y)}`, name: f.name, what: f.what };
  });
  const startNote = !startKind
    ? ''
    : startKind === 'chaitra'
      ? L('ଚୈତ୍ର ଶୁକ୍ଳ ପ୍ରତିପଦାରୁ', 'चैत्र शुक्ल प्रतिपदा से', 'from Chaitra Shukla Pratipada')
      : newYear
        ? L(`${newYear.name.or}ରୁ`, `${newYear.name.hi} से`, `from ${newYear.name.en}`)
        : '';
  const renderJob = (j: Job, now = false): React.ReactElement => {
    if (j.kind === 'month') return renderPage(bookMonth(j.i), j.sheet);
    if (j.kind === 'cover') {
      return <CoverPage ink={ink} lang={language} owner={owner} place={placeLabel} picture={coverPicture(monthOf(startIndex).month)} yearLabel={yearLabel} months={yearMonths.map((i) => MONTH_NAMES[language][monthOf(i).month])} span={startNote} />;
    }
    if (j.kind === 'glance') {
      const months = glanceMonths(now);
      if (!months) {
        return (
          <div style={{ width: PAGE_W, height: PAGE_H, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fffaf1', color: '#6b4a2a', fontSize: 22 }}>
            {L('ବର୍ଷର ପୃଷ୍ଠା ତିଆରି ହେଉଛି…', 'साल का पन्ना बन रहा है…', 'Making the year page…')}
          </div>
        );
      }
      return <YearGlancePage glance={buildGlance(months)} weekdays={months[0].weekdays} ink={ink} lang={language} place={placeLabel} yearLabel={yearLabel} />;
    }
    if (j.kind === 'notes') return <NotesPage ink={ink} lang={language} place={placeLabel} yearLabel={yearLabel} />;
    const backMonths = owner.kind === 'shop' && prefs.backDesign === 'year' ? glanceMonths(now) : null;
    return <BackPage ink={ink} lang={language} owner={owner} place={placeLabel} yearLabel={yearLabel} family={familyList} months={backMonths ? buildGlance(backMonths).months : []} weekdays={backMonths?.[0]?.weekdays} design={prefs.backDesign} />;
  };
  const jobTitle = (j: Job): string => {
    if (j.kind === 'month') {
      const at = monthOf(j.i);
      const head = `${MONTH_NAMES[language][at.month]} ${formatNumber(at.year)}`;
      if (design !== 'daily' || !shown) return head;
      return `${head} · ${formatNumber(j.sheet * SLIPS_PER_PAGE + 1)}–${formatNumber(Math.min((j.sheet + 1) * SLIPS_PER_PAGE, shown.days.length))}`;
    }
    if (j.kind === 'cover') return L('ମୁଖ ପୃଷ୍ଠା', 'मुखपृष्ठ', 'Front cover');
    if (j.kind === 'glance') return L('ବର୍ଷ ଏକ ନଜରରେ', 'साल एक नज़र में', 'Year at a glance');
    if (j.kind === 'notes') return L('ଟିପ୍ପଣୀ', 'नोट्स', 'Notes');
    return prefs.kind === 'shop' ? L('ଶେଷ ପୃଷ୍ଠା: ଦୋକାନ', 'आख़िरी पन्ना: दुकान', 'Back page: the shop') : L('ଶେଷ ପୃଷ୍ଠା: ପରିବାରର ତାରିଖ', 'आख़िरी पन्ना: परिवार की तारीख़ें', 'Back page: family dates');
  };

  const turn = (by: 1 | -1) => {
    if (pos + by >= 0 && pos + by < jobs.length) {
      setPart(pos + by);
      return;
    }
    if (scope === 'year') return;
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
  const monthTitle = `${MONTH_NAMES[language][month]} ${formatNumber(year)}`;
  const fitZoom = Math.min(1, stageW / PAGE_W);
  const zoom = large ? 1 : fitZoom;

  // ── The whole calendar as a book ──
  const [bookOpen, setBookOpen] = useState(false);
  const closeBook = useCallback(() => setBookOpen(false), []);
  const bookPages = {
    total: jobs.length,
    width: PAGE_W,
    height: PAGE_H,
    title: (i: number) => jobTitle(jobs[i]),
    render: (i: number) => (
      <div className="relative" style={{ filter: gray ? 'grayscale(1)' : undefined }}>
        {renderJob(jobs[i])}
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
  const keyFor = (s: PrintShop | undefined) => JSON.stringify([tier, prefs.kind === 'shop' ? s?.name.trim() ?? '' : '', city.id, stateEn, scope, scope === 'year' ? year : index]);
  const calendarKey = keyFor(shop);
  const isPaid = paid.includes(calendarKey);
  const canExport = isPaid || left > 0;
  const plan = CALENDAR_PRINT_PACKS[tier === 'business' ? 1 : 0];
  const price = formatNumber(formatPlanPrice(plan));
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
  const [capture, setCapture] = useState<Job | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [printImages, setPrintImages] = useState<string[]>([]);
  const sheetW = paper.w;
  const sheetH = paper.h;
  /** Pages that are coloured to their edge: their colour runs on into the bleed. */
  const edgeColour = (j: Job) => (j.kind === 'cover' || (j.kind === 'back' && prefs.kind === 'shop') ? ink.main : '');

  const makePages = async (shownOnly: boolean, each: (page: HTMLCanvasElement, j: Job) => void) => {
    const phone = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const scale = paper.w >= 297 && !phone ? 3.6 : paper.id === 'a5' ? 2.4 : 3;
    const list = shownOnly ? [job] : jobs;
    const total = list.length;
    let done = 0;
    setProgress({ done, total });
    for (const j of list) {
      if (j.kind === 'glance') glanceMonths(true);
      setCapture(j);
      await wait(80); // the page is drawn off-screen first
      await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
      const node = captureRef.current;
      if (!node) throw new Error('page');
      await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.decode().catch(() => undefined)));
      const raw = await capturePage(node, { scale, backgroundColor: '#ffffff', logging: false, useCORS: true });
      each(toPaper(raw, gray, sheetH / sheetW, edgeColour(j) || '#ffffff'), j);
      done += 1;
      setProgress({ done, total });
    }
  };

  const fileBase = (forShop: PrintShop | undefined = shop) => {
    const who = (prefs.kind === 'shop' && forShop?.name.trim() ? forShop.name : city.nameEn).replace(/\s*\(.*?\)/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
    const when = scope === 'year' ? `${bookYear}${crossesYear ? `-${String((bookYear + 1) % 100).padStart(2, '0')}` : ''}` : `${year}-${String(month + 1).padStart(2, '0')}`;
    return `Calendar-${who || 'DivyaJyoti'}-${when}${prefs.marks ? '-press' : ''}`;
  };

  /** The whole calendar as one PDF. */
  const buildPdf = async (): Promise<Blob> => {
    const { jsPDF } = await import('jspdf');
    // For a print shop: the page sits in a white border with cut marks at its corners
    const room = prefs.marks ? MARK_ROOM_MM : 0;
    const size: [number, number] = [sheetW + room * 2, sheetH + room * 2];
    const shape = 'portrait';
    const doc = new jsPDF({ orientation: shape, unit: 'mm', format: size, compress: true });
    let n = 0;
    await makePages(false, (p, j) => {
      if (n++) doc.addPage(size, shape);
      const colour = edgeColour(j);
      if (room && colour) {
        const [r, g, b] = gray ? grayOf(colour) : rgbOf(colour);
        doc.setFillColor(r, g, b);
        doc.rect(room - BLEED_MM, room - BLEED_MM, sheetW + BLEED_MM * 2, sheetH + BLEED_MM * 2, 'F');
      }
      doc.addImage(p.toDataURL('image/jpeg', 0.92), 'JPEG', room, room, sheetW, sheetH, undefined, 'FAST');
      if (room) drawCutMarks(doc, room, sheetW, sheetH);
    });
    return doc.output('blob') as Blob;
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
    const title = `${L('କ୍ୟାଲେଣ୍ଡର', 'कैलेंडर', 'Calendar')} ${scope === 'year' ? yearLabel : `${MONTH_NAMES[language][month]} ${formatNumber(year)}`}`;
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
      const blob = await buildPdf();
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
      setCapture(null);
      setProgress(null);
    }
  };

  // ── Many shops at once (a press or an agent): one PDF for each picked shop ──
  const [batchPicked, setBatchPicked] = useState<string[]>([]);
  const [batchAt, setBatchAt] = useState<{ done: number; total: number } | null>(null);
  const runBatch = async () => {
    if (progress || batchAt) return;
    const list = shops.filter((s) => batchPicked.includes(s.id) && !isShopEmpty(s));
    if (!list.length) return;
    // Each shop's calendar is one calendar, as when it is made on its own
    if (!quota.hasUnlimitedBusiness && list.filter((s) => !paid.includes(keyFor(s))).length > left) {
      setUnlockOpen(true);
      return;
    }
    setNotice(null);
    let made = 0;
    let paidNow = paid;
    try {
      for (const s of list) {
        setBatchAt({ done: made, total: list.length });
        setBatchShop(s);
        await wait(60); // the pages take this shop before they are drawn
        const blob = await buildPdf();
        await savePdfBlob(blob, `${fileBase(s)}.pdf`);
        const key = keyFor(s);
        if (!paidNow.includes(key)) {
          entitlementService.consumeCalendarPrintCredit(tier);
          paidNow = [...paidNow, key].slice(-60);
        }
        made += 1;
      }
      setNotice({ good: true, text: L(`${formatNumber(made)}ଟି PDF ସେଭ୍ ହେଲା।`, `${formatNumber(made)} PDF सेव हो गईं।`, `${formatNumber(made)} PDFs saved.`) });
    } catch {
      setNotice({
        good: false,
        text: L(
          `${formatNumber(made)}ଟି ହେଲା, ବାକି ହେଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।`,
          `${formatNumber(made)} बनीं, बाकी नहीं बनीं। फिर कोशिश करें।`,
          `${formatNumber(made)} made; the rest could not be made. Try again.`
        ),
      });
    } finally {
      setPaid(paidNow);
      writeJson(PAID_KEY, paidNow);
      setBatchShop(null);
      setBatchAt(null);
      setCapture(null);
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
      } else if (!res.cancelled && res.reason) {
        setUnlockOpen(false);
        setNotice({ good: false, text: PURCHASE_FAILED[res.reason][language] });
      }
    } finally {
      setBuying(false);
    }
  };
  const closeUnlock = useCallback(() => setUnlockOpen(false), []);
  useBackToClose(adOpen, 'djPrintAd', () => setAdOpen(false));

  const script = localScriptFor(stateEn, language);
  const stepName: Record<Step, string> = {
    design: L('ଡିଜାଇନ୍', 'डिज़ाइन', 'Design'),
    owner: L('କାହା ନାମ', 'किसका नाम', 'Name'),
    content: L('କ’ଣ ଛପିବ', 'क्या छपे', 'What to print'),
    paper: L('କାଗଜ', 'काग़ज़', 'Paper'),
  };
  const showName: Record<PrintShowKey, string> = {
    tithi: L('ତିଥି', 'तिथि', 'Tithi'),
    moon: L('ଚନ୍ଦ୍ରର ଆକାର', 'चाँद का आकार', 'Moon shape'),
    fest: L('ପର୍ବ ଓ ଛୁଟି', 'पर्व व छुट्टी', 'Festivals'),
    wedding: L('ବିବାହ ଓ ଗୃହ ପ୍ରବେଶ', 'विवाह व गृह प्रवेश', 'Wedding days'),
    family: L('ପରିବାରର ତିଥି', 'परिवार की तिथियाँ', 'Family dates'),
    nakshatra: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'),
    sun: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'),
    rahu: L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'),
  };
  /** Width of a design's small real page in the picker. */
  const thumbW = (id: PrintDesignId) => (id === 'regional' ? 150 : 112);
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
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
        {/* Preview */}
        <section data-testid="print-preview-card" className={cardClass}>
          <Stepper
            title={
              <>
                {job ? jobTitle(job) : ''}
                {jobs.length > 1 && (
                  <span className="block text-xs font-normal text-dj-muted">
                    {L('ପୃଷ୍ଠା', 'पन्ना', 'Page')} {formatNumber(pos + 1)} / {formatNumber(jobs.length)}
                  </span>
                )}
              </>
            }
            onPrev={() => turn(-1)}
            onNext={() => turn(1)}
            canPrev={pos > 0 || (scope === 'month' && index > MIN_MONTH_INDEX)}
            canNext={pos < jobs.length - 1 || (scope === 'month' && index < MAX_MONTH_INDEX)}
            prevLabel={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पन्ना', 'Previous page')}
            nextLabel={L('ପର ପୃଷ୍ଠା', 'अगला पन्ना', 'Next page')}
            testId="print-page"
          />
          <div ref={stageRef} className="relative mt-2.5">
            <div className={`rounded-lg border border-dj-line bg-white ${large ? 'max-h-[75vh] overflow-auto' : 'overflow-hidden'}`} data-testid="print-preview">
              <div className="mx-auto" style={{ width: PAGE_W, zoom, filter: gray ? 'grayscale(1)' : undefined }} aria-hidden="true">
                {job ? renderJob(job) : <div style={{ width: PAGE_W, height: PAGE_H }} />}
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
          {/* Four steps; a step that is not open stays in the page, hidden */}
          <nav data-testid="print-steps" aria-label={L('ଧାପ', 'चरण', 'Steps')} className="grid grid-cols-4 gap-1 rounded-2xl border border-dj-line bg-dj-surface-2 p-1">
            {STEPS.map((id, i) => (
              <button
                key={id}
                type="button"
                aria-current={step === id ? 'step' : undefined}
                data-testid={`print-step-${id}`}
                onClick={() => setStep(id)}
                className={`flex min-h-[3.25rem] min-w-0 flex-col items-center justify-center rounded-xl px-1 text-center leading-tight cursor-pointer ${step === id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text'}`}
              >
                <span className="text-xs font-bold">{formatNumber(i + 1)}</span>
                <span className="w-full truncate text-xs font-semibold">{stepName[id]}</span>
              </button>
            ))}
          </nav>

          {/* 1 · Design and colour */}
          <div hidden={step !== 'design'} className="space-y-3">
            <section data-testid="print-design-card" className={cardClass}>
              <Title icon="print">{L('ଡିଜାଇନ୍', 'डिज़ाइन', 'Design')}</Title>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {PRINT_DESIGNS.map((d) => {
                  const real = isPageDesign(d.id);
                  return (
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
                      {real && step === 'design' && shown ? (
                        <span data-testid={`print-thumb-${d.id}`} aria-hidden="true" className="block overflow-hidden rounded-md border border-dj-line bg-white" style={{ width: thumbW(d.id), height: Math.round(thumbW(d.id) * (PAGE_H / PAGE_W)) }}>
                          <span className="block" style={{ width: PAGE_W, zoom: thumbW(d.id) / PAGE_W }}>
                            {renderPage(shown, 0, d.id)}
                          </span>
                        </span>
                      ) : (
                        <DesignSketch id={d.id} color={ink.main} />
                      )}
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
                  );
                })}
              </div>
            </section>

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
              <p className="mt-1.5 text-sm text-dj-muted">{ink.name[language]}</p>
              {isPageDesign(design) && (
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
                        await takePhoto(file);
                      }}
                    />
                  </label>
                  {photo && (
                    <>
                      <PhotoFocusCard
                        language={language}
                        formatNumber={(n) => String(formatNumber(n))}
                        photo={photo}
                        size={photoSize}
                        focus={focus}
                        zoom={photoZoom}
                        busy={looking}
                        box={PICTURE_BOX[design]}
                        safe={pictureSafe(design, owner)}
                        onFocus={setFocus}
                        onZoom={setPhotoZoom}
                        onAuto={() => {
                          setFocus(found.current);
                          setPhotoZoom(1);
                        }}
                        buttonClass={rowButtonClass}
                      />
                      <button type="button" onClick={() => setPhoto(null)} className={`${rowButtonClass} w-full`}>
                        {L('ଆପ୍‌ର ଚିତ୍ର ରଖନ୍ତୁ', 'ऐप का चित्र रखें', 'Use the app’s picture')}
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* 2 · In whose name */}
          <div hidden={step !== 'owner'}>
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
              price={isAppAllFree() ? '' : price}
              title={<Title icon="family">{L('କାହା ନାମରେ?', 'किसके नाम से?', 'In whose name?')}</Title>}
            />
            {prefs.kind === 'shop' && (
              <ShopBatchCard
                language={language}
                formatNumber={formatNumber}
                shops={shops}
                picked={batchPicked}
                onPicked={setBatchPicked}
                onMake={() => void runBatch()}
                busy={Boolean(batchAt || progress)}
                progress={batchAt ? `${formatNumber(batchAt.done + 1)} / ${formatNumber(batchAt.total)}` : ''}
              />
            )}
          </div>

          {/* 3 · What goes on it */}
          <div hidden={step !== 'content'} className="space-y-3">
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
                    { id: 'year', label: L('୧୨ ମାସ', '१२ महीने', '12 months') },
                  ]}
                />
              )}
              {scope === 'year' && (
                <div className="mt-2.5 space-y-2.5">
                  <Stepper
                    title={
                      <>
                        {yearLabel}
                        <span className="block text-xs font-normal text-dj-muted">{`${MONTH_NAMES[language][monthOf(startIndex).month]} – ${MONTH_NAMES[language][monthOf(startIndex + 11).month]}`}</span>
                      </>
                    }
                    onPrev={() => setBookYear((y) => y - 1)}
                    onNext={() => setBookYear((y) => y + 1)}
                    canPrev={bookYear > PANJIKA_MIN_YEAR}
                    canNext={bookYear < PANJIKA_MAX_YEAR}
                    prevLabel={L('ପୂର୍ବ ବର୍ଷ', 'पिछला साल', 'Previous year')}
                    nextLabel={L('ପର ବର୍ଷ', 'अगला साल', 'Next year')}
                    testId="print-year"
                  />
                  <div>
                    <p className="mb-1 text-sm font-semibold">{L('ବର୍ଷ କେଉଁଠାରୁ ଆରମ୍ଭ', 'साल कहाँ से शुरू हो', 'Where the year starts')}</p>
                    <Segments<PrintYearStart>
                      label={L('ବର୍ଷ ଆରମ୍ଭ', 'साल की शुरुआत', 'Year start')}
                      testId="print-year-start"
                      value={prefs.yearStart === 'state' && !newYear ? 'chaitra' : prefs.yearStart}
                      onChange={(yearStart) => setPref({ yearStart })}
                      items={[
                        { id: 'january', label: L('ଜାନୁଆରୀ', 'जनवरी', 'January') },
                        { id: 'chaitra', label: L('ଚୈତ୍ର', 'चैत्र', 'Chaitra') },
                        ...(newYear ? [{ id: 'state' as const, label: newYear.name[language] }] : []),
                      ]}
                    />
                  </div>
                  {isPageDesign(design) && (
                    <Switch
                      testId="print-extras"
                      on={prefs.extras}
                      onChange={(extras) => setPref({ extras })}
                      label={L('ମୁଖ ପୃଷ୍ଠା ଓ ବର୍ଷ ପୃଷ୍ଠା', 'मुखपृष्ठ व साल का पन्ना', 'Cover and year page')}
                      note={L('ମୁଖ ପୃଷ୍ଠା, ବର୍ଷ ଏକ ନଜରରେ, ଟିପ୍ପଣୀ ଓ ଶେଷ ପୃଷ୍ଠା', 'मुखपृष्ठ, साल एक नज़र में, नोट्स और आख़िरी पन्ना', 'Cover, year at a glance, notes and a back page')}
                    />
                  )}
                  {extras && prefs.kind === 'shop' && (
                    <Segments<ShopBackDesign>
                      label={L('ଶେଷ ପୃଷ୍ଠାରେ କ’ଣ', 'आख़िरी पन्ने पर क्या', 'On the back page')}
                      testId="print-back-design"
                      value={prefs.backDesign}
                      onChange={(backDesign) => setPref({ backDesign })}
                      items={[
                        { id: 'year', label: L('୧୨ ମାସ', '१२ महीने', '12 months') },
                        { id: 'offer', label: L('ବଡ଼ ଅଫର୍', 'बड़ा ऑफ़र', 'Big offer') },
                        { id: 'services', label: L('ସେବା ତାଲିକା', 'सेवाओं की सूची', 'Services') },
                      ]}
                    />
                  )}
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

            {(design === 'regional' || design === 'agent') && (
              <section data-testid="print-show-card" className={cardClass}>
                <Title icon="calendar">{L('ଦିନ ଘରେ କ’ଣ ଛପିବ', 'दिन के खाने में क्या छपे', 'What goes in each day')}</Title>
                <div className="flex flex-wrap gap-2">
                  {PRINT_SHOW_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={show[k]}
                      data-testid={`print-show-${k}`}
                      onClick={() => setPref({ show: { ...prefs.show, [k]: !show[k] } })}
                      className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border-2 px-3 text-sm font-semibold cursor-pointer ${show[k] ? 'border-dj-accent bg-dj-accent/10 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-muted'}`}
                    >
                      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${show[k] ? 'bg-dj-accent' : 'bg-dj-line'}`} />
                      {showName[k]}
                    </button>
                  ))}
                </div>
                {show.family && prefs.kind === 'home' && (
                  <p className="mt-2 text-xs text-dj-muted" data-testid="print-family-note">
                    {family.length
                      ? L(`ପରିବାରର ${formatNumber(family.length)}ଟି ତିଥି ତାରିଖ ଛପିବ`, `परिवार की ${formatNumber(family.length)} तिथि-तारीख़ें छपेंगी`, `${family.length} family Tithi dates will be printed`)
                      : L('ପରିବାରର ତିଥି ତାରିଖ "ସେବା" ମେନୁର "ପରିବାରର ତିଥି"ରେ ଯୋଡ଼ନ୍ତୁ', 'परिवार की तिथि-तारीख़ें "सेवाएँ" मेनू के "परिवार की तिथियाँ" में जोड़ें', 'Add family Tithi dates under Services → Family Tithi dates')}
                  </p>
                )}
              </section>
            )}

            {(script || language !== 'en') && (
              <section className={cardClass}>
                <div className="divide-y divide-dj-line">
                  {script && (
                    <Switch
                      testId="print-local-script"
                      on={prefs.local}
                      onChange={(local) => setPref({ local })}
                      label={script.name}
                      note={L('ବାର ଓ ମାସର ନାମ ଏହି ଲିପିରେ ମଧ୍ୟ', 'वार और महीने के नाम इस लिपि में भी', 'Weekday and month names in this script too')}
                    />
                  )}
                  {language !== 'en' && (
                    <Switch testId="print-local-nums" on={prefs.localNums} onChange={(localNums) => setPref({ localNums })} label={L('ଅଙ୍କ ୧ ୨ ୩', 'अंक १ २ ३', '1 2 3')} note={L('ବନ୍ଦ କଲେ 1 2 3 ଛପିବ', 'बंद करने पर 1 2 3 छपेगा', '')} />
                  )}
                </div>
              </section>
            )}
          </div>

          {/* 4 · Paper */}
          <div hidden={step !== 'paper'} className="space-y-3">
            <section data-testid="print-paper-card" className={cardClass}>
              <Title icon="print">{L('କାଗଜ', 'काग़ज़', 'Paper')}</Title>
              <div role="radiogroup" aria-label={L('କାଗଜ', 'काग़ज़', 'Paper')} className="grid grid-cols-2 gap-2">
                {PRINT_PAPERS.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    role="radio"
                    aria-checked={paper.id === x.id}
                    data-testid={`print-paper-${x.id}`}
                    onClick={() => setPref({ paper: x.id })}
                    className={`flex min-h-[3.5rem] flex-col items-center justify-center rounded-2xl border-2 p-2 text-center cursor-pointer ${paper.id === x.id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'}`}
                  >
                    <span className="text-sm font-bold">{x.name[language]}</span>
                    <span className="text-xs text-dj-muted">{x.note[language]}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 divide-y divide-dj-line">
                <Switch
                  testId="print-marks"
                  on={prefs.marks}
                  onChange={(marks) => setPref({ marks })}
                  label={L('ପ୍ରେସ ପାଇଁ କଟିଂ ଚିହ୍ନ', 'प्रेस के लिए कटिंग निशान', 'Cut marks for a press')}
                  note={L('PDF ରେ କୋଣରେ ପତଳା ଗାର ଓ ୩ ମି.ମି. ବାହାର ଜାଗା; ଘର ପ୍ରିଣ୍ଟର ପାଇଁ ବନ୍ଦ ରଖନ୍ତୁ', 'PDF में कोनों पर पतली लाइनें और ३ मि.मी. बाहर की जगह; घर के प्रिंटर के लिए बंद रखें', 'Thin lines at the corners and 3 mm extra in the PDF; keep off for a home printer')}
                />
                <Switch testId="print-gray" on={gray} onChange={setGray} label={L('କଳା-ଧଳା', 'काला-सफ़ेद', 'Black and white')} note={L('ଶସ୍ତା ପ୍ରିଣ୍ଟ ପାଇଁ', 'सस्ते प्रिंट के लिए', 'For a cheaper print')} />
              </div>
            </section>
          </div>

          {step !== 'paper' && (
            <button type="button" data-testid="print-next-step" onClick={() => setStep(STEPS[STEPS.indexOf(step) + 1])} className={`${rowButtonClass} w-full`}>
              {L('ପରବର୍ତ୍ତୀ', 'आगे', 'Next')}: {stepName[STEPS[STEPS.indexOf(step) + 1]]}
            </button>
          )}
        </div>
      </div>

      <BookScreen
        open={bookOpen}
        onClose={closeBook}
        title={`${L('କ୍ୟାଲେଣ୍ଡର', 'कैलेंडर', 'Calendar')} ${scope === 'year' ? yearLabel : monthTitle}`}
        subtitle={placeLabel}
        testId="print-book"
        backKey="djPrintBook"
        pages={bookPages}
        onPage={setPart}
      />

      {/* The page being made into a picture, off-screen */}
      {capture &&
        createPortal(
          <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, zIndex: -1, pointerEvents: 'none' }}>
            <div ref={captureRef} style={{ width: PAGE_W }}>
              {renderJob(capture, true)}
            </div>
          </div>,
          document.body
        )}
      {/* What the printer gets (index.css shows only this while printing) */}
      {printImages.length > 0 &&
        createPortal(
          <div className="dj-print-sheets" aria-hidden="true">
            <style>{`@media print { @page { size: ${sheetW}mm ${sheetH}mm; margin: 0; } .dj-print-sheets img { width: ${sheetW}mm !important; height: ${sheetH - 0.5}mm !important; } }`}</style>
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
          {tier === 'personal' && scope === 'month' && (
            <button type="button" data-testid="print-watch-ad" onClick={() => setAdOpen(true)} className={`${actionClass} w-full border border-dj-line bg-dj-surface-2`}>
              {L('୧ଟି ବିଜ୍ଞାପନ ଦେଖି ଏହି ମାସର କ୍ୟାଲେଣ୍ଡର ମାଗଣା', '१ विज्ञापन देखकर इस महीने का कैलेंडर मुफ़्त', 'Watch 1 ad: the calendar of this month is free')}
            </button>
          )}
        </div>
      </BottomSheet>
      <RewardedAdModal
        open={adOpen}
        passKey="calendar_trial_print_1"
        rewardKind="one_item"
        rewardTitle={L('ଏହି ମାସର କ୍ୟାଲେଣ୍ଡର', 'इस महीने का कैलेंडर', 'The calendar of this month')}
        onClose={() => setAdOpen(false)}
        onUnlocked={() => {
          const next = [...paid, calendarKey].slice(-60);
          setPaid(next);
          writeJson(PAID_KEY, next);
          setAdOpen(false);
          setUnlockOpen(false);
          setNotice({ good: true, text: L('ଏହି ମାସର କ୍ୟାଲେଣ୍ଡର ଖୋଲିଗଲା। ଏବେ ସେଭ୍ କିମ୍ବା ପ୍ରିଣ୍ଟ କରନ୍ତୁ।', 'इस महीने का कैलेंडर खुल गया। अब सेव या प्रिंट करें।', 'The calendar of this month is open. Now save or print.') });
        }}
      />
    </DetailScreen>
  );
};

export default CalendarPrintStudio;
