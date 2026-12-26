// Settings → Colours and text → Home screen widget: the small picture, the choices, and what a
// browser and the Android app each offer.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WidgetSettings } from '../components/settings/WidgetSettings';
import { I18nProvider } from '../localization/i18n';
import { LOCATION_GUESS_KEY, saveUserLocation } from '../core/geo/mobileLocationService';
import { ODISHA_CITIES } from '../core/panjika/odia_calendar_engine';

const g = globalThis as { localStorage?: Storage; window?: unknown };
const old = { localStorage: g.localStorage, window: g.window };
const store = new Map<string, string>();
const page = (lang: string) => {
  store.set('divyajyoti_lang', lang);
  return renderToStaticMarkup(<I18nProvider><WidgetSettings /></I18nProvider>);
};

beforeEach(() => {
  store.clear();
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } as unknown as Storage;
});
afterEach(() => {
  g.localStorage = old.localStorage;
  g.window = old.window;
});

describe('settings of the home screen widget', () => {
  it('shows today at the own place, in the own language', () => {
    saveUserLocation(ODISHA_CITIES[0]);
    for (const [lang, rahu] of [['or', 'ରାହୁ କାଳ'], ['hi', 'राहु काल'], ['en', 'Rahu Kaal']]) {
      const html = page(lang);
      const picture = html.slice(0, html.indexOf('settings-widget-colours-app'));
      expect(picture).toContain(rahu);
      expect(picture).toContain('data-moon-tithi');
      expect(html).toContain('settings-widget-colours-phone');
      expect(html).toContain('settings-widget-web'); // a browser has no widget
      expect(html).not.toContain('settings-widget-pin');
    }
  });

  it('asks for the place when none was picked, or only a stand-in is saved', () => {
    expect(page('hi')).toContain('अपनी जगह चुनें');
    saveUserLocation(ODISHA_CITIES[0], { guess: true });
    expect(store.get(LOCATION_GUESS_KEY)).toBe('1');
    const html = page('en');
    expect(html).toContain('Pick your place');
    expect(html).not.toContain('data-moon-tithi');
  });

  it('offers the button only where the phone can put the widget there', () => {
    saveUserLocation(ODISHA_CITIES[0]);
    const bridge = (info: object) => ({ AndroidWidgetBridge: { setDays: () => true, info: () => JSON.stringify(info) }, localStorage: g.localStorage });
    g.window = bridge({ count: 0, canPin: true, sig: '', until: '' });
    expect(page('en')).toContain('settings-widget-pin');
    g.window = bridge({ count: 0, canPin: false, sig: '', until: '' });
    expect(page('en')).not.toContain('settings-widget-pin');
    g.window = bridge({ count: 1, canPin: true, sig: '', until: '' });
    expect(page('en')).toContain('settings-widget-on');
    expect(page('en')).not.toContain('settings-widget-web');
  });
});
