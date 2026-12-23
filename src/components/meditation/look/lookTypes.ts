import type { ReadBreath } from './breathLoop';

export interface SceneProps {
  /** Given while a practice is shown; without it the picture rests. */
  read?: ReadBreath;
  programId: string;
  paused?: boolean;
  /** Moon minus Sun now, in degrees: the resting Moon has its true shape. */
  elongation: number;
  /** Where the ground of the picture ends, in CSS px from its top (Him Sarovar: the shore line). */
  shore?: number;
  /** Which rangoli of the day. */
  which: number;
}

export interface JourneyProps {
  days: Record<string, number>;
  target: number;
  done: number;
  today: Date;
  language: 'or' | 'hi' | 'en';
  formatNumber: (n: number | string) => string;
  label: string;
  elongation: number;
}
