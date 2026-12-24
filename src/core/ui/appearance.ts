// ============================================================================
//  APPEARANCE — user-chosen colour theme, text size and 3D quality
//  • 6 themes (3 dark, 3 light) exposed as CSS variables (see index.css)
//  • 4 text sizes that scale every rem-based size on screen (print unaffected)
//  • 3D quality (auto / full / lite) that caps WebGL pixel ratio on weak phones
//  Everything is stored on-device in localStorage — zero network calls.
// ============================================================================
import { useEffect, useState } from 'react';
import { isMeasuredSlow } from '../perf/phonePace';

export type ThemeId = 'divya-raat' | 'mandir-laal' | 'tulsi-van' | 'neelkanth' | 'bhagwa-prabhat' | 'gangajal' | 'chandan-kesar' | 'kamal' | 'basanti';
export type TextSizeId = 'sm' | 'md' | 'lg' | 'xl';
export type ThreeDQuality = 'auto' | 'full' | 'lite';

export interface ThemeMeta {
  id: ThemeId;
  mode: 'dark' | 'light';
  label: { or: string; hi: string; en: string };
  /** Swatch colours for the picker (background, accent). */
  swatch: { bg: string; accent: string };
  /** Browser / Android status-bar colour. */
  statusBar: string;
}

export const THEMES: readonly ThemeMeta[] = [
  {
    id: 'divya-raat',
    mode: 'dark',
    label: { or: 'ଦିବ୍ୟ ରାତି', hi: 'दिव्य रात', en: 'Divine Night' },
    swatch: { bg: '#0B1026', accent: '#F5B942' },
    statusBar: '#0B1026',
  },
  {
    id: 'mandir-laal',
    mode: 'dark',
    label: { or: 'ମନ୍ଦିର ଲାଲ', hi: 'मंदिर लाल', en: 'Temple Red' },
    swatch: { bg: '#2A0A10', accent: '#F2C14E' },
    statusBar: '#2A0A10',
  },
  {
    id: 'tulsi-van',
    mode: 'dark',
    label: { or: 'ତୁଳସୀ ବନ', hi: 'तुलसी वन', en: 'Tulsi Green' },
    swatch: { bg: '#0A1F17', accent: '#E9C46A' },
    statusBar: '#0A1F17',
  },
  {
    id: 'neelkanth',
    mode: 'dark',
    label: { or: 'ନୀଳକଣ୍ଠ', hi: 'नीलकंठ', en: 'Neelkanth Blue' },
    swatch: { bg: '#071B33', accent: '#5EC8E8' },
    statusBar: '#071B33',
  },
  {
    id: 'bhagwa-prabhat',
    mode: 'light',
    label: { or: 'ଗେରୁଆ ପ୍ରଭାତ', hi: 'भगवा प्रभात', en: 'Saffron Morning' },
    swatch: { bg: '#FFF6EA', accent: '#C7540A' },
    statusBar: '#FFF6EA',
  },
  {
    id: 'gangajal',
    mode: 'light',
    label: { or: 'ଗଙ୍ଗାଜଳ', hi: 'गंगाजल', en: 'Ganga Water' },
    swatch: { bg: '#F2F7FC', accent: '#1862A8' },
    statusBar: '#F2F7FC',
  },
  {
    id: 'chandan-kesar',
    mode: 'light',
    label: { or: 'ଚନ୍ଦନ କେଶର', hi: 'चंदन केसर', en: 'Sandal Gold' },
    swatch: { bg: '#F7E0B8', accent: '#9A4208' },
    statusBar: '#FFF3E3',
  },
  {
    id: 'kamal',
    mode: 'light',
    label: { or: 'କମଳ', hi: 'कमल', en: 'Lotus Pink' },
    swatch: { bg: '#FFE4ED', accent: '#B81858' },
    statusBar: '#FFF1F5',
  },
  {
    id: 'basanti',
    mode: 'light',
    label: { or: 'ବସନ୍ତୀ', hi: 'बसंती', en: 'Basanti Yellow' },
    swatch: { bg: '#FFF0B4', accent: '#8A5C00' },
    statusBar: '#FFF9DE',
  },
];

export const TEXT_SIZES: readonly { id: TextSizeId; scale: number; label: { or: string; hi: string; en: string } }[] = [
  { id: 'sm', scale: 0.92, label: { or: 'ଛୋଟ', hi: 'छोटा', en: 'Small' } },
  { id: 'md', scale: 1, label: { or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'Normal' } },
  { id: 'lg', scale: 1.12, label: { or: 'ବଡ଼', hi: 'बड़ा', en: 'Large' } },
  { id: 'xl', scale: 1.25, label: { or: 'ବହୁତ ବଡ଼', hi: 'बहुत बड़ा', en: 'Extra large' } },
];

export const THREE_D_QUALITIES: readonly { id: ThreeDQuality; label: { or: string; hi: string; en: string }; hint: { or: string; hi: string; en: string } }[] = [
  {
    id: 'auto',
    label: { or: 'ସ୍ୱତଃ', hi: 'ऑटो', en: 'Auto' },
    hint: { or: 'ଫୋନ୍ ଅନୁସାରେ', hi: 'फ़ोन के हिसाब से', en: 'Matches your phone' },
  },
  {
    id: 'full',
    label: { or: 'ପୂର୍ଣ୍ଣ', hi: 'फुल', en: 'Full' },
    hint: { or: 'ସବୁଠୁ ସୁନ୍ଦର', hi: 'सबसे सुंदर', en: 'Sharpest' },
  },
  {
    id: 'lite',
    label: { or: 'ହାଲୁକା', hi: 'लाइट', en: 'Lite' },
    hint: { or: 'ବ୍ୟାଟେରୀ ବଞ୍ଚାଏ', hi: 'बैटरी बचाए', en: 'Saves battery' },
  },
];

export const DEFAULT_THEME: ThemeId = 'divya-raat';
export const DEFAULT_TEXT_SIZE: TextSizeId = 'md';
export const DEFAULT_THREE_D_QUALITY: ThreeDQuality = 'auto';

export const APPEARANCE_STORAGE_KEY = 'divyajyoti_appearance_v1';
export const APPEARANCE_CHANGED_EVENT = 'divyajyoti:appearance-changed';

export interface AppearanceState {
  theme: ThemeId;
  textSize: TextSizeId;
  threeD: ThreeDQuality;
}

const DEFAULT_STATE: AppearanceState = {
  theme: DEFAULT_THEME,
  textSize: DEFAULT_TEXT_SIZE,
  threeD: DEFAULT_THREE_D_QUALITY,
};

function getStore(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* storage blocked */
  }
  return null;
}

function isThemeId(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v);
}
function isTextSizeId(v: unknown): v is TextSizeId {
  return TEXT_SIZES.some((t) => t.id === v);
}
function isThreeD(v: unknown): v is ThreeDQuality {
  return THREE_D_QUALITIES.some((q) => q.id === v);
}

export function loadAppearance(): AppearanceState {
  const store = getStore();
  if (!store) return { ...DEFAULT_STATE };
  try {
    const raw = store.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<AppearanceState>;
    return {
      theme: isThemeId(parsed.theme) ? parsed.theme : DEFAULT_THEME,
      textSize: isTextSizeId(parsed.textSize) ? parsed.textSize : DEFAULT_TEXT_SIZE,
      threeD: isThreeD(parsed.threeD) ? parsed.threeD : DEFAULT_THREE_D_QUALITY,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function getTextScale(id: TextSizeId): number {
  return (TEXT_SIZES.find((t) => t.id === id) || TEXT_SIZES[1]).scale;
}

/** Writes the appearance onto <html> so CSS variables switch instantly. */
export function applyAppearanceToDocument(state: AppearanceState): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  const meta = getThemeMeta(state.theme);
  root.setAttribute('data-dj-theme', meta.id);
  root.setAttribute('data-dj-mode', meta.mode);
  // Decorative motion (twinkling stars, the light over the cards): calm on "Lite" and on weak phones.
  root.setAttribute('data-dj-motion', isDecorMotionCalm(state.threeD) ? 'calm' : 'full');
  root.setAttribute('data-dj-3d', state.threeD);
  root.style.setProperty('--dj-text-scale', String(getTextScale(state.textSize)));
  root.style.colorScheme = meta.mode;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', meta.statusBar);
}

export function saveAppearance(patch: Partial<AppearanceState>): AppearanceState {
  const next: AppearanceState = { ...loadAppearance(), ...patch };
  const store = getStore();
  try {
    store?.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota errors */
  }
  applyAppearanceToDocument(next);
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent<AppearanceState>(APPEARANCE_CHANGED_EVENT, { detail: next }));
    }
  } catch {
    /* ignore dispatch errors in test shims */
  }
  return next;
}

/** True on phones with little RAM, few CPU cores, or found slow when measured (used by 3D "auto"). */
export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
  return mem <= 3 || cores <= 4 || isMeasuredSlow();
}

/** True when small decorative animations should hold still (3D "Lite", or "Auto" on a low-end phone). */
export function isDecorMotionCalm(threeD: ThreeDQuality): boolean {
  return threeD === 'lite' || (threeD === 'auto' && isLowEndDevice());
}

/**
 * Pixel ratio for WebGL renderers. Respects the user's 3D quality setting:
 * full → up to `maxRatio`, lite → 1, auto → `lowEndCap` (1.25) on low-end phones, else `maxRatio`.
 * A small canvas that carries text (the Kundali 3D labels) may pass a higher `lowEndCap`,
 * because at 1.25 its letters are blurred on a 3x phone screen.
 */
export function getSafePixelRatio(maxRatio = 2, lowEndCap = 1.25): number {
  const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  const { threeD } = loadAppearance();
  let cap = maxRatio;
  if (threeD === 'lite') cap = 1;
  else if (threeD === 'auto' && isLowEndDevice()) cap = Math.min(maxRatio, lowEndCap);
  return Math.max(1, Math.min(dpr, cap));
}

/** React hook: current appearance + live updates from the Settings screen. */
export function useAppearance(): [AppearanceState, (patch: Partial<AppearanceState>) => void] {
  const [state, setState] = useState<AppearanceState>(() => loadAppearance());
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const onChange = (ev: Event) => {
      const detail = (ev as CustomEvent<AppearanceState>).detail;
      setState(detail || loadAppearance());
    };
    window.addEventListener(APPEARANCE_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(APPEARANCE_CHANGED_EVENT, onChange);
  }, []);
  return [state, (patch) => setState(saveAppearance(patch))];
}
