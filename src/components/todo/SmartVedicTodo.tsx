import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** Over the Planner's full-screen tools (z 10030): windows go to <body>, on top. */
const portalToBody = (node: React.ReactNode) =>
  typeof document !== 'undefined' ? createPortal(node, document.body) : node;
import { useI18n } from '../../localization/i18n';
import { AlarmReadySheet } from './AlarmReadySheet';
import { alarmIsAllowed } from '../../core/todo/alarmReady';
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
import { FocusDiya } from './FocusDiya';
import { PlannerWeekChart } from './PlannerWeekChart';
import { dayRecord, gunaFillPct, groupByDayPart, dayPartOf, type DayPart } from '../../core/todo/plannerView';
import { DayArc } from './DayArc';
import { ShubhStrip } from './ShubhStrip';
import { canDictateTask, startTaskDictation } from '../../core/todo/voiceTask';
import { SwipeToDone } from './SwipeToDone';
import { PlannerIcon } from './PlannerIcons';
import { requestPanjikaTarget } from '../../core/ui/panjikaTarget';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
import { PLANNER_ALL_FREE } from '../../core/commerce/plannerFreePreview';
import {
  applyNativeAlarmActions,
  buildNativeAlarmPlan,
  hasNativeAlarms,
  readNativeAlarmStatus,
  sendNativeAlarms,
  takeNativeAlarmActions,
  getAndroidAlarmBridge,
  startNativeAlarmTone,
  stopNativeAlarmTone,
  type NativeAlarmStatus,
} from '../../core/todo/nativeAlarms';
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
  ChevronRight,
  MoreHorizontal,
  ListPlus,
  Mic,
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

/** One-tap starting points in the Naya kaam form (the name can be changed after). */
const TASK_TEMPLATES: Array<{ id: string; title: { or: string; hi: string; en: string }; category: TaskCategory }> = [
  { id: 'puja', title: { or: 'ପୂଜା', hi: 'पूजा', en: 'Puja' }, category: 'sadhana' },
  { id: 'bank', title: { or: 'ବ୍ୟାଙ୍କ ଯିବା', hi: 'बैंक जाना', en: 'Go to the bank' }, category: 'work' },
  { id: 'medicine', title: { or: 'ଔଷଧ ଖାଇବା', hi: 'दवा लेना', en: 'Take medicine' }, category: 'health' },
  { id: 'study', title: { or: 'ପଢ଼ା', hi: 'पढ़ाई', en: 'Study' }, category: 'study' },
  { id: 'bill', title: { or: 'ବିଲ୍ ଦେବା', hi: 'बिल भरना', en: 'Pay a bill' }, category: 'finance' },
];

const CATEGORY_META: Record<
  TaskCategory,
  { label: { or: string; hi: string; en: string }; badge: string; color: string; icon: React.ReactNode }
> = {
  sadhana: {
    label: { or: 'ସାଧନା', hi: 'साधना', en: 'Sadhana' },
    badge: 'dj-tag dj-tag-indigo',
    color: '#6366f1',
    icon: <Sparkles className="w-3 h-3" />,
  },
  work: {
    label: { or: 'କାର୍ଯ୍ୟ', hi: 'कार्य', en: 'Work' },
    badge: 'dj-tag dj-tag-amber',
    color: '#d97706',
    icon: <Briefcase className="w-3 h-3" />,
  },
  study: {
    label: { or: 'ଅଧ୍ୟୟନ', hi: 'अध्ययन', en: 'Study' },
    badge: 'dj-tag dj-tag-sky',
    color: '#0284c7',
    icon: <BookOpen className="w-3 h-3" />,
  },
  health: {
    label: { or: 'ସ୍ୱାସ୍ଥ୍ୟ', hi: 'स्वास्थ्य', en: 'Health' },
    badge: 'dj-tag dj-tag-emerald',
    color: '#059669',
    icon: <HeartPulse className="w-3 h-3" />,
  },
  family: {
    label: { or: 'ପରିବାର', hi: 'परिवार', en: 'Family' },
    badge: 'dj-tag dj-tag-rose',
    color: '#e11d48',
    icon: <Home className="w-3 h-3" />,
  },
  finance: {
    label: { or: 'ଅର୍ଥ', hi: 'वित्त', en: 'Finance' },
    badge: 'dj-tag dj-tag-teal',
    color: '#0d9488',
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

/**
 * Older versions added six starter tasks (ids `real-init-*`) on first open.
 * They were never the user's own, so the ones never touched (not done, never
 * ticked on any day) are dropped when the list loads.
 */
function isUntouchedStarterTask(t: Partial<VedicTask>): boolean {
  return (
    String(t?.id ?? '').startsWith('real-init-') &&
    !t?.completed &&
    !(Array.isArray(t?.completedDates) && t.completedDates.length > 0)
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
          return (parsed as VedicTask[]).filter(t => !isUntouchedStarterTask(t)).map(t => ({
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
    /* unreadable save: start with an empty list */
  }

  // A new user starts with an empty list: no sample or starter tasks are added.
  return [];
}

/** One ring per task per minute: the in-app check and the phone's alarm share this key. */
function alarmMinuteKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}_${d.getHours()}:${d.getMinutes()}`;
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
  // Task card whose action row (focus, step, edit, sound, delete) is open: one at a time
  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);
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
    return formatNumber(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
  };

  // ── Alarm Engine ──
  const [activeAlarmTask, setActiveAlarmTask] = useState<VedicTask | null>(null);
  const triggeredAlarmsRef = useRef<Set<string>>(new Set());

  // The user's tune plays on the media volume; when that may not be heard the phone rings instead.
  const ringAlarm = (task: VedicTask) => {
    setActiveAlarmTask(task);
    if (startNativeAlarmTone()) {
      vedicAlarmAudio.stop();
      return;
    }
    void vedicAlarmAudio.startAlarmLoop(task.ringtoneId || DEFAULT_RINGTONE_ID, {
      customRingtoneId: task.customRingtoneId,
      customAudioUrl: task.customAudioData,
      loop: true,
    });
  };
  useEffect(() => {
    if (!activeAlarmTask) return;
    return () => stopNativeAlarmTone();
  }, [activeAlarmTask === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const currentMinKey = alarmMinuteKey(now);
    for (const task of tasks) {
      const taskAlarmKey = `${task.id}_${currentMinKey}`;
      if (isTaskAlarmDue(task, now) && !triggeredAlarmsRef.current.has(taskAlarmKey)) {
        triggeredAlarmsRef.current.add(taskAlarmKey);
        ringAlarm(task);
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

  // ── Alarms that ring with the app closed (Android app only; see core/todo/nativeAlarms.ts) ──
  const nativeAlarms = hasNativeAlarms();
  const [nativeAlarmStatus, setNativeAlarmStatus] = useState<NativeAlarmStatus | null>(() =>
    readNativeAlarmStatus()
  );
  const [nativeActionsRead, setNativeActionsRead] = useState(false);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  // Done / snooze pressed on the phone while the app was closed, and the alarm permissions.
  useEffect(() => {
    if (!nativeAlarms) return;
    const pull = () => {
      const actions = takeNativeAlarmActions();
      if (actions.length > 0) setTasks(prev => applyNativeAlarmActions(prev, actions, new Date()));
      setNativeAlarmStatus(readNativeAlarmStatus());
    };
    pull();
    setNativeActionsRead(true);
    const onVisible = () => {
      if (document.visibilityState === 'visible') pull();
    };
    document.addEventListener('visibilitychange', onVisible);
    const w = window as unknown as { __djOnAlarmStatus?: () => void };
    w.__djOnAlarmStatus = pull;
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (w.__djOnAlarmStatus === pull) delete w.__djOnAlarmStatus;
    };
  }, [nativeAlarms]);

  // The phone's alarm rang while the Planner is open: ring it here, with the chosen tune.
  useEffect(() => {
    if (!nativeAlarms) return;
    const w = window as unknown as { __djOnNativeAlarm?: (json: string) => boolean };
    const handler = (json: string) => {
      try {
        const alarm = JSON.parse(json) as { taskId?: string };
        const task = tasksRef.current.find(t => t.id === alarm.taskId);
        if (!task) return false;
        const key = `${task.id}_${alarmMinuteKey(new Date())}`;
        if (triggeredAlarmsRef.current.has(key)) return true;
        triggeredAlarmsRef.current.add(key);
        ringAlarm(task);
        return true;
      } catch {
        return false;
      }
    };
    w.__djOnNativeAlarm = handler;
    return () => {
      if (w.__djOnNativeAlarm === handler) delete w.__djOnNativeAlarm;
    };
  }, [nativeAlarms]);

  // Send the coming alarms (30 days) to the phone whenever the tasks change.
  useEffect(() => {
    if (!nativeAlarms || !nativeActionsRead) return;
    const timer = window.setTimeout(() => {
      const plan = buildNativeAlarmPlan(tasksRef.current, new Date(), {
        title: getTaskTitle,
        body: task =>
          `${L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarm')} · ${fmtT(task.dueTime)}`,
      });
      sendNativeAlarms(plan, {
        done: L('ହୋଇଗଲା', 'हो गया', 'Done'),
        snooze: L(`${fmtN(5)} ମିନିଟ ପରେ`, `${fmtN(5)} मिनट बाद`, 'Snooze 5 min'),
        stop: L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop'),
        channel: L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarms'),
        channelDesc: L(
          'ଆପଣଙ୍କ କାମର ସମୟରେ ବାଜେ, ଆପ୍ ବନ୍ଦ ଥିଲେ ମଧ୍ୟ',
          'आपके काम के समय पर बजता है, ऐप बंद हो तब भी',
          'Rings at the time of your tasks, even with the app closed'
        ),
        alarmTitle: L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarm'),
      });
      setNativeAlarmStatus(readNativeAlarmStatus());
    }, 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, language, nativeAlarms, nativeActionsRead]);

  const hasAlarmTasks = tasks.some(t => t.alarmEnabled && !!t.dueTime);
  // The card shows only while a must-have is missing (notifications, on-time alarms); the
  // lock-screen view is offered with them but never keeps the card up on its own, because some
  // phones never allow it and the alarm still rings as a loud notification.
  const alarmFixes =
    nativeAlarms &&
    nativeAlarmStatus &&
    hasAlarmTasks &&
    (!nativeAlarmStatus.notifications || !nativeAlarmStatus.exact)
      ? [
          !nativeAlarmStatus.notifications && ('notifications' as const),
          !nativeAlarmStatus.exact && ('exact' as const),
          !nativeAlarmStatus.fullScreen && ('fullScreen' as const),
        ].filter((x): x is 'notifications' | 'exact' | 'fullScreen' => !!x)
      : [];

  // Adding an alarm the phone would keep silent opens the steps at once: nobody has to look for them.
  const [alarmSheetOpen, setAlarmSheetOpen] = useState(false);
  const refreshAlarmStatus = useCallback(() => setNativeAlarmStatus(readNativeAlarmStatus()), []);
  const alarmIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(tasks.filter(t => t.alarmEnabled && !!t.dueTime).map(t => t.id));
    const before = alarmIdsRef.current;
    alarmIdsRef.current = ids;
    if (!nativeAlarms || !before || ![...ids].some(id => !before.has(id))) return;
    const s = readNativeAlarmStatus();
    setNativeAlarmStatus(s);
    if (s && !alarmIsAllowed(s)) setAlarmSheetOpen(true);
  }, [tasks, nativeAlarms]);
  const alarmMissed = !!nativeAlarms && !!nativeAlarmStatus?.missedAt;
  const closeAlarmSheet = () => {
    setAlarmSheetOpen(false);
    if (nativeAlarmStatus?.missedAt && alarmIsAllowed(nativeAlarmStatus)) {
      getAndroidAlarmBridge()?.clearMissed?.();
      refreshAlarmStatus();
    }
  };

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

  // Speak the task's name (only where the phone's browser offers speech input)
  const [voiceSupported] = useState(() => canDictateTask());
  const [listening, setListening] = useState(false);
  const stopDictationRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDictationRef.current?.(), []);
  const toggleDictation = () => {
    if (listening) {
      stopDictationRef.current?.();
      setListening(false);
      return;
    }
    const stop = startTaskDictation(
      language as 'or' | 'hi' | 'en',
      text => setNewTitle(text),
      () => {
        stopDictationRef.current = null;
        setListening(false);
      }
    );
    if (stop) {
      stopDictationRef.current = stop;
      setListening(true);
    }
  };

  // The muhurta that suits the chosen kind of work, offered as one tap
  const formSuggestion = useMemo(() => {
    const pickFor: Partial<Record<TaskCategory, { key: MuhurtaKey; time: string; name: string }>> = {
      sadhana: { key: 'brahma', time: activeWindows.brahma.start, name: L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta') },
      work: { key: 'abhijit', time: activeWindows.abhijit.start, name: L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित मुहूर्त', 'Abhijit Muhurta') },
      finance: { key: 'abhijit', time: activeWindows.abhijit.start, name: L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित मुहूर्त', 'Abhijit Muhurta') },
      study: { key: 'vijaya', time: activeWindows.vijaya.start, name: L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta') },
    };
    const hit = pickFor[categorySel];
    if (!hit || (hit.key === 'abhijit' && !activeWindows.abhijit.isAuspicious)) return null;
    // Vijaya (Thursday) and Abhijit (Monday) can begin inside Rahu Kaal or Yamagandam: never offer that.
    if (evaluateTaskTimeSafety(hit.time, activeWindows)?.level === 'caution') return null;
    const cat = CATEGORY_META[categorySel].label;
    return {
      key: hit.key,
      time: hit.time,
      text: L(
        `${cat.or} ପାଇଁ ${hit.name} (${fmtT(hit.time)}) ଭଲ।`,
        `${cat.hi} के काम के लिए ${hit.name} (${fmtT(hit.time)}) अच्छा है।`,
        `${hit.name} (${fmtT(hit.time)}) suits ${cat.en.toLowerCase()}.`
      ),
    };
  }, [categorySel, activeWindows, language]);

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

  const buildPresetTask = (p: SadhanaPreset, idSuffix = ''): VedicTask => {
    const actualDueTime = resolvePresetDueTime(p, activeWindows);
    const muhurtaLabel =
      p.muhurtaKey === 'brahma'
        ? `Brahma (${activeWindows.brahma.start})`
        : p.muhurtaKey === 'abhijit'
          ? `Abhijit (${activeWindows.abhijit.start})`
          : p.muhurtaKey === 'vijaya'
            ? `Vijaya (${activeWindows.vijaya.start})`
            : undefined;
    return {
      id: `${Date.now()}${idSuffix}`,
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
  };

  /** A routine counts as added while a task made from it is still on the list. */
  const isPresetAdded = (p: SadhanaPreset) => tasks.some(item => item.title === p.title.en || item.id === `real-init-${p.id}`);

  const addPreset = (p: SadhanaPreset) => {
    if (isPresetAdded(p)) return;
    const title = p.title[language] || p.title.en;
    const newTask = buildPresetTask(p);
    setTasks(prev => [newTask, ...prev]);
    setCalendarFilter('all');
    setJustAddedToast(title);
    setTimeout(() => setJustAddedToast(null), 4000);
  };

  /** Adds every morning routine that is not on the list yet, in one go. */
  const morningPresets = SADHANA_PRESETS.filter(p => dayPartOf(resolvePresetDueTime(p, activeWindows)) === 'morning');
  const addMorningPresets = () => {
    const todo = morningPresets.filter(p => !isPresetAdded(p));
    if (!todo.length) return;
    const made = todo.map((p, i) => buildPresetTask(p, `-${i}`));
    setTasks(prev => [...made, ...prev]);
    setCalendarFilter('all');
    setJustAddedToast(L(`${formatNumber(made.length)}ଟି ଦିନଚର୍ଯ୍ୟା`, `${formatNumber(made.length)} दिनचर्या`, `${made.length} routines`));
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

  // Mere kaam: open tasks by part of the day (keeping the list order), finished ones last
  const taskGroups = useMemo(() => {
    const open = visibleTasks.filter(item => !isTaskCompletedOnDate(item, activeTargetDate));
    const done = visibleTasks.filter(item => isTaskCompletedOnDate(item, activeTargetDate));
    const PART_TITLE: Record<DayPart, string> = {
      morning: L('ସକାଳ', 'सुबह', 'Morning'),
      day: L('ଦିନ', 'दिन', 'Day'),
      evening: L('ସନ୍ଧ୍ୟା ଓ ରାତି', 'शाम और रात', 'Evening & night'),
      anytime: L('ଯେକୌଣସି ସମୟ', 'कभी भी', 'Any time'),
    };
    const PART_HINT: Record<DayPart, string> = {
      morning: `${L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} ${fmtT(activeWindows.sunrise)}`,
      day: activeWindows.abhijit.isAuspicious ? `${L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit')} ${fmtT(activeWindows.abhijit.start)}` : '',
      evening: `${L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')} ${fmtT(activeWindows.sunset)}`,
      anytime: '',
    };
    const groups: Array<{ part: DayPart | 'done'; title: string; hint: string; items: VedicTask[] }> = groupByDayPart(open).map(g => ({
      part: g.part,
      title: PART_TITLE[g.part],
      hint: PART_HINT[g.part],
      items: g.items,
    }));
    if (done.length) groups.push({ part: 'done', title: L('ହୋଇଗଲା', 'हो गए', 'Done'), hint: fmtN(done.length), items: done });
    return groups;
  }, [visibleTasks, activeTargetDate, activeWindows, language]);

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
      const { scheduled, done } = dayRecord(tasks, d);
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
    <div className="space-y-3 sm:space-y-4 animate-fade-in">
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
      {activeAlarmTask && portalToBody(
        <div data-testid="todo-ringing-alarm" className="fixed inset-0 z-[125000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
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

      {/* ═══ 3D VEDIC WATCH: always visible, first thing on the Planner (owner, 14 Dec 2026). The card follows the app theme; only the dial itself stays dark. ═══ */}
      <div>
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

      {nativeAlarmStatus && (
        <AlarmReadySheet
          open={alarmSheetOpen}
          onClose={closeAlarmSheet}
          status={nativeAlarmStatus}
          onRefresh={refreshAlarmStatus}
        />
      )}
      {alarmFixes.length === 0 && nativeAlarmStatus && (hasAlarmTasks || alarmMissed) && (
        <button
          type="button"
          data-testid="todo-alarm-check"
          onClick={() => setAlarmSheetOpen(true)}
          className={`w-full min-h-[2.75rem] px-3.5 py-2 rounded-2xl border bg-dj-surface flex items-center gap-2.5 text-left text-[0.8125rem] font-semibold cursor-pointer ${alarmMissed ? 'border-dj-bad/50' : 'border-dj-line'}`}
        >
          <Bell className={`w-4 h-4 shrink-0 ${alarmMissed ? 'text-dj-bad' : 'text-dj-good'}`} aria-hidden="true" />
          <span className="min-w-0 flex-1 leading-snug">
            {alarmMissed
              ? L('ଗୋଟିଏ ଆଲାର୍ମ ସମୟରେ ବାଜିଲା ନାହିଁ', 'एक अलार्म समय पर नहीं बजा', 'An alarm did not ring on time')
              : L('ଆଲାର୍ମର ଅନୁମତି ଅଛି', 'अलार्म की अनुमति है', 'Alarms are allowed')}
          </span>
          <span className="shrink-0 text-dj-accent">{alarmMissed ? L('ଠିକ୍ କରନ୍ତୁ', 'ठीक करें', 'Fix it') : L('ଯାଞ୍ଚ କରନ୍ତୁ', 'जाँचें', 'Test')}</span>
        </button>
      )}
      {alarmFixes.length > 0 && (
        <section
          data-testid="todo-alarm-permission"
          className="dj-gloss bg-dj-surface border border-dj-accent/40 rounded-3xl p-3.5 shadow-sm space-y-2.5"
        >
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 shrink-0 rounded-2xl bg-dj-accent/15 text-dj-accent grid place-items-center">
              <Bell className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[0.9375rem] font-bold text-dj-text leading-snug">
                {nativeAlarmStatus && !nativeAlarmStatus.notifications
                  ? L(
                      'ଆପ୍ ବନ୍ଦ ଥିଲେ ଆଲାର୍ମ ବାଜିବ ନାହିଁ',
                      'ऐप बंद होने पर अलार्म नहीं बजेगा',
                      'Alarms will not ring with the app closed'
                    )
                  : L('ଆଲାର୍ମ ଡେରିରେ ବାଜିପାରେ', 'अलार्म देर से बज सकता है', 'Alarms can ring late')}
              </h3>
              <p className="text-[0.8125rem] text-dj-muted leading-snug mt-0.5">
                {L(
                  'ଫୋନ୍‌ରେ ଏହି ଅନୁମତି ଦିଅନ୍ତୁ।',
                  'फ़ोन में यह अनुमति दें।',
                  'Allow this on your phone.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {alarmFixes.map(fix => (
              <button
                key={fix}
                type="button"
                data-testid={`todo-alarm-fix-${fix}`}
                onClick={() => {
                  setAlarmSheetOpen(true);
                  const bridge = getAndroidAlarmBridge();
                  if (!bridge) return;
                  if (fix === 'notifications') bridge.requestNotifications();
                  else if (fix === 'exact') bridge.openExactAlarmSettings();
                  else bridge.openFullScreenSettings();
                }}
                className="dj-3d-press min-h-[2.75rem] px-3.5 rounded-full bg-dj-accent text-dj-on-accent text-[0.8125rem] font-bold cursor-pointer"
              >
                {fix === 'notifications'
                  ? L('ସୂଚନା ଅନୁମତି', 'सूचना की अनुमति', 'Allow notifications')
                  : fix === 'exact'
                    ? L('ଠିକ୍ ସମୟରେ ଆଲାର୍ମ', 'ठीक समय पर अलार्म', 'Alarms on time')
                    : L('ଲକ୍ ସ୍କ୍ରିନ୍‌ରେ ପୂରା ଦେଖାନ୍ତୁ', 'लॉक स्क्रीन पर पूरा दिखे', 'Show on lock screen')}
              </button>
            ))}
          </div>
        </section>
      )}

      <ViralMuhurtaCardModal
        open={showViralMuhurtaCard}
        onClose={() => setShowViralMuhurtaCard(false)}
        windows={liveWindows}
        panchanga={livePanchanga}
        chronometry={liveChronometry}
        dateLabel={dayKey(now)}
      />


      {/* ═══ PLANNER TOOLS: four even cards (2 × 2) + one wide New task card; a tap opens the tool on its own screen ═══ */}
      <nav
        data-testid="todo-tool-grid"
        aria-label={L('ପ୍ଲାନର୍ ସାଧନ', 'प्लानर के साधन', 'Planner tools')}
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
      >
      <div className="min-w-0">
      <TodoFold
        id="all"
        art="tasks"
        stage={false}
        tileLabel={L('ମୋ କାମ', 'मेरे काम', 'My tasks')}
        title={L('ମୋ କାମ', 'मेरे काम', 'My tasks')}
        hint={L('ଆଜି, କାଲି, ୭ ଦିନ · ଖୋଜ ଓ ଫିଲ୍ଟର', 'आज, कल, ७ दिन · खोज व फ़िल्टर', 'Today, tomorrow, 7 days · search & filters')}
        value={fmtN(tasks.length)}
        subline={L(`ଆଜି ${fmtN(Math.max(0, todayProgress.total - todayProgress.done))} ବାକି`, `आज ${fmtN(Math.max(0, todayProgress.total - todayProgress.done))} बाकी`, `${fmtN(Math.max(0, todayProgress.total - todayProgress.done))} left today`)}
        open={!!openFolds['all']}
        onOpenChange={o => setFold('all', o)}
      >
      {/* ═══ WHEN: day picker on top (like Todoist's Upcoming), 7 days with their Tithi and Nakshatra ═══ */}
      <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-3 sm:p-5 shadow-sm space-y-3">
        <div role="group" aria-label={L('କେବେ', 'कब', 'When')} className="grid grid-cols-4 gap-1 rounded-2xl bg-dj-surface-2 p-1">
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
              aria-pressed={calendarFilter === f.key}
              onClick={() => setCalendarFilter(f.key)}
              className={`min-h-[2.75rem] rounded-xl px-1 text-[0.8125rem] font-semibold leading-tight transition-all cursor-pointer ${
                calendarFilter === f.key ? 'bg-dj-accent text-dj-on-accent shadow-sm' : 'text-dj-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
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
                    ? 'bg-gradient-to-b from-cosmic-gold/20 to-cosmic-gold/5 border-dj-accent text-dj-accent shadow-lg shadow-dj-accent/15'
                    : 'bg-dj-surface-2 border-dj-line text-dj-text/85 hover:border-dj-accent/35'
                }`}
              >
                {isToday && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-dj-accent text-dj-on-accent text-[0.6875rem] font-bold">
                    {t('cal_today')}
                  </span>
                )}
                <div className="text-[0.6875rem] font-medium text-dj-muted mt-1">
                  {weekday.short[language] || weekday.short.en}
                </div>
                <div className="text-[1.375rem] font-extrabold leading-tight tabular-nums mt-0.5">
                  {formatNumber(d.getDate())}
                </div>
                <div className="text-[0.6875rem] font-semibold text-dj-accent truncate mt-0.5">
                  {panchanga.shortTithi[language] || panchanga.shortTithi.en}
                </div>
                <div className="text-[0.6875rem] text-dj-info truncate">
                  ★ {panchanga.nakshatraLabel[language] || panchanga.nakshatraLabel.en}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[0.6875rem] font-mono whitespace-nowrap">
                  <span className="px-1.5 py-0.5 rounded bg-dj-surface-2 text-dj-text/85">
                    ☀️ {fmtT(panchanga.sunrise).replace(/\s*(AM|ପୂର୍ବାହ୍ନ|पूर्वाह्न)/, '')}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      dTotal > 0 && dDone === dTotal
                        ? 'bg-dj-good/20 text-dj-good'
                        : 'bg-dj-accent/15 text-dj-accent'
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

      {/* ═══ WHAT: one quiet line for the day's intention, search, then filters as two swipe rows ═══ */}
      <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-3 sm:p-5 shadow-sm space-y-3">
        <label className="flex items-center gap-2 rounded-2xl border border-dj-accent/30 bg-dj-accent/5 px-3 min-h-[2.75rem]">
          <BookmarkCheck className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="sr-only">{L('ଆଜିର ସଂକଳ୍ପ', 'आज का संकल्प', 'Today’s intention')}</span>
          <input
            type="text"
            value={dailySankalpaByDay[dayKey(activeTargetDate)] || ''}
            onChange={e => updateDailySankalpa(e.target.value)}
            placeholder={L('ଆଜିର ସଂକଳ୍ପ ଲେଖନ୍ତୁ…', 'आज का संकल्प लिखें…', 'Write today’s intention…')}
            className="flex-1 min-w-0 bg-transparent text-[0.875rem] text-dj-text placeholder:text-dj-muted focus:outline-none"
          />
        </label>

        <div className="relative">
          <Search className="w-4 h-4 text-dj-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={L('କାମ ଖୋଜନ୍ତୁ…', 'काम खोजें…', 'Search tasks…')}
            className="w-full min-h-[2.75rem] bg-dj-surface-2 border border-dj-line rounded-2xl pl-9 pr-3 text-[0.875rem] text-dj-text placeholder:text-dj-muted focus:outline-none focus:border-dj-accent"
          />
        </div>

        {/* Row 1: status, then guna (tap a guna again to show all) */}
        <div data-testid="todo-filter-status" className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1">
          {(
            [
              { id: 'all' as StatusFilter, label: L('ସବୁ', 'सभी', 'All') },
              { id: 'open' as StatusFilter, label: L('ବାକି', 'बाकी', 'Open') },
              { id: 'done' as StatusFilter, label: L('ହୋଇଗଲା', 'हो गए', 'Done') },
            ]
          ).map(st => (
            <button
              key={st.id}
              type="button"
              aria-pressed={statusFilter === st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`shrink-0 min-h-[2.5rem] px-3.5 rounded-full border text-[0.8125rem] font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === st.id ? 'bg-dj-accent border-dj-accent text-dj-on-accent' : 'bg-dj-surface-2 border-dj-line text-dj-text'
              }`}
            >
              {st.label}
            </button>
          ))}
          <span aria-hidden="true" className="shrink-0 w-px my-2 bg-dj-line" />
          {(
            [
              { id: 'Sattva' as EnergyFilter, label: L('ସତ୍ତ୍ୱ', 'सत्त्व', 'Sattva'), dot: '#0ea5e9' },
              { id: 'Rajas' as EnergyFilter, label: L('ରଜଃ', 'रजः', 'Rajas'), dot: '#f59e0b' },
              { id: 'Tamas' as EnergyFilter, label: L('ତମଃ', 'तमः', 'Tamas'), dot: '#8b5cf6' },
            ]
          ).map(g => (
            <button
              key={g.id}
              type="button"
              aria-pressed={energyFilter === g.id}
              onClick={() => setEnergyFilter(energyFilter === g.id ? 'All' : g.id)}
              className={`shrink-0 min-h-[2.5rem] px-3 rounded-full border text-[0.8125rem] font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                energyFilter === g.id ? 'bg-dj-text/10 border-dj-text/40 text-dj-text' : 'bg-dj-surface-2 border-dj-line text-dj-text'
              }`}
            >
              <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ background: g.dot }} />
              {g.label}
            </button>
          ))}
        </div>

        {/* Row 2: kind of work, each with its own colour */}
        <div data-testid="todo-filter-category" className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1">
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 min-h-[2.5rem] px-3.5 rounded-full border text-[0.8125rem] font-semibold whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all' ? 'bg-dj-accent border-dj-accent text-dj-on-accent' : 'bg-dj-surface-2 border-dj-line text-dj-text'
            }`}
          >
            {L('ସବୁ ପ୍ରକାର', 'हर तरह के', 'All kinds')}
          </button>
          {(Object.keys(CATEGORY_META) as TaskCategory[]).map(catKey => {
            const meta = CATEGORY_META[catKey];
            const on = categoryFilter === catKey;
            return (
              <button
                key={catKey}
                type="button"
                aria-pressed={on}
                onClick={() => setCategoryFilter(on ? 'all' : catKey)}
                className={`shrink-0 min-h-[2.5rem] px-3 rounded-full border text-[0.8125rem] font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  on ? 'text-white' : 'bg-dj-surface-2 border-dj-line text-dj-text'
                }`}
                style={on ? { background: meta.color, borderColor: meta.color } : undefined}
              >
                <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ background: on ? '#fff' : meta.color }} />
                {meta.label[language] || meta.label.en}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <h3 className="text-[0.9375rem] font-bold text-dj-text">
            {L('କାମ', 'काम', 'Tasks')} <span className="text-dj-muted font-semibold">({fmtN(visibleTasks.length)})</span>
          </h3>
        </div>

        {/* Task Cards */}
        {visibleTasks.length === 0 ? (
          <div
            data-testid="todo-all-empty"
            className="text-center py-8 px-4 rounded-2xl bg-dj-surface-2 border border-dj-line"
          >
            <Sparkles className="w-9 h-9 text-dj-accent/50 mx-auto mb-2" />
            {tasks.length === 0 ? (
              <>
                <p className="text-[0.9375rem] text-dj-text font-semibold">
                  {L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କାମ ନାହିଁ', 'अभी कोई काम नहीं है', 'No tasks yet')}
                </p>
                <p className="mt-1 text-[0.8125rem] text-dj-muted">
                  {L(
                    'ଉପରେ “ଆଜିର କାମ”ରେ ଲେଖନ୍ତୁ, କିମ୍ବା “ନୂଆ କାମ ଯୋଡ଼ନ୍ତୁ” ଓ “ଦିନଚର୍ଯ୍ୟା” ଟାଇଲ୍‌ରୁ ଯୋଡ଼ନ୍ତୁ।',
                    'ऊपर “आज के काम” में लिखें, या “नया काम जोड़ें” और “दिनचर्या” टाइल से जोड़ें।',
                    'Type one in “Today\u2019s tasks” above, or add one from the “Add a new task” and “Routines” tiles.'
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm text-dj-muted font-medium">
                {L(
                  'ଏହି ଫିଲ୍ଟରରେ କୌଣସି କାର୍ଯ୍ୟ ନାହିଁ।',
                  'इस चयन में कोई कार्य नहीं है।',
                  'No tasks match this filter.'
                )}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {taskGroups.map(group => (
            <div key={group.part} data-testid={`todo-group-${group.part}`} className="space-y-2">
              <div className="flex items-baseline justify-between px-1">
                <span className="text-[0.875rem] font-bold text-dj-accent">{group.title}</span>
                {group.hint && <span className="text-[0.75rem] text-dj-muted">{group.hint}</span>}
              </div>
            {group.items.map(task => {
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

              const menuOpen = menuTaskId === task.id;
              const repeatLabel =
                task.frequency === 'daily'
                  ? L('ଦୈନିକ', 'दैनिक', 'Daily')
                  : task.frequency === 'weekly'
                    ? task.weekdays
                        ?.map(w => WEEKDAY_METADATA[w]?.short[language] || WEEKDAY_METADATA[w]?.short.en)
                        .join(', ') || L('ସାପ୍ତାହିକ', 'साप्ताहिक', 'Weekly')
                    : task.frequency === 'specific_date'
                      ? task.dueDate
                        ? shortDateLabel(new Date(`${task.dueDate}T00:00:00`))
                        : L('ଥରେ', 'एक बार', 'Once')
                      : L('ମୁହୂର୍ତ୍ତ ସହ', 'मुहूर्त के साथ', 'With muhurta');
              const gunaDot =
                task.energyAlignment === 'Sattva' ? '#0ea5e9' : task.energyAlignment === 'Rajas' ? '#f59e0b' : '#8b5cf6';
              const actionBtn =
                'min-h-[2.75rem] flex-1 min-w-[3.75rem] rounded-xl border border-dj-line bg-dj-surface-2 px-1.5 py-1 flex flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold text-dj-text cursor-pointer active:scale-95';

              return (
                <SwipeToDone
                  key={task.id}
                  done={isDone}
                  doneLabel={L('ହୋଇଗଲା', 'पूरा', 'Done')}
                  undoLabel={L('ପୁଣି ଖୋଲନ୍ତୁ', 'फिर से खोलें', 'Open again')}
                  onSwipe={() => toggleTask(task.id)}
                >
                <div
                  data-testid={`todo-task-${task.id}`}
                  className={`relative overflow-hidden pl-3.5 pr-2 py-2.5 rounded-2xl border transition-all flex flex-col gap-2 ${
                    isDone
                      ? 'bg-dj-surface-2 border-dj-line opacity-70'
                      : timeSafety?.level === 'caution'
                        ? 'bg-dj-bad/5 border-dj-bad/35'
                        : 'bg-dj-surface border-dj-line'
                  }`}
                >
                  {/* Category colour on the card's edge (like list colours in Microsoft To Do) */}
                  <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1" style={{ background: cat.color }} />
                  <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-pressed={isDone}
                        aria-label={isDone ? L('ବାକି କରନ୍ତୁ', 'बाकी करें', 'Mark open') : L('ହୋଇଗଲା', 'हो गया', 'Mark done')}
                        className="w-11 h-11 -ml-1.5 -mt-1.5 shrink-0 grid place-items-center cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 rounded-full border-2 grid place-items-center transition-all ${
                            isDone ? 'text-white' : 'text-transparent'
                          }`}
                          style={{ borderColor: cat.color, background: isDone ? cat.color : 'transparent' }}
                        >
                          <Check className="w-4 h-4" strokeWidth={3} />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editTitleVal}
                              onChange={e => setEditTitleVal(e.target.value)}
                              className="flex-1 min-w-[10rem] min-h-[2.75rem] bg-dj-surface-2 border border-dj-accent/50 rounded-xl px-3 text-[0.875rem] text-dj-text focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editTimeVal}
                              onChange={e => setEditTimeVal(e.target.value)}
                              placeholder="06:00 AM"
                              className="w-28 min-h-[2.75rem] bg-dj-surface-2 border border-dj-accent/50 rounded-xl px-2 text-[0.875rem] font-mono text-dj-accent focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveEditTask(task.id)}
                              aria-label={L('ସେଭ୍', 'सेव', 'Save')}
                              className="w-11 h-11 grid place-items-center rounded-xl bg-dj-accent text-dj-on-accent cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTaskId(null)}
                              aria-label={L('ବାତିଲ୍', 'रद्द', 'Cancel')}
                              className="w-11 h-11 grid place-items-center rounded-xl bg-dj-surface-2 border border-dj-line text-dj-text cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className={`text-[0.9375rem] font-semibold leading-snug ${isDone ? 'line-through text-dj-muted' : 'text-dj-text'}`}>
                            {getTaskTitle(task)}
                          </div>
                        )}

                        {/* One quiet line of facts: time · repeat · category · guna · minutes */}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-dj-muted">
                          {task.dueTime && (
                            <span className="inline-flex items-center gap-1 font-semibold text-dj-accent whitespace-nowrap">
                              {task.alarmEnabled ? <Bell className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                              {fmtT(task.dueTime)}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <RotateCcw className="w-3 h-3" />
                            {repeatLabel}
                          </span>
                          <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[0.6875rem] font-semibold ${cat.badge}`}>
                            {cat.icon}
                            {cat.label[language] || cat.label.en}
                          </span>
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <span aria-hidden="true" className="w-2 h-2 rounded-full" style={{ background: gunaDot }} />
                            {gunaLabel}
                          </span>
                          {task.estimatedMinutes ? (
                            <span className="whitespace-nowrap">
                              {fmtN(task.estimatedMinutes)} {t('ms_td_min_short')}
                            </span>
                          ) : null}
                        </div>

                        {/* Only a warning is loud: the time falls in Rahu Kaal / Yamaganda */}
                        {!isDone && timeSafety?.level === 'caution' && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-dj-bad">
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {timeSafety.label[language]}
                            </span>
                            {timeSafety.suggestedTime12 && timeSafety.suggestedLabel && (
                              <button
                                type="button"
                                onClick={() =>
                                  shiftTaskToAuspiciousSlot(task.id, timeSafety.suggestedTime12!, timeSafety.suggestedLabel![language])
                                }
                                className="min-h-[2rem] rounded-full bg-dj-good/15 border border-dj-good/40 px-2.5 text-[0.75rem] font-semibold text-dj-good cursor-pointer"
                              >
                                {L('ଶୁଭ ସମୟକୁ ନିଅନ୍ତୁ', 'शुभ समय पर ले जाएँ', 'Move to a good time')}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        data-testid={`todo-task-more-${task.id}`}
                        aria-expanded={menuOpen}
                        aria-label={L('ଆଉ ବିକଳ୍ପ', 'और विकल्प', 'More options')}
                        onClick={() => setMenuTaskId(menuOpen ? null : task.id)}
                        className={`w-11 h-11 -mr-1 -mt-1.5 shrink-0 grid place-items-center rounded-full cursor-pointer ${menuOpen ? 'bg-dj-surface-2 text-dj-accent' : 'text-dj-muted'}`}
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                  </div>

                  {/* Actions, one tap away (not five buttons on every card) */}
                  {menuOpen && (
                    <div data-testid={`todo-task-actions-${task.id}`} className="flex gap-1.5 pl-8">
                      <button
                        type="button"
                        onClick={() => {
                          startFocusDuration(task.estimatedMinutes || 24, task.id);
                          setMenuTaskId(null);
                          setFold('focus', true);
                        }}
                        className={actionBtn}
                      >
                        <Play className="w-4 h-4 text-[#0f766e]" />
                        {L('ଫୋକସ୍', 'फोकस', 'Focus')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSubtaskForId(prev => (prev === task.id ? null : task.id));
                          setInlineSubtaskVal('');
                        }}
                        className={actionBtn}
                      >
                        <ListPlus className="w-4 h-4 text-dj-accent" />
                        {L('ପଦକ୍ଷେପ', 'चरण', 'Step')}
                      </button>
                      <button type="button" onClick={() => startEditTask(task)} className={actionBtn}>
                        <Edit3 className="w-4 h-4 text-dj-info" />
                        {L('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
                      </button>
                      {task.alarmEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            setRingtoneStudioTargetTaskId(task.id);
                            setShowRingtoneStudio(true);
                          }}
                          title={isCustom ? task.customAudioName || '' : ringtone.name[language] || ringtone.name.en}
                          className={actionBtn}
                        >
                          {isTaskPlaying ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-dj-good" />}
                          {L('ଧ୍ୱନି', 'ध्वनि', 'Sound')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          deleteTask(task.id);
                          setMenuTaskId(null);
                        }}
                        className={`${actionBtn} !border-dj-bad/40 !text-dj-bad`}
                      >
                        <Trash2 className="w-4 h-4" />
                        {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Delete')}
                      </button>
                    </div>
                  )}

                  {/* Interactive Subtasks Checklist + Inline Add Input */}
                  {((task.subtasks && task.subtasks.length > 0) || addingSubtaskForId === task.id) && (
                    <div className="pl-8 flex flex-wrap items-center gap-1.5">
                      {task.subtasks?.map(st => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleSubtask(task.id, st.id)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
                            st.done
                              ? 'bg-dj-good/15 border-dj-good/35 text-dj-good line-through'
                              : 'bg-dj-surface-2 border-dj-line text-dj-text/85 hover:border-dj-accent/40'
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
                            className="bg-dj-surface-2 border border-dj-accent/50 rounded-lg px-2.5 py-1 text-[0.6875rem] text-dj-text focus:outline-none w-40"
                          />
                          <button
                            type="button"
                            onClick={() => addInlineSubtask(task.id)}
                            className="px-2 py-1 rounded-lg bg-dj-accent text-dj-on-accent text-[0.6875rem] font-black cursor-pointer"
                          >
                            {L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                </SwipeToDone>
              );
            })}
            </div>
            ))}
          </div>
        )}
        {tasks.length > 0 && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              data-testid="todo-clear-starter-btn"
              onClick={() => setTasks([])}
              className="min-h-[2.75rem] px-4 rounded-full border border-dj-bad/30 text-[0.8125rem] font-semibold text-dj-bad cursor-pointer"
            >
              {L('ପୂରା ସୂଚୀ ଖାଲି କରନ୍ତୁ', 'पूरी सूची खाली करें', 'Clear the whole list')}
            </button>
          </div>
        )}
      </section>

      </TodoFold>
      </div>

      <div className="min-w-0">
      <TodoFold
        id="presets"
        art="routine"
        stage={false}
        tileLabel={L('ଦିନଚର୍ଯ୍ୟା', 'दिनचर्या', 'Routines')}
        title={L('ତିଆରି ଦିନଚର୍ଯ୍ୟା', 'तैयार दिनचर्या', 'Ready routines')}
        hint={L('ଆଜିର ସୂର୍ଯ୍ୟୋଦୟ ଓ ମୁହୂର୍ତ୍ତ ସମୟରେ', 'आज के सूर्योदय व मुहूर्त के समय पर', 'At today’s sunrise and muhurta times')}
        value={fmtN(SADHANA_PRESETS.length)}
        subline={L('ଗୋଟିଏ ଟ୍ୟାପ୍‌ରେ ଯୋଡ଼ନ୍ତୁ', 'एक टैप में जोड़ें', 'Add in one tap')}
        open={!!openFolds['presets']}
        onOpenChange={o => setFold('presets', o)}
      >
      {/* ═══ 5. 1-CLICK DYNAMIC DAILY WORK & SADHANA PRESETS ═══ */}
      <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-4 sm:p-6 shadow-sm">
        <DayArc
          windows={activeWindows}
          nowMinutes={now.getHours() * 60 + now.getMinutes()}
          fmtT={fmtT}
          title={L('ଆଜିର ଦିନ, ଶୁଭ ସମୟ ସହ', 'आज का दिन, शुभ समय के साथ', 'Today, with the good times')}
          label={k =>
            k === 'brahma'
              ? L('ବ୍ରହ୍ମ', 'ब्रह्म', 'Brahma')
              : k === 'sunrise'
                ? L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')
                : k === 'abhijit'
                  ? L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit')
                  : k === 'vijaya'
                    ? L('ବିଜୟ', 'विजय', 'Vijaya')
                    : L('ଗୋଧୂଳି', 'गोधूलि', 'Godhuli')
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 mb-1">
          <span className="text-[0.8125rem] text-dj-muted" data-testid="todo-presets-count">
            {L(
              `${fmtN(SADHANA_PRESETS.filter(isPresetAdded).length)} ଯୋଡ଼ା, ${fmtN(SADHANA_PRESETS.filter(p => !isPresetAdded(p)).length)} ବାକି`,
              `${fmtN(SADHANA_PRESETS.filter(isPresetAdded).length)} जुड़े, ${fmtN(SADHANA_PRESETS.filter(p => !isPresetAdded(p)).length)} बाकी`,
              `${SADHANA_PRESETS.filter(isPresetAdded).length} added, ${SADHANA_PRESETS.filter(p => !isPresetAdded(p)).length} left`
            )}
          </span>
          <button
            type="button"
            data-testid="todo-presets-add-morning"
            onClick={addMorningPresets}
            disabled={morningPresets.every(isPresetAdded)}
            className="min-h-[2.75rem] px-3.5 rounded-full border border-dj-accent/60 text-[0.8125rem] font-semibold text-dj-accent disabled:opacity-45"
          >
            {L('ସକାଳର ସବୁ ଯୋଡ଼ନ୍ତୁ', 'सुबह के सब जोड़ें', 'Add all morning ones')}
          </button>
        </div>
        <div className="flex justify-end mb-1">
          <button
            type="button"
            onClick={syncAllTasksToRealMuhurtas}
            className="min-h-[2.75rem] px-3.5 rounded-full bg-dj-surface-2 border border-dj-accent/40 text-[0.8125rem] font-semibold text-dj-accent flex items-center gap-1.5"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
          {SADHANA_PRESETS.map(p => {
            const title = p.title[language] || p.title.en;
            const liveDue = resolvePresetDueTime(p, activeWindows);
            const catMeta = CATEGORY_META[p.category];
            const added = isPresetAdded(p);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => addPreset(p)}
                data-testid={`todo-preset-${p.id}`}
                aria-pressed={added}
                className={`dj-3d-press relative overflow-hidden pl-3.5 pr-3 py-2.5 rounded-2xl bg-dj-surface border text-left flex items-center gap-3 min-h-[3.75rem] ${added ? '' : 'border-dj-line'}`}
                style={added ? { borderColor: catMeta.color } : undefined}
              >
                <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1" style={{ background: catMeta.color }} />
                <span
                  className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${added ? '' : 'bg-dj-accent/15'}`}
                  style={added ? { background: catMeta.color, color: '#fff' } : undefined}
                >
                  {added ? <Check className="w-5 h-5" strokeWidth={3} /> : <Plus className="w-5 h-5 text-dj-accent" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[0.875rem] font-semibold text-dj-text leading-snug line-clamp-2">
                    {title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[0.75rem] text-dj-muted mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-dj-accent" />
                    <span className="font-semibold text-dj-accent">{fmtT(liveDue)}</span>
                    <span className={`px-1.5 py-px rounded-full text-[0.6875rem] font-semibold ${catMeta.badge}`}>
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

      <div className="min-w-0">
      <TodoFold
        id="focus"
        art="timer"
        stage={false}
        tileLabel={L('ଧ୍ୟାନ ଟାଇମର୍', 'फोकस टाइमर', 'Focus timer')}
        title={L('ଧ୍ୟାନ ଟାଇମର୍', 'फोकस टाइमर', 'Focus timer')}
        hint={L('୧ ଘଡ଼ି = ୨୪ ମିନିଟ୍', '१ घटी = २४ मिनट', '1 Ghati = 24 minutes')}
        value={fmtTimer(focusRemainingSec)}
        subline={focusRunning ? L('ଚାଲୁଛି', 'चल रहा है', 'Running') : L('୧ ଘଡ଼ି = ୨୪ ମିନିଟ୍', '१ घटी = २४ मिनट', '1 Ghati = 24 min')}
        open={!!openFolds['focus']}
        onOpenChange={o => setFold('focus', o)}
      >
      {/* ═══ FOCUS TIMER: one big ring (like TickTick's focus screen), Vedic lengths as chips ═══ */}
      <section
        data-testid="todo-focus-panel"
        className="dj-gloss dj-gloss-still bg-dj-surface border border-dj-line rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col items-center gap-4"
      >
        {focusTask && (
          <span className="max-w-full truncate rounded-full bg-dj-accent/15 px-3 py-1 text-[0.8125rem] font-semibold text-dj-accent">
            {getTaskTitle(focusTask)}
          </span>
        )}
        <FocusDiya
          leftPct={focusTotalSec > 0 ? (focusRemainingSec / focusTotalSec) * 100 : 0}
          running={focusRunning}
          label={L('ବାକି ସମୟ', 'बचा समय', 'Time left') + ' ' + fmtTimer(focusRemainingSec)}
        />
        <div className="text-center -mt-1">
          <div data-testid="todo-focus-time" className="text-[2.75rem] font-black tabular-nums leading-none text-dj-text">
            {fmtTimer(focusRemainingSec)}
          </div>
          <div className="mt-1.5 text-[0.8125rem] text-dj-muted">
            {focusRunning
              ? `${L('ଚାଲୁଛି', 'चल रहा है', 'Running')} · ${formatNumber(focusProgressPct)}% ${L('ପୂର୍ଣ୍ଣ', 'पूर्ण', 'done')}`
              : `${formatNumber(focusProgressPct)}% ${L('ପୂର୍ଣ୍ଣ', 'पूर्ण', 'done')}`}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {(
            [
              { mins: 11, label: L('୧୧ ମି · ଧ୍ୟାନ', '११ मि · ध्यान', '11 min · Dhyana') },
              { mins: 24, label: L('୨୪ ମି · ୧ ଘଡ଼ି', '२४ मि · १ घटी', '24 min · 1 Ghati') },
              { mins: 48, label: L('୪୮ ମି · ୧ ମୁହୂର୍ତ୍ତ', '४८ मि · १ मुहूर्त', '48 min · 1 Muhurta') },
              { mins: 25, label: L('୨୫ ମି · ଫୋକସ୍', '२५ मि · फोकस', '25 min · Focus') },
              { mins: 5, label: L('୫ ମି · ବିଶ୍ରାମ', '५ मि · विश्राम', '5 min · Break') },
            ]
          ).map(preset => (
            <button
              key={preset.mins}
              type="button"
              aria-pressed={focusTotalSec === preset.mins * 60}
              onClick={() => startFocusDuration(preset.mins, focusTaskId || undefined)}
              className={`min-h-[2.75rem] px-3 rounded-full text-[0.8125rem] font-semibold border transition-all active:scale-95 ${
                focusTotalSec === preset.mins * 60
                  ? 'bg-[#0f766e] border-[#0f766e] text-white'
                  : 'bg-dj-surface-2 border-dj-line text-dj-text'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="todo-focus-start"
            onClick={() => setFocusRunning(r => !r)}
            className="dj-3d-press min-h-[3rem] min-w-[9rem] px-6 rounded-full bg-dj-accent text-dj-on-accent text-[1rem] font-bold flex items-center justify-center gap-2 shadow-md"
          >
            {focusRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            <span>{focusRunning ? L('ଅଟକାନ୍ତୁ', 'रोकें', 'Pause') : L('ଆରମ୍ଭ', 'शुरू करें', 'Start')}</span>
          </button>
          <button
            type="button"
            onClick={resetFocusTimer}
            aria-label={L('ପୁଣି ଆରମ୍ଭ', 'फिर से', 'Reset')}
            className="dj-3d-press w-12 h-12 rounded-full bg-dj-surface-2 border border-dj-line text-dj-text grid place-items-center"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </section>

      </TodoFold>
      </div>

      <div className="min-w-0">
      <TodoFold
        id="stats"
        art="progress"
        stage={false}
        tileLabel={L('ମୋ ପ୍ରଗତି', 'मेरी प्रगति', 'My progress')}
        title={L('ମୋ ପ୍ରଗତି', 'मेरी प्रगति', 'My progress')}
        hint={L('କର୍ମ ଚକ୍ର, ଗୁଣ ସନ୍ତୁଳନ, ୭ ଦିନ', 'कर्म चक्र, गुण संतुलन, ७ दिन', 'Karma chakra, guna balance, 7 days')}
        value={`${fmtN(todayProgress.pct)}%`}
        subline={L(`ଲଗାତାର ${fmtN(streak)} ଦିନ`, `लगातार ${fmtN(streak)} दिन`, `${fmtN(streak)}-day streak`)}
        open={!!openFolds['stats']}
        onOpenChange={o => setFold('stats', o)}
      >
      {/* ═══ 7. PRECISION MULTI-RING KARMA TELEMETRY COCKPIT + REAL 7-DAY ANALYTICS ═══ */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-4 sm:p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-dj-text">
                  {t('ms_td_progress')}
                </h3>
                <p className="text-[0.6875rem] text-dj-muted">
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
                icon: <Flame className="w-3.5 h-3.5 text-dj-accent" />,
                label: t('ms_td_streak'),
                value: `${fmtN(streak)} ${t('palm_day')}`,
              },
              {
                icon: <CheckCircle2 className="w-3.5 h-3.5 text-dj-good" />,
                label: t('ms_td_done'),
                value: fmtN(doneCount),
              },
              {
                icon: <Circle className="w-3.5 h-3.5 text-dj-info" />,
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
                className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5 text-center"
              >
                <div className="flex items-center justify-center gap-1 text-[0.6875rem] uppercase tracking-wider text-dj-muted">
                  {s.icon}
                  <span className="truncate">{s.label}</span>
                </div>
                <div className="mt-1 text-base font-extrabold text-dj-text tabular-nums">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Guna Energy Balance + Real Interactive 7-Day Karma Completion Trend */}
        <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-dj-text">
                  {t('ms_td_energy')}
                </h3>
                <p className="text-[0.6875rem] text-dj-muted">{t('ms_td_energy_sub')}</p>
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
                    chip: 'bg-dj-info/15 border border-dj-info/30 text-dj-info',
                  },
                  {
                    key: 'Rajas' as const,
                    label: L(
                      'ରଜଃ — ସକ୍ରିୟ କର୍ମ ଓ କ୍ୟାରିୟର',
                      'रजः — सक्रिय कर्म व करियर',
                      'Rajas — Action & Career'
                    ),
                    color: 'from-amber-400 to-orange-500',
                    chip: 'bg-dj-accent/15 border border-dj-accent/30 text-dj-accent',
                  },
                  {
                    key: 'Tamas' as const,
                    label: L(
                      'ତମଃ — ବିଶ୍ରାମ ଓ ପୁନର୍ଶକ୍ତି',
                      'तमः — विश्राम व स्वास्थ्य',
                      'Tamas — Rest & Recovery'
                    ),
                    color: 'from-violet-400 to-purple-500',
                    chip: 'bg-violet-500/15 border border-violet-400/30 text-violet-500',
                  },
                ]
              ).map(g => {
                const stat = gunaRingMetrics[g.key];
                const openCount = energyCounts[g.key];
                const fill = gunaFillPct(stat.done, stat.total);
                return (
                  <div
                    key={g.key}
                    data-testid={`todo-guna-${g.key}`}
                    className="bg-dj-surface-2 p-3 rounded-2xl border border-dj-line"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-[0.6875rem] font-bold px-2.5 py-0.5 rounded-lg ${g.chip}`}>
                        {g.label}
                      </span>
                      <span className="text-[0.6875rem] font-bold text-dj-text/85 tabular-nums shrink-0">
                        {stat.total > 0
                          ? `${fmtN(stat.done)}/${fmtN(stat.total)} ${L('ସରିଛି', 'पूरे', 'done')} · ${fmtN(openCount)} ${t('ms_td_open')}`
                          : L('ଆଜି କୌଣସି କାମ ନାହିଁ', 'आज कोई काम नहीं', 'Nothing today')}
                      </span>
                    </div>
                    {stat.total > 0 && stat.total <= 12 ? (
                      <div className="flex gap-1 h-2.5" aria-hidden="true">
                        {Array.from({ length: stat.total }, (_, i) => (
                          <span
                            key={i}
                            className={`flex-1 rounded-full border ${i < stat.done ? `bg-gradient-to-r ${g.color} border-transparent` : 'border-dj-line'}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="h-2.5 bg-dj-bg rounded-full overflow-hidden border border-dj-line" aria-hidden="true">
                        <div
                          data-testid={`todo-guna-fill-${g.key}`}
                          className={`h-full rounded-full bg-gradient-to-r ${g.color} transition-all duration-700`}
                          style={{ width: `${fill}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Last 7 days: real done/planned bars with the percent line (Dec 2026 redesign) */}
          <div className="bg-dj-surface-2 border border-dj-line rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-[0.75rem] font-bold mb-2">
              <span className="text-dj-text">{L('ବିଗତ ୭ ଦିନ', 'पिछले ७ दिन', 'Last 7 days')}</span>
              <span className="text-dj-accent tabular-nums">
                {fmtN(streak)} {L('ଦିନ ଧାରା', 'दिन लगातार', 'day streak')}
              </span>
            </div>
            <PlannerWeekChart
              rows={past7DaysHistory.map(row => ({
                key: row.key,
                label: row.isToday ? L('ଆଜି', 'आज', 'Today') : row.label,
                done: row.done,
                scheduled: row.scheduled,
                isToday: row.isToday,
                isSelected: dayKey(activeTargetDate) === row.key,
              }))}
              fmtN={fmtN}
              allDoneLabel={L('ସବୁ ସରିଲେ = ୧୦୦%', 'सब पूरे = १००%', 'All done = 100%')}
              ariaLabel={L('ବିଗତ ୭ ଦିନର ସରିଥିବା କାମ', 'पिछले ७ दिन के पूरे काम', 'Tasks done in the last 7 days')}
              onPick={key => {
                const row = past7DaysHistory.find(r => r.key === key);
                if (!row) return;
                setSelectedCalendarDate(row.date);
                setCalendarFilter(row.isToday ? 'today' : 'custom_date');
              }}
            />
          </div>
        </section>
      </div>

      </TodoFold>
      </div>

      <div className="col-span-2 lg:col-span-4">
      <TodoFold
        id="new"
        art="add"
        wide
        stage={false}
        tileLabel={L('ନୂଆ କାମ ଯୋଡ଼ନ୍ତୁ', 'नया काम जोड़ें', 'Add a new task')}
        title={L('ନୂଆ କାମ', 'नया काम', 'New task')}
        hint={L('ଦୋହରାଇବା, ଶୁଭ ସମୟ, ଆଲାର୍ମ, ଉପ-କାମ', 'दोहराना, शुभ समय, अलार्म, उप-काम', 'Repeat, good time, alarm, sub-tasks')}
        subline={L('ଦୋହରାଇବା, ଶୁଭ ସମୟ, ଆଲାର୍ମ, ଉପ-କାମ', 'दोहराना, शुभ समय, अलार्म, उप-काम', 'Repeat, good time, alarm, sub-tasks')}
        open={!!openFolds['new']}
        onOpenChange={o => setFold('new', o)}
      >
      {/* ═══ 6. ADVANCED TASK CREATION WORKSTATION ═══ */}
      <section className="dj-gloss bg-dj-surface border border-dj-line rounded-3xl p-4 sm:p-6 shadow-sm">
        <form onSubmit={addTask} className="space-y-4">
          {/* Name: type or speak, or start from a common task (advanced form, owner's pick Dec 2026) */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              data-testid="todo-new-title"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder={L('କାମର ନାମ ଲେଖନ୍ତୁ କିମ୍ବା କୁହନ୍ତୁ', 'काम का नाम लिखें या बोलें', 'Type or say the task')}
              aria-label={L('କାମର ନାମ', 'काम का नाम', 'Task name')}
              className="flex-1 min-w-0 min-h-[3rem] bg-dj-surface-2 border border-dj-accent/60 rounded-2xl px-4 text-[1rem] text-dj-text placeholder:text-dj-muted focus:outline-none focus:border-dj-accent"
            />
            {voiceSupported && (
              <button
                type="button"
                data-testid="todo-new-voice"
                aria-pressed={listening}
                aria-label={listening ? L('ଶୁଣିବା ବନ୍ଦ', 'सुनना बंद करें', 'Stop listening') : L('କୁହନ୍ତୁ', 'बोलकर लिखें', 'Speak')}
                onClick={toggleDictation}
                className={`dj-3d-press w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${listening ? 'bg-dj-bad text-white' : 'bg-dj-accent text-dj-on-accent'}`}
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </div>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1" data-testid="todo-new-templates">
            {TASK_TEMPLATES.map(tp => (
              <button
                key={tp.id}
                type="button"
                onClick={() => {
                  setNewTitle(L(tp.title.or, tp.title.hi, tp.title.en));
                  setCategorySel(tp.category);
                }}
                className="shrink-0 min-h-[2.25rem] px-3 rounded-full border border-dj-line bg-dj-surface-2 text-[0.8125rem] text-dj-text whitespace-nowrap"
              >
                + {L(tp.title.or, tp.title.hi, tp.title.en)}
              </button>
            ))}
          </div>

          {/* The day's good times on one strip, with the time picked */}
          <div className="bg-dj-surface-2 border border-dj-line rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[0.8125rem] font-semibold">
              <span className="text-dj-accent">{L('ଶୁଭ ସମୟ ପଟି', 'शुभ समय पट्टी', 'Good-time strip')} · {shortDateLabel(activeTargetDate)}</span>
              {formTimeSafety && formTimeSafety.level !== 'neutral' && (
                <span data-testid="todo-strip-verdict" className={formTimeSafety.level === 'caution' ? 'text-dj-bad' : 'text-dj-good'}>
                  {formTimeSafety.level === 'caution' ? L('ଅଶୁଭ ସମୟ, ବଦଳାନ୍ତୁ', 'अशुभ समय, बदलें', 'Bad time, change it') : L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time')}
                </span>
              )}
            </div>
            <ShubhStrip
              windows={activeWindows}
              chosenTime={dueTime}
              fmtN={fmtN}
              ariaLabel={L('ଦିନର ଶୁଭ ଓ ଅଶୁଭ ସମୟ', 'दिन के शुभ और अशुभ समय', 'Good and bad times of the day')}
            />
            <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1">
              {[
                { label: t('brahma_muhurta'), key: 'brahma' as MuhurtaKey, tStr: activeWindows.brahma.start },
                { label: t('sunrise'), key: 'any' as MuhurtaKey, tStr: activeWindows.sunrise },
                { label: t('abhijit'), key: 'abhijit' as MuhurtaKey, tStr: activeWindows.abhijit.start },
                { label: L('ବିଜୟ', 'विजय', 'Vijaya'), key: 'vijaya' as MuhurtaKey, tStr: activeWindows.vijaya.start },
              ].map(chip => (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={dueTime === chip.tStr}
                  onClick={() => applyMuhurtaTimeToForm(chip.key, chip.tStr)}
                  className={`shrink-0 min-h-[2.25rem] px-2.5 rounded-xl border text-[0.75rem] font-semibold whitespace-nowrap ${
                    dueTime === chip.tStr ? 'bg-dj-accent/15 border-dj-accent text-dj-accent' : 'bg-dj-surface border-dj-line text-dj-text'
                  }`}
                >
                  <span className={evaluateTaskTimeSafety(chip.tStr, activeWindows)?.level === 'caution' ? 'text-dj-bad' : 'text-dj-good'}>●</span> {chip.label} {fmtT(chip.tStr)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowTimePicker(true)}
                className="shrink-0 min-h-[2.25rem] px-2.5 rounded-xl border border-dj-accent/45 bg-dj-surface text-[0.75rem] font-bold text-dj-accent whitespace-nowrap flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5" />
                {L('ନିଜ ସମୟ', 'अपना समय', 'Own time')} · {fmtT(dueTime)}
              </button>
            </div>
            {formTimeSafety && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold border ${
                  formTimeSafety.level === 'caution'
                    ? 'bg-dj-bad/12 border-dj-bad/40 text-dj-bad'
                    : formTimeSafety.level === 'auspicious'
                      ? 'bg-dj-good/12 border-dj-good/35 text-dj-good'
                      : 'bg-dj-surface-2 border-dj-line text-dj-text/85'
                }`}
              >
                <div className="flex items-center gap-2">
                  {formTimeSafety.level === 'caution' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-dj-bad shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-dj-good shrink-0" />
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-dj-on-accent font-black text-[0.6875rem] transition-colors cursor-pointer"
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

          {/* One-tap suggestion: the muhurta that suits this kind of work */}
          {formSuggestion && dueTime !== formSuggestion.time && (
            <div data-testid="todo-new-suggestion" className="flex items-center gap-2.5 rounded-2xl border border-dj-good/60 bg-dj-good/10 px-3 py-2">
              <Sparkles className="w-4 h-4 text-dj-good shrink-0" aria-hidden="true" />
              <span className="flex-1 text-[0.8125rem] text-dj-text leading-snug">{formSuggestion.text}</span>
              <button
                type="button"
                onClick={() => applyMuhurtaTimeToForm(formSuggestion.key, formSuggestion.time)}
                className="min-h-[2.25rem] px-3 rounded-xl bg-dj-good text-white text-[0.75rem] font-bold shrink-0"
              >
                {L('ଲଗାନ୍ତୁ', 'लगाएँ', 'Use it')}
              </button>
            </div>
          )}

          {/* Kind of work, guna and repeat: the app's own options, compact */}
            <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1">
              {(Object.keys(CATEGORY_META) as TaskCategory[]).map(catKey => {
                const meta = CATEGORY_META[catKey];
                const on = categorySel === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCategorySel(catKey)}
                    className={`shrink-0 min-h-[2.5rem] px-3 rounded-full border text-[0.8125rem] font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                      on ? 'text-white' : 'bg-dj-surface-2 border-dj-line text-dj-text'
                    }`}
                    style={on ? { background: meta.color, borderColor: meta.color } : undefined}
                  >
                    {meta.icon}
                    {meta.label[language] || meta.label.en}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'Sattva' as const, label: L('ସତ୍ତ୍ୱ · ଶୁଦ୍ଧତା', 'सत्त्व · शुद्धता', 'Sattva · purity'), dot: '#0ea5e9' },
                  { id: 'Rajas' as const, label: L('ରଜଃ · କର୍ମ', 'रजः · कर्म', 'Rajas · action'), dot: '#f59e0b' },
                  { id: 'Tamas' as const, label: L('ତମଃ · ବିଶ୍ରାମ', 'तमः · विश्राम', 'Tamas · rest'), dot: '#8b5cf6' },
                ]
              ).map(g => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={energy === g.id}
                  onClick={() => setEnergy(g.id)}
                  className={`min-h-[2.75rem] px-2 rounded-xl border text-[0.8125rem] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    energy === g.id ? 'bg-dj-text/10 border-dj-text/40 text-dj-text' : 'bg-dj-surface-2 border-dj-line text-dj-text'
                  }`}
                >
                  <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: g.dot }} />
                  <span className="truncate">{g.label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { key: 'daily' as const, label: L('ପ୍ରତିଦିନ', 'प्रतिदिन', 'Every day') },
                  { key: 'weekly' as const, label: L('ସପ୍ତାହର ବାର', 'सप्ताह के वार', 'Weekdays') },
                  { key: 'specific_date' as const, label: L('ତାରିଖ / ତିଥି', 'तारीख / तिथि', 'Date / tithi') },
                  { key: 'muhurta_sync' as const, label: L('ମୁହୂର୍ତ୍ତ ସିଙ୍କ୍', 'मुहूर्त सिंक', 'Muhurta sync') },
                ]
              ).map(f => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={frequencySel === f.key}
                  onClick={() => setFrequencySel(f.key)}
                  className={`min-h-[2.75rem] px-1 rounded-xl border text-[0.75rem] font-semibold leading-tight cursor-pointer ${
                    frequencySel === f.key ? 'bg-dj-accent/15 border-dj-accent text-dj-accent' : 'bg-dj-surface-2 border-dj-line text-dj-text'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {frequencySel === 'weekly' && (
              <div className="pt-2 border-t border-dj-line animate-fade-in">
                <div className="text-[0.6875rem] text-dj-muted mb-2">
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
                            ? 'bg-dj-accent text-dj-on-accent shadow-md'
                            : 'bg-dj-surface-2 border border-dj-line text-dj-muted hover:text-dj-text'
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
              <div className="pt-2 border-t border-dj-line animate-fade-in flex flex-col sm:flex-row gap-3 items-center">
                <label className="text-[0.6875rem] text-dj-muted flex items-center gap-2">
                  <CalendarIcon className="w-3.5 h-3.5 text-dj-accent" />
                  <span>{t('cal_select_date')}:</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowDatePicker(true)}
                  className="px-4 py-2 rounded-xl bg-dj-surface-2 hover:bg-dj-line/40 border border-dj-accent/50 text-xs font-bold text-dj-accent flex items-center gap-2 transition-all cursor-pointer"
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>{dueDate || todayStr()}</span>
                </button>
              </div>
            )}

          {/* Alarm tone in one row */}
          <div className="flex flex-wrap items-center gap-2">
            <Bell className="w-4 h-4 text-dj-accent shrink-0" aria-hidden="true" />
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
                        className="flex-1 min-w-0 bg-dj-surface-2 hover:bg-dj-line/40 border border-dj-accent/40 hover:border-dj-accent rounded-xl px-2.5 py-2 text-xs font-bold text-dj-text flex items-center justify-between gap-2 transition-all cursor-pointer"
                        title={L(
                          `ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ ଖୋଲନ୍ତୁ (${fmtN(BUILTIN_RINGTONES.length)}ଟି ଶ୍ରେଷ୍ଠ ଧ୍ୱନି + ନିଜ ଗୀତ)`,
                          `रिंगटोन स्टूडियो खोलें (${fmtN(BUILTIN_RINGTONES.length)} श्रेष्ठ धुन + अपना गाना)`,
                          `Open Ringtone Studio (${BUILTIN_RINGTONES.length} Luxury Tones + My Songs)`
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {isCustomSelected ? (
                            <span className="w-5 h-5 rounded-md bg-dj-good/20 text-dj-good flex items-center justify-center shrink-0">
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
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-dj-accent/15 border border-dj-accent/35 text-[0.6875rem] font-black text-dj-accent shrink-0">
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
                            ? 'bg-emerald-400 text-dj-on-accent border-dj-good/40 shadow-md shadow-emerald-500/30'
                            : 'bg-dj-surface-2 border-dj-accent/40 text-dj-accent hover:bg-dj-line/40'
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
            <span className="shrink-0">
                <label className="cursor-pointer px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500/15 to-teal-500/15 hover:from-emerald-500/25 hover:to-teal-500/25 border border-dj-good/40 text-dj-good text-[0.6875rem] font-bold flex items-center gap-1.5 transition-all w-full justify-center">
                  <Upload className="w-3.5 h-3.5 text-dj-good shrink-0" />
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
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced(v => !v)}
            className="inline-flex items-center gap-1.5 text-[0.6875rem] font-bold text-dj-accent/90 hover:text-dj-accent transition-colors cursor-pointer"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
            />
            {t('ms_td_more')}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-dj-surface-2 border border-dj-line rounded-2xl p-4 animate-cosmic-rise">
              <label className="text-[0.6875rem] text-dj-muted space-y-1">
                {t('ms_td_muhurta')}
                <select
                  value={muhurtaSel}
                  onChange={e => setMuhurtaSel(e.target.value as MuhurtaKey)}
                  className="block w-full bg-dj-surface-2 border border-dj-line rounded-lg px-2 py-2 text-xs text-dj-text focus:outline-none focus:border-dj-accent cursor-pointer"
                >
                  <option value="any">{t('ms_td_any')}</option>
                  <option value="brahma">{t('brahma_muhurta')}</option>
                  <option value="abhijit">{t('abhijit')}</option>
                  <option value="vijaya">{L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')}</option>
                </select>
              </label>

              <label className="text-[0.6875rem] text-dj-muted space-y-1">
                {t('ms_td_priority')}
                <select
                  value={prioritySel}
                  onChange={e => setPrioritySel(e.target.value as PriorityLevel)}
                  className="block w-full bg-dj-surface-2 border border-dj-line rounded-lg px-2 py-2 text-xs text-dj-text focus:outline-none focus:border-dj-accent cursor-pointer"
                >
                  <option value="high">{t('ms_td_high')}</option>
                  <option value="medium">{t('ms_td_med')}</option>
                  <option value="low">{t('ms_td_low')}</option>
                </select>
              </label>

              <label className="text-[0.6875rem] text-dj-muted space-y-1">
                {L('ଫୋକସ୍ ଅବଧି', 'फोकस अवधि', 'Focus Target')}
                <select
                  value={estimatedMinsSel}
                  onChange={e => setEstimatedMinsSel(Number(e.target.value))}
                  className="block w-full bg-dj-surface-2 border border-dj-line rounded-lg px-2 py-2 text-xs text-dj-text focus:outline-none focus:border-dj-accent cursor-pointer"
                >
                  <option value={11}>{L('୧୧ ମିନିଟ୍', '११ मिनट', '11 min')}</option>
                  <option value={24}>{L('୨୪ ମିନିଟ୍ (୧ ଘଡ଼ି)', '२४ मिनट (१ घटी)', '24 min (1 Ghati)')}</option>
                  <option value={25}>{L('୨୫ ମିନିଟ୍ (ପୋମୋଡୋରୋ)', '२५ मिनट (पोमोडोरो)', '25 min (Pomodoro)')}</option>
                  <option value={48}>{L('୪୮ ମିନିଟ୍ (୧ ମୁହୂର୍ତ୍ତ)', '४८ मिनट (१ मुहूर्त)', '48 min (1 Muhurta)')}</option>
                  <option value={60}>{L('୬୦ ମିନିଟ୍', '६० मिनट', '60 min')}</option>
                </select>
              </label>

              <label className="text-[0.6875rem] text-dj-muted space-y-1">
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
                  className="block w-full bg-dj-surface-2 border border-dj-line rounded-lg px-2 py-2 text-xs text-dj-text focus:outline-none focus:border-dj-accent"
                />
              </label>
            </div>
          )}
          <button
            type="submit"
            data-testid="todo-new-submit"
            className="dj-3d-press sticky bottom-2 z-10 w-full min-h-[3.25rem] rounded-2xl bg-dj-accent text-dj-on-accent text-[1rem] font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            {t('add_task')}
          </button>
        </form>
      </section>

      </TodoFold>
      </div>
      </nav>

      {/* Good times and good days have one home each: the Panchang page and the Calendar page */}
      <div data-testid="todo-elsewhere" className="grid grid-cols-2 gap-2.5">
        {(
          [
            {
              id: 'muhurat' as const,
              title: L('ଆଜିର ଶୁଭ ସମୟ', 'आज के शुभ समय', 'Good times'),
              where: L('ପାଞ୍ଜିରେ ଦେଖନ୍ତୁ', 'पंचांग में देखें', 'See in Panchang'),
              go: () => {
                requestPanjikaTarget('muhurat');
                window.location.hash = 'panjika';
              },
            },
            {
              id: 'calendar' as const,
              title: L('ଶୁଭ ଦିନ ଖୋଜନ୍ତୁ', 'शुभ दिन खोजें', 'Find good days'),
              where: L('କ୍ୟାଲେଣ୍ଡରରେ', 'कैलेंडर में', 'In Calendar'),
              go: () => {
                requestCalendarScreen('muhurta');
                window.location.hash = 'calendar';
              },
            },
          ]
        ).map(link => (
          <button
            key={link.id}
            type="button"
            data-testid={`todo-elsewhere-${link.id}`}
            onClick={link.go}
            className="dj-3d-press min-h-[2.75rem] rounded-2xl border border-dashed border-dj-line bg-dj-surface/60 px-2.5 py-1 flex items-center gap-2 text-left cursor-pointer"
          >
            <PlannerIcon id={link.id} className="w-7 h-7 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-semibold text-dj-text leading-tight">{link.title}</span>
              <span className="block truncate text-[0.6875rem] text-dj-muted">{link.where}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" aria-hidden="true" />
          </button>
        ))}
      </div>

    </div>
  );
};
