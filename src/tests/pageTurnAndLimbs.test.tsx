import fs from 'node:fs';
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  clampTurnSpeed,
  curlCorner,
  curlPose,
  readPageTurn,
  savePageTurn,
  turnMs,
  PAGE_TURN_SPEED_MAX,
  PAGE_TURN_SPEED_MIN,
} from '../core/ui/pageTurn';
import { moonRashiSpanAt, vaaraSpanAt, RASHI_KEYS } from '../core/panjika/dayLimbs';

function installMemoryStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
}

const area = (pts: { x: number; y: number }[]) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
};

describe('Page turn: paper curl maths and setting', () => {
  beforeEach(() => installMemoryStorage());

  it('flat at the start, gone at the end, and the two parts always make the whole page', () => {
    const w = 360;
    const h = 520;
    expect(curlPose(0, w, h).flat).toBe(true);
    for (const q of [0.05, 0.2, 0.4, 0.6, 0.8, 0.95]) {
      const pose = curlPose(q, w, h);
      expect(pose.flat).toBe(false);
      expect(area(pose.keep) + area(pose.lifted)).toBeCloseTo(w * h, 0);
    }
    // At the end the lifted corner has passed the left edge: nothing of the page is left flat.
    expect(area(curlPose(1, w, h).keep)).toBeLessThan(1);
    // The corner rises as it crosses and lands back low.
    expect(curlCorner(0.5, w, h).y).toBeLessThan(h * 0.75);
    expect(curlCorner(1, w, h).x).toBeLessThan(0);
  });

  it('the mirror sends the lower-right corner to where the finger has lifted it', () => {
    const w = 300;
    const h = 450;
    const q = 0.35;
    const pose = curlPose(q, w, h);
    const m = pose.mirror.match(/matrix\(([^)]+)\)/)![1].split(',').map(Number);
    const [a, b, c, d, e, f] = m;
    const x = a * w + c * h + e;
    const y = b * w + d * h + f;
    const target = curlCorner(q, w, h);
    expect(x).toBeCloseTo(target.x, 1);
    expect(y).toBeCloseTo(target.y, 1);
  });

  it('speed and style are kept, clamped and scale every turn', () => {
    expect(readPageTurn()).toEqual({ style: 'curl', speed: 1, edgeTap: true });
    savePageTurn({ style: 'swing', speed: 9 });
    expect(readPageTurn()).toEqual({ style: 'swing', speed: PAGE_TURN_SPEED_MAX, edgeTap: true });
    savePageTurn({ speed: 0.1 });
    expect(readPageTurn().speed).toBe(PAGE_TURN_SPEED_MIN);
    expect(clampTurnSpeed(Number.NaN)).toBe(1);
    expect(turnMs(600, 2)).toBe(300);
    expect(turnMs(600, 0.5)).toBe(1200);
  });

  it('Settings has the page-turn choice and speed slider in 3 languages, and every turner reads it', () => {
    const read = (f: string) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const settings = read('src/components/settings/SettingsSheet.tsx');
    expect(settings).toContain('<TurnChoices />');
    expect(settings).toContain('<LensChoices />');
    // The same choices stand in Settings and in every book.
    const choices = read('src/components/book/BookSettings.tsx');
    for (const id of ['settings-page-turn-${st}', 'PAGE_TURN_STYLES.map', 'settings-page-turn-speed']) expect(choices).toContain(id);
    for (const word of ['पन्ना पलटना', 'ପୃଷ୍ଠା ଓଲଟା', 'Page turn', 'कागज़ मुड़े', 'କାଗଜ ମୋଡ଼', 'Paper curl']) expect(choices).toContain(word);
    for (const f of ['src/components/calendar/CalendarPageTurner.tsx', 'src/components/book/useBookTurn.ts']) {
      const src = read(f);
      expect(src).toContain('usePageTurn()');
      expect(src).toContain('applyCurl(');
      expect(src).toContain('turnMs(');
    }
  });
});

describe('Panchang limbs: Vaara and Moon Rashi spans', () => {
  const lat = 20.2961;
  const lon = 85.8245;

  it('Vaara runs sunrise to next sunrise; before sunrise it is still yesterday', () => {
    // 16 Dec 2026, 10:00 IST is a Wednesday (Budhavara).
    const at = Date.UTC(2026, 11, 16, 4, 30);
    const v = vaaraSpanAt(at, lat, lon);
    const span = (v.endAt - v.startAt) / 3600000;
    expect(span).toBeGreaterThan(23.9);
    expect(span).toBeLessThan(24.1);
    expect(v.startAt).toBeLessThan(at);
    expect(v.endAt).toBeGreaterThan(at);
    // 04:00 IST on 17 Dec: sunrise has not come, so the Vaara is still Wednesday's.
    const early = vaaraSpanAt(Date.UTC(2026, 11, 16, 22, 30), lat, lon);
    expect(early.key).toBe(v.key);
    expect(early.nextKey).not.toBe(v.key);
  });

  it('Moon Rashi: about 2¼ days, next sign follows, bounds bracket the moment', () => {
    for (const at of [Date.UTC(2026, 0, 14, 6), Date.UTC(2026, 6, 1, 12), Date.UTC(2100, 2, 3, 0)]) {
      const r = moonRashiSpanAt(at)!;
      expect(r).not.toBeNull();
      const days = (r.endAt - r.startAt) / 86400000;
      expect(days).toBeGreaterThan(2);
      expect(days).toBeLessThan(2.8);
      expect(r.startAt).toBeLessThanOrEqual(at);
      expect(r.endAt).toBeGreaterThan(at);
      const i = RASHI_KEYS.indexOf(r.key as (typeof RASHI_KEYS)[number]);
      expect(r.nextKey).toBe(RASHI_KEYS[(i + 1) % 12]);
    }
  });
});
