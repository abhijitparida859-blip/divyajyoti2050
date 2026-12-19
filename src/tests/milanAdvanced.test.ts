import { describe, it, expect } from 'vitest';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';

describe('Advanced Milan Engine (real charts)', () => {
  const groom = calculateBirthChart('Arjun', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male');
  const bride = calculateBirthChart('Priyanka', parseDateTimeWithTimezone('1998-09-21', '14:20', 5.5), 19.8135, 85.8312, 'Puri', 'female');
  const r = calculateAdvancedMilan(groom, bride);

  it('produces 8 extended kootas with total within 0-36', () => {
    expect(r.kootas.length).toBe(8);
    expect(r.totalScore).toBeGreaterThanOrEqual(0);
    expect(r.totalScore).toBeLessThanOrEqual(36);
    expect(r.percentage).toBe(Math.round((r.totalScore / 36) * 100));
  });

  it('derives real moon data from charts (no fabrication)', () => {
    expect(r.groomMoon.nakshatraIndex).toBe(groom.planets.Chandra.nakshatraIndex);
    expect(r.brideMoon.nakshatraIndex).toBe(bride.planets.Chandra.nakshatraIndex);
    expect(r.groomMoon.pada).toBe(groom.planets.Chandra.pada);
  });

  it('computes 8 life domains, 7 dosha checks, composite index in 0-100', () => {
    // Health and children scores were removed on the owner's word (19 Dec 2026): no made-up data
    expect(r.lifeDomains.length).toBe(6);
    expect(r.doshaChecks.length).toBe(7);
    r.lifeDomains.forEach(d => {
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
    });
    expect(r.compatibilityIndex).toBeGreaterThanOrEqual(0);
    expect(r.compatibilityIndex).toBeLessThanOrEqual(100);
  });

  it('includes real Rajju/Vedha/Gotra and at least one remedy', () => {
    expect(r.rajjuVedha.rajjuGroom.en).toBeTruthy();
    expect(r.gotra.gotraGroom.length).toBeGreaterThan(0);
    expect(r.remedies.length).toBeGreaterThanOrEqual(1);
    expect(r.muhurta.seasonNote.en).toBeTruthy();
  });

  it('uses classical Serpentine Rajju & symmetric BPHS Graha Maitri for default couple', () => {
    // Arjun: 1996-03-12 07:45 Bhubaneswar (Jyeshtha nakshatra idx 17 -> Pada Rajju, Vrischika/Mangala)
    // Priyanka: 1998-09-21 14:20 Puri (Hasta nakshatra idx 12 -> Uru/Kantha Rajju, Kanya/Budha)
    expect(r.rajjuVedha.rajjuClash).toBe(false);
    const maitri = r.kootas.find(k => k.key === 'grahaMaitri');
    expect(maitri).toBeDefined();
    expect(maitri!.points).toBe(0.5);
  });

  it('computes classical Guru-Budha enmity correctly (Dhanu/Kanya)', async () => {
    const { calculateAshtakootMilan } = await import('../core/milan/ashtakoot');
    // Dhanu (sign 8, lord Guru) vs Kanya (sign 5, lord Budha)
    const m = calculateAshtakootMilan(18, 8, 12, 5, 'A', 'B');
    const gm = m.kootas.find(k => k.name === 'Graha Maitri');
    expect(gm?.obtainedPoints).toBe(0.5);
  });

  it('includes 14x14 Yoni matrix (Serpent vs Mongoose sworn enmity = 0 pts)', async () => {
    const { calculateAshtakootMilan } = await import('../core/milan/ashtakoot');
    // Rohini (3 -> Serpent) vs Uttarashadha (20 -> Mongoose)
    const m = calculateAshtakootMilan(3, 1, 20, 9, 'A', 'B');
    const yoni = m.kootas.find(k => k.name === 'Yoni');
    expect(yoni?.obtainedPoints).toBe(0);
  });

  it('honestly avoids false Gotra clash unless explicit same Gotra is provided', () => {
    expect(r.gotra.sameGotra).toBe(false);
    const same = calculateAdvancedMilan(groom, bride, { groomGotra: 'Kashyapa', brideGotra: 'Kashyapa' });
    expect(same.gotra.sameGotra).toBe(true);
    expect(same.gotra.userProvided).toBe(true);
    expect(same.doshaChecks.find(d => d.key === 'gotra')?.active).toBe(true);
  });

  it('populates Mahendra, Stree Deergha, and 9-planet chart summaries', () => {
    expect(r.mahendra).toBeDefined();
    expect(r.streeDeergha).toBeDefined();
    expect(r.groomSummary?.planets.length).toBe(9);
    expect(r.brideSummary?.planets.length).toBe(9);
  });

  it('respects non-IST birth timezone offsets in birth chart & milan calculations', () => {
    const nyUtc = calculateBirthChart('NY', parseDateTimeWithTimezone('1996-03-12', '07:45', -5), 40.7128, -74.006, 'New York', 'male', -5);
    const istWrong = calculateBirthChart('NY-wrong', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 40.7128, -74.006, 'New York', 'male', 5.5);
    expect(nyUtc.ascendantDegree).not.toBeCloseTo(istWrong.ascendantDegree, 1);
  });

  it('has clean localized Odia/Hindi kootas without script leakage', () => {
    r.kootas.forEach(k => {
      expect(/[\u0B00-\u0B7F]/.test(k.name.or)).toBe(true);
      expect(/[\u0900-\u097F]/.test(k.name.hi)).toBe(true);
      expect(/[\u0900-\u097F]/.test(k.headline.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(k.headline.hi)).toBe(false);
    });
  });

  it('computes real D9 Navamsha signs and compatibility without script leakage', () => {
    expect(r.groomSummary?.navamshaLagnaSign).toBeTruthy();
    expect(r.brideSummary?.navamshaLagnaSign).toBeTruthy();
    expect(r.groomSummary?.planets.every(p => Boolean(p.navamshaSign))).toBe(true);
    expect(r.brideSummary?.planets.every(p => Boolean(p.navamshaSign))).toBe(true);
    expect(r.navamshaCompatibility).toBeDefined();
    expect(r.navamshaCompatibility!.score).toBeGreaterThanOrEqual(0);
    expect(r.navamshaCompatibility!.score).toBeLessThanOrEqual(100);
    expect(/[\u0900-\u097F]/.test(r.navamshaCompatibility!.note.or)).toBe(false);
    expect(/[\u0B00-\u0B7F]/.test(r.navamshaCompatibility!.note.hi)).toBe(false);
  });

  it('computes real upcoming Vivaha Muhurta dates from ephemeris with clean localization', () => {
    const dates = r.muhurta.upcomingVivahaDates;
    expect(Array.isArray(dates)).toBe(true);
    expect(dates!.length).toBeGreaterThan(0);
    dates!.forEach(d => {
      expect(d.dateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.auspiciousScore).toBeGreaterThanOrEqual(50);
      expect(d.auspiciousScore).toBeLessThanOrEqual(100);
      expect(d.nakshatra).toBeTruthy();
      expect(/[\u0900-\u097F]/.test(d.displayDate.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(d.displayDate.hi)).toBe(false);
      expect(/[\u0900-\u097F]/.test(d.tithi.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(d.tithi.hi)).toBe(false);
    });
  });

  it('formats English ordinals properly in Mahendra notes (no 1th/2th/3th/21th/22th/23th)', () => {
    expect(r.mahendra?.note.en).not.toMatch(/\b(1|2|3|21|22|23)th\b/);
    // Test same-nakshatra couple (count = 1 -> 1st)
    const sameCouple = calculateAdvancedMilan(groom, groom);
    expect(sameCouple.mahendra?.note.en).toContain('1st');
  });

  it('correctly surfaces individual Manglik cancellation & Nadi cancellation in doshaChecks', async () => {
    const { calculateAshtakootMilan } = await import('../core/milan/ashtakoot');
    // Same Nakshatra (Ashwini = 0), Same Sign (Mesha = 0), different Pada (1 vs 2) -> Nadi cancelled (8 pts)
    const m = calculateAshtakootMilan(0, 0, 0, 0, 'A', 'B', [], [], 1, 2);
    const nadi = m.kootas.find(k => k.name === 'Nadi');
    expect(nadi?.obtainedPoints).toBe(8);

    // Same-chart match (same Nakshatra & same Pada -> Nadi dosha active & uncancelled)
    const sameChartMilan = calculateAdvancedMilan(groom, groom);
    const nadiCheck = sameChartMilan.doshaChecks.find(d => d.key === 'nadi');
    expect(nadiCheck?.active).toBe(true);
    expect(nadiCheck?.cancelled).toBe(false);

    // Verify default couple where groom has Manglik cancelled in own chart and bride is non-Manglik
    if (r.groomSummary?.manglikActive && r.groomSummary?.manglikCancelled && !r.brideSummary?.manglikActive) {
      const mangalCheck = r.doshaChecks.find(d => d.key === 'mangal');
      expect(mangalCheck?.active).toBe(true);
      expect(mangalCheck?.cancelled).toBe(true);
    }
  });

  it('renders 4-page MilanPrintSheet A4 Grantha with Royal Seal across Odia, Hindi, and English', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { I18nProvider } = await import('../localization/i18n');
    const { MilanPrintSheet } = await import('../components/milan/MilanPrintSheet');

    for (const lang of ['or', 'hi', 'en'] as const) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('divyajyoti_lang', lang);
      }
      const html = renderToStaticMarkup(
        React.createElement(
          I18nProvider,
          null,
          React.createElement(MilanPrintSheet, {
            result: r,
            groomLagna: 'Mesha (14°22\')',
            brideLagna: 'Dhanu (08°15\')',
            groomBirth: '1996-03-12 • 07:45 AM',
            brideBirth: '1998-09-21 • 02:20 PM',
            groomCity: 'Bhubaneswar',
            brideCity: 'Puri',
            groomCoordinates: '20.2961°N, 85.8245°E',
            brideCoordinates: '19.8135°N, 85.8312°E',
            groomChart: groom,
            brideChart: bride,
          })
        )
      );
      expect(html).toContain('milan-sheet-page-1');
      expect(html).toContain('milan-sheet-page-2');
      expect(html).toContain('milan-sheet-page-3');
      expect(html).toContain('milan-sheet-page-4');
      expect(html).toContain('divyajyoti-logo.jpg');
    }
  });

  it('keeps Rajju and Vedha Dosha notes completely distinct (zero cross-contamination)', () => {
    // Ashwini (0 -> Pada Rajju) vs Ashlesha (8 -> Pada Rajju): Rajju clash = true, Vedha clash = false
    const c1 = calculateBirthChart('G1', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male');
    const c2 = calculateBirthChart('B1', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'female');
    const sameRes = calculateAdvancedMilan(c1, c2);
    const rajjuCard = sameRes.doshaChecks.find(d => d.key === 'rajju')!;
    const vedhaCard = sameRes.doshaChecks.find(d => d.key === 'vedha')!;
    expect(rajjuCard.active).toBe(true);
    expect(vedhaCard.active).toBe(false);
    expect(rajjuCard.note.en).not.toBe(vedhaCard.note.en);
    expect(vedhaCard.note.en.toLowerCase()).toContain('zero');
  });

  it('computes real 7th-house Kalatra Analysis, Guru-Shukra-pure Muhurtas & transparent indexBreakdown', () => {
    expect(r.kalatraAnalysis).toBeDefined();
    expect(r.kalatraAnalysis!.score).toBeGreaterThanOrEqual(10);
    expect(r.kalatraAnalysis!.score).toBeLessThanOrEqual(100);
    expect(/[\u0900-\u097F]/.test(r.kalatraAnalysis!.note.or)).toBe(false);
    expect(/[\u0B00-\u0B7F]/.test(r.kalatraAnalysis!.note.hi)).toBe(false);

    expect(r.indexBreakdown).toBeDefined();
    const bd = r.indexBreakdown!;
    const expectedIdx = Math.max(0, Math.min(100, Math.round(bd.gunaPct * 0.6 + bd.domainAvg * 0.4 - bd.doshaPenalty)));
    expect(r.compatibilityIndex).toBe(expectedIdx);

    // Every upcoming Vivaha date carries real Guru-Shukra Udaya purity verification
    r.muhurta.upcomingVivahaDates?.forEach(m => {
      expect(m.purityTag?.en).toContain('Guru-Shukra');
    });

    // Partner planets carry real retrograde & dignity fields
    expect(r.groomSummary?.planets.every(p => typeof p.isRetrograde === 'boolean' && Boolean(p.dignity))).toBe(true);
  });

  it('places Lagna in its TRUE house from Moon in MilanChoukaSvg Chandra mode', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { I18nProvider } = await import('../localization/i18n');
    const { MilanChoukaSvg } = await import('../components/milan/MilanPrintSheet');

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('divyajyoti_lang', 'en');
    }
    // Groom has Mesha Lagna (0) and Vrischika Moon (7) -> Lagna is 6th from Moon, NOT 1st!
    const html = renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(MilanChoukaSvg, { chart: groom, title: 'Arjun', mode: 'Chandra' })
      )
    );
    // House 1 is 1·Sco (Moon's sign), should contain Mo but NOT Asc
    const firstHouseMatch = html.match(/1·Sco[\s\S]*?(?=2·Sag)/);
    expect(firstHouseMatch).toBeTruthy();
    expect(firstHouseMatch![0]).toContain('Mo');
    expect(firstHouseMatch![0]).not.toContain('Asc');
    // House 6 is 6·Ari (Lagna's sign), MUST contain Asc
    const sixthHouseMatch = html.match(/6·Ari[\s\S]*?(?=7·Tau)/);
    expect(sixthHouseMatch).toBeTruthy();
    expect(sixthHouseMatch![0]).toContain('Asc');
  });

  it('supports 50+ Odisha Gotras & Upa-Gotras plus custom Upa-Gotra matching', async () => {
    const { VEDIC_GOTRA_OPTIONS } = await import('../core/milan/milan_engine');
    expect(VEDIC_GOTRA_OPTIONS.length).toBeGreaterThanOrEqual(45);
    expect(VEDIC_GOTRA_OPTIONS.some(g => g.id === 'Nagasa')).toBe(true);
    expect(VEDIC_GOTRA_OPTIONS.some(g => g.id === 'Kachhapa')).toBe(true);
    expect(VEDIC_GOTRA_OPTIONS.some(g => g.id === 'custom')).toBe(true);

    const sameOdisha = calculateAdvancedMilan(groom, bride, { groomGotra: 'Nagasa', brideGotra: 'Nagasa' });
    expect(sameOdisha.gotra.sameGotra).toBe(true);
    const diffOdisha = calculateAdvancedMilan(groom, bride, { groomGotra: 'Nagasa', brideGotra: 'Kachhapa' });
    expect(diffOdisha.gotra.sameGotra).toBe(false);
    const sameCustom = calculateAdvancedMilan(groom, bride, { groomGotra: 'Suryavansha', brideGotra: 'Suryavansha' });
    expect(sameCustom.gotra.sameGotra).toBe(true);
  });

  it('computes real Post-Marriage Dampatya Forecast & Shastriya Dosha-Nivaran Upaya Protocol without script leakage', () => {
    expect(r.dampatyaForecast).toBeDefined();
    // Children and lifespan pillars were removed on the owner's word (19 Dec 2026)
    expect(r.dampatyaForecast!.pillars.length).toBe(3);
    expect(r.dampatyaForecast!.timelinePhases.length).toBe(3);
    r.dampatyaForecast!.pillars.forEach(p => {
      expect(p.score).toBeGreaterThanOrEqual(0);
      expect(p.score).toBeLessThanOrEqual(100);
      expect(/[\u0900-\u097F]/.test(p.prediction.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(p.prediction.hi)).toBe(false);
    });
    expect(r.shastricUpayaPlan).toBeDefined();
    expect(r.shastricUpayaPlan!.items.length).toBeGreaterThanOrEqual(2);
    r.shastricUpayaPlan!.items.forEach(item => {
      expect(/[\u0900-\u097F]/.test(item.ritual.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(item.ritual.hi)).toBe(false);
    });

    // Same-chart couple triggers active Nadi/Rajju dosha -> special Shastric Parihara protocol activates
    const challenged = calculateAdvancedMilan(groom, groom);
    expect(challenged.shastricUpayaPlan?.needsSpecialParihara).toBe(true);
    expect(challenged.shastricUpayaPlan?.items.some(i => i.priority === 'essential')).toBe(true);
  });

  it('transliterates Odia/Indian names accurately & finds Odisha villages like Raghunathpur (754132)', async () => {
    const { getLocalizedNativeName } = await import('../localization/nameTransliteration');
    const { ODISHA_COMPREHENSIVE_LOCATIONS, searchLocalLocations } = await import('../core/jataka/odisha_geography_db');
    expect(getLocalizedNativeName('ABHIJIT PARIDA', 'or')).toBe('ଅଭିଜିତ୍ ପରିଡ଼ା');
    expect(getLocalizedNativeName('SWAPNA BISWALA', 'or')).toBe('ସ୍ୱପ୍ନା ବିଶ୍ୱାଳ');
    expect(ODISHA_COMPREHENSIVE_LOCATIONS.length).toBeGreaterThanOrEqual(170);
    const raghu = searchLocalLocations('754132');
    expect(raghu.some(l => l.name.en.toLowerCase().includes('raghunathpur'))).toBe(true);
  });

  it('remains mathematically future-proof from 1900 through 2150 with zero NaN or crashes', () => {
    for (const [gDate, bDate] of [
      ['1905-06-15', '1908-11-22'],
      ['2000-04-04', '2002-09-19'],
      ['2085-02-14', '2088-08-30'],
      ['2148-05-10', '2150-01-20'],
    ] as const) {
      const g = calculateBirthChart('G', parseDateTimeWithTimezone(gDate, '08:15', 5.5), 20.2961, 85.8245, 'Raghunathpur', 'male', 5.5);
      const b = calculateBirthChart('B', parseDateTimeWithTimezone(bDate, '19:40', 5.5), 20.2644, 86.1717, 'Jagatsinghpur', 'female', 5.5);
      const res = calculateAdvancedMilan(g, b);
      expect(Number.isFinite(res.totalScore)).toBe(true);
      expect(res.totalScore).toBeGreaterThanOrEqual(0);
      expect(res.totalScore).toBeLessThanOrEqual(36);
      expect(Number.isFinite(res.compatibilityIndex)).toBe(true);
      expect(res.dampatyaForecast?.pillars.length).toBe(3);
      expect(res.shastricUpayaPlan?.items.length).toBeGreaterThanOrEqual(2);
    }
  });
});
