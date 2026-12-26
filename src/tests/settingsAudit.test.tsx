// Settings audit, 26 Dec 2026 (docs/cloud/audit-settings.md).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SETTING_ENTRIES, searchSettings } from '../components/settings/settingsIndex';
import { countText } from '../components/settings/countWords';
import { anythingKeptHere, backupSummary, buildBackup } from '../core/backup/backupData';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const ids = (q: string) => searchSettings(q).map((e) => e.id);

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('search in Settings', () => {
  it.each([
    ['घंटी', 'sound'], ['थीम', 'theme'], ['डार्क', 'theme'], ['जगह', 'city'], ['गाँव', 'city'], ['बड़ा', 'text'],
    ['हटाना', 'delete'], ['मदद', 'feedback'], ['पंडित', 'acharya'], ['गोपनीयता', 'about'], ['गरम', 'threeD'],
    ['ଘଣ୍ଟି', 'sound'], ['ବଡ଼', 'text'], ['ଗାଁ', 'city'], ['ଥିମ୍', 'theme'], ['ଲିଭାନ୍ତୁ', 'delete'], ['ନୋଟିଫିକେସନ', 'morning'],
  ])('knows the everyday word %s', (word, id) => expect(ids(word)).toContain(id));

  it('knows a few words together', () => {
    expect(ids('dark mode')).toEqual(['theme']);
    expect(ids('bhasha badle')).toEqual(['language']);
    expect(ids('text bada')).toEqual(['text']);
    expect(ids('notification band')).toContain('morning');
    expect(ids('qwerty zxcvb')).toEqual([]);
  });

  it('every setting has everyday words in Hindi and in Odia', () => {
    for (const e of SETTING_ENTRIES) {
      expect(e.keys, e.id).toMatch(/[\u0900-\u097F]/);
      expect(e.keys, e.id).toMatch(/[\u0B00-\u0B7F]/);
    }
  });
});

describe('what is kept on the phone', () => {
  it('counts one and many in right words', () => {
    expect(countText('en', [1, 2, 0, 1, 1])).toBe('1 Kundali · 2 couples · 1 family date · 1 task');
    expect(countText('en', [], 1)).toBe('1 photo');
    expect(countText('hi', [0, 0, 0, 1, 3])).toBe('१ परिवार की तिथि · ३ काम');
    expect(countText('or', [2])).toBe('୨ କୁଣ୍ଡଳୀ');
    expect(countText('en', [0, 0, 0, 0, 0])).toBe('');
  });

  it('a japa record is something, a colour or an empty list is not', () => {
    kept.set('divyajyoti_appearance_v1', '{"theme":"kamal"}');
    kept.set('divyajyoti_vedic_tasks', '[]');
    expect(anythingKeptHere()).toBe(false);
    kept.set('divyajyoti_japa_daily_history_v1', '{"2026-12-25":108}');
    expect(anythingKeptHere()).toBe(true);
  });

  it('a name, a look or a reminder time is a setting, no Kundali and no family date', () => {
    kept.set('divyajyoti_primary_jataka_profile_v1', '{"name":"A"}');
    kept.set('divyajyoti_daily_reminder_v1', '{"morning":true}');
    kept.set('divyajyoti_planner_look_v1', 'nadi');
    expect(backupSummary(buildBackup()).groups).toEqual(['settings']);
    kept.set('divyajyoti_kundali_last_v1', '{"date":"1990-01-01"}');
    expect(backupSummary(buildBackup()).groups).toEqual(['settings', 'kundali']);
  });
});

describe('deleting everything', () => {
  it('also clears what the phone notes about old alarms', () => {
    const card = read('components/settings/DeleteDataCard.tsx');
    expect(card).toContain('sendNativeAlarms([],');
    expect(card).toContain('takeNativeAlarmActions()');
    expect(card).toContain('clearMissed');
  });
});
