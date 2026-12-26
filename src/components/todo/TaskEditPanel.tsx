// Changing a task on its card: name, time, kind, and the day or repeat.
import React, { useMemo, useState } from 'react';
import { Check, Clock, TriangleAlert, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { TaskCategory, VedicTask } from '../../types/todo';
import { dayKey, muhurtaStart, timeStrToMinutes, type DayWindows } from '../../core/todo/todoPlanner';
import { dateOfKey, weekdaysOf, whenOf, type NamedMuhurta, type TaskEdit, type TaskWhen } from '../../core/todo/taskPlan';
import { TASK_KIND_IDS, kindOf } from './plannerKinds';
import { isPaperLook, usePlannerLook } from './plannerSkin';
import { TaskWhenPicker } from './TaskWhenPicker';
import { VedicTimePickerModal } from './VedicTimePickerModal';

export interface TaskEditPanelProps {
  task: VedicTask;
  title: string;
  now: Date;
  windowsOf: (date: Date) => DayWindows;
  onSave: (edit: TaskEdit) => void;
  onCancel: () => void;
}

export const TaskEditPanel: React.FC<TaskEditPanelProps> = ({ task, title: shown, now, windowsOf, onSave, onCancel }) => {
  const { language, formatNumber: N, formatTime } = useI18n();
  const look = usePlannerLook();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const today = dayKey(now);

  const [title, setTitle] = useState(shown);
  const [time, setTime] = useState(task.dueTime || '');
  const [category, setCategory] = useState<TaskCategory>(task.category || 'sadhana');
  const [when, setWhen] = useState<TaskWhen>(() => whenOf(task, now));
  const [date, setDate] = useState(task.dueDate || today);
  const [weekdays, setWeekdays] = useState(() => weekdaysOf(task));
  const [muhurta, setMuhurta] = useState<NamedMuhurta>(task.muhurtaKey && task.muhurtaKey !== 'any' ? task.muhurtaKey : 'brahma');
  const [timePicker, setTimePicker] = useState(false);

  const day = when === 'tomorrow' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : when === 'date' ? dateOfKey(date) : now;
  const windows = useMemo(() => windowsOf(day), [dayKey(day), windowsOf]);
  const muhurtaTime = (m: NamedMuhurta) => muhurtaStart(windows, m) ?? windows[m].start;
  const shownTime = when === 'muhurta' ? muhurtaTime(muhurta) : time;
  const onToday = when === 'today' || (when === 'date' && date === today);
  const passed = onToday && !!shownTime && timeStrToMinutes(shownTime) <= now.getHours() * 60 + now.getMinutes();
  const over = when === 'date' && date < today;
  const d = dateOfKey(date);

  return (
    <form
      data-testid={`todo-edit-${task.id}`}
      className="space-y-2.5 pr-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, category, when, date, weekdays, muhurta, time: shownTime || undefined });
      }}
    >
      {timePicker && (
        <VedicTimePickerModal
          initialTime={shownTime || undefined}
          windows={windows}
          onConfirm={(t) => {
            setTime(t);
            // A time of the user's own choice frees the task from its muhurta
            if (when === 'muhurta') setWhen('daily');
          }}
          onClose={() => setTimePicker(false)}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          data-testid="todo-edit-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label={L('କାମର ନାମ', 'काम का नाम', 'Name of the task')}
          className="min-h-[2.75rem] min-w-[10rem] flex-1 rounded-xl border border-dj-accent/50 bg-dj-surface-2 px-3 text-[0.875rem] text-dj-text focus:outline-none"
        />
        <button type="button" data-testid="todo-edit-time" onClick={() => setTimePicker(true)} className="flex min-h-[2.75rem] cursor-pointer items-center gap-1.5 rounded-xl border border-dj-accent/50 bg-dj-surface-2 px-3 text-[0.875rem] font-semibold text-dj-accent">
          <Clock className="h-4 w-4" aria-hidden="true" />
          {shownTime ? formatTime(shownTime) : L('ସମୟ', 'समय', 'Time')}
        </button>
      </div>

      <div role="group" aria-label={L('କି ପ୍ରକାର କାମ', 'किस तरह का काम', 'Kind of task')} className="flex flex-wrap gap-1.5">
        {TASK_KIND_IDS.map((id) => {
          const k = kindOf(id);
          const on = id === category;
          return (
            <button key={id} type="button" aria-pressed={on} data-testid={`todo-edit-kind-${id}`} onClick={() => setCategory(id)} className="dj-pl-chip flex items-center gap-1.5">
              <k.Icon className="h-4 w-4" style={on ? undefined : { color: isPaperLook(look) ? k.color : k.tint }} aria-hidden="true" />
              {k.label[language]}
            </button>
          );
        })}
      </div>

      <TaskWhenPicker
        testId="todo-edit-when"
        when={when}
        onWhen={setWhen}
        dateText={when === 'date' ? `${N(d.getDate())}/${N(d.getMonth() + 1)}/${N(d.getFullYear())}` : undefined}
        date={date < today ? today : date}
        onDate={setDate}
        weekdays={weekdays}
        onWeekdays={setWeekdays}
        muhurta={muhurta}
        onMuhurta={setMuhurta}
        muhurtaTime={muhurtaTime}
      />
      {(passed || over) && (
        <p data-testid="todo-edit-passed" className="flex items-center gap-1.5 text-[0.8125rem] leading-snug text-dj-bad">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {over
            ? L('ଏହି ଦିନ ବିତିଗଲାଣି', 'यह दिन बीत चुका है', 'This day is over')
            : L('ଏହି ସମୟ ଆଜି ଚାଲିଗଲାଣି', 'यह समय आज निकल चुका है', 'This time has already passed today')}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" data-testid="todo-edit-cancel" onClick={onCancel} className="flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface-2 text-[0.875rem] font-semibold text-dj-text">
          <X className="h-4 w-4" aria-hidden="true" />
          {L('ବାତିଲ୍', 'रद्द करें', 'Cancel')}
        </button>
        <button type="submit" data-testid="todo-edit-save" className="flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-dj-accent text-[0.875rem] font-bold text-dj-on-accent">
          <Check className="h-4 w-4" aria-hidden="true" />
          {L('ରଖନ୍ତୁ', 'सहेजें', 'Save')}
        </button>
      </div>
    </form>
  );
};
