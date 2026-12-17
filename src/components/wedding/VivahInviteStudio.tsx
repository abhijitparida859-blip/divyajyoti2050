// Wedding card and video maker: 4 steps (who · when and where · design · send) with the card
// always on top. Everything is drawn on the phone (core/wedding/vivahArt.ts); nothing is sent
// anywhere until the family taps share.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Download, FileText, Image as ImageIcon, Pause, Play, Plus, Trash2, Video, X } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { DetailScreen } from '../ui/DetailScreen';
import { Chips, Segments, cardClass, rowButtonClass } from '../calendar/calendarUi';
import { dailyPlace } from '../../core/daily/dailyCommon';
import { getSavedUserLocation } from '../../core/geo/mobileLocationService';
import { takeVivahStudioStart } from '../../core/ui/vivahStudio';
import {
  MAX_GUESTS,
  OCCASIONS,
  RITUALS,
  VIVAH_PAGES,
  addDays,
  applyStart,
  clockWords,
  dateWords,
  loadInvite,
  loadPhoto,
  missingFor,
  pick,
  saveInvite,
  savePhoto,
  type VivahInvite,
  type VivahPage,
  type VivahRitual,
} from '../../core/wedding/vivahInvite';
import { firstLookFor, looksFor } from '../../core/wedding/vivahLooks';
import { CARD_H, CARD_W, VIDEO_H, VIDEO_W, drawVivahPage, drawVivahVideoFrame, type PhotoImage } from '../../core/wedding/vivahArt';
import {
  canRecordVideo,
  loadImage,
  nextVivahDays,
  recordVivahVideo,
  sharePageImage,
  shareVivahPdf,
  shareVivahVideo,
  shrinkPhoto,
  vivahMuhurtaOn,
} from '../../core/wedding/vivahExport';
import {
  ORIGINAL_MUSIC_TRACKS,
  ROYAL_MUSIC_TRACKS,
  musicCreditLine,
  startLiveMusicPreview,
  stopLiveMusicPreview,
  type RoyalMusicTrack,
} from '../../core/social/royalMusicStudio';

type Step = 1 | 2 | 3 | 4;
const STEPS: Step[] = [1, 2, 3, 4];

/** Recorded tracks that suit a wedding (each with its proved free source in royalMusicStudio.ts). */
const WEDDING_RECORDED = [
  'wed_royal_coupling',
  'wed_bollywood_groove',
  'wed_breaking_bollywood',
  'wed_nomadic_sunset',
  'wed_waltz_naseem',
  'bhk_auspicious_flutes',
  'rom_hold_love',
  'rom_sincere_love',
  'rom_dream_pop',
  'rom_inspiration',
];
export const VIVAH_MUSIC: readonly RoyalMusicTrack[] = [
  ...ORIGINAL_MUSIC_TRACKS,
  ...WEDDING_RECORDED.map((id) => ROYAL_MUSIC_TRACKS.find((t) => t.id === id)).filter((t): t is RoyalMusicTrack => Boolean(t)),
];

const inputClass =
  'w-full min-h-[2.75rem] rounded-2xl border border-dj-line bg-dj-surface-2 px-3 py-2 text-base text-dj-text placeholder:text-dj-muted focus:border-dj-accent focus:outline-none';

const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block space-y-1">
    <span className="block text-sm font-semibold">{label}</span>
    {children}
    {hint && <span className="block text-[0.8125rem] leading-snug text-dj-muted">{hint}</span>}
  </label>
);

/** Draws one card page into a canvas that follows the inputs. */
const PageCanvas: React.FC<{ inv: VivahInvite; page: VivahPage; guest: string; photo: PhotoImage; width: number; className?: string; testId?: string }> = ({
  inv,
  page,
  guest,
  photo,
  width,
  className,
  testId,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const height = Math.round((width * CARD_H) / CARD_W);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    const id = requestAnimationFrame(() => {
      ctx.clearRect(0, 0, c.width, c.height);
      drawVivahPage(ctx, inv, page, guest, photo, c.width, c.height);
    });
    return () => cancelAnimationFrame(id);
  }, [inv, page, guest, photo, width, height]);
  return <canvas ref={ref} width={width} height={height} data-testid={testId} className={className} aria-hidden="true" />;
};

export const VivahInviteStudio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language } = useI18n();
  const L = useCallback((or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en), [language]);
  const place = useMemo(() => dailyPlace(), []);
  const [inv, setInv] = useState<VivahInvite>(() => {
    const saved = loadInvite(language);
    const fresh = !saved.groom && !saved.bride && !saved.date && !saved.venue;
    // The look of the user's own state comes first; with no city chosen yet, the all-India one.
    const base = fresh ? { ...saved, look: getSavedUserLocation() ? firstLookFor(place.stateEn) : 'jharokha' as const } : saved;
    return applyStart(base, takeVivahStudioStart());
  });
  const [photoUrl, setPhotoUrl] = useState<string>(() => loadPhoto());
  const [photo, setPhoto] = useState<PhotoImage>(null);
  const [step, setStep] = useState<Step>(1);
  const [page, setPage] = useState<VivahPage>('cover');
  const [mode, setMode] = useState<'card' | 'video'>('card');
  const [guestView, setGuestView] = useState('');
  const [guestDraft, setGuestDraft] = useState('');
  const [busy, setBusy] = useState<{ label: string; pct?: number } | null>(null);
  const [note, setNote] = useState('');
  const cancelRef = useRef<{ cancelled: boolean }>({ cancelled: false });
  const [playingTrack, setPlayingTrack] = useState('');

  // Keep the draft on the phone as the family types.
  useEffect(() => {
    const id = setTimeout(() => saveInvite(inv), 300);
    return () => clearTimeout(id);
  }, [inv]);
  useEffect(() => {
    let live = true;
    loadImage(photoUrl).then((img) => live && setPhoto(img));
    return () => {
      live = false;
    };
  }, [photoUrl]);
  useEffect(() => () => stopLiveMusicPreview(), []);

  const set = <K extends keyof VivahInvite>(key: K, value: VivahInvite[K]) => setInv((v) => ({ ...v, [key]: value }));
  const setRitual = (id: VivahRitual['id'], patch: Partial<VivahRitual>) =>
    setInv((v) => ({ ...v, rituals: v.rituals.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  const missing = missingFor(inv, step === 1 ? 1 : 2);
  const MISSING_WORD: Record<string, string> = {
    groom: L('ବରଙ୍କ ନାମ', 'वर का नाम', "groom's name"),
    bride: L('କନ୍ୟାଙ୍କ ନାମ', 'वधू का नाम', "bride's name"),
    date: L('ବିବାହ ତାରିଖ', 'विवाह की तारीख़', 'wedding date'),
    venue: L('ବିବାହ ସ୍ଥଳ', 'विवाह स्थल', 'venue'),
  };
  const canGoOn = step >= 3 || missing.length === 0;
  const STEP_NAME: Record<Step, string> = {
    1: L('କିଏ', 'कौन', 'Who'),
    2: L('କେବେ, କେଉଁଠି', 'कब, कहाँ', 'When, where'),
    3: L('ଡିଜାଇନ୍', 'डिज़ाइन', 'Design'),
    4: L('ପଠାନ୍ତୁ', 'भेजें', 'Send'),
  };
  const PAGE_NAME: Record<VivahPage, string> = {
    cover: L('ମୁଖ ପୃଷ୍ଠା', 'मुख्य कार्ड', 'Cover'),
    programme: L('କାର୍ଯ୍ୟକ୍ରମ', 'कार्यक्रम', 'Programme'),
    venue: L('ସ୍ଥଳ', 'स्थल', 'Venue'),
    family: L('ପରିବାର', 'परिवार', 'Family'),
  };

  // ── Wedding day check at the top-bar place ──
  const dayCheck = useMemo(() => (inv.date ? vivahMuhurtaOn(inv.date, place.lat, place.lon) : null), [inv.date, place]);
  const [nextDays, setNextDays] = useState<string[] | null>(null);
  useEffect(() => setNextDays(null), [inv.date]);
  const findNextDays = async () => {
    setNextDays([]);
    const from = inv.date || new Date().toISOString().slice(0, 10);
    setNextDays(await nextVivahDays(addDays(from, 1), place.lat, place.lon, 4));
  };

  // ── Video preview in the card window ──
  const videoRef = useRef<HTMLCanvasElement | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  useEffect(() => {
    if (mode !== 'video' || !videoPlaying) return;
    const c = videoRef.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      if (t >= inv.videoSec) {
        drawVivahVideoFrame(ctx, inv, guestView, photo, inv.videoSec - 0.01, inv.videoSec, c.width, c.height);
        setVideoPlaying(false);
        stopLiveMusicPreview();
        return;
      }
      drawVivahVideoFrame(ctx, inv, guestView, photo, t, inv.videoSec, c.width, c.height);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, videoPlaying, inv, guestView, photo]);
  useEffect(() => {
    if (mode !== 'video' || videoPlaying) return;
    const c = videoRef.current;
    const ctx = c?.getContext?.('2d');
    if (c && ctx) drawVivahVideoFrame(ctx, inv, guestView, photo, inv.videoSec * 0.3, inv.videoSec, c.width, c.height);
  }, [mode, videoPlaying, inv, guestView, photo]);
  const toggleVideo = () => {
    if (videoPlaying) {
      setVideoPlaying(false);
      stopLiveMusicPreview();
      return;
    }
    setPlayingTrack('');
    startLiveMusicPreview(inv.music);
    setVideoPlaying(true);
  };

  // ── Saving and sharing ──
  const run = async (label: string, job: () => Promise<unknown>) => {
    setNote('');
    setBusy({ label });
    try {
      await job();
    } catch {
      setNote(L('ହେଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'नहीं हो पाया। फिर से कोशिश करें।', 'That did not work. Please try again.'));
    } finally {
      setBusy(null);
    }
  };
  const sharePhoto = (guest: string) => run(L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Making the card…'), () => sharePageImage(inv, 'cover', guest, photo, 'share'));
  const sharePdf = (guest: string) => run(L('୪ ପୃଷ୍ଠାର କାର୍ଡ ତିଆରି ହେଉଛି…', '4 पन्नों का कार्ड बन रहा है…', 'Making the 4-page card…'), () => shareVivahPdf(inv, guest, photo, 'share'));
  const shareVideo = async (guest: string) => {
    if (!canRecordVideo()) {
      setNote(L('ଏହି ଫୋନ୍‌ରେ ଭିଡିଓ ତିଆରି ହୋଇପାରିବ ନାହିଁ। ଫଟୋ କାର୍ଡ ବା PDF ପଠାନ୍ତୁ।', 'इस फ़ोन पर वीडियो नहीं बन सकता। फ़ोटो कार्ड या PDF भेजें।', 'This phone cannot make the video. Send the photo card or PDF.'));
      return;
    }
    stopLiveMusicPreview();
    setVideoPlaying(false);
    setPlayingTrack('');
    cancelRef.current = { cancelled: false };
    const label = L('ଭିଡିଓ ତିଆରି ହେଉଛି…', 'वीडियो बन रहा है…', 'Making the video…');
    setNote('');
    setBusy({ label, pct: 0 });
    try {
      const out = await recordVivahVideo(inv, guest, photo, (pct) => setBusy({ label, pct }), cancelRef.current);
      if (out) await shareVivahVideo(inv, guest, out, 'share');
      else if (!cancelRef.current.cancelled) setNote(L('ଭିଡିଓ ତିଆରି ହେଲା ନାହିଁ।', 'वीडियो नहीं बन पाया।', 'The video could not be made.'));
    } catch {
      setNote(L('ଭିଡିଓ ତିଆରି ହେଲା ନାହିଁ।', 'वीडियो नहीं बन पाया।', 'The video could not be made.'));
    } finally {
      setBusy(null);
    }
  };
  const saveAll = () =>
    run(L('ସବୁ କାର୍ଡ ସେଭ୍ ହେଉଛି…', 'सभी कार्ड सेव हो रहे हैं…', 'Saving all cards…'), async () => {
      const list = inv.guests.length ? inv.guests : [''];
      for (let i = 0; i < list.length; i++) {
        setBusy({ label: L('ସବୁ କାର୍ଡ ସେଭ୍ ହେଉଛି…', 'सभी कार्ड सेव हो रहे हैं…', 'Saving all cards…'), pct: Math.round((i / list.length) * 100) });
        await sharePageImage(inv, 'cover', list[i], photo, 'save');
      }
    });

  const addGuest = () => {
    const names = guestDraft
      .split(/[\n,]/)
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean);
    if (!names.length) return;
    setInv((v) => ({ ...v, guests: [...v.guests, ...names.filter((n) => !v.guests.includes(n))].slice(0, MAX_GUESTS) }));
    setGuestView(names[0]);
    setGuestDraft('');
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    const url = await shrinkPhoto(file);
    if (!url) return;
    setPhotoUrl(url);
    savePhoto(url);
  };

  const looks = looksFor(place.stateEn);
  const cardLang = inv.lang;
  const placeName = place.name[language];

  // ── The card window (always on top) ──
  const preview = (
    <div data-testid="vivah-preview" className="sticky top-0 z-10 -mx-3 -mt-3 space-y-2 border-b border-dj-line bg-dj-bg px-3 pb-2 pt-3">
      <div className="flex items-start justify-center gap-2">
        <div className="relative">
          {mode === 'card' ? (
            <PageCanvas
              inv={inv}
              page={page}
              guest={guestView}
              photo={photo}
              width={540}
              testId="vivah-preview-card"
              className="block h-[min(28vh,15rem)] w-auto rounded-xl shadow-md"
            />
          ) : (
            <canvas
              ref={videoRef}
              width={VIDEO_W / 2}
              height={VIDEO_H / 2}
              data-testid="vivah-preview-video"
              aria-hidden="true"
              className="block h-[min(28vh,15rem)] w-auto rounded-xl shadow-md"
            />
          )}
          {mode === 'video' && (
            <button
              type="button"
              data-testid="vivah-video-play"
              onClick={toggleVideo}
              aria-label={videoPlaying ? L('ରୋକନ୍ତୁ', 'रोकें', 'Pause') : L('ଭିଡିଓ ଦେଖନ୍ତୁ', 'वीडियो देखें', 'Play the video')}
              className="absolute inset-x-0 bottom-2 mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-dj-accent text-dj-on-accent shadow cursor-pointer"
            >
              {videoPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1" role="group" aria-label={L('ପୃଷ୍ଠା', 'पन्ना', 'Page')}>
        {VIVAH_PAGES.map((p) => (
          <button
            key={p}
            type="button"
            data-testid={`vivah-page-${p}`}
            aria-pressed={mode === 'card' && page === p}
            onClick={() => {
              setMode('card');
              setVideoPlaying(false);
              stopLiveMusicPreview();
              setPage(p);
            }}
            className={`inline-flex min-h-[2.75rem] shrink-0 items-center rounded-full border px-3 text-sm font-semibold cursor-pointer ${
              mode === 'card' && page === p ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'
            }`}
          >
            {PAGE_NAME[p]}
          </button>
        ))}
        <button
          type="button"
          data-testid="vivah-page-video"
          aria-pressed={mode === 'video'}
          onClick={() => setMode('video')}
          className={`inline-flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
            mode === 'video' ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'
          }`}
        >
          <Video className="h-4 w-4" aria-hidden="true" />
          {L('ଭିଡିଓ', 'वीडियो', 'Video')}
        </button>
      </div>
    </div>
  );

  const stepBar = (
    <ol className="grid grid-cols-4 gap-1" aria-label={L('ପାହାଚ', 'चरण', 'Steps')}>
      {STEPS.map((s) => {
        const reachable = s <= step || missingFor(inv, 2).length === 0 || (s === 2 && missingFor(inv, 1).length === 0);
        return (
          <li key={s}>
            <button
              type="button"
              data-testid={`vivah-step-${s}`}
              aria-current={s === step ? 'step' : undefined}
              disabled={!reachable}
              onClick={() => setStep(s)}
              className={`flex min-h-[2.75rem] w-full flex-col items-center justify-center rounded-2xl px-1 text-[0.75rem] font-semibold leading-tight cursor-pointer disabled:cursor-default disabled:opacity-50 ${
                s === step ? 'bg-dj-accent text-dj-on-accent' : s < step ? 'bg-dj-surface-2 text-dj-text' : 'border border-dj-line text-dj-muted'
              }`}
            >
              <span className="text-[0.6875rem] opacity-80">{s < step ? <Check className="inline h-3.5 w-3.5" aria-hidden="true" /> : s}</span>
              <span className="truncate">{STEP_NAME[s]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  // ── Step 1: who ──
  const stepWho = (
    <section data-testid="vivah-step-who" className="space-y-3">
      <div className={cardClass}>
        <Chips
          items={OCCASIONS.map((o) => ({ id: o.id, label: pick(o.label, language) }))}
          value={inv.occasion}
          onChange={(id) => set('occasion', id)}
          label={L('ଅବସର', 'अवसर', 'Occasion')}
          testId="vivah-occasion"
          scroll
        />
      </div>
      <div className={`${cardClass} space-y-3`}>
        <Field label={L('ବରଙ୍କ ନାମ', 'वर का नाम', "Groom's name")}>
          <input data-testid="vivah-groom" className={inputClass} value={inv.groom} maxLength={60} onChange={(e) => set('groom', e.target.value)} placeholder={L('ଯେପରି: ସୌମ୍ୟ', 'जैसे: राहुल', 'e.g. Rahul')} />
        </Field>
        <Field label={L('କନ୍ୟାଙ୍କ ନାମ', 'वधू का नाम', "Bride's name")}>
          <input data-testid="vivah-bride" className={inputClass} value={inv.bride} maxLength={60} onChange={(e) => set('bride', e.target.value)} placeholder={L('ଯେପରି: ପ୍ରିୟଙ୍କା', 'जैसे: अंजलि', 'e.g. Anjali')} />
        </Field>
        <Field label={L('ବରଙ୍କ ପିତାମାତା', 'वर के माता-पिता', "Groom's parents")}>
          <input data-testid="vivah-groom-parents" className={inputClass} value={inv.groomParents} maxLength={120} onChange={(e) => set('groomParents', e.target.value)} />
        </Field>
        <Field label={L('କନ୍ୟାଙ୍କ ପିତାମାତା', 'वधू के माता-पिता', "Bride's parents")}>
          <input data-testid="vivah-bride-parents" className={inputClass} value={inv.brideParents} maxLength={120} onChange={(e) => set('brideParents', e.target.value)} />
        </Field>
      </div>
      <div className={`${cardClass} space-y-3`}>
        <Field
          label={L('ବର ପକ୍ଷର ପରିବାର', 'वर पक्ष का परिवार', "Groom's family")}
          hint={L('ଗୋଟିଏ ଧାଡ଼ିରେ ଜଣେ (୧୨ ଯାଏଁ)', 'एक पंक्ति में एक नाम (12 तक)', 'One name a line (up to 12)')}
        >
          <textarea data-testid="vivah-groom-family" rows={3} className={inputClass} value={inv.groomFamily} maxLength={900} onChange={(e) => set('groomFamily', e.target.value)} />
        </Field>
        <Field label={L('କନ୍ୟା ପକ୍ଷର ପରିବାର', 'वधू पक्ष का परिवार', "Bride's family")}>
          <textarea data-testid="vivah-bride-family" rows={3} className={inputClass} value={inv.brideFamily} maxLength={900} onChange={(e) => set('brideFamily', e.target.value)} />
        </Field>
      </div>
      <div className={`${cardClass} flex flex-wrap items-center gap-2`}>
        <label className={`${rowButtonClass} flex-1`} data-testid="vivah-photo-pick">
          <Camera className="h-4 w-4" aria-hidden="true" />
          {photoUrl ? L('ଫଟୋ ବଦଳାନ୍ତୁ', 'फ़ोटो बदलें', 'Change photo') : L('ଦମ୍ପତିଙ୍କ ଫଟୋ (ଇଚ୍ଛାରେ)', 'जोड़े की फ़ोटो (चाहें तो)', 'Couple photo (optional)')}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </label>
        {photoUrl && (
          <button
            type="button"
            data-testid="vivah-photo-remove"
            onClick={() => {
              setPhotoUrl('');
              savePhoto('');
            }}
            className={rowButtonClass}
            aria-label={L('ଫଟୋ ହଟାନ୍ତୁ', 'फ़ोटो हटाएँ', 'Remove photo')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );

  // ── Step 2: when and where ──
  const dw = dateWords(inv.date, language);
  const stepWhen = (
    <section data-testid="vivah-step-when" className="space-y-3">
      <div className={`${cardClass} space-y-3`}>
        <Field label={L('ବିବାହ ତାରିଖ', 'विवाह की तारीख़', 'Wedding date')}>
          <input data-testid="vivah-date" type="date" className={inputClass} value={inv.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        {inv.date && (
          <div data-testid="vivah-day-check" className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-sm leading-snug">
            {dayCheck ? (
              <>
                <p data-testid="vivah-day-good" className="font-semibold text-dj-good">
                  {L(
                    `${placeName}ରେ ଏହି ଦିନ ବିବାହ ମୁହୂର୍ତ୍ତ ଅଛି: ${clockWords(dayCheck.from, language)} ରୁ ${clockWords(dayCheck.to, language)}${dayCheck.endsNextDay ? ' (ପରଦିନ)' : ''}`,
                    `${placeName} में इस दिन विवाह मुहूर्त है: ${clockWords(dayCheck.from, language)} से ${clockWords(dayCheck.to, language)}${dayCheck.endsNextDay ? ' (अगले दिन)' : ''}`,
                    `This day has a wedding muhurta at ${placeName}: ${clockWords(dayCheck.from, language)} to ${clockWords(dayCheck.to, language)}${dayCheck.endsNextDay ? ' (next day)' : ''}`,
                  )}
                </p>
                <p className="mt-1 text-dj-muted">
                  {L('ଲଗ୍ନ ସମୟ ଆପଣଙ୍କ ପଣ୍ଡିତଙ୍କ ଠାରୁ ନିଅନ୍ତୁ।', 'लग्न का सही समय अपने पंडित जी से लें।', 'Take the exact Lagna time from your priest.')}
                </p>
              </>
            ) : (
              <>
                <p data-testid="vivah-day-none" className="font-semibold text-dj-bad">
                  {L(
                    `${placeName}ରେ ଏହି ଦିନ ପଞ୍ଜି ଅନୁସାରେ ବିବାହ ମୁହୂର୍ତ୍ତ ନାହିଁ।`,
                    `${placeName} में इस दिन पंचांग के अनुसार विवाह मुहूर्त नहीं है।`,
                    `By the Panchang, this day has no wedding muhurta at ${placeName}.`,
                  )}
                </p>
                <p className="mt-1 text-dj-muted">
                  {L('ଆପଣଙ୍କ ପଣ୍ଡିତ ଏହି ଦିନ ସ୍ଥିର କରିଥିଲେ ଏହାକୁ ରଖନ୍ତୁ।', 'अगर पंडित जी ने यही दिन तय किया है तो इसे ही रखें।', 'Keep it if your priest fixed this day.')}
                </p>
                {nextDays === null ? (
                  <button type="button" data-testid="vivah-next-days" onClick={findNextDays} className={`${rowButtonClass} mt-2 w-full`}>
                    {L('ପରବର୍ତ୍ତୀ ବିବାହ ଦିନ ଦେଖନ୍ତୁ', 'आगे के विवाह मुहूर्त देखें', 'Show the next wedding days')}
                  </button>
                ) : nextDays.length === 0 ? (
                  <p className="mt-2 text-dj-muted">{L('ଖୋଜୁଛି…', 'खोज रहे हैं…', 'Looking…')}</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5" data-testid="vivah-next-days-list">
                    {nextDays.map((d) => (
                      <button key={d} type="button" onClick={() => set('date', d)} className={rowButtonClass}>
                        {dateWords(d, language)?.short}, {dateWords(d, language)?.weekday}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <Field label={L('ଶୁଭ ଲଗ୍ନ ସମୟ (ଇଚ୍ଛାରେ)', 'शुभ लग्न का समय (चाहें तो)', 'Lagna time (optional)')}>
          <input data-testid="vivah-lagna" type="time" className={inputClass} value={inv.lagna} onChange={(e) => set('lagna', e.target.value)} />
        </Field>
      </div>

      <div className={`${cardClass} space-y-2`}>
        <h3 className="text-base font-semibold">{L('କାର୍ଯ୍ୟକ୍ରମ', 'कार्यक्रम', 'Ceremonies')}</h3>
        <div className="flex flex-wrap gap-1.5">
          {inv.rituals.map((r) => {
            const meta = RITUALS.find((m) => m.id === r.id)!;
            return (
              <button
                key={r.id}
                type="button"
                data-testid={`vivah-ritual-${r.id}`}
                aria-pressed={r.on}
                onClick={() => setRitual(r.id, { on: !r.on })}
                className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
                  r.on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.tone }} aria-hidden="true" />
                {pick(meta.label, language)}
              </button>
            );
          })}
        </div>
        {inv.rituals
          .filter((r) => r.on)
          .map((r) => {
            const auto = inv.date ? addDays(inv.date, RITUALS.find((m) => m.id === r.id)!.dayOffset) : '';
            return (
              <div key={r.id} data-testid={`vivah-ritual-row-${r.id}`} className="rounded-2xl border border-dj-line p-2.5">
                <div className="mb-1.5 text-sm font-semibold">{pick(RITUALS.find((m) => m.id === r.id)!.label, language)}</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label={L('ତାରିଖ', 'तारीख़', 'Date')}
                    className={inputClass}
                    value={r.date || auto}
                    onChange={(e) => setRitual(r.id, { date: e.target.value === auto ? '' : e.target.value })}
                  />
                  <input
                    type="time"
                    aria-label={L('ସମୟ', 'समय', 'Time')}
                    className={inputClass}
                    value={r.time || (r.id === 'phere' ? inv.lagna : '')}
                    onChange={(e) => setRitual(r.id, { time: e.target.value })}
                  />
                </div>
                <input
                  className={`${inputClass} mt-2`}
                  maxLength={80}
                  value={r.place}
                  onChange={(e) => setRitual(r.id, { place: e.target.value })}
                  placeholder={L('ସ୍ଥାନ (ଅଲଗା ହେଲେ)', 'जगह (अलग हो तो)', 'Place (if different)')}
                  aria-label={L('ସ୍ଥାନ', 'जगह', 'Place')}
                />
              </div>
            );
          })}
      </div>

      <div className={`${cardClass} space-y-3`}>
        <Field label={L('ବିବାହ ସ୍ଥଳ', 'विवाह स्थल', 'Venue')}>
          <input data-testid="vivah-venue" className={inputClass} value={inv.venue} maxLength={80} onChange={(e) => set('venue', e.target.value)} placeholder={L('ଭବନ / ମଣ୍ଡପ ନାମ', 'भवन / वाटिका का नाम', 'Hall or lawn name')} />
        </Field>
        <Field label={L('ଠିକଣା', 'पता', 'Address')}>
          <textarea data-testid="vivah-address" rows={2} className={inputClass} value={inv.address} maxLength={160} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <label className="flex min-h-[2.75rem] items-center gap-3 text-sm font-semibold">
          <input data-testid="vivah-map-qr" type="checkbox" className="h-5 w-5 accent-current" checked={inv.mapQr} onChange={(e) => set('mapQr', e.target.checked)} />
          {L('ସ୍ଥଳ ପୃଷ୍ଠାରେ ମାନଚିତ୍ର QR', 'स्थल वाले पन्ने पर नक्शे का QR', 'Map QR on the venue page')}
        </label>
        <Field label={L('ଯୋଗାଯୋଗ ନମ୍ବର (ଇଚ୍ଛାରେ)', 'संपर्क नंबर (चाहें तो)', 'Contact number (optional)')}>
          <input data-testid="vivah-phone" type="tel" inputMode="tel" className={inputClass} value={inv.phone} maxLength={20} onChange={(e) => set('phone', e.target.value)} />
        </Field>
      </div>
    </section>
  );

  // ── Step 3: design ──
  const selectedTrack = VIVAH_MUSIC.find((t) => t.id === inv.music) || VIVAH_MUSIC[0];
  const stepDesign = (
    <section data-testid="vivah-step-design" className="space-y-3">
      <div className={`${cardClass} space-y-2`}>
        <h3 className="text-base font-semibold">{L('ରୂପ', 'रूप', 'Look')}</h3>
        <div className="grid grid-cols-3 gap-2">
          {looks.map((look) => (
            <button
              key={look.id}
              type="button"
              data-testid={`vivah-look-${look.id}`}
              aria-pressed={inv.look === look.id}
              onClick={() => set('look', look.id)}
              className={`rounded-2xl border-2 p-1 text-center cursor-pointer ${inv.look === look.id ? 'border-dj-accent' : 'border-transparent'}`}
            >
              <PageCanvas inv={{ ...inv, look: look.id }} page="cover" guest="" photo={photo} width={216} className="block w-full rounded-lg" />
              <span className="mt-1 block text-[0.8125rem] font-semibold leading-tight">{pick(look.name, language)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={`${cardClass} space-y-2`}>
        <h3 className="text-base font-semibold">{L('କାର୍ଡର ଭାଷା', 'कार्ड की भाषा', 'Card language')}</h3>
        <Segments<Language>
          items={[
            { id: 'or', label: 'ଓଡ଼ିଆ' },
            { id: 'hi', label: 'हिंदी' },
            { id: 'en', label: 'English' },
          ]}
          value={cardLang}
          onChange={(id) => set('lang', id)}
          label={L('କାର୍ଡର ଭାଷା', 'कार्ड की भाषा', 'Card language')}
          testId="vivah-lang"
        />
        <p className="text-[0.8125rem] text-dj-muted">
          {L('ନାମ ଯେପରି ଲେଖିଛନ୍ତି ସେପରି ରହିବ।', 'नाम जैसे लिखे हैं वैसे ही रहेंगे।', 'Names stay as you typed them.')}
        </p>
      </div>
      <div className={`${cardClass} space-y-2`}>
        <h3 className="text-base font-semibold">{L('ଭିଡିଓ', 'वीडियो', 'Video')}</h3>
        <Segments<'15' | '30'>
          items={[
            { id: '15', label: L('୧୫ ସେକେଣ୍ଡ', '15 सेकंड', '15 seconds') },
            { id: '30', label: L('୩୦ ସେକେଣ୍ଡ', '30 सेकंड', '30 seconds') },
          ]}
          value={String(inv.videoSec) as '15' | '30'}
          onChange={(id) => set('videoSec', id === '30' ? 30 : 15)}
          label={L('ଭିଡିଓ ଲମ୍ବ', 'वीडियो की लंबाई', 'Video length')}
          testId="vivah-video-length"
        />
        <h4 className="pt-1 text-sm font-semibold">{L('ସଙ୍ଗୀତ', 'संगीत', 'Music')}</h4>
        <ul className="space-y-1.5" data-testid="vivah-music-list">
          {VIVAH_MUSIC.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <button
                type="button"
                data-testid={`vivah-music-${t.id}`}
                aria-pressed={inv.music === t.id}
                onClick={() => set('music', t.id)}
                className={`flex min-h-[2.75rem] flex-1 items-center gap-2 rounded-2xl border px-3 text-left text-sm cursor-pointer ${
                  inv.music === t.id ? 'border-dj-accent bg-dj-surface-2 font-semibold' : 'border-dj-line'
                }`}
              >
                {inv.music === t.id && <Check className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />}
                <span className="min-w-0 truncate">{t.name[language]}</span>
              </button>
              <button
                type="button"
                aria-label={playingTrack === t.id ? L('ରୋକନ୍ତୁ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
                onClick={() => {
                  if (playingTrack === t.id) {
                    stopLiveMusicPreview();
                    setPlayingTrack('');
                  } else {
                    setVideoPlaying(false);
                    startLiveMusicPreview(t.id);
                    setPlayingTrack(t.id);
                  }
                }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dj-line bg-dj-surface-2 cursor-pointer"
              >
                {playingTrack === t.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
        <p data-testid="vivah-music-note" className="text-[0.8125rem] leading-snug text-dj-muted break-words">
          {selectedTrack.credit
            ? `${selectedTrack.name.en} — ${musicCreditLine(selectedTrack.credit)} · ${L('ସମସ୍ତଙ୍କ ପାଇଁ ମାଗଣା', 'सबके लिए मुफ़्त', 'free for anyone to use')}`
            : `${selectedTrack.moodTag[language]} · ${L('ଦିବ୍ୟଜ୍ୟୋତିର ନିଜ ଧୁନ୍', 'दिव्यज्योति की अपनी धुन', "DivyaJyoti's own tune")}`}
        </p>
      </div>
    </section>
  );

  // ── Step 4: send ──
  const guestRow = (guest: string, key: string, testId: string) => (
    <li key={key} data-testid={testId} className="rounded-2xl border border-dj-line p-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setGuestView(guest)}
          aria-pressed={guestView === guest}
          className={`min-h-[2.75rem] min-w-0 flex-1 truncate rounded-xl px-2 text-left text-sm font-semibold cursor-pointer ${guestView === guest ? 'text-dj-accent' : ''}`}
        >
          {guest || L('ନାମ ବିନା (ସମସ୍ତଙ୍କ ପାଇଁ)', 'बिना नाम (सबके लिए)', 'Without a name (for everyone)')}
        </button>
        {guest && (
          <button
            type="button"
            aria-label={L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
            onClick={() => {
              setInv((v) => ({ ...v, guests: v.guests.filter((g) => g !== guest) }));
              if (guestView === guest) setGuestView('');
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-muted cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
        <button type="button" data-testid={`${testId}-photo`} disabled={!!busy} onClick={() => sharePhoto(guest)} className={rowButtonClass}>
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          {L('ଫଟୋ', 'फ़ोटो', 'Photo')}
        </button>
        <button type="button" data-testid={`${testId}-video`} disabled={!!busy} onClick={() => shareVideo(guest)} className={rowButtonClass}>
          <Video className="h-4 w-4" aria-hidden="true" />
          {L('ଭିଡିଓ', 'वीडियो', 'Video')}
        </button>
        <button type="button" data-testid={`${testId}-pdf`} disabled={!!busy} onClick={() => sharePdf(guest)} className={rowButtonClass}>
          <FileText className="h-4 w-4" aria-hidden="true" />
          PDF
        </button>
      </div>
    </li>
  );
  const stepSend = (
    <section data-testid="vivah-step-send" className="space-y-3">
      <div className={`${cardClass} space-y-2`}>
        <h3 className="text-base font-semibold">{L('ଅତିଥି', 'मेहमान', 'Guests')}</h3>
        <p className="text-[0.8125rem] leading-snug text-dj-muted">
          {L(
            'ପ୍ରତି ଅତିଥିଙ୍କ ନାମ କାର୍ଡ ଓ ଭିଡିଓରେ ଲେଖାଯିବ। କମା ଦେଇ ଅନେକ ନାମ ଏକାଥରେ ଲେଖିପାରିବେ।',
            'हर मेहमान का नाम कार्ड और वीडियो पर लिखा जाएगा। कॉमा लगाकर कई नाम एक साथ लिख सकते हैं।',
            "Each guest's name goes on their card and video. Type several names with commas.",
          )}
        </p>
        <div className="flex gap-2">
          <input
            data-testid="vivah-guest-input"
            className={inputClass}
            value={guestDraft}
            maxLength={600}
            onChange={(e) => setGuestDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addGuest();
            }}
            placeholder={L('ଯେପରି: ପଣ୍ଡା ପରିବାର', 'जैसे: शर्मा परिवार', 'e.g. Sharma family')}
            aria-label={L('ଅତିଥିଙ୍କ ନାମ', 'मेहमान का नाम', "Guest's name")}
          />
          <button
            type="button"
            data-testid="vivah-guest-add"
            onClick={addGuest}
            disabled={!guestDraft.trim() || inv.guests.length >= MAX_GUESTS}
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-2xl bg-dj-accent px-3 text-sm font-semibold text-dj-on-accent cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')}
          </button>
        </div>
        <ul className="space-y-2" data-testid="vivah-guest-list">
          {inv.guests.map((g, i) => guestRow(g, g, `vivah-guest-${i}`))}
          {guestRow('', '__all', 'vivah-guest-all')}
        </ul>
        {inv.guests.length > 1 && (
          <button type="button" data-testid="vivah-save-all" disabled={!!busy} onClick={saveAll} className={`${rowButtonClass} w-full`}>
            <Download className="h-4 w-4" aria-hidden="true" />
            {L(`ସବୁ ${inv.guests.length}ଟି ଫଟୋ କାର୍ଡ ସେଭ୍ କରନ୍ତୁ`, `सभी ${inv.guests.length} फ़ोटो कार्ड सेव करें`, `Save all ${inv.guests.length} photo cards`)}
          </button>
        )}
      </div>
    </section>
  );

  const footer = (
    <div className="space-y-1.5">
      {!canGoOn && (
        <p data-testid="vivah-missing" className="text-center text-[0.8125rem] text-dj-muted">
          {L('ଏବେ ଭରନ୍ତୁ: ', 'अभी भरें: ', 'Still needed: ')}
          {missing.map((m) => MISSING_WORD[m]).join(', ')}
        </p>
      )}
      <div className="flex gap-2">
        {step > 1 && (
          <button type="button" data-testid="vivah-back-step" onClick={() => setStep((s) => (s - 1) as Step)} className={`${rowButtonClass} px-4`}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {L('ପଛକୁ', 'पीछे', 'Back')}
          </button>
        )}
        {step < 4 ? (
          <button
            type="button"
            data-testid="vivah-next"
            disabled={!canGoOn}
            onClick={() => setStep((s) => (s + 1) as Step)}
            className="inline-flex min-h-[3rem] flex-1 items-center justify-center gap-1 rounded-2xl bg-dj-accent px-4 text-base font-bold text-dj-on-accent cursor-pointer disabled:opacity-50"
          >
            {L('ଆଗକୁ', 'आगे', 'Next')}
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            data-testid="vivah-done"
            onClick={onClose}
            className="inline-flex min-h-[3rem] flex-1 items-center justify-center gap-1 rounded-2xl bg-dj-accent px-4 text-base font-bold text-dj-on-accent cursor-pointer"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            {L('ହୋଇଗଲା', 'हो गया', 'Done')}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <DetailScreen
      language={language}
      zClass="z-[10040]"
      title={L('ବିବାହ ନିମନ୍ତ୍ରଣ', 'विवाह निमंत्रण', 'Wedding invitation')}
      subtitle={`${step}/4 · ${STEP_NAME[step]}${dw ? ` · ${dw.short}` : ''}`}
      onClose={() => {
        cancelRef.current.cancelled = true;
        stopLiveMusicPreview();
        onClose();
      }}
      testId="vivah-studio"
      footer={footer}
    >
      {preview}
      {stepBar}
      {step === 1 && stepWho}
      {step === 2 && stepWhen}
      {step === 3 && stepDesign}
      {step === 4 && stepSend}
      {note && (
        <p role="status" data-testid="vivah-note" className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-sm">
          {note}
        </p>
      )}
      {busy && (
        <div role="status" data-testid="vivah-busy" className="fixed inset-x-0 bottom-0 z-[10040] border-t border-dj-line bg-dj-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{busy.label}</div>
              {busy.pct !== undefined && (
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-dj-surface-2">
                  <div className="h-full bg-dj-accent" style={{ width: `${busy.pct}%` }} />
                </div>
              )}
            </div>
            {busy.pct !== undefined && (
              <button
                type="button"
                data-testid="vivah-busy-cancel"
                onClick={() => {
                  cancelRef.current.cancelled = true;
                }}
                className={rowButtonClass}
              >
                {L('ବାତିଲ୍', 'रद्द करें', 'Cancel')}
              </button>
            )}
          </div>
        </div>
      )}
    </DetailScreen>
  );
};

export default VivahInviteStudio;
