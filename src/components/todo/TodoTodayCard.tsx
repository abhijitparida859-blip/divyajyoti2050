// ============================================================================
//  AAJ KE KAAM — top card of the phone-first To-do page (#todo)
//  • Header: date, done/total ring, streak, next shubh time and next task
//  • One-line add: type, pick "no time" / next shubh time / own time, tap +
//    (a time inside Rahu Kaal / Yamaganda shows the nearest good time)
//  • Today's list: tick to finish; open first by clock time, finished last
//  Theme-aware (dj-* tokens), rem font sizes, 44px tap targets.
// ============================================================================
import React, { useMemo, useState } from 'react';
import { Bell, Check, ChevronRight, Clock, Flame, Plus, SlidersHorizontal, Sparkles, TriangleAlert } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import type { VedicTask } from '../../types/todo';
import {
  evaluateTaskTimeSafety,
  isTaskCompletedOnDate,
  type DayWindows,
  type LiveAstroChronometry,
  type NextWindow,
  WEEKDAY_METADATA,
} from '../../core/todo/todoPlanner';
import { nextOpenTimedTask, type TodayProgress } from '../../core/todo/todayAgenda';
import { CATEGORY_COLOR, CATEGORY_LABEL, nextTaskLine } from '../../core/todo/plannerView';
import { VedicTimePickerModal } from './VedicTimePickerModal';
import { TwinkleStars } from '../common/TwinkleStars';

type Tr = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tr) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

const TXT = {
  title: { or: 'ଆଜିର କାମ', hi: 'आज के काम', en: "Today's tasks" },
  addPlaceholder: { or: 'ନୂଆ କାମ ଲେଖନ୍ତୁ…', hi: 'नया काम लिखें…', en: 'Write a new task…' },
  add: { or: 'ଯୋଡ଼ନ୍ତୁ', hi: 'जोड़ें', en: 'Add' },
  noTime: { or: 'ସମୟ ନାହିଁ', hi: 'समय नहीं', en: 'No time' },
  ownTime: { or: 'ସମୟ ବାଛନ୍ତୁ', hi: 'समय चुनें', en: 'Pick time' },
  more: { or: 'ଅଧିକ ବିକଳ୍ପ', hi: 'और विकल्प', en: 'More options' },
  nextShubh: { or: 'ପରବର୍ତ୍ତୀ ଶୁଭ ସମୟ', hi: 'अगला शुभ समय', en: 'Next good time' },
  noShubhLeft: { or: 'ଆଜି ଆଉ ଶୁଭ ମୁହୂର୍ତ୍ତ ବାକି ନାହିଁ', hi: 'आज कोई शुभ मुहूर्त बाकी नहीं', en: 'No good muhurta left today' },
  nextTask: { or: 'ପରବର୍ତ୍ତୀ କାମ', hi: 'अगला काम', en: 'Next task' },
  tomorrowBrahma: { or: 'କାଲି ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', hi: 'कल ब्रह्म मुहूर्त', en: 'Tomorrow, Brahma Muhurta' },
  about: { or: 'ପ୍ରାୟ', hi: 'लगभग', en: 'about' },
  noTaskYet: { or: 'ଆଜି କୌଣସି କାମ ନାହିଁ', hi: 'आज कोई काम नहीं', en: 'Nothing planned today' },
  addBelow: { or: 'ତଳେ ଲେଖି ଯୋଡ଼ନ୍ତୁ', hi: 'नीचे लिखकर जोड़ें', en: 'Type below to add one' },
  allDoneShort: { or: 'ସବୁ କାମ ସରିଲା', hi: 'सारे काम पूरे', en: 'All done' },
  planTomorrow: { or: 'କାଲିର ଯୋଜନା କରନ୍ତୁ', hi: 'कल की योजना बनाएँ', en: 'Plan tomorrow' },
  anyTime: { or: 'ସମୟ ନାହିଁ', hi: 'कोई समय नहीं', en: 'No set time' },
  empty: {
    or: 'ଆଜି ପାଇଁ କୌଣସି କାମ ନାହିଁ। ଉପରେ ଲେଖି ଯୋଡ଼ନ୍ତୁ।',
    hi: 'आज के लिए कोई काम नहीं। ऊपर लिखकर जोड़ें।',
    en: 'Nothing for today yet. Type above to add one.',
  },
  allDone: { or: 'ଆଜିର ସବୁ କାମ ସରିଲା', hi: 'आज के सारे काम पूरे', en: 'All done for today' },
  seeAll: { or: 'ସବୁ କାମ ଦେଖନ୍ତୁ', hi: 'सारे काम देखें', en: 'See all tasks' },
  streakDays: { or: 'ଦିନ ଧାରା', hi: 'दिन लगातार', en: 'day streak' },
  useTime: { or: 'ଏହା ରଖନ୍ତୁ', hi: 'यह रखें', en: 'Use it' },
  added: { or: 'ଯୋଡ଼ାଗଲା', hi: 'जुड़ गया', en: 'Added' },
} satisfies Record<string, Tr>;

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

type TimeMode = 'none' | 'shubh' | 'own';

export interface TodoTodayCardProps {
  now: Date;
  agenda: VedicTask[];
  progress: TodayProgress;
  streak: number;
  upcoming: NextWindow | null;
  windows: DayWindows;
  chronometry: LiveAstroChronometry;
  getTitle: (task: VedicTask) => string;
  onToggle: (taskId: string) => void;
  onQuickAdd: (title: string, dueTime?: string) => void;
  onOpenFullForm: (draftTitle: string) => void;
  onOpenAll: () => void;
}

const ProgressRing: React.FC<{ pct: number; label: string }> = ({ pct, label }) => {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-14 h-14 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 52 52" className="w-14 h-14 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" strokeWidth="5" className="stroke-dj-line" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-dj-accent transition-all duration-500"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[0.75rem] font-bold text-dj-text">{label}</span>
    </div>
  );
};

export const TodoTodayCard: React.FC<TodoTodayCardProps> = ({
  now,
  agenda,
  progress,
  streak,
  upcoming,
  windows,
  chronometry,
  getTitle,
  onToggle,
  onQuickAdd,
  onOpenFullForm,
  onOpenAll,
}) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (tr: Tr) => pick(language, tr);
  const [draft, setDraft] = useState('');
  const [timeMode, setTimeMode] = useState<TimeMode>('none');
  const [ownTime, setOwnTime] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const chosenTime =
    timeMode === 'shubh' ? upcoming?.start : timeMode === 'own' ? ownTime || undefined : undefined;

  const safety = useMemo(
    () => (chosenTime ? evaluateTaskTimeSafety(chosenTime, windows, chronometry) : null),
    [chosenTime, windows, chronometry]
  );

  const nextTask = useMemo(() => nextOpenTimedTask(agenda, now), [agenda, now]);
  const nextLine = useMemo(
    () => nextTaskLine(agenda, t => isTaskCompletedOnDate(t, now), nextTask),
    [agenda, now, nextTask]
  );
  const rows = agenda.slice(0, TODAY_CARD_MAX_ROWS);
  const hiddenCount = agenda.length - rows.length;

  // Own month names (Android WebView / older phones often lack Odia locale data)
  const dateLabel = useMemo(() => {
    const weekday = WEEKDAY_METADATA[now.getDay()]?.name;
    const month = MONTH_NAMES[now.getMonth()];
    return `${weekday ? L(weekday) : ''}, ${formatNumber(now.getDate())} ${month ? L(month) : ''}`;
  }, [language, now.getFullYear(), now.getMonth(), now.getDate()]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const title = draft.trim();
    if (!title) return;
    onQuickAdd(title, chosenTime);
    setDraft('');
    setTimeMode('none');
    setOwnTime('');
    setFlash(`${L(TXT.added)}: ${title}`);
    window.setTimeout(() => setFlash(null), 2500);
  };

  const countdown = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return pick(language, { or: `${formatNumber(m)} ମି.`, hi: `${formatNumber(m)} मि.`, en: `${m} min` });
    return pick(language, {
      or: `${formatNumber(h)} ଘ. ${formatNumber(m)} ମି.`,
      hi: `${formatNumber(h)} घं. ${formatNumber(m)} मि.`,
      en: `${h} h ${m} min`,
    });
  };

  const chip = (active: boolean) =>
    `min-h-[2.5rem] px-3 rounded-full text-[0.8125rem] font-semibold border transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
      active ? 'bg-dj-accent text-dj-on-accent border-dj-accent' : 'bg-dj-surface-2 text-dj-text border-dj-line'
    }`;

  return (
    <section
      data-testid="todo-today-card"
      className="rounded-3xl border border-dj-line bg-dj-surface dj-gloss p-4 sm:p-5 space-y-4"
    >
      {showPicker && (
        <VedicTimePickerModal
          initialTime={ownTime || upcoming?.start || '09:00 AM'}
          onConfirm={tStr => {
            setOwnTime(tStr);
            setTimeMode('own');
          }}
          onClose={() => setShowPicker(false)}
        />
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        <ProgressRing
          pct={progress.pct}
          label={`${formatNumber(progress.done)}/${formatNumber(progress.total)}`}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.25rem] font-bold text-dj-text leading-tight flex items-center gap-1">
            {L(TXT.title)}
            <TwinkleStars seed={7} />
          </h2>
          <p className="text-[0.8125rem] text-dj-muted truncate">{dateLabel}</p>
        </div>
        {streak > 0 && (
          <span
            data-testid="todo-today-streak"
            className="flex items-center gap-1 text-[0.8125rem] font-bold text-dj-accent bg-dj-accent/10 rounded-full px-2.5 py-1 shrink-0"
          >
            <Flame className="w-4 h-4" aria-hidden="true" />
            {formatNumber(streak)} <span className="sr-only">{L(TXT.streakDays)}</span>
          </span>
        )}
      </div>

      {/* Next shubh time + next task */}
      <div className="grid grid-cols-2 gap-2">
        <div data-testid="todo-today-next-shubh" className="rounded-2xl bg-dj-surface-2 px-3 py-2.5">
          <p className="text-[0.6875rem] font-semibold text-dj-muted flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-dj-good" aria-hidden="true" />
            {L(TXT.nextShubh)}
          </p>
          {upcoming ? (
            <p className="text-[0.875rem] font-bold text-dj-text leading-snug">
              {L(WINDOW_NAME[upcoming.name])} · {formatTime(upcoming.start)}
              <span className="block text-[0.75rem] font-medium text-dj-muted">{countdown(upcoming.startsInMin)}</span>
            </p>
          ) : (
            <p className="text-[0.875rem] font-bold text-dj-text leading-snug">
              {L(TXT.tomorrowBrahma)}
              <span className="block text-[0.75rem] font-medium text-dj-muted">
                {L(TXT.about)} {formatTime(windows.brahma.start)}
              </span>
            </p>
          )}
        </div>
        <div className="rounded-2xl bg-dj-surface-2 px-3 py-2.5">
          <p className="text-[0.6875rem] font-semibold text-dj-muted flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-dj-info" aria-hidden="true" />
            {L(TXT.nextTask)}
          </p>
          {nextLine.kind === 'task' ? (
            <p className="text-[0.875rem] font-bold text-dj-text leading-snug" data-testid="todo-today-next-task">
              <span className="block line-clamp-2">{getTitle(nextLine.task)}</span>
              <span className="block text-[0.75rem] font-medium text-dj-muted">
                {nextLine.task.dueTime ? formatTime(nextLine.task.dueTime) : L(TXT.anyTime)}
              </span>
            </p>
          ) : (
            <p className="text-[0.875rem] font-bold text-dj-text leading-snug" data-testid="todo-today-next-task">
              {nextLine.kind === 'empty' ? L(TXT.noTaskYet) : L(TXT.allDoneShort)}
              <span className="block text-[0.75rem] font-medium text-dj-muted">
                {nextLine.kind === 'empty' ? L(TXT.addBelow) : L(TXT.planTomorrow)}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* One-line add */}
      <form onSubmit={submit} className="space-y-2" data-testid="todo-quick-add">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={L(TXT.addPlaceholder)}
            aria-label={L(TXT.addPlaceholder)}
            data-testid="todo-quick-add-input"
            enterKeyHint="done"
            className="flex-1 min-w-0 min-h-[2.875rem] rounded-2xl bg-dj-bg border border-dj-line px-3.5 text-[0.9375rem] text-dj-text placeholder:text-dj-muted focus:outline-none focus:border-dj-accent"
          />
          <button
            type="submit"
            aria-label={L(TXT.add)}
            data-testid="todo-quick-add-btn"
            disabled={!draft.trim()}
            className="dj-3d-tile dj-3d-press w-12 h-12 rounded-2xl grid place-items-center shrink-0 disabled:opacity-40"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          <button type="button" className={chip(timeMode === 'none')} onClick={() => setTimeMode('none')}>
            {L(TXT.noTime)}
          </button>
          {upcoming && (
            <button
              type="button"
              data-testid="todo-quick-time-shubh"
              className={`${chip(timeMode === 'shubh')} shrink-0`}
              onClick={() => setTimeMode('shubh')}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="whitespace-nowrap">{formatTime(upcoming.start)}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="todo-quick-time-own"
            className={`${chip(timeMode === 'own')} shrink-0`}
            onClick={() => setShowPicker(true)}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">{timeMode === 'own' && ownTime ? formatTime(ownTime) : L(TXT.ownTime)}</span>
          </button>
          <button
            type="button"
            data-testid="todo-quick-more"
            className={`${chip(false)} shrink-0`}
            onClick={() => onOpenFullForm(draft.trim())}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">{L(TXT.more)}</span>
          </button>
        </div>
        {chosenTime && (
          <p className="text-[0.75rem] text-dj-muted flex items-center gap-1">
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            {pick(language, {
              or: `${formatTime(chosenTime)} ରେ ଆଲାର୍ମ ବାଜିବ`,
              hi: `${formatTime(chosenTime)} पर अलार्म बजेगा`,
              en: `Alarm at ${formatTime(chosenTime)}`,
            })}
          </p>
        )}
        {safety?.level === 'caution' && (
          <div
            data-testid="todo-quick-time-warning"
            className="rounded-2xl border border-dj-bad/40 bg-dj-bad/10 px-3 py-2 text-[0.8125rem] text-dj-text flex items-start gap-2"
          >
            <TriangleAlert className="w-4 h-4 text-dj-bad shrink-0 mt-0.5" aria-hidden="true" />
            <span className="flex-1">
              {L(safety.label)}
              {safety.suggestedTime12 && safety.suggestedLabel && (
                <>
                  {' '}
                  · {L(safety.suggestedLabel)} {formatTime(safety.suggestedTime12)}
                </>
              )}
            </span>
            {safety.suggestedTime12 && (
              <button
                type="button"
                className="text-[0.75rem] font-bold text-dj-accent underline shrink-0 min-h-[2rem]"
                onClick={() => {
                  setOwnTime(safety.suggestedTime12!);
                  setTimeMode('own');
                }}
              >
                {L(TXT.useTime)}
              </button>
            )}
          </div>
        )}
        {flash && (
          <p role="status" className="text-[0.8125rem] font-semibold text-dj-good">
            {flash}
          </p>
        )}
      </form>

      {/* Today's list */}
      {agenda.length === 0 ? (
        <p className="text-[0.875rem] text-dj-muted text-center py-3">{L(TXT.empty)}</p>
      ) : (
        <ul className="space-y-0.5" data-testid="todo-today-list">
          {progress.total > 0 && progress.done === progress.total && (
            <li className="py-2 text-[0.8125rem] font-semibold text-dj-good">{L(TXT.allDone)}</li>
          )}
          {rows.map(task => {
            const done = isTaskCompletedOnDate(task, now);
            const cat = task.category || 'sadhana';
            const color = CATEGORY_COLOR[cat];
            return (
              <li key={task.id} className="py-1">
                <div className="relative flex items-center gap-2 rounded-2xl border border-dj-line bg-dj-bg/40 pl-3 pr-2 overflow-hidden">
                  <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1" style={{ background: color }} />
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={getTitle(task)}
                    data-testid={`todo-today-check-${task.id}`}
                    onClick={() => onToggle(task.id)}
                    className="w-11 h-11 grid place-items-center shrink-0"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border-2 grid place-items-center transition-colors ${done ? 'text-white' : 'text-transparent'}`}
                      style={{ borderColor: color, background: done ? color : 'transparent' }}
                    >
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  </button>
                  <span className="min-w-0 flex-1 py-1.5">
                    <span className={`block text-[0.9375rem] leading-snug ${done ? 'line-through text-dj-muted' : 'text-dj-text font-semibold'}`}>
                      {getTitle(task)}
                    </span>
                    <span className="flex items-center gap-1 text-[0.75rem] text-dj-muted whitespace-nowrap">
                      {task.alarmEnabled && !done && <Bell className="w-3 h-3" aria-hidden="true" />}
                      {task.dueTime ? formatTime(task.dueTime) : L(TXT.anyTime)}
                    </span>
                  </span>
                  <span
                    className="text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full border shrink-0"
                    style={{ color, borderColor: color }}
                  >
                    {L(CATEGORY_LABEL[cat])}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        data-testid="todo-today-see-all"
        onClick={onOpenAll}
        className="w-full min-h-[2.75rem] rounded-2xl border border-dj-line text-[0.875rem] font-semibold text-dj-text flex items-center justify-center gap-1"
      >
        {L(TXT.seeAll)}
        {hiddenCount > 0 && <span className="text-dj-muted">(+{formatNumber(hiddenCount)})</span>}
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </section>
  );
};
