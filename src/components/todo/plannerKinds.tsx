// The six kinds of task: icon, colour and plain name, the same on the ring, the cards and the form.
import { BookOpen, Briefcase, Flower2, HeartPulse, Home, Wallet, type LucideIcon } from 'lucide-react';
import type { TaskCategory, VedicTask } from '../../types/todo';
import { CATEGORY_COLOR, CATEGORY_LABEL, CATEGORY_TINT } from '../../core/todo/plannerView';

export interface TaskKind {
  Icon: LucideIcon;
  /** Fill of a badge; white icons stand on it. */
  color: string;
  /** The same colour, light enough to read on the dark velvet. */
  tint: string;
  label: { or: string; hi: string; en: string };
}

const ICON: Record<TaskCategory, LucideIcon> = {
  sadhana: Flower2,
  work: Briefcase,
  study: BookOpen,
  health: HeartPulse,
  family: Home,
  finance: Wallet,
};

export const TASK_KIND_IDS = Object.keys(ICON) as TaskCategory[];

export function kindOf(category?: VedicTask['category']): TaskKind {
  const id = category ?? 'sadhana';
  return { Icon: ICON[id], color: CATEGORY_COLOR[id], tint: CATEGORY_TINT[id], label: CATEGORY_LABEL[id] };
}
