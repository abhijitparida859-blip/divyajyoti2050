// Backup to the user's own Google Drive. No server of ours: the phone asks Google for a short
// access token with the "drive.file" permission (the app sees only the files it made itself, never
// the rest of the Drive), then writes or reads one file, "DivyaJyoti backup.json", straight from the
// phone. In the Android app the token comes from Google Play services (AndroidDriveBridge); in a
// browser from Google's sign-in script. Both need the app's Google Cloud OAuth client, so until
// VITE_GOOGLE_CLIENT_ID is set (web) or the Android bridge is there, backup says it is not ready.

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const BACKUP_FILE_NAME = 'DivyaJyoti backup.json';
/** Marks our file, so it is found again on a new phone. */
const APP_PROP = { key: 'djBackup', value: 'v1' };
const LAST_KEY = 'divyajyoti_drive_backup_last_v1';

export type DriveFail = 'not_ready' | 'cancelled' | 'offline' | 'denied' | 'no_backup' | 'bad_file' | 'failed';

export class DriveError extends Error {
  constructor(public reason: DriveFail) {
    super(reason);
  }
}

interface AndroidDriveBridge {
  available?: () => boolean;
  authorize: (requestId: string) => void;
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

// ------------------------------------------------------------------ access token

let cached: { token: string; until: number } | null = null;

function androidToken(): Promise<string> {
  const b = androidBridge()!;
  return new Promise((resolve, reject) => {
    const id = `drv-${Date.now().toString(36)}`;
    const w = window as unknown as { __djOnDriveToken?: (rid: string, token: string | null, err: string | null) => void };
    const prev = w.__djOnDriveToken;
    const done = setTimeout(() => finish(null, 'cancelled'), 180000);
    function finish(token: string | null, err: string | null) {
      clearTimeout(done);
      w.__djOnDriveToken = prev;
      if (token) resolve(token);
      else reject(new DriveError(err === 'cancelled' ? 'cancelled' : err === 'unavailable' ? 'not_ready' : 'failed'));
    }
    w.__djOnDriveToken = (rid, token, err) => {
      if (rid === id) finish(token, err);
      else if (prev) prev(rid, token, err);
    };
    try {
      b.authorize(id);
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

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new DriveError('offline');
  if (androidBridge()) {
    const t = await androidToken();
    // Play services keeps and refreshes the token itself; ours is reused for a few minutes only.
    cached = { token: t, until: Date.now() + 5 * 60 * 1000 };
    return t;
  }
  return webToken();
}

// ------------------------------------------------------------------ Drive calls

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await accessToken();
  let r: Response;
  try {
    r = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` } });
  } catch {
    throw new DriveError('offline');
  }
  if (r.status === 401) cached = null;
  if (r.status === 401 || r.status === 403) throw new DriveError('denied');
  if (!r.ok) throw new DriveError('failed');
  return r;
}

export interface DriveBackupInfo {
  id: string;
  /** ISO time Drive last saved the file. */
  modifiedTime: string;
  size: number;
}

/** The newest backup file this app made in the user's Drive, or null. */
export async function findDriveBackup(): Promise<DriveBackupInfo | null> {
  const q = encodeURIComponent(`appProperties has { key='${APP_PROP.key}' and value='${APP_PROP.value}' } and trashed = false`);
  const r = await call(`https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime desc&pageSize=1&fields=files(id,modifiedTime,size)`);
  const j = (await r.json()) as { files?: { id: string; modifiedTime: string; size?: string }[] };
  const f = j.files && j.files[0];
  return f ? { id: f.id, modifiedTime: f.modifiedTime, size: Number(f.size) || 0 } : null;
}

/** Writes the backup: the same file is updated each time, so the Drive keeps one copy. */
export async function saveToDrive(json: string): Promise<DriveBackupInfo> {
  const old = await findDriveBackup();
  const boundary = `dj${Date.now().toString(36)}`;
  const meta = old ? { name: BACKUP_FILE_NAME } : { name: BACKUP_FILE_NAME, mimeType: 'application/json', appProperties: { [APP_PROP.key]: APP_PROP.value } };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${json}\r\n--${boundary}--`;
  const url = old
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(old.id)}?uploadType=multipart&fields=id,modifiedTime,size`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime,size';
  const r = await call(url, { method: old ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body });
  const f = (await r.json()) as { id: string; modifiedTime: string; size?: string };
  const info = { id: f.id, modifiedTime: f.modifiedTime, size: Number(f.size) || json.length };
  rememberLastBackup(info.modifiedTime);
  return info;
}

/** Reads the backup file back. */
export async function readFromDrive(): Promise<{ info: DriveBackupInfo; text: string }> {
  const info = await findDriveBackup();
  if (!info) throw new DriveError('no_backup');
  const r = await call(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(info.id)}?alt=media`);
  return { info, text: await r.text() };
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
