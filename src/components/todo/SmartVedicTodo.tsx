import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import type {
  MuhurtaKey,
  PriorityLevel,
  TaskCategory,
  TaskFrequency,
  VedicTask,
} from '../../types/todo';
import { KarmaChakra3D } from './KarmaChakra3D';
import { VedicWatch3D } from './VedicWatch3D';
import { VedicTimePickerModal } from './VedicTimePickerModal';
import { VedicDatePickerModal } from './VedicDatePickerModal';
import { MuhurtaFinderPanel } from './MuhurtaFinderPanel';
import { ViralMuhurtaCardModal } from './ViralMuhurtaCardModal';
import { TodoTodayCard, MONTH_NAMES } from './TodoTodayCard';
import { TodoFold } from './TodoFold';
import { PLANNER_ALL_FREE } from '../../core/commerce/plannerFreePreview';
import {
  buildQuickTask,
  buildTodayAgenda,
  computeTodayProgress,
} from '../../core/todo/todayAgenda';
import {
  RingtoneVectorIcon,
  VedicRingtoneStudioModal,
} from './VedicRingtoneStudioModal';
import {
  type CustomRingtoneMeta,
  listCustomRingtones,
  saveCustomRingtone,
} from '../../core/todo/customRingtoneStorage';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import {
  OFFICIAL_INDIA_DISTRICTS_BY_STATE,
  findMatchingOfficialDistrictForLocation,
  getOfficialDistrictsForState,
} from '../../core/geo/indiaOfficialDistricts';
import {
  buildDistrictLocationId,
  getStateTrilingualName,
  inferStateFromLocation,
} from '../../core/panjika/odia_calendar_engine';
import {
  buildRealInitialTasks,
  computeStreak,
  dayKey,
  evaluateTaskTimeSafety,
  getDayPanchangaSummary,
  getLiveAstroChronometry,
  getTodayWindows,
  isTaskAlarmDue,
  isTaskCompletedOnDate,
  isTaskScheduledForDate,
  nextAuspicious,
  nowStatus,
  resolvePresetDueTime,
  SADHANA_PRESETS,
  sortTasks,
  suggestMuhurtaKey,
  toggleTaskCompletionOnDate,
  WEEKDAY_METADATA,
  type DayWindows,
  type NowStatus,
  type SadhanaPreset,
} from '../../core/todo/todoPlanner';
import {
  BUILTIN_RINGTONES,
  DEFAULT_RINGTONE_ID,
  getBuiltinRingtone,
  vedicAlarmAudio,
} from '../../core/todo/vedicAlarmAudio';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BookmarkCheck,
  Briefcase,
  BookOpen,
  Calendar as CalendarIcon,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Circle,
  Clock,
  Compass,
  Edit3,
  Filter,
  Flame,
  Headphones,
  HeartPulse,
  Home,
  MapPin,
  Moon,
  Music,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Target,
  Timer,
  Trash2,
  Trophy,
  Upload,
  Volume2,
  Wallet,
  Wand2,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'divyajyoti_vedic_tasks';
const CUSTOM_AUDIO_KEY = 'divyajyoti_custom_ringtones';
const FOCUS_LOG_KEY = 'divyajyoti_focus_seconds_v1';
const SANKALPA_KEY = 'divyajyoti_daily_sankalpa_v1';

const LEGACY_SUBTASK_I18N: Record<string, { or: string; hi: string; en: string }> = {
  'Top 3 priorities chosen': {
    or: 'ଆଜିର ଶ୍ରେଷ୍ଠ ୩ଟି ଲକ୍ଷ୍ୟ ଚୟନ',
    hi: 'आज की शीर्ष ३ प्राथमिकताएँ चुनीं',
    en: 'Top 3 priorities chosen',
  },
  '24-min 1-Ghati deep focus block completed': {
    or: '୨୪-ମିନିଟ୍ (୧ ଘଡ଼ି) ଏକାଗ୍ର କର୍ମ ସମ୍ପୂର୍ଣ୍ଣ',
    hi: '२४-मिनट (१ घटी) एकाग्र कार्य पूर्ण',
    en: '24-min 1-Ghati deep focus block completed',
  },
};

type EnergyFilter = 'All' | VedicTask['energyAlignment'];
type StatusFilter = 'open' | 'done' | 'all';
type CategoryFilter = 'all' | TaskCategory;
type CalendarFilter = 'today' | 'tomorrow' | 'this_week' | 'all' | 'custom_date';

const CATEGORY_META: Record<
  TaskCategory,
  { label: { or: string; hi: string; en: string }; badge: string; icon: React.ReactNode }
> = {
  sadhana: {
    label: { or: 'ସାଧନା', hi: 'साधना', en: 'Sadhana' },
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    icon: <Sparkles className="w-3 h-3" />,
  },
  work: {
    label: { or: 'କାର୍ଯ୍ୟ', hi: 'कार्य', en: 'Work' },
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    icon: <Briefcase className="w-3 h-3" />,
  },
  study: {
    label: { or: 'ଅଧ୍ୟୟନ', hi: 'अध्ययन', en: 'Study' },
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    icon: <BookOpen className="w-3 h-3" />,
  },
  health: {
    label: { or: 'ସ୍ୱାସ୍ଥ୍ୟ', hi: 'स्वास्थ्य', en: 'Health' },
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    icon: <HeartPulse className="w-3 h-3" />,
  },
  family: {
    label: { or: 'ପରିବାର', hi: 'परिवार', en: 'Family' },
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    icon: <Home className="w-3 h-3" />,
  },
  finance: {
    label: { or: 'ଅର୍ଥ', hi: 'वित्त', en: 'Finance' },
    badge: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
    icon: <Wallet className="w-3 h-3" />,
  },
};

function todayStr(d: Date = new Date()): string {
  return dayKey(d);
}

function isLegacyDemoSeed(parsed: unknown[]): boolean {
  if (parsed.length !== 5) return false;
  const first = parsed[0] as { id?: unknown; title?: unknown; completed?: unknown };
  return (
    String(first?.id) === '1' &&
    first?.title === 'Surya Namaskar & Gayatri Japa' &&
    first?.completed === true
  );
}

function loadTasks(): VedicTask[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed) && parsed.length === 0) {
          return [];
        }
        if (Array.isArray(parsed) && parsed.length > 0 && !isLegacyDemoSeed(parsed)) {
          return (parsed as VedicTask[]).map(t => ({
            id: String(t.id ?? Date.now()),
            title: String(t.title ?? ''),
            titleI18n: t.titleI18n,
            completed: !!t.completed,
            completedDates: Array.isArray(t.completedDates)
              ? t.completedDates.map(String)
              : t.completed && t.completedAt
                ? [String(t.completedAt).slice(0, 10)]
                : [],
            priority: (['high', 'medium', 'low'] as PriorityLevel[]).includes(t.priority)
              ? t.priority
              : 'medium',
            category: (
              ['sadhana', 'work', 'study', 'health', 'family', 'finance'] as TaskCategory[]
            ).includes(t.category as TaskCategory)
              ? t.category
              : 'sadhana',
            energyAlignment: (
              ['Sattva', 'Rajas', 'Tamas'] as Array<VedicTask['energyAlignment']>
            ).includes(t.energyAlignment)
              ? t.energyAlignment
              : 'Sattva',
            tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
            createdAt: typeof t.createdAt === 'string' ? t.createdAt : todayStr(),
            description: typeof t.description === 'string' ? t.description : undefined,
            completedAt: typeof t.completedAt === 'string' ? t.completedAt : undefined,
            dueDate: typeof t.dueDate === 'string' ? t.dueDate : undefined,
            dueTime: typeof t.dueTime === 'string' ? t.dueTime : undefined,
            muhurtaKey: (['brahma', 'abhijit', 'vijaya', 'any'] as string[]).includes(
              t.muhurtaKey ?? ''
            )
              ? (t.muhurtaKey as MuhurtaKey)
              : undefined,
            auspiciousMuhurtaSuggested:
              typeof t.auspiciousMuhurtaSuggested === 'string'
                ? t.auspiciousMuhurtaSuggested
                : undefined,
            frequency: (
              ['daily', 'weekly', 'specific_date', 'muhurta_sync'] as TaskFrequency[]
            ).includes(t.frequency as TaskFrequency)
              ? t.frequency
              : 'daily',
            weekdays: Array.isArray(t.weekdays)
              ? t.weekdays.filter((w): w is number => typeof w === 'number')
              : undefined,
            subtasks: Array.isArray(t.subtasks) ? t.subtasks : undefined,
            estimatedMinutes:
              typeof t.estimatedMinutes === 'number' ? t.estimatedMinutes : 24,
            alarmEnabled: t.alarmEnabled !== undefined ? !!t.alarmEnabled : true,
            ringtoneId: typeof t.ringtoneId === 'string' ? t.ringtoneId : DEFAULT_RINGTONE_ID,
            customRingtoneId:
              typeof t.customRingtoneId === 'string' ? t.customRingtoneId : undefined,
            customAudioName:
              typeof t.customAudioName === 'string' ? t.customAudioName : undefined,
            customAudioData:
              typeof t.customAudioData === 'string' ? t.customAudioData : undefined,
            snoozeUntil: typeof t.snoozeUntil === 'number' ? t.snoozeUntil : undefined,
          }));
        }
      }
    }
  } catch {
    /* fallback to real starter tasks */
  }

  return buildRealInitialTasks(getTodayWindows(new Date()));
}

function useLocalizers() {
  const { formatNumber, formatTime } = useI18n();
  const fmtT = (s?: string) => (s ? formatTime(s) : '');
  const fmtN = (n: number | string) => formatNumber(n);
  return { fmtT, fmtN };
}

export const SmartVedicTodo: React.FC = () => {
  const { t, language, formatNumber } = useI18n();
  const { fmtT, fmtN } = useLocalizers();

  const [tasks, setTasks] = useState<VedicTask[]>(loadTasks);
  const [now, setNow] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(() => new Date());
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('all');
  const [justAddedToast, setJustAddedToast] = useState<string | null>(null);
  const [locationVersion, setLocationVersion] = useState(0);
  const [showViralMuhurtaCard, setShowViralMuhurtaCard] = useState(false);
  // Phone-first layout: every tool below "Aaj ke kaam" sits in a closed fold
  const [openFolds, setOpenFolds] = useState<Record<string, boolean>>({});
  /** "14 दिसंबर" style date for panel headings (own month names: Odia locale data is often missing). */
  const shortDateLabel = (d: Date) => {
    const m = MONTH_NAMES[d.getMonth()];
    return `${formatNumber(d.getDate())} ${m ? (language === 'or' ? m.or : language === 'hi' ? m.hi : m.en) : ''}`;
  };
  // One tool screen at a time: opening one closes any other.
  const setFold = (id: string, open: boolean) => setOpenFolds(prev => (open ? { [id]: true } : { ...prev, [id]: false }));
  const openFoldAndScroll = (id: string) => setFold(id, true);

  // Sync automatically whenever Header / Calendar changes the user's Indian State or District
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLocChange = () => setLocationVersion(v => v + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, onLocChange);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, onLocChange);
  }, []);

  const savedLoc = useMemo(() => getSavedUserLocation(), [locationVersion]);
  const activeStateEn = useMemo(() => {
    if (savedLoc) return inferStateFromLocation(savedLoc);
    return language === 'or' ? 'Odisha' : 'Delhi';
  }, [savedLoc, language]);

  const stateDistricts = useMemo(
    () => getOfficialDistrictsForState(activeStateEn),
    [activeStateEn]
  );

  const handleStateChange = (nextStateEn: string) => {
    const districts = getOfficialDistrictsForState(nextStateEn);
    const first = districts[0];
    if (!first) return;
    const stTri = getStateTrilingualName(nextStateEn);
    saveUserLocation({
      id: buildDistrictLocationId(nextStateEn, first.en),
      nameOr: `${first.or} (${stTri.or})`,
      nameHi: `${first.hi} (${stTri.hi})`,
      nameEn: `${first.en} (${stTri.en})`,
      lat: first.lat,
      lon: first.lon,
      districtOr: first.or,
      stateEn: nextStateEn,
    });
    setLocationVersion(v => v + 1);
  };

  const handleDistrictChange = (districtEn: string) => {
    const found = stateDistricts.find(d => d.en === districtEn);
    if (!found) return;
    const stTri = getStateTrilingualName(activeStateEn);
    saveUserLocation({
      id: buildDistrictLocationId(activeStateEn, found.en),
      nameOr: `${found.or} (${stTri.or})`,
      nameHi: `${found.hi} (${stTri.hi})`,
      nameEn: `${found.en} (${stTri.en})`,
      lat: found.lat,
      lon: found.lon,
      districtOr: found.or,
      stateEn: activeStateEn,
    });
    setLocationVersion(v => v + 1);
  };

  const activeDistrictEn = useMemo(() => {
    const matched = findMatchingOfficialDistrictForLocation(activeStateEn, savedLoc);
    return matched?.en || stateDistricts[0]?.en || '';
  }, [activeStateEn, savedLoc, stateDistricts]);

  // Pickers
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Live 1-second clock
  useEffect(() => {
    const iv = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const activeTargetDate = useMemo(() => {
    if (calendarFilter === 'tomorrow') {
      const tom = new Date(now);
      tom.setDate(tom.getDate() + 1);
      return tom;
    }
    if (calendarFilter === 'custom_date') {
      return selectedCalendarDate;
    }
    return now;
  }, [calendarFilter, selectedCalendarDate, now.getFullYear(), now.getMonth(), now.getDate()]);

  // ── 100% Real Astronomical Windows for Watch (Live) and Radar (Selected Date) ──
  const liveWinKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${locationVersion}-${language}`;
  const liveWindows: DayWindows = useMemo(() => getTodayWindows(now, language), [liveWinKey]);
  const activeDateKey = `${dayKey(activeTargetDate)}-${locationVersion}-${language}`;
  const activeWindows: DayWindows = useMemo(
    () => getTodayWindows(activeTargetDate, language),
    [activeDateKey]
  );

  const status: NowStatus = useMemo(
    () => nowStatus(liveWindows, now),
    [liveWindows, now.getHours(), now.getMinutes()]
  );
  const upcoming = useMemo(
    () => nextAuspicious(liveWindows, now),
    [liveWindows, now.getHours(), now.getMinutes()]
  );

  const livePanchanga = useMemo(
    () => getDayPanchangaSummary(now, true, language),
    [liveWinKey, now.getHours()]
  );
  const liveChronometry = useMemo(
    () => getLiveAstroChronometry(now, liveWindows),
    [liveWindows, now.getHours(), now.getMinutes()]
  );

  const activeChronometry = useMemo(() => {
    const isViewingToday = dayKey(activeTargetDate) === dayKey(now);
    const refTime = isViewingToday
      ? now
      : new Date(
          activeTargetDate.getFullYear(),
          activeTargetDate.getMonth(),
          activeTargetDate.getDate(),
          10,
          0
        );
    return getLiveAstroChronometry(refTime, activeWindows);
  }, [activeWindows, activeDateKey, now.getHours(), now.getMinutes()]);

  const [slotTab, setSlotTab] = useState<'day_chog' | 'night_chog' | 'horas'>(() =>
    liveChronometry.isDaytime ? 'day_chog' : 'night_chog'
  );

  // Persist tasks cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      /* ignore */
    }
  }, [tasks]);

  // ── Built-in Live Focus / Pomodoro & Sadhana Timer + Real Focus Minutes Log ──
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [focusTotalSec, setFocusTotalSec] = useState<number>(24 * 60); // 1 Ghati default
  const [focusRemainingSec, setFocusRemainingSec] = useState<number>(24 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [karmaPulse, setKarmaPulse] = useState(0);

  const [focusSecondsByDay, setFocusSecondsByDay] = useState<Record<string, number>>(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(FOCUS_LOG_KEY);
        if (raw) return JSON.parse(raw) as Record<string, number>;
      }
    } catch {
      /* ignore */
    }
    return {};
  });

  const [dailySankalpaByDay, setDailySankalpaByDay] = useState<Record<string, string>>(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SANKALPA_KEY);
        if (raw) return JSON.parse(raw) as Record<string, string>;
      }
    } catch {
      /* ignore */
    }
    return {};
  });

  const [addingSubtaskForId, setAddingSubtaskForId] = useState<string | null>(null);
  const [inlineSubtaskVal, setInlineSubtaskVal] = useState('');

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const updateDailySankalpa = (val: string) => {
    const k = dayKey(activeTargetDate);
    setDailySankalpaByDay(prev => {
      const next = { ...prev, [k]: val };
      try {
        localStorage.setItem(SANKALPA_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    if (!focusRunning) return;
    const iv = window.setInterval(() => {
      const todayKey = dayKey(new Date());
      setFocusSecondsByDay(prev => {
        const nextVal = (prev[todayKey] || 0) + 1;
        const next = { ...prev, [todayKey]: nextVal };
        if (nextVal % 10 === 0) {
          try {
            localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
        }
        return next;
      });
      setFocusRemainingSec(prev => {
        if (prev <= 1) {
          setFocusRunning(false);
          vedicAlarmAudio.playRingtoneOnce('bell');
          setJustAddedToast(
            language === 'or'
              ? 'ଏକାଗ୍ରତା ଧ୍ୟାନ ସମୟ ପୂର୍ଣ୍ଣ ହେଲା!'
              : language === 'hi'
                ? 'एकाग्रता सत्र पूर्ण हुआ!'
                : 'Focus session completed!'
          );
          setTimeout(() => setJustAddedToast(null), 5000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(iv);
    };
  }, [focusRunning, language]);

  // Persist focus seconds cleanly whenever focus stops
  useEffect(() => {
    if (focusRunning) return;
    try {
      if (typeof localStorage !== 'undefined' && Object.keys(focusSecondsByDay).length > 0) {
        localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(focusSecondsByDay));
      }
    } catch {
      /* ignore */
    }
  }, [focusRunning, focusSecondsByDay]);

  const startFocusDuration = (mins: number, taskId?: string) => {
    const secs = mins * 60;
    if (taskId) setFocusTaskId(taskId);
    setFocusTotalSec(secs);
    setFocusRemainingSec(secs);
    setFocusRunning(true);
  };

  const resetFocusTimer = () => {
    setFocusRunning(false);
    setFocusRemainingSec(focusTotalSec);
  };

  const focusTask = tasks.find(item => item.id === focusTaskId) || null;
  const focusProgressPct =
    focusTotalSec > 0 ? Math.round(((focusTotalSec - focusRemainingSec) / focusTotalSec) * 100) : 0;
  const fmtTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ── Alarm Engine ──
  const [activeAlarmTask, setActiveAlarmTask] = useState<VedicTask | null>(null);
  const triggeredAlarmsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const currentMinKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}_${now.getHours()}:${now.getMinutes()}`;
    for (const task of tasks) {
      const taskAlarmKey = `${task.id}_${currentMinKey}`;
      if (isTaskAlarmDue(task, now) && !triggeredAlarmsRef.current.has(taskAlarmKey)) {
        triggeredAlarmsRef.current.add(taskAlarmKey);
        setActiveAlarmTask(task);
        void vedicAlarmAudio.startAlarmLoop(task.ringtoneId || DEFAULT_RINGTONE_ID, {
          customRingtoneId: task.customRingtoneId,
          customAudioUrl: task.customAudioData,
          loop: true,
        });
        break;
      }
    }
  }, [now, tasks]);

  const dismissAlarm = () => {
    vedicAlarmAudio.stop();
    setActiveAlarmTask(null);
  };

  const snoozeAlarm = (minutes = 5) => {
    if (!activeAlarmTask) return;
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    setTasks(prev =>
      prev.map(item => (item.id === activeAlarmTask.id ? { ...item, snoozeUntil } : item))
    );
    vedicAlarmAudio.stop();
    setActiveAlarmTask(null);
  };

  const completeAlarmTask = () => {
    if (!activeAlarmTask) return;
    setTasks(prev =>
      prev.map(item =>
        item.id === activeAlarmTask.id
          ? toggleTaskCompletionOnDate(item, now, now)
          : item
      )
    );
    vedicAlarmAudio.stop();
    setActiveAlarmTask(null);
  };

  // ── Personal Custom Song Library (IndexedDB — supports up to 50 MB MP3/WAV/M4A!) ──
  const [customSongs, setCustomSongs] = useState<CustomRingtoneMeta[]>([]);
  const [showRingtoneStudio, setShowRingtoneStudio] = useState(false);
  /** If set, Ringtone Studio selection updates that existing task instead of only the creation form */
  const [ringtoneStudioTargetTaskId, setRingtoneStudioTargetTaskId] = useState<string | null>(null);
  const [customRingtoneIdSel, setCustomRingtoneIdSel] = useState<string | undefined>(undefined);
  const [customAudioNameSel, setCustomAudioNameSel] = useState<string | undefined>(undefined);
  const [legacyCustomAudio] = useState<{ name: string; dataUri: string } | null>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_AUDIO_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return null;
  });

  useEffect(() => {
    let active = true;
    void listCustomRingtones().then(rows => {
      if (active) setCustomSongs(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(file.name);
    if (!isAudio) {
      setJustAddedToast(
        L(
          'ଦୟାକରି କେବଳ ଅଡିଓ ଫାଇଲ୍ (MP3, WAV, M4A) ବାଛନ୍ତୁ।',
          'कृपया केवल ऑडियो फ़ाइल (MP3, WAV, M4A) चुनें।',
          'Please select a valid MP3, WAV, M4A, or OGG audio file.'
        )
      );
      setTimeout(() => setJustAddedToast(null), 4000);
      return;
    }

    try {
      const saved = await saveCustomRingtone(file, file.name);
      const meta: CustomRingtoneMeta = {
        id: saved.id,
        name: saved.name,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        durationSec: saved.durationSec,
        clipStartSec: saved.clipStartSec,
        clipEndSec: saved.clipEndSec,
        uploadedAt: saved.uploadedAt,
      };
      setCustomSongs(prev => [meta, ...prev.filter(s => s.id !== saved.id)]);
      const customKey = `custom:${saved.id}`;
      setRingtoneSel(customKey);
      setCustomRingtoneIdSel(saved.id);
      setCustomAudioNameSel(saved.name);
      setPreviewingRingtone(customKey);

      const res = await vedicAlarmAudio.playRingtoneOnce(customKey, {
        customRingtoneId: saved.id,
        customAudioUrl: saved.url,
        clipStartSec: saved.clipStartSec,
        clipEndSec: saved.clipEndSec,
        fadeIn: false,
        onEnded: () => setPreviewingRingtone(prev => (prev === customKey ? null : prev)),
      });

      if (res.ok) {
        setJustAddedToast(
          L(
            `🎵 ଗୀତ ସେଭ୍ ହୋଇ ବାଜୁଛି: ${saved.name}`,
            `🎵 गाना सेव होकर बज रहा है: ${saved.name}`,
            `🎵 Song saved & playing: ${saved.name}`
          )
        );
      } else {
        setPreviewingRingtone(null);
        setJustAddedToast(
          L(
            `🎵 ଗୀତ ସେଭ୍ ହେଲା — ଶୁଣିବା ପାଇଁ ▶ ପ୍ଲେ ବଟନ୍ ଦବାନ୍ତୁ (${saved.name})`,
            `🎵 गाना सेव हो गया — सुनने के लिए ▶ प्ले बटन दबाएँ (${saved.name})`,
            `🎵 Song saved — click ▶ Play to preview (${saved.name})`
          )
        );
      }
      setTimeout(() => setJustAddedToast(null), 4500);
    } catch {
      setJustAddedToast(
        L(
          'ଗୀତ ଅପଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ — ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
          'गाना अपलोड नहीं हो सका — कृपया पुनः प्रयास करें।',
          'Could not save audio file — please try another MP3/WAV file.'
        )
      );
      setTimeout(() => setJustAddedToast(null), 4000);
    }
  };

  // ── Form State ──
  const [newTitle, setNewTitle] = useState('');
  const [energy, setEnergy] = useState<VedicTask['energyAlignment']>('Sattva');
  const [categorySel, setCategorySel] = useState<TaskCategory>('work');
  const [prioritySel, setPrioritySel] = useState<PriorityLevel>('medium');
  const [frequencySel, setFrequencySel] = useState<TaskFrequency>('daily');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [muhurtaSel, setMuhurtaSel] = useState<MuhurtaKey>('any');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState(() => getTodayWindows(new Date()).sunrise);
  const [estimatedMinsSel, setEstimatedMinsSel] = useState<number>(24);
  const [alarmEnabledSel, setAlarmEnabledSel] = useState(true);
  const [ringtoneSel, setRingtoneSel] = useState(DEFAULT_RINGTONE_ID);
  const [tagInput, setTagInput] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewingRingtone, setPreviewingRingtone] = useState<string | null>(null);

  // Filters & Editing
  const [energyFilter, setEnergyFilter] = useState<EnergyFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitleVal, setEditTitleVal] = useState('');
  const [editTimeVal, setEditTimeVal] = useState('');

  const getTaskTitle = (task: VedicTask) =>
    task.titleI18n?.[language] || task.titleI18n?.en || task.title;

  const toggleWeekday = (dayIndex: number) => {
    setSelectedWeekdays(prev =>
      prev.includes(dayIndex)
        ? prev.length > 1
          ? prev.filter(d => d !== dayIndex)
          : prev
        : [...prev, dayIndex].sort()
    );
  };

  const testRingtone = async (
    ringId: string,
    opts?: { previewKey?: string; customRingtoneId?: string; customAudioData?: string }
  ) => {
    const key = opts?.previewKey || ringId;
    if (previewingRingtone === key) {
      vedicAlarmAudio.stop();
      setPreviewingRingtone(null);
      return;
    }

    setPreviewingRingtone(key);
    const resolvedCustomId =
      opts?.customRingtoneId ||
      (ringId.startsWith('custom:') ? ringId.slice('custom:'.length) : undefined) ||
      (ringId === ringtoneSel ? customRingtoneIdSel : undefined);

    const res = await vedicAlarmAudio.playRingtoneOnce(ringId, {
      customRingtoneId: resolvedCustomId,
      customAudioUrl: opts?.customAudioData || (ringId === 'custom' ? legacyCustomAudio?.dataUri : undefined),
      onEnded: () => setPreviewingRingtone(prev => (prev === key ? null : prev)),
    });

    if (!res.ok) {
      setPreviewingRingtone(null);
      setJustAddedToast(
        L(
          'ଅଡିଓ ଚାଲିପାରିଲା ନାହିଁ — ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ ଖୋଲି ପୁଣି ଗୀତ ଅପଲୋଡ୍ କରନ୍ତୁ।',
          'ऑडियो नहीं बज पाया — कृपया रिंगटोन स्टूडियो से गाना फिर चुनें।',
          `Audio could not play: ${res.error || 'Please re-select the song in Ringtone Studio'}`
        )
      );
      setTimeout(() => setJustAddedToast(null), 4000);
    }
  };

  const applyMuhurtaTimeToForm = (key: MuhurtaKey, timeStr: string) => {
    setMuhurtaSel(key);
    setDueTime(timeStr);
    setJustAddedToast(
      `${language === 'or' ? 'ସମୟ ସେଟ୍ ହେଲା:' : language === 'hi' ? 'समय सेट हुआ:' : 'Synced time to'} ${fmtT(timeStr)}`
    );
    setTimeout(() => setJustAddedToast(null), 2500);
  };

  const addTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const titleToUse =
      newTitle.trim() ||
      (language === 'or'
        ? 'ନୂତନ ସାଧନା ଓ କର୍ମ ସଂକଳ୍ପ'
        : language === 'hi'
          ? 'नया साधना व कर्म संकल्प'
          : 'New Focus Task');

    const key = muhurtaSel === 'any' ? suggestMuhurtaKey(energy) : muhurtaSel;
    const label =
      key === 'brahma'
        ? `Brahma (${activeWindows.brahma.start})`
        : key === 'abhijit'
          ? `Abhijit (${activeWindows.abhijit.start})`
          : key === 'vijaya'
            ? `Vijaya (${activeWindows.vijaya.start})`
            : undefined;
    const tags = [
      ...new Set([
        ...tagInput
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
        energy,
      ]),
    ];

    const parsedSubtasks = subtaskDraft
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map((text, i) => ({
        id: `st-${Date.now()}-${i}`,
        text,
        done: false,
      }));

    const newTask: VedicTask = {
      id: Date.now().toString(),
      title: titleToUse,
      completed: false,
      completedDates: [],
      priority: prioritySel,
      category: categorySel,
      energyAlignment: energy,
      frequency: frequencySel,
      weekdays: frequencySel === 'weekly' ? selectedWeekdays : undefined,
      dueDate:
        frequencySel === 'specific_date'
          ? dueDate || dayKey(activeTargetDate)
          : undefined,
      dueTime: dueTime.trim() || undefined,
      estimatedMinutes: estimatedMinsSel,
      muhurtaKey: muhurtaSel,
      auspiciousMuhurtaSuggested: label,
      alarmEnabled: alarmEnabledSel,
      ringtoneId: ringtoneSel,
      customRingtoneId:
        ringtoneSel.startsWith('custom:')
          ? ringtoneSel.slice('custom:'.length)
          : customRingtoneIdSel,
      customAudioName:
        ringtoneSel.startsWith('custom:') || ringtoneSel === 'custom'
          ? customAudioNameSel ||
            customSongs.find(s => s.id === customRingtoneIdSel)?.name ||
            legacyCustomAudio?.name
          : undefined,
      // Never dump huge base64 songs into localStorage (IndexedDB holds the Blob cleanly!)
      customAudioData:
        ringtoneSel === 'custom' && !customRingtoneIdSel
          ? legacyCustomAudio?.dataUri
          : undefined,
      tags,
      subtasks: parsedSubtasks.length > 0 ? parsedSubtasks : undefined,
      createdAt: todayStr(),
    };

    setTasks([newTask, ...tasks]);
    setNewTitle('');
    setTagInput('');
    setSubtaskDraft('');
    setCalendarFilter('all');
    setJustAddedToast(titleToUse);
    setTimeout(() => setJustAddedToast(null), 4000);
  };

  /** One-line add from the "Aaj ke kaam" card: a task for today, alarm only when a time is set. */
  const quickAddTask = (title: string, time?: string) => {
    const task = buildQuickTask({ title, date: now, dueTime: time });
    if (!task) return;
    setTasks(prev => [task, ...prev]);
  };

  /** Tick from the "Aaj ke kaam" card always means today, whatever the list filter shows. */
  const toggleTaskToday = (id: string) => {
    setTasks(prev =>
      prev.map(x => {
        if (x.id !== id) return x;
        if (!isTaskCompletedOnDate(x, now)) setKarmaPulse(p => p + 1);
        return toggleTaskCompletionOnDate(x, now, now);
      })
    );
  };

  const openFullTaskForm = (draftTitle: string) => {
    if (draftTitle) setNewTitle(draftTitle);
    openFoldAndScroll('new');
  };

  const addPreset = (p: SadhanaPreset) => {
    const title = p.title[language] || p.title.en;
    const actualDueTime = resolvePresetDueTime(p, activeWindows);
    const muhurtaLabel =
      p.muhurtaKey === 'brahma'
        ? `Brahma (${activeWindows.brahma.start})`
        : p.muhurtaKey === 'abhijit'
          ? `Abhijit (${activeWindows.abhijit.start})`
          : p.muhurtaKey === 'vijaya'
            ? `Vijaya (${activeWindows.vijaya.start})`
            : undefined;

    const newTask: VedicTask = {
      id: Date.now().toString(),
      title: p.title.en,
      titleI18n: { ...p.title },
      completed: false,
      completedDates: [],
      priority: p.priority,
      category: p.category,
      energyAlignment: p.energy,
      frequency: p.frequency,
      weekdays: p.weekdays ? [...p.weekdays] : undefined,
      dueTime: actualDueTime,
      estimatedMinutes: p.estimatedMinutes,
      muhurtaKey: p.muhurtaKey,
      auspiciousMuhurtaSuggested: muhurtaLabel,
      alarmEnabled: true,
      ringtoneId: p.ringtoneId,
      tags: [...p.tags],
      createdAt: todayStr(),
    };
    setTasks([newTask, ...tasks]);
    setCalendarFilter('all');
    setJustAddedToast(title);
    setTimeout(() => setJustAddedToast(null), 4000);
  };

  const syncAllTasksToRealMuhurtas = () => {
    const win = activeWindows;
    setTasks(prev =>
      prev.map(item => {
        const presetMatch = SADHANA_PRESETS.find(
          p => `real-init-${p.id}` === item.id || item.title === p.title.en
        );
        if (presetMatch) {
          return {
            ...item,
            dueTime: resolvePresetDueTime(presetMatch, win),
            auspiciousMuhurtaSuggested:
              presetMatch.muhurtaKey === 'brahma'
                ? `Brahma (${win.brahma.start})`
                : presetMatch.muhurtaKey === 'abhijit'
                  ? `Abhijit (${win.abhijit.start})`
                  : presetMatch.muhurtaKey === 'vijaya'
                    ? `Vijaya (${win.vijaya.start})`
                    : item.auspiciousMuhurtaSuggested,
          };
        }
        return item;
      })
    );
    setJustAddedToast(
      language === 'or'
        ? 'ଆଜିର ପ୍ରକୃତ ମୁହୂର୍ତ୍ତ ସହ ସମୟ ସମାନ୍ତରାଳ ହେଲା'
        : language === 'hi'
          ? 'आज के वास्तविक मुहूर्त के अनुसार समय सिंक हो गया'
          : 'Synced tasks to today’s real astronomical Muhurtas'
    );
    setTimeout(() => setJustAddedToast(null), 3500);
  };

  const toggleTask = (id: string) => {
    setTasks(prev =>
      prev.map(x => {
        if (x.id !== id) return x;
        const wasDone = isTaskCompletedOnDate(x, activeTargetDate);
        if (!wasDone) setKarmaPulse(p => p + 1);
        return toggleTaskCompletionOnDate(x, activeTargetDate, now);
      })
    );
  };

  const addInlineSubtask = (taskId: string) => {
    const clean = inlineSubtaskVal.trim();
    if (!clean) {
      setAddingSubtaskForId(null);
      return;
    }
    setTasks(prev =>
      prev.map(x =>
        x.id === taskId
          ? {
              ...x,
              subtasks: [
                ...(x.subtasks || []),
                { id: `st-${Date.now()}`, text: clean, done: false },
              ],
            }
          : x
      )
    );
    setInlineSubtaskVal('');
    setAddingSubtaskForId(null);
  };

  const shiftTaskToAuspiciousSlot = (taskId: string, newTime12: string, labelText: string) => {
    setTasks(prev =>
      prev.map(x =>
        x.id === taskId
          ? { ...x, dueTime: newTime12, auspiciousMuhurtaSuggested: `${labelText} (${newTime12})` }
          : x
      )
    );
    setJustAddedToast(
      L(
        `ଶୁଭ ସମୟକୁ ପରିବର୍ତ୍ତିତ: ${labelText} (${fmtT(newTime12)})`,
        `शुभ समय पर स्थानांतरित: ${labelText} (${fmtT(newTime12)})`,
        `Shifted to ${labelText} (${fmtT(newTime12)})`
      )
    );
    setTimeout(() => setJustAddedToast(null), 3500);
  };

  const getSubtaskText = (st: NonNullable<VedicTask['subtasks']>[number]) =>
    st.textI18n?.[language] || LEGACY_SUBTASK_I18N[st.text]?.[language] || st.text;

  const toggleSubtask = (taskId: string, subId: string) => {
    setTasks(prev =>
      prev.map(x =>
        x.id === taskId && x.subtasks
          ? {
              ...x,
              subtasks: x.subtasks.map(st =>
                st.id === subId ? { ...st, done: !st.done } : st
              ),
            }
          : x
      )
    );
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(x => x.id !== id));
  };

  const startEditTask = (task: VedicTask) => {
    setEditingTaskId(task.id);
    setEditTitleVal(getTaskTitle(task));
    setEditTimeVal(task.dueTime || '');
  };

  const saveEditTask = (id: string) => {
    setTasks(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const nextTitle = editTitleVal.trim() || item.title;
        return {
          ...item,
          title: nextTitle,
          titleI18n: undefined,
          dueTime: editTimeVal.trim() || item.dueTime,
        };
      })
    );
    setEditingTaskId(null);
  };

  // ── Filtered Tasks ──
  const visibleTasks = useMemo(() => {
    let list = tasks;

    if (calendarFilter === 'today') {
      list = list.filter(item => isTaskScheduledForDate(item, now));
    } else if (calendarFilter === 'tomorrow') {
      list = list.filter(item => isTaskScheduledForDate(item, activeTargetDate));
    } else if (calendarFilter === 'this_week') {
      list = list.filter(
        item =>
          item.frequency === 'daily' ||
          item.frequency === 'weekly' ||
          item.frequency === 'muhurta_sync' ||
          isTaskScheduledForDate(item, now)
      );
    } else if (calendarFilter === 'custom_date') {
      list = list.filter(item => isTaskScheduledForDate(item, selectedCalendarDate));
    }

    if (categoryFilter !== 'all') {
      list = list.filter(item => (item.category || 'sadhana') === categoryFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        item =>
          getTaskTitle(item).toLowerCase().includes(q) ||
          item.tags.some(tg => tg.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== 'all') {
      list = list.filter(
        item => (statusFilter === 'done') === isTaskCompletedOnDate(item, activeTargetDate)
      );
    }

    if (energyFilter !== 'All') {
      list = list.filter(item => item.energyAlignment === energyFilter);
    }

    return sortTasks(list, activeTargetDate);
  }, [
    tasks,
    calendarFilter,
    categoryFilter,
    searchQuery,
    statusFilter,
    energyFilter,
    now,
    selectedCalendarDate,
    activeTargetDate,
    language,
  ]);

  // ── Real Metrics & 7-Day Karma Completion Analytics ──
  const scheduledForActiveDate = useMemo(
    () =>
      calendarFilter === 'all'
        ? tasks
        : tasks.filter(item => isTaskScheduledForDate(item, activeTargetDate)),
    [tasks, calendarFilter, activeTargetDate]
  );

  const doneCount = scheduledForActiveDate.filter(item =>
    isTaskCompletedOnDate(item, activeTargetDate)
  ).length;
  const totalCount = scheduledForActiveDate.length;
  const pct = totalCount === 0 ? 0 : doneCount / totalCount;

  const streak = useMemo(() => {
    const doneDays: string[] = [];
    for (const item of tasks) {
      if (Array.isArray(item.completedDates)) {
        doneDays.push(...item.completedDates);
      }
      if (item.completed && item.completedAt) {
        doneDays.push(item.completedAt.slice(0, 10));
      }
    }
    return computeStreak(doneDays, now);
  }, [tasks, now]);

  const past7DaysHistory = useMemo(() => {
    const rows: Array<{
      key: string;
      date: Date;
      label: string;
      done: number;
      scheduled: number;
      isToday: boolean;
    }> = [];
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      const scheduled = tasks.filter(item => isTaskScheduledForDate(item, d)).length;
      const done = tasks.filter(
        item => isTaskScheduledForDate(item, d) && isTaskCompletedOnDate(item, d)
      ).length;
      const wd = WEEKDAY_METADATA[d.getDay()];
      rows.push({
        key: dayKey(d),
        date: d,
        label: wd.short[language] || wd.short.en,
        done,
        scheduled,
        isToday: offset === 0,
      });
    }
    return rows;
  }, [tasks, now.getDate(), language]);

  const energyCounts = useMemo(
    () => ({
      Sattva: scheduledForActiveDate.filter(
        x => x.energyAlignment === 'Sattva' && !isTaskCompletedOnDate(x, activeTargetDate)
      ).length,
      Rajas: scheduledForActiveDate.filter(
        x => x.energyAlignment === 'Rajas' && !isTaskCompletedOnDate(x, activeTargetDate)
      ).length,
      Tamas: scheduledForActiveDate.filter(
        x => x.energyAlignment === 'Tamas' && !isTaskCompletedOnDate(x, activeTargetDate)
      ).length,
    }),
    [scheduledForActiveDate, activeTargetDate]
  );

  // Real per-Guna completion % for the Multi-Ring Karma Telemetry Cockpit
  const gunaRingMetrics = useMemo(() => {
    const calc = (g: VedicTask['energyAlignment']) => {
      const all = scheduledForActiveDate.filter(x => x.energyAlignment === g);
      const done = all.filter(x => isTaskCompletedOnDate(x, activeTargetDate)).length;
      return {
        done,
        total: all.length,
        pct: all.length === 0 ? 0 : Math.round((done / all.length) * 100),
      };
    };
    return {
      Sattva: calc('Sattva'),
      Rajas: calc('Rajas'),
      Tamas: calc('Tamas'),
    };
  }, [scheduledForActiveDate, activeTargetDate]);

  const focusMinutesActiveDay = Math.floor(
    (focusSecondsByDay[dayKey(activeTargetDate)] || 0) / 60
  );

  const formTimeSafety = useMemo(
    () => evaluateTaskTimeSafety(dueTime, activeWindows, activeChronometry),
    [dueTime, activeWindows, activeChronometry]
  );

  // ── 7-Day Real Ephemeris Calendar Strip ──
  const next7DayCards = useMemo(() => {
    const cards = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const panchanga = getDayPanchangaSummary(d, i === 0);
      const scheduled = tasks.filter(item => isTaskScheduledForDate(item, d));
      const done = scheduled.filter(item => isTaskCompletedOnDate(item, d)).length;
      cards.push({
        date: d,
        idx: i,
        panchanga,
        doneCount: done,
        scheduledCount: scheduled.length,
      });
    }
    return cards;
  }, [
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    locationVersion,
    tasks,
  ]);

  // ── "Aaj ke kaam" (always today, independent of the list filters below) ──
  const todayAgenda = useMemo(
    () => buildTodayAgenda(tasks, now),
    [tasks, now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()]
  );
  const todayProgress = useMemo(() => computeTodayProgress(todayAgenda, now), [todayAgenda]);

  const formatCountdown = (mins: number): string => {
    if (mins < 60) return `${fmtN(mins)} ${t('ms_td_min_short')}`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0
      ? `${fmtN(h)} ${t('ms_td_hr_short')}`
      : `${fmtN(h)} ${t('ms_td_hr_short')} ${fmtN(m)} ${t('ms_td_min_short')}`;
  };

  return (
    <div className="space-y-3 sm:space-y-4 animate-fade-in pb-16">
      {/* ═══ INTERACTIVE MODALS ═══ */}
      {showTimePicker && (
        <VedicTimePickerModal
          initialTime={dueTime}
          onConfirm={tStr => setDueTime(tStr)}
          onClose={() => setShowTimePicker(false)}
        />
      )}

      {showDatePicker && (
        <VedicDatePickerModal
          initialDate={dueDate || todayStr()}
          onConfirm={dStr => {
            setDueDate(dStr);
            setFrequencySel('specific_date');
          }}
          onClose={() => setShowDatePicker(false)}
        />
      )}

      <VedicRingtoneStudioModal
        isOpen={showRingtoneStudio}
        activeRingtoneId={
          ringtoneStudioTargetTaskId
            ? tasks.find(x => x.id === ringtoneStudioTargetTaskId)?.ringtoneId || DEFAULT_RINGTONE_ID
            : ringtoneSel
        }
        activeCustomRingtoneId={
          ringtoneStudioTargetTaskId
            ? tasks.find(x => x.id === ringtoneStudioTargetTaskId)?.customRingtoneId
            : customRingtoneIdSel
        }
        customSongs={customSongs}
        onCustomSongsChange={setCustomSongs}
        onSelect={sel => {
          if (ringtoneStudioTargetTaskId) {
            setTasks(prev =>
              prev.map(item =>
                item.id === ringtoneStudioTargetTaskId
                  ? {
                      ...item,
                      alarmEnabled: true,
                      ringtoneId: sel.ringtoneId,
                      customRingtoneId: sel.customRingtoneId,
                      customAudioName: sel.customAudioName,
                      customAudioData: undefined,
                    }
                  : item
              )
            );
            setRingtoneStudioTargetTaskId(null);
          } else {
            setRingtoneSel(sel.ringtoneId);
            setCustomRingtoneIdSel(sel.customRingtoneId);
            setCustomAudioNameSel(sel.customAudioName);
          }
        }}
        onClose={() => {
          setShowRingtoneStudio(false);
          setRingtoneStudioTargetTaskId(null);
        }}
      />

      {/* ═══ 3D RINGING ALARM MODAL ═══ */}
      {activeAlarmTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-cosmic-900 via-cosmic-950 to-black border-2 border-cosmic-gold p-6 sm:p-8 shadow-[0_0_80px_rgba(245,158,11,0.45)] text-center">
            <div className="relative mx-auto w-20 h-20 mb-3 grid place-items-center text-5xl animate-bounce">
              🔔
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cosmic-gold/20 border border-cosmic-gold/40 text-cosmic-gold text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('alarm_ringing')}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-white mb-1">
              {getTaskTitle(activeAlarmTask)}
            </h3>
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-300 mt-2 mb-6">
              <span className="flex items-center gap-1 text-cosmic-gold font-mono">
                <Clock className="w-3.5 h-3.5" /> {fmtT(activeAlarmTask.dueTime)}
              </span>
              <span>•</span>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                {activeAlarmTask.energyAlignment}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={completeAlarmTask}
                className="col-span-1 sm:col-span-3 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm shadow-lg hover:brightness-110 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {t('alarm_done')}
              </button>
              <button
                type="button"
                onClick={() => snoozeAlarm(5)}
                className="py-2.5 rounded-2xl bg-cosmic-800/80 hover:bg-cosmic-800 border border-cosmic-gold/40 text-cosmic-gold font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Timer className="w-3.5 h-3.5" />
                {t('alarm_snooze')}
              </button>
              <button
                type="button"
                onClick={dismissAlarm}
                className="sm:col-span-2 py-2.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <BellOff className="w-3.5 h-3.5" />
                {t('alarm_dismiss')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TOAST NOTIFICATION ═══ */}
      {justAddedToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/60 text-emerald-200 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{justAddedToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setJustAddedToast(null)}
            className="text-xs text-emerald-300 hover:text-white underline"
          >
            OK
          </button>
        </div>
      )}

      {/* ═══ AAJ KE KAAM: today's list + one-line add (phone-first top of the page) ═══ */}
      <TodoTodayCard
        now={now}
        agenda={todayAgenda}
        progress={todayProgress}
        streak={streak}
        upcoming={upcoming}
        windows={liveWindows}
        chronometry={liveChronometry}
        getTitle={getTaskTitle}
        onToggle={toggleTaskToday}
        onQuickAdd={quickAddTask}
        onOpenFullForm={openFullTaskForm}
        onOpenAll={() => openFoldAndScroll('all')}
      />

      {/* ═══ 3D VEDIC WATCH: always visible, right under Aaj ke kaam (dark stage in light themes) ═══ */}
      <div className="dj-stage">
      <VedicWatch3D
        now={now}
        windows={liveWindows}
        status={status}
        panchanga={livePanchanga}
        chronometry={liveChronometry}
        activeStateEn={activeStateEn}
        onOpenViralCard={() => setShowViralMuhurtaCard(true)}
        compact
      />
      </div>

      <ViralMuhurtaCardModal
        open={showViralMuhurtaCard}
        onClose={() => setShowViralMuhurtaCard(false)}
        windows={liveWindows}
        panchanga={livePanchanga}
        chronometry={liveChronometry}
        dateLabel={dayKey(now)}
      />


      {/* ═══ PLANNER TOOLS: one 3D tile each; a tap opens the tool on its own full screen ═══ */}
      <nav
        data-testid="todo-tool-grid"
        aria-label={L('ପ୍ଲାନର୍ ସାଧନ', 'प्लानर के साधन', 'Planner tools')}
        className="flex flex-wrap justify-center gap-2"
      >
      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="all"
        tileLabel={L('ସବୁ କାମ', 'सारे काम', 'All tasks')}
        icon={<CheckSquare className="w-5 h-5" />}
        title={L('ସବୁ କାମ, ଖୋଜ ଓ ଫିଲ୍ଟର', 'सारे काम, खोज व फ़िल्टर', 'All tasks, search & filters')}
        hint={L('୭ ଦିନ, ସଂପାଦନ, ଉପ-କାମ', '7 दिन, बदलाव, उप-काम', '7 days, edit, sub-tasks')}
        badge={`${fmtN(tasks.length)}`}
        open={!!openFolds['all']}
        onOpenChange={o => setFold('all', o)}
      >
      {/* ═══ 3. LIVE 7-DAY REAL PANCHANGA & TASK NAVIGATOR (CALENDAR STRIP) ═══ */}
      <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-cosmic-gold" />
            <div>
              <h3 className="text-base sm:text-lg font-bold font-serif text-slate-100">
                {language === 'or'
                  ? '୭-ଦିନିଆ ପ୍ରକୃତ ପଞ୍ଜିକା ଓ କାର୍ଯ୍ୟ ସୂଚୀ'
                  : language === 'hi'
                    ? '7-दिवसीय वास्तविक पंचांग व कार्य योजना'
                    : '7-Day Real Panchanga & Task Navigator'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {language === 'or'
                  ? 'ପ୍ରତି ଦିନର ପ୍ରକୃତ ତିଥି, ନକ୍ଷତ୍ର, ସୂର୍ଯ୍ୟୋଦୟ ଓ କାର୍ଯ୍ୟ ସଂଖ୍ୟା'
                  : language === 'hi'
                    ? 'प्रत्येक दिन की वास्तविक तिथि, नक्षत्र, सूर्योदय व कार्य संख्या'
                    : 'Live Surya Siddhanta Tithi, Nakshatra, Sunrise & daily completion progress'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-cosmic-950/80 p-1 rounded-2xl border border-white/10 text-xs">
            {(
              [
                { key: 'all' as const, label: t('cal_all') },
                { key: 'today' as const, label: t('cal_today') },
                { key: 'tomorrow' as const, label: t('cal_tomorrow') },
                { key: 'this_week' as const, label: t('cal_this_week') },
              ]
            ).map(f => (
              <button
                key={f.key}
                type="button"
                onClick={() => setCalendarFilter(f.key)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  calendarFilter === f.key
                    ? 'bg-cosmic-gold text-cosmic-950 shadow-md shadow-cosmic-gold/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Phone: one swipeable row of 7 days (no tall 2-column stack); wider screens: grid */}
        <div data-testid="todo-week-strip" className="-mx-1 flex gap-2 overflow-x-auto snap-x px-1 pt-2.5 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {next7DayCards.map(({ date: d, idx, panchanga, doneCount: dDone, scheduledCount: dTotal }) => {
            const isToday = idx === 0;
            const isSelected =
              (isToday && calendarFilter === 'today') ||
              (idx === 1 && calendarFilter === 'tomorrow') ||
              (calendarFilter === 'custom_date' && dayKey(d) === dayKey(selectedCalendarDate));
            const weekday = WEEKDAY_METADATA[d.getDay()];

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedCalendarDate(d);
                  setCalendarFilter(isToday ? 'today' : 'custom_date');
                }}
                className={`relative shrink-0 w-[7.5rem] snap-start sm:w-auto rounded-2xl p-3 text-center border transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-gradient-to-b from-cosmic-gold/20 to-cosmic-gold/5 border-cosmic-gold text-cosmic-gold shadow-lg shadow-cosmic-gold/15'
                    : 'bg-cosmic-950/55 border-white/10 text-slate-300 hover:border-cosmic-gold/35'
                }`}
              >
                {isToday && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-cosmic-gold text-cosmic-950 text-[9px] font-black uppercase tracking-wider">
                    {t('cal_today')}
                  </span>
                )}
                <div className="text-[11px] font-medium text-slate-400 mt-1">
                  {weekday.short[language] || weekday.short.en}
                </div>
                <div className="text-xl font-extrabold font-serif mt-0.5">
                  {formatNumber(d.getDate())}
                </div>
                <div className="text-[10px] font-semibold text-cosmic-gold truncate mt-0.5">
                  {panchanga.shortTithi[language] || panchanga.shortTithi.en}
                </div>
                <div className="text-[9px] text-sky-300/90 truncate">
                  ★ {panchanga.nakshatraLabel[language] || panchanga.nakshatraLabel.en}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[0.6875rem] font-mono whitespace-nowrap">
                  <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300">
                    ☀️ {fmtT(panchanga.sunrise).replace(/\s*(AM|ପୂର୍ବାହ୍ନ|पूर्वाह्न)/, '')}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      dTotal > 0 && dDone === dTotal
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-cosmic-gold/15 text-cosmic-gold'
                    }`}
                  >
                    {fmtN(dDone)}/{fmtN(dTotal)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ═══ 8. DAILY SANKALPA + SEARCH, FILTERS & WORLD-CLASS TASK WORKLIST ═══ */}
      <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise">
        {/* Daily Sankalpa (Intention) Strip — Persisted Per Date in localStorage */}
        <div className="mb-4 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
            <BookmarkCheck className="w-4 h-4" />
            <span>{L('ଆଜିର ମୁଖ୍ୟ ସଂକଳ୍ପ:', 'आज का मुख्य संकल्प:', 'Today’s Sankalpa:')}</span>
          </div>
          <input
            type="text"
            value={dailySankalpaByDay[dayKey(activeTargetDate)] || ''}
            onChange={e => updateDailySankalpa(e.target.value)}
            placeholder={L(
              'ଆଜିର ଏକ ପ୍ରମୁଖ ଲକ୍ଷ୍ୟ କିମ୍ବା ଶୁଭ ସଂକଳ୍ପ ଲେଖନ୍ତୁ...',
              'आज का एक प्रमुख लक्ष्य या शुभ संकल्प लिखें...',
              'Write your #1 guiding intention for today...'
            )}
            className="flex-1 bg-transparent text-xs sm:text-sm text-amber-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <CheckSquare className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-extrabold text-slate-100">
              {L(
                'ସାଧନା ଓ ଦୈନନ୍ଦିନ କର୍ତ୍ତବ୍ୟ ସୂଚୀ',
                'साधना व दैनिक कर्तव्य सूची',
                'All-Day Tasks & Sankalpa List'
              )}
              <span className="ml-2 text-xs font-bold text-amber-300">
                ({fmtN(visibleTasks.length)})
              </span>
            </h3>
            {tasks.length > 0 && (
              <button
                type="button"
                data-testid="todo-clear-starter-btn"
                onClick={() => setTasks([])}
                className="ml-1 px-2.5 py-1 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-400/30 text-[10.5px] font-bold text-rose-200 cursor-pointer transition"
              >
                {L('✕ ସୂଚୀ ଖାଲି କରନ୍ତୁ', '✕ सूची साफ़ करें', '✕ Clear List')}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box */}
            <div className="relative flex-1 sm:flex-initial sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={L('କାର୍ଯ୍ୟ ଖୋଜନ୍ତୁ...', 'कार्य खोजें...', 'Search tasks...')}
                className="w-full bg-cosmic-950 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Status Filter (100% Localized) */}
            <div className="flex items-center gap-1 bg-cosmic-950 p-1 rounded-xl border border-white/10 text-xs">
              {(
                [
                  { id: 'all' as StatusFilter, label: L('ସବୁ', 'सभी', 'All') },
                  { id: 'open' as StatusFilter, label: L('ବାକି', 'बाकी', 'Open') },
                  { id: 'done' as StatusFilter, label: L('ସମ୍ପୂର୍ଣ୍ଣ', 'पूर्ण', 'Done') },
                ]
              ).map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    statusFilter === s.id
                      ? 'bg-amber-400 text-cosmic-950'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Energy Filter (100% Localized) */}
            <div className="flex items-center gap-1 bg-cosmic-950 p-1 rounded-xl border border-white/10 text-xs">
              {(
                [
                  { id: 'All' as EnergyFilter, label: L('ସବୁ', 'सभी', 'All') },
                  { id: 'Sattva' as EnergyFilter, label: L('ସତ୍ତ୍ୱ', 'सत्त्व', 'Sattva') },
                  { id: 'Rajas' as EnergyFilter, label: L('ରଜଃ', 'रजः', 'Rajas') },
                  { id: 'Tamas' as EnergyFilter, label: L('ତମଃ', 'तमः', 'Tamas') },
                ]
              ).map(e => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setEnergyFilter(e.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    energyFilter === e.id
                      ? 'bg-amber-400 text-cosmic-950'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-amber-400 text-cosmic-950 border-amber-400'
                : 'bg-cosmic-950/60 border-white/10 text-slate-300 hover:border-amber-400/40'
            }`}
          >
            {L('ସମସ୍ତ ବର୍ଗ', 'सभी श्रेणियाँ', 'All Categories')}
          </button>
          {(Object.keys(CATEGORY_META) as TaskCategory[]).map(catKey => {
            const meta = CATEGORY_META[catKey];
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategoryFilter(catKey)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                  categoryFilter === catKey
                    ? 'bg-amber-400 text-cosmic-950 border-amber-400'
                    : 'bg-cosmic-950/60 border-white/10 text-slate-300 hover:border-amber-400/40'
                }`}
              >
                {meta.icon}
                <span>{meta.label[language] || meta.label.en}</span>
              </button>
            );
          })}
        </div>

        {/* Task Cards */}
        {visibleTasks.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-cosmic-950/40 border border-white/5">
            <Sparkles className="w-9 h-9 text-amber-400/40 mx-auto mb-2" />
            <p className="text-sm text-slate-400 font-medium">
              {L(
                'ଏହି ଫିଲ୍ଟରରେ କୌଣସି କାର୍ଯ୍ୟ ନାହିଁ।',
                'इस चयन में कोई कार्य नहीं है।',
                'No tasks match this filter.'
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map(task => {
              const ringtone = getBuiltinRingtone(task.ringtoneId);
              const isCustom =
                !!task.customRingtoneId ||
                task.ringtoneId === 'custom' ||
                (task.ringtoneId || '').startsWith('custom:');
              const isTaskPlaying = previewingRingtone === `task:${task.id}`;
              const isDone = isTaskCompletedOnDate(task, activeTargetDate);
              const cat = CATEGORY_META[task.category || 'sadhana'];
              const isEditing = editingTaskId === task.id;
              const timeSafety = evaluateTaskTimeSafety(
                task.dueTime,
                activeWindows,
                activeChronometry
              );
              const gunaLabel =
                task.energyAlignment === 'Sattva'
                  ? L('ସତ୍ତ୍ୱ', 'सत्त्व', 'Sattva')
                  : task.energyAlignment === 'Rajas'
                    ? L('ରଜଃ', 'रजः', 'Rajas')
                    : L('ତମଃ', 'तमः', 'Tamas');

              return (
                <div
                  key={task.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                    isDone
                      ? 'bg-cosmic-950/40 border-white/5 opacity-65'
                      : timeSafety?.level === 'caution'
                        ? 'bg-rose-950/15 border-rose-400/35 hover:border-rose-400/60 shadow-sm'
                        : 'bg-white/[0.025] border-white/10 hover:border-amber-400/45 shadow-sm'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1 w-full">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className={`w-6 h-6 rounded-lg border grid place-items-center mt-0.5 transition-all shrink-0 cursor-pointer ${
                          isDone
                            ? 'bg-emerald-500 border-emerald-400 text-cosmic-950 shadow-sm shadow-emerald-500/40'
                            : 'border-slate-600 hover:border-amber-400 text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editTitleVal}
                              onChange={e => setEditTitleVal(e.target.value)}
                              className="flex-1 min-w-[180px] bg-cosmic-900 border border-amber-400/50 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editTimeVal}
                              onChange={e => setEditTimeVal(e.target.value)}
                              placeholder="06:00 AM"
                              className="w-28 bg-cosmic-900 border border-amber-400/50 rounded-lg px-2 py-1 text-xs font-mono text-amber-300 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveEditTask(task.id)}
                              className="p-1.5 rounded-lg bg-emerald-500 text-cosmic-950 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTaskId(null)}
                              className="p-1.5 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-bold ${
                                isDone ? 'line-through text-slate-400' : 'text-slate-100'
                              }`}
                            >
                              {getTaskTitle(task)}
                            </span>

                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${cat.badge}`}
                            >
                              {cat.icon}
                              {cat.label[language] || cat.label.en}
                            </span>

                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/5 border border-white/10 text-slate-300">
                              {task.frequency === 'daily'
                                ? L('🔄 ଦୈନିକ', '🔄 दैनिक', '🔄 Daily')
                                : task.frequency === 'weekly'
                                  ? `📅 ${
                                      task.weekdays
                                        ?.map(
                                          w =>
                                            WEEKDAY_METADATA[w]?.short[language] ||
                                            WEEKDAY_METADATA[w]?.short.en
                                        )
                                        .join(', ') || L('ସାପ୍ତାହିକ', 'साप्ताहिक', 'Weekly')
                                    }`
                                  : task.frequency === 'specific_date'
                                    ? `🗓️ ${task.dueDate || L('ଥରେ ମାତ୍ର', 'एक बार', 'One-Time')}`
                                    : L('☀️ ମୁହୂର୍ତ୍ତ-ସିଙ୍କ୍', '☀️ मुहूर्त-सिंक', '☀️ Muhurta-Sync')}
                            </span>

                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                task.energyAlignment === 'Sattva'
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : task.energyAlignment === 'Rajas'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-violet-500/20 text-violet-300'
                              }`}
                            >
                              {gunaLabel}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400 mt-1.5">
                          {task.dueTime && (
                            <div className="flex items-center gap-1 text-amber-300 font-mono font-semibold">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{fmtT(task.dueTime)}</span>
                            </div>
                          )}

                          {/* Real-Time Astronomical Muhurta Safety Indicator per Task */}
                          {!isDone && timeSafety && timeSafety.level !== 'neutral' && (
                            <div
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                timeSafety.level === 'caution'
                                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                                  : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                              }`}
                            >
                              {timeSafety.level === 'caution' ? (
                                <AlertTriangle className="w-3 h-3 text-rose-400" />
                              ) : (
                                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                              )}
                              <span>{timeSafety.label[language]}</span>
                              {timeSafety.level === 'caution' &&
                                timeSafety.suggestedTime12 &&
                                timeSafety.suggestedLabel && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      shiftTaskToAuspiciousSlot(
                                        task.id,
                                        timeSafety.suggestedTime12!,
                                        timeSafety.suggestedLabel![language]
                                      )
                                    }
                                    className="ml-1 px-1.5 py-0.2 rounded bg-emerald-400 text-cosmic-950 font-black hover:bg-emerald-300 transition-colors cursor-pointer"
                                  >
                                    {L('ଶୁଭ ସମୟ', 'शुभ समय', 'Auto-Shift')}
                                  </button>
                                )}
                            </div>
                          )}

                          {task.estimatedMinutes && (
                            <span className="text-[11px] text-sky-300 font-mono">
                              ⏱ {fmtN(task.estimatedMinutes)} {t('ms_td_min_short')}
                            </span>
                          )}

                          {task.alarmEnabled && (
                            <button
                              type="button"
                              onClick={() => {
                                setRingtoneStudioTargetTaskId(task.id);
                                setShowRingtoneStudio(true);
                              }}
                              className="flex items-center gap-1.5 text-slate-200 bg-cosmic-900/85 hover:bg-cosmic-800 px-2 py-0.5 rounded-lg border border-white/10 hover:border-amber-400/50 text-[11px] transition-colors cursor-pointer"
                              title={L(
                                'କ୍ଲିକ୍ କରି ଏହି କାର୍ଯ୍ୟର ରିଙ୍ଗଟୋନ୍ ବଦଳାନ୍ତୁ',
                                'क्लिक करके इस कार्य की रिंगटोन बदलें',
                                'Click to change ringtone for this task'
                              )}
                            >
                              {isCustom ? (
                                <Music className="w-3 h-3 text-emerald-400 shrink-0" />
                              ) : (
                                <span style={{ color: ringtone.color }}>
                                  <RingtoneVectorIcon iconKey={ringtone.iconKey} className="w-3 h-3" />
                                </span>
                              )}
                              <span className="max-w-[170px] truncate">
                                {isCustom
                                  ? task.customAudioName || L('ନିଜସ୍ୱ ଗୀତ', 'कस्टम गाना', 'My Song')
                                  : ringtone.name[language] || ringtone.name.en}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => startFocusDuration(task.estimatedMinutes || 24, task.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title={L('ଏକାଗ୍ରତା ଟାଇମର୍ ଆରମ୍ଭ କରନ୍ତୁ', 'फोकस टाइमर शुरू करें', 'Launch Focus Timer')}
                      >
                        <Play className="w-3 h-3" />
                        <span>{L('ଫୋକସ୍', 'फोकस', 'Focus')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAddingSubtaskForId(prev => (prev === task.id ? null : task.id));
                          setInlineSubtaskVal('');
                        }}
                        className="p-2 rounded-xl bg-cosmic-900 hover:bg-cosmic-800 border border-white/10 text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                        title={L('ଉପ-କାର୍ଯ୍ୟ ଯୋଡ଼ନ୍ତୁ', 'उप-कार्य जोड़ें', 'Add Subtask')}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditTask(task)}
                        className="p-2 rounded-xl bg-cosmic-900 hover:bg-cosmic-800 border border-white/10 text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                        title={L('ସମ୍ପାଦନା କରନ୍ତୁ', 'संपादित करें', 'Edit task')}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {task.alarmEnabled && (
                        <button
                          type="button"
                          onClick={() =>
                            void testRingtone(task.ringtoneId || DEFAULT_RINGTONE_ID, {
                              previewKey: `task:${task.id}`,
                              customRingtoneId: task.customRingtoneId,
                              customAudioData: task.customAudioData,
                            })
                          }
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isTaskPlaying
                              ? 'bg-emerald-400 text-cosmic-950 border-emerald-300 shadow-md shadow-emerald-500/30'
                              : 'bg-cosmic-900 hover:bg-cosmic-800 border-white/10 text-slate-300 hover:text-amber-300'
                          }`}
                          title={isTaskPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop') : t('ringtone_preview')}
                        >
                          {isTaskPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 transition-colors cursor-pointer"
                        title={L('ବିଲୋପ କରନ୍ତୁ', 'हटाएँ', 'Delete task')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Subtasks Checklist + Inline Add Input */}
                  {((task.subtasks && task.subtasks.length > 0) || addingSubtaskForId === task.id) && (
                    <div className="pl-9 pt-2 border-t border-white/5 flex flex-wrap items-center gap-2">
                      {task.subtasks?.map(st => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleSubtask(task.id, st.id)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
                            st.done
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 line-through'
                              : 'bg-cosmic-900/60 border-white/10 text-slate-300 hover:border-amber-400/40'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>{getSubtaskText(st)}</span>
                        </button>
                      ))}

                      {addingSubtaskForId === task.id && (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="text"
                            value={inlineSubtaskVal}
                            onChange={e => setInlineSubtaskVal(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addInlineSubtask(task.id);
                              } else if (e.key === 'Escape') {
                                setAddingSubtaskForId(null);
                              }
                            }}
                            placeholder={L('ନୂଆ ପଦକ୍ଷେପ...', 'नया चरण...', 'New step...')}
                            autoFocus
                            className="bg-cosmic-950 border border-amber-400/50 rounded-lg px-2.5 py-1 text-[11px] text-white focus:outline-none w-40"
                          />
                          <button
                            type="button"
                            onClick={() => addInlineSubtask(task.id)}
                            className="px-2 py-1 rounded-lg bg-amber-400 text-cosmic-950 text-[10.5px] font-black cursor-pointer"
                          >
                            {L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="shubh"
        tileLabel={L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good times')}
        icon={<Sunrise className="w-5 h-5" />}
        title={L('ଆଜିର ଶୁଭ ସମୟ', 'आज के शुभ समय', 'Good times today')}
        hint={L('ମୁହୂର୍ତ୍ତ, ଚୌଘଡ଼ିଆ, ହୋରା, ଦିଶାଶୂଳ', 'मुहूर्त, चौघड़िया, होरा, दिशाशूल', 'Muhurta, Choghadiya, Hora, Dishashool')}
        open={!!openFolds['shubh']}
        onOpenChange={o => setFold('shubh', o)}
      >
      {/* ═══ 2. REAL ASTRONOMICAL MUHURTA RADAR + 8-SLOT CHOGHADIYA TIMELINE ═══ */}
      <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cosmic-gold to-cosmic-saffron text-cosmic-950 grid place-items-center shadow-lg shrink-0">
              <Sunrise className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold font-serif bg-gradient-to-r from-cosmic-gold via-yellow-200 to-cosmic-saffron bg-clip-text text-transparent">
                  {t('ms_td_schedule')}
                </h3>
                <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-cosmic-gold/15 border border-cosmic-gold/30 text-cosmic-gold font-semibold">
                  {shortDateLabel(activeTargetDate)}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t('ms_td_schedule_sub')} •{' '}
                {language === 'or'
                  ? 'କୌଣସି ଶୁଭ ମୁହୂର୍ତ୍ତରେ କ୍ଲିକ୍ କରି କାର୍ଯ୍ୟ ସମୟ ସେଟ୍ କରନ୍ତୁ'
                  : language === 'hi'
                    ? 'किसी भी शुभ मुहूर्त पर क्लिक कर कार्य का समय सेट करें'
                    : 'Click any auspicious slot below to apply its exact real time'}
              </p>
            </div>
          </div>

          {/* All-India 36-State & 778-District Selector + Next Auspicious Countdown */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5 bg-cosmic-950 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-cosmic-gold shrink-0" />
              <select
                aria-label="Indian State or UT"
                data-testid="todo-state-select"
                value={activeStateEn}
                onChange={e => handleStateChange(e.target.value)}
                className="bg-transparent text-cosmic-gold font-bold focus:outline-none cursor-pointer max-w-[155px] truncate"
              >
                {Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).map(stEn => {
                  const stTri = getStateTrilingualName(stEn);
                  return (
                    <option key={stEn} value={stEn} className="bg-cosmic-950 text-slate-100">
                      {stTri[language] || stTri.en}
                    </option>
                  );
                })}
              </select>
              <span className="text-slate-600">•</span>
              <select
                aria-label="District"
                data-testid="todo-district-select"
                value={activeDistrictEn}
                onChange={e => handleDistrictChange(e.target.value)}
                className="bg-transparent text-amber-200 font-semibold focus:outline-none cursor-pointer max-w-[155px] truncate"
              >
                {stateDistricts.map(d => (
                  <option key={d.en} value={d.en} className="bg-cosmic-950 text-slate-100">
                    {language === 'or' ? d.or : language === 'hi' ? d.hi : d.en}
                  </option>
                ))}
              </select>
            </div>

            {upcoming && (
              <div className="hidden xl:flex items-center gap-2 bg-cosmic-gold/10 border border-cosmic-gold/30 rounded-xl px-3 py-1.5 text-xs text-cosmic-gold">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>
                  {t('ms_td_next')}{' '}
                  <b>
                    {upcoming.name === 'brahma'
                      ? t('brahma_muhurta')
                      : upcoming.name === 'vijaya'
                        ? language === 'or'
                          ? 'ବିଜୟ ମୁହୂର୍ତ୍ତ'
                          : language === 'hi'
                            ? 'विजय मुहूर्त'
                            : 'Vijaya Muhurta'
                        : t('abhijit')}
                  </b>{' '}
                  ({fmtT(upcoming.start)}) · {formatCountdown(upcoming.startsInMin)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 8 Real Muhurta Cards (Clickable to sync time!) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {(
            [
              {
                icon: <Sunrise className="w-3.5 h-3.5" />,
                label: t('sunrise'),
                time: activeWindows.sunrise,
                tone: 'text-amber-300',
                clickKey: 'any' as MuhurtaKey,
                clickTime: activeWindows.sunrise,
              },
              {
                icon: <Sparkles className="w-3.5 h-3.5" />,
                label: t('brahma_muhurta'),
                time: `${activeWindows.brahma.start}–${activeWindows.brahma.end}`,
                tone: 'text-emerald-300',
                clickKey: 'brahma' as MuhurtaKey,
                clickTime: activeWindows.brahma.start,
              },
              {
                icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                label: t('abhijit'),
                time: activeWindows.abhijit.isAuspicious
                  ? `${activeWindows.abhijit.start}–${activeWindows.abhijit.end}`
                  : t('ms_td_avoid'),
                tone: activeWindows.abhijit.isAuspicious ? 'text-emerald-300' : 'text-slate-500',
                clickKey: activeWindows.abhijit.isAuspicious ? ('abhijit' as MuhurtaKey) : undefined,
                clickTime: activeWindows.abhijit.start,
              },
              {
                icon: <Target className="w-3.5 h-3.5" />,
                label:
                  language === 'or'
                    ? 'ବିଜୟ ମୁହୂର୍ତ୍ତ'
                    : language === 'hi'
                      ? 'विजय मुहूर्त'
                      : 'Vijaya',
                time: `${activeWindows.vijaya.start}–${activeWindows.vijaya.end}`,
                tone: 'text-sky-300',
                clickKey: 'vijaya' as MuhurtaKey,
                clickTime: activeWindows.vijaya.start,
              },
              {
                icon: <BellOff className="w-3.5 h-3.5" />,
                label: t('rahu_kaal'),
                time: `${activeWindows.rahu.start}–${activeWindows.rahu.end}`,
                tone: 'text-rose-300',
              },
              {
                icon: <Timer className="w-3.5 h-3.5" />,
                label: t('yamaganda'),
                time: `${activeWindows.yamaganda.start}–${activeWindows.yamaganda.end}`,
                tone: 'text-rose-300',
              },
              {
                icon: <Clock className="w-3.5 h-3.5" />,
                label: t('gulika'),
                time: `${activeWindows.gulika.start}–${activeWindows.gulika.end}`,
                tone: 'text-slate-300',
              },
              {
                icon: <Sunset className="w-3.5 h-3.5" />,
                label:
                  language === 'or'
                    ? 'ଗୋଧୂଳି / ସୂର୍ଯ୍ୟାସ୍ତ'
                    : language === 'hi'
                      ? 'गोधूलि / सूर्यास्त'
                      : 'Sunset / Godhuli',
                time: activeWindows.sunset,
                tone: 'text-amber-300',
                clickKey: 'any' as MuhurtaKey,
                clickTime: activeWindows.sunset,
              },
            ] as Array<{
              icon: React.ReactNode;
              label: string;
              time: string;
              tone: string;
              clickKey?: MuhurtaKey;
              clickTime?: string;
            }>
          ).map((w, i) => (
            <button
              key={i}
              type="button"
              disabled={!w.clickKey || !w.clickTime}
              onClick={() => w.clickKey && w.clickTime && applyMuhurtaTimeToForm(w.clickKey, w.clickTime)}
              className={`text-left rounded-2xl border border-white/10 bg-cosmic-950/65 p-2.5 transition-all ${
                w.clickKey
                  ? 'hover:border-cosmic-gold/60 hover:bg-cosmic-900 cursor-pointer active:scale-95'
                  : 'opacity-85 cursor-default'
              }`}
            >
              <div className={`flex items-center gap-1 text-[10px] uppercase tracking-wider ${w.tone}`}>
                {w.icon}
                <span className="truncate">{w.label}</span>
              </div>
              <div className="mt-1 text-[11px] font-bold text-slate-100 leading-tight font-mono">
                {fmtT(w.time.split('–')[0])}
                {w.time.includes('–') ? `–${fmtT(w.time.split('–')[1])}` : ''}
              </div>
            </button>
          ))}
        </div>

        {/* Daily Dishashool (Travel Direction Safety) & Shastric Parihara Strip */}
        <div
          data-testid="todo-dishashool-banner"
          className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[10.5px] font-black text-rose-200">
              <Compass className="w-3 h-3 text-rose-300" />
              {L('ଆଜିର ଦିଶାଶୂଳ:', 'आज का दिशाशूल:', 'Today’s Dishashool:')} {activeChronometry.dishashool.avoidDirection[language]}
            </span>
            <span className="text-[11px] font-bold text-emerald-300">
              ✓ {activeChronometry.dishashool.safeDirections[language]}
            </span>
          </div>
          <div className="text-[11px] text-amber-100/90">
            ✦ <span className="font-semibold">{L('ପରିହାର ଉପାୟ:', 'परिहार उपाय:', 'Remedy:')}</span>{' '}
            {activeChronometry.dishashool.remedy[language]}
          </div>
        </div>

        {/* 3-Tab Day Choghadiya (8) • Night Choghadiya (8) • 24 Planetary Horas */}
        <div className="pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5 bg-cosmic-950/90 border border-white/10 p-1 rounded-xl">
              <button
                type="button"
                data-testid="todo-tab-day-chog"
                onClick={() => setSlotTab('day_chog')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
                  slotTab === 'day_chog'
                    ? 'bg-cosmic-gold text-cosmic-950 font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{L('ଦିବା ଚୌଘଡ଼ିଆ (୮)', 'दिवा चौघड़िया (८)', 'Day Choghadiya (8)')}</span>
              </button>
              <button
                type="button"
                data-testid="todo-tab-night-chog"
                onClick={() => setSlotTab('night_chog')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
                  slotTab === 'night_chog'
                    ? 'bg-indigo-400 text-cosmic-950 font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{L('ରାତ୍ରି ଚୌଘଡ଼ିଆ (୮)', 'रात्रि चौघड़िया (८)', 'Night Choghadiya (8)')}</span>
              </button>
              <button
                type="button"
                data-testid="todo-tab-all-horas"
                onClick={() => setSlotTab('horas')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
                  slotTab === 'horas'
                    ? 'bg-amber-400 text-cosmic-950 font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>{L('୨୪ ଗ୍ରହ ହୋରା', '२४ ग्रह होरा', '24 Planetary Horas')}</span>
              </button>
            </div>
            <span className="text-[10.5px] text-slate-400">
              {L('ଯେକୌଣସି ସ୍ଲଟ୍ କ୍ଲିକ୍ କରି କାର୍ଯ୍ୟ ସମୟ ସେଟ୍ କରନ୍ତୁ', 'समय सेट करने हेतु किसी भी स्लॉट पर क्लिक करें', 'Click any slot to set task time')}
            </span>
          </div>

          {slotTab === 'horas' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {activeChronometry.allHoras.map((h, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => applyMuhurtaTimeToForm('any', h.startTime)}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 ${
                    h.isCurrent && dayKey(activeTargetDate) === dayKey(now)
                      ? 'ring-2 ring-cosmic-gold bg-cosmic-gold/15 border-cosmic-gold'
                      : h.kind === 'auspicious'
                        ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-400'
                        : h.kind === 'inauspicious'
                          ? 'bg-rose-500/10 border-rose-500/25 hover:border-rose-400'
                          : 'bg-sky-500/10 border-sky-500/25 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-amber-200 truncate">
                      {formatNumber(idx + 1)}. {h.planet[language] || h.planet.en}
                    </span>
                    <span className="text-[8.5px] text-slate-400">
                      {h.period === 'day' ? '☀️' : '🌙'}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-300 mt-0.5 truncate">
                    {fmtT(h.startTime)}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
              {(slotTab === 'night_chog' ? activeChronometry.nightChoghadiya : activeChronometry.dayChoghadiya).map((slot, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => applyMuhurtaTimeToForm('any', slot.startTime)}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 ${
                    slot.isCurrent && dayKey(activeTargetDate) === dayKey(now)
                      ? 'ring-2 ring-cosmic-gold bg-cosmic-gold/15 border-cosmic-gold'
                      : slot.kind === 'auspicious'
                        ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-400'
                        : slot.kind === 'inauspicious'
                          ? 'bg-rose-500/10 border-rose-500/25 hover:border-rose-400'
                          : 'bg-sky-500/10 border-sky-500/25 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[11px] font-bold ${
                        slot.kind === 'auspicious'
                          ? 'text-emerald-300'
                          : slot.kind === 'inauspicious'
                            ? 'text-rose-300'
                            : 'text-sky-300'
                      }`}
                    >
                      {slot.name[language] || slot.name.en}
                    </span>
                    {slot.isCurrent && dayKey(activeTargetDate) === dayKey(now) && (
                      <span className="text-[8px] px-1 py-0.2 rounded bg-amber-400 text-cosmic-950 font-black">
                        {L('ଏବେ', 'अभी', 'LIVE')}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-slate-300 mt-0.5 truncate">
                    {fmtT(slot.startTime)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="finder"
        tileLabel={L('ମୁହୂର୍ତ୍ତ ଖୋଜ', 'मुहूर्त खोजें', 'Find muhurta')}
        icon={<Search className="w-5 h-5" />}
        title={L('ଶୁଭ ମୁହୂର୍ତ୍ତ ଖୋଜନ୍ତୁ', 'शुभ मुहूर्त खोजें', 'Find a good muhurta')}
        hint={L('ସୁନା, ଗାଡ଼ି, ଘର, ବ୍ୟବସାୟ…', 'सोना, वाहन, घर, व्यापार…', 'Gold, vehicle, home, business…')}
        open={!!openFolds['finder']}
        onOpenChange={o => setFold('finder', o)}
      >
      {/* Personal Vedic Muhurta Finder (Planner free preview: every range and a clean sheet while PLANNER_ALL_FREE is on) */}
      <MuhurtaFinderPanel
        allFree={PLANNER_ALL_FREE}
        lat={activeWindows.lat}
        lon={activeWindows.lon}
        cityLabel={activeWindows.locationName[language] || activeWindows.locationName.en}
      />
      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="presets"
        tileLabel={L('ଦିନଚର୍ଯ୍ୟା', 'दिनचर्या', 'Routines')}
        icon={<Wand2 className="w-5 h-5" />}
        title={L('ତିଆରି ଦିନଚର୍ଯ୍ୟା', 'तैयार दिनचर्या', 'Ready routines')}
        hint={L('ଗୋଟିଏ ଟ୍ୟାପ୍‌ରେ ସାଧନା ଓ କାମ', 'एक टैप में साधना व काम', 'Sadhana and work in one tap')}
        open={!!openFolds['presets']}
        onOpenChange={o => setFold('presets', o)}
      >
      {/* ═══ 5. 1-CLICK DYNAMIC DAILY WORK & SADHANA PRESETS ═══ */}
      <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-cosmic-950 grid place-items-center shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold font-serif text-slate-100">
                {t('presets_title')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {language === 'or'
                  ? 'ପ୍ରତ୍ୟେକ ଟେମ୍ପଲେଟ୍ ଆଜିର ପ୍ରକୃତ ସୂର୍ଯ୍ୟୋଦୟ ଓ ମୁହୂର୍ତ୍ତ ସମୟ ସହ ସଂଯୁକ୍ତ'
                  : language === 'hi'
                    ? 'सभी टेम्पलेट आज के वास्तविक सूर्योदय व मुहूर्त समय से सिंक हैं'
                    : 'Every template auto-resolves to today’s real Sunrise, Brahma, Abhijit & Sunset times'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={syncAllTasksToRealMuhurtas}
            className="px-3 py-1.5 rounded-xl bg-cosmic-950 hover:bg-cosmic-900 border border-cosmic-gold/40 text-[11px] font-bold text-cosmic-gold flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {language === 'or'
                ? 'ଆଜିର ମୁହୂର୍ତ୍ତ ସହ ସମୟ ମିଳାନ୍ତୁ'
                : language === 'hi'
                  ? 'आज के मुहूर्त से समय सिंक करें'
                  : 'Sync Tasks to Real Muhurtas'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">
          {SADHANA_PRESETS.map(p => {
            const title = p.title[language] || p.title.en;
            const liveDue = resolvePresetDueTime(p, activeWindows);
            const catMeta = CATEGORY_META[p.category];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => addPreset(p)}
                className="group p-3 rounded-2xl bg-cosmic-950/65 border border-white/10 hover:border-cosmic-gold/50 text-left transition-all active:scale-95 flex items-start gap-2.5"
              >
                <div className="w-7 h-7 rounded-lg bg-cosmic-gold/15 text-cosmic-gold grid place-items-center shrink-0 mt-0.5 group-hover:bg-cosmic-gold group-hover:text-cosmic-950 transition-colors">
                  <Plus className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-100 group-hover:text-cosmic-gold truncate transition-colors">
                    {title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 mt-1">
                    <Clock className="w-3 h-3 text-cosmic-gold" />
                    <span className="font-mono text-slate-200">{fmtT(liveDue)}</span>
                    <span>•</span>
                    <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold ${catMeta.badge}`}>
                      {catMeta.label[language] || catMeta.label.en}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="focus"
        tileLabel={L('ଟାଇମର୍', 'टाइमर', 'Timer')}
        icon={<Timer className="w-5 h-5" />}
        title={L('ଧ୍ୟାନ ଟାଇମର୍', 'फोकस टाइमर', 'Focus timer')}
        hint={L('୧ ଘଡ଼ି (୨୪ ମିନିଟ୍) ଓ ଅନ୍ୟ', '1 घटी (24 मिनट) व अन्य', '1 Ghati (24 min) and more')}
        open={!!openFolds['focus']}
        onOpenChange={o => setFold('focus', o)}
      >
      {/* ═══ 4. BUILT-IN LIVE FOCUS / POMODORO & SADHANA TIMER STUDIO ═══ */}
      <section className="bg-gradient-to-r from-cosmic-900/80 via-cosmic-950/90 to-indigo-950/70 border border-sky-500/30 rounded-3xl p-5 backdrop-blur-md shadow-xl animate-cosmic-rise">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white grid place-items-center shadow-lg shadow-sky-500/20 shrink-0">
              <Timer className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  {language === 'or'
                    ? 'ଏକାଗ୍ରତା ଓ ସାଧନା ଟାଇମର୍'
                    : language === 'hi'
                      ? 'एकाग्रता एवं साधना टाइमर'
                      : 'LIVE FOCUS & GHATI TIMER'}
                </span>
                {focusTask && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cosmic-gold/20 text-cosmic-gold font-bold truncate max-w-[220px]">
                    🎯 {getTaskTitle(focusTask)}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl font-black font-mono text-white tracking-tight">
                  {fmtTimer(focusRemainingSec)}
                </span>
                <span className="text-xs text-slate-400">
                  {formatNumber(focusProgressPct)}%{' '}
                  {language === 'or' ? 'ପୂର୍ଣ୍ଣ' : language === 'hi' ? 'पूर्ण' : 'elapsed'}
                </span>
              </div>
            </div>
          </div>

          {/* Preset Sprint Buttons + Controls */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
            {(
              [
                { mins: 11, labelOr: '୧୧ମି ଧ୍ୟାନ', labelHi: '११मि ध्यान', labelEn: '11m Dhyana' },
                { mins: 24, labelOr: '୨୪ମି (୧ ଘଡ଼ି)', labelHi: '२४मि (१ घटी)', labelEn: '24m (1 Ghati)' },
                { mins: 25, labelOr: '୨୫ମି ପୋମୋଡୋରୋ', labelHi: '२५मि फोकस', labelEn: '25m Focus' },
                { mins: 48, labelOr: '୪୮ମି (୧ ମୁହୂର୍ତ୍ତ)', labelHi: '४८मि (१ मुहूर्त)', labelEn: '48m (1 Muhurta)' },
                { mins: 5, labelOr: '୫ମି ବିଶ୍ରାମ', labelHi: '५मि विश्राम', labelEn: '5m Break' },
              ]
            ).map(preset => (
              <button
                key={preset.mins}
                type="button"
                onClick={() => startFocusDuration(preset.mins, focusTaskId || undefined)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  focusTotalSec === preset.mins * 60
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-cosmic-950/70 border-white/10 text-slate-300 hover:border-sky-400/50'
                }`}
              >
                {language === 'or'
                  ? preset.labelOr
                  : language === 'hi'
                    ? preset.labelHi
                    : preset.labelEn}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setFocusRunning(r => !r)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 ${
                focusRunning
                  ? 'bg-amber-500 text-cosmic-950'
                  : 'bg-gradient-to-r from-sky-400 to-indigo-500 text-white'
              }`}
            >
              {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>
                {focusRunning
                  ? language === 'or'
                    ? 'ଅଟକାନ୍ତୁ'
                    : language === 'hi'
                      ? 'रोकें'
                      : 'Pause'
                  : language === 'or'
                    ? 'ଆରମ୍ଭ'
                    : language === 'hi'
                      ? 'शुरू करें'
                      : 'Start'}
              </span>
            </button>

            <button
              type="button"
              onClick={resetFocusTimer}
              className="p-2 rounded-xl bg-cosmic-950 border border-white/10 text-slate-300 hover:text-white transition-colors"
              title="Reset Timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-cosmic-gold transition-all duration-500"
            style={{ width: `${focusProgressPct}%` }}
          />
        </div>
      </section>

      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="stats"
        tileLabel={L('ପ୍ରଗତି', 'प्रगति', 'Progress')}
        icon={<Trophy className="w-5 h-5" />}
        title={L('ମୋ ପ୍ରଗତି', 'मेरी प्रगति', 'My progress')}
        hint={L('୩D କର୍ମ ଚକ୍ର, ଗୁଣ ସନ୍ତୁଳନ, ୭ ଦିନ', '3D कर्म चक्र, गुण संतुलन, 7 दिन', '3D Karma Chakra, guna balance, 7 days')}
        open={!!openFolds['stats']}
        onOpenChange={o => setFold('stats', o)}
      >
      {/* ═══ 7. PRECISION MULTI-RING KARMA TELEMETRY COCKPIT + REAL 7-DAY ANALYTICS ═══ */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise relative overflow-hidden">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-cosmic-950 grid place-items-center shadow-lg shadow-amber-500/20">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-100">
                  {t('ms_td_progress')}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {L(
                    `ଦୈନିକ କର୍ମ ଓ ତ୍ରିଗୁଣ ଚକ୍ର • ${shortDateLabel(activeTargetDate)}`,
                    `दैनिक कर्म एवं त्रिगुण चक्र • ${shortDateLabel(activeTargetDate)}`,
                    `Daily Karma & Guna Rings • ${shortDateLabel(activeTargetDate)}`
                  )}
                </p>
              </div>
            </div>
          </div>

          <KarmaChakra3D
            progress={pct * 100}
            pulse={karmaPulse}
            sattvaPct={gunaRingMetrics.Sattva.pct}
            rajasPct={gunaRingMetrics.Rajas.pct}
            tamasPct={gunaRingMetrics.Tamas.pct}
            doneCount={doneCount}
            totalCount={totalCount}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            {[
              {
                icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
                label: t('ms_td_streak'),
                value: `${fmtN(streak)} ${t('palm_day')}`,
              },
              {
                icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
                label: t('ms_td_done'),
                value: fmtN(doneCount),
              },
              {
                icon: <Circle className="w-3.5 h-3.5 text-sky-400" />,
                label: t('ms_td_open'),
                value: fmtN(Math.max(0, totalCount - doneCount)),
              },
              {
                icon: <Timer className="w-3.5 h-3.5 text-violet-400" />,
                label: L('ଆଜିର ଧ୍ୟାନ', 'आज का ध्यान', 'Focused'),
                value: `${fmtN(focusMinutesActiveDay)} ${t('ms_td_min_short')}`,
              },
            ].map((s, i) => (
              <div
                key={i}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-center"
              >
                <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                  {s.icon}
                  <span className="truncate">{s.label}</span>
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-100 tabular-nums">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Guna Energy Balance + Real Interactive 7-Day Karma Completion Trend */}
        <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white grid place-items-center shadow-lg shadow-sky-500/20">
                <Filter className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-100">
                  {t('ms_td_energy')}
                </h3>
                <p className="text-[11px] text-slate-400">{t('ms_td_energy_sub')}</p>
              </div>
            </div>

            <div className="space-y-3">
              {(
                [
                  {
                    key: 'Sattva' as const,
                    label: L(
                      'ସତ୍ତ୍ୱ — ଶୁଦ୍ଧତା ଓ ଧ୍ୟାନ',
                      'सत्त्व — शुद्धता व ध्यान',
                      'Sattva — Purity & Meditation'
                    ),
                    color: 'from-sky-400 to-indigo-500',
                    chip: 'bg-sky-500/15 border border-sky-400/30 text-sky-200',
                  },
                  {
                    key: 'Rajas' as const,
                    label: L(
                      'ରଜଃ — ସକ୍ରିୟ କର୍ମ ଓ କ୍ୟାରିୟର',
                      'रजः — सक्रिय कर्म व करियर',
                      'Rajas — Action & Career'
                    ),
                    color: 'from-amber-400 to-orange-500',
                    chip: 'bg-amber-500/15 border border-amber-400/30 text-amber-200',
                  },
                  {
                    key: 'Tamas' as const,
                    label: L(
                      'ତମଃ — ବିଶ୍ରାମ ଓ ପୁନର୍ଶକ୍ତି',
                      'तमः — विश्राम व स्वास्थ्य',
                      'Tamas — Rest & Recovery'
                    ),
                    color: 'from-violet-400 to-purple-500',
                    chip: 'bg-violet-500/15 border border-violet-400/30 text-violet-200',
                  },
                ]
              ).map(g => {
                const stat = gunaRingMetrics[g.key];
                const openCount = energyCounts[g.key];
                const max = Math.max(
                  1,
                  gunaRingMetrics.Sattva.total,
                  gunaRingMetrics.Rajas.total,
                  gunaRingMetrics.Tamas.total
                );
                const pctW = (stat.total / max) * 100;
                return (
                  <div
                    key={g.key}
                    className="bg-white/[0.03] p-3 rounded-2xl border border-white/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${g.chip}`}>
                        {g.label}
                      </span>
                      <span className="text-[11px] font-bold text-slate-300 tabular-nums shrink-0">
                        {fmtN(stat.done)}/{fmtN(stat.total)} · {fmtN(openCount)} {t('ms_td_open')}
                      </span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${g.color} transition-all duration-700`}
                        style={{ width: `${Math.max(stat.total > 0 ? 6 : 0, pctW)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 100% Real Interactive 7-Day Completion History (Every Bar Shows Exact Real Done/Total) */}
          <div className="bg-black/35 border border-white/10 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 mb-3">
              <span>
                {L(
                  'ବିଗତ ୭ ଦିନର ପ୍ରକୃତ କର୍ମ ରେକର୍ଡ',
                  'पिछले ७ दिनों का वास्तविक कर्म रिकॉर्ड',
                  'Real 7-Day Karma Record'
                )}
              </span>
              <span className="font-mono text-slate-300 text-[10.5px]">
                🔥 {fmtN(streak)} {L('ଦିନ ଧାରା', 'दिन धारा', 'day streak')}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-24">
              {past7DaysHistory.map(row => {
                const denom = Math.max(1, row.scheduled);
                const ratio = row.scheduled > 0 ? Math.round((row.done / denom) * 100) : 0;
                const isSelectedDay = dayKey(activeTargetDate) === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => {
                      setSelectedCalendarDate(row.date);
                      setCalendarFilter(row.isToday ? 'today' : 'custom_date');
                    }}
                    title={`${row.key}: ${row.done}/${row.scheduled}`}
                    className="flex flex-col items-center gap-1 h-full justify-end group cursor-pointer"
                  >
                    <span className="text-[9px] font-mono font-bold text-slate-400 group-hover:text-amber-300 tabular-nums">
                      {fmtN(row.done)}/{fmtN(row.scheduled)}
                    </span>
                    <div
                      className={`w-full flex-1 rounded-lg overflow-hidden flex items-end border transition-colors ${
                        isSelectedDay
                          ? 'bg-amber-400/10 border-amber-400/50'
                          : 'bg-white/[0.04] border-white/5 group-hover:border-amber-400/35'
                      }`}
                    >
                      <div
                        className="w-full bg-gradient-to-t from-amber-500 via-amber-400 to-emerald-400 rounded-md transition-all duration-500"
                        style={{
                          height: row.done > 0 ? `${Math.max(14, ratio)}%` : '0%',
                        }}
                      />
                    </div>
                    <span
                      className={`text-[9.5px] font-bold ${
                        row.isToday ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {row.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      </TodoFold>
      </div>

      <div className="basis-[calc(25%-0.375rem)] grow-0 shrink-0">
      <TodoFold
        id="new"
        tileLabel={L('ନୂଆ କାମ', 'नया काम', 'New task')}
        icon={<Plus className="w-5 h-5" />}
        title={L('ନୂଆ କାମ: ପୂରା ବିକଳ୍ପ', 'नया काम: पूरे विकल्प', 'New task: all options')}
        hint={L('ଦୋହରାଇବା, ଗୁଣ, ରିଙ୍ଗଟୋନ୍, ଉପ-କାମ', 'दोहराना, गुण, रिंगटोन, उप-काम', 'Repeat, guna, ringtone, sub-tasks')}
        open={!!openFolds['new']}
        onOpenChange={o => setFold('new', o)}
      >
      {/* ═══ 6. ADVANCED TASK CREATION WORKSTATION ═══ */}
      <section className="bg-gradient-to-br from-[#0B1228]/95 via-[#090F22]/95 to-[#060A18]/95 border border-amber-400/25 rounded-3xl p-5 sm:p-6 shadow-2xl animate-cosmic-rise">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cosmic-gold to-cosmic-saffron text-cosmic-950 grid place-items-center shadow-lg shadow-cosmic-gold/20 shrink-0">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif bg-gradient-to-r from-cosmic-gold via-yellow-200 to-cosmic-saffron bg-clip-text text-transparent">
              {t('add_task')}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{t('ms_td_form_sub')}</p>
          </div>
        </div>

        <form onSubmit={addTask} className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder={t('task_placeholder')}
              className="flex-1 bg-cosmic-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cosmic-gold transition-colors"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={categorySel}
                onChange={e => setCategorySel(e.target.value as TaskCategory)}
                className="bg-cosmic-950 border border-slate-800 rounded-xl px-3 py-3 text-xs text-slate-200 focus:outline-none focus:border-cosmic-gold cursor-pointer"
              >
                {(Object.keys(CATEGORY_META) as TaskCategory[]).map(catKey => (
                  <option key={catKey} value={catKey}>
                    {CATEGORY_META[catKey].label[language] || CATEGORY_META[catKey].label.en}
                  </option>
                ))}
              </select>

              <select
                value={energy}
                onChange={e => setEnergy(e.target.value as VedicTask['energyAlignment'])}
                className="bg-cosmic-950 border border-slate-800 rounded-xl px-3 py-3 text-xs text-cosmic-gold focus:outline-none focus:border-cosmic-gold cursor-pointer"
              >
                <option value="Sattva">{L('ସତ୍ତ୍ୱ (ଶୁଦ୍ଧତା)', 'सत्त्व (शुद्धता)', 'Sattva (Purity)')}</option>
                <option value="Rajas">{L('ରଜଃ (କର୍ମ)', 'रजः (कर्म)', 'Rajas (Action)')}</option>
                <option value="Tamas">{L('ତମଃ (ବିଶ୍ରାମ)', 'तमः (विश्राम)', 'Tamas (Rest)')}</option>
              </select>

              <button
                type="submit"
                className="bg-gradient-to-r from-amber-400 via-cosmic-gold to-amber-500 text-cosmic-950 font-black px-6 py-3 rounded-xl text-xs hover:brightness-110 transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('add_task')}
              </button>
            </div>
          </div>

          <div className="bg-cosmic-950/75 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>
                  {L(
                    'କାର୍ଯ୍ୟର ଆବୃତ୍ତି ଓ ଶୁଭ ସମୟ',
                    'कार्य की पुनरावृत्ति व शुभ समय',
                    'Task Frequency & Astronomical Sync'
                  )}
                </span>
              </div>

              {/* Quick Astronomical Window Fill Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="text-slate-400">
                  {L('ଶୀଘ୍ର ଚୟନ:', 'त्वरित चुनें:', 'Quick Sync:')}
                </span>
                {[
                  { label: t('brahma_muhurta'), key: 'brahma' as MuhurtaKey, tStr: activeWindows.brahma.start },
                  { label: t('sunrise'), key: 'any' as MuhurtaKey, tStr: activeWindows.sunrise },
                  { label: t('abhijit'), key: 'abhijit' as MuhurtaKey, tStr: activeWindows.abhijit.start },
                  {
                    label: L('ବିଜୟ', 'विजय', 'Vijaya'),
                    key: 'vijaya' as MuhurtaKey,
                    tStr: activeWindows.vijaya.start,
                  },
                ].map(chip => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => applyMuhurtaTimeToForm(chip.key, chip.tStr)}
                    className="px-2 py-0.5 rounded-lg bg-cosmic-900 hover:bg-cosmic-800 border border-amber-400/30 text-amber-200 font-semibold cursor-pointer"
                  >
                    {chip.label} ({fmtT(chip.tStr)})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  {
                    key: 'daily' as const,
                    label: t('freq_daily'),
                    desc: L('ପ୍ରତିଦିନ', 'प्रतिदिन', 'Every day'),
                  },
                  {
                    key: 'weekly' as const,
                    label: t('freq_weekly'),
                    desc: L('ନିର୍ଦ୍ଦିଷ୍ଟ ବାର', 'निश्चित वार', 'Specific days'),
                  },
                  {
                    key: 'specific_date' as const,
                    label: t('freq_specific_date'),
                    desc: L('ନିର୍ଦ୍ଦିଷ୍ଟ ତାରିଖ', 'एक निश्चित तिथि', 'One-time date'),
                  },
                  {
                    key: 'muhurta_sync' as const,
                    label: t('freq_muhurta_sync'),
                    desc: L('ଶୁଭ ମୁହୂର୍ତ୍ତ ସହ', 'शुभ मुहूर्त सिंक', 'Auspicious sync'),
                  },
                ]
              ).map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFrequencySel(f.key)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    frequencySel === f.key
                      ? 'bg-amber-400/15 border-amber-400 text-amber-200 font-bold shadow-md'
                      : 'bg-cosmic-900/40 border-white/10 text-slate-300 hover:border-amber-400/35'
                  }`}
                >
                  <div className="text-xs font-bold">{f.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{f.desc}</div>
                </button>
              ))}
            </div>

            {frequencySel === 'weekly' && (
              <div className="pt-2 border-t border-white/5 animate-fade-in">
                <div className="text-[11px] text-slate-400 mb-2">
                  {L('ସପ୍ତାହର ବାର ଚୟନ କରନ୍ତୁ:', 'सप्ताह के वार चुनें:', 'Select Weekdays:')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_METADATA.map(w => {
                    const active = selectedWeekdays.includes(w.index);
                    return (
                      <button
                        key={w.index}
                        type="button"
                        onClick={() => toggleWeekday(w.index)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-cosmic-950 shadow-md'
                            : 'bg-cosmic-900 border border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {w.short[language] || w.short.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {frequencySel === 'specific_date' && (
              <div className="pt-2 border-t border-white/5 animate-fade-in flex flex-col sm:flex-row gap-3 items-center">
                <label className="text-[11px] text-slate-400 flex items-center gap-2">
                  <CalendarIcon className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('cal_select_date')}:</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowDatePicker(true)}
                  className="px-4 py-2 rounded-xl bg-cosmic-900 hover:bg-cosmic-800 border border-amber-400/50 text-xs font-bold text-amber-300 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>{dueDate || todayStr()}</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-white/5 items-center">
              <div className="sm:col-span-4 flex items-center gap-2">
                <label className="text-[11px] text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{L('ସମୟ:', 'समय:', 'Time:')}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowTimePicker(true)}
                  className="w-full bg-cosmic-900 hover:bg-cosmic-800 border border-amber-400/45 rounded-xl px-3 py-2 text-xs font-bold text-amber-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-mono">{fmtT(dueTime)}</span>
                  <span className="text-[10px] text-slate-400 uppercase">
                    ⌚ {L('ବାଛନ୍ତୁ', 'चुनें', 'Dial')}
                  </span>
                </button>
              </div>

              <div className="sm:col-span-5 flex items-center gap-2">
                <label className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  <span>{L('ଧ୍ୱନି:', 'ध्वनि:', 'Tone:')}</span>
                </label>
                {(() => {
                  const isCustomSelected =
                    ringtoneSel.startsWith('custom:') || ringtoneSel === 'custom';
                  const activeBuilt = getBuiltinRingtone(ringtoneSel);
                  const activeCustomSong = customSongs.find(
                    s =>
                      s.id === customRingtoneIdSel ||
                      `custom:${s.id}` === ringtoneSel
                  );
                  const displayName = isCustomSelected
                    ? activeCustomSong?.name ||
                      customAudioNameSel ||
                      legacyCustomAudio?.name ||
                      L('ନିଜସ୍ୱ ଗୀତ', 'कस्टम गाना', 'My Song')
                    : activeBuilt.name[language] || activeBuilt.name.en;
                  const isPlayingFormTone = previewingRingtone === `form:${ringtoneSel}`;

                  return (
                    <>
                      <button
                        type="button"
                        data-testid="open-ringtone-studio-btn"
                        onClick={() => {
                          setRingtoneStudioTargetTaskId(null);
                          setShowRingtoneStudio(true);
                        }}
                        className="flex-1 min-w-0 bg-cosmic-900 hover:bg-cosmic-800 border border-amber-400/40 hover:border-amber-400 rounded-xl px-2.5 py-2 text-xs font-bold text-amber-100 flex items-center justify-between gap-2 transition-all cursor-pointer"
                        title={L(
                          `ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ ଖୋଲନ୍ତୁ (${fmtN(BUILTIN_RINGTONES.length)}ଟି ଶ୍ରେଷ୍ଠ ଧ୍ୱନି + ନିଜ ଗୀତ)`,
                          `रिंगटोन स्टूडियो खोलें (${fmtN(BUILTIN_RINGTONES.length)} श्रेष्ठ धुन + अपना गाना)`,
                          `Open Ringtone Studio (${BUILTIN_RINGTONES.length} Luxury Tones + My Songs)`
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {isCustomSelected ? (
                            <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                              <Music className="w-3 h-3" />
                            </span>
                          ) : (
                            <span
                              className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `${activeBuilt.color}26`,
                                color: activeBuilt.color,
                              }}
                            >
                              <RingtoneVectorIcon iconKey={activeBuilt.iconKey} className="w-3 h-3" />
                            </span>
                          )}
                          <span className="truncate">{displayName}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/35 text-[9.5px] font-black text-amber-300 shrink-0">
                          <Headphones className="w-3 h-3" />
                          <span>{fmtN(BUILTIN_RINGTONES.length + customSongs.length)}</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="preview-form-ringtone-btn"
                        onClick={() =>
                          void testRingtone(ringtoneSel, {
                            previewKey: `form:${ringtoneSel}`,
                            customRingtoneId: customRingtoneIdSel,
                          })
                        }
                        className={`p-2 rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition-all ${
                          isPlayingFormTone
                            ? 'bg-emerald-400 text-cosmic-950 border-emerald-300 shadow-md shadow-emerald-500/30'
                            : 'bg-cosmic-900 border-amber-400/40 text-amber-300 hover:bg-cosmic-800'
                        }`}
                        title={
                          isPlayingFormTone
                            ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop preview')
                            : L('ଧ୍ୱନି ଶୁଣନ୍ତୁ', 'ध्वनि सुनें', 'Preview tone')
                        }
                      >
                        {isPlayingFormTone ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                      </button>
                    </>
                  );
                })()}
              </div>

              <div className="sm:col-span-3 flex items-center justify-end gap-1.5">
                <label className="cursor-pointer px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500/15 to-teal-500/15 hover:from-emerald-500/25 hover:to-teal-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 transition-all w-full justify-center">
                  <Upload className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span className="truncate">
                    {L('ନିଜ ଗୀତ ଯୋଡ଼ନ୍ତୁ', 'अपना गाना लगाएँ', 'Upload Song')}
                  </span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
                    onChange={e => void handleAudioUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Real-Time Astronomical Muhurta Safety Check for Chosen Time */}
            {formTimeSafety && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold border ${
                  formTimeSafety.level === 'caution'
                    ? 'bg-rose-500/12 border-rose-400/40 text-rose-200'
                    : formTimeSafety.level === 'auspicious'
                      ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {formTimeSafety.level === 'caution' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span>
                    {L('ମୁହୂର୍ତ୍ତ ଯାଞ୍ଚ:', 'मुहूर्त जाँच:', 'Real Muhurta Check:')}{' '}
                    <b>{formTimeSafety.label[language]}</b>
                  </span>
                </div>
                {formTimeSafety.level === 'caution' && formTimeSafety.suggestedTime12 && formTimeSafety.suggestedLabel && (
                  <button
                    type="button"
                    onClick={() => applyMuhurtaTimeToForm('any', formTimeSafety.suggestedTime12!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-cosmic-950 font-black text-[10.5px] transition-colors cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>
                      {L(
                        `ଶୁଭ ସମୟକୁ ବଦଳାନ୍ତୁ (${fmtT(formTimeSafety.suggestedTime12)})`,
                        `शुभ समय पर बदलें (${fmtT(formTimeSafety.suggestedTime12)})`,
                        `Shift to ${formTimeSafety.suggestedLabel.en} (${fmtT(formTimeSafety.suggestedTime12)})`
                      )}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced(v => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300/90 hover:text-amber-200 transition-colors cursor-pointer"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
            />
            {t('ms_td_more')}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-cosmic-950/50 border border-white/10 rounded-2xl p-4 animate-cosmic-rise">
              <label className="text-[11px] text-slate-400 space-y-1">
                {t('ms_td_muhurta')}
                <select
                  value={muhurtaSel}
                  onChange={e => setMuhurtaSel(e.target.value as MuhurtaKey)}
                  className="block w-full bg-cosmic-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="any">{t('ms_td_any')}</option>
                  <option value="brahma">{t('brahma_muhurta')}</option>
                  <option value="abhijit">{t('abhijit')}</option>
                  <option value="vijaya">{L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')}</option>
                </select>
              </label>

              <label className="text-[11px] text-slate-400 space-y-1">
                {t('ms_td_priority')}
                <select
                  value={prioritySel}
                  onChange={e => setPrioritySel(e.target.value as PriorityLevel)}
                  className="block w-full bg-cosmic-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="high">{t('ms_td_high')}</option>
                  <option value="medium">{t('ms_td_med')}</option>
                  <option value="low">{t('ms_td_low')}</option>
                </select>
              </label>

              <label className="text-[11px] text-slate-400 space-y-1">
                {L('ଫୋକସ୍ ଅବଧି', 'फोकस अवधि', 'Focus Target')}
                <select
                  value={estimatedMinsSel}
                  onChange={e => setEstimatedMinsSel(Number(e.target.value))}
                  className="block w-full bg-cosmic-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value={11}>{L('୧୧ ମିନିଟ୍', '११ मिनट', '11 min')}</option>
                  <option value={24}>{L('୨୪ ମିନିଟ୍ (୧ ଘଡ଼ି)', '२४ मिनट (१ घटी)', '24 min (1 Ghati)')}</option>
                  <option value={25}>{L('୨୫ ମିନିଟ୍ (ପୋମୋଡୋରୋ)', '२५ मिनट (पोमोडोरो)', '25 min (Pomodoro)')}</option>
                  <option value={48}>{L('୪୮ ମିନିଟ୍ (୧ ମୁହୂର୍ତ୍ତ)', '४८ मिनट (१ मुहूर्त)', '48 min (1 Muhurta)')}</option>
                  <option value={60}>{L('୬୦ ମିନିଟ୍', '६० मिनट', '60 min')}</option>
                </select>
              </label>

              <label className="text-[11px] text-slate-400 space-y-1">
                {L(
                  'ଉପ-କାର୍ଯ୍ୟ (କମା ଦେଇ ଲେଖନ୍ତୁ)',
                  'उप-कार्य (कॉमा से लिखें)',
                  'Subtasks (comma separated)'
                )}
                <input
                  type="text"
                  value={subtaskDraft}
                  onChange={e => setSubtaskDraft(e.target.value)}
                  placeholder={L('ପଦକ୍ଷେପ ୧, ପଦକ୍ଷେପ ୨...', 'चरण १, चरण २...', 'Step 1, Step 2...')}
                  className="block w-full bg-cosmic-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>
          )}
        </form>
      </section>

      </TodoFold>
      </div>
      </nav>

    </div>
  );
};
