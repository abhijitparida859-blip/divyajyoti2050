import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { audioSynth } from '../../core/audio/meditation_synthesizer';
import { BREATH_PROGRAMS } from '../../core/meditation/sadhanaCatalog';
import type { BreathProgram, BreathPhaseKind } from '../../core/meditation/sadhanaCatalog';
import { MORE_BREATH, SOUND_PROGRAMS, PHASE_LABEL, totalProgramSeconds } from '../../core/meditation/sadhanaCatalog2';
import {
  AMBIENT_LAYERS,
  FREE_BREATH_IDS,
  FREE_SOUND_IDS,
  GRAHA_SOUND_PRESETS,
  GUIDED_DHYANA_SCRIPTS,
  VISUALIZER_THEMES,
  computeKundaliDhyanaMatch,
  type AmbientSoundId,
  type QuickGoalId,
  type VisualizerThemeId,
} from '../../core/meditation/dhyanaCatalogPro';
import {
  RUN_START,
  advanceRun,
  getRoundSequence,
  lineDone,
  phaseSays,
  programSeconds,
  runSeconds,
  type RunState,
} from '../../core/meditation/breathRun';
import {
  loadDhyanLook,
  loadDhyanPrefs,
  sankalpaDaysDone,
  saveDhyanLook,
  saveDhyanPrefs,
  type DhyanLook,
  type DhyanView,
} from '../../core/meditation/dhyanLook';
import { moonElongationAt } from '../../core/astronomy/skyNow';
import { buzz, canBuzz, useKeepAwake } from '../../core/ui/keepAwake';
import { BreathOrb3D } from './BreathOrb3D';
import { DHYAN_LOOK_LABEL, DhyanHero, DhyanJourneyPicture, DhyanLiveScreen, DhyanLookPage, countsLine, dhyanLookClass, shortName } from './DhyanLooks';
import { PracticePicture } from './look/YogiFigure';
import type { BreathNow } from './look/breathLoop';
import { ViralDhyanaCardModal } from './ViralDhyanaCardModal';
import { DhyanaCertificateModal } from './DhyanaCertificateModal';
import { DhyanaHistoryCard } from './DhyanaHistoryCard';
import { dhyanaMinutes } from '../../core/meditation/dhyanaHistory';
import { timerEndsAt, timerSecondsLeft } from '../../core/meditation/dhyanaTimer';
import {
  MEDITATION_HUBS,
  MEDITATION_SCREEN_TOOLS,
  MeditationPhoneHome,
  hubOfMeditationTool,
  type MeditationHubId,
  type MeditationToolId,
} from './MeditationPhoneHome';
import { DetailScreen } from '../ui/DetailScreen';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { useKeepsRunning, usePageUnseen } from '../../core/ui/keepRunning';
import { loadLastKundali } from '../../core/jataka/lastKundali';
import type { VaultKundaliProfile } from '../../core/commerce/entitlementService';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import {
  calculateOdiaCalendarDay,
  inferStateFromLocation,
  getRecommendedPanjikaForState,
} from '../../core/panjika/odia_calendar_engine';
import {
  ALL_30_ODISHA_DISTRICTS,
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
} from '../../core/geo/mobileLocationService';
import {
  Music,
  CloudRain,
  Orbit,
  TreePine,
  Triangle,
  Waves,
  Flower2,
  Wind,
  Play,
  Pause,
  Square,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  Sunrise,
  Sunset,
  Sun,
  Moon,
  MoonStar,
  Timer,
  Trophy,
  Headphones,
  Bell,
  Clock,
  Flame,
  BookOpen,
  CheckCircle2,
  Compass,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Lock,
  Crown,
  Share2,
  FileText,
  Award,
  Sliders,
  Eye,
  TrendingUp,
  History as HistoryIcon,
} from 'lucide-react';

const ALL_PROGRAMS: BreathProgram[] = [...BREATH_PROGRAMS, ...MORE_BREATH];
const TIMER_PRESETS = [3, 5, 10, 15, 20, 30, 45, 60];
const STATS_KEY = 'dj_sadhana_v1';
const OWN_BREATH_KEY = 'dj_dhyana_own_breath_v1';

// "My breath pattern": the user sets the count of each phase and the number of rounds; the
// practice then runs on the same engine as the classical programs. Limits keep holds gentle.
export interface OwnBreath {
  inhale: number;
  hold: number;
  exhale: number;
  holdEmpty: number;
  rounds: number;
}
export const OWN_BREATH_LIMITS: Record<keyof OwnBreath, [number, number]> = {
  inhale: [2, 12],
  hold: [0, 20],
  exhale: [2, 16],
  holdEmpty: [0, 20],
  rounds: [1, 20],
};
const OWN_BREATH_DEFAULT: OwnBreath = { inhale: 4, hold: 4, exhale: 6, holdEmpty: 0, rounds: 6 };

export function clampOwnBreath(o: Partial<OwnBreath>): OwnBreath {
  const out = { ...OWN_BREATH_DEFAULT };
  (Object.keys(OWN_BREATH_LIMITS) as (keyof OwnBreath)[]).forEach(k => {
    const v = Number(o[k]);
    const [lo, hi] = OWN_BREATH_LIMITS[k];
    if (Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, Math.round(v)));
  });
  return out;
}

function loadOwnBreath(): OwnBreath {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(OWN_BREATH_KEY);
      if (raw) return clampOwnBreath(JSON.parse(raw) as Partial<OwnBreath>);
    }
  } catch { /* ignore */ }
  return { ...OWN_BREATH_DEFAULT };
}

const langDigits = (lang: 'or' | 'hi' | 'en', n: number) =>
  String(n).replace(/[0-9]/g, d => (lang === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : lang === 'hi' ? '०१२३४५६७८९' : '0123456789')[Number(d)]);

export function buildOwnBreathProgram(o: OwnBreath): BreathProgram {
  const phases: BreathProgram['phases'] = [{ kind: 'inhale', seconds: o.inhale }];
  if (o.hold > 0) phases.push({ kind: 'hold', seconds: o.hold });
  phases.push({ kind: 'exhale', seconds: o.exhale });
  if (o.holdEmpty > 0) phases.push({ kind: 'holdEmpty', seconds: o.holdEmpty });
  const count = (lang: 'or' | 'hi' | 'en') => [o.inhale, o.hold, o.exhale, o.holdEmpty].map(n => langDigits(lang, n)).join('-');
  return {
    id: 'own',
    rounds: o.rounds,
    restSec: 0,
    phases,
    name: { or: 'ମୋ ଶ୍ୱାସ କ୍ରମ', hi: 'मेरा श्वास क्रम', en: 'My breath pattern' },
    goal: {
      or: `ଆପଣଙ୍କ ନିଜ ଗଣନା ${count('or')}, ${langDigits('or', o.rounds)} ଥର।`,
      hi: `आपकी अपनी गिनती ${count('hi')}, ${langDigits('hi', o.rounds)} बार।`,
      en: `Your own count ${count('en')}, ${o.rounds} rounds.`,
    },
    source: { or: 'ଆପଣ ନିଜେ ବାଛିଥିବା ଗଣନା', hi: 'आपकी अपनी चुनी गिनती', en: 'The count you set yourself' },
    caution: {
      or: 'ପ୍ରଥମେ ଶ୍ୱାସ ଧରିବା ଛୋଟ ରଖନ୍ତୁ; ମୁଣ୍ଡ ବୁଲାଇଲେ ବନ୍ଦ କରନ୍ତୁ।',
      hi: 'शुरू में साँस रोकना छोटा रखें; चक्कर आए तो रुक जाएँ।',
      en: 'Keep the holds short at first; stop if you feel dizzy.',
    },
  };
}

/** Drawn signs instead of emoji, which look different on every phone. */
const AMBIENT_ICON: Record<AmbientSoundId, typeof Music> = { rain: CloudRain, ganga: Waves, forest: TreePine, tanpura: Music, bowl: Bell };
const VIEW_ICON: Record<VisualizerThemeId, typeof Music> = { orb: Orbit, trataka: Flame, sriyantra: Triangle, chakra: Flower2 };
const PRACTICES_WITH_OWN = (own: BreathProgram): BreathProgram[] => [...ALL_PROGRAMS, own];

const ENGINE_FESTIVAL_MAP: Record<string, Record<'or' | 'hi' | 'en', string>> = {
  'Ekadashi Vrata': { or: 'ଏକାଦଶୀ ବ୍ରତ', hi: 'एकादशी व्रत', en: 'Ekadashi Vrata' },
  'Pradosha Vrata': { or: 'ପ୍ରଦୋଷ ବ୍ରତ', hi: 'प्रदोष व्रत', en: 'Pradosha Vrata' },
  'Maha Shivaratri / Masik Shivaratri': { or: 'ମାସିକ ଶିବରାତ୍ରି', hi: 'मासिक शिवरात्रि', en: 'Masik Shivaratri' },
  'Satyanarayan Purnima': { or: 'ସତ୍ୟନାରାୟଣ ପୂର୍ଣ୍ଣିମା', hi: 'सत्यनारायण पूर्णिमा', en: 'Satyanarayan Purnima' },
  'Darsha Amavasya': { or: 'ଦର୍ଶ ଅମାବାସ୍ୟା', hi: 'दर्श अमावस्या', en: 'Darsha Amavasya' },
};

interface SadhanaStats {
  sessions: number;
  days: Record<string, number>;
  sankalpaDays?: 21 | 40;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadStats(): SadhanaStats {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SadhanaStats>;
        if (parsed && typeof parsed.sessions === 'number' && parsed.days) {
          return {
            sessions: parsed.sessions,
            days: parsed.days,
            sankalpaDays: parsed.sankalpaDays === 40 ? 40 : 21,
          };
        }
      }
    }
  } catch { /* SSR or private mode */ }
  return { sessions: 0, days: {}, sankalpaDays: 21 };
}

function saveStats(s: SadhanaStats) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch { /* ignore */ }
}

export const CalmStudio: React.FC = () => {
  const { t, language, formatNumber, formatTime, tTithiFromKey, tNakshatra, tGraha, tVaara, tYoga } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  // ── 100% real data: today's Panchanga synced to live minute tick & All-India Location Events ──
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [locVersion, setLocVersion] = useState(0);

  useEffect(() => {
    const iv = window.setInterval(() => setNowTick(Date.now()), 60000);
    const onLocChanged = () => setLocVersion(v => v + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, onLocChanged);
    return () => {
      window.clearInterval(iv);
      window.removeEventListener(LOCATION_CHANGED_EVENT, onLocChanged);
    };
  }, []);

  const activeLocation = useMemo(() => {
    void locVersion;
    return getSavedUserLocation() ?? ALL_30_ODISHA_DISTRICTS[0];
  }, [nowTick, locVersion]);

  const activeCityLabel = language === 'or' ? activeLocation.nameOr : language === 'hi' ? activeLocation.nameHi : activeLocation.nameEn;

  const today = useMemo(() => {
    try {
      return calculatePanjika(new Date(nowTick), activeLocation.lat, activeLocation.lon);
    } catch {
      return calculatePanjika(new Date(nowTick));
    }
  }, [nowTick, activeLocation]);

  const odiaDay = useMemo(() => {
    try {
      const st = inferStateFromLocation(activeLocation);
      const ed = getRecommendedPanjikaForState(st);
      return calculateOdiaCalendarDay(new Date(nowTick), activeLocation.lat, activeLocation.lon, ed, st);
    } catch {
      return null;
    }
  }, [nowTick, activeLocation]);

  const localizedFestivals = useMemo(() => {
    const list: string[] = [];
    if (odiaDay?.festivals && odiaDay.festivals.length > 0) {
      for (const f of odiaDay.festivals) {
        const label = language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi : f.nameEn;
        if (label && !list.includes(label)) list.push(label);
      }
      return list;
    }
    for (const f of today.festivals) {
      const localized = ENGINE_FESTIVAL_MAP[f]?.[language] ?? f;
      if (!list.includes(localized)) list.push(localized);
    }
    return list;
  }, [odiaDay, today.festivals, language]);

  const recKey = useMemo(() => {
    const nk = today.tithi.nameKey;
    if (nk.includes('Ekadashi')) return 'ms_rec_ekadashi';
    if (nk.includes('Purnima')) return 'ms_rec_purnima';
    if (nk.includes('Amavasya')) return 'ms_rec_amavasya';
    return today.tithi.paksha === 'Shukla' ? 'ms_rec_shukla' : 'ms_rec_krishna';
  }, [today]);

  // ── Personal Kundali Graha-Shanti Matcher (Vault #1 or Live Panchanga Nakshatra Lord) ──
  const kundaliMatch = useMemo(() => {
    // The saved Kundali first, else the birth details last entered on the Kundali page.
    let profile: VaultKundaliProfile | undefined = commerce.vault[0];
    if (!profile) {
      const last = loadLastKundali();
      if (last) profile = { id: 'last-kundali', ...last, createdAt: last.savedAt, updatedAt: last.savedAt };
    }
    return computeKundaliDhyanaMatch(profile, activeLocation, today.nakshatra.ruler);
  }, [commerce.vault, activeLocation, today.nakshatra.ruler]);

  const elongation = useMemo(() => moonElongationAt(new Date(nowTick)), [nowTick]);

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

  // ── Entitlements & Rewarded Unlock Modal ──
  const isPro = entitlementService.isProOrHigher();
  const hasMixerUnlock = entitlementService.canUseDhyanaMixer();
  const hasSleepUnlock = entitlementService.canUseDhyanaSleepModes();
  const hasGrahaUnlock = entitlementService.canUseGrahaDhyana();

  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'dhyana_mixer_24h', title: '' });

  const promptRewardUnlock = (passKey: string, title: string, onUnlocked: () => void) => {
    setRewardModal({ open: true, passKey, title, onUnlocked });
  };

  // ── Sadhana stats & 21/40-day Sankalpa goal ──
  const [stats, setStats] = useState<SadhanaStats>(loadStats);
  const sankalpaTarget = stats.sankalpaDays || 21;
  const statsRef = useRef(stats);
  const commitStats = (next: SadhanaStats) => {
    statsRef.current = next;
    saveStats(next);
    setStats(next);
  };
  const setSankalpaGoal = (daysTarget: 21 | 40) => commitStats({ ...statsRef.current, sankalpaDays: daysTarget });

  const addSeconds = (sec: number, sessions: 0 | 1) => {
    const prev = statsRef.current;
    const k = dayKey(new Date());
    const add = Math.max(0, Math.round(sec));
    commitStats({ sessions: prev.sessions + sessions, days: { ...prev.days, [k]: (prev.days[k] || 0) + add }, sankalpaDays: prev.sankalpaDays || 21 });
  };
  /** A practice or timer that came to its end. */
  const logSession = (sec: number) => addSeconds(sec, 1);
  /** Minutes of one that was left early: they count, the session does not. */
  const logPart = (sec: number) => addSeconds(sec, 0);

  const streak = useMemo(() => {
    let count = 0;
    const d = new Date();
    if (!((stats.days[dayKey(d)] || 0) > 0)) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 3660; i++) {
      if ((stats.days[dayKey(d)] || 0) > 0) { count++; d.setDate(d.getDate() - 1); } else break;
    }
    return count;
    // nowTick: worked out again when the day changes with the page open
  }, [stats, nowTick]);

  // Minutes as the history card shows them (a session under a minute counts as 1, never as 0).
  const todayMin = dhyanaMinutes(stats.days[dayKey(new Date())] || 0);
  const totalMin = dhyanaMinutes(Object.values(stats.days).reduce((a, b) => a + (b > 0 ? b : 0), 0));

  const last7 = useMemo(() => {
    const out: { label: string; min: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({ label: String(d.getDate()), min: dhyanaMinutes(stats.days[dayKey(d)] || 0), isToday: i === 0 });
    }
    return out;
  }, [stats, nowTick]);
  const barMax = Math.max(1, ...last7.map(x => x.min));

  // ── Guided Quick-Launch Goal & Modals State ──
  const [activeGoalId, setActiveGoalId] = useState<QuickGoalId | null>(null);
  const [look, setLook] = useState<DhyanLook>(loadDhyanLook);
  const changeLook = (id: DhyanLook) => {
    setLook(id);
    saveDhyanLook(id);
  };
  // 'look' = the picture of the chosen look (phones); a wide screen always shows one of the four 3D pictures
  const [firstPrefs] = useState(loadDhyanPrefs);
  const [vizTheme, setVizTheme] = useState<DhyanView>(firstPrefs.view);
  const theme3d: VisualizerThemeId = vizTheme === 'look' ? 'orb' : vizTheme;
  const [showViralCard, setShowViralCard] = useState(false);
  const [certModal, setCertModal] = useState<{ open: boolean; mode: 'diploma' | 'graha_rx' }>({
    open: false,
    mode: 'diploma',
  });

  // ── Pranayama engine: rounds -> phases -> rest at 100ms precision ──
  const [selId, setSelId] = useState('p478');
  const [ownBreath, setOwnBreath] = useState<OwnBreath>(loadOwnBreath);
  const ownProgram = useMemo(() => buildOwnBreathProgram(ownBreath), [ownBreath]);
  const program = selId === 'own' ? ownProgram : ALL_PROGRAMS.find(p => p.id === selId) || ALL_PROGRAMS[0];
  const [running, setRunning] = useState(false);
  const [cues, setCues] = useState(firstPrefs.cues);
  const [buzzOn, setBuzzOn] = useState(firstPrefs.buzz);
  const keepPrefs = (p: Partial<{ cues: boolean; buzz: boolean; view: DhyanView }>) => saveDhyanPrefs({ ...loadDhyanPrefs(), ...p });
  const toggleCues = () => {
    setCues(!cues);
    keepPrefs({ cues: !cues });
  };
  const toggleBuzz = () => {
    setBuzzOn(!buzzOn);
    keepPrefs({ buzz: !buzzOn });
    if (!buzzOn) buzz(60);
  };
  const [doneMsg, setDoneMsg] = useState(false);
  /** The practice on the whole screen (phones). */
  const [live, setLive] = useState(false);
  // The breath runs on a ref, moved on by the real time that passed; the page is drawn again only when a
  // step or a shown second changes, the pictures read the breath themselves (readBreath).
  const [runSt, setRunSt] = useState<RunState>(RUN_START);
  const runRef = useRef<RunState>(RUN_START);
  const lastAt = useRef(0);
  /** Seconds of the open practice / timer already added to today. */
  const breathPart = useRef(0);
  const timerPart = useRef(0);
  const programRef = useRef(program);
  programRef.current = program;
  const runningRef = useRef(running);
  runningRef.current = running;
  const doneRef = useRef(doneMsg);
  doneRef.current = doneMsg;
  const plan = activeGoalId !== null;
  const planRef = useRef(plan);
  planRef.current = plan;

  const putRun = (st: RunState) => {
    runRef.current = st;
    setRunSt(st);
  };
  /** A practice left early counts from one minute on (in a plan the timer counts). */
  const flushBreath = () => {
    if (planRef.current) return;
    const sec = Math.floor(runSeconds(programRef.current, runRef.current));
    if (sec < 60 || sec <= breathPart.current) return;
    logPart(sec - breathPart.current);
    breathPart.current = sec;
  };
  const freshRun = () => {
    flushBreath();
    breathPart.current = 0;
    setRunning(false);
    setDoneMsg(false);
    putRun({ ...RUN_START, completed: runRef.current.completed });
  };
  const changeOwnBreath = (key: keyof OwnBreath, delta: number) => {
    const next = clampOwnBreath({ ...ownBreath, [key]: ownBreath[key] + delta });
    if (selId === 'own') freshRun();
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(OWN_BREATH_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
    setOwnBreath(next);
  };
  const [activeGuideTab, setActiveGuideTab] = useState<'steps' | 'benefits' | 'posture' | 'orbGuide'>('steps');

  useEffect(() => {
    return () => {
      audioSynth.stopAll();
    };
  }, []);

  const finishRun = () => {
    setRunning(false);
    setDoneMsg(true);
    if (cues) audioSynth.playPhaseCue('done');
    if (buzzOn) buzz([80, 80, 80, 80, 160]);
    logSession(Math.round(programSeconds(program)) - breathPart.current);
    breathPart.current = 0;
  };
  const finishRef = useRef(finishRun);
  finishRef.current = finishRun;
  useEffect(() => {
    if (!running) return;
    lastAt.current = performance.now();
    const iv = window.setInterval(() => {
      const at = performance.now();
      const p = programRef.current;
      const was = runRef.current;
      const st = advanceRun(p, was, (at - lastAt.current) / 1000);
      lastAt.current = at;
      const ended = st.completed !== was.completed;
      runRef.current = st;
      const left = (x: RunState) => Math.ceil((getRoundSequence(p, true)[x.idx]?.seconds ?? 0) - x.elapsed);
      setRunSt(prev => (prev.round === st.round && prev.idx === st.idx && prev.completed === st.completed && left(prev) === left(st) ? prev : st));
      // In a plan the breath goes round until the time of the plan is over
      if (ended && !planRef.current) finishRef.current();
    }, 100);
    return () => window.clearInterval(iv);
  }, [running]);

  const currentSeq = useMemo(() => getRoundSequence(program, runSt.round < program.rounds), [program, runSt.round]);
  const activeStep = currentSeq[Math.min(runSt.idx, Math.max(0, currentSeq.length - 1))] ?? { kind: 'inhale' as BreathPhaseKind, seconds: 4 };
  const curKind: BreathPhaseKind = activeStep.kind;
  const curSec = Math.max(1, activeStep.seconds);
  const phasePct = Math.max(0, Math.min(1, (runSt.elapsed + (running ? 1 : 0)) / curSec));

  const lastCue = useRef('');
  useEffect(() => {
    if (!running) return;
    const sig = `${program.id}:${runSt.round}:${runSt.idx}`;
    if (sig === lastCue.current) return;
    lastCue.current = sig;
    if (activeStep.rapidStroke && runSt.idx > 0) return;
    const cue = curKind === 'inhale' ? 'inhale' : curKind === 'exhale' ? 'exhale' : 'hold';
    if (cues) audioSynth.playPhaseCue(cue);
    // Told apart with closed eyes: short = in, two taps = hold, long = out
    if (buzzOn) buzz(cue === 'inhale' ? 45 : cue === 'exhale' ? 130 : [30, 70, 30]);
  }, [running, runSt.round, runSt.idx, program.id, cues, buzzOn, curKind, activeStep.rapidStroke]);

  const applyProgram = (id: string) => {
    freshRun();
    setSelId(id);
  };

  const pickProgram = (id: string) => {
    leavePlan();
    if (id !== 'own' && !entitlementService.canUseDhyanaBreath(id, FREE_BREATH_IDS)) {
      const pName = ALL_PROGRAMS.find(x => x.id === id)?.name[language] || id;
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L(`"${pName}" ୨୪ ଘଣ୍ଟା ପାଇଁ ଅନଲକ୍ କରନ୍ତୁ`, `"${pName}" २४ घंटे के लिए अनलॉक करें`, `Unlock "${pName}" Free (24h)`),
        () => applyProgram(id)
      );
      return;
    }
    applyProgram(id);
  };

  const resetRun = () => {
    leavePlan();
    freshRun();
  };

  const chooseView = (v: DhyanView) => {
    setVizTheme(v);
    keepPrefs({ view: v });
  };
  const pickVisualizerTheme = (themeId: VisualizerThemeId, isFree: boolean) => {
    if (!isFree && !hasSleepUnlock) {
      const vName = VISUALIZER_THEMES.find(v => v.id === themeId)?.name[language] || themeId;
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L(`${vName} ୩ଡି ମଣ୍ଡଳ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ`, `${vName} ३डी मंडल २४ घंटे अनलॉक करें`, `Unlock ${vName} 3D Mode Free (24h)`),
        () => chooseView(themeId)
      );
      return;
    }
    chooseView(themeId);
  };

  // ── Dhyana & Sleep Yoga Nidra Timer ──
  const [timerMin, setTimerMin] = useState(10);
  const [tLeft, setTLeft] = useState(10 * 60);
  const [tRun, setTRun] = useState(false);
  const [tDone, setTDone] = useState(false);
  const [timerBell, setTimerBell] = useState(true);
  const [sleepFadeMode, setSleepFadeMode] = useState(false);
  const [intervalBellOn, setIntervalBellOn] = useState(false);
  /** One higher whenever a timer is begun anew while it may still run (a plan started again). */
  const [timerStart, setTimerStart] = useState(0);
  const endAtRef = useRef(0);
  const timerMinRef = useRef(timerMin);
  timerMinRef.current = timerMin;

  // Counted from the clock (timerEndsAt), so a timer still ends on time after the screen was off.
  const tLeftRef = useRef(tLeft);
  tLeftRef.current = tLeft;
  useEffect(() => {
    if (!tRun) return;
    const endAt = timerEndsAt(tLeftRef.current, Date.now());
    endAtRef.current = endAt;
    const tick = () => setTLeft(timerSecondsLeft(endAt, Date.now()));
    const iv = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(iv);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [tRun, timerStart]);
  const tRunRef = useRef(tRun);
  tRunRef.current = tRun;
  /** A timer left early counts from one minute on, like a practice. */
  const flushTimer = () => {
    const left = tRunRef.current ? timerSecondsLeft(endAtRef.current, Date.now()) : tLeftRef.current;
    const sec = timerMinRef.current * 60 - left;
    if (left <= 0 || sec < 60 || sec <= timerPart.current) return;
    logPart(sec - timerPart.current);
    timerPart.current = sec;
  };
  const pauseTimer = () => {
    flushTimer();
    if (tRunRef.current) tLeftRef.current = timerSecondsLeft(endAtRef.current, Date.now());
    tRunRef.current = false;
    setTRun(false);
  };
  /** The timer stands at its full length again; nothing of it is waiting to be counted. */
  const fullTimer = (m: number) => {
    timerPart.current = 0;
    loggedTimer.current = 0;
    timerMinRef.current = m;
    tLeftRef.current = m * 60;
    setTimerMin(m);
    setTLeft(m * 60);
    setTDone(false);
  };
  // Leaving the app: a breath practice waits for the user, a plan or timer goes on by the clock
  const leaveRef = useRef<(gone: boolean) => void>(() => {});
  leaveRef.current = (gone: boolean) => {
    if (tRunRef.current) flushTimer();
    flushBreath();
    if (!gone && runningRef.current && !planRef.current) setRunning(false);
  };
  useEffect(() => {
    const hide = () => {
      if (document.hidden) leaveRef.current(false);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      leaveRef.current(true);
    };
  }, []);
  useKeepAwake(running || tRun);

  useEffect(() => {
    if (!tRun || !intervalBellOn || tLeft <= 0) return;
    const elapsedSec = timerMin * 60 - tLeft;
    if (elapsedSec > 0 && elapsedSec % 300 === 0 && timerBell) {
      audioSynth.playTempleChime();
    }
  }, [tRun, tLeft, timerMin, intervalBellOn, timerBell]);

  const loggedTimer = useRef(0);
  useEffect(() => {
    if (tRun && tLeft === 0) {
      setTRun(false);
      setTDone(true);
      const total = timerMin * 60;
      if (loggedTimer.current !== total) {
        loggedTimer.current = total;
        if (planRef.current) setRunning(false);
        if (buzzOn) buzz([80, 80, 80, 80, 160]);
        if (sleepFadeMode) {
          audioSynth.fadeAllAndStop(8);
          forgetSounds();
        } else if (timerBell) {
          audioSynth.playPhaseCue('done');
        }
        logSession(total - timerPart.current);
        timerPart.current = 0;
      }
    }
  }, [tLeft, tRun, timerMin, timerBell, sleepFadeMode]);

  /** Stops the timer that runs and sets a new length. */
  const setTimer = (m: number) => {
    pauseTimer();
    fullTimer(m);
  };
  const pickTimer = (m: number) => {
    leavePlan();
    if (m >= 45 && !hasSleepUnlock) {
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L(`${formatNumber(m)} ମିନିଟ୍ ଯୋଗନିଦ୍ରା ଟାଇମର୍ ଅନଲକ୍ କରନ୍ତୁ`, `${formatNumber(m)} मिनट योगनिद्रा टाइमर अनलॉक करें`, `Unlock ${m}-Min Yoga Nidra Timer (24h)`),
        () => {
          setTimer(m);
          setSleepFadeMode(true);
        }
      );
      return;
    }
    setTimer(m);
  };
  const resetTimer = () => {
    leavePlan();
    setTimer(timerMin);
  };

  // ── Sacred Sound Laboratory + Layer-2 Ambient Mixer + Graha Octave ──
  const [activeTone, setActiveTone] = useState<string | null>(null);
  const [activeAmbient, setActiveAmbient] = useState<AmbientSoundId | null>(null);
  const [volume, setVolume] = useState(30);
  const [ambientVol, setAmbientVol] = useState(25);
  const [omOn, setOmOn] = useState(false);
  const [soundFilter, setSoundFilter] = useState<'all' | 'cosmic' | 'chakra' | 'healing' | 'graha'>('all');

  const forgetSounds = () => {
    setOmOn(false);
    setActiveTone(null);
    setActiveAmbient(null);
  };
  const playSoundItem = (id: string, carrierHz: number, beatHz?: number) => {
    if (activeTone === id) {
      audioSynth.stopTone();
      setActiveTone(null);
      return;
    }
    audioSynth.playTone(id, carrierHz, beatHz, Math.max(0.02, volume / 100));
    setActiveTone(id);
  };

  const toggleTone = (id: string) => {
    const sp = SOUND_PROGRAMS.find(s => s.id === id);
    if (!sp) return;
    if (activeTone !== id && !entitlementService.canUseDhyanaSound(id, FREE_SOUND_IDS)) {
      promptRewardUnlock(
        'dhyana_mixer_24h',
        L(`"${sp.name[language]}" ୨୪ ଘଣ୍ଟା ପାଇଁ ଅନଲକ୍ କରନ୍ତୁ`, `"${sp.name[language]}" २४ घंटे के लिए अनलॉक करें`, `Unlock "${sp.name[language]}" Free (24h)`),
        () => playSoundItem(sp.id, sp.carrierHz, sp.beatHz)
      );
      return;
    }
    playSoundItem(sp.id, sp.carrierHz, sp.beatHz);
  };

  const toggleGrahaTone = (gpId: string) => {
    const gp = GRAHA_SOUND_PRESETS.find(g => g.id === gpId);
    if (!gp) return;
    if (activeTone !== gpId && !hasGrahaUnlock && !hasMixerUnlock) {
      promptRewardUnlock(
        'dhyana_graha_24h',
        L(`${gp.name[language]} ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ`, `${gp.name[language]} २४ घंटे अनलॉक करें`, `Unlock ${gp.name[language]} Free (24h)`),
        () => playSoundItem(gp.id, gp.carrierHz, gp.beatHz)
      );
      return;
    }
    playSoundItem(gp.id, gp.carrierHz, gp.beatHz);
  };

  const toggleAmbient = (ambId: AmbientSoundId) => {
    if (activeAmbient === ambId) {
      audioSynth.stopAmbient();
      setActiveAmbient(null);
      return;
    }
    if (!hasMixerUnlock) {
      const amb = AMBIENT_LAYERS.find(a => a.id === ambId);
      promptRewardUnlock(
        'dhyana_mixer_24h',
        L(`${amb?.name[language] || ambId} ପ୍ରକୃତି ମିକ୍ସର୍ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ`, `${amb?.name[language] || ambId} प्रकृति मिक्सर २४ घंटे अनलॉक करें`, `Unlock ${amb?.name[language] || ambId} Ambient Mixer (24h)`),
        () => {
          audioSynth.playAmbient(ambId, Math.max(0.02, ambientVol / 100));
          setActiveAmbient(ambId);
        }
      );
      return;
    }
    audioSynth.playAmbient(ambId, Math.max(0.02, ambientVol / 100));
    setActiveAmbient(ambId);
  };

  const changeVolume = (v: number) => {
    setVolume(v);
    const scaled = Math.max(0.02, v / 100);
    if (activeTone) audioSynth.setToneVolume(scaled);
    if (omOn) audioSynth.setOmVolume(scaled);
  };

  const changeAmbientVol = (v: number) => {
    setAmbientVol(v);
    if (activeAmbient) audioSynth.setAmbientVolume(Math.max(0.02, v / 100));
  };

  const stopEverything = () => {
    audioSynth.stopAll();
    forgetSounds();
  };

  const launchQuickGoal = (goalId: QuickGoalId) => {
    const script = GUIDED_DHYANA_SCRIPTS.find(g => g.id === goalId);
    if (!script) return;
    if (goalId === 'deep_sleep' && !hasSleepUnlock) {
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L('ଯୋଗନିଦ୍ରା ଶୟନ ମୋଡ୍ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', 'योगनिद्रा शयन मोड २४ घंटे अनलॉक करें', 'Unlock Yoga Nidra Sleep Mode Free (24h)'),
        () => applyQuickGoal(script)
      );
      return;
    }
    if (goalId === 'graha_shanti' && !hasGrahaUnlock) {
      promptRewardUnlock(
        'dhyana_graha_24h',
        L('କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି ଧ୍ୟାନ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', 'कुण्डली ग्रह-शांति ध्यान २४ घंटे अनलॉक करें', 'Unlock Kundali Graha-Shanti Dhyana Free (24h)'),
        () => applyQuickGoal(script)
      );
      return;
    }
    applyQuickGoal(script);
  };

  /** Tone and nature sound of a plan; always started, never switched off by a second tap. */
  const planSounds = (script: (typeof GUIDED_DHYANA_SCRIPTS)[number]) => {
    audioSynth.stopAll();
    forgetSounds();
    const gp = script.id === 'graha_shanti' ? kundaliMatch.preset : null;
    const tone = gp ?? SOUND_PROGRAMS.find(s => s.id === script.soundId);
    if (tone && (gp || entitlementService.canUseDhyanaSound(tone.id, FREE_SOUND_IDS))) {
      audioSynth.playTone(tone.id, tone.carrierHz, tone.beatHz, Math.max(0.02, volume / 100));
      setActiveTone(tone.id);
    }
    const amb = gp ? gp.ambientId : script.ambientId;
    if (amb && hasMixerUnlock) {
      audioSynth.playAmbient(amb, Math.max(0.02, ambientVol / 100));
      setActiveAmbient(amb);
    }
  };
  /** Breath, time and sound begin together. */
  const applyQuickGoal = (script: (typeof GUIDED_DHYANA_SCRIPTS)[number]) => {
    // A new length: a running timer stops (as in pickTimer), or it would end at the old time and
    // log the new goal's minutes.
    pauseTimer();
    setTRun(false);
    loggedTimer.current = 0;
    freshRun();
    if (script.id === 'graha_shanti') {
      setSelId(kundaliMatch.preset.breathId);
      setSoundFilter('graha');
    } else setSelId(script.breathId);
    setActiveGoalId(script.id);
    planRef.current = true;
    fullTimer(script.defaultMinutes);
    setSleepFadeMode(script.id === 'deep_sleep');
    // Wide screens show the plan's own 3D picture; on a phone the user's picture stays
    if (!isPhone) setVizTheme(hasSleepUnlock || script.visualizer === 'orb' ? script.visualizer : 'orb');
    planSounds(script);
    setTRun(true);
    setTimerStart(n => n + 1);
    setRunning(true);
    if (isPhone) setLive(true);
  };
  /** Ends a plan: its time so far is counted, its sounds stop. */
  function leavePlan() {
    if (!planRef.current) return;
    pauseTimer();
    planRef.current = false;
    setActiveGoalId(null);
    setRunning(false);
    putRun({ ...RUN_START, completed: runRef.current.completed });
    fullTimer(timerMin);
    stopEverything();
  }
  /** Start, pause and go on: the breath alone, or everything of a plan together. */
  const toggleRun = () => {
    lastAt.current = performance.now();
    if (plan && activeGoalScript) {
      if (tDone) {
        applyQuickGoal(activeGoalScript);
      } else if (running) {
        setRunning(false);
        pauseTimer();
        stopEverything();
      } else {
        planSounds(activeGoalScript);
        setRunning(true);
        setTRun(true);
      }
      return;
    }
    if (running) {
      flushBreath();
      setRunning(false);
      return;
    }
    if (tRun) pauseTimer();
    setDoneMsg(false);
    setRunning(true);
  };
  const toggleTimer = () => {
    if (plan && tLeft > 0 && !tDone) {
      toggleRun();
      return;
    }
    if (tRun) {
      pauseTimer();
      return;
    }
    if (tLeft === 0) {
      leavePlan();
      setTimer(timerMin);
    }
    if (running) {
      flushBreath();
      setRunning(false);
    }
    setTDone(false);
    if (timerBell) audioSynth.playStart();
    setTRun(true);
  };
  const closeLive = () => {
    if (plan) leavePlan();
    else freshRun();
    setLive(false);
  };
  useBackToClose(live, 'dhyana-live', closeLive);

  /** Where the breath is this very moment, for the pictures. */
  const readBreath = useCallback((): BreathNow => {
    const p = programRef.current;
    if (doneRef.current) return { programId: p.id, round: p.rounds, kind: 'hold', progress: 1, done: 1 };
    const was = runRef.current;
    let st = runningRef.current ? advanceRun(p, was, Math.min(0.4, Math.max(0, performance.now() - lastAt.current) / 1000)) : was;
    if (st.completed !== was.completed && !planRef.current) st = was;
    const seq = getRoundSequence(p, st.round < p.rounds);
    const step = seq[Math.min(st.idx, seq.length - 1)];
    const all = timerMinRef.current * 60;
    const left = tRunRef.current ? Math.max(0, (endAtRef.current - Date.now()) / 1000) : tLeftRef.current;
    return {
      programId: p.id,
      round: st.round,
      kind: step.kind,
      progress: Math.min(1, st.elapsed / step.seconds),
      done: planRef.current ? Math.min(1, 1 - left / all) : lineDone(p, st),
    };
  }, []);

  const activeGoalScript = GUIDED_DHYANA_SCRIPTS.find(g => g.id === activeGoalId) || null;
  const activeSoundMeta =
    SOUND_PROGRAMS.find(s => s.id === activeTone) ||
    GRAHA_SOUND_PRESETS.find(g => g.id === activeTone) ||
    null;

  const timerTotal = timerMin * 60;
  const tPct = timerTotal > 0 ? tLeft / timerTotal : 0;
  const mm = Math.floor(tLeft / 60);
  const ss = tLeft % 60;
  const RING_R = 52;
  const RING_C = 2 * Math.PI * RING_R;

  const activeStepHintIdx = activeGoalScript
    ? Math.min(activeGoalScript.cues[language].length - 1, Math.floor((1 - tPct) * activeGoalScript.cues[language].length))
    : 0;

  // ── Phone layout (< 1024px): one short home and one tool screen at a time ──
  const [phoneTool, setPhoneTool] = useState<MeditationToolId | null>(null);
  useBackToClose(isPhone && phoneTool !== null, 'dhyana-tool', () => setPhoneTool(null));
  const openHub = (id: MeditationHubId) => {
    const hub = MEDITATION_HUBS.find(h => h.id === id);
    if (hub) setPhoneTool(hub.tools[0].id);
  };
  /** The chosen practice from its first breath; on a phone on the whole screen. */
  const startPractice = () => {
    leavePlan();
    if (tRun) pauseTimer();
    freshRun();
    lastAt.current = performance.now();
    setRunning(true);
    if (isPhone) setLive(true);
  };

  const free = isAppAllFree();
  const pick3 = (x: Record<'or' | 'hi' | 'en', string>) => x[language] ?? x.en;
  const card = 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-4 sm:p-5 text-dj-text shadow-sm';
  // A card that holds a live 3D canvas or drawing keeps its shine still: a sweeping shine repaints the
  // whole card every frame over the canvas, which blanks some Android WebViews in a loop (see Mala).
  const stillCard = `${card} dj-gloss-still`;
  const chipCls = (on: boolean) =>
    `inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-semibold cursor-pointer active:scale-[0.98] ${
      on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
    }`;
  const btnPrimary =
    'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-4 text-sm font-bold text-dj-on-accent shadow-sm cursor-pointer active:scale-[0.98]';
  const btnSoft =
    'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-4 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]';
  const priceTag = (or: string, hi: string, en: string) =>
    free ? null : <span className="rounded-full border border-dj-accent/40 bg-dj-accent/15 px-2 py-0.5 text-[0.6875rem] font-bold text-dj-text">{L(or, hi, en)}</span>;
  const lockIcon = (locked: boolean) => (locked ? <Lock className="h-3.5 w-3.5 shrink-0 text-dj-accent-2" aria-hidden="true" /> : null);
  const Head = ({ icon, title, sub, tone = 'accent' }: { icon: React.ReactNode; title: string; sub?: string; tone?: string }) => (
    <div className="mb-3 flex items-start gap-3">
      <div className={`dj-3d-tile dj-tone-tile-${tone} grid h-10 w-10 shrink-0 place-items-center rounded-2xl`}>{icon}</div>
      <div className="min-w-0">
        <h3 className="text-base font-bold leading-tight text-dj-text sm:text-lg">{title}</h3>
        {sub && <p className="mt-0.5 text-[0.8125rem] leading-snug text-dj-muted">{sub}</p>}
      </div>
    </div>
  );
  const Stat = ({ id, icon, label, value, sub }: { id: string; icon: React.ReactNode; label: string; value: string; sub?: string }) => (
    <div data-testid={`dhyana-stat-${id}`} className="min-w-0 rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
      <div className="flex items-center gap-1 text-[0.6875rem] font-semibold text-dj-muted">
        {icon}
        <span className="min-w-0 break-words leading-tight">{label}</span>
      </div>
      <div className="mt-0.5 break-words text-[0.9375rem] font-bold leading-tight text-dj-text">{value}</div>
      {sub && <div className="line-clamp-2 text-[0.6875rem] leading-tight text-dj-muted">{sub}</div>}
    </div>
  );
  const pakshaLabel = language === 'or' ? (today.tithi.paksha === 'Shukla' ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ') : language === 'hi' ? (today.tithi.paksha === 'Shukla' ? 'शुक्ल' : 'कृष्ण') : today.tithi.paksha;
  const grahaBreathName = (ALL_PROGRAMS.find(p => p.id === kundaliMatch.preset.breathId)?.name[language]) || program.name[language];
  const phaseTone =
    curKind === 'inhale'
      ? 'border-dj-accent/50 bg-dj-accent/15'
      : curKind === 'hold' || curKind === 'holdEmpty'
      ? 'border-dj-info/50 bg-dj-info/15'
      : curKind === 'exhale'
      ? 'border-dj-good/50 bg-dj-good/15'
      : 'border-dj-line bg-dj-surface-2';
  const shareAndCert = (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => setShowViralCard(true)} className={btnSoft}>
        <Share2 className="h-4 w-4 text-dj-good" aria-hidden="true" />
        <span>{L('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card')}</span>
      </button>
      <button type="button" onClick={() => setCertModal({ open: true, mode: 'diploma' })} className={btnSoft}>
        <Award className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        <span>{free ? L('ପ୍ରମାଣପତ୍ର PDF', 'प्रमाणपत्र PDF', 'Certificate PDF') : L('ପ୍ରମାଣପତ୍ର PDF (₹୧୯)', 'प्रमाणपत्र PDF (₹१९)', 'Certificate PDF (₹19)')}</span>
      </button>
    </div>
  );

  // ═══ Header (wide screens): title, Om and what the page holds ═══
  const secHeader = (
    <div data-testid="dhyana-header" className={`${card} flex flex-wrap items-center justify-between gap-3`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[0.75rem] font-semibold text-dj-muted">
          <Music className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          <span>{L('ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ', 'ध्यान व प्राणायाम', 'Meditation & breathing')}</span>
          <span className="rounded-full border border-dj-line bg-dj-surface-2 px-2 py-0.5 text-[0.6875rem] font-bold text-dj-text">
            {free
              ? L('ମାଗଣା', 'मुफ़्त', 'Free')
              : isPro
              ? 'PRO'
              : hasMixerUnlock || hasSleepUnlock
              ? L('ମିକ୍ସର୍ ଅନଲକ୍', 'मिक्सर अनलॉक', 'Pass active')
              : L('₹୨୯ ନିଦ୍ରା/ମିକ୍ସର୍', '₹२९ निद्रा/मिक्सर', '₹29 Sleep & Mix')}
          </span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-dj-text sm:text-2xl">{L('ଶ୍ୱାସ, ଧ୍ୟାନ ଓ ଶାନ୍ତ ନାଦ', 'श्वास, ध्यान व शांत नाद', 'Breath, meditation and calm sounds')}</h2>
        <p className="mt-0.5 text-[0.8125rem] text-dj-muted">
          {L('ସବୁ ଧ୍ୱନି ଏହି ଫୋନରେ ତିଆରି ହୁଏ; ଇଣ୍ଟରନେଟ୍ ଦରକାର ନାହିଁ।', 'सारी ध्वनियाँ इसी फ़ोन पर बनती हैं; इंटरनेट की ज़रूरत नहीं।', 'Every sound is made on this phone; no internet needed.')}
        </p>
      </div>
      <div className="dj-3d-tile dj-tone-tile-accent grid h-14 w-14 shrink-0 place-items-center rounded-2xl">
        <span className="text-2xl font-bold">{language === 'or' ? 'ଓଁ' : 'ॐ'}</span>
      </div>
    </div>
  );

  // ═══ Three numbers of the user (phones, below the options) ═══
  const heroStats = (
    <div data-testid="dhyana-hero-stats" className="grid grid-cols-3 gap-2">
      <Stat id="today" icon={<Timer className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />} label={L('ଆଜି', 'आज', 'Today')} value={`${formatNumber(todayMin)} ${t('ms_min_label')}`} />
      <Stat id="streak" icon={<Flame className="h-3.5 w-3.5 text-dj-accent-2" aria-hidden="true" />} label={L('ଲଗାତାର', 'लगातार', 'In a row')} value={`${formatNumber(streak)} ${L('ଦିନ', 'दिन', 'days')}`} />
      <Stat id="sessions" icon={<Sparkles className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />} label={t('ms_sessions')} value={formatNumber(stats.sessions)} />
    </div>
  );
  const minutesOf = (p: BreathProgram) => `${formatNumber(Math.max(1, Math.round(totalProgramSeconds(p) / 60)))} ${t('ms_min_label')}`;

  // ═══ Breath card of wide screens: the 3D picture, below it what to do and the count ═══
  const secOrb = (
    <section data-testid="dhyana-orb-card" className={`${stillCard} space-y-3`}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="dhyana-hero-practice"
          onClick={() => document.querySelector('[data-testid="dhyana-practice"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
          className="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-left cursor-pointer"
        >
          <Wind className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-bold leading-tight text-dj-text">{program.name[language]}</span>
            <span className="line-clamp-2 text-[0.6875rem] text-dj-muted">
              {t('ms_round_label')} {formatNumber(runSt.round)}/{formatNumber(program.rounds)} · {formatNumber(Math.max(1, Math.round(totalProgramSeconds(program) / 60)))} {t('ms_min_label')}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="dhyana-cues-btn"
          onClick={toggleCues}
          aria-pressed={cues}
          aria-label={t('ms_cues_label')}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border cursor-pointer ${cues ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-muted'}`}
        >
          {cues ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {activeGoalScript && (
        <div data-testid="dhyana-goal-cue" className="flex items-start justify-between gap-2 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 px-3 py-2">
          <div className="min-w-0">
            <div className="text-[0.6875rem] font-bold text-dj-muted">
              {activeGoalScript.title[language]} · {formatNumber(activeStepHintIdx + 1)}/{formatNumber(activeGoalScript.cues[language].length)}
            </div>
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-dj-text">{activeGoalScript.cues[language][activeStepHintIdx]}</p>
          </div>
          <button type="button" onClick={leavePlan} className="min-h-[2.75rem] shrink-0 rounded-xl px-2 text-[0.75rem] font-semibold text-dj-muted cursor-pointer">
            {L('ବନ୍ଦ', 'बंद', 'Close')}
          </button>
        </div>
      )}

      <div className="dj-stage relative overflow-hidden rounded-3xl">
        <BreathOrb3D phase={curKind} progress={phasePct} read={readBreath} running={running} theme={theme3d} paused={isPhone && phoneTool !== null} />
      </div>
      <div className={`grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border px-4 py-3 ${phaseTone}`}>
        <div className="min-w-0">
          <div className="text-[0.75rem] font-semibold text-dj-muted">
            {activeStep.strokeIndex && program.cyclesPerRound
              ? `${L('ଶ୍ୱାସ', 'साँस', 'Breath')} ${formatNumber(activeStep.strokeIndex)}/${formatNumber(program.cyclesPerRound)}`
              : PHASE_LABEL[curKind][language]}
          </div>
          <div data-testid="dhyana-phase-label" aria-live="polite" className="text-lg font-bold leading-tight text-dj-text">
            {phaseSays(program.id, runSt.round, curKind, language)}
          </div>
        </div>
        <span className="text-5xl font-bold leading-none tabular-nums text-dj-text">{formatNumber(Math.max(1, Math.ceil(curSec - runSt.elapsed - 1e-6)))}</span>
        <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-dj-surface-2">
          <div key={`${runSt.round}:${runSt.idx}`} className="h-full rounded-full bg-dj-accent" style={{ width: `${phasePct * 100}%`, transition: running ? 'width 1s linear' : 'none' }} />
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          data-testid="dhyana-start-btn"
          onClick={toggleRun}
          className={btnPrimary}
        >
          {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {running ? t('ms_pause') : t('ms_start')}
        </button>
        <button type="button" data-testid="dhyana-reset-btn" onClick={resetRun} className={btnSoft} aria-label={t('ms_reset')}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{t('ms_reset')}</span>
        </button>
      </div>

      {doneMsg && (
        <div data-testid="dhyana-done" className="space-y-2 rounded-2xl border border-dj-good/40 bg-dj-good/10 p-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-dj-text">
            <CheckCircle2 className="h-4 w-4 text-dj-good" aria-hidden="true" />
            <span>{L('ଅଭ୍ୟାସ ସମ୍ପୂର୍ଣ୍ଣ। ସମୟ ଗଣାଗଲା।', 'अभ्यास पूरा। समय गिना गया।', 'Practice done. The time is counted.')}</span>
          </div>
          {shareAndCert}
        </div>
      )}

    </section>
  );

  // ═══ Breath practices: the list and the chosen one in short ═══
  const secPractice = (
    <section data-testid="dhyana-practice" className={`${card} space-y-3`}>
      <Head icon={<Wind className="h-5 w-5" aria-hidden="true" />} title={L('ପ୍ରାଣାୟାମ ଅଭ୍ୟାସ', 'प्राणायाम अभ्यास', 'Breath practices')} sub={`${formatNumber(ALL_PROGRAMS.length)} ${L('ଅଭ୍ୟାସ; ଚିତ୍ର ଓ ଗଣନା ସହ କରନ୍ତୁ', 'अभ्यास; चित्र और गिनती के साथ करें', 'practices, each with its picture and count')}`} />
      <div className="grid grid-cols-2 gap-2">
        {PRACTICES_WITH_OWN(ownProgram).map(p => {
          const locked = p.id !== 'own' && !entitlementService.canUseDhyanaBreath(p.id, FREE_BREATH_IDS);
          const on = selId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              data-testid={`dhyana-program-${p.id}`}
              aria-pressed={on}
              onClick={() => (p.id === 'own' && isPhone ? setPhoneTool('own') : pickProgram(p.id))}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center cursor-pointer active:scale-[0.99] ${on ? 'border-dj-accent bg-dj-accent/15 ring-1 ring-dj-accent' : 'border-dj-line bg-dj-surface-2'}`}
            >
              <PracticePicture id={p.id} className="h-20 w-20 rounded-full" />
              <span className="flex items-center gap-1 text-[0.875rem] font-bold leading-tight text-dj-text">
                {shortName(p, language)}
                {lockIcon(locked)}
              </span>
              <span className="text-[0.75rem] leading-snug text-dj-muted">{countsLine(p, language, formatNumber)}</span>
              <span className="mt-auto text-[0.75rem] font-semibold text-dj-text">{minutesOf(p)}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <b className="text-[0.9375rem] text-dj-text">{program.name[language]}</b>
          <span className="whitespace-nowrap rounded-full border border-dj-line px-2 py-0.5 text-[0.6875rem] font-semibold text-dj-muted">
            {formatNumber(program.rounds)} {L('ଥର', 'बार', 'rounds')} · {formatNumber(Math.max(1, Math.round(totalProgramSeconds(program) / 60)))} {t('ms_min_label')}
          </span>
        </div>
        <p className="text-[0.8125rem] text-dj-text">{program.goal[language]}</p>
        <p className="text-[0.75rem] leading-relaxed text-dj-muted">
          {program.phases.map(ph => `${PHASE_LABEL[ph.kind][language]} ${formatNumber(ph.seconds)} ${t('ms_sec')}`).join(' · ')}
          {program.cyclesPerRound && program.cyclesPerRound > 1 && ` (×${formatNumber(program.cyclesPerRound)})`}
          {program.holdAfterCyclesSec ? ` · ${PHASE_LABEL.hold[language]} ${formatNumber(program.holdAfterCyclesSec)} ${t('ms_sec')}` : ''}
          {program.restSec > 0 ? ` · ${PHASE_LABEL.rest[language]} ${formatNumber(program.restSec)} ${t('ms_sec')}` : ''}
        </p>
        <p className="text-[0.6875rem] text-dj-muted">{t('ms_source_label')}: {program.source[language]}</p>
        {program.caution && (
          <p className="rounded-xl border border-dj-bad/40 bg-dj-bad/10 px-2.5 py-1.5 text-[0.75rem] text-dj-text">
            {t('ms_caution_label')}: {program.caution[language]}
          </p>
        )}
      </div>
      {isPhone && (
        <button type="button" data-testid="dhyana-practice-start" onClick={startPractice} className={`${btnPrimary} w-full`}>
          <Play className="h-4 w-4" aria-hidden="true" />
          {L('ଏହି ଅଭ୍ୟାସ ଆରମ୍ଭ କରନ୍ତୁ', 'यह अभ्यास शुरू करें', 'Start this practice')}
        </button>
      )}
    </section>
  );

  // ═══ My breath pattern (new): own counts for each phase ═══
  const ownRows: { key: keyof OwnBreath; label: string; unit: string }[] = [
    { key: 'inhale', label: PHASE_LABEL.inhale[language], unit: t('ms_sec') },
    { key: 'hold', label: PHASE_LABEL.hold[language], unit: t('ms_sec') },
    { key: 'exhale', label: PHASE_LABEL.exhale[language], unit: t('ms_sec') },
    { key: 'holdEmpty', label: PHASE_LABEL.holdEmpty[language], unit: t('ms_sec') },
    { key: 'rounds', label: L('କେତେ ଥର', 'कितनी बार', 'Rounds'), unit: L('ଥର', 'बार', 'times') },
  ];
  const secOwn = (
    <section data-testid="dhyana-own" className={`${card} space-y-3`}>
      <Head icon={<Sliders className="h-5 w-5" aria-hidden="true" />} title={ownProgram.name[language]} sub={L('ପ୍ରତି ଧାପର ସେକେଣ୍ଡ ନିଜେ ବାଛନ୍ତୁ; ଏହା ଫୋନରେ ରହିବ।', 'हर चरण के सेकंड खुद चुनें; यह फ़ोन पर रहेगा।', 'Set the seconds of each step yourself; it stays on this phone.')} />
      <div className="space-y-2">
        {ownRows.map(r => {
          const [lo, hi] = OWN_BREATH_LIMITS[r.key];
          const v = ownBreath[r.key];
          return (
            <div key={r.key} className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 py-1.5">
              {/* The name takes its own line when the letters are large; it is never cut. */}
              <span className="min-w-max flex-1 text-sm font-semibold text-dj-text">{r.label}</span>
              <span className="flex shrink-0 items-center gap-2">
              <button type="button" data-testid={`dhyana-own-${r.key}-minus`} disabled={v <= lo} onClick={() => changeOwnBreath(r.key, -1)} aria-label={`${r.label} −`} className="grid h-11 w-11 place-items-center rounded-xl border border-dj-line bg-dj-surface text-dj-text disabled:opacity-40 cursor-pointer">
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span data-testid={`dhyana-own-${r.key}`} className="w-16 text-center text-base font-bold tabular-nums text-dj-text">
                {formatNumber(v)} <span className="text-[0.6875rem] font-semibold text-dj-muted">{r.unit}</span>
              </span>
              <button type="button" data-testid={`dhyana-own-${r.key}-plus`} disabled={v >= hi} onClick={() => changeOwnBreath(r.key, 1)} aria-label={`${r.label} +`} className="grid h-11 w-11 place-items-center rounded-xl border border-dj-line bg-dj-surface text-dj-text disabled:opacity-40 cursor-pointer">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              </span>
            </div>
          );
        })}
      </div>
      <p data-testid="dhyana-own-total" className="text-[0.8125rem] text-dj-muted">
        {ownProgram.goal[language]} {L('ମୋଟ', 'कुल', 'About')} {formatNumber(Math.max(1, Math.round(totalProgramSeconds(ownProgram) / 60)))} {t('ms_min_label')}.
      </p>
      {ownProgram.caution && <p className="rounded-xl border border-dj-bad/40 bg-dj-bad/10 px-2.5 py-1.5 text-[0.75rem] text-dj-text">{ownProgram.caution[language]}</p>}
      <button
        type="button"
        data-testid="dhyana-own-use"
        onClick={() => {
          leavePlan();
          applyProgram('own');
          if (isPhone) startPractice();
        }}
        className={`${btnPrimary} w-full`}
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        {isPhone ? L('ଏହି କ୍ରମରେ ଆରମ୍ଭ କରନ୍ତୁ', 'इस क्रम से शुरू करें', 'Start with this pattern') : L('ଏହି କ୍ରମ ବାଛନ୍ତୁ', 'यह क्रम चुनें', 'Use this pattern')}
      </button>
    </section>
  );

  // ═══ How to do the chosen practice ═══
  const guideTabs: { id: 'steps' | 'benefits' | 'posture'; label: string }[] = [
    { id: 'steps', label: L('ବିଧି', 'विधि', 'Steps') },
    { id: 'benefits', label: L('ଲାଭ', 'लाभ', 'Benefits') },
    { id: 'posture', label: L('ଆସନ ଓ ସମୟ', 'आसन व समय', 'Posture & time') },
  ];
  const guideTab = activeGuideTab === 'orbGuide' ? 'steps' : activeGuideTab;
  const secGuide = (
    <section data-testid="dhyana-guide" className={`${card} space-y-3`}>
      <Head icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} title={L(`${program.name.or} — କିପରି କରିବେ`, `${program.name.hi} — कैसे करें`, `${program.name.en}: how to do it`)} tone="info" />
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-dj-surface-2 p-1">
        {guideTabs.map(g => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={guideTab === g.id}
            data-testid={`dhyana-guide-${g.id}`}
            onClick={() => setActiveGuideTab(g.id)}
            className={`min-h-[2.75rem] rounded-xl px-2 text-[0.8125rem] font-semibold cursor-pointer ${guideTab === g.id ? 'bg-dj-surface text-dj-text shadow' : 'text-dj-muted'}`}
          >
            {g.label}
          </button>
        ))}
      </div>
      {guideTab === 'steps' && program.id === 'nadi-shodhana' && (
        <div data-testid="dhyana-guide-pictures" className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'left', w: L('ବାମରୁ ନିଅନ୍ତୁ', 'बायीं से भरें', 'In by the left') },
            { id: 'hold', w: L('ଧରି ରଖନ୍ତୁ', 'रोकें', 'Hold') },
            { id: 'right', w: L('ଡାହାଣରୁ ଛାଡ଼ନ୍ତୁ', 'दायीं से छोड़ें', 'Out by the right') },
            { id: 'nadi-shodhana', w: L('ପରେ ଓଲଟା', 'फिर उल्टा', 'Then the other way') },
          ].map((x, i) => (
            <div key={x.id} className="min-w-0 text-center text-[0.75rem] font-semibold leading-tight text-dj-text">
              <PracticePicture id={x.id} className="mb-1 aspect-square w-full rounded-xl" />
              {formatNumber(i + 1)}. {x.w}
            </div>
          ))}
        </div>
      )}
      {guideTab === 'steps' && program.id !== 'nadi-shodhana' && (
        <div data-testid="dhyana-guide-pictures" className="flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
          <PracticePicture id={program.id} className="h-24 w-24 rounded-2xl" />
          <div className="min-w-0 text-[0.8125rem] leading-relaxed text-dj-muted">
            <b className="block text-[0.9375rem] text-dj-text">{countsLine(program, language, formatNumber)}</b>
            {program.phases.map(ph => phaseSays(program.id, 1, ph.kind, language)).join(' → ')}
          </div>
        </div>
      )}
      {guideTab === 'steps' && (
        <ol className="space-y-2">
          {(program.steps?.[language] ?? [program.goal[language]]).map((st, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-[0.8125rem] leading-relaxed text-dj-text">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-dj-accent/20 text-[0.75rem] font-bold text-dj-text">{formatNumber(i + 1)}</span>
              <span>{st}</span>
            </li>
          ))}
        </ol>
      )}
      {guideTab === 'benefits' && (
        <ul className="space-y-2">
          {(program.benefits?.[language] ?? [program.goal[language]]).map((bf, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-2xl border border-dj-good/30 bg-dj-good/10 p-3 text-[0.8125rem] leading-relaxed text-dj-text">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
              <span>{bf}</span>
            </li>
          ))}
        </ul>
      )}
      {guideTab === 'posture' && (
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { icon: <Compass className="h-4 w-4 text-dj-accent" aria-hidden="true" />, label: L('ଆସନ', 'आसन', 'Posture'), text: program.posture?.[language] ?? L('ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ।', 'सुखासन में रीढ़ सीधी रखकर बैठें।', 'Sit tall in Sukhasana.') },
            { icon: <Clock className="h-4 w-4 text-dj-info" aria-hidden="true" />, label: L('ସମୟ', 'समय', 'Best time'), text: program.bestTime?.[language] ?? L('ପ୍ରାତଃକାଳ ଖାଲି ପେଟରେ।', 'प्रातःकाल खाली पेट।', 'Morning on an empty stomach.') },
            { icon: <BookOpen className="h-4 w-4 text-dj-accent-2" aria-hidden="true" />, label: t('ms_source_label'), text: program.source[language] },
          ].map((b, i) => (
            <div key={i} className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
              <div className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-dj-muted">{b.icon}{b.label}</div>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-dj-text">{b.text}</p>
            </div>
          ))}
          {program.caution && (
            <p className="rounded-2xl border border-dj-bad/40 bg-dj-bad/10 p-3 text-[0.8125rem] text-dj-text sm:col-span-3">
              {t('ms_caution_label')}: {program.caution[language]}
            </p>
          )}
        </div>
      )}
    </section>
  );

  // ═══ Ready plans (breath + timer + sound in one tap) ═══
  const secGoals = (
    <section data-testid="dhyana-goals" className={`${card} space-y-3`}>
      <Head icon={<Sparkles className="h-5 w-5" aria-hidden="true" />} title={L('ତିଆରି ଯୋଜନା', 'तैयार योजना', 'Ready plans')} sub={L('ଗୋଟିଏ ଟ୍ୟାପରେ ଶ୍ୱାସ, ସମୟ ଓ ଧ୍ୱନି ଏକାଠି ଆରମ୍ଭ ହୁଏ।', 'एक टैप में श्वास, समय और ध्वनि साथ शुरू होते हैं।', 'One tap starts the breath, the time and the sound together.')} tone="info" />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {GUIDED_DHYANA_SCRIPTS.map(goal => {
          const locked = (goal.id === 'deep_sleep' && !hasSleepUnlock) || (goal.id === 'graha_shanti' && !hasGrahaUnlock);
          const active = activeGoalId === goal.id;
          return (
            <button
              key={goal.id}
              type="button"
              data-testid={`dhyana-goal-${goal.id}`}
              aria-pressed={active}
              onClick={() => launchQuickGoal(goal.id)}
              className={`flex min-h-[4rem] items-center gap-3 rounded-2xl border p-3 text-left cursor-pointer active:scale-[0.99] ${active ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}
            >
              <PracticePicture id={goal.id === 'graha_shanti' ? kundaliMatch.preset.breathId : goal.breathId} className="h-14 w-14 rounded-full" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[0.9375rem] font-bold leading-tight text-dj-text">
                  {goal.title[language]}
                  {lockIcon(locked)}
                </span>
                <span className="mt-0.5 block text-[0.75rem] leading-snug text-dj-muted">
                  {goal.subtitle[language]} · {formatNumber(goal.defaultMinutes)} {t('ms_min_label')}
                </span>
              </span>
              <Play className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );

  // ═══ Meditation timer ═══
  const secTimer = (
    <section data-testid="dhyana-timer" className={`${card} space-y-3`}>
      <Head icon={<Timer className="h-5 w-5" aria-hidden="true" />} title={L('ଧ୍ୟାନ ଟାଇମର୍', 'ध्यान टाइमर', 'Meditation timer')} sub={L('ଘଣ୍ଟି ବାଜିବା ପର୍ଯ୍ୟନ୍ତ ସ୍ଥିର ବସନ୍ତୁ।', 'घंटी बजने तक स्थिर बैठें।', 'Sit still until the bell rings.')} tone="info" />
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {TIMER_PRESETS.map(m => (
          <button key={m} type="button" data-testid={`dhyana-timer-${m}`} aria-pressed={timerMin === m} onClick={() => pickTimer(m)} className={`${chipCls(timerMin === m)} shrink-0`}>
            <span>{formatNumber(m)} {t('ms_min_label')}</span>
            {lockIcon(m >= 45 && !hasSleepUnlock)}
          </button>
        ))}
      </div>
      <div className="relative mx-auto h-44 w-44">
        <svg viewBox="0 0 120 120" className="h-44 w-44 -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r={RING_R} fill="none" stroke="rgb(var(--dj-line))" strokeWidth="7" />
          <circle cx="60" cy="60" r={RING_R} fill="none" stroke="rgb(var(--dj-accent))" strokeWidth="7" strokeLinecap="round" strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - tPct)} className="transition-[stroke-dashoffset] duration-1000" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span data-testid="dhyana-timer-left" className="text-4xl font-bold tabular-nums text-dj-text">
            {formatNumber(mm)}:{formatNumber(String(ss).padStart(2, '0'))}
          </span>
          <span className="mt-1 text-[0.75rem] text-dj-muted">{formatNumber(timerMin)} {t('ms_min_label')}</span>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <button
          type="button"
          data-testid="dhyana-timer-start"
          onClick={toggleTimer}
          className={btnPrimary}
        >
          {tRun ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {tRun ? t('ms_pause') : t('ms_start')}
        </button>
        <button type="button" onClick={resetTimer} className={btnSoft} aria-label={t('ms_reset')}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setTimerBell(b => !b)} aria-pressed={timerBell} className={`${btnSoft} ${timerBell ? '' : 'text-dj-muted'}`}>
          {timerBell ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          <span>{L('ଘଣ୍ଟି', 'घंटी', 'Bell')}</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="dhyana-sleep-fade"
          aria-pressed={sleepFadeMode}
          onClick={() => {
            if (!hasSleepUnlock) {
              promptRewardUnlock('dhyana_sleep_24h', L('ଶୟନ ଫେଡ୍-ଆଉଟ୍ ଅନଲକ୍ କରନ୍ତୁ', 'शयन फेड-आउट अनलॉक करें', 'Unlock sleep fade-out (24h)'), () => setSleepFadeMode(true));
              return;
            }
            setSleepFadeMode(s => !s);
          }}
          className={chipCls(sleepFadeMode)}
        >
          <Moon className="h-4 w-4" aria-hidden="true" />
          <span>{L('ଶେଷରେ ଧ୍ୱନି ଧୀରେ ବନ୍ଦ', 'अंत में ध्वनि धीरे बंद', 'Fade sounds at the end')}</span>
          {lockIcon(!hasSleepUnlock)}
        </button>
        <button type="button" data-testid="dhyana-interval-bell" aria-pressed={intervalBellOn} onClick={() => setIntervalBellOn(b => !b)} className={chipCls(intervalBellOn)}>
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span>{L('ପ୍ରତି ୫ ମିନିଟ୍‌ରେ ଘଣ୍ଟି', 'हर ५ मिनट पर घंटी', 'Bell every 5 min')}</span>
        </button>
      </div>
      {tDone && (
        <div data-testid="dhyana-timer-done" className="space-y-2 rounded-2xl border border-dj-good/40 bg-dj-good/10 p-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-dj-text">
            <CheckCircle2 className="h-4 w-4 text-dj-good" aria-hidden="true" />
            <span>{L('ଧ୍ୟାନ ସମ୍ପୂର୍ଣ୍ଣ। ସମୟ ଗଣାଗଲା।', 'ध्यान पूरा। समय गिना गया।', 'Meditation done. The time is counted.')}</span>
          </div>
          {shareAndCert}
        </div>
      )}
    </section>
  );

  // ═══ Visual focus: the 3D modes of the breath card and how to follow them ═══
  const orbGuide = [
    { tone: 'border-dj-accent/40 bg-dj-accent/10', title: L('ଚିତ୍ର ବଡ଼ ହୁଏ: ଶ୍ୱାସ ନିଅନ୍ତୁ', 'चित्र बड़ा हो: साँस लें', 'Picture grows: breathe in'), text: L('ଚିତ୍ର ବଡ଼ ହେବା ସହ ନାକ ଦେଇ ଧୀରେ ଶ୍ୱାସ ନିଅନ୍ତୁ।', 'चित्र बड़ा होते समय नाक से धीरे साँस लें।', 'As it grows, breathe in slowly through the nose.') },
    { tone: 'border-dj-info/40 bg-dj-info/10', title: L('ଚିତ୍ର ସ୍ଥିର: ଧରି ରଖନ୍ତୁ', 'चित्र ठहरे: रोकें', 'Picture stays: hold'), text: L('ଚିତ୍ର ସ୍ଥିର ଥିବା ବେଳେ ଶ୍ୱାସ ଶାନ୍ତ ଭାବେ ଧରନ୍ତୁ।', 'चित्र ठहरे तब साँस बिना ज़ोर रोकें।', 'While it stays, hold without strain.') },
    { tone: 'border-dj-good/40 bg-dj-good/10', title: L('ଚିତ୍ର ଛୋଟ ହୁଏ: ଛାଡ଼ନ୍ତୁ', 'चित्र छोटा हो: छोड़ें', 'Picture shrinks: breathe out'), text: L('ଚିତ୍ର ଛୋଟ ହେବା ସହ ଧୀରେ ପୂରା ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।', 'चित्र छोटा होते समय धीरे पूरी साँस छोड़ें।', 'As it shrinks, breathe out fully and slowly.') },
    { tone: 'border-dj-line bg-dj-surface-2', title: L('ଘଣ୍ଟି', 'घंटी', 'Bell'), text: L('ପ୍ରତି ଧାପ ବଦଳିଲେ ଛୋଟ ଘଣ୍ଟି ବାଜେ, ଆଖି ବନ୍ଦ କରି ମଧ୍ୟ କରିହେବ।', 'हर चरण बदलने पर छोटी घंटी बजती है, आँखें बंद करके भी कर सकते हैं।', 'A soft bell marks each step, so you can keep your eyes closed.') },
  ];
  const secVisual = (
    <section data-testid="dhyana-visual" className={`${stillCard} space-y-3`}>
      <Head icon={<Eye className="h-5 w-5" aria-hidden="true" />} title={L('ଦୃଷ୍ଟି ଧ୍ୟାନ', 'दृष्टि ध्यान', 'Visual focus')} sub={L('ଅଭ୍ୟାସ ବେଳେ କ’ଣ ଦେଖିବେ ବାଛନ୍ତୁ।', 'अभ्यास के समय क्या देखें, चुनें।', 'Choose what you look at while you practise.')} tone="plum" />
      {isPhone && vizTheme !== 'look' && !live && (
        <div className="dj-stage overflow-hidden rounded-3xl">
          <BreathOrb3D phase="inhale" progress={0} running={false} theme={vizTheme} className="h-56" />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {isPhone && (
          <button type="button" data-testid="dhyana-viz-look" aria-pressed={vizTheme === 'look'} onClick={() => chooseView('look')} className={`col-span-2 flex min-h-[3.5rem] items-center gap-2 rounded-2xl border px-3 text-left cursor-pointer ${vizTheme === 'look' ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}>
            <Sparkles className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-[0.875rem] font-semibold leading-tight text-dj-text">
              {pick3(DHYAN_LOOK_LABEL[look])} · {L('ଏହି ରୂପର ଚିତ୍ର', 'इस रूप का चित्र', 'picture of this look')}
            </span>
          </button>
        )}
        {VISUALIZER_THEMES.map(vt => {
          const locked = !vt.isFree && !hasSleepUnlock;
          const active = (isPhone ? vizTheme : theme3d) === vt.id;
          const ViewIcon = VIEW_ICON[vt.id];
          return (
            <button key={vt.id} type="button" data-testid={`dhyana-viz-${vt.id}`} aria-pressed={active} onClick={() => pickVisualizerTheme(vt.id, vt.isFree)} className={`flex min-h-[3.5rem] items-center gap-2 rounded-2xl border px-3 text-left cursor-pointer ${active ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}>
              <ViewIcon className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-[0.8125rem] font-semibold leading-tight text-dj-text">{vt.name[language]}</span>
              {lockIcon(locked)}
            </button>
          );
        })}
      </div>
      {isPhone && (
        <button type="button" data-testid="dhyana-visual-show" onClick={startPractice} className={`${btnPrimary} w-full`}>
          <Play className="h-4 w-4" aria-hidden="true" />
          {L('ଏହି ଚିତ୍ର ସହ ଅଭ୍ୟାସ କରନ୍ତୁ', 'इस चित्र के साथ अभ्यास करें', 'Practise with this picture')}
        </button>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {(isPhone && vizTheme === 'look' ? orbGuide.slice(3) : orbGuide).map((g, i) => (
          <div key={i} className={`rounded-2xl border p-3 ${g.tone}`}>
            <div className="text-[0.8125rem] font-bold text-dj-text">{g.title}</div>
            <p className="mt-0.5 text-[0.75rem] leading-relaxed text-dj-muted">{g.text}</p>
          </div>
        ))}
      </div>
    </section>
  );

  // ═══ Today: the day's Panchang at the city chosen in the top bar ═══
  const secToday = (
    <section data-testid="dhyana-today" className={`${card} space-y-3`}>
      <Head icon={<Sun className="h-5 w-5" aria-hidden="true" />} title={L('ଆଜିର ଦିନ', 'आज का दिन', 'Today')} sub={`${activeCityLabel} · ${t('tithi')} · ${t('nakshatra')} · ${t('vaara')}`} tone="warm" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat id="tithi" icon={<MoonStar className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />} label={t('tithi')} value={tTithiFromKey(today.tithi.nameKey)} sub={`${t('paksha_label')}: ${pakshaLabel}`} />
        <Stat id="nakshatra" icon={<Sparkles className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />} label={t('nakshatra')} value={tNakshatra(today.nakshatra.nameKey)} sub={`${t('pada_label')} ${formatNumber(today.nakshatra.pada)} · ${t('ruler_label')} ${tGraha(today.nakshatra.ruler)}`} />
        <Stat id="vaara" icon={<Sun className="h-3.5 w-3.5 text-dj-accent-2" aria-hidden="true" />} label={t('vaara')} value={tVaara(today.vaara)} sub={tYoga(today.yoga.nameKey)} />
        <Stat id="sunrise" icon={<Sunrise className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />} label={t('sunrise')} value={formatTime(today.sunrise)} />
        <Stat id="sunset" icon={<Sunset className="h-3.5 w-3.5 text-dj-accent-2" aria-hidden="true" />} label={t('sunset')} value={formatTime(today.sunset)} />
        <Stat id="moon" icon={<Moon className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />} label={t('moon_phase')} value={`${formatNumber(Math.round(today.moonPhase * 100))}%`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <span data-testid="dhyana-brahma-muhurta" className="inline-flex items-center gap-1.5 rounded-full border border-dj-info/40 bg-dj-info/10 px-3 py-1.5 text-[0.75rem] font-semibold text-dj-text">
          <Clock className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" /> {t('brahma_muhurta')}: {formatTime(today.muhurtas.brahmaMuhurta.start)} – {formatTime(today.muhurtas.brahmaMuhurta.end)}
        </span>
        {localizedFestivals.map(f => (
          <span key={f} className="inline-flex items-center gap-1.5 rounded-full border border-dj-accent/40 bg-dj-accent/10 px-3 py-1.5 text-[0.75rem] font-semibold text-dj-text">
            <Flame className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" /> {f}
          </span>
        ))}
      </div>
      <div className="rounded-2xl border border-dj-accent/30 bg-dj-accent/10 p-3">
        <b className="text-[0.75rem] font-bold text-dj-muted">{L('ଆଜି ପାଇଁ ପରାମର୍ଶ', 'आज के लिए सुझाव', 'For today')}</b>
        <p className="mt-1 text-[0.875rem] leading-relaxed text-dj-text">{t(recKey)}</p>
      </div>
    </section>
  );

  // ═══ Graha meditation: from the Kundali (or today's nakshatra lord) + all nine grahas ═══
  const secGraha = (
    <section data-testid="dhyana-graha" className={`${card} space-y-3`}>
      <Head icon={<Sparkles className="h-5 w-5" aria-hidden="true" />} title={L('ଗ୍ରହ ଧ୍ୟାନ', 'ग्रह ध्यान', 'Graha meditation')} sub={L('ଗ୍ରହର ମନ୍ତ୍ର, ଶ୍ୱାସ ଅଭ୍ୟାସ ଓ ଶାନ୍ତ ସ୍ୱର।', 'ग्रह का मंत्र, श्वास अभ्यास और शांत स्वर।', 'A graha’s mantra, a breath practice and a soft tone.')} tone="warm" />
      <div data-testid="dhyana-graha-match" className="space-y-2 rounded-2xl border border-dj-info/40 bg-dj-info/10 p-3">
        <div className="text-[0.75rem] font-semibold text-dj-muted">
          {kundaliMatch.source === 'vault_chart'
            ? L(`${kundaliMatch.nativeName} ଙ୍କ କୁଣ୍ଡଳୀରୁ (ସବୁଠୁ ଦୁର୍ବଳ ଗ୍ରହ)`, `${kundaliMatch.nativeName} की कुण्डली से (सबसे कमज़ोर ग्रह)`, `From ${kundaliMatch.nativeName}’s Kundali (weakest graha)`)
            : L('ଆଜିର ନକ୍ଷତ୍ରର ସ୍ୱାମୀ ଗ୍ରହ', 'आज के नक्षत्र के स्वामी ग्रह', 'Lord of today’s nakshatra')}
        </div>
        <div className="flex items-center gap-2">
          <img src={`/textures/graha/${kundaliMatch.preset.graha.toLowerCase()}.webp`} alt="" className="h-14 w-14 shrink-0 object-contain" draggable={false} />
          <div className="min-w-0">
            <div className="text-base font-bold text-dj-text">{kundaliMatch.preset.name[language]}</div>
            <div className="text-[0.75rem] text-dj-muted">{kundaliMatch.preset.chakra[language]} · {grahaBreathName}</div>
          </div>
        </div>
        <p className="text-[0.875rem] font-semibold text-dj-text">{kundaliMatch.preset.mantra[language]}</p>
        <p className="text-[0.8125rem] leading-relaxed text-dj-muted">{kundaliMatch.preset.benefit[language]}</p>
        {kundaliMatch.source !== 'vault_chart' && (
          <p className="text-[0.75rem] text-dj-muted">
            {L('କୁଣ୍ଡଳୀ ପୃଷ୍ଠାରେ ଜନ୍ମ ବିବରଣୀ ଦେଲେ ଏହା ଆପଣଙ୍କ କୁଣ୍ଡଳୀରୁ ବଛାଯିବ।', 'कुण्डली पेज पर जन्म विवरण भरने पर यह आपकी कुण्डली से चुना जाएगा।', 'Fill your birth details on the Kundali page and this is picked from your own chart.')}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="dhyana-graha-play" onClick={() => toggleGrahaTone(kundaliMatch.preset.id)} className={btnPrimary}>
            {activeTone === kundaliMatch.preset.id ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {activeTone === kundaliMatch.preset.id ? t('ms_stop') : L('ସ୍ୱର ଶୁଣନ୍ତୁ', 'स्वर सुनें', 'Play the tone')}
          </button>
          <button type="button" data-testid="dhyana-graha-pdf-btn" onClick={() => setCertModal({ open: true, mode: 'graha_rx' })} className={btnSoft}>
            <FileText className="h-4 w-4 text-dj-accent" aria-hidden="true" />
            <span>{hasGrahaUnlock || free ? L('ଗ୍ରହ ଧ୍ୟାନ PDF', 'ग्रह ध्यान PDF', 'Graha meditation PDF') : L('₹୪୯ ଗ୍ରହ PDF', '₹४९ ग्रह PDF', '₹49 Graha PDF')}</span>
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <b className="text-[0.8125rem] text-dj-text">{L('ନବଗ୍ରହ', 'नवग्रह', 'All nine grahas')}</b>
        {!hasGrahaUnlock && !hasMixerUnlock && priceTag('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୪୯', '२४ घंटे मुफ़्त / ₹४९', '24h free / ₹49')}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {GRAHA_SOUND_PRESETS.map(gp => {
          const active = activeTone === gp.id;
          const locked = !hasGrahaUnlock && !hasMixerUnlock;
          return (
            <div key={gp.id} data-testid={`dhyana-graha-${gp.graha}`} className={`flex flex-col gap-1.5 rounded-2xl border p-3 ${active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'}`}>
              <div className="flex items-center gap-2">
                <img src={`/textures/graha/${gp.graha.toLowerCase()}.webp`} alt="" loading="lazy" className="h-11 w-11 shrink-0 object-contain" draggable={false} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-dj-text">{gp.name[language]}</span>
                {lockIcon(locked && !active)}
              </div>
              <div className="text-[0.75rem] font-semibold text-dj-text">{gp.mantra[language]}</div>
              <p className="text-[0.75rem] leading-snug text-dj-muted">{gp.benefit[language]}</p>
              <button type="button" onClick={() => toggleGrahaTone(gp.id)} className={`${active ? btnPrimary : btnSoft} mt-auto w-full`}>
                {active ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                {active ? t('ms_stop') : t('ms_play')}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );

  // ═══ Sounds: shared volume bar and "now playing" ═══
  const nowPlaying = (activeSoundMeta || activeAmbient || omOn) && (
    <div data-testid="dhyana-now-playing" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 p-3">
      <div className="min-w-0 text-[0.8125rem] text-dj-text">
        <div className="text-[0.6875rem] font-semibold text-dj-muted">{L('ଏବେ ବାଜୁଛି', 'अभी बज रहा है', 'Now playing')}</div>
        <div className="truncate font-bold">
          {[activeSoundMeta?.name[language], activeAmbient ? AMBIENT_LAYERS.find(a => a.id === activeAmbient)?.name[language] : null, omOn ? L('ଓଁ ନାଦ', 'ॐ नाद', 'Om drone') : null].filter(Boolean).join(' + ')}
        </div>
      </div>
      <button type="button" data-testid="dhyana-stop-all" onClick={stopEverything} className={btnSoft}>
        <Square className="h-4 w-4 text-dj-bad" aria-hidden="true" />
        <span>{t('ms_stop_all')}</span>
      </button>
    </div>
  );

  const secAmbient = (
    <section data-testid="dhyana-ambient" className={`${card} space-y-3`}>
      <Head icon={<Headphones className="h-5 w-5" aria-hidden="true" />} title={L('ପ୍ରକୃତି ଧ୍ୱନି', 'प्रकृति ध्वनि', 'Nature sounds')} sub={L('ଯେକୌଣସି ଅଭ୍ୟାସ ବା ସ୍ୱର ସହ ପଛରେ ବଜାନ୍ତୁ।', 'किसी भी अभ्यास या स्वर के साथ पीछे बजाएँ।', 'Play softly behind any practice or tone.')} tone="good" />
      {nowPlaying}
      <div className="flex items-center justify-end">{!hasMixerUnlock && priceTag('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୨୯', '२४ घंटे मुफ़्त / ₹२९', '24h free / ₹29')}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {AMBIENT_LAYERS.map(amb => {
          const active = activeAmbient === amb.id;
          const AmbIcon = AMBIENT_ICON[amb.id];
          return (
            <button key={amb.id} type="button" data-testid={`dhyana-amb-${amb.id}`} aria-pressed={active} onClick={() => toggleAmbient(amb.id)} className={`flex min-h-[3.5rem] items-start gap-2 rounded-2xl border p-3 text-left cursor-pointer ${active ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}>
              <span className="dj-3d-tile dj-tone-tile-good grid h-10 w-10 shrink-0 place-items-center rounded-xl">
                <AmbIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-dj-text">{amb.name[language]}</span>
                <span className="block text-[0.75rem] leading-snug text-dj-muted">{amb.desc[language]}</span>
              </span>
              {active ? <Square className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" /> : lockIcon(!hasMixerUnlock)}
            </button>
          );
        })}
      </div>
      <label className="flex items-center gap-3 text-[0.8125rem] text-dj-muted">
        <span className="shrink-0">{L('ପ୍ରକୃତି ଧ୍ୱନି ଭଲ୍ୟୁମ୍', 'प्रकृति ध्वनि वॉल्यूम', 'Nature volume')}</span>
        <input type="range" min={5} max={100} value={ambientVol} onChange={e => changeAmbientVol(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-current text-dj-accent cursor-pointer" />
        <span className="w-10 text-right font-semibold tabular-nums text-dj-text">{formatNumber(ambientVol)}%</span>
      </label>
    </section>
  );

  // ═══ Om & tones (made on the phone; plain names, no pitch numbers) ═══
  const toneFilters: { id: 'all' | 'cosmic' | 'chakra' | 'healing'; label: string }[] = [
    { id: 'all', label: L('ସବୁ', 'सभी', 'All') },
    { id: 'cosmic', label: L('ଓଁ ଓ ଜପ', 'ॐ व जप', 'Om & japa') },
    { id: 'chakra', label: L('ଚକ୍ର ଧ୍ୟାନ', 'चक्र ध्यान', 'Chakra focus') },
    { id: 'healing', label: L('ବିଶ୍ରାମ', 'विश्राम', 'Rest') },
  ];
  const toneFilter = soundFilter === 'graha' ? 'all' : soundFilter;
  const secTones = (
    <section data-testid="dhyana-tones" className={`${card} space-y-3`}>
      <Head icon={<Music className="h-5 w-5" aria-hidden="true" />} title={L('ଓଁ ଓ ଧ୍ୟାନ ସ୍ୱର', 'ॐ व ध्यान स्वर', 'Om & meditation tones')} sub={L('ଆପ୍ ନିଜେ ବଜାଉଥିବା ଶାନ୍ତ ସ୍ୱର; କେଉଁଟି ମନକୁ ଭଲ ଲାଗେ ଦେଖନ୍ତୁ।', 'ऐप खुद बजाता है ये शांत स्वर; जो मन को अच्छा लगे, वही चुनें।', 'Soft tones the app plays itself; keep the one that feels calm to you.')} tone="good" />
      {nowPlaying}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" data-testid="dhyana-om-btn" aria-pressed={omOn} onClick={() => setOmOn(audioSynth.toggleOmDrone(Math.max(0.05, volume / 100)))} className={omOn ? btnPrimary : btnSoft}>
          {omOn ? <Square className="h-4 w-4" aria-hidden="true" /> : <Music className="h-4 w-4 text-dj-accent" aria-hidden="true" />}
          <span>{omOn ? L('ଓଁ ବନ୍ଦ', 'ॐ बंद', 'Stop Om') : L('ଓଁ ନାଦ', 'ॐ नाद', 'Om drone')}</span>
        </button>
        <button type="button" data-testid="dhyana-bell-btn" onClick={() => audioSynth.playTempleChime()} className={btnSoft}>
          <Bell className="h-4 w-4 text-dj-accent-2" aria-hidden="true" />
          <span>{L('ମନ୍ଦିର ଘଣ୍ଟି', 'मंदिर घंटी', 'Temple bell')}</span>
        </button>
      </div>
      <label className="flex items-center gap-3 text-[0.8125rem] text-dj-muted">
        <Volume2 className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
        <span className="shrink-0">{t('ms_volume')}</span>
        <input type="range" min={5} max={100} value={volume} onChange={e => changeVolume(Number(e.target.value))} aria-label={t('ms_volume')} className="h-11 min-w-0 flex-1 accent-current text-dj-accent cursor-pointer" />
        <span className="w-10 text-right font-semibold tabular-nums text-dj-text">{formatNumber(volume)}%</span>
      </label>
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {toneFilters.map(f => (
          <button key={f.id} type="button" data-testid={`dhyana-tone-filter-${f.id}`} aria-pressed={toneFilter === f.id} onClick={() => setSoundFilter(f.id)} className={`${chipCls(toneFilter === f.id)} shrink-0`}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {SOUND_PROGRAMS.filter(sp => (toneFilter === 'all' ? true : (sp.category ?? 'chakra') === toneFilter)).map(sp => {
          const active = activeTone === sp.id;
          const locked = !entitlementService.canUseDhyanaSound(sp.id, FREE_SOUND_IDS);
          return (
            <div key={sp.id} data-testid={`dhyana-tone-${sp.id}`} className={`flex flex-col gap-1.5 rounded-2xl border p-3 ${active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'}`}>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white" style={{ background: `radial-gradient(circle at 35% 30%, #ffffff99, ${sp.color ?? '#8a7bff'} 55%)` }} aria-hidden="true">
                  {active ? <Volume2 className="h-4 w-4" /> : null}
                </span>
                <span className="min-w-0 flex-1 text-sm font-bold leading-tight text-dj-text">{sp.name[language]}</span>
                {lockIcon(locked && !active)}
              </div>
              {sp.chakra && <div className="text-[0.75rem] font-semibold text-dj-muted">{sp.chakra[language]}</div>}
              <p className="text-[0.75rem] leading-snug text-dj-text">{sp.desc[language]}</p>
              {sp.benefit && <p className="text-[0.75rem] leading-snug text-dj-muted">{sp.benefit[language]}</p>}
              <p className="text-[0.6875rem] text-dj-muted">{sp.source[language]}</p>
              <button type="button" onClick={() => toggleTone(sp.id)} className={`${active ? btnPrimary : btnSoft} mt-auto w-full`}>
                {active ? <Square className="h-4 w-4" aria-hidden="true" /> : locked ? <Lock className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                {active ? t('ms_stop') : locked ? L('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୨୯', '२४ घंटे मुफ़्त / ₹२९', 'Unlock 24h / ₹29') : t('ms_play')}
              </button>
            </div>
          );
        })}
      </div>

      {!free && (
        <div className="grid gap-2 sm:grid-cols-3">
          <button type="button" data-testid="dhyana-sachet-19" onClick={() => setCertModal({ open: true, mode: 'diploma' })} className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-left cursor-pointer">
            <div className="flex items-center justify-between text-[0.8125rem] font-bold text-dj-text">
              <span>{L('ଧ୍ୟାନ ପ୍ରମାଣପତ୍ର PDF', 'ध्यान प्रमाणपत्र PDF', 'Meditation certificate PDF')}</span>
              <span>₹{formatNumber(19)}</span>
            </div>
            <p className="mt-1 text-[0.75rem] text-dj-muted">{L('୨୧/୪୦ ଦିନର ସଂକଳ୍ପ ପ୍ରମାଣପତ୍ର', '२१/४० दिन के संकल्प का प्रमाणपत्र', '21/40-day sankalpa certificate')}</p>
          </button>
          <button type="button" data-testid="dhyana-sachet-29" onClick={() => void entitlementService.purchasePlan('dhyana_pack_29')} className="rounded-2xl border border-dj-accent/40 bg-dj-accent/10 p-3 text-left cursor-pointer">
            <div className="flex items-center justify-between text-[0.8125rem] font-bold text-dj-text">
              <span>{hasMixerUnlock ? L('ମିକ୍ସର୍ ଅନଲକ୍', 'मिक्सर अनलॉक', 'Mixer unlocked') : L('ନିଦ୍ରା ଓ ପ୍ରକୃତି ମିକ୍ସର୍', 'निद्रा व प्रकृति मिक्सर', 'Sleep & nature mixer')}</span>
              <span>₹{formatNumber(29)}</span>
            </div>
            <p className="mt-1 text-[0.75rem] text-dj-muted">{L('ବର୍ଷା, ନଦୀ, ତାନପୁରା, ତ୍ରାଟକ ଓ ସବୁ ସ୍ୱର', 'वर्षा, नदी, तानपुरा, त्राटक व सभी स्वर', 'Rain, river, tanpura, trataka and every tone')}</p>
          </button>
          <button
            type="button"
            data-testid="dhyana-sachet-49"
            onClick={() => (hasGrahaUnlock ? setCertModal({ open: true, mode: 'graha_rx' }) : void entitlementService.purchasePlan('graha_dhyana_49'))}
            className="rounded-2xl border border-dj-info/40 bg-dj-info/10 p-3 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between text-[0.8125rem] font-bold text-dj-text">
              <span>{hasGrahaUnlock ? L('ଗ୍ରହ ଧ୍ୟାନ PDF', 'ग्रह ध्यान PDF', 'Graha meditation PDF') : L('କୁଣ୍ଡଳୀ ଗ୍ରହ ଧ୍ୟାନ', 'कुण्डली ग्रह ध्यान', 'Kundali graha meditation')}</span>
              <span>₹{formatNumber(49)}</span>
            </div>
            <p className="mt-1 text-[0.75rem] text-dj-muted">{L('୯ ଗ୍ରହର ମନ୍ତ୍ର ଓ ସ୍ୱର, ନିଜ PDF', '९ ग्रहों के मंत्र व स्वर, अपना PDF', 'Mantras and tones of 9 grahas, your own PDF')}</p>
          </button>
        </div>
      )}
      {!isPro && (
        <button type="button" onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })} className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-[0.8125rem] font-semibold text-dj-accent cursor-pointer">
          <Crown className="h-4 w-4" aria-hidden="true" />
          <span>{L('ସବୁ ଧ୍ୟାନ, ଜପ ଓ କୁଣ୍ଡଳୀ ପାଇଁ PRO (₹୪୯୯/ବର୍ଷ)', 'सभी ध्यान, जप व कुण्डली के लिए PRO (₹४९९/वर्ष)', 'All meditation, japa and Kundali with PRO (₹499/yr)')}</span>
        </button>
      )}
    </section>
  );

  // ═══ Sankalpa & streak ═══
  const sankalpaDone = sankalpaDaysDone(stats.days, sankalpaTarget, new Date(nowTick));
  const sankalpaPct = Math.min(100, Math.round((sankalpaDone / sankalpaTarget) * 100));
  const sankalpaWords = L(
    `${formatNumber(sankalpaTarget)} ଦିନରୁ ${formatNumber(sankalpaDone)} ଦିନ ହୋଇଛି`,
    `${formatNumber(sankalpaTarget)} में से ${formatNumber(sankalpaDone)} दिन हो गए`,
    `${sankalpaDone} of ${sankalpaTarget} days done`
  );
  const secJourney = (
    <section data-testid="dhyana-journey" className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Head icon={<Trophy className="h-5 w-5" aria-hidden="true" />} title={L('ସଂକଳ୍ପ ଓ ଧାରା', 'संकल्प व लय', 'Sankalpa & streak')} tone="bad" />
        <div role="radiogroup" aria-label={L('ସଂକଳ୍ପ', 'संकल्प', 'Sankalpa')} className="grid grid-cols-2 gap-1 rounded-2xl bg-dj-surface-2 p-1">
          {([21, 40] as const).map(goalD => (
            <button key={goalD} type="button" role="radio" aria-checked={sankalpaTarget === goalD} data-testid={`dhyana-sankalpa-${goalD}`} onClick={() => setSankalpaGoal(goalD)} className={`min-h-[2.75rem] rounded-xl px-3 text-[0.8125rem] font-semibold cursor-pointer ${sankalpaTarget === goalD ? 'bg-dj-surface text-dj-text shadow' : 'text-dj-muted'}`}>
              {formatNumber(goalD)} {L('ଦିନ', 'दिन', 'days')}
            </button>
          ))}
        </div>
      </div>
      {isPhone && (
        <DhyanJourneyPicture
          look={look}
          days={stats.days}
          target={sankalpaTarget}
          done={sankalpaDone}
          today={new Date(nowTick)}
          language={language}
          formatNumber={formatNumber}
          label={sankalpaWords}
          elongation={elongation}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Stat id="sessions-all" icon={<Sparkles className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />} label={t('ms_sessions')} value={formatNumber(stats.sessions)} />
        <Stat id="total-min" icon={<TrendingUp className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />} label={t('ms_total_min')} value={formatNumber(totalMin)} />
        <Stat id="streak-all" icon={<Flame className="h-3.5 w-3.5 text-dj-accent-2" aria-hidden="true" />} label={t('ms_streak')} value={`${formatNumber(streak)} ${L('ଦିନ', 'दिन', 'days')}`} />
        <Stat id="today-min" icon={<Timer className="h-3.5 w-3.5 text-dj-good" aria-hidden="true" />} label={t('ms_today_min')} value={formatNumber(todayMin)} />
      </div>
      <div className="space-y-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
        <div className="flex items-center justify-between text-[0.8125rem]">
          <span className="font-semibold text-dj-text">{L(`${formatNumber(sankalpaTarget)} ଦିନର ଧ୍ୟାନ ସଂକଳ୍ପ`, `${formatNumber(sankalpaTarget)} दिन का ध्यान संकल्प`, `${sankalpaTarget}-day meditation sankalpa`)}</span>
          <span data-testid="dhyana-sankalpa-pct" className="font-bold tabular-nums text-dj-text">{formatNumber(sankalpaPct)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-dj-surface">
          <div className="h-full rounded-full bg-dj-good transition-all" style={{ width: `${sankalpaPct}%` }} />
        </div>
        <p data-testid="dhyana-sankalpa-words" className="text-[0.875rem] font-semibold text-dj-text">{sankalpaWords}</p>
        <p className="text-[0.75rem] leading-snug text-dj-muted">
          {L(
            'ଗୋଟିଏ ଅଭ୍ୟାସ ବା ଟାଇମର୍ ଶେଷ କଲେ, କିମ୍ବା ଏକ ମିନିଟରୁ ଅଧିକ କଲେ ଦିନ ଗଣାଯାଏ। ଗୋଟିଏ ଦିନ ଛାଡ଼ିଗଲେ ଯାତ୍ରା ଶୂନରୁ ଆରମ୍ଭ ହୁଏ ନାହିଁ।',
            'एक अभ्यास या टाइमर पूरा करने पर, या एक मिनट से ज़्यादा करने पर दिन गिना जाता है। एक दिन छूटने पर यात्रा शून्य से शुरू नहीं होती।',
            'A day counts when a practice or timer is finished, or runs for over a minute. Missing one day does not take you back to zero.'
          )}
        </p>
      </div>
      <div>
        <div className="mb-2 text-[0.75rem] font-semibold text-dj-muted">{L('ଗତ ୭ ଦିନ (ମିନିଟ୍)', 'पिछले ७ दिन (मिनट)', 'Last 7 days (min)')}</div>
        <div className="flex h-24 items-end justify-between gap-2">
          {last7.map((d, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[0.6875rem] tabular-nums text-dj-muted">{formatNumber(d.min)}</span>
              <div className={`w-full rounded-t-md ${d.isToday ? 'bg-dj-accent' : 'bg-dj-info/60'}`} style={{ height: `${d.min > 0 ? Math.max(6, (d.min / barMax) * 100) : 3}%` }} />
              <span className={`text-[0.6875rem] ${d.isToday ? 'font-bold text-dj-text' : 'text-dj-muted'}`}>{formatNumber(d.label)}</span>
            </div>
          ))}
        </div>
        {totalMin === 0 && <p className="mt-2 text-center text-[0.8125rem] text-dj-muted">{L('ଗୋଟିଏ ଅଭ୍ୟାସ ଶେଷ କରି ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ।', 'एक अभ्यास पूरा करके यात्रा शुरू करें।', 'Finish one session to begin.')}</p>}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
        <button type="button" data-testid="dhyana-diploma-open-btn" onClick={() => setCertModal({ open: true, mode: 'diploma' })} className={btnSoft}>
          <Award className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          <span className="line-clamp-2 min-w-0">{L('ପ୍ରମାଣପତ୍ର PDF', 'प्रमाणपत्र PDF', 'Certificate PDF')}</span>
        </button>
        <button type="button" onClick={() => setShowViralCard(true)} className={btnSoft}>
          <Share2 className="h-4 w-4 text-dj-good" aria-hidden="true" />
          <span className="line-clamp-2 min-w-0">{L('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card')}</span>
        </button>
      </div>
    </section>
  );

  // ═══ My meditation (new): 30 days / 12 months from the real minutes ═══
  const secHistory = (
    <section className={`${card} space-y-3`}>
      <Head icon={<HistoryIcon className="h-5 w-5" aria-hidden="true" />} title={L('ମୋ ଧ୍ୟାନ', 'मेरा ध्यान', 'My meditation')} sub={L('ଏହି ଫୋନରେ କରିଥିବା ଅଭ୍ୟାସର ମିନିଟ୍।', 'इस फ़ोन पर किए अभ्यास के मिनट।', 'Minutes practised on this phone.')} tone="bad" />
      <DhyanaHistoryCard language={language} formatNumber={formatNumber} history={stats.days} streakDays={streak} sessions={stats.sessions} />
    </section>
  );

  const toolBody = (id: MeditationToolId): React.ReactNode => {
    switch (id) {
      case 'practice':
        return secPractice;
      case 'own':
        return secOwn;
      case 'guide':
        return secGuide;
      case 'goals':
        return secGoals;
      case 'timer':
        return secTimer;
      case 'visual':
        return secVisual;
      case 'today':
        return secToday;
      case 'graha':
        return secGraha;
      case 'ambient':
        return secAmbient;
      case 'tones':
        return secTones;
      case 'journey':
        return secJourney;
      case 'history':
        return secHistory;
      default:
        return null;
    }
  };

  const playingName =
    activeSoundMeta?.name[language] ||
    (activeAmbient ? AMBIENT_LAYERS.find(a => a.id === activeAmbient)?.name[language] : '') ||
    (omOn ? L('ଓଁ ନାଦ', 'ॐ नाद', 'Om drone') : '');
  // Another page is opened: a timer and its sound go on; a breath practice waits, as when the app is left
  const unseen = usePageUnseen();
  useEffect(() => {
    if (!unseen) return;
    leaveRef.current(false);
    if (live) closeLive();
    setPhoneTool(null);
  }, [unseen]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeepsRunning(
    'meditation',
    tRun
      ? { title: L('ଧ୍ୟାନ ଚାଲିଛି', 'ध्यान चल रहा है', 'Meditation is running'), note: `${formatNumber(String(mm).padStart(2, '0'))}:${formatNumber(String(ss).padStart(2, '0'))}` }
      : playingName
      ? { title: L(`${playingName} ବାଜୁଛି`, `${playingName} बज रहा है`, `${playingName} is playing`), note: '' }
      : null,
    () => {
      if (planRef.current) leavePlan();
      else pauseTimer();
      stopEverything();
    }
  );
  const hubFacts: Partial<Record<MeditationHubId, string>> = {
    shvas: `${shortName(program, language)} · ${minutesOf(program)}`,
    dhyan: tRun
      ? `${L('ଚାଲିଛି', 'चल रहा', 'Running')} ${formatNumber(mm)}:${formatNumber(String(ss).padStart(2, '0'))}`
      : activeGoalScript
      ? activeGoalScript.title[language]
      : `${L('ଟାଇମର୍', 'टाइमर', 'Timer')} ${formatNumber(timerMin)} ${t('ms_min_label')}`,
    drishti: vizTheme === 'look' && isPhone ? pick3(DHYAN_LOOK_LABEL[look]) : (VISUALIZER_THEMES.find(v => v.id === theme3d)?.name[language] ?? ''),
    aaj: `${tTithiFromKey(today.tithi.nameKey)} · ${kundaliMatch.preset.name[language]}`,
    naad: playingName
      ? `${L('ବାଜୁଛି', 'बज रहा', 'Playing')}: ${playingName}`
      : `${formatNumber(AMBIENT_LAYERS.length)} ${L('ପ୍ରକୃତି', 'प्रकृति', 'nature')} · ${formatNumber(SOUND_PROGRAMS.length)} ${L('ସ୍ୱର', 'स्वर', 'tones')}`,
    yatra: `${formatNumber(sankalpaDone)}/${formatNumber(sankalpaTarget)} ${L('ଦିନ', 'दिन', 'days')} · ${formatNumber(totalMin)} ${t('ms_min_label')}`,
  };

  const toolScreen = (() => {
    if (!isPhone || !phoneTool) return null;
    const hub = hubOfMeditationTool(phoneTool);
    const list = MEDITATION_SCREEN_TOOLS;
    const idx = list.findIndex(tl => tl.id === phoneTool);
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    const navBtn =
      'inline-flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2 px-2.5 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]';
    return (
      <DetailScreen
        language={language}
        testId="dhyana-tool-screen"
        skin={`${dhyanLookClass(look)} dj-dhyan-screen`}
        title={hub ? pick3(hub.title) : ''}
        subtitle={`${program.name[language]} · ${formatNumber(todayMin)} ${t('ms_min_label')} ${L('ଆଜି', 'आज', 'today')}`}
        onClose={() => setPhoneTool(null)}
        footer={
          <div className="flex items-center gap-2">
            {prev ? (
              <button type="button" data-testid="dhyana-tool-prev" onClick={() => setPhoneTool(prev.id)} className={navBtn}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 min-w-0 text-left leading-tight">{pick3(prev.label)}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
            {next ? (
              <button type="button" data-testid="dhyana-tool-next" onClick={() => setPhoneTool(next.id)} className={`${navBtn} justify-end`}>
                <span className="line-clamp-2 min-w-0 text-right leading-tight">{pick3(next.label)}</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span className="flex-1" />
            )}
          </div>
        }
      >
        {hub && hub.tools.length > 1 && (
          <div data-testid="dhyana-hub-chips" className={`dj-hub-row dj-tone-${hub.tone} sticky -top-3 z-20 -mx-3 -mt-3 border-b border-dj-line bg-dj-bg px-3 py-2`}>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {hub.tools.map(tl => {
                const Icon = tl.icon;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    data-testid={`dhyana-hub-chip-${tl.id}`}
                    aria-current={tl.id === phoneTool}
                    onClick={() => setPhoneTool(tl.id)}
                    className="dj-hub-chip inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {pick3(tl.label)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div key={phoneTool} className="space-y-3 pt-1">
          {toolBody(phoneTool)}
        </div>
      </DetailScreen>
    );
  })();

  const secOverlays = (
    <>
      <ViralDhyanaCardModal
        open={showViralCard}
        onClose={() => setShowViralCard(false)}
        practiceTitle={activeGoalScript?.title[language] || program.name[language]}
        soundLabel={playingName || L('ମୌନ (କୌଣସି ଧ୍ୱନି ନାହିଁ)', 'मौन (कोई ध्वनि नहीं)', 'Silence (no sound)')}
        sessionMinutes={todayMin}
        totalMinutes={totalMin}
        streakDays={sankalpaDone}
        sankalpaDays={sankalpaTarget}
        cityLabel={activeCityLabel}
        tithiLabel={tTithiFromKey(today.tithi.nameKey)}
        nakshatraLabel={tNakshatra(today.nakshatra.nameKey)}
        dateLabel={dayKey(new Date())}
      />

      <DhyanaCertificateModal
        open={certModal.open}
        onClose={() => setCertModal(prev => ({ ...prev, open: false }))}
        mode={certModal.mode}
        practitionerName={kundaliMatch.nativeName || commerce.account.displayName || ''}
        cityLabel={activeCityLabel}
        dateLabel={dayKey(new Date())}
        tithiLabel={tTithiFromKey(today.tithi.nameKey)}
        nakshatraLabel={tNakshatra(today.nakshatra.nameKey)}
        totalMinutes={totalMin}
        sessionsCount={stats.sessions}
        streakDays={sankalpaDone}
        sankalpaDays={sankalpaTarget}
        programName={program.name[language]}
        grahaTitle={`${kundaliMatch.preset.name[language]} (${kundaliMatch.preset.chakra[language]})`}
        grahaFreqLabel={grahaBreathName}
        grahaMantra={kundaliMatch.preset.mantra[language]}
        grahaAdvice={kundaliMatch.preset.benefit[language]}
      />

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
    </>
  );

  if (isPhone) {
    const over = doneMsg || (plan && tDone);
    const dayNo = Math.floor((nowTick - new Date(new Date(nowTick).getFullYear(), 0, 0).getTime()) / 86400000);
    return (
      <DhyanLookPage look={look}>
        <div data-testid="dhyana-page" className="mx-auto max-w-2xl pb-4">
          <MeditationPhoneHome
            language={language}
            look={look}
            onLook={changeLook}
            stats={heroStats}
            hero={
              <div data-testid="dhyana-phone-hero">
                <DhyanHero
                  language={language}
                  formatNumber={formatNumber}
                  look={look}
                  program={program}
                  programs={PRACTICES_WITH_OWN(ownProgram)}
                  minutes={minutesOf(program)}
                  dayLine={`${tVaara(today.vaara)} · ${tTithiFromKey(today.tithi.nameKey)}`}
                  elongation={elongation}
                  which={dayNo}
                  paused={live || phoneTool !== null || showViralCard || certModal.open}
                  onPick={pickProgram}
                  onPractice={() => setPhoneTool('practice')}
                  onStart={startPractice}
                />
              </div>
            }
            hubFacts={hubFacts}
            onOpenHub={openHub}
            onCard={() => setShowViralCard(true)}
            onCertificate={() => setCertModal({ open: true, mode: 'diploma' })}
          />
          {toolScreen}
          {live && (
            <DhyanLiveScreen
              language={language}
              formatNumber={formatNumber}
              look={look}
              title={plan && activeGoalScript ? activeGoalScript.title[language] : shortName(program, language)}
              program={program}
              run={runSt}
              seq={currentSeq}
              read={readBreath}
              running={running}
              which={dayNo}
              elongation={elongation}
              onToggle={toggleRun}
              onClose={closeLive}
              cues={cues}
              onCues={toggleCues}
              buzz={buzzOn}
              onBuzz={canBuzz() ? toggleBuzz : undefined}
              guide={plan && activeGoalScript ? activeGoalScript.cues[language][activeStepHintIdx] : undefined}
              timeLeft={plan ? `${L('ବାକି', 'बाकी', 'Left')} ${formatNumber(mm)}:${formatNumber(String(ss).padStart(2, '0'))}` : undefined}
              view3d={
                vizTheme === 'look' ? undefined : (
                  <div className="dj-stage h-full overflow-hidden rounded-3xl">
                    <BreathOrb3D phase={curKind} progress={phasePct} read={readBreath} running={running} theme={vizTheme} className="h-full" />
                  </div>
                )
              }
              over={
                over
                  ? {
                      words: L(
                        `ଆଜି ମୋଟ ${formatNumber(todayMin)} ମିନିଟ୍ · ଲଗାତାର ${formatNumber(streak)} ଦିନ`,
                        `आज कुल ${formatNumber(todayMin)} मिनट · लगातार ${formatNumber(streak)} दिन`,
                        `${todayMin} min today · ${streak} ${streak === 1 ? 'day' : 'days'} in a row`
                      ),
                      onAgain: () => (plan && activeGoalScript ? applyQuickGoal(activeGoalScript) : startPractice()),
                      onCard: () => setShowViralCard(true),
                      onCertificate: () => setCertModal({ open: true, mode: 'diploma' }),
                    }
                  : undefined
              }
            />
          )}
          {secOverlays}
        </div>
      </DhyanLookPage>
    );
  }

  return (
    <div data-testid="dhyana-page" className="mx-auto max-w-5xl space-y-5 pb-12">
      {secHeader}
      {secGoals}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {secOrb}
        <div className="space-y-5">
          {secPractice}
          {secOwn}
        </div>
      </div>
      {secGuide}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {secTimer}
        {secJourney}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {secToday}
        {secVisual}
      </div>
      {secGraha}
      {secAmbient}
      {secTones}
      {secHistory}
      {secOverlays}
    </div>
  );
};
