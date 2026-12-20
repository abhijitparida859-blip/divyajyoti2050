// Opens one screen of the Calendar page from another page (e.g. the Planner's link to the
// good-days finder, or the Services menu's Puja guide). The Calendar reads the request when it
// mounts, and listens for CALENDAR_TARGET_EVENT while it is already on screen.
export type CalendarTargetScreen = 'muhurta' | 'puja' | 'year';

export const CALENDAR_TARGET_EVENT = 'divyajyoti:calendar-target';

let pending: CalendarTargetScreen | null = null;
let weddingDays = false;

/** `onlyWeddings` opens the good days with the marriage filter on. */
export function requestCalendarScreen(screen: CalendarTargetScreen, onlyWeddings = false): void {
  pending = screen;
  weddingDays = onlyWeddings;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(CALENDAR_TARGET_EVENT));
  }
}

export const wantsWeddingDays = (): boolean => weddingDays;
export function forgetWeddingDays(): void {
  weddingDays = false;
}

/** Reads the waiting request without forgetting it: React may draw a page twice before it is shown. */
export const peekCalendarScreen = (): CalendarTargetScreen | null => pending;

/** Returns the waiting request once, then forgets it. */
export function takeCalendarScreen(): CalendarTargetScreen | null {
  const s = pending;
  pending = null;
  return s;
}
