/**
 * Crash reports (Android app only, Firebase Crashlytics).
 *
 * The native side (CrashReports.java, written by setup_android.cjs) is a no-op until the owner
 * drops the Firebase file `native/android/google-services.json` into the repo; then the app
 * sends crash reports to the owner's Firebase project.
 *
 * What may leave the phone: the kind of error, a cleaned one-line message and the code lines
 * (file:line) where it happened. Never a name, birth details, Kundali, photo, place, text the
 * user typed, or anything else kept by the app: `scrubText` drops e-mail addresses, web
 * addresses, numbers (dates, times, coordinates, phone numbers) and quoted text, and keeps
 * 160 characters at most. The user can switch reports off in Settings (`settings-crash-reports`).
 */

export const CRASH_REPORTS_KEY = 'divyajyoti_crash_reports_v1';
/** At most this many web errors are reported in one app session (no flood from a loop). */
export const MAX_REPORTS_PER_SESSION = 8;

export interface CrashBridge {
  isAvailable?: () => boolean;
  setEnabled?: (on: boolean) => void;
  reportWebError?: (kind: string, message: string, stack: string) => void;
}

type Win = { AndroidCrashBridge?: CrashBridge };

function crashBridge(win: unknown): CrashBridge | null {
  const b = (win as Win | undefined)?.AndroidCrashBridge;
  return b && typeof b.reportWebError === 'function' ? b : null;
}

/** True when this is the Android app with Firebase switched on (the owner's file is in). */
export function crashReportsAvailable(win: unknown = typeof window !== 'undefined' ? window : undefined): boolean {
  const b = crashBridge(win);
  if (!b) return false;
  try {
    return typeof b.isAvailable === 'function' ? !!b.isAvailable() : false;
  } catch {
    return false;
  }
}

export function loadCrashReportsOn(): boolean {
  try {
    return localStorage.getItem(CRASH_REPORTS_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveCrashReportsOn(on: boolean, win: unknown = typeof window !== 'undefined' ? window : undefined): void {
  try {
    localStorage.setItem(CRASH_REPORTS_KEY, on ? 'on' : 'off');
  } catch {
    /* storage full or blocked: the native switch below still applies */
  }
  try {
    crashBridge(win)?.setEnabled?.(on);
  } catch {
    /* ignore */
  }
}

/** Removes anything that could be the user's own data from an error text. */
export function scrubText(text: string, max = 160): string {
  return String(text ?? '')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/\b(?:https?|blob|data|file):[^\s)]*/gi, '[url]')
    // Quoted text may be the user's own words; a quoted code name ('length') is kept.
    .replace(/(["'`«“‘])(.*?)(["'`»”’])/g, (_m, _a, inner: string) => (/^[A-Za-z_$][\w$.]{0,39}$/.test(inner) ? `'${inner}'` : '"…"'))
    .replace(/\d+([.:/-]\d+)*/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Keeps only the code places of a stack: function name and file:line:column inside the app. */
export function scrubStack(stack: string | undefined, maxLines = 12): string {
  if (!stack) return '';
  const out: string[] = [];
  for (const raw of String(stack).split('\n').slice(1)) {
    const line = raw.trim();
    // Chrome: "at fn (https://appassets.androidplatform.net/assets/index-abc.js:12:345)"
    const m = line.match(/^(?:at\s+)?([\w$.<>\s]*?)\s*\(?(?:[a-z]+:\/\/[^/\s]+)?(\/[^\s():]+):(\d+):(\d+)\)?$/i)
      // Firefox / Safari: "fn@https://host/assets/x.js:12:34"
      || line.match(/^([\w$.<>]*)@(?:[a-z]+:\/\/[^/\s]+)?(\/[^\s():]+):(\d+):(\d+)$/i);
    if (!m) continue;
    const fn = (m[1] || '').replace(/[^\w$.<>]/g, '').slice(0, 60) || '?';
    const file = m[2].replace(/^\/assets\/public/, '').slice(0, 80);
    out.push(`${fn} ${file}:${m[3]}:${m[4]}`);
    if (out.length >= maxLines) break;
  }
  return out.join('\n');
}

export interface WebErrorReport {
  kind: string;
  message: string;
  stack: string;
}

export function buildReport(error: unknown): WebErrorReport {
  if (error instanceof Error) {
    return {
      kind: scrubText(error.name || 'Error', 40) || 'Error',
      message: scrubText(error.message),
      stack: scrubStack(error.stack),
    };
  }
  return { kind: 'NonError', message: scrubText(typeof error === 'string' ? error : typeof error), stack: '' };
}

let sentThisSession = 0;
const seen = new Set<string>();

/** For tests. */
export function resetCrashReportsForTests(): void {
  sentThisSession = 0;
  seen.clear();
}

/** Sends one web error, if the app can and the user has not switched reports off. */
export function reportWebError(error: unknown, win: unknown = typeof window !== 'undefined' ? window : undefined): boolean {
  if (!loadCrashReportsOn()) return false;
  const b = crashBridge(win);
  if (!b || !crashReportsAvailable(win)) return false;
  if (sentThisSession >= MAX_REPORTS_PER_SESSION) return false;
  const r = buildReport(error);
  const key = `${r.kind}|${r.message}|${r.stack.split('\n')[0] ?? ''}`;
  if (seen.has(key)) return false;
  seen.add(key);
  sentThisSession += 1;
  try {
    b.reportWebError!(r.kind, r.message, r.stack);
    return true;
  } catch {
    return false;
  }
}

let installed = false;

/** Listens for uncaught errors and rejected promises once; tells the native side the user's choice. */
export function installCrashReporting(win: (Window & Win) | undefined = typeof window !== 'undefined' ? window : undefined): void {
  if (!win || installed || !crashBridge(win)) return;
  installed = true;
  try {
    crashBridge(win)?.setEnabled?.(loadCrashReportsOn());
  } catch {
    /* ignore */
  }
  win.addEventListener('error', (ev: ErrorEvent) => {
    // A failed <img>/<script> load has no error object: not a crash.
    if (ev && ev.error) reportWebError(ev.error, win);
  });
  win.addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => {
    if (ev && ev.reason instanceof Error) reportWebError(ev.reason, win);
  });
}
