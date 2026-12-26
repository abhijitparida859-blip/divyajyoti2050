// The Planner's list on the phone: read, tidied and written in one place, for the page and for the alarm
// plan that is renewed while the Planner is closed (alarmSync.ts).
import type { MuhurtaKey, PriorityLevel, TaskCategory, TaskFrequency, VedicTask } from '../../types/todo';
import { dayKey } from './todoPlanner';
import { DEFAULT_RINGTONE_ID } from './vedicAlarmAudio';

export const TASKS_KEY = 'divyajyoti_vedic_tasks';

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

export function loadTasks(): VedicTask[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(TASKS_KEY);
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
            createdAt: typeof t.createdAt === 'string' ? t.createdAt : dayKey(new Date()),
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
            leftBehind: t.leftBehind === true ? true : undefined,
            goodTime:
              typeof t.goodTime?.date === 'string' && typeof t.goodTime.from === 'number' && typeof t.goodTime.to === 'number'
                ? { date: t.goodTime.date, from: t.goodTime.from, to: t.goodTime.to }
                : undefined,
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

export function saveTasks(tasks: VedicTask[]): void {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch {
    /* storage is full or off */
  }
}
