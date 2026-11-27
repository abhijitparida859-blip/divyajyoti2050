import React, { useId } from 'react';

interface RashiEmblemProps {
  sign: string;
  size?: number;
  variant?: 'cosmic' | 'print';
  className?: string;
}

/**
 * Luxury 3D-embossed metallic gold & enamel zodiac medallion for all 12 Vedic Rashis.
 * Renders with realistic brushed-gold bevel lighting, recessed royal enamel dial,
 * degree-tick bezel, and razor-sharp vector zodiac relief across Jataka UI, Mobile,
 * A4 Print Preview, html2canvas PDF, and Native Print.
 */
export const RashiEmblem: React.FC<RashiEmblemProps> = ({
  sign,
  size = 44,
  variant = 'cosmic',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isPrint = variant === 'print';

  const strokePrimary = isPrint ? `url(#goldMetalPrint_${uid})` : `url(#goldMetal_${uid})`;
  const strokeAccent = isPrint ? '#b45309' : '#fbbf24';
  const fillSoft = isPrint ? 'rgba(180, 83, 9, 0.14)' : 'rgba(251, 191, 36, 0.18)';

  const renderSymbolPaths = () => {
    switch (sign) {
      case 'Mesha':
        // Noble Ram Head & Spiraling Horns
        return (
          <g stroke={strokePrimary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M32 34 C29 22, 16 14, 13 24 C11 31, 18 35, 22 30" />
            <path d="M32 34 C35 22, 48 14, 51 24 C53 31, 46 35, 42 30" />
            <path d="M25 32 L32 49 L39 32 C35 29, 29 29, 25 32 Z" fill={fillSoft} />
            <circle cx="32" cy="36" r="1.8" fill={strokeAccent} stroke="none" />
          </g>
        );
      case 'Vrishabha':
        // Sacred Vahan Bull with Crescent Horns & Surya Dot
        return (
          <g stroke={strokePrimary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M16 17 C16 27, 24 31, 32 31 C40 31, 48 27, 48 17" />
            <circle cx="32" cy="40" r="10.5" fill={fillSoft} />
            <circle cx="32" cy="40" r="3" stroke={strokeAccent} strokeWidth="1.9" />
            <path d="M28 45 L32 48 L36 45" />
          </g>
        );
      case 'Mithuna':
        // Sacred Celestial Twin Pillars & Star Bridge
        return (
          <g stroke={strokePrimary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M18 20 Q32 25 46 20" />
            <path d="M18 44 Q32 39 46 44" />
            <line x1="25" y1="22" x2="25" y2="42" />
            <line x1="39" y1="22" x2="39" y2="42" />
            <circle cx="25" cy="16" r="2.1" fill={strokeAccent} stroke="none" />
            <circle cx="39" cy="16" r="2.1" fill={strokeAccent} stroke="none" />
            <circle cx="32" cy="32" r="3.5" fill={fillSoft} stroke={strokeAccent} strokeWidth="1.7" />
          </g>
        );
      case 'Karka':
        // Sacred Twin Lunar Crescents & Orbital Crab Emblem
        return (
          <g stroke={strokePrimary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <circle cx="24" cy="24" r="5" fill={fillSoft} />
            <path d="M26 19 C39 18, 46 23, 48 29" />
            <circle cx="40" cy="40" r="5" fill={fillSoft} />
            <path d="M38 45 C25 46, 18 41, 16 35" />
            <circle cx="32" cy="32" r="2" fill={strokeAccent} stroke="none" />
          </g>
        );
      case 'Simha':
        // Royal Solar Lion Crest & Radiating Mane
        return (
          <g stroke={strokePrimary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <circle cx="26" cy="33" r="8.5" fill={fillSoft} />
            <path d="M26 24 C29 14, 42 15, 44 26 C46 37, 36 45, 46 47 C50 47, 51 43, 48 40" />
            <path d="M17 28 L13 24 M16 34 L11 34 M19 40 L14 44" stroke={strokeAccent} strokeWidth="1.9" />
            <circle cx="26" cy="33" r="2.3" fill={strokeAccent} stroke="none" />
          </g>
        );
      case 'Kanya':
        // Sacred Lotus Bloom & Harvest Grain Emblem
        return (
          <g stroke={strokePrimary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M32 15 C37 22, 37 31, 32 39 C27 31, 27 22, 32 15 Z" fill={fillSoft} />
            <path d="M32 39 C24 34, 17 29, 17 21 C23 23, 28 29, 32 39 Z" />
            <path d="M32 39 C40 34, 47 29, 47 21 C41 23, 36 29, 32 39 Z" />
            <path d="M22 44 Q32 49 42 44" stroke={strokeAccent} />
            <line x1="32" y1="39" x2="32" y2="50" />
          </g>
        );
      case 'Tula':
        // Balanced Golden Dharmic Justice Scales
        return (
          <g stroke={strokePrimary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <line x1="32" y1="16" x2="32" y2="46" />
            <line x1="16" y1="24" x2="48" y2="24" />
            <path d="M19 24 L14 37 L24 37 Z" fill={fillSoft} />
            <path d="M45 24 L40 37 L50 37 Z" fill={fillSoft} />
            <line x1="23" y1="46" x2="41" y2="46" stroke={strokeAccent} strokeWidth="2.6" />
            <circle cx="32" cy="18" r="2.5" fill={strokeAccent} stroke="none" />
          </g>
        );
      case 'Vrischika':
        // Stylized Celestial Scorpion Crest & Curved Stinger
        return (
          <g stroke={strokePrimary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M21 20 C24 16, 27 20, 25 25 L25 41" />
            <path d="M25 27 C27 21, 33 21, 33 27 L33 41" />
            <path d="M33 27 C35 21, 41 21, 41 27 L41 42 C41 46, 46 47, 49 43 L47 38" />
            <path d="M49 43 L52 41" stroke={strokeAccent} strokeWidth="2.3" />
            <ellipse cx="32" cy="31" rx="9" ry="5" fill={fillSoft} stroke="none" />
          </g>
        );
      case 'Dhanu':
        // Sacred Kodanda Celestial Bow & Aimed Arrow
        return (
          <g stroke={strokePrimary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M22 18 C36 22, 42 36, 30 48" stroke={strokeAccent} />
            <line x1="22" y1="18" x2="30" y2="48" strokeWidth="1.4" opacity="0.85" />
            <line x1="16" y1="45" x2="47" y2="17" strokeWidth="2.6" />
            <polyline points="39,17 47,17 47,25" fill={fillSoft} />
            <line x1="20" y1="36" x2="26" y2="42" strokeWidth="1.9" />
          </g>
        );
      case 'Makara':
        // Mythical Vedic Makara Celestial Spiral Emblem
        return (
          <g stroke={strokePrimary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M16 20 L23 41 L31 23 L37 37 C40 44, 48 43, 49 36 C50 30, 44 27, 40 31 C36 35, 42 46, 33 49" />
            <circle cx="43.5" cy="34.5" r="4" fill={fillSoft} stroke={strokeAccent} strokeWidth="1.7" />
          </g>
        );
      case 'Kumbha':
        // Sacred Overflowing Purnakumbha (Kalasha Vessel & Cosmic Waves)
        return (
          <g stroke={strokePrimary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M25 18 L39 18 L36 23 C43 26, 44 37, 37 41 L27 41 C20 37, 21 26, 28 23 Z" fill={fillSoft} />
            <path d="M18 46 Q25 43 32 46 Q39 49 46 46" stroke={strokeAccent} />
            <path d="M21 50 Q26.5 47.5 32 50 Q37.5 52.5 43 50" stroke={strokeAccent} opacity="0.85" />
            <circle cx="32" cy="14.5" r="2.1" fill={strokeAccent} stroke="none" />
          </g>
        );
      case 'Meena':
      default:
        // Twin Sacred Matsya Fish Orbiting Cosmic Bindu
        return (
          <g stroke={strokePrimary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M16 25 C21 15, 36 14, 45 22 C37 28, 25 28, 16 25 Z" fill={fillSoft} />
            <path d="M16 25 L11 20 M16 25 L11 30" stroke={strokeAccent} />
            <path d="M48 39 C43 49, 28 50, 19 42 C27 36, 39 36, 48 39 Z" fill={fillSoft} />
            <path d="M48 39 L53 34 M48 39 L53 44" stroke={strokeAccent} />
            <line x1="21" y1="32" x2="43" y2="32" stroke={strokeAccent} strokeWidth="1.6" strokeDasharray="2 2" />
            <circle cx="32" cy="32" r="2.3" fill={strokeAccent} stroke="none" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={`goldBezel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="30%" stopColor="#f59e0b" />
          <stop offset="65%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id={`goldMetal_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="45%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={`goldMetalPrint_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="50%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <radialGradient id={`enamelCosmic_${uid}`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#1e294b" />
          <stop offset="60%" stopColor="#0b1227" />
          <stop offset="100%" stopColor="#040712" />
        </radialGradient>
        <radialGradient id={`enamelPrint_${uid}`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fef3c7" />
        </radialGradient>
      </defs>

      {/* Outer Sculpted 24K Gold Coin Bezel */}
      <circle
        cx="32"
        cy="32"
        r="30.5"
        fill={isPrint ? `url(#enamelPrint_${uid})` : `url(#enamelCosmic_${uid})`}
        stroke={`url(#goldBezel_${uid})`}
        strokeWidth="2.4"
      />
      {/* Recessed Inner Engraved Astrolabe Track */}
      <circle
        cx="32"
        cy="32"
        r="26.5"
        fill="none"
        stroke={isPrint ? '#d97706' : '#fbbf24'}
        strokeWidth="0.85"
        strokeDasharray="2 2.2"
        opacity="0.72"
      />
      {/* 4 Cardinal Gold Studs */}
      <circle cx="32" cy="5.5" r="1.2" fill={strokeAccent} />
      <circle cx="58.5" cy="32" r="1.2" fill={strokeAccent} />
      <circle cx="32" cy="58.5" r="1.2" fill={strokeAccent} />
      <circle cx="5.5" cy="32" r="1.2" fill={strokeAccent} />

      {/* Subtle Embossed Relief Shadow behind Zodiac Symbol */}
      <g transform="translate(0.7, 0.9)" opacity={isPrint ? '0.18' : '0.45'}>
        {renderSymbolPaths()}
      </g>
      {renderSymbolPaths()}
    </svg>
  );
};
