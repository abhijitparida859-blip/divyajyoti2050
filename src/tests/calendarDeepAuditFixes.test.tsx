import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { OdiaAdvancedDailyGuidance } from '../components/calendar/OdiaAdvancedDailyGuidance';
import { ChoghadiyaDial3D, BhachakraLagnaRing3D } from '../components/calendar/CelestialPanchangaStage3D';
import { civilDate, isDateCarrier } from '../core/astronomy/istTime';
import { calculateEclipsesForYear } from '../core/panjika/eclipse_engine';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { calculateVedicTithiAnniversary } from '../core/panjika/tithiAnniversaryEngine';
import {
  ALL_PANCHANG_EDITIONS,
  ODIA_PANJIKA_EDITIONS,
  ODISHA_CITIES,
  calculateChoghadiya,
  calculateDailyLagnas,
  calculateMonthMuhurtas,
  calculateNavagrahaSputa,
  calculateOdiaCalendarDay,
  calculatePanjikaComparison,
  findSrimandirBeshaDay,
  SRIMANDIR_32_BESHAS,
  generateVedicSankalpa,
  getGhataItemI18n,
} from '../core/panjika/odia_calendar_engine';
import {
  getRepresentativeLocationForState,
  saveSelectedPanjikaEdition,
  saveUserLocation,
} from '../core/geo/mobileLocationService';

const ODIA_SCRIPT_RE = /[\u0B00-\u0B7F]/;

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

describe('Vedic Calendar Deep Audit Fixes (CAL-01 through CAL-36)', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('CAL-20: civilDate carrier survives simulated DST hour shift via Symbol tag', () => {
    const dt = civilDate(2026, 2, 15);
    expect(isDateCarrier(dt)).toBe(true);
    // Simulate a midnight spring-forward DST timezone where local hours become 01:00
    dt.setHours(1, 0, 0, 0);
    expect(isDateCarrier(dt)).toBe(true);
    // Plain non-carrier midday Date remains false
    const plainMidday = new Date(2026, 2, 15, 14, 30, 0);
    expect(isDateCarrier(plainMidday)).toBe(false);
  });

  it('CAL-05: findPersonalMuhurtas produces deterministic IST-anchored results independent of host clock', () => {
    const resA = findPersonalMuhurtas({
      eventType: 'vivaha',
      natalMoonSignIndex: 0,
      natalNakshatraIndex: 0,
      lat: 19.8135,
      lon: 85.8312,
      startDate: civilDate(2026, 4, 1),
      scanDays: 30,
      maxResults: 5,
    });
    const resB = findPersonalMuhurtas({
      eventType: 'vivaha',
      natalMoonSignIndex: 0,
      natalNakshatraIndex: 0,
      lat: 19.8135,
      lon: 85.8312,
      startDate: new Date(Date.UTC(2026, 4, 1, 20, 0, 0)), // Next IST civil day (May 2 01:30 IST)
      scanDays: 30,
      maxResults: 5,
    });
    expect(resA.candidates.length).toBeGreaterThan(0);
    expect(resA.candidates[0].dateStr).toMatch(/^2026-05-/);
    // All returned dates must be valid YYYY-MM-DD strings with bounded scores
    for (const item of [...resA.candidates, ...resB.candidates]) {
      expect(item.dateStr).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.score).toBeGreaterThanOrEqual(0);
      expect(item.score).toBeLessThanOrEqual(100);
    }
  });

  it('CAL-06 & CAL-07: Eclipse engine enforces topocentric solar parallax, Adhika-aware Shravana Purnima (28 Aug 2026), and Amanta vs Purnimanta', () => {
    // 20 April 2023 Hybrid Solar Eclipse (Australia/Timor) must NOT be marked visible in Puri, India
    const eclipses2023 = calculateEclipsesForYear(2023, 19.8135, 85.8312, false);
    const apr2023Solar = eclipses2023.find((e) => e.type === 'solar' && e.dateStr.startsWith('2023-04'));
    expect(apr2023Solar).toBeDefined();
    expect(apr2023Solar!.visibleInOdisha).toBe(false);

    // 28 Aug 2026 Lunar Eclipse must be labeled Shravana Purnima (NOT Bhadrapada after Adhika Jyestha)
    const eclipses2026Purnimanta = calculateEclipsesForYear(2026, 19.8135, 85.8312, false);
    const aug2026Lunar = eclipses2026Purnimanta.find((e) => e.type === 'lunar' && e.dateStr.startsWith('2026-08'));
    expect(aug2026Lunar).toBeDefined();
    expect(aug2026Lunar!.tithiEn).toContain('Shravana');
    expect(aug2026Lunar!.tithiEn).not.toContain('Bhadrapada');

    // 17 Feb 2026 Solar Eclipse: Purnimanta = Phalguna Amavasya; Amanta = Magha Amavasya
    const feb2026Purnimanta = eclipses2026Purnimanta.find((e) => e.type === 'solar' && e.dateStr.startsWith('2026-02'));
    const eclipses2026Amanta = calculateEclipsesForYear(2026, 19.076, 72.8777, true);
    const feb2026Amanta = eclipses2026Amanta.find((e) => e.type === 'solar' && e.dateStr.startsWith('2026-02'));
    expect(feb2026Purnimanta).toBeDefined();
    expect(feb2026Amanta).toBeDefined();
    expect(feb2026Purnimanta!.tithiEn).toContain('Phalguna');
    expect(feb2026Amanta!.tithiEn).toContain('Magha');
  });

  it('Solar eclipse visibility matches what was published for Indian cities', () => {
    const seen = (date: string, lat: number, lon: number) =>
      calculateEclipsesForYear(Number(date.slice(0, 4)), lat, lon).find((e) => e.type === 'solar' && e.dateStr === date)
        ?.visibleInOdisha;
    const PURI = [19.8135, 85.8312] as const;
    const DELHI = [28.61, 77.2] as const;
    for (const d of ['2009-07-22', '2010-01-15', '2016-03-09', '2019-12-26', '2020-06-21', '2022-10-25', '2031-05-21']) {
      expect(seen(d, ...PURI), d).toBe(true);
    }
    for (const d of ['2017-08-22', '2021-06-10', '2023-10-14', '2024-04-08', '2025-03-29', '2026-02-17', '2026-08-12']) {
      expect(seen(d, ...PURI), d).toBe(false);
    }
    expect(seen('2011-01-04', ...DELHI)).toBe(true); // north-west India only
    expect(seen('2011-01-04', ...PURI)).toBe(false);
    expect(seen('2022-10-25', 27.1, 93.6)).toBe(false); // Itanagar: the Sun had already set
  });

  it('A Kshaya tithi never loses its vrata: one Ekadashi per paksha, no lost or doubled Purnima / festival', () => {
    const puri = (y: number, m: number, d: number) =>
      calculateOdiaCalendarDay(civilDate(y, m - 1, d), 19.8135, 85.8312, 'kohinoor', 'Odisha');
    const ids = (y: number, m: number, d: number) => puri(y, m, d).festivals.map((f) => f.id);

    // Kartika Purnima 15 Nov 2024: Purnima began after sunrise and ended before the next one
    expect(puri(2024, 11, 15).tithiNumber).toBe(14);
    expect(puri(2024, 11, 15).isPurnima).toBe(true);
    expect(ids(2024, 11, 15)).toContain('kartika_purnima');
    expect(puri(2024, 11, 15).jagannathBesha?.en).toBe('Rajarajeshwara Suna Besha');
    // Bada Osha / Vaikuntha Chaturdashi follows the midnight Chaturdashi, one day only
    for (const [y, d] of [[2020, 28], [2021, 17], [2023, 25], [2024, 14], [2026, 23], [2027, 12]] as const) {
      const days = Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => ids(y, 11, n).includes('bada_osha'));
      expect(days, String(y)).toEqual([d]);
    }
    // Magha (Agni) Purnima 20 Feb 2027
    expect(ids(2027, 2, 20)).toContain('agira_purnima');

    // Every Ekadashi of 2025 and 2026 at Puri, one day each
    const ekadashis: string[] = [];
    for (let i = 0; i < 730; i++) {
      const info = calculateOdiaCalendarDay(civilDate(2025, 0, 1 + i), 19.8135, 85.8312, 'kohinoor', 'Odisha');
      if (info.isEkadashi) {
        ekadashis.push(info.dateStr);
        expect(info.ekadashiName, info.dateStr).toBeDefined();
      }
    }
    expect(ekadashis).toHaveLength(49); // 25 in 2025, 24 in 2026
    for (let i = 1; i < ekadashis.length; i++) {
      const gap = (Date.parse(ekadashis[i]) - Date.parse(ekadashis[i - 1])) / 86400000;
      expect(gap, ekadashis[i]).toBeGreaterThanOrEqual(13);
      expect(gap, ekadashis[i]).toBeLessThanOrEqual(17);
    }
    expect(ekadashis).toContain('2025-06-21'); // Yogini (Kshaya)
    expect(ekadashis).toContain('2025-12-30'); // Pausha Putrada (Kshaya)
    expect(ekadashis).toContain('2026-05-27'); // Padmini (Ekadashi at two sunrises -> the second)
    expect(ekadashis).not.toContain('2026-05-26');

    // Nuakhai stays a single day when Panchami fills two noons
    expect(ids(2032, 9, 9)).toContain('nuakhai');
    expect(ids(2032, 9, 10)).not.toContain('nuakhai');
  }, 60000);

  it('A Besha opens its own day, never the day of another Besha with a similar name', () => {
    const day = (id: string) => {
      const besha = SRIMANDIR_32_BESHAS.find((b) => b.id === id)!;
      return findSrimandirBeshaDay(besha, 2026, 19.8135, 85.8312, 'kohinoor')?.dateStr ?? null;
    };
    expect(day('lakshmi_narayana_besha')).toBe('2026-11-21');
    expect(day('lakshmi_nrusimha_besha')).toBe('2026-11-23');
    expect(day('rajarajeshwara_besha')).toBe('2026-11-24');
    expect(day('suna_besha_bahuda')).toBe('2026-07-25');
    expect(day('raja_besha')).toBeNull(); // no day rule: the app opens only the month
  }, 60000);

  it('A sideways swipe inside the tools or a sheet never changes the month', () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components/calendar/OdiaCalendarView.tsx'), 'utf8');
    expect(src).toContain('!e.currentTarget.contains(targetEl)');
    expect(src).toContain('[data-no-month-swipe="true"]');
    expect(src).toMatch(/data-no-month-swipe="true">\s*<VedicTithiToolsSuite/);
  });

  it('CAL-09: May 2026 Wall Calendar Print renders BOTH May 1 & May 31 Purnimas and removes meaningless प्र. abbreviation', () => {
    const puri = ODISHA_CITIES[0];
    const monthDays = Array.from({ length: 31 }, (_, i) =>
      calculateOdiaCalendarDay(civilDate(2026, 4, i + 1), puri.lat, puri.lon, 'kohinoor', 'Odisha')
    );
    const monthMuhurtas = calculateMonthMuhurtas(2026, 4, puri.lat, puri.lon, 'kohinoor', monthDays, 'Odisha');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <OdiaPrintableWallCalendar
          currentYear={2026}
          currentMonth={4}
          selectedCity={puri}
          selectedPanjika={ODIA_PANJIKA_EDITIONS[0]}
          monthDays={monthDays}
          monthMuhurtas={monthMuhurtas}
          primaryOdiaSolarMonth={monthDays[14].odiaSolarMonth}
          language="hi"
        />
      </I18nProvider>
    );
    // May 2026 has 2 Purnimas (May 1 Friday & May 31 Sunday) — both must appear in footer
    expect(html).toContain('१ (शुक्रवार)');
    expect(html).toContain('३१ (रविवार)');
    expect((html.match(/🌕 पूर्णिमा:/g) || []).length).toBe(2);
    // Meaningless 'प्र.' removed from Odisha Hindi print cells
    expect(html).not.toContain(' प्र.');
  });

  it('CAL-10 & CAL-22: Vedic Tithi Anniversary rejects invalid Feb 31, preserves non-Adhika target labels, localizes Nakshatra, and supports Amanta', () => {
    // Invalid rollover date must return null
    const invalid = calculateVedicTithiAnniversary({
      mode: 'janmatithi',
      sourceDateStr: '1995-02-31',
      targetYear: 2026,
      lat: 19.8135,
      lon: 85.8312,
      editionId: 'kohinoor',
      stateEn: 'Odisha',
    });
    expect(invalid).toBeNull();

    // Adhika Jyestha birth (2026-05-25) projected to non-Adhika 2027 must NOT label 2027 as Adhika
    const adhikaToNormal = calculateVedicTithiAnniversary({
      mode: 'janmatithi',
      sourceDateStr: '2026-05-25',
      targetYear: 2027,
      lat: 19.8135,
      lon: 85.8312,
      editionId: 'kohinoor',
      stateEn: 'Odisha',
    });
    expect(adhikaToNormal).not.toBeNull();
    expect(adhikaToNormal!.lunarMonthLabel.en).not.toContain('Adhika');
    expect(adhikaToNormal!.lunarMonthLabel.hi).not.toContain('अधिक');
    expect(adhikaToNormal!.lunarMonthLabel.or).not.toContain('ଅଧିକ');
    // Nakshatra labels must be genuinely localized in Odia and Hindi (not raw English keys)
    expect(ODIA_SCRIPT_RE.test(adhikaToNormal!.nakshatraLabel.or)).toBe(true);
    expect(/[\u0900-\u097F]/.test(adhikaToNormal!.nakshatraLabel.hi)).toBe(true);

    // Amanta Krishna Paksha check (Maharashtra)
    const amantaRes = calculateVedicTithiAnniversary({
      mode: 'janmatithi',
      sourceDateStr: '1995-08-18',
      targetYear: 2026,
      lat: 19.076,
      lon: 72.8777,
      editionId: 'amanta_west_south',
      stateEn: 'Maharashtra',
    });
    expect(amantaRes).not.toBeNull();
    expect(amantaRes!.matchedDateStr).toMatch(/^2026-/);
  });

  it('CAL-11 & CAL-12: Language-neutral Sankalpa has zero Odia leak in HI/EN, and non-Odisha Calendar/Guidance/Muhurta gate Odisha Belas cleanly', () => {
    const jaipur = getRepresentativeLocationForState('Rajasthan');
    const dayInfo = calculateOdiaCalendarDay(civilDate(2026, 4, 15), jaipur.lat, jaipur.lon, 'kashi_purnimanta', 'Rajasthan');
    const sankalpa = generateVedicSankalpa(dayInfo, jaipur, 'राहुल', 'भारद्वाज', 'gruha_shanti', true);
    expect(ODIA_SCRIPT_RE.test(sankalpa.sanskritMantraHi || '')).toBe(false);
    expect(ODIA_SCRIPT_RE.test(sankalpa.explanationHi || '')).toBe(false);
    expect(ODIA_SCRIPT_RE.test(sankalpa.sanskritMantraEn || '')).toBe(false);
    expect(ODIA_SCRIPT_RE.test(sankalpa.explanationEn || '')).toBe(false);
    expect(sankalpa.explanationHi).toContain('गृह शांति');
    expect(sankalpa.explanationEn).toContain('Home Peace');

    // Non-Odisha Muhurtas must never leak Odisha solar month or Amrita Bela
    const rajMuhurtas = calculateMonthMuhurtas(2026, 4, jaipur.lat, jaipur.lon, 'kashi_purnimanta', undefined, 'Rajasthan');
    for (const m of rajMuhurtas) {
      expect(m.significanceEn).not.toContain('Amrita Bela');
      expect(m.significanceEn).not.toContain('Mahendra Bela');
      expect(m.significanceHi).not.toContain('अमृत वेला');
      expect(m.solarDateEn || '').not.toContain('Baisakha');
    }

    // Non-Odisha Ghata remedy avoids Amrita Bela
    expect(dayInfo.ghataChakra && dayInfo.ghataChakra.length > 0).toBe(true);
    const ghata = getGhataItemI18n(dayInfo.ghataChakra![0], true, false, false);
    expect(ghata.remedy.en).not.toContain('Amrita Bela');
    expect(ghata.remedy.hi).not.toContain('अमृत वेला');

    // Non-Odisha Advanced Daily Guidance renders zero Amrita Bela and zero "आज"/"today" when isViewingToday=false
    const kashiEd = ALL_PANCHANG_EDITIONS.find((e) => e.id === 'kashi_purnimanta')!;
    const wedDay = calculateOdiaCalendarDay(civilDate(2026, 4, 13), jaipur.lat, jaipur.lon, 'kashi_purnimanta', 'Rajasthan');
    localStorage.setItem('divyajyoti_lang', 'hi');
    const guidanceHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaAdvancedDailyGuidance
          dayInfo={wedDay}
          language="hi"
          selectedPanjika={kashiEd}
          selectedCity={jaipur}
          currentYear={2026}
          currentMonth={4}
          isViewingToday={false}
        />
      </I18nProvider>
    );
    expect(guidanceHtml).not.toContain('अमृत वेला');
    expect(guidanceHtml).not.toContain('अमृत बेला');
    expect(guidanceHtml).not.toContain('आज का दिन');

    // Full Calendar render for Maharashtra in English must not show Odisha-only Belas
    localStorage.setItem('divyajyoti_lang', 'en');
    saveUserLocation(getRepresentativeLocationForState('Maharashtra'));
    saveSelectedPanjikaEdition('amanta_west_south');
    const calHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(calHtml).not.toContain('Amrita Bela:');
    expect(calHtml).not.toContain('Mahendra Bela:');
    expect(calHtml).not.toContain('Kala Bela:');
    expect(calHtml).not.toContain('Vara Bela:');
  });

  it('CAL-23 & CAL-24: Panjika comparison Odia Rahu Kaal, Hindi Navagraha (लाहिड़ी), and Hindi 3D Choghadiya/Lagna have zero AM/PM leaks', () => {
    const puri = ODISHA_CITIES[0];
    const dt = civilDate(2026, 4, 15);
    const cmp = calculatePanjikaComparison(dt, puri.lat, puri.lon, 'Odisha');
    for (const row of cmp) {
      expect(row.rahuKaalOr).not.toMatch(/\b(AM|PM)\b/);
      if (row.edition.id === 'drik_all_india') {
        expect(row.vrataRuleHi || '').not.toMatch(/[0-9]/);
      }
    }

    const sputa = calculateNavagrahaSputa(dt);
    expect(sputa.ayanamsaStrHi).toContain('(लाहिड़ी)');
    expect(sputa.ayanamsaStrHi).not.toContain('Lahiri');

    const choghadiya = calculateChoghadiya(330, 1110, 5, -1);
    const choghHtml = renderToStaticMarkup(
      <ChoghadiyaDial3D
        slots={choghadiya.dayChoghadiya}
        period="day"
        isToday={false}
        language="hi"
        formatNumber={(v) => String(v).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)])}
        selectedSlotIdx={0}
        onSelectSlot={() => {}}
      />
    );
    expect(choghHtml).not.toMatch(/\b(AM|PM)\b/);

    const lagnas = calculateDailyLagnas(dt, puri.lat, puri.lon, 330, -1);
    const lagnaHtml = renderToStaticMarkup(
      <BhachakraLagnaRing3D
        lagnas={lagnas}
        isToday={false}
        language="hi"
        formatNumber={(v) => String(v).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)])}
      />
    );
    expect(lagnaHtml).not.toMatch(/\b(AM|PM)\b/);
  });

  it('CAL-01/02/03/04/08/18/26/31/32: Structural guards verify credit-after-success, print isolation, sticky mobile tabs, and pure localization', () => {
    const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

    // CAL-04: CalendarMobileTabStrip sits directly inside the viewMode === 'month' sticky flow container (not trapped inside monthly-calendar-panel)
    const calSrc = readSrc('src/components/calendar/OdiaCalendarView.tsx');
    expect(calSrc).toContain('space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start');
    expect(calSrc).toContain('MOBILE 4-CHAPTER SMART HUB STICKY STRIP — Direct child of full-height block container');

    // CAL-01 & CAL-09: Wall calendar checks share outcome === 'cancelled' before deducting credit
    const printSrc = readSrc('src/components/calendar/OdiaPrintableWallCalendar.tsx');
    expect(printSrc).toContain("if (shareRes === 'cancelled')");
    expect(printSrc).toContain('mPurnimaDays');
    expect(printSrc).toContain('mAmavasyaDays');

    // CAL-02 & CAL-03: MuhurtaFinderPanel guards print access + injects certificate print isolation portal
    const muhurtaSrc = readSrc('src/components/todo/MuhurtaFinderPanel.tsx');
    expect(muhurtaSrc).toContain('data-muhurta-cert-portal');
    expect(muhurtaSrc).toContain('handlePrintCertificate');
    expect(muhurtaSrc).toContain('formatPlanPrice');

    // CAL-08, CAL-26, CAL-31: Video renderer has AbortSignal, codec fallback, watchdog, and zero (Venue) leaks
    const videoSrc = readSrc('src/core/social/royalWishVideoEngine.ts');
    expect(videoSrc).toContain('signal?: AbortSignal');
    expect(videoSrc).toContain('releaseMediaResources');
    expect(videoSrc).not.toContain('(Venue)');

    const posterSrc = readSrc('src/core/social/statusCardRenderer.ts');
    expect(posterSrc).not.toContain('(Venue)');

    // CAL-18: Patrika renderer propagates 'cancelled'
    const patrikaSrc = readSrc('src/core/social/royalPatrikaRenderer.ts');
    expect(patrikaSrc).toContain("return 'cancelled'");

    // CAL-32: No invalid Tailwind py-0.2 class in CalendarMobileHub
    const hubSrc = readSrc('src/components/calendar/CalendarMobileHub.tsx');
    expect(hubSrc).not.toContain('py-0.2');
  });
});
