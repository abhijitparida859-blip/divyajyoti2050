// Opens the "Print calendar" screen over any page; App.tsx listens.
export const OPEN_PRINT_STUDIO_EVENT = 'divyajyoti:open-print-studio';

let startIndex: number | null = null;

/** `monthIndex` = year × 12 + month of the month to show first; without it, this month. */
export function openPrintStudio(monthIndex?: number): void {
  startIndex = monthIndex ?? null;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(OPEN_PRINT_STUDIO_EVENT));
  }
}

export const printStudioStart = (): number | null => startIndex;
