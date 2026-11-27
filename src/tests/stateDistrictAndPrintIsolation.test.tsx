import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { AllIndiaLocationPickerModal } from '../components/calendar/AllIndiaLocationPickerModal';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { LocationSearchBox } from '../components/jataka/LocationSearchBox';
import {
  ODISHA_CITIES,
  PAN_INDIA_PANCHANG_EDITIONS,
  ODIA_PANJIKA_EDITIONS,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  inferStateFromLocation,
  buildDistrictLocationId,
  getDefaultStateForPanchangEdition,
} from '../core/panjika/odia_calendar_engine';
import {
  getAllIndiaStatesSync,
  getDistrictsForStateSync,
  OFFICIAL_TOTAL_STATES_COUNT,
  OFFICIAL_TOTAL_DISTRICTS_COUNT,
} from '../core/geo/indiaOfflineSearch';
import {
  getRepresentativeLocationForState,
  healSavedUserLocation,
} from '../core/geo/mobileLocationService';
import { ODISHA_COMPREHENSIVE_LOCATIONS } from '../core/jataka/odisha_geography_db';

const ODISHA_EXCLUSIVE_MARKERS = [
  'Pahili Raja',
  'Raja Sankranti',
  'Bhuin Dahana',
  'Sesa Raja',
  'Basumati Snana',
  'Manabasa Gurubara',
  'Prathamastami',
  'Boita Bandana',
  'Sabitri Amavasya',
  'Suna Besha',
  'Niladri Bije',
  'Pakhala Dibasa',
  'Utkala Dibasa',
  'ପହିଲି ରଜ',
  'ରଜ ସଂକ୍ରାନ୍ତି',
  'ମାଣବସା ଗୁରୁବାର',
  'ପ୍ରଥମାଷ୍ଟମୀ',
  'ବୋଇତ ବନ୍ଦାଣ',
  'ସାବିତ୍ରୀ ଅମାବାସ୍ୟା',
  'ସୁନା ବେଶ',
  'ଉତ୍କଳ ଦିବସ',
  'पहिली रज',
  'रज संक्रांति',
  'माणबसा गुरुवार',
  'प्रथमाष्टमी',
  'बोइत बंदाण',
  'सावित्री अमावस्या',
  'उत्कल दिवस',
];

function installMemoryStorages() {
  const mk = () => {
    const map = new Map<string, string>();
    return {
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
    };
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mk(), configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: mk(), configurable: true });
}

describe('State, District & Print Parba-Parbani Complete Isolation Suite', () => {
  beforeEach(() => {
    installMemoryStorages();
  });

  it('provides 36 States/UTs and 778 Districts synchronously in 0ms with zero Loading States hang', () => {
    const states = getAllIndiaStatesSync();
    expect(states.length).toBe(36);
    expect(OFFICIAL_TOTAL_STATES_COUNT).toBe(36);
    expect(OFFICIAL_TOTAL_DISTRICTS_COUNT).toBe(778);

    let totalDistricts = 0;
    for (const st of states) {
      const dists = getDistrictsForStateSync(st.en);
      expect(dists.length).toBeGreaterThan(0);
      totalDistricts += dists.length;

      const rep = getRepresentativeLocationForState(st.en);
      expect(inferStateFromLocation(rep)).toBe(st.en);
    }
    expect(totalDistricts).toBe(778);

    const modalHtml = renderToStaticMarkup(
      <AllIndiaLocationPickerModal
        open={true}
        currentLocation={getRepresentativeLocationForState('Maharashtra')}
        language="en"
        onSelectLocation={() => {}}
        onClose={() => {}}
      />
    );
    expect(modalHtml).not.toContain('Loading States...');
    expect(modalHtml).toContain('Maharashtra');
    expect(modalHtml).toContain('Bihar');
    expect(modalHtml).toContain('Tamil Nadu');
    expect(modalHtml).toContain('Uttar Pradesh');
    expect(modalHtml).toContain('Odisha');
    expect(modalHtml).toContain('modal-apply-state-btn');
  });

  it('resolves canonical State accurately across mixed-case district IDs, aliases, India fallback, and coordinates without defaulting to Odisha', () => {
    // Mixed-case legacy dist_ ID
    expect(
      inferStateFromLocation({
        id: 'dist_Maharashtra_Akola',
        nameEn: 'Akola',
        lat: 20.7,
        lon: 77.0,
      })
    ).toBe('Maharashtra');

    // Canonical slugified dist_ ID
    expect(
      inferStateFromLocation({
        id: buildDistrictLocationId('Jammu and Kashmir', 'Srinagar'),
        nameEn: 'Srinagar',
        lat: 34.08,
        lon: 74.79,
      })
    ).toBe('Jammu and Kashmir');

    // Legacy "India" fallback with Pune coordinates -> must resolve Maharashtra, NEVER Odisha
    expect(
      inferStateFromLocation({
        id: 'custom_12345',
        nameEn: 'Shivajinagar',
        stateEn: 'India',
        lat: 18.5308,
        lon: 73.8475,
      })
    ).toBe('Maharashtra');

    // Bare coordinates in Patna -> Bihar
    expect(
      inferStateFromLocation({
        lat: 25.5941,
        lon: 85.1376,
      })
    ).toBe('Bihar');

    // Bare coordinates in Puri -> Odisha
    expect(
      inferStateFromLocation({
        lat: 19.8135,
        lon: 85.8312,
      })
    ).toBe('Odisha');

    // healSavedUserLocation heals stale stateEn: 'India'
    const healed = healSavedUserLocation({
      id: 'custom_999',
      nameOr: 'ପାଟନା',
      nameHi: 'पटना',
      nameEn: 'Patna',
      lat: 25.5941,
      lon: 85.1376,
      districtOr: 'ପାଟନା',
      stateEn: 'India',
    });
    expect(healed?.stateEn).toBe('Bihar');
  });

  it('prevents Odisha Parba-Parbani from ever mixing into Print sheets even if stale Odisha monthDays/city are passed with a Pan-India Panchang edition', () => {
    const puri = ODISHA_CITIES[0]; // Puri (Odisha)
    const amantaEdition = PAN_INDIA_PANCHANG_EDITIONS.find((e) => e.id === 'amanta_west_south')!;
    expect(getDefaultStateForPanchangEdition('amanta_west_south', 'Odisha')).toBe('Maharashtra');

    // Deliberately compute June 2026 (Raja month!) for Odisha/Puri, then pass it with Amanta (Maharashtra) edition
    const staleOdishaJuneDays = Array.from({ length: 30 }, (_, i) =>
      calculateOdiaCalendarDay(new Date(2026, 5, i + 1), puri.lat, puri.lon, 'kohinoor', 'Odisha')
    );
    // Sanity check: Odisha June days DO contain Raja Sankranti / Pahili Raja
    const odishaJuneJson = JSON.stringify(staleOdishaJuneDays);
    expect(odishaJuneJson).toContain('Pahili Raja');

    const staleMuhurtas = calculateMonthMuhurtas(
      2026,
      5,
      puri.lat,
      puri.lon,
      'kohinoor',
      staleOdishaJuneDays,
      'Odisha'
    );

    // Render Standalone Print Host with Amanta edition + stale Odisha props
    const printHtmlEn = renderToStaticMarkup(
      <OdiaPrintableWallCalendar
        currentYear={2026}
        currentMonth={5}
        selectedCity={puri}
        selectedPanjika={amantaEdition}
        monthDays={staleOdishaJuneDays}
        monthMuhurtas={staleMuhurtas}
        primaryOdiaSolarMonth={staleOdishaJuneDays[14].odiaSolarMonth}
        language="en"
      />
    );

    expect(printHtmlEn).toContain('Maharashtra');
    for (const marker of ODISHA_EXCLUSIVE_MARKERS) {
      expect(printHtmlEn).not.toContain(marker);
    }

    // Also verify November 2026 (Prathamastami / Boita Bandana / Manabasa Gurubara month in Odisha) for Bihar / Kashi edition
    const kashiEdition = PAN_INDIA_PANCHANG_EDITIONS.find((e) => e.id === 'kashi_purnimanta')!;
    const patna = getRepresentativeLocationForState('Bihar');
    const biharNovDays = Array.from({ length: 30 }, (_, i) =>
      calculateOdiaCalendarDay(new Date(2026, 10, i + 1), patna.lat, patna.lon, kashiEdition.id, 'Bihar')
    );
    const biharNovMuhurtas = calculateMonthMuhurtas(
      2026,
      10,
      patna.lat,
      patna.lon,
      kashiEdition.id,
      biharNovDays,
      'Bihar'
    );

    for (const lang of ['en', 'hi', 'or'] as const) {
      const html = renderToStaticMarkup(
        <OdiaPrintableWallCalendar
          currentYear={2026}
          currentMonth={10}
          selectedCity={patna}
          selectedPanjika={kashiEdition}
          monthDays={biharNovDays}
          monthMuhurtas={biharNovMuhurtas}
          primaryOdiaSolarMonth={biharNovDays[14].odiaSolarMonth}
          language={lang}
        />
      );
      for (const marker of ODISHA_EXCLUSIVE_MARKERS) {
        expect(html).not.toContain(marker);
      }
    }

    // Meanwhile, Odisha Kohinoor print sheet MUST still keep authentic Odisha Parba-Parbani!
    const kohinoorEdition = ODIA_PANJIKA_EDITIONS.find((e) => e.id === 'kohinoor')!;
    const odishaPrintHtml = renderToStaticMarkup(
      <OdiaPrintableWallCalendar
        currentYear={2026}
        currentMonth={5}
        selectedCity={puri}
        selectedPanjika={kohinoorEdition}
        monthDays={staleOdishaJuneDays}
        monthMuhurtas={staleMuhurtas}
        primaryOdiaSolarMonth={staleOdishaJuneDays[14].odiaSolarMonth}
        language="en"
      />
    );
    expect(odishaPrintHtml).toContain('Odisha');
    expect(odishaPrintHtml).toContain('Pahili Raja');
  });

  it('renders dedicated 36-State and District dropdowns + visible State names in OdiaCalendarView and LocationSearchBox', () => {
    // Save Patna, Bihar into storage and render OdiaCalendarView
    const patna = getRepresentativeLocationForState('Bihar');
    globalThis.localStorage.setItem('divyajyoti_saved_location_v1', JSON.stringify(patna));

    const calendarHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(calendarHtml).toContain('calendar-state-select');
    expect(calendarHtml).toContain('calendar-district-select');
    expect(calendarHtml).toContain('Bihar');
    expect(calendarHtml).toContain('Patna');

    // Render LocationSearchBox with Pune, Maharashtra
    const punePlace = {
      ...ODISHA_COMPREHENSIVE_LOCATIONS[0],
      id: buildDistrictLocationId('Maharashtra', 'Pune'),
      name: { en: 'Pune', hi: 'पुणे', or: 'ପୁଣେ' },
      district: { en: 'Pune', hi: 'पुणे', or: 'ପୁଣେ' },
      state: { en: 'Maharashtra', hi: 'महाराष्ट्र', or: 'ମହାରାଷ୍ଟ୍ର' },
      latitude: 18.5204,
      longitude: 73.8567,
      timezone: 5.5,
    };
    const locBoxHtml = renderToStaticMarkup(
      <I18nProvider>
        <LocationSearchBox selectedLocation={punePlace} onSelectLocation={() => {}} />
      </I18nProvider>
    );
    expect(locBoxHtml).toContain('locbox-state-select');
    expect(locBoxHtml).toContain('locbox-district-select');
    expect(locBoxHtml).toContain('locbox-selected-summary');
    expect(locBoxHtml).toContain('Maharashtra');
  });
});
