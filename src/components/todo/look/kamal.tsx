// Planner look "Kamal Sarovar": the day is a lotus on the water. Every task is a petal in the order of the
// clock and turns pink once the task is done; the 3D watch is its heart. "New task" picks the hour on twelve
// petals; "My progress" is a pond with the lotus of each of seven days. Drawn by the app, no blur.
import React, { useId, useMemo } from 'react';
import { Check, ChevronRight, Flame, Minus, Moon, Plus, Sun } from 'lucide-react';
import { countForPicture, hourTone, isNightHour, petalHours, pickForPicture } from '../../../core/todo/plannerLook';
import type { ProgressPictureProps, SceneProps, TimePictureProps } from './lookTypes';

const n1 = (v: number) => v.toFixed(1);
const pct = (v: number) => `${v.toFixed(2)}%`;

// ---- The lotus
/** One petal that points up, from the heart to `k` times the radius, `w` = half its width. */
const petal = (r: number, k: number, w: number) =>
  `M0 ${n1(-r * 0.2)}C${n1(w)} ${n1(-r * 0.45)} ${n1(w * 0.95)} ${n1(-r * 0.78 * k)} 0 ${n1(-r * k)}C${n1(-w * 0.95)} ${n1(-r * 0.78 * k)} ${n1(-w)} ${n1(-r * 0.45)} 0 ${n1(-r * 0.2)}z`;

export interface LotusPetal {
  id: string;
  lit: boolean;
  selected?: boolean;
  fresh?: boolean;
}

/** Drawn round 0 / 0. The pale petals below are only the flower; the upper ones are the tasks. */
export const Lotus: React.FC<{ r: number; petals: LotusPetal[]; heart?: boolean }> = ({ r, petals, heart = false }) => {
  const id = `l${useId().replace(/\W/g, '')}`;
  const n = petals.length;
  const rows = Math.max(5, n);
  const w = r * Math.min(0.44, 1.95 / rows);
  return (
    <g data-petals={n}>
      <defs>
        {(
          [
            ['a', [['0', '#ffd9e6'], ['0.5', '#f47fa8'], ['1', '#d63a76']]],
            ['b', [['0', '#ffffff'], ['0.6', '#fdeef4'], ['1', '#f3c6d8']]],
          ] as const
        ).map(([k, stops]) => (
          <radialGradient key={k} id={`${id}${k}`} cx="0.5" cy="1" r="1">
            {stops.map(([o, c]) => (
              <stop key={o} offset={o} stopColor={c} />
            ))}
          </radialGradient>
        ))}
      </defs>
      {Array.from({ length: rows * 2 }, (_, i) => (
        <path key={`o${i}`} d={petal(r, 1.1, w * 0.62)} fill="#f7b3cc" stroke="#e98fb0" strokeWidth="0.8" transform={`rotate(${n1(((i + 0.5) * 180) / rows)})`} />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <path key={`m${i}`} d={petal(r, 1.03, w * 0.95)} fill="#fbd0df" stroke="#ec9dba" strokeWidth="1" transform={`rotate(${n1(((i + 0.5) * 360) / rows)})`} />
      ))}
      {petals.map((p, i) => (
        <g key={`${p.id}-${p.lit}`} transform={`rotate(${n1((i * 360) / n)})`} data-petal={p.lit ? 'open' : 'pale'}>
          <g className={p.fresh ? 'dj-petal-new' : undefined}>
            <path d={petal(r, 1, w)} fill={`url(#${id}${p.lit ? 'a' : 'b'})`} stroke={p.selected ? '#a51d55' : p.lit ? '#b82a62' : '#e39ab6'} strokeWidth={p.selected ? 2.6 : 1.2} />
            <path
              d={`M0 ${n1(-r * 0.32)}V${n1(-r * 0.88)}M${n1(w * 0.22)} ${n1(-r * 0.36)}Q${n1(w * 0.4)} ${n1(-r * 0.6)} ${n1(w * 0.14)} ${n1(-r * 0.82)}M${n1(-w * 0.22)} ${n1(-r * 0.36)}Q${n1(-w * 0.4)} ${n1(-r * 0.6)} ${n1(-w * 0.14)} ${n1(-r * 0.82)}`}
              stroke={p.lit ? '#fff' : '#e39ab6'}
              strokeOpacity="0.5"
              fill="none"
            />
          </g>
        </g>
      ))}
      {heart && <circle r={r * 0.24} fill="#f7d774" stroke="#c98a22" strokeWidth="1.5" />}
    </g>
  );
};

const LilyPad: React.FC<{ x: number; y: number; r: number; turn: number }> = ({ x, y, r, turn }) => {
  const leaf = `M0 0L${n1(r * 0.95)} ${n1(-r * 0.3)}A${r} ${r} 0 1 0 ${n1(r * 0.95)} ${n1(r * 0.3)}z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={leaf} fill="#5fae76" stroke="#9ad6a4" strokeWidth="2" />
      {[60, 110, 160, 210, 260, 300].map((q) => (
        <path key={q} d={`M0 0L${n1(r * 0.82 * Math.cos((q * Math.PI) / 180))} ${n1(r * 0.82 * Math.sin((q * Math.PI) / 180))}`} stroke="#a8dfb0" strokeOpacity="0.7" strokeWidth="1.2" />
      ))}
    </g>
  );
};
const Ripples: React.FC<{ x: number; y: number; radii: number[] }> = ({ x, y, radii }) => (
  <>
    {radii.map((r) => (
      <circle key={r} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
    ))}
  </>
);

/** More than this and icon and time no longer fit on a petal; the rest is in "My tasks". */
const PETALS_MAX = 10;

export const KamalScene: React.FC<SceneProps> = ({ tasks, done, dateText, tithiText, L, N, watch, onPick, onOpenAll }) => {
  const { shown, more } = useMemo(() => pickForPicture(tasks, PETALS_MAX, 3), [tasks]);
  const left = tasks.length - done;
  const R = 152;
  return (
    <section data-testid="planner-kamal" aria-label={L('ଆଜିର କାମ, ପଦ୍ମର ପାଖୁଡ଼ା ଭଳି', 'आज के काम, कमल की पंखुड़ियों में', 'Today’s tasks as petals of a lotus')} className="dj-kamal-scene relative -mx-3 px-3 pb-2 sm:-mx-5 sm:px-5 lg:mx-0 lg:overflow-hidden lg:rounded-3xl lg:pb-6">
      <div aria-hidden="true" className="dj-kamal-water absolute inset-x-0 bottom-[-2rem] overflow-hidden lg:bottom-0">
        <svg viewBox="0 0 360 480" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <Ripples x={180} y={270} radii={[176, 200, 230, 268]} />
          <LilyPad x={8} y={172} r={36} turn={200} />
          <LilyPad x={338} y={432} r={44} turn={20} />
          <LilyPad x={20} y={440} r={32} turn={120} />
          <LilyPad x={352} y={168} r={26} turn={300} />
        </svg>
      </div>
      <div className="relative z-[1] min-h-[3.25rem] pr-[6.5rem] text-[#0c3c44]">
        <p data-testid="planner-date-line" className="text-[1.0625rem] font-bold leading-snug">
          {dateText}
        </p>
        <p className="text-[0.8125rem] font-semibold leading-snug">
          {tasks.length === 0
            ? tithiText
            : left === 0
              ? L('ଆଜିର ପଦ୍ମ ପୂରା ଫୁଟିଲା', 'आज का कमल पूरा खिला', 'Today’s lotus is in full bloom')
              : L(`${N(done)} ପାଖୁଡ଼ା ଫୁଟିଲା, ${N(left)} ବାକି`, `${N(done)} पंखुड़ी ${done === 1 ? 'खिली' : 'खिलीं'}, ${N(left)} बाकी`, `${done} ${done === 1 ? 'petal' : 'petals'} open, ${left} left`)}
          {more > 0 && (
            <button type="button" onClick={onOpenAll} className="ml-2 min-h-[1.75rem] cursor-pointer font-bold text-[#a51d55] underline">
              {L(`ଆଉ ${N(more)}`, `और ${N(more)}`, `${more} more`)}
            </button>
          )}
        </p>
      </div>
      <div className="dj-kamal-box relative z-[2] mx-auto aspect-square">
        <svg aria-hidden="true" viewBox="-180 -180 360 360" className="absolute inset-0 h-full w-full overflow-visible">
          <ellipse cy="14" rx="150" ry="146" fill="#0d5a68" opacity="0.12" />
          <Lotus r={R} petals={shown.map((t) => ({ id: t.id, lit: t.done, selected: t.selected, fresh: t.done || t.fresh }))} />
        </svg>
        {shown.map((t, i) => {
          const a = (i * 2 * Math.PI) / shown.length;
          const r = R * (shown.length > 7 ? 0.74 : 0.7);
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`planner-petal-${t.id}`}
              aria-pressed={t.selected}
              aria-label={[t.title, t.time, t.done ? L('ପୂରା', 'पूरा', 'done') : t.note].filter(Boolean).join(', ')}
              onClick={() => onPick(t.id)}
              className={`absolute grid h-[3.25rem] w-[3rem] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-content-center justify-items-center gap-0.5 rounded-full ${t.done ? 'text-white [text-shadow:0_1px_3px_rgb(120_10_60/0.7)]' : 'text-[#7a1a42]'}`}
              style={{ left: pct(50 + (100 * r * Math.sin(a)) / 360), top: pct(50 - (100 * r * Math.cos(a)) / 360) }}
            >
              {t.done ? <Check className="h-5 w-5" strokeWidth={3.2} aria-hidden="true" /> : <t.kind.Icon className="h-5 w-5" aria-hidden="true" />}
              {t.short && <b className="text-[min(0.8125rem,3.7vw)] leading-none">{t.short}</b>}
            </button>
          );
        })}
        {watch}
      </div>
    </section>
  );
};

/** Open tasks under the lotus: the one touched or the next one first. A tick opens its petal. */
export const KamalRows: React.FC<Pick<SceneProps, 'tasks' | 'nowMinutes' | 'L' | 'onToggle' | 'onOpenAll'>> = ({ tasks, nowMinutes, L, onToggle, onOpenAll }) => {
  const top = tasks.find((t) => t.selected);
  const open = pickForPicture(tasks.filter((t) => !t.done && t !== top), tasks.length).shown;
  // Those still ahead first, then the ones whose time has passed
  const ahead = [...open.filter((t) => t.minutes < 0 || t.minutes >= nowMinutes), ...open.filter((t) => t.minutes >= 0 && t.minutes < nowMinutes)];
  const rows = [...(top ? [top] : []), ...ahead].slice(0, 3);
  if (!rows.length) return null;
  return (
    <div data-testid="planner-next" data-state={top?.done ? 'done' : 'task'} className="space-y-2">
      {rows.map((t) => {
        const late = !t.done && t.minutes >= 0 && t.minutes < nowMinutes;
        return (
          <div key={t.id} data-testid={`planner-row-${t.id}`} className={`dj-pl-card flex items-center gap-3 py-1.5 pl-2.5 pr-1 ${t === top ? 'dj-pl-card-on' : ''}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${t.kind.color}22`, color: t.kind.color }} aria-hidden="true">
              <t.kind.Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <b className={`line-clamp-2 text-[0.9375rem] leading-snug ${t.done ? 'text-dj-muted line-through' : 'text-dj-text'}`}>{t.title}</b>
              <span className={`block text-[0.8125rem] font-semibold ${!t.done && (late || t.tone === 'bad') ? 'text-dj-bad' : !t.done && t.tone === 'good' ? 'text-dj-good' : 'text-dj-muted'}`}>
                {t.time || L('ଯେକୌଣସି ସମୟ', 'कभी भी', 'Any time')}
                {late ? ` · ${L('ସମୟ ଗଲା', 'समय निकल गया', 'time passed')}` : !t.done && t.note ? ` · ${t.note}` : ''}
              </span>
            </span>
            <button type="button" role="checkbox" aria-checked={t.done} aria-label={t.title} data-testid={t === rows[0] ? 'planner-next-tick' : `planner-tick-${t.id}`} onClick={() => onToggle(t.id)} className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center">
              <span className={`grid h-8 w-8 place-items-center rounded-full border-[2.5px] border-dj-accent ${t.done ? 'bg-dj-accent text-dj-on-accent' : ''}`}>{t.done && <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />}</span>
            </button>
          </div>
        );
      })}
      {tasks.length > rows.length && (
        <button type="button" data-testid="todo-today-see-all" onClick={onOpenAll} className="flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-1 text-[0.875rem] font-bold text-dj-accent">
          {L('ସବୁ କାମ ଦେଖନ୍ତୁ', 'सारे काम देखें', 'See all tasks')}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

// ---- New task: twelve petals, one for each hour
const PETAL_TONE = {
  good: { fill: '#8fdcab', line: '#2f9a5c' },
  avoid: { fill: '#f6a59a', line: '#cf5a4c' },
  plain: { fill: '#ffffff', line: '#e39ab6' },
  on: { fill: '#cf3870', line: '#8f1c4c' },
} as const;

export const KamalTime: React.FC<TimePictureProps> = ({ minutes, onChange, onExact, segments, digits, period, verdict, level, avoidText, label, L, N, timeOf }) => {
  const hour = Math.floor(minutes / 60);
  const night = isNightHour(hour);
  const petals = useMemo(() => petalHours(night).map((h) => ({ h, ...hourTone(segments, h) })), [segments, night]);
  const turnTo = (toNight: boolean) => {
    if (toNight !== night) onChange((minutes + 720) % 1440);
  };
  const tone = level === 'auspicious' ? 'text-[#1b6b3f]' : level === 'caution' ? 'text-[#a92a1c]' : 'text-[#6a3a4e]';
  return (
    <div data-testid="planner-petal-pick" className="dj-kamal-pick dj-pl-bleed relative overflow-hidden pb-9">
      <svg aria-hidden="true" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <Ripples x={180} y={176} radii={[150, 172, 204]} />
        <LilyPad x={14} y={284} r={38} turn={40} />
        <LilyPad x={346} y={300} r={30} turn={300} />
      </svg>
      <div role="group" aria-label={L('ଦିନ କି ରାତି', 'दिन या रात', 'Day or night')} className="relative z-[3] mx-auto flex w-full max-w-[26rem] justify-between pt-1">
        {(
          [
            [false, Sun, L('ଦିନ', 'दिन', 'Day')],
            [true, Moon, L('ରାତି', 'रात', 'Night')],
          ] as const
        ).map(([isNight, Icon, name]) => (
          <button key={name} type="button" aria-pressed={night === isNight} data-testid={`planner-sky-${isNight ? 'night' : 'day'}`} onClick={() => turnTo(isNight)} className="dj-kamal-turn flex min-h-[2.75rem] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-bold">
            <Icon className="h-4 w-4" aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <div role="group" aria-label={label} className="relative z-[2] mx-auto -mt-7 aspect-square w-[min(19.5rem,84vw)]">
        <svg aria-hidden="true" viewBox="-150 -150 300 300" className="absolute inset-0 h-full w-full overflow-visible">
          {[...petals.keys()]
            .sort((a, b) => Number(petals[a].h === hour) - Number(petals[b].h === hour))
            .map((i) => {
              const on = petals[i].h === hour;
              const c = on ? PETAL_TONE.on : PETAL_TONE[petals[i].tone ?? 'plain'];
              const len = on ? 146 : 130;
              return <path key={i} transform={`rotate(${i * 30})`} d={`M0-42C24-62 22${n1(-len * 0.78)} 0${-len}C-22${n1(-len * 0.78)}-24-62 0-42z`} fill={c.fill} stroke={c.line} strokeWidth={on ? 2.4 : 1.3} />;
            })}
          <circle r="54" fill="#fff6d8" stroke="#e2b04a" strokeWidth="3" />
        </svg>
        {petals.map((p, i) => {
          const a = (i * Math.PI) / 6;
          const on = p.h === hour;
          return (
            <button
              key={p.h}
              type="button"
              data-testid={`planner-hour-${p.h}`}
              data-tone={p.tone ?? undefined}
              aria-pressed={on}
              aria-label={`${timeOf(p.h * 60)}${p.tone === 'good' ? `, ${L('ଅଧିକାଂଶ ଶୁଭ', 'ज़्यादातर शुभ', 'mostly good')}` : p.tone === 'avoid' ? `, ${L('ଅଶୁଭ', 'अशुभ', 'not good')}` : ''}`}
              onClick={() => onChange(p.at)}
              className={`absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full font-bold ${on ? 'text-[1.1875rem] text-white' : 'text-[1rem] text-[#4a1a30]'}`}
              style={{ left: pct(50 + (100 * 102 * Math.sin(a)) / 300), top: pct(50 - (100 * 102 * Math.cos(a)) / 300) }}
            >
              {N(p.h % 12 || 12)}
            </button>
          );
        })}
        <button type="button" data-testid="planner-pick-exact" onClick={onExact} className="absolute left-1/2 top-1/2 flex h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-full text-center leading-none">
          <span className="text-[min(0.6875rem,3vw)] font-semibold text-[#6a3a4e]">{period}</span>
          <span data-testid="planner-pick-time" className="dj-kamal-digits text-[min(1.625rem,7.4vw)]">
            {digits}
          </span>
        </button>
      </div>
      <div className="relative z-[2] mx-auto -mt-1 flex w-full max-w-[26rem] items-center justify-between gap-2">
        {([-5, 5] as const).map((by, i) => (
          <React.Fragment key={by}>
            {i === 1 && (
              <p className="min-w-0 flex-1 text-center leading-tight" aria-live="polite">
                <span data-testid="todo-strip-verdict" className={`block text-[0.9375rem] font-bold ${tone}`}>
                  {verdict}
                </span>
                {avoidText && <span className="block text-[0.75rem] font-semibold text-[#2c4f56]">{avoidText}</span>}
              </p>
            )}
            <button
              type="button"
              data-testid={`planner-step-${by < 0 ? 'back' : 'on'}`}
              aria-label={by < 0 ? L('୫ ମିନିଟ୍ ଆଗରୁ', '५ मिनट पहले', '5 minutes earlier') : L('୫ ମିନିଟ୍ ପରେ', '५ मिनट बाद', '5 minutes later')}
              onClick={() => onChange((minutes + by + 1440) % 1440)}
              className="dj-kamal-turn flex min-h-[2.75rem] shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-[0.8125rem] font-bold"
            >
              {by < 0 ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              {L(`${N(5)} ମି`, `${N(5)} मि`, '5 min')}
            </button>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

// ---- My progress: a pond with seven lotuses
const POND = { w: 360, h: 440 };
/** Six days round the pond, today large in the middle of the near bank. */
const SPOTS: Array<[x: number, y: number, r: number]> = [
  [62, 86, 46],
  [180, 58, 46],
  [298, 86, 46],
  [62, 226, 46],
  [180, 190, 46],
  [298, 226, 46],
  [180, 338, 74],
];

export const KamalProgress: React.FC<ProgressPictureProps> = ({ week, todayKey, pickedKey, onPick, streak, boxes, L, N }) => {
  const open = week.reduce((n, d) => n + d.done, 0);
  return (
    <div data-testid="planner-kamal-progress">
      <div data-testid="todo-week-chart" className="relative mx-auto w-full max-w-[26rem]" style={{ aspectRatio: `${POND.w} / ${POND.h}` }}>
        <svg aria-hidden="true" viewBox={`0 0 ${POND.w} ${POND.h}`} className="absolute inset-0 h-full w-full overflow-visible">
          <Ripples x={180} y={338} radii={[96, 122, 152]} />
          <LilyPad x={14} y={20} r={26} turn={200} />
          <LilyPad x={346} y={16} r={28} turn={300} />
          <LilyPad x={30} y={362} r={44} turn={20} />
          <LilyPad x={336} y={368} r={38} turn={160} />
          <LilyPad x={122} y={132} r={20} turn={90} />
          {week.map((d, i) => {
            const [x, y, r] = SPOTS[i];
            const c = countForPicture(d.done, d.scheduled, 10);
            return (
              <g key={d.key} transform={`translate(${x} ${y})`}>
                {d.key === pickedKey && <circle r={r * 1.24} fill="#fff" opacity="0.4" />}
                {c.all ? (
                  <Lotus r={r} heart petals={Array.from({ length: c.all }, (_, k) => ({ id: String(k), lit: k < c.lit }))} />
                ) : (
                  <path d="M0-26C17-4 13 16 0 20C-13 16-17-4 0-26z" fill="#8fc79a" stroke="#4c9560" />
                )}
              </g>
            );
          })}
        </svg>
        {week.map((d, i) => {
          const [x, y, r] = SPOTS[i];
          return (
            <button
              key={d.key}
              type="button"
              data-testid={`planner-day-${d.key}`}
              aria-pressed={d.key === pickedKey}
              aria-label={`${d.label}: ${d.scheduled ? `${N(d.done)}/${N(d.scheduled)}` : L('କୌଣସି କାମ ନଥିଲା', 'कोई काम नहीं', 'no tasks')}`}
              onClick={() => onPick(d.key)}
              className="absolute flex -translate-x-1/2 cursor-pointer items-end justify-center whitespace-nowrap rounded-3xl text-[min(0.875rem,3.8vw)] font-bold leading-none text-[#0c3c44]"
              style={{ left: pct((x / POND.w) * 100), top: pct(((y - r) / POND.h) * 100), width: pct(((r * 2.2) / POND.w) * 100), height: pct(((r * 2 + 27) / POND.h) * 100) }}
            >
              <span className={`rounded-full px-1.5 py-0.5 ${d.key === todayKey ? 'bg-white/70 text-[#a51d55]' : ''}`}>
                {d.label}
                {d.scheduled ? ` ${N(d.done)}/${N(d.scheduled)}` : ''}
              </span>
            </button>
          );
        })}
      </div>
      <section className="dj-pl-card mt-3 space-y-2.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <b className="flex items-center gap-1.5 text-[1.0625rem] text-dj-text">
            <Flame className="h-5 w-5 text-[#d9610c]" aria-hidden="true" />
            {L(`${N(streak)} ଦିନ ଲଗାତାର`, `${N(streak)} दिन लगातार`, streak === 1 ? '1 day in a row' : `${streak} days in a row`)}
          </b>
          <b className="text-right text-[0.9375rem] leading-tight text-dj-accent">
            {L(`୭ ଦିନରେ ${N(open)} ପାଖୁଡ଼ା`, `७ दिन में ${N(open)} पंखुड़ी`, `${open} ${open === 1 ? 'petal' : 'petals'} in 7 days`)}
          </b>
        </div>
        <ul className={`grid gap-2 ${boxes.length > 3 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {boxes.map((b) => (
            <li key={b.id} data-testid={`planner-ring-${b.id}`} className="rounded-2xl px-1 py-2 text-center" style={{ background: `${b.onPaper}17` }}>
              <b className="block text-[1rem]" style={{ color: b.onPaper }}>
                {b.text}
              </b>
              <span className="text-[0.8125rem] font-semibold text-dj-muted">{b.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
