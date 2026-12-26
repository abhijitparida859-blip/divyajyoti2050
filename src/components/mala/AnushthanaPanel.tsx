import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  ANUSHTHANA_TEMPLATES,
  type AnushthanaVow,
  type CustomGuruMantraRecord,
  formatLocalDateKey,
  isVowDone,
  vowTemplate,
  vowTitle,
} from '../../core/japa/anushthanaEngine';
import { getMantraById } from '../../core/japa/mantra_library';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
import {
  Award,
  CheckCircle2,
  Compass,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface Props {
  activeMantraId: string;
  activeMantraName: string;
  vows: AnushthanaVow[];
  customMantras: CustomGuruMantraRecord[];
  streakDays: number;
  onStartVow: (vow: AnushthanaVow) => void;
  onDeleteVow: (vowId: string) => void;
  onSelectMantra: (mantraId: string) => void;
  onAddCustomMantra: (rec: CustomGuruMantraRecord) => void;
  onDeleteCustomMantra: (id: string) => void;
  /** Saves changes to one of the user's own mantras (same id). */
  onUpdateCustomMantra?: (rec: CustomGuruMantraRecord) => void;
  onOpenCertificate: (vow?: AnushthanaVow) => void;
  /** Phones: back to the counter, after an own mantra was saved to be chanted. */
  onOpenMala?: () => void;
  /** Which part to draw: everything (wide screens) or one phone tool. */
  part?: 'all' | 'vows' | 'own';
}

export const AnushthanaPanel: React.FC<Props> = ({
  activeMantraId,
  activeMantraName,
  vows,
  customMantras,
  streakDays,
  onStartVow,
  onDeleteVow,
  onSelectMantra,
  onAddCustomMantra,
  onDeleteCustomMantra,
  onUpdateCustomMantra,
  onOpenCertificate,
  onOpenMala,
  part = 'all',
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [guruName, setGuruName] = useState('');
  const [guruDevata, setGuruDevata] = useState('');
  const [guruSanskrit, setGuruSanskrit] = useState('');
  const [guruMeaning, setGuruMeaning] = useState('');
  // The own mantra being changed (its id), or null when the form adds a new one.
  const [editingId, setEditingId] = useState<string | null>(null);
  // The vow or own mantra the user wants to remove: asked once more, it cannot be brought back.
  const [askRemove, setAskRemove] = useState<string | null>(null);
  const askBox = (id: string, question: string, onYes: () => void) =>
    askRemove === id && (
      <div data-testid={`japa-ask-remove-${id}`} role="alertdialog" aria-label={question} className="space-y-2 rounded-xl border border-dj-bad/40 bg-dj-bad/10 p-2.5">
        <p className="text-sm leading-snug text-dj-text">{question}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setAskRemove(null)} className="min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold text-dj-text">
            {L('ରଖନ୍ତୁ', 'रहने दें', 'Keep')}
          </button>
          <button
            type="button"
            data-testid={`japa-remove-yes-${id}`}
            onClick={() => {
              setAskRemove(null);
              onYes();
            }}
            className="min-h-[2.75rem] rounded-xl border border-dj-bad/50 bg-dj-surface px-3 text-sm font-bold text-dj-bad"
          >
            {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
          </button>
        </div>
      </div>
    );

  const runningVow = (tpl: (typeof ANUSHTHANA_TEMPLATES)[number]) => vows.find(v => !isVowDone(v) && vowTemplate(v)?.id === tpl.id);

  const handleTemplateClick = (tpl: (typeof ANUSHTHANA_TEMPLATES)[number]) => {
    const m = tpl.mantraId ? getMantraById(tpl.mantraId) : null;
    // The same vow already runs: a second tap must not start it twice (both would count the same japa)
    if (runningVow(tpl)) {
      if (m) onSelectMantra(m.id);
      return;
    }
    const mId = m?.id || activeMantraId;
    const mNm = m ? m.name[language] || m.name.en : activeMantraName;
    onStartVow({
      id: `vow_${tpl.id}_${Date.now()}`,
      title: `${tpl.title[language]} — ${mNm}`,
      mantraId: mId,
      mantraName: mNm,
      targetDays: tpl.days,
      targetChants: tpl.chants,
      completedChants: 0,
      startDateKey: formatLocalDateKey(),
      daysLogged: [],
      kind: tpl.kind,
    });
    if (m) onSelectMantra(m.id);
  };

  const clearForm = () => {
    setGuruName('');
    setGuruDevata('');
    setGuruSanskrit('');
    setGuruMeaning('');
    setEditingId(null);
  };

  const startEdit = (cm: CustomGuruMantraRecord) => {
    setEditingId(cm.id);
    setGuruName(cm.name);
    setGuruDevata(cm.devata);
    setGuruSanskrit(cm.sanskrit);
    setGuruMeaning(cm.meaning);
    setShowCustomForm(true);
  };

  const handleSaveCustomMantra = () => {
    if (!guruName.trim() || !guruSanskrit.trim()) return;
    const editing = editingId ? customMantras.find(x => x.id === editingId) : undefined;
    if (editing && onUpdateCustomMantra) {
      // Changing a mantra already saved: no ad and no new entry.
      onUpdateCustomMantra({
        ...editing,
        name: guruName.trim(),
        devata: guruDevata.trim(),
        sanskrit: guruSanskrit.trim(),
        meaning: guruMeaning.trim(),
      });
      clearForm();
      setShowCustomForm(false);
      return;
    }
    const id = `custom-guru-${Date.now()}`;
    onAddCustomMantra({
      id,
      name: guruName.trim(),
      devata: guruDevata.trim(),
      sanskrit: guruSanskrit.trim(),
      meaning: guruMeaning.trim(),
      targetCount: 108,
      createdAt: Date.now(),
    });
    clearForm();
    setShowCustomForm(false);
    onSelectMantra(id);
    onOpenMala?.();
  };

  const openKundali = () => {
    if (typeof window !== 'undefined') window.location.hash = 'jataka';
  };
  const openMuhurta = () => {
    requestCalendarScreen('muhurta');
    if (typeof window !== 'undefined') window.location.hash = 'calendar';
  };

  const showVows = part === 'all' || part === 'vows';
  const showOwn = part === 'all' || part === 'own';
  const inputCls =
    'min-h-[2.75rem] w-full rounded-xl border border-dj-line bg-dj-surface-2 px-3 py-2 text-sm text-dj-text placeholder:text-dj-muted focus:border-dj-accent focus:outline-none';

  return (
    <div
      data-testid="japa-anushthana-panel"
      className={part === 'all' ? 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-4 sm:p-6 shadow-sm space-y-5 text-dj-text' : 'space-y-4 text-dj-text'}
    >
      {part === 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-dj-text">
            {L('ଅନୁଷ୍ଠାନ ଓ ନିଜ ମନ୍ତ୍ର', 'अनुष्ठान व अपना मंत्र', 'Japa vows & your own mantra')}
          </h3>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-dj-accent-2/40 bg-dj-accent-2/10 px-3 py-1.5 text-xs font-black text-dj-accent-2">
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>
              {formatNumber(streakDays)} {L('ଦିନ ଲଗାତାର', 'दिन लगातार', 'days in a row')}
            </span>
          </div>
        </div>
      )}

      {showVows && (
        <section data-testid="japa-vows-active" className="space-y-2">
          <h4 className="text-sm font-bold text-dj-muted">{L('ଚାଲିଥିବା ସଂକଳ୍ପ', 'चल रहे संकल्प', 'Running vows')}</h4>
          {vows.length === 0 ? (
            <p data-testid="japa-vows-empty" className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-sm leading-snug text-dj-muted">
              {L(
                'ଏବେ କୌଣସି ସଂକଳ୍ପ ନାହିଁ। ତଳୁ ଗୋଟିଏ ବାଛନ୍ତୁ; ପ୍ରତିଦିନର ଜପ ନିଜେ ଯୋଡ଼ି ହେବ।',
                'अभी कोई संकल्प नहीं चल रहा। नीचे से एक चुनें; हर दिन का जप अपने-आप जुड़ता जाएगा।',
                'No vow is running. Pick one below; each day’s japa is added to it by itself.'
              )}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {vows.map(v => {
                const pct = Math.min(100, Math.round((v.completedChants / Math.max(1, v.targetChants)) * 100));
                const done = isVowDone(v);
                const perDay = Math.ceil(v.targetChants / Math.max(1, v.targetDays));
                return (
                  <div key={v.id} data-testid={`japa-vow-${v.id}`} className="space-y-2 rounded-2xl border border-dj-line bg-dj-surface p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold leading-snug text-dj-text">{vowTitle(v, language)}</div>
                        <div className="text-xs text-dj-muted">
                          {formatNumber(v.completedChants)} / {formatNumber(v.targetChants)} {L('ଜପ', 'जप', 'japa')} · {formatNumber(v.daysLogged.length)} / {formatNumber(v.targetDays)} {L('ଦିନ', 'दिन', 'days')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAskRemove(v.id)}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-dj-muted hover:text-dj-bad"
                        aria-label={L('ସଂକଳ୍ପ ହଟାନ୍ତୁ', 'संकल्प हटाएँ', 'Remove vow')}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    {askBox(
                      v.id,
                      L('ଏହି ସଂକଳ୍ପ ଓ ଏହାର ଗଣନା ହଟାଇବେ? ମୋଟ ଜପ ରହିବ।', 'यह संकल्प और इसकी गिनती हटाएँ? आपका कुल जप बना रहेगा।', 'Remove this vow and its count? Your total japa stays.'),
                      () => onDeleteVow(v.id)
                    )}
                    <div className="h-2 overflow-hidden rounded-full bg-dj-line/60">
                      <div className="h-full rounded-full bg-dj-good transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-dj-good">
                        {formatNumber(pct)}% · {L(`ଦିନକୁ ${formatNumber(perDay)} ଜପ`, `रोज़ ${formatNumber(perDay)} जप`, `${formatNumber(perDay)} a day`)}
                      </span>
                      {done && (
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(v)}
                          className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-xl bg-dj-good/15 px-3 font-bold text-dj-good"
                        >
                          <Award className="h-4 w-4" aria-hidden="true" />
                          <span>{L('ସଂକଳ୍ପ ପୂର୍ଣ୍ଣ · ପ୍ରମାଣପତ୍ର', 'संकल्प पूर्ण · प्रमाणपत्र', 'Vow done · certificate')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {showVows && (
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-dj-muted">{L('ନୂଆ ସଂକଳ୍ପ ଆରମ୍ଭ କରନ୍ତୁ', 'नया संकल्प शुरू करें', 'Start a new vow')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {ANUSHTHANA_TEMPLATES.map(tpl => {
              const running = !!runningVow(tpl);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  data-testid={`start-vow-${tpl.id}`}
                  onClick={() => handleTemplateClick(tpl)}
                  className="dj-3d-press min-h-[3.5rem] space-y-0.5 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-left"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="min-w-0 text-sm font-bold leading-snug text-dj-text">{tpl.title[language]}</span>
                    {running ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
                    )}
                  </div>
                  <div className="text-xs text-dj-muted">{tpl.subtitle[language]}</div>
                  {running && <div className="text-xs font-bold text-dj-good">{L('ଚାଲିଛି', 'चल रहा है', 'Running now')}</div>}
                </button>
              );
            })}
          </div>
          <p className="text-xs leading-snug text-dj-muted">
            {L(
              'ଗ୍ରହ ଜପର ଏହି ସଂଖ୍ୟା ପରମ୍ପରାରେ ଚଳୁଥିବା ଗଣନା। ଦିନର ସଂଖ୍ୟା କେବଳ ଏକ ସୁବିଧା: କମ୍ ବା ବେଶି ଦିନରେ ମଧ୍ୟ ପୂରା କରିପାରିବେ।',
              'ग्रह जप की ये संख्याएँ परंपरा में चलती आई गिनती हैं। दिन केवल सुविधा के लिए हैं: कम या ज़्यादा दिनों में भी पूरा कर सकते हैं।',
              'The japa numbers of the planets are the ones usual in tradition. The days are only a help: you may take fewer or more.'
            )}
          </p>
        </section>
      )}

      {showOwn && (
        <section data-testid="japa-own-mantra" className={part === 'all' ? 'space-y-3 border-t border-dj-line pt-4' : 'space-y-3'}>
          <p className="text-sm leading-snug text-dj-muted">
            {L(
              'ଗୁରୁ ଦୀକ୍ଷା ବା କୁଳଦେବତାଙ୍କ ମନ୍ତ୍ର ଏଠାରେ ଲେଖନ୍ତୁ। ଏହା କେବଳ ଏହି ଫୋନରେ ରହିବ।',
              'गुरु दीक्षा या कुलदेवता का मंत्र यहाँ लिखें। यह सिर्फ़ इसी फ़ोन में रहेगा।',
              'Write your Guru diksha or family-deity mantra here. It stays on this phone only.'
            )}
          </p>

          {customMantras.length > 0 && (
            <ul className="space-y-1.5">
              {customMantras.map(cm => (
                <li key={cm.id} className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectMantra(cm.id)}
                    className={`flex min-h-[2.75rem] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm font-semibold ${
                      cm.id === activeMantraId ? 'border-dj-accent bg-dj-accent/10 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-text'
                    }`}
                  >
                    <span className="min-w-0 break-words py-1">{cm.name}</span>
                    {cm.id === activeMantraId && <CheckCircle2 className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />}
                  </button>
                  {onUpdateCustomMantra && (
                    <button
                      type="button"
                      data-testid={`edit-custom-mantra-${cm.id}`}
                      onClick={() => startEdit(cm)}
                      aria-pressed={editingId === cm.id}
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${editingId === cm.id ? 'bg-dj-accent/15 text-dj-accent' : 'text-dj-muted hover:text-dj-accent'}`}
                      aria-label={L('ମନ୍ତ୍ର ବଦଳାନ୍ତୁ', 'मंत्र बदलें', 'Edit mantra')}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAskRemove(cm.id)}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-dj-muted hover:text-dj-bad"
                    aria-label={L('ମନ୍ତ୍ର ହଟାନ୍ତୁ', 'मंत्र हटाएँ', 'Delete mantra')}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  </div>
                  {askBox(
                    cm.id,
                    L('ଏହି ମନ୍ତ୍ର ଓ ଏହାର ରେକର୍ଡ କରା ସ୍ୱର ହଟାଇବେ? ପୁଣି ଆଣି ହେବ ନାହିଁ।', 'यह मंत्र और इसकी रिकॉर्ड की हुई आवाज़ हटाएँ? वापस नहीं आएगा।', 'Remove this mantra and your voice recorded for it? It cannot be brought back.'),
                    () => {
                      if (editingId === cm.id) clearForm();
                      onDeleteCustomMantra(cm.id);
                    }
                  )}
                </li>
              ))}
            </ul>
          )}

          {showCustomForm || part === 'own' ? (
            <div data-testid="custom-mantra-form" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-dj-line bg-dj-surface p-3">
              {editingId && (
                <p data-testid="custom-mantra-editing" className="sm:col-span-2 text-sm font-semibold text-dj-accent">
                  {L('ଏହି ମନ୍ତ୍ର ବଦଳାଉଛନ୍ତି', 'यह मंत्र बदल रहे हैं', 'Changing this mantra')}
                </p>
              )}
              <input type="text" value={guruName} onChange={e => setGuruName(e.target.value)} placeholder={L('ମନ୍ତ୍ରର ନାମ', 'मंत्र का नाम', 'Name of the mantra')} className={inputCls} />
              <input type="text" value={guruDevata} onChange={e => setGuruDevata(e.target.value)} placeholder={L('ଇଷ୍ଟ ଦେବତା / ଗୁରୁ', 'इष्ट देवता / गुरु', 'Deity / Guru')} className={inputCls} />
              <textarea
                rows={3}
                value={guruSanskrit}
                onChange={e => setGuruSanskrit(e.target.value)}
                placeholder={L('ପୂରା ମନ୍ତ୍ର ଏଠାରେ ଲେଖନ୍ତୁ', 'पूरा मंत्र यहाँ लिखें', 'Write the whole mantra here')}
                className={`sm:col-span-2 ${inputCls}`}
              />
              <input type="text" value={guruMeaning} onChange={e => setGuruMeaning(e.target.value)} placeholder={L('ଅର୍ଥ (ଇଚ୍ଛାଧୀନ)', 'अर्थ (चाहें तो)', 'Meaning (optional)')} className={inputCls} />
              <button
                type="button"
                data-testid="save-custom-mantra-btn"
                onClick={handleSaveCustomMantra}
                disabled={!guruName.trim() || !guruSanskrit.trim()}
                className="min-h-[2.75rem] rounded-xl bg-dj-accent px-4 text-sm font-bold text-dj-on-accent disabled:opacity-50"
              >
                {editingId
                  ? L('ବଦଳ ସଞ୍ଚୟ କରନ୍ତୁ', 'बदलाव सहेजें', 'Save changes')
                  : L('ସଞ୍ଚୟ କରି ମାଳାରେ ଖୋଲନ୍ତୁ', 'सहेजें और माला में खोलें', 'Save and open on the mala')}
              </button>
              {editingId && (
                <button
                  type="button"
                  data-testid="cancel-edit-custom-mantra-btn"
                  onClick={clearForm}
                  className="min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface-2 px-4 text-sm font-semibold text-dj-text"
                >
                  {L('ବାତିଲ୍', 'रद्द करें', 'Cancel')}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              data-testid="toggle-custom-mantra-form-btn"
              onClick={() => setShowCustomForm(true)}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold text-dj-text"
            >
              <Plus className="h-4 w-4 text-dj-accent" aria-hidden="true" />
              <span>{L('ନିଜ ମନ୍ତ୍ର ଯୋଡ଼ନ୍ତୁ', 'अपना मंत्र जोड़ें', 'Add your own mantra')}</span>
            </button>
          )}
        </section>
      )}

      {showVows && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="japa-link-kundali"
            onClick={openKundali}
            className="dj-3d-press flex min-h-[3.5rem] items-center justify-between gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-left"
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-dj-text">{L('କୁଣ୍ଡଳୀରୁ ଗ୍ରହ ମନ୍ତ୍ର', 'कुण्डली से ग्रह मंत्र', 'Planet mantra from your Kundali')}</span>
              <span className="block text-xs text-dj-muted">{L('ଦଶା ଓ ଉପାୟ କୁଣ୍ଡଳୀ ପୃଷ୍ଠାରେ', 'दशा व उपाय कुण्डली पेज पर', 'Dasha and remedies on the Kundali page')}</span>
            </span>
            <Compass className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="japa-link-muhurta"
            onClick={openMuhurta}
            className="dj-3d-press flex min-h-[3.5rem] items-center justify-between gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-left"
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-dj-text">{L('ସଂକଳ୍ପ ଆରମ୍ଭ ପାଇଁ ଶୁଭ ଦିନ', 'संकल्प शुरू करने का शुभ दिन', 'A good day to start a vow')}</span>
              <span className="block text-xs text-dj-muted">{L('କ୍ୟାଲେଣ୍ଡରର ମୁହୂର୍ତ୍ତ ଖୋଜନ୍ତୁ', 'कैलेंडर में मुहूर्त खोजें', 'Find a muhurta in the Calendar')}</span>
            </span>
            <Sparkles className="h-5 w-5 shrink-0 text-dj-good" aria-hidden="true" />
          </button>
        </section>
      )}

    </div>
  );
};
