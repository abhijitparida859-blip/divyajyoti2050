// Panchang page, final audit (13 Dec 2026): vrat dates, Odia solar dates, Lagna table and the
// topic screens. Dates are the ones published for New Delhi 2026 (Drik Panchang) and in Odia panjis.
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { calculateSiderealLongitudes } from '../core/astronomy/ephemeris';
import { istInstantFromTotalMinutes } from '../core/astronomy/istTime';
import { extraVratsOf, monthlyVratsOf, type MonthlyVratId } from '../core/panjika/monthlyVrats';
import { timeRange } from '../core/ui/timeRange';
import { GOWRI_DAY, GOWRI_NIGHT, calculateTamilNallaNeram } from '../core/panjika/regionalCalendars';
import { buildChoghadiyaClock } from '../components/home/choghadiyaClock';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { litMoonPath, sunArcPoint, SunDayArc } from '../components/home/SunMoonPicture';
import { FestivalVratList, parvaDayAt } from '../components/home/FestivalVratList';
import { PanjikaRulesCard, PanjikaShubhAshubhCard, buildAllTimings, buildShubhAshubhItems } from '../components/panjika/PanjikaTodayCards';

const DELHI = [28.6356, 77.2246] as const;
const PURI = [19.8135, 85.8312] as const;

const PUBLISHED_2026: Partial<Record<MonthlyVratId, string>> = {
  pradosh:
    '01-01 01-16 01-30 02-14 03-01 03-16 03-30 04-15 04-28 05-14 05-28 06-12 06-27 07-12 07-26 08-10 08-25 09-08 09-24 10-08 10-23 11-06 11-22 12-06 12-21',
  sankashti: '01-06 02-05 03-06 04-05 05-05 06-03 07-03 08-02 08-31 09-29 10-29 11-27 12-26',
  // 15 Feb is Maha Shivaratri, a festival of its own
  masik_shivaratri: '01-16 03-17 04-15 05-15 06-13 07-12 08-11 09-09 10-08 11-07 12-07',
  ekadashi:
    '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
};

describe('Monthly vrats', () => {
  it('fall on the published dates of 2026 (New Delhi)', () => {
    const got: Record<string, string[]> = {};
    for (let i = 0; i < 365; i++) {
      const d = calculateOdiaCalendarDay(new Date(2026, 0, 1 + i), ...DELHI, 'north_vikram', 'Delhi');
      for (const v of monthlyVratsOf(d, ...DELHI)) (got[v.id] ??= []).push(d.dateStr.slice(5));
      // the list never names the same vrat twice on one day
      const names = [...d.festivals.map((f) => f.nameEn), ...extraVratsOf(d, ...DELHI).map((v) => v.name.en)];
      expect(names.filter((n) => /ekadashi/i.test(n)).length, d.dateStr).toBeLessThanOrEqual(1);
    }
    for (const [id, dates] of Object.entries(PUBLISHED_2026)) expect(got[id], id).toEqual(dates!.split(' '));
    expect(got.purnima.length).toBe(13);
    expect(got.amavasya.length).toBe(12);
  }, 60000);

  it('Pradosh takes the name of its weekday and Sankashti carries the moonrise', () => {
    const at = (m: number, d: number) => monthlyVratsOf(calculateOdiaCalendarDay(new Date(2026, m - 1, d), ...DELHI, 'north_vikram', 'Delhi'), ...DELHI);
    expect(at(12, 21).find((v) => v.id === 'pradosh')?.name.hi).toBe('सोम प्रदोष व्रत');
    expect(at(2, 14).find((v) => v.id === 'pradosh')?.name.hi).toBe('शनि प्रदोष व्रत');
    expect(at(12, 26).find((v) => v.id === 'sankashti')?.moonrise).toMatch(/^\d{2}:\d{2} PM$/);
  });
});

describe('Odia solar date and Lagna table', () => {
  it('the civil day of the transit is day 1 of the Odia solar month', () => {
    const cases: [number, number, number, string, number][] = [
      [2025, 4, 13, 'chaitra', 31],
      [2025, 4, 14, 'baisakha', 1],
      [2025, 5, 14, 'baisakha', 31],
      [2025, 5, 15, 'jyestha', 1],
      [2026, 12, 13, 'margasira', 28],
      [2026, 12, 15, 'margasira', 30],
      [2026, 12, 16, 'pausha', 1],
    ];
    for (const [y, m, d, month, day] of cases) {
      const r = calculateOdiaCalendarDay(new Date(y, m - 1, d), ...PURI);
      expect(`${r.odiaSolarMonth.id} ${r.odiaSolarDay}`, `${d}/${m}/${y}`).toBe(`${month} ${day}`);
    }
  });

  it('the first Lagna of the day is the sign of the Sun (it is rising)', () => {
    for (let m = 0; m < 12; m++) {
      const day = calculateOdiaCalendarDay(new Date(2026, m, 1), ...PURI); // the Sun is mid-sign on the 1st
      const first = day.dailyLagnas![0];
      const sun = calculateSiderealLongitudes(istInstantFromTotalMinutes({ year: 2026, month: m, day: 1 }, first.startMinutes)).sun;
      expect(first.rashiIdx, `month ${m + 1}`).toBe(Math.floor(sun / 30));
    }
  });
});

describe('Day tables', () => {
  it('Tamil Gowri table: published good parts of Sunday 13 Dec 2026, Chennai', () => {
    const sunday = calculateTamilNallaNeram(0, 6 * 60 + 22, 17 * 60 + 45);
    expect(sunday.gowriDay.map((x) => x.id)).toEqual(['uthi', 'amirdha', 'laabam', 'sugam']);
    const published = ['6:22', '7:47', '10:38', '13:28'].map((t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]));
    sunday.gowriDay.forEach((x, i) => expect(Math.abs(x.startMin - published[i])).toBeLessThanOrEqual(2));
    for (const row of [...GOWRI_DAY, ...GOWRI_NIGHT]) expect(row).toHaveLength(8);
  });

  it('Choghadiya edges are full minutes, so they match Rahu Kaal and Yamagandam', () => {
    const panjika = calculatePanjika(new Date(2026, 11, 13), 20.2644, 86.1717);
    const clock = buildChoghadiyaClock({ panjika, tomorrowSunrise: '06:13 AM', yesterdaySunset: '05:06 PM', selectedDate: '2026-12-13', now: new Date(Date.UTC(2300, 0, 1)) });
    expect(clock.daySlots).toHaveLength(8);
    for (const x of [...clock.daySlots, ...clock.nightSlots]) expect(x.start.getTime() % 60000).toBe(0);
    clock.daySlots.slice(1).forEach((x, i) => expect(x.start.getTime()).toBe(clock.daySlots[i].end.getTime()));
  });
});

describe('Panchang screens', () => {
  const day = calculateOdiaCalendarDay(new Date(2026, 11, 19), ...PURI); // Saturday: two Kala Belas
  const formatTime = (s: string) => s;
  const items = buildShubhAshubhItems({ language: 'en', adv: day.advanceMuhurtas, mu: day.panjika.muhurtas, isAbhijitAuspicious: true, formatTime });

  it('good & bad times: all windows in clock order, Odia belas only in Odisha', () => {
    const all = buildAllTimings({ items, language: 'en', adv: day.advanceMuhurtas, isOdishaState: true, formatTime });
    expect(all.map((t) => t.key)).toEqual(expect.arrayContaining(['brahma', 'abhijit', 'rahu', 'godhuli', 'kalabela', 'kalabela2', 'varabela']));
    const starts = all.map((t) => t.startMin!);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    const other = buildAllTimings({ items, language: 'en', adv: day.advanceMuhurtas, isOdishaState: false, formatTime });
    expect(other.some((t) => /bela/.test(t.key))).toBe(false);
  });

  it('offers tomorrow only when every time of today is over', () => {
    const card = (now: number) =>
      renderToStaticMarkup(
        <PanjikaShubhAshubhCard language="en" formatNumber={String} items={items} isViewingToday nowIstMinutes={now} onNextDay={() => {}} />
      );
    expect(card(1300)).toContain('panjika-shubh-next-day');
    expect(card(600)).not.toContain('panjika-shubh-next-day');
  });

  it('festival list names festivals and vrats of the day, with filters', () => {
    const base = { year: 2026, month: 11, day: 13 };
    const at = (offset: number) => parvaDayAt({ base, offset, latitude: PURI[0], longitude: PURI[1], editionId: 'srimandir', stateEn: 'Odisha' });
    expect(at(0)).toBeNull();
    expect(at(7)?.entries.map((e) => e.id)).toContain('ekadashi');
    expect(at(8)?.entries[0]).toMatchObject({ id: 'pradosh', isVrat: true, isFestival: false });
    const html = renderToStaticMarkup(
      <I18nProvider>
        <FestivalVratList latitude={PURI[0]} longitude={PURI[1]} selectedDate="2026-12-13" stateEn="Odisha" />
      </I18nProvider>
    );
    for (const id of ['festivals-filter-all', 'festivals-filter-fest', 'festivals-filter-vrat', 'upcoming-festival-2026-12-20']) expect(html).toContain(id);
  });

  it('rules card shows only the rules that apply', () => {
    const html = renderToStaticMarkup(<PanjikaRulesCard language="hi" rules={[{ key: 'bhadra', label: 'भद्रा', value: 'x' }]} />);
    expect(html).toContain('panjika-rule-bhadra');
    expect(html).not.toContain('panjika-rule-vrat');
    expect(renderToStaticMarkup(<PanjikaRulesCard language="hi" rules={[]} />)).toBe('');
  });

  it('Sun and Moon picture follows the clock and the phase', () => {
    expect(sunArcPoint(0.5).y).toBeLessThan(sunArcPoint(0.1).y);
    const arc = (now: number | null) => renderToStaticMarkup(<SunDayArc sunriseMin={372} sunsetMin={1027} nowMin={now} riseLabel="a" setLabel="b" ariaLabel="c" />);
    expect(arc(700)).toContain('data-day="day"');
    expect(arc(1200)).toContain('data-day="night"');
    expect(arc(null)).toContain('data-day="day"');
    // half Moon: straight terminator; waxing and waning are mirror images
    expect(litMoonPath(27, 0.5, true)).toContain('A0.00 27');
    expect(litMoonPath(27, 0.2, true)).not.toBe(litMoonPath(27, 0.2, false));
  });

  it('a shared day part is written once', () => {
    expect(timeRange('०५:०७ सायं', '०६:४५ सायं')).toBe('०५:०७ – ०६:४५ सायं');
    expect(timeRange('11:18 AM', '12:01 PM')).toBe('11:18 AM – 12:01 PM');
  });
});
