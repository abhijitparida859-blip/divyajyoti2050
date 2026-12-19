// ============================================================================
//  PHONE COMPASS — sensor reading for the full-screen compass
//  The sensor gives magnetic north. Any page opens the compass with openCompass().
//  In the Android app the phone's own sensor is read through AndroidCompassBridge
//  (MainActivity.java), which also says for certain whether the phone has a compass.
//  Elsewhere the browser's orientation events are used; browsers give them only on https.
// ============================================================================
import { useEffect, useRef, useState } from 'react';

/** Fired (on window) to open the full-screen compass; App.tsx listens. */
export const OPEN_COMPASS_EVENT = 'divyajyoti:open-compass';

export function openCompass(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(OPEN_COMPASS_EVENT));
  }
}

export type CompassState = 'off' | 'waiting' | 'on' | 'missing';
/** Why there is no reading. Only 'no-sensor' is certain that the phone has no compass. */
export type CompassProblem = 'no-sensor' | 'insecure' | 'computer' | 'browser';

interface NativeCompass {
  hasCompass: () => boolean;
  start: () => void;
  stop: () => void;
}
type CompassWindow = Window & {
  AndroidCompassBridge?: NativeCompass;
  /** azimuth, pitch, roll in degrees; accuracy 0 (unreliable) … 3 (high), as Android reports it */
  __djOnCompass?: (azimuth: number, pitch: number, roll: number, accuracy: number) => void;
};
const nativeCompass = (): NativeCompass | undefined =>
  typeof window === 'undefined' ? undefined : (window as CompassWindow).AndroidCompassBridge;

export function compassProblem(env: { native?: { hasCompass: () => boolean }; secure: boolean; touch: boolean }): CompassProblem {
  if (env.native && !env.native.hasCompass()) return 'no-sensor';
  if (env.native) return 'browser';
  if (!env.touch) return 'computer';
  return env.secure ? 'browser' : 'insecure';
}

type OrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

/** Phone compass heading in degrees (0 = north), or null when the event carries none. */
export function headingFromEvent(e: { absolute?: boolean; alpha: number | null; webkitCompassHeading?: number }, screenAngle = 0): number | null {
  if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
    return (e.webkitCompassHeading + screenAngle + 360) % 360;
  }
  if (!e.absolute || typeof e.alpha !== 'number') return null;
  return (360 - e.alpha + screenAngle + 360) % 360;
}

/** Shortest way from one angle to another, -180 … 180. */
export function angleStep(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/** Heading as a whole degree 0 … 359, also for a running angle such as 725 or -10. */
export function wholeDegree(angle: number): number {
  return ((Math.round(angle) % 360) + 360) % 360;
}

/** How fast the shown dial catches up with the sensor: about 63 % of the way in this many ms. */
export const FOLLOW_MS = 80;
/** The degree number and the facing card change at most this often; the dial itself moves every frame. */
export const TEXT_EVERY_MS = 120;
const TILT_LIMIT = 50;

/**
 * One animation frame: moves the shown angle toward the sensor's angle by the time that passed,
 * so the dial glides at the screen's own frame rate instead of jumping once per sensor reading.
 */
export function easeToward(shown: number, target: number, dtMs: number, followMs = FOLLOW_MS): number {
  if (!(dtMs > 0)) return shown;
  const k = 1 - Math.exp(-Math.min(dtMs, 250) / followMs);
  const next = shown + (target - shown) * k;
  return Math.abs(target - next) < 0.05 ? target : next;
}

export interface CompassReading {
  state: CompassState;
  /** Running angle: it goes past 360 instead of jumping back to 0, so the dial never spins round. */
  angle: number;
  /** The phone is held upright; the reading is only right when it lies flat. */
  tilted: boolean;
  /** Android reports a weak reading: the figure-of-8 movement helps. */
  weak: boolean;
  problem: CompassProblem | null;
  start: () => void;
}

/**
 * @param onFrame called on every animation frame with the running angle while the compass is on;
 *   the full-screen compass turns its dial there directly, without a React render per frame.
 */
export function useCompass(autoStart: boolean, onFrame?: (angle: number) => void): CompassReading {
  const [state, setState] = useState<CompassState>('off');
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const [angle, setAngle] = useState(0);
  const [tilted, setTilted] = useState(false);
  const [weak, setWeak] = useState(false);
  const listening = state === 'waiting' || state === 'on';

  useEffect(() => {
    if (!listening || typeof window === 'undefined') return;
    // target: the sensor's latest heading as a running angle (it goes past 360, never jumps back).
    // shown: where the dial is now; one animation frame at a time it glides to target.
    let target: number | null = null;
    let shown = 0;
    let lastFrame = 0;
    let lastText = 0;
    let textAngle = NaN;
    let frame = 0;
    const raf = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame.bind(window) : null;
    const tick = (t: number) => {
      frame = 0;
      if (target === null) return;
      // After a rest the loop starts again with one normal frame, so the dial does not jump.
      shown = easeToward(shown, target, lastFrame ? t - lastFrame : 16);
      lastFrame = t;
      onFrameRef.current?.(shown);
      if (t - lastText >= TEXT_EVERY_MS && shown !== textAngle) {
        lastText = t;
        textAngle = shown;
        setAngle(shown);
      }
      // Keep going while the dial is still on its way; a new reading starts the loop again.
      if (shown !== target || shown !== textAngle) frame = raf ? raf(tick) : 0;
      else lastFrame = 0;
    };
    const onReading = (h: number, pitch: number, roll: number) => {
      window.clearTimeout(timer);
      setState('on');
      if (target === null) shown = h;
      target = target === null ? h : target + angleStep(target, h);
      if (!raf) {
        shown = target;
        setAngle(shown);
      } else if (!frame) {
        frame = raf(tick);
      }
      setTilted(Math.abs(pitch) > TILT_LIMIT || Math.abs(roll) > TILT_LIMIT);
    };
    const stopFrames = () => {
      if (frame && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const screenAngle = () => window.screen?.orientation?.angle ?? 0;
    const timer = window.setTimeout(() => setState('missing'), 2500);

    const native = nativeCompass();
    if (native) {
      const w = window as CompassWindow;
      w.__djOnCompass = (azimuth, pitch, roll, accuracy) => {
        onReading((azimuth + screenAngle() + 720) % 360, pitch, roll);
        setWeak(accuracy <= 1);
      };
      native.start();
      return () => {
        window.clearTimeout(timer);
        stopFrames();
        native.stop();
        delete w.__djOnCompass;
      };
    }

    const onEvent = (ev: Event) => {
      const e = ev as OrientationEvent;
      const h = headingFromEvent(e, screenAngle());
      if (h !== null) onReading(h, e.beta ?? 0, e.gamma ?? 0);
    };
    window.addEventListener('deviceorientationabsolute', onEvent);
    window.addEventListener('deviceorientation', onEvent);
    return () => {
      window.clearTimeout(timer);
      stopFrames();
      window.removeEventListener('deviceorientationabsolute', onEvent);
      window.removeEventListener('deviceorientation', onEvent);
    };
  }, [listening]);

  const start = () => {
    const native = nativeCompass();
    if (native) {
      setState(native.hasCompass() ? 'waiting' : 'missing');
      return;
    }
    if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
      setState('missing');
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof ctor.requestPermission === 'function') {
      // Whatever the answer, listen for a moment: some WebViews refuse here yet still send
      // the sensor. If nothing arrives, the timer above reports the compass as missing.
      const listen = () => setState('waiting');
      ctor.requestPermission().then(listen, listen);
      return;
    }
    setState('waiting');
  };

  useEffect(() => {
    if (autoStart) start();
    // Only once, when the compass opens
  }, []);

  const problem =
    state === 'missing' && typeof window !== 'undefined'
      ? compassProblem({
          native: nativeCompass(),
          secure: window.isSecureContext !== false,
          touch: typeof navigator === 'undefined' || navigator.maxTouchPoints > 0,
        })
      : null;
  return { state, angle, tilted, weak, problem, start };
}
