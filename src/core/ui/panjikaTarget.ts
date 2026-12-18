// Opens one exact part of the Panchang page (from the Services menu on any page).
// If the page is not on screen yet, the request waits until it mounts.
export type PanjikaTarget =
  | 'day'
  | 'disha'
  | 'dosha'
  | 'muhurat'
  | 'choghadiya'
  | 'hora'
  | 'lagna'
  | 'rashi'
  | 'ghata'
  | 'sky'
  | 'festivals'
  | 'book'
  | 'status';

export const PANJIKA_TARGET_EVENT = 'divyajyoti:panjika-target';

let pending: PanjikaTarget | null = null;
let pendingDate: string | null = null;

/** `dateIso` (YYYY-MM-DD) also moves the page to that date; without it the page keeps its date. */
export function requestPanjikaTarget(target: PanjikaTarget, dateIso?: string): void {
  pending = target;
  pendingDate = dateIso ?? null;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(PANJIKA_TARGET_EVENT));
  }
}

/** Returns the waiting request once, then forgets it. */
export function takePanjikaTarget(): PanjikaTarget | null {
  const t = pending;
  pending = null;
  return t;
}

/** The date asked for with the request, once. Read it together with takePanjikaTarget(). */
export function takePanjikaTargetDate(): string | null {
  const d = pendingDate;
  pendingDate = null;
  return d;
}
