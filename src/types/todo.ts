export type PriorityLevel = 'high' | 'medium' | 'low';

export type MuhurtaKey = 'brahma' | 'abhijit' | 'vijaya' | 'any';

export type TaskFrequency = 'daily' | 'weekly' | 'specific_date' | 'muhurta_sync';

export type TaskCategory = 'sadhana' | 'work' | 'study' | 'health' | 'family' | 'finance';

export interface TaskSubtask {
  id: string;
  text: string;
  textI18n?: { or: string; hi: string; en: string };
  done: boolean;
  /** Day (YYYY-MM-DD) of the tick: the steps of a repeating task are open again on the next day. */
  doneOn?: string;
}

/** A good time taken over from the Panchang or the Calendar: minutes after 00:00 of `date` (`to` may pass 1440). */
export interface PickedGoodTime {
  date: string;
  from: number;
  to: number;
}

export interface VedicTask {
  id: string;
  title: string;
  /** Optional trilingual title for system/preset tasks so UI updates when switching language */
  titleI18n?: { or: string; hi: string; en: string };
  description?: string;
  completed: boolean;
  completedAt?: string;
  /** Per-date YYYY-MM-DD completion log for recurring tasks */
  completedDates?: string[];
  priority: PriorityLevel;
  category?: TaskCategory;
  dueDate?: string;
  dueTime?: string;
  muhurtaKey?: MuhurtaKey;
  auspiciousMuhurtaSuggested?: string;
  energyAlignment: 'Sattva' | 'Rajas' | 'Tamas';
  tags: string[];
  createdAt: string;

  // ── Advanced Recurrence & Scheduling ──
  frequency?: TaskFrequency;
  /** Days of week for 'weekly' frequency (0 = Sunday, 1 = Monday, ..., 6 = Saturday) */
  weekdays?: number[];
  subtasks?: TaskSubtask[];
  /** Suggested focus timer target in minutes (e.g. 24 = 1 Ghati, 25 = Pomodoro, 48 = 1 Muhurta) */
  estimatedMinutes?: number;

  // ── Alarm & Ringtone Configuration ──
  alarmEnabled?: boolean;
  ringtoneId?: string; // Built-in ID (e.g. 'raga_bhupali', 'bell', 'aurora_harp', ...) or 'custom:<id>' / 'custom'
  customRingtoneId?: string; // IndexedDB custom song key (supports large MP3/WAV/M4A without localStorage quota overflow)
  customAudioName?: string;
  customAudioData?: string; // Legacy fallback data URI
  snoozeUntil?: number; // epoch ms
  /** A missed one-day task the user chose to leave: the Planner does not ask about it again. */
  leftBehind?: boolean;
  goodTime?: PickedGoodTime;
}

export interface CustomRingtoneRecord {
  id: string;
  name: string;
  dataUri?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationSec?: number;
  clipStartSec?: number;
  clipEndSec?: number;
  uploadedAt: number;
}
