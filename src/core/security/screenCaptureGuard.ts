import { useEffect, useState } from 'react';

interface AndroidSecurityBridgeGlobal {
  setSecureScreen?: (enabled: boolean) => boolean;
  isSecureScreenEnabled?: () => boolean;
}

function getAndroidSecurityBridge(): AndroidSecurityBridgeGlobal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AndroidSecurityBridge?: AndroidSecurityBridgeGlobal };
  return w.AndroidSecurityBridge || null;
}

/**
 * Engages native Android FLAG_SECURE screenshot/screen-recording blocking when running inside
 * the Play Store APK WebView. Safe no-op on desktop web browsers.
 */
export function setNativeScreenshotProtection(enabled: boolean): boolean {
  const bridge = getAndroidSecurityBridge();
  if (bridge && typeof bridge.setSecureScreen === 'function') {
    try {
      return Boolean(bridge.setSecureScreen(enabled));
    } catch {
      return false;
    }
  }
  return false;
}

export function isNativeScreenshotProtected(): boolean {
  const bridge = getAndroidSecurityBridge();
  if (bridge && typeof bridge.isSecureScreenEnabled === 'function') {
    try {
      return Boolean(bridge.isSecureScreenEnabled());
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Master toggle for Anti-Screenshot / FLAG_SECURE lock.
 * Temporarily set to `false` during active development & user review;
 * flip back to `true` before the final Google Play Store build!
 */
export const ANTI_SCREENSHOT_LOCK_ENABLED = false;

/**
 * Lightweight, zero-jank Anti-Screenshot & Anti-Save guard (paused when ANTI_SCREENSHOT_LOCK_ENABLED === false):
 * - On Android APK: enforces OS-level WindowManager.LayoutParams.FLAG_SECURE (blocks screenshots & screen recording).
 * - On Web / PC: blocks right-click / drag-save on `.dj-no-capture` surfaces and reacts to PrintScreen /
 *   Ctrl+Shift+S / Cmd+Shift+3-5 shortcuts with a brief privacy curtain overlay without breaking typing or scrolling.
 */
export function useAntiScreenshotGuard(active: boolean): {
  captureAlertVisible: boolean;
  dismissCaptureAlert: () => void;
} {
  const [captureAlertVisible, setCaptureAlertVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    if (!ANTI_SCREENSHOT_LOCK_ENABLED || !active) {
      setNativeScreenshotProtection(false);
      setCaptureAlertVisible(false);
      return;
    }

    setNativeScreenshotProtection(true);

    let alertTimer: number | null = null;
    const triggerShield = () => {
      setCaptureAlertVisible(true);
      if (alertTimer !== null) window.clearTimeout(alertTimer);
      alertTimer = window.setTimeout(() => setCaptureAlertVisible(false), 2600);
    };

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableTarget(e.target)) return;
      const el = e.target instanceof HTMLElement ? e.target.closest('.dj-no-capture') : null;
      if (el) {
        e.preventDefault();
        triggerShield();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const el = e.target instanceof HTMLElement ? e.target.closest('.dj-no-capture') : null;
      if (el) {
        e.preventDefault();
      }
    };

    const handleKeyGuard = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();
      const isPrintScreen = key === 'printscreen' || e.keyCode === 44;
      const isMacShot = e.metaKey && e.shiftKey && (key === '3' || key === '4' || key === '5');
      const isWinSnip = (e.metaKey || e.ctrlKey) && e.shiftKey && key === 's';

      if (isPrintScreen || isMacShot || isWinSnip) {
        e.preventDefault();
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            void navigator.clipboard.writeText('').catch(() => {});
          }
        } catch {
          /* ignore clipboard permission */
        }
        triggerShield();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyGuard);
    window.addEventListener('keyup', handleKeyGuard);

    return () => {
      if (alertTimer !== null) window.clearTimeout(alertTimer);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyGuard);
      window.removeEventListener('keyup', handleKeyGuard);
    };
  }, [active]);

  return {
    captureAlertVisible,
    dismissCaptureAlert: () => setCaptureAlertVisible(false),
  };
}
