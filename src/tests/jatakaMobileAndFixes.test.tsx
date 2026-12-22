import React from 'react';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { searchLocalLocations } from '../core/jataka/odisha_geography_db';
import { buildDailyDestinyBriefing, getCivilDateInTimezone } from '../core/jataka/daily_horoscope_service';
import {
  getJatakaChapterForTab,
  JATAKA_MOBILE_CHAPTERS,
  JatakaMobileBottomNav,
  JatakaMobileChapterBar,
  JatakaMobileProfilePill,
  JatakaMobileStepFooter,
} from '../components/jataka/JatakaMobileHub';
import { KundaliRenderer, KundaliTab } from '../components/jataka/KundaliRenderer';
import { JatakaInputForm } from '../components/jataka/JatakaInputForm';
import { Kundali3DLazy } from '../components/jataka/Kundali3DLazy';
import { Star } from 'lucide-react';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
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
}

const ALL_27_TABS: readonly KundaliTab[] = [
  'overview',
  'chart',
  'planets',
  'specialLagnas',
  'panchanga',
  'vimsopaka',
  'nadi',
  'sacredNakshatra',
  'lifeDomains',
  'avakhada',
  'bhavas',
  'avasthas',
  'kp',
  'dailyGuide',
  'yearly',
  'shadbala',
  'vargottama',
  'ashtakavarga',
  'dashas',
  'yogas',
  'jaimini',
  'chalit',
  'gochara',
  'remedies',
  'predictions',
  'charts',
  'print',
];

describe('Jataka Mobile Hub & Audit Bug Fixes', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    globalThis.localStorage?.clear();
  });

  it('maps all 27 KundaliTab modules cleanly into 5 guided mobile chapters without gaps or duplicates', () => {
    const mapped = JATAKA_MOBILE_CHAPTERS.flatMap(c => c.tabIds);
    expect(mapped.length).toBe(27);
    expect(new Set(mapped).size).toBe(27);
    for (const tab of ALL_27_TABS) {
      expect(mapped).toContain(tab);
      const ch = getJatakaChapterForTab(tab);
      expect(JATAKA_MOBILE_CHAPTERS.some(c => c.id === ch)).toBe(true);
    }
  });

  it('ranks Jaipur (Rajasthan) above parenthetical Odisha hamlets and suppresses Odisha remedies outside Odisha', () => {
    const results = searchLocalLocations('Jaipur');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name.en.toLowerCase()).toBe('jaipur');
    expect(results[0].state.en.toLowerCase()).toContain('rajasthan');

    const utc = parseDateTimeWithTimezone('1995-05-12', '10:15:00', 5.5);
    const jaipurChart = calculateBirthChart('Neha', utc, 26.9124, 75.7873, 'Jaipur, Rajasthan', 'female', 5.5);
    expect(jaipurChart.remedies.jagannathRemedy.beshaLocalized?.en).not.toContain('Besha');
    expect(jaipurChart.remedies.jagannathRemedy.prasadLocalized?.en).not.toContain('Nirmalya');

    const sfUtc = parseDateTimeWithTimezone('1995-05-12', '10:15:00', -7);
    const sfChart = calculateBirthChart('Arjun', sfUtc, 37.7749, -122.4194, 'San Francisco, USA', 'male', -7);
    expect(sfChart.remedies.jagannathRemedy.beshaLocalized?.en).not.toContain('Besha');
    expect(sfChart.remedies.jagannathRemedy.prasadLocalized?.en).not.toContain('Nirmalya');
  });

  it('populates localized trilingual enemyYoniLocalized and doshaLocalized in Avakhada Chakra', () => {
    const utc = parseDateTimeWithTimezone('1995-05-12', '10:15:00', 5.5);
    const chart = calculateBirthChart('Test Native', utc, 19.8135, 85.8312, 'Puri, Odisha', 'male', 5.5);
    expect(chart.avakhada.yoni.enemyYoniLocalized?.or).toBeTruthy();
    expect(chart.avakhada.yoni.enemyYoniLocalized?.hi).toBeTruthy();
    expect(chart.avakhada.nadi.doshaLocalized?.or).toBeTruthy();
    expect(chart.avakhada.nadi.doshaLocalized?.hi).toBeTruthy();
  });

  it('computes civil date in chart timezone and builds daily briefing cleanly', () => {
    const fixedUtc = new Date('2026-06-01T21:00:00Z'); // IST is 2026-06-02 02:30, NY (-4) is 2026-06-01 17:00
    const istDate = getCivilDateInTimezone(5.5, fixedUtc);
    const nyDate = getCivilDateInTimezone(-4, fixedUtc);
    expect(istDate.getDate()).toBe(2);
    expect(nyDate.getDate()).toBe(1);

    const chart = calculateBirthChart('Test Native', parseDateTimeWithTimezone('1998-08-15', '06:30:00', 5.5), 19.8135, 85.8312, 'Puri', 'male', 5.5);
    const briefing = buildDailyDestinyBriefing(chart);
    expect([0, 1, 2, 3]).toContain(briefing.goodCount);
    expect(briefing.wearColor.or).toBeTruthy();
    expect(briefing.wearColor.hi).toBeTruthy();
  });

  it('renders v2 phone hub components, sheet-mode form, lazy 3D shell, and full KundaliRenderer SSR cleanly across languages without throwing', () => {
    const sampleLoc = searchLocalLocations('Puri')[0];
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const pillHtml = renderToStaticMarkup(
        <I18nProvider>
          <JatakaMobileProfilePill
            nativeName=""
            birthDateLabel="04-04-2000"
            birthTimeLabel="06:30"
            placeLabel="Puri"
            ascSign="Mesha"
            primaryRashi="Simha"
            localizedAscLabel="Mesha"
            language={lang}
            isFormOpen={false}
            onToggleForm={() => {}}
            isSampleActive={false}
            hasSavedPrimary={false}
            onLoadSample={() => {}}
            onResetForm={() => {}}
            onOpenPrintPreview={() => {}}
          />
          <JatakaMobileChapterBar
            activeTab="overview"
            onSelectTab={() => {}}
            allTabsMeta={ALL_27_TABS.map(id => ({ id, label: { en: id, hi: id, or: id }, icon: Star }))}
            canAccessTab={() => true}
            language={lang}
            totalSectionsCount={27}
            formattedTotalSections="27"
            onOpenQuickJump={() => {}}
          />
          <JatakaMobileBottomNav activeTab="overview" onSelectTab={() => {}} language={lang} />
          <JatakaMobileStepFooter activeTab="overview" onSelectTab={() => {}} language={lang} />
          <JatakaInputForm
            nativeName="Test"
            setNativeName={() => {}}
            gender="male"
            setGender={() => {}}
            birthDateStr="2000-04-04"
            setBirthDateStr={() => {}}
            birthTimeStr="06:30:00"
            setBirthTimeStr={() => {}}
            selectedLocation={sampleLoc}
            onSelectLocation={() => {}}
            chartStyle="east"
            setChartStyle={() => {}}
            divisionalChart="D1"
            setDivisionalChart={() => {}}
            ascSign="Mesha"
            ascDegree={10}
            sheetMode
          />
        </I18nProvider>
      );
      expect(pillHtml).toContain('data-testid="jataka-mobile-profile-pill"');
      expect(pillHtml).toContain('data-testid="jataka-mobile-chapter-bar"');
      expect(pillHtml).toContain('data-testid="jataka-mobile-bottom-nav"');
      expect(pillHtml).toContain('data-testid="jataka-mobile-step-footer"');
      expect(pillHtml).toContain('data-testid="jataka-input-form-sheet"');
      expect(pillHtml).toContain('data-testid="jataka-all-sections-btn"');

      const lazy3dHtml = renderToStaticMarkup(
        <I18nProvider>
          <Kundali3DLazy houses={[]} vargaCode="D1" compact />
        </I18nProvider>
      );
      expect(lazy3dHtml).toContain('data-testid="kundali-3d-loading"');
    }

    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const rendererHtml = renderToStaticMarkup(
        <I18nProvider>
          <KundaliRenderer />
        </I18nProvider>
      );
      // Dec 2026 phone home: a new user sees the welcome card (no made-up chart),
      // and the old chapter bar / bottom nav are gone (tools open as screens).
      expect(rendererHtml).toContain('data-testid="jataka-phone-welcome"');
      expect(rendererHtml).not.toContain('data-testid="jataka-mobile-chapter-bar"');
      expect(rendererHtml).not.toContain('data-testid="jataka-mobile-bottom-nav"');
      expect(rendererHtml).toContain('data-testid="overview-2d-kundali-chart"');
      // Quick Map duplicate navigation & inline DailyDestiny audio uploader must NOT clutter initial overview fold
      expect(rendererHtml).not.toContain('data-testid="jataka-mobile-quick-map"');
      expect(rendererHtml).not.toContain('Upload Own Audio');
    }
  });
});
