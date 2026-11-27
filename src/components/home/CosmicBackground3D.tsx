// ============================================================================
//  COSMIC 3D BACKGROUND — Ultra-Smooth High-Hz (120–365Hz) Starry Celestial Sky
//  Zero expensive blur-[120px] DOM animations or 90-node twinkle repaints!
//  Pure GPU-free radial nebula washes + crisp static SVG constellation sky.
// ============================================================================
import React, { useMemo } from 'react';

interface Star {
  cx: number;
  cy: number;
  r: number;
  op: number;
  gold: boolean;
}

export const CosmicBackground3D: React.FC = React.memo(() => {
  const stars = useMemo<Star[]>(() => {
    const arr: Star[] = [];
    let seed = 42;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 85; i++) {
      arr.push({
        cx: Math.round(rnd() * 1440),
        cy: Math.round(rnd() * 900),
        r: rnd() < 0.8 ? 0.7 + rnd() * 0.7 : 1.3 + rnd() * 0.8,
        op: 0.35 + rnd() * 0.55,
        gold: rnd() > 0.72,
      });
    }
    return arr;
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
      aria-hidden="true"
    >
      {/* Pure CSS multi-stop nebula gradients (ZERO runtime filter: blur() cost!) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(45, 29, 108, 0.55) 0%, transparent 65%), radial-gradient(circle 420px at 8% 12%, rgba(162, 28, 175, 0.12) 0%, transparent 72%), radial-gradient(circle 400px at 92% 38%, rgba(245, 158, 11, 0.09) 0%, transparent 72%), radial-gradient(circle 480px at 30% 96%, rgba(67, 56, 202, 0.13) 0%, transparent 72%), linear-gradient(180deg, #060714 0%, #040612 60%, #02030a 100%)',
        }}
      />

      {/* Crisp single-layer SVG starfield (1 GPU texture instead of 90 animated DOM nodes) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-90"
      >
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.cx}
            cy={s.cy}
            r={s.r}
            fill={s.gold ? '#FDE68A' : '#E0F2FE'}
            opacity={s.op}
          />
        ))}
      </svg>

      {/* Subtle Sacred Celestial Mandala Geometry (static crisp gold filigree — zero repaint cost) */}
      <div className="absolute left-1/2 top-[-24rem] -translate-x-1/2 w-[48rem] h-[48rem] opacity-[0.12]">
        <svg viewBox="0 0 200 200" className="w-full h-full">
          <circle cx="100" cy="100" r="96" fill="none" stroke="#FFD700" strokeWidth="0.6" strokeDasharray="4 6" />
          <circle cx="100" cy="100" r="78" fill="none" stroke="#FF6F00" strokeWidth="0.5" strokeDasharray="2 5" />
          <circle cx="100" cy="100" r="60" fill="none" stroke="#A855F7" strokeWidth="0.5" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={100 + 60 * Math.cos(a)}
                y1={100 + 60 * Math.sin(a)}
                x2={100 + 96 * Math.cos(a)}
                y2={100 + 96 * Math.sin(a)}
                stroke="#FFD700"
                strokeWidth="0.4"
                opacity="0.7"
              />
            );
          })}
        </svg>
      </div>

      {/* Warm horizon aura */}
      <div
        className="absolute bottom-0 inset-x-0 h-52"
        style={{
          background: 'radial-gradient(ellipse at 50% 120%, rgba(255, 111, 0, 0.14), transparent 70%)',
        }}
      />
    </div>
  );
});
