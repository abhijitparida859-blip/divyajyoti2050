// Home screen widget: the days the app sends to the phone, what the widget says at any moment
// (the same as the Panchang page), and the Android wiring.
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  WIDGET_DATA_VERSION,
  WIDGET_DAYS,
  buildWidgetPayload,
  widgetBridge,
  widgetInfo,
  widgetListIsFresh,
  widgetNeedsPlace,
  widgetNow,
  widgetPayloadMaker,
  type WidgetWords,
} from '../core/widget/homeWidget';
import { DEFAULT_WIDGET_LOOK, WIDGET_COLOUR_TOKENS, loadWidgetLook, saveWidgetLook, themeWidgetColours, tokenToHex } from '../core/widget/widgetLook';
import { BACKUP_KEYS } from '../core/backup/backupData';
import { limbUntilLabel } from '../components/home/LimbProgressTile';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { addCivilDays, civilDate, getIstCivilDateParts, istInstantFromMinutes } from '../core/astronomy/istTime';
import type { DailyPlace, Lang } from '../core/daily/dailyCommon';

const words: WidgetWords = {
  tTithiFromKey: (k) => `T:${k}`,
  tNakshatra: (k) => `N:${k}`,
  formatTime: (s) => s,
  formatNumber: (n) => String(n),
};
const delhi: DailyPlace = { lat: 28.6139, lon: 77.209, stateEn: 'Delhi', editionId: 'kashi_purnimanta', name: { or: 'ଦିଲ୍ଲୀ', hi: 'दिल्ली', en: 'New Delhi' } };
const puri: DailyPlace = { lat: 19.8135, lon: 85.8312, stateEn: 'Odisha', editionId: 'kohinoor', name: { or: 'ପୁରୀ', hi: 'पुरी', en: 'Puri' } };
const nov5 = { year: 2026, month: 10, day: 5 };
const read = (f: string) => fs.readFileSync(path.resolve(__dirname, '../..', f), 'utf8').replace(/\r\n/g, '\n');

describe('home screen widget: the list for the phone', () => {
  it('holds today and the coming days, all from the calendar engine', () => {
    const p = buildWidgetPayload(delhi, nov5, 'en', words, 8);
    expect(WIDGET_DAYS).toBeGreaterThanOrEqual(60);
    expect(p.v).toBe(WIDGET_DATA_VERSION);
    expect(p.days.map((d) => d.date)).toEqual(['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']);
    const day = calculateOdiaCalendarDay(civilDate(2026, 10, 5), delhi.lat, delhi.lon, delhi.editionId, delhi.stateEn);
    const first = p.days[0];
    expect(first.head).toBe('Thursday, 5 November');
    expect(first.headShort).toBe('Thu, 5 Nov');
    expect(first.t).toBe(day.panjika.tithi.number);
    expect(first.sun).toBe(`Sunrise ${day.panjika.sunrise} · Sunset ${day.panjika.sunset}`);
    expect(first.rahu).toBe(day.advanceMuhurtas?.rahuKaal.en);
    expect(p.place).toBe('New Delhi');
  });

  it('has a Tithi and a Nakshatra for every minute of its days, one after the other', () => {
    const p = buildWidgetPayload(puri, { year: 2026, month: 11, day: 23 }, 'en', words, 35);
    const end = istInstantFromMinutes(addCivilDays({ year: 2026, month: 11, day: 23 }, 35)).getTime();
    for (const [list, size] of [[p.tithis, 30], [p.naks, 27]] as const) {
      expect(list[list.length - 1].end).toBeGreaterThanOrEqual(end);
      for (let i = 1; i < list.length; i += 1) {
        expect(list[i].n).toBe((list[i - 1].n % size) + 1);
        expect(list[i].end).toBeGreaterThan(list[i - 1].end);
      }
    }
  });

  it('writes the part of the day once in the short Rahu Kaal, so morning and evening never look alike', () => {
    const p = buildWidgetPayload(puri, { year: 2026, month: 11, day: 23 }, 'en', words, 7);
    const day = calculateOdiaCalendarDay(civilDate(2026, 11, 23), puri.lat, puri.lon, puri.editionId, puri.stateEn);
    expect(p.days[0].rahu).toBe(day.advanceMuhurtas?.rahuKaal.en);
    for (const d of p.days) {
      const [from, to] = d.rahu.split(' – ');
      expect(d.rahuShort).toBe(`${from.slice(0, 5)} – ${to}`);
      expect(d.rahuBare).toBe(`${from.slice(0, 5)} – ${to.slice(0, 5)}`);
    }
  });

  it('names the festival of the day and speaks the chosen language', () => {
    expect(buildWidgetPayload(delhi, nov5, 'en', words, 1).days[0].fest).toContain('Rama Ekadashi');
    const hi = buildWidgetPayload(delhi, nov5, 'hi', words, 1);
    expect(hi.days[0].head).toContain('गुरुवार');
    expect(hi.title).toBe('दिव्यज्योति पंचांग');
    const or = buildWidgetPayload(delhi, nov5, 'or', words, 1);
    expect(or.days[0].sun).toContain('ସୂର୍ଯ୍ୟୋଦୟ');
    expect(or.stale).toContain('ଆପ୍');
  });

  it('comes out the same a day at a time', () => {
    const maker = widgetPayloadMaker(puri, nov5, 'hi', words, 5, 's');
    let steps = 1;
    while (!maker.step()) steps += 1;
    expect(steps).toBe(5);
    expect(maker.payload()).toEqual(buildWidgetPayload(puri, nov5, 'hi', words, 5, 's'));
  });
});

describe('home screen widget: what it says at one moment', () => {
  it('shows what the Panchang page shows, through the day and the night, in every language', () => {
    const from = { year: 2027, month: 0, day: 1 };
    for (const place of [puri, delhi]) {
      for (const lang of ['or', 'hi', 'en'] as Lang[]) {
        const p = buildWidgetPayload(place, from, lang, words, 12);
        for (let h = 0; h < 12 * 24; h += 5) {
          const at = istInstantFromMinutes(from).getTime() + h * 3600000 + 11 * 60000;
          const live = calculatePanjika(new Date(at), place.lat, place.lon);
          const d = getIstCivilDateParts(new Date(at));
          const day = calculateOdiaCalendarDay(civilDate(d.year, d.month, d.day), place.lat, place.lon, place.editionId, place.stateEn);
          const now = widgetNow(p, at)!;
          expect(now.tithi).toBe(`T:${live.tithi.nameKey}`);
          expect(now.until).toBe(limbUntilLabel(lang, words.formatTime, live.tithi, at));
          expect(now.nakshatra).toContain(`N:${live.nakshatra.nameKey},`);
          expect(now.rahu).toBe(day.advanceMuhurtas?.rahuKaal[lang]);
          expect(now.udaya !== '').toBe(live.tithi.number !== day.panjika.tithi.number);
        }
      }
    }
  });

  it('changes at the end of the Tithi and at the Indian midnight, and tells when', () => {
    // 23 December 2026: Chaturdashi ends at 10:47 AM, then Purnima
    const p = buildWidgetPayload(puri, { year: 2026, month: 11, day: 23 }, 'en', words, 3);
    const at = (h: number, m: number) => istInstantFromMinutes({ year: 2026, month: 11, day: 23 }).getTime() + (h * 60 + m) * 60000;
    const before = widgetNow(p, at(10, 46))!;
    expect(before.tithi).toBe('T:Shukla Chaturdashi');
    expect(before.until).toBe('until 10:47 AM');
    expect(before.next).toBe('then T:Shukla Purnima');
    expect(Math.floor(before.changeAt / 60000)).toBe(Math.floor(at(10, 47) / 60000));
    const after = widgetNow(p, before.changeAt)!;
    expect(after.tithi).toBe('T:Shukla Purnima');
    expect(after.until).toBe('until tomorrow 06:58 AM');
    expect(after.udaya).toBe('Sunrise Tithi: T:Shukla Chaturdashi');
    expect(widgetNow(p, at(23, 59))!.head).toBe('Wednesday, 23 December');
    expect(widgetNow(p, at(24, 0))!.head).toBe('Thursday, 24 December');
  });

  it('never shows an old day as today, and no times without a place', () => {
    const p = buildWidgetPayload(puri, nov5, 'en', words, 3);
    const midnight = istInstantFromMinutes(nov5).getTime();
    expect(widgetNow(p, midnight - 1)).toBeNull();
    expect(widgetNow(p, midnight)).not.toBeNull();
    expect(widgetNow(p, midnight + 3 * 86400000 - 1)).not.toBeNull();
    expect(widgetNow(p, midnight + 3 * 86400000)).toBeNull();
    for (const lang of ['or', 'hi', 'en'] as Lang[]) {
      const none = widgetNeedsPlace(lang);
      expect(none.need).toBeTruthy();
      expect(none.days).toHaveLength(0);
      expect(widgetNow(none, Date.now())).toBeNull();
    }
  });

  it('is worked out again only when the phone needs it', () => {
    const info = { count: 1, canPin: true, sig: 'a', until: '2027-01-03' }; // 60 days from 5 November
    expect(widgetListIsFresh(info, 'a', nov5)).toBe(true);
    expect(widgetListIsFresh(info, 'b', nov5)).toBe(false); // another place, language or build
    expect(widgetListIsFresh(info, 'a', { year: 2026, month: 10, day: 20 })).toBe(true); // 45 days left
    expect(widgetListIsFresh(info, 'a', { year: 2026, month: 10, day: 21 })).toBe(false);
    expect(widgetListIsFresh(null, 'a', nov5)).toBe(false);
    expect(widgetListIsFresh({ ...info, until: '' }, 'a', nov5)).toBe(false);
  });
});

describe('home screen widget: colours and choices', () => {
  const g = globalThis as { localStorage?: Storage };
  const old = g.localStorage;
  afterEach(() => {
    g.localStorage = old;
  });

  it('keeps the choice of the user, also in the backup', () => {
    const store = new Map<string, string>();
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as unknown as Storage;
    expect(loadWidgetLook()).toEqual(DEFAULT_WIDGET_LOOK);
    saveWidgetLook({ colours: 'phone', nak: false });
    expect(loadWidgetLook()).toEqual({ colours: 'phone', fest: true, nak: false, sun: true });
    store.set([...store.keys()][0], '{broken');
    expect(loadWidgetLook()).toEqual(DEFAULT_WIDGET_LOOK);
    expect(BACKUP_KEYS).toContain('divyajyoti_home_widget_v1');
  });

  it('takes the colours of every theme, readable on its background', () => {
    const css = read('src/index.css');
    const block = (sel: string) => css.slice(css.indexOf(sel), css.indexOf('}', css.indexOf(sel)));
    const token = (b: string, t: string) => new RegExp(`${t}:\\s*([\\d ]+);`).exec(b)?.[1] ?? '';
    const lum = (hex: string) => {
      const [r, gr, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
    };
    const dark = ['divya-raat', 'mandir-laal', 'tulsi-van', 'neelkanth'];
    for (const id of [...dark, 'bhagwa-prabhat', 'gangajal', 'chandan-kesar', 'kamal', 'basanti']) {
      const own = block(`:root[data-dj-theme='${id}'] {`);
      const at = css.indexOf('/* Status colours: good');
      const status = dark.includes(id) ? css.slice(at, css.indexOf('}', at)) : block(":root[data-dj-mode='light'] {");
      const c = themeWidgetColours((t) => token(own, t) || token(status, t));
      expect(c, id).not.toBeNull();
      for (const k of ['text', 'muted', 'accent', 'bad'] as const) {
        const [a, b] = [lum(c![k]), lum(c!.bg)].sort((x, y) => y - x);
        expect((a + 0.05) / (b + 0.05), `${id} ${k}`).toBeGreaterThan(k === 'accent' ? 4.4 : 4.5); // accent = the bold date line
      }
    }
    expect(tokenToHex('20 27 56')).toBe('#141B38');
    expect(tokenToHex('')).toBe('');
    expect(themeWidgetColours(() => '')).toBeNull();
    expect(Object.keys(WIDGET_COLOUR_TOKENS)).toHaveLength(6);
  });
});

describe('home screen widget: the Android side', () => {
  const java = read('native/android/java/PanchangWidget.java');
  const setup = read('setup_android.cjs');

  it('only talks to the phone inside the Android app', () => {
    expect(widgetBridge({})).toBeNull();
    const b = widgetBridge({ AndroidWidgetBridge: { setDays: () => true, info: () => '{"count":1,"canPin":true,"sig":"x","until":"2027-01-01"}' } });
    expect(b).not.toBeNull();
    expect(widgetInfo(b)).toEqual({ count: 1, canPin: true, sig: 'x', until: '2027-01-01' });
    expect(widgetInfo(widgetBridge({ AndroidWidgetBridge: { setDays: () => true } }))).toBeNull(); // an older app
  });

  it('is wired into the app, and has every bridge call', () => {
    expect(setup).toContain('android:name=".PanchangWidget"');
    expect(setup).toContain('@xml/dj_widget_info');
    expect(setup).toContain('new AndroidWidgetBridge(), "AndroidWidgetBridge"');
    const bridge = setup.slice(setup.indexOf('public class AndroidWidgetBridge'), setup.indexOf('public class AndroidAlarmBridge'));
    for (const f of ['setDays', 'setLook', 'info', 'pin', 'clear']) expect(bridge).toMatch(new RegExp(`@JavascriptInterface\\s+public \\w+ ${f}\\(`));
    expect(read('src/App.tsx')).toContain('useHomeWidgetSync(language');
    expect(read('src/components/settings/DeleteDataCard.tsx')).toContain('widgetBridge()?.clear?.()');
    expect(read('native/android/java/WidgetMoment.java')).toContain(`VERSION = ${WIDGET_DATA_VERSION};`);
  });

  it('is drawn again after a restart, an update and a change of the clock, zone or phone language', () => {
    const receiver = setup.slice(setup.indexOf('android:name=".PanchangWidget"'), setup.indexOf('@xml/dj_widget_info'));
    for (const a of ['BOOT_COMPLETED', 'MY_PACKAGE_REPLACED', 'TIME_SET', 'TIMEZONE_CHANGED', 'LOCALE_CHANGED']) expect(receiver).toContain(`android.intent.action.${a}`);
    for (const a of ['BOOT_COMPLETED', 'MY_PACKAGE_REPLACED', 'TIME_CHANGED', 'TIMEZONE_CHANGED', 'LOCALE_CHANGED']) expect(java).toContain(`Intent.ACTION_${a}`);
    expect(java).toContain('EXTRA_OPEN_TAB, "panjika"');
  });

  it('never wakes a sleeping phone with its alarm and asks for no permission', () => {
    expect(java).toContain('AlarmManager.RTC,');
    expect(java).not.toMatch(/RTC_WAKEUP|AllowWhileIdle|setAlarmClock|requestPermission/);
    expect(java).toContain('canScheduleExactAlarms()');
    expect(Number(/updatePeriodMillis="(\d+)"/.exec(read('native/android/res/xml/dj_widget_info.xml'))![1])).toBeGreaterThanOrEqual(6 * 3600000);
  });

  it('uses only views, ids, colours and words that exist, and every folder is copied', () => {
    const res = path.resolve(__dirname, '../../native/android/res');
    const layouts = fs.readdirSync(path.join(res, 'layout')).filter((f) => f.startsWith('dj_widget'));
    expect(layouts).toHaveLength(8);
    const allowed = new Set(['FrameLayout', 'LinearLayout', 'TextView', 'ImageView']); // what a widget may hold
    const values = read('native/android/res/values/dj_widget.xml') + setup;
    const ids = new Set<string>();
    for (const f of layouts) {
      const xml = read(`native/android/res/layout/${f}`);
      expect(java).toContain(`R.layout.${f.replace('.xml', '')}`);
      for (const m of xml.matchAll(/<([A-Za-z]\w*)[\s>]/g)) expect(allowed.has(m[1]), `${f}: ${m[1]}`).toBe(true);
      for (const m of xml.matchAll(/@\+id\/(\w+)/g)) ids.add(m[1]);
      for (const m of xml.matchAll(/@(color|string)\/(\w+)/g)) expect(values, m[2]).toContain(`<${m[1]} name="${m[2]}"`);
      for (const m of xml.matchAll(/@drawable\/(\w+)/g)) expect(fs.existsSync(path.join(res, 'drawable', `${m[1]}.xml`)), m[1]).toBe(true);
      for (const id of f === 'dj_widget_note.xml' ? ['dj_w_note'] : f === 'dj_widget_mini.xml' ? ['dj_w_tithi', 'dj_w_rahu', 'dj_w_rahu_label'] : ['dj_w_tithi', 'dj_w_until', 'dj_w_rahu', 'dj_w_rahu_label']) expect(xml, `${f} ${id}`).toContain(`@+id/${id}"`);
    }
    for (const m of java.matchAll(/R\.id\.(\w+)/g)) expect(ids.has(m[1]), m[1]).toBe(true);
    for (const dir of fs.readdirSync(res)) expect(setup).toContain(`'res/${dir}'`);
    const names = (f: string) => [...read(f).matchAll(/<string name="(\w+)"/g)].map((m) => m[1]).sort();
    expect(names('native/android/res/values-hi/dj_widget.xml')).toEqual(names('native/android/res/values-or/dj_widget.xml'));
    for (const n of names('native/android/res/values/dj_widget.xml')) expect(names('native/android/res/values-hi/dj_widget.xml')).toContain(n);
  });
});

describe('home screen widget: small sizes', () => {
  it('take less round corners, so the last letter stays inside', () => {
    for (const l of ['mini', 'stack', 'tiny', 'square']) {
      const xml = read(`native/android/res/layout/dj_widget_${l}.xml`);
      for (const part of ['fill', 'glow', 'edge']) {
        expect(xml).toContain(`@drawable/dj_w_${part}_small"`);
        expect(read(`native/android/res/drawable/dj_w_${part}_small.xml`)).toContain('android:radius="14dp"');
      }
    }
  });
});
