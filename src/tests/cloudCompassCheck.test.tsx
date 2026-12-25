// Cloud check of the full-screen compass (19 Dec 2026): see docs/cloud/compass.md.
import React from 'react';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { COMPASS_PROBLEM_TEXT, CompassBody } from '../components/compass/FullCompass';
import { FOLLOW_MS, TEXT_EVERY_MS, easeToward, headingFromEvent } from '../core/ui/compass';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';

beforeEach(() => {
  const map = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
});

const LANGS = ['or', 'hi', 'en'] as const;
const NOW = new Date('2026-12-13T06:00:00Z');
const body = (lang: (typeof LANGS)[number], props: Partial<React.ComponentProps<typeof CompassBody>>) => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(
    <I18nProvider>
      <CompassBody state="on" angle={0} tilted={false} onStart={() => {}} now={NOW} {...props} />
    </I18nProvider>
  );
};
const sectors = (html: string) => html.match(/<g[^>]*data-testid="compass-disha-\d"[^>]*>/g) || [];

describe('Compass cloud check', () => {
  it('is a tile in the Services (More) menu that opens the compass', () => {
    const tile = SEVA_GROUPS.flatMap((g) => g.items).find((i) => i.action === 'compass');
    expect(tile?.label).toEqual({ or: 'କମ୍ପାସ୍', hi: 'कंपास', en: 'Compass' });
    const nav = readFileSync('src/components/layout/BottomNav.tsx', 'utf8');
    expect(nav).toMatch(/setMoreOpen\(false\);[\s\S]{0,400}else openCompass\(\);/);
  });

  it('makes the directions buttons only on the still dial, where a tap changes the card', () => {
    for (const lang of LANGS) {
      const live = sectors(body(lang, { state: 'on', angle: 90 }));
      expect(live).toHaveLength(8);
      for (const g of live) expect(g).not.toContain('role="button"');
      const still = sectors(body(lang, { state: 'missing', angle: 0 }));
      expect(still).toHaveLength(8);
      for (const g of still) {
        expect(g).toContain('role="button"');
        expect(g).toContain('tabindex="0"');
      }
    }
  });

  it('writes the hold-flat and figure-of-8 notes in the text colour, readable in light themes', () => {
    const tilted = body('hi', { tilted: true });
    const weak = body('hi', { weak: true });
    for (const [html, id] of [[tilted, 'compass-tilted'], [weak, 'compass-weak']] as const) {
      const tag = html.match(new RegExp(`<p[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? '';
      expect(tag).toContain('text-dj-text');
      expect(tag).not.toContain('text-dj-accent');
    }
  });

  it('says why there is no compass in all three languages', () => {
    for (const t of Object.values(COMPASS_PROBLEM_TEXT)) {
      expect(t.or).toMatch(/[଀-୿]/);
      expect(t.hi).toMatch(/[ऀ-ॿ]/);
      expect(t.en).toMatch(/^[ -~]+$/);
    }
    for (const lang of LANGS) {
      const noSensor = body(lang, { state: 'missing', problem: 'no-sensor' });
      expect(noSensor).toContain('data-problem="no-sensor"');
      expect(noSensor).not.toContain('compass-start');
      expect(body(lang, { state: 'missing', problem: 'browser' })).toContain('compass-start');
    }
  });

  it('keeps Escape to itself, so the sheet under it stays open', () => {
    const page = readFileSync('src/components/compass/FullCompass.tsx', 'utf8');
    expect(page).toMatch(/if \(e\.key !== 'Escape'\) return;[\s\S]{0,120}e\.stopPropagation\(\);\s*onClose\(\);/);
  });

  it('turns the heading with the screen when the phone is held sideways', () => {
    expect(headingFromEvent({ absolute: true, alpha: 90 }, 0)).toBe(270);
    expect(headingFromEvent({ absolute: true, alpha: 90 }, 90)).toBe(0);
    expect(headingFromEvent({ absolute: false, alpha: 90 }, 0)).toBeNull();
  });

  it('lets the dial catch up with a turn within about a quarter second, gliding every frame', () => {
    // 60 frames a second toward a 90 degree turn
    let shown = 0;
    let ms = 0;
    while (Math.abs(90 - shown) > 1 && ms < 2000) {
      shown = easeToward(shown, 90, 1000 / 60);
      ms += 1000 / 60;
    }
    expect(ms).toBeLessThanOrEqual(400);
    // One frame never jumps more than a frame's share, even after a long rest
    expect(easeToward(0, 90, 5000)).toBeLessThan(90);
    expect(easeToward(0, 90, 16)).toBeGreaterThan(0);
    expect(easeToward(10, 90, 0)).toBe(10);
    expect(easeToward(89.97, 90, 16)).toBe(90);
    expect(FOLLOW_MS).toBeLessThanOrEqual(100);
    expect(TEXT_EVERY_MS).toBeGreaterThanOrEqual(100);
  });

  it('turns the dial outside React and redraws the number only a few times a second', () => {
    const hook = readFileSync('src/core/ui/compass.ts', 'utf8');
    expect(hook).toContain('requestAnimationFrame');
    expect(hook).not.toMatch(/SMOOTHING/);
    expect(hook).toMatch(/cancelAnimationFrame/);
    const page = readFileSync('src/components/compass/FullCompass.tsx', 'utf8');
    expect(page).toMatch(/useCompass\(true, \(a\) => \{[\s\S]{0,120}style\.transform = `rotate\(\$\{-a\}deg\)`/);
    expect(page).toContain('dialRef={dialRef}');
    expect(page).toMatch(/const ring = useMemo/);
    expect(page).toMatch(/const sectors = useMemo/);
  });
});
