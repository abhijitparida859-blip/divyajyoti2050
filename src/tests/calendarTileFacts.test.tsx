// The live line under each Calendar tile and the Moon in every date box.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { inDays, nextEclipseHere, nextFromMonths } from '../components/calendar/calendarTileFacts';
import { buildMonth, monthIndex, type CalendarPlace } from '../components/calendar/calendarShared';
import { CalendarMonthPage } from '../components/calendar/CalendarMonthPage';
import { I18nProvider } from '../localization/i18n';

const puri: CalendarPlace = { lat: 19.8135, lon: 85.8312, editionId: 'kohinoor', stateEn: 'Odisha' };
const same = (v: number | string) => String(v);
const dec = buildMonth(puri, monthIndex(2026, 11));
const jan = buildMonth(puri, monthIndex(2027, 0));

describe('Calendar tiles', () => {
  it('names the next festival from today on, never a past one', () => {
    expect(nextFromMonths([dec, jan], new Date(2026, 11, 25), 'en', same).year).toMatch(/Christmas.*today$/);
    const late = nextFromMonths([dec, jan], new Date(2026, 11, 31), 'en', same).year;
    expect(late).toMatch(/New Year.*tomorrow$/);
  });

  it('the next ceremony day is one of the Calendar’s own days and not before today', () => {
    const today = new Date(2026, 11, 22);
    const line = nextFromMonths([dec, jan], today, 'en', same).muhurta!;
    const first = [...dec.muhurtas, ...jan.muhurtas].filter((m) => m.date >= today).sort((a, b) => a.date.getTime() - b.date.getTime())[0];
    expect(line).toContain(`${first.date.getDate()} `);
    expect(line.startsWith(first.typeEn)).toBe(true);
  });

  it('says nothing while a month is still being worked out', () => {
    expect(nextFromMonths([undefined, jan], new Date(2026, 11, 22), 'en', same)).toEqual({});
  });

  it('the next eclipse is one seen from the place', () => {
    const e = nextEclipseHere(puri, new Date(2026, 11, 22))!;
    expect([e.type, e.date.getFullYear(), e.date.getMonth(), e.date.getDate()]).toEqual(['solar', 2027, 7, 2]);
  });

  it('counts days in three languages', () => {
    expect(inDays(0, 'hi', same)).toBe('आज');
    expect(inDays(1, 'or', same)).toBe('ଆସନ୍ତାକାଲି');
    expect(inDays(5, 'en', same)).toBe('in 5 days');
  });

  it('every date box shows the Moon of its Tithi', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <CalendarMonthPage index={dec.index} data={dec} isOdisha stateEn="Odisha" filter="all" selectedDay={0} todayDay={0} onSelect={() => {}} live />
      </I18nProvider>
    );
    const moons = [...html.matchAll(/data-moon-tithi="(\d+)"/g)].map((m) => Number(m[1]));
    expect(moons).toEqual(dec.days.map((d) => d.panjika.tithi.number));
  });
});
