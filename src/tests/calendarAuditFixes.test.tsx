import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { civilDate, getIstCivilDateParts } from '../core/astronomy/istTime';
import {
  ODISHA_CITIES,
  ODIA_PANJIKA_EDITIONS,
  calculateMonthMuhurtas,
  calculateOdiaCalendarDay,
  generateVedicSankalpa,
} from '../core/panjika/odia_calendar_engine';
import {
  FESTIVAL_PUJA_SAMAGRI_KITS,
  calculateVedicTithiAnniversary,
} from '../core/panjika/tithiAnniversaryEngine';
import {
  PHOTO_SCENIC_FRAMES,
  VIDEO_SCENIC_FRAMES,
} from '../core/social/scenicFramesCatalog';
import { shareOrDownloadStatusCard } from '../core/social/statusCardRenderer';
import { printImageDataUrl } from '../core/share/mobilePosterShare';
import { entitlementService } from '../core/commerce/entitlementService';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { I18nProvider } from '../localization/i18n';
import {
  CALENDAR_MOBILE_SECTIONS,
  CalendarMobileStepFooter,
  CalendarMobileTabStrip,
} from '../components/calendar/CalendarMobileHub';
import { OdiaAdvancedDailyGuidance } from '../components/calendar/OdiaAdvancedDailyGuidance';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { MuhurtaFinderPanel } from '../components/todo/MuhurtaFinderPanel';

function renderWithLang(lang: 'or' | 'hi' | 'en', node: React.ReactElement): string {
  const store = new Map<string, string>([['divyajyoti_lang', lang]]);
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  return renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>);
}

describe('Vedic Calendar (#calendar) Mobile Hub & Deep Bug Audit Regressions', () => {
  beforeEach(() => {
    entitlementService.deleteAllLocalUserData();
  });

  it('1. Renders CalendarMobileHub 4-chapter tabs, active selection, All-mode toggle & Step Footer', () => {
    expect(CALENDAR_MOBILE_SECTIONS.map((s) => s.id)).toEqual([
      'day',
      'guidance',
      'festivals',
      'studio',
    ]);

    const htmlDay = renderWithLang(
      'or',
      <>
        <CalendarMobileTabStrip
          activeSection="day"
          allMode={false}
          onSelectSection={() => {}}
          onToggleAllMode={() => {}}
          language="or"
          stickyTopPx={84}
          festivalCount={7}
          formatNumber={(n) => String(n)}
        />
        <CalendarMobileStepFooter
          activeSection="day"
          onSelectSection={() => {}}
          language="or"
          formatNumber={(n) => String(n)}
        />
      </>
    );

    expect(htmlDay).toContain('data-testid="calendar-mobile-hub-tabs"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-tab-day"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-tab-guidance"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-tab-festivals"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-tab-studio"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-view-toggle"');
    expect(htmlDay).toContain('data-testid="calendar-mobile-step-footer"');
    expect(htmlDay).toContain('1/4');

    const htmlLast = renderWithLang(
      'en',
      <CalendarMobileStepFooter
        activeSection="studio"
        onSelectSection={() => {}}
        language="en"
        formatNumber={(n) => String(n)}
      />
    );
    expect(htmlLast).toContain('Step 4/4');
    expect(htmlLast).toContain('Back to Selected Day');
  });

  it('2. Avoids claiming Abhijit Muhurta is auspicious on Wednesdays across Engine & Daily Guidance', () => {
    // Find a source date whose 2026 Janmatithi lands on Wednesday (weekdayIdx === 3)
    let wedMatchOdisha: ReturnType<typeof calculateVedicTithiAnniversary> = null;
    for (let d = 1; d <= 20; d++) {
      const candidate = calculateVedicTithiAnniversary({
        mode: 'janmatithi',
        sourceDateStr: `1995-05-${String(d).padStart(2, '0')}`,
        targetYear: 2026,
        lat: ODISHA_CITIES[0].lat,
        lon: ODISHA_CITIES[0].lon,
        editionId: 'kohinoor',
        stateEn: 'Odisha',
      });
      if (candidate && candidate.matchedDayInfo.weekdayIdx === 3) {
        wedMatchOdisha = candidate;
        break;
      }
    }
    expect(wedMatchOdisha).not.toBeNull();
    expect(wedMatchOdisha!.matchedDayInfo.panjika.muhurtas.abhijit.isAuspicious).toBe(false);
    expect(wedMatchOdisha!.observanceWindow.en).toContain('Vijaya Muhurta');
    expect(wedMatchOdisha!.observanceWindow.en).not.toContain('Abhijit Muhurta');

    const wedDayInfo = wedMatchOdisha!.matchedDayInfo;
    const guidanceWedEn = renderWithLang(
      'en',
      <OdiaAdvancedDailyGuidance
        dayInfo={wedDayInfo}
        language="en"
        selectedPanjika={ODIA_PANJIKA_EDITIONS[0]}
        selectedCity={ODISHA_CITIES[0]}
        currentYear={2026}
        currentMonth={wedDayInfo.gregorianMonth}
        isViewingToday={false}
      />
    );
    expect(guidanceWedEn).toContain('Vijaya Muhurta');
    expect(guidanceWedEn).toContain('Selected Date Shastric &amp; Life Guidance');
    expect(guidanceWedEn).not.toContain("Today's Prohibited Food");
  });

  it('3. Contains ZERO Bengali Unicode glyphs across Tithi Engine & Scenic Catalog and formats Odia ranges purely', () => {
    const bengaliRe = /[\u0980-\u09FF]/;
    for (const kit of FESTIVAL_PUJA_SAMAGRI_KITS) {
      const combined = JSON.stringify(kit);
      expect(combined).not.toMatch(bengaliRe);
    }
    for (const frame of [...PHOTO_SCENIC_FRAMES, ...VIDEO_SCENIC_FRAMES]) {
      const combined = JSON.stringify(frame);
      expect(combined).not.toMatch(bengaliRe);
    }

    const res = calculateVedicTithiAnniversary({
      mode: 'shraddha',
      sourceDateStr: '2001-09-12',
      targetYear: 2026,
      lat: ODISHA_CITIES[0].lat,
      lon: ODISHA_CITIES[0].lon,
      editionId: 'kohinoor',
      stateEn: 'Odisha',
    });
    expect(res).not.toBeNull();
    expect(JSON.stringify(res)).not.toMatch(bengaliRe);
    expect(res!.observanceWindow.or).not.toMatch(/\b(AM|PM|IST)\b/i);
    expect(res!.observanceWindow.hi).not.toMatch(/\b(AM|PM|IST)\b/i);
  });

  it('4. Renders Printable Wall Calendar in Hindi with ZERO AM/PM leaks and accurate east-of-IST muhurta dates', () => {
    const puri = ODISHA_CITIES[0];
    const decDays = Array.from({ length: 31 }, (_, i) =>
      calculateOdiaCalendarDay(civilDate(2026, 11, i + 1), puri.lat, puri.lon, 'kohinoor', 'Odisha')
    );
    const decMuhurtas = calculateMonthMuhurtas(2026, 11, puri.lat, puri.lon, 'kohinoor', decDays, 'Odisha');

    // Verify civil date parsing invariant matches m.dateStr
    for (const m of decMuhurtas) {
      expect(m.dateStr).toMatch(/^2026-12-\d{2}$/);
      const parts = m.dateStr.split('-').map(Number);
      expect(parts[2]).toBeGreaterThanOrEqual(1);
      expect(parts[2]).toBeLessThanOrEqual(31);
    }

    const htmlHi = renderWithLang(
      'hi',
      <OdiaPrintableWallCalendar
        currentYear={2026}
        currentMonth={11}
        selectedCity={puri}
        selectedPanjika={ODIA_PANJIKA_EDITIONS[0]}
        monthDays={decDays}
        monthMuhurtas={decMuhurtas}
        primaryOdiaSolarMonth={decDays[15].odiaSolarMonth}
        language="hi"
        isPreviewModal={false}
      />
    );

    expect(htmlHi).not.toMatch(/\b\d{1,2}:\d{2}\s*(AM|PM)\b/i);
    expect(htmlHi).not.toContain('Greeting (e.g. Wish you a Happy Year)');
  });

  it('5. Produces script-pure English Vedic Sankalpa (zero Odia or Devanagari leaks) for both Odisha and Pan-India', () => {
    const odiaRegex = /[\u0B00-\u0B7F]/;
    const devanagariRegex = /[\u0900-\u097F]/;

    const puriDay = calculateOdiaCalendarDay(civilDate(2026, 10, 28), ODISHA_CITIES[0].lat, ODISHA_CITIES[0].lon, 'kohinoor', 'Odisha');
    const puriSankalpa = generateVedicSankalpa(puriDay, ODISHA_CITIES[0], undefined, undefined, undefined, false);
    expect(puriSankalpa.sanskritMantraEn).toBeTruthy();
    expect(puriSankalpa.sanskritMantraEn!).not.toMatch(odiaRegex);
    expect(puriSankalpa.sanskritMantraEn!).not.toMatch(devanagariRegex);

    const varanasi = getRepresentativeLocationForState('Uttar Pradesh');
    const kashiDay = calculateOdiaCalendarDay(civilDate(2026, 10, 28), varanasi.lat, varanasi.lon, 'kashi_purnimanta', 'Uttar Pradesh');
    const kashiSankalpa = generateVedicSankalpa(kashiDay, varanasi, undefined, undefined, undefined, false);
    expect(kashiSankalpa.sanskritMantraEn).toBeTruthy();
    expect(kashiSankalpa.sanskritMantraEn!).not.toMatch(odiaRegex);
    expect(kashiSankalpa.sanskritMantraEn!).not.toMatch(devanagariRegex);
  });

  it('6. Grants Acharya Unlimited prints on BOTH Personal and Business calendar tiers and preserves share/print helpers', () => {
    entitlementService.applyVerifiedPlan('acharya_annual', 'TEST-ACH-CAL', 'sandbox_preview');
    const personalCredit = entitlementService.consumeCalendarPrintCredit('personal');
    const businessCredit = entitlementService.consumeCalendarPrintCredit('business');
    expect(personalCredit.ok).toBe(true);
    expect(personalCredit.unlimited).toBe(true);
    expect(businessCredit.ok).toBe(true);
    expect(businessCredit.unlimited).toBe(true);

    expect(typeof shareOrDownloadStatusCard).toBe('function');
    expect(typeof printImageDataUrl).toBe('function');
  });

  it('7. Renders OdiaCalendarView SSR shell cleanly and MuhurtaFinderPanel with IST-anchored default date', () => {
    const calendarHtml = renderWithLang('en', <OdiaCalendarView />);
    expect(calendarHtml).toContain('monthly-calendar-grid');
    expect(calendarHtml).toContain('calendar-ui-disclaimer');

    const istNow = getIstCivilDateParts(new Date());
    const finderHtml = renderWithLang(
      'en',
      <MuhurtaFinderPanel
        lat={ODISHA_CITIES[0].lat}
        lon={ODISHA_CITIES[0].lon}
        cityLabel="Puri, Odisha"
        defaultYear={istNow.year}
        defaultMonth={istNow.month}
      />
    );
    expect(finderHtml).toContain(String(istNow.year));
  });
});
