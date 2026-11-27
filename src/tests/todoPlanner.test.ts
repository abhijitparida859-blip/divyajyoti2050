import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  SADHANA_PRESETS,
  buildRealInitialTasks,
  dayKey,
  evaluateTaskTimeSafety,
  getDayPanchangaSummary,
  getLiveAstroChronometry,
  getTodayWindows,
  isTaskCompletedOnDate,
  resolvePresetDueTime,
  timeStrToMinutes,
  toggleTaskCompletionOnDate,
} from '../core/todo/todoPlanner';
import { VEDIC_WATCH_LOGOS } from '../core/todo/vedicWatchLogos';
import { BUILTIN_RINGTONES } from '../core/todo/vedicAlarmAudio';
import {
  deleteCustomRingtone,
  getPlayableCustomRingtone,
  listCustomRingtones,
  saveCustomRingtone,
  updateCustomRingtoneClip,
} from '../core/todo/customRingtoneStorage';
import { ALL_30_ODISHA_DISTRICTS, saveUserLocation } from '../core/geo/mobileLocationService';

describe('todoPlanner — 100% Real Astronomical, Panchanga & Per-Date Planning', () => {
  let origWindow: unknown;
  let mockStore: Record<string, string> = {};

  beforeEach(() => {
    origWindow = (globalThis as unknown as { window?: unknown }).window;
    mockStore = {};
    const mockStorage = {
      getItem: (key: string) => mockStore[key] ?? null,
      setItem: (key: string, val: string) => {
        mockStore[key] = val;
      },
      clear: () => {
        mockStore = {};
      },
      removeItem: (key: string) => {
        delete mockStore[key];
      },
      key: (index: number) => Object.keys(mockStore)[index] ?? null,
      get length() {
        return Object.keys(mockStore).length;
      },
    };
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: mockStorage as unknown as Storage,
    };
  });

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = origWindow;
    }
  });

  it('computes real astronomical windows including Vijaya and Godhuli Muhurtas and updates with city location', () => {
    const sampleDate = new Date(2026, 10, 14, 10, 0, 0);

    const puri = ALL_30_ODISHA_DISTRICTS.find(d => d.id === 'puri')!;
    saveUserLocation(puri);
    const wPuri = getTodayWindows(sampleDate);

    expect(wPuri.locationName.en).toContain('Puri');
    expect(timeStrToMinutes(wPuri.sunrise)).toBeGreaterThan(280);
    expect(timeStrToMinutes(wPuri.sunset)).toBeGreaterThan(960);
    expect(timeStrToMinutes(wPuri.vijaya.start)).toBeGreaterThan(
      timeStrToMinutes(wPuri.abhijit.start)
    );
    expect(timeStrToMinutes(wPuri.godhuli.start)).toBeLessThan(
      timeStrToMinutes(wPuri.godhuli.end)
    );

    const delhi = ALL_30_ODISHA_DISTRICTS.find(d => d.id === 'delhi')!;
    saveUserLocation(delhi);
    const wDelhi = getTodayWindows(sampleDate);
    expect(wDelhi.locationName.en).toContain('Delhi');
    // Delhi (77.21E, 28.61N) has noticeably different sunrise from Puri (85.83E, 19.81N)
    expect(wDelhi.sunrise).not.toBe(wPuri.sunrise);
  });

  it('computes real 8 daytime Choghadiya slots, active Planetary Hora, and Prahara 1..8', () => {
    const midday = new Date(2026, 10, 14, 12, 30, 0);
    const windows = getTodayWindows(midday);
    const chrono = getLiveAstroChronometry(midday, windows);

    expect(chrono.dayChoghadiya).toHaveLength(8);
    expect(chrono.dayHoras).toHaveLength(12);
    expect(chrono.isDaytime).toBe(true);
    expect(chrono.prahara).toBeGreaterThanOrEqual(2);
    expect(chrono.prahara).toBeLessThanOrEqual(3);
    expect(chrono.currentChoghadiya.name.en.length).toBeGreaterThan(2);
    expect(chrono.currentHora.planet.en.length).toBeGreaterThan(2);

    // Pre-sunrise (02:00 AM) must resolve nighttime Prahara (5..8)
    const lateNight = new Date(2026, 10, 14, 2, 0, 0);
    const nightChrono = getLiveAstroChronometry(lateNight, windows);
    expect(nightChrono.isDaytime).toBe(false);
    expect(nightChrono.prahara).toBeGreaterThanOrEqual(5);
    expect(nightChrono.prahara).toBeLessThanOrEqual(8);
  });

  it('produces real distinct Panchanga Tithi & Nakshatra progression across 7 consecutive days', () => {
    const tithis = new Set<number>();
    const nakshatras = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(2026, 10, 14 + i);
      const summary = getDayPanchangaSummary(d, false);
      expect(summary.tithiNumber).toBeGreaterThanOrEqual(1);
      expect(summary.tithiNumber).toBeLessThanOrEqual(30);
      expect(summary.tithiLabel.or.length).toBeGreaterThan(2);
      expect(summary.nakshatraLabel.or.length).toBeGreaterThan(2);
      tithis.add(summary.tithiNumber);
      nakshatras.add(summary.nakshatraLabel.en);
    }
    expect(tithis.size).toBeGreaterThanOrEqual(5);
    expect(nakshatras.size).toBeGreaterThanOrEqual(5);
  });

  it('dynamically resolves preset times from astronomical sunrise/brahma/abhijit/vijaya/sunset', () => {
    const sample = new Date(2026, 5, 21); // Summer solstice — earlier sunrise (~05:06 AM in Puri)
    const wSummer = getTodayWindows(sample);
    const suryaPreset = SADHANA_PRESETS.find(p => p.id === 'p-surya')!;
    const brahmaPreset = SADHANA_PRESETS.find(p => p.id === 'p-brahma')!;
    const abhijitPreset = SADHANA_PRESETS.find(p => p.id === 'p-abhijit-satkarma')!;
    const vijayaPreset = SADHANA_PRESETS.find(p => p.id === 'p-vijaya-study')!;

    expect(resolvePresetDueTime(suryaPreset, wSummer)).toBe(wSummer.sunrise);
    expect(resolvePresetDueTime(brahmaPreset, wSummer)).toBe(wSummer.brahma.start);
    expect(resolvePresetDueTime(abhijitPreset, wSummer)).toBe(wSummer.abhijit.start);
    expect(resolvePresetDueTime(vijayaPreset, wSummer)).toBe(wSummer.vijaya.start);
  });

  it('creates initial tasks with ZERO fake pre-completed tasks and real calculated times', () => {
    const win = getTodayWindows(new Date(2026, 10, 14));
    const initial = buildRealInitialTasks(win);
    expect(initial.length).toBeGreaterThanOrEqual(5);
    for (const task of initial) {
      expect(task.completed).toBe(false);
      expect(task.completedDates).toEqual([]);
      expect(task.titleI18n?.or).toBeTruthy();
      expect(task.titleI18n?.hi).toBeTruthy();
      expect(task.titleI18n?.en).toBeTruthy();
    }
  });

  it('tracks recurring daily task completion per-date without corrupting future days', () => {
    const win = getTodayWindows(new Date(2026, 10, 14));
    const dailyTask = buildRealInitialTasks(win)[0];
    const today = new Date(2026, 10, 14);
    const tomorrow = new Date(2026, 10, 15);

    expect(isTaskCompletedOnDate(dailyTask, today)).toBe(false);
    expect(isTaskCompletedOnDate(dailyTask, tomorrow)).toBe(false);

    const afterTodayDone = toggleTaskCompletionOnDate(dailyTask, today, today);
    expect(isTaskCompletedOnDate(afterTodayDone, today)).toBe(true);
    expect(afterTodayDone.completed).toBe(true);
    expect(afterTodayDone.completedDates).toContain(dayKey(today));
    // Tomorrow MUST remain uncompleted!
    expect(isTaskCompletedOnDate(afterTodayDone, tomorrow)).toBe(false);
  });

  it('detects real Rahu Kaal / Yamaganda conflicts and proposes a safe auspicious Auto-Shift slot', () => {
    const sample = new Date(2026, 10, 19, 10, 0); // Thursday
    const win = getTodayWindows(sample);
    const chrono = getLiveAstroChronometry(sample, win);

    // Scheduling right at Rahu Kaal start MUST flag caution & suggest a real non-Rahu slot
    const rahuCheck = evaluateTaskTimeSafety(win.rahu.start, win, chrono);
    expect(rahuCheck).not.toBeNull();
    expect(rahuCheck?.level).toBe('caution');
    expect(rahuCheck?.reasonKey).toBe('rahu');
    expect(rahuCheck?.suggestedTime12).toBeTruthy();

    // The suggested slot itself must NOT be in Rahu Kaal or Yamaganda!
    const safeCheck = evaluateTaskTimeSafety(rahuCheck?.suggestedTime12, win, chrono);
    expect(safeCheck?.level).toBe('auspicious');

    // Scheduling during Brahma Muhurta MUST report auspicious
    const brahmaCheck = evaluateTaskTimeSafety(win.brahma.start, win, chrono);
    expect(brahmaCheck?.level).toBe('auspicious');
    expect(brahmaCheck?.reasonKey).toBe('brahma');
  });

  it('exposes real astronomical paksha & lunar illumination percentage (0..100%)', () => {
    const summary = getDayPanchangaSummary(new Date(2026, 10, 19, 12, 0), true);
    expect(['Shukla', 'Krishna']).toContain(summary.paksha);
    expect(summary.lunarIlluminationPct).toBeGreaterThanOrEqual(0);
    expect(summary.lunarIlluminationPct).toBeLessThanOrEqual(100);
  });

  it('provides 20 unique authentic Vedic watch faces with zero hardcoded fake dates or maritime/sci-fi text', () => {
    expect(VEDIC_WATCH_LOGOS.length).toBe(20);
    const ids = new Set(VEDIC_WATCH_LOGOS.map(l => l.id));
    expect(ids.size).toBe(20);
    for (const logo of VEDIC_WATCH_LOGOS) {
      const combined = `${logo.brandTop} ${logo.brandSub} ${logo.nameEn} ${logo.taglineEn}`;
      expect(combined).not.toMatch(/18 OCT|MARITIME|TITANIUM\s*•?\s*2050|PHOTON/i);
      expect(typeof logo.drawEmblem).toBe('function');
    }
  });

  it('provides 10 curated melodic ringtones with zero removed harsh/broken tones and zero tofu emojis', () => {
    expect(BUILTIN_RINGTONES.length).toBe(10);
    const ids = new Set(BUILTIN_RINGTONES.map(r => r.id));
    expect(ids.size).toBe(10);
    // Removed tones must NOT appear in BUILTIN_RINGTONES
    for (const removedId of ['gayatri_real', 'om', 'shankha', 'damaru']) {
      expect(ids.has(removedId)).toBe(false);
    }
    for (const keptId of ['raga_bhupali', 'flute', 'santoor_sunrise', 'aurora_harp', 'silk_marimba', 'starlight_piano', 'royal_fanfare', 'bell', 'bowl', 'chime']) {
      expect(ids.has(keptId)).toBe(true);
    }
    for (const tone of BUILTIN_RINGTONES) {
      expect(tone.icon).not.toMatch(/[\u{1FA98}\u{1FA88}]/u);
      expect(tone.name.or.length).toBeGreaterThan(2);
      expect(tone.name.hi.length).toBeGreaterThan(2);
      expect(tone.name.en.length).toBeGreaterThan(2);
    }
  });

  it('persists, trims, retrieves, and deletes large user-uploaded custom songs without localStorage bloat', async () => {
    const fakeMp3 = new Blob([new Uint8Array(1024)], { type: 'audio/mpeg' });
    const saved = await saveCustomRingtone(fakeMp3, 'Atita Emiti Eka Phula Tie.mp3', {
      durationSec: 215,
      clipStartSec: 32,
      clipEndSec: 62,
    });
    expect(saved.name).toBe('Atita Emiti Eka Phula Tie');
    expect(saved.durationSec).toBe(215);
    expect(saved.clipStartSec).toBe(32);
    expect(saved.clipEndSec).toBe(62);

    const trimmed = await updateCustomRingtoneClip(saved.id, 45, 75);
    expect(trimmed?.clipStartSec).toBe(45);
    expect(trimmed?.clipEndSec).toBe(75);

    const list = await listCustomRingtones();
    expect(list.some(s => s.id === saved.id)).toBe(true);

    const playable = await getPlayableCustomRingtone(saved.id);
    expect(playable?.id).toBe(saved.id);
    expect(playable?.clipStartSec).toBe(45);
    expect(playable?.clipEndSec).toBe(75);

    await deleteCustomRingtone(saved.id);
    const afterDelete = await getPlayableCustomRingtone(saved.id);
    expect(afterDelete).toBeNull();
  });
});
