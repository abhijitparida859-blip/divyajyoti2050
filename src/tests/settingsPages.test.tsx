import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS_PAGES, SETTING_ENTRIES, searchSettings } from '../components/settings/settingsIndex';
import { traditionsForState } from '../components/settings/TraditionPicker';
import { getDefaultStateForPanchangEdition, getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import { buildDailyReminders, loadDailyReminderSettings, saveDailyReminderSettings } from '../core/daily/dailyReminders';
import { getAllIndiaStatesSync } from '../core/geo/indiaOfflineSearch';
import { TITHI_YAAD_KEY, nextTithiYaad, type TithiYaadEntry } from '../core/family/tithiYaad';
import type { DailyPlace } from '../core/daily/dailyCommon';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const sheet = read('components/settings/SettingsSheet.tsx');

describe('Settings: five pages', () => {
  it('has five cards, each with its own page, and every setting is on the page the index names', () => {
    expect(SETTINGS_PAGES.map((p) => p.id)).toEqual(['place', 'look', 'notify', 'data', 'help']);
    const start = (id: string) => sheet.indexOf(`\n    ${id}: () => (`);
    const order = SETTINGS_PAGES.map((p) => start(p.id));
    expect(order.every((x) => x > 0)).toBe(true);
    for (const e of SETTING_ENTRIES) {
      const i = SETTINGS_PAGES.findIndex((p) => p.id === e.page);
      const body = sheet.slice(order[i], order[i + 1] ?? sheet.indexOf('if (!open) return null'));
      expect(body, e.id).toMatch(new RegExp(`(id|data-setting)="${e.id}"`));
    }
  });

  it('every name is there in three languages', () => {
    for (const e of [...SETTINGS_PAGES.map((p) => p.title), ...SETTING_ENTRIES.map((x) => x.label)]) {
      expect(e.or).toMatch(/[\u0B00-\u0B7F]/);
      expect(e.hi).toMatch(/[\u0900-\u097F]/);
      expect(e.en.length).toBeGreaterThan(2);
    }
  });

  it('search finds a setting by its name in any language and by everyday words', () => {
    const first = (q: string) => searchSettings(q)[0]?.id;
    expect(first('rang')).toBe('theme');
    expect(first('रंग')).toBe('theme');
    expect(first('ରଙ୍ଗ')).toBe('theme');
    expect(first('backup')).toBe('backup');
    expect(first('बैकअप')).toBe('backup');
    expect(first('hatao')).toBe('delete');
    expect(first('paddhati')).toBe('tradition');
    expect(searchSettings('subah').map((e) => e.id)).toContain('morning');
    expect(searchSettings('xyzqq')).toEqual([]);
    expect(searchSettings('  ')).toEqual([]);
  });
});

describe('Settings: Panchang tradition', () => {
  it('never offers a tradition that would move the city, and always offers the usual one', () => {
    expect(getAllIndiaStatesSync().length).toBe(36);
    for (const st of getAllIndiaStatesSync()) {
      const list = traditionsForState(st.en);
      if (st.en === 'Odisha') {
        expect(list).toEqual([]);
        continue;
      }
      expect(list.map((e) => e.id), st.en).toContain(getRecommendedPanjikaForState(st.en));
      for (const e of list) {
        expect(getDefaultStateForPanchangEdition(e.id, st.en)).toBeNull();
        expect(e.descriptionEn + e.descriptionHi + e.descriptionOr).not.toMatch(/authentic|प्रामाणिक|ପ୍ରାମାଣିକ|100%/i);
      }
    }
  });
});

describe('Settings: notifications', () => {
  const m = new Map<string, string>();
  beforeEach(() => {
    m.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('family dates are on for everyone who saved settings before the switch existed, and can be turned off', () => {
    m.set('divyajyoti_daily_reminder_v1', JSON.stringify({ morning: true, morningTime: '06:30' }));
    expect(loadDailyReminderSettings().family).toBe(true);
    saveDailyReminderSettings({ ...loadDailyReminderSettings(), family: false });
    expect(loadDailyReminderSettings()).toEqual({ morning: true, morningTime: '06:30', family: false });
  });

  it('the family switch really adds and removes the family notes', () => {
    const place: DailyPlace = { lat: 20.2961, lon: 85.8245, stateEn: 'Odisha', editionId: 'kohinoor', name: { or: 'ଭୁବନେଶ୍ୱର', hi: 'भुवनेश्वर', en: 'Bhubaneswar' } } as DailyPlace;
    const e: TithiYaadEntry = { id: 't2', name: 'Bapa', kind: 'shraddha', sourceDateStr: '2015-03-10', remind: true };
    m.set(TITHI_YAAD_KEY, JSON.stringify([e]));
    // Three days before the date, so its notes are near enough to be planned.
    const day = nextTithiYaad(e, '2026-12-17', place)!.date;
    const [y, mo, d] = day.split('-').map(Number);
    const now = new Date(y, mo - 1, d - 3, 10);
    nextTithiYaad(e, [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-'), place);
    expect(buildDailyReminders('en', now, place).length).toBeGreaterThan(0);
    saveDailyReminderSettings({ ...loadDailyReminderSettings(), family: false });
    expect(buildDailyReminders('en', now, place)).toHaveLength(0);
  }, 30000);

  it('says plainly that a browser gets no note with the app closed', () => {
    expect(sheet).toContain('settings-notify-web');
  });
});

describe('Settings: delete all data', () => {
  it('asks first, offers a backup, and clears the planned alarms and reminders too', () => {
    const card = read('components/settings/DeleteDataCard.tsx');
    expect(card).toContain('delete-local-data-cancel');
    expect(card).toContain('onClick={onBackup}');
    expect(card).toContain('sendNativeAlarms([]');
    expect(card).toContain('syncDailyReminders(language)');
    expect(read('components/commerce/AccountVaultModal.tsx')).not.toContain('delete-local-data-btn');
  });
});
