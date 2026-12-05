import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Check,
  Music2,
  Play,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  RINGTONE_CATEGORIES,
  SACRED_RINGTONE_CATALOG,
  getBellRingtoneSettings,
  getRingtoneById,
  saveBellRingtoneSettings,
  startRingtonePreview,
  stopRingtonePreview,
  subscribeBellRingtone,
  type BellRingtoneSettings,
  type RingtoneCategoryId,
  type RingtoneClipLength,
} from '../../core/audio/sacredRingtoneEngine';
import { audioSynth } from '../../core/audio/meditation_synthesizer';

interface SacredBellRingtoneModalProps {
  open: boolean;
  onClose: () => void;
}

const CLIP_PRESETS: readonly { value: RingtoneClipLength; label: { or: string; hi: string; en: string } }[] = [
  { value: 15, label: { or: '୧୫ ସେକେଣ୍ଡ କ୍ଲିପ୍', hi: '15 सेकंड क्लिप', en: '15s Ringtone Clip' } },
  { value: 30, label: { or: '୩୦ ସେକେଣ୍ଡ କ୍ଲିପ୍', hi: '30 सेकंड क्लिप', en: '30s Ringtone Clip' } },
  { value: 0, label: { or: 'ସମ୍ପୂର୍ଣ୍ଣ ଅଡିଓ (MP3)', hi: 'पूरा ऑडियो (MP3)', en: 'Full Original Audio' } },
] as const;

const QUICK_BELL_PADS: readonly {
  id: string;
  freqHz: number;
  emoji: string;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'temple_bell_432', freqHz: 432, emoji: '🛕', label: { or: '୪୩୨ Hz ଘଣ୍ଟି', hi: '432 Hz घंटी', en: '432Hz Bell' } },
  { id: 'temple_bell_528', freqHz: 528, emoji: '✨', label: { or: '୫୨୮ Hz ଶାନ୍ତି', hi: '528 Hz शांति', en: '528Hz Peace' } },
  { id: 'aarti_twin_bell', freqHz: 639, emoji: '🔔', label: { or: 'ଆଳତି ଯୁଗଳ', hi: 'आरती युगल', en: 'Aarti Twin' } },
] as const;

export const SacredBellRingtoneModal: React.FC<SacredBellRingtoneModalProps> = ({ open, onClose }) => {
  const { language } = useI18n();
  const [settings, setSettings] = useState<BellRingtoneSettings>(() => getBellRingtoneSettings());
  const [category, setCategory] = useState<RingtoneCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingToneId, setPlayingToneId] = useState<string | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | undefined>(undefined);
  const [customFileName, setCustomFileName] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  useEffect(() => subscribeBellRingtone(() => setSettings(getBellRingtoneSettings())), []);

  useEffect(() => {
    if (!open) {
      stopRingtonePreview();
      setPlayingToneId(null);
      return;
    }
    if (typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopRingtonePreview();
        setPlayingToneId(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      stopRingtonePreview();
      if (customAudioUrl) {
        try {
          URL.revokeObjectURL(customAudioUrl);
        } catch {
          /* ignore */
        }
      }
    };
  }, [customAudioUrl]);

  const filteredTones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SACRED_RINGTONE_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.hi.toLowerCase().includes(q) ||
        item.name.or.toLowerCase().includes(q) ||
        item.moodTag.en.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  if (!open || typeof document === 'undefined') return null;

  const activeItem = getRingtoneById(settings.activeToneId);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  const handleTogglePlay = (toneId: string) => {
    if (playingToneId === toneId) {
      stopRingtonePreview();
      setPlayingToneId(null);
      return;
    }
    const ok = startRingtonePreview(toneId, {
      customAudioUrl,
      startOffsetSec: settings.startOffsetSec,
      clipDurationSec: settings.clipDurationSec,
      onEnded: () => setPlayingToneId(null),
    });
    if (ok) {
      setPlayingToneId(toneId);
    } else {
      showToast(
        L(
          'ଦୟାକରି ସାଉଣ୍ଡ୍ ଅନୁମତି ଦିଅନ୍ତୁ କିମ୍ବା ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ',
          'कृपया साउंड अनुमति दें या पुनः प्रयास करें',
          'Tap again to allow audio playback'
        )
      );
    }
  };

  const handleSelectActive = (toneId: string, labelText?: string) => {
    saveBellRingtoneSettings({
      activeToneId: toneId,
      customTrackName: toneId === 'custom_user_upload' ? customFileName : settings.customTrackName,
    });
    showToast(
      L(
        `ସକ୍ରିୟ ଘଣ୍ଟି/ରିଙ୍ଗଟୋନ୍ ସେଟ୍ ହେଲା: ${labelText || toneId}`,
        `सक्रिय बेल/रिंगटोन सेट हुआ: ${labelText || toneId}`,
        `Active app bell set to: ${labelText || toneId}`
      )
    );
  };

  const handleQuickBellPad = (pad: (typeof QUICK_BELL_PADS)[number]) => {
    stopRingtonePreview();
    setPlayingToneId(null);
    audioSynth.playTempleChime(pad.freqHz);
    if (pad.id === 'aarti_twin_bell') {
      setTimeout(() => audioSynth.playTempleChime(432), 230);
    }
  };

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customAudioUrl) {
      try {
        URL.revokeObjectURL(customAudioUrl);
      } catch {
        /* ignore */
      }
    }
    const nextUrl = URL.createObjectURL(file);
    setCustomAudioUrl(nextUrl);
    setCustomFileName(file.name);
    saveBellRingtoneSettings({ customTrackName: file.name });
    showToast(
      L(
        `ଆପଣଙ୍କ ଗୀତ ଯୋଡ଼ାଗଲା: ${file.name} — Play ବା ସକ୍ରିୟ କରନ୍ତୁ`,
        `आपका गाना जोड़ा गया: ${file.name} — अब सुनें या सक्रिय करें`,
        `Loaded your audio: ${file.name} — tap Play or Set Active`
      )
    );
  };

  const closeAndStop = () => {
    stopRingtonePreview();
    setPlayingToneId(null);
    onClose();
  };

  return createPortal(
    <div
      data-testid="sacred-bell-ringtone-modal"
      className="fixed inset-0 z-[1005] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={L('ଦିବ୍ୟ ଘଣ୍ଟି ଓ ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ', 'दिव्य घंटी व रिंगटोन स्टूडियो', 'Sacred Bell & Ringtone Studio')}
      onClick={closeAndStop}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] rounded-3xl bg-gradient-to-b from-slate-950 via-[#0d1128] to-[#080a19] border border-cosmic-gold/35 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Studio Header */}
        <div className="shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-cosmic-gold/20 bg-gradient-to-r from-amber-500/15 via-cosmic-900/90 to-indigo-950/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cosmic-gold to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-lg font-black text-amber-100 truncate">
                  {L('ଦିବ୍ୟ ଘଣ୍ଟି ଓ ଆଧୁନିକ ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ', 'दिव्य घंटी एवं आधुनिक रिंगटोन स्टूडियो', 'Sacred Bell & Phone Ringtone Studio')}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-black shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {L('୧୦୦% କପିରାଇଟ୍-ମୁକ୍ତ', '100% कॉपीराइट-क्लेम मुक्त', '100% Copyright-Free')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {L(
                  'CC0 1.0 ଓ ମୌଳିକ ୪୩୨Hz ଧ୍ୱନି • ଆପ୍ ଘଣ୍ଟି, ୧୫s/୩୦s କ୍ଲିପ୍ ଓ ନିଜ ଅଡିଓ ପ୍ଲେୟାର୍',
                  'CC0 1.0 व मूल 432Hz ध्वनि • ऐप घंटी, 15s/30s क्लिप व कस्टम ऑडियो प्लेयर',
                  'CC0 1.0 Public Domain & 432Hz Synth • In-App Bell, 15s/30s Preview & Custom Audio'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-bell-ringtone-modal"
            onClick={closeAndStop}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Studio Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* Active Bell + Instant Chime Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Active Tone Bar */}
            <div className="lg:col-span-7 p-3.5 rounded-2xl bg-white/[0.04] border border-cosmic-gold/25 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shrink-0">
                    <Music2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider font-bold text-amber-300">
                      {L('ସକ୍ରିୟ ଆପ୍ ଘଣ୍ଟି / ରିଙ୍ଗଟୋନ୍', 'सक्रिय ऐप बेल / रिंगटोन', 'Active App Chime & Ringtone')}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {settings.activeToneId === 'custom_user_upload' && (customFileName || settings.customTrackName)
                        ? customFileName || settings.customTrackName
                        : activeItem.name[language]}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="ring-active-bell-btn"
                    onClick={() => handleTogglePlay(settings.activeToneId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      playingToneId === settings.activeToneId
                        ? 'bg-rose-500/25 border border-rose-400/50 text-rose-100'
                        : 'bg-gradient-to-r from-cosmic-gold to-amber-400 text-slate-950 shadow-md hover:brightness-105'
                    }`}
                  >
                    {playingToneId === settings.activeToneId ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>{L('ବନ୍ଦ', 'रोकें', 'Stop')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{L('ବଜାନ୍ତୁ', 'बजाएँ', 'Play')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    saveBellRingtoneSettings({
                      playQuickChimeOnOpen: !settings.playQuickChimeOnOpen,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 hover:text-amber-200 cursor-pointer"
                >
                  {settings.playQuickChimeOnOpen ? (
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <span>
                    {settings.playQuickChimeOnOpen
                      ? L('🔔 କ୍ଲିକ୍ କଲେ ଘଣ୍ଟି ବାଜିବ (ON)', '🔔 क्लिक पर घंटी ध्वनि (चालू)', '🔔 Chime on Bell tap (ON)')
                      : L('🔔 ଖୋଲିବା ଘଣ୍ଟି ନିରବ (OFF)', '🔔 खोलते समय घंटी मौन (बंद)', '🔔 Quiet modal open (OFF)')}
                  </span>
                </button>
                <span className="text-[10px] text-emerald-300/90 font-semibold">
                  {activeItem.copyrightBadge[language]}
                </span>
              </div>
            </div>

            {/* Instant Sacred Chime Pads */}
            <div className="lg:col-span-5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2">
              <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cosmic-gold" />
                <span>{L('ତୁରନ୍ତ ମନ୍ଦିର ଘଣ୍ଟି ପରୀକ୍ଷା (432 / 528 Hz)', 'त्वरित मंदिर घंटी टेस्ट (432 / 528 Hz)', 'Instant Sacred Chime Pads')}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_BELL_PADS.map((pad) => (
                  <button
                    key={pad.id}
                    type="button"
                    data-testid={`quick-chime-${pad.freqHz}`}
                    onClick={() => handleQuickBellPad(pad)}
                    className="flex flex-col items-center justify-center py-2 px-1.5 rounded-xl bg-cosmic-900/90 hover:bg-amber-500/20 border border-cosmic-gold/25 hover:border-cosmic-gold/60 text-amber-100 transition-all active:scale-95 cursor-pointer"
                  >
                    <span className="text-base leading-none">{pad.emoji}</span>
                    <span className="mt-1 text-[10px] font-bold truncate max-w-full">
                      {pad.label[language]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ringtone Cutter + Chorus Trimmer + Custom Phone Song Upload */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900/80 to-amber-950/30 border border-indigo-400/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-cosmic-gold shrink-0" />
                <span className="text-xs sm:text-sm font-extrabold text-amber-100">
                  {L('ଆଧୁନିକ ଫୋନ୍ ରିଙ୍ଗଟୋନ୍ କଟର୍ ଓ ସ୍ୱତନ୍ତ୍ର ଗୀତ', 'आधुनिक फ़ोन रिंगटोन कटर व कस्टम ऑडियो', 'Smart Ringtone Cutter & Custom Song Mixer')}
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleCustomUpload}
              />
              <button
                type="button"
                data-testid="upload-custom-ringtone-btn"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-300/40 text-indigo-100 text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {L('ନିଜ ଫୋନ୍ MP3 ବାଛନ୍ତୁ', 'अपना MP3/गाना चुनें', 'Add Own MP3 / Song')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
              {/* Clip Duration Pills */}
              <div className="flex flex-wrap gap-1.5">
                {CLIP_PRESETS.map((preset) => {
                  const selected = settings.clipDurationSec === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      data-testid={`ringtone-clip-${preset.value}`}
                      onClick={() => saveBellRingtoneSettings({ clipDurationSec: preset.value })}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                        selected
                          ? 'bg-cosmic-gold text-slate-950 shadow'
                          : 'bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200'
                      }`}
                    >
                      {preset.label[language]}
                    </button>
                  );
                })}
              </div>

              {/* Start Second (Chorus Hook Slider) */}
              <div className="flex items-center gap-3 bg-black/30 px-3 py-2 rounded-xl border border-white/10">
                <label
                  htmlFor="ringtone-start-offset"
                  className="text-[11px] font-bold text-slate-200 whitespace-nowrap"
                >
                  {L('ଆରମ୍ଭ ସେକେଣ୍ଡ', 'शुरू सेकंड (हूक)', 'Hook Start')}:{' '}
                  <span className="text-cosmic-gold">{settings.startOffsetSec}s</span>
                </label>
                <input
                  id="ringtone-start-offset"
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={settings.startOffsetSec}
                  onChange={(e) =>
                    saveBellRingtoneSettings({ startOffsetSec: Number(e.target.value) || 0 })
                  }
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Custom Uploaded Track Card (when user picks local MP3) */}
            {customAudioUrl && (
              <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-indigo-200">
                    {L('ଆପଣଙ୍କ ବାଛିଥିବା ଫୋନ୍ ଅଡିଓ', 'आपका अपलोड किया गया ऑडियो', 'Your Local Audio Track')}
                  </div>
                  <div className="text-xs font-extrabold text-white truncate max-w-[260px]">
                    {customFileName}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePlay('custom_user_upload')}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    {playingToneId === 'custom_user_upload' ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>{playingToneId === 'custom_user_upload' ? L('ବନ୍ଦ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Play')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="ringtone-set-custom"
                    onClick={() => handleSelectActive('custom_user_upload', customFileName)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer inline-flex items-center gap-1 ${
                      settings.activeToneId === 'custom_user_upload'
                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                        : 'bg-cosmic-gold text-slate-950'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>
                      {settings.activeToneId === 'custom_user_upload'
                        ? L('ସକ୍ରିୟ', 'सक्रिय', 'Active')
                        : L('ସକ୍ରିୟ କରନ୍ତୁ', 'सक्रिय करें', 'Set Active')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Feedback Toast */}
          {statusMessage && (
            <div
              data-testid="ringtone-status-toast"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-100 text-xs font-bold flex items-center justify-between gap-2"
            >
              <span>✅ {statusMessage}</span>
            </div>
          )}

          {/* Category Filter Tabs + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              {RINGTONE_CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`ringtone-cat-${cat.id}`}
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200'
                    }`}
                  >
                    <span>{cat.emoji}</span>
                    <span>{cat.label[language]}</span>
                  </button>
                );
              })}
            </div>
            <div className="relative sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={L('ଖୋଜନ୍ତୁ (ବଇଁଶୀ, ପିଆନୋ, ଲୋ-ଫାଇ)...', 'खोजें (बांसुरी, पियानो, लो-फ़ाई)...', 'Filter (flute, lo-fi, piano)...')}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/15 focus:border-cosmic-gold/60 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 33 Copyright-Free Ringtones Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredTones.map((item) => {
              const isPlaying = playingToneId === item.id;
              const isActive = settings.activeToneId === item.id;

              return (
                <div
                  key={item.id}
                  data-testid={`ringtone-card-${item.id}`}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                    isPlaying
                      ? 'bg-amber-500/15 border-amber-400/60 shadow-lg'
                      : isActive
                      ? 'bg-emerald-500/10 border-emerald-400/40'
                      : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10'
                  }`}
                >
                  {/* Play / Equalizer + Title */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      data-testid={`ringtone-play-${item.id}`}
                      onClick={() => handleTogglePlay(item.id)}
                      aria-label={isPlaying ? 'Stop preview' : `Play ${item.name.en}`}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95 ${
                        isPlaying
                          ? 'bg-rose-500 text-white shadow'
                          : 'bg-cosmic-gold/20 hover:bg-cosmic-gold text-cosmic-gold hover:text-slate-950 border border-cosmic-gold/40'
                      }`}
                    >
                      {isPlaying ? (
                        <Square className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-extrabold text-white truncate">
                          {item.name[language]}
                        </span>
                        {isPlaying && (
                          <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                            <span className="w-[2px] h-2 bg-amber-300 animate-pulse" />
                            <span className="w-[2px] h-3 bg-emerald-300 animate-bounce" />
                            <span className="w-[2px] h-1.5 bg-amber-400 animate-pulse" />
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {item.moodTag[language]}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[9px] font-bold">
                          {item.copyrightBadge[language]}
                        </span>
                        <span className="text-[9px] text-slate-400 font-semibold">
                          {item.sourceType === 'synth_bell'
                            ? item.durationLabel
                            : settings.clipDurationSec > 0
                            ? `${settings.clipDurationSec}s Clip`
                            : item.durationLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Action: Set Active */}
                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      data-testid={`ringtone-set-${item.id}`}
                      onClick={() => handleSelectActive(item.id, item.name[language])}
                      title={L('ସକ୍ରିୟ ଆପ୍ ଘଣ୍ଟି ରୂପେ ସେଟ୍ କରନ୍ତୁ', 'सक्रिय ऐप बेल के रूप में सेट करें', 'Set as active app bell')}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1 ${
                        isActive
                          ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                          : 'bg-white/10 hover:bg-white/20 text-slate-200'
                      }`}
                    >
                      {isActive && <Check className="w-3 h-3" />}
                      <span>{isActive ? L('ସକ୍ରିୟ', 'सक्रिय', 'Active') : L('ସେଟ୍', 'सेट', 'Set')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Compliance Footer */}
        <div className="shrink-0 px-4 py-2.5 sm:px-6 bg-black/50 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {L(
                'ସମସ୍ତ ୩୩ଟି ବିଲ୍ଟ-ଇନ୍ ରିଙ୍ଗଟୋନ୍ CC0 1.0 ପବ୍ଲିକ୍ ଡୋମେନ୍ ଓ ମୌଳିକ ୪୩୨Hz ସିନ୍ଥ୍ — ଫୋନ୍, YouTube ବା WhatsApp ରେ କୌଣସି କପିରାଇଟ୍ କ୍ଲେମ୍ ଆସିବ ନାହିଁ।',
                'सभी 33 बिल्ट-इन रिंगटोन CC0 1.0 पब्लिक डोमेन व मूल 432Hz सिंथ हैं — फ़ोन, WhatsApp या YouTube में कोई कॉपीराइट क्लेम नहीं आएगा।',
                'All 33 built-in ringtones are CC0 1.0 Public Domain & Original WebAudio Syntheses — safe for phones, Reels & YouTube with zero copyright claims.'
              )}
            </span>
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
