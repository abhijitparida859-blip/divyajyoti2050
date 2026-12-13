import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import { saveUserLocation } from '../core/geo/mobileLocationService';
import { calculateOdiaCalendarDay, type OdishaCityLocation } from '../core/panjika/odia_calendar_engine';
import { civilDate } from '../core/astronomy/istTime';

// Final Panchang page (Dec 2026): every State/UT × every UI language must render the whole page
// (all 5 sections stack in SSR) with real computed data — no NaN / undefined / broken text,
// no Odisha-only leakage outside Odisha, and the full 24 Hora + 12 Lagna tables.

const ODIA_RE = /[଀-୿]/;
const BROKEN_RE = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]|\bnull\b/;
const ODISHA_ONLY = ['Kalia Panjika', 'Kohinoor Press', 'Gajapati', 'ରତ୍ନସିଂହାସନ', 'କୋହିନୂର'];

const PREFERRED: Record<string, string> = {
  Odisha: 'Puri',
  Rajasthan: 'Jaipur',
  Maharashtra: 'Mumbai',
  'Tamil Nadu': 'Chennai',
  Kerala: 'Thiruvananthapuram',
  'West Bengal': 'Kolkata',
  'Uttar Pradesh': 'Varanasi',
  Gujarat: 'Ahmedabad',
  Karnataka: 'Bengaluru Urban',
  Telangana: 'Hyderabad',
  Punjab: 'Amritsar',
  Bihar: 'Patna',
  Delhi: 'New Delhi',
};

function locationFor(stateEn: string): OdishaCityLocation {
  const districts = OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn];
  const d = districts.find((x) => x.en === PREFERRED[stateEn]) || districts[0];
  return {
    id: `dist_${stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${d.en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    nameOr: d.or,
    nameHi: d.hi,
    nameEn: d.en,
    lat: d.lat,
    lon: d.lon,
    districtOr: d.or,
    stateEn,
  };
}

describe('Final Panchang page — all 36 States/UTs × OR/HI/EN', () => {
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };
  });

  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
  });

  const STATES = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).sort();

  it('covers exactly 36 States/UTs', () => {
    expect(STATES).toHaveLength(36);
  });

  for (const stateEn of STATES) {
    it(`${stateEn}: full page renders cleanly in OR/HI/EN with 24 horas, 12 lagnas and the rules card`, () => {
      const loc = locationFor(stateEn);
      saveUserLocation(loc);
      for (const lang of ['or', 'hi', 'en'] as const) {
        localStorage.setItem('divyajyoti_lang', lang);
        const html = renderToStaticMarkup(
          <I18nProvider>
            <PanjikaView />
          </I18nProvider>
        );
        const visible = html.replace(/<[^>]+>/g, ' ');
        const tag = `${stateEn} (${lang})`;
        // The page really is computed for this State's city (hero shows the place)
        const placeName = lang === 'or' ? loc.nameOr : lang === 'hi' ? loc.nameHi : loc.nameEn;
        expect(visible, `${tag} does not show ${placeName}`).toContain(placeName);

        const broken = visible.match(BROKEN_RE);
        expect(broken, `${tag} shows broken text near "${broken ? visible.slice(Math.max(0, broken.index! - 60), broken.index! + 40) : ''}"`).toBeNull();

        for (const id of ['panjika-hero-card', 'panjika-shubh-ashubh-card', 'panjika-rules-card', 'panjika-book-card', 'dcc-kalachakra-card', 'choghadiya-card', 'panjika-hora-card', 'panjika-lagna-card', 'panjika-daily-rashi-pulse', 'moon-orb-card', 'graha-observatory-section', 'panjika-ui-disclaimer']) {
          expect(html, `${tag} is missing ${id}`).toContain(`data-testid="${id}"`);
        }
        // Glossy cards + twinkling stars in the empty space beside card titles
        expect(html.match(/\bdj-gloss\b/g)?.length ?? 0, `${tag} gloss cards`).toBeGreaterThanOrEqual(8);
        expect(html.match(/data-dj-decor="twinkle"/g)?.length ?? 0, `${tag} stars`).toBeGreaterThanOrEqual(6);
        expect(html.match(/data-testid="panjika-hora-row-\d+"/g)?.length, `${tag} hora rows`).toBe(24);
        expect([12, 13, 14], `${tag} lagna rows`).toContain(html.match(/data-testid="panjika-lagna-row-\d+"/g)?.length);

        if (stateEn !== 'Odisha') {
          for (const bad of ODISHA_ONLY) {
            expect(visible, `${tag} leaked Odisha-only text "${bad}"`).not.toContain(bad);
          }
          if (lang !== 'or') {
            const m = visible.match(ODIA_RE);
            expect(m, `${tag} shows Odia script near "${m ? visible.slice(Math.max(0, m.index! - 40), m.index! + 30) : ''}"`).toBeNull();
          }
        }
      }
    });
  }
});

describe('Festival day rules checked against published dates', () => {
  const festivalDays = (id: string, stateEn: string, lat: number, lon: number, ed: string, y: number, m0: number, from: number, to: number) => {
    const days: number[] = [];
    for (let d = from; d <= to; d++) {
      const info = calculateOdiaCalendarDay(civilDate(y, m0, d), lat, lon, ed, stateEn);
      if (info.festivals.some((f) => f.id === id)) days.push(d);
    }
    return days;
  };

  it('Dussehra follows the Aparahna-vyapini Dashami outside Bengal (2024-10-12, 2025-10-02, 2026-10-20, 2027-10-09)', () => {
    expect(festivalDays('vijaya_dashami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2024, 9, 8, 16)).toEqual([12]);
    expect(festivalDays('vijaya_dashami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2025, 9, 1, 5)).toEqual([2]);
    expect(festivalDays('vijaya_dashami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2026, 9, 17, 24)).toEqual([20]);
    expect(festivalDays('vijaya_dashami', 'Maharashtra', 19.076, 72.8777, 'amanta_west_south', 2026, 9, 17, 24)).toEqual([20]);
    expect(festivalDays('vijaya_dashami', 'Tamil Nadu', 13.0827, 80.2707, 'tamil_thirukanitha', 2026, 9, 17, 24)).toEqual([20]);
    expect(festivalDays('vijaya_dashami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2027, 9, 5, 13)).toEqual([9]);
  });

  it('regional Vijayadashami: Mysuru (2024-10-12, 2026-10-21), Kerala Vidyarambham (2024-10-13, 2026-10-21), Kullu Dussehra opens 2026-10-21', () => {
    expect(festivalDays('vijaya_dashami', 'Karnataka', 12.2958, 76.6394, 'amanta_west_south', 2024, 9, 8, 16)).toEqual([12]);
    expect(festivalDays('vijaya_dashami', 'Karnataka', 12.2958, 76.6394, 'amanta_west_south', 2026, 9, 17, 24)).toEqual([21]);
    expect(festivalDays('vijaya_dashami', 'Kerala', 8.5241, 76.9366, 'kerala_kollavarsham', 2024, 9, 8, 16)).toEqual([13]);
    expect(festivalDays('vijaya_dashami', 'Kerala', 8.5241, 76.9366, 'kerala_kollavarsham', 2026, 9, 17, 24)).toEqual([21]);
    expect(festivalDays('vijaya_dashami', 'Himachal Pradesh', 31.1048, 77.1734, 'kashi_purnimanta', 2026, 9, 17, 24)).toEqual([20]);
    expect(festivalDays('kullu_dussehra', 'Himachal Pradesh', 31.9579, 77.1095, 'kashi_purnimanta', 2026, 9, 17, 24)).toEqual([21]);
  });

  it('Maha Navami / Ayudha Puja: Aparahna Navami outside the Durga Puja states (Delhi & TN 2024-10-11, 2026-10-19)', () => {
    expect(festivalDays('maha_navami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2024, 9, 8, 16)).toEqual([11]);
    expect(festivalDays('maha_navami', 'Delhi', 28.6139, 77.209, 'kashi_purnimanta', 2026, 9, 16, 23)).toEqual([19]);
    expect(festivalDays('maha_navami', 'Tamil Nadu', 13.0827, 80.2707, 'tamil_thirukanitha', 2024, 9, 8, 16)).toEqual([11]);
    expect(festivalDays('maha_navami', 'Tamil Nadu', 13.0827, 80.2707, 'tamil_thirukanitha', 2026, 9, 16, 23)).toEqual([19]);
    expect(festivalDays('maha_navami', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2026, 9, 16, 23)).toEqual([20]);
  });

  it('Bengal Bijoya Dashami keeps the Udaya Dashami (2024-10-13, 2026-10-21, 2027-10-10)', () => {
    expect(festivalDays('vijaya_dashami', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2024, 9, 8, 16)).toEqual([13]);
    expect(festivalDays('vijaya_dashami', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2026, 9, 17, 24)).toEqual([21]);
    expect(festivalDays('vijaya_dashami', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2027, 9, 5, 13)).toEqual([10]);
  });

  it('Maha Shashthi is the Udaya Shashthi, first day when it touches two sunrises (2024-10-09, 2025-09-28, 2026-10-16)', () => {
    expect(festivalDays('maha_sasthi', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2024, 9, 5, 12)).toEqual([9]);
    expect(festivalDays('maha_sasthi', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2025, 8, 24, 30)).toEqual([28]);
    expect(festivalDays('maha_sasthi', 'West Bengal', 22.5726, 88.3639, 'drik_all_india', 2026, 9, 13, 19)).toEqual([16]);
    expect(festivalDays('maha_sasthi', 'Odisha', 19.8135, 85.8312, 'kohinoor', 2026, 9, 13, 19)).toEqual([16]);
  });
});
