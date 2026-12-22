import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { entitlementService, LOCAL_AUDIO_DATABASES } from '../core/commerce/entitlementService';

const ROOT = resolve(__dirname, '..', '..');
const policy = readFileSync(resolve(ROOT, 'public/privacy-policy.html'), 'utf8');
const manifestJs = readFileSync(resolve(ROOT, 'setup_android.cjs'), 'utf8');

describe('Privacy policy matches the app (audit point 5)', () => {
  it('makes no "100%" claim', () => {
    expect(policy).not.toContain('100%');
  });
  it('explains every permission the Android app asks for', () => {
    const asks: Record<string, string> = {
      ACCESS_FINE_LOCATION: 'Location',
      CAMERA: 'Camera',
      RECORD_AUDIO: 'Microphone',
      POST_NOTIFICATIONS: 'Notifications',
      SCHEDULE_EXACT_ALARM: 'alarms',
      RECEIVE_BOOT_COMPLETED: 'restart',
      INTERNET: 'Internet',
    };
    for (const [perm, word] of Object.entries(asks)) {
      expect(manifestJs).toContain(`android.permission.${perm}`);
      expect(policy).toContain(word);
    }
  });
  it('describes the Drive backup with its narrow permission and the real delete path', () => {
    expect(policy).toContain('drive.file');
    expect(policy).toContain('begin with <em>DivyaJyoti backup</em>');
    expect(policy).toContain('<strong>Account and backup</strong>');
    expect(policy).toContain('Delete all data from this phone');
  });
});

describe('Delete all local data', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('also removes own audio (IndexedDB) and the watch / bell keys', () => {
    const m = new Map<string, string>([
      ['divyajyoti_x', '1'],
      ['vedic_watch_sweep_mode', 'sweep'],
      ['settings_bell_custom_audio', 'a'],
      ['other_app_key', 'keep'],
    ]);
    const store = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      key: (i: number) => Array.from(m.keys())[i] ?? null,
      get length() {
        return m.size;
      },
    };
    const deleted: string[] = [];
    vi.stubGlobal('localStorage', store);
    vi.stubGlobal('indexedDB', { deleteDatabase: (n: string) => void deleted.push(n) });
    entitlementService.deleteAllLocalUserData();
    expect(m.has('vedic_watch_sweep_mode')).toBe(false);
    expect(m.has('settings_bell_custom_audio')).toBe(false);
    expect(m.get('other_app_key')).toBe('keep');
    expect(deleted.sort()).toEqual([...LOCAL_AUDIO_DATABASES].sort());
  });
});
