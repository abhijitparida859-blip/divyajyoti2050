/**
 * ============================================================================
 *  INDEXEDDB CUSTOM RINGTONE & SONG LIBRARY STORAGE
 * ============================================================================
 *  Stores user-uploaded MP3 / WAV / M4A / OGG / AAC / FLAC songs directly as
 *  binary Blobs inside IndexedDB (no 5 MB localStorage QuotaExceededError!).
 *  Supports:
 *   - Multiple saved songs in the user's personal Ringtone Library
 *   - Precise clipStartSec -> clipEndSec trimming so users pick their exact
 *     favorite chorus from any full song
 *   - Instant zero-freeze URL.createObjectURL(blob) playback
 *   - Graceful in-memory fallback for SSR / headless test environments
 * ============================================================================
 */

export interface StoredCustomRingtone {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  clipStartSec: number;
  clipEndSec: number;
  blob: Blob;
  uploadedAt: number;
}

export interface CustomRingtoneMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  clipStartSec: number;
  clipEndSec: number;
  uploadedAt: number;
}

export interface CustomRingtonePlayable extends CustomRingtoneMeta {
  url: string;
}

const DB_NAME = 'divyajyoti_ringtone_vault_db';
const DB_VERSION = 1;
const STORE_NAME = 'custom_ringtones';

// Cached object URLs to prevent memory leaks & enable instant replay
const urlCache = new Map<string, string>();
// In-memory fallback when IndexedDB is unavailable (SSR / private sandbox)
const memoryVault = new Map<string, StoredCustomRingtone>();

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open ringtone IndexedDB'));
  });
}

function toMeta(rec: StoredCustomRingtone): CustomRingtoneMeta {
  return {
    id: rec.id,
    name: rec.name,
    mimeType: rec.mimeType,
    sizeBytes: rec.sizeBytes,
    durationSec: rec.durationSec,
    clipStartSec: rec.clipStartSec,
    clipEndSec: rec.clipEndSec,
    uploadedAt: rec.uploadedAt,
  };
}

function ensureObjectUrl(rec: StoredCustomRingtone): string {
  const existing = urlCache.get(rec.id);
  if (existing) return existing;
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(rec.blob);
    urlCache.set(rec.id, url);
    return url;
  }
  return '';
}

/**
 * Decode an audio file's real duration cleanly via an offscreen HTMLAudioElement.
 */
export function probeAudioDuration(fileOrBlob: Blob): Promise<number> {
  return new Promise(resolve => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || typeof URL === 'undefined') {
      resolve(30);
      return;
    }
    const url = URL.createObjectURL(fileOrBlob);
    const el = new Audio();
    el.preload = 'metadata';
    const done = (dur: number) => {
      try {
        el.src = '';
        URL.revokeObjectURL(url);
      } catch {
        /* ignore */
      }
      resolve(Number.isFinite(dur) && dur > 0 ? dur : 30);
    };
    const timer = window.setTimeout(() => done(30), 4000);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(el.duration);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      done(30);
    };
    el.src = url;
  });
}

/**
 * Save a user-uploaded song Blob into IndexedDB with optional start/end trim points.
 */
export async function saveCustomRingtone(
  file: Blob,
  name: string,
  options?: {
    id?: string;
    durationSec?: number;
    clipStartSec?: number;
    clipEndSec?: number;
  }
): Promise<CustomRingtonePlayable> {
  const id = options?.id || `song_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const durationSec =
    options?.durationSec && options.durationSec > 0
      ? options.durationSec
      : await probeAudioDuration(file);
  const clipStartSec = Math.max(0, Math.min(options?.clipStartSec ?? 0, Math.max(0, durationSec - 1)));
  const defaultEnd = Math.min(durationSec, Math.max(clipStartSec + 30, 15));
  const clipEndSec = Math.max(
    clipStartSec + 1,
    Math.min(options?.clipEndSec ?? defaultEnd, durationSec)
  );

  const record: StoredCustomRingtone = {
    id,
    name: name.replace(/\.[^.]+$/, '') || name || 'My Song',
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size || 0,
    durationSec,
    clipStartSec,
    clipEndSec,
    blob: file,
    uploadedAt: Date.now(),
  };

  memoryVault.set(id, record);

  if (hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('IndexedDB save fallback to memory vault:', err);
    }
  }

  // Refresh object URL if overwriting existing ID
  const prevUrl = urlCache.get(id);
  if (prevUrl && typeof URL !== 'undefined') {
    try {
      URL.revokeObjectURL(prevUrl);
    } catch {
      /* ignore */
    }
    urlCache.delete(id);
  }
  const url = ensureObjectUrl(record);
  return { ...toMeta(record), url };
}

/**
 * List all saved custom ringtones (newest first).
 */
export async function listCustomRingtones(): Promise<CustomRingtoneMeta[]> {
  if (hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      const rows = await new Promise<StoredCustomRingtone[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as StoredCustomRingtone[]) || []);
        req.onerror = () => reject(req.error);
      });
      for (const r of rows) {
        memoryVault.set(r.id, r);
      }
      return rows.map(toMeta).sort((a, b) => b.uploadedAt - a.uploadedAt);
    } catch (err) {
      console.warn('IndexedDB list fallback:', err);
    }
  }
  return Array.from(memoryVault.values())
    .map(toMeta)
    .sort((a, b) => b.uploadedAt - a.uploadedAt);
}

/**
 * Retrieve a playable object URL + trim metadata for a saved custom song.
 */
export async function getPlayableCustomRingtone(
  id: string
): Promise<CustomRingtonePlayable | null> {
  const cached = memoryVault.get(id);
  if (cached && cached.blob) {
    return { ...toMeta(cached), url: ensureObjectUrl(cached) };
  }

  if (hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      const rec = await new Promise<StoredCustomRingtone | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result as StoredCustomRingtone | undefined);
        req.onerror = () => reject(req.error);
      });
      if (rec && rec.blob) {
        memoryVault.set(rec.id, rec);
        return { ...toMeta(rec), url: ensureObjectUrl(rec) };
      }
    } catch (err) {
      console.warn('IndexedDB get fallback:', err);
    }
  }
  return null;
}

/**
 * Update the trim range (clipStartSec / clipEndSec) of an already-saved song.
 */
export async function updateCustomRingtoneClip(
  id: string,
  clipStartSec: number,
  clipEndSec: number
): Promise<CustomRingtoneMeta | null> {
  let rec = memoryVault.get(id);
  if (!rec && hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      rec = await new Promise<StoredCustomRingtone | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result as StoredCustomRingtone | undefined);
        req.onerror = () => reject(req.error);
      });
    } catch {
      /* ignore */
    }
  }
  if (!rec) return null;

  const start = Math.max(0, Math.min(clipStartSec, Math.max(0, rec.durationSec - 1)));
  const end = Math.max(start + 1, Math.min(clipEndSec, rec.durationSec));
  const updated: StoredCustomRingtone = { ...rec, clipStartSec: start, clipEndSec: end };
  memoryVault.set(id, updated);

  if (hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(updated);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      /* ignore */
    }
  }
  return toMeta(updated);
}

/**
 * Delete a custom ringtone from IndexedDB and revoke its ObjectURL.
 */
export async function deleteCustomRingtone(id: string): Promise<void> {
  memoryVault.delete(id);
  const url = urlCache.get(id);
  if (url && typeof URL !== 'undefined') {
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
    urlCache.delete(id);
  }
  if (hasIndexedDb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      /* ignore */
    }
  }
}

export function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
