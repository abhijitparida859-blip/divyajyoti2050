// Two small things of the first page: the one line about tasks left over from the last days, and the button that
// opens the Mala or the Meditation page for a task of that kind.
import React, { useState } from 'react';
import { Check, ChevronDown, History, Play } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { VedicTask } from '../../types/todo';
import { dayKey } from '../../core/todo/todoPlanner';
import { dateOfKey } from '../../core/todo/taskPlan';
import type { PracticePage } from '../../core/todo/practicePage';

export interface PlannerMissedLineProps {
  now: Date;
  /** Latest day first (missedTasks). */
  tasks: VedicTask[];
  getTitle: (task: VedicTask) => string;
  dayLabel: (d: Date) => string;
  onToday: (ids: string[]) => void;
  onDone: (id: string) => void;
  onLeave: (ids: string[]) => void;
}

export const PlannerMissedLine: React.FC<PlannerMissedLineProps> = ({ now, tasks, getTitle, dayLabel, onToday, onDone, onLeave }) => {
  const { language, formatNumber: N } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [open, setOpen] = useState(false);
  if (!tasks.length) return null;
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const n = tasks.length;
  const all = tasks.map((t) => t.id);
  const line = tasks.every((t) => t.dueDate === yesterday)
    ? L(`କାଲିର ${N(n)}ଟି କାମ ବାକି`, `कल ${n === 1 ? 'का' : 'के'} ${N(n)} काम बाकी`, `${n} ${n === 1 ? 'task' : 'tasks'} left from yesterday`)
    : L(`ଗତ ଦିନର ${N(n)}ଟି କାମ ବାକି`, `पिछले दिनों ${n === 1 ? 'का' : 'के'} ${N(n)} काम बाकी`, `${n} ${n === 1 ? 'task' : 'tasks'} left from earlier`);
  const gold = 'dj-pl-gold min-h-[2.75rem] shrink-0 cursor-pointer rounded-full px-3.5 text-[0.8125rem] font-bold active:scale-95';
  return (
    <section data-testid="planner-missed" className="dj-pl-card py-1 pl-3 pr-1.5">
      <div className="flex items-center gap-2">
        <button type="button" data-testid="planner-missed-open" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-[2.75rem] min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
          <History className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[0.875rem] font-semibold leading-snug text-dj-text">{line}</span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-dj-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <button type="button" data-testid="planner-missed-today" onClick={() => onToday(all)} className={gold}>
          {L('ଆଜି ରଖନ୍ତୁ', 'आज रखें', 'Keep for today')}
        </button>
      </div>
      {open && (
        <div className="pb-1.5">
          <ul className="divide-y divide-dj-line/50">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-1.5 py-0.5">
                <button type="button" data-testid={`planner-missed-done-${t.id}`} aria-label={`${L('ହୋଇଯାଇଥିଲା', 'हो गया था', 'It was done')}: ${getTitle(t)}`} onClick={() => onDone(t.id)} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center">
                  <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-dj-accent/70 text-dj-accent">
                    <Check className="h-4 w-4 opacity-40" strokeWidth={3} aria-hidden="true" />
                  </span>
                </button>
                <span className="min-w-0 flex-1 py-1 leading-snug">
                  <span className="line-clamp-2 text-[0.875rem] font-semibold text-dj-text">{getTitle(t)}</span>
                  <span className="block text-[0.75rem] text-dj-muted">{dayLabel(dateOfKey(t.dueDate!))}</span>
                </span>
                {n > 1 && (
                  <button type="button" data-testid={`planner-missed-today-${t.id}`} onClick={() => onToday([t.id])} className="min-h-[2.75rem] shrink-0 cursor-pointer rounded-full border border-dj-line px-3 text-[0.8125rem] font-semibold text-dj-accent">
                    {L('ଆଜି', 'आज', 'Today')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="flex flex-wrap items-center justify-between gap-x-3 text-[0.75rem] leading-snug text-dj-muted">
            <span className="min-w-0 flex-1 basis-[10rem]">{L('ହୋଇଯାଇଥିଲେ ଗୋଲ ଚିହ୍ନ ଛୁଅନ୍ତୁ', 'हो चुका हो तो गोल निशान छुएँ', 'If it was done, touch the round mark')}</span>
            <button type="button" data-testid="planner-missed-leave" onClick={() => onLeave(all)} className="min-h-[2.75rem] cursor-pointer px-2 text-[0.8125rem] font-semibold text-dj-muted underline">
              {L('ଥାଉ, ଛାଡ଼ନ୍ତୁ', 'रहने दें', 'Leave them')}
            </button>
          </p>
        </div>
      )}
    </section>
  );
};

/** "Start japa" / "Start meditation": opens that very page. `name` is written where the task does not stand right above. */
export const PracticeButton: React.FC<{ page: PracticePage; testId: string; name?: string }> = ({ page, testId, name }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <button
      type="button"
      data-testid={testId}
      data-page={page}
      onClick={() => {
        window.location.hash = page;
      }}
      className="flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 dj-pl-card !border-dj-good/60 px-3 py-1.5 text-[0.875rem] font-bold leading-snug text-dj-text active:scale-[0.99]"
    >
      <Play className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
      <span className="min-w-0">
        {page === 'mala' ? L('ଜପ ଆରମ୍ଭ କରନ୍ତୁ', 'जप शुरू करें', 'Start japa') : L('ଧ୍ୟାନ ଆରମ୍ଭ କରନ୍ତୁ', 'ध्यान शुरू करें', 'Start meditation')}
        {name && <span className="block text-[0.75rem] font-normal text-dj-muted">{name}</span>}
      </span>
    </button>
  );
};
