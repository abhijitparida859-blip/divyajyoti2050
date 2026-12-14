import React from 'react';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { PLANNER_ALL_FREE } from '../core/commerce/plannerFreePreview';
import { MuhurtaFinderPanel } from '../components/todo/MuhurtaFinderPanel';
import { SmartBannerAd } from '../components/commerce/SmartBannerAd';

const read = (p: string) => readFileSync(p, 'utf8');

describe('Planner free preview (one switch)', () => {
  it('is on for now, and every Planner gate reads the same switch', () => {
    expect(PLANNER_ALL_FREE).toBe(true);
    // The muhurta finder now lives on the Calendar page; the Planner links there
    expect(read('src/components/todo/SmartVedicTodo.tsx')).toMatch(/requestCalendarScreen\('muhurta'\)/);
    expect(read('src/components/todo/VedicWatchLogoModal.tsx')).toMatch(/PLANNER_ALL_FREE \|\| entitlementService\.canUseWatchLogo/);
    expect(read('src/components/commerce/SmartBannerAd.tsx')).toMatch(/activeTab === 'todo' && PLANNER_ALL_FREE/);
  });

  it('Planner muhurta finder shows every range with no price, ad or lock, and starts at 30 days', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <MuhurtaFinderPanel allFree lat={20.2961} lon={85.8245} cityLabel="Bhubaneswar" defaultYear={2026} defaultMonth={11} />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="muhurta-scan-365d-btn"');
    expect(html).not.toMatch(/₹|1 ad|१ विज्ञापन/);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="muhurta-scan-30d-btn"/);
  });

  it('Calendar muhurta screen (no allFree) keeps its prices, and the ad strip hides only on the Planner tab', () => {
    const calHtml = renderToStaticMarkup(
      <I18nProvider>
        <MuhurtaFinderPanel lat={20.2961} lon={85.8245} cityLabel="Bhubaneswar" defaultYear={2026} defaultMonth={11} />
      </I18nProvider>
    );
    expect(calHtml).toMatch(/aria-pressed="true"[^>]*data-testid="muhurta-scan-7d-btn"/);
    expect(renderToStaticMarkup(<I18nProvider><SmartBannerAd activeTab="todo" /></I18nProvider>)).toBe('');
    expect(renderToStaticMarkup(<I18nProvider><SmartBannerAd activeTab="calendar" /></I18nProvider>)).toContain('smart-banner-ad');
  });
});
