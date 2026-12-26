/** Runs `job` once the page has been drawn and the phone has nothing else to do; returns the function that calls it off. */
export function whenQuiet(job: () => void, afterMs = 2500): () => void {
  if (typeof window === 'undefined') return () => {};
  let idle = 0;
  const timer = window.setTimeout(() => {
    if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(job, { timeout: 6000 });
    else job();
  }, afterMs);
  return () => {
    window.clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
  };
}
