import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { heroTempleSize } from '../components/home/DivineHeroSection';
import { splashDayLine } from '../core/ui/welcomeSplash';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const readRoot = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8').replace(/\r\n/g, '\n');

describe('Home top card: the 3D temple fills the card when the text is short', () => {
  it('stays at 160px when the card has no spare height', () => {
    expect(heroTempleSize(0, 360)).toBe(160);
    expect(heroTempleSize(120, 360)).toBe(160);
    expect(heroTempleSize(164, 360)).toBe(160);
  });
  it('grows with the spare height of the card, up to about half its width', () => {
    expect(heroTempleSize(200, 390)).toBe(196);
    // a 390px card leaves (390 - 36) * 0.56 = 198px for the temple at most
    expect(heroTempleSize(400, 390)).toBe(198);
    // tablets: never past 280px
    expect(heroTempleSize(600, 900)).toBe(280);
  });
  it('the temple slot only asks for 160px, so the card height never follows the temple', () => {
    const src = read('components/home/DivineHeroSection.tsx');
    expect(src).toContain('data-testid="hero-temple-slot"');
    expect(src).toContain('min-h-[160px]');
  });
});

describe('Welcome screen', () => {
  const html = readRoot('index.html');
  it('is plain HTML in index.html, before the app root, so it shows before the code loads', () => {
    expect(html.indexOf('id="dj-splash"')).toBeGreaterThan(0);
    expect(html.indexOf('id="dj-splash"')).toBeLessThan(html.indexOf('id="root"'));
    expect(html).toContain('/splash-logo.jpg');
  });
  it('stays 3.5 s on the first open, 1.5 s later, never past 8 s, and a tap moves on', () => {
    expect(html).toContain('min: seen ? 1500 : 3500');
    expect(html).toContain('setTimeout(hide, 8000)');
    expect(html).toContain("el.addEventListener('click'");
    expect(html).toContain("'divyajyoti_splash_seen_v1'");
  });
  it('has its words in Odia, Hindi and English, and no blur that could blank a phone screen', () => {
    for (const w of ['ଆପଣଙ୍କୁ ହାର୍ଦ୍ଦିକ ସ୍ୱାଗତ', 'आपका हार्दिक स्वागत है', 'A warm welcome to you']) expect(html).toContain(w);
    const css = html.slice(html.indexOf('#dj-splash{'), html.indexOf('</style>', html.indexOf('#dj-splash{')));
    expect(css).not.toMatch(/blur\(/);
    expect(css).toContain('prefers-reduced-motion');
  });
  it('the greeting and the day line sit in one column, so a long line never runs over the other', () => {
    expect(html).toMatch(/<div class="dj-s-foot">\s*<div class="dj-s-greet"[^]*?<div class="dj-s-day"/);
  });
  it('names the weekday and the Tithi from the engine, in the chosen language', () => {
    expect(splashDayLine('hi', 'Budhavara', 'Shukla Saptami')).toBe('बुधवार · शुक्ल सप्तमी');
    expect(splashDayLine('en', 'Guruvara', 'Krishna Ashtami')).toBe('Thursday · Krishna Ashtami');
    expect(splashDayLine('or', 'Guruvara', 'Shukla Ashtami')).toMatch(/^ଗୁରୁବାର · ଶୁକ୍ଳ /);
    // Purnima and Amavasya carry no paksha word
    expect(splashDayLine('hi', 'Guruvara', 'Shukla Purnima')).toBe('गुरुवार · पूर्णिमा');
  });
  it('the Android window behind the web page is the same night colour, so no white flash', () => {
    const java = readRoot('setup_android.cjs');
    expect(java).toContain('new ColorDrawable(0xFF140927)');
    expect(java).toContain('webView.setBackgroundColor(0xFF140927)');
  });
});

// ---------------------------------------------------------------- daily features
import { vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import type { DailyPlace } from '../core/daily/dailyCommon';
import {
  TITHI_YAAD_KEY,
  loadTithiYaad,
  nextTithiYaad,
  tithiYaadReminders,
  isTithiYaadKnown,
  type TithiYaadEntry,
} from '../core/family/tithiYaad';
import { buildJourney, loadVratKept, toggleVratKept } from '../core/daily/sadhanaJourney';
import { loadDailyReminderSettings, buildDailyReminders } from '../core/daily/dailyReminders';
import { greetingFor } from '../components/daily/ForYouTodayCard';
import { TithiYaadScreen } from '../components/daily/TithiYaadScreen';
import { JourneyScreen } from '../components/daily/JourneyScreen';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';

vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: (p: { testId: string; children: React.ReactNode; footer?: React.ReactNode }) => (
    <div data-testid={p.testId}>
      {p.children}
      {p.footer}
    </div>
  ),
}));

const BBSR: DailyPlace = {
  lat: 20.2961,
  lon: 85.8245,
  stateEn: 'Odisha',
  editionId: 'kohinoor',
  name: { or: 'ଭୁବନେଶ୍ୱର', hi: 'भुवनेश्वर', en: 'Bhubaneswar' },
};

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

describe('Family Tithi dates (Parivar ki Tithi Yaad)', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('copies the Calendar family list in once, and never again after that', () => {
    localStorage.setItem(
      'divyajyoti_family_tithi_sheet_v1',
      JSON.stringify([{ id: 'a1', name: 'Bapa', mode: 'shraddha', sourceDateStr: '2015-03-10' }, { id: 'bad', name: '', mode: 'x' }])
    );
    const first = loadTithiYaad();
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ id: 'cal-a1', name: 'Bapa', kind: 'shraddha', remind: true });
    localStorage.setItem(TITHI_YAAD_KEY, '[]');
    expect(loadTithiYaad()).toHaveLength(0);
  });

  it('finds the next day from the engine, after today and after the event, and keeps it for next time', () => {
    const e: TithiYaadEntry = { id: 't1', name: 'Maa', kind: 'janmatithi', sourceDateStr: '1970-08-15', remind: true };
    expect(isTithiYaadKnown(e, '2026-12-17', BBSR)).toBe(false);
    const n = nextTithiYaad(e, '2026-12-17', BBSR);
    expect(n).not.toBeNull();
    expect(n!.date >= '2026-12-17').toBe(true);
    expect(n!.daysLeft).toBeGreaterThanOrEqual(0);
    expect(n!.daysLeft).toBeLessThanOrEqual(400);
    expect(isTithiYaadKnown(e, '2026-12-17', BBSR)).toBe(true);
  }, 30000);

  it('plans a note 7 days before, the evening before and on the day, only for dates already worked out', () => {
    const e: TithiYaadEntry = { id: 't2', name: 'Bapa', kind: 'shraddha', sourceDateStr: '2015-03-10', remind: true };
    const now = new Date(2026, 11, 17, 10, 0, 0);
    expect(tithiYaadReminders('hi', [e], now, BBSR, 400)).toHaveLength(0);
    const n = nextTithiYaad(e, '2026-12-17', BBSR)!;
    const list = tithiYaadReminders('hi', [e], now, BBSR, 400);
    const tags = list.map((r) => r.id.split(':').pop());
    if (n.daysLeft >= 8) expect(tags).toEqual(['w', 'e', 'd']);
    expect(list.every((r) => r.at > now.getTime())).toBe(true);
    expect(list.find((r) => r.id.endsWith(':d'))!.title).toBe('आज: Bapa की श्राद्ध तिथि');
    expect(tithiYaadReminders('hi', [{ ...e, remind: false }], now, BBSR, 400)).toHaveLength(0);
  }, 30000);
});

describe('Vrat and japa journey', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('a vrat can be ticked for today or a past day, never for a future day', () => {
    toggleVratKept('2026-12-20', 'f:x', '2026-12-17');
    expect(loadVratKept()).toEqual({});
    toggleVratKept('2026-12-17', 'f:ekadashi', '2026-12-17');
    expect(loadVratKept()).toEqual({ '2026-12-17': ['f:ekadashi'] });
    toggleVratKept('2026-12-17', 'f:ekadashi', '2026-12-17');
    expect(loadVratKept()).toEqual({});
  });

  it('adds up only what was really done on the phone and opens milestones by those sums', () => {
    const j = buildJourney('2026-12-17', 30, {
      japa: { '2026-12-15': 108, '2026-12-16': 216, '2026-12-17': 0 },
      dhyan: { '2026-12-16': 600 },
      vrat: { '2026-12-11': ['f:ekadashi_x'] },
    });
    expect(j.days).toHaveLength(30);
    expect(j.totals).toEqual({ japa: 324, dhyanMin: 10, vrats: 1, activeDays: 3 });
    // today is still empty, so the run counts from yesterday
    expect(j.streaks.current).toBe(2);
    const m = Object.fromEntries(j.milestones.map((x) => [x.id, x]));
    expect(m.japa108.reached).toBe(true);
    expect(m.japa1008.reached).toBe(false);
    expect(m.japa1008.done).toBe(324);
    expect(m.vrat1.reached).toBe(true);
    expect(m.ekadashi11.done).toBe(1);
  });

  it('an empty phone gives an empty journey, no made-up numbers', () => {
    const j = buildJourney('2026-12-17', 10, { japa: {}, dhyan: {}, vrat: {} });
    expect(j.totals).toEqual({ japa: 0, dhyanMin: 0, vrats: 0, activeDays: 0 });
    expect(j.milestones.every((x) => !x.reached)).toBe(true);
  });
});

describe('For you today and the morning note', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('the morning note is off until the user turns it on', () => {
    expect(loadDailyReminderSettings()).toEqual({ morning: false, morningTime: '06:30', family: true });
    expect(buildDailyReminders('en', new Date(2026, 11, 17, 10), BBSR)).toHaveLength(0);
  });

  it('greets by the time of day', () => {
    expect(greetingFor('hi', 6)).toBe('शुभ प्रभात');
    expect(greetingFor('en', 18)).toBe('Good evening');
  });

  it('sits in the pull-up sheet of the Panchang page, not on the first screen', () => {
    const src = read('components/panjika/PanjikaView.tsx');
    expect(src).toContain('{moreSeen && (\n              <ForYouTodayCard');
    expect(read('components/daily/ForYouTodayCard.tsx')).toContain('dj-gloss dj-gloss-still');
  });
});

describe('Daily screens open from the Services menu', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('has a Family Tithi tile and a Journey tile', () => {
    const tiles = SEVA_GROUPS.flatMap((g) => g.items);
    expect(tiles.some((t) => t.action === 'tithiYaad')).toBe(true);
    expect(tiles.some((t) => t.action === 'journey')).toBe(true);
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`draws the empty Family Tithi and Journey screens in ${lang}`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      const w = (n: React.ReactNode) => renderToStaticMarkup(<I18nProvider>{n}</I18nProvider>);
      const ty = w(<TithiYaadScreen onClose={() => undefined} />);
      expect(ty).toContain('data-testid="tithi-yaad-empty"');
      expect(ty).toContain('data-testid="tithi-yaad-add"');
      const jy = w(<JourneyScreen onClose={() => undefined} />);
      expect(jy).toContain('data-testid="journey-empty"');
      expect(jy).toContain('data-testid="journey-milestones"');
    });
  }
});

describe('Android: gentle reminders beside the Planner alarms', () => {
  it('the bridge takes a reminder list and merges labels instead of replacing them', () => {
    const js = readRoot('setup_android.cjs');
    expect(js).toContain('public boolean setReminders(String payload)');
    const store = readRoot('native/android/java/AlarmStore.java');
    expect(store).toContain('KEY_REMINDERS');
    const notifier = readRoot('native/android/java/AlarmNotifier.java');
    expect(notifier).toContain('dj_reminders_v1');
    expect(notifier).toContain('showReminder');
  });
});
