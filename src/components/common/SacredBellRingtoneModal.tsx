import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, Play, Square } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  RINGTONE_MADE_BY,
  SACRED_RINGTONE_CATALOG,
  forgetOldCustomRingtone,
  getBellRingtoneSettings,
  getRingtoneById,
  saveBellRingtoneSettings,
  startRingtonePreview,
  stopRingtonePreview,
  subscribeBellRingtone,
  type BellRingtoneSettings,
} from '../../core/audio/sacredRingtoneEngine';
import { BottomSheet } from '../ui/BottomSheet';

interface SacredBellRingtoneModalProps {
  open: boolean;
  onClose: () => void;
}

/** The sheet's title, also the Settings row that opens it. */
export const NOTIFICATION_SOUND_TITLE = { or: 'ସୂଚନା ଧ୍ୱନି', hi: 'सूचना की ध्वनि', en: 'Notification sound' } as const;

/** Settings → "Notification sound": a themed bottom sheet. */
export const SacredBellRingtoneModal: React.FC<SacredBellRingtoneModalProps> = ({ open, onClose }) => {
  const { language } = useI18n();
  const close = () => {
    stopRingtonePreview();
    onClose();
  };
  return (
    <BottomSheet
      backKey="djBell"
      open={open}
      onClose={close}
      title={NOTIFICATION_SOUND_TITLE[language]}
      closeLabel={language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
      testId="sacred-bell-ringtone-modal"
    >
      <BellRingtoneStudioBody />
    </BottomSheet>
  );
};

/**
 * The sheet's content (exported so it can be checked without a browser): only short
 * notification sounds. Owner (14 Dec 2026): music and own files do not belong here.
 */
export const BellRingtoneStudioBody: React.FC = () => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const pick = (t: { or: string; hi: string; en: string }) => t[language];

  const [settings, setSettings] = useState<BellRingtoneSettings>(() => getBellRingtoneSettings());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => subscribeBellRingtone(() => setSettings(getBellRingtoneSettings())), []);
  useEffect(() => forgetOldCustomRingtone(), []);
  useEffect(
    () => () => {
      stopRingtonePreview();
      if (statusTimer.current) clearTimeout(statusTimer.current);
    },
    []
  );

  const togglePlay = (toneId: string) => {
    if (playingId === toneId) {
      stopRingtonePreview();
      setPlayingId(null);
      return;
    }
    if (startRingtonePreview(toneId, { onEnded: () => setPlayingId(null) })) setPlayingId(toneId);
  };

  const choose = (toneId: string, name: string) => {
    saveBellRingtoneSettings({ activeToneId: toneId });
    if (playingId !== toneId && startRingtonePreview(toneId, { onEnded: () => setPlayingId(null) })) setPlayingId(toneId);
    setStatus(L(`"${name}" ବଛାଗଲା`, `"${name}" चुनी गई`, `"${name}" chosen`));
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 3000);
  };

  const activeItem = getRingtoneById(settings.activeToneId);
  const madeBy = pick(RINGTONE_MADE_BY);
  const playIcon = (id: string, size = 'w-5 h-5') =>
    playingId === id ? <Square className={`${size} fill-current`} /> : <Play className={`${size} fill-current ml-0.5`} />;
  const listenLabel = (id: string) => (playingId === id ? L('ବନ୍ଦ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen'));

  return (
    <div className="space-y-3">
      {/* The chosen sound */}
      <section data-testid="ringtone-active-card" className="dj-gloss rounded-2xl border border-dj-line bg-dj-surface p-4">
        <div className="text-sm text-dj-muted">{L('ଆପଣ ବାଛିଥିବା ଧ୍ୱନି', 'आपकी चुनी ध्वनि', 'Your chosen sound')}</div>
        <div className="mt-1.5 flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center shrink-0" aria-hidden="true">
            <Bell className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div data-testid="ringtone-active-name" className="text-base font-semibold leading-snug break-words">
              {pick(activeItem.name)}
            </div>
            <div className="text-sm text-dj-muted leading-snug">{pick(activeItem.moodTag)}</div>
          </div>
          <button
            type="button"
            data-testid="ring-active-bell-btn"
            onClick={() => togglePlay(settings.activeToneId)}
            className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
          >
            {playIcon(settings.activeToneId, 'w-4 h-4')}
            <span>{listenLabel(settings.activeToneId)}</span>
          </button>
        </div>
      </section>

      {status && (
        <div
          data-testid="ringtone-status-toast"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-dj-good/40 bg-dj-good/10 px-3 py-2.5 text-sm font-medium text-dj-good"
        >
          {status}
        </div>
      )}

      <ul className="space-y-2" data-testid="ringtone-list">
        {SACRED_RINGTONE_CATALOG.map((item) => {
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
                <div className="text-xs text-dj-muted leading-snug">{madeBy}</div>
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

      {/* Ring once when this sheet is opened from Settings */}
      <section className="rounded-2xl border border-dj-line bg-dj-surface p-4">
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
              'ସେଟିଂସରେ ଏହା ଖୋଲିବା ବେଳେ ଧ୍ୱନି ଥରେ ବାଜୁ',
              'सेटिंग्स में इसे खोलते समय ध्वनि एक बार बजे',
              'Play the sound once when I open this in Settings'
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
      </section>

      <p data-testid="ringtone-made-note" className="px-1 text-sm text-dj-muted leading-relaxed">
        {L(
          'ଏଠାରେ କେବଳ ଛୋଟ ସୂଚନା ଧ୍ୱନି ଅଛି, ଯାହା ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍ ନିଜେ ଆପଣଙ୍କ ଫୋନରେ ବଜାଏ। ଆଲାର୍ମର ଧୁନ୍ ପ୍ଲାନରର ଆଲାର୍ମରେ ବାଛନ୍ତୁ।',
          'यहाँ सिर्फ़ छोटी सूचना ध्वनियाँ हैं, जिन्हें दिव्यज्योति ऐप ख़ुद आपके फ़ोन पर बजाता है। अलार्म की धुन प्लानर के अलार्म में चुनें।',
          'Only short notification sounds are here, played by the DivyaJyoti app itself on your phone. Pick alarm tones in the Planner’s alarm.'
        )}
      </p>
    </div>
  );
};
