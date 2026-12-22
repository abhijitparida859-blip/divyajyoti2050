// What the welcome screen (index.html #dj-splash) shows on every later open is noted here beforehand:
// the shrine of the user's own state and the minutes of sunrise and sunset at the saved place. The
// welcome screen only reads this note, so opening the app waits for nothing.
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { inferStateFromLocation } from '../../core/panjika/odia_calendar_engine';
import { getSavedUserLocation, isSavedLocationGuess, LOCATION_CHANGED_EVENT } from '../../core/geo/mobileLocationService';
import { clockMinutes } from '../../core/ui/welcomeSplash';
import { drawLandmark, LANDMARK_BASE } from '../home/sky/landmarks';
import { stateLook } from '../home/sky/stateLooks';

export const WELCOME_MEMORY_KEY = 'divyajyoti_welcome_v1';

export interface WelcomeMemory {
  /** State the shrine belongs to; '' while the user has not chosen a place. */
  state: string;
  /** File of the app, or the app's own drawing as a small picture; '' = the river with many temples. */
  shrine: string;
  /** Minutes of the day (IST). */
  rise: number;
  set: number;
}

function read(): WelcomeMemory | null {
  try {
    return JSON.parse(localStorage.getItem(WELCOME_MEMORY_KEY) || 'null') as WelcomeMemory | null;
  } catch {
    return null;
  }
}

/** The state's shrine as an address the welcome screen can show at once. */
function shrineAddress(stateEn: string): string {
  const { art } = stateLook(stateEn);
  if ('picture' in art) return art.picture;
  try {
    const h = 440;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(((LANDMARK_BASE[art.drawing] + 14) / 100) * h);
    canvas.height = h;
    const c = canvas.getContext('2d');
    if (!c) return '';
    drawLandmark(c, art.drawing, canvas.width / 2, h, h * 0.955);
    const url = canvas.toDataURL('image/webp', 0.82);
    return url.length < 160_000 ? url : '';
  } catch {
    return '';
  }
}

export function rememberWelcome(now: Date = new Date()): void {
  try {
    const place = getSavedUserLocation();
    if (!place) return;
    const p = calculatePanjika(now, place.lat, place.lon);
    const state = isSavedLocationGuess() ? '' : inferStateFromLocation(place);
    const was = read();
    const next: WelcomeMemory = {
      state,
      shrine: !state ? '' : was?.state === state && was.shrine ? was.shrine : shrineAddress(state),
      rise: clockMinutes(p.sunrise) ?? 360,
      set: clockMinutes(p.sunset) ?? 1080,
    };
    localStorage.setItem(WELCOME_MEMORY_KEY, JSON.stringify(next));
  } catch {
    /* only a nicety of the welcome screen */
  }
}

/** After the app stands still, and again whenever the place changes. */
export function installWelcomeMemory(): void {
  if (typeof window === 'undefined') return;
  const later = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => rememberWelcome(), { timeout: 8000 });
    else window.setTimeout(() => rememberWelcome(), 1500);
  };
  window.setTimeout(later, 6000);
  window.addEventListener(LOCATION_CHANGED_EVENT, () => window.setTimeout(later, 600));
}
