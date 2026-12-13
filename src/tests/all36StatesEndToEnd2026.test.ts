import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { I18nProvider } from '../localization/i18n';
import { Header } from '../components/layout/Header';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import { saveUserLocation } from '../core/geo/mobileLocationService';
import {
  ALL_PANCHANG_EDITIONS,
  calculateMonthMuhurtas,
  calculateOdiaCalendarDay,
  getRecommendedPanjikaForState,
  getStateTrilingualName,
  type OdishaCityLocation,
} from '../core/panjika/odia_calendar_engine';

const ODIA_RE = /[\u0B00-\u0B7F]/;
const DEVA_RE = /[\u0900-\u097F]/;
// Shared Indic Danda punctuation (। U+0964, ॥ U+0965) is legitimately used in Odia prose/slokas
const DEVA_LETTER_RE = /[\u0900-\u0963\u0966-\u097F]/;

// Representative month (0-indexed) per State/UT showcasing iconic local festivals on the Print Sheet
const STATE_PRINT_MONTH: Record<string, { month0: number; expectedEn: string; expectedHi: string }> = {
  'Andhra Pradesh': { month0: 0, expectedEn: 'Makara Sankranti', expectedHi: 'मकर संक्रांति' },
  'Arunachal Pradesh': { month0: 3, expectedEn: 'Sangken', expectedHi: 'सांगकेन' },
  'Assam': { month0: 3, expectedEn: 'Bohag', expectedHi: 'बोहाग' },
  'Bihar': { month0: 10, expectedEn: 'Chhath Puja', expectedHi: 'छठ पूजा' },
  'Chandigarh': { month0: 3, expectedEn: 'Baisakhi', expectedHi: 'बैसाखी' },
  'Chhattisgarh': { month0: 9, expectedEn: 'Bastar Dussehra', expectedHi: 'बस्तर दशहरा' },
  'Dadra and Nagar Haveli and Daman and Diu': { month0: 0, expectedEn: 'Uttarayan', expectedHi: 'उत्तरायण' },
  'Delhi': { month0: 9, expectedEn: 'Sharad Purnima', expectedHi: 'शरद पूर्णिमा' },
  'Goa': { month0: 11, expectedEn: 'Goa Liberation Day', expectedHi: 'गोवा मुक्ति दिवस' },
  'Gujarat': { month0: 0, expectedEn: 'Uttarayan', expectedHi: 'उत्तरायण' },
  'Haryana': { month0: 10, expectedEn: 'Haryana Day', expectedHi: 'हरियाणा दिवस' },
  'Himachal Pradesh': { month0: 3, expectedEn: 'Himachal Day', expectedHi: 'हिमाचल दिवस' },
  'Jammu and Kashmir': { month0: 2, expectedEn: 'Navreh', expectedHi: 'नवरेह' },
  'Jharkhand': { month0: 10, expectedEn: 'Birsa Munda', expectedHi: 'बिरसा मुंडा' },
  'Karnataka': { month0: 10, expectedEn: 'Karnataka Rajyotsava', expectedHi: 'कर्नाटक राज्योत्सव' },
  'Kerala': { month0: 7, expectedEn: 'Thiruvonam', expectedHi: 'तिरुवोणम' },
  'Ladakh': { month0: 5, expectedEn: 'Hemis Tsechu', expectedHi: 'हेमिस त्सेचू' },
  'Lakshadweep': { month0: 3, expectedEn: 'Vishu', expectedHi: 'विषु' },
  'Madhya Pradesh': { month0: 10, expectedEn: 'Madhya Pradesh Foundation Day', expectedHi: 'मध्य प्रदेश स्थापना दिवस' },
  'Maharashtra': { month0: 4, expectedEn: 'Maharashtra Day', expectedHi: 'महाराष्ट्र दिवस' },
  'Manipur': { month0: 10, expectedEn: 'Ningol Chakouba', expectedHi: 'निंगोल चाकोबा' },
  'Meghalaya': { month0: 6, expectedEn: 'U Tirot Sing', expectedHi: 'यू तिरोत सिंग' },
  'Mizoram': { month0: 2, expectedEn: 'Chapchar Kut', expectedHi: 'चपचार कुट' },
  'Nagaland': { month0: 11, expectedEn: 'Nagaland Statehood Day', expectedHi: 'नागालैंड राज्य स्थापना दिवस' },
  'Odisha': { month0: 6, expectedEn: 'Ratha Yatra', expectedHi: 'रथ यात्रा' },
  'Puducherry': { month0: 7, expectedEn: 'De Jure Transfer Day', expectedHi: 'डे जुरे' },
  'Punjab': { month0: 3, expectedEn: 'Baisakhi', expectedHi: 'बैसाखी' },
  'Rajasthan': { month0: 2, expectedEn: 'Gangaur', expectedHi: 'गणगौर' },
  'Sikkim': { month0: 8, expectedEn: 'Pang Lhabsol', expectedHi: 'पांग ल्हाबसोल' },
  'Tamil Nadu': { month0: 0, expectedEn: 'Thai Pongal', expectedHi: 'थाई पोंगल' },
  'Telangana': { month0: 5, expectedEn: 'Telangana Formation Day', expectedHi: 'तेलंगाना स्थापना दिवस' },
  'Tripura': { month0: 6, expectedEn: 'Kharchi Puja', expectedHi: 'खर्ची पूजा' },
  'Uttar Pradesh': { month0: 10, expectedEn: 'Dev Deepawali', expectedHi: 'देव दीपावली' },
  'Uttarakhand': { month0: 6, expectedEn: 'Harela', expectedHi: 'हरेला' },
  'West Bengal': { month0: 3, expectedEn: 'Poila Boishakh', expectedHi: 'पोइला बैसाख' },
  'Andaman and Nicobar Islands': { month0: 11, expectedEn: 'Netaji Flag Hoisting', expectedHi: 'नेताजी तिरंगा' },
};

const ODISHA_ONLY_FESTIVAL_IDS = [
  'raja_sankranti',
  'pahili_raja',
  'shesa_raja',
  'basumati_snana',
  'nuakhai',
  'prathamastami',
  'utkala_dibasa',
  'sabitri_amavasya',
  'snana_purnima',
  'pana_sankranti',
  'netrotsava',
  'jhulana_yatra',
  'khudurukuni_osha',
  'dutibahana_osha',
  'chhadakhai',
  'sudasha_brata',
  'panchayati_raj_dibasa',
  'pakhala_dibasa',
  'madhusudan_jayanti',
];

const NON_ODISHA_PRINT_FORBIDDEN = [
  'Kalia Panjika',
  'କାଳିଆ ପାଞ୍ଜି',
  'कालिया पंचांग',
  'Gajapati',
  'Amli',
  'ରତ୍ନସିଂହାସନ',
  'Kohinoor Press',
  'କୋହିନୂର ପ୍ରେସ୍',
];

function buildCanonicalLocationForState(stateEn: string): OdishaCityLocation {
  const districts = OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn];
  expect(districts && districts.length > 0, `Missing official districts for ${stateEn}`).toBe(true);
  // Pick a recognizable capital/major district when available, else first official district
  const preferredNames: Record<string, string> = {
    'Odisha': 'Puri',
    'Rajasthan': 'Jaipur',
    'Maharashtra': 'Mumbai',
    'Tamil Nadu': 'Chennai',
    'Kerala': 'Thiruvananthapuram',
    'West Bengal': 'Kolkata',
    'Assam': 'Kamrup Metropolitan',
    'Uttar Pradesh': 'Varanasi',
    'Gujarat': 'Ahmedabad',
    'Karnataka': 'Bengaluru Urban',
    'Telangana': 'Hyderabad',
    'Punjab': 'Amritsar',
    'Bihar': 'Patna',
    'Madhya Pradesh': 'Bhopal',
    'Delhi': 'New Delhi',
  };
  const preferred = preferredNames[stateEn];
  const d = (preferred ? districts.find((x) => x.en === preferred) : undefined) || districts[0];
  return {
    id: `dist_${stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${d.en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    nameOr: d.or,
    nameHi: d.hi,
    nameEn: d.en,
    lat: d.lat,
    lon: d.lon,
    districtOr: d.or,
    stateEn,
  };
}

describe('Phase 7: Complete All-36-States × 3-Languages End-to-End Verification (Engine, UI, Print Studio, Disclaimers & Multi-Century Astronomy)', () => {
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;
  const origWin = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    const store = new Map<string, string>();
    const mockLS = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    };
    (globalThis as { localStorage?: unknown }).localStorage = mockLS;
    (globalThis as { window?: unknown }).window = {
      localStorage: mockLS,
      location: { search: '', hash: '' },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    };
  });

  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
    (globalThis as { window?: unknown }).window = origWin;
  });

  const ALL_36_STATES = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).sort();

  it('sweeps all 36 Indian States/UTs × 365 days of 2026 (13,140 day evaluations) verifying authentic regional calendars, zero Odisha leakage, and 100% pure OR/HI/EN scripts', () => {
    expect(ALL_36_STATES).toHaveLength(36);

    const sunriseMinutesByState = new Map<string, number>();

    for (const stateEn of ALL_36_STATES) {
      const loc = buildCanonicalLocationForState(stateEn);
      const editionId = getRecommendedPanjikaForState(stateEn);
      expect(ALL_PANCHANG_EDITIONS.some((e) => e.id === editionId), `Unknown edition ${editionId} for ${stateEn}`).toBe(true);

      const stNames = getStateTrilingualName(stateEn);
      expect(stNames.en).toBe(stateEn);
      expect(stNames.hi.length).toBeGreaterThan(0);
      expect(stNames.or.length).toBeGreaterThan(0);
      expect(stNames.hi).not.toMatch(ODIA_RE);
      expect(stNames.or).not.toMatch(DEVA_LETTER_RE);

      const isOdisha = stateEn === 'Odisha';
      let beshaDays = 0;
      let adhikaDays = 0;
      let totalFestivals = 0;

      for (let m = 0; m < 12; m++) {
        const dim = new Date(2026, m + 1, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          const info = calculateOdiaCalendarDay(new Date(2026, m, d, 12, 0, 0), loc.lat, loc.lon, editionId, stateEn);
          if (m === 5 && d === 21) {
            // Summer solstice sunrise comparison
            const [hm, ampm] = info.panjika.sunrise.split(' ');
            const [hh, mm] = hm.split(':').map(Number);
            const h24 = ampm === 'PM' && hh !== 12 ? hh + 12 : ampm === 'AM' && hh === 12 ? 0 : hh;
            sunriseMinutesByState.set(stateEn, h24 * 60 + mm);
          }

          expect(info.odiaSolarDay).toBeGreaterThanOrEqual(1);
          expect(info.odiaSolarDay).toBeLessThanOrEqual(32);
          expect(info.regionalCalendar).toBeDefined();
          expect(info.regionalCalendar.fullDateLine.en).not.toMatch(ODIA_RE);
          expect(info.regionalCalendar.fullDateLine.en).not.toMatch(DEVA_RE);
          expect(info.regionalCalendar.fullDateLine.hi).not.toMatch(ODIA_RE);
          expect(info.regionalCalendar.fullDateLine.or).not.toMatch(DEVA_LETTER_RE);

          if (info.jagannathBesha) beshaDays++;
          if (info.isAdhikaMasa) adhikaDays++;

          for (const f of info.festivals) {
            totalFestivals++;
            if (!isOdisha) {
              expect(
                ODISHA_ONLY_FESTIVAL_IDS.includes(f.id),
                `Odisha-exclusive "${f.id}" leaked into ${stateEn}`
              ).toBe(false);
            }
            expect(f.nameOr.trim().length, `${stateEn} ${f.id} nameOr`).toBeGreaterThan(0);
            expect(f.nameHi.trim().length, `${stateEn} ${f.id} nameHi`).toBeGreaterThan(0);
            expect(f.nameEn.trim().length, `${stateEn} ${f.id} nameEn`).toBeGreaterThan(0);
            expect(f.descriptionOr.trim().length, `${stateEn} ${f.id} descOr`).toBeGreaterThan(0);
            expect((f.descriptionHi || '').trim().length, `${stateEn} ${f.id} descHi`).toBeGreaterThan(0);
            expect(f.descriptionEn.trim().length, `${stateEn} ${f.id} descEn`).toBeGreaterThan(0);

            expect(f.nameOr, `${stateEn} ${f.id} OR has Deva`).not.toMatch(DEVA_LETTER_RE);
            expect(f.descriptionOr, `${stateEn} ${f.id} descOr has Deva`).not.toMatch(DEVA_LETTER_RE);
            expect(f.nameHi, `${stateEn} ${f.id} HI has Odia`).not.toMatch(ODIA_RE);
            expect(f.descriptionHi || '', `${stateEn} ${f.id} descHi has Odia`).not.toMatch(ODIA_RE);
            expect(f.nameEn, `${stateEn} ${f.id} EN has Odia`).not.toMatch(ODIA_RE);
            expect(f.nameEn, `${stateEn} ${f.id} EN has Deva`).not.toMatch(DEVA_RE);
            expect(f.descriptionEn, `${stateEn} ${f.id} descEn has Odia`).not.toMatch(ODIA_RE);
            expect(f.descriptionEn, `${stateEn} ${f.id} descEn has Deva`).not.toMatch(DEVA_RE);
          }
        }
      }

      if (isOdisha) {
        expect(beshaDays).toBeGreaterThanOrEqual(10);
      } else {
        expect(beshaDays, `${stateEn} must have 0 Srimandir Beshas`).toBe(0);
      }
      expect(adhikaDays, `${stateEn} must detect 2026 Adhika Jyestha`).toBeGreaterThanOrEqual(27);
      expect(totalFestivals, `${stateEn} annual festival count`).toBeGreaterThanOrEqual(55);
    }

    // Authentic geographic sunrise spread across India: Arunachal Pradesh rises >75 min before Gujarat
    const arSunrise = sunriseMinutesByState.get('Arunachal Pradesh')!;
    const gjSunrise = sunriseMinutesByState.get('Gujarat')!;
    expect(gjSunrise - arSunrise).toBeGreaterThanOrEqual(75);
  });

  it('renders Printable Wall Calendar for ALL 36 States/UTs × 3 Languages (108 Print Sheets) with disclaimers, local festivals, pure scripts, and zero Odisha leakage on all 35 non-Odisha states', () => {
    for (const stateEn of ALL_36_STATES) {
      const spec = STATE_PRINT_MONTH[stateEn];
      expect(spec, `Missing print check spec for ${stateEn}`).toBeDefined();

      const city = buildCanonicalLocationForState(stateEn);
      const editionId = getRecommendedPanjikaForState(stateEn);
      const edition = ALL_PANCHANG_EDITIONS.find((e) => e.id === editionId)!;
      const isOdisha = stateEn === 'Odisha';

      const dim = new Date(2026, spec.month0 + 1, 0).getDate();
      const monthDays = Array.from({ length: dim }, (_, idx) =>
        calculateOdiaCalendarDay(new Date(2026, spec.month0, idx + 1), city.lat, city.lon, edition.id, stateEn)
      );
      const monthMuhurtas = calculateMonthMuhurtas(2026, spec.month0, city.lat, city.lon, edition.id, monthDays, stateEn);

      for (const lang of ['or', 'hi', 'en'] as const) {
        localStorage.setItem('divyajyoti_lang', lang);
        const rawHtml = renderToStaticMarkup(
          React.createElement(
            I18nProvider,
            null,
            React.createElement(OdiaPrintableWallCalendar, {
              currentYear: 2026,
              currentMonth: spec.month0,
              selectedCity: city,
              selectedPanjika: edition,
              monthDays,
              monthMuhurtas,
              primaryOdiaSolarMonth: monthDays[14].odiaSolarMonth,
              language: lang,
              isPreviewModal: false,
            })
          )
        );
        expect(rawHtml, `${stateEn} (${lang}) missing print disclaimer testid`).toContain('calendar-print-disclaimer');

        const visible = rawHtml.replace(/<[^>]+>/g, ' ');

        // No duplicate standalone "State, State" label (e.g. "Chandigarh, Chandigarh" or "Goa, Goa")
        const dupStateRe = new RegExp(`(^|[^A-Za-z])${stateEn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},\\s*${stateEn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^A-Za-z])`);
        expect(visible, `Duplicate state name in ${stateEn} (${lang})`).not.toMatch(dupStateRe);

        if (isOdisha) {
          if (lang === 'or') expect(visible).toContain('ଓଡ଼ିଆ ପାଞ୍ଜି ପଦ୍ଧତି');
          expect(visible).not.toMatch(/କୋହିନୂର|ଖଡ଼ିରତ୍ନ|ମୁକ୍ତିମଣ୍ଡପ|Kohinoor|Khadiratna/);
        } else {
          for (const leak of NON_ODISHA_PRINT_FORBIDDEN) {
            expect(visible, `Odisha leak "${leak}" in ${stateEn} (${lang}) print`).not.toContain(leak);
          }
        }

        if (lang === 'en') {
          expect(visible, `${stateEn} EN print missing ${spec.expectedEn}`).toContain(spec.expectedEn);
          expect(visible, `${stateEn} EN print missing Disclaimer`).toContain('Disclaimer:');
          expect(visible, `${stateEn} EN print has Odia script`).not.toMatch(ODIA_RE);
          expect(visible, `${stateEn} EN print has Devanagari script`).not.toMatch(DEVA_RE);
        } else if (lang === 'hi') {
          expect(visible, `${stateEn} HI print missing ${spec.expectedHi}`).toContain(spec.expectedHi);
          expect(visible, `${stateEn} HI print missing अस्वीकरण`).toContain('अस्वीकरण');
          expect(visible, `${stateEn} HI print has Odia script`).not.toMatch(ODIA_RE);
        } else {
          expect(visible, `${stateEn} OR print missing ବିଧିବଦ୍ଧ ସୂଚନା`).toContain('ବିଧିବଦ୍ଧ ସୂଚନା');
          expect(visible, `${stateEn} OR print has Devanagari letters`).not.toMatch(DEVA_LETTER_RE);
        }
      }
    }
  });

  it('verifies Full App Shell, Header, Footer, Panjika Front Page & Calendar UI across all 8 Indian calendar systems × 3 languages with Disclaimers and zero Odisha leaks', () => {
    const eightZones = [
      'Odisha',
      'Rajasthan',
      'Maharashtra',
      'Tamil Nadu',
      'Kerala',
      'West Bengal',
      'Assam',
      'Punjab',
    ];

    for (const stateEn of eightZones) {
      const loc = buildCanonicalLocationForState(stateEn);
      const isOdisha = stateEn === 'Odisha';
      saveUserLocation(loc);

      for (const lang of ['or', 'hi', 'en'] as const) {
        localStorage.setItem('divyajyoti_lang', lang);

        // 1. Full App Shell (Header + Panjika Front Page + Global Footer)
        const appRaw = renderToStaticMarkup(React.createElement(App));
        expect(appRaw, `${stateEn} (${lang}) missing panjika-ui-disclaimer`).toContain('panjika-ui-disclaimer');
        const appVisible = appRaw.replace(/<[^>]+>/g, ' ');

        const headerVisible = renderToStaticMarkup(
          React.createElement(I18nProvider, null, React.createElement(Header))
        ).replace(/<[^>]+>/g, ' ');

        const panjikaRaw = renderToStaticMarkup(
          React.createElement(I18nProvider, null, React.createElement(PanjikaView))
        );
        expect(panjikaRaw).toContain('panjika-ui-disclaimer');

        const calRaw = renderToStaticMarkup(
          React.createElement(I18nProvider, null, React.createElement(OdiaCalendarView))
        );
        expect(calRaw, `${stateEn} (${lang}) missing calendar-ui-disclaimer`).toContain('calendar-ui-disclaimer');
        const calVisible = calRaw.replace(/<[^>]+>/g, ' ');

        if (isOdisha) {
          if (lang === 'en') expect(headerVisible).toContain('DivyaJyoti Vedic Panchang');
          if (lang === 'or') expect(calVisible).toContain('ଓଡ଼ିଆ ପାଞ୍ଜି ପଦ୍ଧତି');
        } else {
          for (const bad of ['Kalia Panjika', 'କାଳିଆ ପାଞ୍ଜି', 'कालिया पंचांग']) {
            expect(appVisible, `App shell leaked "${bad}" for ${stateEn} (${lang})`).not.toContain(bad);
            expect(headerVisible, `Header leaked "${bad}" for ${stateEn} (${lang})`).not.toContain(bad);
            expect(calVisible, `Calendar leaked "${bad}" for ${stateEn} (${lang})`).not.toContain(bad);
          }
          if (lang === 'en') {
            expect(appVisible).toContain('DivyaJyoti Vedic Panchang');
          } else if (lang === 'hi') {
            expect(appVisible).toContain('दिव्यज्योति वैदिक पंचांग');
          } else {
            expect(appVisible).toContain('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ');
          }
        }
      }
    }
  });

  it('proves 1900–2150+ multi-century astronomical resilience across all 8 Indian calendar systems with zero NaN or crashes', () => {
    const centuryYears = [1900, 1950, 2026, 2050, 2100, 2150];
    const eightRepStates = [
      'Odisha',
      'Uttar Pradesh',
      'Maharashtra',
      'Tamil Nadu',
      'Kerala',
      'West Bengal',
      'Assam',
      'Punjab',
    ];

    const makaraDayByYear: Record<number, number> = {};

    for (const yr of centuryYears) {
      for (const stateEn of eightRepStates) {
        const loc = buildCanonicalLocationForState(stateEn);
        const ed = getRecommendedPanjikaForState(stateEn);

        // Check mid-January (Makara window), mid-April (Mesha window), and mid-August (monsoon window)
        for (const [m0, d] of [
          [0, 15],
          [3, 15],
          [7, 15],
        ] as const) {
          const info = calculateOdiaCalendarDay(new Date(yr, m0, d, 12, 0, 0), loc.lat, loc.lon, ed, stateEn);
          expect(info.panjika.sunrise).toMatch(/\d{1,2}:\d{2}\s*(AM|PM)/i);
          expect(info.panjika.sunset).toMatch(/\d{1,2}:\d{2}\s*(AM|PM)/i);
          expect(info.tithiNumber).toBeGreaterThanOrEqual(1);
          expect(info.tithiNumber).toBeLessThanOrEqual(30);
          expect(info.odiaSolarDay).toBeGreaterThanOrEqual(1);
          expect(info.odiaSolarDay).toBeLessThanOrEqual(32);
          expect(info.regionalCalendar.fullDateLine.en.length).toBeGreaterThan(3);
          expect(info.regionalCalendar.fullDateLine.hi.length).toBeGreaterThan(3);
          expect(info.regionalCalendar.fullDateLine.or.length).toBeGreaterThan(3);
        }
      }

      // Track Makara Sankranti precession for Tamil Nadu (Thai Pongal) across 1900 -> 2150
      const tnLoc = buildCanonicalLocationForState('Tamil Nadu');
      for (let d = 12; d <= 19; d++) {
        const info = calculateOdiaCalendarDay(new Date(yr, 0, d, 12, 0, 0), tnLoc.lat, tnLoc.lon, 'tamil_thirukanitha', 'Tamil Nadu');
        if (info.festivals.some((f) => f.id === 'thai_pongal')) {
          makaraDayByYear[yr] = d;
          break;
        }
      }
      expect(makaraDayByYear[yr], `Missing Thai Pongal in ${yr}`).toBeDefined();
    }

    // Authentic sidereal precession: Makara Sankranti moves later from 1900 (Jan 13-14) to 2150 (Jan 16-18)
    expect(makaraDayByYear[2150]).toBeGreaterThan(makaraDayByYear[1900]);
  });
});
