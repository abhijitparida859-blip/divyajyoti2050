// The Sankalpa is one Sanskrit sentence in three scripts, with the signs of the Sun and the Moon of that day.
import { describe, expect, it } from 'vitest';
import { calculateOdiaCalendarDay, generateVedicSankalpa, getRecommendedPanjikaForState, inferStateFromLocation } from '../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';
import { FESTIVAL_PUJA_SAMAGRI_KITS } from '../core/panjika/tithiAnniversaryEngine';
import { joinWords, sanskritToLatin, sanskritToOdia } from '../core/panjika/sankalpaText';

void calculateOdiaCalendarDay;
void inferStateFromLocation;

const sankalpa = (state: string, month: number, date: number, purpose = 'daily_puja') => {
  const c = getRepresentativeLocationForState(state);
  const m = buildMonth({ lat: c.lat, lon: c.lon, editionId: getRecommendedPanjikaForState(state), stateEn: state } as never, monthIndex(2026, month - 1));
  return generateVedicSankalpa(m.days[date - 1] as never, c, 'ଭକ୍ତ', 'କାଶ୍ୟପ', purpose, true);
};

describe('Sankalpa sentence', () => {
  it('names the Sun sign, not the month, and puts every part in its case', () => {
    const s = sankalpa('Odisha', 12, 22);
    // 22 December 2026: Sun in Dhanu, Moon in Vrishabha, Shukla Trayodashi, Tuesday
    expect(s.sanskritMantraHi).toContain('धनूराशिस्थिते सूर्ये');
    expect(s.sanskritMantraHi).toContain('वृषभराशिस्थिते चन्द्रे');
    expect(s.sanskritMantraHi).toContain('त्रयोदश्यां तिथौ, मङ्गलवासरे');
    expect(s.sanskritMantraHi).toContain('सौर-पौषमासस्य ७ दिवसे, मार्गशीर्षमासे');
    expect(s.sanskritMantra).toContain('ଧନୂରାଶିସ୍ଥିତେ ସୂର୍ଯ୍ୟେ');
    expect(s.sanskritMantraEn).toContain('Dhanu-Rashi-Sthite Surye');
  });

  it('keeps each script clean and leaves no token or joint mark behind', () => {
    for (const state of ['Odisha', 'Tamil Nadu', 'Punjab', 'West Bengal', 'Kerala', 'Gujarat']) {
      for (const p of ['daily_puja', 'vrata', 'gruha_shanti', 'dana_dharma', 'karya_siddhi', ...FESTIVAL_PUJA_SAMAGRI_KITS.map((k) => k.id)]) {
        const s = sankalpa(state, 6, 20, p);
        for (const t of [s.sanskritMantra, s.sanskritMantraHi!, s.sanskritMantraEn!]) expect(t).not.toMatch(/[{}|]|undefined|NaN|\(/);
        expect(s.sanskritMantra).not.toMatch(/[\u0900-\u0963A-Za-z]/);
        expect(s.sanskritMantraHi!).not.toMatch(/[\u0B00-\u0B7FA-Za-z]/);
        expect(s.sanskritMantraEn!).not.toMatch(/[\u0900-\u0B7F]/);
      }
    }
  });

  it('says Aryavarta only between the Himalaya and the Vindhya', () => {
    expect(sankalpa('Uttar Pradesh', 6, 20).sanskritMantraHi).toContain('आर्यावर्तान्तर्गते');
    expect(sankalpa('Tamil Nadu', 6, 20).sanskritMantraHi).not.toContain('आर्यावर्त');
  });

  it('writes Sanskrit the way Odia readers spell it', () => {
    expect(sanskritToOdia('ॐ विष्णुर्|विष्णुः सूर्ये साध्य-योगे कलियुगे कार्तिक परार्धे')).toBe('ଓଁ ବିଷ୍ଣୁର୍ବିଷ୍ଣୁଃ ସୂର୍ଯ୍ୟେ ସାଧ୍ୟ-ଯୋଗେ କଳିଯୁଗେ କାର୍ତ୍ତିକ ପରାର୍ଦ୍ଧେ');
    expect(sanskritToLatin('शुक्ल|पक्षे')).toBe('Shukla-Pakshe');
    expect(joinWords('शुक्ल|पक्षे')).toBe('शुक्लपक्षे');
  });
});
