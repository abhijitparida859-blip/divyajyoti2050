import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika } from '../../types/panjika';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { extraVratsOf } from '../../core/panjika/monthlyVrats';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { ODISHA_COMPREHENSIVE_LOCATIONS, PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  getSavedUserLocation,
  saveUserLocation,
  getRepresentativeLocationForState,
  LOCATION_CHANGED_EVENT,
  getSavedPanjikaEdition,
  saveSelectedPanjikaEdition,
  PANJIKA_EDITION_CHANGED_EVENT,
} from '../../core/geo/mobileLocationService';
import {
  Clock,
  ShieldAlert,
  Sparkles,
  Compass,
  CircleDot,
  Flower2,
  SquareCheckBig,
} from 'lucide-react';
import { CosmicBackground3D } from '../home/CosmicBackground3D';
import { DivineHeroSection } from '../home/DivineHeroSection';
import { DivineCommandCenter } from '../home/DivineCommandCenter';
import { ChoghadiyaHUD } from '../home/ChoghadiyaHUD';
import { CHOGHADIYA_NAME_TR, CHOGHADIYA_QUALITY, buildChoghadiyaClock } from '../home/choghadiyaClock';
import { GrahaTransitStrip } from '../home/GrahaTransitStrip';
import { MoonOrb3D } from '../home/MoonOrb3D';
import { FestivalVratList, parvaDayAt } from '../home/FestivalVratList';
import type { NavTab } from '../layout/navTab';
import { PANJIKA_DATE_CHANGED_EVENT } from '../layout/Header';
import { DailyRashiPulseStrip } from './DailyRashiPulseStrip';
import { SmartBannerAd } from '../commerce/SmartBannerAd';
import { PanjikaFirstTiles, PanjikaMobileSectionId, PanjikaMobileTabStrip, type PanjikaTabLive } from './PanjikaMobileHub';
import { buildRibbonParts, ribbonNow } from './dayRibbon';
import { PanjikaDateBar, PanjikaPaddhatiChip, PanjikaPaddhatiSheet, type PaddhatiOption } from './PanjikaDateBar';
import {
  PanjikaBookCard,
  PanjikaDayTimesCard,
  PanjikaMyRashiCard,
  PanjikaNextFestivalsCard,
  PanjikaNowCard,
  PanjikaRulesCard,
  PanjikaShubhAshubhCard,
  avoidWindowsOf,
  badPartsIn,
  buildAllTimings,
  buildShubhAshubhItems,
  type DayRule,
  type FestivalPreviewItem,
  type TimingItem,
} from './PanjikaTodayCards';
import { YatraDishaCard } from './YatraDishaCard';
import { istDaysBetween, limbUntilLabel } from '../home/LimbProgressTile';
import { findSignChange } from '../../core/astronomy/grahaGochar';
import { DISHAS, dishashoolDirection } from '../../core/panjika/yatraDisha';
import { TITHI_FOOD_SOURCE } from '../../core/panjika/bookTexts';
import { timeRange } from '../../core/ui/timeRange';
import { ODIA_TRADITION, ODIA_TRADITION_NOTE } from '../../core/panjika/odiaTradition';
import { toClockLabel } from '../home/divineTime';
import { PanjikaPullSheet } from './PanjikaPullSheet';
import { ForYouTodayCard } from '../daily/ForYouTodayCard';
import { SupportCard } from '../support/SupportCard';
import { openSupport, supportReady } from '../../core/support/support';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
import { GitaVersePage, type GitaVerseText } from './GitaVersePage';
import { PanjikaMoreGrid, type PanjikaDetailId, type PanjikaMoreId } from './PanjikaMoreGrid';
import { DetailScreen } from '../ui/DetailScreen';
import { openCompass } from '../../core/ui/compass';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { PanjikaQuickRow } from './PanjikaQuickRow';
import { DOSHA_NAME, DoshaWindowsCard, doshaDaySpan } from './DoshaWindowsCard';
import { lunarMonthShift } from '../../core/panjika/dayLimbs';
import { doshaOnDay } from '../../core/panjika/doshaWindows';
import { openPrintStudio } from '../../core/ui/printStudio';
import { SolarSystemSky } from '../home/SolarSystemSky';
import { PANJIKA_TARGET_EVENT, takePanjikaTarget, takePanjikaTargetDate, } from '../../core/ui/panjikaTarget';
import { PanjikaHoraCard, PanjikaLagnaCard } from './PanjikaHoraLagna';
import { PANCHANG_BOOK_PAGE_COUNT, VAARA_LORDS, buildPanchangBook, type PanchangBookData } from './panchangBook';
import { TwinkleStars } from '../common/TwinkleStars';
import { useAppearance } from '../../core/ui/appearance';
import { TWELVE_RASHIS, hasSavedUserRashi, loadSavedUserRashiIndex, resolveRashiIndexFromKey } from '../../core/panjika/dailyRashiEngine';
import {
  ALL_PANCHANG_EDITIONS,
  PAN_INDIA_PANCHANG_EDITIONS,
  OdishaCityLocation,
  OdiaPanjikaEdition,
  calculateGhataChakra,
  calculateOdiaCalendarDay,
  getRecommendedPanjikaForState,
  getDefaultStateForPanchangEdition,
  getStateTrilingualName,
  getTarabalaChandrabalaI18n,
  getTithiFoodRestrictionI18n,
  inferStateFromLocation,
  isPanIndiaPanchangId,
  formatCityWithState,
  stripStateSuffix,
} from '../../core/panjika/odia_calendar_engine';
import {
  formatGitaReference,
  getDailyGitaShloka,
  getSecondaryDailyGitaShloka,
} from '../../core/panjika/daily_gita_shlokas';
import {
  addCivilDays,
  civilDate,
  formatIstClock,
  getIstCivilDateParts,
  getIstClockMinutes,
  istInstantFromTotalMinutes,
  istInstantFromMinutes,
} from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';

const SOURCE_TO_EDITION: Record<string, OdiaPanjikaEdition['id']> = {
  mukti_mandap: 'srimandir',
  kohinoor: 'kohinoor',
  biraja: 'biraja',
  radharaman: 'radharaman',
  khadiratna: 'khadiratna',
  drik_lahiri: 'bhagyajyoti',
};

const EDITION_TO_SOURCE: Record<string, string> = {
  srimandir: 'mukti_mandap',
  kohinoor: 'kohinoor',
  biraja: 'biraja',
  radharaman: 'radharaman',
  khadiratna: 'khadiratna',
  bhagyajyoti: 'drik_lahiri',
};

/** Sub-sections of the Muhurat tab (one at a time on phones). */
type MuhuratSubTab = 'muhurat' | 'choghadiya' | 'hora' | 'lagna';
const MUHURAT_SUBTABS: ReadonlyArray<{ id: MuhuratSubTab; label: { or: string; hi: string; en: string } }> = [
  { id: 'muhurat', label: { or: 'ମୁହୂର୍ତ୍ତ', hi: 'मुहूर्त', en: 'Muhurat' } },
  { id: 'choghadiya', label: { or: 'ଚୌଘଡ଼ିଆ', hi: 'चौघड़िया', en: 'Choghadiya' } },
  { id: 'hora', label: { or: 'ହୋରା', hi: 'होरा', en: 'Hora' } },
  { id: 'lagna', label: { or: 'ଲଗ୍ନ', hi: 'लग्न', en: 'Lagna' } },
];

function mapEditionToPanjikaSourceId(editionId: string | null, isOdisha: boolean): string | null {
  if (!editionId) return null;
  if (isOdisha) {
    return EDITION_TO_SOURCE[editionId] || (editionId in SOURCE_TO_EDITION ? editionId : null);
  }
  return isPanIndiaPanchangId(editionId as OdiaPanjikaEdition['id']) ? editionId : null;
}

function savedCityToPlaceLocation(saved: OdishaCityLocation): PlaceLocation {
  const stateEn = inferStateFromLocation(saved);
  const st = getStateTrilingualName(stateEn);
  return {
    id: saved.id,
    name: {
      en: stripStateSuffix(saved.nameEn, st.en) || saved.nameEn,
      hi: stripStateSuffix(saved.nameHi, st.hi) || saved.nameHi,
      or: stripStateSuffix(saved.nameOr, st.or) || saved.nameOr,
    },
    district: saved.districtOr
      ? {
          en: stripStateSuffix(saved.nameEn, st.en) || saved.districtOr,
          hi: stripStateSuffix(saved.nameHi, st.hi) || saved.districtOr,
          or: saved.districtOr,
        }
      : undefined,
    state: { en: st.en, hi: st.hi, or: st.or },
    latitude: saved.lat,
    longitude: saved.lon,
    timezone: 5.5,
  };
}

// Page-turn Panchang book (and its PDF) — loaded only when the user opens it.
const PanchangBookReader = lazy(() => import('./PanchangBookReader'));
// The greeting studio (posters, video maker) is large and comes when it is opened
const ViralPanchangCardModal = lazy(() => import('./ViralPanchangCardModal').then((m) => ({ default: m.ViralPanchangCardModal })));
const GhataChakraScreen = lazy(() => import('./GhataChakraScreen').then((m) => ({ default: m.GhataChakraScreen })));

export interface PanjikaViewProps {
  onNavigate?: (tab: NavTab) => void;
}

export const PanjikaView: React.FC<PanjikaViewProps> = ({ onNavigate }) => {
  const navigateToTab = (tab: NavTab) => {
    if (onNavigate) {
      onNavigate(tab);
      return;
    }
    if (typeof window !== 'undefined') {
      try {
        window.location.hash = tab;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } catch {
        /* ignore */
      }
    }
  };
  const {
    t,
    language,
    formatNumber,
    tVaara,
    tNakshatra,
    tGraha,
    tYoga,
    tKarana,
    tKaranaType,
    tTithiFromKey,
    formatTime,
  } = useI18n();

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const ist = getIstCivilDateParts(new Date());
    return `${ist.year}-${String(ist.month + 1).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;
  });
  const [currentLocation, setCurrentLocation] = useState<PlaceLocation>(() => {
    const saved = getSavedUserLocation();
    return saved ? savedCityToPlaceLocation(saved) : ODISHA_COMPREHENSIVE_LOCATIONS[1];
  });
  const [selectedSourceId, setSelectedSourceId] = useState<string>(() => {
    const saved = getSavedUserLocation();
    const st = saved ? inferStateFromLocation(saved) : 'Odisha';
    const isOd = st === 'Odisha';
    const savedEd = mapEditionToPanjikaSourceId(getSavedPanjikaEdition(), isOd);
    if (savedEd) return savedEd;
    if (!isOd) {
      return getRecommendedPanjikaForState(st);
    }
    return 'mukti_mandap';
  });
  const [paddhatiOpen, setPaddhatiOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterShlokaMode, setPosterShlokaMode] = useState<'primary' | 'secondary'>('primary');
  /** Verse chosen on the Gita page: the studio opens with it, in the verse design. */
  const [posterVerse, setPosterVerse] = useState<GitaVerseText | null>(null);
  // Panchang book reader (page-turn book + PDF); `autoPdf` when opened from "Save as PDF".
  const [book, setBook] = useState<{ open: boolean; autoPdf: boolean }>({ open: false, autoPdf: false });
  const [bookUpcoming, setBookUpcoming] = useState<FestivalPreviewItem[] | null>(null);
  // Phones & tablets (< 1024px) show one section at a time; wider screens show all sections stacked.
  // Read synchronously so phones never mount every 3D section on the first paint.
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  // Phones & tablets: the pull-up sheet with the tiles, and the topic open on its own screen
  const [moreOpen, setMoreOpen] = useState(false);
  // "For you today" is built the first time the sheet is pulled up, then kept.
  const [moreSeen, setMoreSeen] = useState(false);
  useEffect(() => {
    if (moreOpen) setMoreSeen(true);
  }, [moreOpen]);
  const [detail, setDetail] = useState<PanjikaDetailId | null>(null);
  // A section opened from a tile: back returns to the tiles, not to the top
  const [mobileSection, setMobileSection] = useState<PanjikaMobileSectionId>('today');
  const [muhuratTab, setMuhuratTab] = useState<MuhuratSubTab>('muhurat');
  /** Phones: the Moon or the grahas, one at a time. */
  const [skyTab, setSkyTab] = useState<'moon' | 'graha'>('moon');
  const [stickyHeaderHeight, setStickyHeaderHeight] = useState<number>(64);
  const topControlRef = useRef<HTMLDivElement | null>(null);
  const hubAnchorRef = useRef<HTMLDivElement | null>(null);
  const [appearance] = useAppearance();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncHeaderHeight = () => {
      const el = document.querySelector('[data-testid="app-sticky-header"]');
      if (!el) return;
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) setStickyHeaderHeight(h);
    };
    syncHeaderHeight();
    window.addEventListener('resize', syncHeaderHeight);
    let ro: ResizeObserver | null = null;
    const el = document.querySelector('[data-testid="app-sticky-header"]');
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncHeaderHeight);
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('resize', syncHeaderHeight);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const syncViewport = () => setIsMobileViewport(mq.matches);
    syncViewport();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncViewport);
      return () => mq.removeEventListener('change', syncViewport);
    }
    mq.addListener?.(syncViewport);
    return () => mq.removeListener?.(syncViewport);
  }, []);

  const isSectionVisible = (id: PanjikaMobileSectionId) => !isMobileViewport || mobileSection === id;

  // First screen of the phone: the top bar is see-through over the live sky until the page is scrolled (index.css)
  const skyFirst = isMobileViewport && mobileSection === 'today';
  useEffect(() => {
    if (!skyFirst || typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => root.setAttribute('data-dj-sky', window.scrollY < 24 ? 'top' : 'under');
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => {
      window.removeEventListener('scroll', sync);
      root.removeAttribute('data-dj-sky');
    };
  }, [skyFirst]);

  const handleSelectMobileSection = (id: PanjikaMobileSectionId) => {
    setDetail(null);
    setMoreOpen(false);
    setMobileSection(id);
    if (typeof document === 'undefined') return;
    // Phones: if the user has scrolled past the chips, bring the new section's top into view.
    // Wide screens (all sections stacked): scroll to that section.
    const target = isMobileViewport ? hubAnchorRef.current : document.getElementById(`panjika-section-${id}`);
    if (!target || typeof target.scrollIntoView !== 'function') return;
    if (isMobileViewport && target.getBoundingClientRect().top >= stickyHeaderHeight) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Android back closes one thing at a time: photo studio, topic, tiles; then another section returns to Today
  useBackToClose(isMobileViewport && mobileSection !== 'today', 'djPanjikaSection', () => setMobileSection('today'));
  useBackToClose(isMobileViewport && moreOpen, 'djPanjikaMore', () => setMoreOpen(false));
  useBackToClose(detail !== null, 'djPanjikaDetail', () => setDetail(null));
  useBackToClose(posterOpen, 'djPanjikaPoster', () => setPosterOpen(false));
  // Wide screens have no sheet and no topic screens
  useEffect(() => {
    if (isMobileViewport) return;
    setMoreOpen(false);
    setDetail(null);
  }, [isMobileViewport]);

  const activeStateEn = useMemo(() => {
    const raw = currentLocation.state?.en;
    if (raw && raw !== 'India' && raw !== 'Custom' && raw !== 'GPS Anchor') {
      return inferStateFromLocation({
        id: currentLocation.id,
        nameEn: currentLocation.name.en,
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        stateEn: raw,
      });
    }
    return inferStateFromLocation({
      id: currentLocation.id,
      nameEn: currentLocation.name.en,
      lat: currentLocation.latitude,
      lon: currentLocation.longitude,
    });
  }, [currentLocation]);
  const activeStateLabel = useMemo(() => getStateTrilingualName(activeStateEn), [activeStateEn]);
  const isOdishaState = activeStateEn === 'Odisha';

  // Auto-align selected Panchang tradition when state transitions across any two Indian states
  const prevStateRef = useRef<string>(activeStateEn);
  useEffect(() => {
    const stateChanged = activeStateEn !== prevStateRef.current;
    prevStateRef.current = activeStateEn;
    if (!isOdishaState && (stateChanged || !isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id']))) {
      setSelectedSourceId(getRecommendedPanjikaForState(activeStateEn));
    } else if (isOdishaState && isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id'])) {
      setSelectedSourceId('mukti_mandap');
    }
  }, [activeStateEn, isOdishaState, selectedSourceId]);

  // Bidirectional sync when user selects a city/district/PIN on Calendar or another view
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const syncFromStorageOrEvent = (ev: Event) => {
      const custom = ev as CustomEvent<OdishaCityLocation>;
      const loc = custom?.detail && typeof custom.detail === 'object'
        ? custom.detail
        : getSavedUserLocation();
      if (!loc) return;
      const converted = savedCityToPlaceLocation(loc);
      setCurrentLocation((prev) =>
        prev.id === converted.id &&
        prev.latitude === converted.latitude &&
        prev.longitude === converted.longitude &&
        prev.state?.en === converted.state?.en
          ? prev
          : converted
      );
    };
    const syncEditionFromExternal = (ev: Event) => {
      const custom = ev as CustomEvent<string>;
      const edId = typeof custom?.detail === 'string' ? custom.detail : getSavedPanjikaEdition();
      if (!edId) return;
      const locNow = getSavedUserLocation();
      const isOdNow = (locNow ? inferStateFromLocation(locNow) : activeStateEn) === 'Odisha';
      const mapped = mapEditionToPanjikaSourceId(edId, isOdNow);
      if (mapped) {
        setSelectedSourceId((prev) => (prev === mapped ? prev : mapped));
      }
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, syncFromStorageOrEvent);
    window.addEventListener(PANJIKA_EDITION_CHANGED_EVENT, syncEditionFromExternal);
    window.addEventListener('storage', syncFromStorageOrEvent);
    window.addEventListener('storage', syncEditionFromExternal);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, syncFromStorageOrEvent);
      window.removeEventListener(PANJIKA_EDITION_CHANGED_EVENT, syncEditionFromExternal);
      window.removeEventListener('storage', syncFromStorageOrEvent);
      window.removeEventListener('storage', syncEditionFromExternal);
    };
  }, [activeStateEn]);

  // City is chosen from the app header (single place); PanjikaView follows LOCATION_CHANGED_EVENT above.
  const handleSelectTradition = (nextId: string) => {
    setSelectedSourceId(nextId);
    const mappedEditionId = (SOURCE_TO_EDITION[nextId] || nextId) as OdiaPanjikaEdition['id'];
    saveSelectedPanjikaEdition(mappedEditionId);
    const targetState = getDefaultStateForPanchangEdition(mappedEditionId, activeStateEn);
    if (targetState && targetState !== activeStateEn) {
      const rep = getRepresentativeLocationForState(targetState);
      // The state's main city stands in until the user picks their own place there.
      saveUserLocation(rep, { guess: true });
      setCurrentLocation(savedCityToPlaceLocation(rep));
    }
  };

  // Visibility-safe live clock ticker (paused on background tabs and when viewing non-today dates)
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  // Sync live clock immediately whenever selectedDate changes (prevents midnight/non-today stale jumps)
  useEffect(() => {
    setLiveNow(new Date());
  }, [selectedDate]);

  const todayIso = useMemo(() => {
    const istToday = getIstCivilDateParts(liveNow);
    return `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
  }, [liveNow]);
  const isViewingToday = selectedDate === todayIso;

  useVisibilitySafeInterval(() => {
    const now = new Date();
    const p = getIstCivilDateParts(now);
    const iso = `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
    // Left open past midnight (or reopened next morning): "today" moves on to the new day
    if (isViewingToday && iso !== selectedDate) setSelectedDate(iso);
    setLiveNow(now);
  }, isViewingToday ? 30000 : null);

  const editionId: OdiaPanjikaEdition['id'] = useMemo(() => {
    if (isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id'])) {
      return selectedSourceId as OdiaPanjikaEdition['id'];
    }
    return SOURCE_TO_EDITION[selectedSourceId] || 'srimandir';
  }, [selectedSourceId]);

  const activeTraditionName: string = useMemo(() => {
    if (isOdishaState) return ODIA_TRADITION[language];
    const ed =
      PAN_INDIA_PANCHANG_EDITIONS.find((e) => e.id === editionId) ||
      ALL_PANCHANG_EDITIONS.find((e) => e.id === editionId) ||
      PAN_INDIA_PANCHANG_EDITIONS[0];
    return language === 'or' ? ed.nameOr : language === 'hi' ? ed.nameHi : ed.nameEn;
  }, [isOdishaState, editionId, language]);

  // Canonical Sunrise (Udaya) & Daily Panjika Engine Data (IST civil-date anchored across any host timezone)
  const odiaDayInfo = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = civilDate(y, m - 1, d);
    return calculateOdiaCalendarDay(
      dateObj,
      currentLocation.latitude,
      currentLocation.longitude,
      editionId,
      activeStateEn
    );
  }, [selectedDate, currentLocation, editionId, activeStateEn]);

  const udayaPanjika: DayPanjika = odiaDayInfo.panjika;

  const livePanjika: DayPanjika = useMemo(() => {
    if (!isViewingToday) return udayaPanjika;
    return calculatePanjika(liveNow, currentLocation.latitude, currentLocation.longitude);
  }, [isViewingToday, liveNow, currentLocation, udayaPanjika]);

  // Active Panjika for live cards (uses real-time ephemeris when viewing Today, Udaya Panjika otherwise)
  const activePanjika: DayPanjika = isViewingToday ? livePanjika : udayaPanjika;

  // Keep Header's top Tithi pill synchronized with Panji's active selected date & city
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    window.dispatchEvent(
      new CustomEvent(PANJIKA_DATE_CHANGED_EVENT, {
        detail: {
          dateIso: selectedDate,
          tithiNameKey: activePanjika.tithi.nameKey,
          isViewingToday,
        },
      })
    );
  }, [selectedDate, activePanjika.tithi.nameKey, isViewingToday]);

  const heroDay = useMemo(
    () => ({ panjika: udayaPanjika, dayOfMonth: Number(selectedDate.split('-')[2]) }),
    [udayaPanjika, selectedDate]
  );

  // Compute sunrise/sunset bounds relative to selectedDate (future-proof across any selected year!)
  const astroBounds = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const parts = y && m && d ? { year: y, month: m - 1, day: d } : getIstCivilDateParts(new Date());
    const nextParts = addCivilDays(parts, 1);
    const prevParts = addCivilDays(parts, -1);
    const tomorrowSunrise = calculatePanjika(
      civilDate(nextParts.year, nextParts.month, nextParts.day),
      currentLocation.latitude,
      currentLocation.longitude
    ).sunrise;
    const yesterdaySunset = calculatePanjika(
      civilDate(prevParts.year, prevParts.month, prevParts.day),
      currentLocation.latitude,
      currentLocation.longitude
    ).sunset;
    return { tomorrowSunrise, yesterdaySunset };
  }, [selectedDate, currentLocation]);

  const heroHour = Math.floor(getIstClockMinutes(liveNow) / 60);
  const greeting =
    language === 'or'
      ? heroHour < 5
        ? '🌙 ଶୁଭ ରାତ୍ରି'
        : heroHour < 12
          ? '🌅 ସୁପ୍ରଭାତ'
          : heroHour < 17
            ? '☀️ ଶୁଭ ଅପରାହ୍ଣ'
            : heroHour < 20
              ? '🌇 ଶୁଭ ସନ୍ଧ୍ୟା'
              : '🌙 ଶୁଭ ରାତ୍ରି'
      : language === 'hi'
        ? heroHour < 5
          ? '🌙 शुभ रात्रि'
          : heroHour < 12
            ? '🌅 सुप्रभात'
            : heroHour < 17
              ? '☀️ शुभ अपराह्न'
              : heroHour < 20
                ? '🌇 शुभ संध्या'
                : '🌙 शुभ रात्रि'
        : heroHour < 5
          ? '🌙 Blessed Night'
          : heroHour < 12
            ? '🌅 Good Morning'
            : heroHour < 17
              ? '☀️ Good Afternoon'
              : heroHour < 20
                ? '🌇 Blessed Evening'
                : '🌙 Blessed Night';

  // Daily Complete Bhagavad Gita Shloka (rotates automatically every single calendar day!)
  const dailyShloka = useMemo(() => getDailyGitaShloka(selectedDate), [selectedDate]);
  const heroShlokaVerse = useMemo(
    () => ({
      sanskrit:
        language === 'or'
          ? dailyShloka.saOr
          : language === 'hi'
            ? dailyShloka.saHi
            : dailyShloka.saEn,
      meaning:
        language === 'or'
          ? dailyShloka.meaningOr
          : language === 'hi'
            ? dailyShloka.meaningHi
            : dailyShloka.meaningEn,
      reference: formatGitaReference(dailyShloka, language, formatNumber),
    }),
    [dailyShloka, language, formatNumber]
  );
  const secondaryDailyShloka = useMemo(() => getSecondaryDailyGitaShloka(selectedDate), [selectedDate]);
  const secondaryShlokaVerse = useMemo(
    () => ({
      sanskrit:
        language === 'or'
          ? secondaryDailyShloka.saOr
          : language === 'hi'
            ? secondaryDailyShloka.saHi
            : secondaryDailyShloka.saEn,
      meaning:
        language === 'or'
          ? secondaryDailyShloka.meaningOr
          : language === 'hi'
            ? secondaryDailyShloka.meaningHi
            : secondaryDailyShloka.meaningEn,
      reference: formatGitaReference(secondaryDailyShloka, language, formatNumber),
    }),
    [secondaryDailyShloka, language, formatNumber]
  );
  const heroShloka = `${heroShlokaVerse.sanskrit.replace(/\n/g, ' ')} — ${heroShlokaVerse.meaning} (${heroShlokaVerse.reference})`;

  const mu = udayaPanjika.muhurtas;
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const kalaBelaStr =
    language === 'or'
      ? odiaDayInfo.belas.kalaBelaOr || odiaDayInfo.belas.kalaBela
      : language === 'hi'
        ? odiaDayInfo.belas.kalaBelaHi || odiaDayInfo.belas.kalaBelaEn || odiaDayInfo.belas.kalaBela
        : odiaDayInfo.belas.kalaBelaEn || odiaDayInfo.belas.kalaBela;
  const varaBelaStr =
    language === 'or'
      ? odiaDayInfo.belas.varaBelaOr || odiaDayInfo.belas.varaBela
      : language === 'hi'
        ? odiaDayInfo.belas.varaBelaHi || odiaDayInfo.belas.varaBelaEn || odiaDayInfo.belas.varaBela
        : odiaDayInfo.belas.varaBelaEn || odiaDayInfo.belas.varaBela;

  const foodRestrictionLocalized = useMemo(
    () => getTithiFoodRestrictionI18n(activePanjika.tithi.number)[language],
    [activePanjika.tithi.number, language]
  );

  const livePlanets = useMemo(
    () => (isViewingToday ? calculatePlanetaryPositions(liveNow) : null),
    [isViewingToday, liveNow]
  );

  const chandraRashiIndex = useMemo(() => {
    if (livePlanets) {
      return Math.floor(normalizeDegrees(livePlanets.moon) / 30) % 12;
    }
    return resolveRashiIndexFromKey(odiaDayInfo.chandraRashiInfo.rashiEn);
  }, [livePlanets, odiaDayInfo.chandraRashiInfo.rashiEn]);

  const activeGhataChakra = useMemo(() => {
    const sunriseRashiIdx = resolveRashiIndexFromKey(odiaDayInfo.chandraRashiInfo.rashiEn);
    if (
      isViewingToday &&
      (activePanjika.tithi.number !== udayaPanjika.tithi.number ||
        activePanjika.nakshatra.number !== udayaPanjika.nakshatra.number ||
        chandraRashiIndex !== sunriseRashiIdx)
    ) {
      return calculateGhataChakra(
        chandraRashiIndex,
        odiaDayInfo.weekdayIdx,
        activePanjika.tithi.number,
        activePanjika.nakshatra.number - 1
      );
    }
    return odiaDayInfo.ghataChakra;
  }, [
    isViewingToday,
    activePanjika.tithi.number,
    activePanjika.nakshatra.number,
    udayaPanjika.tithi.number,
    udayaPanjika.nakshatra.number,
    chandraRashiIndex,
    odiaDayInfo,
  ]);

  const tarabalaChandrabala = useMemo(
    () =>
      getTarabalaChandrabalaI18n(
        odiaDayInfo,
        isViewingToday,
        activePanjika.nakshatra.number,
        chandraRashiIndex
      ),
    [odiaDayInfo, isViewingToday, activePanjika.nakshatra.number, chandraRashiIndex]
  );
  const tarabalaLocalized = tarabalaChandrabala.tarabala[language];
  const chandrabalaLocalized = tarabalaChandrabala.chandrabala[language];

  const isAbhijitAuspicious = mu.abhijit.isAuspicious !== false;
  const vijayaWindowStr = odiaDayInfo.advanceMuhurtas?.vijaya
    ? odiaDayInfo.advanceMuhurtas.vijaya[language]
    : `${formatTime(mu.abhijit.start)}–${formatTime(mu.abhijit.end)}`;
  const godhuliWindowStr = odiaDayInfo.advanceMuhurtas?.godhuli
    ? odiaDayInfo.advanceMuhurtas.godhuli[language]
    : formatTime(udayaPanjika.sunset);

  const odiaSolarLabel =
    language === 'or'
      ? `${odiaDayInfo.odiaSolarMonth.nameOr} ${formatNumber(odiaDayInfo.odiaSolarDay)} ଦିନ (${odiaDayInfo.odiaSolarMonth.rashiOr})`
      : language === 'hi'
        ? `${odiaDayInfo.odiaSolarMonth.nameHi} ${formatNumber(odiaDayInfo.odiaSolarDay)} (${odiaDayInfo.suryaRashiInfo.rashiHi})`
        : `${odiaDayInfo.odiaSolarMonth.nameEn} Day ${odiaDayInfo.odiaSolarDay} (${odiaDayInfo.odiaSolarMonth.rashiEn})`;

  const lunarMonthLabelOf = (name: { or: string; hi: string; en: string }) =>
    language === 'or'
      ? name.or.includes('ମାସ')
        ? name.or
        : `${name.or} ମାସ`
      : language === 'hi'
        ? name.hi.includes('मास')
          ? name.hi
          : `${name.hi} मास`
        : /masa|month/i.test(name.en)
          ? name.en
          : `${name.en} Masa`;
  const lunarMonthLabel = lunarMonthLabelOf(odiaDayInfo.lunarMonthName);

  // The hero names the Tithi of this moment, so its month is the one that Tithi belongs to
  const monthShift = isViewingToday
    ? lunarMonthShift(udayaPanjika.tithi.number, livePanjika.tithi.number, editionId === 'amanta_west_south')
    : 0;
  const liveMonthName = useMemo(() => {
    if (!monthShift) return odiaDayInfo.lunarMonthName;
    const [y, m, d] = selectedDate.split('-').map(Number);
    return calculateOdiaCalendarDay(
      civilDate(y, m - 1, d + monthShift),
      currentLocation.latitude,
      currentLocation.longitude,
      editionId,
      activeStateEn
    ).lunarMonthName;
  }, [monthShift, odiaDayInfo, selectedDate, currentLocation, editionId, activeStateEn]);
  const liveLunarMonthLabel = lunarMonthLabelOf(liveMonthName);

  const suryaRashiLabel =
    language === 'or'
      ? `${odiaDayInfo.suryaRashiInfo.rashiOr} (${odiaDayInfo.suryaRashiInfo.degreesStrOr})`
      : language === 'hi'
        ? `${odiaDayInfo.suryaRashiInfo.rashiHi} (${formatNumber(odiaDayInfo.suryaRashiInfo.degreesStrEn)})`
        : `${odiaDayInfo.suryaRashiInfo.rashiEn} (${odiaDayInfo.suryaRashiInfo.degreesStrEn})`;

  const chandraRashiLabel = useMemo(() => {
    if (livePlanets) {
      const rashiMeta = TWELVE_RASHIS[chandraRashiIndex] || TWELVE_RASHIS[0];
      const degInSign = normalizeDegrees(livePlanets.moon) % 30;
      const dWhole = Math.floor(degInSign);
      const aMin = Math.floor((degInSign - dWhole) * 60);
      const degStr = `${formatNumber(dWhole)}° ${formatNumber(String(aMin).padStart(2, '0'))}′`;
      return `${rashiMeta.name[language]} (${degStr})`;
    }
    return language === 'or'
      ? `${odiaDayInfo.chandraRashiInfo.rashiOr} (${odiaDayInfo.chandraRashiInfo.degreesStrOr})`
      : language === 'hi'
        ? `${odiaDayInfo.chandraRashiInfo.rashiHi} (${formatNumber(odiaDayInfo.chandraRashiInfo.degreesStrEn)})`
        : `${odiaDayInfo.chandraRashiInfo.rashiEn} (${odiaDayInfo.chandraRashiInfo.degreesStrEn})`;
  }, [livePlanets, chandraRashiIndex, language, formatNumber, odiaDayInfo.chandraRashiInfo]);

  // "until 09:12 PM, then Kumbha" — the Rashi of the day is read from the Moon, so its change matters
  const chandraRashiUntil = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const from = isViewingToday ? new Date() : istInstantFromTotalMinutes({ year: y, month: m - 1, day: d }, odiaDayInfo.planetaryHoras?.[0]?.startMinutes ?? 360);
    const change = findSignChange('moon', from);
    if (!change || change.fromRashi !== chandraRashiIndex) return '';
    const days = istDaysBetween(from.getTime(), change.at.getTime());
    if (!isViewingToday && days > 1) return L('ପୂରା ଦିନ', 'पूरे दिन', 'all day');
    const until = limbUntilLabel(
      language,
      formatTime,
      { endTime: formatIstClock(change.at), endAt: change.at.getTime(), endTimeNextDay: days > 0 },
      isViewingToday ? from.getTime() : undefined
    );
    const next = TWELVE_RASHIS[change.toRashi].name[language].split(' (')[0];
    return L(`${until}, ପରେ ${next}`, `${until}, फिर ${next}`, `${until}, then ${next}`);
  }, [selectedDate, isViewingToday, chandraRashiIndex, odiaDayInfo, language, formatTime]);

  // Festivals of the day, then the vrats no festival already names
  const dayVrats = useMemo(
    () => extraVratsOf(odiaDayInfo, currentLocation.latitude, currentLocation.longitude),
    [odiaDayInfo, currentLocation]
  );
  const festNames = useMemo(
    () => [
      ...odiaDayInfo.festivals.map((f) => (language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi : f.nameEn)),
      ...dayVrats.map((v) => v.name[language]),
    ],
    [odiaDayInfo.festivals, dayVrats, language]
  );

  const festNamesEn = useMemo(() => odiaDayInfo.festivals.map((f) => f.nameEn), [odiaDayInfo.festivals]);

  const vaaraLord = VAARA_LORDS[udayaPanjika.vaara] || VAARA_LORDS.Ravivara;
  const abhijitWindowStr = `${formatTime(mu.abhijit.start)} – ${formatTime(mu.abhijit.end)}`;
  const rahuKaalWindowStr = `${formatTime(mu.rahuKaal.start)} – ${formatTime(mu.rahuKaal.end)}`;
  const bestIsAbhijit = isAbhijitAuspicious && badPartsIn(mu.abhijit, odiaDayInfo.advanceMuhurtas).length === 0;
  const bestWindowPreview = bestIsAbhijit ? abhijitWindowStr : vijayaWindowStr;
  const formattedSelectedDateLabel = useMemo(() => {
    const [yStr, mStr, dStr] = selectedDate.split('-');
    const y = Number(yStr);
    const mIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
    const d = Number(dStr) || 1;
    const monthsOr = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
    const monthsHi = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dd = String(d).padStart(2, '0');
    if (language === 'or') return `${formatNumber(dd)} ${monthsOr[mIdx]} ${formatNumber(y)}`;
    if (language === 'hi') return `${formatNumber(dd)} ${monthsHi[mIdx]} ${formatNumber(y)}`;
    return `${dd} ${monthsEn[mIdx]} ${y}`;
  }, [selectedDate, language, formatNumber]);
  const locationDisplayLabel = formatCityWithState(
    currentLocation.name[language],
    activeStateLabel[language]
  );

  // Planet positions of the moving sky: now for today, noon IST for any other date
  const skyDate = useMemo(() => {
    if (isViewingToday) return liveNow;
    const [y, m, d] = selectedDate.split('-').map(Number);
    return istInstantFromTotalMinutes({ year: y, month: m - 1, day: d }, 720);
  }, [isViewingToday, liveNow, selectedDate]);

  const goToToday = () => {
    const freshNow = new Date();
    const p = getIstCivilDateParts(freshNow);
    const freshIso = `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
    setLiveNow(freshNow);
    setSelectedDate(freshIso);
  };

  const openSharePoster = (shlokaMode: 'primary' | 'secondary' = 'primary') => {
    setPosterShlokaMode(shlokaMode);
    setPosterVerse(null);
    setPosterOpen(true);
  };

  // ── Requests from the Services menu ("open Choghadiya", "open the book" …) ──
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    let timer = 0;
    const scrollToId = (id: string) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120); // after the section has been drawn
    };
    const open = () => {
      const target = takePanjikaTarget();
      if (!target) return;
      const date = takePanjikaTargetDate();
      if (date) setSelectedDate(date);
      setDetail(null);
      setMoreOpen(false);
      if (target === 'day') {
        setMobileSection('today');
        return;
      }
      if (target === 'book') {
        setBook({ open: true, autoPdf: false });
      } else if (target === 'status') {
        setPosterShlokaMode('primary');
        setPosterVerse(null);
        setPosterOpen(true);
      } else if (target === 'disha' || target === 'dosha') {
        setMobileSection('today');
        if (window.matchMedia('(max-width: 1023px)').matches) setDetail(target);
        else scrollToId(target === 'disha' ? 'panjika-yatra-disha' : 'panjika-dosha');
      } else if (target === 'ghata') {
        // Ghata Chakra sits with the Rashifal: its own screen on phones, under the Rashi section on wide screens.
        setMobileSection('rashi');
        if (window.matchMedia('(max-width: 1023px)').matches) setDetail('ghata');
        else scrollToId('panjika-ghata');
      } else if (target === 'rashi' || target === 'festivals' || target === 'sky') {
        const id = target === 'sky' ? 'observatory' : target;
        setMobileSection(id);
        scrollToId(`panjika-section-${id}`);
      } else {
        setMobileSection('timings');
        setMuhuratTab(target);
        scrollToId(target === 'muhurat' ? 'panjika-section-timings' : `panjika-muhurat-${target}`);
      }
    };
    open();
    window.addEventListener(PANJIKA_TARGET_EVENT, open);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(PANJIKA_TARGET_EVENT, open);
    };
  }, []);

  // ── Panchang tradition (paddhati) chip & sheet ──
  const paddhatiTitle = isOdishaState
    ? t('panjika_source_label')
    : L('ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ ପରମ୍ପରା', 'क्षेत्रीय पंचांग परंपरा', 'Regional Panchang System');
  const paddhatiOptions: PaddhatiOption[] = useMemo(
    () =>
      isOdishaState
        ? []
        : PAN_INDIA_PANCHANG_EDITIONS.map((ed) => ({
            id: ed.id,
            label: language === 'or' ? ed.nameOr : language === 'hi' ? ed.nameHi : ed.nameEn,
            description: language === 'or' ? ed.descriptionOr : language === 'hi' ? ed.descriptionHi : ed.descriptionEn,
          })),
    [isOdishaState, language]
  );
  const paddhatiSelectedId = isOdishaState ? selectedSourceId : editionId;

  // ── Live "Now" card: Choghadiya + Rahu Kaal (today only) ──
  const nowIstMinutes = getIstClockMinutes(liveNow);
  const choghadiyaClock = useMemo(
    () =>
      buildChoghadiyaClock({
        panjika: udayaPanjika,
        tomorrowSunrise: astroBounds.tomorrowSunrise,
        yesterdaySunset: astroBounds.yesterdaySunset,
        selectedDate,
        now: liveNow,
      }),
    [udayaPanjika, astroBounds, selectedDate, liveNow]
  );
  // Next Amrit / Shubh / Labh Choghadiya after a moment of today
  const goodSlotAfter = (afterMs: number) => {
    const c = choghadiyaClock;
    if (!c.isViewingToday) return null;
    const seq = c.inDay
      ? [...c.daySlots, ...c.nightSlots]
      : c.morningNight
        ? [...c.nightSlots, ...c.daySlots]
        : c.nightSlots;
    // A good Choghadiya that falls in Rahu Kaal or Yamagandam is not offered as the next good time.
    const bad = [odiaDayInfo.advanceMuhurtas?.rahuKaal, odiaDayInfo.advanceMuhurtas?.yamaganda];
    const istMin = (d: Date) => (Math.round(d.getTime() / 60000) + 330) % 1440;
    const inBad = (s: { start: Date; end: Date }) =>
      bad.some((w) => w && istMin(s.start) < w.endMin - 2 && istMin(s.end) > w.startMin + 2 && istMin(s.end) > istMin(s.start));
    return seq.find((s) => s.start.getTime() >= afterMs && CHOGHADIYA_QUALITY[s.name] === 'good' && !inBad(s)) || null;
  };
  const nextShubhSlot = useMemo(() => goodSlotAfter(liveNow.getTime() + 1), [choghadiyaClock, liveNow, odiaDayInfo]);
  const adv = odiaDayInfo.advanceMuhurtas;
  const clockMinutes = (s: string): number | undefined => {
    const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(s || '');
    if (!m) return undefined;
    let h = parseInt(m[1], 10) % 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
    return h * 60 + parseInt(m[2], 10);
  };
  const windowFromMu = (w: { start: string; end: string }) => ({
    window: `${formatTime(w.start)} – ${formatTime(w.end)}`,
    startMin: clockMinutes(w.start),
    endMin: clockMinutes(w.end),
  });
  const rahuNow = adv?.rahuKaal
    ? { window: adv.rahuKaal[language], startMin: adv.rahuKaal.startMin, endMin: adv.rahuKaal.endMin }
    : (() => {
        const w = windowFromMu(mu.rahuKaal);
        return typeof w.startMin === 'number' && typeof w.endMin === 'number'
          ? { window: w.window, startMin: w.startMin, endMin: w.endMin }
          : undefined;
      })();

  // Phones: the day (or the running night) as one line; the first card reads its "until" and "next good" here
  const ribbon = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const day0 = istInstantFromMinutes({ year: y, month: m - 1, day: d }, 0).getTime();
    const spans = [rahuNow, adv?.yamaganda].filter((w) => !!w).map((w) => ({ from: day0 + w!.startMin * 60000, to: day0 + w!.endMin * 60000 }));
    const parts = buildRibbonParts(choghadiyaClock.activeSlots, spans);
    return { parts, slots: choghadiyaClock.activeSlots, night: isViewingToday && choghadiyaClock.inNight, ...ribbonNow(parts, liveNow.getTime()) };
    // rahuNow is built anew on every render from the same day
  }, [selectedDate, choghadiyaClock, adv, isViewingToday, liveNow, rahuNow?.startMin, rahuNow?.endMin]);

  // ── Shubh / Ashubh list for the Aaj card ──
  const todayTimingItems: TimingItem[] = useMemo(
    () => buildShubhAshubhItems({ language, adv, mu, isAbhijitAuspicious, formatTime }),
    [adv, mu, language, isAbhijitAuspicious, formatTime]
  );

  // ── Next festival / vrat days as short preview items (Aaj card shows 2, the Panchang book 6) ──
  const scanFestivalPreview = (maxCount: number, maxDays: number): FestivalPreviewItem[] => {
    const [by, bm, bd] = selectedDate.split('-').map(Number);
    const base = { year: by, month: bm - 1, day: bd };
    const upcoming = [];
    for (let offset = 1; offset <= maxDays && upcoming.length < maxCount; offset++) {
      const d = parvaDayAt({
        base,
        offset,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        editionId,
        stateEn: activeStateEn,
      });
      if (d) upcoming.push(d);
    }
    const monthsOr = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
    const monthsHi = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return upcoming.map((f) => {
      const [y, m, d] = f.iso.split('-').map(Number);
      const mi = Math.max(0, Math.min(11, m - 1));
      const dateLabel =
        language === 'or'
          ? `${formatNumber(d)} ${monthsOr[mi]}`
          : language === 'hi'
            ? `${formatNumber(d)} ${monthsHi[mi]}`
            : `${d} ${monthsEn[mi]}${y !== Number(selectedDate.slice(0, 4)) ? ` ${y}` : ''}`;
      return {
        iso: f.iso,
        title: f.entries.slice(0, 2).map((e) => e.name[language]).join(' · '),
        dateLabel,
        daysAway: f.daysAway,
        isHoliday: f.entries.some((e) => e.isHoliday),
      };
    });
  };

  // ── Next 2 festivals (computed after first paint so the page opens instantly) ──
  const [festivalPreview, setFestivalPreview] = useState<FestivalPreviewItem[] | null>(null);
  useEffect(() => {
    if (isMobileViewport && mobileSection !== 'today') return;
    setFestivalPreview(null);
    let cancelled = false;
    const timer = setTimeout(() => {
      try {
        const items = scanFestivalPreview(2, 45);
        if (!cancelled) setFestivalPreview(items);
      } catch {
        if (!cancelled) setFestivalPreview([]);
      }
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isMobileViewport,
    mobileSection,
    currentLocation.latitude,
    currentLocation.longitude,
    selectedDate,
    editionId,
    activeStateEn,
    language,
    formatNumber,
  ]);

  // ── Panchang book: next 6 festivals are scanned only when the book opens ──
  useEffect(() => {
    if (!book.open) return;
    setBookUpcoming(null);
    let cancelled = false;
    const timer = setTimeout(() => {
      let items: FestivalPreviewItem[] = [];
      try {
        items = scanFestivalPreview(6, 60);
      } catch {
        items = [];
      }
      if (!cancelled) setBookUpcoming(items);
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.open, currentLocation.latitude, currentLocation.longitude, selectedDate, editionId, activeStateEn, language, formatNumber]);

  // The era that the solar date line does not already name (never "Bikrami 2083" twice)
  const regionalEraLine = (() => {
    const rc = odiaDayInfo.regionalCalendar;
    if (!rc.isSolarPrimary) return rc.primaryEra[language];
    const line = rc.fullDateLine[language];
    return [rc.secondaryEra?.[language], rc.primaryEra[language]].find((e) => e && !line.includes(e));
  })();

  const regionalDateLine = isOdishaState
    ? odiaSolarLabel
    : odiaDayInfo.regionalCalendar.isSolarPrimary
      ? odiaDayInfo.regionalCalendar.fullDateLine[language]
      : `${lunarMonthLabel} • ${odiaDayInfo.regionalCalendar.primaryEra[language]}`;

  const bookData: PanchangBookData | null = useMemo(() => {
    if (!book.open || bookUpcoming === null) return null;
    return buildPanchangBook({
      i18n: { language, t, tVaara, tNakshatra, tYoga, tKarana, tKaranaType, tTithiFromKey, tGraha, formatNumber, formatTime },
      dayInfo: odiaDayInfo,
      selectedDate,
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      isOdishaState,
      isViewingToday,
      placeLabel: locationDisplayLabel,
      dateLabel: formattedSelectedDateLabel,
      regionalDateLine,
      paddhatiLabel: activeTraditionName,
      upcoming: bookUpcoming,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.open, bookUpcoming, odiaDayInfo, selectedDate, currentLocation, isOdishaState, isViewingToday, locationDisplayLabel, formattedSelectedDateLabel, regionalDateLine, activeTraditionName, language]);

  const sectionScrollMargin = { scrollMarginTop: `calc(${stickyHeaderHeight}px + 4.25rem)` };
  const sectionTitleCls = 'text-lg font-semibold text-dj-text px-1';

  // Muhurat tab: phones show one sub-section at a time; wider screens stack all of them.
  const showMuhuratPanel = (id: MuhuratSubTab) => !isMobileViewport || muhuratTab === id;

  // One regional Bela / Muhurta window tile (Odia belas, Godhuli …)
  const BELA_TONE = {
    good: { box: 'border-dj-good/30 bg-dj-good/10', text: 'text-dj-good', pill: 'bg-dj-good/15' },
    bad: { box: 'border-dj-bad/30 bg-dj-bad/10', text: 'text-dj-bad', pill: 'bg-dj-bad/15' },
    info: { box: 'border-dj-info/30 bg-dj-info/10', text: 'text-dj-info', pill: 'bg-dj-info/15' },
    accent: { box: 'border-dj-accent/30 bg-dj-accent/10', text: 'text-dj-accent', pill: 'bg-dj-accent/15' },
  } as const;
  const belaTile = (
    key: string,
    tone: keyof typeof BELA_TONE,
    Icon: typeof Sparkles,
    title: string,
    windowStr: string,
    note: string,
    badge: string
  ) => {
    const c = BELA_TONE[tone];
    return (
      <div key={key} data-testid={`panjika-bela-${key}`} className={`rounded-2xl border p-3.5 ${c.box}`}>
        <div className="flex items-start justify-between gap-2">
          <div className={`text-sm font-semibold flex items-center gap-1.5 min-w-0 ${c.text}`}>
            <Icon className="w-4 h-4 shrink-0" />
            {title}
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${c.pill} ${c.text}`}>{badge}</span>
        </div>
        <div className="text-base font-semibold text-dj-text mt-1 tabular-nums">{windowStr}</div>
        <div className="text-sm text-dj-muted mt-0.5 leading-snug">{note}</div>
      </div>
    );
  };

  const shubhCard = (
    <PanjikaShubhAshubhCard
      language={language}
      formatNumber={formatNumber}
      items={
        isMobileViewport ? buildAllTimings({ items: todayTimingItems, language, adv, isOdishaState, formatTime }) : todayTimingItems
      }
      isViewingToday={isViewingToday}
      nowIstMinutes={nowIstMinutes}
      onSeeAll={isMobileViewport ? undefined : () => handleSelectMobileSection('timings')}
      showFinished={isMobileViewport}
      planDate={selectedDate >= todayIso ? selectedDate : undefined}
      onNextDay={() => {
        const [y, m, d] = selectedDate.split('-').map(Number);
        const n = addCivilDays({ year: y, month: m - 1, day: d }, 1);
        setSelectedDate(`${n.year}-${String(n.month + 1).padStart(2, '0')}-${String(n.day).padStart(2, '0')}`);
      }}
    />
  );
  const makeNowCard = (variant: 'page' | 'first' | 'screen') =>
    isViewingToday && choghadiyaClock.liveIdx >= 0 && choghadiyaClock.activeSlot ? (
      <PanjikaNowCard
        language={language}
        formatNumber={formatNumber}
        formatTime={formatTime}
        slot={choghadiyaClock.activeSlot}
        nowLabel={formatTime(formatIstClock(liveNow))}
        nowIstMinutes={nowIstMinutes}
        rahu={rahuNow}
        yama={adv?.yamaganda && { window: adv.yamaganda[language], startMin: adv.yamaganda.startMin, endMin: adv.yamaganda.endMin }}
        nextShubh={
          variant === 'first' && ribbon.nextGood
            ? { name: '', start: new Date(ribbon.nextGood.from), end: new Date(ribbon.nextGood.to) }
            : variant === 'first' && ribbon.part
              ? goodSlotAfter(ribbon.part.to)
              : nextShubhSlot
        }
        until={variant === 'first' && ribbon.part ? new Date(ribbon.part.to) : undefined}
        ribbon={variant === 'first' ? ribbon : undefined}
        onOpenTimings={variant === 'screen' ? undefined : () => handleSelectMobileSection('timings')}
        compact={variant === 'first'}
      />
    ) : null;
  const openGhata = () => {
    if (isMobileViewport) setDetail('ghata');
    else {
      handleSelectMobileSection('rashi');
      window.setTimeout(() => document.getElementById('panjika-ghata')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    }
  };
  const ghataScreen = (
    <Suspense fallback={null}>
      <GhataChakraScreen
        day={odiaDayInfo}
        list={activeGhataChakra}
        isToday={isViewingToday}
        isOdisha={isOdishaState}
      />
    </Suspense>
  );
  const ghataOf = (rashiIdx: number) => {
    const g = activeGhataChakra?.[rashiIdx];
    return { isGhataVara: Boolean(g?.isGhataVara), isGhataTithi: Boolean(g?.isGhataTithi) };
  };
  const myRashiCard = (
    <PanjikaMyRashiCard
      language={language}
      chandraRashiIndex={chandraRashiIndex}
      ghataOf={ghataOf}
      onOpen={() => (isMobileViewport ? setDetail('rashi') : handleSelectMobileSection('rashi'))}
      onOpenGhata={openGhata}
    />
  );
  const nextFestivalsCard = (
    <PanjikaNextFestivalsCard
      language={language}
      formatNumber={formatNumber}
      items={isMobileViewport && festivalPreview ? festivalPreview.slice(0, 1) : festivalPreview}
      fromToday={isViewingToday}
      onSeeAll={() => (isMobileViewport ? setDetail('festivals') : handleSelectMobileSection('festivals'))}
      onSelectDate={(iso) => {
        setSelectedDate(iso);
        setMoreOpen(false);
        topControlRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }}
    />
  );
  const yatraCard = (
    <YatraDishaCard
      language={language}
      weekday={odiaDayInfo.weekdayIdx}
      tithiNumber={activePanjika.tithi.number}
      tithiEndLabel={`${formatTime(activePanjika.tithi.endTime)}${
        activePanjika.tithi.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगले दिन)', ' (+1d)') : ''
      }`}
      remedy={
        language === 'or'
          ? odiaDayInfo.digashula?.remedyOr
          : language === 'hi'
            ? odiaDayInfo.digashula?.remedyHi
            : odiaDayInfo.digashula?.remedyEn
      }
    />
  );
  const bhadraOfDay = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const start = istInstantFromMinutes({ year: y, month: m - 1, day: d }, 0).getTime();
    return { start, windows: doshaOnDay('bhadra', start) };
  }, [selectedDate]);
  const dayRules: DayRule[] = [];
  if (festNames.length > 0) {
    const f = odiaDayInfo.festivals[0];
    dayRules.push({
      key: 'vrat',
      label: L('ଏହି ଦିନର ପର୍ବ ଓ ବ୍ରତ', 'इस दिन के पर्व व व्रत', 'Festivals and vrats of the day'),
      value: festNames.slice(0, 3).join(' · '),
      note: dayVrats[0]?.note[language] ?? (f ? (language === 'or' ? f.descriptionOr : language === 'hi' ? f.descriptionHi : f.descriptionEn) : undefined),
    });
  }
  dayRules.push({
    key: 'rahu',
    label: L('ରାହୁ କାଳରେ ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତୁ ନାହିଁ', 'राहु काल में नया काम शुरू न करें', 'Do not start new work in Rahu Kaal'),
    value: adv?.rahuKaal?.[language] ?? rahuKaalWindowStr,
  });
  if (odiaDayInfo.digashula) {
    const d = odiaDayInfo.digashula;
    dayRules.push({
      key: 'disha',
      label: L('ଦିଗଶୂଳ: ଏହି ଦିଗକୁ ଯାତ୍ରା ଟାଳନ୍ତୁ', 'दिशाशूल: इस दिशा की यात्रा टालें', 'Dishashool: avoid travel this way'),
      value: DISHAS[dishashoolDirection(odiaDayInfo.weekdayIdx)].label[language],
      note: `${L('ଯିବାକୁ ପଡ଼ିଲେ', 'जाना ज़रूरी हो तो', 'If you must go')}: ${language === 'or' ? d.remedyOr : language === 'hi' ? d.remedyHi : d.remedyEn}`,
    });
  }
  for (const w of bhadraOfDay.windows) {
    if (isViewingToday && w.to <= liveNow.getTime()) continue; // over for today
    dayRules.push({
      key: 'bhadra',
      label: L('ଭଦ୍ରାରେ ଶୁଭ କାମ କରନ୍ତୁ ନାହିଁ', 'भद्रा में शुभ काम न करें', 'No auspicious work during Bhadra'),
      value: `${DOSHA_NAME.bhadra[language]}: ${doshaDaySpan(language, formatTime, w, bhadraOfDay.start)}`,
    });
  }
  if (foodRestrictionLocalized) {
    dayRules.push({ key: 'ahara', label: L('ଖାଇବା ନିୟମ (ତିଥି ଅନୁସାରେ)', 'खान-पान (तिथि के अनुसार)', 'Food rule (by Tithi)'), value: foodRestrictionLocalized, note: TITHI_FOOD_SOURCE[language] });
  }
  const rulesCard = <PanjikaRulesCard language={language} rules={dayRules} />;
  const bookCard = (
    <PanjikaBookCard
      language={language}
      formatNumber={formatNumber}
      pageCount={PANCHANG_BOOK_PAGE_COUNT}
      isViewingToday={isViewingToday}
      dateLabel={formattedSelectedDateLabel}
      onOpen={() => setBook({ open: true, autoPdf: false })}
      onOpenPdf={() => setBook({ open: true, autoPdf: true })}
    />
  );

  const solarSky = (
    <SolarSystemSky
      language={language}
      date={skyDate}
      isToday={isViewingToday}
      onOpen3D={() =>
        isMobileViewport
          ? setSkyTab('graha')
          : handleSelectMobileSection('observatory')
      }
    />
  );

  const avoidWindows = avoidWindowsOf(language, adv);
  const choghadiyaPanel = (
                <ChoghadiyaHUD
                  panjika={udayaPanjika}
                  tomorrowSunrise={astroBounds.tomorrowSunrise}
                  yesterdaySunset={astroBounds.yesterdaySunset}
                  selectedDate={selectedDate}
                  avoid={avoidWindows}
                />
  );
  const horaPanel = (
                <PanjikaHoraCard
                  language={language}
                  formatTime={formatTime}
                  horas={odiaDayInfo.planetaryHoras ?? []}
                  avoid={avoidWindows}
                  nowIstMinutes={isViewingToday ? nowIstMinutes : null}
                />
  );
  const lagnaPanel = (
                <PanjikaLagnaCard
                  language={language}
                  formatNumber={formatNumber}
                  formatTime={formatTime}
                  lagnas={odiaDayInfo.dailyLagnas ?? []}
                  sunsetMin={clockMinutes(udayaPanjika.sunset)}
                  nowIstMinutes={isViewingToday ? nowIstMinutes : null}
                />
  );
  // Today, once the day's best Muhurta is over, the next good Choghadiya is shown instead
  const bestMuhurta = bestIsAbhijit ? adv?.abhijit : adv?.vijaya;
  const nextGood = isViewingToday && bestMuhurta && nowIstMinutes >= bestMuhurta.endMin ? nextShubhSlot : null;
  const rashiPanel = (
            <DailyRashiPulseStrip
              chandraRashiIndex={chandraRashiIndex}
              moonRashiUntil={chandraRashiUntil}
              bestWindowLabel={
                nextGood
                  ? timeRange(formatTime(toClockLabel(nextGood.start)), formatTime(toClockLabel(nextGood.end)))
                  : bestWindowPreview
              }
              bestWindowName={
                nextGood
                  ? `${L('ପରବର୍ତ୍ତୀ ଶୁଭ ସମୟ', 'अगला शुभ समय', 'Next good time')} (${CHOGHADIYA_NAME_TR[nextGood.name]?.[language] ?? nextGood.name})`
                  : bestIsAbhijit
                  ? L('ଶୁଭ ସମୟ (ଅଭିଜିତ୍)', 'शुभ समय (अभिजित)', 'Good time (Abhijit)')
                  : L('ଶୁଭ ସମୟ (ବିଜୟ ମୁହୂର୍ତ୍ତ)', 'शुभ समय (विजय मुहूर्त)', 'Good time (Vijaya)')
              }
              selectedDate={selectedDate}
              formattedDateLabel={formattedSelectedDateLabel}
              isViewingToday={isViewingToday}
              ghataChecker={ghataOf}
              onNavigate={navigateToTab}
            />
  );
  // Ghata Chakra of all 12 Rashis: a link on phones (its own screen), drawn in place on wide screens.
  const ghataPanel = isMobileViewport ? (
    <button
      type="button"
      data-testid="panjika-ghata-open"
      onClick={openGhata}
      className="mt-3 flex min-h-[3rem] w-full items-center justify-between gap-2 rounded-2xl border border-dj-line bg-dj-surface px-3 text-left cursor-pointer active:scale-[0.99]"
    >
      <span className="text-base font-semibold">{L('ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ', 'घात चक्र व चंद्राष्टम', 'Ghata Chakra & Chandrashtama')}</span>
      <span className="text-sm font-semibold text-dj-accent">{L('ଦେଖନ୍ତୁ', 'देखें', 'Open')}</span>
    </button>
  ) : (
    <section id="panjika-ghata" data-testid="panjika-ghata" className="mt-4 scroll-mt-24 space-y-2">
      <h3 className="text-base font-semibold">{L('ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ', 'घात चक्र व चंद्राष्टम', 'Ghata Chakra & Chandrashtama')}</h3>
      {ghataScreen}
    </section>
  );
  const skyPanel = (
    <>
            {isMobileViewport && (
              <div role="tablist" aria-label={L('ଚନ୍ଦ୍ର ବା ଗ୍ରହ', 'चंद्र या ग्रह', 'Moon or grahas')} className="flex gap-1 rounded-full border border-dj-line bg-dj-surface p-1">
                {([
                  ['moon', L('ଆକାଶ ଓ ଚନ୍ଦ୍ର', 'आकाश व चंद्र', 'Sky & Moon')],
                  ['graha', L('ନବଗ୍ରହ 3D', 'नवग्रह 3D', 'Navagraha 3D')],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={skyTab === id}
                    data-testid={`panjika-sky-subtab-${id}`}
                    onClick={() => setSkyTab(id)}
                    className={`min-h-[2.75rem] flex-1 rounded-full px-3 text-sm font-semibold cursor-pointer ${skyTab === id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {(!isMobileViewport || skyTab === 'moon') && (
            <>
            {isMobileViewport && solarSky}
            <div className="animate-cosmic-rise">
              <MoonOrb3D
                panjika={udayaPanjika}
                selectedDate={selectedDate}
                latitude={currentLocation.latitude}
                longitude={currentLocation.longitude}
                syncedLivePanjika={isViewingToday ? livePanjika : undefined}
                syncedLiveNow={isViewingToday ? liveNow : undefined}
              />
            </div>
            </>
            )}
            {(!isMobileViewport || skyTab === 'graha') && (
            <div
              id="panjika-graha-3d"
              className="animate-cosmic-rise"
              style={{ ...(detail ? { scrollMarginTop: '0.75rem' } : sectionScrollMargin), animationDelay: '0.12s' }}
            >
              <GrahaTransitStrip
                selectedDate={selectedDate}
                sunrise={udayaPanjika.sunrise}
                onNavigate={navigateToTab}
                asBook={isMobileViewport}
              />
            </div>
            )}
    </>
  );
  const festivalsPanel = (
              <FestivalVratList
                latitude={currentLocation.latitude}
                longitude={currentLocation.longitude}
                selectedDate={selectedDate}
                editionId={editionId}
                stateEn={activeStateEn}
                onNavigate={navigateToTab}
                onSelectDate={(iso) => {
                  setSelectedDate(iso);
                  if (isMobileViewport) {
                    setMobileSection('today');
                    setDetail(null);
                    setMoreOpen(false);
                  }
                  topControlRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
  );

  const doshaCard = (
    <DoshaWindowsCard
      language={language}
      dateIso={selectedDate}
      nowMs={isViewingToday ? liveNow.getTime() : undefined}
      formatNumber={formatNumber}
      formatTime={formatTime}
      nakshatraName={tNakshatra}
    />
  );
  const openMore = (id: PanjikaMoreId) => {
    if (id === 'compass') openCompass();
    else if (id === 'book') setBook({ open: true, autoPdf: false });
    else if (id === 'status') openSharePoster();
    else if (id === 'print') openPrintStudio();
    else setDetail(id);
  };
  // Built only for the topic that is open (limbs, sun and temple are drawn by DivineHeroSection)
  const ownScreens: Partial<Record<PanjikaDetailId, () => { title: string; body: React.ReactNode }>> = {
    shubh: () => ({ title: L('ରାହୁ କାଳ ଓ ମୁହୂର୍ତ୍ତ', 'राहु काल व मुहूर्त', 'Rahu Kaal & Muhurat'), body: <>{makeNowCard('screen')}{shubhCard}</> }),
    disha: () => ({ title: L('ଦିଗଶୂଳ', 'दिशाशूल', 'Dishashool'), body: yatraCard }),
    dosha: () => ({ title: L('ପଞ୍ଚକ, ଭଦ୍ରା ଓ ଗଣ୍ଡମୂଳ', 'पंचक, भद्रा व गंडमूल', 'Panchak, Bhadra & Gand Mool'), body: doshaCard }),
    rules: () => ({ title: isViewingToday ? L('ଆଜିର ନିୟମ', 'आज के नियम', 'Rules of the day') : L('ଦିନର ନିୟମ', 'दिन के नियम', 'Rules of the day'), body: rulesCard }),
    choghadiya: () => ({ title: L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya'), body: choghadiyaPanel }),
    hora: () => ({ title: L('ହୋରା', 'होरा', 'Hora'), body: horaPanel }),
    lagna: () => ({ title: L('ଦୈନିକ ଲଗ୍ନ', 'दैनिक लग्न', 'Daily Lagna'), body: lagnaPanel }),
    rashi: () => ({ title: L('ରାଶିଫଳ', 'राशिफल', 'Rashifal'), body: <>{rashiPanel}{ghataPanel}</> }),
    ghata: () => ({ title: L('ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ', 'घात चक्र व चंद्राष्टम', 'Ghata Chakra & Chandrashtama'), body: ghataScreen }),
    festivals: () => ({ title: L('ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'आगामी पर्व व व्रत', 'Upcoming festivals'), body: festivalsPanel }),
    sky: () => ({ title: L('ଗ୍ରହ ଓ ଚନ୍ଦ୍ର', 'ग्रह व चंद्र', 'Planets and Moon'), body: skyPanel }),
    gita: () => ({
      title: L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verse'),
      body: (
        <GitaVersePage
          language={language}
          formatNumber={formatNumber}
          dateStr={selectedDate}
          isViewingToday={isViewingToday}
          onSharePhoto={(verse) => {
            setPosterVerse(verse);
            setPosterOpen(true);
          }}
        />
      ),
    }),
  };
  const ownScreen = isMobileViewport && detail ? ownScreens[detail]?.() : undefined;

  // One live fact under each tab
  const nowQuality = isViewingToday && choghadiyaClock.liveIdx >= 0 && choghadiyaClock.activeSlot ? CHOGHADIYA_QUALITY[choghadiyaClock.activeSlot.name] : undefined;
  const nextFest = festivalPreview?.[0];
  const badWindowNow =
    isViewingToday && [rahuNow, adv?.yamaganda].some((w) => !!w && nowIstMinutes >= w.startMin && nowIstMinutes < w.endMin);
  const tabLive: Partial<Record<PanjikaMobileSectionId, PanjikaTabLive>> = {
    today: { text: tTithiFromKey(activePanjika.tithi.nameKey).trim().split(/\s+/).pop() || '' },
    timings:
      nowQuality === 'good' && !badWindowNow
        ? { text: L('ଏବେ ଶୁଭ', 'अभी शुभ', 'Good now'), tone: 'good' }
        : nowQuality === 'bad' || badWindowNow
          ? { text: L('ଏବେ ଅଶୁଭ', 'अभी अशुभ', 'Bad now'), tone: 'bad' }
          : nowQuality
            ? { text: L('ଏବେ ମଧ୍ୟମ', 'अभी मध्यम', 'Neutral') }
            : { text: L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Timings') },
    rashi: { text: hasSavedUserRashi() ? (TWELVE_RASHIS[loadSavedUserRashiIndex()]?.name[language] ?? '').replace(/\s*\(.*\)/, '') : L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Pick yours') },
    observatory: { text: L('ଚନ୍ଦ୍ର, ଗ୍ରହ', 'चंद्र, ग्रह', 'Moon') },
    festivals: {
      text: !nextFest || !isViewingToday
        ? L('ଆଗାମୀ', 'आगामी', 'Coming')
        : nextFest.daysAway <= 0
          ? L('ଆଜି', 'आज', 'Today')
          : nextFest.daysAway === 1
            ? L('କାଲି', 'कल', 'Tomorrow')
            : L(`${formatNumber(nextFest.daysAway)} ଦିନରେ`, `${formatNumber(nextFest.daysAway)} दिन में`, `In ${nextFest.daysAway} days`),
    },
  };

  // Phones: the first screen (Today) grows down to the page edge, so no empty band is left below it.
  const fillFirstScreen = isMobileViewport && isSectionVisible('today');
  const dateBar = (
    <PanjikaDateBar
      ref={topControlRef}
      language={language}
      selectedDate={selectedDate}
      onChangeDate={setSelectedDate}
      isViewingToday={isViewingToday}
      onGoToday={goToToday}
      weekdayLabel={tVaara(udayaPanjika.vaara)}
      dateLabel={formattedSelectedDateLabel}
      onSky={fillFirstScreen}
    />
  );

  return (
    <div className="relative" data-dj-fill-chain={fillFirstScreen ? '' : undefined}>
      {/* Immersive cosmic sky only behind the default "Divya Raat" theme — other themes show their own colours */}
      {appearance.theme === 'divya-raat' && !fillFirstScreen && <CosmicBackground3D />}
      <div
        className={`${fillFirstScreen ? '' : isMobileViewport ? 'space-y-1.5 pb-1' : 'space-y-4 pb-1'} max-w-5xl mx-auto relative z-10`}
        style={{ ['--dj-head-h' as string]: `${stickyHeaderHeight}px` }}
        data-dj-fill-chain={fillFirstScreen ? '' : undefined}
      >
        {/* Date bar: ‹ previous day · date (tap = calendar, 1900–2150) · next day › + Panchang tradition.
            On the first screen of the phone it stands on the live sky, inside the hero. */}
        {!fillFirstScreen && dateBar}

        <div ref={hubAnchorRef} style={{ scrollMarginTop: `${stickyHeaderHeight}px` }} />
        {!fillFirstScreen && (
          <PanjikaMobileTabStrip
            activeSection={mobileSection}
            onSelectSection={handleSelectMobileSection}
            language={language}
            stickyTopPx={stickyHeaderHeight}
            isViewingToday={isViewingToday}
            live={tabLive}
          />
        )}

        {/* ═══ 1. AAJ — 3D Kalachakra hero, Now, 4 limbs, Sun/Moon, Shubh-Ashubh, Rashifal, Festivals, Gita ═══ */}
        {isSectionVisible('today') && (
          <div
            id="panjika-section-today"
            style={sectionScrollMargin}
            data-dj-fill={fillFirstScreen ? '' : undefined}
            className={isMobileViewport ? 'flex flex-col' : 'animate-cosmic-rise space-y-3'}
          >
            {!isMobileViewport && solarSky}
            <DivineHeroSection
              day={heroDay}
              language={language}
              formatNumber={formatNumber}
              formatTime={formatTime}
              tithiLabel={tTithiFromKey(udayaPanjika.tithi.nameKey)}
              nakshatraLabel={tNakshatra(udayaPanjika.nakshatra.nameKey)}
              vaaraLabel={tVaara(udayaPanjika.vaara)}
              vaaraLordLabel={vaaraLord[language]}
              greeting={greeting}
              formattedDateLabel={formattedSelectedDateLabel}
              odiaEraSubtitle={isOdishaState ? odiaDayInfo.regionalCalendar.primaryEra[language] : undefined}
              shloka={heroShloka}
              shlokaVerse={heroShlokaVerse}
              secondaryShlokaVerse={secondaryShlokaVerse}
              paddhatiSlot={
                <PanjikaPaddhatiChip
                  label={activeTraditionName}
                  title={paddhatiTitle}
                  paddhatiId={paddhatiSelectedId}
                  onOpen={() => setPaddhatiOpen(true)}
                />
              }
              nightLabel={odiaDayInfo.ratrimana?.[language === 'or' ? 'strOr' : language === 'hi' ? 'strHi' : 'strEn']}
              rituLabel={odiaDayInfo.rituInfo?.[language]}
              compact={isMobileViewport}
              dateSlot={dateBar}
              tilesSlot={
                <PanjikaFirstTiles language={language} live={tabLive} onSelectSection={handleSelectMobileSection} onSeeAll={() => setMoreOpen(true)} />
              }
              festivalsEn={festNamesEn}
              night={
                ribbon.night && ribbon.slots.length
                  ? {
                      sunset: formatTime(toClockLabel(ribbon.slots[0].start)),
                      sunrise: formatTime(toClockLabel(ribbon.slots[ribbon.slots.length - 1].end)),
                      preDawn: choghadiyaClock.morningNight,
                    }
                  : undefined
              }
              skyPaused={moreOpen || posterOpen || book.open || detail !== null}
              detail={detail}
              onOpenDetail={setDetail}
              onCloseDetail={() => setDetail(null)}
              onOpenMoon3D={() => handleSelectMobileSection('observatory')}
              festivals={festNames}
              tithiDurationStr={
                language === 'or'
                  ? odiaDayInfo.tithiTiming?.durationStrOr
                  : language === 'hi'
                    ? odiaDayInfo.tithiTiming?.durationStrHi
                    : odiaDayInfo.tithiTiming?.durationStrEn
              }
              latitude={currentLocation.latitude}
              longitude={currentLocation.longitude}
              isOdishaState={isOdishaState}
              stateEn={activeStateEn}
              locationBadgeLabel={locationDisplayLabel}
              odiaSolarLabel={isOdishaState ? odiaSolarLabel : undefined}
              lunarMonthLabel={liveLunarMonthLabel}
              suryaRashiLabel={suryaRashiLabel}
              chandraRashiLabel={chandraRashiLabel}
              chandraRashiUntil={chandraRashiUntil}
              regionalDateTitle={
                !isOdishaState
                  ? odiaDayInfo.regionalCalendar.isSolarPrimary
                    ? odiaDayInfo.regionalCalendar.calendarName[language]
                    : L('ଚାନ୍ଦ୍ର ମାସ ଓ ସମ୍ବତ୍', 'चंद्र मास व संवत्', 'Lunar Month & Era')
                  : undefined
              }
              regionalDateLabel={
                !isOdishaState
                  ? odiaDayInfo.regionalCalendar.isSolarPrimary
                    ? odiaDayInfo.regionalCalendar.fullDateLine[language]
                    : liveLunarMonthLabel
                  : undefined
              }
              regionalEraSubtitle={
                !isOdishaState
                  ? regionalEraLine
                  : undefined
              }
              onOpenSharePoster={openSharePoster}
              syncedLivePanjika={isViewingToday ? livePanjika : undefined}
              syncedLiveNow={isViewingToday ? liveNow : undefined}
              nowSlot={
                <>
                  {makeNowCard(isMobileViewport ? 'first' : 'page')}
                  {isMobileViewport && !isViewingToday && (
                    <PanjikaDayTimesCard language={language} items={todayTimingItems} parts={ribbon.parts} onOpen={() => setDetail('shubh')} />
                  )}
                  {!isMobileViewport && <PanjikaQuickRow language={language} />}
                </>
              }
            >
              {!isMobileViewport && (
                <>
                  {shubhCard}
                  {myRashiCard}
                  {nextFestivalsCard}
                  {yatraCard}
                  <div id="panjika-dosha" style={sectionScrollMargin}>{doshaCard}</div>
                  {rulesCard}
                  {bookCard}
                </>
              )}
            </DivineHeroSection>
          </div>
        )}

        {/* Phones & tablets: page edge above the bottom bar; pulled up it shows every other topic as a tile */}
        {isMobileViewport && mobileSection === 'today' && (
          <PanjikaPullSheet language={language} open={moreOpen} onOpenChange={setMoreOpen} topPx={stickyHeaderHeight} edgeHidden>
            {moreSeen && (
              <ForYouTodayCard
                language={language}
                onOpenStatus={() => openMore('status')}
                onOpenPuja={() => {
                  requestCalendarScreen('puja');
                  navigateToTab('calendar');
                }}
                onOpenShubh={() => openMore('shubh')}
              />
            )}
            <PanjikaMoreGrid language={language} onOpen={openMore} />
            {myRashiCard}
            {nextFestivalsCard}
            {supportReady() && <SupportCard language={language} testId="panjika-support" onOpen={openSupport} />}
          </PanjikaPullSheet>
        )}
        {ownScreen && (
          <DetailScreen
            language={language}
            title={ownScreen.title}
            subtitle={formattedSelectedDateLabel}
            onClose={() => setDetail(null)}
            testId={`panjika-detail-${detail}`}
          >
            {ownScreen.body}
          </DetailScreen>
        )}

        {/* ═══ 2. MUHURAT — Day's Kalachakra (sun arc) + sub-tabs: Muhurat · Choghadiya · Hora · Lagna ═══ */}
        {isSectionVisible('timings') && (
          <div id="panjika-section-timings" style={sectionScrollMargin} className="space-y-4 animate-cosmic-rise">
            {!isMobileViewport && (
              <h2 className={sectionTitleCls}>{L('ଶୁଭ ସମୟ ଓ ଚୌଘଡ଼ିଆ', 'शुभ समय व चौघड़िया', 'Shubh Timings & Choghadiya')}</h2>
            )}
            <DivineCommandCenter
              part="clock"
              panjika={udayaPanjika}
              tomorrowSunrise={astroBounds.tomorrowSunrise}
              yesterdaySunset={astroBounds.yesterdaySunset}
              selectedDate={selectedDate}
            />

            {/* Phones: one list at a time. Tablets and wider screens show every list stacked. */}
            {isMobileViewport && (
              <div
                role="tablist"
                aria-label={L('ମୁହୂର୍ତ୍ତ ବିଭାଗ', 'मुहूर्त विभाग', 'Muhurat sections')}
                data-testid="panjika-muhurat-subtabs"
                className="flex gap-1 overflow-x-auto no-scrollbar rounded-full border border-dj-line bg-dj-surface p-1"
              >
                {MUHURAT_SUBTABS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    role="tab"
                    aria-selected={muhuratTab === st.id}
                    data-testid={`panjika-muhurat-subtab-${st.id}`}
                    onClick={() => setMuhuratTab(st.id)}
                    className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-3 min-h-[2.75rem] text-sm font-semibold cursor-pointer transition-colors active:scale-95 ${
                      muhuratTab === st.id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text hover:bg-dj-surface-2'
                    }`}
                  >
                    {st.label[language]}
                  </button>
                ))}
              </div>
            )}

            {isMobileViewport && muhuratTab === 'muhurat' && shubhCard}
            {!isMobileViewport && (
              <DivineCommandCenter
                part="events"
                panjika={udayaPanjika}
                tomorrowSunrise={astroBounds.tomorrowSunrise}
                yesterdaySunset={astroBounds.yesterdaySunset}
                selectedDate={selectedDate}
              />
            )}

            {showMuhuratPanel('muhurat') && (
            <div
              data-testid="panjika-regional-belas-card"
              className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
            >
              <h3 className="text-base font-semibold text-dj-text flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4 text-dj-accent" />
                {isMobileViewport
                  ? L('ତାରାବଳ ଓ ଚନ୍ଦ୍ରବଳ', 'ताराबल व चंद्रबल', 'Tarabala & Chandrabala')
                  : isOdishaState
                  ? L('ବେଳା ଓ ତାରାବଳ', 'बेला व ताराबल', 'Belas & Tarabala')
                  : L('ଆଞ୍ଚଳିକ ଶୁଭ ମୁହୂର୍ତ୍ତ ଓ ତାରାବଳ', 'क्षेत्रीय शुभ मुहूर्त व ताराबल', 'Regional Auspicious Windows & Tarabala')}
                <TwinkleStars seed={13} />
              </h3>

              {odiaDayInfo.regionalCalendar?.tamilTimings && (
                <div
                  data-testid="frontpage-tamil-nalla-neram"
                  className="mb-4 rounded-2xl border border-dj-accent/30 bg-dj-accent/10 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-dj-accent">
                      <Sparkles className="w-4 h-4 text-dj-accent" />
                      <span>
                        {L(
                          'ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ଶୁଭ ସମୟ)',
                          'गौरी नल्ल नेरम् (शुभ समय)',
                          'Gowri Nalla Neram (good times)'
                        )}
                      </span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-dj-accent/15 text-dj-accent border border-dj-accent/30">
                      {odiaDayInfo.regionalCalendar.fullDateLine[language]}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                    {([
                      ['day', L('ଦିନ', 'दिन', 'Day'), odiaDayInfo.regionalCalendar.tamilTimings.gowriDay],
                      ['night', L('ରାତି', 'रात', 'Night'), odiaDayInfo.regionalCalendar.tamilTimings.gowriNight],
                    ] as const).map(([id, label, parts]) => (
                      <div key={id} data-testid={`gowri-${id}`}>
                        <div className="text-sm font-semibold text-dj-muted">{label}</div>
                        {parts.map((g) => (
                          <div key={g.startMin} className="flex justify-between gap-2 border-b border-dj-line py-1.5 text-sm">
                            <span className="font-semibold text-dj-good">{g.name[language]}</span>
                            <span className="text-right text-dj-text tabular-nums">{g.window[language]}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-dj-muted leading-snug">
                    {L('ରାହୁ କାଳ ଓ ଯମଗଣ୍ଡରେ ପଡ଼ୁଥିବା ସମୟ ଛଡ଼ାଯାଇଛି।', 'राहु काल व यमगण्ड में आने वाले समय छोड़ दिए गए हैं।', 'Times that fall in Rahu Kaal or Yamagandam are left out.')}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {/* phones: these windows are already in the list above */}
                {isOdishaState && !isMobileViewport && (
                  <>
                    {belaTile(
                      'kala',
                      'bad',
                      ShieldAlert,
                      L('କାଳ ବେଳା', 'काल बेला', 'Kala Bela'),
                      kalaBelaStr,
                      L('ନୂତନ ମାଙ୍ଗଳିକ କାର୍ଯ୍ୟ ଓ ଯାତ୍ରା ବର୍ଜନୀୟ', 'नवीन मांगलिक कार्य व यात्रा वर्जनीय', 'Avoid new auspicious starts during this Bela'),
                      t('inauspicious')
                    )}
                    {belaTile(
                      'vara',
                      'accent',
                      ShieldAlert,
                      L('ବାର ବେଳା', 'वार बेला', 'Vara Bela'),
                      varaBelaStr,
                      L('ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ନୂତନ ଆରମ୍ଭରେ ସତର୍କତା', 'महत्वपूर्ण नवीन आरंभ में सावधानी', 'Exercise caution for important new beginnings'),
                      t('inauspicious')
                    )}
                  </>
                )}

                {!isMobileViewport && belaTile(
                  'godhuli',
                  'info',
                  Sparkles,
                  L('ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ', 'गोधूलि मुहूर्त', 'Godhuli Muhurta'),
                  godhuliWindowStr,
                  L('ସନ୍ଧ୍ୟା ଆଳତି, ଦୀପଦାନ ଓ ଶାନ୍ତି ପାଠ ପାଇଁ ଅତ୍ୟନ୍ତ ଶୁଭ', 'संध्या आरती, दीपदान व शांति पाठ हेतु अत्यंत शुभ', 'Sacred twilight window for Sandhya Aarti & prayer'),
                  t('auspicious')
                )}

                <div data-testid="panjika-bela-tarabala" className="rounded-2xl border border-dj-info/30 bg-dj-info/10 p-3.5">
                  <div className={`${isMobileViewport ? 'hidden' : 'flex'} items-start justify-between gap-2`}>
                    <div className="text-sm font-semibold text-dj-info flex items-center gap-1.5 min-w-0">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      {L('ତାରାବଳ ଓ ଚନ୍ଦ୍ରବଳ', 'ताराबल व चंद्रबल', 'Tarabala & Chandrabala')}
                    </div>
                    <span className="text-xs bg-dj-info/15 text-dj-info px-2 py-0.5 rounded-full font-semibold shrink-0">
                      {L('ଶୁଭ ରାଶି', 'शुभ राशि', 'Rashi')}
                    </span>
                  </div>
                  <div className="text-sm text-dj-text mt-1.5 leading-snug">
                    <span className="font-semibold">{t('chandrabala_label')}:</span> {chandrabalaLocalized}
                  </div>
                  <div className="text-sm text-dj-muted mt-1 leading-snug">
                    <span className="font-semibold text-dj-text">{t('tarabala_label')}:</span> {tarabalaLocalized}
                  </div>
                </div>
              </div>
            </div>
            )}

            {showMuhuratPanel('choghadiya') && (
              <div id="panjika-muhurat-choghadiya" style={sectionScrollMargin}>
                {choghadiyaPanel}
              </div>
            )}

            {showMuhuratPanel('hora') && (odiaDayInfo.planetaryHoras?.length ?? 0) > 0 && (
              <div id="panjika-muhurat-hora" style={sectionScrollMargin}>
                {horaPanel}
              </div>
            )}

            {showMuhuratPanel('lagna') && (odiaDayInfo.dailyLagnas?.length ?? 0) > 0 && (
              <div id="panjika-muhurat-lagna" style={sectionScrollMargin}>
                {lagnaPanel}
              </div>
            )}

            {/* One row of shortcuts to act on the good times */}
            <section
              data-testid="panjika-muhurat-bridges"
              className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4"
            >
              <h3 className="text-base font-semibold mb-2.5 flex items-center gap-2">
                {L('ଶୁଭ ସମୟର ଉପଯୋଗ କରନ୍ତୁ', 'शुभ समय का उपयोग करें', 'Make use of the good times')}
                <TwinkleStars seed={14} />
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { tab: 'todo', Icon: SquareCheckBig, label: L('କାର୍ଯ୍ୟ ଯୋଡ଼ନ୍ତୁ', 'कार्य जोड़ें', 'Add a task') },
                  { tab: 'mala', Icon: CircleDot, label: L('୧୦୮ ଜପ', '१०८ जप', '108 japa') },
                  { tab: 'meditation', Icon: Flower2, label: L('ଧ୍ୟାନ', 'ध्यान', 'Meditate') },
                  { tab: 'jataka', Icon: Compass, label: L('କୁଣ୍ଡଳୀ', 'कुंडली', 'Kundali') },
                ] as const).map(({ tab, Icon, label }) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`panjika-muhurat-bridge-${tab}`}
                    onClick={() => navigateToTab(tab)}
                    className="flex items-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 min-h-[3rem] text-sm font-semibold text-dj-text hover:border-dj-accent/60 cursor-pointer active:scale-[0.98]"
                  >
                    <Icon className="w-5 h-5 shrink-0 text-dj-accent" aria-hidden="true" />
                    <span className="min-w-0 text-left leading-snug">{label}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ═══ 3. RASHIFAL — 12-Rashi live Chandrabala & bridges to Kundali / Palm / Mala ═══ */}
        {isSectionVisible('rashi') && (
          <div id="panjika-section-rashi" style={sectionScrollMargin} className="space-y-4">
            {!isMobileViewport && (
              <h2 className={sectionTitleCls}>{L('ମୋ ରାଶିଫଳ (୧୨ ରାଶି)', 'मेरा राशिफल (१२ राशि)', 'My Daily Rashifal')}</h2>
            )}
          <div className="animate-cosmic-rise" style={{ animationDelay: '0.05s' }}>
            {rashiPanel}
            {ghataPanel}
          </div>
          {/* Ad strip: only after the Rashifal and the festival list (adPlaces.ts); wide screens show both sections, so one is enough */}
          {isMobileViewport && <SmartBannerAd page="panjika" place="rashi" />}
          </div>
        )}

        {/* ═══ 4. 3D AAKASH — 3D Moon observatory + 3D Navagraha rashi chakra & live graha transit ═══ */}
        {isSectionVisible('observatory') && (
          <div id="panjika-section-observatory" style={sectionScrollMargin} className="space-y-4">
            {!isMobileViewport && (
              <h2 className={sectionTitleCls}>{L('3D ଚନ୍ଦ୍ର ଓ ନବଗ୍ରହ', '3D चंद्र व नवग्रह', '3D Moon & Navagraha')}</h2>
            )}
            {skyPanel}
          </div>
        )}

        {/* ═══ 5. PARV-VRAT — upcoming regional & Vedic festivals and vrats ═══ */}
        {isSectionVisible('festivals') && (
          <div id="panjika-section-festivals" style={sectionScrollMargin} className="space-y-4">
            {!isMobileViewport && (
              <h2 className={sectionTitleCls}>{L('ପର୍ବ-ବ୍ରତ', 'पर्व-व्रत', 'Festivals & Vrats')}</h2>
            )}
            <div className="animate-cosmic-rise">
              {festivalsPanel}
            </div>
            <SmartBannerAd page="panjika" place="festivals" />
          </div>
        )}

      </div>

      {/* Panchang tradition picker (regional Panchangs; in Odisha a note on how the Panji is worked out) */}
      <PanjikaPaddhatiSheet
        open={paddhatiOpen}
        onClose={() => setPaddhatiOpen(false)}
        language={language}
        title={paddhatiTitle}
        options={paddhatiOptions}
        selectedId={paddhatiSelectedId}
        onSelect={handleSelectTradition}
        noteText={isOdishaState ? ODIA_TRADITION_NOTE[language] : odiaDayInfo.panjikaNotes ? odiaDayInfo.panjikaNotes[language] || odiaDayInfo.panjikaNotes.en : undefined}
      />

      {/* Panchang book: read the day page by page, save / share it as PDF (lazy chunk) */}
      {book.open && (
        <Suspense fallback={null}>
          <PanchangBookReader
            open={book.open}
            data={bookData}
            language={language}
            formatNumber={formatNumber}
            autoPdf={book.autoPdf}
            onClose={() => setBook({ open: false, autoPdf: false })}
          />
        </Suspense>
      )}

      {/* Morning / Evening / Night 20+20 Daily Status Photo & 9:16 Video Studio Modal (lazy-mounted so closed modal never triggers deep getters!) */}
      {posterOpen && (
        <Suspense fallback={null}>
        <ViralPanchangCardModal
          open={posterOpen}
          initialLayout={posterVerse ? 'verse' : undefined}
          onClose={() => setPosterOpen(false)}
          isOdishaState={isOdishaState}
          isViewingToday={isViewingToday}
          dayInfo={odiaDayInfo}
          stateName={activeStateLabel[language]}
          stateEn={activeStateEn}
          editionId={editionId}
          lat={currentLocation.latitude}
          lon={currentLocation.longitude}
          cityLabel={locationDisplayLabel}
          dateLabel={formattedSelectedDateLabel}
          regionalDateLine={regionalDateLine}
          tithiLabel={tTithiFromKey(udayaPanjika.tithi.nameKey)}
          vaaraLabel={tVaara(udayaPanjika.vaara)}
          nakshatraLabel={tNakshatra(udayaPanjika.nakshatra.nameKey)}
          sunrise={formatTime(udayaPanjika.sunrise)}
          sunset={formatTime(udayaPanjika.sunset)}
          abhijitWindow={bestWindowPreview}
          isAbhijitAuspicious={isAbhijitAuspicious}
          abhijitLabel={isAbhijitAuspicious ? undefined : L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')}
          rahuKaalWindow={rahuKaalWindowStr}
          festivalLabel={festNames[0]}
          shlokaSanskrit={
            posterVerse ? posterVerse.sanskrit : posterShlokaMode === 'secondary' ? secondaryShlokaVerse.sanskrit : heroShlokaVerse.sanskrit
          }
          shlokaMeaning={
            posterVerse ? posterVerse.meaning : posterShlokaMode === 'secondary' ? secondaryShlokaVerse.meaning : heroShlokaVerse.meaning
          }
          shlokaRef={
            posterVerse ? posterVerse.reference : posterShlokaMode === 'secondary' ? secondaryShlokaVerse.reference : heroShlokaVerse.reference
          }
        />
        </Suspense>
      )}
    </div>
  );
};
export default PanjikaView;
