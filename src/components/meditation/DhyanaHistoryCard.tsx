// "My meditation" (Meditation → journey): the real minutes kept on the phone per day, as 30 day
// bars or 12 month bars, with plain totals. A day with no session shows an empty bar.
import React, { useMemo, useState } from 'react';
import { CalendarDays, Flame, Trophy, TrendingUp } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { PracticePicture } from './look/YogiFigure';
import { buildDhyanaHistory, buildDhyanaMonths, dhyanaMinutes, longestDhyanaStreak } from '../../core/meditation/dhyanaHistory';

interface Props {
  language: Language;
  formatNumber: (n: number | string) => string;
  /** Seconds per day key ('YYYY-MM-DD'). */
  history: Record<string, number>;
  streakDays: number;
  sessions: number;
  /** For tests: the day treated as today. */
  today?: Date;
}

const MONTHS: Record<Language, string[]> = {
  or: ['ଜାନୁ', 'ଫେବ୍ରୁ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const DhyanaHistoryCard: React.FC<Props> = ({ language, formatNumber, history, streakDays, sessions, today }) => {
  const t = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [view, setView] = useState<'days' | 'months'>('days');
  const ref = useMemo(() => today ?? new Date(), [today]);
  const sum = useMemo(() => buildDhyanaHistory(history, 30, ref), [history, ref]);
  const months = useMemo(() => buildDhyanaMonths(history, 12, ref), [history, ref]);
  const longest = useMemo(() => longestDhyanaStreak(history), [history]);
  const hasAny = Object.values(history).some(v => typeof v === 'number' && v > 0);

  const fmtMonth = (_y: number, m: number) => MONTHS[language][m];
  const fmtDay = (d: Date) => `${formatNumber(d.getDate())} ${MONTHS[language][d.getMonth()]}`;

  const bars = view === 'days' ? sum.days.map(d => ({ key: d.key, count: d.count })) : months.map(m => ({ key: m.key, count: m.count }));
  const max = Math.max(1, ...bars.map(b => b.count));
  const W = 320;
  const H = 120;
  const gap = view === 'days' ? 2 : 6;
  const bw = (W - gap * (bars.length - 1)) / bars.length;
  const todayKey = sum.days[sum.days.length - 1]?.key;
  const m = (sec: number) => formatNumber(dhyanaMinutes(sec));
  const minWord = t('ମିନିଟ୍', 'मिनट', 'min');
  const weekDelta = dhyanaMinutes(sum.thisWeek) - dhyanaMinutes(sum.lastWeek);
  const lifetime = Object.values(history).reduce((a, b) => a + (typeof b === 'number' && b > 0 ? b : 0), 0);

  const stat = (id: string, icon: React.ReactNode, label: string, value: string, sub?: string) => (
    <div data-testid={`dhyana-history-stat-${id}`} className="min-w-0 rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
      <div className="flex items-center gap-1 text-[0.6875rem] font-semibold text-dj-muted">
        {icon}
        <span className="min-w-0 break-words leading-tight">{label}</span>
      </div>
      <div className="mt-0.5 break-words text-lg leading-tight font-extrabold tabular-nums text-dj-text">{value}</div>
      {sub && <div className="line-clamp-2 text-[0.6875rem] leading-tight text-dj-muted">{sub}</div>}
    </div>
  );

  if (!hasAny) {
    return (
      <section data-testid="dhyana-history-empty" className="rounded-3xl border border-dj-line bg-dj-surface p-4 text-center text-dj-text">
        <PracticePicture id="own" className="mx-auto mb-3 h-36 w-36 rounded-full" />
        <h3 className="text-base font-bold">{t('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଧ୍ୟାନ ନାହିଁ', 'अभी तक कोई ध्यान नहीं', 'No meditation yet')}</h3>
        <p className="mt-1 text-sm leading-snug text-dj-muted">
          {t(
            'ପ୍ରଥମ ଅଭ୍ୟାସ କଲା ମାତ୍ରେ ଆପଣଙ୍କ ୩୦ ଦିନ ଓ ୧୨ ମାସର ଗ୍ରାଫ୍ ଏଠାରେ ଆରମ୍ଭ ହେବ।',
            'पहला अभ्यास करते ही आपका ३० दिन और १२ महीने का ग्राफ़ यहाँ शुरू हो जाएगा।',
            'Your graph of 30 days and 12 months begins here with the first practice.'
          )}
        </p>
      </section>
    );
  }

  return (
    <div data-testid="dhyana-history" className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {stat('lifetime', <TrendingUp className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />, t('ମୋଟ ଧ୍ୟାନ', 'कुल ध्यान', 'All meditation'), `${m(lifetime)} ${minWord}`, `${formatNumber(sessions)} ${t('ଅଭ୍ୟାସ', 'सत्र', 'sessions')}`)}
        {stat('streak', <Flame className="h-3.5 w-3.5 text-dj-accent-2" aria-hidden="true" />, t('ଲଗାତାର', 'लगातार', 'In a row'), `${formatNumber(streakDays)} ${t('ଦିନ', 'दिन', 'days')}`, `${t('ସର୍ବାଧିକ', 'सबसे लंबा', 'Longest')} ${formatNumber(longest)}`)}
        {stat(
          'week',
          <CalendarDays className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />,
          t('ଏହି ୭ ଦିନ', 'पिछले ७ दिन', 'Last 7 days'),
          `${m(sum.thisWeek)} ${minWord}`,
          weekDelta === 0
            ? t('ପୂର୍ବ ୭ ଦିନ ସହ ସମାନ', 'पहले के ७ दिन जितना', 'Same as the 7 before')
            : `${weekDelta > 0 ? '+' : '−'}${formatNumber(Math.abs(weekDelta))} ${t('ପୂର୍ବ ୭ ଦିନଠାରୁ', 'पहले के ७ दिन से', 'vs the 7 before')}`
        )}
        {stat(
          'best',
          <Trophy className="h-3.5 w-3.5 text-dj-good" aria-hidden="true" />,
          t('୩୦ ଦିନରେ ସର୍ବାଧିକ', '३० दिन में सबसे ज़्यादा', 'Best of 30 days'),
          sum.best ? `${m(sum.best.count)} ${minWord}` : formatNumber(0),
          sum.best ? fmtDay(sum.best.date) : undefined
        )}
      </div>

      <section className="rounded-3xl border border-dj-line bg-dj-surface p-3 text-dj-text">
        <div role="radiogroup" aria-label={t('ସମୟ', 'समय', 'Period')} className="grid grid-cols-2 gap-1 rounded-2xl bg-dj-surface-2 p-1">
          {(['days', 'months'] as const).map(v => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={view === v}
              data-testid={`dhyana-history-view-${v}`}
              onClick={() => setView(v)}
              className={`min-h-[2.75rem] rounded-xl px-2 text-[0.8125rem] font-semibold ${view === v ? 'bg-dj-surface text-dj-text shadow' : 'text-dj-muted'}`}
            >
              {v === 'days' ? t('୩୦ ଦିନ', '३० दिन', '30 days') : t('୧୨ ମାସ', '१२ महीने', '12 months')}
            </button>
          ))}
        </div>

        <svg data-testid="dhyana-history-bars" viewBox={`0 0 ${W} ${H + 18}`} className="mt-3 h-auto w-full" role="img" aria-label={t('ଧ୍ୟାନ ଗ୍ରାଫ୍', 'ध्यान ग्राफ़', 'Meditation graph')}>
          <line x1="0" x2={W} y1={H} y2={H} stroke="rgb(var(--dj-line))" strokeWidth="1" />
          {bars.map((b, i) => {
            const h = b.count > 0 ? Math.max(3, (b.count / max) * (H - 14)) : 0;
            const x = i * (bw + gap);
            const isToday = view === 'days' && b.key === todayKey;
            return (
              <g key={b.key}>
                {b.count > 0 ? (
                  <rect x={x} y={H - h} width={bw} height={h} rx={Math.min(3, bw / 2)} fill={isToday ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-good))'} opacity={isToday ? 1 : 0.85} />
                ) : (
                  <rect x={x} y={H - 2} width={bw} height={2} rx={1} fill="rgb(var(--dj-line))" />
                )}
                <title>{`${b.key}: ${dhyanaMinutes(b.count)} ${minWord}`}</title>
              </g>
            );
          })}
          {view === 'days'
            ? [0, 7, 14, 21, 29].map(i => (
                <text key={i} x={Math.min(W - 2, Math.max(2, i * (bw + gap) + bw / 2))} y={H + 14} fontSize="11.5" textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'} fill="rgb(var(--dj-muted))">
                  {i === 29 ? t('ଆଜି', 'आज', 'Today') : fmtDay(sum.days[i].date)}
                </text>
              ))
            : months.map((m, i) =>
                i % 2 === 1 || i === months.length - 1 ? (
                  <text key={m.key} x={i * (bw + gap) + bw / 2} y={H + 14} fontSize="11.5" textAnchor="middle" fill="rgb(var(--dj-muted))">
                    {fmtMonth(m.year, m.month)}
                  </text>
                ) : null
              )}
        </svg>

        <p data-testid="dhyana-history-line" className="mt-2 text-sm leading-snug text-dj-muted">
          {view === 'days'
            ? t(
                `୩୦ ଦିନରେ ${formatNumber(sum.activeDays)} ଦିନ ଧ୍ୟାନ, ମୋଟ ${m(sum.total)} ମିନିଟ୍।`,
                `३० में से ${formatNumber(sum.activeDays)} दिन ध्यान, कुल ${m(sum.total)} मिनट।`,
                `Meditation on ${sum.activeDays} of 30 days, ${m(sum.total)} min in all.`
              )
            : t(
                `୧୨ ମାସରେ ମୋଟ ${m(months.reduce((n, x) => n + x.count, 0))} ମିନିଟ୍ ଧ୍ୟାନ।`,
                `१२ महीनों में कुल ${m(months.reduce((n, x) => n + x.count, 0))} मिनट ध्यान।`,
                `${m(months.reduce((n, x) => n + x.count, 0))} min of meditation in 12 months.`
              )}
        </p>
      </section>
    </div>
  );
};
