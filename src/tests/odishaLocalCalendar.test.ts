// Checked against a wall calendar printed in Odisha (December 2026) and the Odia wedding list of 2027.
// Test data only.
import { describe, expect, it } from 'vitest';
import { ceremonyWindow } from '../core/muhurta/muhurta_finder_engine';
import { getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';

const odisha = getRepresentativeLocationForState('Odisha');
const month = (y: number, m: number) => buildMonth({ lat: odisha.lat, lon: odisha.lon, editionId: getRecommendedPanjikaForState('Odisha'), stateEn: 'Odisha' }, monthIndex(y, m));
const vivaha = (y: number, m: number, day: number, at = odisha) => ceremonyWindow('vivaha', { year: y, month: m, day }, new Date(y, m, day).getDay(), at.lat, at.lon);

// Nakshatra at sunrise and Moon sign as printed, 1 to 31 December 2026
const PRINTED = 'Magha Simha|Purva Phalguni Simha|Uttara Phalguni Kanya|Hasta Kanya|Chitra Tula|Swati Tula|Vishakha Tula|Anuradha Vrischika|Jyeshtha Vrischika|Mula Dhanu|Purva Ashadha Dhanu|Uttara Ashadha Dhanu|Uttara Ashadha Makara|Shravana Makara|Dhanishta Kumbha|Shatabhisha Kumbha|Purva Bhadrapada Kumbha|Uttara Bhadrapada Meena|Revati Meena|Ashwini Mesha|Bharani Mesha|Krittika Vrishabha|Rohini Vrishabha|Ardra Mithuna|Punarvasu Mithuna|Pushya Karka|Ashlesha Karka|Magha Simha|Purva Phalguni Simha|Uttara Phalguni Kanya|Hasta Kanya'.split('|');

describe('Odisha against its own printed calendar', () => {
  it('has the same nakshatra and Moon sign on every day of December 2026', () => {
    const got = month(2026, 11).days.map((d) => `${d.panjika.nakshatra.nameKey} ${/\((\w+)\)/.exec(d.chandraRashiInfo.rashiEn)?.[1]}`);
    expect(got).toEqual(PRINTED);
  }, 60000);

  it('gives no wedding day while Guru is in Simha, and says nothing of it elsewhere', () => {
    expect(month(2026, 11).muhurtas.filter((m) => m.type === 'vivaha' || m.type === 'bratopanayana')).toEqual([]);
    for (let day = 1; day <= 24; day++) expect(vivaha(2027, 0, day), `Jan ${day}`).toBeNull();
    for (let day = 27; day <= 30; day++) expect(vivaha(2027, 5, day), `Jun ${day}`).toBeNull();
    for (let day = 1; day <= 15; day++) expect(vivaha(2027, 6, day), `Jul ${day}`).toBeNull();
    // Days of the Odia list of 2027 that stay
    for (const [m, days] of [[0, [31]], [1, [2, 3, 11, 15, 16, 22, 28]], [2, [1, 3, 4]], [3, [18, 21, 25, 27]], [4, [7, 8, 17, 21, 24, 25]], [5, [1, 5, 13, 16, 21]]] as [number, number[]][])
      for (const d of days) expect(vivaha(2027, m, d), `${m + 1}/${d}`).not.toBeNull();
    expect(vivaha(2026, 11, 3, getRepresentativeLocationForState('Delhi'))).not.toBeNull();
  }, 60000);
});
