// What the sky of the Settings pages needs: this minute, the saved place, its sunrise and sunset and
// the Tithi now, all from the app's own Panchang engine.
import { useEffect, useMemo, useState } from 'react';
import { getIstClockMinutes } from '../../core/astronomy/istTime';
import { getAllIndiaStatesSync } from '../../core/geo/indiaOfflineSearch';
import { LOCATION_CHANGED_EVENT, getSavedUserLocation, isSavedLocationGuess } from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, inferStateFromLocation, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { clockMinutes } from '../../core/ui/welcomeSplash';

type Tri = { or: string; hi: string; en: string };

/** The same words and hours as the welcome screen (index.html). */
export function greetingAt(minutes: number): Tri {
  const h = Math.floor(minutes / 60);
  if (h >= 4 && h < 12) return { or: 'ଶୁଭ ପ୍ରଭାତ', hi: 'शुभ प्रभात', en: 'Good morning' };
  if (h >= 17 && h < 21) return { or: 'ଶୁଭ ସନ୍ଧ୍ୟା', hi: 'शुभ संध्या', en: 'Good evening' };
  return { or: 'ନମସ୍କାର', hi: 'नमस्कार', en: 'Namaste' };
}

export interface SettingsSky {
  at: Date;
  /** Minutes of the day (IST). */
  now: number;
  rise: number;
  set: number;
  /** Clock times as the engine writes them ("06:18 AM"). */
  sunrise: string;
  sunset: string;
  tithiKey: string;
  tithiUntil: { endTime?: string; endTimeNextDay?: boolean; endAt?: number };
  /** The place the user picked; null while there is none (or only the stand-in of "Choose later"). */
  place: OdishaCityLocation | null;
  lat: number;
  lon: number;
  stateEn: string;
}

export const stateLabel = (stateEn: string): Tri => getAllIndiaStatesSync().find((s) => s.en === stateEn) ?? { or: '', hi: '', en: '' };

/** City and state in one line; a name that holds its state already ("Thiruvananthapuram (Kerala)") is not given it twice. */
export const placeLine = (city: string, state: string): string => (city && state && !city.includes(state) ? `${city}, ${state}` : city || state);

export function skyNowAt(at: Date): SettingsSky {
  const saved = getSavedUserLocation();
  const place = saved && !isSavedLocationGuess() ? saved : null;
  const base = saved || ODISHA_CITIES[0];
  const p = calculatePanjika(at, base.lat, base.lon);
  return {
    at,
    now: getIstClockMinutes(at),
    rise: clockMinutes(p.sunrise) ?? 360,
    set: clockMinutes(p.sunset) ?? 1080,
    sunrise: p.sunrise,
    sunset: p.sunset,
    tithiKey: p.tithi.nameKey,
    tithiUntil: p.tithi,
    place,
    lat: base.lat,
    lon: base.lon,
    stateEn: place ? inferStateFromLocation(place) : '',
  };
}

/** Kept in step with the clock (each minute) and with the saved place while the page is open. */
export function useSettingsSky(): SettingsSky {
  const [at, setAt] = useState(() => new Date());
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setAt(new Date()), 60_000);
    const moved = () => setTurn((n) => n + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, moved);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(LOCATION_CHANGED_EVENT, moved);
    };
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => skyNowAt(at), [at, turn]);
}
