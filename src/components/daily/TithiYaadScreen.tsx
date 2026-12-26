// "Family Tithi dates" (परिवार की तिथि याद): the family's birthdays, wedding days and yearly
// Shraddha by Tithi, with the next date of each worked out by the app's engine at the user's city,
// and gentle reminders in the Android app. Opened over any page with openTithiYaad().
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { DetailScreen } from '../ui/DetailScreen';
import { SmartBannerAd } from '../commerce/SmartBannerAd';
import { BottomSheet } from '../ui/BottomSheet';
import { SevaIcon } from '../layout/SevaIcons';
import { Segments } from '../calendar/calendarUi';
import {
  KIND_LABEL,
  KIND_SOURCE_LABEL,
  TITHI_YAAD_MAX,
  isTithiYaadKnown,
  loadTithiYaad,
  newTithiYaadId,
  nextTithiYaad,
  saveTithiYaad,
  type NextTithiYaad,
  type TithiYaadEntry,
  type TithiYaadKind,
} from '../../core/family/tithiYaad';
import { DAILY_DATA_CHANGED_EVENT, announceDailyChange, dailyPlace, localDigits, longDate, whenWords } from '../../core/daily/dailyCommon';
import { ReminderPermissionCard } from './ReminderPermissionCard';
import { useToday } from './useToday';
import { FamilyTithiCard } from './FamilyTithiCard';

const inputClass = 'min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base text-dj-text placeholder:text-dj-muted';
const primaryClass =
  'inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-4 text-base font-bold text-dj-on-accent cursor-pointer active:scale-[0.98] disabled:opacity-50';
const KINDS: TithiYaadKind[] = ['janmatithi', 'vivah', 'shraddha'];
const KIND_TONE: Record<TithiYaadKind, string> = {
  janmatithi: 'border-l-dj-good',
  vivah: 'border-l-dj-pink',
  shraddha: 'border-l-dj-info',
};

type Draft = { id: string | null; name: string; relation: string; kind: TithiYaadKind; date: string; remind: boolean };
const emptyDraft = (): Draft => ({ id: null, name: '', relation: '', kind: 'janmatithi', date: '', remind: true });

const sig = (e: TithiYaadEntry) => `${e.id}|${e.kind}|${e.sourceDateStr}`;

/** Works out the dates one entry at a time after the screen has drawn, so it never freezes. */
function useNextDates(entries: TithiYaadEntry[], today: string) {
  const place = useMemo(() => dailyPlace(), []);
  const [dates, setDates] = useState<Record<string, NextTithiYaad | null>>(() => {
    const out: Record<string, NextTithiYaad | null> = {};
    for (const e of entries) if (isTithiYaadKnown(e, today, place)) out[sig(e)] = nextTithiYaad(e, today, place);
    return out;
  });
  useEffect(() => {
    let stop = false;
    let timer = 0;
    const queue = entries.filter((e) => !(sig(e) in dates));
    let i = 0;
    const step = () => {
      if (stop || i >= queue.length) return;
      const e = queue[i++];
      const v = nextTithiYaad(e, today, place);
      setDates((d) => ({ ...d, [sig(e)]: v }));
      timer = window.setTimeout(step, 30);
    };
    // Let the screen paint its "working out" line first.
    if (queue.length) timer = window.setTimeout(step, 60);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
    // `dates` is left out on purpose: each finished entry would start the queue again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, today, place]);
  const of = useCallback((e: TithiYaadEntry) => ({ has: sig(e) in dates, next: dates[sig(e)] ?? null }), [dates]);
  return { of, place };
}

export const TithiYaadScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [entries, setEntries] = useState<TithiYaadEntry[]>(() => loadTithiYaad());
  const today = useToday();
  const { of, place } = useNextDates(entries, today);
  const [cardOpen, setCardOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const save = useCallback((list: TithiYaadEntry[]) => {
    setEntries(list);
    saveTithiYaad(list);
    announceDailyChange();
  }, []);

  useEffect(() => {
    const reload = () => setEntries(loadTithiYaad());
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, reload);
    return () => window.removeEventListener(DAILY_DATA_CHANGED_EVENT, reload);
  }, []);

  const sorted = useMemo(() => {
    const key = (e: TithiYaadEntry) => of(e).next?.date ?? '9999';
    return [...entries].sort((a, b) => key(a).localeCompare(key(b)));
  }, [entries, of]);

  const submit = () => {
    if (!draft || !draft.name.trim() || !draft.date) return;
    const e: TithiYaadEntry = {
      id: draft.id ?? newTithiYaadId(),
      name: draft.name.trim(),
      relation: draft.relation.trim() || undefined,
      kind: draft.kind,
      sourceDateStr: draft.date,
      remind: draft.remind,
    };
    save(draft.id ? entries.map((x) => (x.id === draft.id ? e : x)) : [...entries, e]);
    setDraft(null);
  };

  const full = entries.length >= TITHI_YAAD_MAX;
  const placeName = place.name[language];
  const anyRemind = entries.some((e) => e.remind);

  return (
    <DetailScreen
      language={language}
      title={L('ପରିବାରର ତିଥି', 'परिवार की तिथि याद', 'Family Tithi dates')}
      subtitle={L(`${placeName} ର ପାଞ୍ଜି ଅନୁସାରେ`, `${placeName} के पंचांग से`, `By the Panchang of ${placeName}`)}
      onClose={onClose}
      testId="tithi-yaad-screen"
      footer={
        <button type="button" data-testid="tithi-yaad-add" disabled={full} onClick={() => setDraft(emptyDraft())} className={`${primaryClass} w-full`}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          {full
            ? L(`${localDigits(language, TITHI_YAAD_MAX)} ନାମ ପୂରା ହେଲା`, `${localDigits(language, TITHI_YAAD_MAX)} नाम पूरे हो गए`, `The list is full (${TITHI_YAAD_MAX} names)`)
            : L('ନାମ ଯୋଡ଼ନ୍ତୁ', 'नाम जोड़ें', 'Add a name')}
        </button>
      }
    >
      {entries.length === 0 && (
        <section data-testid="tithi-yaad-empty" className="rounded-2xl border border-dj-line bg-dj-surface p-4 text-center">
          <span className="mx-auto mb-2 block w-fit rounded-2xl bg-[#fff1d6] p-2">
            <SevaIcon id="family" className="h-12 w-12" />
          </span>
          <h3 className="text-lg font-bold">{L('ପରିବାରର ଦିନ ତିଥିରେ ମନେ ରଖନ୍ତୁ', 'परिवार के दिन तिथि से याद रखें', 'Keep family days by their Tithi')}</h3>
          <p className="mt-1 text-sm text-dj-muted">
            {L(
              'ଜନ୍ମ, ବିବାହ ବା ଶ୍ରାଦ୍ଧର ତାରିଖ ଦିଅନ୍ତୁ। ପ୍ରତି ବର୍ଷ ସେହି ତିଥି କେବେ ପଡ଼ିବ ଆପ୍ ବାହାର କରିବ ଓ ଆଗରୁ ମନେ ପକାଇବ।',
              'जन्म, विवाह या श्राद्ध की तारीख दें। हर साल वह तिथि कब पड़ेगी, ऐप निकालेगा और पहले से याद दिलाएगा।',
              'Give the date of a birth, wedding or passing. The app works out when that Tithi falls each year and reminds you ahead.'
            )}
          </p>
        </section>
      )}

      <ReminderPermissionCard show={anyRemind} />

      <ul className="space-y-2" data-testid="tithi-yaad-list">
        {sorted.map((e) => {
          const { has, next: n } = of(e);
          return (
            <li
              key={e.id}
              data-testid={`tithi-yaad-item-${e.id}`}
              className={`rounded-2xl border border-l-4 border-dj-line bg-dj-surface p-3 ${KIND_TONE[e.kind]}`}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold leading-tight break-words">
                    {e.name}
                    {e.relation && <span className="font-normal text-dj-muted"> · {e.relation}</span>}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-dj-muted">{KIND_LABEL[e.kind][language]}</div>
                </div>
                <button
                  type="button"
                  data-testid={`tithi-yaad-bell-${e.id}`}
                  aria-pressed={e.remind}
                  aria-label={e.remind ? L('ମନେ ପକାଇବା ବନ୍ଦ କରନ୍ତୁ', 'याद दिलाना बंद करें', 'Stop reminders') : L('ମନେ ପକାନ୍ତୁ', 'याद दिलाएँ', 'Remind me')}
                  onClick={() => save(entries.map((x) => (x.id === e.id ? { ...x, remind: !x.remind } : x)))}
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border cursor-pointer active:scale-95 ${
                    e.remind ? 'border-dj-accent bg-dj-accent/15 text-dj-accent' : 'border-dj-line text-dj-muted'
                  }`}
                >
                  {e.remind ? <Bell className="h-5 w-5" aria-hidden="true" /> : <BellOff className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>

              <div className="mt-2 rounded-xl bg-dj-surface-2 px-3 py-2">
                {!has && <div className="text-sm text-dj-muted">{L('ତିଥି ବାହାର କରୁଛି…', 'तिथि निकाल रहे हैं…', 'Working out the Tithi…')}</div>}
                {has && !n && (
                  <div className="text-sm text-dj-muted">
                    {L('ଏହି ତାରିଖର ତିଥି ଏ ବର୍ଷ ମିଳିଲା ନାହିଁ।', 'इस तारीख की तिथि इस साल नहीं मिली।', 'This Tithi could not be found this year.')}
                  </div>
                )}
                {n && (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <span className="text-base font-bold" data-testid={`tithi-yaad-date-${e.id}`}>
                        {longDate(language, n.date, n.date.slice(0, 4) !== today.slice(0, 4))}
                      </span>
                      <span className={`text-sm font-bold ${n.daysLeft <= 7 ? 'text-dj-accent' : 'text-dj-muted'}`}>{whenWords(language, n.daysLeft)}</span>
                    </div>
                    <div className="text-sm text-dj-muted">
                      {n.month[language]} · {n.tithi[language]}
                    </div>
                  </>
                )}
              </div>

              <div className="mt-2 flex justify-end gap-2">
                {confirmDelete === e.id ? (
                  <>
                    <span className="mr-auto self-center text-sm">{L('ହଟାଇବେ?', 'हटाएँ?', 'Remove?')}</span>
                    <button type="button" onClick={() => setConfirmDelete(null)} className="min-h-[2.75rem] rounded-xl border border-dj-line px-3 text-sm font-semibold cursor-pointer">
                      {L('ନା', 'नहीं', 'No')}
                    </button>
                    <button
                      type="button"
                      data-testid={`tithi-yaad-delete-yes-${e.id}`}
                      onClick={() => {
                        save(entries.filter((x) => x.id !== e.id));
                        setConfirmDelete(null);
                      }}
                      className="min-h-[2.75rem] rounded-xl bg-dj-bad px-3 text-sm font-bold text-white cursor-pointer"
                    >
                      {L('ହଁ, ହଟାନ୍ତୁ', 'हाँ, हटाएँ', 'Yes, remove')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      data-testid={`tithi-yaad-edit-${e.id}`}
                      onClick={() => setDraft({ id: e.id, name: e.name, relation: e.relation ?? '', kind: e.kind, date: e.sourceDateStr, remind: e.remind })}
                      className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-xl border border-dj-line px-3 text-sm font-semibold cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      {L('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
                    </button>
                    <button
                      type="button"
                      data-testid={`tithi-yaad-delete-${e.id}`}
                      onClick={() => setConfirmDelete(e.id)}
                      aria-label={L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-dj-line text-dj-bad cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {entries.length > 0 && (
        <p className="px-1 text-xs text-dj-muted" data-testid="tithi-yaad-how">
          {L(
            'ଜନ୍ମ ଓ ବିବାହ ତିଥି: ସୂର୍ଯ୍ୟୋଦୟରେ ଥିବା ତିଥି। ଶ୍ରାଦ୍ଧ: ଅପରାହ୍ନରେ ଥିବା ତିଥି। ମନେ ପକାଇବା: ୭ ଦିନ ଆଗରୁ, ଆଗ ସନ୍ଧ୍ୟା ଓ ସେହି ଦିନ ସକାଳେ।',
            'जन्म व विवाह तिथि: सूर्योदय के समय की तिथि। श्राद्ध: अपराह्न की तिथि। याद: ७ दिन पहले, एक शाम पहले और उसी दिन सुबह।',
            'Birthday and wedding: the Tithi at sunrise. Shraddha: the Tithi in the afternoon (Aparahna). Reminders: 7 days before, the evening before and that morning.'
          )}
        </p>
      )}

      {entries.length > 0 &&
        (cardOpen ? (
          <FamilyTithiCard entries={entries} place={place} thisYear={+today.slice(0, 4)} />
        ) : (
          <button
            type="button"
            data-testid="tithi-yaad-card-open"
            onClick={() => setCardOpen(true)}
            className="flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface px-3 text-base font-semibold text-dj-accent cursor-pointer"
          >
            <Share2 className="h-5 w-5" aria-hidden="true" />
            {L('ପରିବାର କାର୍ଡ: WhatsApp / PDF', 'परिवार कार्ड: WhatsApp / PDF', 'Family card: WhatsApp / PDF')}
          </button>
        ))}

      <SmartBannerAd page="calendar" place="family" />
      <BottomSheet
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? L('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit') : L('ନାମ ଯୋଡ଼ନ୍ତୁ', 'नाम जोड़ें', 'Add a name')}
        closeLabel={L('ବନ୍ଦ', 'बंद करें', 'Close')}
        testId="tithi-yaad-form"
        backKey="tithi-yaad-form"
        footer={
          <button type="button" data-testid="tithi-yaad-save" disabled={!draft?.name.trim() || !draft?.date} onClick={submit} className={`${primaryClass} w-full`}>
            {draft?.name.trim() && draft?.date ? L('ସେଭ୍ କରନ୍ତୁ', 'सहेजें', 'Save') : L('ନାମ ଓ ତାରିଖ ଦିଅନ୍ତୁ', 'नाम और तारीख दें', 'Give a name and date')}
          </button>
        }
      >
        {draft && (
          <div className="space-y-3">
            <Segments
              items={KINDS.map((k) => ({ id: k, label: KIND_LABEL[k][language] }))}
              value={draft.kind}
              onChange={(k) => setDraft({ ...draft, kind: k })}
              label={L('କେଉଁ ଦିନ', 'कौन सा दिन', 'Which day')}
              testId="tithi-yaad-kind"
            />
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{L('ନାମ', 'नाम', 'Name')}</span>
              <input
                data-testid="tithi-yaad-name"
                value={draft.name}
                maxLength={60}
                onChange={(ev) => setDraft({ ...draft, name: ev.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{L('ସମ୍ପର୍କ (ଇଚ୍ଛାରେ)', 'रिश्ता (चाहें तो)', 'Relation (optional)')}</span>
              <input
                data-testid="tithi-yaad-relation"
                value={draft.relation}
                maxLength={40}
                placeholder={L('ଯଥା: ବାପା, ଜେଜେମା', 'जैसे: पिताजी, दादी', 'e.g. Father, Grandmother')}
                onChange={(ev) => setDraft({ ...draft, relation: ev.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{KIND_SOURCE_LABEL[draft.kind][language]}</span>
              <input
                type="date"
                data-testid="tithi-yaad-date"
                value={draft.date}
                min="1900-01-01"
                max={today}
                onChange={(ev) => setDraft({ ...draft, date: ev.target.value })}
                className={inputClass}
              />
            </label>
            <button
              type="button"
              aria-pressed={draft.remind}
              data-testid="tithi-yaad-remind"
              onClick={() => setDraft({ ...draft, remind: !draft.remind })}
              className="flex min-h-[3rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-left cursor-pointer"
            >
              {draft.remind ? <Bell className="h-5 w-5 text-dj-accent" aria-hidden="true" /> : <BellOff className="h-5 w-5 text-dj-muted" aria-hidden="true" />}
              <span className="flex-1 text-sm font-semibold">{L('ଆଗରୁ ମନେ ପକାନ୍ତୁ', 'पहले से याद दिलाएँ', 'Remind me ahead')}</span>
              <span className="text-sm text-dj-muted">{draft.remind ? L('ହଁ', 'हाँ', 'On') : L('ନା', 'नहीं', 'Off')}</span>
            </button>
          </div>
        )}
      </BottomSheet>
    </DetailScreen>
  );
};
