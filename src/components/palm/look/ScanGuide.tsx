// The picture over the camera of the palm scan, in the three looks of the page: the outline of a real hand
// (handOutline.ts, from the app's own hand model), everything outside it quiet, and the lines that were really
// found in the photo. Only plain SVG without blur: it lies still over a running video.
import React, { useId, useMemo } from 'react';
import type { PalmLook } from '../../../core/palm/palmLook';
import type { PalmHand } from '../palmReading';
import type { RekhaKey } from '../palmShastra1';
import { LINE_INK } from './FlatHand';
import { HAND_OUTLINE } from './handOutline';

export type ScanTone = 'idle' | 'ok' | 'done';

const XS = HAND_OUTLINE.map(p => p[0]);
const YS = HAND_OUTLINE.map(p => p[1]);
const M = { x0: Math.min(...XS), x1: Math.max(...XS), y0: Math.min(...YS), y1: Math.max(...YS) };

/** Free room round the hand in px: the top bar lies over the camera, except in the old book. */
const ROOM: Record<PalmLook, { side: number; top: number; bottom: number }> = {
  dweep: { side: 20, top: 66, bottom: 24 },
  graha: { side: 20, top: 66, bottom: 24 },
  pothi: { side: 10, top: 14, bottom: 26 },
};

/** The outline laid into a view of w x h px: as large as fits, in the middle of the free room. */
export function placeHand(w: number, h: number, hand: PalmHand, look: PalmLook): [number, number][] {
  const r = ROOM[look];
  const unit = Math.max(20, Math.min((w - 2 * r.side) / (M.x1 - M.x0), (h - r.top - r.bottom) / (M.y1 - M.y0)));
  const cy = (r.top + h - r.bottom) / 2;
  const flip = hand === 'left' ? -1 : 1;
  return HAND_OUTLINE.map(([x, y]) => [w / 2 + flip * (x - (M.x0 + M.x1) / 2) * unit, cy - (y - (M.y0 + M.y1) / 2) * unit]);
}

export const outlinePath = (p: readonly (readonly [number, number])[]): string => `${p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}Z`;

const SHADE: Record<PalmLook, string> = { dweep: 'rgb(4 34 60 / 0.62)', graha: 'rgb(13 11 52 / 0.64)', pothi: 'rgb(74 26 10 / 0.46)' };
const EDGE: Record<PalmLook, Record<ScanTone, string>> = {
  dweep: { idle: '#ffffff', ok: '#8df3ff', done: '#7df0ac' },
  graha: { idle: '#ffffff', ok: '#ffd98a', done: '#7df0ac' },
  pothi: { idle: '#fffaf0', ok: '#ffd77e', done: '#8be8a6' },
};
const GLOW: Record<PalmLook, string> = { dweep: '#29c9e6', graha: '#b9a4ff', pothi: '#ffb648' };

export const ScanGuide: React.FC<{ look: PalmLook; tone: ScanTone; w: number; h: number; outline: [number, number][] }> = ({ look, tone, w, h, outline }) => {
  const id = useId().replace(/:/g, '');
  const d = useMemo(() => outlinePath(outline), [outline]);
  const beyond = `M0 0H${w}V${h}H0Z${d}`;
  const stars = useMemo(
    () => (look === 'graha' ? Array.from({ length: Math.min(90, Math.round((w * h) / 4200)) }, (_, i) => [(i * 73.7) % w, (i * 131.3) % h, 0.6 + (i % 3) * 0.5, 0.35 + (i % 4) * 0.15]) : []),
    [look, w, h]
  );
  const glow = tone === 'done' ? EDGE[look].done : GLOW[look];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-testid="palm-scan-outline" data-tone={tone}>
      <defs>
        <clipPath id={`b${id}`}>
          <path d={beyond} clipRule="evenodd" />
        </clipPath>
      </defs>
      <path d={beyond} fillRule="evenodd" fill={SHADE[look]} />
      <g clipPath={`url(#b${id})`} fill="none" strokeLinejoin="round">
        {stars.map(([x, y, r, o], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={o} />
        ))}
        {look === 'graha' && (
          <>
            <ellipse cx={w / 2} cy={h / 2} rx={w * 0.55} ry={h * 0.47} stroke="#ffd98a" strokeOpacity="0.3" strokeDasharray="2 7" />
            <ellipse cx={w / 2} cy={h / 2} rx={w * 0.46} ry={h * 0.52} stroke="#b9a4ff" strokeOpacity="0.28" />
          </>
        )}
        {look === 'dweep' && [62, 40, 20].map((s, i) => <path key={s} d={d} stroke="#9ff1ff" strokeWidth={s} opacity={[0.07, 0.09, 0.13][i]} />)}
        {tone !== 'idle' && [22, 13].map((s, i) => <path key={s} d={d} stroke={glow} strokeWidth={s} opacity={[0.22, 0.34][i]} />)}
      </g>
      <path d={d} fill="none" stroke="rgb(0 0 0 / 0.4)" strokeWidth="6" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={EDGE[look][tone]} strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
};

export interface FoundLine {
  key: RekhaKey;
  /** Shares of the photo, 0..1. */
  path: [number, number][];
}

/** The lines the photo really showed, on the photo itself. `whole`: the photo is shown whole (gallery), else it fills the view. */
export const FoundLines: React.FC<{ look: PalmLook; lines: FoundLine[]; photoW: number; photoH: number; whole: boolean }> = ({ look, lines, photoW, photoH, whole }) => (
  <svg viewBox={`0 0 ${photoW} ${photoH}`} preserveAspectRatio={`xMidYMid ${whole ? 'meet' : 'slice'}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-testid="palm-scan-lines">
    {lines.map(({ key, path }, i) => {
      const d = path.map(([x, y], n) => `${n ? 'L' : 'M'}${(x * photoW).toFixed(1)} ${(y * photoH).toFixed(1)}`).join('');
      const ink = look === 'pothi' ? '#b3261a' : LINE_INK[key];
      return (
        <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" className="dj-scan-found" style={{ animationDelay: `${i * 90}ms` }}>
          <path d={d} stroke={look === 'pothi' ? '#fff0cc' : '#0b1020'} strokeOpacity={look === 'pothi' ? 0.85 : 0.35} strokeWidth="8" vectorEffect="non-scaling-stroke" />
          <path d={d} stroke={ink} strokeWidth="4" vectorEffect="non-scaling-stroke" />
        </g>
      );
    })}
  </svg>
);
