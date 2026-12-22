// Focus timer art (Dec 2026, owner-approved mockup): a brass diya with a living flame in front
// of two slow mandalas, inside the gold time ring. Pure SVG + CSS (index.css .dj-diya-*), no
// images, so it is light on low-end phones. No blur filter: glow and shadow are gradients,
// because a blur under moving parts blanked a real Android phone. Motion stops for reduced motion and 3D Lite
// (html[data-dj-motion='calm']); the picture is complete without it.
import React from 'react';

export interface FocusDiyaProps {
  /** 0..100, share of the session still left (the ring shrinks as time goes). */
  leftPct: number;
  running: boolean;
  label: string;
  children?: React.ReactNode;
}

const PETALS = Array.from({ length: 24 }, (_, i) => i * 15);
const LOTUS = Array.from({ length: 12 }, (_, i) => i * 30 + 15);
const R = 136;
const C = 2 * Math.PI * R;

export const FocusDiya: React.FC<FocusDiyaProps> = ({ leftPct, running, label, children }) => {
  const left = Math.min(100, Math.max(0, leftPct));
  const angle = (2 * Math.PI * left) / 100;
  const bx = 150 + R * Math.sin(angle);
  const by = 150 - R * Math.cos(angle);
  const dash = `${(C * left) / 100} ${C}`;
  return (
    <div className="relative w-[min(17rem,78vw)] aspect-square" data-testid="todo-focus-diya" data-running={running ? '1' : '0'}>
      <svg viewBox="0 0 300 300" className="w-full h-full" role="img" aria-label={label}>
        <defs>
          <radialGradient id="djDiyaHalo" cx="0.62" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FFB347" stopOpacity="0.7" />
            <stop offset="0.45" stopColor="#FF8A1A" stopOpacity="0.25" />
            <stop offset="1" stopColor="#FF8A1A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="djDiyaBrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE9A8" />
            <stop offset="0.35" stopColor="#E0A33E" />
            <stop offset="0.7" stopColor="#9A621A" />
            <stop offset="1" stopColor="#5E3A0C" />
          </linearGradient>
          <linearGradient id="djDiyaBrassH" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7A4C12" />
            <stop offset="0.3" stopColor="#F6CF78" />
            <stop offset="0.55" stopColor="#C88A2C" />
            <stop offset="1" stopColor="#6E4410" />
          </linearGradient>
          <radialGradient id="djDiyaFlame" cx="0.5" cy="0.75" r="0.75">
            <stop offset="0" stopColor="#FFF4D0" />
            <stop offset="0.35" stopColor="#FFC94A" />
            <stop offset="0.75" stopColor="#FF7A1A" />
            <stop offset="1" stopColor="#E2470F" stopOpacity="0.2" />
          </radialGradient>
          <radialGradient id="djDiyaCore" cx="0.5" cy="0.7" r="0.6">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#FFF0B0" />
          </radialGradient>
          <radialGradient id="djDiyaPetal" cx="0.5" cy="1" r="1">
            <stop offset="0" stopColor="#F6D27A" stopOpacity="0.55" />
            <stop offset="1" stopColor="#E8B64C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="djDiyaShade" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#000000" stopOpacity="0.6" />
            <stop offset="1" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="djDiyaFlameGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FF9A2E" stopOpacity="0.6" />
            <stop offset="1" stopColor="#FF9A2E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="150" cy="150" r="128" fill="#0B1330" />
        <g className="dj-diya-m1">
          {PETALS.map(d => (
            <path
              key={d}
              d="M150 32 C162 52 162 70 150 84 C138 70 138 52 150 32 Z"
              fill="url(#djDiyaPetal)"
              stroke="#E8B64C"
              strokeOpacity="0.35"
              strokeWidth="1"
              transform={`rotate(${d} 150 150)`}
            />
          ))}
        </g>
        <g className="dj-diya-m2" opacity="0.7">
          {LOTUS.map(d => (
            <path
              key={d}
              d="M150 66 C166 84 166 100 150 112 C134 100 134 84 150 66 Z"
              fill="none"
              stroke="#F6D27A"
              strokeWidth="1.3"
              transform={`rotate(${d} 150 150)`}
            />
          ))}
          <circle cx="150" cy="150" r="96" fill="none" stroke="#E8B64C" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="2 6" />
        </g>
        <circle cx="150" cy="150" r={R} fill="none" stroke="#1F2A52" strokeWidth="10" />
        <circle cx="150" cy="150" r={R} fill="none" stroke="#FFB347" strokeOpacity="0.22" strokeWidth="17" strokeLinecap="round" strokeDasharray={dash} transform="rotate(-90 150 150)" />
        <circle data-testid="todo-focus-ring" cx="150" cy="150" r={R} fill="none" stroke="#F2C462" strokeWidth="10" strokeLinecap="round" strokeDasharray={dash} transform="rotate(-90 150 150)" style={{ transition: 'stroke-dasharray 0.5s' }} />
        {left > 0 && <circle cx={bx} cy={by} r="8" fill="#FFF1C1" stroke="#E8B64C" strokeWidth="3" />}
        <circle className="dj-diya-halo" cx="185" cy="140" r="92" fill="url(#djDiyaHalo)" />
        <ellipse cx="140" cy="232" rx="66" ry="13" fill="url(#djDiyaShade)" />
        <path d="M120 214 L160 214 L167 227 Q140 234 113 227 Z" fill="url(#djDiyaBrassH)" />
        <path d="M88 176 Q90 212 138 216 Q176 214 188 192 L210 168 Q202 163 188 171 Q172 179 138 179 Q104 179 88 176 Z" fill="url(#djDiyaBrass)" />
        <path d="M96 190 Q112 208 138 209" fill="none" stroke="#FFF4D6" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="138" cy="177" rx="50" ry="7" fill="url(#djDiyaBrassH)" />
        <ellipse cx="138" cy="178" rx="42" ry="4.4" fill="#4A2806" />
        <ellipse cx="128" cy="177" rx="14" ry="1.4" fill="#FFD98A" opacity="0.5" />
        <path d="M194 170 Q199 165 203 159" fill="none" stroke="#2A1608" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="203" cy="138" rx="44" ry="60" fill="url(#djDiyaFlameGlow)" />
        <g className="dj-diya-flame">
          <path d="M203 92 C215 116 223 138 214 152 C209 160 197 160 192 152 C183 138 191 116 203 92 Z" fill="url(#djDiyaFlame)" />
          <ellipse cx="203" cy="154" rx="6" ry="4" fill="#5B8CFF" opacity="0.55" />
          <g className="dj-diya-core">
            <path d="M203 124 C208 136 210 146 206 152 C204 155 202 155 200 152 C196 146 198 136 203 124 Z" fill="url(#djDiyaCore)" />
          </g>
        </g>
        <circle className="dj-diya-spark" cx="200" cy="100" r="1.6" fill="#FFD27A" />
        <circle className="dj-diya-spark dj-diya-spark-2" cx="208" cy="108" r="1.2" fill="#FFB347" />
        <circle className="dj-diya-spark dj-diya-spark-3" cx="196" cy="112" r="1" fill="#FFE9B0" />
      </svg>
      {children}
    </div>
  );
};
