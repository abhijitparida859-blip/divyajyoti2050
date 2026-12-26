// First screen of the Planner under the watch: the task that comes next (or the one tapped on the ring)
// and the line to add a new one.
import React, { useMemo, useState } from 'react';
import { Check, Clock, Plus, SlidersHorizontal, Sparkles, TriangleAlert } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { VedicTask } from '../../types/todo';
import {
  evaluateTaskTime,
  evaluateTaskTimeSafety,
  isTaskCompletedOnDate,
  timeStrToMinutes,
  type DayWindows,
  type LiveAstroChronometry,
  type NextWindow,
} from '../../core/todo/todoPlanner';
import { VedicTimePickerModal } from './VedicTimePickerModal';
import { TaskMic } from './TaskMic';
import { kindOf } from './plannerKinds';
import { usePlannerLook } from './plannerSkin';

export interface PlannerNextCardProps {
  now: Date;
  task: VedicTask | null;
  /** The user tapped this task on the ring (otherwise it is simply the next one). */
  picked: boolean;
  /** Tasks planned for today at all. */
  total: number;
  windows: DayWindows;
  chronometry: LiveAstroChronometry;
  getTitle: (task: VedicTask) => string;
  onToggle: (taskId: string) => void;
  onNew: () => void;
}

export const PlannerNextCard: React.FC<PlannerNextCardProps> = ({ now, task, picked, total, windows, chronometry, getTitle, onToggle, onNew }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const lotus = usePlannerLook() === 'kamal';
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  if (!task) {
    const empty = total === 0;
    return (
      <section data-testid="planner-next" data-state={empty ? 'empty' : 'all-done'} className="dj-pl-card dj-pl-card-on flex items-center gap-3 p-3">
        <span className="dj-pl-coin grid h-12 w-12 shrink-0 place-items-center rounded-full text-dj-accent" aria-hidden="true">
          {empty ? <Sparkles className="h-6 w-6" /> : <Check className="h-6 w-6" strokeWidth={3} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[1rem] font-bold leading-snug text-dj-text">
            {!empty
              ? L('ଆଜିର ସବୁ କାମ ସରିଲା', 'आज के सारे काम पूरे', 'All done for today')
              : lotus
                ? L('ଆଜି ପାଇଁ କୌଣସି କାମ ନାହିଁ', 'आज के लिए कोई काम नहीं', 'Nothing for today yet')
                : L('ଆଜିର ଘଡ଼ି ଖାଲି ଅଛି', 'आज की घड़ी खाली है', 'Your watch is empty today')}
          </p>
          <p className="text-[0.8125rem] leading-snug text-dj-muted">
            {empty
              ? lotus
                ? L('ପ୍ରତି କାମ ପଦ୍ମର ଗୋଟିଏ ପାଖୁଡ଼ା ହେବ', 'हर काम कमल की एक पंखुड़ी बनेगा', 'Every task becomes a petal of the lotus')
                : L('ପ୍ରଥମ କାମ ରଖନ୍ତୁ, ଏହା ଘେରା ଉପରେ ଦେଖାଯିବ', 'पहला काम रखें, वह घेरे पर दिखेगा', 'Add one and it appears on the ring')
              : L('କାଲି ପାଇଁ କିଛି ରଖିପାରନ୍ତି', 'चाहें तो कल के लिए कुछ रखें', 'You can plan something for tomorrow')}
          </p>
        </div>
        <button type="button" data-testid="planner-next-add" onClick={onNew} aria-label={L('ନୂଆ କାମ', 'नया काम', 'New task')} className="dj-pl-gold grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full active:scale-95">
          <Plus className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </section>
    );
  }

  const kind = kindOf(task.category);
  const done = isTaskCompletedOnDate(task, now);
  const at = task.dueTime ? timeStrToMinutes(task.dueTime) : -1;
  const wait = at - (now.getHours() * 60 + now.getMinutes());
  const span = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const hours = h ? L(`${formatNumber(h)} ଘଣ୍ଟା`, `${formatNumber(h)} ${h === 1 ? 'घंटा' : 'घंटे'}`, `${h} h`) : '';
    const minutes = m ? L(`${formatNumber(m)} ମିନିଟ୍`, `${formatNumber(m)} मिनट`, `${m} min`) : '';
    return [hours, minutes].filter(Boolean).join(' ');
  };
  const when = done
    ? L('ପୂରା ହେଲା', 'पूरा हुआ', 'Done')
    : at < 0
      ? L('ଯେକୌଣସି ସମୟରେ', 'कभी भी', 'Any time')
      : wait < 0
        ? L('ସମୟ ଗଲା', 'समय निकल गया', 'Time has passed')
        : wait === 0
          ? L('ଏବେ', 'अभी', 'Now')
          : L(`${span(wait)} ପରେ`, `${span(wait)} में`, `in ${span(wait)}`);
  const verdict = done || at < 0 ? null : evaluateTaskTime(task, now, windows, chronometry);
  const loud = verdict && verdict.level !== 'neutral' ? verdict : null;

  return (
    <section data-testid="planner-next" data-state={done ? 'done' : 'task'} className="dj-pl-card dj-pl-card-on flex items-center gap-3 p-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-white/30 text-white" style={{ background: kind.color }} aria-hidden="true">
        <kind.Icon className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="text-[0.8125rem] font-semibold leading-snug text-dj-accent">
          {!picked && !done && `${L('ପରବର୍ତ୍ତୀ କାମ', 'अगला काम', 'Next')} · `}
          {when}
        </p>
        <p data-testid="todo-today-next-task" className={`line-clamp-2 text-[1.0625rem] font-bold leading-snug ${done ? 'text-dj-muted line-through' : 'text-dj-text'}`}>
          {getTitle(task)}
        </p>
        {at >= 0 && (
          <p className={`text-[0.8125rem] leading-snug ${loud ? (loud.level === 'auspicious' ? 'text-dj-good' : 'text-dj-bad') : 'text-dj-muted'}`}>
            {formatTime(task.dueTime!)}
            {loud && ` · ${loud.label[language]}`}
          </p>
        )}
      </div>
      <button
        type="button"
        data-testid="planner-next-tick"
        aria-pressed={done}
        aria-label={done ? L('ପୁଣି ବାକି କରନ୍ତୁ', 'फिर से बाकी करें', 'Mark open') : L('ହୋଇଗଲା', 'हो गया', 'Mark done')}
        onClick={() => onToggle(task.id)}
        className={`grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full active:scale-95 ${done ? 'dj-pl-coin text-dj-accent' : 'dj-pl-gold'}`}
      >
        <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
      </button>
    </section>
  );
};

type TimeMode = 'none' | 'shubh' | 'own';

export interface PlannerQuickAddProps {
  upcoming: NextWindow | null;
  windows: DayWindows;
  chronometry: LiveAstroChronometry;
  onQuickAdd: (title: string, dueTime?: string) => void;
  onOpenFullForm: (draftTitle: string) => void;
}

/** Type or speak a task for today; the time choices show only while something is typed. */
export const PlannerQuickAdd: React.FC<PlannerQuickAddProps> = ({ upcoming, windows, chronometry, onQuickAdd, onOpenFullForm }) => {
  const { language, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [draft, setDraft] = useState('');
  const [timeMode, setTimeMode] = useState<TimeMode>('none');
  const [ownTime, setOwnTime] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  // A muhurta that begins inside Rahu Kaal or Yamagandam is never offered
  const good = upcoming && evaluateTaskTimeSafety(upcoming.start, windows, chronometry)?.level !== 'caution' ? upcoming : null;
  const chosen = timeMode === 'shubh' ? good?.start : timeMode === 'own' ? ownTime || undefined : undefined;
  const safety = useMemo(() => (chosen ? evaluateTaskTimeSafety(chosen, windows, chronometry) : null), [chosen, windows, chronometry]);
  const typed = draft.trim();
  const reset = () => {
    setDraft('');
    setTimeMode('none');
    setOwnTime('');
  };

  return (
    <form
      data-testid="todo-quick-add"
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (typed) onQuickAdd(typed, chosen);
        else onOpenFullForm('');
        reset();
      }}
    >
      {showPicker && (
        <VedicTimePickerModal
          initialTime={ownTime || good?.start || '09:00 AM'}
          windows={windows}
          onConfirm={(tStr) => {
            setOwnTime(tStr);
            setTimeMode('own');
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
      <div className="flex items-center gap-2">
        <div className="dj-pl-field flex min-w-0 flex-1 items-center !rounded-full pl-4 pr-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={L('ନୂଆ କାମ ଲେଖନ୍ତୁ', 'नया काम लिखें या बोलें', 'Type a new task')}
            aria-label={L('ଆଜି ପାଇଁ ନୂଆ କାମ', 'आज के लिए नया काम', 'New task for today')}
            data-testid="todo-quick-add-input"
            enterKeyHint="done"
            className="h-12 w-full min-w-0 flex-1 bg-transparent text-[0.9375rem] text-dj-text outline-none placeholder:text-dj-muted"
          />
          <TaskMic onText={setDraft} testId="todo-quick-voice" />
        </div>
        <button
          type="submit"
          data-testid="todo-quick-add-btn"
          aria-label={typed ? L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add') : L('ନୂଆ କାମର ପୂରା ପୃଷ୍ଠା', 'नए काम का पूरा पन्ना', 'Open the new task page')}
          className="dj-pl-gold grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full active:scale-95"
        >
          <Plus className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>
      {typed && (
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          <button type="button" aria-pressed={timeMode === 'none'} className="dj-pl-chip shrink-0" onClick={() => setTimeMode('none')}>
            {L('ସମୟ ନାହିଁ', 'समय नहीं', 'No time')}
          </button>
          {good && (
            <button type="button" data-testid="todo-quick-time-shubh" aria-pressed={timeMode === 'shubh'} className="dj-pl-chip flex shrink-0 items-center gap-1.5" onClick={() => setTimeMode('shubh')}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTime(good.start)}
            </button>
          )}
          <button type="button" data-testid="todo-quick-time-own" aria-pressed={timeMode === 'own'} className="dj-pl-chip flex shrink-0 items-center gap-1.5" onClick={() => setShowPicker(true)}>
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {timeMode === 'own' && ownTime ? formatTime(ownTime) : L('ସମୟ ବାଛନ୍ତୁ', 'समय चुनें', 'Pick time')}
          </button>
          <button
            type="button"
            data-testid="todo-quick-more"
            className="dj-pl-chip flex shrink-0 items-center gap-1.5"
            onClick={() => {
              onOpenFullForm(typed);
              reset();
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {L('ଅଧିକ ବିକଳ୍ପ', 'और विकल्प', 'More options')}
          </button>
        </div>
      )}
      {typed && safety?.level === 'caution' && (
        <p data-testid="todo-quick-time-warning" className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] leading-snug text-dj-bad">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{safety.label[language]}</span>
          {safety.suggestedTime12 && safety.suggestedLabel && (
            <button
              type="button"
              className="min-h-[2.75rem] cursor-pointer font-bold text-dj-accent underline"
              onClick={() => {
                setOwnTime(safety.suggestedTime12!);
                setTimeMode('own');
              }}
            >
              {safety.suggestedLabel[language]} {formatTime(safety.suggestedTime12)}
            </button>
          )}
        </p>
      )}
    </form>
  );
};
