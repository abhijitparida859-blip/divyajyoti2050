import { createPortal } from 'react-dom';
import React, { useCallback, useState, useRef, useEffect, useMemo, useDeferredValue } from 'react';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../../core/jataka/kundali_engine';
import { resolveBirthTzOffset } from '../../core/geo/birthTimeZone';
import { formatLatLonHemisphere, formatSignDMS } from '../../core/jataka/jataka_localization';
import { getSavedCustomLocations, ODISHA_COMPREHENSIVE_LOCATIONS, PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  getRepresentativeLocationForState,
  getSavedUserLocation,
  LOCATION_CHANGED_EVENT,
} from '../../core/geo/mobileLocationService';
import {
  getStateTrilingualName,
  inferStateFromLocation,
  OdishaCityLocation,
} from '../../core/panjika/odia_calendar_engine';
import {
  clearPrimaryDailyProfile,
  loadPrimaryDailyProfile,
  PrimaryDailyProfile,
  savePrimaryDailyProfile,
} from '../../core/jataka/daily_horoscope_service';
import { BirthChartData, VargaType } from '../../types/jataka';
import { JatakaInputForm } from './JatakaInputForm';
import { DailyDestinyWidget } from './DailyDestinyWidget';
import { KundaliCharts } from './KundaliCharts';
import { NavagrahaTable } from './NavagrahaTable';
import { ShodashavargaSelector } from './ShodashavargaSelector';
import { ShadbalaView } from './ShadbalaView';
import { AshtakavargaMatrixView } from './AshtakavargaMatrixView';
import { PratyantardashaTimeline } from './PratyantardashaTimeline';
import { JaiminiAstrologyView } from './JaiminiAstrologyView';
import { BhavaChalitView } from './BhavaChalitView';
import { GocharaTransitView } from './GocharaTransitView';
import { VedicRemediesView } from './VedicRemediesView';
import { YogasAndPredictions } from './YogasAndPredictions';
import { AvakhadaChakraView } from './AvakhadaChakraView';
import { BhavaDetailedAnalysisView } from './BhavaDetailedAnalysisView';
import { PlanetaryAvasthasView } from './PlanetaryAvasthasView';
import { KpSystemView } from './KpSystemView';
import { PersonalDailyAuspiciousView } from './PersonalDailyAuspiciousView';
import { JanmaPanchangaView } from './JanmaPanchangaView';
import { VimsopakaBalaView } from './VimsopakaBalaView';
import { BhriguNandiNadiView } from './BhriguNandiNadiView';
import { NakshatraSacredView } from './NakshatraSacredView';
import { LifeDomainPredictionsView } from './LifeDomainPredictionsView';
import { SpecialLagnasView } from './SpecialLagnasView';
import { YearlyForecastView } from './YearlyForecastView';
import { KundaliOverviewDashboard } from './KundaliOverviewDashboard';
import { KundaliPdfTheme, KundaliPrintView, PrintOrientation } from './KundaliPrintView';
import { BookScreen } from '../book/BookScreen';
import { BookCover } from '../book/BookCover';
import { PrintControls, PrintMode, ShareProfileMeta } from './PrintControls';
import { ViralKundaliCardModal } from './ViralKundaliCardModal';
import { KundaliChartsView } from './KundaliChartsView';
import { VargottamaPowerMatrixView } from './VargottamaPowerMatrixView';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { JatakaMobileEditSheet } from './JatakaMobileHub';
import {
  JatakaPhoneHome,
  KUNDALI_HUBS,
  KUNDALI_SCREEN_TOOLS,
  findKundaliHub,
  findKundaliTool,
  kundaliToolTone,
  phoneScreenFor,
  granthChapterFor,
  type KundaliHubId,
  type KundaliToolId,
} from './JatakaPhoneHome';
import { PhalGranthBook } from './PhalGranthBook';
import { GrahaMaitriView } from './GrahaMaitriView';
import { DetailScreen } from '../ui/DetailScreen';
import { ToolArt } from './look/ToolArt';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { loadLastKundali, saveLastKundali } from '../../core/jataka/lastKundali';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import { localizeGeoText } from '../../core/geo/indiaOfflineSearch';
import type { NavTab } from '../layout/navTab';
import { loadKundaliLook, saveKundaliLook, type KundaliLook } from '../../core/jataka/kundaliLook';
import {
  Compass, Sparkles, Award, Clock, ShieldCheck,
  BookOpen, Layers, Zap, Eye, Printer, HeartHandshake,
  Building2, Star, TreePine, Orbit, Shield, Briefcase,
  ChevronLeft, ChevronRight, Grid, Coins, X, CalendarDays, BarChart3, Gem,
  Share2, BookmarkPlus, Lock, Crown, Play, MessageCircle, RotateCcw, Users
} from 'lucide-react';

export function inferRegionalChartStyle(stateEn: string): 'north' | 'south' | 'east' {
  const clean = (stateEn || '').trim().toLowerCase();
  if (['odisha', 'west bengal', 'assam', 'tripura', 'manipur', 'meghalaya'].includes(clean)) {
    return 'east';
  }
  if (['tamil nadu', 'kerala', 'karnataka', 'andhra pradesh', 'telangana', 'puducherry'].includes(clean)) {
    return 'south';
  }
  return 'north';
}

function cityToPlaceLocation(loc: OdishaCityLocation): PlaceLocation {
  const stateEn = inferStateFromLocation(loc);
  const st = getStateTrilingualName(stateEn);
  const stripParen = (s: string) => (s || '').replace(/\s*\([^)]+\)\s*$/, '').trim() || s;
  return {
    id: loc.id,
    name: {
      or: stripParen(loc.nameOr),
      hi: stripParen(loc.nameHi),
      en: stripParen(loc.nameEn),
    },
    district: loc.districtOr
      ? { or: loc.districtOr, hi: stripParen(loc.nameHi), en: stripParen(loc.nameEn) }
      : undefined,
    state: { or: st.or, hi: st.hi, en: st.en },
    latitude: loc.lat,
    longitude: loc.lon,
    timezone: 5.5,
  };
}

function getTodayIstDateStr(): string {
  const istMs = Date.now() + 5.5 * 3600 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export type KundaliTab =
  | 'overview'
  | 'chart'
  | 'planets'
  | 'specialLagnas'
  | 'panchanga'
  | 'vimsopaka'
  | 'nadi'
  | 'sacredNakshatra'
  | 'lifeDomains'
  | 'avakhada'
  | 'bhavas'
  | 'avasthas'
  | 'kp'
  | 'dailyGuide'
  | 'yearly'
  | 'shadbala'
  | 'vargottama'
  | 'ashtakavarga'
  | 'dashas'
  | 'yogas'
  | 'jaimini'
  | 'chalit'
  | 'gochara'
  | 'remedies'
  | 'predictions'
  | 'charts'
  | 'maitri'
  | 'granth'
  | 'print';

interface TabCategory {
  categoryName: { en: string; hi: string; or: string };
  tabs: { id: KundaliTab; label: { en: string; hi: string; or: string }; icon: React.FC<{ className?: string }> }[];
}

export const KundaliRenderer: React.FC<{ onNavigate?: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { t, formatNumber, tRashi, tGraha, tNakshatra, language } = useI18n();
  const commerce = useCommerce();
  const [vaultToast, setVaultToast] = useState('');
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  // A new user fills the phone form first: date, time and place must each be picked
  // before the Kundali is made, so nobody gets a chart of "today 06:30" by accident.
  const [freshDone, setFreshDone] = useState({ date: false, time: false, place: false });
  const [rewardModalState, setRewardModalState] = useState<{ open: boolean; passKey: string; title: string }>({
    open: false,
    passKey: '',
    title: '',
  });

  const [savedPrimaryProfile, setSavedPrimaryProfile] = useState<PrimaryDailyProfile | null>(() =>
    loadPrimaryDailyProfile()
  );

  const pendingInitVaultProf = useMemo(() => entitlementService.consumePendingVaultProfile(), []);
  const initialVaultProfile = useMemo(
    () => pendingInitVaultProf || entitlementService.getState().vault[0] || null,
    [pendingInitVaultProf]
  );
  // Birth details entered last time (kept on the phone), used when no profile was saved.
  const lastKundali = useMemo(() => loadLastKundali(), []);
  const urlHasBirth =
    typeof window !== 'undefined' && /^\d{4}-\d{2}-\d{2}$/.test(new URLSearchParams(window.location.search).get('dob') || '');
  // A new user first sees "make your Kundali", not a chart of today's date that is nobody's.
  const [detailsGiven, setDetailsGiven] = useState<boolean>(() =>
    Boolean(pendingInitVaultProf || savedPrimaryProfile || initialVaultProfile || lastKundali || urlHasBirth)
  );

  const [nativeName, setNativeName] = useState(() => {
    if (pendingInitVaultProf) return pendingInitVaultProf.nativeName || '';
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('name')) return p.get('name')!;
    }
    return savedPrimaryProfile?.nativeName || initialVaultProfile?.nativeName || lastKundali?.nativeName || '';
  });
  const [nativePhotoUrl, setNativePhotoUrl] = useState<string>(() => {
    if (pendingInitVaultProf) return pendingInitVaultProf.photoDataUrl || '';
    return savedPrimaryProfile?.photoDataUrl || initialVaultProfile?.photoDataUrl || '';
  });
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(() => {
    if (pendingInitVaultProf) return pendingInitVaultProf.gender || 'male';
    if (typeof window !== 'undefined') {
      const g = new URLSearchParams(window.location.search).get('gender');
      if (g === 'male' || g === 'female' || g === 'other') return g;
    }
    return savedPrimaryProfile?.gender || initialVaultProfile?.gender || lastKundali?.gender || 'male';
  });
  const [birthDateStr, setBirthDateStr] = useState(() => {
    if (pendingInitVaultProf?.dob) return pendingInitVaultProf.dob;
    if (typeof window !== 'undefined') {
      const d = new URLSearchParams(window.location.search).get('dob');
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    }
    return savedPrimaryProfile?.dob || initialVaultProfile?.dob || lastKundali?.dob || getTodayIstDateStr();
  });
  const [birthTimeStr, setBirthTimeStr] = useState(() => {
    if (pendingInitVaultProf?.tob) return pendingInitVaultProf.tob;
    if (typeof window !== 'undefined') {
      const tb = new URLSearchParams(window.location.search).get('tob');
      if (tb && /^\d{2}:\d{2}(:\d{2})?$/.test(tb)) return tb;
    }
    return savedPrimaryProfile?.tob || initialVaultProfile?.tob || lastKundali?.tob || '06:30';
  });
  const [selectedLocation, setSelectedLocation] = useState<PlaceLocation>(() => {
    const findSavedOrDbLoc = (locId?: string, locName?: string): PlaceLocation | undefined => {
      const all = [...ODISHA_COMPREHENSIVE_LOCATIONS, ...getSavedCustomLocations()];
      if (locId) {
        const hit = all.find(c => c.id.toLowerCase() === locId.toLowerCase());
        if (hit) return hit;
      }
      if (locName) {
        const hit = all.find(c => c.name.en.toLowerCase() === locName.toLowerCase());
        if (hit) return hit;
      }
      return undefined;
    };

    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const locParam = p.get('loc');
      const lat = Number(p.get('lat'));
      const lon = Number(p.get('lon'));
      const tzRaw = p.get('tz');
      const tz = tzRaw === null || tzRaw === '' ? NaN : Number(tzRaw);
      if (locParam) {
        const hit = findSavedOrDbLoc(locParam, locParam);
        if (hit) return hit;
      }
      if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
        const label = locParam || 'Birth Place';
        const inferredSt = inferStateFromLocation({
          id: locParam || 'shared-custom',
          nameEn: label,
          nameHi: label,
          nameOr: label,
          lat,
          lon,
          districtOr: label,
        });
        const stTri = getStateTrilingualName(inferredSt);
        return {
          id: locParam || 'shared-custom',
          name: { en: label, hi: label, or: label },
          state: { en: stTri.en, hi: stTri.hi, or: stTri.or },
          latitude: lat,
          longitude: lon,
          timezone: Number.isFinite(tz) ? tz : 5.5,
        };
      }
    }
    const profSource = pendingInitVaultProf || savedPrimaryProfile || initialVaultProfile || lastKundali;
    if (profSource) {
      const hit = findSavedOrDbLoc(profSource.locId, profSource.locName);
      if (hit) return profSource.birthClock ? { ...hit, birthClock: profSource.birthClock } : hit;
      const inferredSt = inferStateFromLocation({
        id: profSource.locId || 'saved-loc',
        nameEn: profSource.locName,
        nameHi: profSource.locName,
        nameOr: profSource.locName,
        lat: profSource.lat,
        lon: profSource.lon,
        districtOr: profSource.locName,
      });
      const stTri = getStateTrilingualName(inferredSt);
      return {
        id: profSource.locId || 'saved-daily-loc',
        name: { en: profSource.locName, hi: profSource.locName, or: profSource.locName },
        state: { en: stTri.en, hi: stTri.hi, or: stTri.or },
        latitude: profSource.lat,
        longitude: profSource.lon,
        timezone: Number.isFinite(profSource.tz) ? profSource.tz : 5.5,
        ...(profSource.tzName ? { tzName: profSource.tzName } : {}),
        ...(profSource.birthClock ? { birthClock: profSource.birthClock } : {}),
      };
    }

    const appSavedLoc = getSavedUserLocation();
    if (appSavedLoc) {
      return cityToPlaceLocation(appSavedLoc);
    }

    const fallbackState = language === 'or' ? 'Odisha' : 'Delhi';
    return cityToPlaceLocation(getRepresentativeLocationForState(fallbackState));
  });

  const userPickedChartStyleRef = useRef(false);
  // Look of the phone page (owner's choice, 22 Dec 2026): birth sky default, kept on the phone.
  const [kundaliLook, setKundaliLook] = useState<KundaliLook>(() => loadKundaliLook());
  const L3 = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [chartStyle, setChartStyle] = useState<'north' | 'south' | 'east' | 'west' | '3d'>(() =>
    inferRegionalChartStyle(selectedLocation.state?.en || '')
  );
  const [selectedVarga, setSelectedVarga] = useState<VargaType>('D1');
  const [activeTab, setActiveTab] = useState<KundaliTab>('overview');
  // Phone: the tool open on its own screen (null = the Kundali page with its tool tiles).
  const [phoneTool, setPhoneTool] = useState<KundaliTab | null>(null);
  const [isPhone, setIsPhone] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? !window.matchMedia('(min-width: 1024px)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsPhone(!mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  useBackToClose(phoneTool !== null, 'kundali-tool', () => setPhoneTool(null));
  /** Opens a Kundali section: its own screen on a phone, its tab on a wide screen. */
  // The chapter the book of readings opens on, when a reading section is opened on a phone
  const [granthChapter, setGranthChapter] = useState<string | undefined>(undefined);
  const goTab = (tb: KundaliTab) => {
    if (isPhone) {
      setGranthChapter(granthChapterFor(tb));
      setPhoneTool(phoneScreenFor(tb as KundaliToolId) as KundaliTab);
    } else setActiveTab(tb);
  };
  const [isQuickJumpOpen, setIsQuickJumpOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isViralCardOpen, setIsViralCardOpen] = useState(false);
  const [isSampleActive, setIsSampleActive] = useState(false);
  // 3 print editions: short (essentials) • full (whole life book) • year (chosen year, day-by-day)
  const [printMode, setPrintMode] = useState<PrintMode>('short');
  const [printYear, setPrintYear] = useState<number>(new Date().getFullYear());
  const [printOrientation, setPrintOrientation] = useState<PrintOrientation>('portrait');
  const [pdfTheme, setPdfTheme] = useState<KundaliPdfTheme>(() => {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('divyajyoti_kundali_pdf_theme') : null;
      if (stored === 'sindoor_gold' || stored === 'kashi_saffron' || stored === 'royal_indigo' || stored === 'ivory_maroon') {
        return stored;
      }
    } catch {
      /* ignore */
    }
    return 'sindoor_gold';
  });
  const [offscreenCaptureOpen, setOffscreenCaptureOpen] = useState(false);

  const handlePdfThemeChange = (nextTheme: KundaliPdfTheme) => {
    setPdfTheme(nextTheme);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('divyajyoti_kundali_pdf_theme', nextTheme);
      }
    } catch {
      /* ignore */
    }
  };

  // Auto-sync regional chart style when state changes (unless user manually picked a chart style)
  useEffect(() => {
    if (!userPickedChartStyleRef.current) {
      setChartStyle(inferRegionalChartStyle(selectedLocation.state?.en || ''));
    }
  }, [selectedLocation.state?.en]);

  // Sync with global app State/District selector when user hasn't entered a custom birth profile yet
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onGlobalLoc = (ev: Event) => {
      if (savedPrimaryProfile || nativeName.trim() !== '') return;
      const detail = (ev as CustomEvent<OdishaCityLocation>).detail || getSavedUserLocation();
      if (detail) {
        setSelectedLocation(cityToPlaceLocation(detail));
      }
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, onGlobalLoc);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, onGlobalLoc);
  }, [savedPrimaryProfile, nativeName]);

  const tabScrollRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement | null>(null);

  const shareProfileMeta: ShareProfileMeta = {
    dob: birthDateStr,
    tob: birthTimeStr,
    gender,
    locId: selectedLocation.id,
    lat: selectedLocation.latitude,
    lon: selectedLocation.longitude,
    tz: selectedLocation.timezone,
    locName: selectedLocation.name.en,
  };

  const ensureOffscreenSheet = async (): Promise<HTMLElement | null> => {
    setOffscreenCaptureOpen(true);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
    return document.querySelector<HTMLElement>('#kundali-offscreen-print-wrapper .kundali-report-sheet');
  };

  const releaseOffscreenSheet = () => setOffscreenCaptureOpen(false);

  const activeBirthPlaceLabel = useMemo(() => {
    const cName = (selectedLocation.name[language] || selectedLocation.name.en || '').trim();
    const sName = (selectedLocation.state?.[language] || selectedLocation.state?.en || '').trim();
    if (!sName || cName.toLowerCase().includes(sName.toLowerCase())) return cName;
    return `${cName}, ${sName}`;
  }, [selectedLocation, language]);

  // Keep last valid birthDateStr so mid-typing/clearing <input type="date"> never crashes or jumps to today
  const lastValidDateRef = useRef<string>(birthDateStr || '1995-01-01');
  const effectiveBirthDateStr = useMemo(() => {
    const parts = (birthDateStr || '').trim().split('-').map(Number);
    const valid =
      parts.length === 3 &&
      Number.isFinite(parts[0]) && parts[0] >= 1900 && parts[0] <= 2150 &&
      Number.isFinite(parts[1]) && parts[1] >= 1 && parts[1] <= 12 &&
      Number.isFinite(parts[2]) && parts[2] >= 1 && parts[2] <= 31;
    if (valid) {
      lastValidDateRef.current = birthDateStr;
      return birthDateStr;
    }
    return lastValidDateRef.current;
  }, [birthDateStr]);

  // REAL charts — DECOUPLED from name typing/deleting so keystrokes NEVER recompute ephemeris or rebuild 3D WebGL!
  // The clock offset of this birth: Indian War Time 1941–45, or the zone (with summer time) of a birth abroad.
  const birthTz = useMemo(
    () => resolveBirthTzOffset(selectedLocation, effectiveBirthDateStr, birthTimeStr),
    [
      selectedLocation.timezone,
      selectedLocation.tzName,
      selectedLocation.latitude,
      selectedLocation.longitude,
      selectedLocation.birthClock,
      effectiveBirthDateStr,
      birthTimeStr,
    ]
  );

  const baseChartData: BirthChartData = useMemo(() => {
    const trueUTC = parseDateTimeWithTimezone(effectiveBirthDateStr, birthTimeStr, birthTz);
    return calculateBirthChart(
      'Native',
      trueUTC,
      selectedLocation.latitude,
      selectedLocation.longitude,
      activeBirthPlaceLabel,
      gender,
      birthTz
    );
  }, [
    effectiveBirthDateStr,
    birthTimeStr,
    selectedLocation.latitude,
    selectedLocation.longitude,
    birthTz,
    selectedLocation.id,
    activeBirthPlaceLabel,
    gender,
  ]);

  const localizedNativeName = useMemo(() => {
    const trimmed = nativeName.trim();
    if (!trimmed) {
      return language === 'or'
        ? 'ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ'
        : language === 'hi'
        ? 'आपकी जन्म कुण्डली'
        : 'Your Birth Horoscope';
    }
    return getLocalizedNativeName(trimmed, language) || trimmed;
  }, [nativeName, language]);

  // O(1) shallow spread preserving identical nested references for planets, dashas, shadbala, etc.!
  const chartData: BirthChartData = useMemo(
    () => ({
      ...baseChartData,
      nativeName: localizedNativeName,
      photoDataUrl: nativePhotoUrl || undefined,
    }),
    [baseChartData, localizedNativeName, nativePhotoUrl]
  );

  const deferredChartData = useDeferredValue(chartData);

  const handleSavePrimaryProfile = () => {
    const profile: PrimaryDailyProfile = {
      nativeName: nativeName.trim() || (language === 'or' ? 'ଜାତକ' : language === 'hi' ? 'जातक' : 'Native'),
      dob: effectiveBirthDateStr,
      tob: birthTimeStr,
      gender,
      locId: selectedLocation.id,
      locName: selectedLocation.name.en,
      lat: selectedLocation.latitude,
      lon: selectedLocation.longitude,
      tz: selectedLocation.timezone,
      ...(selectedLocation.tzName ? { tzName: selectedLocation.tzName } : {}),
      ...(selectedLocation.birthClock ? { birthClock: selectedLocation.birthClock } : {}),
      photoDataUrl: nativePhotoUrl || undefined,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    savePrimaryDailyProfile(profile);
    setSavedPrimaryProfile(profile);
    setVaultToast(
      language === 'or'
        ? '✓ ଦୈନିକ ରାଶିଫଳ ପ୍ରୋଫାଇଲ୍ ସେଭ୍ ହେଲା! ପ୍ରତିଦିନ ଆପ୍ ଖୋଲିଲେ ଆଜିର ଫଳ ଦେଖିବେ।'
        : language === 'hi'
        ? '✓ दैनिक राशिफल प्रोफ़ाइल सहेजी गई! रोज़ खोलने पर आज का पूरा फलादेश दिखेगा।'
        : '✓ Daily Profile Saved! Open #jataka any day for fresh personalized Rashifala.'
    );
    setTimeout(() => setVaultToast(''), 4000);
  };

  const handleClearPrimaryProfile = () => {
    clearPrimaryDailyProfile();
    setSavedPrimaryProfile(null);
  };

  const handleSaveToVault = () => {
    const res = entitlementService.saveVaultProfile({
      nativeName: nativeName.trim() || (language === 'or' ? 'ଜାତକ' : language === 'hi' ? 'जातक' : 'Native'),
      dob: effectiveBirthDateStr,
      tob: birthTimeStr,
      gender,
      locId: selectedLocation.id,
      locName: `${selectedLocation.name.en}${selectedLocation.state?.en ? `, ${selectedLocation.state.en}` : ''}`,
      lat: selectedLocation.latitude,
      lon: selectedLocation.longitude,
      tz: selectedLocation.timezone,
      ...(selectedLocation.tzName ? { tzName: selectedLocation.tzName } : {}),
      birthClock: selectedLocation.birthClock,
      photoDataUrl: nativePhotoUrl || undefined,
    });
    if (res.ok) {
      setVaultToast(
        language === 'or'
          ? 'କୁଣ୍ଡଳୀ ଭଲ୍ଟରେ ସେଭ୍ ହେଲା!'
          : language === 'hi'
          ? 'कुण्डली वॉल्ट में सहेजी गई!'
          : 'Saved to Family Vault!'
      );
      setTimeout(() => setVaultToast(''), 3000);
    } else {
      entitlementService.openModal({
        tab: 'plans',
        focusSku: 'pro_annual',
        reason:
          language === 'or'
            ? 'ମାଗଣା ପ୍ଲାନ୍ ରେ ୧ଟି କୁଣ୍ଡଳୀ ସୀମା ପୂର୍ଣ୍ଣ ହେଲା — PRO ରେ ୧୫ଟି ପରିବାର କୁଣ୍ଡଳୀ ସେଭ୍ କରନ୍ତୁ।'
            : language === 'hi'
            ? 'फ्री प्लान की १ कुण्डली सीमा पूर्ण हो गई — PRO में १५ पारिवारिक कुण्डलियाँ सहेजें।'
            : 'Free plan 1-profile limit reached — upgrade to PRO to store 15 family charts in your vault.',
      });
    }
  };

  const pillBirthDateLabel = useMemo(() => {
    const [yy, mm, dd] = effectiveBirthDateStr.split('-').map(Number);
    if (!yy || !mm || !dd) return formatNumber(effectiveBirthDateStr);
    const monthsOr = ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରି', 'ମେ', 'ଜୁନ୍', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'];
    const monthsHi = ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mName =
      language === 'or' ? monthsOr[mm - 1] : language === 'hi' ? monthsHi[mm - 1] : monthsEn[mm - 1];
    return `${formatNumber(String(dd).padStart(2, '0'))} ${mName || ''} ${formatNumber(yy)}`;
  }, [effectiveBirthDateStr, language, formatNumber]);

  const pillBirthTimeLabel = useMemo(() => {
    const parts = birthTimeStr.split(':').map(Number);
    const h24 = Number.isFinite(parts[0]) ? Math.max(0, Math.min(23, parts[0])) : 6;
    const min = Number.isFinite(parts[1]) ? Math.max(0, Math.min(59, parts[1])) : 30;
    const isPm = h24 >= 12;
    const h12 = h24 % 12 || 12;
    const suffix = isPm
      ? language === 'or' ? 'ଅପରାହ୍ନ' : language === 'hi' ? 'सायं' : 'PM'
      : language === 'or' ? 'ପୂର୍ବାହ୍ନ' : language === 'hi' ? 'प्रातः' : 'AM';
    return `${formatNumber(String(h12).padStart(2, '0'))}:${formatNumber(String(min).padStart(2, '0'))} ${suffix}`;
  }, [birthTimeStr, language, formatNumber]);

  // Load saved Vault profile cleanly across all 36 Indian States/UTs without corrupting state or chartStyle
  useEffect(() => {
    return entitlementService.onLoadVaultProfile((prof) => {
      setIsSampleActive(false);
      setDetailsGiven(true);
      setNativeName(prof.nativeName);
      setNativePhotoUrl(prof.photoDataUrl || '');
      setBirthDateStr(prof.dob);
      setBirthTimeStr(prof.tob);
      setGender(prof.gender);
      const allKnown = [...ODISHA_COMPREHENSIVE_LOCATIONS, ...getSavedCustomLocations()];
      const qLower = (prof.locName || '').trim().toLowerCase();
      const matched = allKnown.find(
        c =>
          (prof.locId && c.id === prof.locId) ||
          c.name.en.toLowerCase() === qLower ||
          c.name.hi.toLowerCase() === qLower ||
          c.name.or.toLowerCase() === qLower
      );
      if (matched) {
        setSelectedLocation(prof.birthClock ? { ...matched, birthClock: prof.birthClock } : matched);
        if (!userPickedChartStyleRef.current) {
          setChartStyle(inferRegionalChartStyle(matched.state.en));
        }
      } else {
        const cleanCity = (prof.locName || 'India').split(',')[0].trim() || 'India';
        const inferredStEn = inferStateFromLocation({
          id: prof.locId,
          nameEn: prof.locName,
          lat: prof.lat,
          lon: prof.lon,
        });
        const stObj = getStateTrilingualName(inferredStEn);
        const locNameTri = localizeGeoText(cleanCity);
        setSelectedLocation({
          id: prof.locId || 'vault-loc',
          name: locNameTri,
          state: { en: stObj.en, hi: stObj.hi, or: stObj.or },
          latitude: prof.lat,
          longitude: prof.lon,
          timezone: Number.isFinite(prof.tz) ? prof.tz : 5.5,
          ...(prof.tzName ? { tzName: prof.tzName } : {}),
          ...(prof.birthClock ? { birthClock: prof.birthClock } : {}),
        });
        if (!userPickedChartStyleRef.current) {
          setChartStyle(inferRegionalChartStyle(stObj.en));
        }
      }
      setActiveTab('overview');
    });
  }, []);

  useEffect(() => {
    if (!isQuickJumpOpen && !isViralCardOpen) return;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsQuickJumpOpen(false);
        setIsViralCardOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isQuickJumpOpen, isViralCardOpen]);

  const activeHouses = chartData.vargas[selectedVarga]?.houses || chartData.houses;

  const handlePrint = () => {
    // Open the modern full-screen Print Preview modal instead of raw window.print()
    setIsPrintPreviewOpen(true);
  };

  const closePrintPreview = useCallback(() => setIsPrintPreviewOpen(false), []);

  const executePrint = () => {
    const cleanName = (nativeName.trim() || 'Kundali').replace(/[^\w-]+/g, '_');
    triggerNativeOrBrowserPrint(`DivyaJyoti_Kundali_${cleanName}`, () => window.print());
  };

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabScrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      tabScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // Auto-center active Jataka sub-tab horizontally ONLY (never pull window.scrollY down on page load!)
  useEffect(() => {
    const container = tabScrollRef.current;
    const el = activeTabRef.current;
    if (!container || !el) return;
    if (container.scrollWidth <= container.clientWidth) return;
    const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeTab]);

  const TAB_CATEGORIES: TabCategory[] = [
    {
      categoryName: {
        en: '1. Core Horoscope & Sphutas',
        hi: '१. मुख्य जन्म चक्र एवं ग्रह स्फुट',
        or: '୧. ମୁଖ୍ୟ କୁଣ୍ଡଳୀ ଓ ଗ୍ରହ ସ୍ଫୁଟ'
      },
      tabs: [
        { id: 'overview', label: { en: 'Horoscope Summary', hi: 'कुंडली सारांश', or: 'କୁଣ୍ଡଳୀ ସାରାଂଶ' }, icon: Star },
        { id: 'chart', label: { en: 'Kundali (D1-D60)', hi: 'कुंडली चक्र', or: 'କୁଣ୍ଡଳୀ ଚକ୍ର' }, icon: Compass },
        { id: 'planets', label: { en: 'Planetary Sphutas (DMS)', hi: 'ग्रह स्फुट (DMS)', or: 'ଗ୍ରହ ସ୍ଫୁଟ (DMS)' }, icon: Award },
        { id: 'specialLagnas', label: { en: 'Special & Indu Lagna', hi: 'विशेष एवं इन्दु लग्न', or: 'ବିଶେଷ ଓ ଇନ୍ଦୁ ଲଗ୍ନ' }, icon: Coins },
      ]
    },
    {
      categoryName: {
        en: '2. Panchanga & Nature',
        hi: '२. पंचांग एवं व्यक्तित्व',
        or: '୨. ପଞ୍ଚାଙ୍ଗ ତତ୍ତ୍ୱ ଓ ସ୍ୱଭାବ'
      },
      tabs: [
        { id: 'panchanga', label: { en: 'Janma Panchanga 5 Pillars', hi: 'जन्म पंचांग ५ स्तम्भ', or: 'ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ ୫ ସ୍ତମ୍ଭ' }, icon: Sparkles },
        { id: 'avakhada', label: { en: 'Avakhada & Ghataka Chakra', hi: 'अवकहड़ा एवं घातक चक्र', or: 'ଅବକହଡ଼ା ଓ ଘାତକ ଚକ୍ର' }, icon: Compass },
      ]
    },
    {
      categoryName: {
        en: '3. Strength, Dignity & Periods',
        hi: '३. ग्रह बल, अवस्था एवं दशाएं',
        or: '୩. ଗ୍ରହ ବଳ, ଅବସ୍ଥା ଓ ଦଶା'
      },
      tabs: [
        { id: 'vimsopaka', label: { en: 'Vimsopaka Bala (20-Pt)', hi: 'विंशोपक बल एवं इष्ट/कष्ट', or: 'ବିଂଶୋପକ ବଳ ଓ ଇଷ୍ଟ/କଷ୍ଟ' }, icon: Shield },
        { id: 'shadbala', label: { en: 'Shadbala 6-Fold Strength', hi: 'षड्बल शक्ति', or: 'ଷଡ଼ବଳ ଶକ୍ତି' }, icon: Zap },
        { id: 'vargottama', label: { en: 'Vargottama', hi: 'वर्गोत्तम', or: 'ବର୍ଗୋତ୍ତମ' }, icon: Gem },
        { id: 'ashtakavarga', label: { en: 'Ashtakavarga (337 Bindus)', hi: 'अष्टकवर्ग (३३७ बिंदु)', or: 'ଅଷ୍ଟକବର୍ଗ (୩୩୭ ବିନ୍ଦୁ)' }, icon: Layers },
        { id: 'maitri', label: { en: 'Planet Friendship (Panchadha)', hi: 'ग्रह मैत्री (पंचधा)', or: 'ଗ୍ରହ ମୈତ୍ରୀ (ପଞ୍ଚଧା)' }, icon: Users },
        { id: 'avasthas', label: { en: 'Planetary Avasthas (3-Fold)', hi: 'ग्रह अवस्थाएं', or: 'ଗ୍ରହ ଅବସ୍ଥା (୩ ସ୍ତର)' }, icon: Zap },
        { id: 'dashas', label: { en: 'Vimshottari Dasha 5-Tier', hi: 'विंशोत्तरी महादशा', or: 'ବିଂଶୋତ୍ତରୀ ମହାଦଶା' }, icon: Clock },
      ]
    },
    {
      categoryName: {
        en: '4. Astrological Systems & Transits',
        hi: '४. ज्योतिष पद्धतियां एवं गोचर',
        or: '୪. ଗୂଢ଼ ଜ୍ୟୋତିଷ ପଦ୍ଧତି ଓ ଗୋଚର'
      },
      tabs: [
        { id: 'nadi', label: { en: 'Bhrigu Nandi Nadi (BNN)', hi: 'भृगु नन्दी नाड़ी', or: 'ଭୃଗୁ ନନ୍ଦୀ ନାଡ଼ୀ' }, icon: Orbit },
        { id: 'kp', label: { en: 'KP Sub-Lords (249)', hi: 'केपी सब-लॉर्ड प्रणाली', or: 'କୃଷ୍ଣମୂର୍ତ୍ତି ସବ୍-ଲର୍ଡ୍' }, icon: Compass },
        { id: 'jaimini', label: { en: 'Jaimini Chara Karakas', hi: 'जैमिनी चर कारक', or: 'ଜୈମିନି ଚର କାରକ' }, icon: Compass },
        { id: 'chalit', label: { en: 'Bhava Chalit (Sripati)', hi: 'भाव चलित चक्र', or: 'ଭାବ ଚଳିତ (ଶ୍ରୀପତି)' }, icon: Compass },
        { id: 'gochara', label: { en: 'Live Gochara & Sade Sati', hi: 'लाइव गोचर एवं साढ़ेसाती', or: 'ଲାଇଭ୍ ଗୋଚର ଓ ସାଢ଼େସାତୀ' }, icon: Eye },
      ]
    },
    {
      categoryName: {
        en: '5. Predictions, Life Chapters & Remedies',
        hi: '५. फलकथन, जीवन क्षेत्र एवं उपाय',
        or: '୫. ଭବିଷ୍ୟଫଳ, ଜୀବନ କ୍ଷେତ୍ର ଓ ଉପଚାର'
      },
      tabs: [
        { id: 'bhavas', label: { en: '12 Bhavas Detailed Analysis', hi: '१२ भाव विस्तृत फलादेश', or: '୧୨ ଭାବ ବିସ୍ତୃତ ଫଳ' }, icon: Building2 },
        { id: 'lifeDomains', label: { en: 'Life Domains (Career & Wealth)', hi: 'जीवन क्षेत्र (कर्म-धन-विवाह)', or: 'ଜୀବନ କ୍ଷେତ୍ର (କର୍ମ-ଧନ-ବିବାହ)' }, icon: Briefcase },
        { id: 'yogas', label: { en: 'Yogas & Doshas (50+)', hi: 'योग एवं दोष (५०+)', or: 'ଯୋଗ ଓ ଦୋଷ (୫୦+)' }, icon: ShieldCheck },
        { id: 'sacredNakshatra', label: { en: '27 Sacred Trees & Nakshatra', hi: '२७ पवित्र नक्षत्र वृक्ष', or: '୨୭ ପବିତ୍ର ବୃକ୍ଷ ଓ ମନ୍ତ୍ର' }, icon: TreePine },
        { id: 'dailyGuide', label: { en: 'Daily Personal Astro-Guide', hi: 'दैनिक राशिफल एवं ताराबल', or: 'ଦୈନିକ ରାଶିଫଳ ଓ ତାରାବଳ' }, icon: Star },
        { id: 'yearly', label: { en: '365-Day Yearly Forecast', hi: '३६५-दिन वार्षिक फल', or: '୩୬୫-ଦିନ ବାର୍ଷିକ ଫଳ' }, icon: CalendarDays },
        { id: 'charts', label: { en: 'Advance Charts & Graphs', hi: 'एडवान्स चार्ट एवं ग्राफ', or: 'ଆଧୁନିକ ଚାର୍ଟ ଓ ଗ୍ରାଫ' }, icon: BarChart3 },
        { id: 'print', label: { en: 'Print Full Kundali (1-Click)', hi: 'संपूर्ण कुंडली प्रिंट', or: 'ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ' }, icon: Printer },
        { id: 'remedies', label: { en: 'Vedic Remedies & Seva', hi: 'वैदिक उपाय एवं रत्न', or: 'ବୈଦିକ ଉପଚାର ଓ ରତ୍ନ' }, icon: HeartHandshake },
        { id: 'predictions', label: { en: 'Areas of life', hi: 'जीवन के क्षेत्र', or: 'ଜୀବନର କ୍ଷେତ୍ର' }, icon: BookOpen },
        { id: 'granth', label: { en: 'Book of Readings', hi: 'फलादेश ग्रंथ', or: 'ଫଳାଦେଶ ଗ୍ରନ୍ଥ' }, icon: BookOpen },
      ]
    }
  ];

  // Accurate, always-in-sync section count — never hardcode; reflects every tab so nothing is missing
  const toOdiaDigits = (n: number): string =>
    String(n).replace(/[0-9]/g, (d) => '୦୧୨୩୪୫୬୭୮୯'[Number(d)]);
  const TOTAL_SECTIONS = TAB_CATEGORIES.reduce((sum, cat) => sum + cat.tabs.length, 0);

  const handleLoadFamousSample = () => {
    userPickedChartStyleRef.current = false;
    setNativeName('Dr. A.P.J. Abdul Kalam');
    setNativePhotoUrl('');
    setGender('male');
    setBirthDateStr('1931-10-15');
    setBirthTimeStr('01:15:00');
    setSelectedLocation({
      id: 'sample-rameswaram',
      name: {
        or: 'ରାମେଶ୍ୱରମ୍',
        hi: 'रामेश्वरम्',
        en: 'Rameswaram',
      },
      state: {
        or: 'ତାମିଲନାଡ଼ୁ',
        hi: 'तमिलनाडु',
        en: 'Tamil Nadu',
      },
      latitude: 9.2876,
      longitude: 79.3129,
      timezone: 5.5,
    });
    setIsSampleActive(true);
    setDetailsGiven(true);
  };

  const handleResetToFreshForm = () => {
    setNativeName('');
    setNativePhotoUrl('');
    setBirthDateStr(getTodayIstDateStr());
    setBirthTimeStr('06:30:00');
    const savedLoc = getSavedUserLocation();
    if (savedLoc) {
      setSelectedLocation(cityToPlaceLocation(savedLoc));
    }
    setIsSampleActive(false);
    setDetailsGiven(false);
    setFreshDone({ date: false, time: false, place: false });
  };

  /** The phone sheet is open for a new user: details are collected, not yet used. */
  const freshSheet = mobileFormOpen && !detailsGiven;
  const openBirthSheet = () => {
    if (!detailsGiven) setFreshDone({ date: false, time: false, place: false });
    setMobileFormOpen(true);
  };
  const freshMissing = freshSheet
    ? { date: !freshDone.date, time: !freshDone.time, place: !freshDone.place }
    : undefined;
  const applyBirthSheet = () => {
    if (freshSheet) {
      if (!freshDone.date || !freshDone.time || !freshDone.place) return;
      setDetailsGiven(true);
    }
    setMobileFormOpen(false);
  };

  // Remember the details the user entered (not the sample), so the chart is there next time.
  useEffect(() => {
    if (!detailsGiven || isSampleActive) return;
    saveLastKundali({
      nativeName,
      dob: birthDateStr,
      tob: birthTimeStr,
      gender,
      locId: selectedLocation.id,
      locName: selectedLocation.name.en,
      lat: selectedLocation.latitude,
      lon: selectedLocation.longitude,
      tz: selectedLocation.timezone ?? 5.5,
      ...(selectedLocation.tzName ? { tzName: selectedLocation.tzName } : {}),
      ...(selectedLocation.birthClock ? { birthClock: selectedLocation.birthClock } : {}),
    });
  }, [detailsGiven, isSampleActive, nativeName, birthDateStr, birthTimeStr, gender, selectedLocation]);

  const jatakaFormProps = {
    nativeName,
    setNativeName: (n: string, opts?: { fromLangSync?: boolean }) => {
      if (!opts?.fromLangSync) {
        setIsSampleActive(false);
        if (!freshSheet) setDetailsGiven(true);
      }
      setNativeName(n);
    },
    nativePhotoUrl,
    setNativePhotoUrl: (u: string) => {
      setIsSampleActive(false);
      if (!freshSheet) setDetailsGiven(true);
      setNativePhotoUrl(u);
    },
    gender,
    setGender: (g: 'male' | 'female' | 'other') => {
      if (!freshSheet) setDetailsGiven(true);
      setGender(g);
    },
    birthDateStr,
    setBirthDateStr: (d: string) => {
      setIsSampleActive(false);
      if (freshSheet) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d)) setFreshDone((f) => ({ ...f, date: true }));
        else return;
      } else setDetailsGiven(true);
      setBirthDateStr(d);
    },
    birthTimeStr,
    setBirthTimeStr: (tVal: string) => {
      setIsSampleActive(false);
      if (freshSheet) setFreshDone((f) => ({ ...f, time: true }));
      else setDetailsGiven(true);
      setBirthTimeStr(tVal);
    },
    selectedLocation,
    onSelectLocation: (loc: PlaceLocation) => {
      setIsSampleActive(false);
      if (freshSheet) setFreshDone((f) => ({ ...f, place: true }));
      else setDetailsGiven(true);
      setSelectedLocation(loc);
    },
    chartStyle,
    setChartStyle: (s: 'north' | 'south' | 'east' | 'west' | '3d') => {
      userPickedChartStyleRef.current = true;
      setChartStyle(s);
    },
    divisionalChart: (selectedVarga === 'D9' ? 'D9' : 'D1') as 'D1' | 'D9',
    setDivisionalChart: (c: 'D1' | 'D9') => setSelectedVarga(c),
    ascSign: chartData.ascendantSign,
    ascDegree: chartData.ascendantDegree,
    moonSign: chartData.planets.Chandra.sign,
  };

  /** A phone tool tile: most open their part on its own screen; book, card and save act at once. */
  const openPhoneTool = (id: KundaliToolId | string) => {
    if (id === 'print') {
      handlePrint();
      return;
    }
    if (id === 'share') {
      setIsViralCardOpen(true);
      return;
    }
    if (id === 'save') {
      handleSaveToVault();
      return;
    }
    if (id === 'chart3d') {
      userPickedChartStyleRef.current = true;
      setChartStyle('3d');
      setPhoneTool('chart');
      return;
    }
    if (id === 'chart' && chartStyle === '3d') {
      setChartStyle(inferRegionalChartStyle(selectedLocation.state?.en || ''));
    }
    setGranthChapter(granthChapterFor(id));
    setPhoneTool(phoneScreenFor(id as KundaliToolId) as KundaliTab);
  };

  /** One of the six options of the phone home: opens on its first tool. */
  const openPhoneHub = (id: KundaliHubId) => {
    const hub = KUNDALI_HUBS.find(h => h.id === id);
    if (hub) openPhoneTool(hub.tools[0].id);
  };

  /** One live line per option of the phone home, from this Kundali. */
  const hubFacts = useMemo<Partial<Record<KundaliHubId, string>>>(() => {
    const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
    // "कर्क राशि" -> "कर्क": the line already says Lagna / Moon
    const bareRashi = (sign: string) => tRashi(sign).replace(/\s*(राशि|ରାଶି)$/u, '');
    const moon = chartData.planets.Chandra;
    const maha = chartData.currentDasha.mahadasha;
    const antar = chartData.currentDasha.antardasha;
    const sade = chartData.gochara.sadeSati.isActive;
    const gem = chartData.remedies.gemstones[0]?.gemstone?.[language];
    const rajayogas = chartData.yogas.filter(y => y.type === 'Rajayoga').length;
    return {
      janma: `${tNakshatra(moon.nakshatra)} • ${t('pada_label')} ${formatNumber(moon.pada)}`,
      chakra: `${L('ଲଗ୍ନ', 'लग्न', 'Lagna')} ${bareRashi(chartData.ascendantSign)} • ${L('ଚନ୍ଦ୍ର', 'चन्द्र', 'Moon')} ${bareRashi(moon.sign)}`,
      bal: `${L('ସବୁଠୁ ବଳୀ', 'सबसे बली', 'Strongest')}: ${tGraha(chartData.shadbala.strongestPlanet)}`,
      dasha: `${tGraha(maha)} / ${tGraha(antar)}${sade ? ` • ${L('ସାଢ଼େସାତୀ', 'साढ़ेसाती', 'Sade Sati')}` : ''}`,
      phal: `${formatNumber(chartData.yogas.length)} ${L('ଯୋଗ', 'योग', chartData.yogas.length === 1 ? 'yoga' : 'yogas')}${rajayogas ? ` • ${formatNumber(rajayogas)} ${L('ରାଜଯୋଗ', 'राजयोग', 'Rajayoga')}` : ''} • ${chartData.manglik.isManglik ? (chartData.manglik.fromLagna ? L('ମାଙ୍ଗଳିକ', 'मांगलिक', 'Manglik') : L('ମାଙ୍ଗଳିକ (ଚନ୍ଦ୍ରରୁ)', 'मांगलिक (चन्द्र से)', 'Manglik (from Moon)')) : L('ମାଙ୍ଗଳିକ ନୁହେଁ', 'मांगलिक नहीं', 'Not Manglik')}`,
      upay: gem ? `${L('ରତ୍ନ', 'रत्न', 'Gem')}: ${gem}` : undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartData, language]);

  /** One Kundali section (a desktop tab, or a phone tool screen). */
  const renderTab = (tab: KundaliTab): React.ReactNode => (
    <>
      {/* Tab 0: Horoscope Summary + Crisp 2D/3D Cosmic Observatory */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <KundaliOverviewDashboard
            chartData={chartData}
            onGo={(tb) => goTab(tb as KundaliTab)}
            onGo3D={() => {
              userPickedChartStyleRef.current = true;
              setChartStyle('3d');
              goTab('chart');
            }}
            onUnlockViaAd={(passKey, title) => setRewardModalState({ open: true, passKey, title })}
            activeHouses={activeHouses}
            selectedVarga={selectedVarga}
            chartStyle={chartStyle}
            onChangeChartStyle={(s) => {
              userPickedChartStyleRef.current = true;
              setChartStyle(s);
            }}
            onChangeVarga={(v) => setSelectedVarga(v)}
            onNavigate={onNavigate}
            part={isPhone ? 'rest' : 'all'}
          />
        </div>
      )}

      {/* Tab 1: Visual Chart with Shodashavarga 16 Divisional Charts Selector */}
      {tab === 'chart' && (
        <div className="space-y-5">
          {/* Unified Chart Architecture Strip right inside Chart Tab */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-dj-surface border border-dj-accent/30 rounded-2xl p-1.5">
            <div data-testid="chart-style-row" className="grid w-full grid-cols-5 lg:flex items-center gap-1 lg:overflow-x-auto mobile-touch-scroll no-scrollbar">
              {([
                { id: 'east', label: t('chart_east'), short: language === 'or' ? 'ପୂର୍ବ' : language === 'hi' ? 'पूर्व' : 'East', icon: <Grid className="w-3.5 h-3.5" /> },
                { id: 'north', label: t('chart_north'), short: language === 'or' ? 'ଉତ୍ତର' : language === 'hi' ? 'उत्तर' : 'North', icon: <Layers className="w-3.5 h-3.5" /> },
                { id: 'south', label: t('chart_south'), short: language === 'or' ? 'ଦକ୍ଷିଣ' : language === 'hi' ? 'दक्षिण' : 'South', icon: <Grid className="w-3.5 h-3.5 rotate-45" /> },
                { id: 'west', label: t('chart_west'), short: language === 'or' ? 'ପଶ୍ଚିମ' : language === 'hi' ? 'पश्चिमी' : 'West', icon: <Compass className="w-3.5 h-3.5" /> },
                { id: '3d', label: t('chart_3d'), short: '3D', icon: <Orbit className="w-3.5 h-3.5" /> },
              ] as const).map(cs => {
                const active = chartStyle === cs.id;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => {
                      userPickedChartStyleRef.current = true;
                      setChartStyle(cs.id);
                    }}
                    aria-label={cs.label}
                    className={`min-h-[2.75rem] lg:min-h-0 flex items-center justify-center gap-1.5 px-1 lg:px-3 py-1.5 rounded-xl text-[0.8125rem] lg:text-xs font-bold whitespace-nowrap min-w-0 lg:shrink-0 cursor-pointer transition-colors ${
                      active
                        ? cs.id === '3d'
                          ? 'bg-gradient-to-r from-dj-accent via-dj-accent to-dj-accent-2 text-dj-on-accent font-black shadow'
                          : 'bg-gradient-to-r from-dj-accent to-dj-accent-2 text-dj-on-accent font-black shadow'
                        : 'text-dj-muted hover:bg-dj-surface-2 hover:text-dj-accent'
                    }`}
                  >
                    <span className="hidden lg:inline">{cs.icon}</span>
                    <span className="lg:hidden truncate">{cs.short}</span>
                    <span className="hidden lg:inline">{cs.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ShodashavargaSelector
            selectedVarga={selectedVarga}
            onSelectVarga={setSelectedVarga}
          />

          {/* Conditional Layout: Full-Width Cinema Mode for 3D, Balanced 2-Column for 2D Charts */}
          {chartStyle === '3d' ? (
            <div className="space-y-6">
              {/* Full-Width 3D Cosmos Card */}
              <div className="bg-dj-surface border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between w-full mb-3">
                  <span className="text-xs font-bold text-dj-accent uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-dj-accent" />
                    <span>{chartData.vargas[selectedVarga]?.name[language]} ({selectedVarga})</span>
                  </span>
                  <span className="text-[0.6875rem] text-dj-accent font-bold bg-dj-accent/15 px-3 py-1 rounded-full border border-dj-accent/30">
                    {language === 'or' ? '୩D ଭାଚକ୍ର ଗୋଳକ' : language === 'hi' ? '३D खगोल भचक्र' : '3D Celestial Orbit'}
                  </span>
                </div>

                <KundaliCharts
                  chartStyle={chartStyle}
                  houses={activeHouses}
                  vargaCode={selectedVarga}
                  planetsRecord={chartData.planets}
                  ascendantDegree={chartData.ascendantDegree}
                />

                <div className="mt-3 text-center text-xs text-dj-muted italic">
                  {chartData.vargas[selectedVarga]?.purpose[language]}
                </div>
              </div>

              {/* Full-Width 6-Column Astrometric Ledger Strip */}
              <div className="bg-dj-surface border border-dj-accent/30 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-dj-line/80 pb-3">
                  <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
                    <Sparkles className="w-4 h-4 text-dj-accent" />
                    <span>
                      {language === 'or' ? 'ଜନ୍ମ କୁଣ୍ଡଳୀ ମୁଖ୍ୟ ଜ୍ୟୋତିଷ ତତ୍ତ୍ୱ' : language === 'hi' ? 'जन्म कुण्डली मुख्य ज्योतिषीय तत्त्व' : 'Horoscope Core Astrological Elements'}
                    </span>
                  </h3>
                  <span className="text-xs text-dj-accent font-medium bg-dj-accent/10 px-3 py-1 rounded-full border border-dj-accent/25">
                    {selectedLocation.name[language]} ({formatLatLonHemisphere(selectedLocation.latitude, selectedLocation.longitude, 2, formatNumber)}) • {language === 'or' ? 'ଗ୍ରହ ସ୍ଫୁଟ' : language === 'hi' ? 'ग्रह स्पष्ट' : 'Planet positions'}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 text-xs">
                  {/* Item 1: Lagna */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>🚩</span> {language === 'or' ? 'ଜନ୍ମ ଲଗ୍ନ' : language === 'hi' ? 'जन्म लग्न' : 'Ascendant'}
                    </span>
                    <span className="font-bold text-dj-accent text-sm mt-1">
                      {tRashi(chartData.ascendantSign)}
                    </span>
                    <span className="text-[0.6875rem] text-dj-muted font-mono mt-0.5">
                      {formatSignDMS(chartData.ascendantDegree, false, formatNumber)}
                    </span>
                  </div>

                  {/* Item 2: Janma Rashi */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>🌙</span> {language === 'or' ? 'ଚନ୍ଦ୍ର ରାଶି' : language === 'hi' ? 'चन्द्र राशि' : 'Moon Sign'}
                    </span>
                    <span className="font-bold text-dj-info text-sm mt-1">
                      {tRashi(chartData.planets.Chandra.sign)}
                    </span>
                    <span className="text-[0.6875rem] text-dj-muted mt-0.5">
                      {language === 'or' ? `${formatNumber(chartData.planets.Chandra.signIndex + 1)}ମ ରାଶି` : language === 'hi' ? `राशि ${formatNumber(chartData.planets.Chandra.signIndex + 1)}` : `Sign ${chartData.planets.Chandra.signIndex + 1}`}
                    </span>
                  </div>

                  {/* Item 3: Janma Nakshatra */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>⭐</span> {language === 'or' ? 'ଜନ୍ମ ନକ୍ଷତ୍ର' : language === 'hi' ? 'जन्म नक्षत्र' : 'Nakshatra'}
                    </span>
                    <span className="font-bold text-dj-good text-sm mt-1 truncate">
                      {tNakshatra(chartData.planets.Chandra.nakshatra)}
                    </span>
                    <span className="text-[0.6875rem] text-dj-muted mt-0.5">
                      {t('pada_label')} {formatNumber(chartData.planets.Chandra.pada)}
                    </span>
                  </div>

                  {/* Item 4: Current Dasha */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>⏳</span> {language === 'or' ? 'ସାମ୍ପ୍ରତିକ ଦଶା' : language === 'hi' ? 'वर्तमान दशा' : 'Current Dasha'}
                    </span>
                    <span className="font-bold text-dj-accent text-sm mt-1 truncate">
                      {tGraha(chartData.currentDasha.mahadasha)}
                    </span>
                    <span className="text-[0.6875rem] text-dj-muted truncate mt-0.5">
                      {tGraha(chartData.currentDasha.antardasha)}{chartData.currentDasha.pratyantardasha ? ` / ${tGraha(chartData.currentDasha.pratyantardasha)}` : ''}
                    </span>
                  </div>

                  {/* Item 5: Atmakaraka */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>👑</span> {language === 'or' ? 'ଆତ୍ମକାରକ' : language === 'hi' ? 'आत्मकारक' : 'Atmakaraka'}
                    </span>
                    <span className="font-bold text-dj-accent text-sm mt-1">
                      {tGraha(chartData.jaimini.charaKarakas[0].planet)}
                    </span>
                    <span className="text-[0.6875rem] text-dj-muted font-mono mt-0.5">
                      {formatNumber(chartData.jaimini.charaKarakas[0].degreeInSign)}°
                    </span>
                  </div>

                  {/* Item 6: Ayanamsha */}
                  <div className="p-3.5 bg-dj-surface/80 border border-dj-line/90 rounded-2xl flex flex-col justify-between shadow-inner">
                    <span className="text-dj-muted text-[0.6875rem] font-medium flex items-center gap-1">
                      <span>📐</span> {t('lahiri_ayanamsa')}
                    </span>
                    <span className="font-bold text-dj-text text-sm mt-1">
                      {formatNumber(chartData.ayanamsa.toFixed(3))}°
                    </span>
                    <span className="text-[0.6875rem] text-dj-accent mt-0.5">
                      {language === 'or' ? 'ଚିତ୍ରପକ୍ଷ' : language === 'hi' ? 'चित्रपक्ष' : 'Chitra-Paksha'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 2D Chart View */}
              <div className="bg-dj-surface border border-dj-accent/30 rounded-3xl p-6 shadow-2xl">
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="text-xs font-bold text-dj-accent uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-dj-accent" />
                    <span>{chartData.vargas[selectedVarga]?.name[language]} ({selectedVarga})</span>
                  </span>
                  <span className="text-[0.6875rem] text-dj-muted bg-dj-surface px-2.5 py-1 rounded-full border border-dj-line">
                    {chartStyle === 'east'
                      ? (language === 'or' ? 'ପୂର୍ବ ଭାରତୀୟ ଚକ୍ର' : language === 'hi' ? 'पूर्व भारतीय चक्र' : 'East-Indian Chart')
                      : chartStyle === 'north'
                      ? (language === 'or' ? 'ଉତ୍ତର ହୀରା ଚକ୍ର' : language === 'hi' ? 'उत्तर भारतीय चक्र' : 'North Diamond')
                      : chartStyle === 'south'
                      ? (language === 'or' ? 'ଦକ୍ଷିଣ ଚୌକା ଚକ୍ର' : language === 'hi' ? 'दक्षिण भारतीय चक्र' : 'South Box')
                      : (language === 'or' ? 'ପାଶ୍ଚାତ୍ୟ ୩୬୦° ଚକ୍ର' : language === 'hi' ? 'पाश्चात्य ३६०° चक्र' : 'Western 360° Wheel')}
                  </span>
                </div>

                <KundaliCharts
                  chartStyle={chartStyle}
                  houses={activeHouses}
                  vargaCode={selectedVarga}
                  planetsRecord={chartData.planets}
                  ascendantDegree={chartData.ascendantDegree}
                />

                <div className="mt-2 text-center text-xs text-dj-muted italic">
                  {chartData.vargas[selectedVarga]?.purpose[language]}
                </div>
              </div>

              {/* Core Astrological Elements in 2D Mode */}
              <div className="bg-dj-surface border border-dj-accent/30 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-dj-text mb-4 flex items-center gap-2 font-serif">
                    <Sparkles className="w-4 h-4 text-dj-accent" />
                    <span>
                      {language === 'or' ? 'ଜନ୍ମ କୁଣ୍ଡଳୀ ମୁଖ୍ୟ ଜ୍ୟୋତିଷ ତତ୍ତ୍ୱ' : language === 'hi' ? 'जन्म कुण्डली मुख्य ज्योतिषीय तत्त्व' : 'Horoscope Core Astrological Elements'}
                    </span>
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{t('ascendant')}</span>
                      <span className="font-bold text-dj-accent">{tRashi(chartData.ascendantSign)} ({formatSignDMS(chartData.ascendantDegree, false, formatNumber)})</span>
                    </div>

                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{language === 'or' ? 'ଜନ୍ମ ରାଶି (ଚନ୍ଦ୍ର ରାଶି)' : language === 'hi' ? 'जन्म राशि (चन्द्र राशि)' : 'Janma Rashi (Moon Sign)'}</span>
                      <span className="font-bold text-dj-info">{tRashi(chartData.planets.Chandra.sign)}</span>
                    </div>

                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{language === 'or' ? 'ଜନ୍ମ ନକ୍ଷତ୍ର ଓ ଚରଣ' : language === 'hi' ? 'जन्म नक्षत्र एवं चरण' : 'Janma Nakshatra'}</span>
                      <span className="font-bold text-dj-good">{tNakshatra(chartData.planets.Chandra.nakshatra)} ({t('pada_label')} {formatNumber(chartData.planets.Chandra.pada)})</span>
                    </div>

                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{language === 'or' ? 'ସାମ୍ପ୍ରତିକ ବିଂଶୋତ୍ତରୀ ଦଶା' : language === 'hi' ? 'वर्तमान विंशोत्तरी दशा' : 'Current Vimshottari Period'}</span>
                      <span className="font-bold text-dj-accent">
                        {tGraha(chartData.currentDasha.mahadasha)} / {tGraha(chartData.currentDasha.antardasha)}
                        {chartData.currentDasha.pratyantardasha && ` / ${tGraha(chartData.currentDasha.pratyantardasha)}`}
                      </span>
                    </div>

                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{language === 'or' ? 'ଆତ୍ମକାରକ ଗ୍ରହ (ଜୈମିନି)' : language === 'hi' ? 'आत्मकारक ग्रह (जैमिनी)' : 'Atmakaraka (Soul Planet)'}</span>
                      <span className="font-bold text-dj-accent">
                        {tGraha(chartData.jaimini.charaKarakas[0].planet)} ({formatNumber(chartData.jaimini.charaKarakas[0].degreeInSign)}°)
                      </span>
                    </div>

                    <div className="p-3 bg-dj-surface/70 border border-dj-line rounded-2xl flex items-center justify-between">
                      <span className="text-dj-muted">{t('lahiri_ayanamsa')}</span>
                      <span className="font-semibold text-dj-text">
                        {formatNumber(chartData.ayanamsa.toFixed(3))}° ({language === 'or' ? 'ଚିତ୍ରପକ୍ଷ' : language === 'hi' ? 'चित्रपक्ष' : 'Chitra-Paksha'})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-dj-line/80 text-[0.6875rem] text-dj-muted flex items-center justify-between">
                  <span>{selectedLocation.name[language]} ({formatLatLonHemisphere(selectedLocation.latitude, selectedLocation.longitude, 2, formatNumber)})</span>
                  <span className="text-dj-accent font-semibold">
                    {language === 'or' ? 'ଲାହିରୀ ଅୟନାଂଶ' : language === 'hi' ? 'लाहिरी अयनांश' : 'Lahiri ayanamsha'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Navagraha Sphutas Table with Rich Micro-Data */}
      {tab === 'planets' && (
        <NavagrahaTable
          planets={chartData.planets}
          kpSystem={chartData.kpSystem}
          jaimini={chartData.jaimini}
          vimsopakaBala={chartData.vimsopakaBala}
        />
      )}

      {/* Advance PRO Tab Gate (Shown ONLY for locked advance modules when Free & without active 24h Rewarded Pass) */}
      {!entitlementService.canAccessJatakaTab(tab) ? (
        <div className="rounded-3xl border border-dj-accent/40 bg-gradient-to-br from-dj-surface via-dj-surface to-dj-surface p-6 sm:p-10 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-dj-accent/15 border border-dj-accent/45 flex items-center justify-center text-dj-accent shadow-lg">
            <Crown className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <span className="inline-block text-[0.6875rem] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-dj-accent/20 border border-dj-accent/40 text-dj-accent">
              {language === 'or' ? 'ଆଡଭାନ୍ସ ବୈଦିକ ଜ୍ୟୋତିଷ ବିଭାଗ' : language === 'hi' ? 'एडवांस वैदिक ज्योतिष विभाग' : 'Advance Jyotish Module'}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-dj-accent">
              {TAB_CATEGORIES.flatMap(c => c.tabs).find(tb => tb.id === tab)?.label[language]}
            </h3>
            <p className="text-xs text-dj-muted leading-relaxed">
              {language === 'or'
                ? 'ଏକ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖି ୨୪ ଘଣ୍ଟା ପାଇଁ ମାଗଣାରେ ଦେଖନ୍ତୁ, କିମ୍ବା ଦିବ୍ୟଜ୍ୟୋତି PRO ନେଇ ସମସ୍ତ ୨୭ ବିଭାଗ, ସମ୍ପୂର୍ଣ୍ଣ A4 ଗ୍ରନ୍ଥ PDF ଏବଂ ୧୫ ପରିବାର ଭଲ୍ଟ ଅନଲକ୍ କରନ୍ତୁ।'
                : language === 'hi'
                ? 'एक छोटा विज्ञापन देखकर २४ घंटे के लिए मुफ्त पूर्वावलोकन करें, या दिव्यज्योति PRO लेकर सभी २७ विभाग, संपूर्ण A4 ग्रंथ PDF और १५ परिवार वॉल्ट अनलॉक करें।'
                : 'Watch one short opt-in ad to unlock a free 24-hour preview, or upgrade to DivyaJyoti PRO for all 27 modules, unlimited A4 Grantha PDFs, and 15 Family Profiles.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                setRewardModalState({
                  open: true,
                  passKey: `jataka_tab:${tab}`,
                  title:
                    TAB_CATEGORIES.flatMap(c => c.tabs).find(tb => tb.id === tab)?.label[language] ||
                    tab,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-dj-good to-dj-good text-dj-on-accent font-black text-xs shadow-lg cursor-pointer hover:brightness-105"
            >
              <Play className="w-3.5 h-3.5 fill-dj-on-accent" />
              <span>{language === 'or' ? 'ଛୋଟ ବିଜ୍ଞାପନ ଦେଖି ୨୪ ଘଣ୍ଟା ଅନଲକ୍' : language === 'hi' ? 'विज्ञापन देखकर २४ घंटे मुफ्त अनलॉक' : 'Watch Short Ad (24h Free)'}</span>
            </button>
            <button
              type="button"
              onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-black text-xs shadow-lg cursor-pointer hover:brightness-105"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>
                {(() => {
                  const proPlan = getPlanBySku('pro_annual');
                  const pStr = proPlan ? formatPlanPrice(proPlan, commerce.currency) : '';
                  return language === 'or'
                    ? `PRO ଅନଲକ୍ (${pStr}/ବର୍ଷ)`
                    : language === 'hi'
                    ? `PRO अनलॉक (${pStr}/वर्ष)`
                    : `Go PRO (${pStr}/yr)`;
                })()}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
      {/* Tab 3: Special Lagnas & Upagrahas (Śrī, Indu, Hora, Ghāti, Mandi, Gulika) */}
      {tab === 'specialLagnas' && (
        <SpecialLagnasView specialLagnas={chartData.specialLagnas} />
      )}

      {/* Tab: Janma Panchanga 5 Pillars */}
      {tab === 'panchanga' && (
        <JanmaPanchangaView janmaPanchanga={chartData.janmaPanchanga} />
      )}

      {/* Tab: Vimsopaka Bala & Ishta/Kashta Phala */}
      {tab === 'vimsopaka' && (
        <VimsopakaBalaView vimsopakaBala={chartData.vimsopakaBala} />
      )}

      {/* Tab: Bhrigu Nandi Nadi Conjunctions */}
      {tab === 'nadi' && (
        <BhriguNandiNadiView nadiAstrology={chartData.nadiAstrology} />
      )}

      {/* Tab: Sacred Nakshatra Lore & Trees */}
      {tab === 'sacredNakshatra' && (
        <NakshatraSacredView nakshatraSacred={chartData.nakshatraSacred} />
      )}

      {/* Tab: Comprehensive Life Domains Predictions */}
      {tab === 'lifeDomains' && (
        <LifeDomainPredictionsView lifeDomains={chartData.lifeDomains} />
      )}

      {/* Tab: Avakhada Chakra & Ghataka Warnings */}
      {tab === 'avakhada' && (
        <AvakhadaChakraView avakhada={chartData.avakhada} ghataka={chartData.ghataka} />
      )}

      {/* Tab: 12 Bhavas Detailed Predictive Analysis */}
      {tab === 'bhavas' && (
        <BhavaDetailedAnalysisView bhavaAnalysis={chartData.bhavaAnalysis} />
      )}

      {/* Tab: Planetary Avasthas (3-Fold) */}
      {tab === 'avasthas' && (
        <PlanetaryAvasthasView planetaryAvasthas={chartData.planetaryAvasthas} />
      )}

      {/* Tab: KP System 249 Sub-Lords */}
      {tab === 'kp' && (
        <KpSystemView kpSystem={chartData.kpSystem} />
      )}

      {/* Tab: Daily Personal Astro-Guide & 10-Ringtone Daily Destiny Alarm */}
      {tab === 'dailyGuide' && (
        <div className="space-y-5">
          <DailyDestinyWidget
            chartData={chartData}
            nativeName={nativeName}
            birthDateStr={birthDateStr}
            birthTimeStr={birthTimeStr}
            gender={gender}
            selectedLocation={selectedLocation}
            savedProfile={savedPrimaryProfile}
            onSaveAsPrimary={handleSavePrimaryProfile}
            onClearPrimary={handleClearPrimaryProfile}
          />
          <PersonalDailyAuspiciousView
            dailyGuide={chartData.dailyGuide}
            chartData={chartData}
            showDailyBriefing={false}
          />
        </div>
      )}

      {/* Tab: 365-Day Yearly Forecast (every single day) */}
      {tab === 'yearly' && (
        <YearlyForecastView
          chartData={chartData}
          onExportYearPdf={(yr) => {
            setPrintMode('year');
            setPrintYear(yr);
            setIsPrintPreviewOpen(true);
          }}
        />
      )}

      {/* Tab: Advance Charts & Graphs */}
      {tab === 'charts' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-dj-accent/40 bg-gradient-to-r from-dj-accent/10 to-transparent p-4">
            <h3 className="text-base font-black text-dj-text flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-dj-accent" />
              {language === 'or' ? 'ଆଧୁନିକ ଚାର୍ଟ ଓ ଗ୍ରାଫ' : language === 'hi' ? 'एडवान्स चार्ट एवं ग्राफ' : 'Advance Charts & Graphs'}
            </h3>
            <p className="text-xs text-dj-muted mt-1">
              {language === 'or'
                ? 'ଷଡ଼ବଳ, ଅଷ୍ଟକବର୍ଗ, ବିଂଶୋପକ, ୩୬୫-ଦିନ ଟ୍ରେଣ୍ଡ, ଜୀବନ କ୍ଷେତ୍ର ରଡାର — ସବୁ ଏଠାରେ ଗ୍ରାଫ୍ ରୂପେ।'
                : language === 'hi'
                ? 'षड्बल, अष्टकवर्ग, विंशोपक, ३६५-दिन ट्रेंड, जीवन क्षेत्र रडार — सब यहाँ ग्राफ रूप में।'
                : 'Shadbala, Ashtakavarga, Vimsopaka, 365-day trend, Life-domain radar — all as visual graphs.'}
            </p>
          </div>
          <KundaliChartsView chartData={chartData} />
        </div>
      )}

      {/* Tab: 1-Click Full Kundali Print */}
      {tab === 'print' && (
        <div className="space-y-4 w-full max-w-full overflow-x-hidden">
          <div className="rounded-3xl border border-dj-accent/40 bg-dj-surface-2/60 p-4 sm:p-6 print:hidden">
            <h3 className="text-base font-black text-dj-text flex items-center gap-2">
              🖨 {language === 'or' ? 'କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ — ୩ଟି ସଂସ୍କରଣ' : language === 'hi' ? 'कुण्डली प्रिंट — ३ संस्करण' : 'Kundali Print — 3 Editions'}
            </h3>
            <p className="text-xs text-dj-muted mt-1 mb-3">
              {language === 'or'
                ? 'ସଂକ୍ଷିପ୍ତ (୫ ପୃଷ୍ଠା) • ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ (୧୨୦-ବର୍ଷ ଓ ୧୮ ଅଧ୍ୟାୟ) • ବର୍ଷ (ଚୟନିତ ବର୍ଷର ପ୍ରତିଟି ଦିନ) — ସିଧାସଳଖ PDF ସେୟାର: WhatsApp, Telegram, Gmail'
                : language === 'hi'
                ? 'संक्षिप्त (५ पृष्ठ) • संपूर्ण जीवन (१२०-वर्ष व १८ अध्याय) • वर्ष (चयनित वर्ष का हर दिन) — सीधा PDF शेयर: WhatsApp, Telegram, Gmail'
                : 'Short (5P essentials) • Full Life (120-Yr & 18 chapters) • Year (every day of chosen year) — direct A4 PDF sharing via WhatsApp, Telegram & Gmail'}
            </p>
            <PrintControls
              chartData={chartData}
              mode={printMode}
              year={printYear}
              orientation={printOrientation}
              pdfTheme={pdfTheme}
              onModeChange={setPrintMode}
              onYearChange={setPrintYear}
              onOrientationChange={setPrintOrientation}
              onPdfThemeChange={handlePdfThemeChange}
              onOpenViralCard={() => setIsViralCardOpen(true)}
              onPrint={handlePrint}
              shareProfile={shareProfileMeta}
              ensureOffscreenSheet={ensureOffscreenSheet}
              releaseOffscreenSheet={releaseOffscreenSheet}
            />
          </div>
          <button
            type="button"
            data-testid="kundali-open-book"
            onClick={handlePrint}
            className="flex w-full items-center gap-4 rounded-3xl border border-dj-accent/40 bg-dj-surface-2/60 p-4 text-left cursor-pointer active:scale-[0.99] print:hidden"
          >
            <BookCover title={localizedNativeName} label={language === 'or' ? 'କୁଣ୍ଡଳୀ' : language === 'hi' ? 'कुण्डली' : 'Kundali'} />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold text-dj-text">
                {language === 'or' ? 'ବହି ଭଳି ପଢ଼ନ୍ତୁ' : language === 'hi' ? 'किताब की तरह पढ़ें' : 'Read it like a book'}
              </span>
              <span className="mt-1 block text-sm text-dj-muted">
                {language === 'or'
                  ? 'ପୃଷ୍ଠା ଓଲଟାନ୍ତୁ, ସୂଚୀପତ୍ରରୁ ଅଧ୍ୟାୟ ଖୋଲନ୍ତୁ; ପଢ଼ିବା ମାଗଣା'
                  : language === 'hi'
                  ? 'पन्ने पलटें, विषय-सूची से अध्याय खोलें; पढ़ना मुफ़्त है'
                  : 'Turn the pages or open a chapter from the contents; reading is free'}
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Tab: Shadbala 6-Fold Strength */}
      {tab === 'shadbala' && <ShadbalaView shadbala={chartData.shadbala} />}
      {tab === 'vargottama' && <VargottamaPowerMatrixView chartData={chartData} />}

      {/* Tab: Ashtakavarga 8x12 Matrix */}
      {tab === 'ashtakavarga' && (
        <AshtakavargaMatrixView
          ashtakavarga={chartData.ashtakavarga}
          ascendantSignIndex={chartData.ascendantSignIndex}
        />
      )}

      {/* Tab: 3-Tier Vimshottari Dashas Timeline */}
      {tab === 'dashas' && (
        <PratyantardashaTimeline
          dashas={chartData.dashas}
          currentDasha={chartData.currentDasha}
        />
      )}

      {/* Tab: Yogas & Critical Doshas (Kala Sarpa, Manglik, Sade Sati) */}
      {tab === 'yogas' && (
        <YogasAndPredictions
          viewType="yogas"
          yogas={chartData.yogas}
          predictions={chartData.predictions}
          kalaSarpa={chartData.kalaSarpa}
          manglik={chartData.manglik}
          sadeSati={chartData.gochara.sadeSati}
          onNavigate={onNavigate}
        />
      )}

      {/* Tab: Jaimini Chara Karakas */}
      {tab === 'jaimini' && <JaiminiAstrologyView jaimini={chartData.jaimini} />}

      {/* Tab: Bhava Chalit Sripati Cusps */}
      {tab === 'chalit' && <BhavaChalitView bhavaChalit={chartData.bhavaChalit} />}

      {/* Tab: Live Gochara Transits */}
      {tab === 'gochara' && <GocharaTransitView gochara={chartData.gochara} />}

      {/* Tab: Vedic Remedies & Srimandir Seva */}
      {tab === 'remedies' && <VedicRemediesView remedies={chartData.remedies} onNavigate={onNavigate} />}

      {/* Tab: Planet friendship (Panchadha Maitri) */}
      {tab === 'maitri' && <GrahaMaitriView chartData={chartData} />}

      {/* Tab: Book of readings (every written reading as a framed book) */}
      {tab === 'granth' && (
        <PhalGranthBook key={granthChapter || 'start'} startChapter={granthChapter} chartData={chartData} birthLine={`${pillBirthDateLabel} • ${pillBirthTimeLabel} • ${activeBirthPlaceLabel}`} />
      )}

      {/* Tab: Classical Life Predictions */}
      {tab === 'predictions' && (
        <YogasAndPredictions
          viewType="predictions"
          yogas={chartData.yogas}
          predictions={chartData.predictions}
        />
      )}
        </>
      )}

    </>
  );

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-5 max-w-5xl mx-auto pb-0 lg:pb-12 print:p-0 print:max-w-none">
      {/* Phone (<1024px): who it is for, the chart, and every part of the Kundali as small tools */}
      <JatakaPhoneHome
        language={language}
        hasDetails={detailsGiven}
        nativeName={localizedNativeName && nativeName.trim() ? localizedNativeName : nativeName}
        nativePhotoUrl={nativePhotoUrl}
        birthLine={`${pillBirthDateLabel} • ${pillBirthTimeLabel} • ${activeBirthPlaceLabel}`}
        rashiSign={chartData.planets.Chandra.sign || chartData.ascendantSign}
        rashiLabel={tRashi(chartData.planets.Chandra.sign || chartData.ascendantSign)}
        isSampleActive={isSampleActive}
        onEdit={openBirthSheet}
        onLoadSample={handleLoadFamousSample}
        onResetToMine={() => {
          handleResetToFreshForm();
          openBirthSheet();
        }}
        onOpenTool={openPhoneTool}
        onOpenHub={openPhoneHub}
        hubFacts={detailsGiven ? hubFacts : undefined}
        onOpenMilan={onNavigate ? () => onNavigate('milan') : undefined}
        onSave={handleSaveToVault}
        toast={vaultToast}
        look={kundaliLook}
        onChangeLook={(lk) => {
          setKundaliLook(lk);
          saveKundaliLook(lk);
        }}
        chartData={detailsGiven ? chartData : undefined}
        birthStateEn={selectedLocation.tzName ? undefined : selectedLocation.state?.en}
        patrikaFacts={
          detailsGiven
            ? [
                { label: L3('ଲଗ୍ନ', 'लग्न', 'Lagna'), value: tRashi(chartData.ascendantSign) },
                { label: L3('ରାଶି', 'राशि', 'Moon sign'), value: tRashi(chartData.planets.Chandra.sign) },
                { label: L3('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: `${tNakshatra(chartData.planets.Chandra.nakshatra)} ${formatNumber(chartData.planets.Chandra.pada)}` },
                { label: L3('ଦଶା', 'दशा', 'Dasha'), value: `${tGraha(chartData.currentDasha.mahadasha)} / ${tGraha(chartData.currentDasha.antardasha)}` },
              ]
            : undefined
        }
        chartSlot={
          detailsGiven ? (
            <KundaliOverviewDashboard
              part="hero"
              chartData={chartData}
              onGo={(tb) => openPhoneTool(tb as KundaliToolId)}
              onGo3D={() => openPhoneTool('chart3d')}
              activeHouses={activeHouses}
              selectedVarga={selectedVarga}
              chartStyle={chartStyle}
              onChangeChartStyle={(st) => {
                userPickedChartStyleRef.current = true;
                setChartStyle(st);
              }}
              onChangeVarga={(v) => setSelectedVarga(v)}
              onNavigate={onNavigate}
            />
          ) : null
        }
        milanSlot={
          onNavigate ? (
            <KundaliOverviewDashboard part="milan" chartData={chartData} onGo={() => {}} onNavigate={onNavigate} />
          ) : null
        }
      />

      {/* Phone: an option on its own screen: its tools in a row at the top, one tool open below */}
      {phoneTool && (() => {
        const hub = findKundaliHub(phoneTool);
        const current = phoneTool;
        const idx = KUNDALI_SCREEN_TOOLS.findIndex(tl => tl.id === current);
        const prev = idx > 0 ? KUNDALI_SCREEN_TOOLS[idx - 1] : null;
        const next = idx >= 0 && idx < KUNDALI_SCREEN_TOOLS.length - 1 ? KUNDALI_SCREEN_TOOLS[idx + 1] : null;
        const meta = findKundaliTool(current);
        const toolName = meta
          ? meta.label[language]
          : TAB_CATEGORIES.flatMap(c => c.tabs).find(tb => tb.id === phoneTool)?.label[language] || '';
        const navBtn = 'inline-flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2 px-2.5 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]';
        const art = kundaliLook === 'patrika' ? undefined : kundaliLook;
        const who = nativeName.trim() ? `${localizedNativeName || nativeName} • ` : '';
        return (
          <DetailScreen
            language={language}
            testId="kundali-tool-screen"
            skin={art === 'aakash' ? 'dj-night-screen' : art === 'ratna' ? 'dj-ratna dj-ratna-velvet dj-ratna-screen' : undefined}
            title={hub ? hub.title[language] : toolName}
            subtitle={`${who}${pillBirthDateLabel} • ${activeBirthPlaceLabel}`}
            onClose={() => setPhoneTool(null)}
            footer={
              <div className="flex items-center gap-2">
                {prev ? (
                  <button type="button" data-testid="kundali-tool-prev" onClick={() => openPhoneTool(prev.id)} className={navBtn}>
                    <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{prev.label[language]}</span>
                  </button>
                ) : <span className="flex-1" />}
                {next ? (
                  <button type="button" data-testid="kundali-tool-next" onClick={() => openPhoneTool(next.id)} className={`${navBtn} justify-end`}>
                    <span className="truncate">{next.label[language]}</span>
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : <span className="flex-1" />}
              </div>
            }
          >
            {hub && hub.tools.length > 1 && (
              <div
                data-testid="kundali-hub-chips"
                className={`dj-tone-${hub.tone} dj-hub-row sticky -top-3 z-20 -mx-3 -mt-3 border-b border-dj-line bg-dj-bg px-3 py-2`}
              >
                <div
                  className="no-scrollbar flex gap-1.5 overflow-x-auto"
                  ref={(row) => {
                    const on = row?.querySelector<HTMLElement>('[aria-current="true"]');
                    if (row && on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth)) {
                      row.scrollTo?.({ left: on.offsetLeft - 12 });
                    }
                  }}
                >
                  {hub.tools.map(tl => {
                    const Icon = tl.icon;
                    const on = tl.id === current;
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        data-testid={`kundali-hub-chip-${tl.id}`}
                        aria-current={on}
                        onClick={() => openPhoneTool(tl.id)}
                        className="dj-hub-chip inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]"
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {tl.label[language]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {art && <ToolArt key={`art-${phoneTool}`} tool={phoneTool as KundaliToolId} chart={chartData} look={art} />}
            <div key={phoneTool} data-kundali-tone={kundaliToolTone(phoneTool)} className={art === 'aakash' ? 'dj-night-sheet space-y-3' : 'space-y-3'}>
              {renderTab(phoneTool)}
            </div>
          </DetailScreen>
        );
      })()}

      {/* Desktop All-India Onboarding & 1-Click Sample Strip (kept in DOM; mobile uses compact pill above) */}
      {!savedPrimaryProfile && (nativeName.trim() === '' || isSampleActive) && (
        <div
          data-testid="jataka-onboarding-banner"
          className="print:hidden hidden lg:flex rounded-2xl border border-dj-accent/35 bg-gradient-to-r from-dj-accent/10 via-dj-surface-2/90 to-dj-good/10 px-4 py-2.5 flex-wrap items-center justify-between gap-2.5 shadow-lg"
        >
          <div className="flex items-center gap-2 text-xs text-dj-text">
            <Sparkles className="w-4 h-4 text-dj-accent shrink-0" />
            <span>
              {isSampleActive
                ? language === 'or'
                  ? 'ଉଦାହରଣ କୁଣ୍ଡଳୀ: ଡ. ଏ.ପି.ଜେ. ଅବଦୁଲ କଲାମ (ରାମେଶ୍ୱରମ୍) • ନିଜ କୁଣ୍ଡଳୀ ପାଇଁ ତଳେ ନାମ ଓ ଜନ୍ମ ତାରିଖ ବଦଳାନ୍ତୁ'
                  : language === 'hi'
                  ? 'उदाहरण कुण्डली: डॉ. ए.पी.जे. अब्दुल कलाम (रामेश्वरम्) • अपनी कुण्डली हेतु नीचे नाम व जन्म विवरण भरें'
                  : 'Sample Chart: Dr. A.P.J. Abdul Kalam (Rameswaram) • Edit details below for your own horoscope'
                : language === 'or'
                ? 'ନିଜର ନାମ, ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ଭାରତର ଯେକୌଣସି ଗ୍ରାମ/ସହର ବାଛନ୍ତୁ (୧୯୦୦–୨୧୫୦ ଶୁଦ୍ଧ ଲାହିରି ଗଣନା)'
                : language === 'hi'
                ? 'अपना नाम, जन्म तिथि, समय व भारत का कोई भी गाँव/शहर चुनें (१९००–२१५० शुद्ध लाहिड़ी गणना)'
                : 'Enter your Name, Birth Date, Time & any Indian City/Village below (1900–2150 True Lahiri Ephemeris)'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isSampleActive ? (
              <button
                type="button"
                data-testid="jataka-try-sample-btn"
                onClick={handleLoadFamousSample}
                className="text-[0.6875rem] font-extrabold px-3 py-1 rounded-xl bg-dj-accent/20 hover:bg-dj-accent/30 border border-dj-accent/45 text-dj-accent transition-all cursor-pointer"
              >
                {language === 'or'
                  ? '✦ ଉଦାହରଣ ଦେଖନ୍ତୁ (ଡ. କଲାମ)'
                  : language === 'hi'
                  ? '✦ उदाहरण देखें (डॉ. कलाम)'
                  : '✦ Try Sample (Dr. Kalam)'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="jataka-reset-form-btn"
                onClick={handleResetToFreshForm}
                className="inline-flex items-center gap-1 text-[0.6875rem] font-extrabold px-3 py-1 rounded-xl bg-dj-text/10 hover:bg-dj-text/15 border border-dj-text/20 text-dj-text transition-all cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>
                  {language === 'or' ? 'ନୂଆ / ମୋ କୁଣ୍ଡଳୀ' : language === 'hi' ? 'नई / मेरी कुण्डली' : 'Clear / My Kundali'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. Interactive Birth Profile Form (Desktop inline; Phone opens inside thumb-friendly Bottom Sheet) */}
      <div className="print:hidden hidden lg:block">
        <JatakaInputForm
          {...jatakaFormProps}
          mobileOpen={mobileFormOpen}
          onMobileOpenChange={setMobileFormOpen}
        />
      </div>

      <JatakaMobileEditSheet
        open={mobileFormOpen}
        onClose={() => setMobileFormOpen(false)}
        language={language}
        isSampleActive={isSampleActive}
        onLoadSample={handleLoadFamousSample}
        onResetForm={handleResetToFreshForm}
        missing={freshMissing}
        onApply={applyBirthSheet}
      >
        <JatakaInputForm {...jatakaFormProps} sheetMode missing={freshMissing} />
      </JatakaMobileEditSheet>

      {/* Desktop Quick Save, Viral WhatsApp Card, Print Preview & Share Bar */}
      <div className="print:hidden hidden lg:flex flex-wrap items-center justify-end gap-2">
        {vaultToast && (
          <span className="text-[0.6875rem] font-bold text-dj-good bg-dj-good/15 border border-dj-good/35 px-3 py-1.5 rounded-xl">
            {vaultToast}
          </span>
        )}
        <button
          type="button"
          data-testid="open-viral-kundali-card-btn"
          onClick={() => setIsViralCardOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-dj-good to-dj-good text-dj-on-accent text-xs font-black shadow-md transition-all cursor-pointer active:scale-95"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>
            {language === 'or'
              ? 'WhatsApp କୁଣ୍ଡଳୀ କାର୍ଡ'
              : language === 'hi'
              ? 'WhatsApp शुभ कुण्डली कार्ड'
              : 'WhatsApp Destiny Card'}
          </span>
        </button>
        <button
          type="button"
          onClick={handleSaveToVault}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dj-good/15 hover:bg-dj-good/25 border border-dj-good/40 text-dj-good text-xs font-bold transition-all cursor-pointer active:scale-95"
        >
          <BookmarkPlus className="w-3.5 h-3.5 text-dj-good" />
          <span>{language === 'or' ? 'ଭଲ୍ଟରେ ସେଭ୍' : language === 'hi' ? 'वॉल्ट में सहेजें' : 'Save to Vault'}</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent text-xs font-black shadow-md transition-all cursor-pointer active:scale-95"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{language === 'or' ? 'A4 ପ୍ରିଣ୍ଟ / PDF' : language === 'hi' ? 'A4 प्रिंट / PDF' : 'A4 Grantha PDF'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('print')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dj-text/5 hover:bg-dj-text/10 border border-dj-text/15 text-dj-text text-xs font-bold transition-all cursor-pointer active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5 text-dj-accent" />
          <span>{language === 'or' ? 'PDF ସେୟାର' : language === 'hi' ? 'PDF शेयर' : 'Share PDF'}</span>
        </button>
      </div>

      {/* 2. Desktop Tab Navigation Bar with Smooth Scroll Arrows and Quick Jump Drawer (>=1024px) */}
      <div className="hidden lg:block relative bg-dj-surface border border-dj-accent/30 rounded-2xl p-1.5 shadow-xl print:hidden">
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Scroll Left Button */}
          <button
            onClick={() => scrollTabs('left')}
            className="p-2 rounded-xl bg-dj-surface-2 border border-dj-line/80 text-dj-accent hover:bg-dj-surface hover:border-dj-accent active:scale-95 transition-all shrink-0 cursor-pointer shadow-md"
            title={language === 'or' ? 'ବାମକୁ ସ୍କ୍ରୋଲ୍' : language === 'hi' ? 'बाएँ स्क्रॉल करें' : 'Scroll Left'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Horizontally Scrollable Tabs Container */}
          <div
            ref={tabScrollRef}
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scroll-smooth mobile-touch-scroll no-scrollbar py-1 flex-1 relative"
          >
            {TAB_CATEGORIES.flatMap(cat => cat.tabs).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const isLocked = !entitlementService.canAccessJatakaTab(tab.id);

              return (
                <button
                  key={tab.id}
                  ref={isActive ? activeTabRef : null}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 touch-manipulation min-h-[36px] active:scale-95 ${
                    isActive
                      ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-lg shadow-cosmic-gold/25 font-black ring-1 ring-dj-accent'
                      : 'bg-dj-surface-2/70 text-dj-muted border border-dj-line hover:text-dj-text hover:border-dj-line'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label[language]}</span>
                  {isLocked && (
                    <Lock className={`w-3 h-3 shrink-0 ${isActive ? 'text-dj-on-accent' : 'text-dj-accent/80'}`} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Scroll Right Button */}
          <button
            onClick={() => scrollTabs('right')}
            className="p-2 rounded-xl bg-dj-surface-2 border border-dj-line/80 text-dj-accent hover:bg-dj-surface hover:border-dj-accent active:scale-95 transition-all shrink-0 cursor-pointer shadow-md"
            title={language === 'or' ? 'ଡ଼ାହାଣକୁ ସ୍କ୍ରୋଲ୍' : language === 'hi' ? 'दाएँ स्क्रॉल करें' : 'Scroll Right'}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Quick Jump Modal / Popover Button */}
          <button
            onClick={() => setIsQuickJumpOpen(!isQuickJumpOpen)}
            className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition-all shrink-0 cursor-pointer ${
              isQuickJumpOpen
                ? 'bg-dj-accent text-dj-on-accent border-dj-accent shadow-md'
                : 'bg-dj-surface-2 text-dj-accent border-dj-line hover:border-dj-accent'
            }`}
            title={
              language === 'or'
                ? `ସମସ୍ତ ${formatNumber(TOTAL_SECTIONS)}ଟି ଜ୍ୟୋତିଷ ବିଭାଗ`
                : language === 'hi'
                ? `सभी ${formatNumber(TOTAL_SECTIONS)} एडवांस ज्योतिष अनुभाग`
                : `Quick Jump to any of ${TOTAL_SECTIONS} Advance Sections`
            }
          >
            <Grid className="w-4 h-4" />
            <span className="hidden sm:inline">
              {language === 'or'
                ? `${formatNumber(TOTAL_SECTIONS)} ଆଡଭାନ୍ସ`
                : language === 'hi'
                ? `${formatNumber(TOTAL_SECTIONS)} एडवांस`
                : `${TOTAL_SECTIONS} Advance`}
            </span>
          </button>

          {/* Print / PDF Button */}
          <button
            onClick={handlePrint}
            className="p-2 rounded-xl bg-dj-surface-2 text-dj-muted border border-dj-line hover:text-dj-accent hover:border-dj-accent transition-all shrink-0 cursor-pointer shadow-md"
            title={language === 'or' ? 'ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ / PDF' : language === 'hi' ? 'संपूर्ण कुण्डली प्रिंट / PDF' : 'Print Complete Kundali Report'}
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Quick Jump Categorized Modal Dialog rendered at document.body via Portal */}
      {isQuickJumpOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={language === 'or' ? 'ସମସ୍ତ ଜ୍ୟୋତିଷ ବିଭାଗ' : language === 'hi' ? 'सभी ज्योतिष अनुभाग' : 'All Advance Astro Sections'}
          className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-dj-surface/85 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsQuickJumpOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-gradient-to-b from-dj-surface-2 via-dj-surface to-dj-surface-2 border-t-2 sm:border-2 border-dj-accent/70 rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[86dvh] flex flex-col justify-between overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-dj-accent/30 pb-4 mb-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-dj-accent/20 border border-dj-accent/50 flex items-center justify-center text-dj-accent shadow-lg shadow-cosmic-gold/10">
                  <Grid className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-bold text-dj-text font-serif flex flex-wrap items-center gap-2">
                    <span>
                      {language === 'or'
                        ? `ସମସ୍ତ ${formatNumber(TOTAL_SECTIONS)}ଟି ଆଡଭାନ୍ସ ଜ୍ୟୋତିଷ ବିଭାଗ`
                        : language === 'hi'
                        ? `सभी ${formatNumber(TOTAL_SECTIONS)} एडवांस ज्योतिष अनुभाग`
                        : `All ${TOTAL_SECTIONS} Advance Astro Sections`}
                    </span>
                    <span className="text-[0.6875rem] px-2.5 py-0.5 rounded-full bg-dj-accent text-dj-on-accent font-sans font-black uppercase tracking-wider">
                      {language === 'or'
                        ? `${formatNumber(TOTAL_SECTIONS)} ବିଭାଗ`
                        : language === 'hi'
                        ? `${formatNumber(TOTAL_SECTIONS)} अनुभाग`
                        : `${TOTAL_SECTIONS} Sections`}
                    </span>
                  </h4>
                  <p className="text-xs text-dj-muted">
                    {language === 'or'
                      ? 'ଯେକୌଣସି ବିଭାଗ ଉପରେ କ୍ଲିକ୍ କରି ତୁରନ୍ତ ସେହି ବିଶ୍ଳେଷଣ ଦେଖନ୍ତୁ'
                      : language === 'hi'
                      ? 'किसी भी अनुभाग पर क्लिक करके तुरंत विश्लेषण देखें'
                      : 'Click any section below to navigate directly'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickJumpOpen(false)}
                className="p-2 rounded-xl text-dj-muted hover:text-dj-text hover:bg-dj-text/10 transition-colors cursor-pointer border border-dj-line/60"
                title={language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Categories Body */}
            <div className="space-y-4 overflow-y-auto pr-1.5 custom-scrollbar flex-1">
              {TAB_CATEGORIES.map((cat, catIdx) => (
                <div key={catIdx} className="bg-dj-surface/80 border border-dj-line/90 rounded-2xl p-3.5 space-y-2.5 shadow-inner">
                  <div className="text-[0.6875rem] font-bold text-dj-accent uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-dj-accent animate-pulse" />
                    <span>{cat.categoryName[language]}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {cat.tabs.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      const isLocked = !entitlementService.canAccessJatakaTab(tab.id);
                      return (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setIsQuickJumpOpen(false);
                          }}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-bold shadow-lg shadow-cosmic-gold/25 scale-[1.02]'
                              : 'bg-dj-surface-2/90 text-dj-text hover:bg-dj-surface hover:text-dj-text border border-dj-line/90 hover:border-dj-accent/40'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-dj-on-accent' : 'text-dj-accent'}`} />
                            <span className="truncate">{tab.label[language]}</span>
                          </span>
                          {isLocked && (
                            <Lock className={`w-3 h-3 shrink-0 ${isActive ? 'text-dj-on-accent' : 'text-dj-accent/80'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-dj-line/80 flex items-center justify-between text-xs text-dj-muted shrink-0">
              <span className="flex items-center gap-1.5 text-dj-accent font-medium">
                <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
                <span>
                  {language === 'or'
                    ? 'ବୈଦିକ ଜ୍ୟୋତିଷ ଗଣନା (ଲାହିରୀ)'
                    : language === 'hi'
                    ? 'वैदिक ज्योतिष गणना (लाहिरी)'
                    : 'Vedic Jyotish calculation (Lahiri)'}
                </span>
              </span>
              <button
                onClick={() => setIsQuickJumpOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-dj-surface-2 hover:bg-dj-surface-2 text-dj-text font-bold transition-all cursor-pointer border border-dj-line"
              >
                {language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* The Kundali as a book: the same A4 sheets as the PDF, page by page */}
      <BookScreen
        open={isPrintPreviewOpen}
        onClose={closePrintPreview}
        title={`${language === 'or' ? 'କୁଣ୍ଡଳୀ ପୁସ୍ତକ' : language === 'hi' ? 'कुण्डली पुस्तक' : 'Kundali book'} · ${localizedNativeName}`}
        subtitle={`${formatNumber(effectiveBirthDateStr.split('-').reverse().join('/'))} · ${activeBirthPlaceLabel}`}
        testId="kundali-book"
        backKey="djKundaliBook"
        rememberKey={`kundali|${nativeName.trim()}|${effectiveBirthDateStr}|${birthTimeStr}|${printMode}|${printMode === 'year' ? printYear : ''}|${printOrientation}`}
        pageSelector=".kundali-sheet-page"
        headingSelector=".book-chapter-head, .book-month-head"
        source={
          isPrintPreviewOpen ? (
            <KundaliPrintView
              chartData={deferredChartData}
              onPrint={executePrint}
              hideHeader
              mode={printMode}
              year={printYear}
              orientation={printOrientation}
              chartStyle={chartStyle}
              pdfTheme={pdfTheme}
              birthStateEn={selectedLocation.tzName ? undefined : selectedLocation.state?.en}
            look={kundaliLook}
              disableAutoViewportScale
            />
          ) : null
        }
        panelLabel={language === 'or' ? 'PDF, ପ୍ରିଣ୍ଟ ଓ ରଙ୍ଗ' : language === 'hi' ? 'PDF, प्रिंट व रंग' : 'PDF, print & colours'}
        panel={
          isPrintPreviewOpen ? (
            <div className="rounded-2xl bg-dj-surface p-3 text-dj-text">
              <PrintControls
                chartData={chartData}
                mode={printMode}
                year={printYear}
                orientation={printOrientation}
                pdfTheme={pdfTheme}
                onModeChange={setPrintMode}
                onYearChange={setPrintYear}
                onOrientationChange={setPrintOrientation}
                onPdfThemeChange={handlePdfThemeChange}
                onOpenViralCard={() => {
                  setIsPrintPreviewOpen(false);
                  setIsViralCardOpen(true);
                }}
                onPrint={executePrint}
                isPreviewModal
                shareProfile={shareProfileMeta}
                ensureOffscreenSheet={ensureOffscreenSheet}
                releaseOffscreenSheet={releaseOffscreenSheet}
              />
            </div>
          ) : null
        }
      />

      {!isPhone && renderTab(activeTab)}

      <ViralKundaliCardModal
        open={isViralCardOpen}
        onClose={() => setIsViralCardOpen(false)}
        chartData={chartData}
        birthPlaceLabel={activeBirthPlaceLabel}
      />

      <RewardedAdModal
        open={rewardModalState.open}
        passKey={rewardModalState.passKey}
        rewardTitle={rewardModalState.title}
        onClose={() => setRewardModalState(prev => ({ ...prev, open: false }))}
        onUnlocked={() => { /* reactive useCommerce updates tab automatically */ }}
      />

      <style>{`@media print { @page { size: A4 ${printOrientation}; margin: 4mm; } }`}</style>

      {/* On-demand Offscreen A4 Capture Portal for zero-scroll 1:1 rasterization from any viewport/tab */}
      {offscreenCaptureOpen && typeof document !== 'undefined' && createPortal(
        <div
          id="kundali-offscreen-print-wrapper"
          className="kundali-offscreen-capture"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: printOrientation === 'landscape' ? '1123px' : '794px',
            pointerEvents: 'none',
            zIndex: -1,
            background: '#ffffff',
          }}
        >
          <KundaliPrintView
            chartData={chartData}
            onPrint={executePrint}
            hideHeader
            mode={printMode}
            year={printYear}
            orientation={printOrientation}
            chartStyle={chartStyle}
            pdfTheme={pdfTheme}
            birthStateEn={selectedLocation.tzName ? undefined : selectedLocation.state?.en}
            look={kundaliLook}
            disableAutoViewportScale
          />
        </div>,
        document.body
      )}
    </div>
  );
};
