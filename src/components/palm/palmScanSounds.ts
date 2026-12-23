// ============================================================================
//  PALM SCAN SOUNDS — made on the phone (core/audio/soundKit.ts), no recording,
//  nothing to license (owner, 18 Dec 2026: "scan karega tab wo sound hoga aur jab
//  photo uthega uska ek sound hoga"). Small glass notes climb while the hand is
//  read, a shutter clicks when the photo is taken, three notes say it is ready. The speaker button on the
//  scan screen turns both off; the choice is remembered.
// ============================================================================

import { renderReady, renderScan, renderShutter } from '../../core/audio/soundKit';
import { playKit, soundContext } from '../../core/audio/soundPlayer';

const PREF_KEY = 'divyajyoti_palm_sound_v1';

export function isPalmSoundOn(): boolean {
  try {
    return typeof localStorage === 'undefined' || localStorage.getItem(PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setPalmSoundOn(on: boolean): void {
  try {
    localStorage.setItem(PREF_KEY, on ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

/** Call inside a tap so the WebView lets later sounds play. */
export function unlockPalmSound(): void {
  soundContext();
}

export interface ScanHum {
  stop: () => void;
}

/** The climbing notes while the hand is read; `stop()` fades them out. */
export function startScanHum(seconds = 1.6): ScanHum {
  const p = isPalmSoundOn() ? playKit(`scan-${seconds}`, () => renderScan(seconds)) : null;
  return { stop: () => p?.stop(0.25) };
}

export function playShutter(): void {
  if (isPalmSoundOn()) playKit('shutter', renderShutter);
}

/** The reading is ready. */
export function playReadyChime(): void {
  if (isPalmSoundOn()) playKit('ready', renderReady);
}
