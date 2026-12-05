// ============================================================================
//  TWINKLE STARS — three tiny sparkles that sit in the empty space next to a card title
//  • Purely decorative (aria-hidden), sized in em so they follow the user's text size
//  • Colour comes from --dj-star (soft gold-white in dark themes, gold in light themes)
//  • Animation lives in index.css (.dj-twinkle) and stops for reduced motion, 3D "Lite"
//    and low-end phones (html[data-dj-motion='calm']) to save battery
// ============================================================================
import React from 'react';

/** Four-point sparkle in a 24×24 box. */
const SPARKLE_PATH =
  'M12 0C12.9 6.6 17.4 11.1 24 12C17.4 12.9 12.9 17.4 12 24C11.1 17.4 6.6 12.9 0 12C6.6 11.1 11.1 6.6 12 0Z';

const CLUSTER: ReadonlyArray<{ size: number; top: number; dur: number; delay: number }> = [
  { size: 0.72, top: -0.3, dur: 3.4, delay: 0 },
  { size: 0.44, top: 0.28, dur: 2.7, delay: 1.2 },
  { size: 0.56, top: -0.5, dur: 3.9, delay: 2.1 },
];

export interface TwinkleStarsProps {
  /** Different seeds start the twinkle at different moments, so cards do not blink in sync. */
  seed?: number;
  className?: string;
}

export const TwinkleStars: React.FC<TwinkleStarsProps> = ({ seed = 0, className = '' }) => {
  const offset = (Math.abs(seed) * 0.53) % 2.4;
  return (
    <span
      aria-hidden="true"
      data-dj-decor="twinkle"
      className={`inline-flex shrink-0 items-center gap-[0.18em] align-middle ${className}`}
    >
      {CLUSTER.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          focusable="false"
          className="dj-twinkle"
          style={{
            width: `${s.size}em`,
            height: `${s.size}em`,
            top: `${s.top}em`,
            animationDuration: `${s.dur}s`,
            animationDelay: `${(s.delay + offset).toFixed(2)}s`,
          }}
        >
          <path d={SPARKLE_PATH} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
};
