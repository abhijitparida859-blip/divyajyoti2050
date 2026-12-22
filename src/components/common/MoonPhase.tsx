// The Moon as it looks on a Tithi: used by the Calendar page and by the printed calendars.
import React from 'react';

/** Share of the Moon that is lit on Tithi t (1–15 Shukla, 16–30 Krishna). */
export const litShare = (t: number) => (t <= 15 ? t / 15 : (30 - t) / 15);

/** The Moon as it looks on that Tithi: the lit part grows from the right in Shukla Paksha. */
export const MoonPhase: React.FC<{ tithi: number; size: number; lit?: string; dark?: string; ring?: string }> = ({ tithi, size, lit = '#fbf3dc', dark = '#3a2e2a', ring = '#9b7b3a' }) => {
  const c = size / 2;
  const r = size / 2 - 0.8;
  const k = litShare(tithi);
  const waxing = tithi <= 15;
  const rx = Math.abs(1 - 2 * k) * r;
  const outer = waxing ? 1 : 0;
  const sweep = waxing ? (k < 0.5 ? 0 : 1) : k < 0.5 ? 1 : 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }} data-moon-tithi={tithi}>
      <circle cx={c} cy={c} r={r} fill={dark} />
      {k >= 0.999 ? (
        <circle cx={c} cy={c} r={r} fill={lit} />
      ) : k > 0.001 ? (
        <path d={`M${c},${c - r} A${r},${r} 0 0 ${outer} ${c},${c + r} A${rx},${r} 0 0 ${sweep} ${c},${c - r}Z`} fill={lit} />
      ) : null}
      <circle cx={c} cy={c} r={r} fill="none" stroke={ring} strokeWidth={0.8} />
    </svg>
  );
};
