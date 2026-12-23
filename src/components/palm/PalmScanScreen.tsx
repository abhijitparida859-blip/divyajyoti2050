// Full-screen palm scan with the phone's back camera (owner, 18 Dec 2026): a dashed hand outline,
// the hand is placed inside it, a scan line runs with a soft hum while the hand holds still, the
// photo is taken by itself with a shutter sound, the photo is read and the screen fades into the
// reading. Everything works by hand too: shutter button, gallery photo, sound off, auto off.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Camera, ImageUp, Volume2, VolumeX, Zap, ZapOff } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { checkFit, frameMotion, GUIDE_BOX, nextSteadyCount, type FitState } from './palmFit';
import { toGray } from './palmPixel';
import { isPalmSoundOn, playReadyChime, playShutter, setPalmSoundOn, startScanHum, unlockPalmSound, type ScanHum } from './palmScanSounds';
import { HAND_LABEL, type PalmHand } from './palmReading';
import { pick, PALM_PHOTO_NOTE, type PalmLang, type Tri } from './palmSources';

export type ScanAnalyzeResult = { ok: true } | { ok: false; message: string };

export interface PalmScanScreenProps {
  lang: PalmLang;
  hand: PalmHand;
  onHandChange: (h: PalmHand) => void;
  /** Reads the photo and keeps the reading; resolves when done. */
  analyze: (photoDataUrl: string) => Promise<ScanAnalyzeResult>;
  onClose: () => void;
  /** Called after the success animation; the reading is already kept. */
  onDone: () => void;
}

type Phase = 'starting' | 'live' | 'nocam' | 'reading' | 'retry' | 'done';

const AUTO_KEY = 'divyajyoti_palm_autoshot_v1';
const readAuto = () => {
  try {
    return localStorage.getItem(AUTO_KEY) !== '0';
  } catch {
    return true;
  }
};

const STATUS: Record<FitState | 'hold' | 'reading' | 'done' | 'starting', Tri> = {
  starting: { or: 'କ୍ୟାମେରା ଖୋଲୁଛି…', hi: 'कैमरा खुल रहा है…', en: 'Opening the camera…' },
  none: { or: 'ହାତ ଡ୍ୟାସ୍ ଲାଇନ ଭିତରେ ରଖନ୍ତୁ', hi: 'हाथ को डैश वाली रेखा के अंदर रखें', en: 'Place your hand inside the dashed outline' },
  dark: { or: 'ଆଲୋକ କମ୍। ଉଜ୍ଜ୍ୱଳ ଜାଗାକୁ ଯାଆନ୍ତୁ', hi: 'रोशनी कम है। उजाले में आएँ', en: 'Too dark. Move to better light' },
  far: { or: 'ହାତ ଟିକେ ପାଖକୁ ଆଣନ୍ତୁ', hi: 'हाथ थोड़ा पास लाएँ', en: 'Bring your hand a little closer' },
  off: { or: 'ହାତ ଟିକେ ଦୂରକୁ ନିଅନ୍ତୁ, ମଝିରେ ରଖନ୍ତୁ', hi: 'हाथ थोड़ा दूर करें, बीच में रखें', en: 'Move back a little and centre the hand' },
  ok: { or: 'ଠିକ୍ ଅଛି। ସ୍ଥିର ରଖନ୍ତୁ…', hi: 'ठीक है। स्थिर रखें…', en: 'Good. Hold still…' },
  hold: { or: 'ସ୍କାନ୍ ଚାଲିଛି, ହଲାନ୍ତୁ ନାହିଁ', hi: 'स्कैन हो रहा है, हिलाएँ नहीं', en: 'Scanning, keep still' },
  reading: { or: 'ଫଟୋରୁ ରେଖା ପଢ଼ୁଛି…', hi: 'फोटो से रेखाएँ पढ़ी जा रही हैं…', en: 'Reading the lines in the photo…' },
  done: { or: 'ପଢ଼ା ପ୍ରସ୍ତୁତ', hi: 'पढ़ाई तैयार', en: 'Reading ready' },
};

/** Dashed open-hand outline (thumb on the left = left palm facing the camera; mirrored for the right). */
const HandOutline: React.FC<{ hand: PalmHand; tone: 'idle' | 'ok' | 'done' }> = ({ hand, tone }) => {
  const shapes = (
    <>
      <rect x="24" y="50" width="56" height="68" rx="16" />
      <rect x="32" y="104" width="40" height="30" rx="6" />
      <rect x="25" y="14" width="13" height="48" rx="6.5" />
      <rect x="39.5" y="4" width="13.5" height="56" rx="6.75" />
      <rect x="54.5" y="9" width="13" height="52" rx="6.5" />
      <rect x="69" y="24" width="11.5" height="40" rx="5.75" />
      <rect x="-7" y="-44" width="14" height="46" rx="7" transform="translate(29 98) rotate(-38)" />
    </>
  );
  const colour = tone === 'idle' ? '#ffffff' : tone === 'ok' ? '#fbbf24' : '#34d399';
  const flip = hand === 'right' ? 'translate(100 0) scale(-1 1)' : undefined;
  return (
    <svg viewBox="0 0 100 134" preserveAspectRatio="xMidYMid meet" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <mask id="palm-outline-mask" maskUnits="userSpaceOnUse" x="-20" y="-10" width="140" height="160">
          <rect x="-20" y="-10" width="140" height="160" fill="#fff" />
          <g fill="#000" transform={flip}>
            {shapes}
          </g>
        </mask>
      </defs>
      <g
        mask="url(#palm-outline-mask)"
        fill="none"
        stroke={colour}
        strokeWidth={tone === 'done' ? 2.4 : 1.8}
        strokeDasharray={tone === 'done' ? undefined : '3.2 2.4'}
        strokeLinecap="round"
        transform={flip}
        style={{ transition: 'stroke 0.25s ease' }}
      >
        {shapes}
      </g>
    </svg>
  );
};

export const PalmScanScreen: React.FC<PalmScanScreenProps> = ({ lang, hand, onHandChange, analyze, onClose, onDone }) => {
  const t = (x: Tri) => pick(lang, x);
  const videoRef = useRef<HTMLVideoElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const humRef = useRef<ScanHum | null>(null);
  const lastGray = useRef<Float32Array | null>(null);
  const steady = useRef(0);
  const busy = useRef(false);

  const [phase, setPhase] = useState<Phase>('starting');
  const [fit, setFit] = useState<FitState>('none');
  const [progress, setProgress] = useState(0);
  const [still, setStill] = useState('');
  const [flash, setFlash] = useState(false);
  const [message, setMessage] = useState('');
  const [sound, setSound] = useState(isPalmSoundOn);
  const [auto, setAuto] = useState(readAuto);
  const [leaving, setLeaving] = useState(false);
  // False once the screen is closed: a camera that opens late is stopped at once, and a photo
  // still being read is not turned into a reading after the user went back.
  const alive = useRef(true);

  useBackToClose(true, 'palm-scan', onClose);

  const stopHum = () => {
    humRef.current?.stop();
    humRef.current = null;
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(tr => tr.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    setPhase('starting');
    setMessage('');
    steady.current = 0;
    setProgress(0);
    lastGray.current = null;
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!md?.getUserMedia) {
      setMessage(
        t({
          or: 'ଏଠାରେ କ୍ୟାମେରା ଖୋଲିପାରିଲା ନାହିଁ। ଗ୍ୟାଲେରୀରୁ ହାତର ଫଟୋ ବାଛନ୍ତୁ।',
          hi: 'यहाँ कैमरा नहीं खुल सका। गैलरी से हाथ की फोटो चुनें।',
          en: 'The camera cannot open here. Pick a photo of your hand from the gallery.',
        })
      );
      setPhase('nocam');
      return;
    }
    try {
      const stream = await md.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      });
      if (!alive.current) {
        // The screen was closed while the phone was still opening the camera.
        stream.getTracks().forEach(tr => tr.stop());
        return;
      }
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => {});
      }
      setPhase('live');
    } catch (e) {
      const name = (e as { name?: string })?.name || '';
      setMessage(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? t({
              or: 'କ୍ୟାମେରା ଅନୁମତି ମିଳିଲା ନାହିଁ। ଫୋନ୍ ସେଟିଂସରେ ଅନୁମତି ଦିଅନ୍ତୁ, କିମ୍ବା ଗ୍ୟାଲେରୀରୁ ଫଟୋ ବାଛନ୍ତୁ।',
              hi: 'कैमरे की अनुमति नहीं मिली। फोन की सेटिंग में अनुमति दें, या गैलरी से फोटो चुनें।',
              en: 'Camera permission was not given. Allow it in the phone settings, or pick a photo from the gallery.',
            })
          : t({
              or: 'କ୍ୟାମେରା ମିଳିଲା ନାହିଁ। ଗ୍ୟାଲେରୀରୁ ଫଟୋ ବାଛନ୍ତୁ।',
              hi: 'कैमरा नहीं मिला। गैलरी से फोटो चुनें।',
              en: 'No camera was found. Pick a photo from the gallery.',
            })
      );
      setPhase('nocam');
    }
    // `t` only reads the language, which does not change while this screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    alive.current = true;
    void startCamera();
    return () => {
      alive.current = false;
      stopHum();
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  /** The part of the video that is on screen (object-cover crop), in video pixels. */
  const visibleCrop = () => {
    const v = videoRef.current;
    const box = viewRef.current;
    if (!v || !box || !v.videoWidth) return null;
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const bw = box.clientWidth || 3;
    const bh = box.clientHeight || 4;
    const scale = Math.max(bw / vw, bh / vh);
    const sw = bw / scale;
    const sh = bh / scale;
    return { v, sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
  };

  const readPhoto = useCallback(
    async (url: string) => {
      busy.current = true;
      setStill(url);
      setPhase('reading');
      stopHum();
      humRef.current = startScanHum(1.4);
      const started = Date.now();
      let res: ScanAnalyzeResult;
      try {
        res = await analyze(url);
      } catch {
        res = {
          ok: false,
          message: t({ or: 'ଫଟୋ ପଢ଼ିହେଲା ନାହିଁ।', hi: 'फोटो पढ़ी नहीं जा सकी।', en: 'The photo could not be read.' }),
        };
      }
      // Let the scan line finish one pass so the change does not jump.
      const wait = Math.max(0, 1100 - (Date.now() - started));
      await new Promise(r => setTimeout(r, wait));
      stopHum();
      if (!alive.current) return;
      if (res.ok) {
        setPhase('done');
        playReadyChime();
        setTimeout(() => setLeaving(true), 650);
        setTimeout(() => {
          if (alive.current) onDone();
        }, 1050);
      } else {
        setMessage(res.message);
        setPhase('retry');
        busy.current = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [analyze, onDone]
  );

  const takePhoto = useCallback(() => {
    if (busy.current) return;
    const crop = visibleCrop();
    if (!crop) return;
    busy.current = true;
    const long = 1280;
    const k = Math.min(1, long / Math.max(crop.sw, crop.sh));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(crop.sw * k));
    c.height = Math.max(2, Math.round(crop.sh * k));
    const ctx = c.getContext('2d');
    if (!ctx) {
      busy.current = false;
      return;
    }
    ctx.drawImage(crop.v, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.92);
    playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    stopCamera();
    void readPhoto(url);
  }, [readPhoto, stopCamera]);

  // Watch the frame about 7 times a second while live.
  useEffect(() => {
    if (phase !== 'live') return;
    const small = document.createElement('canvas');
    small.width = 60;
    small.height = 80;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const id = window.setInterval(() => {
      if (busy.current || !sctx) return;
      const crop = visibleCrop();
      if (!crop) return;
      sctx.drawImage(crop.v, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, 60, 80);
      const img = sctx.getImageData(0, 0, 60, 80);
      const f = checkFit({ data: img.data, width: 60, height: 80 });
      const gray = toGray({ data: img.data, width: 60, height: 80 });
      const motion = lastGray.current ? frameMotion(lastGray.current, gray) : 255;
      lastGray.current = gray;
      const next = nextSteadyCount(steady.current, f.state, motion);
      steady.current = next.count;
      setFit(f.state);
      setProgress(next.progress);
      if (f.state === 'ok') {
        if (!humRef.current) humRef.current = startScanHum(2.2);
      } else {
        stopHum();
      }
      if (next.progress >= 1 && readAuto()) takePhoto();
    }, 140);
    return () => window.clearInterval(id);
  }, [phase, takePhoto]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      stopCamera();
      busy.current = false;
      void readPhoto(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const retake = () => {
    busy.current = false;
    setStill('');
    void startCamera();
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    setPalmSoundOn(next);
    if (next) unlockPalmSound();
    else stopHum();
  };

  const toggleAuto = () => {
    const next = !auto;
    setAuto(next);
    try {
      localStorage.setItem(AUTO_KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  };

  const scanningNow = (phase === 'live' && fit === 'ok') || phase === 'reading';
  const statusKey: keyof typeof STATUS =
    phase === 'starting' ? 'starting' : phase === 'reading' ? 'reading' : phase === 'done' ? 'done' : progress > 0.15 ? 'hold' : fit;
  const tone = phase === 'done' ? 'done' : scanningNow ? 'ok' : 'idle';
  const ringR = 30;
  const ringC = 2 * Math.PI * ringR;

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t({ or: 'ହାତ ସ୍କାନ୍', hi: 'हाथ स्कैन', en: 'Palm scan' })}
      data-testid="palm-scan-screen"
      onKeyDown={e => {
        if (e.key === 'Escape') onClose();
      }}
      className={`dj-page fixed inset-0 z-[10040] flex flex-col bg-[#05060d] text-white transition-opacity duration-300 ${leaving ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="flex items-center gap-1 px-2 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button
          type="button"
          data-testid="palm-scan-back"
          onClick={onClose}
          aria-label={t({ or: 'ପଛକୁ ଯାଆନ୍ତୁ', hi: 'वापस जाएँ', en: 'Go back' })}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 text-base font-semibold">{t({ or: 'ହାତ ସ୍କାନ୍', hi: 'हाथ स्कैन', en: 'Palm scan' })}</div>
        <button
          type="button"
          data-testid="palm-scan-auto"
          aria-pressed={auto}
          onClick={toggleAuto}
          className="inline-flex h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold hover:bg-white/10"
        >
          {auto ? <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" /> : <ZapOff className="h-4 w-4" aria-hidden="true" />}
          {auto ? t({ or: 'ନିଜେ ଫଟୋ', hi: 'अपने-आप फोटो', en: 'Auto photo' }) : t({ or: 'ହାତରେ ଫଟୋ', hi: 'खुद फोटो', en: 'Manual photo' })}
        </button>
        <button
          type="button"
          data-testid="palm-scan-sound"
          aria-pressed={sound}
          aria-label={sound ? t({ or: 'ଶବ୍ଦ ବନ୍ଦ କରନ୍ତୁ', hi: 'आवाज़ बंद करें', en: 'Sound off' }) : t({ or: 'ଶବ୍ଦ ଚାଲୁ କରନ୍ତୁ', hi: 'आवाज़ चालू करें', en: 'Sound on' })}
          onClick={toggleSound}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          {sound ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-3">
        <div ref={viewRef} className="relative aspect-[3/4] max-h-full w-full max-w-md overflow-hidden rounded-3xl bg-black">
          <video ref={videoRef} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${still ? 'hidden' : ''}`} />
          {still && <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          {phase === 'nocam' && !still && (
            <div className="absolute inset-0 z-10 grid place-items-center p-6 text-center text-sm leading-relaxed text-white" data-testid="palm-scan-nocam">
              <span className="rounded-2xl border border-white/20 bg-black px-4 py-3">{message}</span>
            </div>
          )}

          <div
            className="pointer-events-none absolute"
            style={{
              left: `${GUIDE_BOX.x0 * 100}%`,
              top: `${GUIDE_BOX.y0 * 100}%`,
              width: `${(GUIDE_BOX.x1 - GUIDE_BOX.x0) * 100}%`,
              height: `${(GUIDE_BOX.y1 - GUIDE_BOX.y0) * 100}%`,
            }}
            data-testid="palm-scan-outline"
          >
            <HandOutline hand={hand} tone={tone} />
            {scanningNow && <div className="dj-palm-scanline" aria-hidden="true" />}
          </div>

          {flash && <div className="absolute inset-0 bg-white/90" aria-hidden="true" />}

          <div className="absolute inset-x-0 top-3 flex justify-center px-3">
            <div
              data-testid="palm-scan-status"
              aria-live="polite"
              className={`max-w-full rounded-full px-3.5 py-1.5 text-center text-[0.8125rem] font-semibold shadow ${
                phase === 'done' ? 'bg-emerald-500 text-black' : scanningNow ? 'bg-amber-400 text-black' : 'bg-black/70 text-white'
              }`}
            >
              {t(STATUS[statusKey])}
            </div>
          </div>
        </div>
      </div>

      {phase === 'retry' && (
        <div className="mx-auto w-full max-w-md px-4 pt-2 text-center text-sm text-amber-200" data-testid="palm-scan-retry">
          {message}
        </div>
      )}

      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-6 pt-3 pb-2">
        <button
          type="button"
          data-testid="palm-scan-gallery"
          onClick={() => fileRef.current?.click()}
          className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-white/10 text-[0.6875rem] font-semibold hover:bg-white/20"
        >
          <ImageUp className="h-5 w-5" aria-hidden="true" />
          {t({ or: 'ଗ୍ୟାଲେରୀ', hi: 'गैलरी', en: 'Gallery' })}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

        {phase === 'retry' || phase === 'nocam' ? (
          <button
            type="button"
            data-testid="palm-scan-retake"
            onClick={retake}
            className="flex h-16 min-w-[8rem] items-center justify-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-bold text-black"
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
            {t({ or: 'ପୁଣି ଚେଷ୍ଟା', hi: 'फिर से लें', en: 'Try again' })}
          </button>
        ) : (
          <button
            type="button"
            data-testid="palm-scan-shutter"
            onClick={() => {
              unlockPalmSound();
              takePhoto();
            }}
            disabled={phase !== 'live'}
            aria-label={t({ or: 'ଫଟୋ ନିଅନ୍ତୁ', hi: 'फोटो लें', en: 'Take photo' })}
            className="relative grid h-20 w-20 place-items-center rounded-full disabled:opacity-50"
          >
            <svg viewBox="0 0 72 72" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="36" cy="36" r={ringR} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
              <circle
                cx="36"
                cy="36"
                r={ringR}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringC * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 0.14s linear' }}
              />
            </svg>
            <span className="h-14 w-14 rounded-full bg-white" />
          </button>
        )}

        <div className="flex flex-col gap-1" role="group" aria-label={t({ or: 'କେଉଁ ହାତ', hi: 'कौन सा हाथ', en: 'Which hand' })}>
          {(['right', 'left'] as PalmHand[]).map(h => (
            <button
              key={h}
              type="button"
              data-testid={`palm-scan-hand-${h}`}
              aria-pressed={hand === h}
              onClick={() => onHandChange(h)}
              className={`h-11 min-w-[3.75rem] rounded-full px-2 text-[0.6875rem] font-semibold ${hand === h ? 'bg-amber-400 text-black' : 'bg-white/10 text-white'}`}
            >
              {t(HAND_LABEL[h])}
            </button>
          ))}
        </div>
      </div>
      <p className="mx-auto w-full max-w-md px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-[0.6875rem] leading-snug text-white/60">
        {t(PALM_PHOTO_NOTE)}
      </p>
    </div>,
    document.body
  );
};
