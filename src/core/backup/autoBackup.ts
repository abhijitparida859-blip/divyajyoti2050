// Backup by itself, once the user has switched it on: at most once a day, while the app is open, and
// only when something changed. It never runs for an empty phone, nor when the saved things could not
// be read this time, so a new or broken phone cannot push a good copy out (each phone also keeps its
// own copies, see googleDrive.ts). Works in the Android app; a website needs a tap for Google.
import { useEffect } from 'react';
import { bigStoreUnreadable } from '../storage/bigStore';
import { buildBackup, countsHere, countsOf, isEmptyBackup, type BackupFile } from './backupData';
import { DriveError, driveBackupReady, lastBackupAt, quietBackupPossible, saveToDrive, type DriveCopy, type DriveFail } from './googleDrive';

const AUTO_KEY = 'divyajyoti_drive_auto_v1';
const HINT_KEY = 'divyajyoti_backup_hint_v1';
export const BACKUP_EVENT = 'dj:backup-changed';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const EVERY = 20 * HOUR;
/** Above this size mobile data is spared for a week. */
const HEAVY = 2_000_000;

export interface AutoState {
  on: boolean;
  /** Mark of the content that was last saved. */
  mark?: string;
  lastTry?: number;
  /** Why the last try failed, and since when it has been failing. */
  problem?: DriveFail;
  since?: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null') as T | null;
    return v && typeof v === 'object' ? v : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* told by the storage notice */
  }
}

export const autoState = (): AutoState => readJson<AutoState>(AUTO_KEY, { on: false });
function setAuto(patch: Partial<AutoState>): void {
  writeJson(AUTO_KEY, { ...autoState(), ...patch });
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof Event === 'function') window.dispatchEvent(new Event(BACKUP_EVENT));
}
export const setAutoBackup = (on: boolean): void => setAuto({ on, problem: undefined, since: undefined });

/** A short mark of the content (two 32-bit sums over all of it); the time of the backup is left out. */
export function contentMark(b: BackupFile): string {
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  const text = JSON.stringify([b.data, b.vault, b.profile ?? {}]);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = (Math.imul(h2, 33) + c) | 0;
  }
  return `${text.length}.${(h1 >>> 0).toString(36)}.${(h2 >>> 0).toString(36)}`;
}

/** One backup now (the button). Throws a DriveError with the reason. */
export async function backupNow(o: { quiet?: boolean; before?: boolean } = {}): Promise<DriveCopy> {
  if (bigStoreUnreadable()) throw new DriveError('unreadable');
  const b = buildBackup();
  const copy = await saveToDrive(JSON.stringify(b), { counts: Object.values(countsOf(b)), ...o });
  setAuto({ mark: contentMark(b), problem: undefined, since: undefined });
  return copy;
}

let running = false;
/** Called again and again while the app is open; does something at most once a day. */
export async function autoBackupTick(now = Date.now()): Promise<'off' | 'later' | 'same' | 'saved' | 'failed'> {
  const st = autoState();
  if (!st.on || !quietBackupPossible()) return 'off';
  if (running || bigStoreUnreadable()) return 'later';
  const last = Date.parse(lastBackupAt() || '') || 0;
  if (now - last < EVERY && now >= last) return 'later';
  if (st.lastTry && now - st.lastTry < HOUR && now >= st.lastTry) return 'later';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'later';
  const b = buildBackup();
  if (isEmptyBackup(b)) return 'later';
  if (contentMark(b) === st.mark) return 'same';
  const net = typeof navigator === 'undefined' ? undefined : (navigator as { connection?: { type?: string; saveData?: boolean } }).connection;
  if ((net?.type === 'cellular' || net?.saveData) && now - last < 7 * DAY) {
    const size = Object.values(b.data).reduce((n, v) => n + v.length, 0) + JSON.stringify(b.vault).length;
    if (size > HEAVY) return 'later';
  }
  running = true;
  setAuto({ lastTry: now });
  try {
    await backupNow({ quiet: true });
    return 'saved';
  } catch (e) {
    const reason = e instanceof DriveError ? e.reason : 'failed';
    // No net is no fault: it is tried again in an hour.
    setAuto(reason === 'offline' ? {} : { problem: reason });
    if (!autoState().since) setAuto({ since: now });
    return 'failed';
  } finally {
    running = false;
  }
}

/** Mounted once in App.tsx. */
export function useAutoBackup(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const go = () => {
      if (document.visibilityState !== 'hidden') void autoBackupTick();
    };
    // Not in the first seconds: the app starts up then.
    const first = window.setTimeout(go, 20_000);
    const each = window.setInterval(go, 10 * 60_000);
    document.addEventListener('visibilitychange', go);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(each);
      document.removeEventListener('visibilitychange', go);
    };
  }, []);
}

// ------------------------------------------------------------------ when to tell the user

interface HintState {
  at: number;
  things: number;
}
/** first: something is kept and only here; grown: much more since then; stopped: it is on and does not work. */
export type HintKind = 'first' | 'grown' | 'stopped';

/** What to say now, if anything. Never when a backup cannot be made anyway. */
export function backupHint(now = Date.now()): HintKind | null {
  if (!driveBackupReady() || bigStoreUnreadable()) return null;
  const st = autoState();
  const hint = readJson<HintState>(HINT_KEY, { at: 0, things: 0 });
  const last = Date.parse(lastBackupAt() || '') || 0;
  if (st.on) {
    const stopped = !!st.since && now - st.since > 7 * DAY && now - last > 7 * DAY;
    return stopped && now - hint.at > 7 * DAY ? 'stopped' : null;
  }
  const c = countsHere();
  const things = c.kundali + c.couples + c.palm + c.family + c.tasks;
  // One or two to-dos are no loss; a saved Kundali, couple, reading or family date is.
  if (things === c.tasks && c.tasks < 5) return null;
  // Saved by hand within the last month: that is a choice of its own.
  if (now - last < 30 * DAY) return null;
  if (!hint.at) return 'first';
  return things >= hint.things + 5 && now - hint.at > 30 * DAY ? 'grown' : null;
}
/** Said: the same is not said again soon. */
export function backupHintSeen(now = Date.now()): void {
  const c = countsHere();
  writeJson(HINT_KEY, { at: now, things: c.kundali + c.couples + c.palm + c.family + c.tasks } satisfies HintState);
}
