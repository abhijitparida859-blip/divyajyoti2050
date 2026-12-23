// The Planner, look "Rajsi Ghadi" (owner's pick, 23 Dec 2026): the 3D watch is the planner. A gold 24-hour
// ring round it carries the day's good and bad times and every task at its hour; under it stand the next
// task, four tools and the line for a new task. Each tool opens on its own screen (TodoFold).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Bell,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { MuhurtaKey, PriorityLevel, TaskCategory, TaskFrequency, VedicTask } from '../../types/todo';
import { alarmIsAllowed } from '../../core/todo/alarmReady';
import {
  FOCUS_COLOR,
  GUNA_COLOR,
  GUNA_LABEL,
  dayPartOf,
  groupByDayPart,
  retimeMuhurtaTasks,
  type DayPart,
} from '../../core/todo/plannerView';
import { groupBadges, ringSegments } from '../../core/todo/dayRing';
import { requestPanjikaTarget } from '../../core/ui/panjikaTarget';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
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
import { buildQuickTask, buildTodayAgenda, computeTodayProgress, nextOpenTimedTask } from '../../core/todo/todayAgenda';
import { type CustomRingtoneMeta, listCustomRingtones } from '../../core/todo/customRingtoneStorage';
import { LOCATION_CHANGED_EVENT, getSavedUserLocation } from '../../core/geo/mobileLocationService';
import { inferStateFromLocation } from '../../core/panjika/odia_calendar_engine';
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
  timeStrToMinutes,
  toggleTaskCompletionOnDate,
  WEEKDAY_METADATA,
  type DayWindows,
  type LiveAstroChronometry,
  type NowStatus,
  type SadhanaPreset,
} from '../../core/todo/todoPlanner';
import { DEFAULT_RINGTONE_ID, getBuiltinRingtone, vedicAlarmAudio } from '../../core/todo/vedicAlarmAudio';
import { useSkyTopBar } from '../jataka/look/useSkyTopBar';
import { AlarmReadySheet } from './AlarmReadySheet';
import { DayArc } from './DayArc';
import type { DayRingBadge } from './DayRing';
import { FocusDiya } from './FocusDiya';
import { PlannerNextCard, PlannerQuickAdd } from './PlannerFront';
import { PlannerIcon } from './PlannerIcons';
import { PlannerNewTask, type NewTaskDraft } from './PlannerNewTask';
import { PlannerProgress } from './PlannerProgress';
import { SwipeToDone } from './SwipeToDone';
import { TodoFold } from './TodoFold';
import { MONTH_NAMES, TodoTodayCard } from './TodoTodayCard';
import { VedicRingtoneStudioModal } from './VedicRingtoneStudioModal';
import { VedicTimePickerModal } from './VedicTimePickerModal';
import { VedicWatch3D, useWatchSweep } from './VedicWatch3D';
import { VedicWatchDetails } from './VedicWatchDetails';
import { ViralMuhurtaCardModal } from './ViralMuhurtaCardModal';
import { TASK_KIND_IDS, kindOf } from './plannerKinds';
import { PLANNER_PAGE_SKIN, PLANNER_SKIN } from './plannerSkin';

/** Over the Planner's full-screen tools (z 10030): windows go to <body>, on top. */
const portalToBody = (node: React.ReactNode) =>
  typeof document !== 'undefined' ? createPortal(node, document.body) : node;

const STORAGE_KEY = 'divyajyoti_vedic_tasks';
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
type CalendarFilter = 'all' | 'this_week' | 'day';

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
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  useSkyTopBar();

  const [tasks, setTasks] = useState<VedicTask[]>(loadTasks);
  const [now, setNow] = useState(() => new Date());
  /** The same moment, but a new object only once a minute: for parts that need no seconds. */
  const minute = useMemo(() => now, [now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()]);
  const todayKey = dayKey(now);
  const [locationVersion, setLocationVersion] = useState(0);
  const [showShareCard, setShowShareCard] = useState(false);
  const closeShareCard = useCallback(() => setShowShareCard(false), []);
  const [smoothSweep, toggleSweep] = useWatchSweep();

  // A short word after something was done; it floats above every tool screen
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const toastTimer = useRef(0);
  const showToast = (text: string, undo?: () => void) => {
    clearTimeout(toastTimer.current);
    setToast({ text, undo });
    toastTimer.current = setTimeout(() => setToast(null), undo ? 7000 : 4000) as unknown as number;
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // One tool screen at a time: opening one closes any other.
  const [openFolds, setOpenFolds] = useState<Record<string, boolean>>({});
  const setFold = (id: string, open: boolean) => setOpenFolds(prev => (open ? { [id]: true } : { ...prev, [id]: false }));
  const toolOpen = Object.values(openFolds).some(Boolean);

  /** "23 December" in the app's language (own month names: Odia locale data is often missing). */
  const shortDateLabel = (d: Date) => `${formatNumber(d.getDate())} ${MONTH_NAMES[d.getMonth()][language]}`;
  const fullDateLabel = (d: Date) => `${WEEKDAY_METADATA[d.getDay()].name[language]}, ${shortDateLabel(d)}`;

  // The city is changed in the top bar; everything here follows it
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLocChange = () => setLocationVersion(v => v + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, onLocChange);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, onLocChange);
  }, []);
  const activeStateEn = useMemo(() => {
    const saved = getSavedUserLocation();
    return saved ? inferStateFromLocation(saved) : language === 'or' ? 'Odisha' : 'Delhi';
  }, [locationVersion, language]);

  // Live 1-second clock
  useEffect(() => {
    const iv = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  // ── Good and bad times: today's for the first page, any other day's for the task that belongs to it ──
  const factsCache = useRef(new Map<string, { windows: DayWindows; chronometry: LiveAstroChronometry }>());
  const dayFacts = useCallback(
    (date: Date) => {
      const key = `${dayKey(date)}|${language}|${locationVersion}`;
      let hit = factsCache.current.get(key);
      if (!hit) {
        const windows = getTodayWindows(date, language);
        const midMorning = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 10);
        hit = { windows, chronometry: getLiveAstroChronometry(midMorning, windows) };
        factsCache.current.set(key, hit);
      }
      return hit;
    },
    [language, locationVersion]
  );
  const { windows: liveWindows, chronometry: dayChronometry } = dayFacts(now);
  const status: NowStatus = useMemo(() => nowStatus(liveWindows, minute), [liveWindows, minute]);
  /** The next good muhurta of today that does not begin inside Rahu Kaal or Yamagandam. */
  const upcoming = useMemo(() => {
    let from = minute;
    for (let i = 0; i < 4; i++) {
      const next = nextAuspicious(liveWindows, from);
      if (!next) return null;
      if (evaluateTaskTimeSafety(next.start, liveWindows, dayChronometry)?.level === 'auspicious') return next;
      const m = timeStrToMinutes(next.start);
      from = new Date(minute.getFullYear(), minute.getMonth(), minute.getDate(), Math.floor(m / 60), m % 60);
    }
    return null;
  }, [liveWindows, dayChronometry, minute]);
  const livePanchanga = useMemo(
    () => getDayPanchangaSummary(now, true, language),
    [todayKey, now.getHours(), locationVersion, language]
  );
  const liveChronometry = useMemo(() => getLiveAstroChronometry(minute, liveWindows), [liveWindows, minute]);

  // Tasks bound to a muhurta move with it: its time changes a little every day and with the city
  useEffect(() => {
    setTasks(prev => retimeMuhurtaTasks(prev, liveWindows));
  }, [liveWindows]);

  // Which days the list shows
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('all');
  const [pickedDayKey, setPickedDayKey] = useState(todayKey);
  const activeTargetDate = useMemo(
    () => (calendarFilter === 'day' && pickedDayKey !== todayKey ? new Date(`${pickedDayKey}T00:00:00`) : minute),
    [calendarFilter, pickedDayKey, calendarFilter === 'day' && pickedDayKey !== todayKey ? 0 : minute]
  );

  // Persist tasks cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      /* ignore */
    }
  }, [tasks]);

  // ── Focus timer and the log of really focused seconds ──
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [focusTotalSec, setFocusTotalSec] = useState<number>(24 * 60); // 1 Ghati default
  const [focusRemainingSec, setFocusRemainingSec] = useState<number>(24 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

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

  const updateDailySankalpa = (val: string) => {
    const next = { ...dailySankalpaByDay, [dayKey(activeTargetDate)]: val };
    setDailySankalpaByDay(next);
    try {
      localStorage.setItem(SANKALPA_KEY, JSON.stringify(next));
    } catch {
      /* storage is full or off */
    }
  };

  useEffect(() => {
    if (!focusRunning) return;
    const iv = window.setInterval(() => {
      const todayKey = dayKey(new Date());
      setFocusSecondsByDay(prev => ({ ...prev, [todayKey]: (prev[todayKey] || 0) + 1 }));
      setFocusRemainingSec(prev => {
        if (prev <= 1) {
          setFocusRunning(false);
          vedicAlarmAudio.playRingtoneOnce('bell');
          showToast(L('ଫୋକସ୍‌ର ସମୟ ପୂରା ହେଲା', 'फोकस का समय पूरा हुआ', 'Focus time is complete'));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(iv);
    };
  }, [focusRunning, language]);

  // Kept every ten seconds while it runs and at once when it stops
  const focusToday = focusSecondsByDay[todayKey] || 0;
  useEffect(() => {
    if ((focusRunning && focusToday % 10 !== 0) || Object.keys(focusSecondsByDay).length === 0) return;
    try {
      localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(focusSecondsByDay));
    } catch {
      /* storage is full or off */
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

  useEffect(() => {
    let active = true;
    void listCustomRingtones().then(rows => {
      if (active) setCustomSongs(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  // Filters & editing
  const [ringtoneSel, setRingtoneSel] = useState(DEFAULT_RINGTONE_ID);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [energyFilter, setEnergyFilter] = useState<EnergyFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitleVal, setEditTitleVal] = useState('');
  const [editTimeVal, setEditTimeVal] = useState('');
  const [editPicker, setEditPicker] = useState(false);
  const [askClear, setAskClear] = useState(false);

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

  // ── Adding tasks ──
  /** Shown on the first page for a while: a task tapped on the ring, or the one just added. */
  const [pickedTaskId, setPickedTaskId] = useState<string | null>(null);
  const [freshTaskId, setFreshTaskId] = useState<string | null>(null);
  useEffect(() => {
    if (!pickedTaskId) return;
    const timer = setTimeout(() => {
      setPickedTaskId(null);
      setFreshTaskId(null);
    }, 20000);
    return () => clearTimeout(timer);
  }, [pickedTaskId]);
  const showOnRing = (task: VedicTask) => {
    if (!isTaskScheduledForDate(task, now)) return;
    setPickedTaskId(task.id);
    setFreshTaskId(task.id);
  };

  const isCustomTone = ringtoneSel.startsWith('custom:');
  const toneName = (isCustomTone && customAudioNameSel) || getBuiltinRingtone(ringtoneSel).name[language];
  const openTones = useCallback(() => setShowRingtoneStudio(true), []);

  const [prefill, setPrefill] = useState({ title: '', n: 0 });
  const openFullTaskForm = (title: string) => {
    if (title) setPrefill(p => ({ title, n: p.n + 1 }));
    setFold('new', true);
  };

  const addTask = (draft: NewTaskDraft) => {
    const task: VedicTask = {
      ...draft,
      id: Date.now().toString(),
      completed: false,
      completedDates: [],
      ringtoneId: ringtoneSel,
      customRingtoneId: isCustomTone ? customRingtoneIdSel || ringtoneSel.slice('custom:'.length) : undefined,
      customAudioName: isCustomTone ? customAudioNameSel : undefined,
      tags: [],
      createdAt: todayStr(),
    };
    setTasks(prev => [task, ...prev]);
    setFold('new', false);
    showOnRing(task);
    const day = task.frequency === 'specific_date' && task.dueDate && task.dueDate !== todayKey ? `, ${shortDateLabel(new Date(`${task.dueDate}T00:00:00`))}` : '';
    showToast(`${L('ରଖାଗଲା', 'रख दिया', 'Added')}: ${task.title}${day}, ${fmtT(task.dueTime)}`);
  };
  const addTaskRef = useRef(addTask);
  addTaskRef.current = addTask;
  const onAddTask = useCallback((draft: NewTaskDraft) => addTaskRef.current(draft), []);

  /** One-line add from the first page: a task for today, alarm only when a time is set. */
  const quickAddTask = (title: string, time?: string) => {
    const task = buildQuickTask({ title, date: now, dueTime: time });
    if (!task) return;
    setTasks(prev => [task, ...prev]);
    showOnRing(task);
    showToast(`${L('ଆଜି ପାଇଁ ରଖାଗଲା', 'आज के लिए रख दिया', 'Added for today')}: ${task.title}`);
  };

  /** A tick on the first page always means today, whatever day the list shows. */
  const toggleTaskToday = (id: string) =>
    setTasks(prev => prev.map(x => (x.id === id ? toggleTaskCompletionOnDate(x, now, now) : x)));

  const buildPresetTask = (p: SadhanaPreset, idSuffix = ''): VedicTask => ({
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
    dueTime: resolvePresetDueTime(p, liveWindows),
    estimatedMinutes: p.estimatedMinutes,
    muhurtaKey: p.muhurtaKey,
    alarmEnabled: true,
    ringtoneId: p.ringtoneId,
    tags: [...p.tags],
    createdAt: todayStr(),
  });

  /** A routine counts as added while a task made from it is still on the list. */
  const isPresetAdded = (p: SadhanaPreset) => tasks.some(item => item.title === p.title.en || item.id === `real-init-${p.id}`);
  const presetsLeft = SADHANA_PRESETS.filter(p => !isPresetAdded(p)).length;

  const addPreset = (p: SadhanaPreset) => {
    if (isPresetAdded(p)) return;
    const task = buildPresetTask(p);
    setTasks(prev => [task, ...prev]);
    showToast(`${L('ଯୋଡ଼ାଗଲା', 'जुड़ गया', 'Added')}: ${p.title[language]}`, () => setTasks(prev => prev.filter(x => x.id !== task.id)));
  };

  /** Adds every morning routine that is not on the list yet, in one go. */
  const morningPresets = SADHANA_PRESETS.filter(p => dayPartOf(resolvePresetDueTime(p, liveWindows)) === 'morning');
  const addMorningPresets = () => {
    const made = morningPresets.filter(p => !isPresetAdded(p)).map((p, i) => buildPresetTask(p, `-${i}`));
    if (!made.length) return;
    const ids = new Set(made.map(x => x.id));
    setTasks(prev => [...made, ...prev]);
    showToast(
      L(`${formatNumber(made.length)}ଟି ଦିନଚର୍ଯ୍ୟା ଯୋଡ଼ାଗଲା`, `${formatNumber(made.length)} दिनचर्या जुड़ीं`, `${made.length} routines added`),
      () => setTasks(prev => prev.filter(x => !ids.has(x.id)))
    );
  };

  /** Routines on the list get the times of today's Sun and muhurtas. */
  const syncRoutineTimes = () => {
    setTasks(prev =>
      prev.map(item => {
        const p = SADHANA_PRESETS.find(x => `real-init-${x.id}` === item.id || item.title === x.title.en);
        return p ? { ...item, dueTime: resolvePresetDueTime(p, liveWindows) } : item;
      })
    );
    showToast(L('ଦିନଚର୍ଯ୍ୟାର ସମୟ ଆଜି ସହ ମିଳିଗଲା', 'दिनचर्या के समय आज से मिल गए', 'Routines now have today’s times'));
  };

  const toggleTask = (id: string) =>
    setTasks(prev => prev.map(x => (x.id === id ? toggleTaskCompletionOnDate(x, activeTargetDate, now) : x)));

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

  /** A time of the user's own choice frees the task from its muhurta. */
  const withTime = (task: VedicTask, dueTime: string | undefined): VedicTask =>
    dueTime === task.dueTime
      ? task
      : { ...task, dueTime, muhurtaKey: 'any', frequency: task.frequency === 'muhurta_sync' ? 'daily' : task.frequency };

  const shiftTaskToAuspiciousSlot = (taskId: string, newTime12: string, labelText: string) => {
    setTasks(prev => prev.map(x => (x.id === taskId ? withTime(x, newTime12) : x)));
    showToast(`${L('ନୂଆ ସମୟ', 'नया समय', 'New time')}: ${labelText}, ${fmtT(newTime12)}`);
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
    const at = tasks.findIndex(x => x.id === id);
    if (at < 0) return;
    const gone = tasks[at];
    setTasks(prev => prev.filter(x => x.id !== id));
    showToast(`${L('ହଟାଗଲା', 'हटा दिया', 'Deleted')}: ${getTaskTitle(gone)}`, () =>
      setTasks(prev => [...prev.slice(0, at), gone, ...prev.slice(at)])
    );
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
        const title = editTitleVal.trim();
        const named = !title || title === getTaskTitle(item) ? item : { ...item, title, titleI18n: undefined };
        return withTime(named, editTimeVal.trim() || item.dueTime);
      })
    );
    setEditingTaskId(null);
  };

  // ── The list ──
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)),
    [todayKey]
  );
  const visibleTasks = useMemo(() => {
    let list = tasks;
    if (calendarFilter === 'day') list = list.filter(item => isTaskScheduledForDate(item, activeTargetDate));
    else if (calendarFilter === 'this_week') list = list.filter(item => weekDays.some(d => isTaskScheduledForDate(item, d)));
    if (categoryFilter !== 'all') list = list.filter(item => (item.category || 'sadhana') === categoryFilter);
    const q = searchQuery.trim().toLowerCase();
    if (q) list = list.filter(item => getTaskTitle(item).toLowerCase().includes(q) || item.tags.some(tg => tg.toLowerCase().includes(q)));
    if (statusFilter !== 'all') list = list.filter(item => (statusFilter === 'done') === isTaskCompletedOnDate(item, activeTargetDate));
    if (energyFilter !== 'All') list = list.filter(item => item.energyAlignment === energyFilter);
    return sortTasks(list, activeTargetDate);
  }, [tasks, calendarFilter, categoryFilter, searchQuery, statusFilter, energyFilter, weekDays, activeTargetDate, language]);
  const filterCount = [statusFilter !== 'all', energyFilter !== 'All', categoryFilter !== 'all', !!searchQuery.trim()].filter(Boolean).length;
  const { windows: activeWindows } = dayFacts(activeTargetDate);
  const activePanchanga = useMemo(
    () => getDayPanchangaSummary(activeTargetDate, dayKey(activeTargetDate) === todayKey, language),
    [dayKey(activeTargetDate), todayKey, now.getHours(), locationVersion, language]
  );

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

  const streak = useMemo(() => {
    const doneDays: string[] = [];
    for (const item of tasks) {
      if (Array.isArray(item.completedDates)) doneDays.push(...item.completedDates);
      if (item.completed && item.completedAt) doneDays.push(item.completedAt.slice(0, 10));
    }
    return computeStreak(doneDays, minute);
  }, [tasks, todayKey]);

  // ── First page: today's tasks on the ring and the one that comes next ──
  const todayAgenda = useMemo(() => buildTodayAgenda(tasks, minute), [tasks, todayKey]);
  const todayProgress = useMemo(() => computeTodayProgress(todayAgenda, minute), [todayAgenda]);
  const pickedTask = todayAgenda.find(x => x.id === pickedTaskId) ?? null;
  const frontTask =
    pickedTask ??
    nextOpenTimedTask(todayAgenda, minute) ??
    // nothing ahead by the clock: one without a time first, then the ones whose time has passed
    todayAgenda.find(x => !x.dueTime && !isTaskCompletedOnDate(x, minute)) ??
    todayAgenda.find(x => !isTaskCompletedOnDate(x, minute)) ??
    null;
  const segments = useMemo(() => ringSegments(liveWindows, dayChronometry), [liveWindows, dayChronometry]);
  const ringGroups = useMemo(
    () => groupBadges(todayAgenda.filter(x => x.dueTime).map(x => ({ id: x.id, minutes: timeStrToMinutes(x.dueTime!) }))),
    [todayAgenda]
  );
  const badges: DayRingBadge[] = ringGroups.map(g => {
    const members = g.ids.map(id => todayAgenda.find(x => x.id === id)!);
    const open = members.find(x => !isTaskCompletedOnDate(x, minute));
    return {
      id: g.ids[0],
      minutes: g.minutes,
      kind: kindOf((open ?? members[0]).category),
      done: !open,
      count: members.length,
      selected: !!frontTask && g.ids.includes(frontTask.id),
      fresh: !!freshTaskId && g.ids.includes(freshTaskId),
      label: members.map(x => `${getTaskTitle(x)}, ${fmtT(x.dueTime)}${isTaskCompletedOnDate(x, minute) ? `, ${L('ପୂରା', 'पूरा', 'done')}` : ''}`).join('; '),
    };
  });
  /** A tap shows the task below the watch; a badge with several goes through them one by one. */
  const onBadge = (id: string) => {
    const g = ringGroups.find(x => x.ids[0] === id);
    if (!g) return;
    const at = frontTask ? g.ids.indexOf(frontTask.id) : -1;
    const open = g.ids.find(x => !isTaskCompletedOnDate(todayAgenda.find(y => y.id === x)!, minute));
    setFreshTaskId(null);
    setPickedTaskId(at >= 0 ? g.ids[(at + 1) % g.ids.length] : open ?? g.ids[0]);
  };

  const startGhati = useCallback(() => {
    setFocusTaskId(null);
    setFocusTotalSec(24 * 60);
    setFocusRemainingSec(24 * 60);
    setFocusRunning(true);
    setOpenFolds({ focus: true });
  }, []);
  const focusTouched = focusRunning || focusRemainingSec !== focusTotalSec;
  const leftToday = todayProgress.total - todayProgress.done;

  return (
    <div data-testid="planner-page" className={`${PLANNER_PAGE_SKIN} dj-sky-hero relative overflow-x-clip animate-fade-in`}>
      {editPicker && (
        <VedicTimePickerModal
          initialTime={editTimeVal || undefined}
          windows={liveWindows}
          onConfirm={setEditTimeVal}
          onClose={() => setEditPicker(false)}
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

      {activeAlarmTask && portalToBody(
        <div data-testid="todo-ringing-alarm" className="fixed inset-0 z-[125000] flex items-center justify-center p-4 dj-ghadi dj-ghadi-screen dj-page animate-fade-in">
          <div className="w-full max-w-md space-y-4 text-center">
            <span className="dj-pl-coin dj-bell-swing mx-auto grid h-28 w-28 place-items-center rounded-full text-dj-accent">
              <Bell className="h-14 w-14" aria-hidden="true" />
            </span>
            <p className="text-[0.9375rem] font-semibold text-dj-accent">{L('କାମର ସମୟ ହେଲା', 'काम का समय हो गया', 'Time for your task')}</p>
            <h3 className="text-[1.75rem] font-bold leading-snug text-dj-text">{getTaskTitle(activeAlarmTask)}</h3>
            <p className="dj-pl-num text-[2rem]" style={{ lineHeight: 1.6 }}>{fmtT(activeAlarmTask.dueTime)}</p>
            <div className="space-y-2.5 pt-2">
              <button type="button" onClick={completeAlarmTask} className="dj-pl-gold flex min-h-[3.5rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-[1.0625rem] font-bold">
                <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
                {L('ହୋଇଗଲା', 'हो गया', 'Done')}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => snoozeAlarm(5)} className="dj-pl-card min-h-[3.25rem] cursor-pointer px-2 text-[0.9375rem] font-semibold text-dj-text">
                  {L(`${fmtN(5)} ମିନିଟ୍ ପରେ`, `${fmtN(5)} मिनट बाद`, 'In 5 minutes')}
                </button>
                <button type="button" onClick={dismissAlarm} className="min-h-[3.25rem] cursor-pointer rounded-[1.25rem] border border-dj-bad/50 bg-dj-bad/10 px-2 text-[0.9375rem] font-semibold text-dj-bad">
                  {L('ଆଲାର୍ମ ବନ୍ଦ', 'अलार्म बंद करें', 'Stop the alarm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && portalToBody(
        <div role="status" data-testid="planner-toast" className={`${PLANNER_SKIN} dj-page pointer-events-none fixed inset-x-0 z-[10060] flex justify-center px-3 animate-fade-in`} style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + 1.25rem)' }}>
          <div className="dj-pl-window pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl py-1.5 pl-3.5 pr-2 shadow-2xl">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-dj-good" aria-hidden="true" />
            <span className="line-clamp-2 min-w-0 flex-1 text-[0.875rem] font-semibold leading-snug text-dj-text">{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                data-testid="planner-undo"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                className="min-h-[2.75rem] shrink-0 cursor-pointer px-2 text-[0.875rem] font-bold text-dj-accent"
              >
                {L('ଫେରାଇ ଆଣନ୍ତୁ', 'वापस लाएँ', 'Undo')}
              </button>
            )}
            <button type="button" onClick={() => setToast(null)} aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center text-dj-muted">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <ViralMuhurtaCardModal
        open={showShareCard}
        onClose={closeShareCard}
        windows={liveWindows}
        panchanga={livePanchanga}
        chronometry={dayChronometry}
        dateLabel={`${fullDateLabel(minute)} ${now.getFullYear()}`}
      />
      {nativeAlarmStatus && <AlarmReadySheet open={alarmSheetOpen} onClose={closeAlarmSheet} status={nativeAlarmStatus} onRefresh={refreshAlarmStatus} />}

      <div className="mx-auto w-full max-w-6xl px-3 pb-6 pt-1 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:pt-5">
        {/* The 3D watch is always the first thing on the Planner (owner, 14 Dec 2026) */}
        <div className="space-y-2 lg:sticky lg:top-24">
          <p data-testid="planner-date-line" className="text-center text-[0.875rem] font-semibold leading-snug text-dj-text">
            {fullDateLabel(minute)}
            <span className="font-normal text-dj-muted"> · {livePanchanga.tithiLabel[language]}</span>
          </p>
          <VedicWatch3D
            now={now}
            windows={liveWindows}
            panchanga={livePanchanga}
            chronometry={liveChronometry}
            activeStateEn={activeStateEn}
            smoothSweep={smoothSweep}
            paused={toolOpen || showShareCard || !!activeAlarmTask}
            ring={{ segments, sunrise: timeStrToMinutes(liveWindows.sunrise), sunset: timeStrToMinutes(liveWindows.sunset), badges, onBadge }}
            onOpenViralCard={() => setShowShareCard(true)}
          />
          <ul data-testid="planner-legend" className="flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-[0.75rem] font-semibold text-dj-text">
            {(
              [
                ['#3fe39a', L('ଶୁଭ', 'शुभ', 'Good')],
                ['#ff6a5e', L('ରାହୁ-ଯମ', 'राहु-यम', 'Rahu-Yama')],
                ['#ffffff', L('ଏବେ', 'अभी', 'Now')],
                ['#e0a947', L('ପୂରା', 'पूरा', 'Done')],
              ] as const
            ).map(([color, label]) => (
              <li key={color} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-2 space-y-2.5">
          <PlannerNextCard
            now={now}
            task={frontTask}
            picked={!!pickedTask}
            total={todayProgress.total}
            windows={liveWindows}
            chronometry={dayChronometry}
            getTitle={getTaskTitle}
            onToggle={toggleTaskToday}
            onNew={() => openFullTaskForm('')}
          />

          <nav data-testid="todo-tool-grid" aria-label={L('ପ୍ଲାନର୍ ସାଧନ', 'प्लानर के साधन', 'Planner tools')} className="grid grid-cols-4 gap-2">
            <TodoFold
              id="all"
              art="tasks"
              title={L('ମୋ କାମ', 'मेरे काम', 'My tasks')}
              value={L(`${fmtN(leftToday)} ବାକି`, `${fmtN(leftToday)} बाकी`, `${leftToday} left`)}
              open={!!openFolds['all']}
              onOpenChange={o => setFold('all', o)}
            >
              <div className="flex items-center gap-2">
                <button type="button" aria-pressed={calendarFilter === 'all'} onClick={() => setCalendarFilter('all')} className="dj-pl-chip">
                  {L('ସବୁ', 'सब', 'All')} {fmtN(tasks.length)}
                </button>
                <button type="button" aria-pressed={calendarFilter === 'this_week'} onClick={() => setCalendarFilter('this_week')} className="dj-pl-chip">
                  {L('୭ ଦିନ', '७ दिन', '7 days')}
                </button>
                <span className="flex-1" />
                <button
                  type="button"
                  data-testid="todo-filter-btn"
                  aria-expanded={filtersOpen}
                  aria-label={L('ଖୋଜ ଓ ଫିଲ୍ଟର୍', 'खोज और छाँट', 'Search and filter')}
                  onClick={() => setFiltersOpen(v => !v)}
                  aria-pressed={filterCount > 0}
                  className="dj-pl-chip flex items-center gap-1.5"
                >
                  {filtersOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
                  {filterCount > 0 ? fmtN(filterCount) : L('ଖୋଜନ୍ତୁ', 'खोजें', 'Search')}
                </button>
              </div>

              {filtersOpen && (
                <section data-testid="todo-filter-panel" className="dj-pl-card space-y-3 p-3">
                  <div className="dj-pl-field relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder={L('କାମ ଖୋଜନ୍ତୁ', 'काम खोजें', 'Search tasks')}
                      aria-label={L('କାମ ଖୋଜନ୍ତୁ', 'काम खोजें', 'Search tasks')}
                      className="h-12 w-full bg-transparent pl-9 pr-3 text-[0.9375rem] text-dj-text outline-none placeholder:text-dj-muted"
                    />
                  </div>
                  <div data-testid="todo-filter-status" className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all' as StatusFilter, label: L('ସବୁ', 'सभी', 'All') },
                        { id: 'open' as StatusFilter, label: L('ବାକି', 'बाकी', 'Open') },
                        { id: 'done' as StatusFilter, label: L('ହୋଇଗଲା', 'हो गए', 'Done') },
                      ]
                    ).map(st => (
                      <button key={st.id} type="button" aria-pressed={statusFilter === st.id} onClick={() => setStatusFilter(st.id)} className="dj-pl-chip">
                        {st.label}
                      </button>
                    ))}
                    {(['Sattva', 'Rajas', 'Tamas'] as const).map(g => (
                      <button key={g} type="button" aria-pressed={energyFilter === g} onClick={() => setEnergyFilter(energyFilter === g ? 'All' : g)} className="dj-pl-chip flex items-center gap-1.5">
                        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-black/20" style={{ background: GUNA_COLOR[g] }} />
                        {GUNA_LABEL[g][language]}
                      </button>
                    ))}
                  </div>
                  <div data-testid="todo-filter-category" className="flex flex-wrap gap-1.5">
                    {TASK_KIND_IDS.map(id => {
                      const k = kindOf(id);
                      const on = categoryFilter === id;
                      return (
                        <button key={id} type="button" aria-pressed={on} onClick={() => setCategoryFilter(on ? 'all' : id)} className="dj-pl-chip flex items-center gap-1.5">
                          <k.Icon className="h-4 w-4" style={on ? undefined : { color: k.tint }} aria-hidden="true" />
                          {k.label[language]}
                        </button>
                      );
                    })}
                  </div>
                  {filterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setEnergyFilter('All');
                        setCategoryFilter('all');
                        setSearchQuery('');
                      }}
                      className="min-h-[2.75rem] cursor-pointer px-1 text-[0.8125rem] font-semibold text-dj-accent"
                    >
                      {L('ସବୁ ଫିଲ୍ଟର୍ ହଟାନ୍ତୁ', 'सब छाँट हटाएँ', 'Clear all filters')}
                    </button>
                  )}
                </section>
              )}

              <section className="dj-pl-card px-1.5 pb-2 pt-1.5">
                <div data-testid="todo-week-strip" className="grid grid-cols-7">
                  {weekDays.map(d => {
                    const key = dayKey(d);
                    const planned = tasks.filter(item => isTaskScheduledForDate(item, d));
                    const done = planned.filter(item => isTaskCompletedOnDate(item, d)).length;
                    const on = calendarFilter === 'day' && pickedDayKey === key;
                    const label = key === todayKey ? L('ଆଜି', 'आज', 'Today') : WEEKDAY_METADATA[d.getDay()].short[language];
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={on}
                        aria-label={`${fullDateLabel(d)}: ${L(`${fmtN(planned.length)}ଟି କାମ`, `${fmtN(planned.length)} काम`, `${planned.length} tasks`)}`}
                        onClick={() => {
                          setPickedDayKey(key);
                          setCalendarFilter(on ? 'all' : 'day');
                        }}
                        className={`flex min-h-[3.5rem] min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl leading-tight ${on ? 'dj-pl-gold' : 'text-dj-text'}`}
                      >
                        <span className={`text-[min(0.75rem,3.2vw)] ${on ? '' : key === todayKey ? 'font-bold text-dj-accent' : 'text-dj-muted'}`}>{label}</span>
                        <span className="text-[1.125rem] font-bold">{fmtN(d.getDate())}</span>
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${planned.length === 0 ? 'opacity-0' : on ? 'bg-dj-on-accent' : done === planned.length ? 'bg-dj-good' : 'bg-dj-accent'}`} />
                      </button>
                    );
                  })}
                </div>
                <p data-testid="todo-day-line" className="px-2 pt-1 text-center text-[0.8125rem] leading-snug text-dj-muted">
                  {fullDateLabel(activeTargetDate)} · {activePanchanga.shortTithi[language]} · {activePanchanga.nakshatraLabel[language]} · {L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} {fmtT(activeWindows.sunrise)}
                </p>
              </section>

              {visibleTasks.length === 0 ? (
                <div data-testid="todo-all-empty" className="dj-pl-card space-y-3 px-4 py-8 text-center">
                  <span className="dj-pl-coin mx-auto grid h-16 w-16 place-items-center rounded-full" aria-hidden="true">
                    <PlannerIcon id="tasks" className="h-9 w-9" />
                  </span>
                  {tasks.length === 0 ? (
                    <>
                      <p className="text-[1.0625rem] font-bold text-dj-text">{L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କାମ ନାହିଁ', 'अभी कोई काम नहीं है', 'No tasks yet')}</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => openFullTaskForm('')} className="dj-pl-gold min-h-[2.75rem] cursor-pointer rounded-full px-5 text-[0.9375rem] font-bold">
                          {L('ନୂଆ କାମ ରଖନ୍ତୁ', 'नया काम रखें', 'Add a task')}
                        </button>
                        <button type="button" onClick={() => setFold('presets', true)} className="dj-pl-chip">
                          {L('ତିଆରି ଦିନଚର୍ଯ୍ୟା', 'तैयार दिनचर्या', 'Ready routines')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[0.9375rem] text-dj-text">
                      {filterCount > 0
                        ? L('ଏହି ଫିଲ୍ଟରରେ କୌଣସି କାମ ନାହିଁ', 'इस छाँट में कोई काम नहीं है', 'No tasks match this filter')
                        : L('ଏହି ଦିନ ପାଇଁ କୌଣସି କାମ ନାହିଁ', 'इस दिन कोई काम नहीं है', 'No tasks on this day')}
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
              const isDone = isTaskCompletedOnDate(task, activeTargetDate);
              const cat = kindOf(task.category);
              const isEditing = editingTaskId === task.id;
              // Judged by the day the task belongs to
              const ownDay = task.frequency === 'specific_date' && task.dueDate ? new Date(`${task.dueDate}T00:00:00`) : activeTargetDate;
              const facts = dayFacts(ownDay);
              const timeSafety = evaluateTaskTimeSafety(task.dueTime, facts.windows, facts.chronometry);
              const gunaLabel = GUNA_LABEL[task.energyAlignment][language];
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
              const gunaDot = GUNA_COLOR[task.energyAlignment];
              const actionBtn =
                'min-h-[3rem] min-w-0 rounded-xl border border-dj-line bg-dj-surface-2 px-1.5 py-1 flex flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold text-dj-text cursor-pointer active:scale-95';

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
                            <button
                              type="button"
                              data-testid="todo-edit-time"
                              onClick={() => setEditPicker(true)}
                              className="flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-dj-accent/50 bg-dj-surface-2 px-3 text-[0.875rem] font-semibold text-dj-accent cursor-pointer"
                            >
                              <Clock className="w-4 h-4" aria-hidden="true" />
                              {editTimeVal ? fmtT(editTimeVal) : L('ସମୟ', 'समय', 'Time')}
                            </button>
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
                          <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold" style={{ color: cat.tint }}>
                            <cat.Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            {cat.label[language]}
                          </span>
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <span aria-hidden="true" className="w-2 h-2 rounded-full" style={{ background: gunaDot }} />
                            {gunaLabel}
                          </span>
                          {task.estimatedMinutes && task.estimatedMinutes !== 24 ? (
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
                                className="min-h-[2.75rem] rounded-full bg-dj-good/15 border border-dj-good/40 px-2.5 text-[0.75rem] font-semibold text-dj-good cursor-pointer"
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
                    <div data-testid={`todo-task-actions-${task.id}`} className="grid grid-flow-col auto-cols-fr gap-1.5 pr-2">
                      <button
                        type="button"
                        onClick={() => {
                          startFocusDuration(task.estimatedMinutes || 24, task.id);
                          setMenuTaskId(null);
                          setFold('focus', true);
                        }}
                        className={actionBtn}
                      >
                        <Play className="w-4 h-4 text-dj-good" />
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
                          <Volume2 className="w-4 h-4 text-dj-good" />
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
                          className={`px-2.5 py-1 rounded-lg border min-h-[2.75rem] text-[0.8125rem] flex items-center gap-1.5 transition-all cursor-pointer ${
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
                            className="bg-dj-surface-2 border border-dj-accent/50 rounded-lg min-h-[2.75rem] px-2.5 py-1 text-[0.875rem] text-dj-text focus:outline-none w-40"
                          />
                          <button
                            type="button"
                            onClick={() => addInlineSubtask(task.id)}
                            className="min-h-[2.75rem] px-3 rounded-lg dj-pl-gold text-[0.8125rem] font-bold cursor-pointer"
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

              <label className="dj-pl-field flex items-center gap-2 px-3">
                <BookmarkCheck className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="sr-only">{L('ଏହି ଦିନର ସଂକଳ୍ପ', 'इस दिन का संकल्प', 'Intention for the day')}</span>
                <input
                  type="text"
                  data-testid="todo-sankalpa"
                  value={dailySankalpaByDay[dayKey(activeTargetDate)] || ''}
                  onChange={e => updateDailySankalpa(e.target.value)}
                  placeholder={L('ଆଜିର ସଂକଳ୍ପ ଲେଖନ୍ତୁ', 'आज का संकल्प लिखें', 'Write today’s intention')}
                  className="h-12 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-dj-text outline-none placeholder:text-dj-muted"
                />
              </label>
              {tasks.length > 0 &&
                (askClear ? (
                  <div data-testid="todo-clear-ask" role="alert" className="space-y-2.5 rounded-2xl border border-dj-bad/50 bg-dj-bad/10 p-3 text-center">
                    <p className="text-[0.9375rem] font-semibold text-dj-text">
                      {L(`ସବୁ ${fmtN(tasks.length)}ଟି କାମ ହଟାଇବେ?`, `सारे ${fmtN(tasks.length)} काम हटा दें?`, `Delete all ${tasks.length} tasks?`)}
                    </p>
                    <div className="flex justify-center gap-2">
                      <button type="button" onClick={() => setAskClear(false)} className="dj-pl-chip">
                        {L('ନା, ରଖନ୍ତୁ', 'नहीं, रहने दें', 'No, keep them')}
                      </button>
                      <button
                        type="button"
                        data-testid="todo-clear-yes"
                        onClick={() => {
                          const gone = tasks;
                          setTasks([]);
                          setAskClear(false);
                          showToast(L('ସବୁ କାମ ହଟାଗଲା', 'सारे काम हटा दिए', 'All tasks deleted'), () => setTasks(prev => [...prev, ...gone]));
                        }}
                        className="min-h-[2.75rem] cursor-pointer rounded-full border border-dj-bad px-4 text-[0.8125rem] font-bold text-dj-bad"
                      >
                        {L('ହଁ, ହଟାନ୍ତୁ', 'हाँ, हटाएँ', 'Yes, delete')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" data-testid="todo-clear-starter-btn" onClick={() => setAskClear(true)} className="mx-auto block min-h-[2.75rem] cursor-pointer px-4 text-[0.8125rem] font-semibold text-dj-bad">
                    {L('ପୂରା ସୂଚୀ ଖାଲି କରନ୍ତୁ', 'पूरी सूची खाली करें', 'Clear the whole list')}
                  </button>
                ))}
            </TodoFold>

            <TodoFold
              id="presets"
              art="routine"
              tileLabel={L('ଦିନଚର୍ଯ୍ୟା', 'दिनचर्या', 'Routines')}
              title={L('ତିଆରି ଦିନଚର୍ଯ୍ୟା', 'तैयार दिनचर्या', 'Ready routines')}
              value={L(`${fmtN(SADHANA_PRESETS.length)} ତିଆରି`, `${fmtN(SADHANA_PRESETS.length)} तैयार`, `${SADHANA_PRESETS.length} ready`)}
              open={!!openFolds['presets']}
              onOpenChange={o => setFold('presets', o)}
            >
              <section className="dj-pl-card space-y-3 p-3.5">
                <DayArc
                  windows={liveWindows}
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
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" data-testid="todo-presets-add-morning" onClick={addMorningPresets} disabled={morningPresets.every(isPresetAdded)} className="dj-pl-gold min-h-[2.75rem] cursor-pointer rounded-full px-4 text-[0.875rem] font-bold">
                    {L('ସକାଳର ସବୁ ଯୋଡ଼ନ୍ତୁ', 'सुबह के सब जोड़ें', 'Add all morning ones')}
                  </button>
                  {presetsLeft < SADHANA_PRESETS.length && (
                    <button type="button" data-testid="todo-presets-sync" onClick={syncRoutineTimes} className="dj-pl-chip flex items-center gap-1.5">
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {L('ସମୟ ଆଜି ସହ ମିଳାନ୍ତୁ', 'समय आज से मिलाएँ', 'Match today’s times')}
                    </button>
                  )}
                  <span className="text-[0.8125rem] text-dj-muted" data-testid="todo-presets-count">
                    {L(
                      `${fmtN(SADHANA_PRESETS.length - presetsLeft)} ଯୋଡ଼ା, ${fmtN(presetsLeft)} ବାକି`,
                      `${fmtN(SADHANA_PRESETS.length - presetsLeft)} जुड़े, ${fmtN(presetsLeft)} बाकी`,
                      `${SADHANA_PRESETS.length - presetsLeft} added, ${presetsLeft} left`
                    )}
                  </span>
                </div>
              </section>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SADHANA_PRESETS.map(p => {
                  const kind = kindOf(p.category);
                  const added = isPresetAdded(p);
                  return (
                    <button key={p.id} type="button" onClick={() => addPreset(p)} data-testid={`todo-preset-${p.id}`} aria-pressed={added} className={`dj-3d-press dj-pl-card flex min-h-[4rem] cursor-pointer items-center gap-3 px-3 py-2 text-left ${added ? 'dj-pl-card-on' : ''}`}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ background: kind.color }} aria-hidden="true">
                        <kind.Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-[0.9375rem] font-semibold leading-snug text-dj-text">{p.title[language]}</span>
                        <span className="text-[0.8125rem] text-dj-muted">
                          <b className="font-semibold text-dj-accent">{fmtT(resolvePresetDueTime(p, liveWindows))}</b> · {kind.label[language]}
                          {p.muhurtaKey === 'abhijit' && !liveWindows.abhijit.isAuspicious && ` · ${L('ବୁଧବାର ଅଭିଜିତ୍ ଶୁଭ ନୁହେଁ', 'बुधवार को अभिजित शुभ नहीं', 'Abhijit is not good on Wednesdays')}`}
                        </span>
                      </span>
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${added ? 'dj-pl-gold' : 'border-2 border-dj-accent/70 text-dj-accent'}`} aria-hidden="true">
                        {added ? <Check className="h-5 w-5" strokeWidth={3} /> : <Plus className="h-5 w-5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </TodoFold>

            <TodoFold
              id="focus"
              art="timer"
              tileLabel={L('ଫୋକସ୍', 'फोकस', 'Focus')}
              title={L('ଫୋକସ୍ ଟାଇମର୍', 'फोकस टाइमर', 'Focus timer')}
              value={focusTouched ? fmtTimer(focusRemainingSec) : focusTotalSec === 24 * 60 ? L('୧ ଘଡ଼ି', '१ घटी', '1 Ghati') : L(`${fmtN(focusTotalSec / 60)} ମି`, `${fmtN(focusTotalSec / 60)} मि`, `${focusTotalSec / 60} min`)}
              open={!!openFolds['focus']}
              onOpenChange={o => setFold('focus', o)}
            >
              <section data-testid="todo-focus-panel" className="flex flex-col items-center gap-4 pb-4 pt-1">
                {focusTask && (
                  <span className="max-w-full rounded-full border px-4 py-1.5 text-center text-[0.9375rem] font-semibold leading-snug text-dj-text" style={{ borderColor: FOCUS_COLOR }}>
                    {getTaskTitle(focusTask)}
                  </span>
                )}
                <FocusDiya
                  leftPct={focusTotalSec > 0 ? (focusRemainingSec / focusTotalSec) * 100 : 0}
                  running={focusRunning}
                  label={`${L('ବାକି ସମୟ', 'बचा समय', 'Time left')} ${fmtTimer(focusRemainingSec)}`}
                />
                <div className="text-center">
                  <div data-testid="todo-focus-time" className="dj-pl-num text-[3rem] tabular-nums">
                    {fmtTimer(focusRemainingSec)}
                  </div>
                  <div className="text-[0.875rem] text-dj-muted">
                    {focusRemainingSec === 0
                      ? L('ପୂରା ହେଲା', 'पूरा हुआ', 'Complete')
                      : focusRunning
                        ? L('ଚାଲୁଛି', 'चल रहा है', 'Running')
                        : focusTouched
                          ? L('ଅଟକିଛି', 'रुका है', 'Paused')
                          : L('ସମୟ ବାଛନ୍ତୁ', 'समय चुनें', 'Choose a length')}
                    {focusTouched && ` · ${formatNumber(focusProgressPct)}%`}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-testid="todo-focus-start"
                    onClick={() => {
                      if (focusRemainingSec === 0) startFocusDuration(focusTotalSec / 60);
                      else setFocusRunning(r => !r);
                    }}
                    className="dj-pl-gold dj-3d-press flex min-h-[3.25rem] min-w-[10rem] cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[1.0625rem] font-bold"
                  >
                    {focusRunning ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
                    {focusRunning ? L('ଅଟକାନ୍ତୁ', 'रोकें', 'Pause') : L('ଆରମ୍ଭ କରନ୍ତୁ', 'शुरू करें', 'Start')}
                  </button>
                  <button type="button" onClick={resetFocusTimer} aria-label={L('ଆରମ୍ଭରୁ', 'शुरू से', 'Reset')} className="dj-pl-coin grid h-[3.25rem] w-[3.25rem] cursor-pointer place-items-center rounded-full text-dj-accent active:scale-95">
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {(
                    [
                      { mins: 24, label: L('୧ ଘଡ଼ି · ୨୪ ମି', '१ घटी · २४ मि', '1 Ghati · 24 min') },
                      { mins: 48, label: L('୧ ମୁହୂର୍ତ୍ତ · ୪୮ ମି', '१ मुहूर्त · ४८ मि', '1 Muhurta · 48 min') },
                      { mins: 11, label: L('ଧ୍ୟାନ · ୧୧ ମି', 'ध्यान · ११ मि', 'Dhyana · 11 min') },
                      { mins: 25, label: L('ଫୋକସ୍ · ୨୫ ମି', 'फोकस · २५ मि', 'Focus · 25 min') },
                      { mins: 5, label: L('ବିଶ୍ରାମ · ୫ ମି', 'विश्राम · ५ मि', 'Break · 5 min') },
                    ]
                  ).map(x => (
                    <button key={x.mins} type="button" aria-pressed={focusTotalSec === x.mins * 60} onClick={() => startFocusDuration(x.mins, focusTaskId || undefined)} className="dj-pl-chip">
                      {x.label}
                    </button>
                  ))}
                </div>
              </section>
            </TodoFold>

            <TodoFold
              id="stats"
              art="progress"
              tileLabel={L('ପ୍ରଗତି', 'प्रगति', 'Progress')}
              title={L('ମୋ ପ୍ରଗତି', 'मेरी प्रगति', 'My progress')}
              value={`${fmtN(todayProgress.pct)}%`}
              open={!!openFolds['stats']}
              onOpenChange={o => setFold('stats', o)}
            >
              <PlannerProgress tasks={tasks} now={minute} streak={streak} focusSecondsByDay={focusSecondsByDay} onStartFocus={startGhati} />
            </TodoFold>

            <TodoFold id="new" art="add" hideTile title={L('ନୂଆ କାମ', 'नया काम', 'New task')} open={!!openFolds['new']} onOpenChange={o => setFold('new', o)}>
              <PlannerNewTask now={minute} open={!!openFolds['new']} prefill={prefill} dayFacts={dayFacts} toneName={toneName} onOpenTones={openTones} onAdd={onAddTask} />
            </TodoFold>
          </nav>

          <PlannerQuickAdd upcoming={upcoming} windows={liveWindows} chronometry={dayChronometry} onQuickAdd={quickAddTask} onOpenFullForm={openFullTaskForm} />

      {alarmFixes.length === 0 && nativeAlarmStatus && (hasAlarmTasks || alarmMissed) && (
        <button
          type="button"
          data-testid="todo-alarm-check"
          onClick={() => setAlarmSheetOpen(true)}
          className={`w-full min-h-[2.75rem] px-3.5 py-2 dj-pl-card flex items-center gap-2.5 text-left text-[0.8125rem] font-semibold cursor-pointer ${alarmMissed ? '!border-dj-bad/60' : ''}`}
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
          className="dj-pl-card dj-pl-card-on p-3.5 space-y-2.5"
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
                className="dj-3d-press min-h-[2.75rem] px-3.5 rounded-full dj-pl-gold text-[0.8125rem] font-bold cursor-pointer"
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

          <TodoTodayCard
            now={minute}
            agenda={todayAgenda}
            progress={todayProgress}
            streak={streak}
            upcoming={upcoming}
            windows={liveWindows}
            getTitle={getTaskTitle}
            onToggle={toggleTaskToday}
            onOpenAll={() => setFold('all', true)}
            onOpenRoutines={() => setFold('presets', true)}
          />
          <VedicWatchDetails now={now} windows={liveWindows} status={status} chronometry={liveChronometry} smoothSweep={smoothSweep} onToggleSweep={toggleSweep} />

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
            className="dj-3d-press dj-pl-card min-h-[3.25rem] px-2.5 py-1.5 flex items-center gap-2 text-left cursor-pointer"
          >
            <PlannerIcon id={link.id} className="w-7 h-7 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.8125rem] font-semibold text-dj-text leading-tight">{link.title}</span>
              <span className="block text-[0.75rem] text-dj-muted">{link.where}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" aria-hidden="true" />
          </button>
        ))}
      </div>
        </div>
      </div>
    </div>
  );
};
