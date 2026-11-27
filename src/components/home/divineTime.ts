// Shared IST-anchored clock helpers for front-page observatory widgets
// (DivineCommandCenter + ChoghadiyaHUD). Solar engine emits IST "05:40 AM" strings.
import {
  CivilDateParts,
  IST_OFFSET_MS,
  istInstantFromTotalMinutes,
} from '../../core/astronomy/istTime';

/** Parses "05:40 AM" style strings into 24h parts. */
export function parseClock(timeStr: string): { h: number; m: number } | null {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(timeStr || '');
  if (!match) return null;
  let h = parseInt(match[1], 10) % 12;
  if (match[3].toUpperCase() === 'PM') h += 12;
  return { h, m: parseInt(match[2], 10) };
}

/** Converts a same-day "hh:mm AM" string into a Date on the given base day (legacy local). */
export function clockToDate(base: Date, timeStr: string): Date | null {
  const c = parseClock(timeStr);
  if (!c) return null;
  const d = new Date(base);
  d.setHours(c.h, c.m, 0, 0);
  return d;
}

/** Converts an IST "hh:mm AM" string on a civil date into an exact UTC-backed Date instant. */
export function clockToIstInstant(
  parts: CivilDateParts,
  timeStr: string,
  dayOffset: number = 0
): Date | null {
  const c = parseClock(timeStr);
  if (!c) return null;
  return istInstantFromTotalMinutes(parts, dayOffset * 1440 + c.h * 60 + c.m);
}

/** Formats an instant into IST "hh:mm AM" (host-timezone independent). */
export function toClockLabel(d: Date): string {
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  const h24 = shifted.getUTCHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(shifted.getUTCMinutes()).padStart(2, '0')} ${period}`;
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}
