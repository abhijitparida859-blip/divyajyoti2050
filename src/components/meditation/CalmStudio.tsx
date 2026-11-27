import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { audioSynth } from '../../core/audio/meditation_synthesizer';
import { BREATH_PROGRAMS } from '../../core/meditation/sadhanaCatalog';
import type { BreathProgram, BreathPhaseKind } from '../../core/meditation/sadhanaCatalog';
import { MORE_BREATH, SOUND_PROGRAMS, PHASE_LABEL, PHASE_ACTION_HINT, totalProgramSeconds } from '../../core/meditation/sadhanaCatalog2';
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
import { BreathOrb3D } from './BreathOrb3D';
import { ViralDhyanaCardModal } from './ViralDhyanaCardModal';
import { DhyanaCertificateModal } from './DhyanaCertificateModal';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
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
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import {
  Music,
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
  MapPin,
  Lock,
  Crown,
  Share2,
  FileText,
  Award,
  Sliders,
} from 'lucide-react';

const ALL_PROGRAMS: BreathProgram[] = [...BREATH_PROGRAMS, ...MORE_BREATH];
const TIMER_PRESETS = [3, 5, 10, 15, 20, 30, 45, 60];
const STATS_KEY = 'dj_sadhana_v1';

interface RoundStep {
  kind: BreathPhaseKind;
  seconds: number;
  rapidStroke?: boolean;
  strokeIndex?: number;
}

function getRoundSequence(program: BreathProgram, includeRest: boolean): RoundStep[] {
  const cycles = program.cyclesPerRound ?? 1;
  const out: RoundStep[] = [];
  for (let c = 0; c < cycles; c++) {
    for (const ph of program.phases) {
      out.push({
        kind: ph.kind,
        seconds: ph.seconds,
        rapidStroke: cycles > 1,
        strokeIndex: cycles > 1 ? c + 1 : undefined,
      });
    }
  }
  if (program.holdAfterCyclesSec && program.holdAfterCyclesSec > 0) {
    out.push({ kind: 'hold', seconds: program.holdAfterCyclesSec });
  }
  if (includeRest && program.restSec > 0) {
    out.push({ kind: 'rest', seconds: program.restSec });
  }
  return out;
}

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

const SectionHead: React.FC<{ icon: React.ReactNode; title: string; sub?: string }> = ({ icon, title, sub }) => (
  <div className="flex items-start gap-3 mb-5">
    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cosmic-gold to-cosmic-saffron text-cosmic-950 grid place-items-center shadow-lg shadow-cosmic-gold/20 shrink-0">{icon}</div>
    <div className="min-w-0">
      <h3 className="text-lg sm:text-xl font-bold font-serif bg-gradient-to-r from-cosmic-gold via-yellow-200 to-cosmic-saffron bg-clip-text text-transparent">{title}</h3>
      {sub && <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{sub}</p>}
    </div>
  </div>
);

const Tile: React.FC<{ icon: React.ReactNode; label: string; value: string; sub?: string }> = ({ icon, label, value, sub }) => (
  <div className="rounded-2xl border border-white/10 p-3 sm:p-3.5 bg-cosmic-950/50 hover:border-cosmic-gold/40 transition-colors">
    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400">{icon}{label}</div>
    <div className="mt-1 text-sm sm:text-base font-bold text-slate-100 leading-tight">{value}</div>
    {sub && <div className="text-[10px] text-slate-500 mt-0.5 truncate">{sub}</div>}
  </div>
);

export const CalmStudio: React.FC = () => {
  const { t, language, formatNumber, formatTime, tTithiFromKey, tNakshatra, tGraha, tVaara, tYoga } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  // ── 100% real data: today's Panchanga synced to live minute tick & All-India Location Events ──
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [locVersion, setLocVersion] = useState(0);
  const [locPickerOpen, setLocPickerOpen] = useState(false);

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
    return computeKundaliDhyanaMatch(commerce.vault[0], activeLocation, today.nakshatra.ruler);
  }, [commerce.vault, activeLocation, today.nakshatra.ruler]);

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
  const setSankalpaGoal = (daysTarget: 21 | 40) => {
    setStats(prev => {
      const next: SadhanaStats = { ...prev, sankalpaDays: daysTarget };
      saveStats(next);
      return next;
    });
  };

  const logSession = (sec: number) => {
    setStats(prev => {
      const next: SadhanaStats = {
        sessions: prev.sessions + 1,
        days: { ...prev.days },
        sankalpaDays: prev.sankalpaDays || 21,
      };
      const k = dayKey(new Date());
      next.days[k] = (next.days[k] || 0) + sec;
      saveStats(next);
      return next;
    });
  };

  const streak = useMemo(() => {
    let count = 0;
    const d = new Date();
    if (!((stats.days[dayKey(d)] || 0) > 0)) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 3660; i++) {
      if ((stats.days[dayKey(d)] || 0) > 0) { count++; d.setDate(d.getDate() - 1); } else break;
    }
    return count;
  }, [stats]);

  const todayMin = Math.round((stats.days[dayKey(new Date())] || 0) / 60);
  const totalMin = Math.round(Object.values(stats.days).reduce((a, b) => a + b, 0) / 60);
  const needsStreakRescue = useMemo(() => {
    if (stats.sessions === 0 || todayMin > 0) return false;
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    return (stats.days[dayKey(yest)] || 0) === 0;
  }, [stats, todayMin]);

  const last7 = useMemo(() => {
    const out: { label: string; min: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({ label: String(d.getDate()), min: Math.round((stats.days[dayKey(d)] || 0) / 60), isToday: i === 0 });
    }
    return out;
  }, [stats]);
  const barMax = Math.max(1, ...last7.map(x => x.min));

  // ── Guided Quick-Launch Goal & Modals State ──
  const [activeGoalId, setActiveGoalId] = useState<QuickGoalId | null>(null);
  const [vizTheme, setVizTheme] = useState<VisualizerThemeId>('orb');
  const [showViralCard, setShowViralCard] = useState(false);
  const [certModal, setCertModal] = useState<{ open: boolean; mode: 'diploma' | 'graha_rx' }>({
    open: false,
    mode: 'diploma',
  });

  // ── Pranayama engine: rounds -> phases -> rest at 100ms precision ──
  const [selId, setSelId] = useState('p478');
  const program = ALL_PROGRAMS.find(p => p.id === selId) || ALL_PROGRAMS[0];
  const [running, setRunning] = useState(false);
  const [cues, setCues] = useState(true);
  const [doneMsg, setDoneMsg] = useState(false);
  const [runSt, setRunSt] = useState({ round: 1, idx: 0, elapsed: 0, completed: 0 });
  const [activeGuideTab, setActiveGuideTab] = useState<'steps' | 'benefits' | 'posture' | 'orbGuide'>('steps');

  const chimeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (chimeTimerRef.current !== null) window.clearTimeout(chimeTimerRef.current);
      audioSynth.stopAll();
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const iv = window.setInterval(() => {
      setRunSt(prev => {
        const seq = getRoundSequence(program, prev.round < program.rounds);
        if (seq.length === 0) return prev;
        let round = prev.round;
        let idx = Math.min(prev.idx, seq.length - 1);
        let elapsed = Math.round((prev.elapsed + 0.1) * 100) / 100;
        const curSecStep = seq[idx].seconds;
        if (elapsed >= curSecStep) {
          elapsed = 0;
          idx += 1;
          if (idx >= seq.length) {
            if (round >= program.rounds) return { round: 1, idx: 0, elapsed: 0, completed: prev.completed + 1 };
            round += 1;
            idx = 0;
          }
        }
        return { round, idx, elapsed, completed: prev.completed };
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [running, program]);

  const lastCompleted = useRef(0);
  useEffect(() => {
    if (runSt.completed === lastCompleted.current) return;
    lastCompleted.current = runSt.completed;
    if (runSt.completed === 0) return;
    setRunning(false);
    setDoneMsg(true);
    if (cues) audioSynth.playPhaseCue('done');
    logSession(Math.round(totalProgramSeconds(program)));
  }, [runSt.completed, program, cues]);

  const currentSeq = useMemo(() => getRoundSequence(program, runSt.round < program.rounds), [program, runSt.round]);
  const activeStep = currentSeq[Math.min(runSt.idx, Math.max(0, currentSeq.length - 1))] ?? { kind: 'inhale' as BreathPhaseKind, seconds: 4 };
  const curKind: BreathPhaseKind = activeStep.kind;
  const curSec = Math.max(1, activeStep.seconds);
  const phasePct = Math.max(0, Math.min(1, runSt.elapsed / curSec));

  const lastCue = useRef('');
  useEffect(() => {
    if (!running) return;
    const sig = `${program.id}:${runSt.round}:${runSt.idx}`;
    if (sig === lastCue.current) return;
    lastCue.current = sig;
    if (!cues) return;
    if (activeStep.rapidStroke && runSt.idx > 0) return;
    const cue = curKind === 'inhale' ? 'inhale' : curKind === 'exhale' ? 'exhale' : 'hold';
    audioSynth.playPhaseCue(cue);
  }, [running, runSt.round, runSt.idx, program.id, cues, curKind, activeStep.rapidStroke]);

  const applyProgram = (id: string) => {
    setSelId(id);
    setRunning(false);
    setDoneMsg(false);
    setRunSt(prev => ({ round: 1, idx: 0, elapsed: 0, completed: prev.completed }));
  };

  const pickProgram = (id: string) => {
    if (!entitlementService.canUseDhyanaBreath(id, FREE_BREATH_IDS)) {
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
    setRunning(false);
    setDoneMsg(false);
    setRunSt(prev => ({ round: 1, idx: 0, elapsed: 0, completed: prev.completed }));
  };

  const pickVisualizerTheme = (themeId: VisualizerThemeId, isFree: boolean) => {
    if (!isFree && !hasSleepUnlock) {
      const vName = VISUALIZER_THEMES.find(v => v.id === themeId)?.name[language] || themeId;
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L(`${vName} ୩ଡି ମଣ୍ଡଳ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ`, `${vName} ३डी मंडल २४ घंटे अनलॉक करें`, `Unlock ${vName} 3D Mode Free (24h)`),
        () => setVizTheme(themeId)
      );
      return;
    }
    setVizTheme(themeId);
  };

  // ── Dhyana & Sleep Yoga Nidra Timer ──
  const [timerMin, setTimerMin] = useState(10);
  const [tLeft, setTLeft] = useState(10 * 60);
  const [tRun, setTRun] = useState(false);
  const [tDone, setTDone] = useState(false);
  const [timerBell, setTimerBell] = useState(true);
  const [sleepFadeMode, setSleepFadeMode] = useState(false);
  const [intervalBellOn, setIntervalBellOn] = useState(false);

  useEffect(() => {
    if (!tRun) return;
    const iv = window.setInterval(() => setTLeft(l => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(iv);
  }, [tRun]);

  useEffect(() => {
    if (!tRun || !intervalBellOn || tLeft <= 0) return;
    const elapsedSec = timerMin * 60 - tLeft;
    if (elapsedSec > 0 && elapsedSec % 300 === 0 && timerBell) {
      audioSynth.playTempleChime(432);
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
        if (sleepFadeMode) {
          audioSynth.fadeAllAndStop(8);
        } else if (timerBell) {
          audioSynth.playTempleChime(528);
          chimeTimerRef.current = window.setTimeout(() => audioSynth.playTempleChime(396), 950);
        }
        logSession(total);
      }
    }
  }, [tLeft, tRun, timerMin, timerBell, sleepFadeMode]);

  const pickTimer = (m: number) => {
    if (m >= 45 && !hasSleepUnlock) {
      promptRewardUnlock(
        'dhyana_sleep_24h',
        L(`${formatNumber(m)} ମିନିଟ୍ ଯୋଗନିଦ୍ରା ଟାଇମର୍ ଅନଲକ୍ କରନ୍ତୁ`, `${formatNumber(m)} मिनट योगनिद्रा टाइमर अनलॉक करें`, `Unlock ${m}-Min Yoga Nidra Timer (24h)`),
        () => {
          setTimerMin(m);
          setTLeft(m * 60);
          setTRun(false);
          setTDone(false);
          setSleepFadeMode(true);
          loggedTimer.current = 0;
        }
      );
      return;
    }
    setTimerMin(m);
    setTLeft(m * 60);
    setTRun(false);
    setTDone(false);
    loggedTimer.current = 0;
  };
  const resetTimer = () => {
    setTLeft(timerMin * 60);
    setTRun(false);
    setTDone(false);
    loggedTimer.current = 0;
  };

  // ── Sacred Sound Laboratory + Layer-2 Ambient Mixer + Graha Octave ──
  const [activeTone, setActiveTone] = useState<string | null>(null);
  const [activeAmbient, setActiveAmbient] = useState<AmbientSoundId | null>(null);
  const [volume, setVolume] = useState(30);
  const [ambientVol, setAmbientVol] = useState(25);
  const [omOn, setOmOn] = useState(false);
  const [soundFilter, setSoundFilter] = useState<'all' | 'cosmic' | 'chakra' | 'healing' | 'graha'>('all');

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
    setOmOn(false);
    setActiveTone(null);
    setActiveAmbient(null);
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

  const applyQuickGoal = (script: (typeof GUIDED_DHYANA_SCRIPTS)[number]) => {
    setActiveGoalId(script.id);
    if (script.id === 'graha_shanti') {
      const gp = kundaliMatch.preset;
      applyProgram(gp.breathId);
      setTimerMin(script.defaultMinutes);
      setTLeft(script.defaultMinutes * 60);
      setTDone(false);
      setSleepFadeMode(false);
      setSoundFilter('graha');
      setVizTheme(hasSleepUnlock ? script.visualizer : 'orb');
      playSoundItem(gp.id, gp.carrierHz, gp.beatHz);
      if (hasMixerUnlock) {
        audioSynth.playAmbient(gp.ambientId, Math.max(0.02, ambientVol / 100));
        setActiveAmbient(gp.ambientId);
      }
      return;
    }
    applyProgram(script.breathId);
    setTimerMin(script.defaultMinutes);
    setTLeft(script.defaultMinutes * 60);
    setTDone(false);
    setSleepFadeMode(script.id === 'deep_sleep');
    setVizTheme(hasSleepUnlock || script.visualizer === 'orb' ? script.visualizer : 'orb');
    const sp = SOUND_PROGRAMS.find(s => s.id === script.soundId);
    if (sp && entitlementService.canUseDhyanaSound(sp.id, FREE_SOUND_IDS)) {
      playSoundItem(sp.id, sp.carrierHz, sp.beatHz);
    }
    if (script.ambientId && hasMixerUnlock) {
      audioSynth.playAmbient(script.ambientId, Math.max(0.02, ambientVol / 100));
      setActiveAmbient(script.ambientId);
    }
  };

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
    ? Math.min(2, Math.floor((1 - tPct) * activeGoalScript.cues[language].length))
    : 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* ═══ COMPACT GOAL-LAUNCH HERO & ALL-INDIA ACCESS BAR ═══ */}
      <div className="relative overflow-hidden bg-gradient-to-r from-cosmic-900/95 via-cosmic-800/85 to-cosmic-900/95 border border-cosmic-gold/30 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-md animate-cosmic-rise space-y-4">
        <div className="absolute -top-20 -right-16 w-64 h-64 bg-cosmic-gold/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-cosmic-gold text-xs font-semibold uppercase tracking-[0.22em] mb-1">
              <Music className="w-4 h-4 text-cosmic-saffron shrink-0" />
              <span>{t('meditation_studio')}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider ${
                isPro
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : hasMixerUnlock || hasSleepUnlock
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  : 'bg-white/10 text-slate-300 border border-white/15'
              }`}>
                {isPro
                  ? 'PRO'
                  : hasMixerUnlock || hasSleepUnlock
                  ? L('ମିକ୍ସର୍ ଅନଲକ୍', 'मिक्सर अनलॉक', 'PASS ACTIVE')
                  : L('₹୨୯ ନିଦ୍ରା/ମିକ୍ସର୍', '₹२९ निद्रा/मिक्सर', '₹29 Sleep & Mix')}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-serif bg-gradient-to-r from-white via-cosmic-gold to-cosmic-saffron bg-clip-text text-transparent">
              {t('meditation_hero_title')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t('meditation_hero_sub')}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLocPickerOpen(true)}
              data-testid="dhyana-city-picker-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 text-xs font-bold transition-all cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-300" />
              <span>{activeCityLabel}</span>
            </button>

            <div className="hidden sm:grid w-14 h-14 rounded-2xl place-items-center bg-gradient-to-br from-cosmic-gold/20 to-cosmic-saffron/20 border border-cosmic-gold/40 shadow-lg shadow-cosmic-gold/10 shrink-0">
              <span className="text-2xl font-bold text-cosmic-gold">{language === 'or' ? 'ଓଁ' : 'ॐ'}</span>
            </div>
          </div>
        </div>

        {/* Goal Quick-Launch Pills */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {GUIDED_DHYANA_SCRIPTS.map(goal => {
            const locked =
              (goal.id === 'deep_sleep' && !hasSleepUnlock) ||
              (goal.id === 'graha_shanti' && !hasGrahaUnlock);
            const active = activeGoalId === goal.id;
            return (
              <button
                key={goal.id}
                type="button"
                data-testid={`dhyana-goal-${goal.id}`}
                onClick={() => launchQuickGoal(goal.id)}
                className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cosmic-gold/20 to-cosmic-saffron/15 border-cosmic-gold text-amber-100 shadow-lg'
                    : 'bg-cosmic-950/60 border-white/10 hover:border-cosmic-gold/40 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span className="truncate">{goal.title[language]}</span>
                  {locked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">{goal.subtitle[language]}</div>
              </button>
            );
          })}
        </div>

        {/* Active Guided Visual Prompt Banner */}
        {activeGoalScript && (
          <div className="rounded-2xl bg-black/40 border border-amber-400/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                {activeGoalScript.title[language]} • {formatNumber(activeStepHintIdx + 1)}/{formatNumber(activeGoalScript.cues[language].length)}
              </span>
              <p className="text-slate-100 font-medium mt-0.5">{activeGoalScript.cues[language][activeStepHintIdx]}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveGoalId(null)}
              className="text-[11px] font-bold text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 cursor-pointer"
            >
              {L('ବନ୍ଦ', 'बंद', 'Dismiss')}
            </button>
          </div>
        )}
      </div>

      {/* ═══ TODAY: 100% REAL PANCHANGA + KUNDALI GRAHA-SHANTI PRESCRIPTION ═══ */}
      <section className="bg-cosmic-900/60 border border-cosmic-gold/20 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl animate-cosmic-rise" style={{ animationDelay: '60ms' }}>
        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
          <SectionHead icon={<Sparkles className="w-5 h-5" />} title={t('ms_today_title')} sub={`${t('tithi')} • ${t('nakshatra')} • ${t('vaara')}`} />
          <button
            type="button"
            onClick={() => setLocPickerOpen(true)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 transition-all shrink-0 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{activeCityLabel}</span>
            <span className="text-emerald-200/70 font-mono text-[10px]">({formatNumber(activeLocation.lat.toFixed(2))}°N, {formatNumber(activeLocation.lon.toFixed(2))}°E)</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Tile icon={<MoonStar className="w-3.5 h-3.5" />} label={t('tithi')} value={tTithiFromKey(today.tithi.nameKey)} sub={`${formatNumber(today.tithi.percentage)}%`} />
          <Tile icon={<Sparkles className="w-3.5 h-3.5" />} label={t('nakshatra')} value={tNakshatra(today.nakshatra.nameKey)} sub={`${t('pada_label')} ${formatNumber(today.nakshatra.pada)} • ${t('ruler_label')} ${tGraha(today.nakshatra.ruler)}`} />
          <Tile icon={<Sun className="w-3.5 h-3.5" />} label={t('vaara')} value={tVaara(today.vaara)} sub={tYoga(today.yoga.nameKey)} />
          <Tile icon={<Sunrise className="w-3.5 h-3.5" />} label={t('sunrise')} value={formatTime(today.sunrise)} />
          <Tile icon={<Sunset className="w-3.5 h-3.5" />} label={t('sunset')} value={formatTime(today.sunset)} />
          <Tile
            icon={<Moon className="w-3.5 h-3.5" />}
            label={t('moon_phase')}
            value={`${formatNumber(Math.round(today.moonPhase * 100))}%`}
            sub={`${t('paksha_label')}: ${language === 'or' ? (today.tithi.paksha === 'Shukla' ? 'ଶୁକ୍ଳ' : 'କୃଷ୍ଣ') : language === 'hi' ? (today.tithi.paksha === 'Shukla' ? 'शुक्ल' : 'कृष्ण') : today.tithi.paksha}`}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full bg-cosmic-celestial/10 border border-cosmic-celestial/30 text-sky-200">
            <Clock className="w-3.5 h-3.5" /> {t('brahma_muhurta')}: {formatTime(today.muhurtas.brahmaMuhurta.start)} – {formatTime(today.muhurtas.brahmaMuhurta.end)}
          </span>
          {localizedFestivals.map(f => (
            <span key={f} className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full bg-cosmic-gold/10 border border-cosmic-gold/30 text-cosmic-gold">
              <Flame className="w-3.5 h-3.5" /> {f}
            </span>
          ))}
        </div>
        <div className="mt-4 grid md:grid-cols-2 gap-3">
          <div className="flex gap-3 items-start bg-gradient-to-r from-cosmic-gold/10 via-cosmic-gold/5 to-transparent border border-cosmic-gold/25 rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-cosmic-gold/15 border border-cosmic-gold/40 grid place-items-center text-cosmic-gold shrink-0 mt-0.5">🪔</div>
            <div className="min-w-0">
              <b className="text-[11px] uppercase tracking-[0.2em] text-cosmic-gold">{t('ms_rec_label')}</b>
              <p className="text-sm text-slate-200 mt-1 leading-relaxed">{t(recKey)}</p>
            </div>
          </div>

          {/* Kundali Graha-Shanti Recommendation Bridge (#jataka <-> #meditation) */}
          <div className="flex flex-col justify-between gap-2 bg-gradient-to-r from-indigo-500/15 via-purple-500/10 to-transparent border border-indigo-400/35 rounded-2xl p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <b className="text-[11px] uppercase tracking-[0.16em] text-indigo-300">
                  {kundaliMatch.source === 'vault_chart'
                    ? L(`କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି (${kundaliMatch.nativeName})`, `कुण्डली ग्रह-शांति (${kundaliMatch.nativeName})`, `Kundali Rx (${kundaliMatch.nativeName})`)
                    : L('ଆଜିର ନକ୍ଷତ୍ର ଗ୍ରହ-ଶାନ୍ତି ନାଦ', 'आज का नक्षत्र ग्रह-शांति नाद', "Today's Nakshatra Graha Rx")}
                </b>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                  {tGraha(kundaliMatch.primaryGraha)} • {formatNumber(kundaliMatch.preset.carrierHz)}Hz
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {kundaliMatch.preset.mantra[language]} — {kundaliMatch.preset.benefit[language]}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleGrahaTone(kundaliMatch.preset.id)}
                className="px-3 py-1.5 rounded-xl bg-indigo-500/25 border border-indigo-400/45 text-indigo-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-indigo-500/35"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{L('ଗ୍ରହ ସ୍ୱର ଶୁଣନ୍ତୁ', 'ग्रह स्वर सुनें', 'Play Graha Frequency')}</span>
              </button>
              <button
                type="button"
                data-testid="dhyana-graha-pdf-btn"
                onClick={() => setCertModal({ open: true, mode: 'graha_rx' })}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-amber-500/30"
              >
                <FileText className="w-3 h-3" />
                <span>{hasGrahaUnlock ? L('ଗ୍ରହ PDF', 'ग्रह PDF', 'Graha Rx PDF') : L('₹୪୯ ଗ୍ରହ PDF', '₹४९ ग्रह PDF', '₹49 Graha Rx PDF')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ PRANAYAMA 3D + SACRED VISUALIZER MODES ═══ */}
      <section className="bg-cosmic-900/60 border border-cosmic-gold/20 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl animate-cosmic-rise" style={{ animationDelay: '120ms' }}>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
          <SectionHead icon={<Wind className="w-5 h-5" />} title={t('ms_pranayama_title')} sub={t('ms_pranayama_sub')} />
          <div className="flex flex-wrap gap-1.5">
            {VISUALIZER_THEMES.map(vt => {
              const locked = !vt.isFree && !hasSleepUnlock;
              const active = vizTheme === vt.id;
              return (
                <button
                  key={vt.id}
                  type="button"
                  data-testid={`dhyana-viz-${vt.id}`}
                  onClick={() => pickVisualizerTheme(vt.id, vt.isFree)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    active
                      ? 'bg-cosmic-gold text-cosmic-950 border-cosmic-gold'
                      : 'bg-cosmic-950/60 text-slate-300 border-white/15 hover:border-cosmic-gold/40'
                  }`}
                >
                  <span>{vt.icon}</span>
                  <span>{vt.name[language]}</span>
                  {locked && <Lock className="w-3 h-3 text-amber-300" />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* programs + controls */}
          <div className="space-y-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-2">{t('ms_programs_label')} ({formatNumber(ALL_PROGRAMS.length)})</div>
              <div className="flex flex-wrap gap-2">
                {ALL_PROGRAMS.map(p => {
                  const locked = !entitlementService.canUseDhyanaBreath(p.id, FREE_BREATH_IDS);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => pickProgram(p.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${selId === p.id ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-lg shadow-cosmic-gold/20' : 'bg-white/5 border border-white/10 text-slate-300 hover:border-cosmic-gold/40 hover:text-cosmic-gold'}`}
                    >
                      <span>{p.name[language]}</span>
                      {locked && <Lock className="w-3 h-3 text-amber-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="bg-cosmic-950/60 border border-cosmic-gold/15 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <b className="text-cosmic-gold font-serif text-base">{program.name[language]}</b>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cosmic-amethyst/20 text-purple-200 border border-cosmic-amethyst/40 whitespace-nowrap">
                  {t('ms_round_label')} {formatNumber(runSt.round)}/{formatNumber(program.rounds)}
                </span>
              </div>
              <p className="text-xs text-slate-300">{program.goal[language]}</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                <span className="text-slate-500">{t('ms_phases_label')}: </span>
                {program.phases.map(ph => `${PHASE_LABEL[ph.kind][language]} ${formatNumber(ph.seconds)} ${t('ms_sec')}`).join(' • ')}
                {program.cyclesPerRound && program.cyclesPerRound > 1 && ` (×${formatNumber(program.cyclesPerRound)})`}
                {program.holdAfterCyclesSec ? ` • ${PHASE_LABEL.hold[language]} ${formatNumber(program.holdAfterCyclesSec)} ${t('ms_sec')}` : ''}
                {' — '}{PHASE_LABEL.rest[language]} {formatNumber(program.restSec)} {t('ms_sec')}
              </p>
              <p className="text-[10px] italic text-slate-500">{t('ms_source_label')}: {program.source[language]}</p>
              {program.caution && (
                <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                  ⚠️ {t('ms_caution_label')}: {program.caution[language]}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (doneMsg) setDoneMsg(false);
                  setRunning(r => !r);
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-lg shadow-cosmic-gold/20 cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {running ? t('ms_pause') : t('ms_start')}
              </button>
              <button
                type="button"
                onClick={resetRun}
                className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-white/5 border border-white/15 text-slate-300 hover:border-cosmic-gold/40 transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> {t('ms_reset')}
              </button>
              <button
                type="button"
                onClick={() => setCues(c => !c)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all active:scale-95 cursor-pointer ${cues ? 'bg-cosmic-celestial/10 border-cosmic-celestial/40 text-sky-300' : 'bg-white/5 border-white/15 text-slate-500'}`}
              >
                {cues ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} {t('ms_cues_label')}
              </button>
            </div>
            {doneMsg && (
              <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 animate-cosmic-rise space-y-2.5">
                <div>✅ {t('ms_done')}</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowViralCard(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{L('WhatsApp କାର୍ଡ ସେୟାର୍', 'WhatsApp कार्ड शेयर', 'Share Peace Card')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCertModal({ open: true, mode: 'diploma' })}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{L('ସାଧନା ଡିପ୍ଲୋମା PDF', 'साधना डिप्लोमा PDF', 'Sadhana Diploma PDF')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          {/* 3D breath orb */}
          <div className="relative">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-cosmic-gold/10 blur-3xl pointer-events-none" />
            <div className="relative">
              <BreathOrb3D phase={curKind} progress={phasePct} running={running} theme={vizTheme} />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="flex flex-col items-center justify-center w-40 h-40 rounded-full bg-cosmic-950/70 backdrop-blur-[3px] border border-cosmic-gold/30 shadow-2xl px-3 py-2 text-center">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cosmic-gold leading-tight">
                    {PHASE_LABEL[curKind][language]}
                  </span>
                  <span className="text-3xl sm:text-4xl font-black font-serif leading-none my-1 bg-gradient-to-b from-white via-amber-100 to-cosmic-gold bg-clip-text text-transparent drop-shadow-md">
                    {formatNumber(Math.max(1, Math.ceil(curSec - runSt.elapsed)))}
                  </span>
                  <span className="text-[10px] text-amber-200 font-semibold leading-snug line-clamp-2">
                    {PHASE_ACTION_HINT[curKind][language]}
                  </span>
                  <span className="text-[9px] text-slate-400 mt-0.5 whitespace-nowrap">
                    {activeStep.strokeIndex && program.cyclesPerRound
                      ? `${formatNumber(activeStep.strokeIndex)}/${formatNumber(program.cyclesPerRound)} • `
                      : ''}
                    {t('ms_round_label')} {formatNumber(runSt.round)}/{formatNumber(program.rounds)}
                  </span>
                </div>
              </div>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mx-4 mt-2">
              <div className="h-full bg-gradient-to-r from-cosmic-gold to-cosmic-saffron transition-[width] duration-100 ease-linear rounded-full" style={{ width: `${phasePct * 100}%` }} />
            </div>

            <div className="mt-3.5 mx-auto max-w-xs text-center">
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all shadow-md flex items-center justify-center gap-1.5 ${
                curKind === 'inhale' ? 'bg-amber-500/20 border-amber-400/50 text-amber-200 shadow-amber-500/10' :
                curKind === 'hold' || curKind === 'holdEmpty' ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200 shadow-indigo-500/10' :
                curKind === 'exhale' ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 shadow-cyan-500/10' :
                'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 shadow-emerald-500/10'
              }`}>
                <span>{running ? '🌀' : '🧘'}</span>
                <span>{PHASE_ACTION_HINT[curKind][language]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ INTERACTIVE DETAILED PRANAYAMA MASTER GUIDE ═══ */}
        <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cosmic-gold" />
              <h4 className="text-sm sm:text-base font-bold text-slate-100 font-serif">
                {language === 'or' ? `"${program.name.or}" — ଅଭ୍ୟାସ ବିଧି ଓ ଶାସ୍ତ୍ରୋକ୍ତ ଲାଭ` :
                 language === 'hi' ? `"${program.name.hi}" — अभ्यास विधि एवं स्वास्थ्य लाभ` :
                 `How to Practice "${program.name.en}" & Proven Benefits`}
              </h4>
            </div>
            <div className="flex flex-wrap gap-1 bg-cosmic-950/80 p-1 rounded-xl border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setActiveGuideTab('steps')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  activeGuideTab === 'steps' ? 'bg-cosmic-gold text-cosmic-950 shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'or' ? '📋 ପ୍ରଣାଳୀ ଓ ବିଧି' : language === 'hi' ? '📋 अभ्यास विधि' : '📋 How-To Steps'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGuideTab('benefits')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  activeGuideTab === 'benefits' ? 'bg-cosmic-gold text-cosmic-950 shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'or' ? '✨ ଶାସ୍ତ୍ରୋକ୍ତ ଲାଭ' : language === 'hi' ? '✨ स्वास्थ्य लाभ' : '✨ Benefits'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGuideTab('posture')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  activeGuideTab === 'posture' ? 'bg-cosmic-gold text-cosmic-950 shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'or' ? '🧘 ଆସନ ଓ ସମୟ' : language === 'hi' ? '🧘 आसन व समय' : '🧘 Posture & Time'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGuideTab('orbGuide')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  activeGuideTab === 'orbGuide' ? 'bg-cosmic-gold text-cosmic-950 shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'or' ? '🔮 ୩ଡି ମଣ୍ଡଳ ଗାଇଡ୍' : language === 'hi' ? '🔮 ३डी मंडल गाइड' : '🔮 3D Orb Guide'}
              </button>
            </div>
          </div>

          <div className="bg-cosmic-950/70 border border-cosmic-gold/15 rounded-2xl p-4 sm:p-5">
            {activeGuideTab === 'steps' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-cosmic-gold uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {language === 'or' ? 'ପର୍ଯ୍ୟାୟକ୍ରମେ ଅଭ୍ୟାସ ବିଧି:' : language === 'hi' ? 'क्रमबद्ध अभ्यास विधि:' : 'Step-by-Step Instructions:'}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {program.steps ? (
                    program.steps[language].map((st, i) => (
                      <div key={i} className="flex gap-2.5 items-start p-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-slate-200 leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-cosmic-gold/20 text-cosmic-gold font-bold grid place-items-center shrink-0 text-[11px]">
                          {formatNumber(i + 1)}
                        </span>
                        <span>{st}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400 col-span-2">{program.goal[language]}</div>
                  )}
                </div>
              </div>
            )}

            {activeGuideTab === 'benefits' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {language === 'or' ? 'ଶାସ୍ତ୍ରୀୟ ଓ ଶ୍ୱାସ ପ୍ରକ୍ରିୟା ଲାଭ:' : language === 'hi' ? 'शास्त्रीय एवं स्वास्थ्य लाभ:' : 'Practice & Mindfulness Benefits:'}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {program.benefits ? (
                    program.benefits[language].map((bf, i) => (
                      <div key={i} className="flex gap-2.5 items-start p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-emerald-100 leading-relaxed">
                        <span className="text-emerald-400 font-bold shrink-0">✦</span>
                        <span>{bf}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400 col-span-3">{program.goal[language]}</div>
                  )}
                </div>
              </div>
            )}

            {activeGuideTab === 'posture' && (
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-cosmic-gold" />
                    {language === 'or' ? 'ଉପଯୁକ୍ତ ଆସନ ଓ ମୁଦ୍ରା' : language === 'hi' ? 'उपयुक्त आसन व मुद्रा' : 'Recommended Posture'}
                  </span>
                  <p className="text-slate-200 mt-1 leading-relaxed">
                    {program.posture
                      ? program.posture[language]
                      : language === 'or'
                      ? 'ସୁଖାସନରେ ସଳଖ ବସନ୍ତୁ।'
                      : language === 'hi'
                      ? 'सुखासन में रीढ़ सीधी रखकर बैठें।'
                      : 'Sit tall in Sukhasana.'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-cosmic-celestial" />
                    {language === 'or' ? 'ସର୍ବୋତ୍ତମ ସମୟ' : language === 'hi' ? 'सर्वोत्तम समय' : 'Best Time to Practice'}
                  </span>
                  <p className="text-slate-200 mt-1 leading-relaxed">
                    {program.bestTime
                      ? program.bestTime[language]
                      : language === 'or'
                      ? 'ପ୍ରାତଃକାଳ ଖାଲି ପେଟରେ।'
                      : language === 'hi'
                      ? 'प्रातःकाल खाली पेट।'
                      : 'Morning on an empty stomach.'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    {language === 'or' ? 'ମୂଳ ଶାସ୍ତ୍ରୀୟ ଉତ୍ସ' : language === 'hi' ? 'मूल शास्त्रीय स्रोत' : 'Classical Reference'}
                  </span>
                  <p className="text-cosmic-gold font-medium mt-1 leading-relaxed">
                    📜 {program.source[language]}
                  </p>
                  {program.caution && (
                    <div className="mt-2 pt-2 border-t border-amber-500/20 text-amber-300 text-[11px]">
                      ⚠️ {program.caution[language]}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeGuideTab === 'orbGuide' && (
              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-amber-300">
                    <span>🟡</span> {language === 'or' ? 'ମଣ୍ଡଳ ବୃଦ୍ଧି (ପୂରକ)' : language === 'hi' ? 'मंडल फैलाव (पूरक)' : 'Orb Expands (Inhale)'}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-200 leading-relaxed">
                    {language === 'or' ? 'ମଣ୍ଡଳ ବଡ଼ ହେବା ସହ ଫୁସଫୁସ ପ୍ରସାରିତ କରି ଶ୍ୱାସ ଧୀରେ ଭିତରକୁ ନିଅନ୍ତୁ।' :
                     language === 'hi' ? 'जैसे ही मंडल बड़ा हो, फेफड़ों को फुलाते हुए शांत भाव से सांस अंदर भरें।' :
                     'As the orb expands, steadily inhale through your nose filling your lungs.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-indigo-300">
                    <span>🔵</span> {language === 'or' ? 'ମଣ୍ଡଳ ସ୍ଥିରତା (କୁମ୍ଭକ)' : language === 'hi' ? 'मंडल ठहराव (कुंभक)' : 'Orb Glows (Hold)'}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-200 leading-relaxed">
                    {language === 'or' ? 'ମଣ୍ଡଳ ସ୍ଥିର ରହିବା ସମୟରେ ଶ୍ୱାସକୁ ଶାନ୍ତ ଭାବେ ଧରି ରଖନ୍ତୁ।' :
                     language === 'hi' ? 'जब तक मंडल चमके व स्थिर रहे, सांस को भीतर बिना तनाव रोककर रखें।' :
                     'While the orb maintains its luminous hold, calmly retain your breath.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-200">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-cyan-300">
                    <span>🟣</span> {language === 'or' ? 'ମଣ୍ଡଳ ସଙ୍କୋଚନ (ରେଚକ)' : language === 'hi' ? 'मंडल सिकुड़ना (रेचक)' : 'Orb Shrinks (Exhale)'}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-200 leading-relaxed">
                    {language === 'or' ? 'ମଣ୍ଡଳ ଛୋଟ ହେବା ସହ ଧୀରେ ଧୀରେ ସମ୍ପୂର୍ଣ୍ଣ ଶ୍ୱାସ ବାହାରକୁ ଛାଡ଼ନ୍ତୁ।' :
                     language === 'hi' ? 'जैसे ही मंडल छोटा हो, नियंत्रित गति से पूरी सांस बाहर निकालें।' :
                     'As the orb shrinks, exhale completely and smoothly.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-emerald-300">
                    <span>🔔</span> {language === 'or' ? 'ଧ୍ୱନି ସଙ୍କେତ ଘଣ୍ଟି' : language === 'hi' ? 'ध्वनि संकेत घंटी' : 'Audio Bell Chime'}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-200 leading-relaxed">
                    {language === 'or' ? 'ପ୍ରତି ପର୍ଯ୍ୟାୟ ପରିବର୍ତ୍ତନରେ ଏକ ସୁମଧୁର ଘଣ୍ଟି ବାଜିବ, ଯାହାଫଳରେ ଆଖି ବନ୍ଦ କରି ସାଧନା କରିହେବ।' :
                     language === 'hi' ? 'प्रत्येक चरण बदलने पर मधुर घंटी बजेगी, जिससे आंखें बंद रखकर भी साधना कर सकते हैं।' :
                     'A gentle temple chime rings at each transition so you can practice with closed eyes.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* TIMER + SANKALPA JOURNEY */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-cosmic-900/60 border border-cosmic-gold/20 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl animate-cosmic-rise" style={{ animationDelay: '180ms' }}>
          <SectionHead icon={<Timer className="w-5 h-5" />} title={t('ms_timer_title')} sub={t('ms_timer_sub')} />
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            {TIMER_PRESETS.map(m => {
              const lockedSleep = m >= 45 && !hasSleepUnlock;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => pickTimer(m)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 flex items-center gap-1 cursor-pointer ${timerMin === m ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950' : 'bg-white/5 border border-white/10 text-slate-300 hover:border-cosmic-gold/40'}`}
                >
                  <span>{formatNumber(m)} {t('ms_min_label')}</span>
                  {lockedSleep && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                </button>
              );
            })}
          </div>
          <div className="relative w-44 h-44 mx-auto">
            <svg viewBox="0 0 120 120" className="w-44 h-44 -rotate-90">
              <defs>
                <linearGradient id="msTimerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFD700" />
                  <stop offset="100%" stopColor="#FF6F00" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r={RING_R} fill="none" stroke="rgba(255,215,0,0.14)" strokeWidth="7" />
              <circle
                cx="60" cy="60" r={RING_R} fill="none" stroke="url(#msTimerGrad)" strokeWidth="7"
                strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - tPct)}
                className="transition-[stroke-dashoffset] duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold font-serif bg-gradient-to-b from-white to-cosmic-gold bg-clip-text text-transparent">
                {formatNumber(mm)}:{formatNumber(String(ss).padStart(2, '0'))}
              </span>
              <span className="text-[10px] uppercase tracking-[0.25em] text-slate-400 mt-1">{t('ms_timer_title')}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => {
                if (tLeft === 0) {
                  setTLeft(timerMin * 60);
                  setTDone(false);
                  loggedTimer.current = 0;
                  if (timerBell) audioSynth.playBeadClick();
                  setTRun(true);
                  return;
                }
                if (tDone) setTDone(false);
                if (!tRun && timerBell) audioSynth.playBeadClick();
                setTRun(r => !r);
              }}
              className="px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-lg shadow-cosmic-gold/20 cursor-pointer"
            >
              {tRun ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {tRun ? t('ms_pause') : t('ms_start')}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-white/5 border border-white/15 text-slate-300 hover:border-cosmic-gold/40 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> {t('ms_reset')}
            </button>
            <button
              type="button"
              onClick={() => setTimerBell(b => !b)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all active:scale-95 cursor-pointer ${timerBell ? 'bg-cosmic-celestial/10 border-cosmic-celestial/40 text-sky-300' : 'bg-white/5 border-white/15 text-slate-500'}`}
            >
              {timerBell ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{language === 'or' ? 'ଘଣ୍ଟି' : language === 'hi' ? 'घंटी' : 'Bell'}</span>
            </button>
          </div>
          {/* Sleep Auto-Fade & 5m Interval Bell Toggles */}
          <div className="flex flex-wrap justify-center gap-2 mt-3 text-[11px]">
            <button
              type="button"
              onClick={() => {
                if (!hasSleepUnlock) {
                  promptRewardUnlock(
                    'dhyana_sleep_24h',
                    L('ଯୋଗନିଦ୍ରା ଶୟନ ଫେଡ୍-ଆଉଟ୍ ଅନଲକ୍ କରନ୍ତୁ', 'योगनिद्रा शयन फेड-आउट अनलॉक करें', 'Unlock Sleep Audio Auto-Fade (24h)'),
                    () => setSleepFadeMode(true)
                  );
                  return;
                }
                setSleepFadeMode(s => !s);
              }}
              className={`px-3 py-1.5 rounded-full border font-bold flex items-center gap-1.5 cursor-pointer ${
                sleepFadeMode ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <Moon className="w-3 h-3" />
              <span>{L('ଶୟନ ଫେଡ୍-ଆଉଟ୍', 'शयन फेड-आउट', 'Sleep Auto-Fade')}</span>
              {!hasSleepUnlock && <Lock className="w-2.5 h-2.5 text-amber-300" />}
            </button>
            <button
              type="button"
              onClick={() => setIntervalBellOn(b => !b)}
              className={`px-3 py-1.5 rounded-full border font-bold flex items-center gap-1.5 cursor-pointer ${
                intervalBellOn ? 'bg-amber-500/20 border-amber-400/50 text-amber-200' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <Bell className="w-3 h-3" />
              <span>{L('୫-ମିନିଟ୍ ସଙ୍କେତ', '५-मिनट घंटी', '5-Min Chime')}</span>
            </button>
          </div>

          {tDone && (
            <div className="mt-4 text-center text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 animate-cosmic-rise space-y-2.5">
              <div>{t('ms_timer_done')}</div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowViralCard(true)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{L('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'Share Status Card')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCertModal({ open: true, mode: 'diploma' })}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{L('ଡିପ୍ଲୋମା PDF (₹୧୯)', 'डिप्लोमा PDF (₹१९)', 'Diploma PDF (₹19)')}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="bg-cosmic-900/60 border border-cosmic-gold/20 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl animate-cosmic-rise" style={{ animationDelay: '240ms' }}>
          <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
            <SectionHead icon={<Trophy className="w-5 h-5" />} title={t('ms_stats_title')} />
            <div className="flex items-center gap-1.5 bg-cosmic-950/60 p-1 rounded-xl border border-white/10 text-[11px] font-bold">
              {([21, 40] as const).map(goalD => (
                <button
                  key={goalD}
                  type="button"
                  onClick={() => setSankalpaGoal(goalD)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${sankalpaTarget === goalD ? 'bg-cosmic-gold text-cosmic-950 font-black' : 'text-slate-400'}`}
                >
                  {formatNumber(goalD)} {L('ଦିନ', 'दिन', 'Days')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Tile icon={<Sparkles className="w-3.5 h-3.5" />} label={t('ms_sessions')} value={formatNumber(stats.sessions)} />
            <Tile icon={<Flame className="w-3.5 h-3.5" />} label={t('ms_total_min')} value={formatNumber(totalMin)} />
            <Tile icon={<Flame className="w-3.5 h-3.5" />} label={t('ms_streak')} value={`${formatNumber(streak)}/${formatNumber(sankalpaTarget)}`} />
            <Tile icon={<Timer className="w-3.5 h-3.5" />} label={t('ms_today_min')} value={formatNumber(todayMin)} />
          </div>

          {/* 21/40-Day Sankalpa Bar */}
          <div className="mt-4 bg-cosmic-950/60 border border-white/10 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-200">
                {L(`${formatNumber(sankalpaTarget)}-ଦିନ ଧ୍ୟାନ ସଂକଳ୍ପ`, `${formatNumber(sankalpaTarget)}-दिन ध्यान संकल्प`, `${sankalpaTarget}-Day Sadhana Sankalpa`)}
              </span>
              <span className="font-mono font-bold text-emerald-300">
                {formatNumber(Math.min(100, Math.round((streak / sankalpaTarget) * 100)))}%
              </span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((streak / sankalpaTarget) * 100))}%` }}
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-2">{t('ms_last7')}</div>
            <div className="flex items-end justify-between gap-2 h-20">
              {last7.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[9px] text-slate-400">{formatNumber(d.min)}</span>
                  <div
                    className={`w-full rounded-t-md transition-all duration-500 ${d.isToday ? 'bg-gradient-to-t from-cosmic-saffron to-cosmic-gold' : 'bg-gradient-to-t from-cosmic-700 to-cosmic-celestial/60'}`}
                    style={{ height: `${Math.max(4, (d.min / barMax) * 100)}%` }}
                  />
                  <span className={`text-[9px] ${d.isToday ? 'text-cosmic-gold font-bold' : 'text-slate-500'}`}>{formatNumber(d.label)}</span>
                </div>
              ))}
            </div>
            {stats.sessions === 0 && <p className="text-xs text-slate-500 text-center mt-2">{t('ms_no_sessions')}</p>}
          </div>

          {/* Journey Action Strip: Certificate PDF + Viral Share + Streak Saver Ad */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="dhyana-diploma-open-btn"
              onClick={() => setCertModal({ open: true, mode: 'diploma' })}
              className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-amber-500/30"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{L('ସାଧନା ଡିପ୍ଲୋମା PDF', 'साधना डिप्लोमा PDF', 'Sadhana Diploma PDF')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowViralCard(true)}
              className="flex-1 min-w-[130px] py-2 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-emerald-500/30"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{L('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'Share Status')}</span>
            </button>
            {needsStreakRescue && (
              <button
                type="button"
                onClick={() =>
                  promptRewardUnlock(
                    'dhyana_streak_rescue',
                    L('ଗତକାଲିର ଧ୍ୟାନ ଧାରା ପୁନରୁଦ୍ଧାର କରନ୍ତୁ', 'कल की ध्यान स्ट्रीक बहाल करें', 'Restore Broken Dhyana Streak'),
                    () => logSession(300)
                  )
                }
                className="w-full py-2 px-3 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-200 text-xs font-bold cursor-pointer"
              >
                🔥 {L('ଧାରା ଭାଙ୍ଗିଛି? ୧ ବିଜ୍ଞାପନରେ ପୁନଃଯୋଡ଼ନ୍ତୁ', 'स्ट्रीक टूटी? १ विज्ञापन से बहाल करें', 'Streak Broken? Restore Free (1 Ad)')}
              </button>
            )}
          </div>
        </section>
      </div>

      {/* SOUND LAB + LAYER-2 AMBIENT NATURE MIXER + 9 GRAHA OCTAVE */}
      <section className="bg-cosmic-900/60 border border-cosmic-gold/20 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl animate-cosmic-rise" style={{ animationDelay: '300ms' }}>
        <SectionHead icon={<Headphones className="w-5 h-5" />} title={t('ms_sound_title')} sub={t('ms_sound_sub')} />

        {/* Master Audio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 bg-cosmic-950/60 border border-white/10 rounded-2xl p-3.5 shadow-inner">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <Volume2 className="w-4 h-4 text-cosmic-gold shrink-0" />
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">{t('ms_volume')}</span>
            <input
              type="range"
              min={5}
              max={100}
              value={volume}
              onChange={e => changeVolume(Number(e.target.value))}
              className="flex-1 min-w-[120px] accent-amber-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
              aria-label={t('ms_volume')}
            />
            <span className="text-xs font-mono font-bold text-cosmic-gold w-9 text-right">{formatNumber(volume)}%</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">
              <Headphones className="w-3.5 h-3.5 text-cosmic-celestial" />
              <span>{language === 'or' ? 'ହେଡ୍‌ଫୋନ୍ ଅନୁକୂଳ' : language === 'hi' ? 'हेडफ़ोन अनुशंसित' : 'Headphones Recommended'}</span>
            </span>
            <button
              type="button"
              onClick={stopEverything}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-all active:scale-95 shadow-sm cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>{t('ms_stop_all')}</span>
            </button>
          </div>
        </div>

        {/* Layer-2 Ambient Nature & Temple Soundscape Mixer */}
        <div className="mb-5 rounded-2xl border border-cyan-500/25 bg-cosmic-950/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
              <Sliders className="w-4 h-4 text-cyan-300" />
              <span>
                {L('ଡୁଆଲ୍-ଲେୟାର ପ୍ରକୃତି ଓ ମନ୍ଦିର ମିକ୍ସର୍ (ଯେକୌଣସି ସ୍ୱର ସହ ମିଶାନ୍ତୁ)', 'डुअल-लेयर प्रकृति व मंदिर मिक्सर (किसी भी स्वर के साथ चलाएँ)', 'Layer-2 Nature & Temple Ambient Mixer (Play Simultaneous)')}
              </span>
            </div>
            {!hasMixerUnlock && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                {L('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୨୯', '२४घंटे मुफ्त / ₹२९', '24h Ad / ₹29')}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {AMBIENT_LAYERS.map(amb => {
              const active = activeAmbient === amb.id;
              return (
                <button
                  key={amb.id}
                  type="button"
                  data-testid={`dhyana-amb-${amb.id}`}
                  onClick={() => toggleAmbient(amb.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-500/25 border-cyan-400 text-white shadow-md'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  <span>{amb.icon}</span>
                  <span>{amb.name[language]}</span>
                  {!hasMixerUnlock && <Lock className="w-3 h-3 text-amber-300" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>{L('ପ୍ରକୃତି ମିକ୍ସ ଭଲ୍ୟୁମ୍:', 'प्रकृति मिक्स वॉल्यूम:', 'Ambient Layer Volume:')}</span>
            <input
              type="range"
              min={5}
              max={100}
              value={ambientVol}
              onChange={e => changeAmbientVol(Number(e.target.value))}
              className="flex-1 max-w-xs accent-cyan-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
            />
            <span className="font-mono font-bold text-cyan-300">{formatNumber(ambientVol)}%</span>
          </div>
        </div>

        {/* Live Playing Studio HUD */}
        {activeSoundMeta && (
          <div className="mb-5 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-cosmic-gold/10 to-cosmic-celestial/15 border border-cosmic-gold/50 shadow-[0_0_30px_rgba(255,215,0,0.15)] flex flex-wrap items-center justify-between gap-3 animate-cosmic-rise">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cosmic-gold/20 border border-cosmic-gold/40 flex items-center justify-center text-cosmic-gold shadow-inner shrink-0">
                <Music className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold tracking-widest text-cosmic-gold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                  <span>{language === 'or' ? 'ଏବେ ଧ୍ୱନି ପ୍ରବାହ ଚାଲିଛି' : language === 'hi' ? 'लाइव ध्वनि प्रवाह' : 'Now Resonating Live'}</span>
                </div>
                <div className="text-sm font-bold text-white flex items-center gap-2 mt-0.5">
                  <span>{activeSoundMeta.name[language]}</span>
                  <span className="text-xs text-amber-300 font-mono">
                    ({formatNumber(activeSoundMeta.carrierHz)}Hz{activeSoundMeta.beatHz ? `+${formatNumber(activeSoundMeta.beatHz)}Hz` : ''})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-end gap-1 h-6 px-2.5 py-1 rounded-lg bg-black/40 border border-white/10">
                <span className="w-1 bg-amber-400 rounded-full animate-pulse h-3" />
                <span className="w-1 bg-amber-300 rounded-full animate-pulse h-6" style={{ animationDelay: '150ms' }} />
                <span className="w-1 bg-cosmic-saffron rounded-full animate-pulse h-4" style={{ animationDelay: '300ms' }} />
                <span className="w-1 bg-amber-200 rounded-full animate-pulse h-5" style={{ animationDelay: '450ms' }} />
                <span className="w-1 bg-emerald-400 rounded-full animate-pulse h-3" style={{ animationDelay: '200ms' }} />
              </div>
              <button
                type="button"
                onClick={() => {
                  audioSynth.stopTone();
                  setActiveTone(null);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/20 border border-rose-500/50 text-rose-300 hover:bg-rose-500/30 transition-all active:scale-95 cursor-pointer"
              >
                {t('ms_stop')}
              </button>
            </div>
          </div>
        )}

        {/* Category Filter Pills (Including 9 Graha Octave) */}
        <div className="flex flex-wrap gap-1.5 mb-5 bg-cosmic-950/70 p-1.5 rounded-2xl border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setSoundFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              soundFilter === 'all' ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-md shadow-cosmic-gold/20' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {language === 'or' ? `ସମସ୍ତ ତରଙ୍ଗ (${formatNumber(SOUND_PROGRAMS.length)})` :
             language === 'hi' ? `सभी तरंगें (${formatNumber(SOUND_PROGRAMS.length)})` :
             `All Frequencies (${formatNumber(SOUND_PROGRAMS.length)})`}
          </button>
          <button
            type="button"
            onClick={() => setSoundFilter('chakra')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              soundFilter === 'chakra' ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-md shadow-cosmic-gold/20' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {language === 'or' ? '🌈 ସପ୍ତ ଚକ୍ର ଧ୍ୟାନ ତରଙ୍ଗ' : language === 'hi' ? '🌈 सप्त चक्र ध्यान तरंगें' : '🌈 7 Chakra Frequencies'}
          </button>
          <button
            type="button"
            onClick={() => setSoundFilter('cosmic')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              soundFilter === 'cosmic' ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-md shadow-cosmic-gold/20' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {language === 'or' ? '🕉️ ଓଁକାର ଓ ପୃଥିବୀ ନାଦ' : language === 'hi' ? '🕉️ ओंकार एवं पृथ्वी नाद' : '🕉️ Cosmic Om & Schumann'}
          </button>
          <button
            type="button"
            onClick={() => setSoundFilter('healing')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              soundFilter === 'healing' ? 'bg-gradient-to-r from-cosmic-gold to-cosmic-saffron text-cosmic-950 shadow-md shadow-cosmic-gold/20' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {language === 'or' ? '🌿 ଗଭୀର ଶାନ୍ତି ଓ ବିଶ୍ରାମ' : language === 'hi' ? '🌿 गहन शांति व विश्राम' : '🌿 Deep Rest & Grounding'}
          </button>
          <button
            type="button"
            onClick={() => setSoundFilter('graha')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              soundFilter === 'graha' ? 'bg-gradient-to-r from-indigo-400 to-purple-400 text-slate-950 shadow-md' : 'text-indigo-200 hover:text-white hover:bg-white/5'
            }`}
          >
            {L(`🪐 ନବଗ୍ରହ ଅଷ୍ଟକ (${formatNumber(GRAHA_SOUND_PRESETS.length)})`, `🪐 नवग्रह ऑक्टेव (${formatNumber(GRAHA_SOUND_PRESETS.length)})`, `🪐 9 Graha Octave (${GRAHA_SOUND_PRESETS.length})`)}
          </button>
        </div>

        {/* Cards Grid: Standard 12 Solfeggio/Cosmic OR 9 Graha Octave */}
        {soundFilter !== 'graha' ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SOUND_PROGRAMS.filter(sp => (soundFilter === 'all' ? true : (sp.category ?? 'chakra') === soundFilter)).map(sp => {
              const active = activeTone === sp.id;
              const locked = !entitlementService.canUseDhyanaSound(sp.id, FREE_SOUND_IDS);
              const chakraLabel = sp.chakra?.[language] ?? (language === 'or' ? 'ଧ୍ୟାନ ତରଙ୍ଗ' : language === 'hi' ? 'ध्यान तरंग' : 'Meditative Tone');
              const accentColor = sp.color ?? '#FFD700';
              const iconSymbol = sp.icon ?? '✦';

              return (
                <div
                  key={sp.id}
                  className={`relative rounded-2xl border p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 ${
                    active
                      ? 'border-amber-400 bg-gradient-to-b from-amber-500/15 via-cosmic-950/80 to-cosmic-950 shadow-[0_0_25px_rgba(255,215,0,0.2)] ring-1 ring-amber-400/50'
                      : 'border-white/10 bg-cosmic-950/50 hover:border-cosmic-gold/40 hover:bg-cosmic-950/70 hover:shadow-lg'
                  }`}
                >
                  <div className="absolute top-0 left-4 right-4 h-0.5 rounded-full opacity-60" style={{ backgroundColor: accentColor }} />
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border truncate"
                        style={{ backgroundColor: `${accentColor}15`, color: accentColor, borderColor: `${accentColor}40` }}
                      >
                        <span>{iconSymbol}</span>
                        <span className="truncate">{chakraLabel}</span>
                      </span>
                      <span
                        className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-200 shrink-0"
                        data-freq={`${sp.carrierHz}Hz`}
                      >
                        {`${formatNumber(sp.carrierHz)}Hz${sp.beatHz ? `+${formatNumber(sp.beatHz)}` : ''}`}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-100 flex items-center justify-between gap-2">
                      <span className="truncate">{sp.name[language]}</span>
                      {locked && !active && <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                    </h4>
                    <p className="text-xs text-slate-300 mt-1 leading-snug">{sp.desc[language]}</p>
                    {sp.benefit && <p className="text-[11px] text-slate-400 mt-1 leading-snug">{sp.benefit[language]}</p>}
                    <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1 italic">
                      <span>📜</span>
                      <span className="truncate">{sp.source[language]}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleTone(sp.id)}
                    className={`mt-4 w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm cursor-pointer ${
                      active
                        ? 'bg-rose-500/25 border border-rose-500/60 text-rose-200 hover:bg-rose-500/35 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
                        : locked
                        ? 'bg-amber-500/15 border border-amber-400/45 text-amber-200 hover:bg-amber-500/25'
                        : 'bg-gradient-to-r from-cosmic-gold/20 via-cosmic-gold/15 to-cosmic-saffron/20 hover:from-cosmic-gold/30 hover:to-cosmic-saffron/35 border border-cosmic-gold/40 text-amber-100 hover:text-white hover:border-cosmic-gold'
                    }`}
                  >
                    {active ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>{t('ms_stop')}</span>
                      </>
                    ) : locked ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-300" />
                        <span>{L('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୨୯', '२४ घंटे मुफ्त / ₹२९', 'Unlock 24h / ₹29')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current text-cosmic-gold" />
                        <span>{t('ms_play')}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {GRAHA_SOUND_PRESETS.map(gp => {
              const active = activeTone === gp.id;
              const locked = !hasGrahaUnlock && !hasMixerUnlock;
              return (
                <div
                  key={gp.id}
                  className={`relative rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                    active ? 'border-indigo-400 bg-indigo-500/15 shadow-lg' : 'border-white/10 bg-cosmic-950/50 hover:border-indigo-400/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border truncate"
                        style={{ backgroundColor: `${gp.color}15`, color: gp.color, borderColor: `${gp.color}40` }}
                      >
                        <span>{gp.icon}</span>
                        <span className="truncate">{gp.chakra[language]}</span>
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-200 shrink-0">
                        {formatNumber(gp.carrierHz)}Hz{gp.beatHz ? `+${formatNumber(gp.beatHz)}` : ''}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-100">{gp.name[language]}</h4>
                    <p className="text-[11px] text-amber-200 mt-1 font-medium">{gp.mantra[language]}</p>
                    <p className="text-xs text-slate-300 mt-1 leading-snug">{gp.benefit[language]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleGrahaTone(gp.id)}
                    className={`mt-4 w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-rose-500/25 border border-rose-500/60 text-rose-200'
                        : locked
                        ? 'bg-indigo-500/20 border border-indigo-400/45 text-indigo-100'
                        : 'bg-indigo-500/30 border border-indigo-400/60 text-white'
                    }`}
                  >
                    {active ? <Square className="w-3.5 h-3.5 fill-current" /> : locked ? <Lock className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>
                      {active
                        ? t('ms_stop')
                        : locked
                        ? L('୨୪ ଘଣ୍ଟା ମାଗଣା / ₹୪୯', '२४ घंटे मुफ्त / ₹४९', 'Unlock 24h / ₹49')
                        : t('ms_play')}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Sacred Drone & Bell Shortcuts */}
        <div className="grid sm:grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => setOmOn(audioSynth.toggleOmDrone(Math.max(0.05, volume / 100)))}
            className={`py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2.5 border transition-all active:scale-95 shadow-md cursor-pointer ${
              omOn ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 shadow-rose-500/10' : 'bg-cosmic-950/70 border-cosmic-gold/40 text-cosmic-gold hover:border-cosmic-gold hover:bg-cosmic-gold/10'
            }`}
          >
            {omOn ? <Square className="w-4 h-4" /> : <Music className="w-4 h-4 text-cosmic-saffron" />}
            <span>{omOn ? t('stop_om') : t('resonate_om')}</span>
          </button>
          <button
            type="button"
            onClick={() => audioSynth.playTempleChime(432)}
            className="py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2.5 bg-cosmic-950/70 border border-cosmic-gold/40 text-cosmic-gold hover:border-cosmic-gold hover:bg-cosmic-gold/10 transition-all active:scale-95 shadow-md cursor-pointer"
          >
            <Bell className="w-4 h-4 text-amber-300" />
            <span>{t('ring_bell')}</span>
          </button>
        </div>

        {/* Play Store Sachet Upgrade Strip (Zero Interruptions During Meditation) */}
        <div className="mt-5 pt-4 border-t border-white/10 grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            data-testid="dhyana-sachet-19"
            onClick={() => setCertModal({ open: true, mode: 'diploma' })}
            className="text-left p-3.5 rounded-2xl bg-cosmic-950/70 border border-white/10 hover:border-amber-400/50 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-amber-300">
              <span>{L('ସାଧନା ଡିପ୍ଲୋମା PDF', 'साधना डिप्लोमा PDF', 'Sadhana Diploma PDF')}</span>
              <span>₹{formatNumber(19)}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{L('୨୧/୪୦-ଦିନ QR ପ୍ରମାଣିତ A4 ସାର୍ଟିଫିକେଟ୍', '२१/४०-दिन QR प्रमाणित A4 सर्टिफिकेट', 'Verified 21/40-Day QR A4 Certificate')}</p>
          </button>

          <button
            type="button"
            data-testid="dhyana-sachet-29"
            onClick={() => void entitlementService.purchasePlan('dhyana_pack_29')}
            className="text-left p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/15 to-cosmic-950/80 border border-amber-400/45 hover:border-amber-300 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-amber-200">
              <span>{hasMixerUnlock ? L('✓ ମିକ୍ସର୍ ଅନଲକ୍', '✓ मिक्सर अनलॉक', '✓ Mixer Unlocked') : L('ନିଦ୍ରା ଓ ପ୍ରକୃତି ମିକ୍ସର୍', 'निद्रा व प्रकृति मिक्सर', 'Sleep & Nature Mixer')}</span>
              <span>₹{formatNumber(29)}</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">{L('ବର୍ଷା, ଗଙ୍ଗା, ତାନପୁରା, ତ୍ରାତକ ୩ଡି ଓ ୧୨ ସ୍ୱର', 'वर्षा, गंगा, तानपुरा, त्राटक ३डी व १२ स्वर', 'Rain, Ganga, Tanpura, 3D Trataka & 12 Tones')}</p>
          </button>

          <button
            type="button"
            data-testid="dhyana-sachet-49"
            onClick={() => {
              if (hasGrahaUnlock) {
                setCertModal({ open: true, mode: 'graha_rx' });
              } else {
                void entitlementService.purchasePlan('graha_dhyana_49');
              }
            }}
            className="text-left p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500/15 to-cosmic-950/80 border border-indigo-400/45 hover:border-indigo-300 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-indigo-200">
              <span>{hasGrahaUnlock ? L('✓ ଗ୍ରହ-ଶାନ୍ତି PDF', '✓ ग्रह-शांति PDF', '✓ Graha Rx Active') : L('କୁଣ୍ଡଳୀ ଗ୍ରହ-ଶାନ୍ତି PDF', 'कुण्डली ग्रह-शांति PDF', 'Kundali Graha Rx')}</span>
              <span>₹{formatNumber(49)}</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">{L('୯ ଗ୍ରହ କସ୍ମିକ୍ ନାଦ ଓ ବ୍ୟକ୍ତିଗତ ଚକ୍ର ରିପୋର୍ଟ', '९ ग्रह कॉस्मिक नाद व व्यक्तिगत चक्र रिपोर्ट', '9 Graha Cosmic Tones + Personal Chakra PDF')}</p>
          </button>
        </div>

        {!isPro && (
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{L('ସମସ୍ତ ଧ୍ୟାନ, ଜପ ଓ କୁଣ୍ଡଳୀ ଅନଲକ୍ ପାଇଁ PRO ନିଅନ୍ତୁ (₹୪୯୯/ବର୍ଷ)', 'सभी ध्यान, जप व कुण्डली अनलॉक हेतु PRO लें (₹४९९/वर्ष)', 'Unlock All Dhyana, Mala & Kundali with PRO (₹499/yr)')}</span>
            </button>
          </div>
        )}

        <p className="mt-3 text-[11px] text-slate-400 text-center">
          {language === 'or'
            ? 'ଧ୍ୟାନ ସହାୟକ ପାଇଁ ୱେବ୍ ଅଡିଓ ଦ୍ୱାରା ସୃଷ୍ଟି ଶୁଦ୍ଧ ଧ୍ୱନି — ଏହା କୌଣସି ଚିକିତ୍ସା ଉପକରଣ ନୁହେଁ।'
            : language === 'hi'
            ? 'ध्यान सहायता हेतु वेब ऑडियो द्वारा निर्मित शांत ध्वनि तरंगें — यह कोई चिकित्सा उपचार नहीं है।'
            : 'Contemplative acoustic synthesizer for relaxation & meditation — not a medical device.'}
        </p>
      </section>

      {/* Modals */}
      <AllIndiaLocationPickerModal
        open={locPickerOpen}
        onClose={() => setLocPickerOpen(false)}
        language={language}
        currentLocation={activeLocation}
        onSelectLocation={loc => {
          saveUserLocation(loc);
          setLocVersion(v => v + 1);
          setLocPickerOpen(false);
        }}
      />

      <ViralDhyanaCardModal
        open={showViralCard}
        onClose={() => setShowViralCard(false)}
        practiceTitle={activeGoalScript?.title[language] || program.name[language]}
        soundLabel={activeSoundMeta?.name[language] || '136.1 Hz Cosmic Om'}
        sessionMinutes={Math.max(1, timerMin)}
        totalMinutes={Math.max(1, totalMin)}
        streakDays={streak}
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
        totalMinutes={Math.max(1, totalMin)}
        sessionsCount={Math.max(1, stats.sessions)}
        streakDays={streak}
        sankalpaDays={sankalpaTarget}
        programName={program.name[language]}
        grahaTitle={`${tGraha(kundaliMatch.primaryGraha)} (${kundaliMatch.preset.chakra[language]})`}
        grahaFreqLabel={`${formatNumber(kundaliMatch.preset.carrierHz)} Hz${kundaliMatch.preset.beatHz ? ` + ${formatNumber(kundaliMatch.preset.beatHz)} Hz` : ''}`}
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
    </div>
  );
};
