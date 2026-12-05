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
  stripStateSuffix,
  formatCityWithState,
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
  saveUserLocation,
} from '../core/geo/mobileLocationService';
import {
  getPopularQuickPlacesForState,
  isOfficialIndianStateSeeded,
} from '../core/geo/statePopularQuickPlaces';
import {
  OFFICIAL_INDIA_DISTRICTS_BY_STATE,
  findMatchingOfficialDistrictForLocation,
} from '../core/geo/indiaOfficialDistricts';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';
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

    const pinOnlyHtml = renderToStaticMarkup(
      <AllIndiaLocationPickerModal
        open={true}
        mode="pin"
        currentLocation={getRepresentativeLocationForState('Odisha')}
        language="en"
        onSelectLocation={() => {}}
        onClose={() => {}}
      />
    );
    expect(pinOnlyHtml).toContain('pin-modal-input');
    expect(pinOnlyHtml).toContain('pin-modal-submit-btn');
    expect(pinOnlyHtml).not.toContain('modal-states-list');
    expect(pinOnlyHtml).not.toContain('modal-apply-state-btn');

    // Verify PIN-suffixed locations never duplicate the State name
    expect(stripStateSuffix('Raghunathpur (Jagatsinghpur), Odisha • PIN 754132', 'Odisha')).toBe(
      'Raghunathpur (Jagatsinghpur) • PIN 754132'
    );
    expect(formatCityWithState('Raghunathpur (Jagatsinghpur), Odisha • PIN 754132', 'Odisha')).toBe(
      'Raghunathpur (Jagatsinghpur) • PIN 754132, Odisha'
    );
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
    saveUserLocation(patna);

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
    expect(locBoxHtml).toContain('locbox-quick-places-strip');
    expect(locBoxHtml).toContain('Maharashtra');
  });

  it('scopes Quick places strictly to the selected State or UT across all 36 Indian States/UTs with zero cross-state leakage', () => {
    const allStates = getAllIndiaStatesSync();
    expect(allStates.length).toBe(OFFICIAL_TOTAL_STATES_COUNT);

    for (const st of allStates) {
      expect(isOfficialIndianStateSeeded(st.en)).toBe(true);
      const places = getPopularQuickPlacesForState(st.en);
      expect(places.length).toBeGreaterThanOrEqual(5);
      expect(places.length).toBeLessThanOrEqual(8);

      const seenIds = new Set<string>();
      for (const p of places) {
        expect(p.state.en).toBe(st.en);
        expect(p.latitude).toBeGreaterThan(6);
        expect(p.latitude).toBeLessThan(38);
        expect(p.longitude).toBeGreaterThan(68);
        expect(p.longitude).toBeLessThan(98);
        expect(seenIds.has(p.id)).toBe(false);
        seenIds.add(p.id);
        expect(p.name.en.trim().length).toBeGreaterThan(1);
        expect(p.name.hi.trim().length).toBeGreaterThan(1);
        expect(p.name.or.trim().length).toBeGreaterThan(1);
        // Never allow standalone Odia 'ଶାହୀ' or cross-script contamination
        expect(p.name.or).not.toContain('ଶାହୀ');
        expect(/[\u0B00-\u0B7F]/.test(p.name.hi)).toBe(false);
        expect(/[\u0900-\u097F]/.test(p.name.or)).toBe(false);
      }
    }

    // Verify rendered LocationSearchBox Quick bar for Lakshadweep contains ONLY Lakshadweep hubs
    const lkRep = getRepresentativeLocationForState('Lakshadweep');
    const lkPlace = {
      ...ODISHA_COMPREHENSIVE_LOCATIONS[0],
      id: lkRep.id,
      name: { en: lkRep.nameEn, hi: lkRep.nameHi, or: lkRep.nameOr },
      state: { en: 'Lakshadweep', hi: 'लक्षद्वीप', or: 'ଲାକ୍ଷାଦ୍ୱୀପ' },
      latitude: lkRep.lat,
      longitude: lkRep.lon,
      timezone: 5.5,
    };
    const lkHtml = renderToStaticMarkup(
      <I18nProvider>
        <LocationSearchBox selectedLocation={lkPlace} onSelectLocation={() => {}} />
      </I18nProvider>
    );
    expect(lkHtml).toContain('locbox-quick-places-strip');
    expect(lkHtml).toContain('Kavaratti');
    expect(lkHtml).toContain('Agatti');
    expect(lkHtml).toContain('Minicoy');
    expect(lkHtml).toContain('Andrott');
    // Must never leak quick chips from Delhi / Maharashtra / Odisha / WB / TN / UP
    const lkStripOnly = lkHtml.split('data-testid="locbox-quick-places-strip"')[1]?.split('data-testid="locbox-selected-summary"')[0] || '';
    for (const foreignCity of ['New Delhi', 'Mumbai', 'Kolkata', 'Puri', 'Bhubaneswar', 'Cuttack', 'Varanasi', 'Patna', 'Jaipur', 'Chennai']) {
      expect(lkStripOnly).not.toContain(foreignCity);
    }

    // Verify Odisha Quick bar has strictly Odisha hubs and no New Delhi / Mumbai / Patna
    const odishaHtml = renderToStaticMarkup(
      <I18nProvider>
        <LocationSearchBox selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[0]} onSelectLocation={() => {}} />
      </I18nProvider>
    );
    const odStripOnly = odishaHtml.split('data-testid="locbox-quick-places-strip"')[1]?.split('data-testid="locbox-selected-summary"')[0] || '';
    expect(odStripOnly).toContain('Puri');
    expect(odStripOnly).toContain('Bhubaneswar');
    expect(odStripOnly).toContain('Cuttack');
    expect(odStripOnly).toContain('Sambalpur');
    expect(odStripOnly).not.toContain('New Delhi');
    expect(odStripOnly).not.toContain('Mumbai');
    expect(odStripOnly).not.toContain('Patna');
  });

  it('strictly restricts District dropdowns across Calendar, Print Studio, LocationSearchBox & Todo to ONLY official districts of the chosen State (zero extra towns or other states)', () => {
    expect(findMatchingOfficialDistrictForLocation('Odisha', ODISHA_CITIES[0])?.en).toBe('Puri');
    expect(findMatchingOfficialDistrictForLocation('Odisha', { id: 'bhubaneswar', nameEn: 'Bhubaneswar' })?.en).toBe('Khordha');
    expect(findMatchingOfficialDistrictForLocation('Odisha', { id: 'rourkela', nameEn: 'Rourkela' })?.en).toBe('Sundargarh');
    expect(findMatchingOfficialDistrictForLocation('Odisha', { id: 'konark', nameEn: 'Konark' })?.en).toBe('Puri');
    expect(findMatchingOfficialDistrictForLocation('Maharashtra', { id: 'mumbai', nameEn: 'Mumbai' })?.en).toBe('Mumbai City');
    expect(findMatchingOfficialDistrictForLocation('Lakshadweep', getRepresentativeLocationForState('Lakshadweep'))?.en).toBe('Lakshadweep');
    expect(findMatchingOfficialDistrictForLocation('Arunachal Pradesh', getRepresentativeLocationForState('Arunachal Pradesh'))?.en).toBe('Papum Pare');

    const extractDistrictSelectInner = (html: string, testId: string): string => {
      const marker = `data-testid="${testId}"`;
      const idx = html.indexOf(marker);
      expect(idx, `Missing ${testId}`).toBeGreaterThan(-1);
      const endIdx = html.indexOf('</select>', idx);
      return html.slice(idx, endIdx);
    };

    const countEnabledOptions = (selectHtml: string): string[] => {
      const labels: string[] = [];
      const re = /<option(?![^>]*\bdisabled\b)[^>]*>([^<]*)<\/option>/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(selectHtml)) !== null) {
        labels.push(m[1].trim());
      }
      return labels;
    };

    const auditStates = ['Odisha', 'Rajasthan', 'Maharashtra', 'Bihar', 'Delhi', 'Chandigarh', 'Lakshadweep'] as const;
    for (const stateEn of auditStates) {
      const expectedDistricts = OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn];
      const rep = getRepresentativeLocationForState(stateEn);
      saveUserLocation(rep);
      globalThis.localStorage.setItem('divyajyoti_lang', 'en');

      const calHtml = renderToStaticMarkup(
        <I18nProvider>
          <OdiaCalendarView />
        </I18nProvider>
      );
      const calSelect = extractDistrictSelectInner(calHtml, 'calendar-district-select');
      expect(calSelect).not.toContain('All-India Major Cities');
      expect(calSelect).not.toContain('Major Indian Metros');
      const calOptions = countEnabledOptions(calSelect);
      expect(calOptions).toHaveLength(expectedDistricts.length);
      expect(calOptions).toEqual(expectedDistricts.map((d) => d.en));

      if (stateEn === 'Odisha') {
        expect(calOptions).toHaveLength(30);
        for (const nonDist of ['Bhubaneswar', 'Konark', 'Rourkela', 'Jeypore', 'New Delhi', 'Mumbai', 'Jaipur', 'Patna']) {
          expect(calSelect).not.toContain(nonDist);
        }
      } else {
        for (const otherHub of ['Puri', 'Cuttack', 'Khordha', 'Kalahandi']) {
          expect(calSelect).not.toContain(otherHub);
        }
      }

      const locPlace = {
        ...ODISHA_COMPREHENSIVE_LOCATIONS[0],
        id: rep.id,
        name: { en: rep.nameEn, hi: rep.nameHi, or: rep.nameOr },
        district: { en: rep.nameEn, hi: rep.nameHi, or: rep.districtOr || rep.nameOr },
        state: { en: stateEn, hi: stateEn, or: stateEn },
        latitude: rep.lat,
        longitude: rep.lon,
        timezone: 5.5,
      };
      const locHtml = renderToStaticMarkup(
        <I18nProvider>
          <LocationSearchBox selectedLocation={locPlace} onSelectLocation={() => {}} />
        </I18nProvider>
      );
      const locSelect = extractDistrictSelectInner(locHtml, 'locbox-district-select');
      const locOptions = countEnabledOptions(locSelect);
      expect(locOptions).toHaveLength(expectedDistricts.length);
      expect(locOptions).toEqual(expectedDistricts.map((d) => d.en));

      const todoHtml = renderToStaticMarkup(
        <I18nProvider>
          <SmartVedicTodo />
        </I18nProvider>
      );
      const todoSelect = extractDistrictSelectInner(todoHtml, 'todo-district-select');
      const todoOptions = countEnabledOptions(todoSelect);
      expect(todoOptions).toHaveLength(expectedDistricts.length);
      expect(todoOptions).toEqual(expectedDistricts.map((d) => d.en));
    }

    // Verify every single one of ALL 36 States/UTs maps its representative hub cleanly onto an official LGD district inside that same state
    for (const st of getAllIndiaStatesSync()) {
      const rep = getRepresentativeLocationForState(st.en);
      const matched = findMatchingOfficialDistrictForLocation(st.en, rep);
      expect(matched, `Failed resolving district for ${st.en}`).toBeDefined();
      expect(OFFICIAL_INDIA_DISTRICTS_BY_STATE[st.en].some((d) => d.en === matched!.en)).toBe(true);
    }
  });
});
