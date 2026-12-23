// What the page gives to the pictures of a look. All numbers and words are worked out once, outside the looks.
import type React from 'react';
import type { RingSegment } from '../../../core/todo/dayRing';
import type { NowLine, PictureTask } from '../../../core/todo/plannerLook';
import type { TaskKind } from '../plannerKinds';

export type Tri = (or: string, hi: string, en: string) => string;

export interface SceneTask extends PictureTask {
  title: string;
  /** "11:15 AM" in the user's language, '' without a time. */
  time: string;
  /** Digits only, for a petal. */
  short: string;
  /** Verdict of the time, only when it says something. */
  note: string;
  tone: 'good' | 'bad' | null;
  kind: TaskKind;
  /** Shown on top: the one touched, or the one that comes next. */
  selected: boolean;
  fresh: boolean;
}

export interface SceneProps {
  tasks: SceneTask[];
  done: number;
  dateText: string;
  tithiText: string;
  stateEn?: string;
  nowMinutes: number;
  sunrise: number;
  sunset: number;
  line: NowLine;
  L: Tri;
  N: (n: number | string) => string;
  /** Time of a minute of the day in the user's language. */
  timeOf: (minutes: number) => string;
  /** The 3D watch with its two buttons (places in index.css, .dj-scene-*). */
  watch: React.ReactNode;
  onToggle: (id: string) => void;
  onPick: (id: string) => void;
  onNew: () => void;
  onOpenAll: () => void;
}

export interface TimePictureProps {
  minutes: number;
  onChange: (minutes: number) => void;
  onExact: () => void;
  segments: RingSegment[];
  sunrise: number;
  sunset: number;
  digits: string;
  period: string;
  verdict: string;
  level: 'auspicious' | 'neutral' | 'caution';
  avoidText: string;
  label: string;
  L: Tri;
  N: (n: number | string) => string;
  timeOf: (minutes: number) => string;
}

export interface ProgressDay {
  key: string;
  label: string;
  done: number;
  scheduled: number;
}

export interface ProgressPictureProps {
  week: ProgressDay[];
  todayKey: string;
  pickedKey: string;
  onPick: (key: string) => void;
  streak: number;
  /** Guna shares and focus minutes of the picked day. */
  boxes: Array<{ id: string; label: string; text: string; onDark: string; onPaper: string }>;
  L: Tri;
  N: (n: number | string) => string;
}
