// Planner look "Samay ki Nadi": the day is a river. Every task is a lamp on it in the order of the clock and
// burns once the task is done; the boat is this minute. "New task" pulls the Sun (by night the Moon) along
// its way; "My progress" is the ghat at night with the lamps of seven days. Drawn by the app, no blur.
import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Flame, Moon, Plus, Sun } from 'lucide-react';
import { countForPicture, pickForPicture, skyPlace, skySegments, skyTime } from '../../../core/todo/plannerLook';
import { pointOnArc } from '../../../core/todo/plannerView';
import { shrineOf } from '../../home/sky/shrinePicture';
import type { ProgressPictureProps, SceneProps, SceneTask, TimePictureProps } from './lookTypes';

const useIso = typeof window === 'undefined' ? () => {} : useLayoutEffect;
const n1 = (v: number) => v.toFixed(1);

// ---- The lamp, 60 units wide, 0 / 0 = middle of its rim
const LampDefs: React.FC<{ id: string }> = ({ id }) => (
  <>
    <radialGradient id={`${id}g`}>
      <stop offset="0" stopColor="#ffb84a" stopOpacity="0.75" />
      <stop offset="0.5" stopColor="#ff8a1a" stopOpacity="0.22" />
      <stop offset="1" stopColor="#ff8a1a" stopOpacity="0" />
    </radialGradient>
    <linearGradient id={`${id}l`} x1="0" x2="1">
      <stop offset="0" stopColor="#7a4310" />
      <stop offset="0.35" stopColor="#f1b85a" />
      <stop offset="1" stopColor="#8a4a12" />
    </linearGradient>
    <linearGradient id={`${id}u`} x1="0" x2="1">
      <stop offset="0" stopColor="#4b3a35" />
      <stop offset="0.35" stopColor="#a48d7e" />
      <stop offset="1" stopColor="#54423c" />
    </linearGradient>
  </>
);
const Lamp: React.FC<{ id: string; x: number; y: number; w: number; lit: boolean; fresh?: boolean; glow?: number }> = ({ id, x, y, w, lit, fresh = false, glow = 62 }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(w / 60).toFixed(3)})`} data-lamp={lit ? 'lit' : 'dark'}>
    {lit && <circle cy="-16" r={glow} fill={`url(#${id}g)`} />}
    <ellipse cy="21" rx="24" ry="4" fill="#000" opacity="0.3" />
    <path d="M-30 0C-29 17-14 23 0 23S29 17 30 0z" fill={`url(#${id}${lit ? 'l' : 'u'})`} />
    <path d="M-25 7q25 13 50 0" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.6" fill="none" />
    <ellipse rx="30" ry="6.5" fill={lit ? '#ffd27a' : '#bda999'} />
    <ellipse rx="24" ry="4.2" fill={lit ? '#6e3508' : '#463731'} />
    {lit ? (
      <g className={fresh ? 'dj-lamp-new' : undefined}>
        <path d="M0 2C-11-8-8-20 0-38 8-20 11-8 0 2z" fill="#ff9a26" />
        <path d="M0 1C-7-6-5-14 0-26 5-14 7-6 0 1z" fill="#ffd95a" />
        <path d="M0 0C-4-4-3-8 0-15 3-8 4-4 0 0z" fill="#fff8d8" />
      </g>
    ) : (
      <path d="M0 0v-8" stroke="#d9c7b8" strokeWidth="2.4" strokeLinecap="round" />
    )}
  </g>
);

const Palm: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${s})`}>
    <ellipse cy="2" rx="16" ry="4" fill="#000" opacity="0.2" />
    <path d="M-2 0Q4-30 1-58L5-58Q9-28 4 0z" fill="#7a5230" />
    {[-160, -128, -90, -52, -20, 14, 166].map((a) => (
      <path key={a} transform={`translate(3 -58) rotate(${a})`} d="M0 0Q18-13 38 5 18-3 0 0z" fill="#2f7a48" stroke="#4fa35f" strokeWidth="0.8" />
    ))}
  </g>
);
const Tuft: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <path transform={`translate(${n1(x)} ${n1(y)}) scale(${s})`} d="M0 0Q-2-7-7-10M0 0V-12M0 0Q2-7 7-10" stroke="#a9d68a" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" fill="none" />
);

const Boat: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className = '', style }) => (
  <svg viewBox="-40 -48 80 76" className={className} style={style} aria-hidden="true">
    <ellipse cy="21" rx="34" ry="5" fill="#000" opacity="0.2" />
    <path d="M-34 0Q0 16 34 0L25 15Q0 22-25 15z" fill="#6b3a1a" />
    <path d="M-34 0Q0 16 34 0" stroke="#ffd98a" strokeWidth="2" fill="none" />
    <path d="M0 4V-42" stroke="#6b3a1a" strokeWidth="3" />
    <path d="M2-42Q34-24 28-4 14-2 2-4z" fill="#fff3da" />
    <path d="M-2-38Q-20-22-16-6-8-4-2-6z" fill="#f2a33a" />
  </svg>
);

// ---- The river
/** Rows of the river: the lamps, the boat, a card for an empty day, the way to the rest of the list. */
type Row = { kind: 'task'; task: SceneTask } | { kind: 'now' } | { kind: 'empty' } | { kind: 'more'; n: number };
/** As many lamps as fit before the page gets long; the rest is one tap away. */
const RIVER_MAX = 7;

/** Middle line of the river: straight down past every lamp, an even bend in between. */
function middleLine(knots: Array<[number, number]>): (y: number) => number {
  return (y) => {
    let i = 0;
    while (i < knots.length - 2 && knots[i + 1][0] < y) i++;
    const [a, b] = knots[i];
    const [c, d] = knots[i + 1];
    const u = Math.min(1, Math.max(0, (y - a) / Math.max(1, c - a)));
    return b + (d - b) * u * u * (3 - 2 * u);
  };
}

function riverPaths(at: (y: number) => number, half: (y: number) => number, height: number) {
  const pts: Array<{ x: number; y: number; nx: number; ny: number; h: number }> = [];
  for (let y = -4; y <= height; y += 5) {
    const dx = at(y + 2) - at(y - 2);
    const len = Math.hypot(dx, 4);
    pts.push({ x: at(y), y, nx: 4 / len, ny: -dx / len, h: half(y) });
  }
  const side = (k: number) => pts.map((p) => `${n1(p.x + p.nx * p.h * k)} ${n1(p.y + p.ny * p.h * k)}`);
  const band = (k: number) => `M${side(-k).join('L')}L${side(k).reverse().join('L')}z`;
  return { bank: band(1.3), edge: band(1.11), water: band(1), waves: [-0.62, -0.2, 0.3, 0.7].map((k) => `M${side(k).join('L')}`) };
}

export const NadiScene: React.FC<SceneProps> = ({ tasks, dateText, tithiText, stateEn, nowMinutes, sunrise, sunset, line, L, N, timeOf, watch, onToggle, onNew, onOpenAll }) => {
  const id = `n${useId().replace(/\W/g, '')}`;
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 360, rem: 16 });
  useIso(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const w = el.clientWidth || 360;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setSize((s) => (s.w === w && s.rem === rem ? s : { w, rem }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { w, rem } = size;
  const shrine = useMemo(() => shrineOf(stateEn), [stateEn]);

  const rows = useMemo<Row[]>(() => {
    const { shown, more } = pickForPicture(tasks, RIVER_MAX, 1);
    const before = shown.filter((t) => t.minutes >= 0 && t.minutes < nowMinutes).length;
    const list: Row[] = shown.map((task) => ({ kind: 'task', task }));
    list.splice(before, 0, { kind: 'now' });
    if (!tasks.length) list.push({ kind: 'empty' });
    if (more) list.push({ kind: 'more', n: more });
    return list;
  }, [tasks, nowMinutes]);

  // Two cards of more lines one after the other, or large letters on a small phone, need more room between the lamps
  const long = (r?: Row) => r?.kind === 'task' && (r.task.title.length > 16 || r.task.time.length + r.task.note.length > 26);
  const step = (w < rem * 21 ? 5.4 : rows.some((r, i) => long(r) && long(rows[i + 1])) ? 4.8 : 4.1) * rem;
  const first = 2.6 * rem;
  const height = first + (rows.length - 1) * step + 2.9 * rem;
  const swing = Math.min(w * 0.16, 96);
  const place = (i: number) => ({ y: first + i * step, x: w / 2 + (i % 2 ? swing : -swing) });
  const half = (y: number) => 11 + Math.min(20, (y / height) * 24) * Math.min(1.25, w / 360);
  const river = useMemo(() => {
    const knots: Array<[number, number]> = [[-6, w * 0.5], ...rows.map((_, i) => [place(i).y, place(i).x] as [number, number]), [height, w * 0.5]];
    return riverPaths(middleLine(knots), half, height);
  }, [rows.length, w, rem]);
  const lampW = (i: number) => 32 + Math.min(20, i * 3.4);

  const part = nowMinutes < sunrise - 45 || nowMinutes > sunset + 45 ? 'night' : nowMinutes < sunrise + 45 || nowMinutes > sunset - 45 ? 'dusk' : 'day';
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);
  const nowWords =
    line.kind === 'good'
      ? L(`ଶୁଭ ସମୟ ${timeOf(line.until!)} ଯାଏ`, `शुभ समय ${timeOf(line.until!)} तक`, `Good time until ${timeOf(line.until!)}`)
      : line.nextGood !== null
        ? L(`ଶୁଭ ସମୟ ${timeOf(line.nextGood)}ରୁ`, `शुभ समय ${timeOf(line.nextGood)} से`, `Good time from ${timeOf(line.nextGood)}`)
        : '';

  return (
    <section
      ref={box}
      data-testid="planner-nadi"
      data-part={part}
      aria-label={L('ଆଜିର କାମ, ନଦୀରେ ଦୀପ ଭଳି', 'आज के काम, नदी के दीपों में', 'Today’s tasks as lamps on a river')}
      className="dj-nadi-scene relative -mx-3 sm:-mx-5 lg:mx-0 lg:overflow-hidden lg:rounded-3xl"
    >
      <div aria-hidden="true" className="dj-nadi-sky absolute inset-x-0 overflow-hidden">
        <img src="/textures/welcome/cloud.webp" alt="" className="dj-nadi-cloud absolute left-[-6%] top-[34%] w-[112%] max-w-none" />
        <svg viewBox="0 0 360 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-14 w-full">
          <path d="M0 30C60 4 110 28 170 18S290 0 360 22V50H0z" fill="#7f9a86" opacity="0.75" />
        </svg>
        {shrine && <img src={shrine.href} alt="" className="dj-nadi-shrine absolute bottom-1.5" />}
      </div>

      <div className="dj-nadi-top relative z-[3]">
        <p data-testid="planner-date-line" className="dj-nadi-date px-3 text-center text-[0.875rem] font-bold leading-snug">
          {dateText} · {tithiText}
        </p>
        {watch}
      </div>

      <div className="dj-nadi-land relative" style={{ height }}>
        <svg aria-hidden="true" width={w} height={height} viewBox={`0 0 ${w} ${n1(height)}`} className="absolute inset-0 overflow-visible">
          <defs>
            <LampDefs id={id} />
            <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
              <stop offset="0" stopColor="#ffe2b0" />
              <stop offset="0.14" stopColor="#9fdff0" />
              <stop offset="0.5" stopColor="#4aa6dc" />
              <stop offset="0.82" stopColor="#2f7cc0" />
              <stop offset="1" stopColor="#33589f" />
            </linearGradient>
            <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
              <stop offset="0" stopColor="#c9b06a" />
              <stop offset="0.1" stopColor="#86b565" />
              <stop offset="0.45" stopColor="#4f9a5c" />
              <stop offset="0.75" stopColor="#2f7054" />
              <stop offset="1" stopColor="#173a4a" />
            </linearGradient>
          </defs>
          <path d={`M0 12C${n1(w * 0.2)}-7 ${n1(w * 0.34)} 7 ${n1(w * 0.5)} 3S${n1(w * 0.84)}-8 ${w} 9V${n1(height)}H0z`} fill={`url(#${id}b)`} />
          {rows.map((_, i) => (
            <ellipse key={i} cx={i % 2 ? w * 0.1 : w * 0.88} cy={place(i).y + 14} rx={w * 0.2} ry={w * 0.06} fill="#d8f09a" opacity="0.13" />
          ))}
          <path d={river.bank} fill="#e8cf96" opacity="0.75" />
          <path d={river.edge} fill="#8a6a3e" opacity="0.5" />
          <path d={river.water} fill={`url(#${id}w)`} />
          {river.waves.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth={1.2 + (i % 2) * 0.3} strokeDasharray={['18 40', '10 52', '24 46', '12 38'][i]} strokeLinecap="round" />
          ))}
          {rows.map((_, i) => {
            const y = place(i).y;
            return i % 2 ? (
              <g key={i}>
                {i % 4 === 3 ? <Palm x={w - 24} y={y + 34} s={0.9} /> : <Tuft x={w - 34} y={y + 16} s={1} />}
                <Tuft x={w * 0.08} y={y + step * 0.52} s={0.9} />
              </g>
            ) : (
              <g key={i}>
                {i % 4 === 0 ? <Palm x={26} y={y + 42} s={0.66 + Math.min(0.3, i * 0.06)} /> : <Tuft x={30} y={y + 18} s={1.1} />}
                <Tuft x={w * 0.93} y={y + step * 0.52} s={0.8} />
              </g>
            );
          })}
          <rect className="dj-nadi-dark" y="-14" width={w} height={height + 14} />
          {rows.map((r, i) => r.kind === 'empty' && <Lamp key="empty" id={id} x={place(i).x} y={place(i).y} w={lampW(i)} lit={false} />)}
          {rows.map((r, i) => r.kind === 'task' && <Lamp key={`${r.task.id}-${r.task.done}`} id={id} x={place(i).x} y={place(i).y} w={lampW(i)} lit={r.task.done} fresh glow={52} />)}
        </svg>

        {rows.map((r, i) => {
          const { x, y } = place(i);
          const right = i % 2 === 0;
          const gap = Math.max(lampW(i) / 2, half(y)) + 7;
          // Cards stand on the bank next to their lamp, never past the edge of the page
          const room = (right ? w - x : x) - gap - 10;
          const at: React.CSSProperties = { top: y - 2, maxWidth: Math.min(room, 20 * rem), ...(right ? { left: x + gap } : { right: w - x + gap }) };
          if (r.kind === 'now')
            return (
              <React.Fragment key="now">
                <Boat className="dj-nadi-boat pointer-events-none absolute z-[2]" style={{ width: lampW(i) * 1.75, left: x - lampW(i) * 0.875, top: y - lampW(i) * 1.1 }} />
                <div data-testid="planner-nadi-now" className="absolute z-[2] -translate-y-1/2 rounded-2xl bg-[#123556] px-3 py-1.5 leading-tight text-white shadow-lg" style={at}>
                  <b className="block text-[0.9375rem]">
                    {L('ଏବେ', 'अभी', 'Now')} {timeOf(nowMinutes)}
                  </b>
                  {nowWords && <span className={`block text-[0.75rem] ${line.kind === 'good' ? 'text-[#9df0c4]' : 'text-[#d8e8f5]'}`}>{nowWords}</span>}
                  {allDone && <span className="block text-[0.75rem] font-semibold text-[#ffd27a]">{L('ଆଜିର ସବୁ ଦୀପ ଜଳିଲା', 'आज के सारे दीप जल गए', 'All of today’s lamps are lit')}</span>}
                </div>
              </React.Fragment>
            );
          if (r.kind === 'empty')
            return (
              <button key="empty" type="button" data-testid="planner-next-add" onClick={onNew} className="dj-nadi-card absolute z-[2] flex min-h-[3.25rem] -translate-y-1/2 cursor-pointer items-center gap-2.5 rounded-2xl py-2 pl-2.5 pr-3 text-left active:scale-[0.98]" style={at}>
                <span className="dj-pl-gold grid h-9 w-9 shrink-0 place-items-center rounded-full" aria-hidden="true">
                  <Plus className="h-5 w-5" strokeWidth={2.6} />
                </span>
                <span className="min-w-0 leading-snug">
                  <b className="block text-[0.9375rem] text-dj-text">{L('ପ୍ରଥମ ଦୀପ ରଖନ୍ତୁ', 'पहला दीप रखें', 'Float the first lamp')}</b>
                  <span className="block text-[0.75rem] text-dj-muted">{L('କାମ ସରିଲେ ଦୀପ ଜଳିବ', 'काम पूरा होते ही वह जलेगा', 'It lights when the task is done')}</span>
                </span>
              </button>
            );
          if (r.kind === 'more')
            return (
              <button key="more" type="button" data-testid="planner-nadi-more" onClick={onOpenAll} className="dj-nadi-card absolute z-[2] min-h-[2.75rem] -translate-y-1/2 cursor-pointer rounded-full px-4 text-[0.875rem] font-bold text-dj-accent active:scale-[0.98]" style={at}>
                {L(`ଆଉ ${N(r.n)}ଟି କାମ`, `और ${N(r.n)} काम`, `${r.n} more`)}
              </button>
            );
          const t = r.task;
          const late = !t.done && t.minutes >= 0 && t.minutes < nowMinutes;
          return (
            <React.Fragment key={t.id}>
              {/* The lamp itself takes the finger too; the card next to it carries the name for a screen reader */}
              <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onToggle(t.id)} className="absolute z-[2] h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full" style={{ left: x, top: y - 4 }} />
              <button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                data-testid={`planner-lamp-${t.id}`}
                aria-label={[t.title, t.time, t.done ? '' : t.note].filter(Boolean).join(', ')}
                onClick={() => onToggle(t.id)}
                className={`dj-nadi-card absolute z-[2] flex min-h-[3rem] -translate-y-1/2 cursor-pointer items-center gap-2 rounded-2xl py-1.5 pl-2 pr-3 text-left active:scale-[0.98] ${t.fresh ? 'dj-nadi-card-new' : ''}`}
                style={at}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white" style={{ background: t.kind.color }} aria-hidden="true">
                  {t.done ? <Check className="h-5 w-5" strokeWidth={3} /> : <t.kind.Icon className="h-[1.125rem] w-[1.125rem]" />}
                </span>
                <span className="min-w-0 leading-tight">
                  <b className={`line-clamp-2 text-[0.875rem] leading-snug ${t.done ? 'text-dj-muted line-through' : 'text-dj-text'}`}>{t.title}</b>
                  <span className={`line-clamp-2 text-[0.75rem] font-semibold ${!t.done && (late || t.tone === 'bad') ? 'text-dj-bad' : !t.done && t.tone === 'good' ? 'text-dj-good' : 'text-dj-muted'}`}>
                    {t.time || L('ଯେକୌଣସି ସମୟ', 'कभी भी', 'Any time')}
                    {late ? ` · ${L('ସମୟ ଗଲା', 'समय निकल गया', 'time passed')}` : !t.done && t.note ? ` · ${t.note}` : ''}
                  </span>
                </span>
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
};

// ---- New task: the Sun or the Moon on its way
const ARC = { x0: 26, y0: 262, xc: 180, yc: 20, x1: 334, y1: 262 };
const VIEW = { y: 92, w: 360, h: 196 };
const onArc = (t: number) => pointOnArc(t, ARC.x0, ARC.y0, ARC.xc, ARC.yc, ARC.x1, ARC.y1);
const arcPart = (a: number, b: number) => {
  const steps = Math.max(2, Math.ceil((b - a) * 48));
  return `M${Array.from({ length: steps + 1 }, (_, i) => {
    const p = onArc(a + ((b - a) * i) / steps);
    return `${n1(p.x)} ${n1(p.y)}`;
  }).join('L')}`;
};

export const NadiTime: React.FC<TimePictureProps> = ({ minutes, onChange, onExact, segments, sunrise, sunset, digits, period, verdict, level, avoidText, label, L, timeOf }) => {
  const area = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const { night, t } = skyPlace(minutes, sunrise, sunset);
  const parts = useMemo(() => skySegments(segments, night, sunrise, sunset), [segments, night, sunrise, sunset]);
  const orb = onArc(t);
  const pull = (e: React.PointerEvent) => {
    const r = area.current?.getBoundingClientRect();
    if (!r || !r.width) return;
    const x = ((e.clientX - r.left) / r.width) * VIEW.w;
    const next = skyTime((x - ARC.x0) / (ARC.x1 - ARC.x0), night, sunrise, sunset);
    if (next !== minutes) onChange(next);
  };
  const nudge = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
    if (!by) return;
    e.preventDefault();
    onChange((minutes + by + 1440) % 1440);
  };
  /** Middle of the day or first hours of the night: one tap changes the sky, the finger does the rest. */
  const turnTo = (toNight: boolean) => {
    if (toNight !== night) onChange(toNight ? (Math.ceil((sunset + 60) / 15) * 15) % 1440 : Math.ceil((sunrise + 90) / 15) * 15);
  };
  const tone = level === 'auspicious' ? 'good' : level === 'caution' ? 'bad' : 'plain';

  return (
    <div data-testid="planner-sky-pick" data-night={night || undefined} className="dj-nadi-pick dj-pl-bleed relative overflow-hidden">
      {night ? (
        <span aria-hidden="true" className="dj-nadi-stars absolute inset-0" />
      ) : (
        <img src="/textures/welcome/cloud.webp" alt="" aria-hidden="true" className="absolute left-1/2 top-[22%] w-[30rem] max-w-none -translate-x-1/2 opacity-75" />
      )}
      <svg aria-hidden="true" viewBox="0 0 360 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[4.5rem] w-full">
        <path d="M0 24C60 2 120 20 180 14S310 0 360 16V60H0z" fill={night ? '#1c3a4e' : '#5e9a62'} />
      </svg>
      <div role="group" aria-label={L('ଦିନ କି ରାତି', 'दिन या रात', 'Day or night')} className="relative z-[3] mx-auto flex w-full max-w-[30rem] justify-end gap-1.5 pt-1">
        {(
          [
            [false, Sun, L('ଦିନ', 'दिन', 'Day')],
            [true, Moon, L('ରାତି', 'रात', 'Night')],
          ] as const
        ).map(([isNight, Icon, name]) => (
          <button key={name} type="button" aria-pressed={night === isNight} data-testid={`planner-sky-${isNight ? 'night' : 'day'}`} onClick={() => turnTo(isNight)} className="dj-nadi-turn flex min-h-[2.75rem] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-bold">
            <Icon className="h-4 w-4" aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <div ref={area} className="relative z-[2] mx-auto -mt-3 w-full max-w-[30rem]" style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}>
        <svg viewBox={`0 ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={arcPart(0, 1)} fill="none" stroke="#fff" strokeOpacity={night ? 0.22 : 0.6} strokeWidth="13" strokeLinecap="round" />
          {parts.map((p) => (
            <path key={p.a} data-good={p.good} d={arcPart(p.a, p.b)} fill="none" stroke={p.good ? '#25b26b' : '#e2574c'} strokeWidth="13" />
          ))}
        </svg>
        <div
          role="slider"
          tabIndex={0}
          data-testid="planner-ring-pick"
          data-no-lens=""
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={1435}
          aria-valuenow={minutes}
          aria-valuetext={`${timeOf(minutes)}, ${verdict}`}
          onKeyDown={nudge}
          onPointerDown={(e) => {
            dragging.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* older WebViews */
            }
            pull(e);
          }}
          onPointerMove={(e) => dragging.current && pull(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          className="absolute inset-0 cursor-grab touch-none rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
        />
        <img
          src={night ? '/textures/graha/chandra.webp' : '/textures/graha/surya.webp'}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute w-[15%] -translate-x-1/2 -translate-y-1/2 rounded-full ${night ? 'dj-nadi-moon' : 'dj-nadi-sun'}`}
          style={{ left: `${(orb.x / VIEW.w) * 100}%`, top: `${((orb.y - VIEW.y) / VIEW.h) * 100}%` }}
        />
        <button type="button" data-testid="planner-pick-exact" onClick={onExact} className="absolute left-1/2 top-[44%] flex w-[62%] -translate-x-1/2 cursor-pointer flex-col items-center text-center leading-tight">
          <span className="dj-nadi-soft text-[0.75rem] font-semibold">{period}</span>
          <span data-testid="planner-pick-time" className="dj-nadi-digits text-[min(2.5rem,11vw)]">
            {digits}
          </span>
          <span data-testid="todo-strip-verdict" data-tone={tone} className="dj-nadi-verdict text-[min(0.875rem,3.8vw)] font-bold">
            {verdict}
          </span>
          {avoidText && <span className="dj-nadi-soft text-[min(0.75rem,3.3vw)]">{avoidText}</span>}
        </button>
      </div>
      <div className="relative z-[2] mx-auto flex w-full max-w-[30rem] justify-between pb-9 text-[0.75rem] font-bold text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.6)]">
        <span>
          {night ? L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset') : L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} {timeOf(night ? sunset : sunrise)}
        </span>
        <span>
          {night ? L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise') : L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')} {timeOf(night ? sunrise : sunset)}
        </span>
      </div>
    </div>
  );
};

// ---- My progress: the ghat at night, a pile of lamps for each day
const COLUMN = { w: 48, h: 216, max: 9 };

export const NadiProgress: React.FC<ProgressPictureProps> = ({ week, todayKey, pickedKey, onPick, streak, boxes, L, N }) => {
  const id = `p${useId().replace(/\W/g, '')}`;
  const lit = week.reduce((n, d) => n + d.done, 0);
  return (
    <div data-testid="planner-nadi-progress" className="relative">
      <img src="/textures/graha/chandra.webp" alt="" aria-hidden="true" className="dj-nadi-moon absolute right-3 top-1 w-[3.25rem] rounded-full" />
      <p className="flex items-baseline gap-2 text-white">
        <span className="dj-nadi-streak text-[3.25rem]">{N(streak)}</span>
        <b className="text-[1.0625rem]">{L('ଦିନ ଲଗାତାର', 'दिन लगातार', streak === 1 ? 'day in a row' : 'days in a row')}</b>
      </p>
      <p className="text-[0.875rem] text-dj-muted">
        {L(`ଗତ ୭ ଦିନରେ ${N(lit)}ଟି ଦୀପ ଜଳିଲା`, `पिछले ७ दिन में ${N(lit)} दीप जले`, `${lit} ${lit === 1 ? 'lamp' : 'lamps'} lit in the last 7 days`)}
      </p>

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <LampDefs id={id} />
        </defs>
      </svg>
      <div aria-hidden="true" className="dj-nadi-ghat dj-pl-bleed" />
      <div data-testid="todo-week-chart" className="relative -mt-[8.5rem] grid grid-cols-7">
        {week.map((d) => {
          const c = countForPicture(d.done, d.scheduled, COLUMN.max);
          const gap = Math.min(40, (COLUMN.h - 40) / Math.max(1, c.all));
          const today = d.key === todayKey;
          return (
            <button
              key={d.key}
              type="button"
              data-testid={`planner-day-${d.key}`}
              aria-pressed={d.key === pickedKey}
              aria-label={`${d.label}: ${d.scheduled ? `${N(d.done)}/${N(d.scheduled)}` : L('କୌଣସି କାମ ନଥିଲା', 'कोई काम नहीं', 'no tasks')}`}
              onClick={() => onPick(d.key)}
              className={`flex cursor-pointer flex-col items-center rounded-2xl pb-1.5 ${d.key === pickedKey ? 'bg-white/12' : ''}`}
            >
              <svg viewBox={`0 0 ${COLUMN.w} ${COLUMN.h}`} className="h-auto w-full max-w-[4.5rem] overflow-visible" aria-hidden="true">
                {/* Highest first, so that a flame is never hidden by the lamp above it */}
                {Array.from({ length: c.all }, (_, k) => c.all - 1 - k).map((k) => (
                  <Lamp key={k} id={id} x={COLUMN.w / 2} y={COLUMN.h - 18 - k * gap} w={36} lit={k < c.lit} glow={54} />
                ))}
                {!c.all && <path d={`M10 ${COLUMN.h - 12}h28`} stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" />}
              </svg>
              <span className={`text-[min(0.8125rem,3.4vw)] font-bold leading-tight ${today ? 'text-[#ffd27a]' : 'text-dj-text'}`}>{d.label}</span>
              <span className="text-[min(0.75rem,3.2vw)] leading-tight text-dj-muted">{d.scheduled ? `${N(d.done)}/${N(d.scheduled)}` : '-'}</span>
            </button>
          );
        })}
      </div>
      <ul className={`mt-4 grid gap-2 ${boxes.length > 3 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {boxes.map((b) => (
          <li key={b.id} data-testid={`planner-ring-${b.id}`} className="dj-pl-card px-1.5 py-2 text-center">
            <b className="block text-[1rem]" style={{ color: b.onDark }}>
              {b.text}
            </b>
            <span className="text-[0.8125rem] text-dj-muted">{b.label}</span>
          </li>
        ))}
      </ul>
      {streak === 0 && lit === 0 && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[0.8125rem] text-dj-muted">
          <Flame className="h-4 w-4 text-[#ffb84a]" aria-hidden="true" />
          {L('କାମ ସାରିଲେ ଏଠାରେ ଦୀପ ଜଳିବ', 'काम पूरा करते ही यहाँ दीप जलेगा', 'Finish a task and a lamp lights here')}
        </p>
      )}
    </div>
  );
};
