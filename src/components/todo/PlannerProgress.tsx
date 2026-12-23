// "My progress": a gold dial with one ring for each guna and one for the focus minutes and the last seven days
// as small dials (the river and the lotus draw the same numbers their own way), then the focus timer. Every number is counted from the user's own list.
import React, { useMemo, useState } from 'react';
import { Flame, Play } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { VedicTask } from '../../types/todo';
import { WEEKDAY_METADATA, dayKey } from '../../core/todo/todoPlanner';
import { FOCUS_COLOR, GUNA_COLOR, GUNA_LABEL, dayRecord } from '../../core/todo/plannerView';
import { PlannerIcon } from './PlannerIcons';
import { LookProgress } from './look/lookParts';
import { usePlannerLook } from './plannerSkin';

/** Letters in the colour of a guna on light paper. */
const ON_PAPER: Record<string, string> = { Sattva: '#1f6aa8', Rajas: '#a3560a', Tamas: '#ad3458', focus: '#6b3fb8' };

/** Minutes of focus that fill the whole ring: one muhurta. */
const FOCUS_FULL_MIN = 48;

const Arc: React.FC<{ r: number; w: number; share: number; color: string; c?: number }> = ({ r, w, share, color, c = 150 }) => {
  const len = 2 * Math.PI * r;
  return (
    <>
      <circle cx={c} cy={c} r={r} fill="none" stroke="#1c2546" strokeWidth={w} />
      {share > 0 && (
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={`${len * Math.min(1, share)} ${len}`}
          transform={`rotate(-90 ${c} ${c})`}
          style={{ transition: 'stroke-dasharray 0.6s' }}
        />
      )}
    </>
  );
};

export interface PlannerProgressProps {
  tasks: VedicTask[];
  now: Date;
  streak: number;
  focusSecondsByDay: Record<string, number>;
  onStartFocus: () => void;
}

export const PlannerProgress: React.FC<PlannerProgressProps> = React.memo(({ tasks, now, streak, focusSecondsByDay, onStartFocus }) => {
  const { language, formatNumber: N } = useI18n();
  const look = usePlannerLook();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const todayKey = dayKey(now);
  const [picked, setPicked] = useState<string | null>(null);

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i);
        return { key: dayKey(date), date, ...dayRecord(tasks, date) };
      }),
    [tasks, todayKey]
  );
  const day = week.find((d) => d.key === picked) ?? week[6];
  const isToday = day.key === todayKey;
  const focusMin = Math.floor((focusSecondsByDay[day.key] || 0) / 60);
  const rings = [
    ...(['Sattva', 'Rajas', 'Tamas'] as const)
      .filter((g) => g !== 'Tamas' || day.byGuna.Tamas.scheduled > 0)
      .map((g) => ({ id: g, color: GUNA_COLOR[g], label: GUNA_LABEL[g][language], text: `${N(day.byGuna[g].done)}/${N(day.byGuna[g].scheduled)}`, share: day.byGuna[g].scheduled ? day.byGuna[g].done / day.byGuna[g].scheduled : 0 })),
    { id: 'focus', color: FOCUS_COLOR, label: L('ଫୋକସ୍', 'फोकस', 'Focus'), text: L(`${N(focusMin)} ମି`, `${N(focusMin)} मि`, `${focusMin} min`), share: focusMin / FOCUS_FULL_MIN },
  ];
  const w = rings.length > 3 ? 11 : 14;
  const dayName = isToday ? L('ଆଜି', 'आज', 'Today') : WEEKDAY_METADATA[day.date.getDay()].name[language];

  const focusCard = (
    <section className="dj-pl-card flex items-center gap-3 p-3">
      <span className="dj-pl-coin grid h-12 w-12 shrink-0 place-items-center rounded-full" aria-hidden="true">
        <PlannerIcon id="timer" className="h-7 w-7" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[1rem] font-bold leading-snug text-dj-text">{L('ଫୋକସ୍: ୧ ଘଡ଼ି', 'फोकस: १ घटी', 'Focus: 1 Ghati')}</p>
        <p className="text-[0.8125rem] text-dj-muted">{L('୨୪ ମିନିଟ୍, ଦୀପ ସହ', '२४ मिनट, दीप के साथ', '24 minutes, with the lamp')}</p>
      </div>
      <button type="button" data-testid="planner-progress-focus" onClick={onStartFocus} aria-label={L('ଆରମ୍ଭ କରନ୍ତୁ', 'शुरू करें', 'Start')} className="dj-pl-gold grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full active:scale-95">
        <Play className="h-5 w-5 translate-x-px" aria-hidden="true" />
      </button>
    </section>
  );

  if (look !== 'ghadi')
    return (
      <>
        <LookProgress
          look={look}
          week={week.map((d) => ({ key: d.key, done: d.done, scheduled: d.scheduled, label: d.key === todayKey ? L('ଆଜି', 'आज', 'Today') : WEEKDAY_METADATA[d.date.getDay()].short[language] }))}
          todayKey={todayKey}
          pickedKey={day.key}
          onPick={setPicked}
          streak={streak}
          boxes={rings.map((r) => ({ id: r.id, label: r.label, text: r.text, onDark: r.color, onPaper: ON_PAPER[r.id] }))}
          L={L}
          N={N}
        />
        {focusCard}
      </>
    );

  return (
    <>
      <div data-testid="planner-progress-dial" className="relative mx-auto w-[min(19rem,80vw)]">
        <svg viewBox="0 0 300 300" className="block h-auto w-full" role="img" aria-label={`${dayName}: ${N(day.done)}/${N(day.scheduled)}`}>
          <defs>
            <linearGradient id="djDialGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff0b8" />
              <stop offset="0.3" stopColor="#c9922e" />
              <stop offset="0.55" stopColor="#ffe29a" />
              <stop offset="1" stopColor="#7a4d10" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="150" r="144" fill="#0a1233" stroke="url(#djDialGold)" strokeWidth="7" />
          {Array.from({ length: 60 }, (_, i) => (
            <line key={i} x1="150" y1="13" x2="150" y2={i % 5 ? 18 : 24} stroke="#ffe29a" strokeWidth={i % 5 ? 1 : 2.4} transform={`rotate(${i * 6} 150 150)`} />
          ))}
          {rings.map((r, i) => (
            <Arc key={r.id} r={112 - i * (w + 6)} w={w} share={r.share} color={r.color} />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span data-testid="planner-progress-count" className="dj-pl-num text-[2.125rem]">
            {N(day.done)}/{N(day.scheduled)}
          </span>
          <span className="text-[0.75rem] text-dj-muted">
            {day.scheduled === 0
              ? L('କୌଣସି କାମ ନଥିଲା', 'कोई काम नहीं', 'No tasks')
              : isToday
                ? L('ଆଜି ପୂରା', 'आज पूरे', 'done today')
                : L(`${dayName}, ପୂରା`, `${dayName} को पूरे`, `done on ${dayName}`)}
          </span>
        </div>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.8125rem] font-semibold text-dj-text">
        {rings.map((r) => (
          <li key={r.id} data-testid={`planner-ring-${r.id}`} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
            {r.label} {r.text}
          </li>
        ))}
      </ul>
      <p className="text-center text-[0.75rem] text-dj-muted">
        {L(`ଫୋକସ୍‌ର ପୂରା ଘେରା = ${N(48)} ମିନିଟ୍ (${N(1)} ମୁହୂର୍ତ୍ତ)`, `फोकस का पूरा घेरा = ${N(48)} मिनट (${N(1)} मुहूर्त)`, 'A full focus ring = 48 minutes (1 muhurta)')}
      </p>

      <section className="dj-pl-card space-y-2.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[1rem] font-bold text-dj-text">{L('ଗତ ୭ ଦିନ', 'पिछले ७ दिन', 'Last 7 days')}</h3>
          <span className="flex items-center gap-1 text-[0.8125rem] font-semibold text-dj-accent">
            <Flame className="h-4 w-4" aria-hidden="true" />
            {L(`${N(streak)} ଦିନ ଲଗାତାର`, `${N(streak)} दिन लगातार`, streak === 1 ? '1 day in a row' : `${streak} days in a row`)}
          </span>
        </div>
        <div data-testid="todo-week-chart" className="grid grid-cols-7">
          {week.map((d) => {
            const on = d.key === day.key;
            const label = d.key === todayKey ? L('ଆଜି', 'आज', 'Today') : WEEKDAY_METADATA[d.date.getDay()].short[language];
            return (
              <button
                key={d.key}
                type="button"
                data-testid={`planner-day-${d.key}`}
                aria-pressed={on}
                aria-label={`${label}: ${d.scheduled ? `${N(d.done)}/${N(d.scheduled)}` : L('କୌଣସି କାମ ନଥିଲା', 'कोई काम नहीं', 'no tasks')}`}
                onClick={() => setPicked(d.key)}
                className={`flex min-h-[2.75rem] cursor-pointer flex-col items-center gap-1 rounded-xl py-1 ${on ? 'bg-dj-text/12' : ''}`}
              >
                <svg viewBox="0 0 40 40" className="h-auto w-[min(2.375rem,92%)]" aria-hidden="true">
                  <circle cx="20" cy="20" r="18.8" fill="#0a1233" stroke="#d9a53c" strokeWidth="1.6" />
                  <Arc c={20} r={14.5} w={3.4} share={d.scheduled ? d.done / d.scheduled : 0} color={d.key === todayKey ? '#ffd35e' : '#35d38c'} />
                  <text x="20" y="24.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
                    {d.scheduled ? N(d.done) : '-'}
                  </text>
                </svg>
                <span className={`text-[min(0.75rem,3.2vw)] font-semibold leading-tight ${d.key === todayKey ? 'text-dj-accent' : 'text-dj-muted'}`}>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {focusCard}
    </>
  );
});
