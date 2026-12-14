// A small closed book, drawn with CSS: "tap here to read".
import React from 'react';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';

export const BookCover: React.FC<{ title: string; label: string }> = ({ title, label }) => (
  <span aria-hidden="true" className="relative block h-32 w-24 shrink-0">
    {/* page edges */}
    <span className="absolute inset-y-1 right-0 w-3 rounded-r-sm bg-gradient-to-r from-amber-100 to-amber-300" />
    <span
      className="absolute inset-y-0 left-0 right-1.5 flex flex-col items-center justify-between overflow-hidden rounded-l-sm rounded-r-md border border-amber-400/70 px-1.5 py-2 text-center shadow-lg"
      style={{ background: 'linear-gradient(90deg, rgb(0 0 0 / 0.35) 0 5%, transparent 12%), linear-gradient(160deg, #7c1d18, #9a2a16 60%, #b45309)' }}
    >
      <span className="text-xs font-bold text-amber-200">{label}</span>
      <img src={brandLogoUrl} alt="" className="h-10 w-10 rounded-full border border-amber-300" />
      <span className="line-clamp-2 w-full text-[0.6875rem] font-semibold leading-tight text-amber-50">{title}</span>
    </span>
  </span>
);
