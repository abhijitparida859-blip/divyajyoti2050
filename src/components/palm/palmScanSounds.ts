// ============================================================================
//  PALM SCAN SOUNDS — made on the phone with WebAudio, no recording, nothing
//  to license (owner, 18 Dec 2026: "scan karega tab wo sound hoga aur jab photo
//  uthega uska ek sound hoga"). A soft rising hum while the scan line moves and
//  a short shutter click when the photo is taken. The speaker button on the
//  scan screen turns both off; the choice is remembered.
// ============================================================================

const PREF_KEY = 'divyajyoti_palm_sound_v1';

let ctx: AudioContext | null = null;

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

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Call inside a tap so the WebView lets later sounds play. */
export function unlockPalmSound(): void {
  const ac = audio();
  if (!ac) return;
  try {
    const g = ac.createGain();
    g.gain.value = 0;
    const o = ac.createOscillator();
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + 0.02);
  } catch {
    /* ignore */
  }
}

export interface ScanHum {
  stop: () => void;
}

/** A soft hum that rises while the scan line sweeps; `stop()` fades it out. */
export function startScanHum(seconds = 1.6): ScanHum {
  const none = { stop: () => {} };
  if (!isPalmSoundOn()) return none;
  const ac = audio();
  if (!ac) return none;
  try {
    const now = ac.currentTime;
    const out = ac.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.exponentialRampToValueAtTime(0.07, now + 0.12);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.linearRampToValueAtTime(2400, now + seconds);
    const a = ac.createOscillator();
    a.type = 'triangle';
    a.frequency.setValueAtTime(220, now);
    a.frequency.linearRampToValueAtTime(440, now + seconds);
    const b = ac.createOscillator();
    b.type = 'sine';
    b.frequency.setValueAtTime(331, now);
    b.frequency.linearRampToValueAtTime(662, now + seconds);
    const bg = ac.createGain();
    bg.gain.value = 0.5;
    // A slow wobble so it sounds like a scanner, not a beep.
    const lfo = ac.createOscillator();
    lfo.frequency.value = 7;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(out.gain);
    a.connect(lp);
    b.connect(bg).connect(lp);
    lp.connect(out).connect(ac.destination);
    a.start(now);
    b.start(now);
    lfo.start(now);
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      const t = ac.currentTime;
      try {
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
        out.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        a.stop(t + 0.2);
        b.stop(t + 0.2);
        lfo.stop(t + 0.2);
      } catch {
        /* already stopped */
      }
    };
    // Never hums on by itself for long.
    setTimeout(stop, (seconds + 0.6) * 1000);
    return { stop };
  } catch {
    return none;
  }
}

/** A camera shutter: two quick noise clicks with a little low thump. */
export function playShutter(): void {
  if (!isPalmSoundOn()) return;
  const ac = audio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const click = (at: number, level: number) => {
      const len = Math.floor(ac.sampleRate * 0.045);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3200;
      bp.Q.value = 0.8;
      const g = ac.createGain();
      g.gain.value = level;
      src.connect(bp).connect(g).connect(ac.destination);
      src.start(at);
    };
    click(now, 0.5);
    click(now + 0.075, 0.35);
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, now);
    o.frequency.exponentialRampToValueAtTime(60, now + 0.08);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.18, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    o.connect(og).connect(ac.destination);
    o.start(now);
    o.stop(now + 0.12);
  } catch {
    /* ignore */
  }
}

/** A soft two-note chime when the reading is ready. */
export function playReadyChime(): void {
  if (!isPalmSoundOn()) return;
  const ac = audio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    [660, 990].forEach((f, i) => {
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ac.createGain();
      const t = now + i * 0.12;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
  } catch {
    /* ignore */
  }
}
