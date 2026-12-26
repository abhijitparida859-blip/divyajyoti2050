// "New task": the time is set in the picture of the look (gold ring, way of the Sun, petals of the day), and
// the picture says at once whether that time is good. Everything is judged for the day the task belongs to.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, CalendarDays, ChevronDown, Clock, Music, Repeat, Sparkles, TriangleAlert } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { MuhurtaKey, PriorityLevel, TaskCategory, VedicTask } from '../../types/todo';
import {
  WEEKDAY_METADATA,
  dayKey,
  evaluateTaskTimeSafety,
  formatMinutesTo12hTime,
  muhurtaStart,
  timeStrToMinutes,
  type DayWindows,
  type LiveAstroChronometry,
} from '../../core/todo/todoPlanner';
import { clockDigits, dayPeriodWord, firstFreeTime, nextAvoidAfter, ringSegments } from '../../core/todo/dayRing';
import { GUNA_COLOR, GUNA_LABEL } from '../../core/todo/plannerView';
import { DayRing } from './DayRing';
import { TASK_KIND_IDS, kindOf } from './plannerKinds';
import { TaskMic } from './TaskMic';
import { VedicTimePickerModal } from './VedicTimePickerModal';
import { VedicDatePickerModal } from './VedicDatePickerModal';
import { LookTime } from './look/lookParts';
import { isPaperLook, usePlannerLook } from './plannerSkin';

type When = 'today' | 'tomorrow' | 'date' | 'daily' | 'weekly' | 'muhurta';
type NamedMuhurta = Exclude<MuhurtaKey, 'any'>;

/** The parts of a task this form decides; the sound comes from the alarm sheet. */
export type NewTaskDraft = Pick<
  VedicTask,
  'title' | 'category' | 'energyAlignment' | 'priority' | 'frequency' | 'weekdays' | 'dueDate' | 'dueTime' | 'muhurtaKey' | 'estimatedMinutes' | 'alarmEnabled' | 'subtasks'
>;

/** One-tap starting points (the name can be changed after). */
const TEMPLATES: Array<{ id: string; title: { or: string; hi: string; en: string }; category: TaskCategory }> = [
  { id: 'puja', title: { or: 'ପୂଜା', hi: 'पूजा', en: 'Puja' }, category: 'sadhana' },
  { id: 'bank', title: { or: 'ବ୍ୟାଙ୍କ ଯିବା', hi: 'बैंक जाना', en: 'Go to the bank' }, category: 'work' },
  { id: 'medicine', title: { or: 'ଔଷଧ ଖାଇବା', hi: 'दवा लेना', en: 'Take medicine' }, category: 'health' },
  { id: 'study', title: { or: 'ପଢ଼ା', hi: 'पढ़ाई', en: 'Study' }, category: 'study' },
  { id: 'bill', title: { or: 'ବିଲ୍ ଦେବା', hi: 'बिल भरना', en: 'Pay a bill' }, category: 'finance' },
];

const AVOID_NAME = {
  rahu: { or: 'ରାହୁ କାଳ', hi: 'राहु काल', en: 'Rahu Kaal' },
  yamaganda: { or: 'ଯମଗଣ୍ଡ', hi: 'यमगण्ड', en: 'Yamagandam' },
};

export interface PlannerNewTaskProps {
  now: Date;
  open: boolean;
  /** Name typed on the first page; `n` changes with every request. */
  prefill: { title: string; n: number };
  dayFacts: (date: Date) => { windows: DayWindows; chronometry: LiveAstroChronometry };
  toneName: string;
  onOpenTones: () => void;
  onAdd: (draft: NewTaskDraft) => void;
}

export const PlannerNewTask: React.FC<PlannerNewTaskProps> = React.memo(({ now, open, prefill, dayFacts, toneName, onOpenTones, onAdd }) => {
  const { language, formatNumber: N, formatTime } = useI18n();
  const look = usePlannerLook();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const [title, setTitle] = useState('');
  const [needTitle, setNeedTitle] = useState(false);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<TaskCategory>('work');
  const [guna, setGuna] = useState<VedicTask['energyAlignment'] | null>(null);
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [when, setWhen] = useState<When>('today');
  const [whenOpen, setWhenOpen] = useState(false);
  const [dateSel, setDateSel] = useState('');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [muhurta, setMuhurta] = useState<NamedMuhurta>('brahma');
  const [ownMinutes, setOwnMinutes] = useState<number | null>(null);
  const [focusMin, setFocusMin] = useState(24);
  const [alarm, setAlarm] = useState(true);
  const [steps, setSteps] = useState('');
  const [more, setMore] = useState(false);
  const [timePicker, setTimePicker] = useState(false);
  const [datePicker, setDatePicker] = useState(false);

  useEffect(() => {
    if (prefill.n) setTitle(prefill.title);
  }, [prefill.n]);

  const todayKey = dayKey(now);
  const date = useMemo(() => {
    if (when === 'date' && dateSel) return new Date(`${dateSel}T00:00:00`);
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + (when === 'tomorrow' ? 1 : 0));
  }, [when, dateSel, todayKey]);
  const { windows, chronometry } = useMemo(() => dayFacts(date), [date, dayFacts]);
  const segments = useMemo(() => ringSegments(windows, chronometry), [windows, chronometry]);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const muhurtaTime = (key: NamedMuhurta) => muhurtaStart(windows, key) ?? windows[key].start;
  const minutes = when === 'muhurta' ? timeStrToMinutes(muhurtaTime(muhurta)) : ownMinutes ?? firstFreeTime(now);
  const time12 = formatMinutesTo12hTime(minutes);
  const verdict = evaluateTaskTimeSafety(time12, windows, chronometry);
  const avoid = nextAvoidAfter(minutes, windows);
  const isToday = dayKey(date) === todayKey;
  const oneDay = when === 'today' || when === 'tomorrow' || when === 'date';
  const passed = oneDay && isToday && minutes <= nowMin;
  const kind = kindOf(category);
  // Work and money are action (rajas), the rest quiet (sattva), until the user says otherwise
  const energy = guna ?? (category === 'work' || category === 'finance' ? 'Rajas' : 'Sattva');

  const pickMinutes = (m: number) => {
    setOwnMinutes(m);
    if (when === 'muhurta') setWhen('daily');
  };

  // The day's named good times, only those still ahead when the task is for today
  const quick = useMemo(() => {
    const all: Array<{ id: string; label: string; time: string | null }> = [
      { id: 'brahma', label: L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta'), time: muhurtaStart(windows, 'brahma') },
      { id: 'sunrise', label: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'), time: windows.sunrise },
      { id: 'abhijit', label: L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit'), time: muhurtaStart(windows, 'abhijit') },
      { id: 'vijaya', label: L('ବିଜୟ', 'विजय', 'Vijaya'), time: muhurtaStart(windows, 'vijaya') },
      { id: 'godhuli', label: L('ଗୋଧୂଳି', 'गोधूलि', 'Godhuli'), time: muhurtaStart(windows, 'godhuli') },
    ];
    return all.filter((c): c is { id: string; label: string; time: string } => {
      if (!c.time) return false;
      if (oneDay && isToday && timeStrToMinutes(c.time) <= nowMin) return false;
      return evaluateTaskTimeSafety(c.time, windows, chronometry)?.level === 'auspicious';
    });
  }, [windows, chronometry, oneDay, isToday, nowMin, language]);

  // When the time picked is not a good one: the next good one, in one tap
  const better = useMemo(() => {
    if (!verdict || verdict.level === 'auspicious' || when === 'muhurta') return null;
    const next = segments.find((s) => s.kind !== 'avoid' && s.from > minutes);
    if (!next) return null;
    const at = formatMinutesTo12hTime(next.from);
    const v = evaluateTaskTimeSafety(at, windows, chronometry);
    return v?.level === 'auspicious' ? { minutes: next.from, time: at, label: v.label[language] } : null;
  }, [segments, minutes, when, windows, chronometry, language]);

  const dateText = (d: Date) => `${N(d.getDate())}/${N(d.getMonth() + 1)}/${N(d.getFullYear())}`;
  const WHEN: Array<{ id: When; label: string }> = [
    { id: 'today', label: L('କେବଳ ଆଜି', 'सिर्फ़ आज', 'Only today') },
    { id: 'tomorrow', label: L('କାଲି', 'कल', 'Tomorrow') },
    { id: 'date', label: when === 'date' ? dateText(date) : L('ତାରିଖ ବାଛନ୍ତୁ', 'तारीख चुनें', 'Pick a date') },
    { id: 'daily', label: L('ପ୍ରତିଦିନ', 'हर दिन', 'Every day') },
    { id: 'weekly', label: L('ସପ୍ତାହର ବାର', 'सप्ताह के दिन', 'Days of the week') },
    { id: 'muhurta', label: L('ପ୍ରତିଦିନ, ମୁହୂର୍ତ୍ତ ସହ', 'हर दिन, मुहूर्त पर', 'Every day at a muhurta') },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = title.replace(/\s+/g, ' ').trim();
    if (!name) {
      setNeedTitle(true);
      titleRef.current?.focus();
      return;
    }
    const list = steps
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text, i) => ({ id: `st-${Date.now()}-${i}`, text, done: false }));
    onAdd({
      title: name,
      category,
      energyAlignment: energy,
      priority,
      frequency: oneDay ? 'specific_date' : when === 'weekly' ? 'weekly' : when === 'muhurta' ? 'muhurta_sync' : 'daily',
      weekdays: when === 'weekly' ? weekdays : undefined,
      dueDate: oneDay ? dayKey(date) : undefined,
      dueTime: time12,
      muhurtaKey: when === 'muhurta' ? muhurta : 'any',
      estimatedMinutes: focusMin,
      alarmEnabled: alarm,
      subtasks: list.length ? list : undefined,
    });
    setTitle('');
    setSteps('');
    setOwnMinutes(null);
    setWhen('today');
    setWhenOpen(false);
    setGuna(null);
  };

  const avoidText =
    avoid && verdict?.level !== 'caution'
      ? L(`${AVOID_NAME[avoid.key].or} ${formatTime(avoid.start)}ରୁ`, `${AVOID_NAME[avoid.key].hi} ${formatTime(avoid.start)} से`, `${AVOID_NAME[avoid.key].en} from ${formatTime(avoid.start)}`)
      : '';
  const tile = 'dj-pl-card flex min-h-[3.5rem] w-full min-w-0 cursor-pointer items-center gap-2.5 px-3 py-2 text-left';
  const small = 'block text-[0.75rem] leading-tight text-dj-muted';
  const strong = 'text-[0.9375rem] font-bold leading-snug text-dj-text line-clamp-2';

  return (
    <form onSubmit={submit} className="space-y-3" data-testid="planner-new-form">
      {timePicker && (
        <VedicTimePickerModal initialTime={time12} windows={windows} onConfirm={(tStr) => pickMinutes(timeStrToMinutes(tStr))} onClose={() => setTimePicker(false)} />
      )}
      {datePicker && (
        <VedicDatePickerModal
          initialDate={dateSel || todayKey}
          onConfirm={(d) => {
            setDateSel(d);
            setWhen('date');
          }}
          onClose={() => setDatePicker(false)}
        />
      )}

      {look !== 'ghadi' ? (
        <LookTime
          look={look}
          minutes={minutes}
          onChange={pickMinutes}
          onExact={() => setTimePicker(true)}
          segments={segments}
          sunrise={timeStrToMinutes(windows.sunrise)}
          sunset={timeStrToMinutes(windows.sunset)}
          digits={N(clockDigits(minutes))}
          period={dayPeriodWord(Math.floor(minutes / 60), language)}
          verdict={verdict?.label[language] ?? ''}
          level={verdict?.level ?? 'neutral'}
          avoidText={avoidText}
          label={L('କାମର ସମୟ', 'काम का समय', 'Time of the task')}
          L={L}
          N={N}
          timeOf={(m) => formatTime(formatMinutesTo12hTime(m))}
        />
      ) : (
      <DayRing
        className="dj-ghadi-ring-pick mx-auto"
        testId="planner-pick-ring"
        segments={segments}
        sunrise={timeStrToMinutes(windows.sunrise)}
        sunset={timeStrToMinutes(windows.sunset)}
        now={isToday && open ? nowMin : null}
        fmtN={N}
        hours={(h) => N(h % 12 || 12)}
        ariaLabel={L('ଦିନର ଶୁଭ ଓ ଅଶୁଭ ସମୟ', 'दिन के शुभ और अशुभ समय', 'Good and bad times of the day')}
        pick={{
          minutes,
          kind,
          onChange: pickMinutes,
          label: L('କାମର ସମୟ', 'काम का समय', 'Time of the task'),
          valueText: `${formatTime(time12)}, ${verdict?.label[language] ?? ''}`,
        }}
      >
        <button type="button" data-testid="planner-pick-exact" onClick={() => setTimePicker(true)} className="pointer-events-auto flex w-[70%] cursor-pointer flex-col items-center text-center leading-tight">
          <span className="text-[0.75rem] text-dj-muted">{dayPeriodWord(Math.floor(minutes / 60), language)}</span>
          <span data-testid="planner-pick-time" className="dj-pl-num text-[min(2.75rem,12.5vw)]">
            {N(clockDigits(minutes))}
          </span>
          <span data-testid="todo-strip-verdict" className={`text-[0.875rem] font-bold ${verdict?.level === 'auspicious' ? 'text-dj-good' : verdict?.level === 'caution' ? 'text-dj-bad' : 'text-dj-text'}`}>
            {verdict?.label[language]}
          </span>
          {avoidText && <span className="mt-0.5 text-[0.75rem] text-dj-muted">{avoidText}</span>}
        </button>
      </DayRing>
      )}
      <div className="dj-pl-form space-y-3">
      <p className="text-center text-[0.75rem] text-dj-muted">
        {look === 'nadi'
          ? L('ସୂର୍ଯ୍ୟ ବା ଚନ୍ଦ୍ରକୁ ଟାଣି ସମୟ ରଖନ୍ତୁ', 'सूरज या चाँद को खिसकाकर समय चुनें', 'Pull the Sun or the Moon to set the time')
          : look === 'kamal'
            ? L('ପାଖୁଡ଼ା ଛୁଇଁ ଘଣ୍ଟା ବାଛନ୍ତୁ; ସବୁଜ = ଅଧିକାଂଶ ଶୁଭ', 'पंखुड़ी छूकर घंटा चुनें; हरी = ज़्यादातर शुभ', 'Tap a petal for the hour; green = mostly good')
            : L('ଘେରା ଉପରେ ଚିହ୍ନକୁ ଟାଣି ସମୟ ରଖନ୍ତୁ', 'घेरे पर निशान को खींचकर समय चुनें', 'Pull the badge along the ring to set the time')}
      </p>

      <div data-testid="planner-quick-times" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {quick.map((c) => (
          <button key={c.id} type="button" aria-pressed={timeStrToMinutes(c.time) === minutes} onClick={() => pickMinutes(timeStrToMinutes(c.time))} className="dj-pl-chip shrink-0">
            {c.label} {formatTime(c.time)}
          </button>
        ))}
        <button type="button" onClick={() => setTimePicker(true)} className="dj-pl-chip flex shrink-0 items-center gap-1.5">
          <Clock className="h-4 w-4" aria-hidden="true" />
          {L('ନିଜ ସମୟ', 'अपना समय', 'Own time')}
        </button>
      </div>
      {better && !passed && (
        <button type="button" data-testid="todo-new-suggestion" onClick={() => pickMinutes(better.minutes)} className="flex min-h-[2.75rem] w-full cursor-pointer items-center gap-2 rounded-2xl border border-dj-good/50 bg-dj-good/10 px-3 py-1.5 text-left text-[0.8125rem] leading-snug text-dj-text">
          <Sparkles className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
          <span className="flex-1">{L('ଆଗକୁ ଭଲ ସମୟ', 'आगे का शुभ समय', 'Next good time')}: {better.label}, {formatTime(better.time)}</span>
          <span className="font-bold text-dj-good">{L('ଏହା ରଖନ୍ତୁ', 'यह रखें', 'Use it')}</span>
        </button>
      )}
      {passed && (
        <button type="button" data-testid="planner-time-passed" onClick={() => { setOwnMinutes(minutes); setWhen('tomorrow'); }} className="flex min-h-[2.75rem] w-full cursor-pointer items-center gap-2 rounded-2xl border border-dj-bad/50 bg-dj-bad/10 px-3 py-1.5 text-left text-[0.8125rem] leading-snug text-dj-text">
          <TriangleAlert className="h-4 w-4 shrink-0 text-dj-bad" aria-hidden="true" />
          <span className="flex-1">{L('ଏହି ସମୟ ଆଜି ଚାଲିଗଲାଣି', 'यह समय आज निकल चुका है', 'This time has already passed today')}</span>
          <span className="font-bold text-dj-accent">{L('କାଲି ରଖନ୍ତୁ', 'कल रखें', 'Set for tomorrow')}</span>
        </button>
      )}

      <div>
        <div className="dj-pl-field flex items-center pl-4 pr-1.5">
          <input
            ref={titleRef}
            type="text"
            data-testid="todo-new-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setNeedTitle(false);
            }}
            placeholder={L('କାମର ନାମ', 'काम का नाम', 'Name of the task')}
            aria-label={L('କାମର ନାମ', 'काम का नाम', 'Name of the task')}
            aria-invalid={needTitle}
            className="h-[3.25rem] w-full min-w-0 flex-1 bg-transparent text-[1.0625rem] font-semibold text-dj-text outline-none placeholder:font-normal placeholder:text-dj-muted"
          />
          <TaskMic
            gold
            testId="todo-new-voice"
            onText={(text) => {
              setTitle(text);
              setNeedTitle(false);
            }}
          />
        </div>
        {needTitle && (
          <p role="alert" data-testid="planner-need-title" className="px-2 pt-1 text-[0.8125rem] font-semibold text-dj-bad">
            {L('ଆଗେ କାମର ନାମ ଲେଖନ୍ତୁ', 'पहले काम का नाम लिखें', 'Write the name of the task first')}
          </p>
        )}
      </div>
      {!title.trim() && (
        <div data-testid="todo-new-templates" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {TEMPLATES.map((tp) => (
            <button
              key={tp.id}
              type="button"
              onClick={() => {
                setTitle(tp.title[language]);
                setNeedTitle(false);
                setCategory(tp.category);
              }}
              className="dj-pl-chip shrink-0"
            >
              {tp.title[language]}
            </button>
          ))}
        </div>
      )}

      <div role="group" aria-label={L('କି ପ୍ରକାର କାମ', 'किस तरह का काम', 'Kind of task')} className="grid grid-cols-6 gap-1.5">
        {TASK_KIND_IDS.map((id) => {
          const k = kindOf(id);
          const on = id === category;
          return (
            <button key={id} type="button" aria-pressed={on} data-testid={`planner-kind-${id}`} onClick={() => setCategory(id)} className="flex min-w-0 cursor-pointer flex-col items-center gap-1">
              <span className={`grid h-12 w-full place-items-center rounded-2xl ${on ? 'border-2 border-white/70 text-white' : 'dj-pl-card'}`} style={on ? { background: k.color } : { color: isPaperLook(look) ? k.color : k.tint }}>
                <k.Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className={`text-[min(0.75rem,3.1vw)] leading-tight ${on ? 'font-bold text-dj-text' : 'text-dj-muted'}`}>{k.label[language]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] gap-2.5">
        <button type="button" data-testid="planner-when" aria-expanded={whenOpen} onClick={() => setWhenOpen((v) => !v)} className={tile}>
          {oneDay ? <CalendarDays className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" /> : <Repeat className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />}
          <span className="min-w-0 flex-1">
            <span className={small}>{L('କେବେ', 'कब', 'When')}</span>
            <span className={strong}>{WHEN.find((w) => w.id === when)!.label}</span>
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-dj-muted transition-transform ${whenOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <div className="dj-pl-card flex min-w-0 items-center">
          <button type="button" data-testid="open-ringtone-studio-btn" onClick={onOpenTones} className="flex min-h-[3.5rem] min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2 pl-3 text-left">
            <Music className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className={small}>{L('ଆଲାର୍ମ ଧ୍ୱନି', 'अलार्म की धुन', 'Alarm sound')}</span>
              <span className={`${strong} ${alarm ? '' : 'text-dj-muted'}`}>{alarm ? toneName : L('ବନ୍ଦ', 'बंद', 'Off')}</span>
            </span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={alarm}
            data-testid="planner-alarm-switch"
            aria-label={L('ଆଲାର୍ମ', 'अलार्म', 'Alarm')}
            onClick={() => setAlarm((v) => !v)}
            className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full ${alarm ? 'text-dj-accent' : 'text-dj-muted'}`}
          >
            {alarm ? <Bell className="h-5 w-5" aria-hidden="true" /> : <BellOff className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {whenOpen && (
        <div data-testid="planner-when-options" className="dj-pl-card space-y-2.5 p-3">
          <div className="flex flex-wrap gap-1.5">
            {WHEN.map((w) => (
              <button key={w.id} type="button" data-testid={`planner-when-${w.id}`} aria-pressed={when === w.id} onClick={() => (w.id === 'date' ? setDatePicker(true) : setWhen(w.id))} className="dj-pl-chip">
                {w.label}
              </button>
            ))}
          </div>
          {when === 'weekly' && (
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={L('ସପ୍ତାହର ବାର', 'सप्ताह के दिन', 'Days of the week')}>
              {WEEKDAY_METADATA.map((w) => (
                <button
                  key={w.index}
                  type="button"
                  aria-pressed={weekdays.includes(w.index)}
                  onClick={() => setWeekdays((prev) => (prev.includes(w.index) ? (prev.length > 1 ? prev.filter((d) => d !== w.index) : prev) : [...prev, w.index].sort()))}
                  className="dj-pl-chip !px-0 !text-[min(0.75rem,3.2vw)]"
                >
                  {w.short[language]}
                </button>
              ))}
            </div>
          )}
          {when === 'muhurta' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['brahma', L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta')],
                    ['abhijit', L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit')],
                    ['vijaya', L('ବିଜୟ', 'विजय', 'Vijaya')],
                  ] as Array<[NamedMuhurta, string]>
                ).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={muhurta === id} onClick={() => setMuhurta(id)} className="dj-pl-chip">
                    {label} {formatTime(muhurtaTime(id))}
                  </button>
                ))}
              </div>
              <p className="text-[0.75rem] leading-snug text-dj-muted">
                {L('ମୁହୂର୍ତ୍ତର ସମୟ ଦିନକୁ ଦିନ ବଦଳେ; ପ୍ଲାନର୍ ଖୋଲିଲେ କାମର ସମୟ ସେହି ଦିନର ହୋଇଯାଏ।', 'मुहूर्त का समय हर दिन थोड़ा बदलता है; प्लानर खोलने पर काम का समय उस दिन का हो जाता है।', 'A muhurta moves a little every day; opening the Planner sets the task to that day’s time.')}
                {muhurta === 'abhijit' && ` ${L('ବୁଧବାର ଅଭିଜିତ୍ ଶୁଭ ଧରାଯାଏ ନାହିଁ।', 'बुधवार को अभिजित शुभ नहीं माना जाता।', 'On Wednesdays Abhijit is not taken as a good time.')}`}
              </p>
            </>
          )}
        </div>
      )}

      <button type="button" data-testid="planner-more" aria-expanded={more} onClick={() => setMore((v) => !v)} className="flex min-h-[2.75rem] cursor-pointer items-center gap-1.5 px-1 text-[0.8125rem] font-semibold text-dj-accent">
        <ChevronDown className={`h-4 w-4 transition-transform ${more ? 'rotate-180' : ''}`} aria-hidden="true" />
        {L('ଅଧିକ ବିକଳ୍ପ', 'और विकल्प', 'More options')}
      </button>
      {more && (
        <div className="dj-pl-card space-y-3 p-3">
          {(
            [
              {
                id: 'guna',
                name: L('ଗୁଣ', 'गुण', 'Guna'),
                items: (['Sattva', 'Rajas', 'Tamas'] as const).map((g) => ({ id: g, label: GUNA_LABEL[g][language], dot: GUNA_COLOR[g], on: energy === g, go: () => setGuna(g) })),
              },
              {
                id: 'priority',
                name: L('କେତେ ଜରୁରୀ', 'कितना ज़रूरी', 'How important'),
                items: (
                  [
                    ['high', L('ବହୁତ', 'बहुत', 'High')],
                    ['medium', L('ସାଧାରଣ', 'सामान्य', 'Normal')],
                    ['low', L('କମ୍', 'कम', 'Low')],
                  ] as Array<[PriorityLevel, string]>
                ).map(([id, label]) => ({ id, label, dot: '', on: priority === id, go: () => setPriority(id) })),
              },
              {
                id: 'focus',
                name: L('ଫୋକସ୍ ମିନିଟ୍', 'फोकस के मिनट', 'Focus minutes'),
                items: [11, 24, 25, 48, 60].map((m) => ({ id: String(m), label: N(m), dot: '', on: focusMin === m, go: () => setFocusMin(m) })),
              },
            ] as Array<{ id: string; name: string; items: Array<{ id: string; label: string; dot: string; on: boolean; go: () => void }> }>
          ).map((row) => (
            <div key={row.id} role="group" aria-label={row.name}>
              <p className="mb-1.5 text-[0.75rem] text-dj-muted">{row.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {row.items.map((it) => (
                  <button key={it.id} type="button" aria-pressed={it.on} onClick={it.go} className="dj-pl-chip flex items-center gap-1.5">
                    {it.dot && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-black/20" style={{ background: it.dot }} />}
                    {it.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <label className="block text-[0.75rem] text-dj-muted">
            {L('ଛୋଟ ପଦକ୍ଷେପ, କମା ଦେଇ ଲେଖନ୍ତୁ', 'छोटे चरण, कॉमा लगाकर लिखें', 'Small steps, with commas between them')}
            <input
              type="text"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="dj-pl-field mt-1.5 w-full px-3 text-[0.9375rem] outline-none"
            />
          </label>
        </div>
      )}

      <div className="dj-ghadi-foot sticky z-10 -mx-3 px-3 pt-5">
      <button type="submit" data-testid="todo-new-submit" className="dj-pl-gold dj-3d-press flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center rounded-2xl text-[1.0625rem] font-bold">
        {look === 'nadi'
          ? L('ନଦୀରେ ଦୀପ ରଖନ୍ତୁ', 'नदी में दीप रखें', 'Float the lamp')
          : look === 'kamal'
            ? L('ପାଖୁଡ଼ା ଯୋଡ଼ନ୍ତୁ', 'पंखुड़ी जोड़ें', 'Add the petal')
            : L('ଘଡ଼ିରେ ରଖନ୍ତୁ', 'घड़ी में रखें', 'Put it in the watch')}
      </button>
      </div>
      </div>
    </form>
  );
});
