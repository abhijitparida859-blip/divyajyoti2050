// The website was open while a new version came out: a tool opened for the first time then asks for
// a file that is no longer there. The page opens itself once more, but only when a new version is
// really out (never because the internet is slow, and never twice in a row). In the Android app the
// files lie in the app itself, so this does not happen there.

const RELOADED_AT = 'dj_new_version_reload';

/** True for the errors browsers give when a part of the app could not be loaded. */
export const isMissingPart = (error: unknown): boolean =>
  /dynamically imported module|module script failed|Unable to preload|Failed to fetch|error loading/i.test(String((error as Error | null)?.message ?? error ?? ''));

/** The name of the app's first file in a page's text. */
export const firstFileOf = (html: string): string | null => /<script[^>]+src="[^"]*?(assets\/index-[^"]+\.js)"/.exec(html)?.[1] ?? null;

/** Asks the server which first file it gives now and compares it with the one that runs. */
export async function isNewVersionOut(running: string | null, ask: typeof fetch = fetch): Promise<boolean> {
  if (!running) return false;
  try {
    const res = await ask('/', { cache: 'no-store' });
    const now = res.ok ? firstFileOf(await res.text()) : null;
    return now !== null && !running.endsWith(now);
  } catch {
    return false;
  }
}

export function installNewVersionReload(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('vite:preloadError', () => {
    const running = document.querySelector<HTMLScriptElement>('script[type="module"][src*="assets/index-"]')?.src ?? null;
    void isNewVersionOut(running).then((out) => {
      if (!out) return;
      try {
        if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) || 0) < 60_000) return;
        sessionStorage.setItem(RELOADED_AT, String(Date.now()));
      } catch {
        return; // without a note of it the page could open itself again and again
      }
      window.location.reload();
    });
  });
}
