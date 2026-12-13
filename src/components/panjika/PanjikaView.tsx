import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika } from '../../types/panjika';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { ODIA_PANJIKA_SOURCES, PanjikaSource } from '../../core/panjika/odisha_data';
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
  Sun,
  Moon,
  Clock,
  ShieldAlert,
  Sparkles,
  Compass,
  Award,
  Info,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Flower2,
  SquareCheckBig,
} from 'lucide-react';
import { CosmicBackground3D } from '../home/CosmicBackground3D';
import { DivineHeroSection } from '../home/DivineHeroSection';
import { DivineCommandCenter } from '../home/DivineCommandCenter';
import { ChoghadiyaHUD } from '../home/ChoghadiyaHUD';
import { CHOGHADIYA_QUALITY, buildChoghadiyaClock } from '../home/choghadiyaClock';
import { GrahaTransitStrip } from '../home/GrahaTransitStrip';
import { MoonOrb3D } from '../home/MoonOrb3D';
import { UpcomingFestivals, scanUpcomingFestivals } from '../home/UpcomingFestivals';
import type { NavTab } from '../layout/NavigationBar';
import { PANJIKA_DATE_CHANGED_EVENT } from '../layout/Header';
import { DailyRashiPulseStrip } from './DailyRashiPulseStrip';
import { PanjikaMobileSectionId, PanjikaMobileTabStrip, type PanjikaTabLive } from './PanjikaMobileHub';
import { PanjikaDateBar, PanjikaPaddhatiChip, PanjikaPaddhatiSheet, type PaddhatiOption } from './PanjikaDateBar';
import {
  PanjikaBookCard,
  PanjikaDayTimesCard,
  PanjikaMyRashiCard,
  PanjikaNextFestivalsCard,
  PanjikaNowCard,
  PanjikaRulesCard,
  PanjikaShubhAshubhCard,
  buildShubhAshubhItems,
  type FestivalPreviewItem,
  type TimingItem,
} from './PanjikaTodayCards';
import { ViralPanchangCardModal } from './ViralPanchangCardModal';
import { YatraDishaCard } from './YatraDishaCard';
import { PanjikaPullSheet } from './PanjikaPullSheet';
import { GitaVersePage, gitaVerseText, type GitaVerseText } from './GitaVersePage';
import { PanjikaMoreGrid, type PanjikaDetailId, type PanjikaMoreId } from './PanjikaMoreGrid';
import { DetailScreen } from '../ui/DetailScreen';
import { openCompass } from '../../core/ui/compass';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { PanjikaQuickRow } from './PanjikaQuickRow';
import { SolarSystemSky } from '../home/SolarSystemSky';
import { PANJIKA_TARGET_EVENT, takePanjikaTarget } from '../../core/ui/panjikaTarget';
import { PanjikaHoraCard, PanjikaLagnaCard } from './PanjikaHoraLagna';
import { PANCHANG_BOOK_PAGE_COUNT, VAARA_LORDS, buildPanchangBook, type PanchangBookData } from './panchangBook';
import { TwinkleStars } from '../common/TwinkleStars';
import { useAppearance } from '../../core/ui/appearance';
import { TWELVE_RASHIS, hasSavedUserRashi, loadSavedUserRashiIndex, resolveRashiIndexFromKey } from '../../core/panjika/dailyRashiEngine';
import {
  ALL_PANCHANG_EDITIONS,
  PAN_INDIA_PANCHANG_EDITIONS,
  ODIA_PANJIKA_EDITIONS,
  OdishaCityLocation,
  OdiaPanjikaEdition,
  calculateGhataChakra,
  calculateOdiaCalendarDay,
  getPanjikaEditionMetaI18n,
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
    return EDITION_TO_SOURCE[editionId] || (ODIA_PANJIKA_SOURCES.some((s) => s.id === editionId) ? editionId : null);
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
  const [detail, setDetail] = useState<PanjikaDetailId | null>(null);
  // A section opened from a tile: back returns to the tiles, not to the top
  const [mobileSection, setMobileSection] = useState<PanjikaMobileSectionId>('today');
  const [muhuratTab, setMuhuratTab] = useState<MuhuratSubTab>('muhurat');
  const [disclaimerOpenMobile, setDisclaimerOpenMobile] = useState(false);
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
      saveUserLocation(rep);
      setCurrentLocation(savedCityToPlaceLocation(rep));
    }
  };

  // Visibility-safe live clock ticker (paused on background tabs and when viewing non-today dates)
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  // Sync live clock immediately whenever selectedDate changes (prevents midnight/non-today stale jumps)
  useEffect(() => {
    setLiveNow(new Date());
  }, [selectedDate]);

  const isViewingToday = useMemo(() => {
    const istToday = getIstCivilDateParts(liveNow);
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    return selectedDate === todayIso;
  }, [selectedDate, liveNow]);

  useVisibilitySafeInterval(() => setLiveNow(new Date()), isViewingToday ? 30000 : null);

  const editionId: OdiaPanjikaEdition['id'] = useMemo(() => {
    if (isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id'])) {
      return selectedSourceId as OdiaPanjikaEdition['id'];
    }
    return SOURCE_TO_EDITION[selectedSourceId] || 'srimandir';
  }, [selectedSourceId]);

  const activeSource: PanjikaSource = useMemo(() => {
    if (isOdishaState) {
      const src = ODIA_PANJIKA_SOURCES.find((s) => s.id === selectedSourceId) || ODIA_PANJIKA_SOURCES[0];
      const odEd = ODIA_PANJIKA_EDITIONS.find((e) => e.id === editionId);
      return odEd
        ? { ...src, authority: getPanjikaEditionMetaI18n(odEd, language).authority }
        : src;
    }
    const ed =
      PAN_INDIA_PANCHANG_EDITIONS.find((e) => e.id === editionId) ||
      ALL_PANCHANG_EDITIONS.find((e) => e.id === editionId) ||
      PAN_INDIA_PANCHANG_EDITIONS[0];
    const metaEn = getPanjikaEditionMetaI18n(ed, 'en');
    const metaHi = getPanjikaEditionMetaI18n(ed, 'hi');
    const metaOr = getPanjikaEditionMetaI18n(ed, 'or');
    const chosenMeta = language === 'or' ? metaOr : language === 'hi' ? metaHi : metaEn;
    return {
      id: ed.id,
      name: { or: ed.nameOr, hi: ed.nameHi, en: ed.nameEn },
      tradition: chosenMeta.tradition,
      authority: chosenMeta.authority,
      description: {
        or: ed.descriptionOr,
        hi: ed.descriptionHi,
        en: ed.descriptionEn,
      },
    };
  }, [isOdishaState, selectedSourceId, editionId, language]);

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

  const amritaBelaStr =
    language === 'or'
      ? odiaDayInfo.belas.amritaOr || odiaDayInfo.belas.amrita
      : language === 'hi'
        ? odiaDayInfo.belas.amritaHi || odiaDayInfo.belas.amritaEn || odiaDayInfo.belas.amrita
        : odiaDayInfo.belas.amritaEn || odiaDayInfo.belas.amrita;
  const mahendraBelaStr =
    language === 'or'
      ? odiaDayInfo.belas.mahendraOr || odiaDayInfo.belas.mahendra
      : language === 'hi'
        ? odiaDayInfo.belas.mahendraHi || odiaDayInfo.belas.mahendraEn || odiaDayInfo.belas.mahendra
        : odiaDayInfo.belas.mahendraEn || odiaDayInfo.belas.mahendra;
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

  const isPreDawn = useMemo(() => {
    if (!isViewingToday) return false;
    const m = udayaPanjika.sunrise.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!m) return false;
    let h = parseInt(m[1], 10) % 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
    const srMin = h * 60 + parseInt(m[2], 10);
    return getIstClockMinutes(liveNow) < srMin;
  }, [isViewingToday, liveNow, udayaPanjika.sunrise]);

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

  const lunarMonthLabel =
    language === 'or'
      ? odiaDayInfo.lunarMonthName.or.endsWith('ମାସ')
        ? odiaDayInfo.lunarMonthName.or
        : `${odiaDayInfo.lunarMonthName.or} ମାସ`
      : language === 'hi'
        ? odiaDayInfo.lunarMonthName.hi.endsWith('मास')
          ? odiaDayInfo.lunarMonthName.hi
          : `${odiaDayInfo.lunarMonthName.hi} मास`
        : /masa|month/i.test(odiaDayInfo.lunarMonthName.en)
          ? odiaDayInfo.lunarMonthName.en
          : `${odiaDayInfo.lunarMonthName.en} Masa`;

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

  const festNames = useMemo(() => {
    if (odiaDayInfo.festivals && odiaDayInfo.festivals.length > 0) {
      return odiaDayInfo.festivals.map((f) =>
        language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi : f.nameEn
      );
    }
    const FALLBACK_FEST_I18N: Record<string, { or: string; hi: string; en: string }> = {
      'Ekadashi Vrata': { or: 'ଏକାଦଶୀ ବ୍ରତ', hi: 'एकादशी व्रत', en: 'Ekadashi Vrata' },
      'Pradosha Vrata': { or: 'ପ୍ରଦୋଷ ବ୍ରତ', hi: 'प्रदोष व्रत', en: 'Pradosha Vrata' },
      'Masika Shivaratri': { or: 'ମାସିକ ଶିବରାତ୍ରୀ', hi: 'मासिक शिवरात्रि', en: 'Masika Shivaratri' },
      'Purnima': { or: 'ପୂର୍ଣ୍ଣିମା ବ୍ରତ', hi: 'पूर्णिमा व्रत', en: 'Purnima' },
      'Amavasya': { or: 'ଅମାବାସ୍ୟା', hi: 'अमावस्या', en: 'Amavasya' },
    };
    return udayaPanjika.festivals.map((raw) => {
      const m = FALLBACK_FEST_I18N[raw];
      return m ? (language === 'or' ? m.or : language === 'hi' ? m.hi : m.en) : raw;
    });
  }, [odiaDayInfo.festivals, udayaPanjika.festivals, language]);

  const vaaraLord = VAARA_LORDS[udayaPanjika.vaara] || VAARA_LORDS.Ravivara;
  const abhijitWindowStr = `${formatTime(mu.abhijit.start)} – ${formatTime(mu.abhijit.end)}`;
  const rahuKaalWindowStr = `${formatTime(mu.rahuKaal.start)} – ${formatTime(mu.rahuKaal.end)}`;
  const bestWindowPreview = isAbhijitAuspicious
    ? abhijitWindowStr
    : isOdishaState
      ? amritaBelaStr
      : vijayaWindowStr;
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
      setDetail(null);
      setMoreOpen(false);
      if (target === 'book') {
        setBook({ open: true, autoPdf: false });
      } else if (target === 'status') {
        setPosterShlokaMode('primary');
        setPosterVerse(null);
        setPosterOpen(true);
      } else if (target === 'disha' && window.matchMedia('(max-width: 1023px)').matches) {
        setMobileSection('today');
        setDetail('disha');
      } else if (target === 'disha') {
        setMobileSection('today');
        scrollToId('panjika-yatra-disha');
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
        ? ODIA_PANJIKA_SOURCES.map((source) => ({
            id: source.id,
            label: source.name[language],
            description: source.description?.[language],
          }))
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
  // Next Amrit / Shubh / Labh Choghadiya after now (today only) for the "Now" card
  const nextShubhSlot = useMemo(() => {
    const c = choghadiyaClock;
    if (!c.isViewingToday) return null;
    const seq = c.inDay
      ? [...c.daySlots, ...c.nightSlots]
      : c.morningNight
        ? [...c.nightSlots, ...c.daySlots]
        : c.nightSlots;
    const nowMs = liveNow.getTime();
    return seq.find((s) => s.start.getTime() > nowMs && CHOGHADIYA_QUALITY[s.name] === 'good') || null;
  }, [choghadiyaClock, liveNow]);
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

  // ── Shubh / Ashubh list for the Aaj card ──
  const todayTimingItems: TimingItem[] = useMemo(
    () => buildShubhAshubhItems({ language, adv, mu, isOdishaState, isAbhijitAuspicious, formatTime }),
    [adv, mu, language, isOdishaState, isAbhijitAuspicious, formatTime]
  );

  // ── Next festivals as short preview items (Aaj card shows 2, the Panchang book shows 6) ──
  const scanFestivalPreview = (maxCount: number, maxDays: number): FestivalPreviewItem[] => {
    const { upcoming } = scanUpcomingFestivals({
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      selectedDate,
      editionId,
      stateEn: activeStateEn,
      maxCount,
      startOffset: 1,
      maxDays,
    });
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
        title: language === 'or' ? f.titleOr : language === 'hi' ? f.titleHi : f.titleEn,
        dateLabel,
        daysAway: f.daysAway,
        isHoliday: f.isHoliday,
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
      paddhatiLabel: activeSource.name[language],
      upcoming: bookUpcoming,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.open, bookUpcoming, odiaDayInfo, selectedDate, currentLocation, isOdishaState, isViewingToday, locationDisplayLabel, formattedSelectedDateLabel, regionalDateLine, activeSource, language]);

  // Detailed 5 limbs (Tithi paksha & progress, Vaara lord, Nakshatra pada & lord, Yoga index, Karana type)
  // — shown inside the Today Panchang card under "Full details".
  const limbsDetailTiles = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
    {/* Limb 1: Tithi */}
    <div className="rounded-2xl bg-dj-surface-2 p-3.5 flex flex-col justify-between min-w-0">
    <div>
      <div className="flex items-center justify-between text-xs text-dj-accent font-bold mb-1.5">
        <span>{formatNumber(1)}. {t('tithi')}</span>
        <Moon className="w-4 h-4 text-dj-info" />
      </div>
      <div className="text-base font-bold text-dj-text leading-snug">
        {tTithiFromKey(activePanjika.tithi.nameKey)}
      </div>
      <div className="text-[0.8125rem] text-dj-accent mt-1 font-semibold">
        {t('paksha_label')}:{' '}
        {activePanjika.tithi.paksha === 'Shukla'
          ? L('ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla Paksha')
          : L('କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna Paksha')}
      </div>
      <div className="text-xs text-dj-muted mt-1 leading-snug">
        {isViewingToday && activePanjika.tithi.nameKey !== udayaPanjika.tithi.nameKey ? (
          <>
            <span className="text-dj-good font-semibold">
              {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
              {formatTime(activePanjika.tithi.endTime)}
              {activePanjika.tithi.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
            </span>
            <div className="text-xs text-dj-muted mt-0.5">
              {isPreDawn
                ? L('ଆସନ୍ତା ଉଦୟ:', 'आगामी सूर्योदय:', 'Upcoming Sunrise:')
                : L('ଉଦୟ:', 'उदय:', 'Sunrise:')}{' '}
              {odiaDayInfo.tithiTiming[language === 'or' ? 'durationStrOr' : language === 'hi' ? 'durationStrHi' : 'durationStrEn']}
            </div>
          </>
        ) : (
          odiaDayInfo.tithiTiming[
            language === 'or'
              ? 'durationStrOr'
              : language === 'hi'
                ? 'durationStrHi'
                : 'durationStrEn'
          ]
        )}
      </div>
    </div>
    <div className="mt-3">
      <div className="flex justify-between text-xs text-dj-muted mb-1">
        <span>{L('ତିଥି ଭୋଗ', 'तिथि भोग', 'Traversed')}</span>
        <span className="text-dj-accent font-bold">
          {formatNumber(activePanjika.tithi.percentage)}%
        </span>
      </div>
      <div className="w-full bg-dj-line rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-cosmic-celestial to-cosmic-gold h-1.5 rounded-full"
          style={{ width: `${Math.max(4, activePanjika.tithi.percentage)}%` }}
        />
      </div>
    </div>
    </div>

    {/* Limb 2: Vaara */}
    <div className="rounded-2xl bg-dj-surface-2 p-3.5 flex flex-col justify-between min-w-0">
    <div>
      <div className="flex items-center justify-between text-xs text-dj-accent font-bold mb-1.5">
        <span>{formatNumber(2)}. {L('ବାର (ବାସର)', 'वार (वासर)', 'Vaara (Weekday)')}</span>
        <Sun className="w-4 h-4 text-dj-accent" />
      </div>
      <div className="text-base font-bold text-dj-text leading-snug">
        {tVaara(udayaPanjika.vaara)}
        {isPreDawn && (
          <span className="inline-block ml-1.5 rounded-full border border-dj-info/30 bg-dj-info/15 px-1.5 py-0.5 text-xs font-bold text-dj-info align-middle">
            {L('ସୂର୍ଯ୍ୟୋଦୟ ପୂର୍ବ', 'सूर्योदय पूर्व', 'Pre-Sunrise')}
          </span>
        )}
      </div>
      <div className="text-[0.8125rem] text-dj-accent mt-1 font-semibold">
        {L('ଗ୍ରହ ଅଧିପତି:', 'ग्रह अधिपति:', 'Lord:')} {vaaraLord[language]}
      </div>
    </div>
    <div className="mt-3 pt-2 border-t border-dj-line text-xs text-dj-good leading-snug break-words">
      {odiaDayInfo.rituInfo[language]}
    </div>
    </div>

    {/* Limb 3: Nakshatra */}
    <div className="rounded-2xl bg-dj-surface-2 p-3.5 flex flex-col justify-between min-w-0">
    <div>
      <div className="flex items-center justify-between text-xs text-dj-accent font-bold mb-1.5">
        <span>{formatNumber(3)}. {t('nakshatra')}</span>
        <Compass className="w-4 h-4 text-dj-accent" />
      </div>
      <div className="text-base font-bold text-dj-text leading-snug">
        {tNakshatra(activePanjika.nakshatra.nameKey)}
      </div>
      <div className="text-[0.8125rem] text-dj-accent mt-1 font-semibold">
        {t('pada_label')} {formatNumber(activePanjika.nakshatra.pada)} • {t('ruler_label')}:{' '}
        {tGraha(activePanjika.nakshatra.ruler)}
      </div>
      <div className="text-xs text-dj-muted mt-1 leading-snug">
        {isViewingToday &&
        (activePanjika.nakshatra.nameKey !== udayaPanjika.nakshatra.nameKey ||
          activePanjika.nakshatra.pada !== udayaPanjika.nakshatra.pada) ? (
          <>
            {activePanjika.nakshatra.endTime && (
              <div className="text-dj-good font-semibold">
                {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
                {formatTime(activePanjika.nakshatra.endTime)}
                {activePanjika.nakshatra.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
              </div>
            )}
            <div className="text-xs text-dj-muted mt-0.5">
              {isPreDawn
                ? L('ଆସନ୍ତା ଉଦୟ:', 'आगामी सूर्योदय:', 'Upcoming Sunrise:')
                : L('ଉଦୟ:', 'उदय:', 'Sunrise:')}{' '}
              {odiaDayInfo.nakshatraTiming[language === 'or' ? 'durationStrOr' : language === 'hi' ? 'durationStrHi' : 'durationStrEn']}
            </div>
          </>
        ) : (
          odiaDayInfo.nakshatraTiming[
            language === 'or'
              ? 'durationStrOr'
              : language === 'hi'
                ? 'durationStrHi'
                : 'durationStrEn'
          ]
        )}
      </div>
    </div>
    <div className="mt-3">
      <div className="w-full bg-dj-line rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-cosmic-saffron to-cosmic-gold h-1.5 rounded-full"
          style={{ width: `${Math.max(4, activePanjika.nakshatra.percentage)}%` }}
        />
      </div>
    </div>
    </div>

    {/* Limb 4: Yoga (with real bisected end time, next Yoga & progress bar) */}
    <div className="rounded-2xl bg-dj-surface-2 p-3.5 flex flex-col justify-between min-w-0">
    <div>
      <div className="flex items-center justify-between text-xs text-dj-accent font-bold mb-1.5">
        <span>{formatNumber(4)}. {t('yoga')}</span>
        <Sparkles className="w-4 h-4 text-dj-accent" />
      </div>
      <div className="text-base font-bold text-dj-text leading-snug">
        {tYoga(activePanjika.yoga.nameKey)}
      </div>
      <div className="text-[0.8125rem] text-dj-muted mt-1">
        {t('index_label')}: {formatNumber(activePanjika.yoga.number)} {t('of_27')}
      </div>
      {activePanjika.yoga.endTime && (
        <div className="text-xs text-dj-accent mt-1 leading-snug">
          {L('ପର୍ଯ୍ୟନ୍ତ:', 'तक:', 'Until:')} {formatTime(activePanjika.yoga.endTime)}
          {activePanjika.yoga.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
          {activePanjika.yoga.nextNameKey ? ` → ${tYoga(activePanjika.yoga.nextNameKey)}` : ''}
        </div>
      )}
    </div>
    <div className="mt-3 space-y-2">
      {typeof activePanjika.yoga.percentage === 'number' && (
        <div className="w-full bg-dj-line rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-violet-400 to-amber-300 h-1.5 rounded-full"
            style={{ width: `${Math.max(4, activePanjika.yoga.percentage)}%` }}
          />
        </div>
      )}
      <div className="pt-1.5 border-t border-dj-line text-xs text-dj-info leading-snug break-words">
        {suryaRashiLabel}
      </div>
    </div>
    </div>

    {/* Limb 5: Karana (Dual Karana 1 -> 2, real end time & Vishti/Bhadra caution alert) */}
    <div className="rounded-2xl bg-dj-surface-2 p-3.5 flex flex-col justify-between min-w-0">
    <div>
      <div className="flex items-center justify-between text-xs text-dj-accent font-bold mb-1.5">
        <span>{formatNumber(5)}. {t('karana')}</span>
        <Award className="w-4 h-4 text-dj-good" />
      </div>
      <div className="flex items-center flex-wrap gap-1.5">
        <span className="text-base font-bold text-dj-text leading-snug">
          {tKarana(activePanjika.karana.nameKey)}
        </span>
        {activePanjika.karana.nameKey === 'Vishti' && (
          <span className="rounded-full border border-dj-bad/40 bg-dj-bad/15 px-1.5 py-0.5 text-xs font-black text-dj-bad">
            {L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')}
          </span>
        )}
      </div>
      <div className="text-[0.8125rem] text-dj-good mt-1 uppercase font-semibold">
        {tKaranaType(activePanjika.karana.type)} ({formatNumber(activePanjika.karana.number)}/{formatNumber(60)})
      </div>
      {(activePanjika.karana.endTime || activePanjika.karana.secondNameKey) && (
        <div className="text-xs text-dj-muted mt-1 leading-snug">
          {activePanjika.karana.endTime
            ? `${L('ପର୍ଯ୍ୟନ୍ତ', 'तक', 'Until')} ${formatTime(activePanjika.karana.endTime)}${
                activePanjika.karana.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''
              }`
            : ''}
          {activePanjika.karana.secondNameKey
            ? ` → ${tKarana(activePanjika.karana.secondNameKey)}`
            : ''}
        </div>
      )}
    </div>
    <div className="mt-3 space-y-2">
      {typeof activePanjika.karana.percentage === 'number' && (
        <div className="w-full bg-dj-line rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-emerald-400 to-amber-300 h-1.5 rounded-full"
            style={{ width: `${Math.max(4, activePanjika.karana.percentage)}%` }}
          />
        </div>
      )}
      <div className="pt-1.5 border-t border-dj-line text-xs text-dj-accent leading-snug break-words">
        {chandraRashiLabel}
      </div>
    </div>
    </div>
    </div>
  );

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
      items={todayTimingItems}
      isViewingToday={isViewingToday}
      nowIstMinutes={nowIstMinutes}
      onSeeAll={() => handleSelectMobileSection('timings')}
      showFinished={isMobileViewport}
    />
  );
  const myRashiCard = (
    <PanjikaMyRashiCard
      language={language}
      formatNumber={formatNumber}
      chandraRashiIndex={chandraRashiIndex}
      tithiNumber={activePanjika.tithi.number}
      astroContext={{
        weekdayIdx: odiaDayInfo.weekdayIdx,
        nakshatraNumber: activePanjika.nakshatra.number,
        yogaNumber: activePanjika.yoga.number,
        karanaNameKey: activePanjika.karana.nameKey,
        isViewingToday,
        isAbhijitAuspicious,
      }}
      onOpen={() => (isMobileViewport ? setDetail('rashi') : handleSelectMobileSection('rashi'))}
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
  const rulesCard = (
    <PanjikaRulesCard
      language={language}
      aharaRule={foodRestrictionLocalized || undefined}
      ritu={odiaDayInfo.rituInfo?.[language]}
      ratrimana={
        odiaDayInfo.ratrimana
          ? language === 'or'
            ? odiaDayInfo.ratrimana.strOr
            : language === 'hi'
              ? odiaDayInfo.ratrimana.strHi
              : odiaDayInfo.ratrimana.strEn
          : undefined
      }
    />
  );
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
          ? document.getElementById('panjika-graha-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          : handleSelectMobileSection('observatory')
      }
    />
  );

  const choghadiyaPanel = (
                <ChoghadiyaHUD
                  panjika={udayaPanjika}
                  tomorrowSunrise={astroBounds.tomorrowSunrise}
                  yesterdaySunset={astroBounds.yesterdaySunset}
                  selectedDate={selectedDate}
                />
  );
  const horaPanel = (
                <PanjikaHoraCard
                  language={language}
                  formatTime={formatTime}
                  horas={odiaDayInfo.planetaryHoras ?? []}
                  nowIstMinutes={isViewingToday ? nowIstMinutes : null}
                />
  );
  const lagnaPanel = (
                <PanjikaLagnaCard
                  language={language}
                  formatNumber={formatNumber}
                  formatTime={formatTime}
                  lagnas={odiaDayInfo.dailyLagnas ?? []}
                  nowIstMinutes={isViewingToday ? nowIstMinutes : null}
                />
  );
  const rashiPanel = (
            <DailyRashiPulseStrip
              chandraRashiIndex={chandraRashiIndex}
              tithiNumber={activePanjika.tithi.number}
              abhijitWindowLabel={
                isAbhijitAuspicious
                  ? abhijitWindowStr
                  : isOdishaState
                    ? amritaBelaStr
                    : vijayaWindowStr
              }
              bestWindowName={
                isAbhijitAuspicious
                  ? isViewingToday
                    ? L('ଆଜିର ଶ୍ରେଷ୍ଠ ସମୟ (ଅଭିଜିତ୍)', 'आज का श्रेष्ठ समय (अभिजित्)', 'Best Window (Abhijit)')
                    : L('ଶ୍ରେଷ୍ଠ ଶୁଭ ସମୟ (ଅଭିଜିତ୍)', 'श्रेष्ठ शुभ समय (अभिजित्)', 'Best Window (Abhijit)')
                  : isOdishaState
                    ? L('ଶ୍ରେଷ୍ଠ ଶୁଭ ସମୟ (ଅମୃତ ବେଳା)', 'श्रेष्ठ शुभ समय (अमृत बेला)', 'Best Window (Amrita Bela)')
                    : L('ଶ୍ରେଷ୍ଠ ଶୁଭ ସମୟ (ବିଜୟ ମୁହୂର୍ତ୍ତ)', 'श्रेष्ठ शुभ समय (विजय मुहूर्त)', 'Best Window (Vijaya Muhurta)')
              }
              selectedDate={selectedDate}
              formattedDateLabel={formattedSelectedDateLabel}
              isViewingToday={isViewingToday}
              astroContext={{
                weekdayIdx: odiaDayInfo.weekdayIdx,
                nakshatraNumber: activePanjika.nakshatra.number,
                yogaNumber: activePanjika.yoga.number,
                karanaNameKey: activePanjika.karana.nameKey,
                isViewingToday,
                isAbhijitAuspicious,
              }}
              ghataChecker={(rashiIdx) => {
                const g = activeGhataChakra?.[rashiIdx];
                return {
                  isGhataVara: Boolean(g?.isGhataVara),
                  isGhataTithi: Boolean(g?.isGhataTithi),
                };
              }}
              onNavigate={navigateToTab}
            />
  );
  const skyPanel = (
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
            <div id="panjika-graha-3d" className="animate-cosmic-rise" style={{ ...sectionScrollMargin, animationDelay: '0.12s' }}>
              <GrahaTransitStrip
                selectedDate={selectedDate}
                sunrise={udayaPanjika.sunrise}
                onNavigate={navigateToTab}
              />
            </div>
    </>
  );
  const festivalsPanel = (
              <UpcomingFestivals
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

  const openMore = (id: PanjikaMoreId) => {
    if (id === 'compass') openCompass();
    else if (id === 'book') setBook({ open: true, autoPdf: false });
    else if (id === 'status') openSharePoster();
    else setDetail(id);
  };
  // Built only for the topic that is open (limbs, sun and temple are drawn by DivineHeroSection)
  const ownScreens: Partial<Record<PanjikaDetailId, () => { title: string; body: React.ReactNode }>> = {
    shubh: () => ({ title: L('ଶୁଭ-ଅଶୁଭ ସମୟ', 'शुभ-अशुभ समय', 'Good & bad times'), body: shubhCard }),
    disha: () => ({ title: L('ଯାତ୍ରା ଦିଗ', 'यात्रा की दिशा', 'Travel direction'), body: yatraCard }),
    rules: () => ({ title: L('ଆଜିର ନିୟମ', 'आज के नियम', 'Rules of the day'), body: rulesCard }),
    choghadiya: () => ({ title: L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya'), body: choghadiyaPanel }),
    hora: () => ({ title: L('ହୋରା', 'होरा', 'Hora'), body: horaPanel }),
    lagna: () => ({ title: L('ଦୈନିକ ଲଗ୍ନ', 'दैनिक लग्न', 'Daily Lagna'), body: lagnaPanel }),
    rashi: () => ({ title: L('ରାଶିଫଳ', 'राशिफल', 'Rashifal'), body: rashiPanel }),
    festivals: () => ({ title: L('ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'आगामी पर्व व व्रत', 'Upcoming festivals'), body: festivalsPanel }),
    sky: () => ({ title: L('3D ଆକାଶ', '3D आकाश', '3D sky'), body: skyPanel }),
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
  const tabLive: Partial<Record<PanjikaMobileSectionId, PanjikaTabLive>> = {
    today: { text: tTithiFromKey(activePanjika.tithi.nameKey).trim().split(/\s+/).pop() || '' },
    timings:
      nowQuality === 'good'
        ? { text: L('ଏବେ ଶୁଭ', 'अभी शुभ', 'Good now'), tone: 'good' }
        : nowQuality === 'bad'
          ? { text: L('ଏବେ ଅଶୁଭ', 'अभी अशुभ', 'Bad now'), tone: 'bad' }
          : nowQuality
            ? { text: L('ଏବେ ମଧ୍ୟମ', 'अभी मध्यम', 'Neutral') }
            : { text: L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Timings') },
    rashi: { text: hasSavedUserRashi() ? TWELVE_RASHIS[loadSavedUserRashiIndex()]?.name[language] ?? '' : L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Pick yours') },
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

  return (
    <div className="relative">
      {/* Immersive cosmic sky only behind the default "Divya Raat" theme — other themes show their own colours */}
      {appearance.theme === 'divya-raat' && <CosmicBackground3D />}
      <div className={`${isMobileViewport ? 'space-y-1.5' : 'space-y-4'} max-w-5xl mx-auto pb-1 relative z-10`}>
        {/* Date bar: ‹ previous day · date (tap = calendar, 1900–2150) · next day › + Panchang tradition */}
        <PanjikaDateBar
          ref={topControlRef}
          language={language}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          isViewingToday={isViewingToday}
          onGoToday={goToToday}
          weekdayLabel={tVaara(udayaPanjika.vaara)}
          dateLabel={formattedSelectedDateLabel}
        />

        <div ref={hubAnchorRef} style={{ scrollMarginTop: `${stickyHeaderHeight}px` }} />
        <PanjikaMobileTabStrip
          activeSection={mobileSection}
          onSelectSection={handleSelectMobileSection}
          language={language}
          stickyTopPx={stickyHeaderHeight}
          isViewingToday={isViewingToday}
          live={tabLive}
        />

        {/* ═══ 1. AAJ — 3D Kalachakra hero, Now, 4 limbs, Sun/Moon, Shubh-Ashubh, Rashifal, Festivals, Gita ═══ */}
        {isSectionVisible('today') && (
          <div
            id="panjika-section-today"
            style={sectionScrollMargin}
            className={`animate-cosmic-rise ${isMobileViewport ? 'flex flex-col gap-1.5' : 'space-y-3'}`}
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
                  label={activeSource.name[language]}
                  title={paddhatiTitle}
                  paddhatiId={paddhatiSelectedId}
                  onOpen={() => setPaddhatiOpen(true)}
                />
              }
              limbsDetailSlot={limbsDetailTiles}
              compact={isMobileViewport}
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
              lunarMonthLabel={lunarMonthLabel}
              suryaRashiLabel={suryaRashiLabel}
              chandraRashiLabel={chandraRashiLabel}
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
                    : lunarMonthLabel
                  : undefined
              }
              regionalEraSubtitle={
                !isOdishaState
                  ? odiaDayInfo.regionalCalendar.isSolarPrimary
                    ? odiaDayInfo.regionalCalendar.secondaryEra?.[language] ||
                      odiaDayInfo.regionalCalendar.primaryEra[language]
                    : odiaDayInfo.regionalCalendar.primaryEra[language]
                  : undefined
              }
              onOpenSharePoster={openSharePoster}
              syncedLivePanjika={isViewingToday ? livePanjika : undefined}
              syncedLiveNow={isViewingToday ? liveNow : undefined}
              nowSlot={
                <>
                  {isViewingToday && choghadiyaClock.liveIdx >= 0 && choghadiyaClock.activeSlot ? (
                  <PanjikaNowCard
                    language={language}
                    formatNumber={formatNumber}
                    formatTime={formatTime}
                    slot={choghadiyaClock.activeSlot}
                    nowLabel={formatTime(formatIstClock(liveNow))}
                    nowIstMinutes={nowIstMinutes}
                    rahu={rahuNow}
                    nextShubh={nextShubhSlot}
                    onOpenTimings={() => handleSelectMobileSection('timings')}
                    compact={isMobileViewport}
                  />
                ) : isMobileViewport && !isViewingToday ? (
                  <PanjikaDayTimesCard language={language} items={todayTimingItems} onOpen={() => setDetail('shubh')} />
                ) : null}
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
                  {rulesCard}
                  {bookCard}
                </>
              )}
            </DivineHeroSection>
          </div>
        )}

        {/* Phones & tablets: page edge above the bottom bar; pulled up it shows every other topic as a tile */}
        {isMobileViewport && mobileSection === 'today' && (
          <PanjikaPullSheet language={language} open={moreOpen} onOpenChange={setMoreOpen} topPx={stickyHeaderHeight}>
            <PanjikaMoreGrid language={language} onOpen={openMore} />
            {myRashiCard}
            {nextFestivalsCard}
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

            {showMuhuratPanel('muhurat') && (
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
                {isOdishaState
                  ? L('ଓଡ଼ିଆ ଶୁଭ/ଅଶୁଭ ବେଳା ଓ ତାରାବଳ', 'ओड़िया शुभ/अशुभ बेला व ताराबल', 'Authentic Odia Belas & Tarabala')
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
                          'ତାମିଲ ନଲ୍ଲ ନେରମ୍ ଓ ଗୌରୀ ନଲ୍ଲ ନେରମ୍',
                          'तमिल नल्ल नेरम् एवं गौरी नल्ल नेरम्',
                          'Tamil Nalla Neram & Gowri Nalla Neram'
                        )}
                      </span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-dj-accent/15 text-dj-accent border border-dj-accent/30">
                      {odiaDayInfo.regionalCalendar.fullDateLine[language]}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    <div className="rounded-xl bg-dj-surface-2 border border-dj-good/30 px-3 py-2">
                      <div className="text-xs font-bold text-dj-good">
                        {L('ନଲ୍ଲ ନେରମ୍ (ପ୍ରାତଃ)', 'नल्ल नेरम् (प्रातः)', 'Nalla Neram (Morning)')}
                      </div>
                      <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-dj-text mt-0.5`}>
                        {odiaDayInfo.regionalCalendar.tamilTimings.nallaNeramMorning[language]}
                      </div>
                    </div>
                    <div className="rounded-xl bg-dj-surface-2 border border-dj-good/30 px-3 py-2">
                      <div className="text-xs font-bold text-dj-good">
                        {L('ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା)', 'नल्ल नेरम् (सायं)', 'Nalla Neram (Evening)')}
                      </div>
                      <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-dj-text mt-0.5`}>
                        {odiaDayInfo.regionalCalendar.tamilTimings.nallaNeramEvening[language]}
                      </div>
                    </div>
                    <div className="rounded-xl bg-dj-surface-2 border border-dj-line px-3 py-2">
                      <div className="text-xs font-bold text-dj-accent">
                        {L('ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ଦିବା)', 'गौरी नल्ल नेरम् (दिवा)', 'Gowri Nalla Neram (Morning)')}
                      </div>
                      <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-dj-text mt-0.5`}>
                        {odiaDayInfo.regionalCalendar.tamilTimings.gowriMorning[language]}
                      </div>
                    </div>
                    <div className="rounded-xl bg-dj-surface-2 border border-dj-line px-3 py-2">
                      <div className="text-xs font-bold text-dj-accent">
                        {L('ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା)', 'गौरी नल्ल नेरम् (सायं)', 'Gowri Nalla Neram (Evening)')}
                      </div>
                      <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-dj-text mt-0.5`}>
                        {odiaDayInfo.regionalCalendar.tamilTimings.gowriEvening[language]}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {isOdishaState && (
                  <>
                    {belaTile(
                      'amrita',
                      'good',
                      Sparkles,
                      L('ଅମୃତ ବେଳା', 'अमृत बेला', 'Amrita Bela'),
                      amritaBelaStr,
                      L('ଶୁଭ ଆରମ୍ଭ, ପୂଜା, ଯାତ୍ରା ଓ ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି', 'शुभ आरंभ, पूजा, यात्रा व सर्वकार्य सिद्धि', 'Auspicious window for rituals, starts & travel'),
                      t('auspicious')
                    )}
                    {belaTile(
                      'mahendra',
                      'info',
                      Sparkles,
                      L('ମହେନ୍ଦ୍ର ବେଳା', 'महेन्द्र बेला', 'Mahendra Bela'),
                      mahendraBelaStr,
                      L('ବିଦ୍ୟା, ମନ୍ତ୍ର ସାଧନା, ବ୍ୟବସାୟ ଓ ସଫଳତା ଯୋଗ', 'विद्या, मंत्र साधना, व्यवसाय व सफलता योग', 'Favorable for enterprise, study & spiritual sankalpa'),
                      t('auspicious')
                    )}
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

                {belaTile(
                  'godhuli',
                  'info',
                  Sparkles,
                  L('ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ', 'गोधूलि मुहूर्त', 'Godhuli Muhurta'),
                  godhuliWindowStr,
                  L('ସନ୍ଧ୍ୟା ଆଳତି, ଦୀପଦାନ ଓ ଶାନ୍ତି ପାଠ ପାଇଁ ଅତ୍ୟନ୍ତ ଶୁଭ', 'संध्या आरती, दीपदान व शांति पाठ हेतु अत्यंत शुभ', 'Sacred twilight window for Sandhya Aarti & prayer'),
                  t('auspicious')
                )}

                <div data-testid="panjika-bela-tarabala" className="rounded-2xl border border-dj-info/30 bg-dj-info/10 p-3.5">
                  <div className="flex items-start justify-between gap-2">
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
          </div>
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
              <h2 className={sectionTitleCls}>{L('ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'आगामी पर्व व व्रत', 'Upcoming Festivals & Vrats')}</h2>
            )}
            <div className="animate-cosmic-rise">
              {festivalsPanel}
            </div>
          </div>
        )}

        {/* 9. Mandatory Vedic Panchang & Astronomical Disclaimer (All 36 States × 3 Languages) */}
        <div
          data-testid="panjika-ui-disclaimer"
          className="dj-gloss p-4 sm:p-5 rounded-2xl bg-dj-surface border border-dj-line text-[0.8125rem] sm:text-xs text-dj-muted leading-relaxed space-y-1.5"
        >
          {isMobileViewport ? (
            <button
              type="button"
              data-testid="panjika-disclaimer-toggle"
              onClick={() => setDisclaimerOpenMobile((v) => !v)}
              className="w-full min-h-[2.75rem] flex items-center justify-between gap-2 text-left font-black text-dj-accent uppercase tracking-wider text-xs sm:text-xs cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Info className="w-4 h-4 text-dj-accent shrink-0" />
                <span className="truncate">
                  {language === 'or'
                    ? 'ପ୍ରାମାଣିକ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ସରକାରୀ ଛୁଟି ବିଧିବଦ୍ଧ ସୂଚନା'
                    : language === 'hi'
                    ? 'वैदिक पंचांग एवं शासकीय/बैंक अवकाश अस्वीकरण'
                    : 'Vedic Panchang, Astronomical & Bank Holiday Disclaimer'}
                </span>
              </span>
              {disclaimerOpenMobile ? (
                <ChevronUp className="w-4 h-4 text-dj-accent shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-dj-accent shrink-0" />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2 font-black text-dj-accent uppercase tracking-wider text-xs sm:text-xs">
              <Info className="w-4 h-4 text-dj-accent shrink-0" />
              <span>
                {language === 'or'
                  ? 'ପ୍ରାମାଣିକ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ସରକାରୀ ଛୁଟି ବିଧିବଦ୍ଧ ସୂଚନା'
                  : language === 'hi'
                  ? 'वैदिक पंचांग एवं शासकीय/बैंक अवकाश अस्वीकरण'
                  : 'Vedic Panchang, Astronomical & Bank Holiday Disclaimer'}
              </span>
            </div>
          )}

          {(!isMobileViewport || disclaimerOpenMobile) && (
            <>
              <p>
                {language === 'or'
                  ? 'ଏହି ଦୈନିକ ପଞ୍ଚାଙ୍ଗର ସମସ୍ତ ସୂର୍ଯ୍ୟୋଦୟ, ସୂର୍ଯ୍ୟାସ୍ତ, ତିଥି, ନକ୍ଷତ୍ର, ଯୋଗ, କରଣ, ରାହୁ କାଳ ଓ ଶୁଭ ମୁହୂର୍ତ୍ତ ଚିତ୍ରା-ପକ୍ଷ ଲାହିଡ଼ୀ ଅୟନାଂଶ ଏବଂ ଆପଣଙ୍କ ଚୟନିତ ରାଜ୍ୟ/ଜିଲ୍ଲାର ପ୍ରକୃତ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମାରୁ ଗଣିତ। ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ ପରମ୍ପରା (ଅମାନ୍ତ, ପୂର୍ଣ୍ଣିମାନ୍ତ ବା ସୌର) ଓ ଉଦୟ-ତିଥି ନିୟମ ଅନୁସାରେ କିଛି ପର୍ବ-ବ୍ରତରେ ସ୍ଥାନୀୟ ଭିନ୍ନତା ରହିପାରେ।'
                  : language === 'hi'
                  ? 'इस दैनिक पंचांग के सभी सूर्योदय, सूर्यास्त, तिथि, नक्षत्र, योग, करण, राहु काल एवं शुभ मुहूर्त चित्रा-पक्ष लाहिड़ी अयनांश तथा आपके चुने हुए राज्य/ज़िले के वास्तविक अक्षांश-देशांतर के आधार पर गणित हैं। क्षेत्रीय पंचांग परंपरा (अमांत, पूर्णिमांत या सौर) व उदया-तिथि नियमों के कारण कुछ पर्व-व्रतों में स्थानीय भिन्नता संभव है।'
                  : 'All daily sunrise/sunset timings, Tithi, Nakshatra, Yoga, Karana, Rahu Kaal, and Shubha Muhurtas are computed astronomically via Chitra-Paksha Lahiri Ayanamsa for your selected State & District coordinates. Minor regional variations may occur across Amanta, Purnimanta, and Solar Panchang traditions.'}
              </p>
              <p className="text-dj-muted">
                {language === 'or'
                  ? 'ବିବାହ, ଉପନୟନ, ଗୃହପ୍ରବେଶ ବା ଶ୍ରାଦ୍ଧ କର୍ମ ପୂର୍ବରୁ ସ୍ଥାନୀୟ ବିଦ୍ୱାନ୍ ପଣ୍ଡିତଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ। ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି କେବଳ ସୂଚନା ପାଇଁ — ଅନ୍ତିମ ନିଶ୍ଚିତତା ପାଇଁ ରାଜ୍ୟ ଗେଜେଟ୍ ଓ RBI ତାଲିକା ଯାଞ୍ଚ କରନ୍ତୁ।'
                  : language === 'hi'
                  ? 'विवाह, उपनयन, गृहप्रवेश आदि विशेष मांगलिक कर्मों से पूर्व स्थानीय विद्वान आचार्य से परामर्श अवश्य लें। राजकीय व बैंक अवकाश केवल मार्गदर्शन हेतु हैं — अंतिम पुष्टि हेतु संबंधित राज्य राजपत्र व RBI अधिसूचना देखें।'
                  : 'Please consult a qualified local Acharya/Priest before finalizing auspicious ceremonies. Government and RBI Bank Holidays shown are indicative; always verify final notifications with your State Gazette and bank branch.'}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Panchang tradition picker (Odia Panji editions in Odisha, regional Panchangs elsewhere) */}
      <PanjikaPaddhatiSheet
        open={paddhatiOpen}
        onClose={() => setPaddhatiOpen(false)}
        language={language}
        title={paddhatiTitle}
        options={paddhatiOptions}
        selectedId={paddhatiSelectedId}
        onSelect={handleSelectTradition}
        noteText={odiaDayInfo.panjikaNotes ? odiaDayInfo.panjikaNotes[language] || odiaDayInfo.panjikaNotes.en : undefined}
        authorityText={`${activeSource.description[language]} • ${activeSource.authority}`}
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
          abhijitLabel={
            isAbhijitAuspicious
              ? undefined
              : isOdishaState
                ? L('ଅମୃତ ବେଳା', 'अमृत बेला', 'Amrita Bela')
                : L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')
          }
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
      )}
    </div>
  );
};
export default PanjikaView;
