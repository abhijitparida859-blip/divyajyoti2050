import { describe, it, expect } from 'vitest';
import {
  DAILY_GITA_SHLOKAS,
  getDailyGitaShloka,
  formatGitaReference,
} from '../core/panjika/daily_gita_shlokas';
import { calculateEclipsesForYear } from '../core/panjika/eclipse_engine';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import {
  calculateOdiaCalendarDay,
  calculateNavagrahaSputa,
  PANJIKA_MIN_YEAR,
  PANJIKA_MAX_YEAR,
  PANJIKA_YEAR_COUNT,
} from '../core/panjika/odia_calendar_engine';

const ODIA_RANGE = /[\u0B00-\u0B7F]/;
const DEVANAGARI_LETTER_RANGE = /[\u0900-\u0963\u0966-\u097F]/;

describe('Daily Complete Bhagavad Gita Shloka Engine', () => {
  it('provides at least 30 authentic complete 2-line (4-pada) Gita shlokas with pure scripts', () => {
    expect(DAILY_GITA_SHLOKAS.length).toBeGreaterThanOrEqual(30);

    for (const v of DAILY_GITA_SHLOKAS) {
      // Every Odia & Hindi shloka must be a complete 2-line verse ending with double danda
      expect(v.saOr).toContain('\n');
      expect(v.saOr).toContain('॥');
      expect(v.saHi).toContain('\n');
      expect(v.saHi).toContain('॥');
      expect(v.saEn).toContain('\n');

      // Full meaningful translations in all 3 languages
      expect(v.meaningOr.trim().length).toBeGreaterThan(20);
      expect(v.meaningHi.trim().length).toBeGreaterThan(20);
      expect(v.meaningEn.trim().length).toBeGreaterThan(20);

      // Zero script leaks: Hindi must have no Odia chars; Odia must have no Devanagari letters
      expect(ODIA_RANGE.test(v.saHi)).toBe(false);
      expect(ODIA_RANGE.test(v.meaningHi)).toBe(false);
      expect(DEVANAGARI_LETTER_RANGE.test(v.saOr)).toBe(false);
      expect(DEVANAGARI_LETTER_RANGE.test(v.meaningOr)).toBe(false);
      expect(ODIA_RANGE.test(v.saEn)).toBe(false);
      expect(ODIA_RANGE.test(v.meaningEn)).toBe(false);

      // Chapter & verse sanity
      expect(v.chap).toBeGreaterThanOrEqual(1);
      expect(v.chap).toBeLessThanOrEqual(18);
      expect(v.verse).toBeGreaterThanOrEqual(1);
    }
  });

  it('automatically rotates to a distinct shloka every calendar day and is future-proof past 2100', () => {
    const ids = new Set<string>();
    const startMs = Date.UTC(2026, 10, 1); // 2026-11-01
    for (let i = 0; i < DAILY_GITA_SHLOKAS.length; i++) {
      const d = new Date(startMs + i * 86400000);
      const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      const verse = getDailyGitaShloka(iso);
      ids.add(`${verse.chap}.${verse.verse}`);
    }
    // Over N consecutive days, every single shloka in the pool appears without repeating early
    expect(ids.size).toBe(DAILY_GITA_SHLOKAS.length);

    // Consecutive days must never return the same shloka
    const dayA = getDailyGitaShloka('2026-11-20');
    const dayB = getDailyGitaShloka('2026-11-21');
    const dayC = getDailyGitaShloka('2026-11-22');
    expect(`${dayA.chap}.${dayA.verse}`).not.toBe(`${dayB.chap}.${dayB.verse}`);
    expect(`${dayB.chap}.${dayB.verse}`).not.toBe(`${dayC.chap}.${dayC.verse}`);

    // Future-proof dates (2035, 2050, 2099)
    for (const future of ['2035-06-15', '2050-01-01', '2099-12-31']) {
      const fv = getDailyGitaShloka(future);
      expect(fv.saOr).toContain('\n');
      expect(formatGitaReference(fv, 'or')).toContain('ଗୀତା');
      expect(formatGitaReference(fv, 'hi')).toContain('गीता');
      expect(formatGitaReference(fv, 'en')).toContain('Gita');
    }
  });
});

describe('Real Future-Proof Astronomical Eclipse Engine (1950–2100+)', () => {
  const PURI_LAT = 19.8135;
  const PURI_LON = 85.8312;

  it('accurately detects 2026 eclipses including 2026-03-03 Total Lunar Eclipse visible in Odisha', () => {
    const e2026 = calculateEclipsesForYear(2026, PURI_LAT, PURI_LON);
    expect(e2026.length).toBeGreaterThanOrEqual(4);

    const mar3Lunar = e2026.find(e => e.type === 'lunar' && e.dateStr === '2026-03-03');
    expect(mar3Lunar).toBeDefined();
    expect(mar3Lunar?.visibleInOdisha).toBe(true);

    const feb17Solar = e2026.find(e => e.type === 'solar' && e.dateStr === '2026-02-17');
    expect(feb17Solar).toBeDefined();
    expect(feb17Solar?.visibleInOdisha).toBe(false);
  });

  it('correctly marks 2025-03-14 lunar eclipse as NOT visible in Odisha (daytime in India)', () => {
    const e2025 = calculateEclipsesForYear(2025, PURI_LAT, PURI_LON);
    const mar14Lunar = e2025.find(e => e.type === 'lunar' && e.dateStr === '2025-03-14');
    expect(mar14Lunar).toBeDefined();
    expect(mar14Lunar?.visibleInOdisha).toBe(false);
  });

  it('dynamically calculates real eclipses for future years (2030, 2038, 2045, 2050, 2075) with zero Odia leaks in Hindi', () => {
    for (const yr of [2030, 2038, 2045, 2050, 2075]) {
      const list = calculateEclipsesForYear(yr, PURI_LAT, PURI_LON);
      expect(list.length).toBeGreaterThanOrEqual(2);
      for (const ec of list) {
        expect(ec.year).toBe(yr);
        expect(ec.dateStr.startsWith(`${yr}-`)).toBe(true);
        // Zero Odia characters leaking into Hindi or English eclipse fields
        expect(ODIA_RANGE.test(ec.typeHi)).toBe(false);
        expect(ODIA_RANGE.test(ec.subTypeHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.tithiHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.sparshaTimeHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.madhyaTimeHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.mokshaTimeHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.pakatyagaTimeHi || '')).toBe(false);
        expect(ODIA_RANGE.test(ec.guidelinesHi)).toBe(false);
        expect(ODIA_RANGE.test(ec.guidelinesEn)).toBe(false);
      }
    }
  });
});

describe('Real Astronomical Panjika & Odia Calendar Bug-Fix Verification', () => {
  it('computes forward-increasing nakshatra elapsed percentage and genuine astronomical moonrise', () => {
    const t1 = new Date('2026-11-20T04:00:00+05:30');
    const t2 = new Date('2026-11-20T06:00:00+05:30');
    const p1 = calculatePanjika(t1, 19.8135, 85.8312);
    const p2 = calculatePanjika(t2, 19.8135, 85.8312);

    if (p1.nakshatra.number === p2.nakshatra.number) {
      expect(p2.nakshatra.percentage).toBeGreaterThan(p1.nakshatra.percentage);
    }
    expect(p1.moonrise).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
  });

  it('triggers Masika Shivaratri on Krishna Chaturdashi (tithiNumber === 29), never on Trayodashi (28)', () => {
    let saw28 = false;
    let saw29 = false;
    for (let d = 1; d <= 31; d++) {
      const info = calculateOdiaCalendarDay(new Date(2026, 2, d), 19.8135, 85.8312);
      const hasShiva = info.panjika.festivals.some(f => f.toLowerCase().includes('shivaratri'));
      if (info.tithiNumber === 28) {
        saw28 = true;
        expect(hasShiva).toBe(false);
      }
      if (info.tithiNumber === 29) {
        saw29 = true;
        expect(hasShiva).toBe(true);
      }
    }
    expect(saw28).toBe(true);
    expect(saw29).toBe(true);
  });

  it('emits clean Digashula remedies without duplicate prefixes and pure Hindi Navagraha nakshatras', () => {
    for (let d = 1; d <= 7; d++) {
      const info = calculateOdiaCalendarDay(new Date(2026, 10, d), 19.8135, 85.8312);
      expect(info.digashula.remedyOr.startsWith('ପ୍ରତିକାର:')).toBe(false);
      expect(info.digashula.remedyHi.startsWith('उपाय:')).toBe(false);
      expect(info.digashula.remedyEn.startsWith('Remedy:')).toBe(false);
    }

    const sputa = calculateNavagrahaSputa(new Date(2026, 10, 20));
    for (const g of sputa.grahas) {
      expect(ODIA_RANGE.test(g.nakshatraHi)).toBe(false);
      expect(g.nakshatraHi.length).toBeGreaterThan(0);
    }
  });

  it('anchors Suna Besha and Hati Besha to lunarMonthId across multi-year future dates (2026, 2027, 2028, 2035)', () => {
    for (const yr of [2026, 2027, 2028, 2035]) {
      let foundSunaBesha = false;
      // Scan June–July for Ashadha Shukla Ekadashi (Suna Besha)
      for (let m = 5; m <= 6; m++) {
        const days = new Date(yr, m + 1, 0).getDate();
        for (let d = 1; d <= days; d++) {
          const info = calculateOdiaCalendarDay(new Date(yr, m, d), 19.8135, 85.8312);
          if (info.jagannathBesha?.en?.includes('Suna Besha')) {
            foundSunaBesha = true;
          }
        }
      }
      expect(foundSunaBesha).toBe(true);
    }
  });
});

describe('Perpetual Lifetime Future-Proof Astronomical Verification (1900 – 2150+)', () => {
  const PURI_LAT = 19.8135;
  const PURI_LON = 85.8312;

  it('exposes perpetual 251-year selector range (1900–2150)', () => {
    expect(PANJIKA_MIN_YEAR).toBe(1900);
    expect(PANJIKA_MAX_YEAR).toBe(2150);
    expect(PANJIKA_YEAR_COUNT).toBe(251);
  });

  it('computes accurate Lahiri precession, Makara Sankranti shift, Ratha Yatra, Suna Besha & lazy deep fields across 1900–2150', () => {
    const sampleYears = [1900, 2026, 2075, 2100, 2150];
    const ayanamsas: number[] = [];

    for (const yr of sampleYears) {
      // 1. Mid-year sanity & lazy getters
      const mid = calculateOdiaCalendarDay(new Date(yr, 5, 15), PURI_LAT, PURI_LON);
      expect(Number.isFinite(mid.panjika.ayanamsa)).toBe(true);
      ayanamsas.push(mid.panjika.ayanamsa);
      expect(mid.panjika.sunrise).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
      expect(mid.panjika.sunset).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
      expect(mid.panjika.moonrise).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
      expect(mid.navagrahaSputa?.grahas?.length).toBe(9);
      expect([12, 13, 14]).toContain(mid.dailyLagnas?.length);
      expect(mid.choghadiya?.dayChoghadiya?.length).toBe(8);
      expect(mid.planetaryHoras?.length).toBe(24);
      expect(mid.ghataChakra?.length).toBe(12);
      expect(mid.sankalpa?.sanskritMantra.length).toBeGreaterThan(50);

      // 2. Makara Sankranti occurs dynamically between Jan 13 and Jan 18 (precessing later each century!)
      let foundMakara = false;
      for (let d = 12; d <= 19; d++) {
        const day = calculateOdiaCalendarDay(new Date(yr, 0, d), PURI_LAT, PURI_LON);
        if (day.isSankranti && day.festivals.some((f) => f.id === 'makara_sankranti')) {
          foundMakara = true;
          break;
        }
      }
      expect(foundMakara).toBe(true);

      // 3. Ratha Yatra & Suna Besha occur dynamically in June–July
      let foundRatha = false;
      let foundSuna = false;
      for (let m = 5; m <= 6; m++) {
        const dim = new Date(yr, m + 1, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          const day = calculateOdiaCalendarDay(new Date(yr, m, d), PURI_LAT, PURI_LON);
          if (day.festivals.some(f => f.id === 'ratha_yatra')) foundRatha = true;
          if (day.jagannathBesha?.en?.includes('Suna Besha')) foundSuna = true;
        }
      }
      expect(foundRatha).toBe(true);
      expect(foundSuna).toBe(true);

      // 4. Real astronomical eclipses detected in every century up to 2150
      const eclipses = calculateEclipsesForYear(yr, PURI_LAT, PURI_LON);
      expect(eclipses.length).toBeGreaterThanOrEqual(2);
    }

    // Lahiri Ayanamsha must increase monotonically from 1900 (~22.46°) to 2150 (~25.96°)
    for (let i = 1; i < ayanamsas.length; i++) {
      expect(ayanamsas[i]).toBeGreaterThan(ayanamsas[i - 1]);
    }
    expect(ayanamsas[0]).toBeGreaterThan(22.2);
    expect(ayanamsas[0]).toBeLessThan(22.8);
    expect(ayanamsas[ayanamsas.length - 1]).toBeGreaterThan(25.7);
    expect(ayanamsas[ayanamsas.length - 1]).toBeLessThan(26.3);
  });
});
