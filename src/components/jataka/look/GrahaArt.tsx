// Drawings of the nine grahas shared by the three Kundali looks:
//  • GrahaGlobe: the real planet as a ball (textures of public/textures); Rahu as an eclipse, Ketu as a comet.
//  • GrahaGem: the gem of the graha in a gold setting.
// Both are SVG groups to be placed in any <svg>; <GrahaIcon> is a small picture of its own.
// They only show which graha is meant: no size or distance here is to scale.
import React from 'react';
import type { PlanetName } from '../../../types/jataka';

const TEXTURE: Partial<Record<PlanetName, string>> = {
  Surya: 'sun',
  Chandra: 'moon_1024',
  Mangala: 'mars',
  Budha: 'mercury',
  Guru: 'jupiter',
  Shukra: 'venus',
  Shani: 'saturn',
};

/** Light and dark tone of each gem: ruby, pearl, coral, emerald, yellow sapphire, diamond, blue sapphire, hessonite, cat's eye. */
const GEM_TONES: Record<PlanetName, [string, string]> = {
  Surya: ['#ff5d73', '#8f0d2a'],
  Chandra: ['#fffdf4', '#cfc6b4'],
  Mangala: ['#ff8a66', '#b52a14'],
  Budha: ['#4fe19a', '#0b6b3f'],
  Guru: ['#ffe27a', '#c48a0a'],
  Shukra: ['#ffffff', '#9cc4dd'],
  Shani: ['#6ea0ff', '#12307f'],
  Rahu: ['#e2904a', '#7a3a10'],
  Ketu: ['#d9d58c', '#77732a'],
};
/** Pearl, coral and cat's eye are cut round, the others with facets. */
const ROUND_GEMS: readonly PlanetName[] = ['Chandra', 'Mangala', 'Ketu'];

interface ArtProps {
  planet: PlanetName;
  x: number;
  y: number;
  r: number;
}

/** An id that is safe inside url(#…). */
function useArtId(): string {
  return `dj-graha-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
}

const Ball: React.FC<ArtProps & { id: string }> = ({ planet, x, y, r, id }) => (
  <>
    <clipPath id={`${id}-clip`}>
      <circle cx={x} cy={y} r={r} />
    </clipPath>
    <image
      href={`/textures/${TEXTURE[planet]}.jpg`}
      x={x - r * 1.6}
      y={y - r * 1.02}
      width={r * 4.08}
      height={r * 2.04}
      preserveAspectRatio="none"
      clipPath={`url(#${id}-clip)`}
      style={planet === 'Chandra' ? { filter: 'brightness(1.75) contrast(1.05)' } : planet === 'Budha' ? { filter: 'sepia(.55) brightness(1.1)' } : undefined}
    />
    {planet !== 'Surya' && (
      <>
        <radialGradient id={`${id}-shade`} cx=".32" cy=".3" r=".78">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".78" />
        </radialGradient>
        <circle cx={x} cy={y} r={r + 0.3} fill={`url(#${id}-shade)`} />
      </>
    )}
  </>
);

/** Outline of the unlit part of the Moon; `phase` = Moon minus Sun, 0-360 (lit on the right while it grows). */
export function moonShadow(x: number, y: number, r: number, phase: number): string {
  const e = ((phase % 360) + 360) % 360;
  const grows = e < 180;
  const rx = Math.abs(Math.cos((e * Math.PI) / 180)) * r;
  // Less than half lit: the edge bulges into the lit side
  const small = e < 90 || e > 270;
  const dark = grows ? 0 : 1;
  return `M${x} ${y - r}A${r} ${r} 0 0 ${dark} ${x} ${y + r}A${rx} ${r} 0 0 ${small ? dark : 1 - dark} ${x} ${y - r}z`;
}

/** The graha as a ball. The glow of the Sun reaches 3 r, the ring of Shani and the tail of Ketu about 3 r. */
export const GrahaGlobe: React.FC<ArtProps & { glow?: boolean; /** Moon only: Moon minus Sun in degrees, to show its phase. */ phase?: number }> = ({ planet, x, y, r, glow = true, phase }) => {
  const id = useArtId();
  if (planet === 'Rahu') {
    return (
      <g data-graha-art="Rahu">
        <radialGradient id={`${id}-glow`}>
          <stop offset=".5" stopColor="#ffcf8a" stopOpacity=".8" />
          <stop offset="1" stopColor="#ff9d45" stopOpacity="0" />
        </radialGradient>
        <circle cx={x} cy={y} r={r * 1.5} fill={`url(#${id}-glow)`} />
        <circle cx={x} cy={y} r={r * 0.92} fill="#0b0a16" stroke="#ffd9a0" strokeWidth={1.3} />
      </g>
    );
  }
  if (planet === 'Ketu') {
    return (
      <g data-graha-art="Ketu">
        <path
          d={`M${x} ${y - r * 0.7}q${r * 2.6} ${-r * 1.2} ${r * 3.4} ${-r * 2.2}q${-r * 1.2} ${r * 2.2} ${-r * 3.2} ${r * 3.4}z`}
          fill="#c9b6ff"
          opacity={0.45}
        />
        <circle cx={x} cy={y} r={r * 0.85} fill="#cbb8ff" />
        <circle cx={x - r * 0.2} cy={y - r * 0.2} r={r * 0.45} fill="#fff" />
      </g>
    );
  }
  if (planet === 'Shani') {
    const half = (sweep: 0 | 1) => `M${x - r * 1.85} ${y}a${r * 1.85} ${r * 0.55} 0 0 ${sweep} ${r * 3.7} 0`;
    return (
      <g data-graha-art="Shani" transform={`rotate(-18 ${x} ${y})`}>
        <path d={half(1)} fill="none" stroke="#d9c28a" strokeWidth={r * 0.3} opacity={0.75} />
        <Ball planet={planet} x={x} y={y} r={r} id={id} />
        <path d={half(0)} fill="none" stroke="#f3e2b4" strokeWidth={r * 0.3} />
      </g>
    );
  }
  return (
    <g data-graha-art={planet}>
      {planet === 'Surya' && glow && (
        <>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0" stopColor="#fff3c4" stopOpacity=".95" />
            <stop offset=".4" stopColor="#ffd257" stopOpacity=".5" />
            <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
          </radialGradient>
          <circle cx={x} cy={y} r={r * 3} fill={`url(#${id}-glow)`} />
        </>
      )}
      <Ball planet={planet} x={x} y={y} r={planet === 'Surya' ? r * 1.15 : r} id={id} />
      {planet === 'Chandra' && phase !== undefined && <path d={moonShadow(x, y, r + 0.3, phase)} fill="#0b1030" opacity={0.78} />}
    </g>
  );
};

const FACET_LIGHT = [0.05, 0.02, 0.1, 0.28, 0.5, 0.42, 0.2, 0.08];

/** The gem of the graha in a gold setting; the setting reaches about 5 units beyond r. */
export const GrahaGem: React.FC<ArtProps> = ({ planet, x, y, r }) => {
  const id = useArtId();
  const [light, dark] = GEM_TONES[planet];
  const corner = (i: number, k: number): string => {
    const t = ((i * 45 + 22.5) * Math.PI) / 180;
    return `${(x + r * k * Math.cos(t)).toFixed(2)},${(y + r * k * Math.sin(t)).toFixed(2)}`;
  };
  const eight = (k: number) => FACET_LIGHT.map((_, i) => corner(i, k)).join(' ');
  return (
    <g data-graha-gem={planet}>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff2b8" />
        <stop offset=".35" stopColor="#e5b04a" />
        <stop offset=".6" stopColor="#a8691a" />
        <stop offset="1" stopColor="#f7dc8d" />
      </linearGradient>
      <radialGradient id={`${id}-gem`} cx=".35" cy=".3" r=".9">
        <stop offset="0" stopColor={light} />
        <stop offset="1" stopColor={dark} />
      </radialGradient>
      <circle cx={x} cy={y} r={r + 3.4} fill={`url(#${id}-gold)`} />
      <circle cx={x} cy={y} r={r + 1.2} fill="#2a1206" />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i * Math.PI) / 6;
        return <circle key={i} cx={x + (r + 3.6) * Math.cos(t)} cy={y + (r + 3.6) * Math.sin(t)} r={1.3} fill="#fff0bd" />;
      })}
      {ROUND_GEMS.includes(planet) ? (
        <>
          <circle cx={x} cy={y} r={r} fill={`url(#${id}-gem)`} />
          <ellipse cx={x - r * 0.3} cy={y - r * 0.38} rx={r * 0.36} ry={r * 0.22} fill="#fff" opacity={0.85} />
          {planet === 'Ketu' && <path d={`M${x - r * 0.75} ${y + r * 0.4}L${x + r * 0.7} ${y - r * 0.5}`} stroke="#fffbe0" strokeWidth={2} opacity={0.8} />}
        </>
      ) : (
        <>
          <polygon points={eight(1)} fill={`url(#${id}-gem)`} />
          {FACET_LIGHT.map((a, i) => (
            <polygon key={i} points={`${corner(i, 1)} ${corner(i + 1, 1)} ${corner(i + 1, 0.55)} ${corner(i, 0.55)}`} fill="#fff" fillOpacity={a} stroke="#fff" strokeOpacity={0.35} strokeWidth={0.4} />
          ))}
          <polygon points={eight(0.55)} fill="#fff" opacity={0.2} />
          <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.13} fill="#fff" />
        </>
      )}
    </g>
  );
};

/** One graha as a small picture beside its name (the name says what it is, so it is hidden from readers). */
export const GrahaIcon: React.FC<{ planet: PlanetName; size?: number; as?: 'globe' | 'gem'; className?: string }> = ({ planet, size = 32, as = 'globe', className }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden="true">
    {as === 'gem' ? (
      <GrahaGem planet={planet} x={20} y={20} r={14} />
    ) : (
      // Kept inside the box: no glow that would be cut square, a smaller ball where a ring or tail stands out
      <GrahaGlobe planet={planet} x={planet === 'Ketu' ? 14 : 20} y={planet === 'Ketu' ? 26 : 20} r={planet === 'Shani' ? 9.5 : planet === 'Ketu' ? 8 : planet === 'Rahu' ? 13 : 15} glow={false} />
    )}
  </svg>
);
