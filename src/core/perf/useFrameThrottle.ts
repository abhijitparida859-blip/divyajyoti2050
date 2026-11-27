// ============================================================================
//  PERFORMANCE & VISIBILITY UTILITIES — Butter-Smooth High-Hz (60–365Hz) UX
//  • Pauses offscreen / background-tab WebGL rAF loops via IntersectionObserver
//  • Visibility-safe interval hook (zero wasted background React re-renders)
//  • Pure trilingual Gregorian date formatting (zero broken Intl or-IN fallback)
// ============================================================================
import { useEffect, useRef } from 'react';

/**
 * Observes whether a canvas mount element is both inside (or near) the viewport
 * AND the browser tab is currently visible. Calls `onChange(isActive)` immediately
 * and on every transition. Returns a cleanup function.
 */
export function observeCanvasVisibility(
  el: HTMLElement | null,
  onChange: (isActive: boolean) => void
): () => void {
  if (typeof window === 'undefined' || !el) {
    onChange(true);
    return () => {};
  }

  let inViewport = true;
  let tabVisible = typeof document === 'undefined' ? true : !document.hidden;
  let lastEmitted: boolean | null = null;

  const emit = () => {
    const next = inViewport && tabVisible;
    if (next !== lastEmitted) {
      lastEmitted = next;
      onChange(next);
    }
  };

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          inViewport = entries[0].isIntersecting;
          emit();
        }
      },
      { rootMargin: '140px 0px 140px 0px', threshold: 0.01 }
    );
    observer.observe(el);
  }

  const onVis = () => {
    tabVisible = !document.hidden;
    emit();
  };
  document.addEventListener('visibilitychange', onVis);

  emit();

  return () => {
    observer?.disconnect();
    document.removeEventListener('visibilitychange', onVis);
  };
}

/**
 * Runs a periodic callback only when the tab is visible (`!document.hidden`).
 * Automatically triggers an immediate sync when returning to the tab.
 */
export function useVisibilitySafeInterval(
  callback: () => void,
  intervalMs: number | null
): void {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (intervalMs == null || intervalMs <= 0 || typeof window === 'undefined') return;
    const id = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        cbRef.current();
      }
    }, intervalMs);

    const onVis = () => {
      if (!document.hidden) cbRef.current();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [intervalMs]);
}

export const SHORT_MONTHS_I18N: Record<'or' | 'hi' | 'en', readonly string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const FULL_MONTHS_I18N: Record<'or' | 'hi' | 'en', readonly string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

export const WEEKDAYS_FULL_I18N: Record<'or' | 'hi' | 'en', readonly string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export function formatShortDateI18n(
  date: Date,
  language: 'or' | 'hi' | 'en',
  formatNumber: (n: number | string) => string
): string {
  const d = formatNumber(date.getDate());
  const m = SHORT_MONTHS_I18N[language][date.getMonth()] || '';
  const y = formatNumber(date.getFullYear());
  return `${d} ${m} ${y}`;
}
