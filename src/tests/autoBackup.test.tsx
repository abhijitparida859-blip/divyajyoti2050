import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDrive } from './fixtures/fakeDrive';
import { COMMERCE_KEY, applyBackup, buildBackup, countsOf, isEmptyBackup, parseBackup } from '../core/backup/backupData';
import { DriveError, copiesToDelete, lastBackupAt, listDriveBackups, phoneName, readDriveCopy, resetDriveForTests, type DriveCopy } from '../core/backup/googleDrive';
import { autoBackupTick, autoState, backupHint, backupHintSeen, backupNow, setAutoBackup } from '../core/backup/autoBackup';
import { resetBigStoreForTests } from '../core/storage/bigStore';
import { BackupHint } from '../components/settings/BackupHint';
import { I18nProvider } from '../localization/i18n';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const T0 = Date.parse('2026-12-23T06:00:00Z');
const PIC = 'data:image/jpeg;base64,AAAA';

/** One phone: its own storage; the Drive is shared. */
function phone() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}
let drive: FakeDrive;
let quiet: 'ok' | 'needs_tap';
let asked: string[];
const use = (p: ReturnType<typeof phone>) => {
  vi.stubGlobal('localStorage', p);
  resetDriveForTests();
};
const kundali = (id: string) => localStorage.setItem(COMMERCE_KEY, JSON.stringify({ tier: 'free', vault: [{ id, nativeName: id }] }));
const task = (t: string) => localStorage.setItem('divyajyoti_vedic_tasks', JSON.stringify([{ id: t, title: t }]));
const at = (ms: number) => {
  vi.setSystemTime(ms);
  resetDriveForTests();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(T0);
  drive = new FakeDrive();
  quiet = 'ok';
  asked = [];
  vi.stubGlobal('fetch', drive.fetch);
  const answer = (kind: string) => (id: string) => {
    asked.push(kind);
    const ok = kind === 'window' || quiet === 'ok';
    queueMicrotask(() => (window as unknown as { __djOnDriveToken: (...a: unknown[]) => void }).__djOnDriveToken(id, ok ? 't1' : null, ok ? null : 'needs_tap'));
  };
  vi.stubGlobal('window', { AndroidDriveBridge: { available: () => true, authorize: answer('window'), authorizeQuietly: answer('quiet') } });
  resetBigStoreForTests();
  use(phone());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('what goes along', () => {
  it('palm readings, name and photo, Acharya Studio come back; nothing bought does', () => {
    const own = {
      account: { displayName: 'Asha', photoDataUrl: PIC, uid: 'u1', referralCount: 9 },
      acharyaBranding: { enabled: true, studioName: 'Jyoti', services: ['a', 'b'], signatureDataUrl: PIC, logoDataUrl: 'javascript:x' },
      calendarBusinessProfile: { businessName: 'Shop' },
    };
    localStorage.setItem(COMMERCE_KEY, JSON.stringify({ tier: 'pro', isLifetime: true, kundaliPanditPrintsRemaining: 9, orders: [1], vault: [], ...own }));
    localStorage.setItem('divyajyoti_palm_readings_v2', JSON.stringify([{ id: 'r1', photo: PIC }]));
    const b = parseBackup(JSON.stringify(buildBackup()))!;
    expect(JSON.stringify(b)).not.toMatch(/"tier"|orders|Remaining|referral|"uid"|javascript/);

    use(phone());
    localStorage.setItem(COMMERCE_KEY, JSON.stringify({ tier: 'free', account: { uid: 'new', displayName: 'Guest' }, vault: [] }));
    localStorage.setItem('divyajyoti_palm_readings_v2', JSON.stringify([{ id: 'here' }]));
    applyBackup(b);
    const c = JSON.parse(localStorage.getItem(COMMERCE_KEY)!);
    expect(c.tier).toBe('free');
    expect(c.kundaliPanditPrintsRemaining).toBeUndefined();
    expect(c.account).toEqual({ uid: 'new', displayName: 'Asha', photoDataUrl: PIC });
    expect(c.acharyaBranding).toEqual({ enabled: true, studioName: 'Jyoti', services: ['a', 'b'], signatureDataUrl: PIC });
    expect(c.calendarBusinessProfile.businessName).toBe('Shop');
    // The reading made on the new phone stays.
    expect(JSON.parse(localStorage.getItem('divyajyoti_palm_readings_v2')!).map((r: { id: string }) => r.id)).toEqual(['r1', 'here']);
  });

  it('a file from another place cannot slip purchases in through the profile', () => {
    const b = parseBackup(JSON.stringify({ app: 'divyajyoti', format: 1, data: {}, vault: [], profile: { tier: 'pro', orders: [1], account: { uid: 'x', displayName: { a: 1 } }, statusVipPassUntil: 9 } }))!;
    expect(b.profile).toEqual({});
  });
});

describe('copies in the Drive', () => {
  it('a new backup is a new file, read back whole, with its counts on it', async () => {
    kundali('ଆଶା');
    task('t');
    await backupNow();
    const [c] = await listDriveBackups();
    expect(c.counts).toEqual([1, 0, 0, 0, 1]);
    expect(drive.files[0].name).toMatch(/^DivyaJyoti backup 2026-12-23 \d\d\.\d\d\.json$/);
    expect(parseBackup(await readDriveCopy(c.id))!.vault[0].id).toBe('ଆଶା');
    expect(lastBackupAt()).toBe(new Date(T0).toISOString());
  });

  it('a large one goes in two steps', async () => {
    localStorage.setItem('divyajyoti_palm_readings_v2', JSON.stringify([{ id: 'r', photo: PIC + 'A'.repeat(6_000_000) }]));
    await backupNow();
    expect(drive.calls).toContain('PUT /upload/drive/v3/files');
    expect(countsOf(parseBackup(drive.files[0].text)!).palm).toBe(1);
  });

  it('a file that did not arrive whole does not count, and the older ones stay', async () => {
    task('a');
    await backupNow();
    drive.mode = 'broken';
    task('b');
    await expect(backupNow()).rejects.toMatchObject({ reason: 'failed' });
    expect(drive.files).toHaveLength(1);
    expect(drive.files[0].text).toContain('"a');
  });

  it('60 days of daily backups leave four: now, about a week, up to a month, and older', async () => {
    setAutoBackup(true);
    for (let d = 0; d < 60; d++) {
      at(T0 + d * DAY);
      task(`day${d}`);
      expect(await autoBackupTick()).toBe('saved');
    }
    const ages = drive.files.map((f) => Math.round((T0 + 59 * DAY - Date.parse(f.modifiedTime)) / DAY)).sort((a, b) => a - b);
    expect(ages).toHaveLength(4);
    expect(ages[0]).toBe(0);
    expect(ages[1]).toBeGreaterThan(0);
    expect(ages[1]).toBeLessThan(7);
    expect(ages[2]).toBeGreaterThanOrEqual(7);
    expect(ages[2]).toBeLessThan(30);
    expect(ages[3]).toBeGreaterThanOrEqual(30);
  });

  it('at every moment there is a copy older than 7 days once the first month is over', () => {
    let all: DriveCopy[] = [];
    for (let d = 0; d < 400; d++) {
      const now = T0 + d * DAY + (d % 5) * HOUR;
      all.push({ id: `${d}`, modifiedTime: new Date(now).toISOString(), size: 1, phone: 'a', phoneName: '', counts: null, before: false });
      const gone = new Set(copiesToDelete(all, 'a', now));
      all = all.filter((c) => !gone.has(c));
      expect(all.length).toBeLessThanOrEqual(4);
      if (d > 30) expect(all.some((c) => now - Date.parse(c.modifiedTime) >= 7 * DAY)).toBe(true);
    }
  });

  it('two phones of one account never delete each other, nor a file of the older version', async () => {
    drive.files.push({ id: 'old', name: 'DivyaJyoti backup.json', modifiedTime: '2026-01-01T00:00:00Z', text: '{}', appProperties: { djBackup: 'v1' } });
    const a = phone();
    const b = phone();
    use(a);
    kundali('A');
    await backupNow();
    use(b);
    for (let i = 0; i < 12; i++) {
      at(T0 + i * HOUR);
      task(`b${i}`);
      await backupNow();
    }
    expect(drive.files.some((f) => f.id === 'old')).toBe(true);
    expect(drive.files.some((f) => f.text.includes('"A"'))).toBe(true);
    expect(drive.files.length).toBeLessThanOrEqual(6);
  });

  it('says why it failed', async () => {
    task('x');
    for (const [mode, reason] of [['offline', 'offline'], ['full', 'drive_full'], ['denied', 'denied']] as const) {
      drive.mode = mode;
      await expect(backupNow()).rejects.toMatchObject({ reason });
    }
    expect(lastBackupAt()).toBeNull();
  });
});

describe('by itself', () => {
  it('only when switched on, once a day, and only when something changed', async () => {
    task('a');
    expect(await autoBackupTick()).toBe('off');
    setAutoBackup(true);
    expect(await autoBackupTick()).toBe('saved');
    expect(asked).toEqual(['quiet']);
    task('b');
    at(T0 + 5 * HOUR);
    expect(await autoBackupTick()).toBe('later');
    at(T0 + 21 * HOUR);
    expect(await autoBackupTick()).toBe('saved');
    at(T0 + 50 * HOUR);
    expect(await autoBackupTick()).toBe('same');
    expect(drive.files).toHaveLength(2);
  });

  it('an empty phone, or one whose saved things did not open, sends nothing', async () => {
    setAutoBackup(true);
    expect(isEmptyBackup(buildBackup())).toBe(true);
    expect(await autoBackupTick()).toBe('later');
    task('a');
    localStorage.setItem('divyajyoti_big_store_v1', '1');
    expect(await autoBackupTick()).toBe('later');
    await expect(backupNow()).rejects.toBeInstanceOf(DriveError);
    expect(drive.files).toHaveLength(0);
  });

  it('never opens a Google window by itself; remembers that a tap is needed', async () => {
    task('a');
    setAutoBackup(true);
    quiet = 'needs_tap';
    expect(await autoBackupTick()).toBe('failed');
    expect(asked).toEqual(['quiet']);
    expect(autoState().problem).toBe('needs_tap');
    expect(backupHint(T0 + 6 * DAY)).toBeNull();
    expect(backupHint(T0 + 8 * DAY)).toBe('stopped');
    await backupNow();
    expect(autoState().problem).toBeUndefined();
    expect(backupHint(T0 + 8 * DAY)).toBeNull();
  });

  it('large photos wait for Wi-Fi up to a week', async () => {
    vi.stubGlobal('navigator', { onLine: true, userAgent: 'x', connection: { type: 'cellular' } });
    setAutoBackup(true);
    task('a');
    await autoBackupTick();
    localStorage.setItem('divyajyoti_palm_readings_v2', JSON.stringify([{ id: 'r', photo: PIC + 'A'.repeat(2_500_000) }]));
    at(T0 + 2 * DAY);
    expect(await autoBackupTick()).toBe('later');
    at(T0 + 8 * DAY);
    expect(await autoBackupTick()).toBe('saved');
  });
});

describe('telling the user', () => {
  it('not on a new phone; once after the first saved Kundali; then not for a month', () => {
    expect(backupHint()).toBeNull();
    task('one to-do');
    expect(backupHint()).toBeNull();
    kundali('A');
    expect(backupHint()).toBe('first');
    backupHintSeen();
    expect(backupHint()).toBeNull();
    localStorage.setItem('divyajyoti_tithi_yaad_v1', JSON.stringify([1, 2, 3, 4, 5].map((id) => ({ id }))));
    expect(backupHint(T0 + 20 * DAY)).toBeNull();
    expect(backupHint(T0 + 31 * DAY)).toBe('grown');
  });

  it('says nothing where no backup can be made, and nothing right after one', async () => {
    kundali('A');
    await backupNow();
    expect(backupHint(T0 + 2 * DAY)).toBeNull();
    vi.stubGlobal('window', {});
    expect(backupHint(T0 + 90 * DAY)).toBeNull();
  });

  it('speaks three languages', () => {
    for (const [lang, word] of [['en', 'only on this phone'], ['hi', 'सिर्फ़ इसी फ़ोन में'], ['or', 'କେବଳ ଏହି ଫୋନରେ']] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      vi.stubGlobal('window', { localStorage });
      expect(renderToStaticMarkup(<I18nProvider><BackupHint enabled page="panjika" show="first" onOpen={() => {}} /></I18nProvider>)).toContain(word);
    }
  });

  it('names the phone only when it names itself', () => {
    expect(phoneName('Mozilla/5.0 (Linux; Android 11; RMX2001 Build/RP1A.200720.011; wv) AppleWebKit')).toBe('RMX2001');
    expect(phoneName('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit')).toBe('');
    expect(phoneName('Mozilla/5.0 (Windows NT 10.0)')).toBe('');
  });

  it('the Android app has the quiet way, and it never starts a window', () => {
    const java = readFileSync('setup_android.cjs', 'utf8');
    const quietPart = java.slice(java.indexOf('public void authorizeQuietly'), java.indexOf('private void startDriveAuthorization'));
    expect(quietPart).toContain('"needs_tap"');
    expect(quietPart).not.toContain('startIntentSender');
  });
});
