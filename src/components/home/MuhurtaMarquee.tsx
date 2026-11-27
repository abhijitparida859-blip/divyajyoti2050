// ============================================================================
//  AAJ KA MUHURTA MARQUEE — live scrolling strip of today's key timings
//  Abhijit • Rahu Kaal • Amrita • Brahma Muhurta — GPU-composited zero-lag.
// ============================================================================
import React from 'react';

interface Item { emoji: string; label: string; time: string; good: boolean; }

export const MuhurtaMarquee: React.FC<{
  items: Item[];
  title: string;
}> = React.memo(({ items, title }) => {
  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-400/25 bg-[#090c1f]/95">
      <div className="flex items-center gap-2 border-b border-amber-400/15 px-3 py-1.5">
        <span className="relative flex h-2 w-2">
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
        </span>
        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-200">{title}</span>
      </div>
      <div className="relative overflow-hidden py-2">
        <div
          className="flex w-max animate-cosmic-marquee gap-3 px-3"
          style={{ willChange: 'transform' }}
        >
          {row.map((m, i) => (
            <span
              key={i}
              className={`whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold ${
                m.good
                  ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-950/60 text-rose-200'
              }`}
            >
              {m.emoji} {m.label} • <span className="font-mono">{m.time}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
});
