// The arrow in the header of a page belongs to the page; the studio inside it has two steps.
// The arrow asks here first: true = the studio went back to its first step, the page stays open.
let inner: (() => void) | null = null;

export function setStudioBack(fn: (() => void) | null): void {
  inner = fn;
}

export function studioStepBack(): boolean {
  if (!inner) return false;
  inner();
  return true;
}
