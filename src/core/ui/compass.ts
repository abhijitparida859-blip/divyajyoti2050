// ============================================================================
//  PHONE COMPASS — sensor reading for the full-screen compass
//  The sensor gives magnetic north. Any page opens the compass with openCompass().
// ============================================================================
import { useEffect, useState } from 'react';

/** Fired (on window) to open the full-screen compass; App.tsx listens. */
export const OPEN_COMPASS_EVENT = 'divyajyoti:open-compass';

export function openCompass(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(OPEN_COMPASS_EVENT));
  }
}

export type CompassState = 'off' | 'waiting' | 'on' | 'missing';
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

const SMOOTHING = 0.25;
const TILT_LIMIT = 50;

export interface CompassReading {
  state: CompassState;
  /** Running angle: it goes past 360 instead of jumping back to 0, so the dial never spins round. */
  angle: number;
  /** The phone is held upright; the reading is only right when it lies flat. */
  tilted: boolean;
  start: () => void;
}

export function useCompass(autoStart: boolean): CompassReading {
  const [state, setState] = useState<CompassState>('off');
  const [angle, setAngle] = useState(0);
  const [tilted, setTilted] = useState(false);
  const listening = state === 'waiting' || state === 'on';

  useEffect(() => {
    if (!listening || typeof window === 'undefined') return;
    let smooth: number | null = null;
    let shown = NaN;
    const onEvent = (ev: Event) => {
      const e = ev as OrientationEvent;
      const h = headingFromEvent(e, window.screen?.orientation?.angle ?? 0);
      if (h === null) return;
      window.clearTimeout(timer);
      setState('on');
      smooth = smooth === null ? h : smooth + angleStep(smooth, h) * SMOOTHING;
      if (Number.isNaN(shown) || Math.abs(smooth - shown) >= 0.7) {
        shown = smooth;
        setAngle(smooth);
      }
      setTilted(Math.abs(e.beta ?? 0) > TILT_LIMIT || Math.abs(e.gamma ?? 0) > TILT_LIMIT);
    };
    const timer = window.setTimeout(() => setState('missing'), 2500);
    window.addEventListener('deviceorientationabsolute', onEvent);
    window.addEventListener('deviceorientation', onEvent);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('deviceorientationabsolute', onEvent);
      window.removeEventListener('deviceorientation', onEvent);
    };
  }, [listening]);

  const start = () => {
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

  return { state, angle, tilted, start };
}
