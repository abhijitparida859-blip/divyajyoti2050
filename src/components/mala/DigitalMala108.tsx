// ============================================================================
//  DIGITAL MALA 108 — SACRED VEDIC SADHANA STUDIO & TELEPROMPTER
// ============================================================================
//  • 34 mantras, Chalisas, Stotras & Personal Guru Mantras
//  • 6 mala skins, all free
//  • Offline sounds made on the phone (bead click, bell, Om tanpura, soft hum,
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
  RotateCcw, Sparkles, ChevronLeft, ChevronRight, Flame, Clock,
  CircleDot, BookOpen, Compass, Wind, Play, Pause,
  ShieldCheck, Sparkle, Award, Layers, ScrollText, Gauge,
  Volume2, Music, Mic, Eye, MessageCircle, FileText, MapPin, X,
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
import { deleteCustomAudio, getCustomAudio, type CustomAudioLoaded } from '../../core/japa/custom_audio_storage';
import { MantraAudioCutterModal } from './MantraAudioCutterModal';
import {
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
  vowMantraName,
  loadJapaDailyHistory,
  recordDailyJapaHistory,
  saveAnushthanaVows,
  saveCustomGuruMantras,
  replaceCustomGuruMantra,
} from '../../core/japa/anushthanaEngine';
import { flowersFor, isNewTap, isRestingTap, loadMalaLook, saveMalaLook, type MalaLook } from '../../core/japa/malaLook';
import { getThemeMeta, useAppearance } from '../../core/ui/appearance';
import { addJapaToVows, loadMantraJapaToday, malasEarned, recordMantraJapaToday } from '../../core/japa/japaCount';
import { loadUnfinishedMala, saveUnfinishedMala } from '../../core/japa/malaResume';
import { useCommerce } from '../../core/commerce/useCommerce';
import { SmartBannerAd } from '../commerce/SmartBannerAd';
import { AnushthanaPanel } from './AnushthanaPanel';
import { ViralJapaCardModal } from './ViralJapaCardModal';
import { JapaCertificateModal } from './JapaCertificateModal';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { DetailScreen } from '../ui/DetailScreen';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { useKeepsRunning, usePageUnseen } from '../../core/ui/keepRunning';
import { useKeepAwake } from '../../core/ui/keepAwake';
import { onIndianClock } from '../../core/geo/indianClock';
import { MantraPlayer, type MantraPlayerState } from '../../core/audio/mantraPlayer';
import { loadMantraMusic, mantraVoiceOf, musicFor, saveMantraMusic, type MantraMusicPrefs } from '../../core/japa/mantraVoices';
import { JapaHistoryCard } from './JapaHistoryCard';
import { MantraVoiceCard, useSungWords } from './MantraVoiceCard';
import {
  MALA_HUBS,
  MALA_SCREEN_TOOLS,
  BeadPicture,
  MalaPhoneHome,
  hubOfMalaTool,
  type MalaHubId,
  type MalaToolId,
} from './MalaPhoneHome';
import { MalaLookPage, MalaLookSwitch, MalaStage, malaLookClass } from './MalaLooks';
import { parseDateTimeWithTimezone } from '../../core/jataka/kundali_engine';
import type { PlanetName } from '../../types/jataka';

const TOTAL_BEADS_RING = 108;
const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0] as const;
const BUFFER_OPTIONS = [0, 3, 5, 8] as const;
const TARGET_OPTIONS = [11, 21, 27, 54, 108, 1008] as const;
const MALA_SOUND_KEY = 'divyajyoti_mala_sounds_v1';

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
  nakshatra: 'border-dj-pink/40 bg-dj-pink/10',
  vara: 'border-dj-accent/40 bg-dj-accent/10',
  hora: 'border-dj-info/40 bg-dj-info/10',
  sadhana: 'border-dj-good/40 bg-dj-good/10',
};
const KIND_EMOJI: Record<string, string> = {
  nakshatra: '🌙',
  vara: '☀️',
  hora: '⏳',
  sadhana: '🕉️',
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
    return getMalaSkinById(readStr('divyajyoti_mala_skin_v1', 'rudraksha') as MalaSkinId).id;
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
  // A mala left unfinished goes on at its bead, if its mantra is still there.
  const [resumed] = useState(() => {
    const kept = loadUnfinishedMala();
    if (!kept || (initialMantraId && initialMantraId !== kept.mantraId)) return null;
    const mantra = customMantras.map(customRecordToMantra).find(m => m.id === kept.mantraId) || getMantraById(kept.mantraId);
    return mantra ? { ...kept, mantra } : null;
  });
  const [activeCategory, setActiveCategory] = useState<MantraCategory>(resumed?.mantra.category ?? 'suktam');
  const [selectedMantraId, setSelectedMantraId] = useState<string>(resumed?.mantraId ?? (initialMantraId || 'suktam-mrityunjaya'));
  const [viniyogaExpanded, setViniyogaExpanded] = useState<boolean>(true);
  const [recitationMode, setRecitationMode] = useState<'mula' | 'full'>(resumed && isMultiVerseByDefault(resumed.mantra) ? 'full' : 'mula');
  const [scrollSpeed, setScrollSpeed] = useState<number>(1.0);
  const [bufferSeconds, setBufferSeconds] = useState<number>(3);
  const [readerFontSize, setReaderFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  // --- Counting & Daily Persistence -----------------------------------------
  const [todayDateKey, setTodayDateKey] = useState<string>(() => formatLocalDateKey());
  const [japaTarget, setJapaTarget] = useState<number>(resumed?.target ?? 108);
  const [beadCount, setBeadCount] = useState<number>(resumed?.count ?? 0);
  const [todayChants, setTodayChants] = useState<number>(() => readInt(`divyajyoti_today_chants_${formatLocalDateKey()}`, 0));
  const [completedMalas, setCompletedMalas] = useState<number>(() => readInt('divyajyoti_malas', 0));
  // Today's count of the mantra on the mala (for the certificate and the card).
  const [mantraToday, setMantraToday] = useState<number>(0);
  const [totalLifetimeChants, setTotalLifetimeChants] = useState<number>(() => readInt('divyajyoti_chants', 0));
  const [celebrated, setCelebrated] = useState<boolean>(false);
  const [beadPulse, setBeadPulse] = useState<boolean>(false);
  const [eyesClosedMode, setEyesClosedMode] = useState<boolean>(false);

  // Phone layout (< 1024px): one short home and a tool screen at a time.
  const [isPhone, setIsPhone] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? !window.matchMedia('(min-width: 1024px)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setIsPhone(!mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  const [phoneTool, setPhoneTool] = useState<MalaToolId | null>(null);
  /** Look of the phone page, picked by the user. It draws the count, it does not own it. */
  const [look, setLook] = useState<MalaLook>(loadMalaLook);
  const changeLook = (next: MalaLook) => {
    setLook(next);
    saveMalaLook(next);
  };
  const [appearance] = useAppearance();
  const themeDark = getThemeMeta(appearance.theme).mode !== 'light';
  useBackToClose(isPhone && phoneTool !== null, 'mala-tool', () => setPhoneTool(null));
  useBackToClose(eyesClosedMode, 'mala-eyes-closed', () => setEyesClosedMode(false));

  // --- Offline WebAudio Soundscapes & Voice/Custom 108× Looper --------------
  // Bead click and bell are remembered (MALA_SOUND_KEY); tanpura and hum are never switched on by
  // themselves when the page opens.
  const [beadClickOn, setBeadClickOn] = useState<boolean>(() => readStr(MALA_SOUND_KEY).includes('click'));
  const [bellOn, setBellOn] = useState<boolean>(() => {
    const v = readStr(MALA_SOUND_KEY, 'bell');
    return v.includes('bell');
  });
  useEffect(() => {
    try {
      localStorage.setItem(MALA_SOUND_KEY, [beadClickOn && 'click', bellOn && 'bell'].filter(Boolean).join(',') || 'none');
    } catch {
      /* ignore */
    }
  }, [beadClickOn, bellOn]);
  const [omDroneOn, setOmDroneOn] = useState<boolean>(false);
  const [bowl432On, setBowl432On] = useState<boolean>(false);
  const [cutterOpen, setCutterOpen] = useState<boolean>(false);
  const [customAudio, setCustomAudio] = useState<CustomAudioLoaded | null>(null);
  const [loopAudioRunning, setLoopAudioRunning] = useState<boolean>(false);
  const japaEngineRef = useRef<JapaAudioEngine | null>(null);
  // The recited mantra with its music
  const [sung, setSung] = useState<MantraPlayerState>('idle');
  const [sungProblem, setSungProblem] = useState<boolean>(false);
  const [musicPrefs, setMusicPrefs] = useState<MantraMusicPrefs>(loadMantraMusic);
  const [voicePick, setVoicePick] = useState<string>('');
  const sungRef = useRef<MantraPlayer | null>(null);

  // --- Windows -------------------------------------------
  const [showViralCard, setShowViralCard] = useState<boolean>(false);
  const [certModalVow, setCertModalVow] = useState<AnushthanaVow | null>(null);
  const [showCertModal, setShowCertModal] = useState<boolean>(false);

  // --- Auto-Scroll & Silent Pacer State -------------------------------------
  const [pacerRunning, setPacerRunning] = useState<boolean>(false);
  const [pacerPhase, setPacerPhase] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [inBufferPhase, setInBufferPhase] = useState<boolean>(false);
  const [activeVerseIdx, setActiveVerseIdx] = useState<number>(0);

  const teleprompterRef = useRef<HTMLDivElement>(null);
  const beadRef = useRef<number>(beadCount);
  const todayRef = useRef<number>(todayChants);
  const todayKeyRef = useRef<string>(todayDateKey);
  const totalRef = useRef<number>(totalLifetimeChants);
  const malasRef = useRef<number>(completedMalas);
  const celebratedRef = useRef<boolean>(celebrated);
  const targetRef = useRef<number>(japaTarget);
  const isPhoneRef = useRef<boolean>(isPhone);
  const lastTapRef = useRef<number>(-1e9);
  const beadClickRef = useRef<boolean>(beadClickOn);
  const bellRef = useRef<boolean>(bellOn);
  /** Place in the round of the mantras left in the middle during this visit. */
  const leftRef = useRef(new Map<string, { count: number; target: number }>());

  useEffect(() => { beadRef.current = beadCount; }, [beadCount]);
  useEffect(() => {
    saveUnfinishedMala({ mantraId: selectedMantraId, count: beadCount, target: japaTarget });
  }, [selectedMantraId, beadCount, japaTarget]);
  useEffect(() => { todayRef.current = todayChants; }, [todayChants]);
  useEffect(() => { todayKeyRef.current = todayDateKey; }, [todayDateKey]);
  useEffect(() => { totalRef.current = totalLifetimeChants; }, [totalLifetimeChants]);
  useEffect(() => { malasRef.current = completedMalas; }, [completedMalas]);
  useEffect(() => { celebratedRef.current = celebrated; }, [celebrated]);
  useEffect(() => { targetRef.current = japaTarget; }, [japaTarget]);
  useEffect(() => { isPhoneRef.current = isPhone; }, [isPhone]);
  useEffect(() => { beadClickRef.current = beadClickOn; }, [beadClickOn]);
  useEffect(() => { bellRef.current = bellOn; }, [bellOn]);

  const stopVoice = useCallback(() => {
    japaEngineRef.current?.stop(true);
    setLoopAudioRunning(false);
    sungRef.current?.stop();
  }, []);
  /** The round is full: the own voice stops, the recited mantra goes over into its ending. */
  const endVoice = useCallback(() => {
    japaEngineRef.current?.stop(true);
    setLoopAudioRunning(false);
    sungRef.current?.finish();
  }, []);

  // Rollover daily counter if midnight crosses during session
  useEffect(() => {
    const dk = formatLocalDateKey();
    if (dk !== todayDateKey) {
      todayKeyRef.current = dk;
      setTodayDateKey(dk);
      setTodayChants(readInt(`divyajyoti_today_chants_${dk}`, 0));
    }
  }, [minuteTick, todayDateKey]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      try {
        japaEngineRef.current?.stop(true);
        sungRef.current?.stop();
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

  useEffect(() => {
    setMantraToday(loadMantraJapaToday(selectedMantraId, todayDateKey));
  }, [selectedMantraId, todayDateKey]);

  // Load saved custom voice/audio for currently selected mantra
  useEffect(() => {
    let cancelled = false;
    stopVoice();
    setCustomAudio(null); // never the voice of the mantra before
    void getCustomAudio(selectedMantraId).then(found => {
      if (!cancelled) setCustomAudio(found);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedMantraId, stopVoice]);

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
    // Weekday and Hora of the Panchang: on the Indian clock, and from sunrise to sunrise (at 4 in the morning
    // of Monday it is still Sunday's Vaara, as on the Panchang page).
    const horaSignal = computeCurrentHoraSignal(onIndianClock(now), activeCity.lat, activeCity.lon);
    return {
      weekdayIdx: horaSignal.weekdayIdx,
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
  const indiaDayKey = formatLocalDateKey(onIndianClock(new Date()));
  const todayPanchangaDay = useMemo(() => {
    try {
      return calculateOdiaCalendarDay(
        onIndianClock(new Date()),
        activeCity.lat,
        activeCity.lon,
        activeStateEn === 'Odisha' ? 'kohinoor' : 'drik_all_india',
        activeStateEn
      );
    } catch {
      return null;
    }
  }, [activeCity.lat, activeCity.lon, activeStateEn, indiaDayKey]);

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
    // "Amuka" (so-and-so) is the word the sankalpa texts themselves leave in place of a name
    // or gotra that is not filled in; nothing is guessed for the user.
    const defaultName = language === 'or' ? 'ଅମୁକ' : language === 'hi' ? 'अमुक' : 'Amuka';
    const defaultGotra = language === 'or' ? 'ଅମୁକ' : language === 'hi' ? 'अमुक' : 'Amuka';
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

  // todayDateKey: the streak is worked out again when the day changes with the page open.
  const streakDays = useMemo(() => computeJapaStreakDays(dailyHistory), [dailyHistory, todayDateKey]);
  const activeSkin = useMemo(() => getMalaSkinById(selectedSkinId), [selectedSkinId]);

  const activeMantraName = activeMantra.name[lang3] ?? activeMantra.name.en;
  const activeDevataName = activeMantra.devata[lang3] ?? activeMantra.devata.en;

  // --- Persistence & Celebration --------------------------------------------
  const persistStats = useCallback(
    (lifetime: number, malas: number, daily: number, dayKey: string) => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('divyajyoti_chants', lifetime.toString());
          localStorage.setItem('divyajyoti_malas', malas.toString());
          localStorage.setItem(`divyajyoti_today_chants_${dayKey}`, daily.toString());
        }
      } catch {
        /* ignore */
      }
    },
    []
  );

  const celebrateComplete = useCallback(() => {
    try {
      // The ending of the music has its own bell.
      if (bellRef.current && !sungRef.current?.hasMusic) {
        audioSynth.playTempleChime();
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
    if (isPhoneRef.current) return; // each look of the phone page has a finish of its own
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
      endVoice();
      return;
    }

    const nextBead = Math.min(prevBead + 1, target);
    const nextLifetime = totalRef.current + 1;
    // The day is read now, not at the next minute tick: a count right after midnight belongs
    // to the new day in "today", in the history and in the vows alike.
    const dateK = formatLocalDateKey();
    if (dateK !== todayKeyRef.current) {
      todayKeyRef.current = dateK;
      todayRef.current = readInt(`divyajyoti_today_chants_${dateK}`, 0);
      setTodayDateKey(dateK);
    }
    const nextToday = todayRef.current + 1;
    const nextMalas = malasRef.current + malasEarned(nextBead, target);

    beadRef.current = nextBead;
    totalRef.current = nextLifetime;
    todayRef.current = nextToday;
    malasRef.current = nextMalas;

    setBeadCount(nextBead);
    setTotalLifetimeChants(nextLifetime);
    setTodayChants(nextToday);
    setCompletedMalas(nextMalas);
    persistStats(nextLifetime, nextMalas, nextToday, dateK);
    setMantraToday(recordMantraJapaToday(selectedMantraId, dateK));

    // Log daily streak + sync matching active Anushthana Vows (a finished vow takes no more)
    // Written once here, not inside the state updater: React may run an updater twice.
    setDailyHistory(recordDailyJapaHistory(1, dateK));
    setVows(prev => {
      if (prev.length === 0) return prev;
      const { vows: updated, changed } = addJapaToVows(prev, selectedMantraId, dateK);
      if (changed) saveAnushthanaVows(updated);
      return updated;
    });

    setBeadPulse(true);
    window.setTimeout(() => setBeadPulse(false), 180);

    const quarter = nextBead % 27 === 0 && nextBead < target;
    // While a mantra is heard no bead clicks into it, and the phone does not shake at every japa.
    const heard = sungRef.current !== null && sungRef.current.now !== 'idle';
    try {
      if (beadClickRef.current && !heard && nextBead < target) {
        audioSynth.playBeadClick();
      }
      if (bellRef.current && quarter && !sungRef.current?.hasMusic) {
        // Eyes closed, the ear tells: a small bell at each quarter, the big one at each full mala.
        if (nextBead % 108 === 0) audioSynth.playTempleChime();
        else audioSynth.playQuarterBell();
      }
    } catch {
      /* ignore */
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (quarter || !heard) navigator.vibrate(quarter ? 45 : 20);
      }
    } catch {
      /* ignore */
    }

    if (nextBead >= target && !celebratedRef.current) {
      celebratedRef.current = true;
      setCelebrated(true);
      setPacerRunning(false);
      endVoice(); // the round is full, whether the voice, the thumb or both filled it
      celebrateComplete();
    }
  }, [celebrateComplete, persistStats, selectedMantraId, endVoice]);
  // The voice player is made once and lives longer than one mantra: it always calls the present counter,
  // else its japa would go to the mantra that was open when it first played.
  const advanceRef = useRef(advanceOneBead);
  useEffect(() => { advanceRef.current = advanceOneBead; }, [advanceOneBead]);

  // A touch of the hand. A trembling thumb can touch twice in one breath: that is one japa.
  // The time is that of the touch itself, not of the moment a busy phone gets to it.
  const tapOneBead = useCallback((now: number = performance.now()) => {
    if (!isNewTap(lastTapRef.current, now)) return;
    lastTapRef.current = now;
    advanceOneBead();
  }, [advanceOneBead]);

  // What every counting surface takes. A thumb that rests half a second or longer gives no click on Android,
  // so its lifting counts (scrolling cancels the touch and never comes here); the magnifier stays away.
  const holdRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const tapSurface = {
    'data-no-lens': '',
    onClick: (e: React.MouseEvent) => tapOneBead(e.timeStamp),
    onPointerDown: (e: React.PointerEvent) => {
      const button = (e.target as Element).closest('button');
      const own = !button || button === e.currentTarget; // not the "leave" button of the eyes-closed screen
      holdRef.current = e.isPrimary && own ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null;
    },
    onPointerCancel: () => {
      holdRef.current = null;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const h = holdRef.current;
      holdRef.current = null;
      if (h && e.isPrimary && e.pointerType === 'touch' && isRestingTap(h, { x: e.clientX, y: e.clientY, at: e.timeStamp })) tapOneBead(e.timeStamp);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  // Keyboard Spacebar / Enter support for tactile eyes-closed counting
  useEffect(() => {
    if (!eyesClosedMode || typeof window === 'undefined') return;
    // The button that opened this screen must not take the Space key as well
    (document.activeElement as HTMLElement | null)?.blur?.();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        if (!ev.repeat) tapOneBead(ev.timeStamp);
      } else if (ev.code === 'Escape') {
        setEyesClosedMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [eyesClosedMode, tapOneBead]);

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
    let last = performance.now();

    const timer = window.setInterval(() => {
      const { scaledScrollSeconds, totalCycleSeconds } = timingRef.current;
      const vCount = Math.max(1, verseCountRef.current);
      // By the clock: on a busy phone the ticks come late, and 5 seconds must stay 5 seconds. A long gap
      // (the app was behind another one) counts as a pause, not as japa.
      const at = performance.now();
      elapsed += Math.min(0.5, Math.max(0, (at - last) / 1000));
      last = at;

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

      setRemainingSeconds(Math.max(1, Math.ceil(totalCycleSeconds - elapsed)));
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

  // Another page is opened: a japa that plays and counts goes on, and so do the tanpura and the hum. The
  // silent scroll stops, as nobody reads along any more.
  const unseen = usePageUnseen();
  useEffect(() => {
    if (!unseen) return;
    setPacerRunning(false);
    setPhoneTool(null);
    setEyesClosedMode(false);
  }, [unseen]);
  // Eyes closed, or the count goes by itself: nobody touches the screen, and it must not go dark meanwhile
  useKeepAwake(!unseen && (eyesClosedMode || pacerRunning));
  useKeepsRunning(
    'mala',
    sung !== 'idle'
      ? { title: tr('ମନ୍ତ୍ର ଶୁଣା ଚାଲିଛି', 'मंत्र जप सुन रहे हैं', 'Mantra japa is playing'), note: `${formatNumber(beadCount)}/${formatNumber(japaTarget)}` }
      : loopAudioRunning
      ? { title: tr('ଜପ ଚାଲିଛି', 'जप चल रहा है', 'Japa is running'), note: `${formatNumber(beadCount)}/${formatNumber(japaTarget)}` }
      : omDroneOn
      ? { title: tr('ତାନପୁରା ବାଜୁଛି', 'तानपुरा बज रहा है', 'Tanpura is playing'), note: '' }
      : bowl432On
      ? { title: tr('ଗୁଞ୍ଜନ ବାଜୁଛି', 'गूँज बज रही है', 'Soft hum is playing'), note: '' }
      : null,
    () => {
      stopVoice();
      audioSynth.stopAll();
      setOmDroneOn(false);
      setBowl432On(false);
    }
  );

  /** A new round from the first bead. */
  const newRound = () => {
    beadRef.current = 0; // at once: a voice or a tap may count before the next drawing
    celebratedRef.current = false;
    setBeadCount(0);
    setCelebrated(false);
    resetTeleprompterScroll();
  };
  const handleReset = () => {
    setPacerRunning(false);
    stopVoice();
    newRound();
  };

  const selectMantra = (id: string) => {
    if (id === selectedMantraId) return; // already on the mala: a second tap must not empty the round
    // An own mantra saved a moment ago is not in this drawing's list yet, but it is on the phone
    const own = loadCustomGuruMantras().find(cm => cm.id === id);
    const m = own ? customRecordToMantra(own) : getMantraById(id);
    if (!m) return;
    setPacerRunning(false);
    stopVoice();
    // Another mantra begins its own round; the one left in the middle goes on when the user comes back to it
    const left = leftRef.current;
    if (beadRef.current > 0 && beadRef.current < japaTarget) left.set(selectedMantraId, { count: beadRef.current, target: japaTarget });
    else left.delete(selectedMantraId);
    const back = left.get(id);
    setSelectedMantraId(id);
    setActiveCategory(m.category);
    setRecitationMode(isMultiVerseByDefault(m) ? 'full' : 'mula');
    newRound();
    if (back && back.target === japaTarget) {
      beadRef.current = back.count;
      setBeadCount(back.count);
    }
  };

  // --- Mala, sounds and the own voice (all free) ---
  const handleSelectSkin = (skinId: MalaSkinId) => {
    setSelectedSkinId(skinId);
    try {
      localStorage.setItem('divyajyoti_mala_skin_v1', skinId);
    } catch {
      /* ignore */
    }
  };

  const handleToggleOmDrone = () => {
    try {
      const active = audioSynth.toggleOmDrone(0.24);
      setOmDroneOn(active);
    } catch {
      setOmDroneOn(false);
    }
  };

  const handleToggleBowl432 = () => {
    try {
      const active = audioSynth.toggleBowlHum(0.25);
      setBowl432On(active);
    } catch {
      setBowl432On(false);
    }
  };

  const changeTarget = (n: number) => {
    setPacerRunning(false);
    // A mantra that is heard goes on: its music simply ends at the new count
    if (sung !== 'playing' || beadRef.current >= n) stopVoice();
    setJapaTarget(n);
    // The beads already told stay, unless the new target is not larger than them
    if (celebrated || beadRef.current >= n) newRound();
  };
  const togglePacer = () => {
    stopVoice(); // one counter at a time, else each japa counts twice
    if (!pacerRunning && beadRef.current >= japaTarget) newRound();
    setPacerRunning(r => !r);
  };

  /** The window for the own voice: nothing else may sound or count while it listens. */
  const openCutter = () => {
    setPacerRunning(false);
    stopVoice();
    setCutterOpen(true);
  };

  const handleToggleLoopAudio = async () => {
    if (loopAudioRunning) {
      stopVoice();
      return;
    }
    if (!customAudio) {
      openCutter();
      return;
    }
    setPacerRunning(false); // one counter at a time, else each japa counts twice
    if (beadRef.current >= targetRef.current) newRound();
    if (!japaEngineRef.current) {
      japaEngineRef.current = new JapaAudioEngine({
        onCycle: () => advanceRef.current(),
        onComplete: () => setLoopAudioRunning(false),
        onStop: () => setLoopAudioRunning(false),
      });
    }
    const ok = await japaEngineRef.current.start(
      activeMantra,
      0,
      { url: customAudio.url, start: customAudio.start, end: customAudio.end },
      Infinity // the page knows the count (the thumb may count along) and stops the voice at the target
    );
    setLoopAudioRunning(ok);
  };

  // --- The recited mantra: heard and counted by itself ---
  const mantraVoice = mantraVoiceOf(selectedMantraId, voicePick);
  const sungWords = useSungWords(mantraVoice, sung !== 'idle', language);
  const playSung = (prefs: MantraMusicPrefs = musicPrefs, voice = mantraVoice) => {
    if (!voice) return;
    setPacerRunning(false); // one counter at a time, else each japa counts twice
    stopVoice();
    // The tanpura and the hum stand on another note than the voice
    audioSynth.stopAll();
    setOmDroneOn(false);
    setBowl432On(false);
    if (beadRef.current >= targetRef.current) newRound();
    setSungProblem(false);
    sungRef.current ??= new MantraPlayer({
      onJapa: () => advanceRef.current(),
      told: () => beadRef.current,
      left: () => targetRef.current - beadRef.current,
      onState: setSung,
      onProblem: () => setSungProblem(true),
    });
    void sungRef.current.start(voice, musicFor(voice, prefs.music), prefs.volume);
  };
  const toggleSung = () => (sung === 'idle' ? playSung() : stopVoice());
  const changeMusic = (prefs: MantraMusicPrefs) => {
    setMusicPrefs(prefs);
    saveMantraMusic(prefs);
    if (sung === 'idle') return;
    if (prefs.music !== musicPrefs.music) playSung(prefs);
    else sungRef.current?.setVolume(prefs.volume);
  };
  const pickVoice = (id: string) => {
    setVoicePick(id);
    if (sung !== 'idle') playSung(musicPrefs, mantraVoiceOf(selectedMantraId, id));
  };

  const formatSec = (val: number) =>
    tr(`${formatNumber(val)} ସେ.`, `${formatNumber(val)} से.`, `${val}s`);

  const mName = activeMantraName;
  const isOwnMantra = allCustomAsMantras.some(m => m.id === activeMantra.id);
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

  const mantraSanskritDisplay = sungWords ?? toOdiaScript(activeMantra.text.original, language);

  // ---- Sections. Each is drawn once: on a wide screen in the stacked page, on a phone in
  // its own tool screen (MALA_HUBS in MalaPhoneHome.tsx).
  const secHeader = (
      <div className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface p-5 sm:p-6 shadow-sm">
        <div className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-dj-accent/10 blur-3xl" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-dj-accent/40 bg-dj-accent/10 px-3 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wider text-dj-accent">
                <CircleDot className="w-3.5 h-3.5 text-dj-accent" />
                {t('mala_counter')}
              </span>
              <span
                data-testid="mala-location-badge"
                className="inline-flex items-center gap-1 rounded-full border border-dj-line bg-dj-surface-2 px-2.5 py-0.5 text-[0.6875rem] text-dj-text font-semibold"
              >
                <MapPin className="w-3 h-3 text-dj-accent" />
                <span>{activeCityLabel}</span>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif text-dj-accent">
              {t('mala_hero_title')}
            </h2>
            <p className="text-xs text-dj-text/85">
              {tr(
                '୬ ପବିତ୍ର ମାଳା • ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ଳୋକ ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଓ ପ୍ରାଣ-ଳୟ ନୀରବ ଜପ',
                '६ पावन माला • सम्पूर्ण श्लोक स्वतः-स्क्रॉल एवं प्राण-लय मौन जप',
                '6 malas • whole verses that scroll by themselves, silent japa at the pace of the breath'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="mala-eyes-closed-btn"
                onClick={() => setEyesClosedMode(true)}
                className="inline-flex min-h-[2.75rem] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dj-pink/15 border border-dj-pink/40 text-dj-pink text-[0.6875rem] font-bold hover:bg-dj-pink/15 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-dj-pink" />
                <span>{tr('ଆଖି ବନ୍ଦ ଜପ ମୋଡ୍', 'आँखें बंद जप मोड', 'Eyes-Closed Tap Mode')}</span>
              </button>
              <button
                type="button"
                data-testid="open-viral-japa-card-btn"
                onClick={() => setShowViralCard(true)}
                className="inline-flex min-h-[2.75rem] items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dj-good/40 bg-dj-good/15 text-dj-good text-[0.6875rem] font-black cursor-pointer"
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
                className="inline-flex min-h-[2.75rem] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dj-accent/20 border border-dj-accent/45 text-dj-text text-[0.6875rem] font-bold hover:bg-dj-accent/30 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-dj-accent" />
                <span>{tr('ଜପ ସିଦ୍ଧି ପ୍ରମାଣପତ୍ର PDF', 'जप सिद्धि प्रमाणपत्र PDF', 'Japa Certificate PDF')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
            <div className="text-center bg-dj-surface-2 border border-dj-accent/25 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[0.6875rem] text-dj-muted uppercase font-bold">{t('rounds_completed')}</div>
              <div className="text-lg font-black text-dj-accent mt-0.5">{formatNumber(completedMalas)}</div>
            </div>
            <div className="text-center bg-dj-surface-2 border border-dj-line px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[0.6875rem] text-dj-muted uppercase font-bold">{t('total_chants')}</div>
              <div className="text-lg font-black text-dj-info mt-0.5">{formatNumber(totalLifetimeChants)}</div>
            </div>
            <div className="text-center bg-dj-surface-2 border border-dj-good/40 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[0.6875rem] text-dj-muted uppercase font-bold">{tr('ଆଜିର ଜପ', 'आज का जप', "Today's Japa")}</div>
              <div className="text-lg font-black text-dj-good mt-0.5">
                {formatNumber(todayChants)}
                <span className="text-[0.6875rem] text-dj-muted font-normal">
                  {' '}• {formatNumber(beadCount)}/{formatNumber(japaTarget)}
                </span>
              </div>
            </div>
            <div className="text-center bg-dj-surface-2 border border-dj-accent-2/40 px-3 py-2.5 rounded-2xl shadow-inner">
              <div className="text-[0.6875rem] text-dj-muted uppercase font-bold">{tr('ନିୟମିତ ଧାରା', 'दैनिक स्ट्रीक', 'Streak')}</div>
              <div className="text-lg font-black text-dj-accent-2 mt-0.5">
                🔥 {formatNumber(streakDays)} {tr('ଦିନ', 'दिन', 'd')}
              </div>
            </div>
          </div>
        </div>
      </div>
  );

  const secSankalpa = vedicSankalpa ? (
        <div
          data-testid="mala-vedic-sankalpa-card"
          className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-4 space-y-2.5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-dj-accent">
              <span>🕉️</span>
              <span>
                {tr(
                  `ଆଜିର ଦେଶ-କାଳ ବୈଦିକ ସଂକଳ୍ପ (${activeCityLabel})`,
                  `आज का देश-काल वैदिक संकल्प (${activeCityLabel})`,
                  `Today's Vedic Desha-Kala Sankalpa (${activeCityLabel})`
                )}
              </span>
            </div>
            {!isPhone && <button
              type="button"
              onClick={() => setSankalpaExpanded(e => !e)}
              className="min-h-[2.75rem] text-[0.6875rem] font-bold text-dj-accent hover:text-dj-text cursor-pointer"
            >
              {sankalpaExpanded ? tr('ସଂକୁଚିତ', 'संकुचित करें', 'Hide Inputs') : tr('ନାମ ଓ ଗୋତ୍ର ଯୋଡ଼ନ୍ତୁ', 'नाम व गोत्र जोड़ें', 'Customize Name & Gotra')}
            </button>}
          </div>

          {(sankalpaExpanded || isPhone) && (
            <div data-testid="mala-sankalpa-inputs" className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <input
                type="text"
                value={devoteeName}
                onChange={e => {
                  setDevoteeName(e.target.value);
                  try { localStorage.setItem('divyajyoti_sankalpa_name_v1', e.target.value); } catch { /* ignore */ }
                }}
                placeholder={tr('ସାଧକଙ୍କ ନାମ', 'साधक का नाम', 'Your Name')}
                className="min-h-[2.75rem] bg-dj-surface-2 border border-dj-line rounded-xl px-3 py-2 text-sm text-dj-text placeholder:text-dj-muted"
              />
              <input
                type="text"
                value={devoteeGotra}
                onChange={e => {
                  setDevoteeGotra(e.target.value);
                  try { localStorage.setItem('divyajyoti_sankalpa_gotra_v1', e.target.value); } catch { /* ignore */ }
                }}
                placeholder={tr('ଗୋତ୍ର (ଯଥା: କାଶ୍ୟପ / ଭରଦ୍ୱାଜ)', 'गोत्र (जैसे: कश्यप / भारद्वाज)', 'Gotra (e.g. Kashyapa / Bharadwaja)')}
                className="min-h-[2.75rem] bg-dj-surface-2 border border-dj-line rounded-xl px-3 py-2 text-sm text-dj-text placeholder:text-dj-muted"
              />
            </div>
          )}

          {(!devoteeName.trim() || !devoteeGotra.trim()) && (
            <p data-testid="mala-sankalpa-amuka-note" className="text-xs leading-snug text-dj-muted">
              {tr(
                'ନାମ ବା ଗୋତ୍ର ନ ଲେଖିଲେ ସଂକଳ୍ପରେ "ଅମୁକ" ରହେ। ଗୋତ୍ର ଜଣା ନ ଥିଲେ ପରମ୍ପରାରେ "କାଶ୍ୟପ" କୁହାଯାଏ।',
                'नाम या गोत्र न भरें तो संकल्प में "अमुक" रहता है। गोत्र पता न हो तो परंपरा में "कश्यप" बोला जाता है।',
                'Without a name or gotra the sankalpa says "Amuka" (so-and-so). When the gotra is not known, tradition says "Kashyapa".'
              )}
            </p>
          )}

          <p data-testid="mala-sankalpa-text" className="text-sm sm:text-xs font-serif text-dj-text leading-relaxed">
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
  ) : null;

  const secToday = (
      <div className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-dj-pink" />
            <span className="text-sm font-black text-dj-pink">
              {tr('ଆଜିର ମନ୍ତ୍ର (ପଞ୍ଜି ଅନୁସାରେ)', 'आज के मंत्र (पंचांग अनुसार)', "Today's mantras (from the Panchang)")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[0.6875rem]">
            <span className="rounded-full border border-dj-pink/40 bg-dj-pink/15 px-2.5 py-0.5 text-dj-pink">
              🌙 {tr(
                `ଚନ୍ଦ୍ର: ${todaySignals.moonNakshatraName.or}`,
                `चंद्र: ${todaySignals.moonNakshatraName.hi}`,
                `Moon: ${todaySignals.moonNakshatraName.en}`
              )}
            </span>
            <span className="rounded-full border border-dj-info/40 bg-dj-info/15 px-2.5 py-0.5 text-dj-info">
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
                  isSel ? 'ring-2 ring-dj-accent shadow-lg shadow-dj-accent/15' : ''
                }`}
              >
                <span className="text-xl shrink-0 mt-0.5">{KIND_EMOJI[rec.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-xs font-bold text-dj-text">{rName}</span>
                  <span className="block text-[0.6875rem] text-dj-text/85 leading-snug mt-0.5">{rReason}</span>
                </span>
                {isSel ? (
                  <span className="text-xs font-black text-dj-accent shrink-0">✓</span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-dj-muted shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
  );

  const secLibrary = (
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
                className={`shrink-0 min-h-[2.75rem] px-4 py-2 rounded-full text-xs font-bold border cursor-pointer whitespace-nowrap transition-all ${
                  on
                    ? 'bg-dj-accent/15 border-dj-accent text-dj-text'
                    : 'bg-dj-surface-2 border-dj-line text-dj-muted hover:text-dj-text hover:border-dj-line'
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
              ? tr(`${formatNumber(m.verses.length)} ଶ୍ଳୋକ`, `${formatNumber(m.verses.length)} श्लोक`, `${m.verses.length} verses`)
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
                    ? 'bg-dj-accent/10 border-dj-accent text-dj-text'
                    : 'bg-dj-surface-2 border-dj-line text-dj-text/85 hover:border-dj-line hover:bg-dj-surface-2'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="block min-w-0 break-words text-xs font-bold">{nm}</span>
                  {mantraVoiceOf(m.id) && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md bg-dj-good/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-dj-good">
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      {tr('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
                    </span>
                  )}
                  {verseBadge && (
                    <span className="shrink-0 text-[0.6875rem] px-1.5 py-0.5 rounded-md bg-dj-accent/15 border border-dj-accent/30 text-dj-accent font-semibold">
                      {verseBadge}
                    </span>
                  )}
                </div>
                <span className="block text-[0.6875rem] text-dj-muted line-clamp-2 mt-0.5">{formatNumber(sub)}</span>
              </button>
            );
          })}
        </div>
      </div>
  );

  const secReader = (
          <div className="space-y-3">
            {/* Title + Mode + Timing Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkle className="w-4 h-4 text-dj-accent shrink-0" />
                <h3 className="min-w-0 line-clamp-2 break-words text-sm sm:text-base font-black uppercase tracking-wider text-dj-accent">
                  {toOdiaScript(mName, language)}
                </h3>
                <span className="shrink-0 text-[0.6875rem] px-2 py-0.5 rounded-full bg-dj-accent/15 border border-dj-accent/35 text-dj-accent font-bold">
                  {recitationMode === 'full'
                    ? tr(`${formatNumber(totalVerseCount)} ଶ୍ଳୋକ`, `${formatNumber(totalVerseCount)} श्लोक`, `${totalVerseCount} Verses`)
                    : tr('ମୂଳ ମନ୍ତ୍ର', 'मूल मंत्र', 'Mula Mantra')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {totalVerseCount > 1 && (
                  <div className="inline-flex rounded-xl border border-dj-line bg-dj-surface-2 p-0.5 text-[0.6875rem]">
                    <button
                      type="button"
                      onClick={() => {
                        setPacerRunning(false);
                        setRecitationMode('mula');
                        resetTeleprompterScroll();
                      }}
                      className={`min-h-[2.75rem] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                        recitationMode === 'mula'
                          ? 'bg-dj-accent/30 text-dj-text border border-dj-accent/50'
                          : 'text-dj-muted hover:text-dj-text'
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
                      className={`min-h-[2.75rem] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                        recitationMode === 'full'
                          ? 'bg-dj-accent/30 text-dj-text border border-dj-accent/50'
                          : 'text-dj-muted hover:text-dj-text'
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

                <div className="inline-flex rounded-xl border border-dj-line bg-dj-surface-2 p-0.5 text-[0.6875rem] font-bold">
                  {(['sm', 'md', 'lg'] as const).map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setReaderFontSize(sz)}
                      aria-pressed={readerFontSize === sz}
                      className={`min-h-[2.75rem] min-w-[2.75rem] px-2 py-1 rounded-lg cursor-pointer ${
                        readerFontSize === sz
                          ? 'bg-dj-info/25 text-dj-info border border-dj-info/40'
                          : 'text-dj-muted hover:text-dj-text'
                      }`}
                    >
                      {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Auto-Scroll Teleprompter Quick Controls Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dj-good/25 bg-dj-surface-2 px-3 py-2 text-[0.6875rem]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePacer}
                  className={`flex min-h-[2.75rem] items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold cursor-pointer border transition-all ${
                    pacerRunning
                      ? 'bg-dj-bad/10 border-dj-bad/60 text-dj-bad'
                      : 'bg-dj-good/10 border-dj-good/50 text-dj-good hover:border-dj-good/40'
                  }`}
                >
                  {pacerRunning ? <Pause className="w-3.5 h-3.5" /> : <ScrollText className="w-3.5 h-3.5" />}
                  <span>
                    {pacerRunning
                      ? tr('ସ୍କ୍ରୋଲ୍ ବିରାମ', 'स्क्रॉल विराम', 'Pause Scroll')
                      : tr('ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଆରମ୍ଭ', 'स्वतः-स्क्रॉल आरंभ', 'Auto-Scroll')}
                  </span>
                </button>

                <span className="text-[0.6875rem] font-semibold text-dj-accent">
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
                <label className="flex items-center gap-1 text-dj-text/85">
                  <Gauge className="w-3.5 h-3.5 text-dj-info" />
                  <select
                    aria-label="teleprompter scroll speed"
                    value={scrollSpeed}
                    onChange={e => setScrollSpeed(parseFloat(e.target.value))}
                    className="min-h-[2.75rem] bg-dj-surface-2 border border-dj-line rounded-lg px-1.5 py-1 text-dj-info font-bold cursor-pointer text-[0.6875rem]"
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
                      aria-pressed={bufferSeconds === buf}
                      className={`min-h-[2.75rem] px-2 py-1 rounded-lg font-bold cursor-pointer border text-[0.6875rem] transition-all ${
                        bufferSeconds === buf
                          ? 'bg-dj-accent/30 border-dj-accent text-dj-text'
                          : 'bg-dj-surface-2 border-dj-line text-dj-muted hover:text-dj-text'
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
              className="max-h-[290px] sm:max-h-[330px] overflow-y-auto pr-1.5 space-y-2.5 rounded-2xl border border-dj-accent/20 bg-dj-surface-2 p-3.5 sm:p-4 shadow-inner scroll-smooth"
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
                        ? 'border-dj-accent/70 bg-dj-accent/10'
                        : 'border-dj-line bg-dj-surface-2'
                    }`}
                  >
                    {vLabel && (
                      <div className="mb-1.5 flex items-center justify-center">
                        <span className="text-[0.6875rem] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-dj-accent/10 border border-dj-accent/25 text-dj-accent">
                          {formatNumber(vLabel)}
                        </span>
                      </div>
                    )}
                    <p
                      className={`${fontSizeClass} font-serif text-dj-accent font-semibold leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]`}
                    >
                      {toOdiaScript(v.sanskrit, language)}
                    </p>
                    {language === 'en' && (
                      <p className="text-xs text-dj-text italic mt-2 whitespace-pre-line">
                        {v.translit}
                      </p>
                    )}
                    <p className="text-xs text-dj-text/85 italic leading-relaxed mt-2">
                      &ldquo;{formatNumber(vMeaning)}&rdquo;
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
  );

  const secViniyoga = (
          <div className="border-t border-dj-line pt-3 space-y-2.5">
            <button
              type="button"
              onClick={() => setViniyogaExpanded(v => !v)}
              className="w-full min-h-[2.75rem] flex items-center justify-between text-xs font-bold text-dj-text/85 hover:text-dj-accent cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-dj-accent" />
                {tr('ଶାସ୍ତ୍ରୀୟ ବିନିଯୋଗ ବିବରଣୀ', 'शास्त्रीय विनियोग विवरण', 'Shastric Viniyoga Details')}
              </span>
              <span className="text-[0.6875rem] text-dj-accent">
                {viniyogaExpanded ? tr('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close') : tr('ଖୋଲନ୍ତୁ', 'खोलें', 'Open')}
              </span>
            </button>

            {viniyogaExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                  <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold">
                    {tr('ଅଧିଷ୍ଠାତା ଦେବତା', 'अधिष्ठाता देवता', 'Presiding Deity')}
                  </div>
                  <div className="text-xs text-dj-accent font-semibold mt-0.5">{mDevata}</div>
                </div>

                {(mRishi || mChhanda) && (
                  <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                    <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold flex items-center gap-1">
                      <Award className="w-3 h-3 text-dj-pink" />
                      {tr('ଋଷି ଓ ଛନ୍ଦ', 'ऋषि एवं छन्द', 'Rishi & Chhanda')}
                    </div>
                    <div className="text-xs text-dj-pink font-semibold mt-0.5">
                      {formatNumber([mRishi, mChhanda].filter(Boolean).join(' • '))}
                    </div>
                  </div>
                )}

                {mSource && (
                  <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                    <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold flex items-center gap-1">
                      <Layers className="w-3 h-3 text-dj-info" />
                      {tr('ଶାସ୍ତ୍ର ପ୍ରମାଣ', 'शास्त्र प्रमाण', 'Scriptural Source')}
                    </div>
                    <div className="text-xs text-dj-info font-semibold mt-0.5">{formatNumber(mSource)}</div>
                  </div>
                )}

                {(mRudraksha || mMudra) && (
                  <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                    <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold flex items-center gap-1">
                      <Compass className="w-3 h-3 text-dj-accent-2" />
                      {tr('ରୁଦ୍ରାକ୍ଷ ଓ ମୁଦ୍ରା', 'रुद्राक्ष एवं मुद्रा', 'Rudraksha & Mudra')}
                    </div>
                    <div className="text-xs text-dj-accent-2 font-semibold mt-0.5">
                      {formatNumber([mRudraksha, mMudra].filter(Boolean).join(' • '))}
                    </div>
                  </div>
                )}

                {/* Of an own mantra the app knows only what the user wrote */}
                {!isOwnMantra && (<>
                <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                  <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-dj-info" />
                    {tr('ଉତ୍ତମ ମୁହୂର୍ତ୍ତ', 'उत्तम मुहूर्त', 'Best Muhurta')}
                  </div>
                  <div className="text-xs text-dj-info font-semibold mt-0.5">{mBestTime}</div>
                </div>

                <div className="p-2.5 rounded-2xl bg-dj-surface-2 border border-dj-line">
                  <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted font-bold flex items-center gap-1">
                    <Flame className="w-3 h-3 text-dj-good" />
                    {tr('ସାଧନା ଫଳ', 'साधना फल', 'Spiritual Benefit')}
                  </div>
                  <div className="text-xs text-dj-good font-semibold mt-0.5">{tr('ପରମ୍ପରାରେ କୁହାଯାଏ:', 'परंपरा में कहा गया है:', 'Tradition says:')} {mBenefit}</div>
                </div>
                </>)}
              </div>
            )}
          </div>
  );

  const secSkins = (
          <div data-testid="mala-skin-grid" className="grid w-full grid-cols-[repeat(auto-fit,minmax(9.75rem,1fr))] gap-2">
              {VEDIC_MALA_SKINS.map(skin => {
                const selected = selectedSkinId === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    data-testid={`mala-skin-${skin.id}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectSkin(skin.id)}
                    className={`dj-3d-press flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl border p-2 text-left cursor-pointer transition ${
                      selected ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2 hover:border-dj-accent/40'
                    }`}
                  >
                    <BeadPicture skin={skin.id} className="h-10 w-10 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 text-[0.8125rem] font-bold leading-tight text-dj-text">
                        <span className="min-w-0 break-words">{skin.name[lang3]}</span>
                      </span>
                      <span className="block text-[0.6875rem] leading-tight text-dj-muted">{skin.tradition[lang3]}</span>
                    </span>
                  </button>
                );
              })}
          </div>
  );

  const secRing = (
          <div className="relative flex items-center justify-center w-full max-w-[320px] aspect-square">
            {/* Soft glow and shadow behind the ring. Painted with plain radial gradients, never a CSS
                blur or an SVG drop-shadow filter: on Android Chrome / WebView those filters over the
                108 gradient beads made the GPU drop the whole screen for a few seconds (blank page loop). */}
            <div
              aria-hidden="true"
              data-testid="mala-ring-shadow"
              className="pointer-events-none absolute inset-[3%] translate-y-3 rounded-full"
              style={{ backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0) 74%, rgba(0,0,0,0.45) 84%, rgba(0,0,0,0) 97%)' }}
            />
            <div
              aria-hidden="true"
              data-testid="mala-ring-glow"
              className={`pointer-events-none absolute inset-0 rounded-full transition-[opacity,transform] duration-300 ${
                beadPulse ? 'opacity-100 scale-105' : inBufferPhase ? 'opacity-75 scale-100' : pacerRunning || loopAudioRunning ? 'opacity-60 scale-100' : 'opacity-45 scale-95'
              }`}
              style={{
                backgroundImage:
                  (pacerRunning || loopAudioRunning) && !beadPulse && !inBufferPhase
                    ? 'radial-gradient(circle, rgb(var(--dj-good) / 0.32) 0%, rgb(var(--dj-good) / 0.14) 45%, rgb(var(--dj-good) / 0) 70%)'
                    : 'radial-gradient(circle, rgb(var(--dj-accent) / 0.38) 0%, rgb(var(--dj-accent) / 0.16) 45%, rgb(var(--dj-accent) / 0) 70%)',
              }}
            />

            <svg
              viewBox="0 0 360 360"
              className="relative w-full h-full select-none"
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
              {...tapSurface}
              aria-label={t('tap_to_count')}
              className={`absolute w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-gradient-to-br ${activeSkin.orbBgClass} border-2 ${activeSkin.orbBorderClass} shadow-[inset_0_4px_20px_rgba(251,191,36,0.22),0_15px_35px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center p-4 cursor-pointer select-none touch-manipulation transition-transform duration-150 ${
                beadPulse ? 'scale-95 border-dj-accent' : 'hover:scale-[1.02] hover:border-dj-accent active:scale-95'
              }`}
            >
              <div className="pointer-events-none absolute inset-3 rounded-full border border-amber-400/20" />
              <div className="text-2xl mb-0.5 drop-shadow">📿</div>
              <div className="dj-mala-num text-4xl sm:text-5xl bg-gradient-to-b from-amber-100 via-cosmic-gold to-amber-500 bg-clip-text text-transparent">
                {formatNumber(beadCount)}
              </div>
              <div className="text-[0.6875rem] text-amber-100/80 font-bold uppercase tracking-wider mt-0.5">
                / {formatNumber(japaTarget)} {t('beads_count_label')}
              </div>
              <div className="text-[0.6875rem] text-amber-300 font-semibold mt-1.5 text-center leading-tight">
                {celebrated
                  ? tr('🎉 ସଂକଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ!', '🎉 संकल्प पूर्ण!', '🎉 Sankalpa Complete!')
                  : t('tap_to_count')}
              </div>
            </button>
          </div>
  );

  const secCelebrate = celebrated ? (
            <div className="w-full rounded-2xl border border-dj-good/50 bg-dj-good/10 p-3 text-center space-y-2">
              <div className="text-xs font-black text-dj-good">
                🙏 {tr('ସାଧୁବାଦ! ଆଜିର ଜପ ସଂକଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା!', 'साधुवाद! आज का जप संकल्प पूर्ण हुआ!', 'Blessed! Today’s Sankalpa Complete!')}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowViralCard(true)}
                  className="min-h-[2.75rem] px-3 rounded-xl bg-dj-good/15 border border-dj-good/40 text-dj-good font-bold text-sm cursor-pointer"
                >
                  📲 {tr('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'Share Card')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCertModalVow(null);
                    setShowCertModal(true);
                  }}
                  className="min-h-[2.75rem] px-3 rounded-xl bg-dj-accent text-dj-on-accent font-bold text-sm cursor-pointer"
                >
                  📜 {tr('ପ୍ରମାଣପତ୍ର PDF', 'प्रमाणपत्र PDF', 'Certificate PDF')}
                </button>
              </div>
            </div>
  ) : null;

  const secListen = (
    <MantraVoiceCard
      language={language}
      formatNumber={formatNumber}
      mantraId={selectedMantraId}
      voice={mantraVoice}
      state={sung}
      problem={sungProblem}
      count={beadCount}
      target={japaTarget}
      prefs={musicPrefs}
      onToggle={toggleSung}
      onPrefs={changeMusic}
      onVoice={pickVoice}
      onMantra={selectMantra}
    />
  );

  const secSound = (
          <div className="w-full rounded-2xl border border-dj-line bg-dj-surface-2 p-3 space-y-2">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="font-bold text-dj-accent flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-dj-accent" />
                <span>{tr('ଧ୍ୱନି ଓ ନିଜ ସ୍ୱର', 'ध्वनि व अपना स्वर', 'Sounds & your own voice')}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[0.6875rem]">
              <button
                type="button"
                onClick={() => setBeadClickOn(v => !v)}
                className={`min-h-[2.75rem] px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  beadClickOn ? 'border-dj-good/40 bg-dj-good/20 text-dj-good' : 'border-dj-line bg-dj-surface-2 text-dj-text/85'
                }`}
              >
                📿 {tr('ମାଳା ସ୍ପର୍ଶ ନାଦ', 'मनका स्पर्श नाद', 'Bead Click')}
              </button>
              <button
                type="button"
                onClick={() => setBellOn(v => !v)}
                className={`min-h-[2.75rem] px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  bellOn ? 'border-dj-accent bg-dj-accent/20 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-text/85'
                }`}
              >
                🔔 {tr('ଘଣ୍ଟି', 'घंटी', 'Bell')}
              </button>
              <button
                type="button"
                data-testid="mala-om-drone-btn"
                onClick={handleToggleOmDrone}
                className={`inline-flex items-center gap-1 min-h-[2.75rem] px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  omDroneOn ? 'border-dj-accent bg-dj-accent/30 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-text/85'
                }`}
              >
                <span>{tr('ଓଁ ତାନପୁରା', 'ॐ तानपुरा', 'Om tanpura')}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleBowl432}
                className={`inline-flex items-center gap-1 min-h-[2.75rem] px-2.5 py-1 rounded-xl border font-bold cursor-pointer ${
                  bowl432On ? 'border-dj-info bg-dj-info/15 text-dj-info' : 'border-dj-line bg-dj-surface-2 text-dj-text/85'
                }`}
              >
                <span>{tr('କଂସା ପାତ୍ର ଗୁଞ୍ଜନ', 'काँसे के पात्र की गूँज', 'Singing bowl hum')}</span>
              </button>
              <button
                type="button"
                data-testid="mala-open-looper-modal-btn"
                onClick={openCutter}
                className="inline-flex items-center gap-1 min-h-[2.75rem] px-2.5 py-1 rounded-xl border border-dj-pink/40 bg-dj-pink/15 text-dj-pink font-bold cursor-pointer hover:bg-dj-pink/15"
              >
                <Mic className="w-3 h-3" />
                <span>{customAudio ? tr('ନିଜ ସ୍ୱର ✓', 'अपनी आवाज़ ✓', 'My voice ✓') : tr('ନିଜ ସ୍ୱରରେ ଜପ', 'अपनी आवाज़ में जप', 'Japa in my voice')}</span>
              </button>
              {customAudio && (
                <button
                  type="button"
                  onClick={() => void handleToggleLoopAudio()}
                  className={`min-h-[2.75rem] px-2.5 py-1 rounded-xl font-black cursor-pointer ${
                    loopAudioRunning ? 'bg-dj-bad text-dj-text' : 'bg-dj-good text-dj-on-accent'
                  }`}
                >
                  {loopAudioRunning ? tr('⏸ ରୋକନ୍ତୁ', '⏸ रोकें', '⏸ Stop') : tr('▶ ବଜାନ୍ତୁ', '▶ चलाएँ', '▶ Play')}
                </button>
              )}
            </div>
          </div>
  );

  const secPacer = (
          <div className="w-full space-y-2.5 bg-dj-surface-2 border border-dj-line rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-dj-good flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5" />
                {tr('ନୀରବ ପ୍ରାଣ-ଳୟ ଓ ସ୍କ୍ରୋଲ୍ ଗତି', 'मौन प्राण-लय एवं स्क्रॉल गति', 'Silent Scroll & Prana Pacer')}
              </span>
              <span className="text-[0.6875rem] font-semibold text-dj-accent">
                {formatSec(cycleTiming.totalCycleSeconds)} / {tr('ଜପ', 'जप', 'chant')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-[0.6875rem]">
              <div className="rounded-xl border border-dj-line bg-dj-surface-2 px-2 py-1">
                <div className="text-dj-muted">{tr('ପାଠ ସମୟ', 'पाठ समय', 'Recite')}</div>
                <div className="font-bold text-dj-info">{formatSec(cycleTiming.scaledScrollSeconds)}</div>
              </div>
              <div className="rounded-xl border border-dj-accent/30 bg-dj-accent/10 px-2 py-1">
                <div className="text-dj-muted">{tr('ଅତିରିକ୍ତ ବଫର୍', 'अतिरिक्त बफ़र', 'Buffer')}</div>
                <div className="font-bold text-dj-accent">{`+${formatSec(cycleTiming.bufferSeconds)}`}</div>
              </div>
              <div className="rounded-xl border border-dj-good/30 bg-dj-good/10 px-2 py-1">
                <div className="text-dj-muted">{tr('ମୋଟ ୧ ଜପ', 'कुल १ जप', 'Total')}</div>
                <div className="font-bold text-dj-good">{formatSec(cycleTiming.totalCycleSeconds)}</div>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-dj-line/50 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  inBufferPhase
                    ? 'bg-dj-accent'
                    : 'bg-dj-good'
                }`}
                style={{ width: `${pacerRunning ? pacerPhase : Math.round(progressRatio * 100)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={togglePacer}
                className={`flex min-h-[2.75rem] items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-all ${
                  pacerRunning
                    ? 'bg-dj-bad/10 border-dj-bad/50 text-dj-bad'
                    : 'bg-dj-good/10 border-dj-good/50 text-dj-good hover:border-dj-good/40'
                }`}
              >
                {pacerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>
                  {pacerRunning
                    ? tr('ବିରାମ', 'विराम', 'Pause')
                    : tr('ସ୍ୱୟଂ-ସ୍କ୍ରୋଲ୍ ଜପ', 'स्वतः-स्क्रॉल जप', 'Start Guided Scroll')}
                </span>
              </button>

              <div className="flex items-center gap-2 text-[0.6875rem]">
                <select
                  aria-label="japa target count"
                  value={japaTarget}
                  onChange={e => changeTarget(parseInt(e.target.value, 10))}
                  className="min-h-[2.75rem] bg-dj-surface-2 border border-dj-line rounded-lg px-2 py-1.5 text-dj-accent font-bold cursor-pointer"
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
                  className="flex min-h-[2.75rem] items-center gap-1 px-2.5 py-1.5 rounded-lg bg-dj-surface-2 border border-dj-line text-dj-text/85 hover:text-dj-text cursor-pointer font-semibold"
                  title={t('reset_mala')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('reset_mala')}</span>
                </button>
              </div>
            </div>
          </div>
  );

  const anushthanaProps = {
    activeMantraId: selectedMantraId,
    activeMantraName: mName,
    vows,
    customMantras,
    streakDays,
    onStartVow: (v: AnushthanaVow) => {
      const next = [v, ...vows];
      setVows(next);
      saveAnushthanaVows(next);
    },
    onDeleteVow: (vid: string) => {
      const next = vows.filter(x => x.id !== vid);
      setVows(next);
      saveAnushthanaVows(next);
    },
    onSelectMantra: selectMantra,
    onAddCustomMantra: (rec: CustomGuruMantraRecord) => {
      const next = [rec, ...customMantras];
      setCustomMantras(next);
      saveCustomGuruMantras(next);
    },
    onUpdateCustomMantra: (rec: CustomGuruMantraRecord) => {
      // Edit of an own mantra (owner's yes, 19 Dec 2026). The mala reads the new text at once
      // through allCustomAsMantras; its counts stay with the same id.
      const next = replaceCustomGuruMantra(customMantras, rec);
      setCustomMantras(next);
      saveCustomGuruMantras(next);
    },
    onDeleteCustomMantra: (cid: string) => {
      const next = customMantras.filter(x => x.id !== cid);
      setCustomMantras(next);
      saveCustomGuruMantras(next);
      if (selectedMantraId === cid) selectMantra('suktam-mrityunjaya');
      leftRef.current.delete(cid);
      void deleteCustomAudio(cid); // the own voice of a mantra that is gone
    },
    onOpenMala: () => setPhoneTool(null),
    onOpenCertificate: (v?: AnushthanaVow) => {
      setCertModalVow(v || null);
      setShowCertModal(true);
    },
  };

  // ---- Phone (< 1024px): the counter first, six options, each tool on its own screen.
  const openCertificate = () => {
    setCertModalVow(null);
    setShowCertModal(true);
  };

  const heroBtn =
    'dj-3d-press flex min-h-[3rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1 py-1.5 text-center text-[0.75rem] font-semibold leading-tight';

  const targetSelect = (
    <label className="inline-flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2 px-2 text-xs font-semibold text-dj-muted">
      <span>{tr('ଲକ୍ଷ୍ୟ', 'लक्ष्य', 'Target')}</span>
      <select
        data-testid="mala-target-select"
        aria-label={tr('ଜପ ଲକ୍ଷ୍ୟ', 'जप लक्ष्य', 'Japa target')}
        value={japaTarget}
        onChange={e => changeTarget(parseInt(e.target.value, 10))}
        className="min-h-[2.75rem] cursor-pointer bg-transparent text-sm font-bold text-dj-accent focus:outline-none"
      >
        {TARGET_OPTIONS.map(n => (
          <option key={n} value={n}>
            {formatNumber(n)}
          </option>
        ))}
      </select>
    </label>
  );

  const stageProps = {
    language,
    formatNumber: (n: number | string) => formatNumber(n),
    look,
    dark: themeDark,
    skin: selectedSkinId,
    flowers: flowersFor(selectedMantraId),
    count: beadCount,
    target: japaTarget,
    beadsLabel: t('beads_count_label'),
    tapLabel: t('tap_to_count'),
  };

  const phoneHero = (
    <section data-testid="mala-phone-hero" className="dj-mala-hero relative text-dj-text">
      <div className={`relative z-[2] mx-auto flex w-full max-w-2xl items-start gap-2 px-3 sm:px-5 ${look === 'pushp' ? 'pt-6 text-center' : 'pt-1'}`}>
        <button
          type="button"
          data-testid="mala-hero-mantra"
          onClick={() => setPhoneTool('library')}
          className={`dj-mala-words min-h-[2.75rem] min-w-0 flex-1 ${look === 'pushp' ? 'text-center' : 'text-left'}`}
        >
          <span className="line-clamp-2 break-words text-[1.0625rem] font-bold leading-tight text-dj-accent">{toOdiaScript(mName, language)}</span>
          <span className="line-clamp-2 text-xs text-dj-text">
            {mDevata} · <span className="font-bold">{tr('ମନ୍ତ୍ର ବଦଳାନ୍ତୁ', 'मंत्र बदलें', 'Change mantra')}</span>
          </span>
        </button>
        {targetSelect}
      </div>

      <MalaStage {...stageProps} tapSurface={tapSurface} />

      <div className="relative z-[2] mx-auto w-full max-w-2xl space-y-2.5 px-3 pb-2.5 sm:px-5">
        {secCelebrate}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            data-testid="mala-hero-pacer-btn"
            onClick={togglePacer}
            className={`${heroBtn} ${pacerRunning ? 'dj-mala-glass text-dj-bad' : 'dj-mala-cta border-transparent text-dj-on-accent'}`}
          >
            {pacerRunning ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
            <span className="line-clamp-2">{pacerRunning ? tr('ବିରାମ', 'रोकें', 'Pause') : tr('ନିଜେ ଗଣନ୍ତୁ', 'अपने-आप गिनें', 'Auto count')}</span>
          </button>
          <button type="button" data-testid="mala-eyes-closed-btn" onClick={() => setEyesClosedMode(true)} className={`${heroBtn} dj-mala-glass text-dj-text`}>
            <Eye className="h-5 w-5" aria-hidden="true" />
            <span className="line-clamp-2">{tr('ଆଖି ବନ୍ଦ ଜପ', 'आँखें बंद जप', 'Eyes closed')}</span>
          </button>
          <button type="button" data-testid="mala-hero-reset" onClick={handleReset} className={`${heroBtn} dj-mala-glass text-dj-text`}>
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span className="line-clamp-2">{tr('ପୁଣି ଆରମ୍ଭ', 'फिर से शुरू', 'Start over')}</span>
          </button>
        </div>

        {mantraVoice && (
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="mala-hero-listen"
              aria-pressed={sung !== 'idle'}
              onClick={toggleSung}
              className="dj-3d-press dj-mala-glass flex min-h-[3rem] min-w-0 flex-1 items-center gap-2.5 rounded-2xl border px-3 py-1.5 text-left text-dj-text"
            >
              {sung === 'idle' ? <Volume2 className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" /> : <Pause className="h-5 w-5 shrink-0 text-dj-bad" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-bold leading-tight">
                  {sung === 'idle'
                    ? tr('ମନ୍ତ୍ର ଶୁଣି ଜପ', 'मंत्र सुनकर जप', 'Japa by listening')
                    : sung === 'loading'
                    ? tr('ଆରମ୍ଭ ହେଉଛି…', 'शुरू हो रहा है…', 'Starting…')
                    : sung === 'ending'
                    ? tr('ଜପ ପୂର୍ଣ୍ଣ, ସମାପ୍ତି ସଙ୍ଗୀତ', 'जप पूरा, समापन संगीत', 'Japa done, closing music')
                    : tr('ଚାଲିଛି, ରୋକିବାକୁ ଦବାନ୍ତୁ', 'चल रहा है, रोकने के लिए दबाएँ', 'Playing, tap to stop')}
                </span>
                <span className="line-clamp-2 text-xs leading-tight text-dj-muted">
                  {sungProblem
                    ? tr('ଧ୍ୱନି ଖୋଲିଲା ନାହିଁ, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', 'आवाज़ नहीं खुली, फिर कोशिश करें', 'The sound did not open, try again')
                    : tr('ପ୍ରତି ଥର ନିଜେ ଗଣାଯିବ', 'हर बार अपने-आप गिना जाएगा', 'Each one is counted by itself')}
                </span>
              </span>
            </button>
            <button
              type="button"
              data-testid="mala-hero-music"
              onClick={() => setPhoneTool('sound')}
              className="dj-3d-press dj-mala-glass flex min-h-[3rem] min-w-[4.25rem] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border px-2 text-xs font-semibold text-dj-text"
            >
              <Music className="h-5 w-5" aria-hidden="true" />
              {tr('ସଙ୍ଗୀତ', 'संगीत', 'Music')}
            </button>
          </div>
        )}

        {pacerRunning && (
          <div data-testid="mala-hero-pacer" className="dj-mala-card space-y-1 rounded-2xl px-3 py-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-dj-line/60">
              <div className={`h-full ${inBufferPhase ? 'bg-dj-accent' : 'bg-dj-good'}`} style={{ width: `${pacerPhase}%` }} />
            </div>
            <div className="text-center text-xs text-dj-text">
              {tr(`ପରବର୍ତ୍ତୀ ଗଣନା ${formatSec(remainingSeconds)} ପରେ`, `अगली गिनती ${formatSec(remainingSeconds)} में`, `Next count in ${remainingSeconds}s`)}
            </div>
          </div>
        )}

        <div data-testid="mala-hero-stats" className="dj-mala-stats grid grid-cols-3 text-center">
          {[
            { id: 'today', label: tr('ଆଜିର ଜପ', 'आज का जप', 'Today'), value: formatNumber(todayChants) },
            { id: 'malas', label: tr('ପୂର୍ଣ୍ଣ ମାଳା', 'पूर्ण मालाएं', 'Malas done'), value: formatNumber(completedMalas) },
            { id: 'streak', label: tr('ଲଗାତାର', 'लगातार', 'In a row'), value: `${formatNumber(streakDays)} ${tr('ଦିନ', 'दिन', streakDays === 1 ? 'day' : 'days')}` },
          ].map(c => (
            <div key={c.id} data-testid={`mala-hero-stat-${c.id}`} className="min-w-0 px-1 py-2">
              <div className="line-clamp-2 text-xs font-semibold leading-tight text-dj-muted">{c.label}</div>
              <div className="truncate text-[1.1875rem] font-extrabold leading-tight tabular-nums text-dj-text">{c.value}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const soundsOn = [
    mantraVoice && tr('ମନ୍ତ୍ର ଶୁଣନ୍ତୁ', 'मंत्र सुनें', 'Hear the mantra'),
    beadClickOn && tr('ମାଳା ଶବ୍ଦ', 'मनका आवाज़', 'Bead click'),
    bellOn && tr('ଘଣ୍ଟି', 'घंटी', 'Bell'),
    omDroneOn && tr('ତାନପୁରା', 'तानपुरा', 'Tanpura'),
    bowl432On && tr('ଗୁଞ୍ଜନ', 'गूँज', 'Hum'),
  ].filter(Boolean) as string[];
  const firstVow = vows[0];
  const hubFacts: Partial<Record<MalaHubId, string>> = {
    mantra: toOdiaScript(mName, language),
    path:
      totalVerseCount > 1
        ? tr(`${formatNumber(totalVerseCount)} ଶ୍ଳୋକ`, `${formatNumber(totalVerseCount)} श्लोक`, `${totalVerseCount} verses`)
        : tr('ମୂଳ ମନ୍ତ୍ର', 'मूल मंत्र', 'Root mantra'),
    sankalp: `${tithiDisplayLabel}${devoteeName.trim() ? ` · ${devoteeName.trim()}` : ` · ${tr('ନାମ ଲେଖନ୍ତୁ', 'नाम भरें', 'add your name')}`}`,
    anushthan: firstVow
      ? tr(
          `${formatNumber(firstVow.daysLogged.length)}/${formatNumber(firstVow.targetDays)} ଦିନ · ${formatNumber(Math.min(100, Math.round((firstVow.completedChants / Math.max(1, firstVow.targetChants)) * 100)))}%`,
          `${formatNumber(firstVow.daysLogged.length)}/${formatNumber(firstVow.targetDays)} दिन · ${formatNumber(Math.min(100, Math.round((firstVow.completedChants / Math.max(1, firstVow.targetChants)) * 100)))}%`,
          `${firstVow.daysLogged.length}/${firstVow.targetDays} days · ${Math.min(100, Math.round((firstVow.completedChants / Math.max(1, firstVow.targetChants)) * 100))}%`
        )
      : tr('୧୧, ୨୧, ୪୦ ଦିନର ସଂକଳ୍ପ', '११, २१, ४० दिन के संकल्प', '11, 21, 40-day vows'),
    itihas: tr(
      `ମୋଟ ${formatNumber(totalLifetimeChants)} ଜପ`,
      `कुल ${formatNumber(totalLifetimeChants)} जप`,
      `${formatNumber(totalLifetimeChants)} japa in all`
    ),
    dhvani: [activeSkin.name[lang3], ...soundsOn].join(' · '),
  };

  const openHub = (id: MalaHubId) => {
    const hub = MALA_HUBS.find(h => h.id === id);
    if (hub) setPhoneTool(hub.tools[0].id);
  };

  const readerCounter = (
    <div data-testid="mala-reader-counter" className="flex items-center gap-2 rounded-2xl border border-dj-line bg-dj-surface p-2">
      <div className="min-w-0 flex-1 pl-1">
        <div className="text-lg font-extrabold tabular-nums text-dj-accent">
          {formatNumber(beadCount)} <span className="text-sm font-semibold text-dj-muted">/ {formatNumber(japaTarget)}</span>
        </div>
        <div className="truncate text-xs text-dj-muted">{tr('ପଢ଼ି ସାରିଲେ ଦବାନ୍ତୁ', 'पाठ पूरा होने पर दबाएँ', 'Tap after each reading')}</div>
      </div>
      <button
        type="button"
        data-testid="mala-reader-count-btn"
        {...tapSurface}
        className="dj-3d-press min-h-[3rem] shrink-0 rounded-2xl bg-dj-accent px-5 text-base font-bold text-dj-on-accent shadow"
      >
        +{formatNumber(1)} {tr('ଜପ', 'जप', 'japa')}
      </button>
    </div>
  );

  const toolBody = (id: MalaToolId): React.ReactNode => {
    switch (id) {
      case 'today':
        return secToday;
      case 'library':
        return secLibrary;
      case 'own':
        return <AnushthanaPanel {...anushthanaProps} part="own" />;
      case 'reader':
        return (
          <>
            {readerCounter}
            <div className="rounded-3xl border border-dj-line bg-dj-surface p-3">{secReader}</div>
          </>
        );
      case 'viniyoga':
        return <div className="rounded-3xl border border-dj-line bg-dj-surface p-3">{secViniyoga}</div>;
      case 'sankalp':
        return (
          secSankalpa ?? (
            <p className="rounded-2xl border border-dj-line bg-dj-surface p-4 text-sm text-dj-muted">
              {tr('ଆଜିର ପଞ୍ଜି ମିଳିଲା ନାହିଁ।', 'आज का पंचांग नहीं मिल सका।', "Today's Panchang could not be worked out.")}
            </p>
          )
        );
      case 'vows':
        return <AnushthanaPanel {...anushthanaProps} part="vows" />;
      case 'history':
        return (
          <>
            <JapaHistoryCard
              language={language}
              formatNumber={formatNumber}
              history={dailyHistory}
              streakDays={streakDays}
              lifetime={totalLifetimeChants}
              malas={completedMalas}
            />
            <SmartBannerAd page="mala" place="history" />
          </>
        );
      case 'skin':
        return (
          <>
            <div className="rounded-3xl border border-dj-line bg-dj-surface p-3">{secSkins}</div>
            <div className="rounded-3xl border border-dj-line bg-dj-surface p-3">
              <MalaLookSwitch language={language} look={look} onChange={changeLook} testId="mala-look-pick" />
            </div>
          </>
        );
      case 'sound':
        return (
          <>
            {secListen}
            {secSound}
          </>
        );
      default:
        return null;
    }
  };

  const toolScreen = (() => {
    if (!isPhone || !phoneTool) return null;
    const hub = hubOfMalaTool(phoneTool);
    const list = MALA_SCREEN_TOOLS;
    const idx = list.findIndex(tl => tl.id === phoneTool);
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    const pick = (x: { or: string; hi: string; en: string }) => x[lang3] ?? x.en;
    const navBtn =
      'inline-flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2 px-2.5 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]';
    return (
      <DetailScreen
        language={language}
        testId="mala-tool-screen"
        skin={`${malaLookClass(look)} dj-mala-screen`}
        title={hub ? pick(hub.title) : ''}
        subtitle={`${toOdiaScript(mName, language)} · ${formatNumber(beadCount)}/${formatNumber(japaTarget)}`}
        onClose={() => setPhoneTool(null)}
        footer={
          <div className="flex items-center gap-2">
            {prev ? (
              <button type="button" data-testid="mala-tool-prev" onClick={() => setPhoneTool(prev.id)} className={navBtn}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 min-w-0 text-left leading-tight">{pick(prev.label)}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
            {next ? (
              <button type="button" data-testid="mala-tool-next" onClick={() => setPhoneTool(next.id)} className={`${navBtn} justify-end`}>
                <span className="line-clamp-2 min-w-0 text-right leading-tight">{pick(next.label)}</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span className="flex-1" />
            )}
          </div>
        }
      >
        {hub && hub.tools.length > 1 && (
          <div data-testid="mala-hub-chips" className={`dj-tone-${hub.tone} sticky -top-3 z-20 -mx-3 -mt-3 border-b border-dj-line bg-dj-bg px-3 py-2`}>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {hub.tools.map(tl => {
                const Icon = tl.icon;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    data-testid={`mala-hub-chip-${tl.id}`}
                    aria-current={tl.id === phoneTool}
                    onClick={() => setPhoneTool(tl.id)}
                    className="dj-hub-chip inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {pick(tl.label)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div key={phoneTool} className="mala-phone-tool space-y-3 pt-1">
          {toolBody(phoneTool)}
        </div>
      </DetailScreen>
    );
  })();

  const phoneBody = (
    <MalaPhoneHome
      language={language}
      hero={phoneHero}
      hubFacts={hubFacts}
      onOpenHub={openHub}
      onCard={() => setShowViralCard(true)}
      onCertificate={openCertificate}
      look={look}
      onLook={changeLook}
    />
  );


  // The mantra the certificate names: that of the vow, not the one now on the mala
  const certMantra = certModalVow
    ? allCustomAsMantras.find(m => m.id === certModalVow.mantraId) ?? getMantraById(certModalVow.mantraId)
    : activeMantra;

  const secOverlays = (
    <>
      {eyesClosedMode &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-testid="mala-eyes-closed-overlay"
            {...tapSurface}
            style={{ zIndex: 10040 }}
            className={`fixed inset-0 z-[10040] flex flex-col items-center justify-between select-none touch-manipulation cursor-pointer ${
              isPhone ? 'dj-mala-dark overflow-hidden p-4' : 'bg-gradient-to-b from-[#04060d] via-[#090d19] to-[#020307] p-6'
            }`}
          >
            <div className="w-full max-w-md flex items-center justify-between">
              <span className="text-xs font-bold text-dj-accent/80 truncate">{toOdiaScript(mName, language)}</span>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setEyesClosedMode(false);
                }}
                className="inline-flex min-h-[2.75rem] items-center gap-1 px-3 py-1.5 rounded-full bg-dj-surface-2 text-dj-text text-xs font-bold hover:bg-white/20 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{tr('ବାହାରନ୍ତୁ', 'बाहर निकलें', 'Exit Mode')}</span>
              </button>
            </div>

            {isPhone ? (
              <div className="dj-mala-eyes pointer-events-none w-full text-center">
                <MalaStage {...stageProps} eyes />
                {celebrated && (
                  <p data-testid="mala-eyes-done" className="mt-2 text-base font-bold text-[#ffe2a0]">
                    {tr('ସାଧୁବାଦ! ଆଜିର ଜପ ସଂକଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା!', 'साधुवाद! आज का जप संकल्प पूर्ण हुआ!', 'Blessed! Today’s Sankalpa Complete!')}
                  </p>
                )}
                <p className="mx-auto mt-3 line-clamp-4 max-w-md whitespace-pre-line text-sm leading-relaxed text-[#e6cf9c]">{mantraSanskritDisplay}</p>
              </div>
            ) : (
              <div className="text-center space-y-4 pointer-events-none">
                <div className="text-5xl">📿</div>
                <div className={`dj-mala-num text-7xl sm:text-8xl transition-transform duration-150 ${beadPulse ? 'scale-110 text-dj-accent' : 'text-dj-text'}`}>
                  {formatNumber(beadCount)}
                </div>
                <div className="text-lg font-bold text-dj-muted">
                  / {formatNumber(japaTarget)}
                </div>
                <p className="text-xs sm:text-sm font-serif text-dj-accent/80 max-w-md mx-auto leading-relaxed">
                  {mantraSanskritDisplay}
                </p>
              </div>
            )}

            <div className="text-center text-[0.6875rem] text-dj-muted pointer-events-none">
              {tr(
                'ଆଖି ବନ୍ଦ କରି ସ୍କ୍ରିନ୍‌ର ଯେକୌଣସି ସ୍ଥାନରେ ଟ୍ୟାପ୍ କରନ୍ତୁ',
                'आँखें बंद कर स्क्रीन पर कहीं भी टैप करें',
                'Tap anywhere on the dark screen with eyes closed'
              )}
              {!isPhone && tr(' (କିମ୍ବା Space ଦବାନ୍ତୁ)', ' (या Space दबाएँ)', ' (or press Space)')}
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
          stopVoice();
        }}
      />

      {/* 8. WhatsApp Viral 108 Japa Blessing Card Modal */}
      <ViralJapaCardModal
        open={showViralCard}
        onClose={() => setShowViralCard(false)}
        mantraName={toOdiaScript(mName, language)}
        mantraTextOriginal={activeMantra.text.original}
        devataName={mDevata}
        sessionTarget={mantraToday}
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
        mantraName={certModalVow ? toOdiaScript(vowMantraName(certModalVow, lang3), language) : toOdiaScript(mName, language)}
        devataName={certMantra?.devata[lang3] ?? certMantra?.devata.en ?? ''}
        rishiName={certMantra?.rishi?.[lang3] ?? certMantra?.rishi?.en}
        verifiedChants={certModalVow ? certModalVow.completedChants : mantraToday}
        streakDays={streakDays}
        devoteeName={devoteeName}
        gotra={devoteeGotra}
        cityLabel={activeCityLabel}
        tithiLabel={tithiDisplayLabel}
        nakshatraLabel={todaySignals.moonNakshatraName[lang3]}
        dateLabel={todayDateKey}
      />
    </>
  );

  if (isPhone) {
    return (
      <MalaLookPage look={look}>
        {phoneBody}
        {toolScreen}
        {secOverlays}
      </MalaLookPage>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {secHeader}
      {secSankalpa}
      {secToday}
      {secLibrary}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
          {secReader}
          {secViniyoga}
        </div>
        <div className="lg:col-span-5 dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-5 flex flex-col items-center justify-between shadow-sm space-y-3.5">
          {secSkins}
          <div className="dj-stage grid w-full place-items-center rounded-3xl p-2">{secRing}</div>
          {secCelebrate}
          {secListen}
          {secSound}
          {secPacer}
        </div>
      </div>
      <AnushthanaPanel {...anushthanaProps} />
      {secOverlays}
    </div>
  );
};
