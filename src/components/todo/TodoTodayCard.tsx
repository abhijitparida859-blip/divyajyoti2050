// "Today's tasks" of the Planner, under the first screen: how many are done, the next good time and the
// list itself (open ones by clock time, finished ones last).
import React from 'react';
import { Bell, Check, ChevronRight, Flame, Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { VedicTask } from '../../types/todo';
import { isTaskCompletedOnDate, type DayWindows, type NextWindow } from '../../core/todo/todoPlanner';
import type { TodayProgress } from '../../core/todo/todayAgenda';
import { kindOf } from './plannerKinds';

type Tr = { or: string; hi: string; en: string };

const WINDOW_NAME: Record<NextWindow['name'], Tr> = {
  brahma: { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', hi: 'ब्रह्म मुहूर्त', en: 'Brahma Muhurta' },
  abhijit: { or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', hi: 'अभिजित मुहूर्त', en: 'Abhijit Muhurta' },
  vijaya: { or: 'ବିଜୟ ମୁହୂର୍ତ୍ତ', hi: 'विजय मुहूर्त', en: 'Vijaya Muhurta' },
};

export const MONTH_NAMES: Tr[] = [
  { or: 'ଜାନୁଆରୀ', hi: 'जनवरी', en: 'January' },
  { or: 'ଫେବୃଆରୀ', hi: 'फ़रवरी', en: 'February' },
  { or: 'ମାର୍ଚ୍ଚ', hi: 'मार्च', en: 'March' },
  { or: 'ଏପ୍ରିଲ', hi: 'अप्रैल', en: 'April' },
  { or: 'ମେ', hi: 'मई', en: 'May' },
  { or: 'ଜୁନ୍', hi: 'जून', en: 'June' },
  { or: 'ଜୁଲାଇ', hi: 'जुलाई', en: 'July' },
  { or: 'ଅଗଷ୍ଟ', hi: 'अगस्त', en: 'August' },
  { or: 'ସେପ୍ଟେମ୍ବର', hi: 'सितंबर', en: 'September' },
  { or: 'ଅକ୍ଟୋବର', hi: 'अक्टूबर', en: 'October' },
  { or: 'ନଭେମ୍ବର', hi: 'नवंबर', en: 'November' },
  { or: 'ଡିସେମ୍ବର', hi: 'दिसंबर', en: 'December' },
];

/** How many rows the card shows before "See all tasks". */
export const TODAY_CARD_MAX_ROWS = 4;

export interface TodoTodayCardProps {
  now: Date;
  agenda: VedicTask[];
  progress: TodayProgress;
  streak: number;
  /** The next good muhurta, already checked against Rahu Kaal and Yamagandam. */
  upcoming: NextWindow | null;
  windows: DayWindows;
  getTitle: (task: VedicTask) => string;
  onToggle: (taskId: string) => void;
  onOpenAll: () => void;
  onOpenRoutines: () => void;
}

export const TodoTodayCard: React.FC<TodoTodayCardProps> = ({ now, agenda, progress, streak, upcoming, windows, getTitle, onToggle, onOpenAll, onOpenRoutines }) => {
  const { language, formatNumber: N, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const rows = agenda.slice(0, TODAY_CARD_MAX_ROWS);
  const hidden = agenda.length - rows.length;
  const button = 'flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-1 rounded-2xl border border-dj-line text-[0.875rem] font-semibold text-dj-accent';

  return (
    <section data-testid="todo-today-card" className="dj-pl-card space-y-2.5 p-3.5">
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 text-[1.0625rem] font-bold leading-tight text-dj-text">{L('ଆଜିର କାମ', 'आज के काम', "Today's tasks")}</h2>
        {streak > 0 && (
          <span data-testid="todo-today-streak" className="flex items-center gap-1 text-[0.8125rem] font-semibold text-dj-accent">
            <Flame className="h-4 w-4" aria-hidden="true" />
            {L(`${N(streak)} ଦିନ ଲଗାତାର`, `${N(streak)} दिन लगातार`, streak === 1 ? '1 day in a row' : `${streak} days in a row`)}
          </span>
        )}
        {progress.total > 0 && (
          <span className="rounded-full bg-dj-text/12 px-2.5 py-1 text-[0.8125rem] font-bold text-dj-text">
            {N(progress.done)}/{N(progress.total)}
          </span>
        )}
      </div>

      <p data-testid="todo-today-next-shubh" className="flex items-center gap-1.5 text-[0.8125rem] leading-snug text-dj-muted">
        <Sparkles className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
        <span>
          {L('ପରବର୍ତ୍ତୀ ଶୁଭ ମୁହୂର୍ତ୍ତ', 'अगला शुभ मुहूर्त', 'Next good muhurta')}:{' '}
          <b className="text-dj-good">
            {upcoming
              ? `${WINDOW_NAME[upcoming.name][language]}, ${formatTime(upcoming.start)}`
              : `${L('କାଲି ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'कल ब्रह्म मुहूर्त', 'Tomorrow, Brahma Muhurta')}, ${L('ପ୍ରାୟ', 'लगभग', 'about')} ${formatTime(windows.brahma.start)}`}
          </b>
        </span>
      </p>

      {agenda.length === 0 ? (
        <>
          <p className="text-[0.875rem] leading-snug text-dj-text">
            {L('ଆଜି ପାଇଁ କୌଣସି କାମ ନାହିଁ। ଉପରେ ଲେଖି ଯୋଡ଼ନ୍ତୁ।', 'आज के लिए कोई काम नहीं। ऊपर लिखकर जोड़ें।', 'Nothing for today yet. Type above to add one.')}
          </p>
          <button type="button" data-testid="todo-today-routines" onClick={onOpenRoutines} className={button}>
            {L('ତିଆରି ଦିନଚର୍ଯ୍ୟା ଦେଖନ୍ତୁ', 'तैयार दिनचर्या देखें', 'See ready routines')}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      ) : (
        <ul data-testid="todo-today-list" className="divide-y divide-dj-line/50">
          {rows.map((task) => {
            const done = isTaskCompletedOnDate(task, now);
            const kind = kindOf(task.category);
            return (
              <li key={task.id} className="flex items-center gap-2.5 py-1">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white" style={{ background: kind.color, opacity: done ? 0.5 : 1 }} aria-hidden="true">
                  <kind.Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 py-1">
                  <span className={`block text-[0.9375rem] leading-snug ${done ? 'text-dj-muted line-through' : 'font-semibold text-dj-text'}`}>{getTitle(task)}</span>
                  <span className="flex items-center gap-1 text-[0.75rem] text-dj-muted">
                    {task.alarmEnabled && task.dueTime && !done && <Bell className="h-3.5 w-3.5" aria-hidden="true" />}
                    {task.dueTime ? formatTime(task.dueTime) : L('ସମୟ ନାହିଁ', 'कोई समय नहीं', 'No set time')} · {kind.label[language]}
                  </span>
                </span>
                <button type="button" role="checkbox" aria-checked={done} aria-label={getTitle(task)} data-testid={`todo-today-check-${task.id}`} onClick={() => onToggle(task.id)} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center">
                  <span className={`grid h-7 w-7 place-items-center rounded-full ${done ? 'dj-pl-gold' : 'border-2 border-dj-accent/70'}`}>{done && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {agenda.length > 0 && (
        <button type="button" data-testid="todo-today-see-all" onClick={onOpenAll} className={button}>
          {L('ସବୁ କାମ ଦେଖନ୍ତୁ', 'सारे काम देखें', 'See all tasks')}
          {hidden > 0 && <span className="text-dj-muted">(+{N(hidden)})</span>}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
