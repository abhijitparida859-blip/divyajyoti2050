import './core/perf/oldPhones';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './fonts.css';
import './index.css';
import { installDesktopRowScrolling } from './core/ui/desktopScroll';
import { finishWelcomeSplash } from './core/ui/welcomeSplash';
import { loadAppFonts } from './core/ui/appFonts';
import { installGlossSheen } from './core/ui/glossSheen';
import { loadAppearance } from './core/ui/appearance';
import { measurePace } from './core/perf/phonePace';
import { whenQuiet } from './core/perf/whenQuiet';
import { installNewVersionReload } from './core/perf/newVersion';
import { installWelcomeMemory } from './components/onboarding/welcomeMemory';
import { installCrashReporting } from './core/crash/crashReports';
import { openBigStore } from './core/storage/bigStore';
import { watchLocalStorage } from './core/storage/storageProblem';
import { commerceMover } from './core/commerce/commerceParts';
import { reloadCommerceState } from './core/commerce/entitlementService';

// PC / mouse: the wheel and a mouse drag scroll the sideways chip rows (phones swipe them).
installDesktopRowScrolling();

// The light over the cards: only on cards that are seen, and still on a weak phone.
installGlossSheen();

// Android app: uncaught errors go to crash reports (cleaned; off until Firebase is set up or when the user says no).
installCrashReporting();

// Website: a tool whose file went away with a new version opens after one reload.
installNewVersionReload();

// A write that does not fit is never passed over in silence.
try {
  watchLocalStorage(window.localStorage, Storage.prototype);
} catch {
  /* storage switched off in this browser */
}

function start() {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

  // The welcome screen (index.html) goes once the first screen has been drawn.
  requestAnimationFrame(() => requestAnimationFrame(() => finishWelcomeSplash()));
  // The shrine and the sky it shows next time are noted once the app stands still.
  installWelcomeMemory();
  // "Auto" learns in the first openings whether this phone keeps up.
  if (loadAppearance().threeD === 'auto') whenQuiet(measurePace, 7000);
}

let lang: string | null = null;
try {
  lang = window.localStorage.getItem('divyajyoti_lang');
} catch {
  /* storage switched off in this browser */
}

// Photos, saved Kundalis and the letters are read first (the welcome screen is up meanwhile), then the app is drawn.
Promise.all([
  openBigStore(undefined, [commerceMover])
    .then((ok) => ok && reloadCommerceState())
    .catch(() => undefined),
  loadAppFonts(lang),
])
  .catch(() => undefined)
  .then(start);

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}