import React from 'react';
import { usePageUnseen } from '../../../core/ui/keepRunning';

/** The top bar is see-through while the page is at its top (index.css, as on the Panchang page). */
export function useSkyTopBar(): void {
  const unseen = usePageUnseen();
  React.useEffect(() => {
    if (unseen) return;
    const root = document.documentElement;
    const wide = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      if (wide.matches) root.removeAttribute('data-dj-sky');
      else {
        root.setAttribute('data-dj-sky', window.scrollY < 24 ? 'top' : 'under');
        // The sky starts behind the top bar, whose height follows the text size and the phone's notch.
        const bar = document.querySelector('[data-testid="app-sticky-header"]');
        const h = bar ? Math.ceil(bar.getBoundingClientRect().height) : 0;
        if (h > 0) root.style.setProperty('--dj-head-h', `${h}px`);
      }
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      root.removeAttribute('data-dj-sky');
      root.style.removeProperty('--dj-head-h');
    };
  }, [unseen]);
}
