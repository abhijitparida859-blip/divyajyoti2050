import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { adDocKey, entitlementService } from '../core/commerce/entitlementService';
import {
  AMBIENT_LAYERS,
  FREE_BREATH_IDS,
  FREE_SOUND_IDS,
  GRAHA_SOUND_PRESETS,
  GUIDED_DHYANA_SCRIPTS,
  VISUALIZER_THEMES,
  computeKundaliDhyanaMatch,
} from '../core/meditation/dhyanaCatalogPro';
import { BREATH_PROGRAMS } from '../core/meditation/sadhanaCatalog';
import { MORE_BREATH, SOUND_PROGRAMS } from '../core/meditation/sadhanaCatalog2';
import { ALL_30_ODISHA_DISTRICTS, PAN_INDIA_MAJOR_CITIES, saveUserLocation } from '../core/geo/mobileLocationService';
import { CalmStudio } from '../components/meditation/CalmStudio';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = storageObj;
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: storageObj,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
}

describe('Dhyana Sadhana (#meditation) All-India & ₹0-Cost Revenue Upgrade', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('keeps pure Odia & Hindi scripts across Ambient, Graha, Visualizers & Guided Scripts', () => {
    for (const amb of AMBIENT_LAYERS) {
      expect(amb.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(amb.desc.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(amb.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const vt of VISUALIZER_THEMES) {
      expect(vt.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(vt.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const gp of GRAHA_SOUND_PRESETS) {
      expect(gp.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.mantra.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.benefit.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const sc of GUIDED_DHYANA_SCRIPTS) {
      expect(sc.title.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(sc.cues.or.join(' ')).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(sc.title.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
  });

  it('everything on the page is free; only the certificate and graha PDFs cost one ad each', () => {
    for (const kind of ['dhyana', 'graha'] as const) {
      expect(entitlementService.getAdPdfAccess(kind, 'd1').allowed).toBe(false);
      entitlementService.grantRewardedPass(adDocKey(kind, 'd1'));
      expect(entitlementService.getAdPdfAccess(kind, 'd1').via).toBe('rewarded');
    }
  });

  it('computes real Shadbala-backed Kundali Graha-Shanti match when Vault profile exists', () => {
    const varanasi = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_varanasi') || ALL_30_ODISHA_DISTRICTS[0];
    const guestMatch = computeKundaliDhyanaMatch(undefined, varanasi, 'Guru');
    expect(guestMatch.source).toBe('live_panchanga');
    expect(guestMatch.primaryGraha).toBe('Guru');

    const chartMatch = computeKundaliDhyanaMatch(
      {
        id: 'vp_test_1',
        nativeName: 'Rohan Sharma',
        dob: '1993-07-19',
        tob: '08:15',
        gender: 'male',
        locId: varanasi.id,
        locName: varanasi.nameEn,
        lat: varanasi.lat,
        lon: varanasi.lon,
        tz: 5.5,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      varanasi,
      'Guru'
    );
    expect(chartMatch.source).toBe('vault_chart');
    expect(chartMatch.nativeName).toBe('Rohan Sharma');
    expect(chartMatch.shadbalaRatio).toBeGreaterThan(0);
    expect(chartMatch.preset.carrierHz).toBeGreaterThan(100);
  });

  it('syncs CalmStudio to Pan-India saved city and shows no price', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    const varanasi = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_varanasi')!;
    saveUserLocation(varanasi);

    const html = renderToStaticMarkup(
      <I18nProvider>
        <CalmStudio />
      </I18nProvider>
    );
    expect(html).toContain('वाराणसी');
    expect(html).toContain('मंदिर आँगन वर्षा');
    expect(html).toContain('त्राटक दीप शिखा');
    expect(html).not.toContain('₹');
  });
});
