// Full-screen palm scan with the phone's back camera (owner, 18 Dec 2026; look of 26 Dec 2026, picked from a
// picture): the camera fills the screen, the outline of a real hand lies over it in the look of the page, a line of
// light runs with a soft hum while the hand holds still, the photo is taken by itself with a shutter sound and the
// lines that were really found are shown on it before the reading opens. Everything works by hand too: shutter
// button, gallery photo, sound off, auto off.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Camera, Check, Hand, ImageUp, Sun, Vibrate, Volume2, VolumeX, Zap, ZapOff } from 'lucide-react';
import type { PalmLook } from '../../core/palm/palmLook';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { checkFit, frameMotion, guideOf, nextSteadyCount, type FitState } from './palmFit';
import { palmLookClass } from './PalmLooks';
import { LINE_INK } from './look/FlatHand';
import { FoundLines, outlinePath, placeHand, ScanGuide, type FoundLine, type ScanTone } from './look/ScanGuide';
import { toGray } from './palmPixel';
import { isPalmSoundOn, playReadyChime, playShutter, setPalmSoundOn, startScanHum, unlockPalmSound, type ScanHum } from './palmScanSounds';
import { HAND_LABEL, type PalmHand } from './palmReading';
import { LINE_NAME, palmDigits, pick, PALM_PHOTO_NOTE, type PalmLang, type Tri } from './palmSources';

export type ScanAnalyzeResult = { ok: true; lines: FoundLine[] } | { ok: false; message: string };

export interface PalmScanScreenProps {
  lang: PalmLang;
  look: PalmLook;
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
  none: { or: 'ହାତକୁ ଏହି ଆକାର ଭିତରେ ରଖନ୍ତୁ', hi: 'हाथ को इस आकार के अंदर रखें', en: 'Place your hand inside this shape' },
  dark: { or: 'ଆଲୋକ କମ୍। ଉଜ୍ଜ୍ୱଳ ଜାଗାକୁ ଯାଆନ୍ତୁ', hi: 'रोशनी कम है। उजाले में आएँ', en: 'Too dark. Move to better light' },
  far: { or: 'ହାତ ଟିକେ ପାଖକୁ ଆଣନ୍ତୁ', hi: 'हाथ थोड़ा पास लाएँ', en: 'Bring your hand a little closer' },
  off: { or: 'ହାତ ଟିକେ ଦୂରକୁ ନିଅନ୍ତୁ, ମଝିରେ ରଖନ୍ତୁ', hi: 'हाथ थोड़ा दूर करें, बीच में रखें', en: 'Move back a little and centre the hand' },
  ok: { or: 'ଠିକ୍ ଅଛି। ସ୍ଥିର ରଖନ୍ତୁ…', hi: 'ठीक है। स्थिर रखें…', en: 'Good. Hold still…' },
  hold: { or: 'ସ୍କାନ୍ ଚାଲିଛି, ହଲାନ୍ତୁ ନାହିଁ', hi: 'स्कैन हो रहा है, हिलाएँ नहीं', en: 'Scanning, keep still' },
  reading: { or: 'ଫଟୋରୁ ରେଖା ପଢ଼ୁଛି…', hi: 'फोटो से रेखाएँ पढ़ी जा रही हैं…', en: 'Reading the lines in the photo…' },
  done: { or: 'ପଢ଼ା ପ୍ରସ୍ତୁତ', hi: 'पढ़ाई तैयार', en: 'Reading ready' },
};

/** How long the found lines stay to be looked at before the reading opens by itself. */
const SHOW_LINES_MS = 2400;

/** What the scan waits for, ticked one after the other. */
const ScanCheck: React.FC<{ icon: typeof Sun; ok: boolean; children: React.ReactNode }> = ({ icon: Icon, ok, children }) => (
  <span className={`flex min-w-0 items-center gap-1.5 text-xs font-semibold leading-tight ${ok ? 'text-dj-text' : 'text-dj-muted'}`} data-ok={ok}>
    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${ok ? 'dj-scan-tick' : 'border border-dj-line'}`}>
      {ok ? <Check className="h-3.5 w-3.5" strokeWidth={3.2} aria-hidden="true" /> : <Icon className="h-3 w-3" aria-hidden="true" />}
    </span>
    {children}
  </span>
);

/** The middle of the shutter: the Sun, a planet with its ring, or the wax seal of the old book. */
const ShutterFace: React.FC<{ look: PalmLook }> = ({ look }) =>
  look === 'pothi' ? (
    <svg viewBox="-30 -30 60 60" className="h-[3.75rem] w-[3.75rem]" aria-hidden="true">
      <path d={outlinePath(Array.from({ length: 40 }, (_, i) => [Math.cos((i * Math.PI) / 20) * (26.5 + 1.8 * Math.sin(i * 2.3)), Math.sin((i * Math.PI) / 20) * (26.5 + 1.8 * Math.sin(i * 2.3))]))} fill="#b22a1c" />
      <circle r="19" fill="none" stroke="#7d1509" strokeWidth="2.5" />
      <path d="M0 -12 L3.4 -4.6 L11.4 -3.7 L5.5 1.8 L7.1 9.7 L0 5.7 L-7.1 9.7 L-5.5 1.8 L-11.4 -3.7 L-3.4 -4.6Z" fill="#ffd9a0" />
    </svg>
  ) : (
    <>
      <span className={`h-14 w-14 rounded-full ${look === 'graha' ? 'dj-scan-planet' : 'dj-scan-sun'}`} />
      {look === 'graha' && (
        <svg viewBox="-56 -56 112 112" className="pointer-events-none absolute -inset-3.5" aria-hidden="true">
          <ellipse rx="54" ry="17" transform="rotate(-24)" fill="none" stroke="#ffd98a" strokeWidth="2.5" opacity="0.8" />
          <circle cx="46" cy="-27" r="4.5" fill="#ff9fc0" />
        </svg>
      )}
    </>
  );

export const PalmScanScreen: React.FC<PalmScanScreenProps> = ({ lang, look, hand, onHandChange, analyze, onClose, onDone }) => {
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
  /** A photo from the gallery is shown whole and without the outline. */
  const [fromGallery, setFromGallery] = useState(false);
  /** The first picture of the camera was looked at. */
  const [seen, setSeen] = useState(false);
  const [found, setFound] = useState<FoundLine[]>([]);
  const [photoSize, setPhotoSize] = useState<[number, number] | null>(null);
  const [view, setView] = useState<[number, number] | null>(null);
  // False once the screen is closed: a camera that opens late is stopped at once, and a photo
  // still being read is not turned into a reading after the user went back.
  const alive = useRef(true);

  // The reading is ready: opened by the button, by "back" or after a moment by itself, but only once
  const choosing = useRef(false);
  const finished = useRef(false);
  const finish = () => {
    if (finished.current || !alive.current) return;
    finished.current = true;
    setLeaving(true);
    setTimeout(() => {
      if (alive.current) onDone();
    }, 320);
  };
  const close = () => (phase === 'done' ? finish() : onClose());
  useBackToClose(true, 'palm-scan', close);

  const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  useLayout(() => {
    const box = viewRef.current;
    if (!box) return;
    const measure = () => setView(old => (box.clientWidth && (!old || old[0] !== box.clientWidth || old[1] !== box.clientHeight) ? [box.clientWidth, box.clientHeight] : old));
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  const outline = useMemo(() => (view ? placeHand(view[0], view[1], hand, look) : null), [view, hand, look]);
  const outlineRef = useRef(outline);
  outlineRef.current = outline;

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
          or: 'ଏଠାରେ କ୍ୟାମେରା ଖୋଲିପାରିଲା ନାହିଁ। ଗ୍ୟାଲେରିରୁ ହାତର ଫଟୋ ବାଛନ୍ତୁ।',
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
              or: 'କ୍ୟାମେରା ଅନୁମତି ମିଳିଲା ନାହିଁ। ଫୋନ୍ ସେଟିଂସରେ ଅନୁମତି ଦିଅନ୍ତୁ, କିମ୍ବା ଗ୍ୟାଲେରିରୁ ଫଟୋ ବାଛନ୍ତୁ।',
              hi: 'कैमरे की अनुमति नहीं मिली। फोन की सेटिंग में अनुमति दें, या गैलरी से फोटो चुनें।',
              en: 'Camera permission was not given. Allow it in the phone settings, or pick a photo from the gallery.',
            })
          : t({
              or: 'କ୍ୟାମେରା ମିଳିଲା ନାହିଁ। ଗ୍ୟାଲେରିରୁ ଫଟୋ ବାଛନ୍ତୁ।',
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
        setFound(res.lines);
        setPhase('done');
        playReadyChime();
        setTimeout(finish, res.lines.length ? SHOW_LINES_MS : 900);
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
    setFromGallery(false);
    void readPhoto(url);
  }, [readPhoto, stopCamera]);

  // Watch the frame about 7 times a second while live.
  useEffect(() => {
    if (phase !== 'live') return;
    const small = document.createElement('canvas');
    const sctx = small.getContext('2d', { willReadFrequently: true });
    let guide: ReturnType<typeof guideOf> | null = null;
    let made: unknown = null;
    const id = window.setInterval(() => {
      if (busy.current || choosing.current || !sctx) return;
      const crop = visibleCrop();
      const box = viewRef.current;
      const hand2 = outlineRef.current;
      if (!crop || !box || !hand2) return;
      if (made !== hand2) {
        // About 4800 cells in the form of the view, whatever the phone
        const k = Math.sqrt(4800 / (box.clientWidth * box.clientHeight));
        small.width = Math.max(20, Math.round(box.clientWidth * k));
        small.height = Math.max(20, Math.round(box.clientHeight * k));
        guide = guideOf(hand2.map(([x, y]) => [x / box.clientWidth, y / box.clientHeight] as const), small.width, small.height);
        made = hand2;
        lastGray.current = null;
      }
      const { width, height } = small;
      sctx.drawImage(crop.v, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
      const img = sctx.getImageData(0, 0, width, height);
      const f = checkFit({ data: img.data, width, height }, guide!);
      const gray = toGray({ data: img.data, width, height });
      const motion = lastGray.current ? frameMotion(lastGray.current, gray) : 255;
      lastGray.current = gray;
      const next = nextSteadyCount(steady.current, f.state, motion);
      steady.current = next.count;
      setFit(f.state);
      setSeen(true);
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

  /** While the user looks for a photo in the gallery the camera takes none by itself. */
  const openGallery = () => {
    choosing.current = true;
    steady.current = 0;
    setProgress(0);
    fileRef.current?.click();
  };
  useEffect(() => {
    // Back without a photo: some phones say so with "cancel", all of them give the page its focus again
    const input = fileRef.current;
    const back = () => window.setTimeout(() => {
      choosing.current = false;
    }, 800);
    input?.addEventListener('cancel', back);
    window.addEventListener('focus', back);
    return () => {
      input?.removeEventListener('cancel', back);
      window.removeEventListener('focus', back);
    };
  }, []);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    choosing.current = false;
    if (!file) return;
    busy.current = true;
    const reader = new FileReader();
    reader.onload = () => {
      stopCamera();
      setFromGallery(true);
      void readPhoto(String(reader.result));
    };
    reader.onerror = () => {
      busy.current = false;
    };
    reader.readAsDataURL(file);
  };

  const retake = () => {
    busy.current = false;
    setStill('');
    setPhotoSize(null);
    setFit('none');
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
  const tone: ScanTone = phase === 'done' ? 'done' : scanningNow ? 'ok' : 'idle';
  const over = phase === 'reading' || phase === 'done';
  const showGuide = !!view && !!outline && !fromGallery && phase !== 'nocam';
  const ringR = 33;
  const ringC = 2 * Math.PI * ringR;
  const ys = outline?.map(p => p[1]) ?? [0];
  const [handTop, handBottom] = [Math.min(...ys), Math.max(...ys)];
  const paper = look === 'pothi';
  const round = `dj-scan-round inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95`;
  const side = 'dj-scan-side flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-2xl';

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t({ or: 'ହାତ ସ୍କାନ୍', hi: 'हाथ स्कैन', en: 'Palm scan' })}
      data-testid="palm-scan-screen"
      data-look={look}
      onKeyDown={e => {
        if (e.key === 'Escape') close();
      }}
      className={`dj-page ${palmLookClass(look)} ${paper ? 'dj-palm-screen' : ''} dj-scan fixed inset-0 z-[10040] flex bg-dj-bg text-dj-text transition-opacity duration-300 ${leaving ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="dj-scan-stage relative min-h-0 min-w-0 flex-1">
        <div ref={viewRef} className={`dj-scan-view absolute overflow-hidden bg-black ${paper ? 'dj-scan-frame' : 'inset-0'}`}>
          <video ref={videoRef} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${still ? 'hidden' : ''}`} />
          {still && (
            <img
              src={still}
              alt=""
              onLoad={e => setPhotoSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
              className={`absolute inset-0 h-full w-full ${fromGallery ? 'object-contain' : 'object-cover'}`}
            />
          )}
          {showGuide && <ScanGuide look={look} tone={tone} w={view[0]} h={view[1]} outline={outline} />}
          {scanningNow && (showGuide || fromGallery) && (
            <div className="pointer-events-none absolute inset-0" style={showGuide ? { clipPath: `path('${outlinePath(outline)}')` } : undefined} aria-hidden="true">
              <div className="absolute inset-x-0" style={showGuide ? { top: handTop, height: handBottom - handTop } : { top: 0, bottom: 0 }}>
                <div className="dj-palm-scanline" />
              </div>
            </div>
          )}
          {phase === 'done' && photoSize && <FoundLines look={look} lines={found} photoW={photoSize[0]} photoH={photoSize[1]} whole={fromGallery} />}
          {phase === 'nocam' && !still && (
            <div className="absolute inset-0 grid place-items-center bg-dj-bg p-6 pt-16 text-center text-sm leading-relaxed" data-testid="palm-scan-nocam">
              <span className="max-w-sm rounded-2xl border border-dj-line bg-dj-surface px-4 py-3 text-dj-text">{message}</span>
            </div>
          )}
          {flash && <div className="absolute inset-0 bg-white/90" aria-hidden="true" />}
        </div>

        <div className="dj-scan-bar absolute inset-x-0 top-0 flex items-center gap-2 px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <button type="button" data-testid="palm-scan-back" onClick={close} aria-label={t({ or: 'ପଛକୁ ଯାଆନ୍ତୁ', hi: 'वापस जाएँ', en: 'Go back' })} className={round}>
            <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <div className={`min-w-0 flex-1 text-base font-bold ${paper || phase === 'nocam' ? '' : 'dj-scan-over'}`}>{t({ or: 'ହାତ ସ୍କାନ୍', hi: 'हाथ स्कैन', en: 'Palm scan' })}</div>
          <button
            type="button"
            data-testid="palm-scan-sound"
            aria-pressed={sound}
            aria-label={sound ? t({ or: 'ଶବ୍ଦ ବନ୍ଦ କରନ୍ତୁ', hi: 'आवाज़ बंद करें', en: 'Sound off' }) : t({ or: 'ଶବ୍ଦ ଚାଲୁ କରନ୍ତୁ', hi: 'आवाज़ चालू करें', en: 'Sound on' })}
            onClick={toggleSound}
            className={round}
          >
            {sound ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {phase !== 'nocam' && phase !== 'retry' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div
              data-testid="palm-scan-status"
              aria-live="polite"
              className={`max-w-full rounded-full px-4 py-2 text-center text-sm font-bold shadow-lg ${phase === 'done' ? 'dj-scan-tick' : scanningNow ? 'dj-palm-cta' : 'dj-scan-round'}`}
            >
              {t(STATUS[statusKey])}
            </div>
          </div>
        )}
      </div>

      <div className="dj-scan-panel shrink-0 overflow-y-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto w-full max-w-md">
          {phase === 'retry' ? (
            <p className="text-center text-sm font-semibold leading-snug" role="alert" data-testid="palm-scan-retry">
              {message}
            </p>
          ) : (
            phase !== 'nocam' &&
            !fromGallery && (
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5" data-testid="palm-scan-checks">
                <ScanCheck icon={Sun} ok={over || (phase === 'live' && seen && fit !== 'dark')}>
                  {t({ or: 'ଆଲୋକ ଠିକ୍', hi: 'रोशनी ठीक', en: 'Light is fine' })}
                </ScanCheck>
                <ScanCheck icon={Hand} ok={over || (phase === 'live' && fit === 'ok')}>
                  {t({ or: 'ହାତ ମଝିରେ', hi: 'हाथ बीच में', en: 'Hand in place' })}
                </ScanCheck>
                <ScanCheck icon={Vibrate} ok={over || (phase === 'live' && progress >= 1)}>
                  {t({ or: 'ସ୍ଥିର', hi: 'स्थिर', en: 'Still' })}
                </ScanCheck>
              </div>
            )
          )}

          {/* The panel keeps its height through all steps: a view that grew would move the photo under the lines */}
          {phase === 'done' ? (
            <div className="flex min-h-[5.625rem] items-center pt-2.5">
              <button type="button" data-testid="palm-scan-open" onClick={finish} className="dj-palm-cta flex min-h-[3.25rem] w-full items-center justify-center rounded-full px-4 py-2 text-center text-base font-bold leading-tight">
                {found.length
                  ? t({
                      or: `${palmDigits('or', found.length)}ଟି ରେଖା ଦେଖାଗଲା · ପଢ଼ା ଖୋଲନ୍ତୁ`,
                      hi: `${palmDigits('hi', found.length)} ${found.length === 1 ? 'रेखा दिखी' : 'रेखाएँ दिखीं'} · पढ़ाई खोलें`,
                      en: `${found.length} ${found.length === 1 ? 'line' : 'lines'} seen · open the reading`,
                    })
                  : t({ or: 'ପଢ଼ା ଖୋଲନ୍ତୁ', hi: 'पढ़ाई खोलें', en: 'Open the reading' })}
              </button>
            </div>
          ) : (
            <div className="flex min-h-[5.625rem] items-start justify-between gap-3 px-2 pt-2.5">
              <button type="button" data-testid="palm-scan-gallery" disabled={phase === 'reading'} onClick={openGallery} className="flex w-20 flex-col items-center gap-1 text-center text-xs font-semibold leading-tight disabled:opacity-50">
                <span className={side}>
                  <ImageUp className="h-6 w-6" aria-hidden="true" />
                </span>
                {t({ or: 'ଗ୍ୟାଲେରି', hi: 'गैलरी', en: 'Gallery' })}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

              {phase === 'retry' || phase === 'nocam' ? (
                <button type="button" data-testid="palm-scan-retake" onClick={retake} className="dj-palm-cta mt-1 flex min-h-[3.25rem] min-w-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold">
                  <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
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
                  className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full active:scale-95 disabled:opacity-60"
                >
                  <svg viewBox="0 0 72 72" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="36" cy="36" r={ringR} fill="none" stroke="rgb(var(--dj-muted) / 0.45)" strokeWidth="4" />
                    <circle
                      cx="36"
                      cy="36"
                      r={ringR}
                      fill="none"
                      stroke={paper ? '#1f7a45' : '#7df0ac'}
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      strokeDashoffset={ringC * (1 - progress)}
                      opacity={progress > 0 ? 1 : 0}
                      style={{ transition: 'stroke-dashoffset 0.14s linear' }}
                    />
                  </svg>
                  <ShutterFace look={look} />
                </button>
              )}

              <button type="button" data-testid="palm-scan-auto" aria-pressed={auto} onClick={toggleAuto} className="flex w-20 flex-col items-center gap-1 text-center text-xs font-semibold leading-tight">
                <span className={`${side} ${auto ? 'text-dj-accent' : ''}`}>{auto ? <Zap className="h-6 w-6" aria-hidden="true" /> : <ZapOff className="h-6 w-6" aria-hidden="true" />}</span>
                {auto ? t({ or: 'ନିଜେ ଫଟୋ', hi: 'अपने-आप फोटो', en: 'Auto photo' }) : t({ or: 'ହାତରେ ଫଟୋ', hi: 'खुद फोटो', en: 'Manual photo' })}
              </button>
            </div>
          )}

          {phase === 'done' ? (
            <div className="mt-2 flex min-h-[3.125rem] flex-wrap content-center items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold leading-tight" data-testid="palm-scan-names">
              {found.map(({ key }) => (
                <span key={key} className="inline-flex items-center gap-1">
                  {!paper && <span className="h-2.5 w-2.5 rounded-full" style={{ background: LINE_INK[key] }} />}
                  {t(LINE_NAME[key])}
                </span>
              ))}
            </div>
          ) : (
            <div className={`mx-auto mt-2 flex w-fit max-w-full rounded-full border border-dj-line p-0.5 ${over ? 'invisible' : ''}`} role="group" aria-label={t({ or: 'କେଉଁ ହାତ', hi: 'कौन सा हाथ', en: 'Which hand' })}>
              {(['left', 'right'] as PalmHand[]).map(h => (
                <button
                  key={h}
                  type="button"
                  data-testid={`palm-scan-hand-${h}`}
                  aria-pressed={hand === h}
                  onClick={() => onHandChange(h)}
                  className={`min-h-[2.75rem] rounded-full px-5 text-sm font-bold ${hand === h ? 'dj-palm-cta !shadow-none' : 'text-dj-muted'}`}
                >
                  {t(HAND_LABEL[h])}
                </button>
              ))}
            </div>
          )}
          <p className="mt-2 text-center text-[0.6875rem] leading-snug text-dj-muted">{t(PALM_PHOTO_NOTE)}</p>
        </div>
      </div>
    </div>,
    document.body
  );
};
