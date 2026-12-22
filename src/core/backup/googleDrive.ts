// Backup to the user's own Google Drive. No server of ours: the phone asks Google for a short
// access token with the "drive.file" permission (the app sees only the files it made itself, never
// the rest of the Drive), then writes or reads its backup files straight from the phone. Every
// backup is a new file; it is checked before an older one goes, so a good copy is never written over. In the Android app the token comes from Google Play services (AndroidDriveBridge); in a
// browser from Google's sign-in script. Both need the app's Google Cloud OAuth client, so until
// VITE_GOOGLE_CLIENT_ID is set (web) or the Android bridge is there, backup says it is not ready.

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
/** Start of every backup file's name ("DivyaJyoti backup 2026-12-23 14.05.json"). */
export const BACKUP_FILE_NAME = 'DivyaJyoti backup';
/** Marks our file, so it is found again on a new phone. */
const APP_PROP = { key: 'djBackup', value: 'v1' };
const LAST_KEY = 'divyajyoti_drive_backup_last_v1';
const PHONE_KEY = 'divyajyoti_drive_phone_v1';

export type DriveFail = 'not_ready' | 'cancelled' | 'offline' | 'denied' | 'no_backup' | 'bad_file' | 'drive_full' | 'needs_tap' | 'unreadable' | 'failed';

export class DriveError extends Error {
  constructor(public reason: DriveFail) {
    super(reason);
  }
}

interface AndroidDriveBridge {
  available?: () => boolean;
  authorize: (requestId: string) => void;
  /** Answers without ever showing a window; "needs_tap" when Google wants to ask the user. */
  authorizeQuietly?: (requestId: string) => void;
}

function androidBridge(): AndroidDriveBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { AndroidDriveBridge?: AndroidDriveBridge }).AndroidDriveBridge;
  return b && typeof b.authorize === 'function' ? b : null;
}

function webClientId(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  return (env.VITE_GOOGLE_CLIENT_ID || '').trim();
}

/** True when this build can reach Google Drive (Android bridge, or a web client id). */
export function driveBackupReady(): boolean {
  if (androidBridge()) {
    try {
      return androidBridge()!.available ? androidBridge()!.available!() !== false : true;
    } catch {
      return false;
    }
  }
  return typeof window !== 'undefined' && !!webClientId();
}

/** A backup by itself needs a token without a window: only the Android app has that. */
export function quietBackupPossible(): boolean {
  return driveBackupReady() && typeof androidBridge()?.authorizeQuietly === 'function';
}

// ------------------------------------------------------------------ access token

let cached: { token: string; until: number } | null = null;

function androidToken(quiet: boolean): Promise<string> {
  const b = androidBridge()!;
  return new Promise((resolve, reject) => {
    const id = `drv-${quiet ? 'q' : ''}${Date.now().toString(36)}`;
    const w = window as unknown as { __djOnDriveToken?: (rid: string, token: string | null, err: string | null) => void };
    const prev = w.__djOnDriveToken;
    const done = setTimeout(() => finish(null, quiet ? 'failed' : 'cancelled'), quiet ? 30000 : 180000);
    function finish(token: string | null, err: string | null) {
      clearTimeout(done);
      w.__djOnDriveToken = prev;
      if (token) resolve(token);
      else reject(new DriveError(err === 'cancelled' || err === 'needs_tap' ? err : err === 'unavailable' ? 'not_ready' : 'failed'));
    }
    w.__djOnDriveToken = (rid, token, err) => {
      if (rid === id) finish(token, err);
      else if (prev) prev(rid, token, err);
    };
    try {
      if (quiet) b.authorizeQuietly!(id);
      else b.authorize(id);
    } catch {
      finish(null, 'unavailable');
    }
  });
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}
interface GisWindow {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (cfg: {
          client_id: string;
          scope: string;
          callback: (r: GisTokenResponse) => void;
          error_callback?: (e: { type?: string }) => void;
        }) => { requestAccessToken: (o?: { prompt?: string }) => void };
      };
    };
  };
}

let gisLoading: Promise<void> | null = null;

function loadGis(): Promise<void> {
  const w = window as unknown as GisWindow;
  if (w.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisLoading) {
    gisLoading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisLoading = null;
        reject(new DriveError('offline'));
      };
      document.head.appendChild(s);
    });
  }
  return gisLoading;
}

async function webToken(): Promise<string> {
  const clientId = webClientId();
  if (!clientId) throw new DriveError('not_ready');
  await loadGis();
  const oauth2 = (window as unknown as GisWindow).google?.accounts?.oauth2;
  if (!oauth2) throw new DriveError('offline');
  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (r) => {
        if (r.access_token) {
          cached = { token: r.access_token, until: Date.now() + Math.max(60, (r.expires_in || 3600) - 120) * 1000 };
          resolve(r.access_token);
        } else reject(new DriveError(r.error === 'access_denied' ? 'denied' : 'failed'));
      },
      error_callback: (e) => reject(new DriveError(e?.type === 'popup_closed' ? 'cancelled' : 'failed')),
    });
    client.requestAccessToken();
  });
}

async function accessToken(quiet: boolean): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new DriveError('offline');
  if (quiet && !quietBackupPossible()) throw new DriveError('needs_tap');
  if (androidBridge()) {
    const t = await androidToken(quiet);
    // Play services keeps and refreshes the token itself; ours is reused for a few minutes only.
    cached = { token: t, until: Date.now() + 5 * 60 * 1000 };
    return t;
  }
  return webToken();
}

// ------------------------------------------------------------------ Drive calls

const FILES = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FIELDS = 'id,modifiedTime,size,sha256Checksum,appProperties';
/** Google asks for an upload in two steps above 5 MB. */
const SMALL = 5_000_000;

async function call(url: string, init: RequestInit = {}, quiet = false): Promise<Response> {
  const token = await accessToken(quiet);
  let r: Response;
  try {
    r = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` } });
  } catch {
    throw new DriveError('offline');
  }
  if (r.ok) return r;
  if (r.status === 401) cached = null;
  if (r.status === 403 && /storageQuotaExceeded/.test(await r.text().catch(() => ''))) throw new DriveError('drive_full');
  if (r.status === 401 || r.status === 403) throw new DriveError('denied');
  throw new DriveError('failed');
}

/** One backup file in the user's Drive. */
export interface DriveCopy {
  id: string;
  /** ISO time it was saved. */
  modifiedTime: string;
  size: number;
  /** Which phone made it (a random id, see phoneId), '' for a backup of an older version. */
  phone: string;
  /** The phone's model as it names itself, if it does. */
  phoneName: string;
  /** Kundalis, couples, palm readings, family dates, tasks: shown before anything is downloaded. */
  counts: number[] | null;
  /** Saved just before a restore put other data on this phone. */
  before: boolean;
}
interface RawFile {
  id: string;
  modifiedTime: string;
  size?: string;
  sha256Checksum?: string;
  appProperties?: Record<string, string>;
}
const toCopy = (f: RawFile): DriveCopy => {
  const p = f.appProperties || {};
  const counts = (p.djCounts || '').split(',').map(Number);
  return {
    id: f.id,
    modifiedTime: f.modifiedTime,
    size: Number(f.size) || 0,
    phone: p.djPhone || '',
    phoneName: p.djName || '',
    counts: counts.length === 5 && counts.every((n) => Number.isFinite(n) && n >= 0) ? counts : null,
    before: p.djWhy === 'before',
  };
};

/** A random name for this phone, so two phones of one Google account never delete each other's copies. */
export function phoneId(): string {
  try {
    const old = localStorage.getItem(PHONE_KEY);
    if (old) return old;
    const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PHONE_KEY, id);
    return id;
  } catch {
    return 'p-unknown';
  }
}

/** The model from the browser's own description ("RMX2001"); '' when it does not say. */
export function phoneName(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  const m = /Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/.exec(ua);
  const name = (m?.[1] || '').trim();
  return name.length > 1 ? name.slice(0, 30) : '';
}

/** Every backup of this app in the user's Drive, newest first. */
export async function listDriveBackups(quiet = false): Promise<DriveCopy[]> {
  const q = encodeURIComponent(`(appProperties has { key='${APP_PROP.key}' and value='${APP_PROP.value}' } or name contains '${BACKUP_FILE_NAME}') and trashed = false`);
  const out: DriveCopy[] = [];
  let page = '';
  do {
    const r = await call(`${FILES}?q=${q}&spaces=drive&orderBy=modifiedTime%20desc&pageSize=100&fields=nextPageToken,files(${FIELDS})${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`, {}, quiet);
    const j = (await r.json()) as { files?: RawFile[]; nextPageToken?: string };
    out.push(...(j.files || []).map(toCopy));
    page = j.nextPageToken || '';
  } while (page && out.length < 1000);
  return out.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
}

const DAY = 86_400_000;
/**
 * Which copies of one phone may go. Four stay: the newest, the oldest of the last 7 days, the oldest
 * of the last 30 days and the newest above that. So something deleted by mistake weeks ago can still
 * be brought back, though a backup is made every day. A copy made before a restore stays 30 days.
 */
export function copiesToDelete(all: readonly DriveCopy[], phone: string, now: number): DriveCopy[] {
  const mine = all.filter((c) => c.phone === phone && phone !== '').sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
  const age = (c: DriveCopy) => (now - Date.parse(c.modifiedTime)) / DAY;
  const [newest, ...rest] = mine;
  if (!newest) return [];
  const week = rest.filter((c) => age(c) < 7);
  const month = rest.filter((c) => age(c) >= 7 && age(c) < 30);
  const old = rest.filter((c) => age(c) >= 30);
  const keep = new Set([newest, week[week.length - 1], month[month.length - 1], old[0]]);
  return rest.filter((c) => !keep.has(c) && !Number.isNaN(age(c)) && !(c.before && age(c) < 30));
}

async function sha256(bytes: ArrayBuffer): Promise<string> {
  try {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}

export interface SaveNote {
  counts: readonly number[];
  /** Made just before a restore. */
  before?: boolean;
  /** Never show a window (backup by itself). */
  quiet?: boolean;
  now?: Date;
}

/** Saves a new copy, checks that Drive holds it whole, and only then lets older ones go. */
export async function saveToDrive(json: string, note: SaveNote): Promise<DriveCopy> {
  const quiet = !!note.quiet;
  const now = note.now ?? new Date();
  const bytes = await new Blob([json]).arrayBuffer();
  const two = (n: number) => String(n).padStart(2, '0');
  const meta = {
    name: `${BACKUP_FILE_NAME} ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}.json`,
    mimeType: 'application/json',
    appProperties: {
      [APP_PROP.key]: APP_PROP.value,
      djPhone: phoneId(),
      ...(phoneName() ? { djName: phoneName() } : {}),
      djCounts: note.counts.join(','),
      ...(note.before ? { djWhy: 'before' } : {}),
    },
  };
  let r: Response;
  if (bytes.byteLength < SMALL) {
    const boundary = `dj${Date.now().toString(36)}`;
    const type = 'Content-Type: application/json; charset=UTF-8\r\n\r\n';
    const body = new Blob([`--${boundary}\r\n${type}${JSON.stringify(meta)}\r\n--${boundary}\r\n${type}`, bytes, `\r\n--${boundary}--`]);
    r = await call(`${UPLOAD}?uploadType=multipart&fields=${FIELDS}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }, quiet);
  } else {
    const start = await call(`${UPLOAD}?uploadType=resumable&fields=${FIELDS}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(meta) }, quiet);
    const place = start.headers.get('Location');
    if (!place || !place.startsWith('https://www.googleapis.com/')) throw new DriveError('failed');
    r = await call(place, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: new Blob([bytes]) }, quiet);
  }
  const f = (await r.json()) as RawFile;
  const sum = f.sha256Checksum ? await sha256(bytes) : '';
  if (!f.id || (f.size && Number(f.size) !== bytes.byteLength) || (sum && sum !== f.sha256Checksum)) {
    if (f.id) await call(`${FILES}/${encodeURIComponent(f.id)}`, { method: 'DELETE' }, quiet).catch(() => undefined);
    throw new DriveError('failed');
  }
  const copy = toCopy(f);
  rememberLastBackup(copy.modifiedTime);
  try {
    const all = await listDriveBackups(quiet);
    // Only when the new copy is really in the list.
    if (all.some((c) => c.id === copy.id)) {
      for (const c of copiesToDelete(all, phoneId(), Date.parse(copy.modifiedTime))) {
        await call(`${FILES}/${encodeURIComponent(c.id)}`, { method: 'DELETE' }, quiet);
      }
    }
  } catch {
    /* the new copy is safe; an older one too many does no harm and goes next time */
  }
  return copy;
}

/** Reads one backup file. */
export async function readDriveCopy(id: string): Promise<string> {
  return (await call(`${FILES}/${encodeURIComponent(id)}?alt=media`)).text();
}

/** Tests only: forget the token. */
export function resetDriveForTests(): void {
  cached = null;
}

export function rememberLastBackup(iso: string): void {
  try {
    localStorage.setItem(LAST_KEY, iso);
  } catch {
    /* ignore */
  }
}

/** When this phone last saved a backup (ISO), if ever. */
export function lastBackupAt(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}
