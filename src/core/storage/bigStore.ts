/**
 * Room for the big things the user keeps on this phone: photos, saved Kundalis, couples, palm
 * readings, shops. localStorage holds only about 5 MB for the whole app; IndexedDB takes as much
 * as the phone has free.
 *
 * The app reads and writes at once (React state), so everything here is read into memory once,
 * before the first screen (main.tsx), and every change is written behind it. Until that has
 * happened, and wherever IndexedDB does not work, the same calls use localStorage as before.
 *
 * Nothing is lost on the way: a value leaves localStorage only after the new copy was written and
 * read back. A value found in localStorage later (a session in which IndexedDB did not open) is
 * joined with the kept one, not dropped.
 */
import { reportStorageProblem } from './storageProblem';

export const VAULT_KEY = 'divyajyoti_vault_v1';
/** Pictures of the account, Acharya Studio and the business profile (core/commerce/commerceParts.ts). */
export const COMMERCE_PICTURES_KEY = 'divyajyoti_commerce_pictures_v1';
const IN_USE_KEY = 'divyajyoti_big_store_v1';

/** Lists of { id } with their picture fields; every picture is a record of its own, so an edit does not rewrite all photos. */
const LISTS: Record<string, readonly string[]> = {
  [VAULT_KEY]: ['photoDataUrl'],
  divyajyoti_palm_readings_v2: ['photo'],
  divyajyoti_print_shops_v1: ['logo', 'photo', 'photoOther'],
  divyajyoti_milan_saved_v1: [],
};
/** Single values that carry a photo. */
const SINGLE = ['divyajyoti_vivah_photo_v1', 'divyajyoti_poster_profile_v1', 'divyajyoti_primary_jataka_profile_v1'];
export const BIG_KEYS: readonly string[] = [...Object.keys(LISTS), ...SINGLE];

export interface BigBackend {
  all(): Promise<[string, string][]>;
  /** One transaction: all of it or nothing. A null value removes the key. */
  write(batch: [string, string | null][]): Promise<void>;
  clear(): Promise<void>;
}
type Item = { id: string } & Record<string, unknown>;

/** Another part of the app that moves its own big values out of localStorage at the start. */
export interface Mover {
  /** Its key in localStorage. */
  key: string;
  /** What has to go into the big store; null = nothing to move. */
  take(raw: string, kept: ReadonlyMap<string, string>): [string, string][] | null;
  /** The new copy is safe: make the localStorage value small. */
  done(): void;
}

let map: Map<string, string> | null = null;
let backend: BigBackend | null = null;
let channel: BroadcastChannel | null = null;
let wipe = false;
const dirty = new Map<string, string | null>();
/** Still in localStorage because the new copy is not written yet. */
const waiting = new Map<string, { needs: string[]; done: () => void }>();
let running: Promise<boolean> | null = null;

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export const bigStoreReady = (): boolean => map !== null;
/** Saved things are in the big store, but it did not open this time: lists look empty and are not. */
export const bigStoreUnreadable = (): boolean => map === null && local()?.getItem(IN_USE_KEY) === '1';
/** True while this localStorage value must stay whole, because its big parts are not written yet. */
export const stillInLocal = (key: string): boolean => waiting.has(key);

export const isBigList = (key: string): boolean => key in LISTS;
function parseList(raw: string | null | undefined): Item[] {
  try {
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    // An entry without an id (not known to exist) gets one: nothing is dropped here.
    return Array.isArray(v)
      ? v.filter((x) => !!x && typeof x === 'object').map((x, i) => (typeof (x as Item).id === 'string' ? (x as Item) : { ...(x as object), id: `old-${i}` }))
      : [];
  } catch {
    return [];
  }
}
const picKey = (key: string, id: string, field: string) => `${key}#${field}#${id}`;

/** A list as records: its text, and each picture by itself. */
export function listRecords(key: string, list: readonly { id: string }[]): [string, string][] {
  const pics: [string, string][] = [];
  const fields = LISTS[key] ?? [];
  const text = list.map((entry) => {
    const it = { ...entry } as Item;
    for (const f of fields) {
      const p = it[f];
      if (typeof p === 'string' && p.startsWith('data:')) {
        pics.push([picKey(key, it.id, f), p]);
        delete it[f];
      }
    }
    return it;
  });
  return [[key, JSON.stringify(text)], ...pics];
}

export function readListFrom(m: ReadonlyMap<string, string>, key: string): Item[] {
  const fields = LISTS[key] ?? [];
  return parseList(m.get(key)).map((it) => {
    for (const f of fields) {
      const p = m.get(picKey(key, it.id, f));
      if (p && !it[f]) it[f] = p;
    }
    return it;
  });
}

/** Both lists as one: the newer copy wins for the same id, nothing is left out. */
export function joinLists<T extends { id: string }>(newer: readonly T[], older: readonly T[]): T[] {
  const ids = new Set(newer.map((x) => x.id));
  return [...newer, ...older.filter((x) => !ids.has(x.id))];
}

function put(key: string, value: string | null): void {
  if (!map) return;
  if (value === null ? !map.has(key) : map.get(key) === value) return;
  if (value === null) map.delete(key);
  else map.set(key, value);
  dirty.set(key, value);
}

/** Same calls as localStorage, for the keys in BIG_KEYS and the ones above. */
export const bigStore = {
  getItem(key: string): string | null {
    return map ? map.get(key) ?? null : local()?.getItem(key) ?? null;
  },
  setItem(key: string, value: string): void {
    if (!map) {
      local()?.setItem(key, value);
      return;
    }
    put(key, value);
    void saveAll();
  },
  removeItem(key: string): void {
    if (!map) {
      local()?.removeItem(key);
      return;
    }
    put(key, null);
    for (const f of LISTS[key] ?? []) for (const k of [...map.keys()]) if (k.startsWith(`${key}#${f}#`)) put(k, null);
    void saveAll();
  },
};

/** A whole list with its pictures. */
export function loadBigList<T extends { id: string }>(key: string): T[] {
  return (map ? readListFrom(map, key) : parseList(local()?.getItem(key))) as unknown as T[];
}

/** Throws only where localStorage is used and full; else a failed write is told by the storage notice. */
export function saveBigList(key: string, list: readonly { id: string }[]): void {
  if (!map) {
    local()?.setItem(key, JSON.stringify(list));
    return;
  }
  const records = listRecords(key, list);
  const now = new Set(records.map(([k]) => k));
  for (const k of [...map.keys()]) if (k.startsWith(`${key}#`) && !now.has(k)) put(k, null);
  for (const [k, v] of records) put(k, v);
  void saveAll();
}

/** localStorage gives up its old copies, each only after the new one was read back. */
async function letGoOfLocal(b: BigBackend): Promise<boolean> {
  let back: Map<string, string>;
  try {
    back = new Map(await b.all());
  } catch {
    return false;
  }
  let all = true;
  for (const [key, w] of [...waiting]) {
    const missing = w.needs.filter((k) => map?.has(k) && back.get(k) !== map.get(k));
    if (!missing.length) {
      waiting.delete(key);
      w.done();
    } else if (!missing.every((k) => dirty.has(k))) {
      missing.forEach((k) => dirty.set(k, map!.get(k)!));
      all = false;
    }
  }
  return all;
}

/** Writes what is not written yet. True once everything is safe on the phone. */
export function saveAll(): Promise<boolean> {
  if (!map || !backend) return Promise.resolve(true);
  if (running) return running;
  const b = backend;
  running = (async () => {
    // Changes made in the same moment go together.
    await Promise.resolve();
    while (wipe || dirty.size) {
      if (wipe) {
        try {
          await b.clear();
          wipe = false;
        } catch {
          reportStorageProblem('failed');
          return false;
        }
        continue;
      }
      const batch = [...dirty];
      dirty.clear();
      try {
        await b.write(batch);
      } catch (e) {
        for (const [k, v] of batch) if (!dirty.has(k)) dirty.set(k, v);
        reportStorageProblem((e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'full' : 'failed');
        return false;
      }
      channel?.postMessage(batch);
      if (waiting.size && !(await letGoOfLocal(b))) {
        reportStorageProblem('failed');
        return false;
      }
    }
    return true;
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Deletes everything kept here (Settings, "Delete all data"). */
export function clearBigStore(): void {
  if (!map) return;
  map.clear();
  dirty.clear();
  waiting.clear();
  wipe = true;
  void saveAll();
}

/**
 * Gives up after `ms` of real waiting. A slow phone can be busy for many seconds while the app
 * starts; the answer then lies ready but could not be heard yet, so a long pause counts as one
 * short step only.
 */
const never = <T,>(ms: number): Promise<T> =>
  new Promise((_, no) => {
    const step = Math.min(100, ms);
    let left = ms;
    const tick = () => ((left -= step) <= 0 ? no(new Error('timeout')) : setTimeout(tick, step));
    setTimeout(tick, step);
  });

/** Opens the store and moves the old values in. Call once, before the first screen. */
export async function openBigStore(b: BigBackend | null = idbBackend(), movers: readonly Mover[] = [], waitMs = 4000): Promise<boolean> {
  const ls = local();
  let rows: [string, string][];
  try {
    if (!b) throw new Error('no IndexedDB');
    rows = await Promise.race([b.all(), never<[string, string][]>(waitMs)]);
  } catch {
    // Saved things are there but cannot be read now: say so, or the empty lists look like a loss.
    if (ls?.getItem(IN_USE_KEY)) reportStorageProblem('unreadable');
    return false;
  }

  const kept = new Map(rows);
  const batch = new Map<string, string>();
  const left: { key: string; needs: string[]; done: () => void }[] = [];
  const move = (key: string, records: [string, string][], done: () => void) => {
    for (const [k, v] of records) {
      kept.set(k, v);
      batch.set(k, v);
    }
    left.push({ key, needs: records.map(([k]) => k), done });
  };
  for (const key of BIG_KEYS) {
    const raw = ls?.getItem(key);
    if (typeof raw !== 'string') continue;
    move(key, key in LISTS ? listRecords(key, joinLists(parseList(raw), readListFrom(kept, key))) : [[key, raw]], () => ls?.removeItem(key));
  }
  for (const m of movers) {
    const raw = ls?.getItem(m.key);
    const records = typeof raw === 'string' ? m.take(raw, kept) : null;
    if (records) move(m.key, records, m.done);
  }

  map = kept;
  backend = b;
  if (batch.size) {
    let safe = false;
    try {
      await b!.write([...batch]);
      const back = new Map(await b!.all());
      safe = [...batch].every(([k, v]) => back.get(k) === v);
    } catch {
      /* no room just now: localStorage keeps its copy and it is tried again with the next change */
    }
    if (safe) left.forEach((x) => x.done());
    else {
      left.forEach((x) => waiting.set(x.key, x));
      batch.forEach((v, k) => dirty.set(k, v));
    }
  }
  try {
    if (kept.size) ls?.setItem(IN_USE_KEY, '1');
  } catch {
    /* only a note */
  }
  listenToOtherTabs();
  if (kept.size) askToKeep();
  return true;
}

/** The website open in two tabs: what one saves, the other knows. */
function listenToOtherTabs(): void {
  if (typeof BroadcastChannel === 'undefined' || typeof window === 'undefined') return;
  channel?.close();
  channel = new BroadcastChannel('divyajyoti_big_store');
  channel.onmessage = (e: MessageEvent<[string, string | null][]>) => {
    if (!map || !Array.isArray(e.data)) return;
    for (const [k, v] of e.data) {
      if (dirty.has(k)) continue;
      if (v === null) map.delete(k);
      else map.set(k, v);
    }
  };
}

/** Asks the browser not to clear this data when the phone runs low. Firefox would show a question, so not there. */
function askToKeep(): void {
  try {
    if (typeof navigator === 'undefined' || /firefox/i.test(navigator.userAgent)) return;
    void navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    /* not offered here */
  }
}

/** For Settings: how much is kept, in characters (about one byte each: photos and text). */
export function bigStoreSize(): { chars: number; photos: number } {
  let chars = 0;
  let photos = 0;
  map?.forEach((v, k) => {
    chars += v.length;
    if (k.includes('#') || v.startsWith('data:image/')) photos++;
    else if (!(k in LISTS)) photos += (v.match(/data:image\//g) ?? []).length;
  });
  return { chars, photos };
}

const DB_NAME = 'divyajyoti_big_db';
const TABLE = 'kept';

export function idbBackend(): BigBackend | null {
  let factory: IDBFactory | undefined;
  try {
    factory = typeof indexedDB === 'undefined' ? undefined : indexedDB;
  } catch {
    factory = undefined;
  }
  if (!factory) return null;
  const idb = factory;
  let opened: Promise<IDBDatabase> | null = null;
  const open = () =>
    (opened ??= new Promise<IDBDatabase>((ok, no) => {
      const req = idb.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(TABLE);
      req.onerror = () => no(req.error);
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => (opened = null);
        db.onversionchange = () => {
          db.close();
          opened = null;
        };
        ok(db);
      };
    }).catch((e) => {
      opened = null;
      throw e;
    }));
  const run = async (mode: IDBTransactionMode, work: (s: IDBObjectStore) => void): Promise<void> => {
    const db = await open();
    await new Promise<void>((ok, no) => {
      const tx = db.transaction(TABLE, mode, { durability: 'strict' });
      tx.oncomplete = () => ok();
      tx.onabort = () => no(tx.error);
      tx.onerror = () => undefined;
      work(tx.objectStore(TABLE));
    });
  };
  /** Android sometimes drops the connection of an app that slept: open it afresh once. */
  const again = async (mode: IDBTransactionMode, work: (s: IDBObjectStore) => void): Promise<void> => {
    try {
      await run(mode, work);
    } catch (e) {
      if ((e as { name?: string } | null)?.name === 'QuotaExceededError') throw e;
      opened = null;
      await run(mode, work);
    }
  };
  return {
    async all() {
      let keys: IDBValidKey[] = [];
      let values: unknown[] = [];
      await again('readonly', (s) => {
        const k = s.getAllKeys();
        k.onsuccess = () => (keys = k.result);
        const v = s.getAll();
        v.onsuccess = () => (values = v.result);
      });
      return keys.map((k, i) => [String(k), values[i]] as [string, string]).filter(([, v]) => typeof v === 'string');
    },
    write: (batch) =>
      again('readwrite', (s) => {
        for (const [k, v] of batch) {
          if (v === null) s.delete(k);
          else s.put(v, k);
        }
      }),
    clear: () => again('readwrite', (s) => void s.clear()),
  };
}

/** Tests only: back to "not opened". */
export function resetBigStoreForTests(): void {
  map = null;
  backend = null;
  wipe = false;
  running = null;
  dirty.clear();
  waiting.clear();
  channel?.close();
  channel = null;
}
