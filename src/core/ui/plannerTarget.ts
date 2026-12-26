// "Keep a task at this time": a good time of the Panchang or a good day of the Calendar opens the Planner's
// New task form with that day and time. The Planner reads the request when it mounts, and listens for
// PLANNER_TARGET_EVENT while it is already on screen.
import type { TaskCategory } from '../../types/todo';

export interface PlannerTaskStart {
  /** Day the minutes are counted from, YYYY-MM-DD. */
  date: string;
  /** The good time, in minutes after 00:00 of `date` (over 1440: after midnight). */
  from: number;
  to: number;
  title?: string;
  category?: TaskCategory;
}

export const PLANNER_TARGET_EVENT = 'divyajyoti:planner-target';

let pending: PlannerTaskStart | null = null;

export function requestPlannerTask(start: PlannerTaskStart): void {
  pending = start;
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new Event(PLANNER_TARGET_EVENT));
  if (window.location) window.location.hash = 'todo';
}

/** Returns the waiting request once, then forgets it. Take it in an effect: React may draw a page twice. */
export function takePlannerTask(): PlannerTaskStart | null {
  const s = pending;
  pending = null;
  return s;
}
