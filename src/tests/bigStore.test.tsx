import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BIG_KEYS,
  COMMERCE_PICTURES_KEY,
  VAULT_KEY,
  bigStore,
  bigStoreReady,
  bigStoreSize,
  loadBigList,
  openBigStore,
  resetBigStoreForTests,
  saveAll,
  saveBigList,
  type BigBackend,
} from '../core/storage/bigStore';
import { onStorageProblem, resetStorageWatchForTests, saveUnsaved, watchLocalStorage, type StorageProblem } from '../core/storage/storageProblem';
import { COMMERCE_KEY, commerceMover, splitCommerce, withPictures } from '../core/commerce/commerceParts';
import { entitlementService, reloadCommerceState } from '../core/commerce/entitlementService';
import { applyBackup, buildBackup, parseBackup } from '../core/backup/backupData';
import { loadReadings, PALM_READINGS_KEY, saveReading } from '../components/palm/palmStore';
import { blankReading } from '../components/palm/palmReading';
import { emptyShop, loadPrintShops, savePrintShops } from '../core/print/printShops';
import { StorageNotice } from '../components/common/StorageNotice';
import { I18nProvider } from '../localization/i18n';

const PIC = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
const quota = () => Object.assign(new Error('full'), { name: 'QuotaExceededError' });

/** localStorage with a size limit, methods on a prototype as in a browser. */
class FakeStorage {
  m = new Map<string, string>();
  limit = Infinity;
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    let size = k.length + String(v).length;
    this.m.forEach((x, key) => key !== k && (size += key.length + x.length));
    if (size > this.limit) throw quota();
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}

/** The phone's disk: what is here is still there after the app was closed. */
class Disk implements BigBackend {
  rows = new Map<string, string>();
  fail: null | (() => Error) = null;
  lose = false;
  written: string[] = [];
  async all() {
    return [...this.rows];
  }
  async write(batch: [string, string | null][]) {
    if (this.fail) throw this.fail();
    if (this.lose) return;
    for (const [k, v] of batch) {
      this.written.push(k);
      if (v === null) this.rows.delete(k);
      else this.rows.set(k, v);
    }
  }
  async clear() {
    this.rows.clear();
  }
}

let ls: FakeStorage;
let disk: Disk;
let problems: StorageProblem[];
/** Closes the app and opens it again. */
const open = async (b: BigBackend | null = disk, wait = 200) => {
  resetBigStoreForTests();
  const ok = await openBigStore(b, [commerceMover], wait);
  reloadCommerceState();
  return ok;
};
const person = (nativeName: string, photoDataUrl?: string) => ({
  nativeName, dob: '1990-01-01', tob: '06:00', gender: 'male' as const, locId: 'x', locName: 'Puri', lat: 19.8, lon: 85.8, tz: 5.5, photoDataUrl,
});

beforeEach(() => {
  ls = new FakeStorage();
  disk = new Disk();
  problems = [];
  vi.stubGlobal('localStorage', ls);
  vi.stubGlobal('window', { localStorage: ls, dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} });
  resetStorageWatchForTests();
  resetBigStoreForTests();
  reloadCommerceState();
  onStorageProblem((p) => problems.push(p));
});
afterEach(() => {
  resetBigStoreForTests();
  resetStorageWatchForTests();
  vi.unstubAllGlobals();
  reloadCommerceState();
});

describe('moving the data of the older version', () => {
  const old = () => {
    ls.setItem(
      COMMERCE_KEY,
      JSON.stringify({
        tier: 'pro',
        orders: [{ orderId: 'o1' }],
        account: { displayName: 'Asha', photoDataUrl: PIC + '1' },
        acharyaBranding: { studioName: 'S', logoDataUrl: PIC + '2', signatureDataUrl: PIC + '3' },
        vault: [{ id: 'v1', nativeName: 'A', photoDataUrl: PIC + '4' }, { id: 'v2', nativeName: 'B' }],
      })
    );
    ls.setItem(PALM_READINGS_KEY, JSON.stringify([{ ...blankReading('left'), id: 'p1', photo: PIC + '5' }]));
    ls.setItem('divyajyoti_print_shops_v1', JSON.stringify([{ ...emptyShop('s1'), name: 'Shop', logo: PIC + '6', photo: PIC + '7' }]));
    ls.setItem('divyajyoti_milan_saved_v1', JSON.stringify([{ id: 'm1', score: 20 }]));
    ls.setItem('divyajyoti_vivah_photo_v1', PIC + '8');
  };
  const check = () => {
    const s = entitlementService.getState();
    expect(s.orders).toHaveLength(1);
    expect(s.account.photoDataUrl).toBe(PIC + '1');
    expect(s.acharyaBranding.logoDataUrl).toBe(PIC + '2');
    expect(s.acharyaBranding.signatureDataUrl).toBe(PIC + '3');
    expect(s.vault.map((v) => [v.id, v.photoDataUrl])).toEqual([['v1', PIC + '4'], ['v2', undefined]]);
    expect(loadReadings()[0].photo).toBe(PIC + '5');
    expect(loadPrintShops()[0]).toMatchObject({ name: 'Shop', logo: PIC + '6', photo: PIC + '7' });
    expect(loadBigList('divyajyoti_milan_saved_v1')).toEqual([{ id: 'm1', score: 20 }]);
    expect(bigStore.getItem('divyajyoti_vivah_photo_v1')).toBe(PIC + '8');
  };

  it('everything arrives, and only then localStorage lets go of it', async () => {
    old();
    expect(await open()).toBe(true);
    check();
    for (const k of BIG_KEYS) expect(ls.getItem(k)).toBeNull();
    expect(ls.getItem(COMMERCE_KEY)).not.toContain('data:image');
    expect(JSON.parse(ls.getItem(COMMERCE_KEY)!)).toMatchObject({ tier: 'pro', orders: [{ orderId: 'o1' }] });
    // Closed and opened again: still all there.
    await open();
    check();
    expect(bigStoreSize().photos).toBe(8);
  });

  it('no room or a write that did not arrive: the old copy stays, nothing is lost, the next change tries again', async () => {
    for (const how of ['fail', 'lose'] as const) {
      ls.clear();
      disk = new Disk();
      if (how === 'fail') disk.fail = quota;
      else disk.lose = true;
      old();
      expect(await open()).toBe(true);
      check();
      expect(ls.getItem('divyajyoti_vivah_photo_v1')).toBe(PIC + '8');
      expect(ls.getItem(COMMERCE_KEY)).toContain(PIC + '4');
      // A purchase now must not strip the only copy.
      entitlementService.updateUserProfile({ displayName: 'Asha B' });
      await saveAll();
      expect(ls.getItem(COMMERCE_KEY)).toContain(PIC + '4');
      await open();
      check();
      disk.fail = null;
      disk.lose = false;
      entitlementService.updateUserProfile({ displayName: 'Asha C' });
      expect(await saveAll()).toBe(true);
      expect(ls.getItem('divyajyoti_vivah_photo_v1')).toBeNull();
      expect(ls.getItem(COMMERCE_KEY)).not.toContain('data:image');
      await open();
      check();
      expect(entitlementService.getState().account.displayName).toBe('Asha C');
    }
  });

  it('a session in which the store did not open: said, and what was saved meanwhile is joined later', async () => {
    old();
    await open();
    problems.length = 0;
    const dead: BigBackend = { all: () => new Promise(() => {}), write: async () => {}, clear: async () => {} };
    expect(await open(dead, 20)).toBe(false);
    expect(bigStoreReady()).toBe(false);
    expect(problems).toContain('unreadable');
    entitlementService.saveVaultProfile(person('New'));
    savePrintShops([{ ...emptyShop('s2'), name: 'Second' }]);
    await open();
    expect(entitlementService.getState().vault.map((v) => v.nativeName)).toEqual(['New', 'A', 'B']);
    expect(entitlementService.getState().vault[1].photoDataUrl).toBe(PIC + '4');
    expect(loadPrintShops().map((s) => s.name)).toEqual(['Second', 'Shop']);
  });

  it('a damaged purchase record does not take the Kundalis with it', async () => {
    old();
    await open();
    ls.setItem(COMMERCE_KEY, '{broken');
    await open();
    expect(entitlementService.getState().vault).toHaveLength(2);
  });

  it('a slow phone that is busy while the app starts is waited for', async () => {
    old();
    const slow = new Disk();
    const all = slow.all.bind(slow);
    slow.all = async () => {
      for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 5));
      return all();
    };
    disk = slow;
    const opening = open(slow, 300);
    const t = Date.now();
    while (Date.now() - t < 500);
    expect(await opening).toBe(true);
    expect(problems).toEqual([]);
    check();
  });

  it('a phone without IndexedDB works as before, with nothing to fear', async () => {
    old();
    expect(await open(null)).toBe(false);
    check();
    expect(problems).toEqual([]);
  });
});

describe('keeping new things', () => {
  it('more than 12 readings, 40 couples and 200 Kundalis are all kept, also through a backup', async () => {
    await open();
    for (let i = 0; i < 30; i++) saveReading({ ...blankReading('right'), id: `r${i}`, photo: PIC + i });
    saveBigList('divyajyoti_milan_saved_v1', Array.from({ length: 120 }, (_, i) => ({ id: `m${i}` })));
    for (let i = 0; i < 300; i++) entitlementService.saveVaultProfile(person(`N${i}`));
    // Free plan keeps one; the rest is what a full plan or an old phone holds.
    saveBigList(VAULT_KEY, Array.from({ length: 500 }, (_, i) => ({ id: `v${i}`, nativeName: `N${i}`, photoDataUrl: i < 3 ? PIC : undefined })));
    expect(await saveAll()).toBe(true);
    await open();
    expect(loadReadings()).toHaveLength(30);
    expect(loadReadings()[0]).toMatchObject({ id: 'r29', photo: PIC + 29 });
    expect(loadBigList('divyajyoti_milan_saved_v1')).toHaveLength(120);
    const file = parseBackup(JSON.stringify(buildBackup()))!;
    expect(file.vault).toHaveLength(500);

    ls.clear();
    disk = new Disk();
    await open();
    expect(applyBackup(file).vault).toBe(500);
    await saveAll();
    await open();
    expect(entitlementService.getState().vault).toHaveLength(500);
    expect(entitlementService.getState().vault[0].photoDataUrl).toBe(PIC);
    expect(loadBigList('divyajyoti_milan_saved_v1')).toHaveLength(120);
  });

  it('an edit writes only what changed, and a removed entry takes its photo along', async () => {
    await open();
    saveReading({ ...blankReading('left'), id: 'a', photo: PIC + 'a' });
    saveReading({ ...blankReading('left'), id: 'b', photo: PIC + 'b' });
    await saveAll();
    disk.written.length = 0;
    saveReading({ ...loadReadings()[0], hand: 'right' });
    await saveAll();
    expect(disk.written).toEqual([PALM_READINGS_KEY]);
    saveBigList(PALM_READINGS_KEY, loadReadings().filter((r) => r.id !== 'a'));
    await saveAll();
    expect([...disk.rows.values()].filter((v) => v.startsWith(PIC))).toEqual([PIC + 'b']);
  });

  it('a picture that was taken away stays away', async () => {
    await open();
    entitlementService.updateUserProfile({ photoDataUrl: PIC });
    await saveAll();
    await open();
    expect(entitlementService.getState().account.photoDataUrl).toBe(PIC);
    entitlementService.updateUserProfile({ photoDataUrl: '' });
    await saveAll();
    await open();
    expect(entitlementService.getState().account.photoDataUrl).toBeUndefined();
    expect(disk.rows.get(COMMERCE_PICTURES_KEY)).toBe('{}');
  });

  it('delete all data empties the big store too', async () => {
    await open();
    saveReading({ ...blankReading('left'), id: 'a', photo: PIC });
    entitlementService.saveVaultProfile(person('A', PIC));
    entitlementService.deleteAllLocalUserData();
    expect(await saveAll()).toBe(true);
    expect([...disk.rows.values()].join('')).not.toContain('data:image');
    await open();
    expect(loadReadings()).toEqual([]);
    expect(entitlementService.getState().vault).toEqual([]);
  });

  it('split and join of the purchase record are exact', () => {
    const s = { tier: 'pro', account: { displayName: 'A', photoDataUrl: PIC }, vault: [{ id: '1' }] };
    const { slim, vault, pictures } = splitCommerce(s);
    expect(JSON.stringify(slim)).not.toContain('data:');
    expect({ ...withPictures(slim, pictures), vault }).toEqual(s);
    expect(s.account.photoDataUrl).toBe(PIC);
  });
});

describe('a full phone is told', () => {
  it('big store: the change stays in memory, the user hears of it, "Save again" saves it', async () => {
    await open();
    disk.fail = quota;
    saveReading({ ...blankReading('left'), id: 'a', photo: PIC });
    expect(await saveAll()).toBe(false);
    expect(problems).toEqual(['full', 'full'].slice(0, problems.length));
    expect(problems.length).toBeGreaterThan(0);
    expect(loadReadings()).toHaveLength(1);
    disk.fail = null;
    expect(await saveAll()).toBe(true);
    await open();
    expect(loadReadings()[0].photo).toBe(PIC);
  });

  it('localStorage: caches make room first; then it is told and can be saved again', () => {
    const watched = class extends FakeStorage {};
    const s = new watched() as unknown as Storage & FakeStorage;
    watchLocalStorage(s, watched.prototype as unknown as Storage);
    s.limit = 1000;
    s.setItem('divyajyoti_tithi_yaad_dates_v1', 'c'.repeat(700));
    s.setItem('divyajyoti_vedic_tasks', 't'.repeat(600));
    expect(problems).toEqual([]);
    expect(s.getItem('divyajyoti_tithi_yaad_dates_v1')).toBeNull();
    expect(() => s.setItem('divyajyoti_malas', '9'.repeat(900))).toThrow();
    expect(problems).toEqual(['full']);
    expect(saveUnsaved(s)).toBe(false);
    s.limit = 5000;
    expect(saveUnsaved(s)).toBe(true);
    expect(s.getItem('divyajyoti_malas')).toHaveLength(900);
  });

  it('the notice speaks three languages and offers to save again', () => {
    for (const [lang, word] of [['en', 'no room left'], ['hi', 'जगह भर गई'], ['or', 'ଜାଗା ଭରିଯାଇଛି']] as const) {
      ls.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <StorageNotice show="full" />
        </I18nProvider>
      );
      expect(html).toContain(word);
      expect(html).toContain('storage-notice-again');
    }
  });

  it('the store is opened before the app is drawn', () => {
    const main = readFileSync('src/main.tsx', 'utf8');
    expect(main.indexOf('openBigStore(undefined')).toBeGreaterThan(main.indexOf('watchLocalStorage(window'));
    expect(main).toContain('.then(start)');
  });
});
