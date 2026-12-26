// Services page "Divya Nagari": every service has its place, its name is never covered, and the
// strip under the city says the same as the Panchang page.
import { existsSync, readFileSync, statSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';
import { isleSpots, planFor, poseOf, thingSpots, type Box } from '../components/layout/nagari/plan';
import { THING_IDS } from '../components/layout/nagari/things';
import { isNight, nagariFacts, NextFestival, shortName } from '../components/layout/nagari/nagariFacts';
import { NowStrip } from '../components/layout/nagari/SevaPage';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { festivalDayPlan } from '../core/daily/festivalToday';
import { civilDate, getIstCivilDateParts, istInstantFromMinutes } from '../core/astronomy/istTime';
import { skyBodiesAt } from '../core/astronomy/skyNow';
import type { DailyPlace } from '../core/daily/dailyCommon';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const COUNTS = SEVA_GROUPS.map((g) => g.items.length);
const IDS = SEVA_GROUPS.map((g) => g.items.map((i) => i.icon));
/** Room left between the search bar and the strip or the chips on real sizes. */
const BOXES: Box[] = [
  { w: 360, h: 563, top: 66, bottom: 118 },
  { w: 360, h: 563, top: 83, bottom: 146 },
  { w: 375, h: 600, top: 66, bottom: 118 },
  { w: 390, h: 783, top: 66, bottom: 145 },
  { w: 414, h: 830, top: 83, bottom: 201 },
  { w: 844, h: 329, top: 66, bottom: 75 },
  { w: 768, h: 960, top: 66, bottom: 145 },
  { w: 1024, h: 700, top: 66, bottom: 145 },
  { w: 1280, h: 700, top: 66, bottom: 145 },
];
const delhi: DailyPlace = { lat: 28.6139, lon: 77.209, stateEn: 'Delhi', editionId: undefined } as unknown as DailyPlace;

describe('Divya Nagari, the plan', () => {
  it('1. there is one model and one picture for each of the 24 services', () => {
    expect([...THING_IDS].sort()).toEqual(IDS.flat().sort());
    expect(THING_IDS).toHaveLength(24);
    let sum = 0;
    for (const n of [...THING_IDS, 'city-tall-day', 'city-tall-night', 'city-wide-day', 'city-wide-night']) {
      const f = `public/textures/nagari/${n}.webp`;
      expect(existsSync(f), f).toBe(true);
      sum += statSync(f).size;
    }
    expect(sum).toBeLessThan(700 * 1024);
  });

  it('2. on every size a thing is a button of at least 44 px and none covers another', () => {
    for (const box of BOXES) {
      const plan = planFor(box, COUNTS);
      plan.views.forEach((view, g) => {
        const spots = thingSpots(view, IDS[g], box);
        expect(spots.map((s) => s.id)).toEqual(IDS[g]);
        spots.forEach((s, i) => {
          const at = `${box.w}x${box.h} ${s.id}`;
          expect(Math.min(s.width, s.height), at).toBeGreaterThanOrEqual(44);
          expect(s.height - s.label, at).toBeGreaterThan(20);
          expect(s.left, at).toBeGreaterThanOrEqual(-1);
          expect(s.left + s.width, at).toBeLessThanOrEqual(box.w + 1);
          expect(s.top, at).toBeGreaterThanOrEqual(box.top - 12);
          expect(s.top + s.label + 20, at).toBeLessThanOrEqual(box.h - box.bottom);
          for (const q of spots.slice(i + 1)) {
            const apart = s.left + s.width <= q.left || q.left + q.width <= s.left || s.top + s.height <= q.top + 0.5 || q.top + q.height <= s.top + 0.5;
            expect(apart, `${at} / ${q.id}`).toBe(true);
          }
        });
      });
    }
  });

  it('3. the four islands stand in the free room, upright on phones and across on wide screens', () => {
    for (const box of BOXES) {
      const plan = planFor(box, COUNTS);
      expect(plan.shape).toBe(box.w > 800 ? 'wide' : 'tall');
      for (const s of isleSpots(plan, box)) {
        expect(s.left).toBeGreaterThanOrEqual(-1);
        expect(s.left + s.width).toBeLessThanOrEqual(box.w + 1);
        expect(s.top).toBeGreaterThanOrEqual(box.top);
        expect(s.top + s.height).toBeLessThanOrEqual(box.h - box.bottom);
        expect(s.height).toBeGreaterThan(60);
      }
    }
  });

  it('4. an open island pushes the others out of the picture', () => {
    const box = BOXES[3];
    const plan = planFor(box, COUNTS);
    for (let f = 0; f < 4; f++) {
      const pose = poseOf(plan, f);
      const { cam } = plan.views[f];
      expect(pose[f]).toEqual({ x: 0, z: 0, m: 1 });
      pose.forEach((p, i) => {
        if (i === f) return;
        const away = Math.abs(p.x) - 5 > box.w / 2 / cam.unit || (Math.abs(p.z) - 5) * 0.69 > box.h / 2 / cam.unit;
        expect(away, `${f} / ${i}`).toBe(true);
      });
    }
  });
});

describe('Divya Nagari, the facts', () => {
  const at = new Date('2026-12-23T08:39:00Z'); // 14:09 IST

  it('5. says the next good time, the festival and the moonrise of the Panchang page', () => {
    const f = nagariFacts(at, delhi);
    expect(f.good).toEqual({ now: false, clock: '04:13 PM' });
    expect(f.moonrise).toEqual({ clock: '04:37 PM', tomorrow: false });
    expect(f.today?.en).toContain('Dattatreya');
  });

  it('5b. the moonrise is always the next one, never one that has passed', () => {
    // Every 7 hours over a month: the Moon must be under the horizon just before it and above just after
    for (let i = 0; i < 100; i++) {
      const now = new Date(Date.UTC(2026, 11, 1) + i * 7 * 3600000);
      const m = nagariFacts(now, delhi).moonrise!;
      const [, h, min, half] = /(\d+):(\d+) (AM|PM)/.exec(m.clock)!;
      const p = getIstCivilDateParts(now);
      const rise = istInstantFromMinutes(p, (Number(h) % 12) * 60 + Number(min) + (half === 'PM' ? 720 : 0)).getTime() + (m.tomorrow ? 86400000 : 0);
      expect(rise, now.toISOString()).toBeGreaterThan(now.getTime() - 60000);
      const height = (t: number) => skyBodiesAt(new Date(t), delhi.lat, delhi.lon).moon.altitude;
      expect(height(rise + 10 * 60000), now.toISOString()).toBeGreaterThan(height(rise - 10 * 60000));
      expect(Math.abs(height(rise)), now.toISOString()).toBeLessThan(2);
      // and none is left out between now and it
      let risen = false;
      for (let t = now.getTime() + 600000; t < rise - 900000; t += 600000) risen ||= height(t) > 1 && height(t - 600000) <= 1 && t > now.getTime() + 1800000;
      expect(risen, now.toISOString()).toBe(false);
    }
  });

  it('6. lamps are lit after sunset only', () => {
    expect(isNight(at, delhi)).toBe(false);
    expect(isNight(new Date('2026-12-23T13:30:00Z'), delhi)).toBe(true);
    expect(isNight(new Date('2026-12-22T23:30:00Z'), delhi)).toBe(true);
  });

  it('7. the next festival is the first one of the engine after today', () => {
    const search = new NextFestival({ year: 2026, month: 11, day: 23 }, delhi);
    while (!search.done) search.step();
    const { hit } = search;
    expect(hit).not.toBeNull();
    for (let d = 1; d <= hit!.days; d++) {
      const day = calculateOdiaCalendarDay(civilDate(2026, 11, 23 + d), delhi.lat, delhi.lon, delhi.editionId, delhi.stateEn);
      const first = festivalDayPlan(day, delhi.lat, delhi.lon).festivals[0];
      if (d < hit!.days) expect(first).toBeUndefined();
      else expect(shortName(first.name)).toEqual(hit!.name);
    }
  });

  it('8. the strip has three buttons and says plainly when there is no good time or moonrise', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <NowStrip facts={{ good: null, moonrise: null, today: null }} next={null} onOpen={() => undefined} />
      </I18nProvider>,
    );
    expect(html.match(/data-testid="nagari-now-(choghadiya|festivals|sky)"/g)).toHaveLength(3);
    expect(html).toContain('—');
  });
});

describe('Divya Nagari, easy to understand', () => {
  const page = read('src/components/layout/nagari/SevaPage.tsx');
  const map = read('src/components/layout/nagari/NagariMap.tsx');
  const nav = read('src/components/layout/BottomNav.tsx');

  it('9. search and a button with the word "List" stand on top, both kinds of names are real buttons', () => {
    expect(page).toContain('<SevaSearch');
    expect(page).toContain("L('ତାଲିକା', 'सूची', 'List')");
    expect(map).toContain('data-testid={`seva-chip-${SEVA_GROUPS[i].id}`}');
    expect(map).toContain('data-testid={`seva-tile-${s.id}`}');
    expect(nav).toContain('<SevaPage');
  });

  it('10. Android back goes from the island to the city, then closes the page', () => {
    expect(page).toContain("'djSevaIsle'");
    expect(nav).toContain("useBackToClose(moreOpen, 'djSevaSheet'");
  });

  it('11. the 3D code comes only when it is shown; Lite and calm phones keep the pictures', () => {
    expect(map).toContain("import('./city')");
    expect(map).not.toMatch(/^import \{[^}]*\} from '\.\/(city|things)'/m);
    expect(map).toContain("d.djMotion === 'calm' || d.dj3d === 'lite'");
  });

  it('12. white letters on the four topic colours can be read (4.5 to 1), and nothing is blurred', () => {
    const css = read('src/index.css');
    const part = css.slice(css.indexOf('/* Services page, Divya Nagari'));
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const colours = [...part.matchAll(/--seva: (#[0-9a-f]{6})/g)].map((m) => m[1]);
    expect(colours).toHaveLength(4);
    for (const c of colours) expect(1.05 / (lum(c) + 0.05), c).toBeGreaterThanOrEqual(4.5);
    expect(part.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/blur\(|filter:/);
  });
});
