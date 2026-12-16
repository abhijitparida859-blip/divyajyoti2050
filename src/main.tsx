import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { installDesktopRowScrolling } from './core/ui/desktopScroll';
import { finishWelcomeSplash } from './core/ui/welcomeSplash';

// PC / mouse: the wheel and a mouse drag scroll the sideways chip rows (phones swipe them).
installDesktopRowScrolling();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// The welcome screen (index.html) goes once the first screen has been drawn.
requestAnimationFrame(() => requestAnimationFrame(() => finishWelcomeSplash()));

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}