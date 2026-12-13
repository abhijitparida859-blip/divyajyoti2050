// Opens one exact part of the Panchang page (from the Services menu on any page).
// If the page is not on screen yet, the request waits until it mounts.
export type PanjikaTarget =
  | 'disha'
  | 'muhurat'
  | 'choghadiya'
  | 'hora'
  | 'lagna'
  | 'rashi'
  | 'sky'
  | 'festivals'
  | 'book'
  | 'status';

export const PANJIKA_TARGET_EVENT = 'divyajyoti:panjika-target';

let pending: PanjikaTarget | null = null;

export function requestPanjikaTarget(target: PanjikaTarget): void {
  pending = target;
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
