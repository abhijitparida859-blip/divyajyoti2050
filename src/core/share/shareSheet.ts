// "Send" for every PDF, picture and video of the app. A browser opens the phone's list of apps only
// for a short time after a tap; a PDF or a video takes longer to make than that. The file used to be
// saved on the phone instead, without a word. Now the finished file waits in a small sheet
// (components/common/ShareSheet.tsx): one more tap opens the list of apps, and nothing is saved
// unless the person asks for it.

export type ShareOutcome = 'web_share' | 'downloaded' | 'cancelled';

export interface ShareRequest {
  file: File;
  title: string;
  /** The message that goes with the file. */
  caption: string;
  /** False when this browser cannot hand a file to another app. */
  canSend: boolean;
}

type Asked = ShareRequest & { answer: (how: ShareOutcome) => void };

let asked: Asked | null = null;
let listener: ((r: Asked | null) => void) | null = null;

/** Called by the sheet, which is mounted once in App.tsx. */
export function onShareRequest(fn: (r: Asked | null) => void): () => void {
  listener = fn;
  fn(asked);
  return () => {
    if (listener === fn) listener = null;
  };
}

/** Null when no sheet is on this page (tests): the caller then saves the file. */
export function askShareSheet(request: ShareRequest): Promise<ShareOutcome> | null {
  if (!listener) return null;
  asked?.answer('cancelled');
  return new Promise((resolve) => {
    asked = {
      ...request,
      answer: (how) => {
        asked = null;
        listener?.(null);
        resolve(how);
      },
    };
    listener?.(asked);
  });
}

type ShareNavigator = Navigator & { canShare?: (d: ShareData) => boolean };

export function canSendFile(file: File): boolean {
  const nav = typeof navigator !== 'undefined' ? (navigator as ShareNavigator) : null;
  if (!nav || typeof nav.share !== 'function') return false;
  return typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : true;
}

/** Opens the phone's list of apps. 'refused' = the browser did not open it (no fresh tap, or not allowed). */
export async function openAppList(file: File, title: string, caption: string): Promise<'web_share' | 'cancelled' | 'refused'> {
  try {
    await navigator.share({ files: [file], title, text: caption });
    return 'web_share';
  } catch (err) {
    return err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError' ? 'cancelled' : 'refused';
  }
}

export type ShareApp = 'whatsapp' | 'telegram' | 'gmail';

/** Opens one app with the message written. These links carry words only, never a file. */
export function messageLink(app: ShareApp, title: string, caption: string): string {
  const text = encodeURIComponent(caption || title);
  if (app === 'whatsapp') return `https://api.whatsapp.com/send?text=${text}`;
  if (app === 'telegram') return `https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${text}`;
  return `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(title)}&body=${text}`;
}
