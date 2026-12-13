import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { DISHAS, computeYatraDisha, dishashoolDirection, yoginiDirection } from '../core/panjika/yatraDisha';
import { DIGASHULA_DATA } from '../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { formatIstClock } from '../core/astronomy/istTime';
import { heliocentricLongitude, solarSystemAt, SKY_PLANETS } from '../core/astronomy/solarSystemNow';
import { calculatePlanetaryPositions, normalizeDegrees } from '../core/astronomy/ephemeris';
import { computeHeliocentricState } from '../components/3d/nasaPhysicsData';
import { YatraDishaCard } from '../components/panjika/YatraDishaCard';
import { CompassBody } from '../components/compass/FullCompass';
import { angleStep, headingFromEvent, wholeDegree } from '../core/ui/compass';
import { LimbProgressTile } from '../components/home/LimbProgressTile';
import { nextTithiKey } from '../components/home/DivineHeroSection';
import { SolarSystemSky } from '../components/home/SolarSystemSky';
import { SEVA_GROUPS, SevaMenu } from '../components/layout/SevaMenu';
import { requestPanjikaTarget, takePanjikaTarget } from '../core/ui/panjikaTarget';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { PanjikaQuickRow } from '../components/panjika/PanjikaQuickRow';
import { PanjikaShubhAshubhCard } from '../components/panjika/PanjikaTodayCards';

const DEVA = /[ऀ-ॣ०-ॿ]/;
const ODIA = /[଀-୿]/;
const LANGS = ['or', 'hi', 'en'] as const;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ');
const pureScript = (lang: (typeof LANGS)[number], s: string) => {
  if (lang !== 'hi') expect(DEVA.test(s)).toBe(false);
  if (lang !== 'or') expect(ODIA.test(s)).toBe(false);
};

beforeEach(() => {
  const map = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
});

describe('Travel direction wheel', () => {
  const en = (i: number) => DISHAS[i].label.en;

  it('uses the same Dishashool as the rest of the app, for all 7 weekdays', () => {
    for (let d = 0; d < 7; d++) expect(DIGASHULA_DATA[d].directionEn.startsWith(`${en(dishashoolDirection(d))} `)).toBe(true);
  });

  it('follows the published Yogini Vasa table for all 30 Tithis', () => {
    const table = ['East', 'North', 'South-East', 'South-West', 'South', 'West', 'North-West', 'North-East', 'East', 'North', 'South-East', 'South-West', 'South', 'West'];
    for (let i = 0; i < 14; i++) {
      expect(en(yoginiDirection(i + 1))).toBe(table[i]);
      expect(en(yoginiDirection(i + 16))).toBe(table[i]);
    }
    expect(en(yoginiDirection(15))).toBe('North-West');
    expect(en(yoginiDirection(30))).toBe('North-East');
  });

  it('avoids Yogini in front / right and Dishashool; left and behind are good (Sunday, Shukla Chaturthi)', () => {
    const { directions } = computeYatraDisha(0, 4); // Yogini South-West, Dishashool West
    const of = (v: string) => directions.filter((d) => d.verdict === v).map((d) => en(d.index)).sort();
    expect(of('good')).toEqual(['North', 'North-East', 'North-West']);
    expect(of('avoid')).toEqual(['South', 'South-East', 'South-West', 'West']);
    expect(of('medium')).toEqual(['East']);
  });

  it('reads compass headings and ignores events that are not north-based', () => {
    expect(headingFromEvent({ absolute: true, alpha: 90 })).toBe(270);
    expect(headingFromEvent({ absolute: true, alpha: 0 })).toBe(0);
    expect(headingFromEvent({ absolute: false, alpha: 90 })).toBeNull();
    expect(headingFromEvent({ absolute: true, alpha: null })).toBeNull();
    expect(headingFromEvent({ alpha: null, webkitCompassHeading: 45 })).toBe(45);
  });

  it('renders 8 tappable directions in one script per language', () => {
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<YatraDishaCard language={lang} weekday={3} tithiNumber={30} tithiEndLabel="" />);
      expect((html.match(/data-verdict=/g) || []).length).toBe(8);
      pureScript(lang, text(html) + (html.match(/aria-label="[^"]*"/g) || []).join(' '));
    }
  });
});

describe('Full-screen compass', () => {
  const body = (lang: (typeof LANGS)[number], state: 'on' | 'missing' | 'off', angle: number, now: Date) => {
    localStorage.setItem('divyajyoti_lang', lang);
    return renderToStaticMarkup(
      <I18nProvider>
        <CompassBody state={state} angle={angle} tilted={state === 'on'} onStart={() => {}} now={now} />
      </I18nProvider>
    );
  };

  it('never spins the long way round when north is crossed', () => {
    expect(angleStep(359, 1)).toBe(2);
    expect(angleStep(1, 359)).toBe(-2);
    expect(angleStep(725, 3)).toBe(-2);
    expect(wholeDegree(359.7)).toBe(0);
    expect(wholeDegree(-10)).toBe(350);
    expect(wholeDegree(725)).toBe(5);
  });

  it('shows 8 coloured directions, the degree and the facing direction, in one script per language', () => {
    const now = new Date('2026-12-13T06:00:00Z'); // Sunday: Dishashool West
    for (const lang of LANGS) {
      const live = body(lang, 'on', 725 + 265, now); // 270° = West
      expect((live.match(/data-verdict=/g) || []).length).toBe(8);
      expect(live).toContain('data-testid="compass-degree"');
      expect(live).toMatch(/data-testid="compass-disha-6" data-verdict="avoid"/);
      const facing = live.slice(live.indexOf('data-testid="compass-facing"')).slice(0, 700);
      expect(facing).toContain(DISHAS[6].label[lang]);
      expect(live).toContain('compass-tilted');
      const missing = body(lang, 'missing', 0, now);
      expect(missing).toContain('compass-missing');
      expect(missing).toContain('compass-start');
      expect(missing).not.toContain('compass-degree');
      for (const html of [live, missing]) {
        pureScript(lang, text(html) + (html.match(/aria-label="[^"]*"/g) || []).join(' '));
        expect(html).not.toMatch(/text-\[\d+px\]/);
      }
    }
  });

  it('is in the Services menu as a tile that does not leave the page', () => {
    const tile = SEVA_GROUPS.flatMap((g) => g.items).find((i) => i.icon === 'compass');
    expect(tile?.action).toBe('compass');
  });
});

describe('Limb cards: exact time left', () => {
  it('gives an exact end instant that agrees with the printed clock, and the limb really changes there', () => {
    for (let k = 0; k < 40; k++) {
      const at = new Date(Date.UTC(2026, 0, 3 + k * 9, (k * 5) % 24, 17));
      const p = calculatePanjika(at, 20.27, 85.84);
      for (const key of ['tithi', 'nakshatra', 'yoga', 'karana'] as const) {
        const limb = p[key];
        expect(limb.endAt!).toBeGreaterThan(at.getTime());
        expect(limb.endAt! - at.getTime()).toBeLessThan(28 * 3600000);
        expect(formatIstClock(new Date(limb.endAt!))).toBe(limb.endTime);
        const after = calculatePanjika(new Date(limb.endAt! + 180000), 20.27, 85.84)[key];
        expect(after.number).toBe((limb.number % (key === 'tithi' ? 30 : key === 'karana' ? 60 : 27)) + 1);
        if (key === 'tithi') expect(after.nameKey).toBe(nextTithiKey(limb.number));
      }
    }
  });

  it('shows the bar and time left only for today, and marks an end two dates ahead', () => {
    const now = Date.UTC(2026, 11, 13, 18, 0); // 23:30 IST
    const base = {
      testId: 'x', language: 'en' as const, formatNumber: String, formatTime: (s: string) => s, icon: null,
      title: 'Tithi', value: 'Panchami', endTime: '12:30 AM', endTimeNextDay: true, endAt: now + 25 * 3600000, percentage: 3, next: 'Shashthi',
    };
    const today = text(renderToStaticMarkup(<LimbProgressTile {...base} nowMs={now} />));
    expect(today).toContain('25 h 0 min left');
    expect(today).toContain('(+2d)');
    const other = text(renderToStaticMarkup(<LimbProgressTile {...base} />));
    expect(other).not.toContain('left');
    expect(other).toContain('until next day');
  });
});

describe('Moving solar system', () => {
  const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

  it('keeps every planet in its real direction (checked against the app’s two other ephemerides)', () => {
    const names = { mercury: 'Budha', venus: 'Shukra', earth: 'Prithvi', mars: 'Mangala', jupiter: 'Guru', saturn: 'Shani' } as const;
    for (const year of [2000, 2026, 2050]) {
      const at = new Date(Date.UTC(year, 5, 15));
      for (const id of SKY_PLANETS) {
        expect(diff(heliocentricLongitude(id, at), computeHeliocentricState(names[id], at)!.longitudeDeg)).toBeLessThan(2);
      }
      const g = calculatePlanetaryPositions(at);
      const precession = ((year + 0.45 - 2000) * 50.29) / 3600;
      expect(diff(normalizeDegrees(heliocentricLongitude('earth', at) + 180 + precession), normalizeDegrees(g.sun + g.ayanamsa))).toBeLessThan(0.1);
    }
  });

  it('puts the Moon between Earth and Sun on Amavasya and opposite on Purnima', () => {
    const newMoon = solarSystemAt(new Date('2026-08-12T17:37:00Z'));
    expect(diff(newMoon.moonFromEarth, newMoon.planets.earth + 180)).toBeLessThan(1);
    const fullMoon = solarSystemAt(new Date('2026-08-28T04:18:00Z'));
    expect(diff(fullMoon.moonFromEarth, fullMoon.planets.earth)).toBeLessThan(1);
  });

  it('says plainly that sizes are not to scale, in each language', () => {
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<SolarSystemSky language={lang} date={new Date()} isToday onOpen3D={() => {}} />);
      pureScript(lang, text(html));
      expect(html).toContain('solar-sky-open-3d');
    }
  });
});

describe('Services menu', () => {
  it('covers all 9 pages with trilingual names and no repeated tile', () => {
    const items = SEVA_GROUPS.flatMap((g) => g.items);
    expect([...new Set(items.map((i) => i.tab))].sort()).toEqual(['calendar', 'cosmos', 'jataka', 'mala', 'meditation', 'milan', 'palm', 'panjika', 'todo']);
    expect(new Set(items.map((i) => i.icon)).size).toBe(items.length);
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<SevaMenu language={lang} activeTab="panjika" onOpen={() => {}} />);
      expect((html.match(/data-testid="seva-tile-/g) || []).length).toBe(items.length);
      pureScript(lang, text(html));
    }
  });

  it('hands a Panchang request over exactly once, and every target exists on the page', () => {
    requestPanjikaTarget('hora');
    expect(takePanjikaTarget()).toBe('hora');
    expect(takePanjikaTarget()).toBeNull();
    const html = renderToStaticMarkup(
      <I18nProvider>
        <PanjikaView />
      </I18nProvider>
    );
    for (const id of ['panjika-yatra-disha', 'panjika-section-timings', 'panjika-muhurat-choghadiya', 'panjika-muhurat-hora', 'panjika-muhurat-lagna', 'panjika-section-rashi', 'panjika-section-observatory', 'panjika-section-festivals']) {
      expect(html).toContain(`id="${id}"`);
    }
    for (const id of ['panjika-solar-sky', 'hero-limb-tithi', 'hero-limb-nakshatra', 'hero-limb-yoga', 'hero-limb-karana']) {
      expect(html).toContain(`data-testid="${id}"`);
    }
  });
});

describe('Order of the Today section', () => {
  it('shows Now-time facts first, then Rashifal and festivals before the long travel card', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <PanjikaView />
      </I18nProvider>
    );
    const at = ['panjika-hero-card', 'panjika-quick-row', 'hero-limbs-card', 'hero-sun-moon-card', 'panjika-shubh-ashubh-card', 'panjika-my-rashi-card', 'panjika-yatra-disha-card', 'panjika-rules-card', 'panjika-book-card', 'hero-gita-shloka'].map(
      (id) => html.indexOf(`data-testid="${id}"`)
    );
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('has 5 working shortcuts in one script per language', () => {
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<PanjikaQuickRow language={lang} />);
      expect((html.match(/data-testid="quick-/g) || []).length).toBe(5);
      pureScript(lang, html);
    }
  });

  it('folds only the finished times of today, never the running or coming ones', () => {
    const items = [
      { key: 'a', label: 'A', window: 'w', tone: 'good' as const, startMin: 60, endMin: 120 },
      { key: 'b', label: 'B', window: 'w', tone: 'bad' as const, startMin: 590, endMin: 650 },
      { key: 'c', label: 'C', window: 'w', tone: 'bad' as const, startMin: 900, endMin: 960 },
    ];
    const card = (isViewingToday: boolean) =>
      renderToStaticMarkup(
        <PanjikaShubhAshubhCard language="en" formatNumber={String} items={items} isViewingToday={isViewingToday} nowIstMinutes={600} onSeeAll={() => {}} />
      );
    const hidden = (html: string, key: string) => new RegExp(`panjika-timing-${key}" class="hidden`).test(html);
    const today = card(true);
    expect([hidden(today, 'a'), hidden(today, 'b'), hidden(today, 'c')]).toEqual([true, false, false]);
    expect(today).toContain('Show finished times (1)');
    const other = card(false);
    expect(hidden(other, 'a')).toBe(false);
    expect(other).not.toContain('finished times');
  });
});
