// Welcome screen (index.html #dj-splash). The screen itself is plain HTML + CSS so it shows before the
// app's code loads. Once the app has drawn its first screen, this fills in today's weekday and the
// Tithi running now at the saved place (from the app's own Panchang engine) and lets the screen go:
// 3.5 s on the very first open, 1.5 s after that, at once after a tap. Nothing here is stored except
// the "seen" mark that index.html writes.
import { calculatePanjika } from '../panjika/panjika_engine';
import { TITHI_NAME_MAP, VAARA_MAP } from '../../localization/i18n';
import { getSavedUserLocation } from '../geo/mobileLocationService';

type Lang = 'or' | 'hi' | 'en';

interface SplashState {
  start: number;
  min: number;
  ready: boolean;
  skipped: boolean;
  gone: boolean;
  first: boolean;
}

declare global {
  interface Window {
    __djSplash?: SplashState;
    __djSplashCheck?: () => void;
  }
}

const PAKSHA: Record<'Shukla' | 'Krishna', Record<Lang, string>> = {
  Shukla: { or: 'ଶୁକ୍ଳ', hi: 'शुक्ल', en: 'Shukla' },
  Krishna: { or: 'କୃଷ୍ଣ', hi: 'कृष्ण', en: 'Krishna' },
};

const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const VAARA_KEYS = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara'];

/** Minutes of the day in a clock time of the engine ("06:18 AM"). */
export function clockMinutes(clock?: string): number | null {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(clock || '');
  if (!m) return null;
  return (parseInt(m[1], 10) % 12) * 60 + parseInt(m[2], 10) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
}

/** "Shukla Ashtami" / "शुक्ल अष्टमी"; Purnima and Amavasya need no paksha word in front of them. */
export function tithiName(lang: Lang, tithiKey: string): string {
  const [paksha, name] = tithiKey.split(' ');
  const p = PAKSHA[paksha as 'Shukla' | 'Krishna']?.[lang];
  const n = name ? TITHI_NAME_MAP[name]?.[lang] || name : '';
  if (!p || !n) return '';
  return name === 'Purnima' || name === 'Amavasya' ? n : `${p} ${n}`;
}

/** "Thursday · Shukla Ashtami" / "गुरुवार · शुक्ल अष्टमी" for a Tithi key like "Shukla Ashtami". */
export function splashDayLine(lang: Lang, vaaraKey: string, tithiKey: string): string {
  const idx = VAARA_KEYS.indexOf(vaaraKey);
  const day = lang === 'en' ? (idx >= 0 ? WEEKDAY_EN[idx] : vaaraKey) : VAARA_MAP[vaaraKey]?.[lang] || vaaraKey;
  const tithi = tithiName(lang, tithiKey);
  if (!tithi) return day;
  return `${day} · ${tithi}`;
}

function readLang(): Lang | null {
  try {
    const l = localStorage.getItem('divyajyoti_lang');
    return l === 'or' || l === 'hi' || l === 'en' ? l : null;
  } catch {
    return null;
  }
}

/** Call once the app has drawn: shows today's Tithi on a returning open and lets the screen go. */
export function finishWelcomeSplash(now: Date = new Date()): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const st = window.__djSplash;
  if (!st) return;
  const lang = readLang();
  const place = getSavedUserLocation();
  if (!st.first && lang && place) {
    try {
      const p = calculatePanjika(now, place.lat, place.lon);
      const line = splashDayLine(lang, p.vaara, p.tithi.nameKey);
      const el = document.getElementById('dj-splash-day');
      if (el && line) {
        el.textContent = line;
        el.style.opacity = '1';
      }
    } catch {
      /* the welcome screen still goes; the Tithi line is only a nicety */
    }
  }
  st.ready = true;
  window.__djSplashCheck?.();
}
