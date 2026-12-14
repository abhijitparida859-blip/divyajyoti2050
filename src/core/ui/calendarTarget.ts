// Opens one screen of the Calendar page from another page (e.g. the Planner's link to the
// good-days finder). The Calendar reads the request once when it mounts.
export type CalendarTargetScreen = 'muhurta';

let pending: CalendarTargetScreen | null = null;

export function requestCalendarScreen(screen: CalendarTargetScreen): void {
  pending = screen;
}

/** Returns the waiting request once, then forgets it. */
export function takeCalendarScreen(): CalendarTargetScreen | null {
  const s = pending;
  pending = null;
  return s;
}
