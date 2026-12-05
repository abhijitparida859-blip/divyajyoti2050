import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { DailyRashiPulseStrip } from '../components/panjika/DailyRashiPulseStrip';
import { DivineCommandCenter } from '../components/home/DivineCommandCenter';
import { clockToIstInstant, toClockLabel } from '../components/home/divineTime';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { savePosterImage, sharePosterImage } from '../core/share/mobilePosterShare';
import {
  TWELVE_RASHIS,
  computeDailyRashiReading,
  loadSavedUserRashiIndex,
  resolveRashiIndexFromKey,
  saveUserRashiIndex,
} from '../core/panjika/dailyRashiEngine';
import { saveUserLocation } from '../core/geo/mobileLocationService';
import type { OdishaCityLocation } from '../core/panjika/odia_calendar_engine';

const ODIA_RE = /[\u0B00-\u0B7F]/;
const DEVA_RE = /[\u0900-\u097F]/;

function installMemoryStorage() {
  const map = new Map<string, string>();
  const store = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  } as Storage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = store;
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = store;
}

describe('Page #1 Panjika Conversion Funnel, 12-Rashi Hook & 8-Studio Launchpad', () => {
  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
  });

  it('computes all 12 Rashi Chandrabala houses cleanly with pure OR/HI/EN scripts and storage persistence', () => {
    expect(TWELVE_RASHIS).toHaveLength(12);
    expect(resolveRashiIndexFromKey('Karka')).toBe(3);
    expect(resolveRashiIndexFromKey('Vrischika')).toBe(7);
    expect(resolveRashiIndexFromKey('Meena')).toBe(11);

    saveUserRashiIndex(6);
    expect(loadSavedUserRashiIndex()).toBe(6);

    for (let houseOffset = 0; houseOffset < 12; houseOffset++) {
      const reading = computeDailyRashiReading(2, (2 + houseOffset) % 12, 11);
      expect(reading.transitHouse).toBe(houseOffset + 1);
      expect(reading.score).toBeGreaterThanOrEqual(50);
      expect(reading.score).toBeLessThanOrEqual(100);
      expect(ODIA_RE.test(reading.headline.hi)).toBe(false);
      expect(ODIA_RE.test(reading.headline.en)).toBe(false);
      expect(DEVA_RE.test(reading.headline.or)).toBe(false);
      expect(DEVA_RE.test(reading.headline.en)).toBe(false);
    }
  });

  it('surfaces the date bar, Aaj overview cards, 12-Rashi Daily Pulse & cross-page bridges cleanly in OR/HI/EN', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <PanjikaView />
        </I18nProvider>
      );

      // Dec 2026 phone redesign: one date bar (‹ date › + paddhati chip); the city lives in the app header,
      // and there is exactly one share/poster button (the old top + hero duplicates were merged).
      expect(html).toContain('data-testid="panjika-top-controls"');
      expect(html).toContain('data-testid="panjika-prev-day-btn"');
      expect(html).toContain('data-testid="panjika-next-day-btn"');
      expect(html).toContain('data-testid="panjika-date-input"');
      expect(html).toContain('data-testid="panjika-paddhati-btn"');
      expect(html).not.toContain('panjika-top-location-btn');
      expect(html).not.toContain('top-whatsapp-poster-btn');
      expect(html).toContain('data-testid="hero-whatsapp-poster-btn"');

      // Aaj overview cards
      expect(html).toContain('data-testid="panjika-hero-card"');
      expect(html).toContain('data-testid="hero-limbs-card"');
      expect(html).toContain('data-testid="hero-sun-moon-card"');
      expect(html).toContain('data-testid="panjika-shubh-ashubh-card"');
      expect(html).toContain('data-testid="panjika-my-rashi-card"');
      expect(html).toContain('data-testid="hero-gita-shloka"');
      for (const key of ['abhijit', 'rahu', 'yamaganda', 'gulika']) {
        expect(html).toContain(`data-testid="panjika-timing-${key}"`);
      }

      expect(html).toContain('data-testid="panjika-daily-rashi-pulse"');
      for (const r of TWELVE_RASHIS) {
        expect(html).toContain(`data-testid="rashi-btn-${r.key.toLowerCase()}"`);
      }
      expect(html).toContain('data-testid="rashi-cta-jataka"');
      expect(html).toContain('data-testid="rashi-cta-palm"');
      expect(html).toContain('data-testid="rashi-cta-mala"');

      // The "8 services" launchpad is gone from this page — the bottom navigation + More sheet open every page.
      expect(html).not.toContain('panjika-all-pages-launchpad');

      expect(html).toContain('data-testid="graha-bridge-cosmos"');
      expect(html).toContain('data-testid="festivals-bridge-calendar"');
      expect(html).toContain('data-testid="panjika-ui-disclaimer"');
    }
  });

  it('maintains zero Odisha leakage on upgraded Page #1 when Jaipur (Rajasthan) is active', () => {
    const jaipur: OdishaCityLocation = {
      id: 'dist_rajasthan_jaipur',
      nameOr: 'ଜୟପୁର (ରାଜସ୍ଥାନ)',
      nameHi: 'जयपुर (राजस्थान)',
      nameEn: 'Jaipur (Rajasthan)',
      lat: 26.9124,
      lon: 75.7873,
      districtOr: 'ଜୟପୁର',
      stateEn: 'Rajasthan',
    };
    saveUserLocation(jaipur);
    localStorage.setItem('divyajyoti_lang', 'hi');

    const visible = renderToStaticMarkup(
      <I18nProvider>
        <PanjikaView />
      </I18nProvider>
    ).replace(/<[^>]+>/g, ' ');

    expect(visible).toContain('जयपुर');
    for (const forbidden of ['Kalia Panjika', 'कालिया पंचांग', 'Srimandir', 'Kohinoor', 'ओड़िया']) {
      expect(visible).not.toContain(forbidden);
    }
  });

  it('anchors clockToIstInstant in pure IST, handles non-today future dates without fake ENDED badges, and wires AndroidShareBridge', async () => {
    // 1. Pure IST clock math (06:04 AM IST === 00:34 UTC)
    const inst = clockToIstInstant({ year: 2027, month: 0, day: 15 }, '06:04 AM');
    expect(inst).not.toBeNull();
    expect(inst!.getUTCHours()).toBe(0);
    expect(inst!.getUTCMinutes()).toBe(34);
    expect(toClockLabel(inst!)).toBe('06:04 AM');

    // 2. Non-today future date in DivineCommandCenter & DailyRashiPulseStrip
    localStorage.setItem('divyajyoti_lang', 'en');
    const futurePanjika = calculatePanjika(new Date(2027, 0, 15, 6, 0, 0), 19.8135, 85.8312);
    const cmdHtml = renderToStaticMarkup(
      <I18nProvider>
        <DivineCommandCenter
          panjika={futurePanjika}
          tomorrowSunrise="06:26 AM"
          selectedDate="2027-01-15"
        />
      </I18nProvider>
    ).replace(/<[^>]+>/g, ' ');
    expect(cmdHtml).toContain('Selected Date');
    expect(cmdHtml).toContain('15 January 2027');
    expect(cmdHtml).toContain('GOOD');
    expect(cmdHtml).toContain('AVOID');
    expect(cmdHtml).not.toContain('Ended');
    expect(cmdHtml).not.toContain('DONE');

    const pulseHtml = renderToStaticMarkup(
      <I18nProvider>
        <DailyRashiPulseStrip
          chandraRashiIndex={0}
          tithiNumber={8}
          abhijitWindowLabel="11:45 AM – 12:30 PM"
          selectedDate="2027-01-15"
          isViewingToday={false}
          onNavigate={() => {}}
        />
      </I18nProvider>
    ).replace(/<[^>]+>/g, ' ');
    expect(pulseHtml).toContain('12-Rashi Chandrabala for 2027-01-15');
    expect(pulseHtml).toContain('Lunar Score');
    expect(pulseHtml).not.toContain('How Is My Day Today?');

    // 3. Native Android APK Share & Save Bridge
    let savedArgs: [string, string] | null = null;
    let sharedArgs: [string, string, string] | null = null;
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      AndroidShareBridge: {
        savePngToGallery: (b64: string, name: string) => {
          savedArgs = [b64, name];
          return true;
        },
        sharePngImage: (b64: string, name: string, cap: string) => {
          sharedArgs = [b64, name, cap];
          return true;
        },
      },
    };
    const saveMode = await savePosterImage('data:image/png;base64,iVBORw0KGgo=', 'Panchang.png');
    expect(saveMode).toBe('native_android');
    expect(savedArgs).toEqual(['iVBORw0KGgo=', 'Panchang.png']);

    const shareMode = await sharePosterImage({
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      fileName: 'Panchang.png',
      title: 'Sacred Panchang',
      caption: 'Jai Jagannath',
    });
    expect(shareMode).toBe('native_android');
    expect(sharedArgs).toEqual(['iVBORw0KGgo=', 'Panchang.png', 'Jai Jagannath']);

    // Verify generated MainActivity.java carries AndroidShareBridge
    const mainJavaPath = path.resolve(
      __dirname,
      '../../android/app/src/main/java/in/kaliapanjika/pro/MainActivity.java'
    );
    const mainJava = fs.readFileSync(mainJavaPath, 'utf8');
    expect(mainJava).toContain('AndroidShareBridge');
    expect(mainJava).toContain('sharePngImage');
    expect(mainJava).toContain('savePngToGallery');
  });
});
