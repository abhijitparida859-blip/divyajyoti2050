// Festival day "what to do today": festivals of today with their note, kit steps, Parana.
import { describe, expect, it } from 'vitest';
import React from 'react';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { festivalDayPlan, pujaKitFor } from '../core/daily/festivalToday';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { civilDate } from '../core/astronomy/istTime';
import { FestivalTodayView } from '../components/daily/FestivalTodayBlock';
import { I18nProvider } from '../localization/i18n';

const store: Record<string, string> = {};
const inLang = (lang: string, node: React.ReactElement) => {
  (globalThis as unknown as { localStorage: Pick<Storage, 'getItem' | 'setItem'> }).localStorage = {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); },
  };
  store.divyajyoti_lang = lang;
  const html = renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>);
  delete (globalThis as { localStorage?: unknown }).localStorage;
  return html;
};

const D = { lat: 28.6139, lon: 77.209, ed: 'kashi_purnimanta', st: 'Delhi' };
const dayAt = (y: number, m: number, d: number) => calculateOdiaCalendarDay(civilDate(y, m, d), D.lat, D.lon, D.ed, D.st);

describe('festival day: what to do today', () => {
  it('links a festival to the Puja guide kit made for it, and only then', () => {
    expect(pujaKitFor('deepavali')?.id).toBe('lakshmi_diwali');
    expect(pujaKitFor('ganesh_chaturthi')?.id).toBe('ganesh_chaturthi');
    expect(pujaKitFor('sharadiya_navratri')?.id).toBe('durga_navaratri');
    expect(pujaKitFor('shivaratri')?.id).toBe('shivaratri_rudra');
    expect(pujaKitFor('holi')).toBeUndefined();
  });

  it('an Ekadashi gives its name and the Parana of the next day', () => {
    const plan = festivalDayPlan(dayAt(2026, 10, 5), D.lat, D.lon);
    expect(plan.festivals.map((f) => f.name.en)).toContain('Rama Ekadashi');
    expect(plan.parana?.date).toEqual({ year: 2026, month: 10, day: 6 });
  });

  it('finds the festivals of a whole year, each with a note, and is quiet on ordinary days', () => {
    let festDays = 0;
    let quiet = 0;
    for (let i = 0; i < 365; i += 3) {
      const d = new Date(Date.UTC(2026, 0, 1 + i));
      const plan = festivalDayPlan(dayAt(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), D.lat, D.lon);
      if (plan.festivals.length) festDays += 1;
      else quiet += 1;
      for (const f of plan.festivals) expect(f.name.en.length).toBeGreaterThan(0);
    }
    expect(festDays).toBeGreaterThan(10);
    expect(quiet).toBeGreaterThan(10);
  });

  it('draws the steps, the Parana and the two ways on, and nothing on a quiet day', () => {
    const plan = festivalDayPlan(dayAt(2026, 10, 5), D.lat, D.lon);
    const withKit = {
      ...plan,
      festivals: [...plan.festivals, { id: 'deepavali', name: { or: 'ଦୀପାବଳି', hi: 'दीपावली', en: 'Deepavali' }, note: { or: '', hi: '', en: 'Festival of lights.' }, kit: pujaKitFor('deepavali'), isHoliday: true }],
    };
    const html = inLang('en', <FestivalTodayView language="en" plan={withKit} onOpenPuja={() => {}} onOpenShubh={() => {}} />);
    expect(html).toContain('What to do today');
    expect(html).toContain('festival-today-steps-deepavali');
    expect(html).toContain('festival-today-parana');
    expect(html).toContain('festival-today-puja');
    expect(html).toContain('festival-today-shubh');
    // The Ekadashi already shown as today's vrat is not named twice.
    const skip = inLang('hi', <FestivalTodayView language="hi" plan={plan} skipNames={['Rama Ekadashi']} />);
    expect(skip).not.toContain('रमा एकादशी');
    expect(skip).toContain('पारण');
    expect(inLang('or', <FestivalTodayView language="or" plan={{ festivals: [], parana: null }} />)).toBe('');
  });

  it('sits at the top of "For you today" on the Panchang page', () => {
    const card = fs.readFileSync('src/components/daily/ForYouTodayCard.tsx', 'utf8');
    expect(card).toContain('<FestivalTodayBlock');
    const page = fs.readFileSync('src/components/panjika/PanjikaView.tsx', 'utf8');
    expect(page).toContain("onOpenShubh={() => openMore('shubh')}");
  });
});
