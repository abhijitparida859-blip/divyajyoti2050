// Opens the wedding card maker over any page; App.tsx listens. Whoever opens it may pass what it
// already knows (names from Milan, a date from the Calendar); the family's own words stay.
import type { VivahStart } from '../wedding/vivahInvite';

export const OPEN_VIVAH_STUDIO_EVENT = 'divyajyoti:open-vivah-studio';

let start: VivahStart | null = null;

export function openVivahStudio(from?: VivahStart): void {
  start = from || null;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(OPEN_VIVAH_STUDIO_EVENT));
  }
}

/** For the maker's first drawing, which React may do twice; take it once the maker is open. */
export const peekVivahStudioStart = (): VivahStart | null => start;

/** Read once by the maker when it opens. */
export function takeVivahStudioStart(): VivahStart | null {
  const s = start;
  start = null;
  return s;
}
