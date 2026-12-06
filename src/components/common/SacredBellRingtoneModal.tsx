import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Loader2, Music2, Play, Square, Trash2, Upload } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  CUSTOM_RINGTONE_MAX_BYTES,
  CUSTOM_TONE_ID,
  RINGTONE_CATEGORIES,
  RINGTONE_CLIP_LENGTHS,
  RINGTONE_MADE_BY,
  SACRED_RINGTONE_CATALOG,
  getBellRingtoneSettings,
  getRingtoneById,
  loadCustomRingtoneAudio,
  removeCustomRingtoneAudio,
  ringtoneLoopSeconds,
  saveBellRingtoneSettings,
  saveCustomRingtoneAudio,
  startRingtonePreview,
  stopRingtonePreview,
  subscribeBellRingtone,
  subscribeTunePreparing,
  type BellRingtoneSettings,
  type CustomRingtoneAudio,
  type RingtoneCategoryId,
  type SacredRingtoneItem,
} from '../../core/audio/sacredRingtoneEngine';
import { BottomSheet } from '../ui/BottomSheet';

interface SacredBellRingtoneModalProps {
  open: boolean;
  onClose: () => void;
}

/** Settings → "Bell and ringtones": a themed bottom sheet. */
export const SacredBellRingtoneModal: React.FC<SacredBellRingtoneModalProps> = ({ open, onClose }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const close = () => {
    stopRingtonePreview();
    onClose();
  };
  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={L('ଘଣ୍ଟି ଓ ରିଙ୍ଗଟୋନ୍', 'घंटी व रिंगटोन', 'Bell and ringtones')}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      testId="sacred-bell-ringtone-modal"
    >
      <BellRingtoneStudioBody />
    </BottomSheet>
  );
};

/** The sheet's content (exported so it can be checked without a browser). */
export const BellRingtoneStudioBody: React.FC = () => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const pick = (t: { or: string; hi: string; en: string }) => t[language];
  const maxMb = formatNumber(CUSTOM_RINGTONE_MAX_BYTES / (1024 * 1024));

  const [settings, setSettings] = useState<BellRingtoneSettings>(() => getBellRingtoneSettings());
  const [category, setCategory] = useState<RingtoneCategoryId>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [custom, setCustom] = useState<CustomRingtoneAudio | null>(null);
  const [customChecked, setCustomChecked] = useState(false);
  const [status, setStatus] = useState<{ text: string; bad?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => subscribeBellRingtone(() => setSettings(getBellRingtoneSettings())), []);
  useEffect(() => subscribeTunePreparing(setPreparing), []);

  useEffect(() => {
    let alive = true;
    loadCustomRingtoneAudio()
      .then((c) => {
        if (alive) setCustom(c);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setCustomChecked(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(
    () => () => {
      stopRingtonePreview();
      if (statusTimer.current) clearTimeout(statusTimer.current);
    },
    []
  );

  const showStatus = (text: string, bad = false) => {
    setStatus({ text, bad });
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 4000);
  };

  const counts = useMemo(
    () => ({
      all: SACRED_RINGTONE_CATALOG.length,
      bell: SACRED_RINGTONE_CATALOG.filter((t) => t.category === 'bell').length,
      tune: SACRED_RINGTONE_CATALOG.filter((t) => t.category === 'tune').length,
    }),
    []
  );
  const shown = useMemo(
    () => SACRED_RINGTONE_CATALOG.filter((t) => category === 'all' || t.category === category),
    [category]
  );

  const togglePlay = (toneId: string) => {
    if (playingId === toneId) {
      stopRingtonePreview();
      setPlayingId(null);
      return;
    }
    const ok = startRingtonePreview(toneId, {
      customAudioUrl: custom?.url,
      startOffsetSec: settings.startOffsetSec,
      clipDurationSec: settings.clipDurationSec,
      onEnded: () => setPlayingId(null),
    });
    if (ok) setPlayingId(toneId);
    else {
      setPlayingId(null);
      showStatus(L('ଧ୍ୱନି ବାଜିପାରିଲା ନାହିଁ — ପୁଣି ଦବାନ୍ତୁ', 'आवाज़ नहीं चल सकी — फिर से दबाएँ', 'Could not play — tap again'), true);
    }
  };

  const choose = (toneId: string, name: string) => {
    saveBellRingtoneSettings({
      activeToneId: toneId,
      customTrackName: toneId === CUSTOM_TONE_ID ? custom?.fileName : settings.customTrackName,
    });
    showStatus(L(`"${name}" ବଛାଗଲା`, `"${name}" चुनी गई`, `"${name}" chosen`));
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('audio/')) {
      showStatus(L('ଏହା ଅଡିଓ ଫାଇଲ୍ ନୁହେଁ।', 'यह ऑडियो फ़ाइल नहीं है।', 'That is not an audio file.'), true);
      return;
    }
    if (file.size > CUSTOM_RINGTONE_MAX_BYTES) {
      showStatus(
        L(`ଫାଇଲ୍ ବହୁତ ବଡ଼ (${maxMb} MB ରୁ ଅଧିକ)।`, `फ़ाइल बहुत बड़ी है (${maxMb} MB से ज़्यादा)।`, `That file is too big (over ${maxMb} MB).`),
        true
      );
      return;
    }
    if (playingId === CUSTOM_TONE_ID) {
      stopRingtonePreview();
      setPlayingId(null);
    }
    const saved = await saveCustomRingtoneAudio(file, file.name);
    setCustom(saved);
    if (settings.activeToneId === CUSTOM_TONE_ID) saveBellRingtoneSettings({ customTrackName: saved.fileName });
    showStatus(L(`"${saved.fileName}" ଯୋଡ଼ାଗଲା`, `"${saved.fileName}" जोड़ी गई`, `"${saved.fileName}" added`));
  };

  const removeCustom = async () => {
    if (playingId === CUSTOM_TONE_ID) {
      stopRingtonePreview();
      setPlayingId(null);
    }
    await removeCustomRingtoneAudio();
    setCustom(null);
    showStatus(L('ଆପଣଙ୍କ ଫାଇଲ୍ ହଟାଗଲା', 'आपकी फ़ाइल हटा दी गई', 'Your file was removed'));
  };

  const isCustomActive = settings.activeToneId === CUSTOM_TONE_ID;
  const activeItem = getRingtoneById(settings.activeToneId);
  const activeName = isCustomActive ? custom?.fileName || settings.customTrackName || '' : pick(activeItem.name);
  const customMissing = isCustomActive && customChecked && !custom;
  const activePlayable = !isCustomActive || Boolean(custom);

  const secs = (n: number) => L(`${formatNumber(n)} ସେକେଣ୍ଡ`, `${formatNumber(n)} सेकंड`, `${formatNumber(n)} sec`);
  const madeBy = pick(RINGTONE_MADE_BY);
  const metaOf = (item: SacredRingtoneItem) => {
    const loop = ringtoneLoopSeconds(item);
    if (loop === null) return madeBy;
    return `${madeBy} · ${L(`${formatNumber(loop)} ସେକେଣ୍ଡର ଧୁନ୍`, `${formatNumber(loop)} सेकंड की धुन`, `${formatNumber(loop)}-second tune`)}`;
  };

  const playIcon = (id: string, size = 'w-5 h-5') =>
    playingId === id ? (
      preparing && id !== CUSTOM_TONE_ID && getRingtoneById(id).tune ? (
        <Loader2 className={`${size} animate-spin`} />
      ) : (
        <Square className={`${size} fill-current`} />
      )
    ) : (
      <Play className={`${size} fill-current ml-0.5`} />
    );

  const listenLabel = (id: string) =>
    playingId === id
      ? preparing && getRingtoneById(id).tune && id !== CUSTOM_TONE_ID
        ? L('ଧୁନ୍ ତିଆରି ହେଉଛି…', 'धुन बन रही है…', 'Making the tune…')
        : L('ବନ୍ଦ', 'रोकें', 'Stop')
      : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen');

  return (
    <div className="space-y-3">
      {/* Your chosen sound */}
      <section data-testid="ringtone-active-card" className="dj-gloss rounded-2xl border border-dj-line bg-dj-surface p-4">
        <div className="text-sm text-dj-muted">{L('ଆପଣ ବାଛିଥିବା ଧ୍ୱନି', 'आपकी चुनी ध्वनि', 'Your chosen sound')}</div>
        <div className="mt-1.5 flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center shrink-0" aria-hidden="true">
            {activeItem.category === 'bell' && !isCustomActive ? <Bell className="w-5 h-5" /> : <Music2 className="w-5 h-5" />}
          </span>
          <div className="flex-1 min-w-0">
            <div data-testid="ringtone-active-name" className="text-base font-semibold leading-snug break-words">
              {activeName}
            </div>
            <div className="text-sm text-dj-muted leading-snug">
              {isCustomActive ? L('ଆପଣଙ୍କ ନିଜ ଫାଇଲ୍', 'आपकी अपनी फ़ाइल', 'Your own file') : pick(activeItem.moodTag)}
            </div>
          </div>
          <button
            type="button"
            data-testid="ring-active-bell-btn"
            disabled={!activePlayable}
            onClick={() => togglePlay(settings.activeToneId)}
            className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {playIcon(settings.activeToneId, 'w-4 h-4')}
            <span>{listenLabel(settings.activeToneId)}</span>
          </button>
        </div>
        {customMissing && (
          <p data-testid="ringtone-custom-missing" className="mt-2 text-sm text-dj-bad">
            {L('ଆପଣଙ୍କ ଫାଇଲ୍ ମିଳିଲା ନାହିଁ — ପୁଣି ବାଛନ୍ତୁ।', 'आपकी फ़ाइल नहीं मिली — दोबारा चुनें।', 'Your file was not found — please pick it again.')}
          </p>
        )}
      </section>

      {status && (
        <div
          data-testid="ringtone-status-toast"
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${
            status.bad ? 'border-dj-bad/40 bg-dj-bad/10 text-dj-bad' : 'border-dj-good/40 bg-dj-good/10 text-dj-good'
          }`}
        >
          {status.text}
        </div>
      )}

      {/* How it plays */}
      <section className="rounded-2xl border border-dj-line bg-dj-surface p-4 space-y-3">
        <button
          type="button"
          role="switch"
          aria-checked={settings.playQuickChimeOnOpen}
          data-testid="ringtone-chime-toggle"
          onClick={() => saveBellRingtoneSettings({ playQuickChimeOnOpen: !settings.playQuickChimeOnOpen })}
          className="w-full min-h-[2.75rem] flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="flex-1 text-base leading-snug">
            {L(
              'ସେଟିଂସରେ "ଘଣ୍ଟି ଓ ରିଙ୍ଗଟୋନ୍" ଖୋଲିବା ବେଳେ ଘଣ୍ଟି ବାଜୁ',
              'सेटिंग्स में "घंटी व रिंगटोन" खोलते समय घंटी बजे',
              'Ring the bell when I open "Bell and ringtones" in Settings'
            )}
          </span>
          <span
            aria-hidden="true"
            className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${settings.playQuickChimeOnOpen ? 'bg-dj-accent' : 'bg-dj-line'}`}
          >
            <span
              className={`absolute top-1 w-5 h-5 rounded-full bg-dj-bg shadow transition-all ${settings.playQuickChimeOnOpen ? 'left-6' : 'left-1'}`}
            />
          </span>
        </button>
        <div>
          <div className="text-sm text-dj-muted mb-1.5">{L('ଥରେ କେତେ ସମୟ ବାଜିବ', 'एक बार में कितनी देर बजे', 'How long it plays')}</div>
          <div className="grid grid-cols-3 gap-2">
            {RINGTONE_CLIP_LENGTHS.map((n) => {
              const on = settings.clipDurationSec === n;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  data-testid={`ringtone-clip-${n}`}
                  onClick={() => saveBellRingtoneSettings({ clipDurationSec: n })}
                  className={`min-h-[2.75rem] rounded-xl border px-2 text-sm cursor-pointer active:scale-[0.98] ${
                    on ? 'border-dj-accent bg-dj-accent/15 font-semibold' : 'border-dj-line bg-dj-bg hover:bg-dj-surface-2'
                  }`}
                >
                  {secs(n)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bells and tunes */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {RINGTONE_CATEGORIES.map((cat) => {
          const on = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={on}
              data-testid={`ringtone-cat-${cat.id}`}
              onClick={() => setCategory(cat.id)}
              className={`min-h-[2.75rem] px-4 rounded-full border text-sm whitespace-nowrap cursor-pointer ${
                on ? 'border-dj-accent bg-dj-accent text-dj-on-accent font-semibold' : 'border-dj-line bg-dj-surface hover:bg-dj-surface-2'
              }`}
            >
              {pick(cat.label)} ({formatNumber(counts[cat.id])})
            </button>
          );
        })}
      </div>

      <ul className="space-y-2" data-testid="ringtone-list">
        {shown.map((item) => {
          const playing = playingId === item.id;
          const chosen = settings.activeToneId === item.id;
          const name = pick(item.name);
          return (
            <li
              key={item.id}
              data-testid={`ringtone-card-${item.id}`}
              className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${
                chosen ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'
              }`}
            >
              <button
                type="button"
                data-testid={`ringtone-play-${item.id}`}
                onClick={() => togglePlay(item.id)}
                aria-label={`${listenLabel(item.id)}: ${name}`}
                className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center cursor-pointer active:scale-95 ${
                  playing ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-accent/15 text-dj-accent'
                }`}
              >
                {playIcon(item.id)}
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-base font-medium leading-snug break-words">{name}</div>
                <div className="text-sm text-dj-muted leading-snug">{pick(item.moodTag)}</div>
                <div className="text-xs text-dj-muted leading-snug">{metaOf(item)}</div>
              </div>
              <button
                type="button"
                data-testid={`ringtone-set-${item.id}`}
                aria-pressed={chosen}
                onClick={() => choose(item.id, name)}
                className={`min-h-[2.75rem] px-3 rounded-xl border text-sm font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer active:scale-95 ${
                  chosen ? 'border-dj-good/40 bg-dj-good/10 text-dj-good' : 'border-dj-line text-dj-accent hover:bg-dj-surface-2'
                }`}
              >
                {chosen && <Check className="w-4 h-4" />}
                <span>{chosen ? L('ବଛାଗଲା', 'चुनी गई', 'Chosen') : L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* The user's own file */}
      <section data-testid="ringtone-custom-section" className="rounded-2xl border border-dj-line bg-dj-surface p-4 space-y-3">
        <h3 className="text-base font-semibold">{L('ନିଜ ଅଡିଓ ଫାଇଲ୍', 'अपनी ऑडियो फ़ाइल', 'Your own audio file')}</h3>
        <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={onFile} />
        {custom ? (
          <>
            <div className="text-base break-words" data-testid="ringtone-custom-name">
              {custom.fileName}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="ringtone-play-custom"
                onClick={() => togglePlay(CUSTOM_TONE_ID)}
                className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent/15 text-dj-accent text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                {playIcon(CUSTOM_TONE_ID, 'w-4 h-4')}
                <span>{listenLabel(CUSTOM_TONE_ID)}</span>
              </button>
              <button
                type="button"
                data-testid="ringtone-set-custom"
                aria-pressed={isCustomActive}
                onClick={() => choose(CUSTOM_TONE_ID, custom.fileName)}
                className={`min-h-[2.75rem] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 ${
                  isCustomActive ? 'border-dj-good/40 bg-dj-good/10 text-dj-good' : 'border-dj-line text-dj-accent hover:bg-dj-surface-2'
                }`}
              >
                {isCustomActive && <Check className="w-4 h-4" />}
                <span>{isCustomActive ? L('ବଛାଗଲା', 'चुनी गई', 'Chosen') : L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}</span>
              </button>
              <button
                type="button"
                data-testid="upload-custom-ringtone-btn"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[2.75rem] px-4 rounded-xl border border-dj-line text-sm inline-flex items-center gap-1.5 cursor-pointer hover:bg-dj-surface-2"
              >
                <Upload className="w-4 h-4" />
                <span>{L('ବଦଳାନ୍ତୁ', 'बदलें', 'Change')}</span>
              </button>
              <button
                type="button"
                data-testid="ringtone-remove-custom"
                onClick={() => void removeCustom()}
                className="min-h-[2.75rem] px-4 rounded-xl border border-dj-line text-sm text-dj-bad inline-flex items-center gap-1.5 cursor-pointer hover:bg-dj-surface-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>{L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}</span>
              </button>
            </div>
            <label htmlFor="ringtone-start-offset" className="block text-sm text-dj-muted">
              {L(
                `ଆରମ୍ଭ: ${formatNumber(settings.startOffsetSec)} ସେକେଣ୍ଡରୁ`,
                `शुरुआत: ${formatNumber(settings.startOffsetSec)} सेकंड से`,
                `Start at ${formatNumber(settings.startOffsetSec)} sec`
              )}
            </label>
            <input
              id="ringtone-start-offset"
              data-testid="ringtone-start-offset"
              type="range"
              min={0}
              max={60}
              step={1}
              value={settings.startOffsetSec}
              onChange={(e) => saveBellRingtoneSettings({ startOffsetSec: Number(e.target.value) || 0 })}
              className="w-full h-11 accent-dj-accent cursor-pointer"
            />
            {!custom.persisted && (
              <p className="text-sm text-dj-muted">
                {L(
                  'ଏହି ଫୋନ୍ ଫାଇଲ୍ ସାଇତିଲା ନାହିଁ — ଆପ୍ ବନ୍ଦ ହେବା ପର୍ଯ୍ୟନ୍ତ ହିଁ ରହିବ।',
                  'फ़ोन ने फ़ाइल सहेजी नहीं — ऐप बंद होने तक ही रहेगी।',
                  'The phone did not keep the file — it lasts until the app is closed.'
                )}
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            data-testid="upload-custom-ringtone-btn"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[3rem] rounded-xl border border-dashed border-dj-line flex items-center justify-center gap-2 text-base text-dj-accent cursor-pointer hover:bg-dj-surface-2"
          >
            <Upload className="w-5 h-5" />
            <span>{L('ଫାଇଲ୍ ବାଛନ୍ତୁ', 'फ़ाइल चुनें', 'Pick a file')}</span>
          </button>
        )}
        <p className="text-sm text-dj-muted">
          {L(
            `ଫାଇଲ୍ କେବଳ ଏହି ଫୋନରେ ରହେ, କେଉଁଠିକୁ ପଠାଯାଏ ନାହିଁ। ${maxMb} MB ପର୍ଯ୍ୟନ୍ତ।`,
            `फ़ाइल सिर्फ़ इसी फ़ोन में रहती है, कहीं भेजी नहीं जाती। ${maxMb} MB तक।`,
            `The file stays on this phone only and is never sent anywhere. Up to ${maxMb} MB.`
          )}
        </p>
      </section>

      <p data-testid="ringtone-made-note" className="px-1 text-sm text-dj-muted leading-relaxed">
        {L(
          'ଏଠାରେ ଥିବା ସବୁ ଘଣ୍ଟି ଓ ଧୁନ୍ ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍ ନିଜେ ଆପଣଙ୍କ ଫୋନରେ ତିଆରି କରେ; ଧୁନ୍‌ଗୁଡ଼ିକ ଏହି ଆପ୍ ପାଇଁ ରାଗ ଉପରେ ରଚିତ। ଏଥିରେ ଅନ୍ୟ କାହାର ରେକର୍ଡିଂ ନାହିଁ।',
          'यहाँ की सभी घंटियाँ और धुनें दिव्यज्योति ऐप ख़ुद आपके फ़ोन पर बनाता है; धुनें इसी ऐप के लिए रागों पर रची गई हैं। इनमें किसी और की रिकॉर्डिंग नहीं है।',
          'Every bell and tune here is made by the DivyaJyoti app itself, on your phone; the tunes were composed on ragas for this app. None of them uses anyone else’s recording.'
        )}
      </p>
    </div>
  );
};
