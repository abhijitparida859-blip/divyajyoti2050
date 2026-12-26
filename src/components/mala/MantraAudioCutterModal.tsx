/**
 * ============================================================================
 *  MANTRA AUDIO CUTTER & 108× LOOPER MODAL
 * ============================================================================
 *  The user's own voice, or an audio file of their own, for one mantra of the
 *  108 Japa Mala. They record or pick it on the phone, listen to it,
 *  set precise start/end markers for ONE recitation cycle, test the loop, and
 *  save it directly to IndexedDB.
 * ============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import {
  X, Upload, Play, Pause, RotateCcw, Check, Trash2,
  Music, Scissors, Sparkles, AlertCircle, Mic, Square
} from 'lucide-react';
import type { Mantra } from '../../core/japa/mantra_types';
import { addWebmDuration } from '../../core/share/webmDuration';
import { useBackToClose } from '../../core/ui/useBackToClose';
import {
  saveCustomAudio,
  deleteCustomAudio,
  type CustomAudioLoaded
} from '../../core/japa/custom_audio_storage';

export interface MantraAudioCutterModalProps {
  isOpen: boolean;
  onClose: () => void;
  mantra: Mantra;
  currentCustomAudio: CustomAudioLoaded | null;
  onAudioSaved: (saved: CustomAudioLoaded) => void;
  onAudioDeleted: () => void;
}

function fmtSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00.0';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
}

export const MantraAudioCutterModal: React.FC<MantraAudioCutterModalProps> = ({
  isOpen,
  onClose,
  mantra,
  currentCustomAudio,
  onAudioSaved,
  onAudioDeleted,
}) => {
  const { language } = useI18n();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Cut points (seconds)
  const [cutStart, setCutStart] = useState<number>(0);
  const [cutEnd, setCutEnd] = useState<number>(4.0);

  // Testing cycle loop mode & Built-in Offline Microphone Recorder
  const [isTestingCycle, setIsTestingCycle] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  /** Open microphone; it must be let go when the window closes, whatever the way. */
  const streamRef = useRef<MediaStream | null>(null);
  const recStartRef = useRef<number>(0);
  const openRef = useRef<boolean>(isOpen);
  openRef.current = isOpen;
  /** Length of a file that does not say its own (a fresh recording in some browsers), in seconds. */
  const knownLengthRef = useRef<number>(0);
  const ownUrlRef = useRef<string | null>(null);

  const letMicGo = () => {
    const rec = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (rec) {
      rec.onstop = null; // closed in the middle: nothing is kept
      try {
        if (rec.state !== 'inactive') rec.stop();
      } catch {
        /* already stopped */
      }
    }
    streamRef.current?.getTracks().forEach(tr => tr.stop());
    streamRef.current = null;
    setIsRecording(false);
  };
  const dropOwnUrl = () => {
    if (ownUrlRef.current) URL.revokeObjectURL(ownUrlRef.current);
    ownUrlRef.current = null;
  };
  useEffect(() => () => {
    letMicGo();
    dropOwnUrl();
  }, []);
  const showFile = (file: File, seconds = 0) => {
    dropOwnUrl();
    knownLengthRef.current = seconds;
    setSelectedFile(file);
    ownUrlRef.current = URL.createObjectURL(file);
    setAudioUrl(ownUrlRef.current);
    setDuration(seconds);
    setCutStart(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setIsTestingCycle(false);
    setStatusMsg(null);
  };

  // Initialize or reset when modal opens
  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      letMicGo();
      dropOwnUrl();
      setIsPlaying(false);
      setIsTestingCycle(false);
      return;
    }

    if (currentCustomAudio) {
      setAudioUrl(currentCustomAudio.url);
      setCutStart(currentCustomAudio.start);
      setCutEnd(currentCustomAudio.end);
      knownLengthRef.current = currentCustomAudio.end;
      setSelectedFile(null);
    } else {
      setCutStart(0);
      setCutEnd(4.0);
      setAudioUrl(null);
      setSelectedFile(null);
    }
    setStatusMsg(null);
  }, [isOpen, currentCustomAudio]);

  // Handle local audio file selection or offline microphone recording
  const toggleMicRecording = async () => {
    if (isRecording) {
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        /* ignore */
      }
      setIsRecording(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatusMsg(
        language === 'or'
          ? 'ଏହି ବ୍ରାଉଜରରେ ମାଇକ୍ରୋଫୋନ୍ ରେକର୍ଡିଂ ସମର୍ଥିତ ନୁହେଁ — ଅଡିଓ ଫାଇଲ୍ ବାଛନ୍ତୁ।'
          : language === 'hi'
          ? 'इस डिवाइस में माइक्रोफ़ोन रिकॉर्डिंग समर्थित नहीं है — कृपया ऑडियो फ़ाइल चुनें।'
          : 'Microphone recording unavailable here — please select an audio file instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!openRef.current) {
        // The window was closed while the phone asked for its leave
        stream.getTracks().forEach(tr => tr.stop());
        return;
      }
      streamRef.current = stream;
      audioRef.current?.pause();
      setIsPlaying(false);
      setIsTestingCycle(false);
      recordedChunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const seconds = Math.max(0.2, (performance.now() - recStartRef.current) / 1000);
        stream.getTracks().forEach(tr => tr.stop());
        streamRef.current = null;
        const type = rec.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const raw = new Blob(recordedChunksRef.current, { type });
        // A recording made here does not say how long it is; without that the slider and the end mark are lost
        void raw
          .arrayBuffer()
          .then(b => addWebmDuration(new Uint8Array(b), seconds * 1000))
          .catch(() => null)
          .then(fixed => {
            if (!openRef.current) return;
            showFile(new File([fixed ? (fixed as Uint8Array<ArrayBuffer>) : raw], `my_chant_${mantra.id}.${ext}`, { type }), seconds);
          });
      };
      mediaRecorderRef.current = rec;
      rec.start();
      recStartRef.current = performance.now();
      setIsRecording(true);
      setStatusMsg(
        language === 'or'
          ? '🎙️ ୧ ଥର ମନ୍ତ୍ର ଉଚ୍ଚାରଣ କରନ୍ତୁ, ତାପରେ “ବନ୍ଦ କରନ୍ତୁ” ଦବାନ୍ତୁ।'
          : language === 'hi'
          ? '🎙️ १ बार मंत्र का स्पष्ट उच्चारण करें, फिर “रोकें” दबाएँ।'
          : '🎙️ Chant the mantra ONCE clearly, then tap Stop.'
      );
    } catch {
      setIsRecording(false);
      setStatusMsg(
        language === 'or'
          ? 'ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ମିଳିଲା ନାହିଁ — ଅଡିଓ ଫାଇଲ୍ ଅପଲୋଡ୍ କରନ୍ତୁ।'
          : language === 'hi'
          ? 'माइक्रोफ़ोन अनुमति नहीं मिली — कृपया ऑडियो फ़ाइल चुनें।'
          : 'The microphone is not allowed. Pick an audio file from the phone instead.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|aac|ogg|opus)$/i.test(file.name)) {
      setStatusMsg(
        language === 'or'
          ? 'ଅମାନ୍ୟ ଅଡିଓ ଫାଇଲ୍! ଦୟାକରି MP3, WAV କିମ୍ବା M4A ଫାଇଲ୍ ବାଛନ୍ତୁ।'
          : language === 'hi'
          ? 'अमान्य ऑडियो फ़ाइल! कृपया MP3, WAV या M4A फ़ाइल चुनें।'
          : 'Invalid audio file! Please select MP3, WAV, or M4A.'
      );
      return;
    }

    showFile(file);
  };

  const handleLoadedMetadata = () => {
    const a = audioRef.current;
    if (!a) return;
    const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : knownLengthRef.current;
    setDuration(dur);
    if (!currentCustomAudio || selectedFile) {
      setCutEnd(dur > 0 ? Math.min(dur, selectedFile && knownLengthRef.current > 0 ? dur : 10) : 10);
    }
  };

  const handleTimeUpdate = () => {
    const a = audioRef.current;
    if (!a) return;
    setCurrentTime(a.currentTime);

    // If testing single cycle loop: loop back when reaching cutEnd
    if (isTestingCycle) {
      if (a.currentTime >= cutEnd) {
        a.currentTime = cutStart;
        a.play().catch(() => {});
      }
    }
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;

    if (isPlaying) {
      a.pause();
      setIsPlaying(false);
      setIsTestingCycle(false);
    } else {
      setIsTestingCycle(false);
      a.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const testSingleCycle = () => {
    const a = audioRef.current;
    if (!a) return;

    a.currentTime = cutStart;
    setIsTestingCycle(true);
    a.play().then(() => {
      setIsPlaying(true);
    }).catch(() => {
      setIsPlaying(false);
      setIsTestingCycle(false);
    });
  };

  const handleSeek = (time: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = time;
    setCurrentTime(time);
  };

  const setStartToCurrent = () => {
    const s = Math.max(0, Math.min(currentTime, cutEnd - 0.2));
    setCutStart(parseFloat(s.toFixed(2)));
  };

  const setEndToCurrent = () => {
    const e = Math.min(duration || currentTime, Math.max(cutStart + 0.2, currentTime));
    setCutEnd(parseFloat(e.toFixed(2)));
  };

  const handleSave = async () => {
    if (!selectedFile && !currentCustomAudio) {
      setStatusMsg(
        language === 'or'
          ? 'ଦୟାକରି ପ୍ରଥମେ ଏକ ଅଡିଓ ଫାଇଲ୍ ବାଛନ୍ତୁ!'
          : language === 'hi'
          ? 'कृपया पहले एक ऑडियो फ़ाइल चुनें!'
          : 'Please select an audio file first!'
      );
      return;
    }

    if (cutEnd <= cutStart) {
      setStatusMsg(
        language === 'or'
          ? 'ଶେଷ ସମୟ ନିଶ୍ଚିତ ଭାବେ ଆରମ୍ଭ ସମୟଠାରୁ ଅଧିକ ହେବା ଆବଶ୍ୟକ।'
          : language === 'hi'
          ? 'समाप्ति समय प्रारंभ समय से अधिक होना चाहिए।'
          : 'End time must be greater than start time.'
      );
      return;
    }

    try {
      setIsSaving(true);
      const blob = selectedFile || currentCustomAudio?.record.blob;
      if (!blob) throw new Error('No audio blob found.');

      const fileName = selectedFile?.name || currentCustomAudio?.fileName || 'mantra.mp3';
      const saved = await saveCustomAudio(mantra.id, blob, cutStart, cutEnd, fileName);
      onAudioSaved(saved);
      setIsSaving(false);
      onClose();
    } catch {
      setIsSaving(false);
      setStatusMsg(language === 'or' ? 'ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ। ଫୋନରେ ଜାଗା ଅଛି କି ଦେଖନ୍ତୁ।' : language === 'hi' ? 'सेव नहीं हो सका। देखें कि फ़ोन में जगह है या नहीं।' : 'Could not be saved. Check that the phone has free space.');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCustomAudio(mantra.id);
      onAudioDeleted();
      onClose();
    } catch {
      setStatusMsg(language === 'or' ? 'ହଟାଯାଇପାରିଲା ନାହିଁ।' : language === 'hi' ? 'हटाया नहीं जा सका।' : 'Could not be removed.');
    }
  };

  useBackToClose(isOpen, 'mala-audio-cutter', onClose);

  if (!isOpen || typeof document === 'undefined') return null;

  const cycleDuration = Math.max(0, cutEnd - cutStart);
  const mantraTitle = mantra.name[language as 'or' | 'hi' | 'en'] || mantra.name.en;

  return createPortal(
    <div
      style={{ zIndex: 10045 }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[10045] flex items-center justify-center p-3 bg-black/75"
    >
      <div className="relative w-full max-w-xl bg-dj-surface text-dj-text border border-dj-accent/40 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-dj-line pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-dj-accent/10 border border-dj-accent/30 text-dj-accent">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dj-text flex items-center gap-2">
                <span>{language === 'or' ? 'ନିଜ ସ୍ୱରରେ ଜପ' : language === 'hi' ? 'अपनी आवाज़ में जप' : 'Japa in your own voice'}</span>
              </h3>
              <p className="text-xs text-dj-accent/80 font-medium">
                {mantraTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={language === 'or' ? 'ବନ୍ଦ' : language === 'hi' ? 'बंद' : 'Close'}
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-dj-line text-dj-muted hover:text-dj-text hover:bg-dj-line/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Informational Guidance */}
        <div className="bg-dj-accent/10 border border-dj-accent/20 rounded-2xl p-3.5 mb-4 text-xs text-dj-text/85 leading-relaxed flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-dj-accent shrink-0 mt-0.5" />
          <span>
            {language === 'or'
              ? 'ମନ୍ତ୍ର ଥରେ ବୋଲି ରେକର୍ଡ କରନ୍ତୁ, କିମ୍ବା ନିଜ ଫୋନର ଅଡିଓ ଫାଇଲ୍ ବାଛନ୍ତୁ। ଥରେ ଉଚ୍ଚାରଣର ଆରମ୍ଭ ଓ ଶେଷ ଠିକ୍ କରନ୍ତୁ। ଏହା ବାରମ୍ବାର ବାଜିବ ଓ ମାଳା ନିଜେ ଗଣିବ।'
              : language === 'hi'
              ? 'मंत्र एक बार बोलकर रिकॉर्ड करें, या अपने फ़ोन की ऑडियो फ़ाइल चुनें। एक उच्चारण की शुरुआत और अंत ठीक करें। वह बार-बार बजेगा और माला अपने-आप गिनेगी।'
              : 'Record the mantra once, or pick an audio file of your own from this phone. Set where one recitation starts and ends. It then plays again and again, and the mala counts by itself.'}
          </span>
        </div>

        {/* Audio Element */}
        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              const a = audioRef.current;
              if (isTestingCycle && a) {
                a.currentTime = cutStart;
                a.play().catch(() => {});
              } else setIsPlaying(false);
            }}
          />
        )}

        {/* File Picker or Active Audio Badge */}
        <div className="space-y-3 mb-5">
          <label className="block text-xs font-semibold text-dj-text/85">
            {language === 'or' ? 'ଅଡିଓ ଫାଇଲ୍ ବାଛନ୍ତୁ (MP3 / WAV / M4A)' : language === 'hi' ? 'ऑडियो फ़ाइल चुनें (MP3 / WAV / M4A)' : 'Select Audio File (MP3 / WAV / M4A)'}
          </label>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <label className="flex-1 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-dj-surface-2 border border-dashed border-dj-accent/40 hover:border-dj-accent text-dj-accent text-xs font-bold cursor-pointer transition-all hover:bg-dj-line/40">
              <Upload className="w-4 h-4 text-dj-accent" />
              <span>
                {selectedFile
                  ? selectedFile.name
                  : currentCustomAudio
                  ? `${currentCustomAudio.fileName} ✓`
                  : (language === 'or' ? 'ଫୋନରୁ ଫାଇଲ୍ ବାଛନ୍ତୁ' : language === 'hi' ? 'फ़ोन से फ़ाइल चुनें' : 'Pick a file from the phone')}
              </span>
              <input
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="button"
              data-testid="japa-mic-record-btn"
              onClick={() => void toggleMicRecording()}
              className={`px-3.5 py-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-dj-bad border-dj-bad text-dj-on-accent animate-pulse'
                  : 'bg-dj-good/10 border-dj-good/45 text-dj-good hover:bg-dj-good/20'
              }`}
            >
              {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
              <span>
                {isRecording
                  ? (language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'रोकें' : 'Stop')
                  : (language === 'or' ? 'ସ୍ୱର ରେକର୍ଡ' : language === 'hi' ? 'निज स्वर रिकॉर्ड' : 'Record My Voice')}
              </span>
            </button>

            {currentCustomAudio && !selectedFile && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-3.5 py-3 rounded-2xl bg-dj-bad/10 border border-dj-bad/30 hover:border-dj-bad/40 text-dj-bad text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{language === 'or' ? 'ହଟାନ୍ତୁ' : language === 'hi' ? 'हटाएँ' : 'Remove'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Audio Player & Scrubbing */}
        {audioUrl ? (
          <div className="bg-dj-surface-2 border border-dj-line rounded-2xl p-4 space-y-4 mb-5">
            {/* Play / Pause & Time readout */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  className={`p-3 rounded-2xl flex items-center justify-center text-dj-on-accent transition-all ${
                    isPlaying
                      ? 'bg-dj-accent-2 shadow-lg shadow-dj-accent/30'
                      : 'bg-dj-accent shadow-lg shadow-dj-accent/20 hover:scale-105'
                  }`}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <div>
                  <div className="text-sm font-bold text-dj-text font-mono">
                    {fmtSec(currentTime)} <span className="text-xs text-dj-muted">/ {fmtSec(duration)}</span>
                  </div>
                  <div className="text-[0.6875rem] text-dj-accent font-medium">
                    {isTestingCycle ? (language === 'or' ? '🔄 ୧ ଚକ୍ର ଲୁପ୍ ପରୀକ୍ଷା ଚାଲିଛି...' : language === 'hi' ? '🔄 1 चक्र लूप परीक्षण जारी...' : '🔄 Testing 1-cycle loop...') : ''}
                  </div>
                </div>
              </div>

              {/* Test Cycle Loop Button */}
              <button
                type="button"
                onClick={testSingleCycle}
                className="min-h-[2.75rem] px-3 py-2 rounded-xl bg-dj-pink/15 border border-dj-pink/40 text-dj-pink text-xs font-bold hover:bg-dj-pink/25 flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-dj-pink" />
                <span>{language === 'or' ? '୧ ଚକ୍ର ପରୀକ୍ଷା' : language === 'hi' ? '1 चक्र टेस्ट' : 'Test Loop'}</span>
              </button>
            </div>

            {/* Timeline Scrubber */}
            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.05}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full accent-[rgb(var(--dj-accent))] cursor-pointer h-11 bg-transparent"
              />
              <div className="flex justify-between text-[0.6875rem] text-dj-muted font-mono">
                <span>00:00.0</span>
                <span>{fmtSec(duration)}</span>
              </div>
            </div>

            {/* Loop Cutter Segment Markers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-dj-line">
              {/* Start Point */}
              <div className="bg-dj-surface-2 border border-dj-line rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-dj-text/85">
                  <span>{language === 'or' ? 'ଆରମ୍ଭ' : language === 'hi' ? 'शुरुआत' : 'Start'}</span>
                  <span className="font-mono text-dj-good">{fmtSec(cutStart)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCutStart(prev => Math.max(0, parseFloat((prev - 0.2).toFixed(2))))}
                    className="min-h-[2.75rem] min-w-[2.75rem] shrink-0 bg-dj-line/50 text-dj-text rounded-lg px-1 text-xs font-bold"
                  >
                    -0.2s
                  </button>
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={cutEnd}
                    value={cutStart}
                    onChange={(e) => setCutStart(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="min-h-[2.75rem] w-0 min-w-0 flex-1 bg-dj-surface-2 border border-dj-line rounded px-2 py-1 text-xs text-center font-mono text-dj-text"
                  />
                  <button
                    type="button"
                    onClick={() => setCutStart(prev => Math.min(cutEnd - 0.2, parseFloat((prev + 0.2).toFixed(2))))}
                    className="min-h-[2.75rem] min-w-[2.75rem] shrink-0 bg-dj-line/50 text-dj-text rounded-lg px-1 text-xs font-bold"
                  >
                    +0.2s
                  </button>
                </div>
                <button
                  type="button"
                  onClick={setStartToCurrent}
                  className="w-full min-h-[2.75rem] py-1.5 rounded-lg bg-dj-good/10 border border-dj-good/30 text-dj-good text-[0.6875rem] font-semibold hover:bg-dj-good/20 transition-colors"
                >
                  ⏱️ {language === 'or' ? `ଆରମ୍ଭ ଏଠାରୁ (${currentTime.toFixed(1)}s)` : language === 'hi' ? `शुरुआत यहाँ से (${currentTime.toFixed(1)}s)` : `Start here (${currentTime.toFixed(1)}s)`}
                </button>
              </div>

              {/* End Point */}
              <div className="bg-dj-surface-2 border border-dj-line rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-dj-text/85">
                  <span>{language === 'or' ? 'ଶେଷ' : language === 'hi' ? 'अंत' : 'End'}</span>
                  <span className="font-mono text-dj-accent">{fmtSec(cutEnd)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCutEnd(prev => Math.max(cutStart + 0.2, parseFloat((prev - 0.2).toFixed(2))))}
                    className="min-h-[2.75rem] min-w-[2.75rem] shrink-0 bg-dj-line/50 text-dj-text rounded-lg px-1 text-xs font-bold"
                  >
                    -0.2s
                  </button>
                  <input
                    type="number"
                    step={0.1}
                    min={cutStart}
                    max={duration || 600}
                    value={cutEnd}
                    onChange={(e) => setCutEnd(Math.max(cutStart + 0.1, parseFloat(e.target.value) || 0))}
                    className="min-h-[2.75rem] w-0 min-w-0 flex-1 bg-dj-surface-2 border border-dj-line rounded px-2 py-1 text-xs text-center font-mono text-dj-text"
                  />
                  <button
                    type="button"
                    onClick={() => setCutEnd(prev => Math.min(duration || 600, parseFloat((prev + 0.2).toFixed(2))))}
                    className="min-h-[2.75rem] min-w-[2.75rem] shrink-0 bg-dj-line/50 text-dj-text rounded-lg px-1 text-xs font-bold"
                  >
                    +0.2s
                  </button>
                </div>
                <button
                  type="button"
                  onClick={setEndToCurrent}
                  className="w-full min-h-[2.75rem] py-1.5 rounded-lg bg-dj-accent/10 border border-dj-accent/30 text-dj-accent text-[0.6875rem] font-semibold hover:bg-dj-accent/20 transition-colors"
                >
                  ⏱️ {language === 'or' ? `ଶେଷ ଏଠାରେ (${currentTime.toFixed(1)}s)` : language === 'hi' ? `अंत यहाँ पर (${currentTime.toFixed(1)}s)` : `End here (${currentTime.toFixed(1)}s)`}
                </button>
              </div>
            </div>

            {/* Cycle summary duration badge */}
            <div className="text-center bg-dj-surface-2 border border-dj-accent/20 py-2 px-3 rounded-xl">
              <span className="text-xs text-dj-muted">
                {language === 'or' ? '୧ ମନ୍ତ୍ର ଚକ୍ରର ଅବଧି: ' : language === 'hi' ? '1 मंत्र चक्र की अवधि: ' : '1-Cycle Recitation Length: '}
              </span>
              <span className="text-sm font-bold font-mono text-dj-accent">
                {cycleDuration.toFixed(2)} {language === 'or' ? 'ସେକେଣ୍ଡ' : language === 'hi' ? 'सेकंड' : 'seconds'}
              </span>
              <span className="text-[0.6875rem] text-dj-muted block mt-0.5">
                (108× = {((cycleDuration * 108) / 60).toFixed(1)} {language === 'or' ? 'ମିନିଟ୍ ସାଧନା' : language === 'hi' ? 'मिनट साधना' : 'mins total sadhana'})
              </span>
            </div>
          </div>
        ) : (
          <div className="border border-dj-line rounded-2xl p-8 text-center text-dj-muted text-xs mb-5 space-y-2">
            <Music className="w-8 h-8 mx-auto text-dj-muted mb-1" />
            <p>{language === 'or' ? 'କୌଣସି ଅଡିଓ ଫାଇଲ୍ ବଛାଯାଇନାହିଁ। ଉପରୁ ଗୋଟିଏ ବାଛନ୍ତୁ, କିମ୍ବା ରେକର୍ଡ କରନ୍ତୁ।' : language === 'hi' ? 'कोई ऑडियो फ़ाइल नहीं चुनी गई। ऊपर से एक चुनें, या रिकॉर्ड करें।' : 'No audio file selected yet. Pick one above, or record.'}</p>
          </div>
        )}

        {/* Error / Status Message */}
        {statusMsg && (
          <div className="p-3 mb-4 rounded-xl bg-dj-accent/10 border border-dj-accent/30 text-dj-accent text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-dj-accent" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-dj-line">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[2.75rem] px-4 py-2.5 rounded-xl border border-dj-line text-dj-text/85 text-xs font-semibold hover:bg-dj-line/50 transition-colors"
          >
            {language === 'or' ? 'ବାତିଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
          </button>

          <button
            type="button"
            disabled={!audioUrl || isSaving}
            onClick={handleSave}
            className="min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-dj-accent text-dj-on-accent text-xs font-black flex items-center gap-2 shadow-lg shadow-dj-accent/25  disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Check className="w-4 h-4" />
            <span>
              {isSaving
                ? (language === 'or' ? 'ସେଭ୍ ହେଉଛି...' : language === 'hi' ? 'सेव हो रहा है...' : 'Saving...')
                : (language === 'or' ? 'ସେଭ୍ କରନ୍ତୁ' : language === 'hi' ? 'सेव करें' : 'Save')}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
