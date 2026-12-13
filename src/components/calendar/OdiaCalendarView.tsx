// ============================================================================
//  CALENDAR page — the month on top (a book: drag or tap to turn the page), the picked date in
//  short under it, then the festivals of the month and a tile for every other calendar feature.
//  One feature, one home: limbs, Choghadiya, Hora, Lagna and Navagraha live on the Panchang page
//  ("full Panchang of this day" opens it at the date); the city is changed in the top bar.
//  Parts: calendarShared (month data, filters, share texts), CalendarPageTurner, CalendarMonthPage,
//  CalendarDayCard, CalendarDayRows and one Calendar…Screen per tile.
// ============================================================================
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  ALL_PANCHANG_EDITIONS,
  calculateOdiaCalendarDay,
  formatCityWithState,
  getRecommendedPanjikaForState,
  getStateTrilingualName,
  inferStateFromLocation,
  isPanIndiaPanchangId,
  ODIA_PANJIKA_EDITIONS,
  ODIA_SOLAR_MONTHS,
  ODISHA_CITIES,
  PANJIKA_MAX_YEAR,
  PANJIKA_MIN_YEAR,
  type DynamicOdiaDayInfo,
  type OdishaCityLocation,
} from '../../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { extraVratsOf } from '../../core/panjika/monthlyVrats';
import { getIstCivilDateParts, getIstClockMinutes } from '../../core/astronomy/istTime';
import { isFirstLaunchSetupNeeded } from '../../core/ui/firstLaunch';
import { isAppTourDone } from '../../core/ui/appTour';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { getSavedPanjikaEdition, getSavedUserLocation, LOCATION_CHANGED_EVENT, PANJIKA_EDITION_CHANGED_EVENT } from '../../core/geo/mobileLocationService';
import { CALENDAR_AD_DELAY_MS, hasNativeAndroidAds, markCalendarSessionAdShown, shouldScheduleCalendarAd, showNativeInterstitialAdAsync } from '../../core/commerce/adManager';
import { isPageTurnSoundOn, playPageTurnSound, setPageTurnSoundOn } from '../../core/audio/pageTurnSound';
import { SHUBH_SANDESH_NAME } from '../../core/social/studioName';
import { requestPanjikaTarget } from '../../core/ui/panjikaTarget';
import { timeRange } from '../../core/ui/timeRange';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { LaunchSessionAdModal } from '../commerce/LaunchSessionAdModal';
import { TwinkleStars } from '../common/TwinkleStars';
import type { NavTab } from '../layout/NavigationBar';
import { SevaBadge, SevaIcon, type SevaIconId } from '../layout/SevaIcons';
import { BottomSheet } from '../ui/BottomSheet';
import { DetailScreen } from '../ui/DetailScreen';
import { CalendarDayCard } from './CalendarDayCard';
import { CalendarDayRows, daysFrom, type DayRow } from './CalendarDayRows';
import { CalendarMonthPage } from './CalendarMonthPage';
import { CalendarPageTurner, type CalendarPageTurnerHandle } from './CalendarPageTurner';
import { CelestialTithiOrbStage3D } from './CelestialPanchangaStage3D';
import { cardClass, Chips, rowButtonClass, SearchBox, Segments, Stepper } from './calendarUi';
import {
  addToCalendar,
  buildMonth,
  clampMonthIndex,
  clockMinutes,
  daysInMonth,
  festName,
  FILTERS,
  matchesFilter,
  MAX_MONTH_INDEX,
  MIN_MONTH_INDEX,
  MONTH_NAMES,
  monthIndex,
  monthOf,
  openWhatsApp,
  pickTri,
  solarDateLine,
  useCalendarMonths,
  type CalendarPlace,
  type DayFilter,
  type Tri,
} from './calendarShared';

const CalendarYearScreen = React.lazy(() => import('./CalendarYearScreen').then((m) => ({ default: m.CalendarYearScreen })));
const CalendarMuhurtaScreen = React.lazy(() => import('./CalendarMuhurtaScreen').then((m) => ({ default: m.CalendarMuhurtaScreen })));
const CalendarEclipseScreen = React.lazy(() => import('./CalendarEclipseScreen').then((m) => ({ default: m.CalendarEclipseScreen })));
const CalendarSrimandirScreen = React.lazy(() => import('./CalendarSrimandirScreen').then((m) => ({ default: m.CalendarSrimandirScreen })));
const CalendarGhataScreen = React.lazy(() => import('./CalendarGhataScreen').then((m) => ({ default: m.CalendarGhataScreen })));
const CalendarSankalpa = React.lazy(() => import('./CalendarPujaScreens').then((m) => ({ default: m.CalendarSankalpa })));
const CalendarStotras = React.lazy(() => import('./CalendarPujaScreens').then((m) => ({ default: m.CalendarStotras })));
const VedicTithiToolsSuite = React.lazy(() => import('./VedicTithiToolsSuite').then((m) => ({ default: m.VedicTithiToolsSuite })));
const MoonOrb3D = React.lazy(() => import('../home/MoonOrb3D').then((m) => ({ default: m.MoonOrb3D })));
const StatusStudio = React.lazy(() => import('../studio/StatusStudio').then((m) => ({ default: m.StatusStudio })));
const OdiaPrintableWallCalendar = React.lazy(() => import('./OdiaPrintableWallCalendar').then((m) => ({ default: m.OdiaPrintableWallCalendar })));

export interface OdiaCalendarViewProps {
  onNavigate?: (tab: NavTab) => void;
}

/** Topics with a full screen of their own. */
export type CalendarScreenId = 'year' | 'muhurta' | 'eclipse' | 'family' | 'puja' | 'srimandir' | 'ghata' | 'greeting' | 'moon';
type TileId = Exclude<CalendarScreenId, 'moon'> | 'print';
type ViewMode = 'month' | 'week' | 'list';
type PujaPart = 'sankalpa' | 'samagri' | 'stotra';

export const CALENDAR_TILES: ReadonlyArray<{ id: TileId; icon: SevaIconId; label: Tri; odishaOnly?: boolean }> = [
  { id: 'year', icon: 'festivals', label: { or: 'ବର୍ଷର ପର୍ବ', hi: 'साल के पर्व', en: 'Festivals of the year' } },
  { id: 'muhurta', icon: 'muhurat', label: { or: 'ବିବାହ ଓ ଗୃହପ୍ରବେଶ ଦିନ', hi: 'विवाह व गृह प्रवेश के दिन', en: 'Wedding & home days' } },
  { id: 'eclipse', icon: 'eclipse', label: { or: 'ଗ୍ରହଣ', hi: 'ग्रहण', en: 'Eclipses' } },
  { id: 'family', icon: 'family', label: { or: 'ଜନ୍ମତିଥି ଓ ଶ୍ରାଦ୍ଧ', hi: 'जन्मतिथि व श्राद्ध', en: 'Birth Tithi & Shraddha' } },
  { id: 'puja', icon: 'puja', label: { or: 'ପୂଜା ସହାୟକ', hi: 'पूजा गाइड', en: 'Puja guide' } },
  { id: 'srimandir', icon: 'temple', label: { or: 'ଶ୍ରୀମନ୍ଦିର', hi: 'श्रीमंदिर', en: 'Srimandir' }, odishaOnly: true },
  { id: 'ghata', icon: 'shield', label: { or: 'ଘାତ ଚକ୍ର', hi: 'घात चक्र', en: 'Ghata Chakra' } },
  { id: 'greeting', icon: 'status', label: SHUBH_SANDESH_NAME },
  { id: 'print', icon: 'print', label: { or: 'କ୍ୟାଲେଣ୍ଡର ଛାପନ୍ତୁ', hi: 'कैलेंडर छापें', en: 'Print calendar' } },
];

const param = (name: string): string | null =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(name);
const numParam = (name: string, min: number, max: number, fallback: number): number => {
  const raw = param(name);
  const n = raw === null || raw.trim() === '' ? NaN : Math.trunc(Number(raw));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
/** Old links: ?view=eclipses, ?tab=sankalpa … open the screen that has the topic now. */
const screenFromUrl = (): CalendarScreenId | null => {
  const view = param('view');
  const tab = param('tab');
  if (view === 'festivals') return 'year';
  if (view === 'muhurta') return 'muhurta';
  if (view === 'eclipses') return 'eclipse';
  if (view === 'srimandir') return 'srimandir';
  if (tab === 'sankalpa') return 'puja';
  if (tab === 'ghata') return 'ghata';
  return null;
};

const editionIdFor = (stateEn: string): string => {
  if (stateEn === 'Odisha') return ODIA_PANJIKA_EDITIONS[0].id;
  const saved = getSavedPanjikaEdition();
  const hit = saved ? ALL_PANCHANG_EDITIONS.find((e) => e.id === saved && isPanIndiaPanchangId(e.id)) : undefined;
  return hit ? hit.id : getRecommendedPanjikaForState(stateEn);
};
const todayInIndia = () => {
  const p = getIstCivilDateParts(new Date());
  return new Date(p.year, p.month, p.day);
};
const FIRST_ROWS = 5;

export const OdiaCalendarView: React.FC<OdiaCalendarViewProps> = ({ onNavigate }) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tNakshatra, tVaara } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const go = (tab: NavTab) => {
    if (onNavigate) onNavigate(tab);
    else if (typeof window !== 'undefined') window.location.hash = tab;
  };

  // ── Place (from the top bar) and tradition ──
  const [city, setCity] = useState<OdishaCityLocation>(() => getSavedUserLocation() || ODISHA_CITIES[0]);
  const stateEn = useMemo(() => inferStateFromLocation(city), [city]);
  const [editionId, setEditionId] = useState(() => editionIdFor(stateEn));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => {
      const loc = getSavedUserLocation();
      if (!loc) return;
      setCity((prev) => (prev.id === loc.id && prev.lat === loc.lat && prev.lon === loc.lon && inferStateFromLocation(prev) === inferStateFromLocation(loc) ? prev : loc));
      setEditionId(editionIdFor(inferStateFromLocation(loc)));
    };
    const events = [LOCATION_CHANGED_EVENT, PANJIKA_EDITION_CHANGED_EVENT, 'storage'];
    events.forEach((e) => window.addEventListener(e, sync));
    return () => events.forEach((e) => window.removeEventListener(e, sync));
  }, []);
  const isOdisha = stateEn === 'Odisha';
  const stateLabel = useMemo(() => getStateTrilingualName(stateEn), [stateEn]);
  const edition = ALL_PANCHANG_EDITIONS.find((e) => e.id === editionId) || ODIA_PANJIKA_EDITIONS[0];
  const place: CalendarPlace = useMemo(() => ({ lat: city.lat, lon: city.lon, editionId, stateEn }), [city.lat, city.lon, editionId, stateEn]);
  const cityLabel = L(city.nameOr, city.nameHi, city.nameEn);
  const placeLabel = formatCityWithState(cityLabel, stateLabel[language]);

  // ── Time ──
  const [now, setNow] = useState(() => new Date());
  useVisibilitySafeInterval(() => setNow(new Date()), 60000);
  const ist = getIstCivilDateParts(now);
  const today = useMemo(() => new Date(ist.year, ist.month, ist.day), [ist.year, ist.month, ist.day]);
  const todayIndex = monthIndex(ist.year, ist.month);

  // ── Month on screen and picked date (always a date of that month) ──
  const [index, setIndex] = useState(() =>
    monthIndex(numParam('year', PANJIKA_MIN_YEAR, PANJIKA_MAX_YEAR, today.getFullYear()), numParam('month', 0, 11, today.getMonth()))
  );
  const [day, setDay] = useState(() => (index === todayIndex ? today.getDate() : 1));
  const { year, month } = monthOf(index);
  const monthAt = useCalendarMonths(place, index);
  const data = monthAt(index);
  const picked = useMemo(() => new Date(year, month, Math.min(day, daysInMonth(year, month))), [year, month, day]);

  /** A turned page shows today, or the first day of the month. */
  const showMonth = useCallback(
    (next: number) => {
      const to = clampMonthIndex(next);
      const t = todayInIndia();
      setIndex(to);
      setDay(to === monthIndex(t.getFullYear(), t.getMonth()) ? t.getDate() : 1);
    },
    []
  );
  const showDate = useCallback((date: Date) => {
    setIndex(clampMonthIndex(monthIndex(date.getFullYear(), date.getMonth())));
    setDay(date.getDate());
  }, []);
  // Past midnight "today" moves on by itself, and the picked date with it if it was today.
  const lastToday = useRef(today);
  useEffect(() => {
    const before = lastToday.current;
    if (before === today) return;
    lastToday.current = today;
    if (daysFrom(before, picked) === 0) showDate(today);
  }, [today, picked, showDate]);

  const [view, setView] = useState<ViewMode>(() => (param('view') === 'week' ? 'week' : 'month'));
  const [filter, setFilter] = useState<DayFilter>('all');
  const [query, setQuery] = useState('');
  const [screen, setScreen] = useState<CalendarScreenId | null>(() => {
    const s = screenFromUrl();
    return s === 'srimandir' && !isOdisha ? null : s;
  });
  const [pujaPart, setPujaPart] = useState<PujaPart>(() => (param('sankalpaMode') === 'stotras' ? 'stotra' : 'sankalpa'));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [allMonthRows, setAllMonthRows] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isPageTurnSoundOn());
  const bookRef = useRef<CalendarPageTurnerHandle | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const closeScreen = useCallback(() => setScreen(null), []);
  useBackToClose(screen !== null, 'djCalendarScreen', closeScreen);
  useBackToClose(printOpen, 'djCalendarPrint', () => setPrintOpen(false));
  useEffect(() => {
    if (isOdisha) return;
    setScreen((s) => (s === 'srimandir' ? null : s));
    setFilter((f) => (f === 'besha' ? 'all' : f));
  }, [isOdisha]);
  useEffect(() => setAllMonthRows(false), [index]);

  // ── Short message at the bottom ──
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef(0);
  const say = useCallback((msg: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // Calendar's own ad: once a session for free users (not in PRO), never in the session of the first setup.
  const [adOpen, setAdOpen] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !shouldScheduleCalendarAd()) return;
    if (isFirstLaunchSetupNeeded() || !isAppTourDone()) {
      markCalendarSessionAdShown();
      return;
    }
    const timer = window.setTimeout(async () => {
      if (!shouldScheduleCalendarAd()) return;
      markCalendarSessionAdShown();
      if (hasNativeAndroidAds() || window.AndroidAdBridge?.showInterstitialAd) await showNativeInterstitialAdAsync('calendar_open');
      else setAdOpen(true);
    }, CALENDAR_AD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // ── The picked day ──
  const dayOf = useCallback(
    (date: Date): DayRow => {
      const m = monthAt(monthIndex(date.getFullYear(), date.getMonth()));
      const i = date.getDate() - 1;
      if (m) return { day: m.days[i], vrats: m.vrats[i] };
      const one = calculateOdiaCalendarDay(date, place.lat, place.lon, place.editionId, place.stateEn);
      return { day: one, vrats: extraVratsOf(one, place.lat, place.lon) };
    },
    [monthAt, place]
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chosen = useMemo(() => dayOf(picked), [picked, place, data]);
  const info = chosen.day;
  const isToday = daysFrom(today, picked) === 0;
  // After sunrise today shows the limbs of this moment; before sunrise it is still the day's own sunrise limbs.
  const liveNow = isToday && getIstClockMinutes(now) >= (clockMinutes(info.panjika.sunrise) ?? 360);
  const livePanjika = useMemo(() => (liveNow ? calculatePanjika(now, city.lat, city.lon) : null), [liveNow, now, city.lat, city.lon]);
  const panjika = livePanjika || info.panjika;

  const dateLabel = `${formatNumber(info.dayOfMonth)} ${MONTH_NAMES[language][info.gregorianMonth]} ${formatNumber(info.gregorianYear)}`;
  const dayLines = (): string[] => {
    const lines = [
      `${L('ତାରିଖ', 'तारीख', 'Date')}: ${dateLabel}, ${tVaara(info.panjika.vaara)}`,
      `${L('ମାସ', 'मास', 'Month')}: ${[solarDateLine(info, isOdisha, language, formatNumber), info.lunarMonthName[language]].filter(Boolean).join(' · ')}`,
      `${L('ତିଥି', 'तिथि', 'Tithi')}: ${tTithiFromKey(info.panjika.tithi.nameKey)}`,
      `${L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}: ${tNakshatra(info.panjika.nakshatra.nameKey)}`,
      `${L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}: ${formatTime(info.panjika.sunrise)} · ${L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')}: ${formatTime(info.panjika.sunset)}`,
    ];
    const abhijit = info.panjika.muhurtas.abhijit;
    if (abhijit.isAuspicious !== false) lines.push(`${L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित मुहूर्त', 'Abhijit Muhurta')}: ${timeRange(formatTime(abhijit.start), formatTime(abhijit.end))}`);
    const names = [...info.festivals.map((f) => festName(f, language)), ...chosen.vrats.map((v) => v.name[language])];
    if (names.length) lines.push(`${L('ପର୍ବ ଓ ବ୍ରତ', 'पर्व व व्रत', 'Festivals & vrats')}: ${names.join(', ')}`);
    if (isOdisha && info.jagannathBesha) lines.push(`${L('ଶ୍ରୀମନ୍ଦିର ବେଶ', 'श्रीमंदिर वेश', 'Srimandir Besha')}: ${info.jagannathBesha[language]}`);
    lines.push(`${L('ସ୍ଥାନ', 'स्थान', 'Place')}: ${placeLabel}`);
    return lines;
  };
  const brand = L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang');

  const openDate = (date: Date) => {
    setScreen(null);
    setView('month');
    showDate(date);
    say(`${formatNumber(date.getDate())} ${MONTH_NAMES[language][date.getMonth()]} ${formatNumber(date.getFullYear())}`);
    window.setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const pickRow = (d: DynamicOdiaDayInfo) => {
    showDate(d.date);
    window.setTimeout(() => document.getElementById('calendar-day')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };
  const openTile = (id: TileId) => {
    if (id === 'print') setPrintOpen(true);
    else setScreen(id);
  };
  const turn = (by: 1 | -1) => {
    if (view === 'week') showDate(new Date(picked.getFullYear(), picked.getMonth(), picked.getDate() + 7 * by));
    else if (view === 'month' && bookRef.current) bookRef.current[by === 1 ? 'next' : 'prev']();
    else showMonth(index + by);
  };
  const toToday = () => {
    if (view === 'month' && index !== todayIndex && bookRef.current) bookRef.current.jump(todayIndex);
    else showDate(today);
  };

  // ── Rows: week, month list, festivals of the month ──
  const weekRows = useMemo<DayRow[]>(() => {
    if (view !== 'week') return [];
    const start = new Date(picked.getFullYear(), picked.getMonth(), picked.getDate() - picked.getDay());
    return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
      .filter((d) => d.getFullYear() >= PANJIKA_MIN_YEAR && d.getFullYear() <= PANJIKA_MAX_YEAR)
      .map(dayOf);
  }, [view, picked, dayOf]);
  const monthRows: DayRow[] = data ? data.days.map((d, i) => ({ day: d, vrats: data.vrats[i] })) : [];
  const q = query.trim().toLowerCase();
  const listRows =
    view === 'list'
      ? monthRows.filter(({ day: d, vrats }) => {
          if (!matchesFilter(d, data, filter, isOdisha)) return false;
          if (!q) return true;
          return [
            ...d.festivals.flatMap((f) => [f.nameOr, f.nameHi, f.nameEn]),
            ...vrats.flatMap((v) => [v.name.or, v.name.hi, v.name.en]),
            tTithiFromKey(d.panjika.tithi.nameKey),
            tNakshatra(d.panjika.nakshatra.nameKey),
            tVaara(d.panjika.vaara),
          ].some((s) => s && s.toLowerCase().includes(q));
        })
      : [];
  const parvaRows = monthRows.filter((r) => (r.day.festivals.length > 0 || r.vrats.length > 0) && (index !== todayIndex || r.day.date >= today));
  const shownParva = allMonthRows ? parvaRows : parvaRows.slice(0, FIRST_ROWS);

  const monthTitle = `${MONTH_NAMES[language][month]} ${formatNumber(year)}`;
  const filterItems = useMemo(
    () => [
      { id: 'all' as DayFilter, label: L('ସବୁ', 'सभी', 'All') },
      ...FILTERS.filter((f) => isOdisha || !f.odishaOnly).map((f) => ({
        id: f.id,
        label: f.label[language],
        color: f.color,
        count: data ? formatNumber(data.days.filter((d) => matchesFilter(d, data, f.id, isOdisha)).length) : undefined,
      })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, isOdisha, language]
  );
  const todayDay = (i: number) => (i === todayIndex ? today.getDate() : 0);
  const selectOnPage = useCallback((d: number) => setDay(d), []);
  const renderPage = (i: number, live: boolean) => (
    <CalendarMonthPage
      index={i}
      data={monthAt(i)}
      isOdisha={isOdisha}
      filter={filter}
      selectedDay={live && i === index ? picked.getDate() : 0}
      todayDay={todayDay(i)}
      onSelect={selectOnPage}
      live={live}
    />
  );

  const screenTitle: Record<CalendarScreenId, string> = {
    year: L('ବର୍ଷର ପର୍ବ, ବ୍ରତ ଓ ଛୁଟି', 'साल के पर्व, व्रत व छुट्टियाँ', 'Festivals, vrats & holidays'),
    muhurta: L('ଶୁଭ କାମର ଦିନ', 'शुभ काम के दिन', 'Days for ceremonies'),
    eclipse: L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର ଗ୍ରହଣ', 'सूर्य व चंद्र ग्रहण', 'Solar & lunar eclipses'),
    family: L('ଜନ୍ମତିଥି ଓ ଶ୍ରାଦ୍ଧ', 'जन्मतिथि व श्राद्ध', 'Birth Tithi & Shraddha'),
    puja: L('ପୂଜା ସହାୟକ', 'पूजा गाइड', 'Puja guide'),
    srimandir: L('ପୁରୀ ଶ୍ରୀମନ୍ଦିର', 'पुरी श्रीमंदिर', 'Puri Srimandir'),
    ghata: L('ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ', 'घात चक्र व चंद्राष्टम', 'Ghata Chakra & Chandrashtama'),
    greeting: SHUBH_SANDESH_NAME[language],
    moon: L('ଚନ୍ଦ୍ର 3D ରେ', 'चंद्रमा 3D में', 'The Moon in 3D'),
  };
  const screenOfDay: ReadonlySet<CalendarScreenId> = new Set(['ghata', 'greeting', 'moon']);
  const suiteProps = {
    selectedDayInfo: info,
    cityLabel,
    stateLabel: stateLabel[language],
    stateEn,
    editionId,
    lat: city.lat,
    lon: city.lon,
    currentYear: year,
  };

  return (
    <div data-testid="calendar-page" className="text-dj-text">
      <div ref={topRef} className="flex scroll-mt-20 flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          {/* ── Month ── */}
          <section data-testid="calendar-month-card" className="dj-gloss order-1 rounded-3xl border border-dj-line bg-dj-surface p-2 sm:p-4 lg:order-none">
            <div className="mb-2 flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Segments
                  testId="calendar-view"
                  label={L('କିପରି ଦେଖିବେ', 'कैसे देखें', 'View')}
                  value={view}
                  onChange={setView}
                  items={[
                    { id: 'month', label: L('ମାସ', 'महीना', 'Month') },
                    { id: 'week', label: L('ସପ୍ତାହ', 'सप्ताह', 'Week') },
                    { id: 'list', label: L('ତାଲିକା', 'सूची', 'List') },
                  ]}
                />
              </div>
              <button
                type="button"
                data-testid="calendar-today-btn"
                onClick={toToday}
                disabled={isToday}
                className="min-h-[3.25rem] shrink-0 rounded-2xl border border-dj-good/60 bg-dj-good/10 px-3.5 text-sm font-bold text-dj-good cursor-pointer disabled:cursor-default disabled:opacity-50"
              >
                {L('ଆଜି', 'आज', 'Today')}
              </button>
            </div>

            <div className="relative">
              {view === 'month' ? (
                <CalendarPageTurner ref={bookRef} index={index} min={MIN_MONTH_INDEX} max={MAX_MONTH_INDEX} renderPage={renderPage} onIndexChange={showMonth} />
              ) : (
                <div className="flex min-h-[3.75rem] flex-col items-center justify-center px-12 text-center">
                  <span className="text-xl font-bold leading-tight text-dj-accent">{monthTitle}</span>
                  {view === 'week' && weekRows.length > 0 && (
                    <span className="text-xs text-dj-muted">
                      {formatNumber(weekRows[0].day.dayOfMonth)} {MONTH_NAMES[language][weekRows[0].day.gregorianMonth]} – {formatNumber(weekRows[weekRows.length - 1].day.dayOfMonth)} {MONTH_NAMES[language][weekRows[weekRows.length - 1].day.gregorianMonth]}
                    </span>
                  )}
                </div>
              )}
              <button
                type="button"
                data-testid="calendar-prev"
                onClick={() => turn(-1)}
                disabled={index <= MIN_MONTH_INDEX}
                aria-label={view === 'week' ? L('ପୂର୍ବ ସପ୍ତାହ', 'पिछला सप्ताह', 'Previous week') : L('ପୂର୍ବ ମାସ', 'पिछला महीना', 'Previous month')}
                className="absolute left-1 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-dj-line bg-dj-surface-2 cursor-pointer active:scale-95 disabled:opacity-30"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="calendar-pick-month"
                onClick={() => setPickerOpen(true)}
                aria-label={`${monthTitle}. ${L('ମାସ ଓ ବର୍ଷ ବାଛନ୍ତୁ', 'महीना व साल चुनें', 'Choose month and year')}`}
                className="absolute inset-x-14 top-1 z-10 flex h-[3.5rem] items-start justify-end rounded-2xl cursor-pointer"
              >
                <ChevronDown className="mt-2 h-5 w-5 text-dj-accent" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="calendar-next"
                onClick={() => turn(1)}
                disabled={index >= MAX_MONTH_INDEX}
                aria-label={view === 'week' ? L('ପର ସପ୍ତାହ', 'अगला सप्ताह', 'Next week') : L('ପରମାସ', 'अगला महीना', 'Next month')}
                className="absolute right-1 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-dj-line bg-dj-surface-2 cursor-pointer active:scale-95 disabled:opacity-30"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            {view === 'week' && <CalendarDayRows kind="days" testId="calendar-week" rows={weekRows} isOdisha={isOdisha} today={today} selected={picked} onSelect={pickRow} />}
            {view !== 'week' && (
              <div className="mt-2">
                <Chips scroll testId="calendar-filter" label={L('କ୍ୟାଲେଣ୍ଡରରେ କ’ଣ ଦେଖିବେ', 'कैलेंडर में क्या देखें', 'Show in the calendar')} value={filter} onChange={setFilter} items={filterItems} />
              </div>
            )}
            {view === 'list' && (
              <div className="mt-2 space-y-2">
                <SearchBox
                  testId="calendar-list-search"
                  value={query}
                  onChange={setQuery}
                  placeholder={L('ଏହି ମାସରେ ଖୋଜନ୍ତୁ: ପର୍ବ, ତିଥି, ବାର', 'इस महीने में खोजें: पर्व, तिथि, वार', 'Search this month: festival, Tithi, day')}
                  clearLabel={L('ଖୋଜା ହଟାନ୍ତୁ', 'खोज हटाएँ', 'Clear search')}
                />
                {!data ? (
                  <p className="animate-pulse rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଗଣନା ଚାଲିଛି…', 'गणना चल रही है…', 'Working out…')}</p>
                ) : listRows.length === 0 ? (
                  <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଏହି ମାସରେ ମିଳିଲା ନାହିଁ।', 'इस महीने में नहीं मिला।', 'Nothing in this month.')}</p>
                ) : (
                  <CalendarDayRows kind="days" testId="calendar-list" rows={listRows} isOdisha={isOdisha} today={today} selected={picked} onSelect={pickRow} />
                )}
              </div>
            )}
            <p data-testid="calendar-tradition" className="mt-2 px-1 text-center text-xs leading-snug text-dj-muted">
              {[info.regionalCalendar?.primaryEra?.[language], L(edition.nameOr, edition.nameHi, edition.nameEn), placeLabel].filter(Boolean).join(' · ')}
            </p>
          </section>

          {/* ── Festivals of the month ── */}
          <section data-testid="calendar-month-parva" className={`${cardClass} order-3 lg:order-none`}>
            <h3 className="mb-2 flex items-center gap-2 text-base font-semibold">
              <SevaBadge id="festivals" />
              {index === todayIndex
                ? L('ଏହି ମାସର ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'इस महीने के आने वाले पर्व व व्रत', 'Coming up this month')
                : L(`${MONTH_NAMES.or[month]}ର ପର୍ବ ଓ ବ୍ରତ`, `${MONTH_NAMES.hi[month]} के पर्व व व्रत`, `Festivals & vrats of ${MONTH_NAMES.en[month]}`)}
              <TwinkleStars seed={43} />
            </h3>
            {!data ? (
              <p className="animate-pulse rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଗଣନା ଚାଲିଛି…', 'गणना चल रही है…', 'Working out…')}</p>
            ) : shownParva.length === 0 ? (
              <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଏହି ମାସରେ ଆଉ କିଛି ବାକି ନାହିଁ।', 'इस महीने अब कुछ बाकी नहीं।', 'Nothing more this month.')}</p>
            ) : (
              <CalendarDayRows kind="parva" testId="calendar-month-festivals" rows={shownParva} isOdisha={isOdisha} today={today} selected={picked} onSelect={pickRow} />
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {!allMonthRows && parvaRows.length > FIRST_ROWS && (
                <button type="button" data-testid="calendar-month-more" onClick={() => setAllMonthRows(true)} className={`${rowButtonClass} flex-1`}>
                  {L(`ଆଉ ${formatNumber(parvaRows.length - FIRST_ROWS)} ଦିନ`, `${formatNumber(parvaRows.length - FIRST_ROWS)} दिन और`, `${parvaRows.length - FIRST_ROWS} more`)}
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button type="button" data-testid="calendar-open-year" onClick={() => setScreen('year')} className={`${rowButtonClass} flex-1 text-dj-accent`}>
                {L('ପୂରା ବର୍ଷ ଦେଖନ୍ତୁ', 'पूरा साल देखें', 'See the whole year')}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
          {/* ── Picked date ── */}
          <div id="calendar-day" className="order-2 scroll-mt-20 lg:order-none">
            <CalendarDayCard
              day={info}
              vrats={chosen.vrats}
              panjika={panjika}
              nowMs={liveNow ? now.getTime() : undefined}
              daysAway={daysFrom(today, picked)}
              isOdisha={isOdisha}
              onFullPanchang={() => {
                requestPanjikaTarget('day', info.dateStr);
                go('panjika');
              }}
              onMoon={() => setScreen('moon')}
              onWhatsApp={() => openWhatsApp(`${dayLines().join('\n')}\n\n— ${brand}`)}
              onAddToCalendar={() => {
                const first = info.festivals[0];
                const title = first ? festName(first, language) : chosen.vrats[0]?.name[language] || tTithiFromKey(info.panjika.tithi.nameKey);
                const how = addToCalendar(title, info.date, `${dayLines().join('\n')}\n${brand}`, placeLabel);
                say(how === 'google' ? L('Google Calendar ଖୋଲିଲା', 'Google Calendar खुला', 'Opened in Google Calendar') : L('କ୍ୟାଲେଣ୍ଡର ଫାଇଲ୍ ସେଭ୍ ହେଲା', 'कैलेंडर फ़ाइल सेव हुई', 'Calendar file saved'));
              }}
              onGreeting={() => setScreen('greeting')}
            />
          </div>

          {/* ── Everything else ── */}
          <section className={`${cardClass} order-4 lg:order-none`}>
            <h3 className="mb-2 flex items-center gap-2 text-base font-semibold">
              <SevaBadge id="calendar" />
              {L('କ୍ୟାଲେଣ୍ଡରର ଆଉ ସବୁ', 'कैलेंडर में और भी', 'More in the calendar')}
              <TwinkleStars seed={47} />
            </h3>
            <nav data-testid="calendar-tiles" aria-label={L('କ୍ୟାଲେଣ୍ଡରର ସବୁ ବିଷୟ', 'कैलेंडर की सभी चीज़ें', 'Everything in the Calendar')} className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
              {CALENDAR_TILES.filter((t) => isOdisha || !t.odishaOnly).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`calendar-tile-${t.id}`}
                  onClick={() => openTile(t.id)}
                  className="flex min-h-[5.5rem] flex-col items-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-1 py-2 text-center text-dj-text shadow-sm cursor-pointer active:scale-[0.97]"
                >
                  <span className="rounded-xl bg-[#fff1d6] p-1.5">
                    <SevaIcon id={t.icon} className="h-8 w-8" />
                  </span>
                  <span className="max-w-full break-words text-xs font-semibold leading-tight">{t.label[language]}</span>
                </button>
              ))}
            </nav>
          </section>

          <details data-testid="calendar-ui-disclaimer" className="order-5 rounded-2xl border border-dj-line bg-dj-surface px-3.5 py-1 text-sm text-dj-muted lg:order-none">
            <summary className="flex min-h-[2.75rem] cursor-pointer items-center font-semibold">{L('ଏହି କ୍ୟାଲେଣ୍ଡର ବିଷୟରେ', 'इस कैलेंडर के बारे में', 'About this calendar')}</summary>
            <p className="pb-2 leading-snug">
              {L(
                'ସବୁ ସମୟ, ତିଥି ଓ ପର୍ବ ଆପଣଙ୍କ ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟ ଓ ଲାହିଡ଼ୀ ଅୟନାଂଶରୁ ଏହି ଆପ୍ ନିଜେ ଗଣନା କରେ। ଅଞ୍ଚଳ ଓ ସମ୍ପ୍ରଦାୟ ଅନୁସାରେ କିଛି ବ୍ରତ-ପର୍ବ ଗୋଟିଏ ଦିନ ଆଗ-ପଛ ହୋଇପାରେ।',
                'सभी समय, तिथि और पर्व यह ऐप आपकी जगह के सूर्योदय और लाहिड़ी अयनांश से ख़ुद निकालता है। क्षेत्र और संप्रदाय के अनुसार कुछ व्रत-पर्व एक दिन आगे-पीछे हो सकते हैं।',
                'The app works out every time, Tithi and festival itself, from the sunrise of your place and the Lahiri ayanamsa. Some vrats and festivals can fall a day apart by region and tradition.'
              )}
            </p>
            <p className="pb-2 leading-snug">
              {L(
                'ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି କେବଳ ସୂଚନା ପାଇଁ: ରାଜ୍ୟ ସରକାର ଓ ନିଜ ବ୍ୟାଙ୍କର ତାଲିକା ଦେଖି ନିଶ୍ଚିତ କରନ୍ତୁ।',
                'सरकारी व बैंक छुट्टियाँ सिर्फ़ जानकारी के लिए हैं: राज्य सरकार और अपने बैंक की सूची से पक्का कर लें।',
                'Government and bank holidays are for information only: please confirm them with your state government and your bank.'
              )}
            </p>
          </details>
        </div>
      </div>

      {/* ── Month and year ── */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={L('ମାସ ଓ ବର୍ଷ ବାଛନ୍ତୁ', 'महीना व साल चुनें', 'Choose month and year')}
        closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
        testId="calendar-picker"
        backKey="djCalendarPicker"
      >
        <div className="space-y-3">
          <Stepper
            testId="calendar-picker-year"
            title={
              <select
                data-testid="calendar-year-select"
                value={year}
                aria-label={L('ବର୍ଷ', 'साल', 'Year')}
                onChange={(e) => showMonth(monthIndex(Number(e.target.value), month))}
                className="min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface px-3 text-base font-bold text-dj-accent"
              >
                {Array.from({ length: PANJIKA_MAX_YEAR - PANJIKA_MIN_YEAR + 1 }, (_, i) => PANJIKA_MIN_YEAR + i).map((y) => (
                  <option key={y} value={y}>{formatNumber(y)}</option>
                ))}
              </select>
            }
            prevLabel={L('ପୂର୍ବ ବର୍ଷ', 'पिछला साल', 'Previous year')}
            nextLabel={L('ପରବର୍ଷ', 'अगला साल', 'Next year')}
            canPrev={year > PANJIKA_MIN_YEAR}
            canNext={year < PANJIKA_MAX_YEAR}
            onPrev={() => showMonth(index - 12)}
            onNext={() => showMonth(index + 12)}
          />
          <div className="grid grid-cols-3 gap-2">
            {MONTH_NAMES[language].map((name, m) => (
              <button
                key={name}
                type="button"
                data-testid={`calendar-pick-${m}`}
                aria-pressed={m === month}
                onClick={() => {
                  setPickerOpen(false);
                  showMonth(monthIndex(year, m));
                }}
                className={`min-h-[3rem] rounded-2xl border px-1 text-sm font-semibold cursor-pointer ${m === month ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'}`}
              >
                {name}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="calendar-page-sound"
            aria-pressed={soundOn}
            onClick={() => {
              const on = !soundOn;
              setPageTurnSoundOn(on);
              setSoundOn(on);
              if (on) playPageTurnSound();
            }}
            className={`${rowButtonClass} w-full`}
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
            {soundOn ? L('ପୃଷ୍ଠା ଓଲଟାଇବା ଶବ୍ଦ: ଚାଲୁ', 'पन्ना पलटने की आवाज़: चालू', 'Page-turn sound: on') : L('ପୃଷ୍ଠା ଓଲଟାଇବା ଶବ୍ଦ: ବନ୍ଦ', 'पन्ना पलटने की आवाज़: बंद', 'Page-turn sound: off')}
          </button>
        </div>
      </BottomSheet>

      {/* ── Screens of the tiles ── */}
      {screen && (
        <DetailScreen
          language={language}
          title={screenTitle[screen]}
          subtitle={screenOfDay.has(screen) || (screen === 'puja' && pujaPart === 'sankalpa') ? `${dateLabel} · ${cityLabel}` : placeLabel}
          onClose={closeScreen}
          testId={`calendar-screen-${screen}`}
        >
          <Suspense fallback={<p className="animate-pulse rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">{L('ଖୋଲୁଛି…', 'खुल रहा है…', 'Opening…')}</p>}>
            {screen === 'year' && <CalendarYearScreen place={place} year={year} today={today} isOdisha={isOdisha} onSelect={(d) => openDate(d.date)} />}
            {screen === 'muhurta' && (
              <CalendarMuhurtaScreen place={place} placeLabel={placeLabel} index={index} monthAt={monthAt} today={today} onSelectDate={openDate} onOpenMilan={() => go('milan')} />
            )}
            {screen === 'eclipse' && <CalendarEclipseScreen place={place} placeLabel={placeLabel} year={year} today={today} onSelectDate={openDate} />}
            {screen === 'srimandir' && isOdisha && (
              <CalendarSrimandirScreen place={place} year={year} initialPart={(['niti', 'bhoga', 'besha'] as const).find((p) => p === param('srimandirTab'))} onSelectDate={openDate} />
            )}
            {screen === 'ghata' && <CalendarGhataScreen day={info} isToday={isToday} isOdisha={isOdisha} />}
            {screen === 'family' && (
              <VedicTithiToolsSuite {...suiteProps} controlledTool="tithi_calc" onJumpToDate={(y, m, d) => openDate(new Date(y, m, d))} />
            )}
            {screen === 'greeting' && (
              <StatusStudio
                selectedDayInfo={info}
                cityLabel={cityLabel}
                stateLabel={stateLabel[language]}
                stateEn={stateEn}
                editionId={editionId}
                lat={city.lat}
                lon={city.lon}
                formattedDateLabel={dateLabel}
                host="sheet"
              />
            )}
            {screen === 'moon' && (
              <div className="space-y-3">
                <MoonOrb3D
                  panjika={info.panjika}
                  selectedDate={`${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, '0')}-${String(picked.getDate()).padStart(2, '0')}`}
                  latitude={city.lat}
                  longitude={city.lon}
                  syncedLivePanjika={isToday && livePanjika ? livePanjika : undefined}
                  syncedLiveNow={isToday ? now : undefined}
                />
                <div className="dj-stage overflow-hidden rounded-3xl p-2">
                <CelestialTithiOrbStage3D dayInfo={info} livePanjika={livePanjika} isToday={isToday} language={language} formatNumber={formatNumber} tTithiFromKey={tTithiFromKey} />
                </div>
              </div>
            )}
            {screen === 'puja' && (
              <>
                <Segments
                  testId="puja-part"
                  label={L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}
                  value={pujaPart}
                  onChange={setPujaPart}
                  items={[
                    { id: 'sankalpa', label: L('ସଙ୍କଳ୍ପ', 'संकल्प', 'Sankalpa') },
                    { id: 'samagri', label: L('ପୂଜା ସାମଗ୍ରୀ', 'पूजा सामग्री', 'Puja items') },
                    { id: 'stotra', label: L('ସ୍ତୋତ୍ର', 'स्तोत्र', 'Stotras') },
                  ]}
                />
                {pujaPart === 'sankalpa' && <CalendarSankalpa day={info} city={city} isToday={isToday} isOdisha={isOdisha} onToast={say} />}
                {pujaPart === 'samagri' && <VedicTithiToolsSuite {...suiteProps} controlledTool="puja_kit" />}
                {pujaPart === 'stotra' && <CalendarStotras isOdisha={isOdisha} onOpenMala={() => go('mala')} />}
              </>
            )}
          </Suspense>
        </DetailScreen>
      )}

      {printOpen && (
        <Suspense fallback={null}>
          <PrintCalendar place={place} index={index} data={data} city={city} edition={edition} language={language} onClose={() => setPrintOpen(false)} />
        </Suspense>
      )}

      {toast && (
        <div role="status" data-testid="calendar-toast" className="fixed inset-x-0 bottom-[calc(var(--dj-bottom-nav-h,4.5rem)+0.75rem)] z-[10060] flex justify-center px-4 pointer-events-none">
          <span className="rounded-full bg-dj-text px-4 py-2.5 text-center text-sm font-semibold text-dj-bg shadow-xl">{toast}</span>
        </div>
      )}
      {adOpen && <LaunchSessionAdModal open={adOpen} onClose={() => setAdOpen(false)} />}
    </div>
  );
};

/** The printable wall calendar; it has its own window, so it only gets the month's data here. */
const PrintCalendar: React.FC<{
  place: CalendarPlace;
  index: number;
  data: ReturnType<typeof buildMonth> | undefined;
  city: OdishaCityLocation;
  edition: (typeof ALL_PANCHANG_EDITIONS)[number];
  language: 'or' | 'hi' | 'en';
  onClose: () => void;
}> = ({ place, index, data, city, edition, language, onClose }) => {
  const ready = useMemo(() => data || buildMonth(place, index), [data, place, index]);
  const [orientation, setOrientation] = useState<'auto' | 'landscape' | 'portrait'>('auto');
  const { year, month } = monthOf(index);
  return (
    <OdiaPrintableWallCalendar
      currentYear={year}
      currentMonth={month}
      selectedCity={city}
      selectedPanjika={edition}
      monthDays={ready.days}
      monthMuhurtas={ready.muhurtas}
      primaryOdiaSolarMonth={ready.days[Math.floor(ready.days.length / 2)]?.odiaSolarMonth || ODIA_SOLAR_MONTHS[0]}
      language={language}
      orientation={orientation}
      onOrientationChange={setOrientation}
      isPreviewModal
      onClose={onClose}
    />
  );
};

export default OdiaCalendarView;
