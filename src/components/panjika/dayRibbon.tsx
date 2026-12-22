// ============================================================================
//  DAY RIBBON — the day (or the night) on one line, with the good and bad times and where we are now.
//  Same Choghadiya slots, Rahu Kaal and Yamagandam as the Now card, so both always say the same:
//  green = Amrit / Shubh / Labh outside Rahu Kaal and Yamagandam, red = Rahu Kaal and Yamagandam,
//  pale red = Udveg / Rog / Kaal, grey = Chal.
// ============================================================================
import React from 'react';
import { CHOGHADIYA_QUALITY, type ChoghadiyaClockSlot } from '../home/choghadiyaClock';

export type RibbonTone = 'good' | 'plain' | 'weak' | 'avoid';
export interface RibbonPart {
  from: number;
  to: number;
  tone: RibbonTone;
}
export interface AvoidSpan {
  from: number;
  to: number;
}

const MIN = 60000;

/** Slots cut at Rahu Kaal and Yamagandam; neighbours of the same tone become one part. Times in epoch ms. */
export function buildRibbonParts(slots: readonly Pick<ChoghadiyaClockSlot, 'name' | 'start' | 'end'>[], avoid: readonly AvoidSpan[]): RibbonPart[] {
  const out: RibbonPart[] = [];
  const add = (from: number, to: number, tone: RibbonTone) => {
    // Rahu Kaal is rounded on its own: a rest of a minute or two is no part of the day
    if (to - from < 3 * MIN) return;
    const before = out[out.length - 1];
    if (before && before.tone === tone && from - before.to < 3 * MIN) before.to = to;
    else out.push({ from, to, tone });
  };
  const spans = [...avoid].sort((a, b) => a.from - b.from);
  for (const s of slots) {
    const q = CHOGHADIYA_QUALITY[s.name];
    const tone: RibbonTone = q === 'good' ? 'good' : q === 'bad' ? 'weak' : 'plain';
    let at = s.start.getTime();
    const end = s.end.getTime();
    for (const a of spans) {
      if (a.to <= at || a.from >= end) continue;
      if (a.from > at) add(at, a.from, tone);
      add(Math.max(at, a.from), Math.min(end, a.to), 'avoid');
      at = Math.min(end, a.to);
    }
    if (at < end) add(at, end, tone);
  }
  return out;
}

/** The part running now, and the next good one. */
export function ribbonNow(parts: readonly RibbonPart[], now: number): { part?: RibbonPart; nextGood?: RibbonPart } {
  const part = parts.find((x) => now >= x.from && now < x.to) ?? parts.find((x) => x.from > now && x.from - now < 3 * MIN);
  return { part, nextGood: parts.find((x) => x.tone === 'good' && x.from > now && x !== part) };
}

const TONE: Record<RibbonTone, string> = {
  good: 'bg-dj-good',
  avoid: 'bg-dj-bad',
  weak: 'bg-dj-bad/30',
  plain: 'bg-transparent',
};

interface Props {
  parts: readonly RibbonPart[];
  /** Left out on another date: there is no "now". */
  now?: number;
  night: boolean;
}

export const DayRibbon: React.FC<Props> = ({ parts, now, night }) => {
  if (!parts.length) return null;
  const from = parts[0].from;
  const span = parts[parts.length - 1].to - from;
  const at = (t: number) => `${Math.max(0, Math.min(100, ((t - from) / span) * 100)).toFixed(2)}%`;
  return (
    <span data-testid="panjika-day-ribbon" aria-hidden="true" className="relative block py-1.5">
      <span className="relative block h-3.5 overflow-hidden rounded-full bg-dj-muted/25">
        {parts.map((x) => (
          <span key={x.from} data-tone={x.tone} className={`absolute inset-y-0 ${TONE[x.tone]}`} style={{ left: at(x.from), width: `${((x.to - x.from) / span) * 100}%` }} />
        ))}
        <span className="absolute inset-0 bg-gradient-to-b from-white/35 to-transparent to-60%" />
      </span>
      {now !== undefined && (
        <span
          data-testid="panjika-day-marker"
          className={`absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white shadow-[0_2px_8px_rgba(0,0,0,0.4)] ${
            night ? 'bg-[radial-gradient(circle_at_35%_30%,#fff,#cfd6f5_60%,#8e9ad0)]' : 'bg-[radial-gradient(circle_at_35%_30%,#fffbe0,#ffc93d_55%,#f08a12)]'
          }`}
          style={{ left: `clamp(0.875rem, ${at(now)}, calc(100% - 0.875rem))` }}
        />
      )}
    </span>
  );
};
