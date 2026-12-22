// Palm readings kept on this phone only (newest first). A reading is changed in place when the
// user edits it; old readings of the earlier page (`palm_history`) are not reopened.
import { bigStore, bigStoreReady, loadBigList, saveBigList } from '../../core/storage/bigStore';
import { isPalmReading, type PalmReading } from './palmReading';

export const PALM_READINGS_KEY = 'divyajyoti_palm_readings_v2';
export const PALM_HAND_KEY = 'divyajyoti_palm_hand_v1';
/** Only where the big store (IndexedDB) does not work; there every reading is kept. */
export const PALM_MAX_READINGS = 12;
/** A photo longer than this (data-URL characters) is not kept. */
export const PALM_MAX_PHOTO = 95000;

function store(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadReadings(): PalmReading[] {
  try {
    return loadBigList<PalmReading>(PALM_READINGS_KEY).filter(isPalmReading);
  } catch {
    return [];
  }
}

/** Puts the reading first (replacing one with the same id) and returns the new list. */
export function saveReading(r: PalmReading): PalmReading[] {
  const keep: PalmReading = r.photo && r.photo.length > PALM_MAX_PHOTO ? { ...r, photo: undefined } : r;
  const all = [keep, ...loadReadings().filter(x => x.id !== r.id)];
  if (bigStoreReady()) {
    saveBigList(PALM_READINGS_KEY, all);
    return all;
  }
  const next = all.slice(0, PALM_MAX_READINGS);
  const s = store();
  if (s) {
    try {
      s.setItem(PALM_READINGS_KEY, JSON.stringify(next));
    } catch {
      // Phone storage full: keep the readings without their photos.
      try {
        s.setItem(PALM_READINGS_KEY, JSON.stringify(next.map(x => ({ ...x, photo: undefined }))));
      } catch {
        /* nothing more to do */
      }
    }
  }
  return next;
}

export function clearReadings(): void {
  try {
    bigStore.removeItem(PALM_READINGS_KEY);
  } catch {
    /* ignore */
  }
}

export function loadHand(): 'right' | 'left' {
  try {
    return store()?.getItem(PALM_HAND_KEY) === 'left' ? 'left' : 'right';
  } catch {
    return 'right';
  }
}

export function saveHand(h: 'right' | 'left'): void {
  try {
    store()?.setItem(PALM_HAND_KEY, h);
  } catch {
    /* ignore */
  }
}
