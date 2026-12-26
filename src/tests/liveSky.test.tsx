import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { moonElongationAt, skyBodiesAt } from '../core/astronomy/skyNow';
import { STATE_SACRED_SHRINES } from '../core/panjika/stateSacredShrines';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { festivalDress, stateLook, STATE_LOOKS } from '../components/home/sky/stateLooks';
import { moonShows, skyMood } from '../components/home/sky/skyPaint';
import { buildRibbonParts, DayRibbon, ribbonNow } from '../components/panjika/dayRibbon';
import { PanjikaFirstTiles } from '../components/panjika/PanjikaMobileHub';

const root = (p: string) => resolve(__dirname, '..', '..', p);
const ist = (s: string) => new Date(`${s}:00+05:30`);
const clock = (s: string) => {
  const m = /(\d+):(\d+) (AM|PM)/.exec(s)!;
  return `${String((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)).padStart(2, '0')}:${m[2]}`;
};

describe('Live sky: the bodies stand where they really are', () => {
  it('has the Sun and the Moon on the horizon at the engine rise and set times', () => {
    for (const [lat, lon] of [[19.81, 85.83], [8.52, 76.94], [34.15, 77.57]] as const) {
      const p = calculatePanjika(ist('2026-12-22T12:00'), lat, lon);
      for (const t of [p.sunrise, p.sunset]) {
        expect(Math.abs(skyBodiesAt(ist(`2026-12-22T${clock(t)}`), lat, lon).sun.altitude)).toBeLessThan(1.5);
      }
      expect(Math.abs(skyBodiesAt(ist(`2026-12-22T${clock(p.moonrise!)}`), lat, lon).moon.altitude)).toBeLessThan(1.6);
    }
  });

  it('draws the Moon by the Tithi, and none near the Sun or under the horizon', () => {
    expect(moonElongationAt(ist('2026-12-24T07:00'))).toBeGreaterThan(178);
    const time = { now: 700, sunrise: 377, sunset: 1033 };
    const bodies = (altitude: number) => ({ moon: { id: 'moon', altitude, path: 0.5 } }) as never;
    expect(moonShows({ bodies: bodies(40), elongation: 20, time })).toBe(false);
    expect(moonShows({ bodies: bodies(40), elongation: 90, time })).toBe(true);
    expect(moonShows({ bodies: bodies(-2), elongation: 90, time })).toBe(false);
  });

  it('is night, glow or day by the sunrise and sunset of the place', () => {
    const at = (now: number) => skyMood({ now, sunrise: 377, sunset: 1033 });
    expect(at(120).night).toBeTruthy();
    expect(at(1300).night).toBeTruthy();
    expect(at(700).night).toBeFalsy();
    expect(at(700).day).toBeGreaterThan(0.95);
    expect(at(377).glow).toBeGreaterThan(0.5);
  });

  it('has a look of its own for every state, and every picture is in the app', () => {
    for (const s of Object.values(STATE_SACRED_SHRINES)) {
      const look = STATE_LOOKS[s.stateEn] ?? stateLook(s.stateEn);
      expect(look, s.stateEn).toBeTruthy();
      if ('picture' in look.art) expect(existsSync(root(`public${look.art.picture}`)), look.art.picture).toBe(true);
    }
    expect(Object.keys(STATE_LOOKS)).toHaveLength(36);
  });

  it('dresses the sky only on the great festivals', () => {
    expect(festivalDress(['Som Pradosh Vrat'])).toBe(null);
    expect(festivalDress([])).toBe(null);
    expect(festivalDress(['Diwali (Lakshmi Puja)'])).toBe('diwali');
  });

  it('never blurs, and the moving layer stops off screen and holds still when motion is calm', () => {
    const src = readFileSync(root('src/components/home/LiveSky.tsx'), 'utf8');
    expect(src).not.toMatch(/blur\(|backdrop-blur|blur-/);
    // Off screen, in the background or under a full window it stands still (pageLife.ts, phoneSpeed.test.tsx)
    for (const w of ['loopWhileSeen(', 'data-dj-motion', 'prefers-reduced-motion']) expect(src).toContain(w);
  });
});

describe('Day ribbon', () => {
  const H = 3600000;
  const slot = (name: string, a: number, b: number) => ({ name, start: new Date(a * H), end: new Date(b * H) });
  const slots = [slot('Rog', 6, 7.5), slot('Labh', 7.5, 9), slot('Amrit', 9, 10.5), slot('Chal', 10.5, 12), slot('Shubh', 12, 13.5)];
  const parts = buildRibbonParts(slots, [{ from: 9.5 * H, to: 11 * H }]);

  it('joins good times that follow each other and never paints Rahu Kaal or Yamagandam good', () => {
    expect(parts.map((p) => [p.from / H, p.to / H, p.tone])).toEqual([
      [6, 7.5, 'weak'],
      [7.5, 9.5, 'good'],
      [9.5, 11, 'avoid'],
      [11, 12, 'plain'],
      [12, 13.5, 'good'],
    ]);
  });

  it('names the running part and the good time after it, not one inside it', () => {
    const r = ribbonNow(parts, 8 * H);
    expect(r.part?.to).toBe(9.5 * H);
    expect(r.nextGood?.from).toBe(12 * H);
    expect(ribbonNow(parts, 13 * H).nextGood).toBeUndefined();
  });

  it('shows where we are only when there is a "now"', () => {
    expect(renderToStaticMarkup(<DayRibbon parts={parts} night={false} now={8 * H} />)).toContain('panjika-day-marker');
    expect(renderToStaticMarkup(<DayRibbon parts={parts} night={false} />)).not.toContain('panjika-day-marker');
  });
});

describe('First screen tiles', () => {
  it('has the four other sections and "See all", in one script per language', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = renderToStaticMarkup(<PanjikaFirstTiles language={lang} onSelectSection={() => {}} onSeeAll={() => {}} />);
      expect((html.match(/<button/g) || []).length).toBe(5);
      expect(html).toContain('panjika-see-all');
      if (lang !== 'hi') expect(html).not.toMatch(/[ऀ-ॣ०-ॿ]/);
      if (lang !== 'or') expect(html).not.toMatch(/[଀-୿]/);
    }
  });
});
