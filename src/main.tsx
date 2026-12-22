import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { installDesktopRowScrolling } from './core/ui/desktopScroll';
import { finishWelcomeSplash } from './core/ui/welcomeSplash';
import { installWelcomeMemory } from './components/onboarding/welcomeMemory';
import { installCrashReporting } from './core/crash/crashReports';
import { openBigStore } from './core/storage/bigStore';
import { watchLocalStorage } from './core/storage/storageProblem';
import { commerceMover } from './core/commerce/commerceParts';
import { reloadCommerceState } from './core/commerce/entitlementService';

// PC / mouse: the wheel and a mouse drag scroll the sideways chip rows (phones swipe them).
installDesktopRowScrolling();

// Android app: uncaught errors go to crash reports (cleaned; off until Firebase is set up or when the user says no).
installCrashReporting();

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
}

// Photos and saved Kundalis are read first (the welcome screen is up meanwhile), then the app is drawn.
openBigStore(undefined, [commerceMover])
  .then((ok) => ok && reloadCommerceState())
  .catch(() => undefined)
  .then(start);

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}