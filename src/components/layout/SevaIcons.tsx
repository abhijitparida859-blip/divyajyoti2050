// Small colour icons for the Services menu, drawn for this app (flat SVG, no image files).
import React from 'react';

const O = '#ea7317'; // saffron
const Y = '#f5b942'; // gold
const M = '#9b1c31'; // maroon
const G = '#2f855a'; // leaf
const B = '#1e4e8c'; // sky blue
const C = '#fff4dc'; // cream

const ring = (n: number, r: number, size: number, fill: string) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return <circle key={i} cx={(24 + r * Math.cos(a)).toFixed(2)} cy={(24 + r * Math.sin(a)).toFixed(2)} r={size} fill={fill} />;
  });

const ICONS = {
  support: (
    <>
      <path d="M24 4c5 6 5 11 0 16-5-5-5-10 0-16z" fill={O} />
      <path d="M24 10c2.500 3.500 2.500 6 0 9-2.500-3-2.500-5.500 0-9z" fill={Y} />
      <path d="M12 21h24c-1 7-6 10-12 10s-11-3-12-10z" fill={M} />
      <path d="M5 30c6 0 9 2 12 5h9c4 0 4 4 0 4h-7 9l9-6c4-2 6 2 3 4l-11 8H15L5 42z" fill={Y} />
    </>
  ),
  muhurat: (
    <>
      <path d="M12 24h24l-3 14a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill={O} />
      <path d="M11 21h26v5H11z" fill={Y} />
      <path d="M24 6c5 4 6 8 0 15-6-7-5-11 0-15z" fill={M} />
      <path d="M22 21c-7 0-10-4-11-9 6 0 10 3 11 9zM26 21c7 0 10-4 11-9-6 0-10 3-11 9z" fill={G} />
      <path d="M18 33h12" stroke={C} strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  choghadiya: (
    <>
      {[G, Y, M, G, O, Y, M, G].map((f, i) => {
        const p = (d: number, r: number) => `${(24 + r * Math.cos((d * Math.PI) / 180)).toFixed(2)} ${(24 + r * Math.sin((d * Math.PI) / 180)).toFixed(2)}`;
        const a = i * 45 - 90;
        return <path key={i} d={`M24 24L${p(a, 19)}A19 19 0 0 1 ${p(a + 45, 19)}Z`} fill={f} stroke={C} strokeWidth="1.4" />;
      })}
      <circle cx="24" cy="24" r="8" fill={C} />
      <path d="M24 18.5V24l4 2.4" stroke={M} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
  hora: (
    <>
      <path d="M13 6h22v4c0 7-7 9-7 14s7 7 7 14v4H13v-4c0-7 7-9 7-14s-7-7-7-14z" fill={Y} />
      <path d="M17 12h14c-1 5-6 6-7 11-1-5-6-6-7-11zM16 39c1-6 5-7 8-9 3 2 7 3 8 9z" fill={O} />
      <path d="M11 5h26v4H11zM11 39h26v4H11z" fill={M} />
    </>
  ),
  lagna: (
    <>
      <path d="M8 30a16 16 0 0 1 32 0z" fill={O} />
      <path d="M24 5v6M9 12l4 4M39 12l-4 4M4 25h5M39 25h5" stroke={Y} strokeWidth="3" strokeLinecap="round" />
      <path d="M5 32h38M10 37h28M16 42h16" stroke={M} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  disha: (
    <>
      <circle cx="24" cy="24" r="19" fill={Y} />
      <circle cx="24" cy="24" r="14.5" fill={C} />
      <path d="M24 11l5 13h-10z" fill={M} />
      <path d="M24 37l5-13h-10z" fill={B} />
      <circle cx="24" cy="24" r="2.6" fill={Y} />
    </>
  ),
  compass: (
    <>
      <circle cx="24" cy="24" r="20" fill={B} />
      <circle cx="24" cy="24" r="15.500" fill={C} />
      <path d="M24 11v3M24 34v3M11 24h3M34 24h3" stroke={M} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 16l-5 11-6-6z" fill={O} />
      <path d="M16 32l5-11 6 6z" fill={B} />
      <circle cx="24" cy="24" r="2.200" fill={C} />
    </>
  ),
  book: (
    <>
      <path d="M5 11c8-3 14-2 19 2 5-4 11-5 19-2v27c-8-3-14-2-19 2-5-4-11-5-19-2z" fill={M} />
      <path d="M8 12c6-2 11-1 14.5 2v21C19 32 14 32 8 34zM40 12c-6-2-11-1-14.5 2v21C29 32 34 32 40 34z" fill={C} />
      <path d="M11 18l8 1M11 23l8 1M29 19l8-1M29 24l8-1" stroke={O} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  festivals: (
    <>
      <path d="M6 26h36c-1 9-9 14-18 14S7 35 6 26z" fill={O} />
      <path d="M6 26h36v4H6z" fill={Y} />
      <path d="M24 6c6 7 6 12 0 17-6-5-6-10 0-17z" fill={Y} />
      <path d="M24 13c3 4 3 7 0 10-3-3-3-6 0-10z" fill={M} />
    </>
  ),
  calendar: (
    <>
      <rect x="7" y="9" width="34" height="32" rx="5" fill={C} stroke={M} strokeWidth="2" />
      <path d="M7 14a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v5H7z" fill={M} />
      <path d="M15 5v8M33 5v8" stroke={Y} strokeWidth="3.4" strokeLinecap="round" />
      {[14, 24, 34].map((x) => [26, 34].map((y) => <rect key={`${x}${y}`} x={x - 3} y={y - 2.5} width="6" height="5" rx="1.4" fill={x === 24 && y === 26 ? O : Y} />))}
    </>
  ),
  rashi: (
    <>
      <circle cx="24" cy="24" r="19" fill={M} />
      {ring(12, 15.2, 2.7, Y)}
      <path d="M24 13.5l3 7 7.5.6-5.7 4.9 1.8 7.4-6.6-4-6.6 4 1.8-7.4-5.7-4.9 7.5-.6z" fill={O} />
    </>
  ),
  kundali: (
    <>
      <rect x="6" y="6" width="36" height="36" rx="4" fill={Y} />
      <path d="M8 8l32 32M40 8L8 40M24 7L7 24l17 17 17-17z" fill="none" stroke={M} strokeWidth="2.4" />
      <circle cx="24" cy="24" r="4" fill={O} />
    </>
  ),
  milan: (
    <>
      <circle cx="17" cy="24" r="12" fill={O} />
      <circle cx="31" cy="24" r="12" fill={M} />
      <path d="M24 32c-6-4-8-7-6.500-10.500 1.500-3 5-2.500 6.500.5 1.500-3 5-3.500 6.500-.5C32 25 30 28 24 32z" fill={C} />
    </>
  ),
  palm: (
    <>
      <path d="M15 25V12a3 3 0 0 1 6 0v-3a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v12l2-3a3 3 0 0 1 5 3l-7 14c-2 4-5 5-9 5-7 0-11-4-12-10l-3-8a3 3 0 0 1 5.500-2z" fill={Y} stroke={M} strokeWidth="1.6" />
      <path d="M17 29c6 2 10 0 14-4M18 34c4 0 8-2 10-5M21 38c0-5 2-9 4-12" stroke={M} strokeWidth="1.9" fill="none" strokeLinecap="round" />
    </>
  ),
  mala: (
    <>
      {ring(14, 16, 3.5, M)}
      <circle cx="24" cy="40" r="4.4" fill={Y} />
      <path d="M22 43l-2 4M26 43l2 4" stroke={O} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="24" r="7" fill={O} />
    </>
  ),
  meditation: (
    <>
      <circle cx="24" cy="20" r="16" fill={Y} opacity="0.5" />
      <circle cx="24" cy="13" r="5.500" fill={M} />
      <path d="M24 20c6 0 9 4 10 11H14c1-7 4-11 10-11z" fill={O} />
      <path d="M6 36c5-6 12-7 18-3 6-4 13-3 18 3-6 6-30 6-36 0z" fill={M} />
    </>
  ),
  todo: (
    <>
      <rect x="9" y="7" width="30" height="36" rx="5" fill={C} stroke={O} strokeWidth="2.4" />
      <rect x="17" y="4" width="14" height="7" rx="3" fill={M} />
      {[19, 27, 35].map((y, i) => (
        <g key={y}>
          <path d={`M14 ${y}l2.500 2.500 4-5`} stroke={i < 2 ? G : Y} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d={`M25 ${y}h9`} stroke={M} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  sky: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="10" fill={B} />
      <path d="M31 31A13 13 0 1 1 22 10a10.500 10.500 0 0 0 9 21z" fill={Y} />
      <circle cx="34" cy="15" r="2" fill={C} />
      <circle cx="37" cy="25" r="1.500" fill={C} />
    </>
  ),
  sun: (
    <>
      <circle cx="18" cy="20" r="9" fill={O} />
      <path d="M18 5v4M5 20h3M8 10l3 3M28 10l-3 3M8 30l3-3" stroke={Y} strokeWidth="3" strokeLinecap="round" />
      <path d="M41 33a12 12 0 1 1-12-13 9.500 9.500 0 0 0 12 13z" fill={B} />
    </>
  ),
  gita: (
    <>
      <path d="M24 13C19 9 11 8 5 10v25c6-2 14-1 19 3 5-4 13-5 19-3V10c-6-2-14-1-19 3z" fill={O} />
      <path d="M24 16c-4-3-10-4-15-3v18c5-1 11 0 15 3 4-3 10-4 15-3V13c-5-1-11 0-15 3z" fill={C} />
      <path d="M24 16v18" stroke={M} strokeWidth="2" />
      <path d="M13 19h7M13 24h7M28 19h7M28 24h7" stroke={M} strokeWidth="2" strokeLinecap="round" />
      <path d="M30 4l4 4-4 4-4-4z" fill={Y} />
    </>
  ),
  rules: (
    <>
      <path d="M8 27h32c0 9-7 15-16 15S8 36 8 27z" fill={G} />
      <path d="M6 24h36v5H6z" fill={Y} />
      <path d="M15 24c0-6 4-9 9-9s9 3 9 9z" fill={C} />
      <path d="M24 15c0-5 3-8 8-9 0 5-3 8-8 9z" fill={G} />
      <circle cx="20" cy="20.500" r="1.800" fill={O} />
      <circle cx="27" cy="20" r="1.800" fill={M} />
    </>
  ),
  temple: (
    <>
      <path d="M24 3v5" stroke={M} strokeWidth="2" />
      <path d="M24 3l8 2.500-8 2.500z" fill={M} />
      <path d="M17 38c0-14 2-24 7-30 5 6 7 16 7 30z" fill={O} />
      <path d="M8 40c0-8 2-13 5-16 3 3 4 8 4 16zM31 40c0-8 1-13 4-16 3 3 5 8 5 16z" fill={Y} />
      <path d="M21 40v-7a3 3 0 0 1 6 0v7z" fill={M} />
      <path d="M5 39h38v5H5z" fill={M} />
    </>
  ),
  status: (
    <>
      <rect x="11" y="4" width="26" height="40" rx="5" fill={M} />
      <rect x="14" y="9" width="20" height="28" rx="2" fill={C} />
      <circle cx="24" cy="19" r="5" fill={Y} />
      <path d="M14 33l6-8 5 5 4-4 5 7v4H14z" fill={O} />
      <circle cx="24" cy="40.500" r="1.600" fill={C} />
    </>
  ),
  eclipse: (
    <>
      <circle cx="24" cy="24" r="20" fill={B} />
      <circle cx="24" cy="24" r="14" fill={Y} />
      <circle cx="29" cy="20" r="12.500" fill={M} />
      <path d="M8 10l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM40 36l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill={C} />
    </>
  ),
  family: (
    <>
      <rect x="6" y="8" width="36" height="34" rx="5" fill={M} />
      <rect x="9" y="16" width="30" height="23" rx="2" fill={C} />
      <path d="M15 4v8M33 4v8" stroke={Y} strokeWidth="3.500" strokeLinecap="round" />
      <path d="M24 35c-6-4-9-7-9-11a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 33 24c0 4-3 7-9 11z" fill={O} />
    </>
  ),
  journey: (
    <>
      <path d="M4 42h40L30 18l-6 8-5-6z" fill={G} />
      <path d="M12 42c6-4 4-8 10-11s10-5 8-9" fill="none" stroke={C} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 4.5" />
      <path d="M30 8c2.5 3 2.5 5 0 7-2.5-2-2.5-4 0-7z" fill={O} />
      <path d="M25 15h10l-2 4h-6z" fill={Y} />
      <circle cx="12" cy="42" r="2.5" fill={M} />
    </>
  ),
  puja: (
    <>
      <path d="M24 5c5 6 6 9 0 15-6-6-5-9 0-15z" fill={O} />
      <path d="M24 10c2 3 3 5 0 8-3-3-2-5 0-8z" fill={Y} />
      <path d="M10 22h28c0 7-6 12-14 12s-14-5-14-12z" fill={Y} />
      <path d="M21 33h6v5h-6z" fill={M} />
      <path d="M12 38h24v5H12z" fill={M} />
      <circle cx="17" cy="27" r="1.800" fill={O} />
      <circle cx="24" cy="28.500" r="1.800" fill={O} />
      <circle cx="31" cy="27" r="1.800" fill={O} />
    </>
  ),
  shield: (
    <>
      <path d="M24 4l17 6v13c0 11-7 18-17 22C14 41 7 34 7 23V10z" fill={B} />
      <path d="M24 9l12 4.500V23c0 8-5 13-12 16.500C17 36 12 31 12 23v-9.500z" fill={C} />
      <path d="M28 14a9 9 0 1 0 0 18 11 11 0 0 1 0-18z" fill={O} />
    </>
  ),
  dosha: (
    <>
      <circle cx="24" cy="24" r="20" fill={B} />
      <path d="M30 9a15 15 0 1 0 0 30 18 18 0 0 1 0-30z" fill={Y} />
      <circle cx="34" cy="33" r="10" fill={M} stroke={C} strokeWidth="2" />
      <path d="M29 33h10" stroke={C} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  vivah: (
    <>
      <rect x="6" y="7" width="36" height="36" rx="5" fill={M} />
      <path d="M11 43V24a13 13 0 0 1 26 0v19z" fill={C} />
      <path d="M6 9c6 6 12 6 18 2 6 4 12 4 18-2" fill="none" stroke={Y} strokeWidth="3.500" strokeLinecap="round" />
      <circle cx="20" cy="30" r="5" fill="none" stroke={O} strokeWidth="2.500" />
      <circle cx="28" cy="30" r="5" fill="none" stroke={Y} strokeWidth="2.500" />
      <path d="M17 39h14" stroke={M} strokeWidth="2.500" strokeLinecap="round" />
    </>
  ),
  print: (
    <>
      <path d="M13 5h22v11H13z" fill={C} stroke={M} strokeWidth="2" />
      <rect x="5" y="15" width="38" height="18" rx="4" fill={B} />
      <path d="M12 27h24v16H12z" fill={C} stroke={M} strokeWidth="2" />
      <path d="M16 32h4v3h-4zM22 32h4v3h-4zM28 32h4v3h-4zM16 37h4v3h-4zM22 37h4v3h-4z" fill={O} />
      <circle cx="37" cy="21" r="2" fill={Y} />
    </>
  ),
} as const;

export type SevaIconId = keyof typeof ICONS;

export const SevaIcon: React.FC<{ id: SevaIconId; className?: string }> = ({ id, className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    {ICONS[id]}
  </svg>
);

/** Small icon for a card title. The cream plate keeps the colours clear on dark themes too. */
export const SevaBadge: React.FC<{ id: SevaIconId }> = ({ id }) => (
  <span className="inline-flex shrink-0 rounded-lg bg-[#fff1d6] p-1" aria-hidden="true">
    <SevaIcon id={id} className="w-6 h-6" />
  </span>
);
