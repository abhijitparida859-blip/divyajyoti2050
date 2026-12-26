import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Bell,
  Check,
  Crown,
  Disc3,
  Feather,
  Flame,
  Moon,
  Music,
  Pause,
  Play,
  Scissors,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useBackToClose } from '../../core/ui/useBackToClose';
import {
  BUILTIN_RINGTONES,
  RingtoneCategory,
  RingtoneIconKey,
  RingtoneOption,
  vedicAlarmAudio,
} from '../../core/todo/vedicAlarmAudio';
import {
  CustomRingtoneMeta,
  deleteCustomRingtone,
  formatAudioSeconds,
  formatFileSize,
  saveCustomRingtone,
  updateCustomRingtoneClip,
} from '../../core/todo/customRingtoneStorage';

export interface RingtoneSelection {
  ringtoneId: string;
  customRingtoneId?: string;
  customAudioName?: string;
}

interface VedicRingtoneStudioModalProps {
  isOpen: boolean;
  activeRingtoneId: string;
  activeCustomRingtoneId?: string;
  customSongs: CustomRingtoneMeta[];
  onCustomSongsChange: (songs: CustomRingtoneMeta[]) => void;
  onSelect: (sel: RingtoneSelection) => void;
  onClose: () => void;
}

export const RingtoneVectorIcon: React.FC<{ iconKey: RingtoneIconKey; className?: string }> = ({
  iconKey,
  className = 'w-4 h-4',
}) => {
  switch (iconKey) {
    case 'bell':
      return <Bell className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'om':
      return <Sparkles className={className} />;
    case 'feather':
      return <Feather className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'disc':
      return <Disc3 className={className} />;
    case 'waves':
      return <Waves className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'harp':
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'music':
    default:
      return <Music className={className} />;
  }
};

export const VedicRingtoneStudioModal: React.FC<VedicRingtoneStudioModalProps> = ({
  isOpen,
  activeRingtoneId,
  activeCustomRingtoneId,
  customSongs,
  onCustomSongsChange,
  onSelect,
  onClose,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [tab, setTab] = useState<'builtin' | 'custom'>(() =>
    activeCustomRingtoneId || activeRingtoneId.startsWith('custom:') ? 'custom' : 'builtin'
  );
  const [catFilter, setCatFilter] = useState<'all' | RingtoneCategory>('all');
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState<{ cur: number; dur: number }>({ cur: 0, dur: 0 });
  const [volume, setVolume] = useState<number>(() => vedicAlarmAudio.getVolume());
  const [fadeIn, setFadeIn] = useState<boolean>(() => vedicAlarmAudio.getFadeInEnabled());
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trimmingSongId, setTrimmingSongId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      vedicAlarmAudio.stop();
      setPlayingKey(null);
      setPlayProgress({ cur: 0, dur: 0 });
      setErrorMsg(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        vedicAlarmAudio.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useBackToClose(isOpen, 'djRingtoneSheet', () => {
    vedicAlarmAudio.stop();
    onClose();
  });

  if (!isOpen) return null;

  const handleStop = () => {
    vedicAlarmAudio.stop();
    setPlayingKey(null);
    setPlayProgress({ cur: 0, dur: 0 });
  };

  const handlePreviewBuiltin = async (tone: RingtoneOption) => {
    setErrorMsg(null);
    if (playingKey === tone.id) {
      handleStop();
      return;
    }
    setPlayingKey(tone.id);
    setPlayProgress({ cur: 0, dur: tone.durationSec });
    const res = await vedicAlarmAudio.playRingtoneOnce(tone.id, {
      volume,
      fadeIn,
      onProgress: (cur, dur) => setPlayProgress({ cur, dur }),
      onEnded: () => setPlayingKey(prev => (prev === tone.id ? null : prev)),
    });
    if (!res.ok) {
      setPlayingKey(null);
      setErrorMsg(
        L(
          'ଅଡିଓ ଚାଲିପାରିଲା ନାହିଁ — ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
          'ऑडियो नहीं चल पाया — कृपया पुनः प्रयास करें।',
          `Playback blocked: ${res.error || 'please click Play again'}`
        )
      );
    }
  };

  const handlePreviewCustomSong = async (song: CustomRingtoneMeta, fullSong = false) => {
    setErrorMsg(null);
    const key = `custom:${song.id}`;
    if (playingKey === key) {
      handleStop();
      return;
    }
    setPlayingKey(key);
    setPlayProgress({ cur: fullSong ? 0 : song.clipStartSec, dur: song.durationSec });
    const res = await vedicAlarmAudio.playRingtoneOnce(key, {
      customRingtoneId: song.id,
      clipStartSec: fullSong ? 0 : song.clipStartSec,
      clipEndSec: fullSong ? song.durationSec : song.clipEndSec,
      volume,
      fadeIn,
      onProgress: (cur, dur) => setPlayProgress({ cur, dur }),
      onEnded: () => setPlayingKey(prev => (prev === key ? null : prev)),
    });
    if (!res.ok) {
      setPlayingKey(null);
      setErrorMsg(
        L(
          'ଏହି ଅଡିଓ ଫାଇଲ୍ ବାଜିପାରିଲା ନାହିଁ। ଦୟାକରି ସଠିକ୍ MP3/WAV/M4A ଫାଇଲ୍ ଅପଲୋଡ୍ କରନ୍ତୁ।',
          'यह ऑडियो फ़ाइल नहीं बज सकी। कृपया मान्य MP3/WAV/M4A चुनें।',
          `Could not play "${song.name}": ${res.error || 'Unsupported audio format'}`
        )
      );
    }
  };

  const handleFileSelected = async (file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);

    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(file.name);
    if (!isAudio) {
      setErrorMsg(
        L(
          'ଦୟାକରି କେବଳ ଅଡିଓ ଫାଇଲ୍ (MP3, WAV, M4A, OGG) ବାଛନ୍ତୁ।',
          'कृपया केवल ऑडियो फ़ाइल (MP3, WAV, M4A, OGG) चुनें।',
          'Please select a valid audio file (MP3, WAV, M4A, AAC, or OGG).'
        )
      );
      return;
    }
    if (file.size > 55 * 1024 * 1024) {
      setErrorMsg(
        L(
          'ଫାଇଲ୍ ୫୫ MB ରୁ ଛୋଟ ହେବା ଆବଶ୍ୟକ।',
          'फ़ाइल ५५ MB से छोटी होनी चाहिए।',
          'Audio file must be under 55 MB.'
        )
      );
      return;
    }

    setUploading(true);
    try {
      const saved = await saveCustomRingtone(file, file.name);
      const nextList: CustomRingtoneMeta[] = [
        {
          id: saved.id,
          name: saved.name,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          durationSec: saved.durationSec,
          clipStartSec: saved.clipStartSec,
          clipEndSec: saved.clipEndSec,
          uploadedAt: saved.uploadedAt,
        },
        ...customSongs.filter(s => s.id !== saved.id),
      ];
      onCustomSongsChange(nextList);
      setTab('custom');
      setTrimmingSongId(saved.id);
      // Select it right away AND preview it immediately using its instant Blob URL!
      onSelect({
        ringtoneId: `custom:${saved.id}`,
        customRingtoneId: saved.id,
        customAudioName: saved.name,
      });
      setPlayingKey(`custom:${saved.id}`);
      const playRes = await vedicAlarmAudio.playRingtoneOnce(`custom:${saved.id}`, {
        customRingtoneId: saved.id,
        customAudioUrl: saved.url,
        clipStartSec: saved.clipStartSec,
        clipEndSec: saved.clipEndSec,
        volume,
        fadeIn: false,
        onProgress: (cur, dur) => setPlayProgress({ cur, dur }),
        onEnded: () => setPlayingKey(prev => (prev === `custom:${saved.id}` ? null : prev)),
      });
      if (!playRes.ok) {
        setPlayingKey(null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : L('ଗୀତ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।', 'गाना सेव नहीं हो सका।', 'Failed to save audio file.')
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClipChange = async (song: CustomRingtoneMeta, nextStart: number, nextEnd: number) => {
    const start = Math.max(0, Math.min(nextStart, Math.max(0, song.durationSec - 1)));
    const end = Math.max(start + 1, Math.min(nextEnd, song.durationSec));
    const updated = await updateCustomRingtoneClip(song.id, start, end);
    if (updated) {
      onCustomSongsChange(customSongs.map(s => (s.id === song.id ? updated : s)));
    }
  };

  const handleDeleteSong = async (song: CustomRingtoneMeta) => {
    if (playingKey === `custom:${song.id}`) handleStop();
    await deleteCustomRingtone(song.id);
    const nextList = customSongs.filter(s => s.id !== song.id);
    onCustomSongsChange(nextList);
    if (activeCustomRingtoneId === song.id || activeRingtoneId === `custom:${song.id}`) {
      onSelect({ ringtoneId: BUILTIN_RINGTONES[0].id });
    }
  };

  const filteredBuiltins =
    catFilter === 'all'
      ? BUILTIN_RINGTONES
      : BUILTIN_RINGTONES.filter(r => r.category === catFilter);

  const close = () => {
    handleStop();
    onClose();
  };

  const selectedName = (() => {
    if (activeCustomRingtoneId || activeRingtoneId.startsWith('custom:')) {
      const id = activeCustomRingtoneId || activeRingtoneId.slice('custom:'.length);
      return customSongs.find(s => s.id === id)?.name || '';
    }
    const t = BUILTIN_RINGTONES.find(r => r.id === activeRingtoneId);
    return t ? t.name[language] || t.name.en : '';
  })();

  const pickBuiltin = (tone: RingtoneOption) => {
    onSelect({ ringtoneId: tone.id });
    if (playingKey !== tone.id) void handlePreviewBuiltin(tone);
  };

  const pickSong = (song: CustomRingtoneMeta) => {
    onSelect({ ringtoneId: `custom:${song.id}`, customRingtoneId: song.id, customAudioName: song.name });
    if (playingKey !== `custom:${song.id}`) void handlePreviewCustomSong(song, false);
  };

  /** Round play button; while playing it shows how much of the tune has played. */
  const PlayButton: React.FC<{ playing: boolean; onClick: () => void; testId: string; label: string }> = ({
    playing,
    onClick,
    testId,
    label,
  }) => {
    const pct = playing && playProgress.dur > 0 ? Math.min(1, playProgress.cur / playProgress.dur) : 0;
    const C = 2 * Math.PI * 19;
    return (
      <button
        type="button"
        data-testid={testId}
        aria-label={label}
        aria-pressed={playing}
        onClick={e => {
          e.stopPropagation();
          onClick();
        }}
        className={`relative w-11 h-11 shrink-0 rounded-full grid place-items-center cursor-pointer active:scale-95 transition ${
          playing ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface-2 text-dj-accent border border-dj-line'
        }`}
      >
        {playing && (
          <svg viewBox="0 0 44 44" className="absolute inset-0 w-11 h-11 -rotate-90" aria-hidden="true">
            <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct)}
            />
          </svg>
        )}
        {playing ? <Pause className="relative w-4 h-4 fill-current" /> : <Play className="relative w-4 h-4 fill-current ml-0.5" />}
      </button>
    );
  };

  const Tick: React.FC<{ on: boolean }> = ({ on }) => (
    <span
      aria-hidden="true"
      className={`w-7 h-7 shrink-0 rounded-full grid place-items-center border-2 ${
        on ? 'bg-dj-accent border-dj-accent text-dj-on-accent' : 'border-dj-line'
      }`}
    >
      {on && <Check className="w-4 h-4 stroke-[3]" />}
    </span>
  );

  const categories = [
    { id: 'all' as const, label: L('ସବୁ', 'सभी', 'All') },
    { id: 'raga' as const, label: L('ରାଗ ଓ ବଂଶୀ', 'राग व बांसुरी', 'Ragas & flute') },
    { id: 'modern' as const, label: L('ମଧୁର ସ୍ୱର', 'मधुर धुन', 'Melodies') },
    { id: 'vedic' as const, label: L('ମନ୍ଦିର ଓ ଧ୍ୟାନ', 'मंदिर व ध्यान', 'Temple & calm') },
  ];

  const modal = (
    <div
      data-testid="ringtone-sheet"
      className="dj-page fixed inset-0 z-[10045] flex items-end sm:items-center justify-center bg-black/60 print:hidden"
      onClick={e => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={L('ଆଲାର୍ମ ଧ୍ୱନି', 'अलार्म की धुन', 'Alarm sound')}
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-dj-bg text-dj-text border border-dj-line shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="shrink-0 pt-2 flex justify-center sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-dj-line" />
        </div>

        {/* Header */}
        <div className="shrink-0 flex items-center gap-3 px-4 pt-2 pb-2">
          <span className="w-11 h-11 shrink-0 rounded-2xl bg-[#fff4dc] grid place-items-center shadow-sm" aria-hidden="true">
            <Bell className="w-6 h-6 text-[#0f766e]" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.0625rem] font-bold leading-tight">
              {L('ଆଲାର୍ମ ଧ୍ୱନି', 'अलार्म की धुन', 'Alarm sound')}
            </h2>
            <p className="text-[0.75rem] text-dj-muted line-clamp-2" data-testid="ringtone-selected-name">
              {selectedName
                ? L(`ବଛା: ${selectedName}`, `चुनी हुई: ${selectedName}`, `Chosen: ${selectedName}`)
                : L('ଗୋଟିଏ ଧ୍ୱନି ବାଛନ୍ତୁ', 'एक धुन चुनें', 'Pick a sound')}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            data-testid="ringtone-close"
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="w-11 h-11 -mr-1 rounded-full grid place-items-center text-dj-muted hover:bg-dj-surface active:scale-95 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 px-4 pb-2">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-dj-surface-2 p-1 border border-dj-line" role="tablist">
            {(
              [
                { id: 'builtin' as const, label: L('ଆପ୍‌ର ଧ୍ୱନି', 'ऐप की धुनें', 'App sounds'), n: BUILTIN_RINGTONES.length },
                { id: 'custom' as const, label: L('ମୋ ଗୀତ', 'मेरे गाने', 'My songs'), n: customSongs.length },
              ]
            ).map(t => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                data-testid={`ringtone-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`min-h-[2.75rem] rounded-xl text-[0.875rem] font-bold cursor-pointer transition ${
                  tab === t.id ? 'bg-dj-surface text-dj-text shadow-sm' : 'text-dj-muted'
                }`}
              >
                {t.label} <span className="tabular-nums opacity-70">({formatNumber(t.n)})</span>
              </button>
            ))}
          </div>
          {tab === 'builtin' && (
            <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
              {categories.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatFilter(c.id)}
                  aria-pressed={catFilter === c.id}
                  className={`shrink-0 min-h-[2.25rem] px-3 rounded-full text-[0.8125rem] font-semibold border cursor-pointer ${
                    catFilter === c.id
                      ? 'bg-dj-accent text-dj-on-accent border-dj-accent'
                      : 'bg-dj-surface border-dj-line text-dj-text/85'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-4 mb-2 px-3 py-2 rounded-xl border border-dj-bad/40 bg-dj-bad/10 text-dj-bad text-[0.75rem] font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} aria-label={L('ବନ୍ଦ', 'बंद', 'Dismiss')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 pb-3">
          {tab === 'builtin' ? (
            <ul className="divide-y divide-dj-line rounded-2xl border border-dj-line bg-dj-surface overflow-hidden" data-testid="ringtone-list">
              {filteredBuiltins.map(tone => {
                const isSelected = activeRingtoneId === tone.id && !activeCustomRingtoneId;
                const isPlaying = playingKey === tone.id;
                return (
                  <li key={tone.id}>
                    <div
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={0}
                      data-testid={`ringtone-row-${tone.id}`}
                      onClick={() => pickBuiltin(tone)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          pickBuiltin(tone);
                        }
                      }}
                      className={`flex items-center gap-3 px-3 py-2.5 min-h-[3.75rem] cursor-pointer transition ${
                        isSelected ? 'bg-dj-accent/10' : 'hover:bg-dj-surface-2'
                      }`}
                    >
                      <PlayButton
                        playing={isPlaying}
                        onClick={() => void handlePreviewBuiltin(tone)}
                        testId={`ringtone-play-${tone.id}`}
                        label={isPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
                      />
                      <span
                        className="w-8 h-8 shrink-0 rounded-xl grid place-items-center"
                        style={{ backgroundColor: `${tone.color}22`, color: tone.color }}
                        aria-hidden="true"
                      >
                        <RingtoneVectorIcon iconKey={tone.iconKey} className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-semibold leading-snug line-clamp-2 break-words">
                          {tone.name[language] || tone.name.en}
                        </span>
                        <span className="text-[0.75rem] text-dj-muted line-clamp-2">
                          {formatNumber(Math.round(tone.durationSec))} {L('ସେ', 'से', 's')} · {tone.description[language] || tone.description.en}
                        </span>
                      </span>
                      <Tick on={isSelected} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                data-testid="ringtone-upload"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault();
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                disabled={uploading}
                className="dj-3d-press w-full min-h-[3.5rem] rounded-2xl border-2 border-dashed border-dj-line bg-dj-surface flex items-center gap-3 px-3 text-left cursor-pointer"
              >
                <span className="w-10 h-10 shrink-0 rounded-xl bg-dj-accent/15 text-dj-accent grid place-items-center">
                  <Upload className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] font-bold">
                    {uploading
                      ? L('ଗୀତ ସେଭ୍ ହେଉଛି…', 'गाना सेव हो रहा है…', 'Saving song…')
                      : L('ଫୋନ୍‌ରୁ ଗୀତ ଯୋଡ଼ନ୍ତୁ', 'फ़ोन से गाना जोड़ें', 'Add a song from your phone')}
                  </span>
                  <span className="block text-[0.75rem] text-dj-muted">
                    {L('MP3, WAV, M4A · ୫୦ MB ପର୍ଯ୍ୟନ୍ତ · ଫୋନ୍‌ରେ ହିଁ ରହେ', 'MP3, WAV, M4A · 50 MB तक · फ़ोन में ही रहता है', 'MP3, WAV, M4A · up to 50 MB · stays on your phone')}
                  </span>
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
                onChange={e => void handleFileSelected(e.target.files?.[0])}
                className="hidden"
              />

              {customSongs.length === 0 ? (
                <p className="rounded-2xl border border-dj-line bg-dj-surface p-5 text-center text-[0.8125rem] text-dj-muted">
                  {L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଗୀତ ନାହିଁ।', 'अभी कोई गाना नहीं है।', 'No songs yet.')}
                </p>
              ) : (
                <ul className="divide-y divide-dj-line rounded-2xl border border-dj-line bg-dj-surface overflow-hidden">
                  {customSongs.map(song => {
                    const key = `custom:${song.id}`;
                    const isPlaying = playingKey === key;
                    const isSelected = activeCustomRingtoneId === song.id || activeRingtoneId === key;
                    const isTrimOpen = trimmingSongId === song.id;
                    const clipLen = Math.max(1, song.clipEndSec - song.clipStartSec);
                    return (
                      <li key={song.id} className={isSelected ? 'bg-dj-accent/10' : ''}>
                        <div
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => pickSong(song)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              pickSong(song);
                            }
                          }}
                          className="flex items-center gap-3 px-3 py-2.5 min-h-[3.75rem] cursor-pointer"
                        >
                          <PlayButton
                            playing={isPlaying}
                            onClick={() => void handlePreviewCustomSong(song, false)}
                            testId={`ringtone-play-custom-${song.id}`}
                            label={isPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="text-[0.9375rem] font-semibold leading-snug line-clamp-2 break-words">{song.name}</span>
                            <span className="block text-[0.75rem] text-dj-muted truncate tabular-nums">
                              {formatAudioSeconds(song.clipStartSec)}–{formatAudioSeconds(song.clipEndSec)} ({formatNumber(Math.round(clipLen))}{L('ସେ', 'से', 's')}) · {formatFileSize(song.sizeBytes)}
                            </span>
                          </span>
                          <button
                            type="button"
                            aria-label={L('କଟ୍ କରନ୍ତୁ', 'काटें', 'Trim')}
                            aria-pressed={isTrimOpen}
                            onClick={e => {
                              e.stopPropagation();
                              setTrimmingSongId(isTrimOpen ? null : song.id);
                            }}
                            className={`w-11 h-11 shrink-0 rounded-full grid place-items-center cursor-pointer ${
                              isTrimOpen ? 'bg-dj-accent/20 text-dj-accent' : 'text-dj-muted hover:bg-dj-surface-2'
                            }`}
                          >
                            <Scissors className="w-4 h-4" />
                          </button>
                          <Tick on={isSelected} />
                        </div>

                        {isTrimOpen && (
                          <div className="mx-3 mb-3 rounded-xl border border-dj-line bg-dj-surface-2 p-3 space-y-3 text-[0.75rem]">
                            <div className="relative h-2 rounded-full bg-dj-line overflow-hidden" aria-hidden="true">
                              {song.durationSec > 0 && (
                                <div
                                  className="absolute top-0 bottom-0 bg-dj-accent/60"
                                  style={{
                                    left: `${(song.clipStartSec / song.durationSec) * 100}%`,
                                    width: `${((song.clipEndSec - song.clipStartSec) / song.durationSec) * 100}%`,
                                  }}
                                />
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <button type="button" onClick={() => void handleClipChange(song, 0, Math.min(30, song.durationSec))} className="min-h-[2.25rem] px-3 rounded-full bg-dj-surface border border-dj-line font-semibold cursor-pointer">0:00–0:30</button>
                              {song.durationSec > 60 && (
                                <button type="button" onClick={() => void handleClipChange(song, 30, Math.min(60, song.durationSec))} className="min-h-[2.25rem] px-3 rounded-full bg-dj-surface border border-dj-line font-semibold cursor-pointer">0:30–1:00</button>
                              )}
                              <button type="button" onClick={() => void handleClipChange(song, 0, song.durationSec)} className="min-h-[2.25rem] px-3 rounded-full bg-dj-surface border border-dj-line font-semibold cursor-pointer">
                                {L('ପୂରା ଗୀତ', 'पूरा गाना', 'Whole song')}
                              </button>
                            </div>
                            <label className="block">
                              <span className="flex justify-between text-dj-muted">
                                <span>{L('ଆରମ୍ଭ', 'शुरुआत', 'Start')}</span>
                                <span className="font-semibold text-dj-text tabular-nums">{formatAudioSeconds(song.clipStartSec)}</span>
                              </span>
                              <input
                                type="range"
                                min={0}
                                max={Math.max(1, Math.floor(song.durationSec - 2))}
                                step={1}
                                value={Math.floor(song.clipStartSec)}
                                onChange={e => {
                                  const s = Number(e.target.value);
                                  void handleClipChange(song, s, Math.max(s + 5, song.clipEndSec));
                                }}
                                className="w-full accent-[var(--dj-accent)] cursor-pointer"
                              />
                            </label>
                            <label className="block">
                              <span className="flex justify-between text-dj-muted">
                                <span>{L('ଶେଷ', 'अंत', 'End')}</span>
                                <span className="font-semibold text-dj-text tabular-nums">{formatAudioSeconds(song.clipEndSec)}</span>
                              </span>
                              <input
                                type="range"
                                min={Math.min(song.durationSec, Math.floor(song.clipStartSec + 2))}
                                max={Math.max(2, Math.ceil(song.durationSec))}
                                step={1}
                                value={Math.ceil(song.clipEndSec)}
                                onChange={e => void handleClipChange(song, song.clipStartSec, Number(e.target.value))}
                                className="w-full accent-[var(--dj-accent)] cursor-pointer"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSong(song)}
                              className="min-h-[2.5rem] px-3 rounded-full border border-dj-bad/40 text-dj-bad font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              {L('ଗୀତ ହଟାନ୍ତୁ', 'गाना हटाएँ', 'Remove song')}
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer: loudness, gentle start, done */}
        <div className="shrink-0 border-t border-dj-line px-4 pt-2.5 pb-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 shrink-0 text-dj-muted" aria-hidden="true" />
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              aria-label={L('ଶବ୍ଦ', 'आवाज़', 'Volume')}
              onChange={e => {
                const v = parseFloat(e.target.value);
                setVolume(v);
                vedicAlarmAudio.setVolume(v);
              }}
              className="flex-1 accent-[var(--dj-accent)] cursor-pointer"
            />
            <button
              type="button"
              role="switch"
              aria-checked={fadeIn}
              data-testid="ringtone-fade"
              onClick={() => {
                const next = !fadeIn;
                setFadeIn(next);
                vedicAlarmAudio.setFadeInEnabled(next);
              }}
              className={`shrink-0 min-h-[2.5rem] px-3 rounded-full text-[0.75rem] font-semibold border cursor-pointer ${
                fadeIn ? 'bg-dj-good/15 border-dj-good/40 text-dj-good' : 'bg-dj-surface border-dj-line text-dj-muted'
              }`}
            >
              {L('ଧୀରେ ଆରମ୍ଭ', 'धीरे शुरू', 'Soft start')}
            </button>
          </div>
          <button
            type="button"
            data-testid="ringtone-done"
            onClick={close}
            className="w-full min-h-[3rem] rounded-2xl bg-dj-accent text-dj-on-accent text-[0.9375rem] font-bold active:scale-[0.99] cursor-pointer"
          >
            {L('ହୋଇଗଲା', 'हो गया', 'Done')}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }
  return modal;
};
