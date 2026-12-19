// Small drawings of the printed calendar: the Moon's shape, wedding kalash, Ekadashi leaf, family
// heart, sun, the small months and the arch around the top picture. All drawn here by the app, as
// SVG and plain boxes that html2canvas can copy.
import React from 'react';
import { PAPER_FONT, type PrintInk, type PrintMiniMonth } from './calendarPrint';

/** Big dates: a serif face like a wall calendar (Latin, Devanagari and Odia digits). */
export const DATE_FONT = `'Noto Serif Devanagari', 'Noto Serif Oriya', ${PAPER_FONT}`;
export const FAMILY_COLOR = '#7b2fa0';
export const LEAF_COLOR = '#2f8a47';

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

const icon = (size: number, children: React.ReactNode, mark: string) => (
  <svg width={size} height={size} viewBox="0 0 20 20" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }} data-print-mark={mark}>
    {children}
  </svg>
);
export const Kalash: React.FC<{ size: number; color?: string }> = ({ size, color = '#c98d14' }) =>
  icon(
    size,
    <>
      <path d="M6 6h8l-1 2h-6z" fill={color} />
      <path d="M5 9c0-1 1-1 1-1h8s1 0 1 1c1 2 1 6-5 8c-6-2-6-6-5-8z" fill={color} />
      <path d="M10 1c-1 2-3 3-3 4h6c0-1-2-2-3-4z" fill="#2f7d3f" />
    </>,
    'wedding'
  );
export const HouseMark: React.FC<{ size: number; color: string }> = ({ size, color }) =>
  icon(
    size,
    <>
      <path d="M2 10L10 3l8 7z" fill={color} />
      <rect x="4.5" y="9.5" width="11" height="8" fill={color} opacity={0.75} />
      <rect x="8.5" y="12" width="3" height="5.5" fill="#ffffff" />
    </>,
    'home'
  );
export const Leaf: React.FC<{ size: number }> = ({ size }) =>
  icon(
    size,
    <>
      <path d="M4 16C4 8 9 4 17 3c0 8-5 13-13 13z" fill={LEAF_COLOR} />
      <path d="M4 16L13 7" stroke="#e8f5e9" strokeWidth={1.2} />
    </>,
    'ekadashi'
  );
export const Heart: React.FC<{ size: number; color?: string }> = ({ size, color = FAMILY_COLOR }) =>
  icon(size, <path d="M10 17S2 12 2 7a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-8 10-8 10z" fill={color} />, 'family');
export const SunMark: React.FC<{ size: number; color?: string }> = ({ size, color = '#d9821c' }) =>
  icon(
    size,
    <>
      <circle cx={10} cy={10} r={4.2} fill={color} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x={9.2} y={1} width={1.6} height={3.4} rx={0.8} fill={color} transform={`rotate(${a} 10 10)`} />
      ))}
    </>,
    'sun'
  );
export const Star: React.FC<{ size: number; color: string }> = ({ size, color }) =>
  icon(size, <path d="M10 1.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" fill={color} />, 'star');

/** A month the size of a hand: weekday letters, dates, Sundays in red. */
export const MiniMonthBox: React.FC<{ mini: PrintMiniMonth; letters: readonly string[]; ink: PrintInk; width: number; height: number; size?: number }> = ({ mini, letters, ink, width, height, size = 9.5 }) => {
  const cells: string[] = [...Array<string>(mini.firstWd).fill(''), ...mini.nums];
  while (cells.length % 7) cells.push('');
  const rows = cells.length / 7 + 1;
  const titleH = 15;
  const lh = Math.floor((height - titleH - 8) / rows);
  const colW = (width - 10) / 7;
  return (
    <div data-print-part="mini-month" style={{ width, height, boxSizing: 'border-box', border: `1px solid ${ink.gold}`, borderRadius: 8, background: '#ffffff', padding: '3px 5px', overflow: 'hidden' }}>
      <div style={{ height: titleH, lineHeight: `${titleH}px`, fontSize: 10.5, fontWeight: 800, color: ink.main, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>{mini.title}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', width: width - 10 }}>
        {letters.map((w, i) => (
          <div key={`w${i}`} style={{ width: colW, height: lh, lineHeight: `${lh}px`, textAlign: 'center', fontSize: size - 0.5, fontWeight: 800, color: i ? '#6b5a4a' : ink.red, overflow: 'hidden' }}>{w}</div>
        ))}
        {cells.map((x, i) => (
          <div key={i} style={{ width: colW, height: lh, lineHeight: `${lh}px`, textAlign: 'center', fontSize: size, color: i % 7 === 0 ? ink.red : '#3a2a20' }}>{x}</div>
        ))}
      </div>
    </div>
  );
};

/** First letter of each weekday name ("र", "सो" …), for the small months. */
export const weekdayLetters = (weekdays: readonly string[]) =>
  weekdays.map((w) => {
    const chars = Array.from(w);
    // Keep a vowel sign or virama with its letter, so that सो / ଶୁ stay whole
    let out = chars[0] ?? '';
    for (let i = 1; i < chars.length && /\p{M}/u.test(chars[i]); i++) out += chars[i];
    return out;
  });

/**
 * The top picture inside an arch with a gold and a coloured line. The picture is made at
 * `picW × picH`; a lower arch shows its middle part.
 */
export const ArchPicture: React.FC<{ src: string; width: number; height: number; picW: number; picH: number; ink: PrintInk; shape?: 'arch' | 'round' }> = ({ src, width, height, picW, picH, ink, shape = 'arch' }) => {
  const outer = 4;
  const inner = 2;
  const rx = shape === 'arch' ? width / 2 : 16;
  const ry = shape === 'arch' ? Math.min(height * 0.62, width / 2) : 16;
  const radius = (k: number) => (shape === 'arch' ? `${rx - k}px ${rx - k}px 10px 10px / ${ry - k}px ${ry - k}px 10px 10px` : `${16 - k}px`);
  const innerW = width - (outer + inner) * 2;
  const innerH = height - (outer + inner) * 2;
  return (
    <div data-print-part="arch" style={{ width, height, flexShrink: 0, boxSizing: 'border-box', border: `${outer}px solid ${ink.gold}`, borderRadius: radius(0), background: ink.main, overflow: 'hidden' }}>
      <div style={{ width: width - outer * 2, height: height - outer * 2, boxSizing: 'border-box', border: `${inner}px solid ${ink.main}`, borderRadius: radius(outer), overflow: 'hidden', background: ink.tint }}>
        {src && <img src={src} alt="" style={{ width: picW, height: picH, display: 'block', marginLeft: Math.round((innerW - picW) / 2), marginTop: Math.round((innerH - picH) / 2) }} />}
      </div>
    </div>
  );
};
