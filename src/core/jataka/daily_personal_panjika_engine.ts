import { ZodiacSign, DailyPersonalGuideData } from '../../types/jataka';
import { getCivilDatePartsIn, getCivilWeekday } from '../astronomy/istTime';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { NAKSHATRA_NAMES_TRILINGUAL } from './jataka_localization';
import { ZODIAC_SIGNS } from './kundali_engine';
import { TARA_WORDS, WEEKDAY_LORD_SIGNS, moonHouseWords } from './traditionWords';

export function calculateDailyPersonalGuide(
  natalMoonDegree: number,
  natalMoonSign: ZodiacSign,
  transitMoonDegree: number,
  transitMoonSign: ZodiacSign,
  tzOrDate: number | Date = 5.5,
  dateOverride?: Date,
  latitude: number = 20.2961,
  longitude: number = 85.8245
): DailyPersonalGuideData & { transitMoonNakshatraLocalized?: { en: string; hi: string; or: string } } {
  const tzOffsetHours = typeof tzOrDate === 'number' ? tzOrDate : 5.5;
  const currentDate = dateOverride ?? (tzOrDate instanceof Date ? tzOrDate : new Date());
  const civilParts = getCivilDatePartsIn(currentDate, tzOffsetHours * 60);
  const dateStr = `${civilParts.year}-${String(civilParts.month + 1).padStart(2, '0')}-${String(civilParts.day).padStart(2, '0')}`;

  const normNatal = ((natalMoonDegree % 360) + 360) % 360;
  const normTransit = ((transitMoonDegree % 360) + 360) % 360;
  const nakSpan = 360 / 27;
  const natalNakIdx = Math.min(26, Math.floor(normNatal / nakSpan));
  const transitNakIdx = Math.min(26, Math.floor(normTransit / nakSpan));
  const transitNakEntry = NAKSHATRA_NAMES_TRILINGUAL[transitNakIdx] || NAKSHATRA_NAMES_TRILINGUAL[0];
  const transitMoonNakshatra = transitNakEntry.or;

  // 1. Tarabala Calculation (1 to 9)
  const offset = (transitNakIdx - natalNakIdx + 27) % 27;
  const taraIdx = offset % 9; // 0 to 8
  const tarabala = TARA_WORDS[taraIdx];

  // 2. Chandrabala Calculation (House from Natal Moon, 1 to 12)
  const natalSignIdx = ZODIAC_SIGNS.indexOf(natalMoonSign);
  const transitSignIdx = ZODIAC_SIGNS.indexOf(transitMoonSign);
  const houseFromNatalMoon = ((transitSignIdx - natalSignIdx + 12) % 12) + 1;

  // Auspicious Chandra houses: 1, 3, 6, 7, 10, 11
  const isAuspiciousChandra = [1, 3, 6, 7, 10, 11].includes(houseFromNatalMoon);

  const chandraGuidance = moonHouseWords(houseFromNatalMoon);

  // 3. Colour, number and direction of the weekday lord, anchored to true sunrise Vedic Vara (falls back to civil weekday safely)
  let dayOfWeek = getCivilWeekday(civilParts);
  try {
    const solar = getLocalSolarDayInfo(currentDate, latitude, longitude, tzOffsetHours);
    dayOfWeek = solar.vedicWeekday;
  } catch {
    // keep civil weekday fallback
  }
  const lordSigns = WEEKDAY_LORD_SIGNS[dayOfWeek];

  const mantrasLocalized: { en: string; hi: string; or: string }[] = [
    { en: 'Om Suryaya Namah', hi: 'ॐ सूर्याय नमः', or: 'ଓଁ ସୂର୍ଯ୍ୟାୟ ନମଃ' },
    { en: 'Om Somaya Namah', hi: 'ॐ सोमाय नमः', or: 'ଓଁ ସୋମାୟ ନମଃ' },
    { en: 'Om Bhaumaya Namah', hi: 'ॐ भौमाय नमः', or: 'ଓଁ ଭୌମାୟ ନମଃ' },
    { en: 'Om Budhaya Namah', hi: 'ॐ बुधाय नमः', or: 'ଓଁ ବୁଧାୟ ନମଃ' },
    { en: 'Om Brihaspataye Namah', hi: 'ॐ बृहस्पतये नमः', or: 'ଓଁ ବୃହସ୍ପତୟେ ନମଃ' },
    { en: 'Om Shukraya Namah', hi: 'ॐ शुक्राय नमः', or: 'ଓଁ ଶୁକ୍ରାୟ ନମଃ' },
    { en: 'Om Shanicharaya Namah', hi: 'ॐ शनैश्चराय नमः', or: 'ଓଁ ଶନୈଶ୍ଚରାୟ ନମଃ' }
  ];

  return {
    dateStr,
    transitMoonSign,
    transitMoonNakshatra,
    transitMoonNakshatraLocalized: transitNakEntry,
    tarabala: {
      taraType: tarabala.type,
      taraName: tarabala.name,
      isAuspicious: tarabala.good,
      guidance: tarabala.use
    },
    chandrabala: {
      houseFromNatalMoon,
      isAuspicious: isAuspiciousChandra,
      guidance: chandraGuidance
    },
    luckyGuidelines: {
      color: lordSigns.color,
      number: lordSigns.number,
      direction: lordSigns.direction,
      mantra: mantrasLocalized[dayOfWeek].en,
      mantraLocalized: mantrasLocalized[dayOfWeek]
    }
  };
}
