// Wedding card and video maker: 4 steps (who · when and where · design · send). The forms have the
// whole screen with a small live card in the bottom bar; the design step shows the card large.
// Everything is drawn on the phone (core/wedding/vivahArt.ts, vivahVideo.ts); nothing is sent
// anywhere until the family taps a button.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Download, FileText, Image as ImageIcon, Plus, Sparkles, Trash2, Video, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { DetailScreen } from '../ui/DetailScreen';
import { Chips, Segments, cardClass, rowButtonClass } from '../calendar/calendarUi';
import { dailyPlace } from '../../core/daily/dailyCommon';
import { getSavedUserLocation } from '../../core/geo/mobileLocationService';
import { peekVivahStudioStart, takeVivahStudioStart } from '../../core/ui/vivahStudio';
import {
  MAX_GUESTS,
  OCCASIONS,
  RITUALS,
  addDays,
  applyStart,
  cardForNewCouple,
  clockWords,
  dateWords,
  digits,
  isOtherCouple,
  loadInvite,
  loadPhoto,
  missingFor,
  pick,
  saveInvite,
  savePhoto,
  type VivahInvite,
  type VivahRitual,
} from '../../core/wedding/vivahInvite';
import { firstLookFor } from '../../core/wedding/vivahLooks';
import type { PhotoImage } from '../../core/wedding/vivahArt';
import { MOVING_SEC, dropVideoPictures } from '../../core/wedding/vivahVideo';
import {
  canRecordVideo,
  cardFonts,
  loadImage,
  nextVivahDays,
  recordMovingCard,
  recordVivahVideo,
  sharePageImage,
  shareVivahPdf,
  shareVivahVideo,
  shrinkPhoto,
  vivahMuhurtaOn,
  type VivahClip,
} from '../../core/wedding/vivahExport';
import { stopLiveMusicPreview } from '../../core/social/royalMusicStudio';
import { PageCanvas, VivahStage, VivahViewer, type VivahView } from './VivahPreview';
import { VivahDesignStep } from './VivahDesignStep';
import { VivahLockSheet, type VivahLocked } from './VivahLockSheet';
import { adDocKey, entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { weddingKey } from '../../core/commerce/passes';

type Step = 1 | 2 | 3 | 4;
const STEPS: Step[] = [1, 2, 3, 4];

const inputClass =
  'w-full min-h-[2.75rem] rounded-2xl border border-dj-line bg-dj-surface-2 px-3 py-2 text-base text-dj-text placeholder:text-dj-muted focus:border-dj-accent focus:outline-none';

const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block space-y-1">
    <span className="block text-sm font-semibold">{label}</span>
    {children}
    {hint && <span className="block text-[0.8125rem] leading-snug text-dj-muted">{hint}</span>}
  </label>
);

export const VivahInviteStudio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language } = useI18n();
  const L = useCallback((or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en), [language]);
  const place = useMemo(() => dailyPlace(), []);
  const [inv, setInv] = useState<VivahInvite>(() => {
    const saved = loadInvite(language);
    const fresh = !saved.groom && !saved.bride && !saved.date && !saved.venue;
    // The look of the user's own state comes first; with no city chosen yet, the all-India one.
    const base = fresh ? { ...saved, look: getSavedUserLocation() ? firstLookFor(place.stateEn) : 'jharokha' as const } : saved;
    return applyStart(base, peekVivahStudioStart());
  });
  // Opened for another couple while the last one's card is filled in: ask, never mix the two families.
  const [other, setOther] = useState(() => {
    const start = peekVivahStudioStart();
    const saved = loadInvite(language);
    return isOtherCouple(saved, start) ? { start, saved } : null;
  });
  useEffect(() => void takeVivahStudioStart(), []);
  const [photoUrl, setPhotoUrl] = useState<string>(() => loadPhoto());
  const [photo, setPhoto] = useState<PhotoImage>(null);
  const [step, setStep] = useState<Step>(1);
  const [view, setView] = useState<VivahView>('cover');
  const [viewer, setViewer] = useState(false);
  const [sendMode, setSendMode] = useState<'share' | 'save'>('share');
  const [fonts, setFonts] = useState(0);
  const topRef = useRef<HTMLDivElement | null>(null);
  const [guestView, setGuestView] = useState('');
  const [guestDraft, setGuestDraft] = useState('');
  const [busy, setBusy] = useState<{ label: string; pct?: number } | null>(null);
  const [note, setNote] = useState('');
  const cancelRef = useRef<{ cancelled: boolean }>({ cancelled: false });

  // Keep the draft on the phone as the family types.
  useEffect(() => {
    if (other) return;
    const id = setTimeout(() => saveInvite(inv), 300);
    return () => clearTimeout(id);
  }, [inv, other]);
  useEffect(() => {
    let live = true;
    loadImage(photoUrl).then((img) => live && setPhoto(img));
    return () => {
      live = false;
    };
  }, [photoUrl]);
  useEffect(
    () => () => {
      stopLiveMusicPreview();
      dropVideoPictures();
    },
    [],
  );
  // The card is drawn again once its letters have arrived.
  useEffect(() => {
    let live = true;
    const id = setTimeout(() => cardFonts(inv).then(() => live && setFonts((n) => n + 1)), 250);
    return () => {
      live = false;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv.nameStyle, inv.lang, inv.groom, inv.bride]);
  // Every step starts at its top.
  useEffect(() => {
    topRef.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0 });
  }, [step]);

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

  // ── Wedding day check at the top-bar place ──
  const dayCheck = useMemo(() => (inv.date ? vivahMuhurtaOn(inv.date, place.lat, place.lon) : null), [inv.date, place]);
  const [nextDays, setNextDays] = useState<string[] | null>(null);
  useEffect(() => setNextDays(null), [inv.date]);
  const findNextDays = async () => {
    setNextDays([]);
    const from = inv.date || new Date().toISOString().slice(0, 10);
    setNextDays(await nextVivahDays(addDays(from, 1), place.lat, place.lon, 4));
  };

  // ── What an ad or a pass opens (docs/plans-list.md): making and looking is free ──
  useCommerce();
  const wedding = weddingKey(inv.groom, inv.bride, inv.date);
  const [locked, setLocked] = useState<VivahLocked | null>(null);
  const cardAdKey = (guest: string) => adDocKey('wedding_card', `${wedding}|${guest}`);
  /** True when it may go out now; otherwise the ways to open it are shown. */
  const mayGive = (what: VivahLocked['what'], guest: string, again: () => void): boolean => {
    const by = what === 'photo' || what === 'all' ? 'card' : what === 'pdf' ? 'pdf' : 'video';
    if (entitlementService.getWeddingInviteAccess(by, wedding).allowed) return true;
    // A card opened with an ad may be sent again for a day; so may the clip that was already counted
    if (what === 'photo' && entitlementService.hasRewardedPass(cardAdKey(guest))) return true;
    setLocked({ what, passKey: cardAdKey(guest), again });
    return false;
  };
  const cardGiven = () => entitlementService.takeFromPasses({ of: 'card', wedding });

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
  const markSent = (guest: string) => guest && setInv((v) => (v.sent.includes(guest) ? v : { ...v, sent: [...v.sent, guest] }));
  /** Photo card or PDF: made at once, then handed to the phone's apps (or kept on the phone). */
  const giveStill = (guest: string, kind: 'photo' | 'pdf') => {
    if (!mayGive(kind, guest, () => giveStill(guest, kind))) return;
    void run(kind === 'photo' ? L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Making the card…') : L('୪ ପୃଷ୍ଠାର କାର୍ଡ ତିଆରି ହେଉଛି…', '4 पन्नों का कार्ड बन रहा है…', 'Making the 4-page card…'), async () => {
      const done = await (kind === 'photo' ? sharePageImage(inv, 'cover', guest, photo, sendMode) : shareVivahPdf(inv, guest, photo, sendMode));
      if (done) cardGiven();
      if (done && sendMode === 'share') markSent(guest);
    });
  };
  /** The clip made last, so sending it to a second app does not make it again. */
  const lastClip = useRef<{ key: string; clip: VivahClip; counted?: boolean } | null>(null);
  const giveClip = async (guest: string, kind: 'moving' | 'video') => {
    if (!canRecordVideo()) {
      setNote(L('ଏହି ଫୋନ୍‌ରେ ଭିଡିଓ ତିଆରି ହୋଇପାରିବ ନାହିଁ। ଫଟୋ କାର୍ଡ ବା PDF ପଠାନ୍ତୁ।', 'इस फ़ोन पर वीडियो नहीं बन सकता। फ़ोटो कार्ड या PDF भेजें।', 'This phone cannot make the video. Send the photo card or PDF.'));
      return;
    }
    const key = JSON.stringify([kind, guest, photoUrl.length, { ...inv, guests: 0, sent: 0 }]);
    if (!(lastClip.current?.key === key && lastClip.current.counted) && !mayGive(kind, guest, () => void giveClip(guest, kind))) return;
    stopLiveMusicPreview();
    setView('cover');
    cancelRef.current = { cancelled: false };
    const sec = kind === 'video' ? inv.videoSec : MOVING_SEC;
    const label = L(`ତିଆରି ହେଉଛି (ପ୍ରାୟ ${digits(sec, 'or')} ସେକେଣ୍ଡ)। ଆପ୍ ଖୋଲା ରଖନ୍ତୁ।`, `बन रहा है (लगभग ${digits(sec, 'hi')} सेकंड)। ऐप खुला रखें।`, `Being made (about ${sec} seconds). Keep the app open.`);
    const failed = L('ଭିଡିଓ ତିଆରି ହେଲା ନାହିଁ।', 'वीडियो नहीं बन पाया।', 'The video could not be made.');
    setNote('');
    try {
      let clip = lastClip.current?.key === key ? lastClip.current.clip : null;
      if (!clip) {
        setBusy({ label, pct: 0 });
        const make = kind === 'video' ? recordVivahVideo : recordMovingCard;
        clip = await make(inv, guest, photo, (pct) => setBusy({ label, pct }), cancelRef.current);
        setBusy(null);
        if (clip) lastClip.current = { key, clip };
      }
      if (!clip) {
        if (!cancelRef.current.cancelled) setNote(failed);
      } else if (await shareVivahVideo(inv, guest, clip, sendMode)) {
        if (lastClip.current && !lastClip.current.counted) {
          entitlementService.takeFromPasses({ of: 'video', wedding });
          lastClip.current.counted = true;
        }
        if (sendMode === 'share') markSent(guest);
      }
    } catch {
      setNote(failed);
    } finally {
      setBusy(null);
    }
  };
  const saveAll = () => {
    if (!mayGive('all', '', saveAll)) return;
    void run(L('ସବୁ କାର୍ଡ ସେଭ୍ ହେଉଛି…', 'सभी कार्ड सेव हो रहे हैं…', 'Saving all cards…'), async () => {
      cancelRef.current = { cancelled: false };
      const list = inv.guests;
      for (let i = 0; i < list.length && !cancelRef.current.cancelled; i++) {
        setBusy({ label: L('ସବୁ କାର୍ଡ ସେଭ୍ ହେଉଛି…', 'सभी कार्ड सेव हो रहे हैं…', 'Saving all cards…'), pct: Math.round((i / list.length) * 100) });
        await sharePageImage(inv, 'cover', list[i], photo, 'save');
      }
      cardGiven();
    });
  };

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

  const placeName = place.name[language];

  const otherCouple = other && (
    <section data-testid="vivah-other-couple" className="space-y-3 rounded-3xl border border-dj-line bg-dj-surface p-4 text-dj-text">
      <h3 className="text-base font-bold">{L('ଏହା ନୂଆ ଯୋଡ଼ିର କାର୍ଡ କି?', 'क्या यह नई जोड़ी का कार्ड है?', 'Is this card for a new couple?')}</h3>
      <p className="text-sm text-dj-muted">
        {L(
          `ଫୋନରେ ${other.saved.groom} ଓ ${other.saved.bride} ଙ୍କ କାର୍ଡ ରହିଛି (ପରିବାର, ସ୍ଥଳ, ଅତିଥି)।`,
          `फ़ोन में ${other.saved.groom} और ${other.saved.bride} का कार्ड भरा हुआ है (परिवार, स्थल, मेहमान)।`,
          `The card of ${other.saved.groom} and ${other.saved.bride} is on this phone (family, venue, guests).`,
        )}
      </p>
      <button
        type="button"
        data-testid="vivah-other-new"
        onClick={() => {
          setInv(cardForNewCouple(other.saved, other.start));
          setPhotoUrl('');
          savePhoto('');
          setOther(null);
        }}
        className="min-h-[3rem] w-full rounded-2xl bg-dj-accent px-4 py-2 text-left text-sm font-bold text-dj-on-accent"
      >
        {L('ହଁ, ନୂଆ ଯୋଡ଼ି', 'हाँ, नई जोड़ी', 'Yes, a new couple')}
        <span className="block text-[0.8125rem] font-medium">{L('ପୁରୁଣା ପରିବାର, ସ୍ଥଳ, ଅତିଥି ଓ ଫଟୋ ହଟିଯିବ', 'पुराना परिवार, स्थल, मेहमान और फ़ोटो हट जाएँगे', 'The old family, venue, guests and photo are removed')}</span>
      </button>
      <button type="button" data-testid="vivah-other-same" onClick={() => setOther(null)} className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-4 py-2 text-left text-sm font-bold">
        {L('ନା, ସେହି ଯୋଡ଼ି', 'नहीं, वही जोड़ी', 'No, the same couple')}
        <span className="block text-[0.8125rem] font-medium text-dj-muted">{L('କେବଳ ନାମ ବଦଳିବ, ବାକି ସବୁ ରହିବ', 'सिर्फ़ नाम बदलेंगे, बाकी सब रहेगा', 'Only the names change, everything else stays')}</span>
      </button>
      <button
        type="button"
        data-testid="vivah-other-old"
        onClick={() => {
          setInv(other.saved);
          setOther(null);
        }}
        className="min-h-[2.75rem] w-full text-sm font-semibold text-dj-accent"
      >
        {L('ପୁରୁଣା କାର୍ଡ ହିଁ ଖୋଲନ୍ତୁ', 'पुराना कार्ड ही खोलें', 'Open the old card as it was')}
      </button>
    </section>
  );

  const stage = { language, inv, guest: guestView, photo, fonts, view, onView: setView };
  /** Small live card in the bottom bar: the form keeps the whole screen, a tap shows the card large. */
  const mini = (
    <button
      type="button"
      data-testid="vivah-preview"
      onClick={() => setViewer(true)}
      aria-label={L('କାର୍ଡ ଦେଖନ୍ତୁ', 'कार्ड देखें', 'See the card')}
      className="flex shrink-0 items-center gap-2 rounded-xl border border-dj-line bg-dj-surface-2 p-1 pr-2 cursor-pointer active:scale-95"
    >
      <PageCanvas inv={inv} page="cover" guest={guestView} photo={photo} fonts={fonts} width={120} delay={220} className="block h-[3.25rem] w-auto rounded-md" />
      <span className="text-left text-[0.75rem] font-semibold leading-tight">{L('କାର୍ଡ\nଦେଖନ୍ତୁ', 'कार्ड\nदेखें', 'See\ncard')
        .split('\n')
        .map((w) => (
          <span key={w} className="block">{w}</span>
        ))}</span>
    </button>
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
              <span className="text-[0.6875rem] opacity-80">{s < step ? <Check className="inline h-3.5 w-3.5" aria-hidden="true" /> : digits(s, language)}</span>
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
          hint={L('ଗୋଟିଏ ଧାଡ଼ିରେ ଜଣେ (୧୨ ଯାଏଁ)', 'एक पंक्ति में एक नाम (१२ तक)', 'One name a line (up to 12)')}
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

  // ── Step 4: send ──
  const guestRow = (guest: string, key: string, testId: string) => (
    <li key={key} data-testid={testId} className="rounded-2xl border border-dj-line p-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid={`${testId}-see`}
          onClick={() => {
            setGuestView(guest);
            setView('cover');
            setViewer(true);
          }}
          aria-pressed={guestView === guest}
          className={`min-h-[2.75rem] min-w-0 flex-1 truncate rounded-xl px-2 text-left text-sm font-semibold cursor-pointer ${guestView === guest ? 'text-dj-accent' : ''}`}
        >
          {guest || L('ନାମ ବିନା (ସମସ୍ତଙ୍କ ପାଇଁ)', 'बिना नाम (सबके लिए)', 'Without a name (for everyone)')}
        </button>
        {guest && inv.sent.includes(guest) && (
          <span data-testid={`${testId}-sent`} className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-dj-good">
            <Check className="h-4 w-4" aria-hidden="true" />
            {L('ପଠାଗଲା', 'भेजा', 'Sent')}
          </span>
        )}
        {guest && (
          <button
            type="button"
            aria-label={L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
            onClick={() => {
              setInv((v) => ({ ...v, guests: v.guests.filter((g) => g !== guest), sent: v.sent.filter((g) => g !== guest) }));
              if (guestView === guest) setGuestView('');
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-muted cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <button type="button" data-testid={`${testId}-photo`} disabled={!!busy} onClick={() => giveStill(guest, 'photo')} className={rowButtonClass}>
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          {L('ଫଟୋ', 'फ़ोटो', 'Photo')}
        </button>
        <button type="button" data-testid={`${testId}-moving`} disabled={!!busy} onClick={() => giveClip(guest, 'moving')} className={rowButtonClass}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {L('ଚଳନ୍ତା କାର୍ଡ', 'चलता कार्ड', 'Moving card')}
        </button>
        <button type="button" data-testid={`${testId}-video`} disabled={!!busy} onClick={() => giveClip(guest, 'video')} className={rowButtonClass}>
          <Video className="h-4 w-4" aria-hidden="true" />
          {L('ଭିଡିଓ', 'वीडियो', 'Video')}
        </button>
        <button type="button" data-testid={`${testId}-pdf`} disabled={!!busy} onClick={() => giveStill(guest, 'pdf')} className={rowButtonClass}>
          <FileText className="h-4 w-4" aria-hidden="true" />
          PDF
        </button>
      </div>
    </li>
  );
  const stepSend = (
    <section data-testid="vivah-step-send" className="space-y-3">
      <div className={`${cardClass} space-y-2`}>
        <Segments<'share' | 'save'>
          items={[
            { id: 'share', label: L('ପଠାନ୍ତୁ', 'भेजें', 'Send') },
            { id: 'save', label: L('ଫୋନରେ ସେଭ୍', 'फ़ोन में सेव करें', 'Save on phone') },
          ]}
          value={sendMode}
          onChange={setSendMode}
          label={L('ବଟନ୍ କଣ କରିବ', 'बटन क्या करे', 'What the buttons do')}
          testId="vivah-send-mode"
        />
        <p className="text-[0.8125rem] leading-snug text-dj-muted">
          {sendMode === 'share'
            ? L('ଫୋନର ସବୁ ଆପ୍ ଦେଖାଯିବ; ତାରିଖ, ସ୍ଥଳ ଓ ରାସ୍ତା ଲେଖା ସନ୍ଦେଶ ସାଥିରେ ଯିବ।', 'फ़ोन के सारे ऐप दिखेंगे; तारीख़, स्थल और रास्ते वाला संदेश साथ जाएगा।', 'All your apps are shown; a message with the date, venue and directions goes along.')
            : L('ଫାଇଲ୍ କେବଳ ଆପଣଙ୍କ ଫୋନରେ ରହିବ।', 'फ़ाइल सिर्फ़ आपके फ़ोन में रहेगी।', 'The file stays on your phone only.')}
        </p>
        <h3 className="flex items-baseline justify-between gap-2 text-base font-semibold">
          {L('ଅତିଥି', 'मेहमान', 'Guests')}
          {inv.guests.length > 0 && (
            <span data-testid="vivah-sent-count" className="text-[0.8125rem] font-normal text-dj-muted">
              {L(`${digits(inv.guests.length, 'or')} ଜଣରୁ ${digits(inv.sent.length, 'or')} ଜଣଙ୍କୁ ପଠାଗଲା`, `${digits(inv.guests.length, 'hi')} में से ${digits(inv.sent.length, 'hi')} को भेजा`, `${inv.sent.length} of ${inv.guests.length} sent`)}
            </span>
          )}
        </h3>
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
            {L(`ସବୁ ${digits(inv.guests.length, 'or')}ଟି ଫଟୋ କାର୍ଡ ସେଭ୍ କରନ୍ତୁ`, `सभी ${digits(inv.guests.length, 'hi')} फ़ोटो कार्ड सेव करें`, `Save all ${inv.guests.length} photo cards`)}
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
      <div className="flex items-stretch gap-2">
        {step !== 3 && mini}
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
      subtitle={other ? undefined : `${digits(step, language)}/${digits(4, language)} · ${STEP_NAME[step]}${dw ? ` · ${dw.short}` : ''}`}
      onClose={() => {
        cancelRef.current.cancelled = true;
        stopLiveMusicPreview();
        onClose();
      }}
      testId="vivah-studio"
      footer={other ? undefined : footer}
    >
      {other ? (
        otherCouple
      ) : (
        <>
      <div ref={topRef}>{stepBar}</div>
      {step === 3 && <VivahStage {...stage} size={view === 'video' ? 'h-[min(46dvh,30rem)]' : 'h-[min(40dvh,26rem)]'} onOpen={() => setViewer(true)} />}
      {step === 1 && stepWho}
      {step === 2 && stepWhen}
      {step === 3 && (
        <VivahDesignStep language={language} inv={inv} set={set} photo={photo} hasPhoto={Boolean(photoUrl)} fonts={fonts} stateEn={place.stateEn} onPickPhoto={pickPhoto} onView={setView} />
      )}
      {step === 4 && stepSend}
      {note && (
        <p role="status" data-testid="vivah-note" className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-sm">
          {note}
        </p>
      )}
      <VivahViewer {...stage} open={viewer} onClose={() => setViewer(false)} />
      <VivahLockSheet language={language} locked={locked} onClose={() => setLocked(null)} />
        </>
      )}
      {busy && (
        <div role="status" data-testid="vivah-busy" className="fixed inset-x-0 bottom-0 z-[10055] border-t border-dj-line bg-dj-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg">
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
