// ============================================================================
//  PAGE-TURN SOUND — a soft paper rustle made on the phone with WebAudio.
//  No recording is used (filtered noise only), so there is nothing to license.
//  The reader's speaker button turns it on/off; the choice is remembered.
// ============================================================================

const PREF_KEY = 'dj_book_page_sound_v1';

let ctx: AudioContext | null = null;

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

/** Plays one quiet paper rustle (~0.3 s). Safe to call anywhere; does nothing without WebAudio. */
export function playPageTurnSound(): void {
  if (typeof window === 'undefined' || !isPageTurnSoundOn()) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const ac = ctx;
    const now = ac.currentTime;
    const dur = 0.34;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // Swell then fade, with a grainy texture like paper fibres sliding.
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.12)), 1.5);
      const grain = Math.random() < 0.035 ? 2.2 : 1;
      d[i] = (Math.random() * 2 - 1) * env * grain * 0.6;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 700;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(4800, now + dur * 0.75);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.2, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  } catch {
    /* audio blocked or unavailable */
  }
}
