// Home screen widget: the days the app sends to the phone, and the Android wiring.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { buildWidgetPayload, widgetBridge, WIDGET_DAYS, type WidgetWords } from '../core/widget/homeWidget';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { civilDate } from '../core/astronomy/istTime';

const words: WidgetWords = {
  tTithiFromKey: (k) => `T:${k}`,
  tNakshatra: (k) => `N:${k}`,
  formatTime: (s) => s,
  formatNumber: (n) => String(n),
};
const delhi = { lat: 28.6139, lon: 77.209, stateEn: 'Delhi', editionId: 'kashi_purnimanta', name: { or: 'ଦିଲ୍ଲୀ', hi: 'दिल्ली', en: 'New Delhi' } };

describe('home screen widget', () => {
  it('sends today and the coming days, all from the calendar engine', () => {
    const p = buildWidgetPayload(delhi, { year: 2026, month: 10, day: 5 }, 'en', words);
    expect(p.days).toHaveLength(WIDGET_DAYS);
    expect(p.days.map((d) => d.date)).toEqual(['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']);
    const day = calculateOdiaCalendarDay(civilDate(2026, 10, 5), delhi.lat, delhi.lon, delhi.editionId, delhi.stateEn);
    const first = p.days[0];
    expect(first.head).toBe('Thursday, 5 November');
    expect(first.tithi).toContain(`T:${day.panjika.tithi.nameKey}`);
    expect(first.nakshatra).toBe(`Nakshatra: N:${day.panjika.nakshatra.nameKey}`);
    expect(first.sun).toBe(`Sunrise ${day.panjika.sunrise} · Sunset ${day.panjika.sunset}`);
    expect(first.rahu).toContain('Rahu Kaal');
    expect(p.place).toBe('New Delhi');
  });

  it('names the festival of the day and speaks the chosen language', () => {
    const en = buildWidgetPayload(delhi, { year: 2026, month: 10, day: 5 }, 'en', words, 1);
    expect(en.days[0].fest).toContain('Rama Ekadashi');
    const hi = buildWidgetPayload(delhi, { year: 2026, month: 10, day: 5 }, 'hi', words, 1);
    expect(hi.days[0].head).toContain('गुरुवार');
    expect(hi.title).toBe('दिव्यज्योति पंचांग');
    const or = buildWidgetPayload(delhi, { year: 2026, month: 10, day: 5 }, 'or', words, 1);
    expect(or.days[0].sun).toContain('ସୂର୍ଯ୍ୟୋଦୟ');
    expect(or.stale).toContain('ଆପ୍');
  });

  it('only talks to the phone inside the Android app', () => {
    expect(widgetBridge({})).toBeNull();
    expect(widgetBridge({ AndroidWidgetBridge: { setDays: () => true } })).not.toBeNull();
  });

  it('is wired into the Android app', () => {
    const setup = fs.readFileSync('setup_android.cjs', 'utf8');
    expect(setup).toContain('android:name=".PanchangWidget"');
    expect(setup).toContain('@xml/dj_widget_info');
    expect(setup).toContain('new AndroidWidgetBridge(), "AndroidWidgetBridge"');
    expect(setup).toContain('dj_widget_description');
    const java = fs.readFileSync('native/android/java/PanchangWidget.java', 'utf8');
    expect(java).toContain('AlarmManager.RTC'); // inexact, no exact-alarm permission
    expect(fs.existsSync('native/android/res/layout/dj_widget.xml')).toBe(true);
    const app = fs.readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('useHomeWidgetSync(language');
  });
});
