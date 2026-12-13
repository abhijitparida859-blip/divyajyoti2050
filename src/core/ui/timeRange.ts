/**
 * Joins two localized clock times; a day part they share is written once:
 * "०५:०७ सायं" + "०६:४५ सायं" → "०५:०७ – ०६:४५ सायं".
 */
export function timeRange(from: string, to: string): string {
  const a = from.trim().split(/\s+/);
  const b = to.trim().split(/\s+/);
  const same = a.length > 1 && b.length > 1 && a.slice(1).join(' ') === b.slice(1).join(' ');
  return `${same ? a[0] : from} – ${to}`;
}
