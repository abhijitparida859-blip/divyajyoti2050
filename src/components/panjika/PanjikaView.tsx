import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika } from '../../types/panjika';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { ODIA_PANJIKA_SOURCES, PanjikaSource } from '../../core/panjika/odisha_data';
import { ODISHA_COMPREHENSIVE_LOCATIONS, PlaceLocation } from '../../core/jataka/odisha_geography_db';
import { LocationSearchBox } from '../jataka/LocationSearchBox';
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
  BookOpen,
  Calendar as CalendarIcon,
  Navigation,
  Utensils,
  Info,
  MapPin,
  Share2,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from 'lucide-react';
import { CosmicBackground3D } from '../home/CosmicBackground3D';
import { DivineHeroSection } from '../home/DivineHeroSection';
import { DivineCommandCenter } from '../home/DivineCommandCenter';
import { ChoghadiyaHUD } from '../home/ChoghadiyaHUD';
import { GrahaTransitStrip } from '../home/GrahaTransitStrip';
import { MoonOrb3D } from '../home/MoonOrb3D';
import { UpcomingFestivals } from '../home/UpcomingFestivals';
import { DailyShlokaCard } from '../home/DailyShlokaCard';
import type { NavTab } from '../layout/NavigationBar';
import { PANJIKA_DATE_CHANGED_EVENT } from '../layout/Header';
import { DailyRashiPulseStrip } from './DailyRashiPulseStrip';
import { PanjikaAllPagesLaunchpad } from './PanjikaAllPagesLaunchpad';
import {
  PanjikaMobileQuickMap,
  PanjikaMobileSectionId,
  PanjikaMobileStepFooter,
  PanjikaMobileTabStrip,
} from './PanjikaMobileHub';
import { ViralPanchangCardModal } from './ViralPanchangCardModal';
import { TWELVE_RASHIS, resolveRashiIndexFromKey } from '../../core/panjika/dailyRashiEngine';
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
  getIstCivilDateParts,
  getIstClockMinutes,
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

function placeToSavedCity(place: PlaceLocation): OdishaCityLocation {
  const rawState = place.state?.en;
  const canonicalStateEn =
    rawState && rawState !== 'India' && rawState !== 'Custom' && rawState !== 'GPS Anchor'
      ? inferStateFromLocation({
          id: place.id,
          nameEn: place.name.en,
          lat: place.latitude,
          lon: place.longitude,
          stateEn: rawState,
        })
      : inferStateFromLocation({
          id: place.id,
          nameEn: place.name.en,
          lat: place.latitude,
          lon: place.longitude,
        });
  const st = getStateTrilingualName(canonicalStateEn);
  return {
    id: place.id,
    nameOr: formatCityWithState(place.name.or, st.or),
    nameHi: formatCityWithState(place.name.hi, st.hi),
    nameEn: formatCityWithState(place.name.en, st.en),
    lat: place.latitude,
    lon: place.longitude,
    districtOr: place.district?.or || place.name.or,
    stateEn: canonicalStateEn,
  };
}

const VAARA_LORDS: Record<string, { or: string; hi: string; en: string }> = {
  Ravivara: { or: 'ସୂର୍ଯ୍ୟ ଦେବ (ରବି)', hi: 'सूर्य देव (रवि)', en: 'Surya (Sun)' },
  Somavara: { or: 'ଚନ୍ଦ୍ର ଦେବ (ସୋମ)', hi: 'चंद्र देव (सोम)', en: 'Chandra (Moon)' },
  Mangalavara: { or: 'ମଙ୍ଗଳ ଦେବ (ଭୌମ)', hi: 'मंगल देव (भौम)', en: 'Mangala (Mars)' },
  Budhavara: { or: 'ବୁଧ ଦେବ (ସୌମ୍ୟ)', hi: 'बुध देव (सौम्य)', en: 'Budha (Mercury)' },
  Guruvara: { or: 'ବୃହସ୍ପତି (ଗୁରୁ)', hi: 'बृहस्पति (गुरु)', en: 'Brihaspati (Jupiter)' },
  Shukravara: { or: 'ଶୁକ୍ରାଚାର୍ଯ୍ୟ (ଭୃଗୁ)', hi: 'शुक्राचार्य (भृगु)', en: 'Shukra (Venus)' },
  Shanivara: { or: 'ଶନି ଦେବ (ସୌରି)', hi: 'शनि देव (सौरि)', en: 'Shani (Saturn)' },
};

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
  const [locationDrawerOpen, setLocationDrawerOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterShlokaMode, setPosterShlokaMode] = useState<'primary' | 'secondary'>('primary');
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobileSection, setMobileSection] = useState<PanjikaMobileSectionId>('today');
  const [mobileAllMode, setMobileAllMode] = useState(false);
  const [disclaimerOpenMobile, setDisclaimerOpenMobile] = useState(false);
  const [stickyHeaderHeight, setStickyHeaderHeight] = useState<number>(112);
  const topControlRef = useRef<HTMLDivElement | null>(null);
  const hubAnchorRef = useRef<HTMLDivElement | null>(null);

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

  const isSectionVisible = (id: PanjikaMobileSectionId) =>
    !isMobileViewport || mobileAllMode || mobileSection === id;

  const handleSelectMobileSection = (id: PanjikaMobileSectionId) => {
    setMobileSection(id);
    setMobileAllMode(false);
    if (hubAnchorRef.current && typeof hubAnchorRef.current.scrollIntoView === 'function') {
      hubAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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

  const handleSelectPanjikaLocation = (place: PlaceLocation) => {
    const prevState = activeStateEn;
    setCurrentLocation(place);
    const savedFormat = placeToSavedCity(place);
    saveUserLocation(savedFormat);
    const nextStateEn = savedFormat.stateEn || inferStateFromLocation(savedFormat);
    if (nextStateEn !== 'Odisha') {
      if (nextStateEn !== prevState || !isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id'])) {
        const recEdition = getRecommendedPanjikaForState(nextStateEn);
        setSelectedSourceId(recEdition);
        saveSelectedPanjikaEdition(recEdition);
      }
    } else if (isPanIndiaPanchangId(selectedSourceId as OdiaPanjikaEdition['id'])) {
      setSelectedSourceId('mukti_mandap');
      saveSelectedPanjikaEdition('srimandir');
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
  const chandraRashiPreview = `${chandraRashiLabel.split(' (')[0]} • ${L('୧୨ ରାଶି', '१२ राशि', '12 Rashi')}`;
  const nextFestivalPreview =
    festNames[0] || L('ପର୍ବ ତାଲିକା ଓ ଗୀତା', 'पर्व सूची व गीता', 'Festivals & Gita');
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

  const openTopLocationDrawer = () => {
    setLocationDrawerOpen(true);
    if (topControlRef.current && typeof topControlRef.current.scrollIntoView === 'function') {
      topControlRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="relative">
      {/* Immersive 3D cosmic sky behind the entire front page */}
      <CosmicBackground3D />
      <div className="space-y-5 max-w-5xl mx-auto pb-12 relative z-10">
        {/* 0. Instant Top Control Dock: 1-Tap City/State, Tradition, Date (1900-2150) & Suprabhat Poster */}
        <div
          ref={topControlRef}
          data-testid="panjika-top-controls"
          style={{ scrollMarginTop: `${stickyHeaderHeight + 10}px` }}
          className="rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 p-2.5 sm:p-3.5 shadow-xl space-y-2.5 overflow-hidden"
        >
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
            {/* Location Pill + Expandable Search Trigger */}
            <button
              type="button"
              data-testid="panjika-top-location-btn"
              onClick={() => setLocationDrawerOpen((o) => !o)}
              className="w-full sm:w-auto min-w-0 inline-flex items-center justify-between sm:justify-start gap-2 rounded-xl border border-cyan-400/40 bg-cyan-950/45 hover:bg-cyan-900/50 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-cyan-100 transition-colors cursor-pointer min-h-[36px] overflow-hidden"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
                <MapPin className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className="truncate sm:max-w-[260px]">{locationDisplayLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <span className="text-[10px] font-black text-amber-300 uppercase whitespace-nowrap">
                  {L('ବଦଳାନ୍ତୁ', 'शहर बदलें', 'Change City')}
                </span>
                {locationDrawerOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                )}
              </span>
            </button>

            {/* Tradition, Year/Date Picker & Suprabhat Share Poster */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
              <select
                data-testid="panjika-tradition-select"
                aria-label={
                  isOdishaState
                    ? t('panjika_source_label')
                    : L('ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ ପରମ୍ପରା', 'क्षेत्रीय पंचांग परंपरा', 'Regional Panchang System')
                }
                value={isOdishaState ? selectedSourceId : editionId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedSourceId(nextId);
                  const mappedEditionId = (SOURCE_TO_EDITION[nextId] || nextId) as OdiaPanjikaEdition['id'];
                  saveSelectedPanjikaEdition(mappedEditionId);
                  const targetState = getDefaultStateForPanchangEdition(mappedEditionId, activeStateEn);
                  if (targetState && targetState !== activeStateEn) {
                    const rep = getRepresentativeLocationForState(targetState);
                    saveUserLocation(rep);
                    setCurrentLocation(savedCityToPlaceLocation(rep));
                  }
                }}
                className="w-full max-w-full min-w-0 truncate sm:w-auto sm:max-w-[230px] bg-cosmic-950 border border-cosmic-gold/40 text-cosmic-gold text-[11px] sm:text-xs font-bold rounded-xl px-2.5 py-1.5 sm:py-2 focus:outline-none focus:border-cosmic-gold cursor-pointer min-h-[36px]"
              >
                {isOdishaState
                  ? ODIA_PANJIKA_SOURCES.map((source) => (
                      <option key={source.id} value={source.id} className="bg-cosmic-950 text-slate-200">
                        {source.name[language]}
                      </option>
                    ))
                  : PAN_INDIA_PANCHANG_EDITIONS.map((ed) => (
                      <option key={ed.id} value={ed.id} className="bg-cosmic-950 text-slate-200">
                        {language === 'or' ? ed.nameOr : language === 'hi' ? ed.nameHi : ed.nameEn}
                      </option>
                    ))}
              </select>

              <select
                aria-label={L('ବର୍ଷ ବାଛନ୍ତୁ (୧୯୦୦–୨୧୫୦)', 'वर्ष चुनें (१९००–२१५०)', 'Select Year (1900–2150)')}
                value={Number(selectedDate.slice(0, 4)) || getIstCivilDateParts(liveNow).year}
                onChange={(e) => {
                  const yr = Number(e.target.value);
                  const [, mStr = '01', dStr = '01'] = selectedDate.split('-');
                  const m = Number(mStr);
                  const maxD = new Date(Date.UTC(yr, m, 0)).getUTCDate();
                  const d = Math.min(Number(dStr), maxD);
                  setSelectedDate(`${yr}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
                }}
                className="bg-cosmic-950 border border-cosmic-gold/40 rounded-xl px-2 py-2 text-xs font-bold text-amber-300 focus:outline-none focus:border-cosmic-gold cursor-pointer min-h-[38px]"
              >
                {Array.from({ length: 251 }, (_, i) => 1900 + i).map((yr) => (
                  <option key={yr} value={yr} className="bg-slate-950 text-white">
                    {formatNumber(yr)}
                  </option>
                ))}
              </select>

              <div
                className="relative flex items-center gap-1.5 bg-cosmic-950 border border-cosmic-gold/40 rounded-xl px-2.5 py-2 text-xs shadow-inner cursor-pointer hover:border-cosmic-gold transition-colors min-h-[38px]"
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  input?.showPicker?.();
                }}
              >
                <CalendarIcon className="w-3.5 h-3.5 text-amber-400 shrink-0 pointer-events-none" />
                <span className="text-slate-100 text-xs font-bold whitespace-nowrap pointer-events-none">
                  {formattedSelectedDateLabel}
                </span>
                <input
                  type="date"
                  aria-label={L('ତାରିଖ ବାଛନ୍ତୁ', 'दिनांक चुनें', 'Select Date')}
                  min="1900-01-01"
                  max="2150-12-31"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
              </div>

              {!isViewingToday && (
                <button
                  type="button"
                  onClick={() => {
                    const freshNow = new Date();
                    const p = getIstCivilDateParts(freshNow);
                    const freshIso = `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
                    setLiveNow(freshNow);
                    setSelectedDate(freshIso);
                  }}
                  className="rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer min-h-[38px]"
                >
                  {L('ଆଜି', 'आज', 'Today')}
                </button>
              )}

              <button
                type="button"
                data-testid="top-whatsapp-poster-btn"
                onClick={() => {
                  setPosterShlokaMode('primary');
                  setPosterOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 px-3.5 py-2 text-xs font-black text-slate-950 shadow-[0_6px_20px_-4px_rgba(251,191,36,0.45)] hover:brightness-105 active:scale-95 transition-all cursor-pointer min-h-[38px]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{L('ଶୁଭ ପୋଷ୍ଟର ଓ ରିଲ୍ସ', 'शुभ पोस्टर व रील्स', 'Posters & Reels')}</span>
              </button>
            </div>
          </div>

          {odiaDayInfo.panjikaNotes && (
            <div
              data-testid="panjika-edition-note"
              className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.06] px-3 py-1.5 text-[11px] text-amber-100/90"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="leading-snug">
                {odiaDayInfo.panjikaNotes[language] || odiaDayInfo.panjikaNotes.en}
              </span>
            </div>
          )}

          {locationDrawerOpen && (
            <div className="pt-2.5 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
              <LocationSearchBox
                selectedLocation={currentLocation}
                onSelectLocation={(loc) => {
                  handleSelectPanjikaLocation(loc);
                  setLocationDrawerOpen(false);
                }}
              />
              <div className="rounded-2xl border border-cosmic-gold/25 bg-[#0a0f24]/90 p-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-cosmic-gold/20 border border-cosmic-gold/40 flex items-center justify-center text-cosmic-gold shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-cosmic-gold uppercase font-bold tracking-wider">
                    {isOdishaState
                      ? t('panjika_source_label')
                      : L('ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ ପରମ୍ପରା', 'क्षेत्रीय पंचांग परंपरा', 'Regional Panchang System')}
                  </div>
                  <div className="text-xs font-bold text-slate-100">{activeSource.name[language]}</div>
                  <div className="mt-0.5 text-[10.5px] leading-snug text-slate-400">
                    {activeSource.description[language]} • {activeSource.authority}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          ref={hubAnchorRef}
          style={{ scrollMarginTop: `${stickyHeaderHeight + 10}px` }}
        />
        <PanjikaMobileTabStrip
          activeSection={mobileSection}
          allMode={mobileAllMode}
          onSelectSection={handleSelectMobileSection}
          onToggleAllMode={() => setMobileAllMode((v) => !v)}
          language={language}
          stickyTopPx={stickyHeaderHeight}
          isViewingToday={isViewingToday}
        />

        {/* 1. 3D Divine Hero — Srimandir/Vedic Kalachakra, live tithi, nakshatra, sunrise/sunset */}
        {isSectionVisible('today') && (
          <>
            <div className="animate-cosmic-rise">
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
                onOpenLocation={openTopLocationDrawer}
                onOpenSharePoster={() => {
                  setPosterShlokaMode('primary');
                  setPosterOpen(true);
                }}
                syncedLivePanjika={isViewingToday ? livePanjika : undefined}
                syncedLiveNow={isViewingToday ? liveNow : undefined}
              />
            </div>

            {isMobileViewport && !mobileAllMode && (
              <PanjikaMobileQuickMap
                language={language}
                bestWindowPreview={bestWindowPreview}
                chandraRashiPreview={chandraRashiPreview}
                nextFestivalPreview={nextFestivalPreview}
                onSelectSection={handleSelectMobileSection}
                onOpenPoster={() => {
                  setPosterShlokaMode('primary');
                  setPosterOpen(true);
                }}
              />
            )}
          </>
        )}

        {/* 2. Daily Personal Hook: 12-Rashi Live Chandrabala & Conversion Bridges */}
        {isSectionVisible('rashi') && (
          <div className="animate-cosmic-rise" style={{ animationDelay: '0.05s' }}>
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
          </div>
        )}

        {/* 3. All 8 Other Studios Launchpad (Direct Discovery on Mobile & Desktop) */}
        {isSectionVisible('services') && (
          <div className="animate-cosmic-rise" style={{ animationDelay: '0.09s' }}>
            <PanjikaAllPagesLaunchpad
              vaaraLabel={tVaara(udayaPanjika.vaara)}
              vaaraLordLabel={vaaraLord[language]}
              nakshatraLabel={tNakshatra(activePanjika.nakshatra.nameKey)}
              isOdishaState={isOdishaState}
              isViewingToday={isViewingToday}
              onNavigate={navigateToTab}
            />
          </div>
        )}

        {/* 5. Live Divine Command Center + Real-Time Rotating 3D Moon Observatory */}
        {!isMobileViewport || mobileAllMode ? (
          <div className="animate-cosmic-rise" style={{ animationDelay: '0.15s' }}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <DivineCommandCenter
                  panjika={udayaPanjika}
                  tomorrowSunrise={astroBounds.tomorrowSunrise}
                  yesterdaySunset={astroBounds.yesterdaySunset}
                  selectedDate={selectedDate}
                  onNavigate={navigateToTab}
                />
              </div>
              <MoonOrb3D
                panjika={udayaPanjika}
                selectedDate={selectedDate}
                latitude={currentLocation.latitude}
                longitude={currentLocation.longitude}
                syncedLivePanjika={isViewingToday ? livePanjika : undefined}
                syncedLiveNow={isViewingToday ? liveNow : undefined}
              />
            </div>
          </div>
        ) : (
          <>
            {mobileSection === 'timings' && (
              <div className="animate-cosmic-rise">
                <DivineCommandCenter
                  panjika={udayaPanjika}
                  tomorrowSunrise={astroBounds.tomorrowSunrise}
                  yesterdaySunset={astroBounds.yesterdaySunset}
                  selectedDate={selectedDate}
                  onNavigate={navigateToTab}
                />
              </div>
            )}
            {mobileSection === 'observatory' && (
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
            )}
          </>
        )}

        {/* 6. 3D Astadala Choghadiya — live day/night auspicious clock */}
        {isSectionVisible('timings') && (
          <div className="animate-cosmic-rise" style={{ animationDelay: '0.18s' }}>
            <ChoghadiyaHUD
              panjika={udayaPanjika}
              tomorrowSunrise={astroBounds.tomorrowSunrise}
              yesterdaySunset={astroBounds.yesterdaySunset}
              selectedDate={selectedDate}
            />
          </div>
        )}

        {/* 3. Complete 5 Limbs of Panchanga (ପଞ୍ଚାଙ୍ଗର ୫ ଅଙ୍ଗ: ତିଥି, ବାର, ନକ୍ଷତ୍ର, ଯୋଗ, କରଣ) */}
        {isSectionVisible('observatory') && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Limb 1: Tithi */}
          <div className="bg-[#090e24]/92 border border-cosmic-gold/25 rounded-2xl p-4 hover:border-cosmic-gold/60 hover:-translate-y-0.5 transition-all shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1.5">
                <span>{formatNumber(1)}. {t('tithi')}</span>
                <Moon className="w-4 h-4 text-cosmic-celestial" />
              </div>
              <div className="text-base font-bold text-slate-100 leading-snug">
                {tTithiFromKey(activePanjika.tithi.nameKey)}
              </div>
              <div className="text-[11px] text-cosmic-gold mt-1 font-semibold">
                {t('paksha_label')}:{' '}
                {activePanjika.tithi.paksha === 'Shukla'
                  ? L('ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla Paksha')
                  : L('କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna Paksha')}
              </div>
              <div className="text-[10px] text-slate-300 mt-1 leading-snug">
                {isViewingToday && activePanjika.tithi.nameKey !== udayaPanjika.tithi.nameKey ? (
                  <>
                    <span className="text-emerald-300 font-semibold">
                      {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
                      {formatTime(activePanjika.tithi.endTime)}
                      {activePanjika.tithi.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
                    </span>
                    <div className="text-[9.5px] text-slate-400 mt-0.5">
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
              <div className="flex justify-between text-[9px] text-slate-400 mb-1">
                <span>{L('ତିଥି ଭୋଗ', 'तिथि भोग', 'Traversed')}</span>
                <span className="text-amber-300 font-bold">
                  {formatNumber(activePanjika.tithi.percentage)}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-cosmic-celestial to-cosmic-gold h-1.5 rounded-full"
                  style={{ width: `${Math.max(4, activePanjika.tithi.percentage)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Limb 2: Vaara */}
          <div className="bg-[#090e24]/92 border border-cosmic-gold/25 rounded-2xl p-4 hover:border-cosmic-gold/60 hover:-translate-y-0.5 transition-all shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1.5">
                <span>{formatNumber(2)}. {L('ବାର (ବାସର)', 'वार (वासर)', 'Vaara (Weekday)')}</span>
                <Sun className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-base font-bold text-slate-100 leading-snug">
                {tVaara(udayaPanjika.vaara)}
                {isPreDawn && (
                  <span className="inline-block ml-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-bold text-indigo-200 align-middle">
                    {L('ସୂର୍ଯ୍ୟୋଦୟ ପୂର୍ବ', 'सूर्योदय पूर्व', 'Pre-Sunrise')}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-amber-300 mt-1 font-semibold">
                {L('ଗ୍ରହ ଅଧିପତି:', 'ग्रह अधिपति:', 'Lord:')} {vaaraLord[language]}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-white/10 text-[10px] text-emerald-300 truncate">
              🌿 {odiaDayInfo.rituInfo[language]}
            </div>
          </div>

          {/* Limb 3: Nakshatra */}
          <div className="bg-[#090e24]/92 border border-cosmic-gold/25 rounded-2xl p-4 hover:border-cosmic-gold/60 hover:-translate-y-0.5 transition-all shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1.5">
                <span>{formatNumber(3)}. {t('nakshatra')}</span>
                <Compass className="w-4 h-4 text-cosmic-saffron" />
              </div>
              <div className="text-base font-bold text-slate-100 leading-snug">
                {tNakshatra(activePanjika.nakshatra.nameKey)}
              </div>
              <div className="text-[11px] text-cosmic-gold mt-1 font-semibold">
                {t('pada_label')} {formatNumber(activePanjika.nakshatra.pada)} • {t('ruler_label')}:{' '}
                {tGraha(activePanjika.nakshatra.ruler)}
              </div>
              <div className="text-[10px] text-slate-300 mt-1 leading-snug">
                {isViewingToday &&
                (activePanjika.nakshatra.nameKey !== udayaPanjika.nakshatra.nameKey ||
                  activePanjika.nakshatra.pada !== udayaPanjika.nakshatra.pada) ? (
                  <>
                    {activePanjika.nakshatra.endTime && (
                      <div className="text-emerald-300 font-semibold">
                        {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
                        {formatTime(activePanjika.nakshatra.endTime)}
                        {activePanjika.nakshatra.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
                      </div>
                    )}
                    <div className="text-[9.5px] text-slate-400 mt-0.5">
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
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-cosmic-saffron to-cosmic-gold h-1.5 rounded-full"
                  style={{ width: `${Math.max(4, activePanjika.nakshatra.percentage)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Limb 4: Yoga (with real bisected end time, next Yoga & progress bar) */}
          <div className="bg-[#090e24]/92 border border-cosmic-gold/25 rounded-2xl p-4 hover:border-cosmic-gold/60 hover:-translate-y-0.5 transition-all shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1.5">
                <span>{formatNumber(4)}. {t('yoga')}</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-base font-bold text-slate-100 leading-snug">
                {tYoga(activePanjika.yoga.nameKey)}
              </div>
              <div className="text-[11px] text-slate-300 mt-1">
                {t('index_label')}: {formatNumber(activePanjika.yoga.number)} {t('of_27')}
              </div>
              {activePanjika.yoga.endTime && (
                <div className="text-[10px] text-amber-200/90 mt-1 leading-snug">
                  {L('ପର୍ଯ୍ୟନ୍ତ:', 'तक:', 'Until:')} {formatTime(activePanjika.yoga.endTime)}
                  {activePanjika.yoga.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1d)') : ''}
                  {activePanjika.yoga.nextNameKey ? ` → ${tYoga(activePanjika.yoga.nextNameKey)}` : ''}
                </div>
              )}
            </div>
            <div className="mt-3 space-y-2">
              {typeof activePanjika.yoga.percentage === 'number' && (
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-violet-400 to-amber-300 h-1.5 rounded-full"
                    style={{ width: `${Math.max(4, activePanjika.yoga.percentage)}%` }}
                  />
                </div>
              )}
              <div className="pt-1.5 border-t border-white/10 text-[10px] text-cyan-300 truncate">
                ☀️ {suryaRashiLabel}
              </div>
            </div>
          </div>

          {/* Limb 5: Karana (Dual Karana 1 -> 2, real end time & Vishti/Bhadra caution alert) */}
          <div className="bg-[#090e24]/92 border border-cosmic-gold/25 rounded-2xl p-4 hover:border-cosmic-gold/60 hover:-translate-y-0.5 transition-all shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1.5">
                <span>{formatNumber(5)}. {t('karana')}</span>
                <Award className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="text-base font-bold text-slate-100 leading-snug">
                  {tKarana(activePanjika.karana.nameKey)}
                </span>
                {activePanjika.karana.nameKey === 'Vishti' && (
                  <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-black text-rose-200">
                    ⚠️ {L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-emerald-400 mt-1 uppercase font-semibold">
                {tKaranaType(activePanjika.karana.type)} ({formatNumber(activePanjika.karana.number)}/{formatNumber(60)})
              </div>
              {(activePanjika.karana.endTime || activePanjika.karana.secondNameKey) && (
                <div className="text-[10px] text-slate-300 mt-1 leading-snug">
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
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-400 to-amber-300 h-1.5 rounded-full"
                    style={{ width: `${Math.max(4, activePanjika.karana.percentage)}%` }}
                  />
                </div>
              )}
              <div className="pt-1.5 border-t border-white/10 text-[10px] text-amber-200 truncate">
                🌙 {chandraRashiLabel}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Solar & Lunar Mana + Shastric Digashula & Ahara Nishedha Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Authentic Shastric Digashula (Directional Travel) & Ratrimana */}
          <div className="bg-cosmic-900/60 border border-amber-400/25 rounded-2xl p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <Navigation className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-rose-300">
                  {L('ଦିଗଶୂଳ (ଯାତ୍ରା ନିଷେଧ):', 'दिशाशूल (यात्रा निषेध):', 'Digashula (Travel Caution):')}{' '}
                </span>
                <span className="text-slate-100 font-semibold">
                  {language === 'or'
                    ? odiaDayInfo.digashula.directionOr
                    : language === 'hi'
                      ? odiaDayInfo.digashula.directionHi
                      : odiaDayInfo.digashula.directionEn}
                </span>
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  {L('ପ୍ରତିକାର:', 'प्रतिकार:', 'Remedy:')}{' '}
                  {language === 'or'
                    ? odiaDayInfo.digashula.remedyOr
                    : language === 'hi'
                      ? odiaDayInfo.digashula.remedyHi
                      : odiaDayInfo.digashula.remedyEn}
                </div>
              </div>
            </div>

            {odiaDayInfo.ratrimana && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>
                  🌙 {L('ରାତ୍ରିମାନ (ରାତ୍ରି ଅବଧି):', 'रात्रिमान (रात्रि अवधि):', 'Ratrimana (Night Span):')}{' '}
                  <strong className="text-indigo-200">
                    {language === 'or'
                      ? odiaDayInfo.ratrimana.strOr
                      : language === 'hi'
                        ? odiaDayInfo.ratrimana.strHi
                        : odiaDayInfo.ratrimana.strEn}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Tithi Ahara Nishedha & Panchang Era / Ritu */}
          <div className="bg-cosmic-900/60 border border-amber-400/25 rounded-2xl p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-start gap-2.5 text-xs">
              <Utensils className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-300">
                  {L('ତିଥି ଆହାର ନିଷେଧ:', 'तिथि आहार निषेध:', 'Shastric Dietary Rule:')}{' '}
                </span>
                <span className="text-slate-200 text-[11px] leading-relaxed">
                  {foodRestrictionLocalized}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="text-amber-200 font-semibold truncate">
                📜 {odiaDayInfo.regionalCalendar.primaryEra[language]}
              </span>
              <span className="text-emerald-300 font-semibold shrink-0">
                🌿 {odiaDayInfo.rituInfo[language]}
              </span>
            </div>
          </div>
        </div>

        {/* 5. 3D Navagraha Rashi Chakra & Live Sidereal Graha Transit */}
        <div className="animate-cosmic-rise" style={{ animationDelay: '0.24s' }}>
          <GrahaTransitStrip
            selectedDate={selectedDate}
            sunrise={udayaPanjika.sunrise}
            onNavigate={navigateToTab}
          />
        </div>
          </>
        )}

        {/* 6. Regional Belas, Tamil Nalla Neram & Tarabala (Deduplicated from Command Center) */}
        {isSectionVisible('timings') && (
          <div
            data-testid="panjika-regional-belas-card"
            className="bg-cosmic-900/75 border border-cosmic-gold/30 rounded-3xl p-5 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 mb-4 font-serif">
              <Clock className="w-4 h-4 text-cosmic-gold" />
              {isOdishaState
                ? L('ଓଡ଼ିଆ ଶୁଭ/ଅଶୁଭ ବେଳା ଓ ତାରାବଳ', 'ओड़िया शुभ/अशुभ बेला व ताराबल', 'Authentic Odia Belas & Tarabala')
                : L('ଆଞ୍ଚଳିକ ଶୁଭ ମୁହୂର୍ତ୍ତ ଓ ତାରାବଳ', 'क्षेत्रीय शुभ मुहूर्त व ताराबल', 'Regional Auspicious Windows & Tarabala')}
            </h3>

            {odiaDayInfo.regionalCalendar?.tamilTimings && (
              <div
                data-testid="frontpage-tamil-nalla-neram"
                className="mb-4 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/45 via-emerald-950/30 to-amber-950/35 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>
                      {L(
                        'ତାମିଲ ନଲ୍ଲ ନେରମ୍ ଓ ଗୌରୀ ନଲ୍ଲ ନେରମ୍',
                        'तमिल नल्ल नेरम् एवं गौरी नल्ल नेरम्',
                        'Tamil Nalla Neram & Gowri Nalla Neram'
                      )}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/35">
                    {odiaDayInfo.regionalCalendar.fullDateLine[language]}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className="rounded-xl bg-cosmic-950/75 border border-emerald-500/30 px-3 py-2">
                    <div className="text-[10px] font-bold text-emerald-300">
                      {L('ନଲ୍ଲ ନେରମ୍ (ପ୍ରାତଃ)', 'नल्ल नेरम् (प्रातः)', 'Nalla Neram (Morning)')}
                    </div>
                    <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-slate-100 mt-0.5`}>
                      {odiaDayInfo.regionalCalendar.tamilTimings.nallaNeramMorning[language]}
                    </div>
                  </div>
                  <div className="rounded-xl bg-cosmic-950/75 border border-emerald-500/30 px-3 py-2">
                    <div className="text-[10px] font-bold text-emerald-300">
                      {L('ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା)', 'नल्ल नेरम् (सायं)', 'Nalla Neram (Evening)')}
                    </div>
                    <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-slate-100 mt-0.5`}>
                      {odiaDayInfo.regionalCalendar.tamilTimings.nallaNeramEvening[language]}
                    </div>
                  </div>
                  <div className="rounded-xl bg-cosmic-950/75 border border-amber-500/30 px-3 py-2">
                    <div className="text-[10px] font-bold text-amber-300">
                      {L('ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ଦିବା)', 'गौरी नल्ल नेरम् (दिवा)', 'Gowri Nalla Neram (Morning)')}
                    </div>
                    <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-slate-100 mt-0.5`}>
                      {odiaDayInfo.regionalCalendar.tamilTimings.gowriMorning[language]}
                    </div>
                  </div>
                  <div className="rounded-xl bg-cosmic-950/75 border border-amber-500/30 px-3 py-2">
                    <div className="text-[10px] font-bold text-amber-300">
                      {L('ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା)', 'गौरी नल्ल नेरम् (सायं)', 'Gowri Nalla Neram (Evening)')}
                    </div>
                    <div className={`${language === 'en' ? 'font-mono' : 'font-sans'} font-bold text-slate-100 mt-0.5`}>
                      {odiaDayInfo.regionalCalendar.tamilTimings.gowriEvening[language]}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {isOdishaState && (
                <>
                  <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          🍯 {L('ଅମୃତ ବେଳା', 'अमृत बेला', 'Amrita Bela')}
                        </div>
                        <div className="text-sm font-bold text-slate-100 mt-1">{amritaBelaStr}</div>
                        <div className="text-[11px] text-emerald-200/85 mt-1">
                          {L('ଶୁଭ ଆରମ୍ଭ, ପୂଜା, ଯାତ୍ରା ଓ ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି', 'शुभ आरंभ, पूजा, यात्रा व सर्वकार्य सिद्धि', 'Auspicious window for rituals, starts & travel')}
                        </div>
                      </div>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                        {t('auspicious')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab('todo')}
                      className="pt-1.5 border-t border-emerald-500/20 flex items-center justify-between text-[10px] font-bold text-emerald-200 hover:text-white cursor-pointer"
                    >
                      <span>{L('✅ ଏହି ଶୁଭ ବେଳାରେ କାର୍ଯ୍ୟ ଯୋଡ଼ନ୍ତୁ', '✅ इस शुभ समय में कार्य जोड़ें', '✅ Plan Task in Amrita Bela')}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          👑 {L('ମହେନ୍ଦ୍ର ବେଳା', 'महेन्द्र बेला', 'Mahendra Bela')}
                        </div>
                        <div className="text-sm font-bold text-slate-100 mt-1">{mahendraBelaStr}</div>
                        <div className="text-[11px] text-indigo-200/85 mt-1">
                          {L('ବିଦ୍ୟା, ମନ୍ତ୍ର ସାଧନା, ବ୍ୟବସାୟ ଓ ସଫଳତା ଯୋଗ', 'विद्या, मंत्र साधना, व्यवसाय व सफलता योग', 'Favorable for enterprise, study & spiritual sankalpa')}
                        </div>
                      </div>
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                        {t('auspicious')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab('meditation')}
                      className="pt-1.5 border-t border-indigo-500/20 flex items-center justify-between text-[10px] font-bold text-indigo-200 hover:text-white cursor-pointer"
                    >
                      <span>{L('🧘 ଶୁଭ ଧ୍ୟାନ ସାଧନା ଆରମ୍ଭ', '🧘 शुभ ध्यान साधना शुरू', '🧘 Start Guided Meditation')}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          ⚠️ {L('କାଳ ବେଳା', 'काल बेला', 'Kala Bela')}
                        </div>
                        <div className="text-sm font-bold text-slate-100 mt-1">{kalaBelaStr}</div>
                        <div className="text-[11px] text-rose-200/85 mt-1">
                          {L('ନୂତନ ମାଙ୍ଗଳିକ କାର୍ଯ୍ୟ ଓ ଯାତ୍ରା ବର୍ଜନୀୟ', 'नवीन मांगलिक कार्य व यात्रा वर्जनीय', 'Avoid new auspicious starts during this Bela')}
                        </div>
                      </div>
                      <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                        {t('inauspicious')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab('mala')}
                      className="pt-1.5 border-t border-rose-500/20 flex items-center justify-between text-[10px] font-bold text-rose-200 hover:text-white cursor-pointer"
                    >
                      <span>{L('📿 ଶାନ୍ତି ୧୦୮ ମନ୍ତ୍ର ଜପ', '📿 शांति १०८ मंत्र जप', '📿 Chant 108 Peace Mantra')}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="bg-amber-950/30 border border-amber-600/35 rounded-2xl p-3.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        ⛔ {L('ବାର ବେଳା', 'वार बेला', 'Vara Bela')}
                      </div>
                      <div className="text-sm font-bold text-slate-100 mt-1">{varaBelaStr}</div>
                      <div className="text-[11px] text-amber-200/85 mt-1">
                        {L('ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ନୂତନ ଆରମ୍ଭରେ ସତର୍କତା', 'महत्वपूर्ण नवीन आरंभ में सावधानी', 'Exercise caution for important new beginnings')}
                      </div>
                    </div>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                      {t('inauspicious')}
                    </span>
                  </div>
                </>
              )}

              <div className="bg-sky-950/35 border border-sky-500/35 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      🌇 {L('ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ', 'गोधूलि मुहूर्त', 'Godhuli Muhurta')}
                    </div>
                    <div className="text-sm font-bold text-slate-100 mt-1">{godhuliWindowStr}</div>
                    <div className="text-[11px] text-sky-200/85 mt-1">
                      {L('ସନ୍ଧ୍ୟା ଆଳତି, ଦୀପଦାନ ଓ ଶାନ୍ତି ପାଠ ପାଇଁ ଅତ୍ୟନ୍ତ ଶୁଭ', 'संध्या आरती, दीपदान व शांति पाठ हेतु अत्यंत शुभ', 'Sacred twilight window for Sandhya Aarti & prayer')}
                    </div>
                  </div>
                  <span className="text-[10px] bg-sky-500/20 text-sky-200 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                    {t('auspicious')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToTab('meditation')}
                  className="pt-1.5 border-t border-sky-500/20 flex items-center justify-between text-[10px] font-bold text-sky-200 hover:text-white cursor-pointer"
                >
                  <span>{L('🪔 ସନ୍ଧ୍ୟା ଧ୍ୟାନ ଓ ଶାନ୍ତି ପାଠ', '🪔 संध्या ध्यान व शांति पाठ', '🪔 Start Evening Dhyana')}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>

              {!isOdishaState && (
                <div className="bg-rose-950/30 border border-rose-500/35 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      📿 {L('ଶାନ୍ତି ମନ୍ତ୍ର ଓ କାର୍ଯ୍ୟ ଯୋଜନା', 'शांति मंत्र व कार्य योजना', 'Peace Mantra & Muhurta Planner')}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                      {L(
                        isViewingToday
                          ? 'ଅଶୁଭ ବେଳାରେ ୧୦୮ ଜପ କିମ୍ବା ଶୁଭ ମୁହୂର୍ତ୍ତରେ ଆଜିର କାର୍ଯ୍ୟ ସଂକଳ୍ପ କରନ୍ତୁ।'
                          : 'ଅଶୁଭ ବେଳାରେ ୧୦୮ ଜପ କିମ୍ବା ଶୁଭ ମୁହୂର୍ତ୍ତରେ ଶୁଭ କାର୍ଯ୍ୟ ସଂକଳ୍ପ କରନ୍ତୁ।',
                        'राहु/यमगण्ड में १०८ शांति जप करें या शुभ मुहूर्त में कार्य जोड़ें।',
                        'Chant 108 peace mantras during caution periods or schedule tasks in Shubh windows.'
                      )}
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-rose-500/20 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigateToTab('mala')}
                      className="text-[10px] font-bold text-rose-200 hover:text-white cursor-pointer"
                    >
                      {L('📿 ୧୦୮ ମନ୍ତ୍ର ଜପ', '📿 १०८ मंत्र जप', '📿 108 Peace Mantra')}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToTab('todo')}
                      className="text-[10px] font-bold text-emerald-200 hover:text-white cursor-pointer"
                    >
                      {L('✅ ଶୁଭ କାର୍ଯ୍ୟ ଯୋଡ଼ନ୍ତୁ', '✅ शुभ कार्य जोड़ें', '✅ Plan Shubh Task')}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-purple-950/35 border border-purple-500/35 rounded-2xl p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      {L('ତାରାବଳ ଓ ଚନ୍ଦ୍ରବଳ', 'ताराबल व चंद्रबल', 'Tarabala & Chandrabala')}
                    </div>
                    <div className="text-[10.5px] font-medium text-slate-200 mt-1 leading-snug">
                      <span className="text-cyan-300 font-bold">{t('chandrabala_label')}:</span>{' '}
                      {chandrabalaLocalized}
                    </div>
                    <div className="text-[10px] text-slate-300 mt-1 leading-snug">
                      <span className="text-amber-300 font-bold">{t('tarabala_label')}:</span>{' '}
                      {tarabalaLocalized}
                    </div>
                  </div>
                  <span className="text-[10px] bg-purple-500/20 text-purple-200 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                    {L('ଶୁଭ ରାଶି', 'शुभ राशि', 'Rashi')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToTab('jataka')}
                  className="pt-1.5 border-t border-purple-500/20 flex items-center justify-between text-[10px] font-bold text-purple-200 hover:text-white cursor-pointer"
                >
                  <span>{L('🔮 କୁଣ୍ଡଳୀ ଓ ରାଶିଫଳ ଦେଖନ୍ତୁ', '🔮 कुंडली व राशिफल देखें', '🔮 Check Full Kundali')}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. Upcoming Regional & Vedic Festivals + Daily Gita Swadhyaya */}
        {isSectionVisible('festivals') && (
          <>
            <div className="animate-cosmic-rise" style={{ animationDelay: '0.28s' }}>
              <UpcomingFestivals
                latitude={currentLocation.latitude}
                longitude={currentLocation.longitude}
                selectedDate={selectedDate}
                editionId={editionId}
                stateEn={activeStateEn}
                onNavigate={navigateToTab}
                onSelectDate={(iso) => {
                  setSelectedDate(iso);
                  if (isMobileViewport && !mobileAllMode) {
                    setMobileSection('today');
                  }
                  topControlRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            </div>

            <div className="animate-cosmic-rise" style={{ animationDelay: '0.2s' }}>
              <DailyShlokaCard
                language={language}
                selectedDate={selectedDate}
                isViewingToday={isViewingToday}
                onSharePoster={() => {
                  setPosterShlokaMode('secondary');
                  setPosterOpen(true);
                }}
              />
            </div>
          </>
        )}

        {isMobileViewport && !mobileAllMode && (
          <PanjikaMobileStepFooter
            activeSection={mobileSection}
            onSelectSection={handleSelectMobileSection}
            language={language}
            formatNumber={formatNumber}
            isViewingToday={isViewingToday}
          />
        )}

        {/* 9. Mandatory Vedic Panchang & Astronomical Disclaimer (All 36 States × 3 Languages) */}
        <div
          data-testid="panjika-ui-disclaimer"
          className="p-4 sm:p-5 rounded-2xl bg-[#070b18]/90 border border-amber-500/30 text-[11px] sm:text-xs text-slate-300 leading-relaxed space-y-1.5 shadow-inner"
        >
          {isMobileViewport ? (
            <button
              type="button"
              data-testid="panjika-disclaimer-toggle"
              onClick={() => setDisclaimerOpenMobile((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left font-black text-amber-300 uppercase tracking-wider text-[10.5px] sm:text-xs cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">
                  {language === 'or'
                    ? 'ପ୍ରାମାଣିକ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ସରକାରୀ ଛୁଟି ବିଧିବଦ୍ଧ ସୂଚନା'
                    : language === 'hi'
                    ? 'वैदिक पंचांग एवं शासकीय/बैंक अवकाश अस्वीकरण'
                    : 'Vedic Panchang, Astronomical & Bank Holiday Disclaimer'}
                </span>
              </span>
              {disclaimerOpenMobile ? (
                <ChevronUp className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-amber-300 shrink-0" />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2 font-black text-amber-300 uppercase tracking-wider text-[10.5px] sm:text-xs">
              <Info className="w-4 h-4 text-amber-400 shrink-0" />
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
              <p className="text-slate-400">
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

      {/* Morning / Evening / Night 20+20 Daily Status Photo & 9:16 Video Studio Modal (lazy-mounted so closed modal never triggers deep getters!) */}
      {posterOpen && (
        <ViralPanchangCardModal
          open={posterOpen}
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
          regionalDateLine={
            isOdishaState
              ? odiaSolarLabel
              : odiaDayInfo.regionalCalendar.isSolarPrimary
                ? odiaDayInfo.regionalCalendar.fullDateLine[language]
                : `${lunarMonthLabel} • ${odiaDayInfo.regionalCalendar.primaryEra[language]}`
          }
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
            posterShlokaMode === 'secondary' ? secondaryShlokaVerse.sanskrit : heroShlokaVerse.sanskrit
          }
          shlokaMeaning={
            posterShlokaMode === 'secondary' ? secondaryShlokaVerse.meaning : heroShlokaVerse.meaning
          }
          shlokaRef={
            posterShlokaMode === 'secondary' ? secondaryShlokaVerse.reference : heroShlokaVerse.reference
          }
        />
      )}
    </div>
  );
};
export default PanjikaView;
