import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from '../App';
import { entitlementService } from '../core/commerce/entitlementService';

function installMemoryStorages() {
  const mkStore = () => {
    const map = new Map<string, string>();
    return {
      get length() { return map.size; },
      clear() { map.clear(); },
      getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
      key(i: number) { return Array.from(map.keys())[i] ?? null; },
      removeItem(k: string) { map.delete(k); },
      setItem(k: string, v: string) { map.set(k, String(v)); },
    } as Storage;
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mkStore();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = mkStore();
}

describe('Front page: Panchang, and no ad when the app opens', () => {
  const origWindow = (globalThis as unknown as { window?: Window }).window;

  beforeEach(() => {
    installMemoryStorages();
    entitlementService.resetSandboxState();
  });

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: Window }).window;
    } else {
      (globalThis as unknown as { window?: Window }).window = origWindow;
    }
  });

  it('opens Panjika (ପାଞ୍ଜି / पंचांग) as default Front Page when no tab query or hash is provided', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    const html = renderToString(<App />);
    expect(html).toContain('Bhagavad Gita');
    expect(html).toContain('Kala Bela');
    expect(html).toContain('Vara Bela');
    expect(html).not.toContain('Monthly View');
  });

  it('no ad is planned when the app opens', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).not.toMatch(/LaunchAd|InterstitialAd|SmartBannerAd/);
  });
});
