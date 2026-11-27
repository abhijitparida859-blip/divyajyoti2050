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
  Headphones,
  Moon,
  Music,
  Pause,
  Play,
  Scissors,
  Sparkles,
  Square,
  Star,
  Sun,
  Trash2,
  Upload,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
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

  const modal = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-4 bg-black/82 backdrop-blur-md"
      onClick={() => {
        handleStop();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-gradient-to-br from-[#0B1228] via-[#0D1530] to-[#060916] border border-amber-400/40 shadow-[0_0_80px_rgba(245,158,11,0.22)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/10 bg-cosmic-950/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-amber-400/25 to-emerald-500/20 border border-amber-400/45 flex items-center justify-center shadow-lg">
              <Headphones className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-xl font-extrabold text-white tracking-tight truncate">
                  {L(
                    'ପ୍ରିମିୟମ୍ ରିଙ୍ଗଟୋନ୍ ଓ ନିଜସ୍ୱ ଗୀତ ଷ୍ଟୁଡିଓ',
                    'प्रीमियम रिंगटोन व कस्टम गाना स्टूडियो',
                    'Luxury Ringtone & Personal Song Studio'
                  )}
                </h3>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 shrink-0">
                  {L(`${formatNumber(BUILTIN_RINGTONES.length)} ଧ୍ୱନି + ନିଜ ଗୀତ`, `${formatNumber(BUILTIN_RINGTONES.length)} धुन + अपना गाना`, `${BUILTIN_RINGTONES.length} Tones + My Songs`)}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                {L(
                  'ମଧୁର ରାଗ, ଆଧୁନିକ ହାର୍ପ୍/ପିଆନୋ, ମନ୍ଦିର ଘଣ୍ଟି କିମ୍ବା ଆପଣଙ୍କ ମନପସନ୍ଦ MP3 ଗୀତ କଟ୍ କରି ଲଗାନ୍ତୁ',
                  'मधुर राग, आधुनिक हार्प/पियानो, मंदिर घंटी या अपना मनपसंद MP3 गाना कट करके लगाएँ',
                  'Classical ragas, modern chimes & temple bell — or upload & trim any MP3/WAV song'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              handleStop();
              onClose();
            }}
            className="w-9 h-9 shrink-0 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-200 flex items-center justify-center transition-all cursor-pointer"
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Master Controls Strip (Tabs + Volume + Gentle Fade-In + Stop) ── */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-[#080E20] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          {/* Mode Tabs */}
          <div className="flex items-center gap-1.5 bg-black/50 p-1 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => setTab('builtin')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                tab === 'builtin'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-cosmic-950 font-black shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {L(
                  `ଶ୍ରେଷ୍ଠ ରିଙ୍ଗଟୋନ୍ (${formatNumber(BUILTIN_RINGTONES.length)})`,
                  `श्रेष्ठ रिंगटोन (${formatNumber(BUILTIN_RINGTONES.length)})`,
                  `Curated Tones (${BUILTIN_RINGTONES.length})`
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                tab === 'custom'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-cosmic-950 font-black shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>
                {L(
                  `ମୋ ନିଜସ୍ୱ ଗୀତ (${formatNumber(customSongs.length)})`,
                  `मेरे अपने गाने (${formatNumber(customSongs.length)})`,
                  `My Songs (${customSongs.length})`
                )}
              </span>
            </button>
          </div>

          {/* Volume + Fade-In + Live Stop */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-300">
              <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={volume}
                onChange={e => {
                  const v = parseFloat(e.target.value);
                  setVolume(v);
                  vedicAlarmAudio.setVolume(v);
                }}
                className="w-20 accent-amber-400 cursor-pointer"
              />
              <span className="font-mono text-[11px] text-amber-300 w-8">
                {formatNumber(Math.round(volume * 100))}%
              </span>
            </label>

            <button
              type="button"
              onClick={() => {
                const next = !fadeIn;
                setFadeIn(next);
                vedicAlarmAudio.setFadeInEnabled(next);
              }}
              className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                fadeIn
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              {L('କୋମଳ ଫେଡ୍-ଇନ୍', 'कोमल फेड-इन', 'Gentle Fade-In')}: {fadeIn ? 'ON' : 'OFF'}
            </button>

            {playingKey && (
              <button
                type="button"
                onClick={handleStop}
                className="px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Error Alert Banner (Never Silently Fails!) */}
        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-3 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/45 text-rose-200 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-300 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {tab === 'builtin' ? (
            <>
              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      id: 'all' as const,
                      label: L(
                        `ସମସ୍ତ (${formatNumber(BUILTIN_RINGTONES.length)})`,
                        `सभी (${formatNumber(BUILTIN_RINGTONES.length)})`,
                        `All (${BUILTIN_RINGTONES.length})`
                      ),
                    },
                    { id: 'raga' as const, label: L('ଶାସ୍ତ୍ରୀୟ ରାଗ ଓ ବଂଶୀ', 'शास्त्रीय राग व बांसुरी', 'Classical Ragas') },
                    { id: 'modern' as const, label: L('ଆଧୁନିକ ମଧୁର ସ୍ୱର', 'आधुनिक मधुर धुन', 'Modern Melodies') },
                    { id: 'vedic' as const, label: L('ପବିତ୍ର ମନ୍ଦିର ଓ ଧ୍ୟାନ', 'पावन मंदिर व ध्यान', 'Temple & Meditation') },
                  ]
                ).map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      catFilter === c.id
                        ? 'bg-amber-400 text-cosmic-950 border-amber-400'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-amber-400/40'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* 14 Built-in Studio Ringtones Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredBuiltins.map(tone => {
                  const isSelected = activeRingtoneId === tone.id && !activeCustomRingtoneId;
                  const isPlaying = playingKey === tone.id;

                  return (
                    <div
                      key={tone.id}
                      className={`group rounded-2xl p-3.5 border transition-all flex items-center gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-amber-500/16 to-amber-500/5 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                          : 'bg-white/[0.03] border-white/10 hover:border-amber-400/45 hover:bg-white/[0.05]'
                      }`}
                    >
                      {/* Instant Play / Stop Button */}
                      <button
                        type="button"
                        onClick={() => void handlePreviewBuiltin(tone)}
                        className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border transition-all cursor-pointer ${
                          isPlaying
                            ? 'bg-emerald-400 text-cosmic-950 border-emerald-300 shadow-lg shadow-emerald-500/30'
                            : 'bg-black/45 border-white/15 text-amber-300 hover:border-amber-400 hover:bg-amber-400/15'
                        }`}
                        title={isPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Play Preview')}
                      >
                        {isPlaying ? (
                          <Pause className="w-5 h-5 fill-current" />
                        ) : (
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        )}
                      </button>

                      {/* Tone Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${tone.color}26`, color: tone.color }}
                          >
                            <RingtoneVectorIcon iconKey={tone.iconKey} className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-slate-100 truncate">
                            {tone.name[language] || tone.name.en}
                          </span>
                          {tone.isRealAudio && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-[9px] font-black text-emerald-300 shrink-0">
                              HD
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {tone.description[language] || tone.description.en}
                        </p>
                      </div>

                      {/* Select Button */}
                      <button
                        type="button"
                        onClick={() => {
                          handleStop();
                          onSelect({ ringtoneId: tone.id });
                          onClose();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-amber-400 text-cosmic-950'
                            : 'bg-white/10 hover:bg-amber-400 hover:text-cosmic-950 text-slate-200'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>
                          {isSelected
                            ? L('ସକ୍ରିୟ', 'सक्रिय', 'Active')
                            : L('ବାଛନ୍ତୁ', 'चुनें', 'Select')}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* ── TAB 2: PERSONAL CUSTOM SONG LIBRARY + INTERACTIVE RINGTONE CUTTER ── */
            <div className="space-y-4">
              {/* Upload Dropzone Card */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault();
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className="group rounded-2xl border-2 border-dashed border-emerald-400/40 hover:border-emerald-400 bg-gradient-to-br from-emerald-500/[0.08] via-teal-500/[0.04] to-transparent p-5 text-center cursor-pointer transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
                  onChange={e => void handleFileSelected(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <h4 className="text-sm sm:text-base font-extrabold text-white mt-2.5">
                  {uploading
                    ? L('ଗୀତ ଲୋଡ୍ ହେଉଛି...', 'गाना लोड हो रहा है...', 'Saving song to library...')
                    : L(
                        'ଆପଣଙ୍କ ମନପସନ୍ଦ ଗୀତ / ଭଜନ ଅପଲୋଡ୍ କରନ୍ତୁ (MP3, WAV, M4A)',
                        'अपना मनपसंद गाना / भजन अपलोड करें (MP3, WAV, M4A)',
                        'Upload Any Favorite Song or Bhajan (MP3, WAV, M4A, OGG)'
                      )}
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  {L(
                    '୫୦ MB ପର୍ଯ୍ୟନ୍ତ ବଡ଼ MP3 ଗୀତ ସ୍ଥାୟୀ ଭାବରେ IndexedDB ରେ ସେଭ୍ ହୁଏ — ଯେକୌଣସି ପ୍ରିୟ ଅଂଶ କଟ୍ କରି ରିଙ୍ଗଟୋନ୍ କରନ୍ତୁ!',
                    '५० MB तक के बड़े MP3 गाने स्थायी रूप से सेव होते हैं — किसी भी हिस्से को कट कर रिंगटोन बनाएँ!',
                    'Supports full songs up to 50 MB saved permanently offline — play instantly & trim your favorite chorus!'
                  )}
                </p>
              </div>

              {/* Saved Personal Songs List */}
              {customSongs.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center">
                  <Music className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm text-slate-400">
                    {L(
                      'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ନିଜସ୍ୱ ଗୀତ ଯୋଡ଼ା ହୋଇନାହିଁ। ଉପରେ କ୍ଲିକ୍ କରି ଆପଣଙ୍କ ପ୍ରିୟ MP3 ଗୀତ ଯୋଡ଼ନ୍ତୁ।',
                      'अभी तक कोई कस्टम गाना नहीं जोड़ा गया है। ऊपर क्लिक कर अपना मनपसंद MP3 जोड़ें।',
                      'No personal songs added yet. Click above to add your favorite MP3 song from your device.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {customSongs.map(song => {
                    const key = `custom:${song.id}`;
                    const isPlaying = playingKey === key;
                    const isSelected =
                      activeCustomRingtoneId === song.id || activeRingtoneId === key;
                    const isTrimOpen = trimmingSongId === song.id;
                    const clipLen = Math.max(1, song.clipEndSec - song.clipStartSec);
                    const pctPlayed =
                      isPlaying && song.durationSec > 0
                        ? Math.min(100, (playProgress.cur / song.durationSec) * 100)
                        : 0;

                    return (
                      <div
                        key={song.id}
                        className={`rounded-2xl border p-4 transition-all space-y-3 ${
                          isSelected
                            ? 'bg-gradient-to-br from-emerald-500/12 via-teal-500/5 to-transparent border-emerald-400/60 shadow-lg shadow-emerald-500/10'
                            : 'bg-white/[0.03] border-white/10 hover:border-emerald-400/35'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1 w-full">
                            <button
                              type="button"
                              onClick={() => void handlePreviewCustomSong(song, false)}
                              className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border transition-all cursor-pointer ${
                                isPlaying
                                  ? 'bg-emerald-400 text-cosmic-950 border-emerald-300 shadow-lg'
                                  : 'bg-black/50 border-emerald-400/40 text-emerald-300 hover:bg-emerald-400/15'
                              }`}
                              title={isPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Play Clip')}
                            >
                              {isPlaying ? (
                                <Pause className="w-5 h-5 fill-current" />
                              ) : (
                                <Play className="w-5 h-5 fill-current ml-0.5" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {song.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-400 mt-0.5 font-mono">
                                <span className="text-emerald-300">
                                  {L('କ୍ଲିପ୍:', 'क्लिप:', 'Clip:')} {formatAudioSeconds(song.clipStartSec)} –{' '}
                                  {formatAudioSeconds(song.clipEndSec)} ({formatNumber(Math.round(clipLen))}s)
                                </span>
                                <span>•</span>
                                <span>
                                  {L('ମୋଟ:', 'कुल:', 'Total:')} {formatAudioSeconds(song.durationSec)}
                                </span>
                                <span>•</span>
                                <span>{formatFileSize(song.sizeBytes)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setTrimmingSongId(isTrimOpen ? null : song.id)}
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                                isTrimOpen
                                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                  : 'bg-white/5 border-white/15 text-slate-300 hover:border-amber-400/50'
                              }`}
                            >
                              <Scissors className="w-3.5 h-3.5" />
                              <span>{L('କଟ୍ / ଟ୍ରିମ୍', 'कट / ट्रिम', 'Trim')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                handleStop();
                                onSelect({
                                  ringtoneId: key,
                                  customRingtoneId: song.id,
                                  customAudioName: song.name,
                                });
                                onClose();
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-emerald-400 text-cosmic-950'
                                  : 'bg-amber-400 hover:bg-amber-300 text-cosmic-950'
                              }`}
                            >
                              {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              <span>
                                {isSelected
                                  ? L('ସକ୍ରିୟ', 'सक्रिय', 'Active')
                                  : L('ରିଙ୍ଗଟୋନ୍ କରନ୍ତୁ', 'रिंगटोन चुनें', 'Use Song')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteSong(song)}
                              className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 border border-rose-400/25 text-rose-300 cursor-pointer"
                              title={L('ବିଲୋପ କରନ୍ତୁ', 'हटाएँ', 'Delete song')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Live Visual Playback Progress Bar + Highlighted Trim Segment */}
                        <div className="relative h-2 rounded-full bg-white/10 overflow-hidden">
                          {song.durationSec > 0 && (
                            <div
                              className="absolute top-0 bottom-0 bg-emerald-400/35"
                              style={{
                                left: `${(song.clipStartSec / song.durationSec) * 100}%`,
                                width: `${((song.clipEndSec - song.clipStartSec) / song.durationSec) * 100}%`,
                              }}
                            />
                          )}
                          {isPlaying && (
                            <div
                              className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
                              style={{ width: `${pctPlayed}%` }}
                            />
                          )}
                        </div>

                        {/* Interactive Chorus Trimmer / Ringtone Cutter Drawer */}
                        {isTrimOpen && (
                          <div className="rounded-xl bg-black/45 border border-white/10 p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                                <Scissors className="w-3.5 h-3.5" />
                                {L(
                                  'ଗୀତର ପ୍ରିୟ ଅଂଶ (ଆରମ୍ଭ – ସମାପ୍ତି) ବାଛନ୍ତୁ',
                                  'गाने का मनपसंद हिस्सा (शुरू – अंत) चुनें',
                                  'Select Your Favorite Chorus Clip (Start – End)'
                                )}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleClipChange(song, 0, Math.min(30, song.durationSec))}
                                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-amber-400/20 text-slate-200 font-bold cursor-pointer"
                                >
                                  0:00–0:30
                                </button>
                                {song.durationSec > 60 && (
                                  <button
                                    type="button"
                                    onClick={() => void handleClipChange(song, 30, Math.min(60, song.durationSec))}
                                    className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-amber-400/20 text-slate-200 font-bold cursor-pointer"
                                  >
                                    0:30–1:00
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleClipChange(song, 0, song.durationSec)}
                                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-emerald-400/20 text-emerald-300 font-bold cursor-pointer"
                                >
                                  {L('ସମ୍ପୂର୍ଣ୍ଣ ଗୀତ', 'पूरा गाना', 'Full Song')}
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                              <label className="space-y-1">
                                <div className="flex justify-between text-slate-300">
                                  <span>{L('ଆରମ୍ଭ ସମୟ', 'शुरुआत', 'Start Time')}</span>
                                  <span className="font-mono text-emerald-300 font-bold">
                                    {formatAudioSeconds(song.clipStartSec)}
                                  </span>
                                </div>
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
                                  className="w-full accent-emerald-400 cursor-pointer"
                                />
                              </label>

                              <label className="space-y-1">
                                <div className="flex justify-between text-slate-300">
                                  <span>{L('ସମାପ୍ତି ସମୟ', 'समाप्ति', 'End Time')}</span>
                                  <span className="font-mono text-amber-300 font-bold">
                                    {formatAudioSeconds(song.clipEndSec)}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={Math.min(song.durationSec, Math.floor(song.clipStartSec + 2))}
                                  max={Math.max(2, Math.ceil(song.durationSec))}
                                  step={1}
                                  value={Math.ceil(song.clipEndSec)}
                                  onChange={e => {
                                    const end = Number(e.target.value);
                                    void handleClipChange(song, song.clipStartSec, end);
                                  }}
                                  className="w-full accent-amber-400 cursor-pointer"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }
  return modal;
};
