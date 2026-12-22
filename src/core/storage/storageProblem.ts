/**
 * "It could not be saved" must never pass in silence. Every part of the app saves with
 * localStorage.setItem and most of them swallow the error, so the call itself is watched here
 * once: a full phone first gives up what can be worked out again, then the write is tried again,
 * and only then the user is told (common/StorageNotice.tsx). What did not fit is kept in memory,
 * so "Save again" can still save it.
 */
export type StorageProblem = 'full' | 'failed' | 'unreadable';

type Listener = (p: StorageProblem) => void;
const listeners = new Set<Listener>();
let last: StorageProblem | null = null;

export function reportStorageProblem(p: StorageProblem): void {
  last = p;
  listeners.forEach((fn) => fn(p));
}

/** The listener also hears of a problem from before it was there (the store opens before the first screen). */
export function onStorageProblem(fn: Listener): () => void {
  listeners.add(fn);
  if (last) fn(last);
  return () => void listeners.delete(fn);
}

export function storageProblemOver(): void {
  last = null;
}

/** Worked out again by the app whenever it is needed. */
export const CACHE_KEYS: readonly string[] = ['divyajyoti_tithi_yaad_dates_v1', 'divyajyoti_welcome_v1'];

const unsaved = new Map<string, string>();
type Methods = Pick<Storage, 'setItem' | 'removeItem'>;
let real: Methods | null = null;

const isFull = (e: unknown) => {
  const name = (e as { name?: string } | null)?.name;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
};

/** Watches localStorage of this page. `proto` is the browser's Storage.prototype. */
export function watchLocalStorage(store: Storage, proto: Methods): void {
  if (real) return;
  const methods: Methods = { setItem: proto.setItem, removeItem: proto.removeItem };
  real = methods;
  proto.setItem = function (this: Storage, key: string, value: string) {
    try {
      methods.setItem.call(this, key, value);
      if (this === store) unsaved.delete(key);
    } catch (e) {
      if (this !== store || !isFull(e)) throw e;
      for (const k of CACHE_KEYS) if (k !== key) methods.removeItem.call(store, k);
      try {
        methods.setItem.call(store, key, value);
        unsaved.delete(key);
      } catch {
        if (!CACHE_KEYS.includes(key)) {
          unsaved.set(key, value);
          reportStorageProblem('full');
        }
        throw e;
      }
    }
  };
  proto.removeItem = function (this: Storage, key: string) {
    if (this === store) unsaved.delete(key);
    methods.removeItem.call(this, key);
  };
}

/** Tries what did not fit once more. True when nothing is left over. */
export function saveUnsaved(store: Storage): boolean {
  for (const [k, v] of [...unsaved]) {
    try {
      (real?.setItem ?? store.setItem).call(store, k, v);
      unsaved.delete(k);
    } catch {
      return false;
    }
  }
  return true;
}

export function resetStorageWatchForTests(): void {
  real = null;
  last = null;
  unsaved.clear();
  listeners.clear();
}
