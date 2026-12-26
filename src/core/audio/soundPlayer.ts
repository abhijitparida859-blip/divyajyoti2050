// Plays the sounds of soundKit.ts and the app-made tunes through one AudioContext. A sound is made
// the first time it is needed and kept. Every start and every stop has a short fade, so nothing
// clicks; a loop is one buffer that repeats by itself, so it goes on even when timers are slowed.
import type { KitSound } from './soundKit';

let ctx: AudioContext | null = null;
let out: AudioNode | null = null;

/** The one AudioContext of the app's own sounds; null where there is none (tests, server). */
export function soundContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Several sounds together (tone + rain + bell) must never crack.
      const guard = ctx.createDynamicsCompressor();
      guard.threshold.value = -5;
      guard.knee.value = 4;
      guard.ratio.value = 12;
      guard.attack.value = 0.003;
      guard.release.value = 0.2;
      guard.connect(ctx.destination);
      out = guard;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

/** Where every sound of the app goes out (behind the limiter); null before the first sound. */
export const soundOutput = (): AudioNode | null => out;

const kept = new Map<string, AudioBuffer>();

/** The samples as the phone's audio wants them. */
export function toBuffer(ac: AudioContext, s: KitSound): AudioBuffer {
  const b = ac.createBuffer(s.channels.length, s.channels[0].length, s.sampleRate);
  s.channels.forEach((c, i) => b.getChannelData(i).set(c));
  return b;
}

function bufferOf(ac: AudioContext, key: string, make: () => KitSound): AudioBuffer {
  const old = kept.get(key);
  if (old) return old;
  const s = make();
  const b = toBuffer(ac, s);
  // Long background loops are big: keep the last few only.
  if (s.loop) {
    const loops = [...kept.keys()].filter((k) => k.startsWith('loop:'));
    if (loops.length >= 4) kept.delete(loops[0]);
  }
  kept.set(key, b);
  return b;
}

export interface Playing {
  /** Fades out and ends; a second call can make a long fade shorter. */
  stop: (fadeSec?: number) => void;
  setVolume: (v: number, sec?: number) => void;
}

export interface PlayOptions {
  volume?: number;
  /** Seconds from silence to full. */
  fadeIn?: number;
  loop?: boolean;
  onEnded?: () => void;
  /** Volume the fade starts from (0 = silence). */
  from?: number;
  /** A little quicker or slower (1 = as made). */
  rate?: number;
  /** Seconds of the sound to leave out at its beginning. */
  skip?: number;
}

export function playBuffer(ac: AudioContext, buffer: AudioBuffer, o: PlayOptions = {}): Playing {
  const src = ac.createBufferSource();
  const gain = ac.createGain();
  src.buffer = buffer;
  src.loop = o.loop === true;
  if (o.rate) src.playbackRate.value = o.rate;
  const t = ac.currentTime;
  const volume = o.volume ?? 1;
  if (o.fadeIn) {
    gain.gain.setValueAtTime(Math.max(0, o.from ?? 0), t);
    gain.gain.linearRampToValueAtTime(volume, t + o.fadeIn);
  } else gain.gain.setValueAtTime(volume, t);
  src.connect(gain);
  gain.connect(out ?? ac.destination);
  let over = false; // ended, or told to
  let gone = false;
  src.onended = () => {
    gone = true;
    try {
      src.disconnect();
      gain.disconnect();
    } catch {
      /* gone already */
    }
    if (!over) {
      over = true;
      o.onEnded?.();
    }
  };
  src.start(t, o.skip ?? 0);
  const ramp = (to: number, sec: number) => {
    const now = ac.currentTime;
    const at = gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(at, now);
    gain.gain.linearRampToValueAtTime(to, now + sec);
  };
  return {
    stop: (fade = 0.06) => {
      if (gone) return;
      over = true;
      try {
        ramp(0, fade);
        src.stop(ac.currentTime + fade + 0.02);
      } catch {
        /* ended by itself */
      }
    },
    setVolume: (v, sec = 0.08) => {
      if (!over) ramp(v, sec);
    },
  };
}

/** Plays a sound of the kit by its key; null when the phone cannot play. */
export function playKit(key: string, make: () => KitSound, o: PlayOptions = {}): Playing | null {
  const ac = soundContext();
  if (!ac) return null;
  try {
    return playBuffer(ac, bufferOf(ac, key, make), o);
  } catch {
    return null;
  }
}

/**
 * A background loop. Making one takes up to a second on a slow phone, so the button answers first
 * and the sound follows; stopping before it is there means it never starts.
 */
export function playLoop(key: string, make: () => KitSound, volume: number, fadeIn = 1.2): Playing | null {
  const ac = soundContext();
  if (!ac) return null;
  let now: Playing | null = null;
  let stopped = false;
  let vol = volume;
  const begin = () => {
    if (stopped) return;
    try {
      now = playBuffer(ac, bufferOf(ac, `loop:${key}`, make), { volume: vol, fadeIn, loop: true });
    } catch {
      /* no sound on this phone */
    }
  };
  if (kept.has(`loop:${key}`)) begin();
  else setTimeout(begin, 30);
  return {
    stop: (fade = 0.6) => {
      stopped = true;
      now?.stop(fade);
    },
    setVolume: (v, sec) => {
      vol = v;
      now?.setVolume(v, sec);
    },
  };
}

/** Makes a sound ready before it is needed (a mala bead must answer at once). */
export function warmKit(key: string, make: () => KitSound): void {
  if (!ctx || kept.has(key)) return;
  try {
    bufferOf(ctx, key, make);
  } catch {
    /* made later */
  }
}
