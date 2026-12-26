// Panchang times are Indian clock times. A phone abroad has its own clock: what is good "now" must be read there.

/** True when the phone's own clock zone is not India's (user abroad): Panchang times stay IST. */
export function isPhoneOutsideIndianTime(zone?: string): boolean {
  let tz = zone;
  if (tz == null) {
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      tz = '';
    }
  }
  if (!tz) return false;
  return tz !== 'Asia/Kolkata' && tz !== 'Asia/Calcutta';
}

const IST_MIN = 330;

/** A date whose getHours(), getDate()… read the Indian clock of this moment; the very same date on a phone in India. */
export function onIndianClock(d: Date): Date {
  if (d.getTimezoneOffset() === -IST_MIN) return d;
  const u = new Date(d.getTime() + IST_MIN * 60_000);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds());
}
