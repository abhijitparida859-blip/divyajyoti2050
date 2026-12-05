import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCalibratedEphemerisJulianDay, getJulianDay } from '../core/astronomy/julian';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { calculateMuhurtas } from '../core/panjika/muhurta';
import {
  ODISHA_CITIES,
  calculateOdiaCalendarDay,
  formatOdiaTimeWindow,
  generateVedicSankalpa,
  getGajapatiAnkaAndAmli,
  getGhataItemI18n,
  getTarabalaChandrabalaI18n,
} from '../core/panjika/odia_calendar_engine';
import { computeDailyRashiReading } from '../core/panjika/dailyRashiEngine';
import {
  DAILY_GITA_SHLOKAS,
  getDailyGitaShloka,
  getSecondaryDailyGitaShloka,
} from '../core/panjika/daily_gita_shlokas';
import { getStateSacredShrine } from '../core/panjika/stateSacredShrines';
import { I18nProvider, useI18n } from '../localization/i18n';
import hiTranslations from '../localization/hi.json';
import { DailyShlokaCard } from '../components/home/DailyShlokaCard';
import { MoonOrb3D } from '../components/home/MoonOrb3D';
import { ChoghadiyaHUD } from '../components/home/ChoghadiyaHUD';
import { UpcomingFestivals } from '../components/home/UpcomingFestivals';
import { DivineCommandCenter } from '../components/home/DivineCommandCenter';
import { DivineHeroSection } from '../components/home/DivineHeroSection';
import { GrahaTransitStrip } from '../components/home/GrahaTransitStrip';
import { MuhurtaMarquee } from '../components/home/MuhurtaMarquee';
import { DailyRashiPulseStrip } from '../components/panjika/DailyRashiPulseStrip';
import {
  PANJIKA_MOBILE_SECTIONS,
  PanjikaMobileQuickMap,
  PanjikaMobileStepFooter,
  PanjikaMobileTabStrip,
} from '../components/panjika/PanjikaMobileHub';
import { PanjikaView } from '../components/panjika/PanjikaView';
import {
  getRepresentativeLocationForState,
  saveSelectedPanjikaEdition,
  saveUserLocation,
} from '../core/geo/mobileLocationService';
import { VedicTithiToolsSuite } from '../components/calendar/VedicTithiToolsSuite';
import { buildSmartDailyCalendarLine } from '../core/social/scenicFramesCatalog';
import { civilDate } from '../core/astronomy/istTime';

const PURI_LAT = 19.8135;
const PURI_LON = 85.8312;

function renderWithLang(lang: 'or' | 'hi' | 'en', node: React.ReactElement): string {
  if (typeof globalThis.localStorage !== 'undefined') {
    globalThis.localStorage.setItem('divyajyoti_lang', lang);
  } else {
    const store = new Map<string, string>([['divyajyoti_lang', lang]]);
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() { return store.size; },
    };
  }
  return renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>);
}

describe('Panji Page Comprehensive Bug & Hardcoding Audit Regression Suite', () => {
  it('1. Astronomy & Ephemeris: true Delta-T in 2026, accurate Dec 1 2026 Tithi/Moonrise/Moonset, Yoga/Karana end times & Ratrimana Brahma Muhurta', () => {
    const d2026 = new Date(Date.UTC(2026, 11, 1, 0, 34, 0));
    const deltaSec = (getCalibratedEphemerisJulianDay(d2026) - getJulianDay(d2026)) * 86400;
    expect(deltaSec).toBeGreaterThan(68);
    expect(deltaSec).toBeLessThan(78);

    const dec1 = calculatePanjika(d2026, PURI_LAT, PURI_LON);
    expect(dec1.sunrise).toBe('06:05 AM');
    expect(dec1.sunset).toBe('05:07 PM');
    expect(dec1.tithi.nameKey).toBe('Krishna Ashtami');
    expect(dec1.tithi.endTime).toMatch(/^11:1[3456]\sPM$/);
    expect(dec1.moonrise).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
    expect(dec1.moonriseNextDay).toBe(true);
    expect(dec1.moonset).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
    expect(dec1.yoga.endTime).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
    expect(dec1.yoga.nextNameKey).toBeTruthy();
    expect(dec1.karana.endTime).toMatch(/^\d{2}:\d{2}\s(AM|PM)$/);
    expect(dec1.karana.secondNameKey).toBeTruthy();
    expect(dec1.muhurtas.gulika.isAuspicious).toBe(false);
    expect(dec1.muhurtas.abhijit.isAuspicious).toBe(true);

    // Wednesday Abhijit Muhurta must be marked inauspicious
    const dec2Wed = calculatePanjika(civilDate(2026, 11, 2), PURI_LAT, PURI_LON);
    expect(dec2Wed.vaara).toBe('Budhavara');
    expect(dec2Wed.muhurtas.abhijit.isAuspicious).toBe(false);

    // Brahma Muhurta dynamically scales with Ratrimana (short summer night vs long winter night)
    const summerM = calculateMuhurtas(civilDate(2026, 5, 21), '05:08 AM', '06:28 PM', 640);
    const winterM = calculateMuhurtas(civilDate(2026, 11, 21), '06:16 AM', '05:10 PM', 786);
    const toMin = (s: string) => {
      const m = s.match(/(\d+):(\d+)\s*(AM|PM)/i)!;
      let h = parseInt(m[1], 10) % 12;
      if (m[3].toUpperCase() === 'PM') h += 12;
      return h * 60 + parseInt(m[2], 10);
    };
    const summerLen = toMin(summerM.brahmaMuhurta.end) - toMin(summerM.brahmaMuhurta.start);
    const winterLen = toMin(winterM.brahmaMuhurta.end) - toMin(winterM.brahmaMuhurta.start);
    expect(summerLen).toBeLessThan(45);
    expect(winterLen).toBeGreaterThan(50);
  });

  it('2. Odia Calendar & Editions: distinct 6 Odisha edition notes, Pan-India English lunar months, Devanagari Bela windows, actual next Tithi/Nakshatra names & 15-star Tarabala', () => {
    const d = civilDate(2026, 11, 1);
    const editions = ['kohinoor', 'khadiratna', 'srimandir', 'radharaman', 'bhagyajyoti', 'biraja'] as const;
    const notesEn = new Set(
      editions.map((ed) => calculateOdiaCalendarDay(d, PURI_LAT, PURI_LON, ed, 'Odisha').panjikaNotes?.en)
    );
    expect(notesEn.size).toBe(6);

    const odishaDay = calculateOdiaCalendarDay(d, PURI_LAT, PURI_LON, 'srimandir', 'Odisha');
    const delhiDay = calculateOdiaCalendarDay(d, 28.6139, 77.209, 'kashi_purnimanta', 'Delhi');
    expect(odishaDay.lunarMonthName.en).toContain('Margasira');
    expect(delhiDay.lunarMonthName.en).toContain('Margashirsha');

    // Never emit generic "then next Tithi" / "then next Nakshatra"
    expect(odishaDay.tithiTiming.durationStrEn).not.toContain('next Tithi');
    expect(odishaDay.tithiTiming.durationStrEn).toContain('Navami');
    expect(odishaDay.nakshatraTiming.durationStrEn).not.toContain('next Nakshatra');

    // Vijaya Muhurta uses authentic 11th Muhurta (sunrise + 10/15 * daySpan)
    const daySpan = odishaDay.dinamana!.totalMinutes;
    const expectedVijayaStart = Math.round(365 + 10 * (daySpan / 15));
    expect(Math.abs((odishaDay.advanceMuhurtas?.vijaya.startMin ?? 0) - expectedVijayaStart)).toBeLessThanOrEqual(2);

    // Hindi Bela window uses pure Devanagari digits (no ASCII digits)
    const win = formatOdiaTimeWindow(495, 580);
    expect(/[0-9]/.test(win.hi)).toBe(false);
    expect(/[०-९]/.test(win.hi)).toBe(true);

    // Full 15-star Navatara Tarabala + date-neutral phrasing when !isViewingToday
    const tcPast = getTarabalaChandrabalaI18n(odishaDay, false);
    expect(tcPast.tarabala.en).toContain('15 birth stars');
    expect(tcPast.tarabala.en).toContain('on this date');
    expect(tcPast.tarabala.en).not.toContain('today');
    expect(tcPast.tarabala.or).not.toContain('ଆଜି ');
    expect(tcPast.tarabala.hi).not.toContain('आज ');
  });

  it('3. i18n formatTime, hi.json of_27, Dynamic 12-Rashi Engine & 54-Shloka Distinct Dual Gita Bank', () => {
    expect(hiTranslations.of_27).toBe('/ २७');

    const TimeProbe: React.FC = () => {
      const { formatTime } = useI18n();
      return (
        <div>
          <span data-t="midnight">{formatTime('12:04 AM')}</span>
          <span data-t="dawn">{formatTime('06:04 AM')}</span>
          <span data-t="dusk">{formatTime('05:06 PM')}</span>
          <span data-t="night">{formatTime('11:14 PM')}</span>
        </div>
      );
    };
    const orHtml = renderWithLang('or', <TimeProbe />);
    expect(orHtml).toContain('୧୨:୦୪ ନିଶୀଥ');
    expect(orHtml).toContain('୦୬:୦୪ ପ୍ରାତଃ');
    expect(orHtml).toContain('୦୫:୦୬ ସନ୍ଧ୍ୟା');
    expect(orHtml).toContain('୧୧:୧୪ ରାତ୍ରି');

    const hiHtml = renderWithLang('hi', <TimeProbe />);
    expect(hiHtml).toContain('१२:०४ निशीथ');
    expect(hiHtml).toContain('०६:०४ प्रातः');
    expect(hiHtml).toContain('०५:०६ सायं');
    expect(hiHtml).toContain('११:१४ रात्रि');

    // Dynamic Rashi score changes with Panchang factors + respects Wednesday Abhijit & non-today wording
    const baseR = computeDailyRashiReading(0, 0, 8, {
      yogaNumber: 16,
      karanaNameKey: 'Bava',
      weekdayIdx: 2,
      isViewingToday: false,
      isAbhijitAuspicious: false,
    });
    const toughR = computeDailyRashiReading(0, 0, 8, {
      yogaNumber: 17,
      karanaNameKey: 'Vishti',
      isGhataVara: true,
      isViewingToday: false,
      isAbhijitAuspicious: false,
    });
    expect(baseR.score).toBeGreaterThan(toughR.score);
    expect(baseR.remedy.en).not.toContain('Abhijit Muhurta');
    expect(baseR.guidance.en.toLowerCase()).not.toContain('today');

    const house12 = computeDailyRashiReading(1, 0, 8, { isViewingToday: false });
    expect(house12.remedy.or).not.toContain('432Hz');
    expect(house12.remedy.hi).not.toContain('432Hz');

    // 54 Gita Shlokas + Hero vs DailyShlokaCard NEVER duplicate on the same date
    expect(DAILY_GITA_SHLOKAS.length).toBeGreaterThanOrEqual(54);
    for (let dayOffset = 0; dayOffset < 60; dayOffset++) {
      const dt = new Date(Date.UTC(2026, 0, 1 + dayOffset));
      const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
      const primary = getDailyGitaShloka(iso);
      const secondary = getSecondaryDailyGitaShloka(iso);
      expect(`${primary.chap}.${primary.verse}`).not.toBe(`${secondary.chap}.${secondary.verse}`);
    }
  });

  it('4. Panji UI Widgets: Pan-India shrine fallback, Saptami MoonOrb3D, Choghadiya slots, Wednesday CommandCenter & Non-Today UpcomingFestivals', () => {
    // Unknown/All-India state must NOT fall back to Odisha Puri Srimandir
    const fallbackShrine = getStateSacredShrine('All India');
    expect(fallbackShrine.slug).not.toBe('odisha');
    expect(fallbackShrine.shrineName.en).not.toContain('Jagannath');

    // DailyShlokaCard uses secondary verse distinct from primary Hero verse
    const primaryDec1 = getDailyGitaShloka('2026-12-01');
    const secondaryDec1 = getSecondaryDailyGitaShloka('2026-12-01');
    const cardHtml = renderWithLang('en', <DailyShlokaCard language="en" selectedDate="2026-12-01" isViewingToday={false} />);
    expect(cardHtml).toContain(`Bhagavad Gita ${secondaryDec1.chap}.${secondaryDec1.verse}`);
    expect(cardHtml).not.toContain(`Bhagavad Gita ${primaryDec1.chap}.${primaryDec1.verse}`);

    // MoonOrb3D on Krishna Saptami (2026-11-30 sunrise) must say Saptami, NOT Ashtami
    const nov30Panjika = calculatePanjika(civilDate(2026, 10, 30), PURI_LAT, PURI_LON);
    if (nov30Panjika.tithi.number === 22) {
      const moonOr = renderWithLang('or', <MoonOrb3D panjika={nov30Panjika} selectedDate="2026-11-30" />);
      expect(moonOr).toContain('ସପ୍ତମୀ');
      expect(moonOr).not.toContain('କୃଷ୍ଣ ଅଷ୍ଟମୀ (ଅର୍ଦ୍ଧଚନ୍ଦ୍ର)');
    }

    // ChoghadiyaHUD: uses ଖଣ୍ଡ / खंड (NOT ପ୍ରହର / प्रहर) and keeps Astadala Chakra visible on non-today dates
    const dec1Panjika = calculatePanjika(civilDate(2026, 11, 1), PURI_LAT, PURI_LON);
    const chogOr = renderWithLang(
      'or',
      <ChoghadiyaHUD panjika={dec1Panjika} tomorrowSunrise="06:05 AM" yesterdaySunset="05:06 PM" selectedDate="2027-01-15" />
    );
    expect(chogOr).not.toContain('ପ୍ରହର');
    expect(chogOr).toContain('ଖଣ୍ଡ');
    expect(chogOr).toContain('ଅଷ୍ଟଦଳ ଚୌଘଡ଼ିଆ ଚକ୍ର');

    // DivineCommandCenter on Wednesday (2026-12-02) marks Abhijit as Avoid on Wednesdays
    const dec2Wed = calculatePanjika(civilDate(2026, 11, 2), PURI_LAT, PURI_LON);
    const cmdHtml = renderWithLang(
      'en',
      <DivineCommandCenter panjika={dec2Wed} tomorrowSunrise="06:05 AM" yesterdaySunset="05:06 PM" selectedDate="2026-12-02" />
    );
    expect(cmdHtml).toContain('Avoid on Wednesdays');

    // UpcomingFestivals on a future date (2027-01-14 Makara Sankranti) must NOT say "🎉 Today"
    const festHtml = renderWithLang(
      'en',
      <UpcomingFestivals latitude={PURI_LAT} longitude={PURI_LON} selectedDate="2027-01-14" stateEn="Odisha" />
    );
    expect(festHtml).not.toContain('🎉 Today');
    expect(festHtml).not.toContain('days left');
  });

  it('5. Round-2 Panji Audit: Vedic Ahoratra moonrise uniqueness, Odisha Sankalpa purity, pre-1970 & Dec Magha Anka, Ghata & live Hero/Poster/Rashi/Festival fixes', () => {
    // 1) Consecutive dates 2026-11-30..2026-12-03 moonrise must strictly progress with ZERO duplicates
    const mrNov30 = calculatePanjika(civilDate(2026, 10, 30), PURI_LAT, PURI_LON);
    const mrDec01 = calculatePanjika(civilDate(2026, 11, 1), PURI_LAT, PURI_LON);
    const mrDec02 = calculatePanjika(civilDate(2026, 11, 2), PURI_LAT, PURI_LON);
    const mrDec03 = calculatePanjika(civilDate(2026, 11, 3), PURI_LAT, PURI_LON);
    expect(mrNov30.moonriseNextDay).toBe(false);
    expect(mrDec01.moonriseNextDay).toBe(true);
    expect(mrDec01.moonrise).toMatch(/^12:0[3456]\sAM$/);
    expect(mrDec02.moonrise).not.toBe(mrDec01.moonrise);
    expect(mrDec02.moonriseNextDay).toBe(true);
    expect(mrDec03.moonrise).not.toBe(mrDec02.moonrise);

    // 2) Odisha Sankalpa Hindi purity (no Odia bleed), complete English summary, pre-1970 honesty & Dec 26 Magha Anka stability
    const dec24 = calculateOdiaCalendarDay(civilDate(2026, 11, 24), PURI_LAT, PURI_LON, 'srimandir', 'Odisha');
    const dec26 = calculateOdiaCalendarDay(civilDate(2026, 11, 26), PURI_LAT, PURI_LON, 'srimandir', 'Odisha');
    const anka24 = getGajapatiAnkaAndAmli(2026, 11, dec24.lunarMonthId, dec24.isShukla, dec24.tithiNumber, dec24.isAdhikaMasa);
    const anka26 = getGajapatiAnkaAndAmli(2026, 11, dec26.lunarMonthId, dec26.isShukla, dec26.tithiNumber, dec26.isAdhikaMasa);
    expect(anka26.ankaNumber).toBe(anka24.ankaNumber);
    expect(anka26.amliYear).toBe(anka24.amliYear);

    const sank2026Default = generateVedicSankalpa(dec26, ODISHA_CITIES[0], undefined, undefined, undefined, false);
    expect(sank2026Default.sanskritMantraHi).toBeTruthy();
    expect(/[\u0B00-\u0B7F]/.test(sank2026Default.sanskritMantraHi || '')).toBe(false);
    const sank2026 = generateVedicSankalpa(dec26, ODISHA_CITIES[0], 'रमेश', 'भारद्वाज', 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତ୍ୟର୍ଥେ', false);
    expect(sank2026.sanskritMantraHi).toBeTruthy();
    expect(/[\u0B00-\u0B7F]/.test(sank2026.sanskritMantraHi || '')).toBe(false);
    expect(sank2026.explanationEn).toContain('Paksha');
    expect(sank2026.explanationEn).toContain(dec26.panjika.vaara);
    expect(sank2026.explanationEn).toContain('Daily Nitya Puja');
    expect(sank2026.explanationHi).not.toContain('आज ');

    const day1950 = calculateOdiaCalendarDay(civilDate(1950, 5, 15), PURI_LAT, PURI_LON, 'kohinoor', 'Odisha');
    const sank1950 = generateVedicSankalpa(day1950, ODISHA_CITIES[0]);
    expect(sank1950.sanskritMantra).not.toContain('ଶ୍ରୀଦିବ୍ୟସିଂହଦେବ');
    expect(sank1950.sanskritMantraHi).not.toContain('दिव्यसिंहदेव');

    // 3) Ghata Chakra non-today + Wednesday Abhijit replacement
    const nonTodayWedGhata = getGhataItemI18n(
      {
        rashiIdx: 0,
        rashiNameOr: 'ମେଷ',
        rashiNameHi: 'मेष',
        rashiNameEn: 'Mesha',
        ghataVaraNameOr: 'ଶନିବାର',
        ghataTithiNameOr: 'ଷଷ୍ଠୀ',
        ghataNakshatraNameOr: 'ମଘା',
        isGhataVara: false,
        isGhataTithi: true,
        isGhataNakshatra: false,
        isChandrashtama: false,
        overallStatus: 'madhyam',
        overallStatusOr: 'ଆଜି ଘାତ ତିଥି',
        remedyOr: 'ଆଜି ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତରେ କାମ କରନ୍ତୁ',
      },
      false,
      false
    );
    expect(nonTodayWedGhata.remedy.en.toLowerCase()).not.toContain('today');
    expect(nonTodayWedGhata.remedy.en).not.toContain('Abhijit');
    expect(nonTodayWedGhata.remedy.hi).not.toContain('अभिजित');
    expect(nonTodayWedGhata.remedy.or).not.toContain('ଅଭିଜିତ୍');

    // 4) Tarabala/Chandrabala respects live override Nakshatra & Rashi index
    const tcAshwini = getTarabalaChandrabalaI18n(dec24, true, 1, 0);
    const tcRohini = getTarabalaChandrabalaI18n(dec24, true, 4, 2);
    expect(tcAshwini.tarabala.en).not.toBe(tcRohini.tarabala.en);
    expect(tcAshwini.chandrabala.en).not.toBe(tcRohini.chandrabala.en);

    // 5) DivineHeroSection: transitioned syncedLivePanjika removes contradictory Sunrise "then", shows ⚠️ Bhadra on Vishti & <0.5% to 1 decimal
    const dec1Udaya = calculatePanjika(civilDate(2026, 11, 1), PURI_LAT, PURI_LON);
    const syncedLater = {
      ...dec1Udaya,
      tithi: { ...dec1Udaya.tithi, number: 24, nameKey: 'Krishna Navami', endTime: '09:40 PM', endTimeNextDay: false },
      karana: { ...dec1Udaya.karana, nameKey: 'Vishti', secondNameKey: 'Bava', endTime: '02:13 PM' },
      moonPhase: 0.0042,
    };
    const todayIstIso = (() => {
      const n = new Date(Date.now() + 330 * 60000);
      return `${n.getUTCFullYear()}-${String(n.getUTCMonth() + 1).padStart(2, '0')}-${String(n.getUTCDate()).padStart(2, '0')}`;
    })();
    const syncedToday = { ...syncedLater, date: todayIstIso };
    const udayaToday = { ...dec1Udaya, date: todayIstIso };
    const heroHtml = renderWithLang(
      'en',
      <DivineHeroSection
        day={{ panjika: udayaToday, dayOfMonth: 1 }}
        language="en"
        formatNumber={(n) => String(n)}
        formatTime={(s) => s}
        tithiLabel="Krishna Ashtami"
        nakshatraLabel="Purva Phalguni"
        vaaraLabel="Tuesday"
        greeting="Good Morning"
        shloka="Karmanye vadhikaraste ma phaleshu kadachana"
        tithiDurationStr="Until 11:14 PM, then Navami"
        syncedLivePanjika={syncedToday}
        syncedLiveNow={new Date()}
      />
    );
    expect(heroHtml).toContain('Active until:');
    expect(heroHtml).not.toContain('Until 11:14 PM, then Navami');
    expect(heroHtml).toContain('⚠️ Bhadra');
    expect(heroHtml).toContain('0.4%');

    // 6) VedicTithiToolsSuite: gitaOverride + formattedDateLabel + NO 🔒 icon on free Daily Panchang PNG
    const secShloka = getSecondaryDailyGitaShloka('2027-01-15');
    const jan15Day = calculateOdiaCalendarDay(civilDate(2027, 0, 15), PURI_LAT, PURI_LON, 'srimandir', 'Odisha');
    const studioHtml = renderWithLang(
      'en',
      <VedicTithiToolsSuite
        selectedDayInfo={jan15Day}
        cityLabel="Puri"
        stateLabel="Odisha"
        stateEn="Odisha"
        editionId="srimandir"
        lat={PURI_LAT}
        lon={PURI_LON}
        currentYear={2027}
        controlledTool="status"
        compactModalHost={true}
        formattedDateLabel="15 Jan 2027"
        gitaOverride={{
          sanskrit: secShloka.saEn,
          meaning: secShloka.meaningEn,
          reference: `Bhagavad Gita ${secShloka.chap}.${secShloka.verse}`,
        }}
      />
    );
    expect(studioHtml).toContain('15 Jan 2027 —');
    expect(studioHtml).not.toContain('2027-01-15 —');
    expect(studioHtml).toContain(`Bhagavad Gita ${secShloka.chap}.${secShloka.verse}`);
    expect(studioHtml).not.toContain('🔒');

    // 7) UpcomingFestivals: prioritizes major/holiday over weekly vrata (Apr 4, 2028 = Tuesday Rama Navami) & clickable button role
    const upcoming2028Html = renderWithLang(
      'en',
      <UpcomingFestivals
        latitude={PURI_LAT}
        longitude={PURI_LON}
        selectedDate="2028-04-02"
        stateEn="Odisha"
        onSelectDate={() => {}}
      />
    );
    expect(upcoming2028Html).toContain('Rama Navami');
    expect(upcoming2028Html).toContain('role="button"');

    // 8) MuhurtaMarquee: non-today omits emerald live glow & Odia avoids font-mono
    const marqueeNonToday = renderWithLang(
      'or',
      <MuhurtaMarquee
        title="Test"
        isViewingToday={false}
        items={[{ emoji: '✨', label: 'ଅମୃତ', time: '୦୬:୧୦ ରୁ ୦୭:୪୦', good: true }]}
      />
    );
    expect(marqueeNonToday).not.toContain('bg-emerald-400');
    expect(marqueeNonToday).not.toContain('font-mono');

    // 9) DailyRashiPulseStrip ordinals (no 2ମ / 3ମ / 4वें) + Wednesday Rashi remedy zero "Window window"
    const wedRashi = computeDailyRashiReading(2, 0, 8, { isAbhijitAuspicious: false });
    expect(wedRashi.remedy.en).not.toMatch(/Window\s+window/i);
    const pulseOr = renderWithLang(
      'or',
      <DailyRashiPulseStrip chandraRashiIndex={1} tithiNumber={8} abhijitWindowLabel="11:45" onNavigate={() => {}} />
    );
    expect(pulseOr).toContain('୨ୟ ଭାବରେ ଚନ୍ଦ୍ର');
    expect(pulseOr).not.toContain('୨ମ ଭାବରେ ଚନ୍ଦ୍ର');

    // 10) buildSmartDailyCalendarLine: zero raw AM/PM in Odia/Hindi & Vijaya on Wednesday
    const jan13Wed = calculateOdiaCalendarDay(civilDate(2027, 0, 13), PURI_LAT, PURI_LON, 'srimandir', 'Odisha');
    const wedScenicHi = buildSmartDailyCalendarLine(jan13Wed, 'hi', 'morning', 'शुक्ल षष्ठी', 'उत्तराभाद्रपद');
    expect(wedScenicHi).not.toMatch(/\b(AM|PM)\b/);
    expect(wedScenicHi).not.toContain('अभिजित');
  });

  it('6. Mobile Smart Hub renders all 6 chapters cleanly in OR/HI/EN with zero Odisha leakage & PanjikaView deduplicates repeat blocks', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const stripHtml = renderWithLang(
        lang,
        <PanjikaMobileTabStrip
          activeSection="today"
          allMode={false}
          onSelectSection={() => {}}
          onToggleAllMode={() => {}}
          language={lang}
        />
      );
      expect(stripHtml).toContain('data-testid="panjika-mobile-hub-tabs"');
      expect(stripHtml).toContain('data-testid="panjika-mobile-view-toggle"');
      const stripText = stripHtml.replace(/&amp;/g, '&');
      for (const sec of PANJIKA_MOBILE_SECTIONS) {
        expect(stripText).toContain(`data-testid="panjika-mobile-tab-${sec.id}"`);
        expect(stripText).toContain(sec.shortLabel[lang]);
      }

      const mapHtml = renderWithLang(
        lang,
        <PanjikaMobileQuickMap
          language={lang}
          bestWindowPreview="11:45 AM – 12:30 PM"
          chandraRashiPreview="Simha"
          nextFestivalPreview="Makar Sankranti"
          onSelectSection={() => {}}
          onOpenPoster={() => {}}
        />
      );
      expect(mapHtml).toContain('data-testid="panjika-mobile-quick-map"');
      for (const tileId of ['timings', 'rashi', 'observatory', 'festivals', 'services', 'poster']) {
        expect(mapHtml).toContain(`data-testid="panjika-quick-tile-${tileId}"`);
      }

      const footerHtml = renderWithLang(
        lang,
        <PanjikaMobileStepFooter
          activeSection="timings"
          onSelectSection={() => {}}
          language={lang}
          formatNumber={(n) => String(n)}
        />
      );
      expect(footerHtml).toContain('data-testid="panjika-mobile-step-footer"');
      expect(footerHtml).toContain('data-testid="panjika-mobile-prev-btn"');
      expect(footerHtml).toContain('data-testid="panjika-mobile-next-btn"');

      // Zero Odisha leakage inside Mobile Hub components themselves
      for (const forbidden of ['Srimandir', 'Kohinoor', 'Kalia', 'Odia', 'ଶ୍ରୀମନ୍ଦିର', 'ଓଡ଼ିଆ', 'ओड़िया']) {
        expect(stripHtml).not.toContain(forbidden);
        expect(mapHtml).not.toContain(forbidden);
        expect(footerHtml).not.toContain(forbidden);
      }
    }

    // PanjikaView SSR check (Tamil Nadu): retains top controls, hero, regional belas card, Tamil Nalla Neram & disclaimer,
    // while removing duplicate MuhurtaMarquee and duplicate Rahu/Yamaganda/Gulika cards inside panjika-regional-belas-card
    const tnLoc = getRepresentativeLocationForState('Tamil Nadu');
    saveUserLocation(tnLoc);
    saveSelectedPanjikaEdition('tamil_panchangam');
    const tnHtml = renderWithLang('en', <PanjikaView />);

    expect(tnHtml).toContain('data-testid="panjika-top-controls"');
    expect(tnHtml).toContain('data-testid="hero-whatsapp-poster-btn"');
    expect(tnHtml).toContain('data-testid="panjika-mobile-hub-tabs"');
    expect(tnHtml).toContain('data-testid="panjika-regional-belas-card"');
    expect(tnHtml).toContain('data-testid="frontpage-tamil-nalla-neram"');
    expect(tnHtml).toContain('data-testid="panjika-ui-disclaimer"');
    expect(tnHtml).not.toContain("Today's Muhurtas &amp; Vedic Timings");
    expect(tnHtml).not.toContain("Today's Muhurtas &amp; Odia Belas");

    const belasStart = tnHtml.indexOf('data-testid="panjika-regional-belas-card"');
    const disclaimerStart = tnHtml.indexOf('data-testid="panjika-ui-disclaimer"');
    expect(belasStart).toBeGreaterThan(-1);
    expect(disclaimerStart).toBeGreaterThan(belasStart);
    const belasSlice = tnHtml.slice(belasStart, disclaimerStart);
    expect(belasSlice).not.toContain('Rahu Kaal');
    expect(belasSlice).not.toContain('Yamaganda');
    expect(belasSlice).not.toContain('Gulika Kaal');

    // Restore Odisha default location cleanly
    saveUserLocation(getRepresentativeLocationForState('Odisha'));
    saveSelectedPanjikaEdition('srimandir');
  });

  it('7. Deep Panji fixes: stickyTopPx, ARIA clean tabs, non-today labels, Hero (+1d), CommandCenter pathLength=100, and 360px flex-wrap guards', () => {
    // 1) PanjikaMobileTabStrip & PanjikaMobileStepFooter: stickyTopPx, no aria-pressed on role="tab", non-today labels
    const stripNonToday = renderWithLang(
      'en',
      <PanjikaMobileTabStrip
        activeSection="observatory"
        allMode={false}
        onSelectSection={() => {}}
        onToggleAllMode={() => {}}
        language="en"
        stickyTopPx={116}
        isViewingToday={false}
      />
    );
    expect(stripNonToday).toContain('top:116px');
    expect(stripNonToday).toContain('Selected');
    expect(stripNonToday).not.toContain('>Today<');
    const tabBtnMatches = stripNonToday.match(/role="tab"[^>]*/g) || [];
    expect(tabBtnMatches.length).toBe(PANJIKA_MOBILE_SECTIONS.length);
    for (const attrs of tabBtnMatches) {
      expect(attrs).not.toContain('aria-pressed');
    }

    const footerNonToday = renderWithLang(
      'en',
      <PanjikaMobileStepFooter
        activeSection="services"
        onSelectSection={() => {}}
        language="en"
        formatNumber={(n) => String(n)}
        isViewingToday={false}
      />
    );
    expect(footerNonToday).toContain('Back to Panji Top');
    expect(footerNonToday).not.toContain("Back to Today's Panji");

    // 2) DivineHeroSection renders (+1d) on Nakshatra and Karana when endTimeNextDay: true
    const basePanjika = calculatePanjika(civilDate(2027, 0, 15), PURI_LAT, PURI_LON);
    const nextDayPanjika = {
      ...basePanjika,
      nakshatra: { ...basePanjika.nakshatra, endTime: '01:35 AM', endTimeNextDay: true },
      karana: { ...basePanjika.karana, endTime: '02:10 AM', endTimeNextDay: true, secondNameKey: undefined },
    };
    const heroNextDayHtml = renderWithLang(
      'en',
      <DivineHeroSection
        day={{ panjika: nextDayPanjika, dayOfMonth: 15 }}
        language="en"
        formatNumber={(n) => String(n)}
        formatTime={(s) => s}
        tithiLabel="Shukla Saptami"
        nakshatraLabel="Revati"
        vaaraLabel="Friday"
        greeting="Good Morning"
        shloka="Karmanye Vadhikaraste"
        formattedDateLabel="15 Jan 2027"
        festivals={[]}
      />
    );
    expect(heroNextDayHtml).toContain('01:35 AM (+1d)');
    expect(heroNextDayHtml).toContain('02:10 AM (+1d)');

    // 3) DivineCommandCenter renders pathLength="100" on horizon arc & flex-wrap on cycle row
    const cmdHtml = renderWithLang(
      'or',
      <DivineCommandCenter
        panjika={basePanjika}
        tomorrowSunrise="06:26 AM"
        yesterdaySunset="05:25 PM"
        selectedDate="2027-01-15"
      />
    );
    expect(cmdHtml).toContain('pathLength="100"');
    expect(cmdHtml).toContain('flex-wrap items-center justify-between gap-x-2');

    // 4) ChoghadiyaHUD legend strip, MoonOrb3D header, GrahaTransitStrip top HUD use flex-wrap
    const choghHtml = renderWithLang(
      'or',
      <ChoghadiyaHUD
        panjika={basePanjika}
        tomorrowSunrise="06:26 AM"
        yesterdaySunset="05:25 PM"
        selectedDate="2027-01-15"
      />
    );
    expect(choghHtml).toContain('flex-wrap items-center gap-x-3 gap-y-1');

    const moonHtml = renderWithLang(
      'or',
      <MoonOrb3D
        panjika={basePanjika}
        selectedDate="2027-01-15"
        latitude={PURI_LAT}
        longitude={PURI_LON}
      />
    );
    expect(moonHtml).toContain('flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5');

    const grahaHtml = renderWithLang(
      'or',
      <GrahaTransitStrip selectedDate="2027-01-15" sunrise={basePanjika.sunrise} />
    );
    expect(grahaHtml).toContain('flex-wrap items-center justify-between gap-x-2 gap-y-1.5');

    // 5) DailyRashiPulseStrip neutralizes "today" even when isViewingToday={false} without astroContext/ghataChecker
    const rashiNonToday = renderWithLang(
      'en',
      <DailyRashiPulseStrip
        chandraRashiIndex={0}
        tithiNumber={8}
        abhijitWindowLabel="11:45 AM – 12:30 PM"
        selectedDate="2027-01-15"
        formattedDateLabel="15 Jan 2027"
        isViewingToday={false}
        onNavigate={() => {}}
      />
    ).replace(/<[^>]+>/g, ' ');
    expect(rashiNonToday).not.toMatch(/\btoday\b/i);
  });
});
