// ============================================================================
//  DIGITAL MALA 108 — SACRED VEDIC SADHANA STUDIO & TELEPROMPTER
// ============================================================================
//  • 34 Authentic Vedic Mantras, Chalisas, Stotras & Personal Guru Mantras
//  • 6 Sacred SVG Mala Skins (Rudraksha & Tulasi Free; Sphatika, Kamal Gatta,
//    Rakta-Chandan, Imperial Navaratna via Opt-In Ad / ₹29 Sadhana Pass / PRO)
//  • Offline WebAudio Sanctuary (Tactile Bead Click, 432Hz Bell, 136.1Hz Om,
//    Mic Voice Recorder & 108× Auto-Looper)
//  • Live Desha-Kala Sankalpa (36 States), Sunrise-Exact Hora & Kundali Sync
//  • Eyes-Closed Fullscreen Tap Pad + Anushthana Tracker + A4 Certificate PDF
// ============================================================================

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useI18n, NAKSHATRA_MAP, TITHI_NAME_MAP } from '../../localization/i18n';
import { toOdiaScript } from '../../localization/odiaTranslit';
import confetti from 'canvas-confetti';
import {
  RotateCcw, Sparkles, ChevronRight, Flame, Clock,
  CircleDot, BookOpen, Compass, Wind, Play, Pause,
  ShieldCheck, Sparkle, Award, Layers, ScrollText, Gauge,
  Lock, Volume2, Mic, Eye, MessageCircle, FileText, MapPin, X,
} from 'lucide-react';
import {
  MANTRA_LIBRARY,
  MANTRA_CATEGORY_ORDER,
  getMantrasByCategory,
  getMantraById,
} from '../../core/japa/mantra_library';
import { CATEGORY_LABELS } from '../../core/japa/mantra_types';
import type { Mantra, MantraCategory, MantraVerse } from '../../core/japa/mantra_types';
import { computeMantraCycleTiming } from '../../core/japa/mantra_verses_data';
import {
  recommendMantrasForToday,
  computeCurrentHoraSignal,
  nakshatraLord,
} from '../../core/japa/mantra_recommender';
import type { TodayAstroSignals } from '../../core/japa/mantra_recommender';
import {
  calculateNavagrahaSputa,
  calculateOdiaCalendarDay,
  generateVedicSankalpa,
  inferStateFromLocation,
} from '../../core/panjika/odia_calendar_engine';
import {
  LOCATION_CHANGED_EVENT,
  getRepresentativeLocationForState,
  getSavedUserLocation,
} from '../../core/geo/mobileLocationService';
import { audioSynth } from '../../core/audio/meditation_synthesizer';
import { JapaAudioEngine } from '../../core/japa/japa_audio_engine';
import { getCustomAudio, type CustomAudioLoaded } from '../../core/japa/custom_audio_storage';
import { MantraAudioCutterModal } from './MantraAudioCutterModal';
import {
  FREE_MALA_SKIN_IDS,
  VEDIC_MALA_SKINS,
  getMalaSkinById,
  type MalaSkinId,
} from '../../core/japa/vedicMalaSkins';
import {
  type AnushthanaVow,
  type CustomGuruMantraRecord,
  computeJapaStreakDays,
  customRecordToMantra,
  formatLocalDateKey,
  loadAnushthanaVows,
  loadCustomGuruMantras,
  loadJapaDailyHistory,
  recordDailyJapaHistory,
  saveAnushthanaVows,
  saveCustomGuruMantras,
} from '../../core/japa/anushthanaEngine';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { AnushthanaPanel } from './AnushthanaPanel';
import { ViralJapaCardModal } from './ViralJapaCardModal';
import { JapaCertificateModal } from './JapaCertificateModal';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { parseDateTimeWithTimezone } from '../../core/jataka/kundali_engine';
import type { PlanetName } from '../../types/jataka';

const TOTAL_BEADS_RING = 108;
const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0] as const;
const BUFFER_OPTIONS = [0, 3, 5, 8] as const;
const TARGET_OPTIONS = [11, 21, 27, 54, 108, 1008] as const;

interface BeadCoord {
  index: number;
  cx: string;
  cy: string;
  isQuarterMarker: boolean;
}

const RING_BEADS: BeadCoord[] = Array.from({ length: TOTAL_BEADS_RING }, (_, i) => {
  const angle = -Math.PI / 2 + ((i + 1) / (TOTAL_BEADS_RING + 1)) * 2 * Math.PI;
  const r = 156;
  const cx = 180 + r * Math.cos(angle);
  const cy = 180 + r * Math.sin(angle);
  const stepNum = i + 1;
  return {
    index: i,
    cx: cx.toFixed(2),
    cy: cy.toFixed(2),
    isQuarterMarker: stepNum % 27 === 0 || stepNum === 54 || stepNum === 108,
  };
});

function readInt(key: string, fallback: number): number {
  try {
    if (typeof localStorage !== 'undefined') {
      const v = parseInt(localStorage.getItem(key) || '', 10);
      if (!Number.isNaN(v) && v >= 0) return v;
    }
  } catch {
    /* ignore storage errors */
  }
  return fallback;
}

function readStr(key: string, fallback = ''): string {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key) ?? fallback;
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

function isMultiVerseByDefault(m: Mantra): boolean {
  return m.category === 'stotra' || m.id === 'suktam-shrisuktam' || m.id === 'suktam-purusha';
}

const KIND_STYLE: Record<string, string> = {
  nakshatra: 'border-violet-400/45 bg-gradient-to-br from-violet-950/60 to-cosmic-950/90 hover:border-violet-300/70',
  vara: 'border-amber-400/45 bg-gradient-to-br from-amber-950/50 to-cosmic-950/90 hover:border-amber-300/70',
  hora: 'border-cyan-400/45 bg-gradient-to-br from-cyan-950/50 to-cosmic-950/90 hover:border-cyan-300/70',
  sadhana: 'border-emerald-400/45 bg-gradient-to-br from-emerald-950/50 to-cosmic-950/90 hover:border-emerald-300/70',
};
const KIND_EMOJI: Record<string, string> = {
  nakshatra: '🌙',
  vara: '☀️',
  hora: '⏳',
  sadhana: '🪷',
};

export const DigitalMala108: React.FC<{ initialMantraId?: string }> = ({ initialMantraId }) => {
  const { t, language, formatNumber } = useI18n();
  const commerce = useCommerce();
  const lang3 = language as 'or' | 'hi' | 'en';
  const tr = useCallback(
    (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText,
    [language]
  );

  // --- Location & Clock Sync (36 States / 778 Districts + Live Hora refresh) -
  const [locationVersion, setLocationVersion] = useState(0);
  const [minuteTick, setMinuteTick] = useState(() => Math.floor(Date.now() / 60000));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const onLocChange = () => setLocationVersion(v => v + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, onLocChange);
    return () => {
      try {
        window.removeEventListener(LOCATION_CHANGED_EVENT, onLocChange);
      } catch {
        /* ignore */
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const iv = window.setInterval(() => setMinuteTick(Math.floor(Date.now() / 60000)), 60000);
    return () => window.clearInterval(iv);
  }, []);

  const activeCity = useMemo(() => {
    const saved = getSavedUserLocation();
    if (saved) return saved;
    const fallbackState = language === 'or' ? 'Odisha' : 'Delhi';
    return getRepresentativeLocationForState(fallbackState);
  }, [locationVersion, language]);

  const activeStateEn = useMemo(() => inferStateFromLocation(activeCity), [activeCity]);
  const activeCityLabel = useMemo(() => {
    if (language === 'or') return activeCity.nameOr || activeCity.nameEn;
    if (language === 'hi') return activeCity.nameHi || activeCity.nameEn;
    return activeCity.nameEn;
  }, [activeCity, language]);

  // --- Custom Guru Mantras, Anushthana Vows & Skins -------------------------
  const [customMantras, setCustomMantras] = useState<CustomGuruMantraRecord[]>(loadCustomGuruMantras);
  const [vows, setVows] = useState<AnushthanaVow[]>(loadAnushthanaVows);
  const [dailyHistory, setDailyHistory] = useState<Record<string, number>>(loadJapaDailyHistory);

  const [selectedSkinId, setSelectedSkinId] = useState<MalaSkinId>(() => {
    const stored = readStr('divyajyoti_mala_skin_v1', 'rudraksha') as MalaSkinId;
    return entitlementService.canUseMalaSkin(stored, FREE_MALA_SKIN_IDS) ? stored : 'rudraksha';
  });

  // --- Devotee Sankalpa Name & Gotra (Auto-sync with Kundali Vault[0]) ------
  const vaultPrimary = commerce.vault?.[0] || null;
  const [devoteeName, setDevoteeName] = useState<string>(() =>
    readStr('divyajyoti_sankalpa_name_v1', vaultPrimary?.nativeName || '')
  );
  const [devoteeGotra, setDevoteeGotra] = useState<string>(() =>
    readStr('divyajyoti_sankalpa_gotra_v1', '')
  );
  const [sankalpaExpanded, setSankalpaExpanded] = useState<boolean>(false);

  // --- Selection & Teleprompter State ---------------------------------------
  const [activeCategory, setActiveCategory] = useState<MantraCategory>('suktam');
  const [selectedMantraId, setSelectedMantraId] = useState<string>(initialMantraId || 'suktam-mrityunjaya');
  const [viniyogaExpanded, setViniyogaExpanded] = useState<boolean>(true);
  const [recitationMode, setRecitationMode] = useState<'mula' | 'full'>('mula');
  const [scrollSpeed, setScrollSpeed] = useState<number>(1.0);
  const [bufferSeconds, setBufferSeconds] = useState<number>(3);
  const [readerFontSize, setReaderFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  // --- Counting & Daily Persistence -----------------------------------------
  const [todayDateKey, setTodayDateKey] = useState<string>(() => formatLocalDateKey());
  const todayStorageKey = useMemo(() => `divyajyoti_today_chants_${todayDateKey}`, [todayDateKey]);
  const [japaTarget, setJapaTarget] = useState<number>(108);
  const [beadCount, setBeadCount] = useState<number>(0);
  const [todayChants, setTodayChants] = useState<number>(() => readInt(`divyajyoti_today_chants_${formatLocalDateKey()}`, 0));
  const [completedMalas, setCompletedMalas] = useState<number>(() => readInt('divyajyoti_malas', 0));
  const [totalLifetimeChants, setTotalLifetimeChants] = useState<number>(() => readInt('divyajyoti_chants', 0));
  const [celebrated, setCelebrated] = useState<boolean>(false);
  const [beadPulse, setBeadPulse] = useState<boolean>(false);
  const [eyesClosedMode, setEyesClosedMode] = useState<boolean>(false);

  // --- Offline WebAudio Soundscapes & Voice/Custom 108× Looper --------------
  const [beadClickOn, setBeadClickOn] = useState<boolean>(false);
  const [bellOn, setBellOn] = useState<boolean>(true);
  const [omDroneOn, setOmDroneOn] = useState<boolean>(false);
  const [bowl432On, setBowl432On] = useState<boolean>(false);
  const [cutterOpen, setCutterOpen] = useState<boolean>(false);
  const [customAudio, setCustomAudio] = useState<CustomAudioLoaded | null>(null);
  const [loopAudioRunning, setLoopAudioRunning] = useState<boolean>(false);
  const japaEngineRef = useRef<JapaAudioEngine | null>(null);

  // --- Modals & Rewarded Ad Gates -------------------------------------------
  const [showViralCard, setShowViralCard] = useState<boolean>(false);
  const [certModalVow, setCertModalVow] = useState<AnushthanaVow | null>(null);
  const [showCertModal, setShowCertModal] = useState<boolean>(false);
  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'mala_vip_skins', title: '' });

  // --- Auto-Scroll & Silent Pacer State -------------------------------------
  const [pacerRunning, setPacerRunning] = useState<boolean>(false);
  const [pacerPhase, setPacerPhase] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [inBufferPhase, setInBufferPhase] = useState<boolean>(false);
  const [activeVerseIdx, setActiveVerseIdx] = useState<number>(0);

  const teleprompterRef = useRef<HTMLDivElement>(null);
  const beadRef = useRef<number>(beadCount);
  const todayRef = useRef<number>(todayChants);
  const totalRef = useRef<number>(totalLifetimeChants);
  const malasRef = useRef<number>(completedMalas);
  const celebratedRef = useRef<boolean>(celebrated);
  const targetRef = useRef<number>(japaTarget);
  const beadClickRef = useRef<boolean>(beadClickOn);
  const bellRef = useRef<boolean>(bellOn);

  useEffect(() => { beadRef.current = beadCount; }, [beadCount]);
  useEffect(() => { todayRef.current = todayChants; }, [todayChants]);
  useEffect(() => { totalRef.current = totalLifetimeChants; }, [totalLifetimeChants]);
  useEffect(() => { malasRef.current = completedMalas; }, [completedMalas]);
  useEffect(() => { celebratedRef.current = celebrated; }, [celebrated]);
  useEffect(() => { targetRef.current = japaTarget; }, [japaTarget]);
  useEffect(() => { beadClickRef.current = beadClickOn; }, [beadClickOn]);
  useEffect(() => { bellRef.current = bellOn; }, [bellOn]);

  // Rollover daily counter if midnight crosses during session
  useEffect(() => {
    const dk = formatLocalDateKey();
    if (dk !== todayDateKey) {
      setTodayDateKey(dk);
      setTodayChants(readInt(`divyajyoti_today_chants_${dk}`, 0));
    }
  }, [minuteTick, todayDateKey]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      try {
        japaEngineRef.current?.stop(true);
        audioSynth.stopAll();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const allCustomAsMantras = useMemo(
    () => customMantras.map(customRecordToMantra),
    [customMantras]
  );

  const activeMantra: Mantra = useMemo(() => {
    const customHit = allCustomAsMantras.find(m => m.id === selectedMantraId);
    if (customHit) return customHit;
    return getMantraById(selectedMantraId) || MANTRA_LIBRARY[0];
  }, [selectedMantraId, allCustomAsMantras]);

  const categoryMantras = useMemo(() => {
    const base = getMantrasByCategory(activeCategory);
    if (activeCategory === 'deity' && allCustomAsMantras.length > 0) {
      return [...allCustomAsMantras, ...base];
    }
    return base;
  }, [activeCategory, allCustomAsMantras]);

  // Load saved custom voice/audio for currently selected mantra
  useEffect(() => {
    let cancelled = false;
    setLoopAudioRunning(false);
    japaEngineRef.current?.stop(true);
    void getCustomAudio(selectedMantraId).then(found => {
      if (!cancelled) setCustomAudio(found);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedMantraId]);

  const visibleVerses: MantraVerse[] = useMemo(() => {
    const all = activeMantra.verses && activeMantra.verses.length > 0
      ? activeMantra.verses
      : [{
          verseNumber: 1,
          sanskrit: activeMantra.text.original,
          translit: activeMantra.text.translit,
          meaningOr: activeMantra.text.meaningOr,
          meaningHi: activeMantra.text.meaningHi,
          meaningEn: activeMantra.text.meaningEn,
        }];
    return recitationMode === 'full' ? all : [all[0]];
  }, [activeMantra, recitationMode]);

  const cycleTiming = useMemo(
    () => computeMantraCycleTiming(activeMantra, recitationMode, scrollSpeed, bufferSeconds),
    [activeMantra, recitationMode, scrollSpeed, bufferSeconds]
  );

  const timingRef = useRef(cycleTiming);
  const verseCountRef = useRef(visibleVerses.length);
  useEffect(() => { timingRef.current = cycleTiming; }, [cycleTiming]);
  useEffect(() => { verseCountRef.current = visibleVerses.length; }, [visibleVerses.length]);

  // --- Personal Kundali Birth Nakshatra -> Janma Graha Lord ---------------
  const natalPlanet: PlanetName | undefined = useMemo(() => {
    if (!vaultPrimary) return undefined;
    try {
      const utc = parseDateTimeWithTimezone(vaultPrimary.dob, vaultPrimary.tob, vaultPrimary.tz || 5.5);
      const p = calculatePanjika(utc, vaultPrimary.lat, vaultPrimary.lon);
      const nakIdx = Math.max(0, (p.nakshatra.number || 1) - 1);
      return nakshatraLord(nakIdx);
    } catch {
      return undefined;
    }
  }, [vaultPrimary]);

  // --- Today's REAL Astro Signals (Location Sunrise Hora + Nakshatra) -----
  const todaySignals: TodayAstroSignals = useMemo(() => {
    const now = new Date();
    let moonNakIdx = 0;
    let moonNak = { or: 'ଅଶ୍ୱିନୀ', hi: 'अश्विनी', en: 'Ashwini' };
    try {
      const sputa = calculateNavagrahaSputa(now);
      const moon = sputa.grahas.find(g => g.id === 'moon');
      if (moon) {
        moonNakIdx = moon.nakshatraIndex;
        const localizedNak = NAKSHATRA_MAP[moon.nakshatraEn];
        moonNak = localizedNak
          ? { or: localizedNak.or, hi: localizedNak.hi, en: localizedNak.en }
          : { or: moon.nakshatraOr, hi: moon.nakshatraHi, en: moon.nakshatraEn };
      }
    } catch {
      /* safe fallback */
    }
    const horaSignal = computeCurrentHoraSignal(now, activeCity.lat, activeCity.lon);
    return {
      weekdayIdx: now.getDay(),
      moonNakshatraIndex: moonNakIdx,
      moonNakshatraName: moonNak,
      horaPlanetKey: horaSignal.horaKey,
      horaPlanetName: horaSignal.name,
      stateEn: activeStateEn,
      natalPlanet,
    };
  }, [activeCity.lat, activeCity.lon, activeStateEn, natalPlanet, minuteTick]);

  const recommendations = useMemo(
    () => recommendMantrasForToday(todaySignals),
    [todaySignals]
  );

  // --- Live Desha-Kala Vedic Sankalpa & Panchanga Summary -------------------
  const todayPanchangaDay = useMemo(() => {
    try {
      return calculateOdiaCalendarDay(
        new Date(),
        activeCity.lat,
        activeCity.lon,
        activeStateEn === 'Odisha' ? 'kohinoor' : 'drik_all_india',
        activeStateEn
      );
    } catch {
      return null;
    }
  }, [activeCity.lat, activeCity.lon, activeStateEn, todayDateKey]);

  const tithiDisplayLabel = useMemo(() => {
    if (!todayPanchangaDay) return tr('ଶୁଭ ତିଥି', 'शुभ तिथि', 'Auspicious Tithi');
    const rawKey = todayPanchangaDay.panjika.tithi.nameKey || 'Pratipada';
    const [pak, ...rest] = rawKey.split(' ');
    const tName = rest.join(' ') || rawKey;
    if (language === 'or') {
      const pOr = pak === 'Shukla' ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ';
      return `${pOr} ${TITHI_NAME_MAP[tName]?.or || tName}`;
    }
    if (language === 'hi') {
      const pHi = pak === 'Shukla' ? 'शुक्ल' : 'कृष्ण';
      return `${pHi} ${TITHI_NAME_MAP[tName]?.hi || tName}`;
    }
    return rawKey;
  }, [todayPanchangaDay, language, tr]);

  const vedicSankalpa = useMemo(() => {
    if (!todayPanchangaDay) return null;
    const defaultName = language === 'or' ? 'ଶ୍ରୀମାନ୍ ସାଧକ' : language === 'hi' ? 'साधक' : 'Devotee';
    const defaultGotra = language === 'or' ? 'କାଶ୍ୟପ' : language === 'hi' ? 'कश्यप' : 'Kashyapa';
    const mNm = activeMantra.name[lang3] || activeMantra.name.en;
    const purposeStr =
      language === 'or'
        ? `${mNm} ଜପ ଓ ଆତ୍ମଶାନ୍ତି`
        : language === 'hi'
          ? `${mNm} जप एवं आत्मिक शांति`
          : `${mNm} Japa & Spiritual Well-Being`;
    try {
      return generateVedicSankalpa(
        todayPanchangaDay,
        activeCity,
        devoteeName.trim() || defaultName,
        devoteeGotra.trim() || defaultGotra,
        purposeStr
      );
    } catch {
      return null;
    }
  }, [todayPanchangaDay, activeCity, devoteeName, devoteeGotra, activeMantra, language, lang3]);

  const streakDays = useMemo(() => computeJapaStreakDays(dailyHistory), [dailyHistory]);
  const activeSkin = useMemo(() => getMalaSkinById(selectedSkinId), [selectedSkinId]);

  const activeMantraName = activeMantra.name[lang3] ?? activeMantra.name.en;
  const activeDevataName = activeMantra.devata[lang3] ?? activeMantra.devata.en;

  // --- Persistence & Celebration --------------------------------------------
  const persistStats = useCallback(
    (lifetime: number, malas: number, daily: number) => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('divyajyoti_chants', lifetime.toString());
          localStorage.setItem('divyajyoti_malas', malas.toString());
          localStorage.setItem(todayStorageKey, daily.toString());
        }
      } catch {
        /* ignore */
      }
    },
    [todayStorageKey]
  );

  const celebrateComplete = useCallback(() => {
    try {
      if (bellRef.current) {
        audioSynth.playTempleChime(432);
      }
    } catch {
      /* ignore WebAudio errors in headless tests */
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([80, 40, 120]);
      }
    } catch {
      /* ignore */
    }
    try {
      confetti({
        particleCount: 108,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#FFD700', '#FF6F00', '#38BDF8', '#10B981'],
      });
    } catch {
      /* ignore canvas failures */
    }
  }, []);

  const advanceOneBead = useCallback(() => {
    const target = targetRef.current;
    const prevBead = beadRef.current;
    if (prevBead >= target) {
      setPacerRunning(false);
      return;
    }

    const nextBead = Math.min(prevBead + 1, target);
    const nextLifetime = totalRef.current + 1;
    const nextToday = todayRef.current + 1;
    let nextMalas = malasRef.current;

    if (nextBead >= target && target >= 108) {
      nextMalas += target === 1008 ? 9 : 1;
    }

    beadRef.current = nextBead;
    totalRef.current = nextLifetime;
    todayRef.current = nextToday;
    malasRef.current = nextMalas;

    setBeadCount(nextBead);
    setTotalLifetimeChants(nextLifetime);
    setTodayChants(nextToday);
    setCompletedMalas(nextMalas);
    persistStats(nextLifetime, nextMalas, nextToday);

    // Log daily streak + sync matching active Anushthana Vows
    const dateK = formatLocalDateKey();
    setDailyHistory(() => recordDailyJapaHistory(1, dateK));
    setVows(prev => {
      if (prev.length === 0) return prev;
      let changed = false;
      const updated = prev.map(v => {
        if (v.mantraId === selectedMantraId || v.kind === 'mandala') {
          changed = true;
          const nextCount = v.completedChants + 1;
          const nextDays = v.daysLogged.includes(dateK) ? v.daysLogged : [...v.daysLogged, dateK];
          return { ...v, completedChants: nextCount, daysLogged: nextDays };
        }
        return v;
      });
      if (changed) saveAnushthanaVows(updated);
      return updated;
    });

    setBeadPulse(true);
    window.setTimeout(() => setBeadPulse(false), 180);

    // Subtle sacred tactile click / quarter-mala chime
    try {
      if (beadClickRef.current && nextBead < target) {
        audioSynth.playBeadClick();
      }
      if (bellRef.current && (nextBead === 27 || nextBead === 54) && nextBead < target) {
        audioSynth.playTempleChime(528);
      }
    } catch {
      /* ignore */
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(nextBead === 27 || nextBead === 54 ? 45 : 20);
      }
    } catch {
      /* ignore */
    }

    if (nextBead >= target && !celebratedRef.current) {
      celebratedRef.current = true;
      setCelebrated(true);
      setPacerRunning(false);
      celebrateComplete();
    }
  }, [celebrateComplete, persistStats, selectedMantraId]);

  // Keyboard Spacebar / Enter support for tactile eyes-closed counting
  useEffect(() => {
    if (!eyesClosedMode || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        advanceOneBead();
      } else if (ev.code === 'Escape') {
        setEyesClosedMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [eyesClosedMode, advanceOneBead]);

  const resetTeleprompterScroll = useCallback(() => {
    if (teleprompterRef.current) {
      teleprompterRef.current.scrollTop = 0;
    }
    setActiveVerseIdx(0);
    setInBufferPhase(false);
    setPacerPhase(0);
  }, []);

  // Auto-Scrolling Teleprompter + Silent Prana-Laya Cycle Loop
  useEffect(() => {
    if (!pacerRunning) {
      setPacerPhase(0);
      setInBufferPhase(false);
      setRemainingSeconds(cycleTiming.totalCycleSeconds);
      return;
    }

    let elapsed = 0;
    const tickMs = 100;

    const timer = window.setInterval(() => {
      const { scaledScrollSeconds, totalCycleSeconds } = timingRef.current;
      const vCount = Math.max(1, verseCountRef.current);
      elapsed += 0.1;

      if (elapsed >= totalCycleSeconds) {
        elapsed = 0;
        if (teleprompterRef.current) {
          teleprompterRef.current.scrollTop = 0;
        }
        setActiveVerseIdx(0);
        setInBufferPhase(false);
        setPacerPhase(0);
        setRemainingSeconds(timingRef.current.totalCycleSeconds);
        advanceOneBead();
        return;
      }

      const rem = Math.max(0, Math.round((totalCycleSeconds - elapsed) * 10) / 10);
      setRemainingSeconds(rem);
      setPacerPhase(Math.min(100, Math.round((elapsed / totalCycleSeconds) * 100)));

      if (elapsed <= scaledScrollSeconds) {
        const scrollFrac = Math.min(1, elapsed / Math.max(0.5, scaledScrollSeconds));
        setInBufferPhase(false);
        setActiveVerseIdx(Math.min(vCount - 1, Math.floor(scrollFrac * vCount)));
        const box = teleprompterRef.current;
        if (box) {
          const maxScroll = Math.max(0, box.scrollHeight - box.clientHeight);
          box.scrollTop = scrollFrac * maxScroll;
        }
      } else {
        setInBufferPhase(true);
        setActiveVerseIdx(vCount - 1);
        const box = teleprompterRef.current;
        if (box) {
          box.scrollTop = Math.max(0, box.scrollHeight - box.clientHeight);
        }
      }
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [pacerRunning, advanceOneBead, cycleTiming.totalCycleSeconds]);

  const handleReset = () => {
    setPacerRunning(false);
    setLoopAudioRunning(false);
    japaEngineRef.current?.stop(true);
    setBeadCount(0);
    setCelebrated(false);
    resetTeleprompterScroll();
  };

  const selectMantra = (id: string) => {
    const customHit = allCustomAsMantras.find(cm => cm.id === id);
    const m = customHit || getMantraById(id);
    if (!m) return;
    setPacerRunning(false);
    setLoopAudioRunning(false);
    japaEngineRef.current?.stop(true);
    setSelectedMantraId(id);
    setActiveCategory(m.category);
    setRecitationMode(isMultiVerseByDefault(m) ? 'full' : 'mula');
    setBeadCount(0);
    setCelebrated(false);
    resetTeleprompterScroll();
  };

  // --- Handlers for VIP Skins, Sacred Audio & Custom 108× Looper -----------
  const canVipSkins = (id: MalaSkinId) => entitlementService.canUseMalaSkin(id, FREE_MALA_SKIN_IDS);
  const canAudioStudio = entitlementService.canUseJapaAudioStudio();

  const handleSelectSkin = (skinId: MalaSkinId) => {
    const apply = () => {
      setSelectedSkinId(skinId);
      try {
        localStorage.setItem('divyajyoti_mala_skin_v1', skinId);
      } catch {
        /* ignore */
      }
    };
    if (canVipSkins(skinId)) {
      apply();
      return;
    }
    const sk = getMalaSkinById(skinId);
    setRewardModal({
      open: true,
      passKey: 'mala_vip_skins',
      title: tr(
        `${sk.name.or} ଓ ୪ VIP ମାଳା ଅନଲକ୍ କରନ୍ତୁ`,
        `${sk.name.hi} व ४ VIP माला अनलॉक करें`,
        `Unlock ${sk.name.en} & All 6 Mala Skins`
      ),
      onUnlocked: apply,
    });
  };

  const requireAudioStudio = (action: () => void) => {
    if (canAudioStudio) {
      action();
      return;
    }
    setRewardModal({
      open: true,
      passKey: 'mala_audio_studio',
      title: tr(
        '136.1Hz ତାନପୁରା ଓଁ, 432Hz ଘଣ୍ଟ ଓ ସ୍ୱର ୧୦୮× ଲୁପର୍ ଅନଲକ୍ କରନ୍ତୁ',
        '136.1Hz तानपुरा ॐ, 432Hz बाउल व निज स्वर १०८× लूपर अनलॉक करें',
        'Unlock 136.1Hz Om Drone, 432Hz Bowl & 108× Looper'
      ),
      onUnlocked: action,
    });
  };

  const handleToggleOmDrone = () => {
    requireAudioStudio(() => {
      try {
        const active = audioSynth.toggleOmDrone(0.24);
        setOmDroneOn(active);
      } catch {
        setOmDroneOn(false);
      }
    });
  };

  const handleToggleBowl432 = () => {
    requireAudioStudio(() => {
      try {
        const active = audioSynth.toggleBinauralBeats(0.2);
        setBowl432On(active);
      } catch {
        setBowl432On(false);
      }
    });
  };

  const handleToggleLoopAudio = async () => {
    if (loopAudioRunning) {
      japaEngineRef.current?.stop(true);
      setLoopAudioRunning(false);
      return;
    }
    if (!customAudio) {
      requireAudioStudio(() => setCutterOpen(true));
      return;
    }
    requireAudioStudio(async () => {
      if (!japaEngineRef.current) {
        japaEngineRef.current = new JapaAudioEngine({
          onCycle: () => advanceOneBead(),
          onComplete: () => setLoopAudioRunning(false),
          onStop: () => setLoopAudioRunning(false),
        });
      }
      const ok = await japaEngineRef.current.start(
        activeMantra,
        beadRef.current,
        { url: customAudio.url, start: customAudio.start, end: customAudio.end },
        japaTarget
      );
      setLoopAudioRunning(ok);
    });
  };

  const formatSec = (val: number) =>
    tr(`${formatNumber(val)} ସେ.`, `${formatNumber(val)} से.`, `${val}s`);

  const mName = activeMantraName;
  const mBenefit = activeMantra.benefit[lang3] ?? activeMantra.benefit.en;
  const mBestTime = activeMantra.bestTime[lang3] ?? activeMantra.bestTime.en;
  const mDevata = activeDevataName;
  const mRishi = activeMantra.rishi?.[lang3] ?? activeMantra.rishi?.en;
  const mChhanda = activeMantra.chhanda?.[lang3] ?? activeMantra.chhanda?.en;
  const mSource = activeMantra.shastraSource?.[lang3] ?? activeMantra.shastraSource?.en;
  const mRudraksha = activeMantra.rudrakshaMukhi?.[lang3] ?? activeMantra.rudrakshaMukhi?.en;
  const mMudra = activeMantra.sankalpaMudra?.[lang3] ?? activeMantra.sankalpaMudra?.en;
  const totalVerseCount = activeMantra.verses?.length || 1;

  const progressRatio = Math.min(1, beadCount / Math.max(1, japaTarget));
  const litBeadCount = Math.round(progressRatio * TOTAL_BEADS_RING);

  const fontSizeClass =
    readerFontSize === 'sm'
      ? 'text-sm sm:text-base'
      : readerFontSize === 'lg'
      ? 'text-lg sm:text-xl'
      : 'text-base sm:text-lg';

  const mantraSanskritDisplay = toOdiaScript(activeMantra.text.original, language);

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {/* 1. 3D Glassmorphic Sadhana Header & Verified Telemetry */}
      <div className="relative overflow-hidden rounded-3xl border border-cosmic-gold/35 bg-gradient-to-br from-cosmic-900/95 via-cosmic-950 to-amber-950/25 p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(245,158,11,0.2)] backdrop-blur-xl">
        <div className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-cosmic-gold/10 blur-3xl" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cosmic-gold/40 bg-cosmic-gold/10 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cosmic-gold">
                <CircleDot className="w-3.5 h-3.5 text-cosmic-saffron" />
                {t('mala_counter')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-950/50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck className="w-3 h-3" />
                {tr(
                  'ନୀରବ ଓ କପିରାଇଟ୍-ମୁକ୍ତ ସାଧନା',
                  'मौन एवं कॉपीराइट-मुक्त साधना',
                  'Silent & Copyright-Safe Mode'
                )}
              </span>
              <span
                data-testid="mala-location-badge"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-slate-200 font-semibold"
              >
                <MapPin className="w-3 h-3 text-amber-400" />
                <span>{activeCityLabel}</span>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif bg-gradient-to-r from-amber-100 via-cosmic-gold to-amber-300 bg-clip-text text-transparent">
              {t('mala_hero_title')}
            </h2>
            <p className="text-xs text-slate-300/85">
              {tr(
                '୬ ପବିତ୍ର ମାଳା • ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ଳୋକ ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଓ ପ୍ରାଣ-ଳୟ ନୀରବ ଜପ',
                '६ पावन माला • सम्पूर्ण श्लोक स्वतः-स्क्रॉल एवं प्राण-लय मौन जप',
                '6 Sacred Mala Rings • Full-Verse Teleprompter, WebAudio Sanctuary & Anushthana'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="mala-eyes-closed-btn"
                onClick={() => setEyesClosedMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/20 border border-violet-400/45 text-violet-100 text-[11px] font-bold hover:bg-violet-500/30 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-violet-300" />
                <span>{tr('ଆଖି ବନ୍ଦ ଜପ ମୋଡ୍', 'आँखें बंद जप मोड', 'Eyes-Closed Tap Mode')}</span>
              </button>
              <button
                type="button"
                data-testid="open-viral-japa-card-btn"
                onClick={() => setShowViralCard(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-[11px] font-black cursor-pointer shadow"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{tr('WhatsApp ଆଶୀର୍ବାଦ କାର୍ଡ', 'WhatsApp आशीर्वाद कार्ड', 'WhatsApp Japa Card')}</span>
              </button>
              <button
                type="button"
                data-testid="open-japa-certificate-btn"
                onClick={() => {
                  setCertModalVow(null);
                  setShowCertModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/45 text-amber-100 text-[11px] font-bold hover:bg-amber-400/30 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                <span>{tr('ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର PDF', 'जप सिद्धि प्रमाणपत्र PDF', 'Japa Certificate PDF')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
            <div className="text-center bg-cosmic-950/90 border border-cosmic-gold/25 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[10px] text-slate-400 uppercase font-bold">{t('rounds_completed')}</div>
              <div className="text-lg font-black text-cosmic-gold mt-0.5">{formatNumber(completedMalas)}</div>
            </div>
            <div className="text-center bg-cosmic-950/90 border border-slate-700/70 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[10px] text-slate-400 uppercase font-bold">{t('total_chants')}</div>
              <div className="text-lg font-black text-sky-300 mt-0.5">{formatNumber(totalLifetimeChants)}</div>
            </div>
            <div className="text-center bg-cosmic-950/90 border border-emerald-500/40 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[10px] text-slate-400 uppercase font-bold">{tr('ଆଜିର ଜପ', 'आज का जप', "Today's Japa")}</div>
              <div className="text-lg font-black text-emerald-300 mt-0.5">
                {formatNumber(todayChants)}
                <span className="text-[11px] text-slate-400 font-normal">
                  {' '}• {formatNumber(beadCount)}/{formatNumber(japaTarget)}
                </span>
              </div>
            </div>
            <div className="text-center bg-cosmic-950/90 border border-orange-500/40 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[10px] text-slate-400 uppercase font-bold">{tr('ନିୟମିତ ଧାରା', 'दैनिक स्ट्रीक', 'Streak')}</div>
              <div className="text-lg font-black text-orange-300 mt-0.5">
                🔥 {formatNumber(streakDays)} {tr('ଦିନ', 'दिन', 'd')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5 Live All-India Vedic Desha-Kala Sankalpa Card */}
      {vedicSankalpa && (
        <div
          data-testid="mala-vedic-sankalpa-card"
          className="rounded-3xl border border-amber-400/30 bg-gradient-to-r from-[#171107]/90 via-[#0d1122]/90 to-[#171107]/90 p-4 space-y-2.5 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-200">
              <span>🕉️</span>
              <span>
                {tr(
                  `ଆଜିର ଦେଶ-କାଳ ବୈଦିକ ସଂକଳ୍ପ (${activeCityLabel})`,
                  `आज का देश-काल वैदिक संकल्प (${activeCityLabel})`,
                  `Today's Vedic Desha-Kala Sankalpa (${activeCityLabel})`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSankalpaExpanded(e => !e)}
              className="text-[11px] font-bold text-amber-300 hover:text-amber-100 cursor-pointer"
            >
              {sankalpaExpanded ? tr('ସଂକୁଚିତ', 'संकुचित करें', 'Hide Inputs') : tr('ନାମ ଓ ଗୋତ୍ର ଯୋଡ଼ନ୍ତୁ', 'नाम व गोत्र जोड़ें', 'Customize Name & Gotra')}
            </button>
          </div>

          {sankalpaExpanded && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <input
                type="text"
                value={devoteeName}
                onChange={e => {
                  setDevoteeName(e.target.value);
                  try { localStorage.setItem('divyajyoti_sankalpa_name_v1', e.target.value); } catch { /* ignore */ }
                }}
                placeholder={tr('ସାଧକଙ୍କ ନାମ', 'साधक का नाम', 'Your Name')}
                className="bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 placeholder-slate-500"
              />
              <input
                type="text"
                value={devoteeGotra}
                onChange={e => {
                  setDevoteeGotra(e.target.value);
                  try { localStorage.setItem('divyajyoti_sankalpa_gotra_v1', e.target.value); } catch { /* ignore */ }
                }}
                placeholder={tr('ଗୋତ୍ର (ଯଥା: କାଶ୍ୟପ / ଭରଦ୍ୱାଜ)', 'गोत्र (जैसे: कश्यप / भारद्वाज)', 'Gotra (e.g. Kashyapa / Bharadwaja)')}
                className="bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 placeholder-slate-500"
              />
            </div>
          )}

          <p className="text-[11.5px] sm:text-xs font-serif text-amber-100/90 leading-relaxed">
            {toOdiaScript(
              language === 'or'
                ? vedicSankalpa.sanskritMantra
                : language === 'hi'
                  ? vedicSankalpa.sanskritMantraHi || vedicSankalpa.sanskritMantra
                  : vedicSankalpa.explanationEn || vedicSankalpa.sanskritMantra,
              language
            )}
          </p>
        </div>
      )}

      {/* 2. Smart Panchanga Guidance (Chandra Nakshatra + Vara + Real Sunrise Hora) */}
      <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-violet-950/45 via-cosmic-950 to-cosmic-900/80 p-4 sm:p-5 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-300" />
            <span className="text-sm font-black text-violet-100">
              {tr('ଆଜିର ମନ୍ତ୍ର (ପଞ୍ଚାଙ୍ଗ ଅନୁସାରେ)', 'आज का मंत्र (पंचांग अनुसार)', "Today's Mantras (Real Panchanga)")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-full border border-violet-400/30 bg-violet-950/60 px-2.5 py-0.5 text-violet-200">
              🌙 {tr(
                `ଚନ୍ଦ୍ର: ${todaySignals.moonNakshatraName.or}`,
                `चंद्र: ${todaySignals.moonNakshatraName.hi}`,
                `Moon: ${todaySignals.moonNakshatraName.en}`
              )}
            </span>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-950/60 px-2.5 py-0.5 text-cyan-200">
              ⏳ {tr(
                `ହୋରା: ${todaySignals.horaPlanetName.or}`,
                `होरा: ${todaySignals.horaPlanetName.hi}`,
                `Hora: ${todaySignals.horaPlanetName.en}`
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {recommendations.map(rec => {
            const rName = rec.mantra.name[lang3] ?? rec.mantra.name.en;
            const rReason = rec.reason[lang3] ?? rec.reason.en;
            const isSel = rec.mantra.id === selectedMantraId;
            return (
              <button
                key={rec.mantra.id}
                type="button"
                onClick={() => selectMantra(rec.mantra.id)}
                className={`w-full text-left p-3 rounded-2xl border flex items-start gap-2.5 cursor-pointer transition-all ${KIND_STYLE[rec.kind]} ${
                  isSel ? 'ring-2 ring-amber-300/80 shadow-lg shadow-amber-500/15' : ''
                }`}
              >
                <span className="text-xl shrink-0 mt-0.5">{KIND_EMOJI[rec.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-slate-100 truncate">{rName}</span>
                  <span className="block text-[11px] text-slate-300/90 leading-snug mt-0.5">{rReason}</span>
                </span>
                {isSel ? (
                  <span className="text-xs font-black text-amber-300 shrink-0">✓</span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Authentic 5-Category Shastric Mantra Selector */}
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto mobile-touch-scroll no-scrollbar pb-1">
          {MANTRA_CATEGORY_ORDER.map(cat => {
            const lbl = CATEGORY_LABELS[cat][lang3] ?? CATEGORY_LABELS[cat].en;
            const extra = cat === 'deity' ? allCustomAsMantras.length : 0;
            const cnt = getMantrasByCategory(cat).length + extra;
            const on = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border cursor-pointer whitespace-nowrap transition-all ${
                  on
                    ? 'bg-gradient-to-r from-amber-500/35 to-orange-500/25 border-amber-300 text-amber-100 shadow-md shadow-amber-500/15'
                    : 'bg-cosmic-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {CATEGORY_LABELS[cat].emoji} {lbl} <span className="opacity-75">({formatNumber(cnt)})</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {categoryMantras.map(m => {
            const nm = toOdiaScript(m.name[lang3] ?? m.name.en, language);
            const verseBadge = m.verses && m.verses.length > 1
              ? tr(`${formatNumber(m.verses.length)} ଶ୍ଳୋକ`, `${formatNumber(m.verses.length)} श्लोक`, `${m.verses.length}v`)
              : '';
            const sub =
              language === 'en'
                ? `${m.devata.en} • ${m.shastraSource?.en || m.text.translit}`
                : `${m.devata[lang3] ?? m.devata.en}${m.shastraSource?.[lang3] ? ` • ${m.shastraSource[lang3]}` : ''}`;
            const on = m.id === selectedMantraId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMantra(m.id)}
                className={`text-left p-3 rounded-2xl border cursor-pointer transition-all ${
                  on
                    ? 'bg-gradient-to-br from-amber-500/25 via-orange-950/40 to-cosmic-950 border-amber-300 text-amber-100 shadow-lg shadow-amber-500/10'
                    : 'bg-cosmic-950/70 border-slate-800/90 text-slate-300 hover:border-slate-700 hover:bg-cosmic-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-xs font-bold truncate">{nm}</span>
                  {verseBadge && (
                    <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-300 font-semibold">
                      {verseBadge}
                    </span>
                  )}
                </div>
                <span className="block text-[11px] text-slate-400 truncate mt-0.5">{formatNumber(sub)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Main Sadhana Workspace: Auto-Scrolling Teleprompter + 6-Skin 108 Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Complete Multi-Verse Teleprompter & 5-Pillar Shastric Viniyoga */}
        <div className="lg:col-span-7 bg-gradient-to-b from-cosmic-900/85 to-cosmic-950/95 border border-cosmic-gold/30 rounded-3xl p-5 sm:p-6 backdrop-blur-xl shadow-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            {/* Title + Mode + Timing Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkle className="w-4 h-4 text-cosmic-gold shrink-0" />
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-300 truncate">
                  {toOdiaScript(mName, language)}
                </h3>
                <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
                  {recitationMode === 'full'
                    ? tr(`${formatNumber(totalVerseCount)} ଶ୍ଳୋକ`, `${formatNumber(totalVerseCount)} श्लोक`, `${totalVerseCount} Verses`)
                    : tr('ମୂଳ ମନ୍ତ୍ର', 'मूल मंत्र', 'Mula Mantra')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {totalVerseCount > 1 && (
                  <div className="inline-flex rounded-xl border border-slate-700/80 bg-cosmic-950 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setPacerRunning(false);
                        setRecitationMode('mula');
                        resetTeleprompterScroll();
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                        recitationMode === 'mula'
                          ? 'bg-amber-500/30 text-amber-100 border border-amber-400/50'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tr('🎯 ମୂଳ', '🎯 मूल', '🎯 Mula')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPacerRunning(false);
                        setRecitationMode('full');
                        resetTeleprompterScroll();
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                        recitationMode === 'full'
                          ? 'bg-amber-500/30 text-amber-100 border border-amber-400/50'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tr(
                        `📜 ସମ୍ପୂର୍ଣ୍ଣ (${formatNumber(totalVerseCount)})`,
                        `📜 सम्पूर्ण (${formatNumber(totalVerseCount)})`,
                        `📜 Full (${totalVerseCount})`
                      )}
                    </button>
                  </div>
                )}

                <div className="inline-flex rounded-xl border border-slate-700/80 bg-cosmic-950 p-0.5 text-[10px] font-bold">
                  {(['sm', 'md', 'lg'] as const).map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setReaderFontSize(sz)}
                      className={`px-2 py-1 rounded-lg cursor-pointer ${
                        readerFontSize === sz
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Auto-Scroll Teleprompter Quick Controls Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-cosmic-950/80 px-3 py-2 text-[11px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (beadCount >= japaTarget) {
                      setBeadCount(0);
                      setCelebrated(false);
                      resetTeleprompterScroll();
                    }
                    setPacerRunning(r => !r);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold cursor-pointer border transition-all ${
                    pacerRunning
                      ? 'bg-rose-950/70 border-rose-400/60 text-rose-200'
                      : 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200 hover:border-emerald-300'
                  }`}
                >
                  {pacerRunning ? <Pause className="w-3.5 h-3.5" /> : <ScrollText className="w-3.5 h-3.5" />}
                  <span>
                    {pacerRunning
                      ? tr('ସ୍କ୍ରୋଲ୍ ବିରାମ', 'स्क्रॉल विराम', 'Pause Scroll')
                      : tr('ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଆରମ୍ଭ', 'स्वतः-स्क्रॉल आरंभ', 'Auto-Scroll')}
                  </span>
                </button>

                <span className="text-[11px] font-semibold text-amber-200">
                  {inBufferPhase
                    ? tr(
                        `⏳ +${formatNumber(bufferSeconds)} ସେ. ସମ୍ପୂର୍ଣ୍ଣ ସମୟ...`,
                        `⏳ +${formatNumber(bufferSeconds)} से. पूर्णता समय...`,
                        `⏳ +${bufferSeconds}s Completion Buffer...`
                      )
                    : pacerRunning
                    ? tr(
                        `ବାକି: ${formatSec(remainingSeconds)}`,
                        `शेष: ${formatSec(remainingSeconds)}`,
                        `Left: ${remainingSeconds}s`
                      )
                    : tr(
                        `ପାଠ ${formatSec(cycleTiming.scaledScrollSeconds)} + ${formatSec(cycleTiming.bufferSeconds)} = ${formatSec(cycleTiming.totalCycleSeconds)}`,
                        `पाठ ${formatSec(cycleTiming.scaledScrollSeconds)} + ${formatSec(cycleTiming.bufferSeconds)} = ${formatSec(cycleTiming.totalCycleSeconds)}`,
                        `Read ${cycleTiming.scaledScrollSeconds}s + ${cycleTiming.bufferSeconds}s = ${cycleTiming.totalCycleSeconds}s`
                      )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <label className="flex items-center gap-1 text-slate-300">
                  <Gauge className="w-3.5 h-3.5 text-sky-400" />
                  <select
                    aria-label="teleprompter scroll speed"
                    value={scrollSpeed}
                    onChange={e => setScrollSpeed(parseFloat(e.target.value))}
                    className="bg-cosmic-900 border border-slate-700 rounded-lg px-1.5 py-1 text-sky-200 font-bold cursor-pointer text-[11px]"
                  >
                    {SPEED_OPTIONS.map(spd => (
                      <option key={spd} value={spd}>
                        {`${formatNumber(spd)}×`}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center gap-1">
                  {BUFFER_OPTIONS.map(buf => (
                    <button
                      key={buf}
                      type="button"
                      onClick={() => setBufferSeconds(buf)}
                      className={`px-2 py-1 rounded-lg font-bold cursor-pointer border text-[10px] transition-all ${
                        bufferSeconds === buf
                          ? 'bg-amber-500/30 border-amber-300 text-amber-100'
                          : 'bg-cosmic-900 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {`+${formatSec(buf)}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Compact Auto-Scrolling Fixed-Height Verse Teleprompter */}
            <div
              ref={teleprompterRef}
              className="max-h-[290px] sm:max-h-[330px] overflow-y-auto pr-1.5 space-y-2.5 rounded-2xl border border-amber-500/20 bg-cosmic-950/80 p-3.5 sm:p-4 shadow-inner scroll-smooth"
            >
              {visibleVerses.map((v, idx) => {
                const isActive = pacerRunning && idx === activeVerseIdx;
                const vLabel = v.label?.[lang3] ?? v.label?.en;
                const vMeaning =
                  language === 'or' ? v.meaningOr : language === 'hi' ? v.meaningHi : v.meaningEn;
                return (
                  <div
                    key={v.verseNumber}
                    className={`rounded-2xl border p-3.5 text-center transition-all duration-300 ${
                      isActive
                        ? 'border-amber-300/70 bg-gradient-to-b from-amber-950/50 to-cosmic-950/95 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                        : 'border-slate-800/80 bg-cosmic-900/45'
                    }`}
                  >
                    {vLabel && (
                      <div className="mb-1.5 flex items-center justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300">
                          {formatNumber(vLabel)}
                        </span>
                      </div>
                    )}
                    <p
                      className={`${fontSizeClass} font-serif text-cosmic-gold font-semibold leading-relaxed whitespace-pre-line`}
                    >
                      {toOdiaScript(v.sanskrit, language)}
                    </p>
                    {language === 'en' && (
                      <p className="text-xs text-amber-100/75 italic mt-2 whitespace-pre-line">
                        {v.translit}
                      </p>
                    )}
                    <p className="text-xs text-slate-300 italic leading-relaxed mt-2">
                      &ldquo;{formatNumber(vMeaning)}&rdquo;
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5-Pillar Shastric Viniyoga Dossier */}
          <div className="border-t border-slate-800/80 pt-3 space-y-2.5">
            <button
              type="button"
              onClick={() => setViniyogaExpanded(v => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-300 hover:text-amber-200 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-cosmic-gold" />
                {tr('ଶାସ୍ତ୍ରୀୟ ବିନିଯୋଗ ବିବରଣୀ', 'शास्त्रीय विनियोग विवरण', 'Shastric Viniyoga Details')}
              </span>
              <span className="text-[10px] text-amber-300">
                {viniyogaExpanded ? tr('ସଂକୁଚିତ', 'संकुचित', 'Collapse') : tr('ବିସ୍ତୃତ', 'विस्तृत', 'Expand')}
              </span>
            </button>

            {viniyogaExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    {tr('ଅଧିଷ୍ଠାତା ଦେବତା', 'अधिष्ठाता देवता', 'Presiding Deity')}
                  </div>
                  <div className="text-xs text-amber-200 font-semibold mt-0.5">{mDevata}</div>
                </div>

                {(mRishi || mChhanda) && (
                  <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                      <Award className="w-3 h-3 text-violet-400" />
                      {tr('ଋଷି ଓ ଛନ୍ଦ', 'ऋषि एवं छन्द', 'Rishi & Chhanda')}
                    </div>
                    <div className="text-xs text-violet-200 font-semibold mt-0.5">
                      {formatNumber([mRishi, mChhanda].filter(Boolean).join(' • '))}
                    </div>
                  </div>
                )}

                {mSource && (
                  <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                      <Layers className="w-3 h-3 text-sky-400" />
                      {tr('ଶାସ୍ତ୍ର ପ୍ରମାଣ', 'शास्त्र प्रमाण', 'Scriptural Source')}
                    </div>
                    <div className="text-xs text-sky-200 font-semibold mt-0.5">{formatNumber(mSource)}</div>
                  </div>
                )}

                {(mRudraksha || mMudra) && (
                  <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                      <Compass className="w-3 h-3 text-orange-400" />
                      {tr('ରୁଦ୍ରାକ୍ଷ ଓ ମୁଦ୍ରା', 'रुद्राक्ष एवं मुद्रा', 'Rudraksha & Mudra')}
                    </div>
                    <div className="text-xs text-orange-200 font-semibold mt-0.5">
                      {formatNumber([mRudraksha, mMudra].filter(Boolean).join(' • '))}
                    </div>
                  </div>
                )}

                <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    {tr('ଉତ୍ତମ ମୁହୂର୍ତ୍ତ', 'उत्तम मुहूर्त', 'Best Muhurta')}
                  </div>
                  <div className="text-xs text-cyan-200 font-semibold mt-0.5">{mBestTime}</div>
                </div>

                <div className="p-2.5 rounded-2xl bg-cosmic-950/85 border border-slate-800/90">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                    <Flame className="w-3 h-3 text-emerald-400" />
                    {tr('ସାଧନା ଫଳ', 'साधना फल', 'Spiritual Benefit')}
                  </div>
                  <div className="text-xs text-emerald-200 font-semibold mt-0.5">{mBenefit}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive 6-Skin 108-Bead Mandapa + Audio Sanctuary + Pacer */}
        <div className="lg:col-span-5 bg-gradient-to-b from-cosmic-900/90 to-cosmic-950 border border-cosmic-gold/30 rounded-3xl p-5 flex flex-col items-center justify-between shadow-2xl space-y-3.5">
          {/* 6 Sacred Mala Skins Selector (2 Free + 4 VIP via Ad / ₹29 / PRO) */}
          <div className="w-full space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-bold text-amber-200">
                {activeSkin.emoji} {activeSkin.name[lang3]}
              </span>
              <span className="text-slate-400">{activeSkin.tradition[lang3]}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
              {VEDIC_MALA_SKINS.map(skin => {
                const unlocked = canVipSkins(skin.id);
                const selected = selectedSkinId === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    data-testid={`mala-skin-${skin.id}`}
                    onClick={() => handleSelectSkin(skin.id)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold cursor-pointer transition ${
                      selected
                        ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-amber-400/40'
                    }`}
                    title={skin.name[lang3]}
                  >
                    <span className={`w-3 h-3 rounded-full bg-gradient-to-br ${skin.swatchClass} border border-white/25`} />
                    <span>{skin.name[lang3].split(' ')[0]}</span>
                    {!unlocked && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D 108-Bead Perimeter SVG Ring */}
          <div className="relative flex items-center justify-center w-full max-w-[320px] aspect-square">
            <div
              className={`pointer-events-none absolute inset-4 rounded-full blur-2xl transition-all duration-300 ${
                beadPulse
                  ? 'bg-amber-400/35 scale-105'
                  : inBufferPhase
                  ? 'bg-amber-400/25 scale-100'
                  : pacerRunning || loopAudioRunning
                  ? 'bg-emerald-500/20 scale-100'
                  : 'bg-cosmic-gold/15 scale-95'
              }`}
            />

            <svg
              viewBox="0 0 360 360"
              className="w-full h-full drop-shadow-[0_12px_30px_rgba(0,0,0,0.75)] select-none"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="malaBeadOff" cx="35%" cy="30%" r="68%">
                  <stop offset="0%" stopColor={activeSkin.offStops[0]} />
                  <stop offset="45%" stopColor={activeSkin.offStops[1]} />
                  <stop offset="100%" stopColor={activeSkin.offStops[2]} />
                </radialGradient>
                <radialGradient id="malaBeadOn" cx="35%" cy="30%" r="68%">
                  <stop offset="0%" stopColor={activeSkin.onStops[0]} />
                  <stop offset="45%" stopColor={activeSkin.onStops[1]} />
                  <stop offset="100%" stopColor={activeSkin.onStops[2]} />
                </radialGradient>
                {activeSkin.navaratnaColors?.map((cols, gi) => (
                  <radialGradient key={gi} id={`navGem_${gi}`} cx="35%" cy="30%" r="68%">
                    <stop offset="0%" stopColor={cols[0]} />
                    <stop offset="50%" stopColor={cols[1]} />
                    <stop offset="100%" stopColor={cols[2]} />
                  </radialGradient>
                ))}
                <radialGradient id="sumeruCrown" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="35%" stopColor="#fde047" />
                  <stop offset="100%" stopColor="#b45309" />
                </radialGradient>
              </defs>

              <circle
                cx="180"
                cy="180"
                r="156"
                fill="none"
                stroke="rgba(251, 191, 36, 0.22)"
                strokeWidth="1.5"
              />
              <circle
                cx="180"
                cy="180"
                r="134"
                fill="none"
                stroke="rgba(148, 163, 184, 0.14)"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              <circle
                cx="180"
                cy="180"
                r="142"
                fill="none"
                stroke={activeSkin.arcColor}
                strokeWidth="3"
                strokeOpacity="0.68"
                strokeLinecap="round"
                transform="rotate(-90 180 180)"
                strokeDasharray="892.21"
                strokeDashoffset={(892.21 * (1 - progressRatio)).toFixed(2)}
              />

              {RING_BEADS.map(b => {
                const isLit = b.index < litBeadCount;
                const radius = b.isQuarterMarker ? '4.1' : '3.15';
                const fillGrad = activeSkin.navaratnaColors
                  ? isLit
                    ? 'url(#malaBeadOn)'
                    : `url(#navGem_${b.index % 9})`
                  : isLit
                  ? 'url(#malaBeadOn)'
                  : 'url(#malaBeadOff)';
                return (
                  <circle
                    key={b.index}
                    cx={b.cx}
                    cy={b.cy}
                    r={radius}
                    fill={fillGrad}
                    stroke={b.isQuarterMarker ? activeSkin.quarterStroke : isLit ? activeSkin.onStroke : activeSkin.offStroke}
                    strokeWidth={b.isQuarterMarker ? '0.9' : '0.45'}
                  />
                );
              })}

              <g transform="translate(180, 24)">
                <circle cx="0" cy="0" r="8.2" fill="url(#sumeruCrown)" stroke="#fffbeb" strokeWidth="1.2" />
                <polygon points="0,-13 -3,-7 3,-7" fill={activeSkin.arcColor} />
              </g>
            </svg>

            {/* Central Tactile Orb Button */}
            <button
              type="button"
              data-testid="mala-main-tap-btn"
              onClick={advanceOneBead}
              aria-label={t('tap_to_count')}
              className={`absolute w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-gradient-to-br ${activeSkin.orbBgClass} border-2 ${activeSkin.orbBorderClass} shadow-[inset_0_4px_20px_rgba(251,191,36,0.22),0_15px_35px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center p-4 cursor-pointer select-none touch-manipulation transition-transform duration-150 ${
                beadPulse ? 'scale-95 border-amber-300' : 'hover:scale-[1.02] hover:border-amber-300 active:scale-95'
              }`}
            >
              <div className="pointer-events-none absolute inset-3 rounded-full border border-amber-400/20" />
              <div className="text-2xl mb-0.5 drop-shadow">📿</div>
              <div className="text-4xl sm:text-5xl font-black font-serif bg-gradient-to-b from-amber-100 via-cosmic-gold to-amber-500 bg-clip-text text-transparent">
                {formatNumber(beadCount)}
              </div>
              <div className="text-[11px] text-slate-300 font-bold uppercase tracking-wider mt-0.5">
                / {formatNumber(japaTarget)} {t('beads_count_label')}
              </div>
              <div className="text-[10px] text-cosmic-saffron font-semibold mt-1.5 text-center leading-tight">
                {celebrated
                  ? tr('🎉 ସଂକଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ!', '🎉 संकल्प पूर्ण!', '🎉 Sankalpa Complete!')
                  : t('tap_to_count')}
              </div>
            </button>
          </div>

          {/* Post-Completion Celebration Quick Share & Certificate Strip */}
          {celebrated && (
            <div className="w-full rounded-2xl border border-emerald-400/50 bg-emerald-950/45 p-3 text-center space-y-2">
              <div className="text-xs font-black text-emerald-200">
                🙏 {tr('ସାଧୁବାଦ! ଆଜିର ଜପ ସଂକଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା!', 'साधुवाद! आज का जप संकल्प पूर्ण हुआ!', 'Blessed! Today’s Sankalpa Complete!')}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowViralCard(true)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-[11px] cursor-pointer"
                >
                  📲 {tr('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'Share Card')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCertModalVow(null);
                    setShowCertModal(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
                >
                  📜 {tr('ପ୍ରମାଣପତ୍ର PDF', 'सर्टिफिकेट PDF', 'Certificate PDF')}
                </button>
              </div>
            </div>
          )}

          {/* Offline WebAudio Sanctuary & Personal Voice 108× Looper Strip */}
          <div className="w-full rounded-2xl border border-white/10 bg-cosmic-950/85 p-3 space-y-2">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-bold text-amber-200 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('ପବିତ୍ର ନାଦ ଓ ସ୍ୱର ଲୁପର୍ (୧୦୦% ଅଫଲାଇନ୍)', 'पावन नाद व निज स्वर लूपर (ऑफ़लाइन)', 'Sacred WebAudio Sanctuary (Offline)')}</span>
              </span>
              {!canAudioStudio && (
                <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">
                  {tr('VIP (୧ ବିଜ୍ଞାପନ)', 'VIP (१ विज्ञापन)', 'VIP (1 Ad)')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setBeadClickOn(v => !v)}
                className={`px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  beadClickOn ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100' : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                📿 {tr('ମାଳା ସ୍ପର୍ଶ ନାଦ', 'मणका स्पर्श नाद', 'Bead Click')}
              </button>
              <button
                type="button"
                onClick={() => setBellOn(v => !v)}
                className={`px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  bellOn ? 'border-amber-400 bg-amber-500/20 text-amber-100' : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                🔔 {tr('432Hz ଘଣ୍ଟ', '432Hz घंटी', '432Hz Bell')}
              </button>
              <button
                type="button"
                data-testid="mala-om-drone-btn"
                onClick={handleToggleOmDrone}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  omDroneOn ? 'border-amber-300 bg-amber-500/30 text-amber-100' : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {!canAudioStudio && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                <span>{tr('136.1Hz ତାନପୁରା', '136.1Hz तानपुरा', '136.1Hz Tanpura')}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleBowl432}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  bowl432On ? 'border-cyan-300 bg-cyan-500/30 text-cyan-100' : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {!canAudioStudio && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                <span>{tr('7.83Hz ଧ୍ୟାନ', '7.83Hz ध्यान', '7.83Hz Bowl')}</span>
              </button>
              <button
                type="button"
                data-testid="mala-open-looper-modal-btn"
                onClick={() => requireAudioStudio(() => setCutterOpen(true))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-violet-400/40 bg-violet-500/15 text-violet-200 font-bold cursor-pointer hover:bg-violet-500/25"
              >
                {!canAudioStudio && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                <Mic className="w-3 h-3" />
                <span>{customAudio ? tr('ସ୍ୱର ସେଟ୍ ✓', 'स्वर सेट ✓', 'My Track ✓') : tr('ନିଜ ସ୍ୱର 108×', 'निज स्वर 108×', 'Rec / 108× Loop')}</span>
              </button>
              {customAudio && (
                <button
                  type="button"
                  onClick={() => void handleToggleLoopAudio()}
                  className={`px-2.5 py-1 rounded-xl font-black cursor-pointer ${
                    loopAudioRunning ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950'
                  }`}
                >
                  {loopAudioRunning ? tr('⏸ ସ୍ୱର ବନ୍ଦ', '⏸ रोकें', '⏸ Stop Loop') : tr('▶ 108× ଲୁପ୍', '▶ 108× लूप', '▶ Play 108×')}
                </button>
              )}
            </div>
          </div>

          {/* Synchronized Silent Prana-Laya Pacer & Timing Breakdown */}
          <div className="w-full space-y-2.5 bg-cosmic-950/85 border border-slate-800 rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5" />
                {tr('ନୀରବ ପ୍ରାଣ-ଳୟ ଓ ସ୍କ୍ରୋଲ୍ ଗତି', 'मौन प्राण-लय एवं स्क्रॉल गति', 'Silent Scroll & Prana Pacer')}
              </span>
              <span className="text-[10px] font-semibold text-amber-300">
                {formatSec(cycleTiming.totalCycleSeconds)} / {tr('ଜପ', 'जप', 'chant')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
              <div className="rounded-xl border border-slate-800 bg-cosmic-900/75 px-2 py-1">
                <div className="text-slate-400">{tr('ପାଠ ସମୟ', 'पाठ समय', 'Recite')}</div>
                <div className="font-bold text-sky-300">{formatSec(cycleTiming.scaledScrollSeconds)}</div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 px-2 py-1">
                <div className="text-slate-400">{tr('ଅତିରିକ୍ତ ବଫର୍', 'अतिरिक्त बफ़र', 'Buffer')}</div>
                <div className="font-bold text-amber-300">{`+${formatSec(cycleTiming.bufferSeconds)}`}</div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-2 py-1">
                <div className="text-slate-400">{tr('ମୋଟ ୧ ଜପ', 'कुल १ जप', 'Total')}</div>
                <div className="font-bold text-emerald-300">{formatSec(cycleTiming.totalCycleSeconds)}</div>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  inBufferPhase
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                    : 'bg-gradient-to-r from-emerald-400 via-amber-400 to-cosmic-gold'
                }`}
                style={{ width: `${pacerRunning ? pacerPhase : Math.round(progressRatio * 100)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (beadCount >= japaTarget) {
                    setBeadCount(0);
                    setCelebrated(false);
                    resetTeleprompterScroll();
                  }
                  setPacerRunning(r => !r);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-all ${
                  pacerRunning
                    ? 'bg-rose-950/60 border-rose-400/50 text-rose-200'
                    : 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200 hover:border-emerald-300'
                }`}
              >
                {pacerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>
                  {pacerRunning
                    ? tr('ବିରାମ', 'विराम', 'Pause')
                    : tr('ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଜପ', 'स्वतः-स्क्रॉल जप', 'Start Guided Scroll')}
                </span>
              </button>

              <div className="flex items-center gap-2 text-[11px]">
                <select
                  aria-label="japa target count"
                  value={japaTarget}
                  onChange={e => {
                    setPacerRunning(false);
                    setJapaTarget(parseInt(e.target.value, 10));
                    setBeadCount(0);
                    setCelebrated(false);
                    resetTeleprompterScroll();
                  }}
                  className="bg-cosmic-900 border border-slate-700 rounded-lg px-2 py-1.5 text-amber-200 font-bold cursor-pointer"
                >
                  {TARGET_OPTIONS.map(n => (
                    <option key={n} value={n}>
                      {formatNumber(n)}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cosmic-900 border border-slate-700 text-slate-300 hover:text-white cursor-pointer font-semibold"
                  title={t('reset_mala')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('reset_mala')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Multi-Day Anushthana Vows, Navagraha Targets, Personal Mantras & Ecosystem Bridge */}
      <AnushthanaPanel
        activeMantraId={selectedMantraId}
        activeMantraName={mName}
        vows={vows}
        customMantras={customMantras}
        streakDays={streakDays}
        onStartVow={v => {
          const next = [v, ...vows];
          setVows(next);
          saveAnushthanaVows(next);
        }}
        onDeleteVow={vid => {
          const next = vows.filter(x => x.id !== vid);
          setVows(next);
          saveAnushthanaVows(next);
        }}
        onSelectMantra={selectMantra}
        onAddCustomMantra={rec => {
          const next = [rec, ...customMantras];
          setCustomMantras(next);
          saveCustomGuruMantras(next);
        }}
        onDeleteCustomMantra={cid => {
          const next = customMantras.filter(x => x.id !== cid);
          setCustomMantras(next);
          saveCustomGuruMantras(next);
          if (selectedMantraId === cid) setSelectedMantraId('suktam-mrityunjaya');
        }}
        onOpenCertificate={v => {
          setCertModalVow(v || null);
          setShowCertModal(true);
        }}
      />

      {/* 6. Eyes-Closed Fullscreen Tactile Mode Portal */}
      {eyesClosedMode &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-testid="mala-eyes-closed-overlay"
            onClick={advanceOneBead}
            style={{ zIndex: 10020 }}
            className="fixed inset-0 z-[10020] bg-gradient-to-b from-[#04060d] via-[#090d19] to-[#020307] flex flex-col items-center justify-between p-6 select-none touch-manipulation cursor-pointer"
          >
            <div className="w-full max-w-md flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300/80 truncate">{toOdiaScript(mName, language)}</span>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setEyesClosedMode(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-slate-200 text-xs font-bold hover:bg-white/20 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{tr('ବାହାରନ୍ତୁ', 'बाहर निकलें', 'Exit Mode')}</span>
              </button>
            </div>

            <div className="text-center space-y-4 pointer-events-none">
              <div className="text-5xl">📿</div>
              <div
                className={`text-7xl sm:text-8xl font-black font-serif transition-transform duration-150 ${
                  beadPulse ? 'scale-110 text-amber-300' : 'text-amber-100'
                }`}
              >
                {formatNumber(beadCount)}
              </div>
              <div className="text-lg font-bold text-slate-400">
                / {formatNumber(japaTarget)}
              </div>
              <p className="text-xs sm:text-sm font-serif text-amber-200/80 max-w-md mx-auto leading-relaxed">
                {mantraSanskritDisplay}
              </p>
            </div>

            <div className="text-center text-[11px] text-slate-400 pointer-events-none">
              {tr(
                'ଆଖି ବନ୍ଦ କରି ସ୍କ୍ରିନ୍‌ର ଯେକୌଣସି ସ୍ଥାନରେ ଟ୍ୟାପ୍ କରନ୍ତୁ (କିମ୍ବା Space ଦବାନ୍ତୁ)',
                'आँखें बंद कर स्क्रीन पर कहीं भी टैप करें (या Space दबाएँ)',
                'Tap anywhere on the dark screen with eyes closed (or press Space)'
              )}
            </div>
          </div>,
          document.body
        )}

      {/* 7. Personal Mic / Audio 108× Cutter Modal */}
      <MantraAudioCutterModal
        isOpen={cutterOpen}
        onClose={() => setCutterOpen(false)}
        mantra={activeMantra}
        currentCustomAudio={customAudio}
        onAudioSaved={saved => setCustomAudio(saved)}
        onAudioDeleted={() => {
          setCustomAudio(null);
          setLoopAudioRunning(false);
          japaEngineRef.current?.stop(true);
        }}
      />

      {/* 8. WhatsApp Viral 108 Japa Blessing Card Modal */}
      <ViralJapaCardModal
        open={showViralCard}
        onClose={() => setShowViralCard(false)}
        mantraName={toOdiaScript(mName, language)}
        mantraTextOriginal={activeMantra.text.original}
        devataName={mDevata}
        sessionTarget={Math.max(beadCount, japaTarget)}
        todayChants={todayChants}
        totalLifetimeChants={totalLifetimeChants}
        streakDays={streakDays}
        cityLabel={activeCityLabel}
        tithiLabel={tithiDisplayLabel}
        nakshatraLabel={todaySignals.moonNakshatraName[lang3]}
        dateLabel={todayDateKey}
      />

      {/* 9. Royal A4 Sanskrit Japa Siddhi Certificate Studio Modal */}
      <JapaCertificateModal
        open={showCertModal}
        onClose={() => setShowCertModal(false)}
        mantraId={certModalVow?.mantraId || selectedMantraId}
        mantraName={certModalVow?.mantraName || toOdiaScript(mName, language)}
        devataName={mDevata}
        rishiName={mRishi}
        verifiedChants={certModalVow ? Math.max(certModalVow.completedChants, 108) : Math.max(beadCount, todayChants, 108)}
        streakDays={streakDays}
        devoteeName={devoteeName}
        gotra={devoteeGotra}
        cityLabel={activeCityLabel}
        tithiLabel={tithiDisplayLabel}
        nakshatraLabel={todaySignals.moonNakshatraName[lang3]}
        dateLabel={todayDateKey}
      />

      {/* 10. Opt-In Rewarded Ad Modal (Zero Forced Interruptions During Japa) */}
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
    </div>
  );
};
