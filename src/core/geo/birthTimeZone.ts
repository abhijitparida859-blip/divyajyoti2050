/**
 * Birth time zone: turns a birth's local clock time into the right UTC offset.
 *
 * Why this exists:
 *  - India used War Time (IST + 1 h = UTC+6:30) from 1 Oct 1941 to 15 May 1942
 *    and from 1 Sep 1942 to 15 Oct 1945 (IANA tz database, Asia/Kolkata).
 *    A birth recorded on the clock in those years is one hour "ahead", so its
 *    Lagna would be about 15° wrong if read as plain IST.
 *  - A birth outside India needs that country's own zone, with its summer time
 *    (DST) on the birth date. A fixed `round(lon / 15)` guess is often an hour off.
 *
 * The offset is read from the device's own time-zone rules (Intl / ICU, which
 * carry the IANA tz database), so it needs no network and no paid API.
 * Births before 1906 elsewhere keep plain IST (+5:30): records of that time were
 * kept in local or railway time, and the app has always read them as IST.
 *  - Mumbai and Kolkata kept their own city clocks long after IST began in 1906:
 *    Bombay Time (UTC+4:51) "until 1955" and Calcutta Time (UTC+5:53:20) "until
 *    1948" (Wikipedia, "Time in India"; the IANA tz notes on Asia/Kolkata say the
 *    same city/railway split). Other sources give other years (Calcutta 1947,
 *    Bombay 1950), and a family may have written the railway / radio time, so the
 *    birth form asks which clock was used (`oldCityClockFor`, `birthClock`).
 *    In the 1941-45 War Time windows the app keeps War Time, as the tz data does.
 */
import type { PlaceLocation } from '../jataka/odisha_geography_db';

export const INDIA_TZ = 'Asia/Kolkata';

export interface BirthZone {
  id: string;
  en: string;
  hi: string;
  or: string;
  lat: number;
  lon: number;
}

/** Zones offered for a birth outside India (where most Indian families abroad live). */
export const BIRTH_ZONES: BirthZone[] = [
  { id: 'Asia/Kolkata', en: 'India', hi: 'भारत', or: 'ଭାରତ', lat: 22.5, lon: 79 },
  { id: 'Asia/Kathmandu', en: 'Nepal', hi: 'नेपाल', or: 'ନେପାଳ', lat: 27.7, lon: 85.3 },
  { id: 'Asia/Dhaka', en: 'Bangladesh', hi: 'बांग्लादेश', or: 'ବାଂଲାଦେଶ', lat: 23.8, lon: 90.4 },
  { id: 'Asia/Thimphu', en: 'Bhutan', hi: 'भूटान', or: 'ଭୁଟାନ', lat: 27.5, lon: 89.6 },
  { id: 'Asia/Colombo', en: 'Sri Lanka', hi: 'श्रीलंका', or: 'ଶ୍ରୀଲଙ୍କା', lat: 6.9, lon: 79.9 },
  { id: 'Asia/Karachi', en: 'Pakistan', hi: 'पाकिस्तान', or: 'ପାକିସ୍ତାନ', lat: 30.2, lon: 71.5 },
  { id: 'Asia/Yangon', en: 'Myanmar', hi: 'म्यांमार', or: 'ମିଆଁମାର', lat: 16.8, lon: 96.2 },
  { id: 'Indian/Maldives', en: 'Maldives', hi: 'मालदीव', or: 'ମାଳଦ୍ୱୀପ', lat: 4.2, lon: 73.5 },
  { id: 'Asia/Dubai', en: 'UAE / Oman', hi: 'यूएई / ओमान', or: 'UAE / ଓମାନ', lat: 25.2, lon: 55.3 },
  { id: 'Asia/Riyadh', en: 'Saudi Arabia / Kuwait / Qatar / Bahrain', hi: 'सऊदी अरब / कुवैत / क़तर / बहरीन', or: 'ସାଉଦି ଆରବ / କୁଏତ / କତାର / ବାହାରିନ', lat: 25.5, lon: 47.5 },
  { id: 'Asia/Singapore', en: 'Singapore / Malaysia', hi: 'सिंगापुर / मलेशिया', or: 'ସିଙ୍ଗାପୁର / ମାଲେସିଆ', lat: 2.5, lon: 103.5 },
  { id: 'Asia/Bangkok', en: 'Thailand / Vietnam', hi: 'थाईलैंड / वियतनाम', or: 'ଥାଇଲାଣ୍ଡ / ଭିଏତନାମ', lat: 13.8, lon: 100.5 },
  { id: 'Asia/Jakarta', en: 'Indonesia (Jakarta)', hi: 'इंडोनेशिया (जकार्ता)', or: 'ଇଣ୍ଡୋନେସିଆ (ଜାକର୍ତ୍ତା)', lat: -6.2, lon: 106.8 },
  { id: 'Asia/Hong_Kong', en: 'Hong Kong', hi: 'हांगकांग', or: 'ହଂକଂ', lat: 22.3, lon: 114.2 },
  { id: 'Asia/Shanghai', en: 'China', hi: 'चीन', or: 'ଚୀନ', lat: 31.2, lon: 116 },
  { id: 'Asia/Tokyo', en: 'Japan', hi: 'जापान', or: 'ଜାପାନ', lat: 35.7, lon: 139.7 },
  { id: 'Asia/Seoul', en: 'South Korea', hi: 'दक्षिण कोरिया', or: 'ଦକ୍ଷିଣ କୋରିଆ', lat: 37.6, lon: 127 },
  { id: 'Australia/Perth', en: 'Australia (Perth)', hi: 'ऑस्ट्रेलिया (पर्थ)', or: 'ଅଷ୍ଟ୍ରେଲିଆ (ପର୍ଥ)', lat: -31.95, lon: 115.86 },
  { id: 'Australia/Adelaide', en: 'Australia (Adelaide)', hi: 'ऑस्ट्रेलिया (एडिलेड)', or: 'ଅଷ୍ଟ୍ରେଲିଆ (ଆଡିଲେଡ୍)', lat: -34.93, lon: 138.6 },
  { id: 'Australia/Brisbane', en: 'Australia (Brisbane)', hi: 'ऑस्ट्रेलिया (ब्रिस्बेन)', or: 'ଅଷ୍ଟ୍ରେଲିଆ (ବ୍ରିସବେନ୍)', lat: -27.47, lon: 153.03 },
  { id: 'Australia/Sydney', en: 'Australia (Sydney / Melbourne)', hi: 'ऑस्ट्रेलिया (सिडनी / मेलबर्न)', or: 'ଅଷ୍ଟ୍ରେଲିଆ (ସିଡନୀ / ମେଲବୋର୍ଣ୍ଣ)', lat: -35.5, lon: 147.5 },
  { id: 'Pacific/Auckland', en: 'New Zealand', hi: 'न्यूज़ीलैंड', or: 'ନ୍ୟୁଜିଲାଣ୍ଡ', lat: -38, lon: 175 },
  { id: 'Pacific/Fiji', en: 'Fiji', hi: 'फ़िजी', or: 'ଫିଜି', lat: -18.1, lon: 178.4 },
  { id: 'Indian/Mauritius', en: 'Mauritius', hi: 'मॉरीशस', or: 'ମରିସସ୍', lat: -20.2, lon: 57.5 },
  { id: 'Africa/Nairobi', en: 'Kenya / Tanzania / Uganda', hi: 'केन्या / तंज़ानिया / युगांडा', or: 'କେନିଆ / ତାଞ୍ଜାନିଆ / ଉଗାଣ୍ଡା', lat: -1.3, lon: 36.8 },
  { id: 'Africa/Johannesburg', en: 'South Africa', hi: 'दक्षिण अफ़्रीका', or: 'ଦକ୍ଷିଣ ଆଫ୍ରିକା', lat: -28, lon: 27 },
  { id: 'Africa/Lagos', en: 'Nigeria', hi: 'नाइजीरिया', or: 'ନାଇଜେରିଆ', lat: 6.5, lon: 3.4 },
  { id: 'Africa/Cairo', en: 'Egypt', hi: 'मिस्र', or: 'ମିଶର', lat: 30, lon: 31.2 },
  { id: 'Europe/Istanbul', en: 'Turkey', hi: 'तुर्की', or: 'ତୁର୍କୀ', lat: 41, lon: 29 },
  { id: 'Europe/Moscow', en: 'Russia (Moscow)', hi: 'रूस (मॉस्को)', or: 'ରୁଷ (ମସ୍କୋ)', lat: 55.75, lon: 37.6 },
  { id: 'Europe/London', en: 'United Kingdom', hi: 'ब्रिटेन', or: 'ବ୍ରିଟେନ', lat: 52.5, lon: -1.5 },
  { id: 'Europe/Dublin', en: 'Ireland', hi: 'आयरलैंड', or: 'ଆୟରଲାଣ୍ଡ', lat: 53.3, lon: -7.5 },
  { id: 'Europe/Lisbon', en: 'Portugal', hi: 'पुर्तगाल', or: 'ପର୍ତ୍ତୁଗାଲ', lat: 38.7, lon: -9.1 },
  { id: 'Europe/Paris', en: 'France / Belgium', hi: 'फ़्रांस / बेल्जियम', or: 'ଫ୍ରାନ୍ସ / ବେଲଜିୟମ', lat: 47, lon: 2.5 },
  { id: 'Europe/Berlin', en: 'Germany / Netherlands / Switzerland / Austria', hi: 'जर्मनी / नीदरलैंड / स्विट्ज़रलैंड / ऑस्ट्रिया', or: 'ଜର୍ମାନୀ / ନେଦରଲାଣ୍ଡ / ସ୍ୱିଜରଲାଣ୍ଡ / ଅଷ୍ଟ୍ରିଆ', lat: 50.5, lon: 9 },
  { id: 'Europe/Rome', en: 'Italy', hi: 'इटली', or: 'ଇଟାଲୀ', lat: 42, lon: 12.5 },
  { id: 'Europe/Madrid', en: 'Spain', hi: 'स्पेन', or: 'ସ୍ପେନ', lat: 40.4, lon: -3.7 },
  { id: 'Europe/Stockholm', en: 'Sweden / Norway / Denmark', hi: 'स्वीडन / नॉर्वे / डेनमार्क', or: 'ସ୍ୱିଡେନ / ନରୱେ / ଡେନମାର୍କ', lat: 59, lon: 13 },
  { id: 'Europe/Warsaw', en: 'Poland', hi: 'पोलैंड', or: 'ପୋଲାଣ୍ଡ', lat: 52, lon: 20 },
  { id: 'America/St_Johns', en: 'Canada (Newfoundland)', hi: 'कनाडा (न्यूफ़ाउंडलैंड)', or: 'କାନାଡା (ନ୍ୟୁଫାଉଣ୍ଡଲାଣ୍ଡ)', lat: 47.6, lon: -52.7 },
  { id: 'America/Halifax', en: 'Canada (Atlantic)', hi: 'कनाडा (अटलांटिक)', or: 'କାନାଡା (ଆଟଲାଣ୍ଟିକ୍)', lat: 44.6, lon: -63.6 },
  { id: 'America/Toronto', en: 'Canada (Toronto / Montreal)', hi: 'कनाडा (टोरंटो / मॉन्ट्रियल)', or: 'କାନାଡା (ଟରୋଣ୍ଟୋ / ମଣ୍ଟ୍ରିଅଲ୍)', lat: 44.5, lon: -77 },
  { id: 'America/Winnipeg', en: 'Canada (Winnipeg)', hi: 'कनाडा (विनिपेग)', or: 'କାନାଡା (ୱିନିପେଗ୍)', lat: 49.9, lon: -97.1 },
  { id: 'America/Edmonton', en: 'Canada (Calgary / Edmonton)', hi: 'कनाडा (कैलगरी / एडमॉन्टन)', or: 'କାନାଡା (କାଲଗେରୀ / ଏଡମଣ୍ଟନ୍)', lat: 52, lon: -113.8 },
  { id: 'America/Vancouver', en: 'Canada (Vancouver)', hi: 'कनाडा (वैंकूवर)', or: 'କାନାଡା (ଭାଙ୍କୁଭର)', lat: 49.3, lon: -123.1 },
  { id: 'America/New_York', en: 'USA (Eastern)', hi: 'अमेरिका (ईस्टर्न)', or: 'ଆମେରିକା (ଇଷ୍ଟର୍ନ)', lat: 39, lon: -77 },
  { id: 'America/Chicago', en: 'USA (Central)', hi: 'अमेरिका (सेंट्रल)', or: 'ଆମେରିକା (ସେଣ୍ଟ୍ରାଲ୍)', lat: 35, lon: -92 },
  { id: 'America/Denver', en: 'USA (Mountain)', hi: 'अमेरिका (माउंटेन)', or: 'ଆମେରିକା (ମାଉଣ୍ଟେନ୍)', lat: 40, lon: -105 },
  { id: 'America/Phoenix', en: 'USA (Arizona)', hi: 'अमेरिका (एरिज़ोना)', or: 'ଆମେରିକା (ଆରିଜୋନା)', lat: 33.45, lon: -112.07 },
  { id: 'America/Los_Angeles', en: 'USA (Pacific)', hi: 'अमेरिका (पैसिफ़िक)', or: 'ଆମେରିକା (ପାସିଫିକ୍)', lat: 38, lon: -121 },
  { id: 'America/Anchorage', en: 'USA (Alaska)', hi: 'अमेरिका (अलास्का)', or: 'ଆମେରିକା (ଆଲାସ୍କା)', lat: 61.2, lon: -149.9 },
  { id: 'Pacific/Honolulu', en: 'USA (Hawaii)', hi: 'अमेरिका (हवाई)', or: 'ଆମେରିକା (ହାୱାଇ)', lat: 21.3, lon: -157.9 },
  { id: 'America/Mexico_City', en: 'Mexico', hi: 'मेक्सिको', or: 'ମେକ୍ସିକୋ', lat: 19.4, lon: -99.1 },
  { id: 'America/Port_of_Spain', en: 'Trinidad & Tobago / Caribbean', hi: 'त्रिनिदाद व टोबैगो / कैरिबियन', or: 'ତ୍ରିନିଦାଦ ଓ ଟୋବାଗୋ / କାରିବିଆନ୍', lat: 10.65, lon: -61.5 },
  { id: 'America/Guyana', en: 'Guyana', hi: 'गयाना', or: 'ଗୁଏନା', lat: 6.8, lon: -58.2 },
  { id: 'America/Paramaribo', en: 'Suriname', hi: 'सूरीनाम', or: 'ସୁରିନାମ', lat: 5.85, lon: -55.2 },
  { id: 'America/Sao_Paulo', en: 'Brazil (Sao Paulo)', hi: 'ब्राज़ील (साओ पाउलो)', or: 'ବ୍ରାଜିଲ (ସାଓ ପାଉଲୋ)', lat: -23.5, lon: -46.6 },
  { id: 'America/Argentina/Buenos_Aires', en: 'Argentina', hi: 'अर्जेंटीना', or: 'ଆର୍ଜେଣ୍ଟିନା', lat: -34.6, lon: -58.4 },
];

/** True inside the box used across the app for "this point is in India". */
export function isInIndiaBounds(lat: number, lon: number): boolean {
  return lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 97.5;
}

function distKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * A first guess of the zone for a point: India inside the India box, otherwise the
 * listed zone whose centre is nearest. The user can always change it.
 */
export function guessBirthZone(lat: number, lon: number): string {
  if (isInIndiaBounds(lat, lon)) return INDIA_TZ;
  let best = BIRTH_ZONES[0];
  let bestD = Infinity;
  for (const z of BIRTH_ZONES) {
    const d = distKm(lat, lon, z.lat, z.lon);
    if (d < bestD) {
      bestD = d;
      best = z;
    }
  }
  return best.id;
}

export function birthZoneLabel(id: string | undefined, lang: 'or' | 'hi' | 'en'): string | null {
  if (!id) return null;
  const z = BIRTH_ZONES.find(x => x.id === id);
  return z ? z[lang] : id.split('/').pop()?.replace(/_/g, ' ') ?? id;
}

/** UTC offset (hours) of an IANA zone at a UTC instant, or null if the device cannot tell. */
export function zoneOffsetHoursAtUtc(zone: string, utcMs: number): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(new Date(utcMs));
    const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
    if (!Number.isFinite(asUtc)) return null;
    // Round to the minute: zones with seconds in their offset are long before 1900.
    return Math.round((asUtc - utcMs) / 60000) / 60;
  } catch {
    return null;
  }
}

/**
 * UTC offset (hours) in force in `zone` for the local clock time `dateStr` + `timeStr`
 * (YYYY-MM-DD, HH:MM[:SS]). Returns null when the inputs or the device cannot tell.
 */
export function zoneOffsetHoursForLocal(zone: string, dateStr: string, timeStr: string): number | null {
  const [y, mo, d] = (dateStr || '').split('-').map(Number);
  const [h = 0, mi = 0, s = 0] = (timeStr || '').split(':').map(Number);
  if (![y, mo, d, h, mi, s].every(Number.isFinite)) return null;
  const wallAsUtc = Date.UTC(y, mo - 1, d, h, mi, s);
  let off = zoneOffsetHoursAtUtc(zone, wallAsUtc);
  if (off === null) return null;
  // Two passes settle the offset next to a clock change.
  for (let i = 0; i < 2; i++) {
    const next = zoneOffsetHoursAtUtc(zone, wallAsUtc - off * 3600000);
    if (next === null || next === off) break;
    off = next;
  }
  return off;
}

/** Indian War Time window from the IANA tz database (local dates, inclusive start). */
function isIndianWarTime(dateStr: string, timeStr: string): boolean {
  const off = zoneOffsetHoursForLocal(INDIA_TZ, dateStr, timeStr);
  if (off !== null) return off === 6.5;
  // Device without time-zone data: same windows, written out.
  const key = `${dateStr}T${(timeStr || '00:00').slice(0, 5)}`;
  return (key >= '1941-10-01T00:00' && key < '1942-05-15T00:00') || (key >= '1942-09-01T00:00' && key < '1945-10-15T00:00');
}

/** Which clock a birth time was written in, for Mumbai / Kolkata births of the old city-clock years. */
export type BirthClock = 'local' | 'ist';

export interface OldCityClock {
  city: 'bombay' | 'calcutta';
  /** Offset of the city clock in hours (Bombay 4:51, Calcutta 5:53:20). */
  offsetHours: number;
  /** The clock the app reads the time in when the user has not picked one. */
  defaultClock: BirthClock;
}

/** Bombay Time: 4 h 51 min ahead of GMT. */
export const BOMBAY_TIME_HOURS = 4 + 51 / 60;
/** Calcutta Time: 5 h 53 min 20 s ahead of GMT. */
export const CALCUTTA_TIME_HOURS = 5 + 53 / 60 + 20 / 3600;

/**
 * City clock areas. Centres are the old observatories (Colaba, Bombay; Alipore, Calcutta);
 * the radius takes in the city and its near suburbs (Thane / Howrah), where the city's
 * clock was the one people lived by. Outside them the railway's IST applied.
 *  - `localUntil`: before this date the city clock is the first choice ("until 1955",
 *    "until 1948" in Wikipedia). `askUntil`: the question is still asked up to this
 *    date (sources differ by a year or more), with IST as the first choice.
 */
const OLD_CITY_CLOCKS = [
  { city: 'bombay' as const, lat: 18.92, lon: 72.83, radiusKm: 40, offsetHours: BOMBAY_TIME_HOURS, localUntil: '1955-01-01', askUntil: '1956-01-01' },
  { city: 'calcutta' as const, lat: 22.54, lon: 88.33, radiusKm: 25, offsetHours: CALCUTTA_TIME_HOURS, localUntil: '1948-01-01', askUntil: '1949-01-01' },
];

/**
 * The old city clock that may apply to a birth at this point and date, or null.
 * Null inside the 1941-45 War Time windows (War Time is kept) and abroad.
 */
export function oldCityClockFor(
  place: { latitude?: number; longitude?: number; timezone?: number; tzName?: string },
  dateStr: string,
  timeStr = '12:00'
): OldCityClock | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return null;
  if (place.tzName && place.tzName !== INDIA_TZ) return null;
  if (Number.isFinite(place.timezone) && place.timezone !== 5.5 && place.tzName !== INDIA_TZ) return null;
  const lat = Number(place.latitude);
  const lon = Number(place.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const c = OLD_CITY_CLOCKS.find(x => distKm(lat, lon, x.lat, x.lon) <= x.radiusKm);
  if (!c || dateStr >= c.askUntil) return null;
  if (isIndianWarTime(dateStr, timeStr)) return null;
  return { city: c.city, offsetHours: c.offsetHours, defaultClock: dateStr < c.localUntil ? 'local' : 'ist' };
}

/** The clock this birth's time is read in (the user's pick, else the first choice). */
export function effectiveBirthClock(clock: OldCityClock, picked?: BirthClock): BirthClock {
  return picked === 'local' || picked === 'ist' ? picked : clock.defaultClock;
}

/** Nearest listed zone within 1200 km whose standard offset is `offset`. */
function listedZoneNear(lat: number | undefined, lon: number | undefined, offset: number): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const near = BIRTH_ZONES.filter(z => z.id !== INDIA_TZ)
    .map(z => ({ z, km: distKm(lat as number, lon as number, z.lat, z.lon) }))
    .filter(x => x.km <= 1200)
    .sort((a, b) => a.km - b.km);
  return near.find(x => zoneStandardOffsetHours(x.z.id) === offset)?.z.id ?? null;
}

type TzPlace = Pick<PlaceLocation, 'timezone'> & {
  tzName?: string;
  latitude?: number;
  longitude?: number;
  birthClock?: BirthClock;
};

/**
 * The UTC offset to read this birth's clock time with.
 *  - A place with its own zone (`tzName`, births abroad): that zone's offset on the
 *    birth date, summer time included.
 *  - An Indian place (+5:30): +6:30 inside the 1941–45 War Time windows, else +5:30.
 *    Mumbai / Kolkata in the old city-clock years: the city clock (4:51 / 5:53:20)
 *    unless the user picked IST (`birthClock`).
 *  - Anything else: the listed zone near it with that offset, or the fixed offset.
 */
export function resolveBirthTzOffset(place: TzPlace, dateStr: string, timeStr: string): number {
  const fixed = Number.isFinite(place.timezone) ? place.timezone : 5.5;
  if (place.tzName && place.tzName !== INDIA_TZ) {
    return zoneOffsetHoursForLocal(place.tzName, dateStr, timeStr) ?? fixed;
  }
  if (fixed === 5.5 || place.tzName === INDIA_TZ) {
    const city = oldCityClockFor(place, dateStr, timeStr);
    if (city && effectiveBirthClock(city, place.birthClock) === 'local') return city.offsetHours;
    return isIndianWarTime(dateStr, timeStr) ? 6.5 : 5.5;
  }
  // A place abroad saved before the catalog knew its zone: the listed zone near it with the same
  // winter offset gives the summer time.
  const zone = listedZoneNear(place.latitude, place.longitude, fixed);
  return (zone ? zoneOffsetHoursForLocal(zone, dateStr, timeStr) : null) ?? fixed;
}

/** Standard (winter) offset of a zone, used as the place's plain `timezone` number. */
export function zoneStandardOffsetHours(zone: string): number {
  const year = new Date().getUTCFullYear();
  const jan = zoneOffsetHoursAtUtc(zone, Date.UTC(year, 0, 15));
  const jul = zoneOffsetHoursAtUtc(zone, Date.UTC(year, 6, 15));
  if (jan === null || jul === null) return 5.5;
  return Math.min(jan, jul);
}
