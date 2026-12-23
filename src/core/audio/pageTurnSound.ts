// ============================================================================
//  PAGE-TURN SOUND — a paper page made on the phone (soundKit.ts): the edge is
//  lifted, the sheet slides over, it lands. No recording is used.
//  The reader's speaker button turns it on/off; the choice is remembered.
// ============================================================================

import { PAGE_VARIANTS, renderPageTurn } from './soundKit';
import { playKit } from './soundPlayer';

const PREF_KEY = 'dj_book_page_sound_v1';
let turned = 0;

export function isPageTurnSoundOn(): boolean {
  try {
    return typeof localStorage === 'undefined' || localStorage.getItem(PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setPageTurnSoundOn(on: boolean): void {
  try {
    localStorage.setItem(PREF_KEY, on ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

/** Plays one page (~0.5 s), each a little different. Safe anywhere; does nothing without sound. */
export function playPageTurnSound(): void {
  if (!isPageTurnSoundOn()) return;
  const n = turned++ % PAGE_VARIANTS;
  playKit(`page${n}`, () => renderPageTurn(n));
}
