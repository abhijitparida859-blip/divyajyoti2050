// Opens one screen of the Calendar page from another page (e.g. the Planner's link to the
// good-days finder, or the Services menu's Puja guide). The Calendar reads the request when it
// mounts, and listens for CALENDAR_TARGET_EVENT while it is already on screen.
export type CalendarTargetScreen = 'muhurta' | 'puja' | 'year';

export const CALENDAR_TARGET_EVENT = 'divyajyoti:calendar-target';

let pending: CalendarTargetScreen | null = null;

export function requestCalendarScreen(screen: CalendarTargetScreen): void {
  pending = screen;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(CALENDAR_TARGET_EVENT));
  }
}

/** Returns the waiting request once, then forgets it. */
export function takeCalendarScreen(): CalendarTargetScreen | null {
  const s = pending;
  pending = null;
  return s;
}
