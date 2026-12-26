import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BACKUP_KEYS,
  COMMERCE_KEY,
  applyBackup,
  backupSummary,
  buildBackup,
  parseBackup,
} from '../core/backup/backupData';
import { driveBackupReady } from '../core/backup/googleDrive';

const root = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    get length() {
      return m.size;
    },
  };
}

function allSources(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (f !== 'tests' && f !== 'backup') allSources(p, out);
    } else if (/\.(ts|tsx)$/.test(f)) out.push(readFileSync(p, 'utf8'));
  }
  return out;
}

describe('What a backup holds', () => {
  it('every key in the backup is one the app really saves', () => {
    const src = allSources(join(root, 'src')).join('\n');
    for (const k of BACKUP_KEYS) expect(src.includes(`'${k}'`), k).toBe(true);
  });
  it('never holds purchases, ad counters or caches, so a restore can unlock nothing', () => {
    for (const k of BACKUP_KEYS) expect(k).not.toMatch(/commerce|paid|_ad_|tithi_yaad_dates|travel_check|splash/);
  });
});

describe('Backup and restore on the phone', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('copies the saved values and the saved Kundalis, and nothing else', () => {
    localStorage.setItem('divyajyoti_vedic_tasks', '[{"id":"a"}]');
    localStorage.setItem('divyajyoti_tithi_yaad_v1', '[]');
    localStorage.setItem('divyajyoti_launch_ad_shown_v1', '1');
    localStorage.setItem(COMMERCE_KEY, JSON.stringify({ tier: 'pro', vault: [{ id: 'vp1', nativeName: 'A' }] }));
    const b = buildBackup(new Date('2026-12-17T10:00:00Z'));
    expect(b.data).toEqual({ divyajyoti_vedic_tasks: '[{"id":"a"}]', divyajyoti_tithi_yaad_v1: '[]' });
    expect(b.vault).toEqual([{ id: 'vp1', nativeName: 'A' }]);
    expect(JSON.stringify(b)).not.toContain('"tier"');
    // An empty list of family dates is copied, but not named as something of the user's
    expect(backupSummary(b)).toEqual({ groups: ['planner', 'kundali'], vault: 1 });
  });

  it('reads back only a DivyaJyoti backup and only the keys it knows', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'other', format: 1, data: {} }))).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'divyajyoti', format: 99, data: {} }))).toBeNull();
    const b = parseBackup(
      JSON.stringify({
        app: 'divyajyoti',
        format: 1,
        createdAt: '2026-12-17T10:00:00Z',
        data: { divyajyoti_malas: '5', [COMMERCE_KEY]: '{"tier":"acharya"}', evil_key: 'x' },
        vault: [{ id: 'v1' }, { noid: true }],
      })
    )!;
    expect(b.data).toEqual({ divyajyoti_malas: '5' });
    expect(b.vault).toEqual([{ id: 'v1' }]);
  });

  it('restore puts the values back, adds the Kundalis and keeps purchases as they are', () => {
    localStorage.setItem('divyajyoti_malas', '1');
    localStorage.setItem(COMMERCE_KEY, JSON.stringify({ tier: 'free', orders: [1], vault: [{ id: 'here' }, { id: 'same', v: 0 }] }));
    const r = applyBackup({
      app: 'divyajyoti',
      format: 1,
      createdAt: '',
      data: { divyajyoti_malas: '9' },
      vault: [{ id: 'same', v: 1 }, { id: 'new' }],
    });
    expect(r).toEqual({ keys: 1, vault: 2 });
    expect(localStorage.getItem('divyajyoti_malas')).toBe('9');
    const c = JSON.parse(localStorage.getItem(COMMERCE_KEY)!);
    expect(c.tier).toBe('free');
    expect(c.orders).toEqual([1]);
    expect(c.vault.map((v: { id: string }) => v.id).sort()).toEqual(['here', 'new', 'same']);
    expect(c.vault.find((v: { id: string }) => v.id === 'same').v).toBe(1);
  });
});

describe('Google Drive', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is not ready until the app has a Google client (web) or the Android bridge', () => {
    vi.stubGlobal('window', {});
    expect(driveBackupReady()).toBe(false);
    vi.stubGlobal('window', { AndroidDriveBridge: { available: () => true, authorize: () => undefined } });
    expect(driveBackupReady()).toBe(true);
  });

  it('asks only for drive.file: the app sees its own backup file, never the rest of the Drive', () => {
    const src = read('src/core/backup/googleDrive.ts');
    expect(src).toContain("'https://www.googleapis.com/auth/drive.file'");
    expect(src).not.toMatch(/auth\/drive['"]/);
    expect(src).not.toContain('drive.readonly');
    const java = read('setup_android.cjs');
    expect(java).toContain('"https://www.googleapis.com/auth/drive.file"');
    expect(java).toContain('new AndroidDriveBridge(), "AndroidDriveBridge"');
    expect(java).toContain("implementation 'com.google.android.gms:play-services-auth:");
  });

  it("the page may load Google's sign-in script", () => {
    expect(read('index.html')).toContain('https://accounts.google.com/gsi/client');
  });
});

describe('Settings → Backup', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('has a Backup row and a sheet with both buttons, off while Drive is not ready', async () => {
    expect(read('src/components/settings/SettingsSheet.tsx')).toContain('testId="settings-backup-btn"');
    vi.doMock('../components/ui/BottomSheet', () => ({
      BottomSheet: (p: { testId: string; children: React.ReactNode }) => <div data-testid={p.testId}>{p.children}</div>,
    }));
    const { BackupSheet } = await import('../components/settings/BackupSheet');
    const { I18nProvider } = await import('../localization/i18n');
    for (const lang of ['or', 'hi', 'en']) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <BackupSheet open onClose={() => undefined} />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="backup-save"');
      expect(html).toContain('data-testid="backup-restore"');
      expect(html).toContain('data-testid="backup-not-ready"');
      expect(html).toContain('data-testid="backup-group-family"');
    }
    vi.doUnmock('../components/ui/BottomSheet');
  });
});
