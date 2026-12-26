// The hand as a drawing: engraved with red ink lines and labels in the margins (look "Samudrik Pothi"), and in
// glass for the other looks on a phone without WebGL. The same places as the 3D pictures (palmGeometry.ts).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../../../localization/i18n';
import type { ParvatKey, RekhaKey } from '../palmShastra1';
import { evenPath, LINE_PATH, lineParts, MOUNT_AT } from '../palmGeometry';
import { drawnLine, LENGTH_LABEL, LEVEL_LABEL, lineField, mountLevel, PARVAT_KEYS, REKHA_KEYS, VISIBLE_LABEL, type PalmHand, type PalmReading } from '../palmReading';
import { LINE_NAME, MOUNT_NAME, pick } from '../palmSources';
import type { PalmFocus, StageView } from './stage';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const K = 480;
const at = ([x, y]: readonly [number, number]) => [(x + 0.9) * K, (1.2 - y) * K] as const;
const way = (p: (readonly [number, number])[]) => p.map((q, i) => `${i ? 'L' : 'M'}${at(q).map((v) => v.toFixed(1)).join(' ')}`).join('');
export const LINE_RUN = Object.fromEntries(REKHA_KEYS.map((k) => [k, evenPath(LINE_PATH[k], 60)])) as Record<RekhaKey, [number, number][]>;
/** Width of the ink of a line, in px of the 864 px drawing: main lines wider, a faint one thin, by its depth. */
export const inkWidth = (k: RekhaKey, o: { visible: string; depth?: string }): number =>
  (k === 'ayu' || k === 'buddhi' || k === 'hridaya' ? 7.5 : 5.5) * (o.visible === 'faint' ? 0.5 : 1) * (o.depth === 'deep' ? 1.3 : o.depth === 'shallow' ? 0.7 : 1);
export const LINE_INK: Record<RekhaKey, string> = { ayu: '#ffc94d', buddhi: '#5ff0b0', hridaya: '#ff7fa6', bhagya: '#62c8ff', surya: '#ffe27a', vivaha: '#ff9fc0', swasthya: '#6fe6ee' };

export interface MarginLabel {
  key: string;
  focus: PalmFocus;
  name: string;
  says: string;
  /** The point on the hand and the middle of the label's near edge, in units of the hand (after mirroring). */
  from: readonly [number, number];
  to: readonly [number, number];
  side: 'l' | 'r';
}

/** Free places beside a right hand: [near edge, height]. The little finger is on the left, the thumb on the right. */
const SLOTS = {
  l: [[-0.7, 1.04], [-0.7, 0.8], [-0.62, -0.4], [-0.57, -0.63], [-0.52, -0.86], [-0.52, -1.09]],
  r: [[0.36, 0.95], [0.36, 0.71], [0.36, 0.47], [0.6, -0.42], [0.46, -0.65], [0.4, -0.88], [0.4, -1.11]],
} as const;

/** Labels in the free margins: every one on the side of its point, in the order of the points, so that few pointers cross. */
export function marginLabels(r: PalmReading, lang: Language): MarginLabel[] {
  const flip = r.hand === 'left' ? -1 : 1;
  const all = [
    ...REKHA_KEYS.map((k) => {
      const v = lineField(r, k, 'visible');
      if (!v || v === 'absent') return null;
      const len = lineField(r, k, 'length');
      const p = LINE_RUN[k][k === 'ayu' ? 38 : k === 'hridaya' ? 14 : k === 'buddhi' ? 40 : k === 'vivaha' ? 6 : 26];
      return { key: `line-${k}`, focus: { type: 'line', k } as PalmFocus, name: pick(lang, LINE_NAME[k]), says: [VISIBLE_LABEL[v], ...(len ? [LENGTH_LABEL[len]] : [])].map((t) => pick(lang, t)).join(', '), p };
    }),
    ...PARVAT_KEYS.map((k) => {
      const v = mountLevel(r, k);
      return v ? { key: `mount-${k}`, focus: { type: 'mount', k } as PalmFocus, name: pick(lang, MOUNT_NAME[k]).replace(/ (पर्वत|ପର୍ବତ|mount)$/, ''), says: pick(lang, LEVEL_LABEL[v]), p: [MOUNT_AT[k].x, MOUNT_AT[k].y] as [number, number] } : null;
    }),
  ].filter((x): x is NonNullable<typeof x> => !!x);
  const out: MarginLabel[] = [];
  // the points from left to right; the right side has one place more, and none is left without a place while there is room
  all.sort((a, b) => a.p[0] - b.p[0]);
  const left = Math.min(SLOTS.l.length, Math.max(all.length - SLOTS.r.length, all.filter((x) => x.p[0] < -0.16).length));
  for (const side of ['l', 'r'] as const) {
    const mine = (side === 'l' ? all.slice(0, left) : all.slice(left)).slice(0, SLOTS[side].length);
    mine.sort((a, b) => b.p[1] - a.p[1]);
    let best: number[] = [];
    let cost = Infinity;
    const slots = SLOTS[side];
    for (let m = 0; m < 1 << slots.length; m++) {
      const pick_ = slots.map((_, i) => i).filter((i) => m & (1 << i));
      if (pick_.length !== mine.length) continue;
      const c = pick_.reduce((s, i, n) => s + Math.abs(slots[i][1] - mine[n].p[1]), 0);
      if (c < cost) {
        cost = c;
        best = pick_;
      }
    }
    mine.forEach((x, n) => {
      const real = (side === 'l') === (flip === 1) ? 'l' : 'r';
      out.push({ key: x.key, focus: x.focus, name: x.name, says: x.says, side: real, from: [x.p[0] * flip, x.p[1]], to: [slots[best[n]][0] * flip, slots[best[n]][1]] });
    });
  }
  return out;
}

export interface FlatHandProps {
  language: Language;
  ink: 'etch' | 'glass';
  reading: PalmReading | null;
  hand: PalmHand;
  view: StageView;
  /** Names in the margins with a line to their place. */
  labels?: boolean;
  onTap?: (f: PalmFocus) => void;
}

export const FlatHand: React.FC<FlatHandProps> = ({ language, ink, reading, hand, view, labels, onTap }) => {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 360, h: 420 });
  useLayout(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => el.clientWidth > 1 && setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const flip = hand === 'left' ? -1 : 1;
  const { focus, top, bottom } = view;
  const [cx, cy, sw, sh] = useMemo(() => {
    if (focus.type === 'mount') return [MOUNT_AT[focus.k].x, MOUNT_AT[focus.k].y, 0.8, 0.52];
    if (focus.type === 'line') {
      const xs = LINE_RUN[focus.k].map((q) => q[0]);
      const ys = LINE_RUN[focus.k].map((q) => q[1]);
      const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      return [(a + b) / 2, (c + d) / 2, Math.max(0.6, (b - a) * 1.25), Math.max(0.36, (d - c) * 1.12)];
    }
    return [labels ? -0.02 : 0, 0.02, labels ? 2.2 : 1.7, labels ? 2.4 : 2.24];
  }, [focus, labels]);
  const free = Math.max(60, size.h - top - bottom);
  const s = Math.min(size.w / sw, free / sh) / K;
  const mid = at([cx, cy]);
  // px of the drawing to px of the box; a left hand is the mirror picture
  const place = `translate(${(size.w / 2 - mid[0] * s * flip).toFixed(1)}px, ${(top + free / 2 - mid[1] * s).toFixed(1)}px) scale(${(s * flip).toFixed(4)}, ${s.toFixed(4)})`;
  const toBox = ([x, y]: readonly [number, number]): [number, number] => [size.w / 2 + (x - cx * flip) * K * s, top + free / 2 + (cy - y) * K * s];
  const lines = REKHA_KEYS.map((k) => {
    const o = reading ? drawnLine(reading, k) : { visible: k === 'ayu' || k === 'buddhi' || k === 'hridaya' ? ('clear' as const) : ('absent' as const) };
    return { k, o, parts: lineParts(o) };
  });
  const etch = ink === 'etch';
  // Labels stand 0.23 of a hand unit apart: two rows of letters never grow taller than that
  const letter = `min(0.8125rem, ${((0.225 * K * s) / 2.2).toFixed(1)}px)`;
  const margin = labels && reading ? marginLabels(reading, language) : [];
  const picked = (k: RekhaKey) => focus.type === 'line' && focus.k === k;
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden" data-hand={hand}>
      <svg width={size.w} height={size.h} className="block" aria-hidden="true">
        <g className="dj-palm-fly" style={{ transform: place, transformOrigin: '0 0' }}>
          <image href={`/textures/palm/${ink}.webp`} width="864" height="1152" />
          {lines.map(({ k, o, parts }) => {
            const wide = inkWidth(k, o);
            const dim = focus.type === 'all' || picked(k) ? 1 : 0.4;
            const run = LINE_RUN[k];
            return (
              <g key={k} opacity={dim}>
                {parts.map(([a, b]) => {
                  const d = way(run.slice(Math.round(a * 59), Math.round(b * 59) + 1));
                  return (
                    <React.Fragment key={a}>
                      <path d={d} fill="none" stroke={etch ? '#f6e2b4' : LINE_INK[k]} strokeWidth={wide + (etch ? 7 : 16)} strokeLinecap="round" opacity={etch ? 0.8 : 0.28} />
                      <path d={d} fill="none" stroke={etch ? '#b3261a' : LINE_INK[k]} strokeWidth={wide} strokeLinecap="round" opacity={o.visible === 'faint' ? 0.75 : 1} />
                    </React.Fragment>
                  );
                })}
                {!parts.length && picked(k) && <path d={way(run)} fill="none" stroke={etch ? '#b3261a' : LINE_INK[k]} strokeWidth="6" strokeLinecap="round" strokeDasharray="2 15" />}
              </g>
            );
          })}
          {focus.type === 'mount' && <circle cx={at([MOUNT_AT[focus.k].x, 0])[0]} cy={at([0, MOUNT_AT[focus.k].y])[1]} r={MOUNT_AT[focus.k].r * K * 1.1} fill={etch ? '#b3261a' : '#ffd98a'} fillOpacity="0.13" stroke={etch ? '#b3261a' : '#ffd98a'} strokeWidth="4" />}
          {onTap && (
            <g fill="transparent" stroke="transparent">
              {PARVAT_KEYS.map((k) => (
                <circle key={k} cx={at([MOUNT_AT[k].x, 0])[0]} cy={at([0, MOUNT_AT[k].y])[1]} r={MOUNT_AT[k].r * K} className="cursor-pointer" onClick={() => onTap({ type: 'mount', k })} />
              ))}
              {REKHA_KEYS.map((k) => (
                <path key={k} d={way(LINE_RUN[k])} fill="none" strokeWidth={Math.max(30, 26 / s)} strokeLinecap="round" className="cursor-pointer" pointerEvents="stroke" onClick={() => onTap({ type: 'line', k })} />
              ))}
            </g>
          )}
        </g>
        {margin.map((m) => {
          const a = toBox(m.from);
          const b = toBox(m.to);
          return (
            <g key={m.key}>
              <path d={`M${a.map((v) => v.toFixed(1)).join(' ')}L${b.map((v) => v.toFixed(1)).join(' ')}`} stroke="#4a1c0c" strokeWidth="1.3" />
              <circle cx={a[0]} cy={a[1]} r="3.4" fill="#4a1c0c" stroke="#f6e2b4" />
            </g>
          );
        })}
      </svg>
      {margin.map((m) => {
        const [x, y] = toBox(m.to);
        const room = m.side === 'l' ? x - 6 : size.w - x - 6;
        return (
          <button
            key={m.key}
            type="button"
            data-testid={`palm-tag-${m.key}`}
            onClick={() => onTap?.(m.focus)}
            className={`absolute flex min-h-[2.75rem] flex-col justify-center leading-[1.15] cursor-pointer ${m.side === 'l' ? 'items-end text-right' : 'items-start text-left'}`}
            style={{ fontSize: letter, top: y, transform: 'translateY(-50%)', width: Math.max(40, room), ...(m.side === 'l' ? { right: size.w - x + 4 } : { left: x + 4 }) }}
          >
            <b className="font-bold text-dj-text">{m.name}</b>
            <span className="text-[0.92em] font-semibold text-dj-accent">{m.says}</span>
          </button>
        );
      })}
    </div>
  );
};

export const mountKeyOf = (f: PalmFocus): ParvatKey | null => (f.type === 'mount' ? f.k : null);
