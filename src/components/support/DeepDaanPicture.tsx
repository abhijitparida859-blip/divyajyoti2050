// Lamps on a river at night, drawn by the app: one for every step of the picked amount. Only
// gradients, no blur; the flames hold still in calm mode and with reduced motion (index.css).
import React from 'react';

/** Where each lamp floats, near ones larger. The first is the one that is always lit. */
const LAMPS: readonly { x: number; y: number; s: number }[] = [
  { x: 180, y: 172, s: 1.25 },
  { x: 86, y: 160, s: 0.98 },
  { x: 276, y: 158, s: 0.98 },
  { x: 134, y: 137, s: 0.7 },
  { x: 232, y: 135, s: 0.7 },
  { x: 40, y: 134, s: 0.62 },
  { x: 322, y: 134, s: 0.62 },
];

const Lamp: React.FC<{ x: number; y: number; s: number; lit: boolean; i: number }> = ({ x, y, s, lit, i }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} data-lamp={lit ? 'lit' : 'off'} opacity={lit ? 1 : 0.32}>
    {lit && <ellipse cx="0" cy="24" rx="9" ry="20" fill="url(#dd-reflect)" />}
    {lit && <circle cx="0" cy="-9" r="34" fill="url(#dd-glow)" />}
    {/* leaf boat with marigolds */}
    <path d="M-23 6C-12 13 12 13 23 6 15 19-15 19-23 6Z" fill="#2f6b3c" />
    {[-14, 14].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy="6" r="4.2" fill="#f08a1c" />
        <circle cx={cx} cy="6" r="1.8" fill="#ffd066" />
      </g>
    ))}
    {/* clay lamp */}
    <path d="M-12-1H12C11 8 6 11 0 11S-11 8-12-1Z" fill="url(#dd-clay)" />
    <ellipse cx="0" cy="-1" rx="12" ry="3" fill="#7a3414" />
    {lit && (
      <g transform="translate(0 -2)"><g className="dj-diya-flame" style={{ animationDelay: `${-i * 0.37}s` }}>
        <path d="M0-22C6-13 6-6 0 0-6-6-6-13 0-22Z" fill="#ff9a1f" />
        <path d="M0-15C3.400-9 3-5 0-1-3-5-3.400-9 0-15Z" fill="#fff0b0" />
      </g></g>
    )}
  </g>
);

export const DeepDaanPicture: React.FC<{ lamps: number; label: string }> = ({ lamps, label }) => (
  <svg viewBox="0 0 360 206" className="block h-auto w-full" role="img" aria-label={label} data-testid="support-picture" data-lamps={lamps}>
    <defs>
      <linearGradient id="dd-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0d1238" />
        <stop offset="0.7" stopColor="#3a2465" />
        <stop offset="1" stopColor="#8a3f5c" />
      </linearGradient>
      <linearGradient id="dd-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5b2f5e" />
        <stop offset="0.35" stopColor="#1f1b4d" />
        <stop offset="1" stopColor="#0a0d2b" />
      </linearGradient>
      <linearGradient id="dd-clay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9662b" />
        <stop offset="1" stopColor="#7d3512" />
      </linearGradient>
      <radialGradient id="dd-glow">
        <stop offset="0" stopColor="#ffc65c" stopOpacity="0.75" />
        <stop offset="0.45" stopColor="#ff9a2e" stopOpacity="0.22" />
        <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dd-reflect">
        <stop offset="0" stopColor="#ffc65c" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffc65c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dd-moon">
        <stop offset="0" stopColor="#fff6d8" stopOpacity="0.5" />
        <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="360" height="116" fill="url(#dd-sky)" />
    {[[24, 22], [58, 48], [96, 16], [128, 40], [168, 20], [204, 46], [236, 14], [262, 52], [338, 60], [344, 18], [18, 68], [150, 62]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.4} fill="#fff3cf" opacity={i % 2 ? 0.55 : 0.9} />
    ))}
    <circle cx="300" cy="32" r="34" fill="url(#dd-moon)" />
    <circle cx="300" cy="32" r="12" fill="#fff3d2" />
    {/* shrines and steps on the far bank */}
    <g fill="#20123f">
      <path d="M0 96H360V117H0Z" />
      <path d="M26 98V78C26 60 34 50 40 42 46 50 54 60 54 78V98Z" />
      <path d="M58 98V82C58 72 63 66 67 61 71 66 76 72 76 82V98Z" />
      <path d="M148 98V70C148 48 158 36 166 26 174 36 184 48 184 70V98Z" />
      <path d="M188 98V80C188 68 194 60 199 54 204 60 210 68 210 80V98Z" />
      <path d="M122 98V84L134 74 146 84V98Z" />
      <path d="M296 98V76C296 62 303 54 308 47 313 54 320 62 320 76V98Z" />
      <path d="M324 98V84L334 76 344 84V98Z" />
      <path d="M39 42V32h2v10ZM165 26V14h2v12ZM307 47V37h2v10Z" />
    </g>
    <path d="M41 32l9 3-9 3ZM167 14l11 4-11 4ZM309 37l9 3-9 3Z" fill="#e2632a" />
    <g fill="#ffc65c">
      {[34, 46, 67, 160, 172, 199, 134, 308, 334].map((x) => (
        <path key={x} d={`M${x - 2} 96v-6a2 2 0 0 1 4 0v6Z`} opacity="0.85" />
      ))}
    </g>
    <rect y="112" width="360" height="94" fill="url(#dd-water)" />
    <g stroke="#ffd9a0" strokeOpacity="0.16" strokeWidth="1" strokeLinecap="round">
      <path d="M12 124h44M96 121h28M210 123h60M300 121h40M8 150h22M150 152h34M306 148h30M60 184h50M220 188h64M10 196h30" />
    </g>
    {[6, 5, 4, 3, 2, 1, 0].map((i) => (
      <Lamp key={i} {...LAMPS[i]} i={i} lit={i < lamps} />
    ))}
  </svg>
);
