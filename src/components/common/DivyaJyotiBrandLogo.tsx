import React from 'react';
import brandLogoUrl from '../../assets/divyajyoti-logo.jpg';
import jagannathCrestUrl from '../../assets/jagannath-srimandir-crest.jpg';
import brandLogoSmallUrl from '../../assets/small/divyajyoti-logo.jpg';
import jagannathCrestSmallUrl from '../../assets/small/jagannath-srimandir-crest.jpg';

export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'print';

interface Props {
  size?: BrandLogoSize;
  className?: string;
  /** Optional sacred Odisha Srimandir crest variant for Puri/Srimandir-specific badges */
  variant?: 'universal' | 'odisha';
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'w-6 h-6 rounded-lg',
  sm: 'w-7 h-7 rounded-xl',
  md: 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl',
  lg: 'w-11 h-11 rounded-2xl',
  print: 'w-12 h-12 rounded-full',
};

export const DivyaJyotiBrandLogo: React.FC<Props> = ({
  size = 'md',
  className = '',
  variant = 'universal',
}) => {
  // On screen it is at most 44px wide: a picture of 192px is sharp and opens at once.
  // Cards, videos and PDFs take the full one (`brandLogoUrl`).
  const src = variant === 'odisha' ? (size === 'print' ? jagannathCrestUrl : jagannathCrestSmallUrl) : size === 'print' ? brandLogoUrl : brandLogoSmallUrl;
  const alt =
    variant === 'odisha'
      ? 'Sri Jagannath Srimandir Crest'
      : 'DivyaJyoti Vedic Panchang Official Logo';
  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-cosmic-gold/60 bg-[#140927] shadow-md shadow-amber-500/20 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding="sync"
        className="w-full h-full object-cover block"
      />
    </div>
  );
};

export { brandLogoUrl, jagannathCrestUrl };
