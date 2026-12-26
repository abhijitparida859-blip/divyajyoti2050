// How the home screen widget looks and what it shows: the user's own choice (Settings → Colours and
// text → Home screen widget). Tithi, its end and Rahu Kaal always stay; the rest can be switched off.
import { loadAppearance } from '../ui/appearance';

export type WidgetColours = 'app' | 'phone';
export type WidgetExtra = 'fest' | 'nak' | 'sun';

export interface WidgetLook {
  /** `app` = the colours of the app's theme, `phone` = light or dark with the phone. */
  colours: WidgetColours;
  fest: boolean;
  nak: boolean;
  sun: boolean;
}

export const WIDGET_LOOK_KEY = 'divyajyoti_home_widget_v1';
export const WIDGET_LOOK_EVENT = 'divyajyoti:home-widget-look';
export const DEFAULT_WIDGET_LOOK: WidgetLook = { colours: 'app', fest: true, nak: true, sun: true };

export function loadWidgetLook(): WidgetLook {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(WIDGET_LOOK_KEY) : null;
    const v = (raw ? JSON.parse(raw) : {}) as Partial<WidgetLook>;
    return { colours: v.colours === 'phone' ? 'phone' : 'app', fest: v.fest !== false, nak: v.nak !== false, sun: v.sun !== false };
  } catch {
    return { ...DEFAULT_WIDGET_LOOK };
  }
}

export function saveWidgetLook(patch: Partial<WidgetLook>): WidgetLook {
  const next = { ...loadWidgetLook(), ...patch };
  try {
    localStorage.setItem(WIDGET_LOOK_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: the choice holds for this visit */
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event(WIDGET_LOOK_EVENT));
  return next;
}

/** The parts of the widget that take a colour, and the theme token each one follows. */
export const WIDGET_COLOUR_TOKENS = {
  bg: '--dj-surface',
  text: '--dj-text',
  muted: '--dj-muted',
  accent: '--dj-accent',
  warm: '--dj-accent-2',
  bad: '--dj-bad',
} as const;
export type WidgetColourSet = Record<keyof typeof WIDGET_COLOUR_TOKENS, string>;

/** "20 27 56" (a theme token) as "#141B38"; empty when it is no colour. */
export function tokenToHex(value: string): string {
  const p = value.trim().split(/[\s,]+/).slice(0, 3).map(Number);
  if (p.length < 3 || p.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return '';
  return `#${p.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** The colours of the theme now on the page. */
export function themeWidgetColours(read: (token: string) => string): WidgetColourSet | null {
  const out = {} as WidgetColourSet;
  for (const k of Object.keys(WIDGET_COLOUR_TOKENS) as (keyof WidgetColourSet)[]) {
    out[k] = tokenToHex(read(WIDGET_COLOUR_TOKENS[k]));
    if (!out[k]) return null;
  }
  return out;
}

/** What goes to the phone (AndroidWidgetBridge.setLook). Without `c` the widget follows the phone. */
export function widgetLookJson(look: WidgetLook = loadWidgetLook()): string {
  let c: WidgetColourSet | null = null;
  if (look.colours === 'app' && typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
    const css = getComputedStyle(document.documentElement);
    c = themeWidgetColours((t) => css.getPropertyValue(t));
  }
  return JSON.stringify({ ...(c ? { c } : {}), fest: look.fest, nak: look.nak, sun: look.sun, theme: loadAppearance().theme });
}

