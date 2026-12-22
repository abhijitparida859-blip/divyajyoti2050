// ============================================================================
//  Is the app allowed to read the phone's location right now?
//  - Android app: asks the native AndroidLocationBridge (permission + is Location on).
//  - Browser: the Permissions API, when the browser has it.
//  Also opens the phone's Location / app settings from the Android app, so a user whose
//  Location is off can fix it with one tap instead of hunting through Settings.
//  Free: no map service, nothing leaves the phone.
// ============================================================================

/** coarse = Android allowed only "approximate" location (precise switched off). */
export type LocationAccess = 'granted' | 'coarse' | 'prompt' | 'denied' | 'off' | 'unknown';

interface AndroidLocationBridgeLike {
  status?: () => string;
  openLocationSettings?: () => void;
  openAppSettings?: () => void;
}

declare global {
  interface Window {
    AndroidLocationBridge?: AndroidLocationBridgeLike;
  }
}

function bridge(): AndroidLocationBridgeLike | null {
  if (typeof window === 'undefined') return null;
  return window.AndroidLocationBridge ?? null;
}

function normalise(value: string | null | undefined): LocationAccess {
  return value === 'granted' || value === 'coarse' || value === 'prompt' || value === 'denied' || value === 'off' ? value : 'unknown';
}

/** Current permission / Location-switch state. Never asks the user anything. */
export async function getLocationAccess(): Promise<LocationAccess> {
  const b = bridge();
  if (b?.status) {
    try {
      return normalise(b.status());
    } catch {
      return 'unknown';
    }
  }
  if (typeof navigator === 'undefined') return 'unknown';
  const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
  if (!perms?.query) return 'unknown';
  try {
    const res = await perms.query({ name: 'geolocation' as PermissionName });
    return normalise(res.state);
  } catch {
    return 'unknown';
  }
}

/** True when this device can open its own Location / app settings for the user. */
export function canOpenPhoneSettings(kind: 'location' | 'app'): boolean {
  const b = bridge();
  return Boolean(kind === 'location' ? b?.openLocationSettings : b?.openAppSettings);
}

/** Opens the phone's Location switch page or this app's permission page (Android app only). */
export function openPhoneSettings(kind: 'location' | 'app'): boolean {
  const b = bridge();
  try {
    if (kind === 'location' && b?.openLocationSettings) {
      b.openLocationSettings();
      return true;
    }
    if (kind === 'app' && b?.openAppSettings) {
      b.openAppSettings();
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}
