import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { cleanAndConvertSpokenName, getLocalizedNativeName } from '../../localization/nameTransliteration';
import { toggleVoiceNameRecognition, VoiceTargetLang } from '../../localization/voiceNameCapture';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../../core/jataka/kundali_engine';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { getSavedCustomLocations, ODISHA_COMPREHENSIVE_LOCATIONS, PlaceLocation } from '../../core/jataka/odisha_geography_db';
import { getSavedUserLocation, PAN_INDIA_MAJOR_CITIES } from '../../core/geo/mobileLocationService';
import { getStateTrilingualName, inferStateFromLocation, OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { inferRegionalChartStyle } from '../jataka/KundaliRenderer';
import { calculateAdvancedMilan, VEDIC_GOTRA_OPTIONS } from '../../core/milan/milan_engine';
import { MilanChartsView } from './MilanChartsView';
import {
  MilanChartStyle,
  MilanPdfEdition,
  MilanPdfTheme,
  MilanPrintSheet,
  MilanRegionalChakraSvg,
} from './MilanPrintSheet';
import { MilanSynastry3D } from './MilanSynastry3D';
import { MilanDatePicker, MilanTimePicker, MilanLocationSearch } from './MilanPickers';
import { ViralMilanCardModal } from './ViralMilanCardModal';
import { WeddingInviteStudioModal } from './WeddingInviteStudioModal';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { savePdfBlob, sharePdfBlob } from '../../core/share/mobilePosterShare';
import { capturePage } from '../../core/ui/capturePage';
import {
  HeartHandshake, Sparkles, ShieldAlert, AlertTriangle, CheckCircle,
  Users, Heart, Star, Crown, Share2, MessageCircle, Send, Mail,
  Printer, Download, CalendarDays, Activity, Home, Briefcase, Baby,
  TrendingUp, Sun, Orbit, ScrollText, Clock, X, Loader2, Eye,
  ArrowLeftRight, BookmarkPlus, RotateCcw, Trash2, Grid, ZoomIn, BookOpen,
  Lock, Play, Building2, Palette, Award, Mic, MicOff,
} from 'lucide-react';

const sanitizeName = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 60);

interface PartnerInput {
  name: string;
  date: string;
  time: string;
  locId: string;
  loc: PlaceLocation;
  gotra: string;
  customGotra?: string;
}

interface SavedMatchEntry {
  id: string;
  groom: PartnerInput;
  bride: PartnerInput;
  score: number;
  savedAt: string;
}

// Bumped to v3 so legacy cached demo names (Abhijit / Sumitraa / Arjun / Priyanka) are wiped automatically
const STORAGE_STATE_KEY = 'divyajyoti_milan_state_v3';
const STORAGE_SAVED_KEY = 'divyajyoti_milan_saved_v1';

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

function resolveDefaultPartnerLocation(language: string, role: 'groom' | 'bride'): PlaceLocation {
  try {
    const hasExplicitSaved =
      typeof window !== 'undefined' &&
      typeof window.localStorage !== 'undefined' &&
      Boolean(window.localStorage.getItem('divyajyoti_user_location'));
    if (hasExplicitSaved) {
      const saved = getSavedUserLocation();
      if (saved) {
        const matched = ODISHA_COMPREHENSIVE_LOCATIONS.find(l => l.id === saved.id);
        return matched || cityToPlaceLocation(saved);
      }
    }
  } catch {
    /* ignore storage errors */
  }

  if (language === 'or') {
    return role === 'groom' ? ODISHA_COMPREHENSIVE_LOCATIONS[0] : ODISHA_COMPREHENSIVE_LOCATIONS[1];
  }

  const cityId = role === 'groom' ? 'in_delhi' : 'in_mumbai';
  const panCity = PAN_INDIA_MAJOR_CITIES.find(c => c.id === cityId);
  if (panCity) return cityToPlaceLocation(panCity);
  return role === 'groom' ? ODISHA_COMPREHENSIVE_LOCATIONS[0] : ODISHA_COMPREHENSIVE_LOCATIONS[1];
}

function buildBlankPartner(role: 'groom' | 'bride', language: string): PartnerInput {
  const loc = resolveDefaultPartnerLocation(language, role);
  return {
    name: '',
    date: role === 'groom' ? '1997-04-18' : '1999-11-06',
    time: role === 'groom' ? '08:30:00' : '14:15:00',
    locId: loc.id,
    loc,
    gotra: 'different',
    customGotra: '',
  };
}

const hydrateLocation = (rawLoc: any, locId: string, fallback: PlaceLocation): PlaceLocation => {
  const byId =
    ODISHA_COMPREHENSIVE_LOCATIONS.find(l => l.id === locId) ||
    getSavedCustomLocations().find(l => l.id === locId);
  if (byId) return byId;
  const panById = PAN_INDIA_MAJOR_CITIES.find(c => c.id === locId);
  if (panById) return cityToPlaceLocation(panById);
  if (
    rawLoc &&
    typeof rawLoc.latitude === 'number' &&
    typeof rawLoc.longitude === 'number' &&
    typeof rawLoc.timezone === 'number' &&
    rawLoc.name &&
    typeof rawLoc.name.en === 'string'
  ) {
    return rawLoc as PlaceLocation;
  }
  return fallback;
};

const localizePartnerDisplayName = (raw: string, role: 'groom' | 'bride', lang: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) {
    if (role === 'groom') {
      return lang === 'or' ? 'ବର' : lang === 'hi' ? 'वर' : 'Partner 1 (Groom)';
    }
    return lang === 'or' ? 'କନ୍ୟା' : lang === 'hi' ? 'वधू' : 'Partner 2 (Bride)';
  }
  const langKey = (lang === 'or' || lang === 'hi' ? lang : 'en') as 'en' | 'hi' | 'or';
  return getLocalizedNativeName(trimmed, langKey) || trimmed;
};

const getPartnerPlaceholder = (role: 'groom' | 'bride', lang: string): string => {
  if (role === 'groom') {
    return lang === 'or'
      ? 'ଯଥା: ଆରବ ଶର୍ମା • 🎤 କୁହନ୍ତୁ'
      : lang === 'hi'
      ? 'नाम लिखें या 🎤 बोलें (स्वतः हिंदी में)'
      : 'Type or 🎤 speak groom name';
  }
  return lang === 'or'
    ? 'ଯଥା: ଅନନ୍ୟା ବର୍ମା • 🎤 କୁହନ୍ତୁ'
    : lang === 'hi'
    ? 'नाम लिखें या 🎤 बोलें (स्वतः हिंदी में)'
    : 'Type or 🎤 speak bride name';
};

const getLocalizedPlaceLabel = (loc: PlaceLocation, lang: string): string => {
  const langKey = (lang === 'or' || lang === 'hi' ? lang : 'en') as 'en' | 'hi' | 'or';
  const raw = loc.name[langKey] || loc.name.en;
  if (langKey !== 'en' && /^[A-Za-z0-9\s,.'()-]+$/.test(raw)) {
    return getLocalizedNativeName(raw, langKey) || raw;
  }
  return raw;
};

const getVedicPraharShort = (h24: number, lang: string): string => {
  if (h24 >= 0 && h24 < 4) return lang === 'or' ? 'ମଧ୍ୟରାତ୍ରି' : lang === 'hi' ? 'मध्यरात्रि' : 'Midnight';
  if (h24 >= 4 && h24 < 6) return lang === 'or' ? 'ପ୍ରତ୍ୟୁଷ' : lang === 'hi' ? 'प्रत्यूष' : 'Dawn';
  if (h24 >= 6 && h24 < 12) return lang === 'or' ? 'ପ୍ରାତଃ' : lang === 'hi' ? 'प्रातः' : 'Morning';
  if (h24 >= 12 && h24 < 17) return lang === 'or' ? 'ଅପରାହ୍ନ' : lang === 'hi' ? 'अपराह्न' : 'Afternoon';
  if (h24 >= 17 && h24 < 20) return lang === 'or' ? 'ସନ୍ଧ୍ୟା' : lang === 'hi' ? 'संध्या' : 'Evening';
  return lang === 'or' ? 'ରାତ୍ରି' : lang === 'hi' ? 'रात्रि' : 'Night';
};

const PDF_THEME_SWATCHES: {
  id: MilanPdfTheme;
  dot: string;
  label: { or: string; hi: string; en: string };
}[] = [
  {
    id: 'sindoor_gold',
    dot: 'from-rose-900 via-red-700 to-amber-400',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
  {
    id: 'rose_prem',
    dot: 'from-pink-900 via-rose-600 to-amber-300',
    label: { or: 'ଗୋଲାପୀ ପ୍ରେମ', hi: 'गुलाबी प्रेम', en: 'Rose-Gold Prem' },
  },
  {
    id: 'kashi_saffron',
    dot: 'from-amber-800 via-orange-600 to-yellow-300',
    label: { or: 'କାଶୀ କେଶରୀ', hi: 'काशी केसरिया', en: 'Kashi Saffron' },
  },
  {
    id: 'royal_indigo',
    dot: 'from-indigo-950 via-blue-800 to-amber-300',
    label: { or: 'ରାଜକୀୟ ନୀଳମ', hi: 'राजसी नीलम', en: 'Royal Indigo' },
  },
];

export const MilanMatchView: React.FC = () => {
  const { t, formatNumber, tNakshatra, tRashi, tGraha, tVerdict, language } = useI18n();
  useCommerce();
  const [portalMounted, setPortalMounted] = useState(false);
  useEffect(() => {
    setPortalMounted(true);
  }, []);

  const [matchMode, setMatchMode] = useState<'arranged' | 'love'>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_STATE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.matchMode === 'love' || parsed?.matchMode === 'arranged') return parsed.matchMode;
      }
    } catch { /* ignore */ }
    return 'arranged';
  });

  const [loveGotraFree, setLoveGotraFree] = useState<boolean>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_STATE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.loveGotraFree === 'boolean') return parsed.loveGotraFree;
      }
    } catch { /* ignore */ }
    return true;
  });

  const [isSampleCouple, setIsSampleCouple] = useState(false);

  const [groom, setGroom] = useState<PartnerInput>(() => {
    const blank = buildBlankPartner('groom', language);
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_STATE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.groom?.date && parsed?.groom?.time) {
          const targetLang: VoiceTargetLang = language === 'or' || language === 'hi' ? language : 'en';
          const rawSavedGroomName = sanitizeName(parsed.groom.name || '');
          const localizedGroomName = rawSavedGroomName
            ? sanitizeName(cleanAndConvertSpokenName(rawSavedGroomName, targetLang) || rawSavedGroomName)
            : '';
          return {
            name: localizedGroomName,
            date: parsed.groom.date,
            time: parsed.groom.time,
            locId: parsed.groom.locId || blank.locId,
            loc: hydrateLocation(parsed.groom.loc, parsed.groom.locId, blank.loc),
            gotra: parsed.groom.gotra || 'different',
            customGotra: sanitizeName(parsed.groom.customGotra || ''),
          };
        }
      }
    } catch { /* ignore storage errors */ }
    return blank;
  });

  const [bride, setBride] = useState<PartnerInput>(() => {
    const blank = buildBlankPartner('bride', language);
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_STATE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.bride?.date && parsed?.bride?.time) {
          const targetLang: VoiceTargetLang = language === 'or' || language === 'hi' ? language : 'en';
          const rawSavedBrideName = sanitizeName(parsed.bride.name || '');
          const localizedBrideName = rawSavedBrideName
            ? sanitizeName(cleanAndConvertSpokenName(rawSavedBrideName, targetLang) || rawSavedBrideName)
            : '';
          return {
            name: localizedBrideName,
            date: parsed.bride.date,
            time: parsed.bride.time,
            locId: parsed.bride.locId || blank.locId,
            loc: hydrateLocation(parsed.bride.loc, parsed.bride.locId, blank.loc),
            gotra: parsed.bride.gotra || 'different',
            customGotra: sanitizeName(parsed.bride.customGotra || ''),
          };
        }
      }
    } catch { /* ignore storage errors */ }
    return blank;
  });

  const targetLang: VoiceTargetLang = language === 'or' || language === 'hi' ? language : 'en';
  const prevLangRef = useRef<string>(language);
  const partnerRecognitionRef = useRef<any>(null);
  const voiceFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [listeningPartner, setListeningPartner] = useState<'groom' | 'bride' | null>(null);
  const [partnerVoiceFeedback, setPartnerVoiceFeedback] = useState<{ who: 'groom' | 'bride'; text: string } | null>(null);

  useEffect(() => {
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      setGroom(prev => {
        if (!prev.name.trim()) return prev;
        const converted = sanitizeName(cleanAndConvertSpokenName(prev.name, targetLang));
        return converted && converted !== prev.name ? { ...prev, name: converted } : prev;
      });
      setBride(prev => {
        if (!prev.name.trim()) return prev;
        const converted = sanitizeName(cleanAndConvertSpokenName(prev.name, targetLang));
        return converted && converted !== prev.name ? { ...prev, name: converted } : prev;
      });
    }
  }, [language, targetLang]);

  useEffect(() => {
    return () => {
      if (voiceFeedbackTimerRef.current) clearTimeout(voiceFeedbackTimerRef.current);
      try {
        partnerRecognitionRef.current?.abort?.();
      } catch {
        /* ignore cleanup errors */
      }
    };
  }, []);

  const handleTogglePartnerVoice = (who: 'groom' | 'bride') => {
    if (listeningPartner && listeningPartner !== who && partnerRecognitionRef.current) {
      try {
        partnerRecognitionRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    const setter = who === 'groom' ? setGroom : setBride;
    toggleVoiceNameRecognition({
      language: targetLang,
      isListening: listeningPartner === who,
      recognitionRef: partnerRecognitionRef,
      onListeningChange: (listening) => setListeningPartner(listening ? who : null),
      onNameCaptured: (convertedName) => {
        const clean = sanitizeName(convertedName);
        if (clean) {
          setIsSampleCouple(false);
          setter(prev => ({ ...prev, name: clean }));
        }
      },
      onFeedback: (msg, autoClearMs) => {
        if (voiceFeedbackTimerRef.current) clearTimeout(voiceFeedbackTimerRef.current);
        setPartnerVoiceFeedback(msg ? { who, text: msg } : null);
        if (msg && autoClearMs) {
          voiceFeedbackTimerRef.current = setTimeout(() => {
            setPartnerVoiceFeedback(curr => (curr?.who === who ? null : curr));
          }, autoClearMs);
        }
      },
    });
  };

  const [chartStyle, setChartStyle] = useState<MilanChartStyle>(() =>
    inferRegionalChartStyle(groom.loc.state?.en || '')
  );
  const [chartStyleManual, setChartStyleManual] = useState(false);

  useEffect(() => {
    if (!chartStyleManual) {
      setChartStyle(inferRegionalChartStyle(groom.loc.state?.en || ''));
    }
  }, [groom.loc.state?.en, chartStyleManual]);

  const [savedMatches, setSavedMatches] = useState<SavedMatchEntry[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_SAVED_KEY) : null;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.slice(0, 8);
      }
    } catch { /* ignore storage errors */ }
    return [];
  });

  // Debounce localStorage persistence slightly so rapid typing is instant (0ms main-thread stall)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(
            STORAGE_STATE_KEY,
            JSON.stringify({ groom, bride, matchMode, loveGotraFree })
          );
        }
      } catch { /* ignore storage errors */ }
    }, 280);
    return () => clearTimeout(timer);
  }, [groom, bride, matchMode, loveGotraFree]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedMatches));
      }
    } catch { /* ignore storage errors */ }
  }, [savedMatches]);

  // Automatic native-script transliteration into selected app language (Odia / Hindi / English)
  const groomDisplayName = useMemo(() => localizePartnerDisplayName(groom.name, 'groom', language), [groom.name, language]);
  const brideDisplayName = useMemo(() => localizePartnerDisplayName(bride.name, 'bride', language), [bride.name, language]);
  const groomCityDisplay = useMemo(() => getLocalizedPlaceLabel(groom.loc, language), [groom.loc, language]);
  const brideCityDisplay = useMemo(() => getLocalizedPlaceLabel(bride.loc, language), [bride.loc, language]);

  // Effective Gotra (supports All-India Pravaras + Regional Gotras + Love Inter-Caste mode + Custom input)
  const groomEffectiveGotra = groom.gotra === 'custom' ? (groom.customGotra?.trim() || 'different') : groom.gotra;
  const brideEffectiveGotra = bride.gotra === 'custom' ? (bride.customGotra?.trim() || 'different') : bride.gotra;

  const isOdishaRegion = useMemo(() => {
    const gState = (groom.loc.state?.en || '').trim().toLowerCase();
    const bState = (bride.loc.state?.en || '').trim().toLowerCase();
    return gState === 'odisha' && bState === 'odisha';
  }, [groom.loc.state?.en, bride.loc.state?.en]);

  // REAL charts — DECOUPLED from name keystrokes so typing is instant while exact location lat/lon/tz drives 100% real math!
  const groomChart = useMemo(() => {
    const loc = groom.loc;
    const d = parseDateTimeWithTimezone(groom.date, groom.time, loc.timezone);
    return calculateBirthChart('Groom', d, loc.latitude, loc.longitude, groomCityDisplay, 'male', loc.timezone);
  }, [groom.date, groom.time, groom.loc.latitude, groom.loc.longitude, groom.loc.timezone, groom.loc.id, groomCityDisplay]);

  const brideChart = useMemo(() => {
    const loc = bride.loc;
    const d = parseDateTimeWithTimezone(bride.date, bride.time, loc.timezone);
    return calculateBirthChart('Bride', d, loc.latitude, loc.longitude, brideCityDisplay, 'female', loc.timezone);
  }, [bride.date, bride.time, bride.loc.latitude, bride.loc.longitude, bride.loc.timezone, bride.loc.id, brideCityDisplay]);

  const baseResult = useMemo(
    () =>
      calculateAdvancedMilan(groomChart, brideChart, {
        groomGotra: groomEffectiveGotra,
        brideGotra: brideEffectiveGotra,
        loveInterCasteMode: matchMode === 'love' && loveGotraFree,
        isOdishaRegion,
      }),
    [groomChart, brideChart, groomEffectiveGotra, brideEffectiveGotra, matchMode, loveGotraFree, isOdishaRegion]
  );

  // O(1) attachment of localized partner names — ZERO ephemeris or 3D recomputation on name typing!
  const result = useMemo(
    () => ({ ...baseResult, groomName: groomDisplayName, brideName: brideDisplayName }),
    [baseResult, groomDisplayName, brideDisplayName]
  );

  // Deferred copy for background print-only DOM so keystrokes never trigger offscreen A4 layout work
  const deferredResult = useDeferredValue(result);

  // ---- Interactive Chakra, PDF Edition, Theme & Modal states ----
  const [chakraMode, setChakraMode] = useState<'D1' | 'Chandra' | 'D9'>('D1');
  const [pdfEdition, setPdfEdition] = useState<MilanPdfEdition>(() =>
    matchMode === 'love' ? 'love_2p' : 'grantha_4p'
  );
  const [pdfTheme, setPdfTheme] = useState<MilanPdfTheme>(() =>
    matchMode === 'love' ? 'rose_prem' : 'sindoor_gold'
  );
  const [previewPage, setPreviewPage] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [previewZoom, setPreviewZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.45 : 0.9
  );

  // ---- Share, Viral Couple Card, Rewarded Ad & Pandit Pack states ----
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isViralCardOpen, setIsViralCardOpen] = useState(false);
  const [isWeddingStudioOpen, setIsWeddingStudioOpen] = useState(false);
  const [panditPanelOpen, setPanditPanelOpen] = useState(false);
  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'milan_love_unlock', title: '' });
  const [pdfBusy, setPdfBusy] = useState<'none' | 'download' | 'share'>('none');
  const [offscreenRenderActive, setOffscreenRenderActive] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const switchMode = (nextMode: 'arranged' | 'love') => {
    setMatchMode(nextMode);
    if (nextMode === 'love') {
      setPdfEdition('love_2p');
      setPdfTheme('rose_prem');
      setPreviewPage(0);
    } else {
      setPdfEdition('grantha_4p');
      setPdfTheme('sindoor_gold');
      setPreviewPage(0);
    }
  };

  const applySampleCouple = () => {
    const delhiCity = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_delhi');
    const jaipurCity = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_jaipur');
    const gLoc = language === 'or' ? ODISHA_COMPREHENSIVE_LOCATIONS[0] : delhiCity ? cityToPlaceLocation(delhiCity) : ODISHA_COMPREHENSIVE_LOCATIONS[0];
    const bLoc = language === 'or' ? ODISHA_COMPREHENSIVE_LOCATIONS[1] : jaipurCity ? cityToPlaceLocation(jaipurCity) : ODISHA_COMPREHENSIVE_LOCATIONS[1];
    setGroom({
      name: language === 'or' ? 'ଆରବ ଶର୍ମା' : language === 'hi' ? 'आरव शर्मा' : 'Aarav Sharma',
      date: '1997-04-18',
      time: '08:30',
      locId: gLoc.id,
      loc: gLoc,
      gotra: 'Kashyapa',
      customGotra: '',
    });
    setBride({
      name: language === 'or' ? 'ଅନନ୍ୟା ବର୍ମା' : language === 'hi' ? 'अनन्या वर्मा' : 'Ananya Verma',
      date: '1999-11-06',
      time: '14:15',
      locId: bLoc.id,
      loc: bLoc,
      gotra: 'Bharadwaja',
      customGotra: '',
    });
    setIsSampleCouple(true);
  };

  const milanPairKey = `${(groom.name.trim() || 'partner1').toLowerCase()}|${groom.date}|${(bride.name.trim() || 'partner2').toLowerCase()}|${bride.date}`;
  const currentPdfAccess = entitlementService.getMilanPdfAccess(pdfEdition, milanPairKey);
  const panditQuota = entitlementService.getKundaliPanditQuota();

  const loveCardsUnlocked =
    entitlementService.isProOrHigher() ||
    entitlementService.hasRewardedPass('milan_love_unlock') ||
    entitlementService.getMilanPdfAccess('love_2p', milanPairKey).allowed;

  const editionPageCount = pdfEdition === 'summary_1p' ? 1 : pdfEdition === 'love_2p' ? 2 : 4;

  const shareTitle = language === 'or'
    ? `କୁଣ୍ଡଳୀ ଯୋଟକ ମେଳକ — ${result.groomName} ଓ ${result.brideName}`
    : language === 'hi'
    ? `कुण्डली मिलान — ${result.groomName} एवं ${result.brideName}`
    : `Kundali Milan — ${result.groomName} & ${result.brideName}`;

  const enc = encodeURIComponent;
  const openExternal = (u: string) => window.open(u, '_blank', 'noopener,noreferrer');

  // ---- PDF (html2canvas + jsPDF multi-page 1P/2P/4P A4 render with resilient auto-fit & lazy mount) ----
  const findSheet = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('#milan-offscreen-print-container .milan-report-sheet') ||
    document.querySelector<HTMLElement>('.milan-print-overlay .milan-report-sheet') ||
    document.querySelector<HTMLElement>('.milan-report-sheet');

  const pdfName = () => {
    const clean = (s: string) => s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'Match';
    const tag = pdfEdition === 'love_2p' ? 'LoveCert' : pdfEdition === 'summary_1p' ? 'Summary' : 'Grantha';
    return `DivyaJyoti-Milan-${tag}-${clean(result.groomName)}-${clean(result.brideName)}.pdf`;
  };

  const generateMilanPdf = async () => {
    setOffscreenRenderActive(true);
    await new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 40)))
    );

    const el = findSheet();
    if (!el) throw new Error('Print sheet element not found in DOM');

    const pages = Array.from(el.querySelectorAll<HTMLElement>('.milan-sheet-page'));
    if (pages.length === 0) throw new Error('Report pages not found in print sheet');

    if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
      await (document as any).fonts.ready;
    }
    const imgs = Array.from(el.querySelectorAll<HTMLImageElement>('img'));
    await Promise.all(
      imgs.map(img =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>(res => {
              img.onload = () => res();
              img.onerror = () => res();
            })
      )
    );
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

    const { jsPDF } = await import('jspdf');

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const canvasOpts = {
      scale: 2.2,
      useCORS: true,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      logging: false,
      windowWidth: 794,
      windowHeight: 1123,
    };

    const offscreenWrapper = document.getElementById('milan-offscreen-print-wrapper');
    const prevWrapperStyle = offscreenWrapper ? offscreenWrapper.getAttribute('style') : null;
    if (offscreenWrapper) {
      offscreenWrapper.style.width = '794px';
      offscreenWrapper.style.height = 'auto';
      offscreenWrapper.style.overflow = 'visible';
      offscreenWrapper.style.left = '-12000px';
    }

    const sx = typeof window !== 'undefined' ? window.scrollX : 0;
    const sy = typeof window !== 'undefined' ? window.scrollY : 0;
    if (typeof window !== 'undefined') window.scrollTo(0, 0);

    try {
      const pageWidthMm = pdf.internal.pageSize.getWidth();
      const pageHeightMm = pdf.internal.pageSize.getHeight();
      const renderPage = async (page: HTMLElement) => {
        const frame = page.querySelector<HTMLElement>('.milan-page-border-frame');
        const fitWrap = page.querySelector<HTMLElement>('.milan-page-content-fit');
        const footer = frame?.querySelector<HTMLElement>('.footer-seal');
        if (!frame) throw new Error('Report page frame not found');

        const prevFitStyle = fitWrap ? fitWrap.getAttribute('style') : null;
        if (fitWrap) {
          fitWrap.style.transform = '';
          fitWrap.style.transformOrigin = 'top left';
          fitWrap.style.width = '';
          fitWrap.style.marginBottom = '';
          const footerH = footer ? footer.offsetHeight + 10 : 32;
          const maxContentH = Math.max(200, frame.clientHeight - 20 - footerH);
          const curH = fitWrap.scrollHeight;
          if (curH > maxContentH) {
            const fitRatio = Math.max(0.72, Math.min(0.995, (maxContentH - 2) / curH));
            fitWrap.style.transformOrigin = 'top left';
            fitWrap.style.transform = `scale(${fitRatio.toFixed(4)})`;
            fitWrap.style.width = `${(100 / fitRatio).toFixed(3)}%`;
            fitWrap.style.marginBottom = `-${Math.ceil(curH * (1 - fitRatio))}px`;
          }
        }

        try {
          const canvas = await capturePage(page, {
            ...canvasOpts,
            ignoreElements: (node) => {
              if (!(node instanceof Element)) return false;
              if (
                node.id === 'root' ||
                node.tagName === 'CANVAS' ||
                node.classList.contains('milan-print-overlay') ||
                node.classList.contains('print:block')
              ) {
                return true;
              }
              return node.classList.contains('milan-sheet-page') && node !== page;
            },
          });
          const image = canvas.toDataURL('image/jpeg', 0.97);
          const scale = Math.min(pageWidthMm / canvas.width, pageHeightMm / canvas.height);
          const width = canvas.width * scale;
          const height = canvas.height * scale;
          pdf.addImage(
            image,
            'JPEG',
            (pageWidthMm - width) / 2,
            (pageHeightMm - height) / 2,
            width,
            height,
            undefined,
            'FAST'
          );
        } finally {
          if (fitWrap) {
            if (prevFitStyle !== null) fitWrap.setAttribute('style', prevFitStyle);
            else fitWrap.removeAttribute('style');
          }
        }
      };

      for (let idx = 0; idx < pages.length; idx++) {
        if (idx > 0) pdf.addPage('a4', 'portrait');
        await renderPage(pages[idx]);
      }

      return pdf;
    } finally {
      if (offscreenWrapper && prevWrapperStyle !== null) {
        offscreenWrapper.setAttribute('style', prevWrapperStyle);
      }
      if (typeof window !== 'undefined') window.scrollTo(sx, sy);
      setOffscreenRenderActive(false);
    }
  };

  const swapPartners = () => {
    const prevG = groom;
    const prevB = bride;
    setGroom(prevB);
    setBride(prevG);
  };

  const saveCurrentMatch = () => {
    const entry: SavedMatchEntry = {
      id: `${groom.date}_${groom.time}_${bride.date}_${bride.time}`,
      groom: { ...groom, name: groom.name.trim() || groomDisplayName },
      bride: { ...bride, name: bride.name.trim() || brideDisplayName },
      score: result.totalScore,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    setSavedMatches(prev => [entry, ...prev.filter(x => x.id !== entry.id)].slice(0, 8));
    setToastMsg(
      language === 'or'
        ? `✓ ${groomDisplayName} ♡ ${brideDisplayName} ସଂରକ୍ଷିତ ହେଲା!`
        : language === 'hi'
        ? `✓ ${groomDisplayName} ♡ ${brideDisplayName} सुरक्षित किया गया!`
        : `✓ Saved ${groomDisplayName} ♡ ${brideDisplayName}`
    );
    setTimeout(() => setToastMsg(null), 2500);
  };

  const resetPartners = () => {
    setGroom(buildBlankPartner('groom', language));
    setBride(buildBlankPartner('bride', language));
    setIsSampleCouple(false);
  };

  const triggerLoveCertPurchase = async (afterSuccess?: () => void) => {
    const res = await entitlementService.purchasePlan('milan_love_cert_29', milanPairKey);
    if (res.success) {
      setToastMsg(
        language === 'or'
          ? '✓ ୨-ପୃଷ୍ଠା ପ୍ରେମ ଓ ପରିବାର ସମ୍ମତି ପ୍ରମାଣପତ୍ର ଅନଲକ୍ ହେଲା!'
          : language === 'hi'
          ? '✓ २-पृष्ठ प्रेम विवाह व परिवार सहमति प्रमाणपत्र अनलॉक हुआ!'
          : '✓ 2-Page Love & Family-Approval Certificate unlocked!'
      );
      setTimeout(() => setToastMsg(null), 3200);
      afterSuccess?.();
    }
  };

  const triggerPanditPackPurchase = async () => {
    const res = await entitlementService.purchasePlan('kundali_pandit_print_5');
    if (res.success) {
      setPanditPanelOpen(true);
      setToastMsg(
        language === 'or'
          ? '✓ ପଣ୍ଡିତ / ମ୍ୟାରେଜ୍ ବ୍ୟୁରୋ ୫-ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍ (₹୯୯) ସକ୍ରିୟ ହେଲା!'
          : language === 'hi'
          ? '✓ पंडित / मैरिज ब्यूरो ५-प्रिंट पैक (₹९९) सक्रिय हुआ!'
          : '✓ Pandit / Marriage-Bureau 5-Match Print Pack (₹99) activated!'
      );
      setTimeout(() => setToastMsg(null), 3200);
    }
  };

  const requireEditionEntitlement = (retryAction?: () => void): boolean => {
    const access = entitlementService.getMilanPdfAccess(pdfEdition, milanPairKey);
    if (access.allowed) return true;

    if (pdfEdition === 'summary_1p') {
      setRewardModal({
        open: true,
        passKey: 'milan_summary_pdf',
        title:
          language === 'or'
            ? '୧-ପୃଷ୍ଠା ଯୋଟକ ମେଳକ ସାରାଂଶ PDF ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ'
            : language === 'hi'
            ? '१-पृष्ठ कुण्डली मिलान सारांश PDF निःशुल्क अनलॉक करें'
            : 'Unlock 1-Page Kundali Milan Summary PDF Free',
        onUnlocked: retryAction,
      });
      return false;
    }

    if (pdfEdition === 'love_2p') {
      void triggerLoveCertPurchase(retryAction);
      return false;
    }

    entitlementService.openModal({
      tab: 'plans',
      focusSku: 'pdf_milan_3p',
      profileKey: milanPairKey,
      reason:
        language === 'or'
          ? '୪-ପୃଷ୍ଠା ରାଜକୀୟ ଯୋଟକ ମେଳକ ଗ୍ରନ୍ଥ PDF ପାଇଁ ₹୭୯ ସିଙ୍ଗଲ୍ ଅନଲକ୍ କିମ୍ବା PRO ନିଅନ୍ତୁ।'
          : language === 'hi'
          ? '४-पृष्ठ शाही कुण्डली मिलान ग्रंथ PDF हेतु ₹७९ सिंगल अनलॉक या PRO लें।'
          : 'Unlock this 4-Page Royal Milan Grantha PDF for ₹79 one-time or get unlimited exports with PRO.',
    });
    return false;
  };

  const consumePanditIfNeeded = () => {
    const access = entitlementService.getMilanPdfAccess(pdfEdition, milanPairKey);
    if (access.allowed && access.via === 'pandit_pack') {
      entitlementService.consumeKundaliPanditPrint();
    }
  };

  const executePrint = () => {
    if (!requireEditionEntitlement(() => window.print())) return;
    consumePanditIfNeeded();
    window.print();
  };

  const downloadPdf = async () => {
    if (pdfBusy !== 'none') return;
    if (!requireEditionEntitlement(() => { void downloadPdf(); })) return;
    setPdfBusy('download');
    try {
      const pdf = await generateMilanPdf();
      await savePdfBlob(pdf.output('blob'), pdfName());
      consumePanditIfNeeded();
      setToastMsg(
        language === 'or'
          ? `✓ ${formatNumber(editionPageCount)}-ପୃଷ୍ଠା ରାଜକୀୟ ଯୋଟକ PDF ଡାଉନଲୋଡ୍ ହେଲା!`
          : language === 'hi'
          ? `✓ ${formatNumber(editionPageCount)}-पृष्ठ शाही कुण्डली मिलान PDF डाउनलोड हुआ!`
          : `✓ ${editionPageCount}-Page Royal Kundali Milan PDF downloaded!`
      );
      setTimeout(() => setToastMsg(null), 3500);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setToastMsg(
        language === 'or'
          ? '⚠️ PDF ତିଆରିରେ ତ୍ରୁଟି ହେଲା।'
          : language === 'hi'
          ? '⚠️ PDF बनाने में त्रुटि हुई।'
          : '⚠️ Failed to generate PDF.'
      );
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setPdfBusy('none');
    }
  };

  const sharePdfVia = async (channel: 'native' | 'whatsapp' | 'telegram' | 'gmail') => {
    if (pdfBusy !== 'none') return;
    if (!requireEditionEntitlement(() => { void sharePdfVia(channel); })) return;
    setPdfBusy('share');
    try {
      const pdf = await generateMilanPdf();
      const fileName = pdfName();
      const blob = pdf.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });
      consumePanditIfNeeded();
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      const canShareFile =
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        Boolean(nav.canShare?.({ files: [file] }));

      const isTouchMobile = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
      const inAndroidApp = typeof window !== 'undefined' && 'AndroidShareBridge' in window;
      if (inAndroidApp || (canShareFile && (channel === 'native' || isTouchMobile))) {
        const result = await sharePdfBlob({ blob, fileName, title: shareTitle, caption: shareTitle });
        if (result !== 'downloaded') return;
      } else {
        await savePdfBlob(blob, fileName);
      }
      const pdfAttachNote =
        language === 'or'
          ? `📄 ${shareTitle}\n(ସମ୍ପୂର୍ଣ୍ଣ ${formatNumber(editionPageCount)}-ପୃଷ୍ଠା ରାଜକୀୟ PDF ଫାଇଲ୍ "${fileName}" ସଂଲଗ୍ନ କରାଯାଇଛି)`
          : language === 'hi'
          ? `📄 ${shareTitle}\n(संपूर्ण ${formatNumber(editionPageCount)}-पृष्ठ शाही PDF फ़ाइल "${fileName}" संलग्न है)`
          : `📄 ${shareTitle}\n(Full ${editionPageCount}-Page Royal PDF "${fileName}" attached)`;

      if (channel === 'whatsapp') {
        openExternal(`https://api.whatsapp.com/send?text=${enc(pdfAttachNote)}`);
        setToastMsg(
          language === 'or'
            ? `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! WhatsApp ରେ ସିଧା ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`
            : language === 'hi'
            ? `✓ PDF "${fileName}" डाउनलोड हुआ! WhatsApp में सीधे फ़ाइल अटैच कर भेजें।`
            : `✓ Exact PDF "${fileName}" downloaded! Attach it in WhatsApp to send.`
        );
      } else if (channel === 'telegram') {
        openExternal(`https://t.me/share/url?url=${enc(' ')}&text=${enc(pdfAttachNote)}`);
        setToastMsg(
          language === 'or'
            ? `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! Telegram ରେ ସିଧା ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`
            : language === 'hi'
            ? `✓ PDF "${fileName}" डाउनलोड हुआ! Telegram में सीधे फ़ाइल अटैच कर भेजें।`
            : `✓ Exact PDF "${fileName}" downloaded! Attach it in Telegram to send.`
        );
      } else if (channel === 'gmail') {
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${enc(shareTitle)}&body=${enc(pdfAttachNote)}`;
        const win = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          window.location.href = `mailto:?subject=${enc(shareTitle)}&body=${enc(pdfAttachNote)}`;
        }
        setToastMsg(
          language === 'or'
            ? `✓ PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! Gmail ରେ ଫାଇଲ୍ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।`
            : language === 'hi'
            ? `✓ PDF "${fileName}" डाउनलोड हुआ! Gmail में फ़ाइल अटैच कर भेजें।`
            : `✓ Exact PDF "${fileName}" downloaded! Attach it in Gmail to send.`
        );
      } else {
        setToastMsg(
          language === 'or'
            ? `✓ ${formatNumber(editionPageCount)}-ପୃଷ୍ଠା PDF "${fileName}" ଡାଉନଲୋଡ୍ ହେଲା! ଏବେ ଯେକୌଣସି ଆପ୍‌ରେ ସେୟାର କରନ୍ତୁ।`
            : language === 'hi'
            ? `✓ ${formatNumber(editionPageCount)}-पृष्ठ PDF "${fileName}" डाउनलोड हुआ! अब किसी भी ऐप में शेयर करें।`
            : `✓ ${editionPageCount}-Page Royal PDF "${fileName}" ready to share!`
        );
      }
      setTimeout(() => setToastMsg(null), 5000);
    } catch (err) {
      console.error('Share PDF failed:', err);
      setToastMsg(
        language === 'or'
          ? '⚠️ PDF ସେୟାର ହୋଇପାରିଲା ନାହିଁ।'
          : language === 'hi'
          ? '⚠️ PDF साझा नहीं हो सका।'
          : '⚠️ Failed to share PDF.'
      );
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setPdfBusy('none');
    }
  };

  const pick = (o: { en: string; hi: string; or: string }) => formatNumber(o[language as 'or'] || o.en);
  const formatUtcOffset = (offsetHours: number) => {
    const sign = offsetHours < 0 ? '-' : '+';
    const minutes = Math.round(Math.abs(offsetHours) * 60);
    return `UTC${sign}${formatNumber(String(Math.floor(minutes / 60)).padStart(2, '0'))}:${formatNumber(String(minutes % 60).padStart(2, '0'))}`;
  };
  const formatCoordinates = (loc: PlaceLocation) =>
    `${formatNumber(Math.abs(loc.latitude).toFixed(4))}°${loc.latitude < 0 ? 'S' : 'N'}, ${formatNumber(Math.abs(loc.longitude).toFixed(4))}°${loc.longitude < 0 ? 'W' : 'E'}`;
  const formatBirthInfo = (dateIso: string, timeStr: string, tz: number) => {
    const tokens = (timeStr || '12:00:00').split(':').map(Number);
    const h24 = Number.isFinite(tokens[0]) && tokens[0] >= 0 && tokens[0] <= 23 ? Math.trunc(tokens[0]) : 12;
    const mVal = Number.isFinite(tokens[1]) && tokens[1] >= 0 && tokens[1] <= 59 ? Math.trunc(tokens[1]) : 0;
    const sVal = Number.isFinite(tokens[2]) && tokens[2] >= 0 && tokens[2] <= 59 ? Math.trunc(tokens[2]) : 0;
    const isPm = h24 >= 12;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const prahar = getVedicPraharShort(h24, language);
    return `${formatNumber(dateIso)} • ${formatNumber(String(h12).padStart(2, '0'))}:${formatNumber(String(mVal).padStart(2, '0'))}:${formatNumber(String(sVal).padStart(2, '0'))} ${isPm ? 'PM' : 'AM'} (${prahar}, ${formatUtcOffset(tz)})`;
  };
  const groomLagnaLabel = `${tRashi(groomChart.ascendantSign)} · ${formatSignDMS(groomChart.ascendantDegree, false, formatNumber)}`;
  const brideLagnaLabel = `${tRashi(brideChart.ascendantSign)} · ${formatSignDMS(brideChart.ascendantDegree, false, formatNumber)}`;
  const groomBirthLabel = formatBirthInfo(groom.date, groom.time, groom.loc.timezone);
  const brideBirthLabel = formatBirthInfo(bride.date, bride.time, bride.loc.timezone);

  const sevColor = (s: string) =>
    s === 'auspicious' || s === 'Excellent' ? 'from-emerald-500 to-green-400'
    : s === 'good' || s === 'Very Good' ? 'from-amber-500 to-yellow-400'
    : s === 'mixed' || s === 'Average' ? 'from-orange-500 to-amber-400'
    : 'from-rose-500 to-red-400';

  const shareBtn = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-cosmic-gold/50 hover:bg-white/10 text-slate-200 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  // ---- Zero-Overlap Hero Score Ring (Clean Flat 188x188 ViewBox) ----
  const loveAnalysis = result.loveMarriageAnalysis;
  const activeHeroPct =
    matchMode === 'love' && loveAnalysis
      ? Math.max(0, Math.min(100, loveAnalysis.soulmateScore))
      : Math.max(0, Math.min(100, result.compatibilityIndex));
  const ringR = 76;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - activeHeroPct / 100);

  const domIcon: Record<string, React.FC<{ className?: string }>> = {
    love: Heart, marriage: HeartHandshake, health: Activity, wealth: Briefcase,
    progeny: Baby, family: Home, career: TrendingUp, spiritual: Sun,
  };

  const showOnboardingBanner = (!groom.name.trim() && !bride.name.trim()) || isSampleCouple;

  const editionTabs: {
    id: MilanPdfEdition;
    badge: { or: string; hi: string; en: string };
    priceTag: { or: string; hi: string; en: string };
  }[] = [
    {
      id: 'summary_1p',
      badge: { or: '୧P ସାରାଂଶ', hi: '१P सारांश', en: '1P Summary' },
      priceTag: { or: 'ମାଗଣା (୧ ବିଜ୍ଞାପନ)', hi: 'मुफ्त (१ विज्ञापन)', en: 'Free (1 Ad)' },
    },
    {
      id: 'love_2p',
      badge: { or: '୨P ପ୍ରେମ ଓ ପରିବାର', hi: '२P प्रेम व परिवार', en: '2P Love & Family' },
      priceTag: { or: '₹୨୯ ସାର୍ଟିଫିକେଟ୍', hi: '₹२९ सर्टिफिकेट', en: '₹29 Certificate' },
    },
    {
      id: 'grantha_4p',
      badge: { or: '୪P ରାଜକୀୟ ଗ୍ରନ୍ଥ', hi: '४P शाही ग्रंथ', en: '4P Full Grantha' },
      priceTag: { or: '₹୭୯ ସମ୍ପୂର୍ଣ୍ଣ', hi: '₹७९ संपूर्ण', en: '₹79 Complete' },
    },
  ];

  const availablePageTabs = (
    pdfEdition === 'summary_1p'
      ? [0, 1]
      : pdfEdition === 'love_2p'
      ? [0, 1, 2]
      : [0, 1, 2, 3, 4]
  ) as (0 | 1 | 2 | 3 | 4)[];

  return (
    <>
      <div className="space-y-6 max-w-6xl mx-auto pb-12 print:hidden no-print">
      {/* ============ ALL-INDIA CLEAN ONBOARDING BANNER ============ */}
      {showOnboardingBanner && (
        <div
          data-testid="milan-onboarding-banner"
          className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/12 via-pink-500/10 to-indigo-500/12 px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-amber-300">
              <Heart className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-amber-100">
                {isSampleCouple
                  ? (language === 'or'
                      ? 'ନମୁନା ଯୋଡ଼ି ପ୍ରଦର୍ଶିତ ହେଉଛି — ନିଜ ଓ ସାଥୀଙ୍କ ପ୍ରକୃତ ଜନ୍ମ ତଥ୍ୟ ତଳେ ଲେଖନ୍ତୁ'
                      : language === 'hi'
                      ? 'उदाहरण जोड़ी दिख रही है — नीचे अपना व साथी का वास्तविक जन्म विवरण भरें'
                      : 'Showing Sample Couple — Enter your & your partner’s real birth details below')
                  : (language === 'or'
                      ? 'ଅଖିଳ ଭାରତୀୟ ବୈଦିକ ଯୋଟକ ମେଳକ ଓ ପ୍ରେମ ବିବାହ ସୁସଙ୍ଗତତା (୧୯୦୦–୨୧୫୦)'
                      : language === 'hi'
                      ? 'अखिल भारतीय वैदिक कुण्डली मिलान एवं प्रेम विवाह अनुकूलता (१९००–२१५०)'
                      : 'All-India Vedic Kundali Milan & Love Marriage Compatibility (1900–2150)')}
              </p>
              <p className="text-[10.5px] text-slate-300">
                {language === 'or'
                  ? '୩୬ ରାଜ୍ୟ ଓ ୭୭୮ ଜିଲ୍ଲା • ପ୍ରେମ ବିବାହ, ଆନ୍ତଃ-ଜାତି ଓ ପାରମ୍ପରିକ ୩୬-ଗୁଣ ମେଳକ ୧୦୦% ପ୍ରକୃତ ଗଣନା ସହିତ'
                  : language === 'hi'
                  ? '३६ राज्य व ७७८ ज़िले • प्रेम विवाह, अंतरजातीय एवं पारंपरिक ३६-गुण मिलान १००% वास्तविक गणना सहित'
                  : '36 States & 778 Districts • Love Marriage, Inter-Caste & Classical 36-Guna Matching with 100% real astronomy'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isSampleCouple ? (
              <button
                type="button"
                data-testid="milan-try-sample-btn"
                onClick={applySampleCouple}
                className="rounded-xl border border-amber-400/45 bg-amber-500/20 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
              >
                {language === 'or' ? '✨ ନମୁନା ଯୋଡ଼ି ଦେଖନ୍ତୁ' : language === 'hi' ? '✨ उदाहरण जोड़ी देखें' : '✨ Try Sample Couple'}
              </button>
            ) : (
              <button
                type="button"
                onClick={resetPartners}
                className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-[11px] font-extrabold text-rose-200 hover:bg-rose-500/30 transition cursor-pointer"
              >
                {language === 'or' ? '✕ ଫର୍ମ ଖାଲି କରନ୍ତୁ' : language === 'hi' ? '✕ फ़ॉर्म साफ़ करें' : '✕ Clear Sample'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ============ DUAL MODE SWITCHER (ARRANGED VIVAHA vs LOVE MARRIAGE & COUPLE SYNC) ============ */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-400/25 bg-slate-950/75 p-2.5 shadow-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-[260px]">
          <button
            type="button"
            data-testid="milan-mode-arranged"
            onClick={() => switchMode('arranged')}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition-all cursor-pointer border ${
              matchMode === 'arranged'
                ? 'bg-gradient-to-r from-amber-500 via-cosmic-gold to-yellow-400 text-cosmic-950 border-amber-300 shadow-lg shadow-amber-500/20'
                : 'bg-white/[0.04] text-slate-200 border-white/10 hover:border-cosmic-gold/40 hover:bg-white/[0.08]'
            }`}
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>
              {language === 'or'
                ? 'ପାରମ୍ପରିକ ବିବାହ ମେଳକ (୩୬ ଗୁଣ)'
                : language === 'hi'
                ? 'पारंपरिक विवाह मिलान (३६ गुण)'
                : 'Arranged Vivaha Milan (36 Guna)'}
            </span>
          </button>
          <button
            type="button"
            data-testid="milan-mode-love"
            onClick={() => switchMode('love')}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition-all cursor-pointer border ${
              matchMode === 'love'
                ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 text-white border-pink-300 shadow-lg shadow-pink-500/25'
                : 'bg-white/[0.04] text-pink-200 border-pink-400/25 hover:border-pink-400/50 hover:bg-pink-500/10'
            }`}
          >
            <Heart className="w-4 h-4 shrink-0 fill-current" />
            <span>
              {language === 'or'
                ? 'ପ୍ରେମ ବିବାହ ଓ ପରିବାର ସମ୍ମତି (Love Sync)'
                : language === 'hi'
                ? 'प्रेम विवाह व परिवार सहमति (Love Sync)'
                : 'Love Marriage & Couple Sync'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {matchMode === 'love' && (
            <button
              type="button"
              data-testid="milan-love-gotra-free-toggle"
              onClick={() => setLoveGotraFree(v => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-extrabold transition cursor-pointer ${
                loveGotraFree
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              <CheckCircle className={`w-3.5 h-3.5 ${loveGotraFree ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>
                {language === 'or'
                  ? 'ଆନ୍ତଃ-ଜାତି / ଗୋତ୍ର-ମୁକ୍ତ ମୋଡ୍'
                  : language === 'hi'
                  ? 'अंतरजातीय / गोत्र-मुक्त मोड'
                  : 'Inter-Caste / Gotra-Free'}
              </span>
            </button>
          )}
          <button
            type="button"
            data-testid="open-viral-milan-card-btn"
            onClick={() => setIsViralCardOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 px-3.5 py-2 text-[11px] font-black text-white shadow-lg shadow-pink-500/25 hover:scale-[1.02] active:scale-95 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {language === 'or'
                ? 'WhatsApp ଯୋଡ଼ି କାର୍ଡ'
                : language === 'hi'
                ? 'WhatsApp कपल कार्ड'
                : 'WhatsApp Couple Card'}
            </span>
          </button>
          <button
            type="button"
            data-testid="open-wedding-invite-studio-btn"
            onClick={() => setIsWeddingStudioOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-400 border border-amber-300/60 px-3.5 py-2 text-[11px] font-black text-white shadow-lg shadow-rose-500/30 hover:scale-[1.02] active:scale-95 transition cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 text-amber-200" />
            <span>
              {language === 'or'
                ? '💍 ବିବାହ ଓ ନିର୍ବନ୍ଧ କାର୍ଡ + 3D ଭିଡିଓ'
                : language === 'hi'
                ? '💍 विवाह व सगाई कार्ड + 9:16 3D वीडियो'
                : '💍 Wedding & Ring Cards + 9:16 Video'}
            </span>
          </button>
        </div>
      </div>

      {/* ============ ROYAL WEDDING & RING CEREMONY CARD + 9:16 VIDEO STUDIO LAUNCHPAD ============ */}
      <div
        data-testid="milan-wedding-studio-launchpad"
        className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#2c0814]/90 via-[#190a1f]/90 to-[#291408]/90 px-4 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-[9.5px] font-black text-amber-200 uppercase">
              {language === 'or' ? 'ନୂଆ • ୭ ଉତ୍ସବ + 9:16 3D ଭିଡିଓ' : language === 'hi' ? 'नया • ७ उत्सव + 9:16 3D वीडियो' : 'NEW • 7 CEREMONIES + 9:16 3D VIDEO'}
            </span>
            <span className="text-xs sm:text-sm font-black text-amber-100">
              {language === 'or'
                ? 'ଶୁଭ ବିବାହ ଓ ନିର୍ବନ୍ଧ (Sagai) ଡିଜିଟାଲ୍ କାର୍ଡ, ୩-ପୃଷ୍ଠା PDF ଓ 9:16 3D ଭିଡିଓ ଷ୍ଟୁଡିଓ'
                : language === 'hi'
                ? 'सगाई से विवाह तक शाही डिजिटल कार्ड्स, ३-पृष्ठ पत्रिका PDF व 9:16 3D वीडियो स्टूडियो'
                : 'Ring Ceremony to Shubha Vivaha Cards, 3-Page Booklet PDF & 9:16 3D Video Studio'}
            </span>
          </div>
          <p className="text-[10.5px] text-slate-300">
            {language === 'or'
              ? 'ରିଙ୍ଗ୍ ସେରେମନି • Save the Date • ହଳଦୀ • ସଙ୍ଗୀତ • ବରଯାତ୍ରୀ • ବିବାହ ଓ ରିସେପ୍ସନ୍ — ମ୍ୟାପ୍ QR ଓ ନିଜ ଗୀତ ସହିତ!'
              : language === 'hi'
              ? 'रिंग सेरेमनी • सेव द डेट • हल्दी • संगीत • बारात • विवाह व रिसेप्शन — गूगल मैप QR व निज फ़ोन गाने सहित!'
              : 'Ring Ceremony • Save Date • Haldi • Sangeet • Baraat • Panigrahan & Reception — with Maps QR & Own Song!'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsWeddingStudioOpen(true)}
          className="shrink-0 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-rose-400 text-slate-950 px-4 py-2 text-xs font-black shadow-lg hover:brightness-105 cursor-pointer transition"
        >
          {language === 'or' ? '✨ କାର୍ଡ ଓ ଭିଡିଓ ତିଆରି କରନ୍ତୁ' : language === 'hi' ? '✨ विवाह कार्ड व वीडियो बनाएँ' : '✨ Create Cards & 3D Video'}
        </button>
      </div>

      {/* ============ HERO SCORE & EXPORT STUDIO ============ */}
      <div
        className={`relative isolate overflow-hidden rounded-[2rem] border p-4 shadow-[0_24px_70px_-30px_rgba(217,119,6,0.42)] sm:p-6 lg:p-8 ${
          matchMode === 'love' ? 'border-pink-400/35' : 'border-cosmic-gold/30'
        }`}
        style={{
          background:
            matchMode === 'love'
              ? 'radial-gradient(circle at 86% 12%, rgba(244, 114, 182, 0.2), transparent 46%), radial-gradient(circle at 18% 92%, rgba(251, 191, 36, 0.14), transparent 48%), linear-gradient(135deg, #240c24 0%, #131129 54%, #0f172a 100%)'
              : 'radial-gradient(circle at 86% 12%, rgba(251, 191, 36, 0.14), transparent 44%), radial-gradient(circle at 18% 92%, rgba(236, 72, 153, 0.12), transparent 48%), linear-gradient(135deg, #161433 0%, #0d1226 52%, #111827 100%)',
        }}
      >
        <div className="relative grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(210px,0.78fr)] md:gap-x-6 md:gap-y-5 xl:grid-cols-[minmax(0,1fr)_200px_minmax(315px,0.95fr)] xl:gap-7">
          <div className="min-w-0 text-center md:text-left">
            <div className="mb-3 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cosmic-gold sm:text-xs md:justify-start">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-cosmic-gold/30 bg-cosmic-gold/15 shadow-inner">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>
                {matchMode === 'love'
                  ? (language === 'or'
                      ? 'ପ୍ରେମ ବିବାହ, ଆତ୍ମୀୟତା ଓ ପରିବାର ସମ୍ମତି ବିଶ୍ଳେଷଣ'
                      : language === 'hi'
                      ? 'प्रेम विवाह, आत्मीयता व परिवार सहमति विश्लेषण'
                      : 'Love Marriage, Soulmate & Family-Approval Analysis')
                  : t('milan_title')}
              </span>
            </div>
            <h2 className="flex flex-col items-center gap-1.5 break-words text-3xl font-black leading-tight text-slate-100 sm:text-4xl md:flex-row md:flex-wrap md:items-center md:gap-2.5">
              <span className="max-w-full bg-gradient-to-r from-sky-300 to-sky-100 bg-clip-text text-transparent">{result.groomName}</span>
              <Heart className="h-5 w-5 text-pink-400 fill-pink-400/30 sm:h-6 sm:w-6" />
              <span className="max-w-full bg-gradient-to-r from-pink-300 to-rose-100 bg-clip-text text-transparent">{result.brideName}</span>
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-300/90 md:mx-0">
              {matchMode === 'love' && loveAnalysis
                ? pick(loveAnalysis.parentsReassurance)
                : t('milan_subtitle')}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/12 px-3 py-1.5 text-[10px] font-bold leading-relaxed text-sky-100 sm:text-[11px]">
                <span aria-hidden="true">☾</span>
                <span className="min-w-0">{result.groomName}: {tNakshatra(result.groomMoon.nakshatra)}-{formatNumber(result.groomMoon.pada)} <span className="text-sky-300/60">·</span> {tRashi(result.groomMoon.sign)}</span>
              </span>
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-pink-400/30 bg-pink-500/12 px-3 py-1.5 text-[10px] font-bold leading-relaxed text-pink-100 sm:text-[11px]">
                <span aria-hidden="true">☾</span>
                <span className="min-w-0">{result.brideName}: {tNakshatra(result.brideMoon.nakshatra)}-{formatNumber(result.brideMoon.pada)} <span className="text-pink-300/60">·</span> {tRashi(result.brideMoon.sign)}</span>
              </span>
            </div>
            {/* Transparent Mathematical Breakdown Pills */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold md:justify-start">
              <span className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                {language === 'or' ? 'ଅଷ୍ଟକୂଟ' : language === 'hi' ? 'अष्टकूट' : 'Ashtakoot'}: {formatNumber(result.percentage)}%
              </span>
              {result.navamshaCompatibility && (
                <span className="rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1 text-indigo-200">
                  D9 {language === 'or' ? 'ନବାଂଶ' : language === 'hi' ? 'नवांश' : 'Navamsha'}: {formatNumber(result.navamshaCompatibility.score)}%
                </span>
              )}
              {loveAnalysis && (
                <span className="rounded-lg border border-pink-400/30 bg-pink-500/15 px-2.5 py-1 text-pink-200">
                  {language === 'or' ? 'ଜୈମିନୀ UL-DK' : language === 'hi' ? 'जैमिनी UL-DK' : 'Jaimini UL-DK'}: {formatNumber(loveAnalysis.upapadaDarakarakaSync.score)}%
                </span>
              )}
              {result.indexBreakdown && (
                <span className={`rounded-lg border px-2.5 py-1 ${result.indexBreakdown.activeDoshaCount > 0 ? 'border-amber-400/30 bg-amber-500/10 text-amber-200' : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'}`}>
                  {result.indexBreakdown.activeDoshaCount > 0
                    ? `${language === 'or' ? 'ପରିହାର ଯୋଗ୍ୟ' : language === 'hi' ? 'परिहार योग्य' : 'Remedy Guided'} (−${formatNumber(result.indexBreakdown.doshaPenalty)}%)`
                    : (language === 'or' ? 'ପ୍ରମୁଖ ଦୋଷ ମୁକ୍ତ' : language === 'hi' ? 'प्रमुख दोष मुक्त' : 'Dosha Clear')}
                </span>
              )}
            </div>
          </div>

          {/* Zero-Overlap Clean SVG Score Ring */}
          <div
            data-testid="milan-hero-score-ring"
            className="relative mx-auto flex w-full max-w-[230px] flex-col items-center justify-center rounded-3xl border border-white/[0.09] bg-slate-950/45 px-4 py-4 md:max-w-none"
          >
            <div className="relative flex h-[176px] w-[176px] items-center justify-center">
              <svg width="176" height="176" viewBox="0 0 188 188" className="drop-shadow-[0_0_22px_rgba(244,114,182,0.22)]">
                <defs>
                  <linearGradient id="milanHeroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={matchMode === 'love' ? '#ec4899' : activeHeroPct >= 72 ? '#10b981' : '#38bdf8'} />
                    <stop offset="50%" stopColor={matchMode === 'love' ? '#fb7185' : '#fbbf24'} />
                    <stop offset="100%" stopColor="#fde047" />
                  </linearGradient>
                </defs>
                <circle cx="94" cy="94" r={ringR} fill="none" stroke="#1e293b" strokeWidth="10" />
                <circle
                  cx="94"
                  cy="94"
                  r={ringR}
                  fill="none"
                  stroke="url(#milanHeroRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 94 94)"
                  style={{ transition: 'stroke-dashoffset 0.7s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                <div className="font-serif text-3xl sm:text-4xl font-black leading-none tracking-tight text-cosmic-gold">
                  {formatNumber(activeHeroPct)}
                  <span className="text-base ml-0.5">%</span>
                </div>
                <div className="mt-1.5 text-[9.5px] font-extrabold leading-tight text-slate-200 max-w-[116px]">
                  {matchMode === 'love'
                    ? (language === 'or' ? 'ପ୍ରେମ ଆତ୍ମୀୟତା' : language === 'hi' ? 'प्रेम आत्मीयता' : 'Soulmate Sync')
                    : (language === 'or' ? 'ସମଗ୍ର ସୂଚକ' : language === 'hi' ? 'समग्र सूचक' : 'Holistic Index')}
                </div>
              </div>
            </div>
            <div className="mt-1.5 text-[9.5px] text-slate-400 text-center leading-snug">
              {matchMode === 'love'
                ? (language === 'or'
                    ? 'ଶୁକ୍ର-ମଙ୍ଗଳ + D9 + ଜୈମିନୀ UL'
                    : language === 'hi'
                    ? 'शुक्र-मंगल + D9 + जैमिनी UL'
                    : 'Shukra-Mangala + D9 + Jaimini UL')
                : (language === 'or'
                    ? `ଗୁଣ ${formatNumber(result.percentage)}% + କ୍ଷେତ୍ର − ଦୋଷ`
                    : language === 'hi'
                    ? `गुण ${formatNumber(result.percentage)}% + क्षेत्र − दोष`
                    : `Guna ${result.percentage}% + Domains − Dosha`)}
            </div>
          </div>

          <div className="min-w-0 md:col-span-2 xl:col-span-1 space-y-3">
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-cosmic-gold/20 bg-slate-950/50 p-3.5 sm:flex-row sm:justify-between">
              <div className="text-center sm:text-left">
                <div className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">{t('total_score')}</div>
                <div className="font-serif text-2xl sm:text-3xl font-extrabold leading-none text-cosmic-gold">
                  {formatNumber(result.totalScore)} <span className="text-sm font-medium text-slate-400">/ {formatNumber(36)}</span>
                  <span className="ml-1.5 text-xs font-sans font-bold text-amber-300/80">({formatNumber(result.percentage)}%)</span>
                </div>
              </div>
              <div
                className={`inline-flex max-w-full items-center justify-center rounded-full px-3.5 py-1.5 text-center text-[10px] font-black leading-tight shadow-lg sm:text-[11px] ${
                  matchMode === 'love' && loveAnalysis
                    ? 'bg-gradient-to-r from-pink-500 via-rose-400 to-amber-300 text-cosmic-950'
                    : `bg-gradient-to-r ${sevColor(result.verdict)} text-cosmic-950 uppercase`
                }`}
              >
                {matchMode === 'love' && loveAnalysis ? pick(loveAnalysis.verdictBadge) : tVerdict(result.verdict)}
              </div>
            </div>

            {/* 3 PDF Edition Selector Pills (Free 1P Ad • ₹29 2P Love • ₹79 4P Grantha) */}
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5">
              {editionTabs.map(ed => {
                const active = pdfEdition === ed.id;
                const unlocked = entitlementService.getMilanPdfAccess(ed.id, milanPairKey).allowed;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    data-testid={`milan-edition-${ed.id}`}
                    onClick={() => {
                      setPdfEdition(ed.id);
                      setPreviewPage(0);
                      if (ed.id === 'love_2p') setPdfTheme('rose_prem');
                    }}
                    className={`rounded-xl px-2 py-1.5 text-center transition cursor-pointer border ${
                      active
                        ? 'border-cosmic-gold bg-cosmic-gold/20 text-amber-100 shadow'
                        : 'border-transparent bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="text-[10px] font-black truncate">{pick(ed.badge)}</div>
                    <div className={`text-[9px] font-bold truncate ${unlocked ? 'text-emerald-300' : 'text-amber-300/90'}`}>
                      {unlocked
                        ? (language === 'or' ? '✓ ଅନଲକ୍' : language === 'hi' ? '✓ अनलॉक' : '✓ Ready')
                        : pick(ed.priceTag)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Primary Action CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start xl:justify-end">
              <button
                type="button"
                onClick={downloadPdf}
                disabled={pdfBusy !== 'none'}
                className="group relative flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-cosmic-gold to-yellow-400 px-4 py-2 text-[11px] font-black uppercase tracking-wide text-cosmic-950 shadow-lg shadow-amber-500/20 transition-all hover:shadow-amber-500/40 hover:scale-[1.02] active:scale-95 sm:text-xs cursor-pointer"
              >
                {pdfBusy === 'download' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-cosmic-950" />
                ) : (
                  <Download className="w-4 h-4 relative text-cosmic-950" />
                )}
                <span>
                  {pdfBusy === 'download'
                    ? (language === 'or' ? 'ତିଆରି ହେଉଛି...' : language === 'hi' ? 'बन रहा है...' : 'Building...')
                    : currentPdfAccess.allowed
                    ? (language === 'or' ? 'PDF ଡାଉନଲୋଡ୍' : language === 'hi' ? 'PDF डाउनलोड' : 'Download PDF')
                    : pdfEdition === 'summary_1p'
                    ? (language === 'or' ? 'ମାଗଣା ୧P PDF' : language === 'hi' ? 'मुफ्त १P PDF' : 'Free 1P PDF')
                    : pdfEdition === 'love_2p'
                    ? (language === 'or' ? '₹୨୯ ପ୍ରେମ PDF' : language === 'hi' ? '₹२९ प्रेम PDF' : '₹29 Love PDF')
                    : (language === 'or' ? '₹୭୯ ଗ୍ରନ୍ଥ PDF' : language === 'hi' ? '₹७९ ग्रंथ PDF' : '₹79 Grantha PDF')}
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/15 text-cosmic-950">
                  A4 · {formatNumber(editionPageCount)}P
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsPrintOpen(true)}
                className="group relative flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-bold text-slate-200 shadow-lg transition-all hover:border-cosmic-gold/30 hover:bg-white/10 active:scale-95 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-amber-400" />
                <span>{language === 'or' ? 'ପୂର୍ବାବଲୋକନ' : language === 'hi' ? 'पूर्वावलोकन' : 'Preview'}</span>
              </button>

              <button
                type="button"
                onClick={executePrint}
                className="group relative flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-bold text-slate-100 shadow-lg transition-all hover:border-cosmic-gold/40 hover:bg-white/10 active:scale-95 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-cosmic-gold" />
                <span>{language === 'or' ? 'ପ୍ରିଣ୍ଟ' : language === 'hi' ? 'प्रिंट' : 'Print'}</span>
              </button>

              <button
                type="button"
                onClick={() => sharePdfVia('native')}
                disabled={pdfBusy !== 'none'}
                className="group relative flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3 py-2 text-xs font-bold text-cosmic-950 shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                {pdfBusy === 'share' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-cosmic-950" />
                ) : (
                  <Send className="w-4 h-4 text-cosmic-950" />
                )}
                <span>{language === 'or' ? 'ସେୟାର PDF' : language === 'hi' ? 'शेयर PDF' : 'Share PDF'}</span>
              </button>
            </div>

            {/* Direct Share Row + Pandit ₹99 Pack Button */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-white/[0.08] pt-2.5 md:justify-start xl:justify-end">
              <button type="button" disabled={pdfBusy !== 'none'} className={shareBtn} onClick={() => sharePdfVia('whatsapp')}>
                <MessageCircle className="w-3.5 h-3.5 text-green-400" />
                <span>WhatsApp PDF</span>
              </button>
              <button type="button" disabled={pdfBusy !== 'none'} className={shareBtn} onClick={() => sharePdfVia('telegram')}>
                <Send className="w-3.5 h-3.5 text-sky-400" />
                <span>Telegram PDF</span>
              </button>
              <button type="button" disabled={pdfBusy !== 'none'} className={shareBtn} onClick={() => sharePdfVia('gmail')}>
                <Mail className="w-3.5 h-3.5 text-red-400" />
                <span>Gmail PDF</span>
              </button>
              <button
                type="button"
                data-testid="milan-pandit-pack-btn"
                onClick={() => setPanditPanelOpen(v => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/35 hover:bg-amber-500/25 text-amber-200 text-[11px] font-extrabold transition-all cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {panditQuota.hasUnlimited
                    ? (language === 'or' ? 'ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ' : language === 'hi' ? 'आचार्य स्टूडियो' : 'Acharya Studio')
                    : panditQuota.remaining > 0
                    ? (language === 'or'
                        ? `ପଣ୍ଡିତ ପ୍ୟାକ୍ (${formatNumber(panditQuota.remaining)}/${formatNumber(panditQuota.total)})`
                        : language === 'hi'
                        ? `पंडित पैक (${formatNumber(panditQuota.remaining)}/${formatNumber(panditQuota.total)})`
                        : `Pandit Pack (${panditQuota.remaining}/${panditQuota.total})`)
                    : (language === 'or' ? 'ପଣ୍ଡିତ ୫-ପ୍ରିଣ୍ଟ ₹୯୯' : language === 'hi' ? 'पंडित ५-प्रिंट ₹९९' : 'Pandit 5-Pack ₹99')}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Pandit / Marriage-Bureau Co-Branded Print Studio Panel */}
        {panditPanelOpen && (
          <div
            data-testid="milan-pandit-studio-panel"
            className="mt-4 rounded-2xl border border-amber-400/35 bg-slate-950/85 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs sm:text-sm font-black text-amber-200 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  {language === 'or'
                    ? 'ପଣ୍ଡିତ / ଜ୍ୟୋତିଷ / ମ୍ୟାରେଜ୍ ବ୍ୟୁରୋ ୫-ପ୍ରିଣ୍ଟ ଷ୍ଟୁଡିଓ (₹୯୯)'
                    : language === 'hi'
                    ? 'पंडित / ज्योतिष / मैरिज ब्यूरो ५-प्रिंट स्टूडियो (₹९९)'
                    : 'Pandit / Astrologer / Marriage-Bureau 5-Match Print Studio (₹99)'}
                </h4>
                <p className="text-[10.5px] text-slate-300">
                  {language === 'or'
                    ? 'PDF ଓ ପ୍ରିଣ୍ଟରେ ଆପଣଙ୍କ ସଂସ୍ଥା ନାମ, ଫୋନ୍ ଓ ସ୍କାନ୍-ଯୋଗ୍ୟ QR ସହ ଦିବ୍ୟଜ୍ୟୋତି ପ୍ରାମାଣିକ ମୋହର ରହିବ'
                    : language === 'hi'
                    ? 'PDF व प्रिंट पर आपके केंद्र का नाम, फ़ोन व स्कैन-योग्य QR के साथ दिव्यज्योति प्रामाणिक मुहर रहेगी'
                    : 'Prints your Marriage Bureau / Jyotish Kendra name, phone & scannable QR alongside the Official DivyaJyoti Seal'}
                </p>
              </div>
              {!panditQuota.hasUnlimited && (
                <button
                  type="button"
                  onClick={triggerPanditPackPurchase}
                  className="rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 px-3.5 py-2 text-xs font-black text-cosmic-950 shadow hover:scale-[1.02] transition cursor-pointer"
                >
                  {language === 'or'
                    ? `+୫ ପ୍ରିଣ୍ଟ କିଣନ୍ତୁ ₹୯୯ (ବାକି: ${formatNumber(panditQuota.remaining)})`
                    : language === 'hi'
                    ? `+५ प्रिंट लें ₹९९ (शेष: ${formatNumber(panditQuota.remaining)})`
                    : `Buy +5 Match Prints ₹99 (Left: ${panditQuota.remaining})`}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                maxLength={50}
                value={panditQuota.profile.studioName}
                onChange={e => entitlementService.updateKundaliPanditProfile({ studioName: e.target.value, enabled: true })}
                placeholder={language === 'or' ? 'ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର / ବ୍ୟୁରୋ ନାମ' : language === 'hi' ? 'ज्योतिष केंद्र / ब्यूरो नाम' : 'Marriage Bureau / Studio Name'}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-100 outline-none focus:border-amber-400"
              />
              <input
                type="text"
                maxLength={45}
                value={panditQuota.profile.astrologerName}
                onChange={e => entitlementService.updateKundaliPanditProfile({ astrologerName: e.target.value, enabled: true })}
                placeholder={language === 'or' ? 'ପଣ୍ଡିତ / ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ' : language === 'hi' ? 'पंडित / आचार्य का नाम' : 'Pandit / Counselor Name'}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-100 outline-none focus:border-amber-400"
              />
              <input
                type="text"
                maxLength={25}
                value={panditQuota.profile.phone}
                onChange={e => entitlementService.updateKundaliPanditProfile({ phone: e.target.value, enabled: true })}
                placeholder={language === 'or' ? 'WhatsApp / ଫୋନ୍ ନମ୍ବର' : language === 'hi' ? 'WhatsApp / फ़ोन नंबर' : 'WhatsApp / Phone Number'}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-100 outline-none focus:border-amber-400"
              />
              <input
                type="text"
                maxLength={60}
                value={panditQuota.profile.address}
                onChange={e => entitlementService.updateKundaliPanditProfile({ address: e.target.value, enabled: true })}
                placeholder={language === 'or' ? 'ସହର ଓ ରାଜ୍ୟ' : language === 'hi' ? 'शहर व राज्य' : 'City & State'}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-100 outline-none focus:border-amber-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* ============ QUICK COUPLE TOOLBAR, PDF THEME SWATCHES & SAVED MATCHES ============ */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-cosmic-gold/20 bg-cosmic-900/80 px-4 py-2.5 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={swapPartners}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/20 hover:border-sky-300/40 transition cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-sky-300" />
            <span>{language === 'or' ? 'ବର ⇄ କନ୍ୟା ଅଦଳବଦଳ' : language === 'hi' ? 'वर ⇄ वधू बदलें' : 'Swap Partner 1 ⇄ 2'}</span>
          </button>
          <button
            type="button"
            onClick={saveCurrentMatch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20 hover:border-emerald-300/40 transition cursor-pointer"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-emerald-300" />
            <span>{language === 'or' ? 'ଯୋଡ଼ି ସଂରକ୍ଷଣ' : language === 'hi' ? 'जोड़ी सहेजें' : 'Save Couple'}</span>
          </button>
          <button
            type="button"
            data-testid="milan-reset-btn"
            onClick={resetPartners}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
            <span>{language === 'or' ? 'ନୂଆ / ଖାଲି କରନ୍ତୁ' : language === 'hi' ? 'नया / साफ़ करें' : 'Clear / New'}</span>
          </button>
        </div>

        {/* 4 PDF Color Theme Swatches */}
        <div data-testid="milan-pdf-theme-picker" className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 mr-1">
            <Palette className="w-3.5 h-3.5 text-cosmic-gold" />
            {language === 'or' ? 'PDF ରଙ୍ଗ:' : language === 'hi' ? 'PDF रंग:' : 'PDF Theme:'}
          </span>
          {PDF_THEME_SWATCHES.map(sw => (
            <button
              key={sw.id}
              type="button"
              onClick={() => setPdfTheme(sw.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold border transition cursor-pointer ${
                pdfTheme === sw.id
                  ? 'border-cosmic-gold bg-cosmic-gold/15 text-amber-100 shadow'
                  : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${sw.dot}`} />
              <span>{pick(sw.label)}</span>
            </button>
          ))}
        </div>

        {savedMatches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 w-full pt-1.5 border-t border-white/[0.06]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              {language === 'or' ? 'ସଂରକ୍ଷିତ:' : language === 'hi' ? 'सहेजे गए:' : 'Saved:'}
            </span>
            {savedMatches.map(item => (
              <div
                key={item.id}
                className="inline-flex items-center gap-1 rounded-full border border-cosmic-gold/30 bg-slate-950/70 pl-2.5 pr-1 py-1 text-[10px] font-bold text-slate-200"
              >
                <button
                  type="button"
                  onClick={() => { setGroom(item.groom); setBride(item.bride); setIsSampleCouple(false); }}
                  className="hover:text-cosmic-gold cursor-pointer truncate max-w-[160px]"
                >
                  {localizePartnerDisplayName(item.groom.name, 'groom', language)} ♡ {localizePartnerDisplayName(item.bride.name, 'bride', language)} ({formatNumber(item.score)}/{formatNumber(36)})
                </button>
                <button
                  type="button"
                  onClick={() => setSavedMatches(prev => prev.filter(x => x.id !== item.id))}
                  title="Remove"
                  className="p-0.5 rounded-full text-slate-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ============ INPUT FORMS (100% Real Birth Details, Zero Demo Defaults) ============ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative z-20">
        {([
          {
            who: 'groom' as const,
            label: matchMode === 'love'
              ? (language === 'or' ? 'ସାଥୀ ୧ (ବର) ଜନ୍ମ ବିବରଣୀ' : language === 'hi' ? 'साथी १ (वर) जन्म विवरण' : 'Partner 1 (Boy / Groom) Details')
              : t('groom_details'),
            emoji: '👨',
            accent: 'sky',
            val: groom,
            localizedVal: groomDisplayName,
            placeholderVal: getPartnerPlaceholder('groom', language),
            set: setGroom,
          },
          {
            who: 'bride' as const,
            label: matchMode === 'love'
              ? (language === 'or' ? 'ସାଥୀ ୨ (କନ୍ୟା) ଜନ୍ମ ବିବରଣୀ' : language === 'hi' ? 'साथी २ (वधू) जन्म विवरण' : 'Partner 2 (Girl / Bride) Details')
              : t('bride_details'),
            emoji: '👩',
            accent: 'pink',
            val: bride,
            localizedVal: brideDisplayName,
            placeholderVal: getPartnerPlaceholder('bride', language),
            set: setBride,
          },
        ]).map(p => (
            <div
              key={p.who}
              className={`relative space-y-4 rounded-3xl border p-4 shadow-xl transition-colors sm:p-5 focus-within:z-40 ${
                p.accent === 'sky' ? 'border-sky-400/30 z-20' : 'border-pink-400/30 z-10'
              }`}
              style={{
                background:
                  p.accent === 'sky'
                    ? 'radial-gradient(circle at 92% 6%, rgba(56, 189, 248, 0.14), transparent 46%), linear-gradient(145deg, rgba(12, 34, 62, 0.72) 0%, rgba(13, 18, 36, 0.92) 55%, rgba(15, 23, 42, 0.88) 100%)'
                    : 'radial-gradient(circle at 92% 6%, rgba(244, 114, 182, 0.14), transparent 46%), linear-gradient(145deg, rgba(64, 16, 44, 0.68) 0%, rgba(15, 16, 36, 0.92) 55%, rgba(15, 23, 42, 0.88) 100%)',
              }}
            >
            <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border text-lg shadow-inner ${
                  p.accent === 'sky'
                    ? 'border-sky-300/25 bg-sky-400/10'
                    : 'border-pink-300/25 bg-pink-400/10'
                }`}>
                  {p.emoji}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-slate-100">{p.label}</h3>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                    {language === 'or' ? 'ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ ଦିଅନ୍ତୁ' : language === 'hi' ? 'जन्म तिथि, समय व स्थान भरें' : 'Enter real birth date, time & place'}
                  </p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
                p.accent === 'sky'
                  ? 'border-sky-400/20 bg-sky-400/10 text-sky-200'
                  : 'border-pink-400/20 bg-pink-400/10 text-pink-200'
              }`}>
                {p.who === 'groom'
                  ? (language === 'or' ? 'ବର' : language === 'hi' ? 'वर' : 'Partner 1')
                  : (language === 'or' ? 'କନ୍ୟା' : language === 'hi' ? 'वधू' : 'Partner 2')}
              </span>
            </div>
            <div className="relative space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr] gap-3">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">{t('name_label')}</label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      data-testid={p.who === 'groom' ? 'milan-groom-name-input' : 'milan-bride-name-input'}
                      value={p.val.name}
                      placeholder={p.placeholderVal}
                      maxLength={60}
                      autoComplete="off"
                      onChange={e => {
                        setIsSampleCouple(false);
                        p.set(prev => ({ ...prev, name: sanitizeName(e.target.value) }));
                      }}
                      onBlur={() => {
                        if (p.val.name.trim()) {
                          const converted = sanitizeName(cleanAndConvertSpokenName(p.val.name, targetLang));
                          if (converted && converted !== p.val.name) {
                            p.set(prev => ({ ...prev, name: converted }));
                          }
                        }
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && p.val.name.trim()) {
                          const converted = sanitizeName(cleanAndConvertSpokenName(p.val.name, targetLang));
                          if (converted && converted !== p.val.name) {
                            p.set(prev => ({ ...prev, name: converted }));
                          }
                        }
                      }}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/55 pl-3.5 pr-11 py-2.5 text-xs font-bold text-slate-100 shadow-inner outline-none transition placeholder:text-slate-500 focus:border-cosmic-gold/50 focus:ring-2 focus:ring-cosmic-gold/10"
                    />
                    <button
                      type="button"
                      data-testid={p.who === 'groom' ? 'milan-voice-name-groom-btn' : 'milan-voice-name-bride-btn'}
                      onClick={() => handleTogglePartnerVoice(p.who)}
                      title={
                        language === 'or'
                          ? 'ଫୋନ୍ ମାଇକ୍ ରେ ନାମ କୁହନ୍ତୁ — ଆପେଆପେ ଓଡ଼ିଆରେ ଲେଖାଯିବ'
                          : language === 'hi'
                          ? 'माइक पर नाम बोलें — स्वतः हिंदी में लिखा जाएगा'
                          : 'Speak name on phone mic — writes in active app language'
                      }
                      aria-label={
                        language === 'or'
                          ? 'ଭଏସ୍ ନାମ ଇନପୁଟ୍'
                          : language === 'hi'
                          ? 'माइक द्वारा नाम दर्ज करें'
                          : 'Voice Name Input'
                      }
                      className={`absolute right-1.5 p-1.5 rounded-lg border transition-all cursor-pointer ${
                        listeningPartner === p.who
                          ? 'bg-rose-500 text-white border-rose-300 animate-pulse shadow-lg'
                          : 'bg-amber-500/20 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border-amber-400/35'
                      }`}
                    >
                      {listeningPartner === p.who ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {partnerVoiceFeedback?.who === p.who && (
                    <div className="mt-1.5 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-lg px-2 py-1">
                      {partnerVoiceFeedback.text}
                    </div>
                  )}
                  {p.val.name.trim() && p.localizedVal.trim() !== p.val.name.trim() && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-amber-300/90">
                      <Sparkles className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        {language === 'or' ? 'ଓଡ଼ିଆରେ:' : language === 'hi' ? 'हिन्दी में:' : 'Display:'} <strong>{p.localizedVal}</strong>
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">
                    {language === 'or' ? 'ଗୋତ୍ର / ପ୍ରବର' : language === 'hi' ? 'गोत्र / प्रवर' : 'Gotra / Lineage'}
                  </label>
                  <select
                    value={p.val.gotra}
                    onChange={e => p.set(prev => ({ ...prev, gotra: e.target.value }))}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2.5 text-xs font-bold text-slate-100 shadow-inner outline-none transition focus:border-cosmic-gold/50 cursor-pointer"
                  >
                    {VEDIC_GOTRA_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id} className="bg-cosmic-950 text-slate-100">
                        {pick(opt.label)}
                      </option>
                    ))}
                  </select>
                  {p.val.gotra === 'custom' && (
                    <input
                      type="text"
                      value={p.val.customGotra || ''}
                      maxLength={40}
                      placeholder={language === 'or' ? 'ନିଜ ଗୋତ୍ର ଲେଖନ୍ତୁ...' : language === 'hi' ? 'अपना गोत्र लिखें...' : 'Type your Gotra...'}
                      onChange={e => p.set(prev => ({ ...prev, customGotra: sanitizeName(e.target.value) }))}
                      className="mt-1.5 w-full rounded-lg border border-amber-400/40 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 outline-none placeholder:text-slate-500 focus:border-cosmic-gold"
                    />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">{language === 'or' ? 'ଜନ୍ମ ତାରିଖ (୧୯୦୦–୨୧୫୦)' : language === 'hi' ? 'जन्म तिथि (१९००–२१५०)' : 'Birth Date (1900–2150)'}</label>
                  <MilanDatePicker value={p.val.date} onChange={v => { setIsSampleCouple(false); p.set(prev => ({ ...prev, date: v })); }} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">{language === 'or' ? 'ଜନ୍ମ ସମୟ (ଘ:ମି:ସେ • AM / PM)' : language === 'hi' ? 'जन्म समय (घं:मि:से • AM / PM)' : 'Birth Time (H:M:S • AM / PM)'}</label>
                  <MilanTimePicker value={p.val.time} onChange={v => { setIsSampleCouple(false); p.set(prev => ({ ...prev, time: v })); }} />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">{language === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ (ଗାଁ / ଜିଲ୍ଲା / ସମଗ୍ର ଭାରତ ଓ ବିଶ୍ୱ)' : language === 'hi' ? 'जन्म स्थान (गाँव / ज़िला / संपूर्ण भारत व विश्व)' : 'Birth Place (Village / District / All-India & World)'}</label>
                <MilanLocationSearch value={p.val.loc} onChange={l => { setIsSampleCouple(false); p.set(prev => ({ ...prev, loc: l, locId: l.id })); }} />
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3">
                <div className="min-w-0 rounded-xl border border-white/[0.07] bg-slate-950/35 px-1.5 py-2 text-center">
                  <div className="mb-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">{language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'Ascendant'}</div>
                  <div className="truncate text-[10px] font-bold text-cosmic-gold sm:text-[11px]">{tRashi(p.who === 'groom' ? groomChart.ascendantSign : brideChart.ascendantSign)}</div>
                  <div className="truncate text-[9px] font-mono text-slate-400">{formatSignDMS(p.who === 'groom' ? groomChart.ascendantDegree : brideChart.ascendantDegree, false, formatNumber)}</div>
                </div>
                <div className="min-w-0 rounded-xl border border-white/[0.07] bg-slate-950/35 px-1.5 py-2 text-center">
                  <div className="mb-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">{language === 'or' ? 'ଚନ୍ଦ୍ର ରାଶି' : language === 'hi' ? 'चंद्र राशि' : 'Moon Sign'}</div>
                  <div className="truncate text-[10px] font-bold text-cosmic-gold sm:text-[11px]">{tRashi(p.who === 'groom' ? result.groomMoon.sign : result.brideMoon.sign)}</div>
                  <div className="truncate text-[9px] font-mono text-slate-400">{formatSignDMS(p.who === 'groom' ? groomChart.planets.Chandra.degreeInSign : brideChart.planets.Chandra.degreeInSign, false, formatNumber)}</div>
                </div>
                <div className="min-w-0 rounded-xl border border-white/[0.07] bg-slate-950/35 px-1.5 py-2 text-center">
                  <div className="mb-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">{language === 'or' ? 'ନକ୍ଷତ୍ର ଓ ପାଦ' : language === 'hi' ? 'नक्षत्र व पाद' : 'Nakshatra'}</div>
                  <div className="truncate text-[10px] font-bold text-cosmic-gold sm:text-[11px]">{tNakshatra(p.who === 'groom' ? result.groomMoon.nakshatra : result.brideMoon.nakshatra)}</div>
                  <div className="truncate text-[9px] text-slate-400">{language === 'or' ? 'ପାଦ' : language === 'hi' ? 'पाद' : 'Pada'} {formatNumber(p.who === 'groom' ? result.groomMoon.pada : result.brideMoon.pada)}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ============ LOVE MARRIAGE, SOULMATE & PARENTS-APPROVAL 5-CARD SECTION ============ */}
      {loveAnalysis && (
        <div
          data-testid="milan-love-insights-section"
          className="rounded-3xl border border-pink-400/35 bg-gradient-to-br from-[#240b21] via-[#14112a] to-[#0f172a] p-4 sm:p-6 shadow-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-pink-400/45 bg-pink-500/20 text-pink-300 shadow-inner">
                <Heart className="h-5 w-5 fill-current" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-100">
                  {language === 'or'
                    ? 'ପ୍ରେମ ବିବାହ, ଆତ୍ମୀୟତା ଓ ମାତା-ପିତା ସମ୍ମତି ବିଶ୍ଳେଷଣ (୫ମ-୭ମ-୯ମ ଓ ଜୈମିନୀ UL/DK)'
                    : language === 'hi'
                    ? 'प्रेम विवाह, आत्मीयता एवं माता-पिता सहमति विश्लेषण (५वें-७वें-९वें भाव व जैमिनी UL/DK)'
                    : 'Love Marriage, Soulmate & Parents-Approval Insights (5th-7th-9th & Jaimini UL/DK)'}
                </h3>
                <p className="text-[11px] text-pink-200/85">
                  {language === 'or'
                    ? `ପରିବାର ସହ କଥା ହେବାର ଶ୍ରେଷ୍ଠ ସମୟ: ${pick(loveAnalysis.bestApprovalMonths)}`
                    : language === 'hi'
                    ? `परिवार से विवाह चर्चा का श्रेष्ठ समय: ${pick(loveAnalysis.bestApprovalMonths)}`
                    : `Best Window for Family / Parents Marriage Talk: ${pick(loveAnalysis.bestApprovalMonths)}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-pink-400/40 bg-pink-500/20 px-3 py-1 text-[11px] font-black text-pink-100">
                {language === 'or'
                  ? `ଆତ୍ମୀୟତା: ${formatNumber(loveAnalysis.soulmateScore)}%`
                  : language === 'hi'
                  ? `आत्मीयता: ${formatNumber(loveAnalysis.soulmateScore)}%`
                  : `Soulmate Sync: ${loveAnalysis.soulmateScore}%`}
              </span>
              <button
                type="button"
                data-testid="buy-milan-love-29-btn"
                onClick={() => {
                  setPdfEdition('love_2p');
                  setPdfTheme('rose_prem');
                  void downloadPdf();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 px-3.5 py-1.5 text-[11px] font-black text-white shadow-lg cursor-pointer hover:scale-[1.02] transition"
              >
                <Award className="w-3.5 h-3.5" />
                <span>
                  {entitlementService.getMilanPdfAccess('love_2p', milanPairKey).allowed
                    ? (language === 'or' ? '୨P ପ୍ରେମ ପ୍ରମାଣପତ୍ର PDF' : language === 'hi' ? '२P प्रेम प्रमाणपत्र PDF' : 'Download 2P Love PDF')
                    : (language === 'or' ? '₹୨୯ ପରିବାର ସମ୍ମତି PDF' : language === 'hi' ? '₹२९ परिवार सहमति PDF' : '₹29 Parents-Approval PDF')}
                </span>
              </button>
            </div>
          </div>

          {/* Parents Reassurance Positive Guidance */}
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/35 px-4 py-3 text-xs leading-relaxed text-emerald-100">
            <span className="font-black text-emerald-300 mr-1.5">
              {language === 'or' ? '💚 ଅଭିଭାବକ ଆଶ୍ୱାସନା:' : language === 'hi' ? '💚 अभिभावक आश्वासन:' : '💚 Parents & Elders Reassurance:'}
            </span>
            {pick(loveAnalysis.parentsReassurance)}
          </div>

          {/* First 2 Cards Always Free + Next 3 Cards Unlocked via Free 1-Ad or ₹29 / PRO */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {loveAnalysis.cards.slice(0, loveCardsUnlocked ? 5 : 2).map((card) => (
              <div
                key={card.id}
                className="rounded-2xl border border-pink-300/20 bg-slate-950/70 p-4 flex flex-col justify-between gap-2.5 hover:border-pink-400/45 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-pink-200 leading-snug">{pick(card.title)}</span>
                    <span className="shrink-0 rounded-full bg-pink-500/20 border border-pink-400/40 px-2.5 py-0.5 text-[11px] font-black text-amber-200">
                      {formatNumber(card.score)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 via-rose-400 to-amber-300"
                      style={{ width: `${card.score}%` }}
                    />
                  </div>
                  <p className="text-[10.5px] font-bold text-amber-300/90">{pick(card.badge)}</p>
                  <p className="text-[11px] leading-relaxed text-slate-200">{pick(card.body)}</p>
                </div>
                <div className="space-y-1 pt-2 border-t border-white/[0.08]">
                  <div className="text-[9.5px] font-semibold text-emerald-300/90">✦ {pick(card.astroBasis)}</div>
                </div>
              </div>
            ))}

            {!loveCardsUnlocked && (
              <div className="rounded-2xl border-2 border-dashed border-amber-400/45 bg-gradient-to-br from-amber-500/12 via-pink-500/12 to-slate-950/85 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                    <Lock className="w-3 h-3" />
                    {language === 'or' ? '+୩ ଗୁପ୍ତ ପ୍ରେମ ଓ ପରିବାର କାର୍ଡ' : language === 'hi' ? '+३ विशेष प्रेम व परिवार कार्ड' : '+3 Deep Love & Family Cards'}
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-100 leading-snug">
                    {language === 'or'
                      ? 'ପରିବାର ସମ୍ମତି ସମୟ • କଳହ ଶାନ୍ତି ମନ୍ତ୍ର • ବିବାହ ପର ଭାଗ୍ୟୋଦୟ'
                      : language === 'hi'
                      ? 'परिवार सहमति योग • तकरार शांति मंत्र • विवाह पश्चात् भाग्योदय'
                      : 'Parents-Approval Timing • Conflict Peace Mantra • Post-Wedding Bhagyodaya'}
                  </h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {language === 'or'
                      ? '୧ଟି ଛୋଟ ବିଜ୍ଞାପନ ଦେଖି ୨୪ ଘଣ୍ଟା ପାଇଁ ମାଗଣାରେ ଅନଲକ୍ କରନ୍ତୁ, କିମ୍ବା ₹୨୯ ପରିବାର ସମ୍ମତି PDF ନିଅନ୍ତୁ!'
                      : language === 'hi'
                      ? '१ छोटा विज्ञापन देखकर २४ घंटे के लिए बिल्कुल मुफ्त अनलॉक करें, या ₹२९ परिवार सहमति PDF लें!'
                      : 'Watch 1 short sponsored ad to unlock all 3 cards FREE for 24 hours, or get the ₹29 Certificate PDF!'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="unlock-milan-love-ad-btn"
                    onClick={() =>
                      setRewardModal({
                        open: true,
                        passKey: 'milan_love_unlock',
                        title:
                          language === 'or'
                            ? 'ସମସ୍ତ ୫ଟି ପ୍ରେମ ଓ ପରିବାର ସମ୍ମତି କାର୍ଡ ମାଗଣାରେ ଅନଲକ୍ କରନ୍ତୁ'
                            : language === 'hi'
                            ? 'सभी ५ प्रेम विवाह व परिवार सहमति कार्ड निःशुल्क अनलॉक करें'
                            : 'Unlock All 5 Love Marriage & Parents-Approval Cards Free',
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-3 py-2 text-[11px] font-black text-cosmic-950 shadow cursor-pointer hover:scale-[1.02] transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {language === 'or' ? 'ମାଗଣା ଅନଲକ୍ (୧ ବିଜ୍ଞାପନ)' : language === 'hi' ? 'मुफ्त अनलॉक (१ विज्ञापन)' : 'Unlock Free (1 Ad)'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============ INTERACTIVE DUAL KUNDALI CHAKRAS (NORTH • SOUTH • EAST | D1 • CHANDRA • D9) ============ */}
      <div className="rounded-3xl border border-cosmic-gold/25 bg-gradient-to-br from-slate-900/90 via-cosmic-900/85 to-indigo-950/70 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cosmic-gold/35 bg-cosmic-gold/15 text-cosmic-gold">
              <Grid className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-100">
                {language === 'or'
                  ? 'ବର ଓ କନ୍ୟା କୁଣ୍ଡଳୀ ଚକ୍ର ତୁଳନା (D1 • ଚନ୍ଦ୍ର • D9 ନବାଂଶ)'
                  : language === 'hi'
                  ? 'वर व वधू कुण्डली चक्र तुलना (D1 • चन्द्र • D9 नवांश)'
                  : 'Side-by-Side Kundali Chakras (D1 • Moon • D9 Navamsha)'}
              </h3>
              <p className="text-[10.5px] text-slate-400">
                {language === 'or'
                  ? 'ଉତ୍ତର-ଭାରତୀୟ ହୀରା • ଦକ୍ଷିଣ-ଭାରତୀୟ ରାଶି • ପୂର୍ବ-ଭାରତୀୟ ଚଉକା ଢାଞ୍ଚାରେ ପ୍ରକୃତ ନିରୟଣ ଗ୍ରହ ସ୍ଥିତି'
                  : language === 'hi'
                  ? 'उत्तर-भारतीय डायमंड • दक्षिण-भारतीय राशि • पूर्वी चौका शैली में वास्तविक निरयन ग्रह स्थिति'
                  : 'North Diamond • South Fixed-Rashi • East Chouka styles with 100% real sidereal placements'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* All-India Regional Chart Style Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
              {(
                [
                  { id: 'north', or: 'ଉତ୍ତର', hi: 'उत्तर', en: 'North' },
                  { id: 'south', or: 'ଦକ୍ଷିଣ', hi: 'दक्षिण', en: 'South' },
                  { id: 'east', or: 'ପୂର୍ବ', hi: 'पूर्व', en: 'East' },
                ] as const
              ).map(st => (
                <button
                  key={st.id}
                  type="button"
                  data-testid={`milan-chart-style-${st.id}`}
                  onClick={() => { setChartStyle(st.id); setChartStyleManual(true); }}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold transition cursor-pointer ${
                    chartStyle === st.id
                      ? 'bg-pink-500/25 border border-pink-400/50 text-pink-100'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st[language as 'or'] || st.en}
                </button>
              ))}
            </div>

            {/* D1 / Chandra / D9 Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'D1', or: 'ଲଗ୍ନ (D1)', hi: 'लग्न (D1)', en: 'Lagna (D1)' },
                  { id: 'Chandra', or: 'ଚନ୍ଦ୍ର ଚକ୍ର', hi: 'चन्द्र चक्र', en: 'Moon Chart' },
                  { id: 'D9', or: 'ନବାଂଶ (D9)', hi: 'नवांश (D9)', en: 'Navamsha (D9)' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChakraMode(tab.id)}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    chakraMode === tab.id
                      ? 'border-cosmic-gold bg-cosmic-gold text-cosmic-950 shadow'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-cosmic-gold/40 hover:text-white'
                  }`}
                >
                  {tab[language as 'or'] || tab.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-sky-400/20 bg-slate-950/60 p-3">
            <MilanRegionalChakraSvg
              chart={groomChart}
              title={result.groomName}
              subtitle={language === 'or' ? 'ବର କୁଣ୍ଡଳୀ' : language === 'hi' ? 'वर कुण्डली' : 'Partner 1'}
              mode={chakraMode}
              chartStyle={chartStyle}
              dark={true}
              accent="sky"
              maxHeightClass="max-h-[260px]"
            />
          </div>
          <div className="rounded-2xl border border-pink-400/20 bg-slate-950/60 p-3">
            <MilanRegionalChakraSvg
              chart={brideChart}
              title={result.brideName}
              subtitle={language === 'or' ? 'କନ୍ୟା କୁଣ୍ଡଳୀ' : language === 'hi' ? 'वधू कुण्डली' : 'Partner 2'}
              mode={chakraMode}
              chartStyle={chartStyle}
              dark={true}
              accent="pink"
              maxHeightClass="max-h-[260px]"
            />
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 px-1">
          <span>
            {language === 'or'
              ? '* = ବକ୍ରୀ ଗ୍ରହ (Retrograde) • ସୂ = ସୂର୍ଯ୍ୟ, ଚ = ଚନ୍ଦ୍ର, ମ = ମଙ୍ଗଳ, ବୁ = ବୁଧ, ଗୁ = ଗୁରୁ, ଶୁ = ଶୁକ୍ର, ଶ = ଶନି, ରା = ରାହୁ, କେ = କେତୁ'
              : language === 'hi'
              ? '* = वक्री ग्रह (Retrograde) • सू = सूर्य, चं = चन्द्र, मं = मंगल, बु = बुध, गु = गुरु, शु = शुक्र, श = शनि, रा = राहु, के = केतु'
              : '* = Retrograde planet • Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu'}
          </span>
        </div>

        {(result.navamshaCompatibility || result.kalatraAnalysis) && (
          <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            {result.navamshaCompatibility && (
              <div className="rounded-2xl border border-indigo-400/30 bg-indigo-950/35 px-3.5 py-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-500/20 border border-indigo-400/40 px-2.5 py-0.5 text-[11px] font-black text-indigo-200">
                    {language === 'or'
                      ? `D9 ନବାଂଶ ବଳ: ${formatNumber(result.navamshaCompatibility.score)}%`
                      : language === 'hi'
                      ? `D9 नवांश बल: ${formatNumber(result.navamshaCompatibility.score)}%`
                      : `D9 Navamsha Synergy: ${result.navamshaCompatibility.score}%`}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-200">
                    {pick(result.navamshaCompatibility.lagnaRelation)} · {pick(result.navamshaCompatibility.moonRelation)}
                  </span>
                </div>
                <p className="text-[11px] text-indigo-100/90">✦ {pick(result.navamshaCompatibility.note)}</p>
              </div>
            )}
            {result.kalatraAnalysis && (
              <div className="rounded-2xl border border-pink-400/30 bg-pink-950/30 px-3.5 py-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-pink-500/20 border border-pink-400/40 px-2.5 py-0.5 text-[11px] font-black text-pink-200">
                    {language === 'or'
                      ? `୭ମ କଳତ୍ର ଭାବ ବଳ: ${formatNumber(result.kalatraAnalysis.score)}%`
                      : language === 'hi'
                      ? `सप्तम कलत्र भाव बल: ${formatNumber(result.kalatraAnalysis.score)}%`
                      : `7th House Kalatra Strength: ${result.kalatraAnalysis.score}%`}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-200">
                    {pick(result.kalatraAnalysis.lordRelation)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-300">
                  <span>
                    {result.groomName}: {tRashi(result.kalatraAnalysis.groom7thSign)} ({tGraha(result.kalatraAnalysis.groom7thLord as any)} H{formatNumber(result.kalatraAnalysis.groom7thLordHouse)}) · {tGraha('Shukra')} H{formatNumber(result.kalatraAnalysis.groomVenusHouse)}
                  </span>
                  <span>
                    {result.brideName}: {tRashi(result.kalatraAnalysis.bride7thSign)} ({tGraha(result.kalatraAnalysis.bride7thLord as any)} H{formatNumber(result.kalatraAnalysis.bride7thLordHouse)}) · {tGraha('Guru')} H{formatNumber(result.kalatraAnalysis.brideJupiterHouse)}
                  </span>
                </div>
                <p className="text-[11px] text-pink-100/90">✦ {pick(result.kalatraAnalysis.note)}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============ INTERACTIVE 3D SYNASTRY COSMODROME ============ */}
      <MilanSynastry3D groomChart={groomChart} brideChart={brideChart} result={result} />

      {/* ============ 8 KOOTA CARDS ============ */}
      <div>
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-3">
          <Star className="w-4 h-4 text-cosmic-gold" />
          {language === 'or' ? 'ଅଷ୍ଟକୂଟ — ୮ ମେଳକ' : language === 'hi' ? 'अष्टकूट — ८ कूट' : 'Ashtakoot — 8 Kootas'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {result.kootas.map((k, i) => (
            <div
              key={k.key}
              className="group relative bg-cosmic-900/60 border border-cosmic-gold/20 rounded-2xl p-4 shadow-xl transition-all duration-300 hover:border-cosmic-gold/60 hover:shadow-cosmic-gold/20"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-black text-slate-100 truncate">{pick(k.name)}</span>
                  <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ${
                    k.status === 'auspicious' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : k.status === 'good' ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : k.status === 'mixed' ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                  }`}>
                    {language === 'or' ? (k.status === 'auspicious' ? 'ଶୁଭ' : k.status === 'good' ? 'ଉତ୍ତମ' : k.status === 'mixed' ? 'ମଧ୍ୟମ' : 'ଦୋଷ')
                     : language === 'hi' ? (k.status === 'auspicious' ? 'शुभ' : k.status === 'good' ? 'उत्तम' : k.status === 'mixed' ? 'मध्यम' : 'दोष')
                     : (k.status === 'auspicious' ? 'Auspicious' : k.status === 'good' ? 'Good' : k.status === 'mixed' ? 'Mixed' : 'Dosha')}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-sm font-black text-cosmic-gold">{formatNumber(k.points)}</span>
                  <span className="text-[10px] font-bold text-slate-400">/{formatNumber(k.maxPoints)}</span>
                </div>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 mb-2 overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${sevColor(k.status)}`} style={{ width: `${(k.points / k.maxPoints) * 100}%`, transition: 'width .6s ease' }} />
              </div>
              <p className="text-[11px] text-slate-300 font-semibold line-clamp-2">{pick(k.headline)}</p>
              <p className="text-[10px] text-slate-500 mt-1">{pick(k.detail)}</p>
              <span className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-cosmic-950 border border-cosmic-gold/30 flex items-center justify-center text-[10px] font-black text-cosmic-gold opacity-70 group-hover:opacity-100 transition-opacity">{formatNumber(i + 1)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ============ LIFE DOMAIN SCORES ============ */}
      <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-5 shadow-xl">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-cosmic-gold" />
          {language === 'or' ? 'ଜୀବନ କ୍ଷେତ୍ର ମେଳକ' : language === 'hi' ? 'जीवन क्षेत्र अनुकूलता' : 'Life-Domain Compatibility'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          {result.lifeDomains.map(d => {
            const Icon = domIcon[d.key] || Star;
            return (
              <div key={d.key} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-cosmic-gold/15 border border-cosmic-gold/30 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-cosmic-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-slate-200 truncate">{pick(d.label)}</span>
                    <span className="font-extrabold text-cosmic-gold">{formatNumber(d.score)}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className={`h-full rounded-full bg-gradient-to-r ${sevColor(d.score >= 70 ? 'good' : d.score >= 45 ? 'mixed' : 'dosha')}`} style={{ width: `${d.score}%`, transition: 'width .6s ease' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============ GRAPHS (SVG) ============ */}
      <MilanChartsView result={result} />

      {/* ============ DOSHA CHECKS ============ */}
      <div>
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-3">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          {language === 'or' ? 'ଦୋଷ ଯାଞ୍ଚ ଓ ପରିହାର' : language === 'hi' ? 'दोष जांच एवं परिहार' : 'Dosha & Parihara Analysis'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {result.doshaChecks.map(d => {
            const ok = !d.active || d.cancelled;
            return (
              <div key={d.key} className={`rounded-2xl p-4 border shadow-lg ${ok ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-rose-950/30 border-rose-500/40'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-black text-slate-200">{pick(d.label)}</span>
                  {ok ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
                </div>
                <p className={`text-[11px] font-bold mb-1 ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {ok ? (d.cancelled ? (language === 'or' ? 'ବାତିଳ (ଶାସ୍ତ୍ରୀୟ ପରିହାର)' : language === 'hi' ? 'निरसित (शास्त्रीय परिहार)' : 'Cancelled (Parihara)') : (language === 'or' ? 'ସ୍ଥିତି ଶୁଭ' : language === 'hi' ? 'स्थिति शुभ' : 'Clear'))
                      : (language === 'or' ? 'ସକ୍ରିୟ — ସହଜ ଉପାୟ ଉପଲବ୍ଧ' : language === 'hi' ? 'सक्रिय — सरल उपाय उपलब्ध' : 'Active — Remedy Guided')}
                </p>
                <p className="text-[10px] text-slate-400 leading-snug">{pick(d.note)}</p>
                {!ok && d.remedy && <p className="text-[10px] text-cosmic-gold mt-1.5">✦ {pick(d.remedy)}</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* ============ RAJJU / VEDHA / GOTRA / DASHA / MAHENDRA / STREE DEERGHA ============ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-4 shadow-xl">
          <h4 className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5 mb-2">
            <Orbit className="w-3.5 h-3.5" />
            {language === 'or' ? 'ରଜ୍ଜୁ ଓ ବେଧ' : language === 'hi' ? 'रज्जु एवं वेध' : 'Rajju & Vedha'}
          </h4>
          <div className="space-y-1 text-[11px] text-slate-300">
            <div>{result.groomName}: <b className="text-cosmic-gold">{pick(result.rajjuVedha.rajjuGroom)}</b></div>
            <div>{result.brideName}: <b className="text-cosmic-gold">{pick(result.rajjuVedha.rajjuBride)}</b></div>
            <p className="text-[10px] text-slate-400 mt-1">{pick(result.rajjuVedha.note)}</p>
          </div>
        </div>

        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-4 shadow-xl">
          <h4 className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5 mb-2">
            <Users className="w-3.5 h-3.5" />
            {language === 'or' ? 'ଗୋତ୍ର ଓ ତାରା' : language === 'hi' ? 'गोत्र एवं तारा' : 'Gotra & Tara'}
          </h4>
          <div className="space-y-1 text-[11px] text-slate-300">
            <div>
              {result.groomName}: <b className="text-cosmic-gold">{result.gotra.gotraGroomI18n ? pick(result.gotra.gotraGroomI18n) : result.gotra.gotraGroom}</b>
            </div>
            <div>
              {result.brideName}: <b className="text-cosmic-gold">{result.gotra.gotraBrideI18n ? pick(result.gotra.gotraBrideI18n) : result.gotra.gotraBride}</b>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">{pick(result.gotra.note)}</p>
          </div>
        </div>

        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-4 shadow-xl">
          <h4 className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5 mb-2">
            <Crown className="w-3.5 h-3.5" />
            {language === 'or' ? 'ମହେନ୍ଦ୍ର ଓ ସ୍ତ୍ରୀ-ଦୀର୍ଘ' : language === 'hi' ? 'महेन्द्र व स्त्री-दीर्घ' : 'Mahendra & Stree Deergha'}
          </h4>
          <div className="space-y-1.5 text-[11px] text-slate-300">
            {result.mahendra && (
              <div>
                <span className={result.mahendra.auspicious ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                  {language === 'or' ? 'ମହେନ୍ଦ୍ର:' : language === 'hi' ? 'महेन्द्र:' : 'Mahendra:'} {formatNumber(result.mahendra.valueText)}
                </span>
                <p className="text-[10px] text-slate-400">{pick(result.mahendra.note)}</p>
              </div>
            )}
            {result.streeDeergha && (
              <div className="pt-1 border-t border-white/[0.06]">
                <span className={result.streeDeergha.auspicious ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                  {language === 'or' ? 'ସ୍ତ୍ରୀ ଦୀର୍ଘ:' : language === 'hi' ? 'स्त्री दीर्घ:' : 'Stree Deergha:'} {formatNumber(result.streeDeergha.valueText)}
                </span>
                <p className="text-[10px] text-slate-400">{pick(result.streeDeergha.note)}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-4 shadow-xl">
          <h4 className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5 mb-2">
            <Clock className="w-3.5 h-3.5" />
            {language === 'or' ? 'ଦଶା ସମନ୍ୱୟ' : language === 'hi' ? 'दशा समन्वय' : 'Dasha Sync'}
          </h4>
          <div className="space-y-1 text-[11px] text-slate-300">
            <div>{result.groomName}: <b className="text-cosmic-gold">{tGraha(result.dashaSync.groomDasha as any)}</b></div>
            <div>{result.brideName}: <b className="text-cosmic-gold">{tGraha(result.dashaSync.brideDasha as any)}</b></div>
            <p className="text-[10px] text-slate-400 mt-1">{pick(result.dashaSync.note)}</p>
            {result.dashaSync.nextTransitions.length > 0 && (
              <div className="pt-1 text-[9.5px] text-amber-200/80 space-y-0.5 border-t border-white/[0.06]">
                {result.dashaSync.nextTransitions.map((tr, i) => (
                  <div key={i}>
                    {tr.who === 'groom' ? result.groomName : result.brideName}: {formatNumber(tr.date)} → {tGraha(tr.to as any)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============ PARTNER 9-PLANET SIDEREAL SNAPSHOTS ============ */}
      {result.groomSummary && result.brideSummary && (
        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-4 sm:p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-3">
            <ScrollText className="w-4 h-4 text-cosmic-gold" />
            {language === 'or' ? 'ବର ଓ କନ୍ୟାଙ୍କ ନବଗ୍ରହ ନିରୟଣ ସ୍ଫୁଟ' : language === 'hi' ? 'वर व वधू के नवग्रह निरयन स्पष्ट' : 'Partner 9-Planet Sidereal Chart Summary'}
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              { name: result.groomName, summary: result.groomSummary, accent: 'border-sky-400/20 bg-sky-950/20' },
              { name: result.brideName, summary: result.brideSummary, accent: 'border-pink-400/20 bg-pink-950/20' },
            ].map((side, sIdx) => (
              <div key={sIdx} className={`rounded-xl border p-3 ${side.accent}`}>
                <div className="flex items-center justify-between gap-2 mb-2 text-xs font-extrabold text-slate-100">
                  <span>{sIdx === 0 ? '👨' : '👩'} {side.name} • {tRashi(side.summary.lagnaSign)}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    !side.summary.manglikActive || side.summary.manglikCancelled
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                  }`}>
                    {!side.summary.manglikActive
                      ? (language === 'or' ? 'ଅମାଙ୍ଗଳିକ' : language === 'hi' ? 'अमांगलिक' : 'Non-Manglik')
                      : side.summary.manglikCancelled
                      ? (language === 'or' ? 'ମାଙ୍ଗଳିକ ଭଙ୍ଗ' : language === 'hi' ? 'मांगलिक भंग' : 'Manglik Cancelled')
                      : (language === 'or' ? 'ମାଙ୍ଗଳିକ' : language === 'hi' ? 'मांगलिक' : 'Manglik')}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                  {side.summary.planets.map(pl => {
                    const digCol =
                      pl.dignity === 'Exalted' || pl.dignity === 'Moolatrikona'
                        ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
                        : pl.dignity === 'Own'
                        ? 'text-sky-300 bg-sky-500/15 border-sky-500/30'
                        : pl.dignity === 'Debilitated'
                        ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                        : '';
                    const digText =
                      pl.dignity === 'Exalted' ? (language === 'or' ? 'ଉଚ୍ଚ' : language === 'hi' ? 'उच्च' : 'Exalt')
                      : pl.dignity === 'Moolatrikona' ? (language === 'or' ? 'ମୂଳ' : language === 'hi' ? 'मूल' : 'Moola')
                      : pl.dignity === 'Own' ? (language === 'or' ? 'ସ୍ୱ' : language === 'hi' ? 'स्व' : 'Own')
                      : pl.dignity === 'Debilitated' ? (language === 'or' ? 'ନୀଚ' : language === 'hi' ? 'नीच' : 'Debil')
                      : '';
                    return (
                      <div key={pl.planet} className="rounded-lg bg-slate-950/65 border border-white/[0.08] px-2 py-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-cosmic-gold truncate">
                            {tGraha(pl.planet as any)}
                            {pl.isRetrograde ? <span className="text-rose-400 ml-0.5" title="Retrograde">*</span> : null}
                          </span>
                          {digText ? (
                            <span className={`text-[8.5px] font-black px-1 py-0.2 rounded border shrink-0 ${digCol}`}>{digText}</span>
                          ) : (
                            <span className="text-[8.5px] text-slate-400 font-mono shrink-0">H{formatNumber(pl.house)}</span>
                          )}
                        </div>
                        <div className="text-slate-200 truncate">{tRashi(pl.sign)} {formatNumber(pl.degreeInSign.toFixed(1))}°</div>
                        <div className="text-slate-400 truncate">
                          {tNakshatra(pl.nakshatra)}-{formatNumber(pl.pada)}
                          {pl.navamshaSign ? ` · D9 ${tRashi(pl.navamshaSign).split(' ')[0]}` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============ POST-MARRIAGE MARRIED LIFE FORECAST (DAMPATYA JIBANA PHALA) ============ */}
      {result.dampatyaForecast && (
        <div className="rounded-3xl border border-cosmic-gold/30 bg-gradient-to-br from-[#13122b] via-[#0d1328] to-[#1a1026] p-4 sm:p-6 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-pink-400/40 bg-gradient-to-br from-pink-500/20 to-amber-500/20 text-pink-300 shadow-inner">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-100">
                  {language === 'or'
                    ? 'ବିବାହ ପରବର୍ତ୍ତୀ ଦାମ୍ପତ୍ୟ ଜୀବନ ଫଳାଫଳ (ସମ୍ପୂର୍ଣ୍ଣ ବୈଦିକ ପୂର୍ବାନୁମାନ)'
                    : language === 'hi'
                    ? 'विवाह के पश्चात् दांपत्य जीवन फल (वास्तविक वैदिक भविष्यफल)'
                    : 'Post-Marriage Married Life Forecast (Dampatya Jibana Phala)'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {language === 'or'
                    ? `${result.groomName} ଓ ${result.brideName}ଙ୍କ ପ୍ରକୃତ D1, D9 ନବାଂଶ, ୭ମ-୨ୟ-୫ମ-୧୧ଶ ଭାବ ଓ ବିଂଶୋତ୍ତରୀ ଦଶା ଆଧାରିତ`
                    : language === 'hi'
                    ? `${result.groomName} एवं ${result.brideName} की वास्तविक D1, D9 नवांश, ७वें-२रे-५वें-११वें भाव व विंशोत्तरी दशा पर आधारित`
                    : `Derived mathematically from both D1, D9 Navamsha, 2nd/5th/7th/11th houses & real Vimshottari Mahadasha`}
                </p>
              </div>
            </div>
            <span className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wide text-cosmic-950 bg-gradient-to-r ${sevColor(result.dampatyaForecast.overallTone)} shadow`}>
              {result.dampatyaForecast.overallTone === 'auspicious'
                ? (language === 'or' ? 'ଅତ୍ୟନ୍ତ ସୁଖମୟ ଦାମ୍ପତ୍ୟ' : language === 'hi' ? 'अत्यंत सुखमय दांपत्य' : 'Blissful Married Life')
                : result.dampatyaForecast.overallTone === 'good'
                ? (language === 'or' ? 'ସୁଖଦ ଓ ସ୍ଥିର ଦାମ୍ପତ୍ୟ' : language === 'hi' ? 'सुखद व स्थिर दांपत्य' : 'Harmonious & Stable')
                : result.dampatyaForecast.overallTone === 'mixed'
                ? (language === 'or' ? 'ସନ୍ତୁଳିତ (ଉପାୟ ସହ ଶୁଭ)' : language === 'hi' ? 'संतुलित (उपाय सहित शुभ)' : 'Balanced (Strong with Care)')
                : (language === 'or' ? 'ବିଶେଷ ଶାନ୍ତି ଓ ଯତ୍ନ ଆବଶ୍ୟକ' : language === 'hi' ? 'विशेष शांति व देखभाल आवश्यक' : 'Needs Shastric Parihara')}
            </span>
          </div>

          <p className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-xs leading-relaxed text-amber-100/95">
            ✦ {pick(result.dampatyaForecast.summary)}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {result.dampatyaForecast.pillars.map((pillar) => (
              <div
                key={pillar.key}
                className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 flex flex-col justify-between gap-2 hover:border-cosmic-gold/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <span className="text-[11px] font-extrabold text-slate-100 leading-tight">{pick(pillar.title)}</span>
                    <span className="shrink-0 text-xs font-black text-cosmic-gold font-mono">{formatNumber(pillar.score)}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${sevColor(pillar.rating)}`}
                      style={{ width: `${pillar.score}%` }}
                    />
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-slate-300">{pick(pillar.prediction)}</p>
                </div>
                <div className="pt-2 border-t border-white/[0.06] text-[9.5px] font-semibold text-amber-300/80">
                  {pick(pillar.astroBasis)}
                </div>
              </div>
            ))}
          </div>

          {result.dampatyaForecast.timelinePhases.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-cosmic-gold">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {language === 'or'
                    ? 'ବିବାହ ପରବର୍ତ୍ତୀ ପ୍ରକୃତ ବିଂଶୋତ୍ତରୀ ମହାଦଶା କାଳଚକ୍ର (ବର ଓ କନ୍ୟା)'
                    : language === 'hi'
                    ? 'विवाह उपरांत वास्तविक विंशोत्तरी महादशा कालचक्र (वर व वधू)'
                    : 'Post-Marriage Real Vimshottari Mahadasha Timeline'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {result.dampatyaForecast.timelinePhases.map((ph, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-indigo-400/25 bg-indigo-950/35 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-amber-300">{pick(ph.periodLabel)}</span>
                      <span className="rounded-md border border-white/15 bg-slate-950/70 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-200">
                        {formatNumber(ph.yearsRange)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="rounded-md bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 text-sky-200 font-bold">
                        {result.groomName}: {tGraha(ph.groomPlanet as any)}
                      </span>
                      <span className="rounded-md bg-pink-500/15 border border-pink-400/30 px-2 py-0.5 text-pink-200 font-bold">
                        {result.brideName}: {tGraha(ph.bridePlanet as any)}
                      </span>
                    </div>
                    <p className="text-[10.5px] leading-relaxed text-slate-300">{pick(ph.outlook)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============ SHASTRIYA DOSHA-NIVARAN & HARMONY UPAYA PROTOCOL ============ */}
      {result.shastricUpayaPlan && (
        <div
          className={`rounded-3xl border p-4 sm:p-6 shadow-2xl space-y-4 ${
            result.shastricUpayaPlan.needsSpecialParihara
              ? 'border-amber-400/45 bg-gradient-to-br from-[#23140b] via-[#171124] to-[#0f172a]'
              : 'border-emerald-400/35 bg-gradient-to-br from-[#0b1f1a] via-[#0e1526] to-[#111827]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border shadow-inner ${
                  result.shastricUpayaPlan.needsSpecialParihara
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                    : 'border-emerald-400/45 bg-emerald-500/20 text-emerald-300'
                }`}
              >
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-100">
                  {language === 'or'
                    ? 'ଶାସ୍ତ୍ରସମ୍ମତ ଦୋଷ ନିବାରଣ ଓ ଦାମ୍ପତ୍ୟ ସୁଖ ବିଧି (ପରିହାର ପ୍ରୋଟୋକଲ୍)'
                    : language === 'hi'
                    ? 'शास्त्रसम्मत दोष निवारण एवं दांपत्य सुख उपाय (परिहार विधि)'
                    : 'Shastriya Dosha-Nivaran & Marital Harmony Protocol'}
                </h3>
                <p className="text-[11px] text-slate-300/90 mt-0.5">{pick(result.shastricUpayaPlan.headline)}</p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${
                result.shastricUpayaPlan.needsSpecialParihara
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {result.shastricUpayaPlan.needsSpecialParihara
                ? (language === 'or' ? 'ବିଶେଷ ଶାନ୍ତି ବିଧି ସକ୍ରିୟ' : language === 'hi' ? 'विशेष शांति विधि सक्रिय' : 'Parihara Protocol Active')
                : (language === 'or' ? 'ମଙ୍ଗଳ ଆଶୀର୍ବାଦ ବିଧି' : language === 'hi' ? 'मंगल आशीर्वाद विधि' : 'Auspicious Blessing Rituals')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {result.shastricUpayaPlan.items.map((item) => {
              const badgeCls =
                item.priority === 'essential'
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : item.priority === 'recommended'
                  ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
              const badgeText =
                item.priority === 'essential'
                  ? (language === 'or' ? 'ଅତ୍ୟାବଶ୍ୟକ' : language === 'hi' ? 'अत्यावश्यक' : 'Essential')
                  : item.priority === 'recommended'
                  ? (language === 'or' ? 'ପରାମର୍ଶିତ' : language === 'hi' ? 'परामर्शित' : 'Recommended')
                  : (language === 'or' ? 'ଶୁଭ ବିଧି' : language === 'hi' ? 'शुभ विधि' : 'Blessing');
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-slate-950/65 p-4 space-y-2 hover:border-cosmic-gold/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-black text-amber-200 leading-snug">✦ {pick(item.title)}</h4>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-black ${badgeCls}`}>
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-200">{pick(item.ritual)}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                    <span className="rounded-lg bg-white/[0.06] border border-white/10 px-2 py-0.5 text-sky-200 font-semibold">
                      ⏱ {pick(item.timing)}
                    </span>
                    <span className="rounded-lg bg-amber-500/10 border border-amber-400/25 px-2 py-0.5 text-amber-300 font-semibold">
                      📜 {pick(item.shastraRef)}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-emerald-300/95 pt-1 border-t border-white/[0.06]">
                    ✓ {pick(item.benefit)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============ MUHURTA + QUICK SUMMARY REMEDIES ============ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-3"><CalendarDays className="w-4 h-4 text-cosmic-gold" />{language === 'or' ? 'ମୁହୂର୍ତ୍ତ ମାର୍ଗଦର୍ଶନ' : language === 'hi' ? 'मुहूर्त मार्गदर्शन' : 'Muhurta Guidance'}</h3>
          <div className="space-y-2 text-[11px] text-slate-300">
            <p className="bg-cosmic-950/50 p-2.5 rounded-xl border border-slate-800">✦ {pick(result.muhurta.seasonNote)}</p>
            <p className="bg-cosmic-950/50 p-2.5 rounded-xl border border-slate-800">✦ {pick(result.muhurta.classicalDates)}</p>
            {result.muhurta.upcomingVivahaDates && result.muhurta.upcomingVivahaDates.length > 0 && (
              <div className="pt-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cosmic-gold/90 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {language === 'or'
                    ? 'ଆଗାମୀ ଶୁଭ ବିବାହ ମୁହୂର୍ତ୍ତ (ପଞ୍ଜିକା + ତାରା-ଚନ୍ଦ୍ରବଳ)'
                    : language === 'hi'
                    ? 'आगामी शुभ विवाह मुहूर्त (पंचांग + तारा-चंद्रबल)'
                    : 'Upcoming Auspicious Vivaha Muhurtas (Ephemeris + Tara Bala)'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.muhurta.upcomingVivahaDates.slice(0, 6).map((m) => (
                    <div
                      key={m.dateIso}
                      className="rounded-xl bg-cosmic-950/75 border border-emerald-500/25 px-3 py-2 flex flex-col gap-1 hover:border-cosmic-gold/45 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-slate-100 text-[11px] truncate">
                          {pick(m.displayDate)} <span className="text-slate-400 font-normal">({pick(m.weekday)})</span>
                        </div>
                        <span className="shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          {formatNumber(m.auspiciousScore)}%
                        </span>
                      </div>
                      <div className="text-[10px] text-amber-200/90 truncate">
                        {pick(m.tithi)} • {tNakshatra(m.nakshatra)}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        {result.groomName}: <span className="text-slate-200">{pick(m.groomTara)}</span> · {result.brideName}: <span className="text-slate-200">{pick(m.brideTara)}</span>
                      </div>
                      {m.purityTag && (
                        <div className="text-[8.5px] font-bold text-emerald-300/90 truncate">✓ {pick(m.purityTag)}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.muhurta.dashaSandhiWarnings.map((w, i) => (
              <p key={i} className="bg-amber-950/40 p-2.5 rounded-xl border border-amber-500/30 text-amber-200">⚠ {pick(w)}</p>
            ))}
          </div>
        </div>
        <div className="bg-cosmic-900/60 border border-cosmic-gold/25 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-3"><CheckCircle className="w-4 h-4 text-emerald-400" />{t('remedies')}</h3>
          <ul className="space-y-2 text-xs text-slate-300">
            {result.remedies.map((r, i) => (
              <li key={i} className="flex items-start gap-2 bg-cosmic-950/40 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-cosmic-gold">✦</span><span>{pick(r)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ============ PRINT PREVIEW MODAL (portal) ============ */}
      {isPrintOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="milan-print-overlay odia-print-modal-overlay fixed inset-0 z-[9999] flex flex-col bg-black/90"
          onClick={(e) => { if (e.target === e.currentTarget) setIsPrintOpen(false); }}
        >
          <div className="print:hidden shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-cosmic-gold/30 bg-gradient-to-r from-cosmic-950 via-cosmic-900 to-cosmic-950 shadow-2xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cosmic-gold/20 border border-cosmic-gold/50 flex items-center justify-center text-cosmic-gold shadow-lg shrink-0"><Printer className="w-5 h-5" /></div>
              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-black text-slate-100 font-serif truncate">
                  {language === 'or' ? 'ମିଳନ ପ୍ରିଣ୍ଟ ପୂର୍ବାବଲୋକନ' : language === 'hi' ? 'मिलन प्रिंट पूर्वावलोकन' : 'Milan Print & PDF Studio'}
                  <span className="hidden sm:inline text-[10px] px-2 py-0.5 rounded-full bg-cosmic-gold text-cosmic-950 font-sans font-black uppercase tracking-wider ml-2">
                    A4 · {formatNumber(editionPageCount)}P
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400 truncate">
                  {language === 'or'
                    ? '୪ ରାଜକୀୟ ରଙ୍ଗ • ୩ ସଂସ୍କରଣ (୧P ମାଗଣା / ୨P ପ୍ରେମ ₹୨୯ / ୪P ଗ୍ରନ୍ଥ ₹୭୯) • ସ୍କାନ୍-ଯୋଗ୍ୟ QR ସହ'
                    : language === 'hi'
                    ? '४ शाही रंग • ३ संस्करण (१P मुफ्त / २P प्रेम ₹२९ / ४P ग्रंथ ₹७९) • स्कैन-योग्य QR सहित'
                    : '4 Royal Themes • 3 Editions (1P Free Ad / 2P Love ₹29 / 4P Grantha ₹79) • Scannable QR'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={downloadPdf}
                disabled={pdfBusy !== 'none'}
                className="flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-cosmic-gold to-yellow-400 text-cosmic-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg hover:scale-[1.02] transition-all disabled:opacity-60"
              >
                {pdfBusy === 'download' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-cosmic-950" />
                ) : (
                  <Download className="w-4 h-4 text-cosmic-950" />
                )}
                <span>
                  {pdfBusy === 'download'
                    ? (language === 'or' ? 'ତିଆରି ହେଉଛି...' : language === 'hi' ? 'बन रहा है...' : 'Building...')
                    : (language === 'or' ? 'PDF ଡାଉନଲୋଡ୍' : language === 'hi' ? 'PDF डाउनलोड' : 'Download PDF')}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/15 font-bold">A4 · {formatNumber(editionPageCount)}P</span>
              </button>

              <button
                type="button"
                onClick={executePrint}
                className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-cosmic-gold/40 text-slate-100 font-bold text-xs sm:text-sm cursor-pointer shadow-lg"
              >
                <Printer className="w-4 h-4 text-cosmic-gold" />
                <span>{language === 'or' ? 'ପ୍ରିଣ୍ଟ' : language === 'hi' ? 'प्रिंट' : 'Print'}</span>
              </button>

              <button
                type="button"
                onClick={() => sharePdfVia('native')}
                disabled={pdfBusy !== 'none'}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-emerald-500/40 text-slate-200 text-xs font-bold hover:bg-white/10 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">
                  {language === 'or' ? 'ସେୟାର PDF' : language === 'hi' ? 'शेयर PDF' : 'Share PDF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsPrintOpen(false)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer border border-slate-700/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Edition + Theme + Page + Zoom Toolbar inside Print Preview */}
          <div className="print:hidden shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 border-b border-white/[0.08] bg-cosmic-950/90">
            <div className="flex items-center gap-1.5 flex-wrap">
              {editionTabs.map(ed => (
                <button
                  key={ed.id}
                  type="button"
                  onClick={() => {
                    setPdfEdition(ed.id);
                    setPreviewPage(0);
                    if (ed.id === 'love_2p') setPdfTheme('rose_prem');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                    pdfEdition === ed.id
                      ? 'bg-pink-500/25 text-pink-100 border-pink-400/50'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {pick(ed.badge)}
                </button>
              ))}
              <span className="text-slate-600 mx-1">|</span>
              {availablePageTabs.map(pg => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setPreviewPage(pg)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                    previewPage === pg
                      ? 'bg-cosmic-gold text-cosmic-950 border-cosmic-gold shadow'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {pg === 0
                    ? (language === 'or' ? `ସମସ୍ତ (${formatNumber(editionPageCount)}P)` : language === 'hi' ? `सभी (${formatNumber(editionPageCount)}P)` : `All (${editionPageCount}P)`)
                    : (language === 'or' ? `ପୃଷ୍ଠା ${formatNumber(pg)}` : language === 'hi' ? `पृष्ठ ${formatNumber(pg)}` : `Page ${pg}`)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {PDF_THEME_SWATCHES.map(sw => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setPdfTheme(sw.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold border cursor-pointer ${
                    pdfTheme === sw.id
                      ? 'border-cosmic-gold bg-cosmic-gold/20 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${sw.dot}`} />
                  <span className="hidden md:inline">{pick(sw.label)}</span>
                </button>
              ))}
              <ZoomIn className="w-3.5 h-3.5 text-cosmic-gold ml-1" />
              {([0.45, 0.75, 0.9, 1] as const).map(z => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setPreviewZoom(z)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                    previewZoom === z
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {formatNumber(Math.round(z * 100))}%
                </button>
              ))}
            </div>
          </div>

          <div className="odia-print-inner-scroll flex-1 overflow-auto custom-scrollbar bg-slate-800/40 px-2 sm:px-6 py-4">
            <div
              className="odia-preview-scale-box mx-auto origin-top transition-transform duration-200 print:!transform-none"
              style={{ width: '794px', transform: previewZoom !== 1 ? `scale(${previewZoom})` : undefined }}
            >
              <div className="milan-print-sheet w-[794px] mx-auto">
                <MilanPrintSheet
                  result={result}
                  groomLagna={groomLagnaLabel}
                  brideLagna={brideLagnaLabel}
                  groomBirth={groomBirthLabel}
                  brideBirth={brideBirthLabel}
                  groomCity={groomCityDisplay}
                  brideCity={brideCityDisplay}
                  groomCoordinates={formatCoordinates(groom.loc)}
                  brideCoordinates={formatCoordinates(bride.loc)}
                  groomChart={groomChart}
                  brideChart={brideChart}
                  previewMode={true}
                  activePageFilter={previewPage}
                  pdfTheme={pdfTheme}
                  edition={pdfEdition}
                  chartStyle={chartStyle}
                  watermark={currentPdfAccess.watermark}
                />
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      </div>

      {/* ============ VIRAL WHATSAPP / INSTAGRAM COUPLE SOULMATE CARD MODAL ============ */}
      <ViralMilanCardModal
        open={isViralCardOpen}
        onClose={() => setIsViralCardOpen(false)}
        result={result}
        isLoveMode={matchMode === 'love'}
        onOpenWeddingStudio={() => {
          setIsViralCardOpen(false);
          setIsWeddingStudioOpen(true);
        }}
      />

      {/* ============ ROYAL WEDDING & RING CEREMONY CARDS + 9:16 3D VIDEO STUDIO ============ */}
      <WeddingInviteStudioModal
        open={isWeddingStudioOpen}
        onClose={() => setIsWeddingStudioOpen(false)}
        result={result}
        pairKey={milanPairKey}
        groomCity={groomCityDisplay}
        brideCity={brideCityDisplay}
        stateEn={groom.loc.state?.en || inferStateFromLocation(groom.loc)}
      />

      {/* ============ OPT-IN REWARDED VIDEO AD UNLOCK MODAL ============ */}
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

      {/* ============ LAZY OFF-SCREEN PRINT SHEET (Mounted ONLY during PDF capture -> 0ms typing lag!) ============ */}
      {portalMounted && offscreenRenderActive && createPortal(
        <div
          id="milan-offscreen-print-wrapper"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            height: 'auto',
            overflow: 'visible',
            pointerEvents: 'none',
            zIndex: -9999,
          }}
          aria-hidden="true"
        >
          <div
            id="milan-offscreen-print-container"
            style={{
              width: '794px',
              background: '#ffffff',
              opacity: 1,
            }}
          >
            <div className="milan-print-sheet w-[794px]">
              <MilanPrintSheet
                result={result}
                groomLagna={groomLagnaLabel}
                brideLagna={brideLagnaLabel}
                groomBirth={groomBirthLabel}
                brideBirth={brideBirthLabel}
                groomCity={groomCityDisplay}
                brideCity={brideCityDisplay}
                groomCoordinates={formatCoordinates(groom.loc)}
                brideCoordinates={formatCoordinates(bride.loc)}
                groomChart={groomChart}
                brideChart={brideChart}
                pdfTheme={pdfTheme}
                edition={pdfEdition}
                chartStyle={chartStyle}
                watermark={currentPdfAccess.watermark}
              />
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ============ NATIVE BROWSER PRINT SHEET (Uses deferredResult so typing is always 60FPS instant!) ============ */}
      <div className="hidden print:block odia-print-sheet milan-print-sheet w-full">
        <MilanPrintSheet
          result={deferredResult}
          groomLagna={groomLagnaLabel}
          brideLagna={brideLagnaLabel}
          groomBirth={groomBirthLabel}
          brideBirth={brideBirthLabel}
          groomCity={groomCityDisplay}
          brideCity={brideCityDisplay}
          groomCoordinates={formatCoordinates(groom.loc)}
          brideCoordinates={formatCoordinates(bride.loc)}
          groomChart={groomChart}
          brideChart={brideChart}
          pdfTheme={pdfTheme}
          edition={pdfEdition}
          chartStyle={chartStyle}
          watermark={currentPdfAccess.watermark}
        />
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[99999] bg-cosmic-950/95 border-2 border-cosmic-gold text-slate-100 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-bottom-2 duration-200 max-w-md">
          <Sparkles className="w-4 h-4 text-cosmic-gold shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
};
