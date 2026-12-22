// Step 3 of the wedding card maker: look and colour, letters and language, video, music. One small
// part is open at a time, so the card above stays in sight while it changes.
import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Pause, Play } from 'lucide-react';
import { Chips, Segments, cardClass, rowButtonClass } from '../calendar/calendarUi';
import { pick, VIDEO_LENGTHS, type VideoLength, type VivahEffect, type VivahInvite, type VivahNameStyle, type VivahTone } from '../../core/wedding/vivahInvite';
import { lookOf, looksFor } from '../../core/wedding/vivahLooks';
import { nameFont } from '../../core/wedding/vivahDecor';
import type { PhotoImage } from '../../core/wedding/vivahArt';
import {
  ORIGINAL_MUSIC_TRACKS,
  ROYAL_MUSIC_TRACKS,
  musicCreditLine,
  startLiveMusicPreview,
  stopLiveMusicPreview,
  type RoyalMusicTrack,
} from '../../core/social/royalMusicStudio';
import type { Language } from '../../localization/i18n';
import { PageCanvas, type VivahView } from './VivahPreview';
import { VivahFormatPicker } from './VivahFormatPicker';

/** Tunes that suit a wedding, by mood (recorded ones with their proved free source in royalMusicStudio.ts). */
export const VIVAH_MOODS: readonly { id: 'shubh' | 'prem' | 'utsav' | 'shahi'; label: { or: string; hi: string; en: string }; tracks: readonly string[] }[] = [
  { id: 'shubh', label: { or: 'ଶୁଭ', hi: 'शुभ', en: 'Auspicious' }, tracks: ['dj_orig_mangal_shehnai', 'dj_orig_prabhat_bansuri', 'dj_orig_deep_aarti', 'bhk_auspicious_flutes'] },
  { id: 'prem', label: { or: 'ପ୍ରେମ', hi: 'प्रेम', en: 'Romantic' }, tracks: ['dj_orig_prem_sandhya', 'rom_hold_love', 'rom_sincere_love', 'rom_dream_pop', 'rom_inspiration'] },
  { id: 'utsav', label: { or: 'ଉତ୍ସବ', hi: 'उत्सव', en: 'Festive' }, tracks: ['dj_orig_janmotsav', 'wed_bollywood_groove', 'wed_breaking_bollywood'] },
  { id: 'shahi', label: { or: 'ରାଜକୀୟ', hi: 'शाही', en: 'Royal' }, tracks: ['wed_royal_coupling', 'wed_waltz_naseem', 'wed_nomadic_sunset', 'dj_orig_shiv_dhyan'] },
];
const trackOf = (id: string): RoyalMusicTrack | undefined => [...ORIGINAL_MUSIC_TRACKS, ...ROYAL_MUSIC_TRACKS].find((t) => t.id === id);

interface Props {
  language: Language;
  inv: VivahInvite;
  set: <K extends keyof VivahInvite>(key: K, value: VivahInvite[K]) => void;
  photo: PhotoImage;
  hasPhoto: boolean;
  fonts: number;
  stateEn: string;
  onPickPhoto: (file: File | undefined) => void;
  /** Shows the part of the card that is being changed. */
  onView: (v: VivahView) => void;
}

type Tab = 'look' | 'letters' | 'video' | 'music';

export const VivahDesignStep: React.FC<Props> = ({ language, inv, set, photo, hasPhoto, fonts, stateEn, onPickPhoto, onView }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [tab, setTab] = useState<Tab>('look');
  const [mood, setMood] = useState<(typeof VIVAH_MOODS)[number]['id']>(() => VIVAH_MOODS.find((m) => m.tracks.includes(inv.music))?.id || 'shubh');
  const [playingTrack, setPlayingTrack] = useState('');
  const strip = useRef<HTMLDivElement | null>(null);
  useEffect(() => () => stopLiveMusicPreview(), []);
  useEffect(() => {
    const row = strip.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, [tab]);
  const looks = looksFor(stateEn);
  const current = lookOf(inv.look);
  const selectedTrack = trackOf(inv.music) || ORIGINAL_MUSIC_TRACKS[0];
  const openTab = (t: Tab) => {
    stopLiveMusicPreview();
    setPlayingTrack('');
    setTab(t);
    onView(t === 'video' ? 'video' : 'cover');
  };
  const EFFECTS: { id: VivahEffect; label: string }[] = [
    { id: 'petals', label: L('ଫୁଲ ପାଖୁଡ଼ା', 'फूलों की पंखुड़ी', 'Petals') },
    { id: 'dust', label: L('ସୁନା ତାରା', 'सुनहरे तारे', 'Gold stars') },
    { id: 'fireworks', label: L('ଆତସବାଜି', 'आतिशबाज़ी', 'Fireworks') },
    { id: 'none', label: L('ସାଦା', 'सादा', 'Plain') },
  ];
  const STYLES: { id: VivahNameStyle; label: string }[] = [
    { id: 'serif', label: L('ପାରମ୍ପରିକ', 'पारंपरिक', 'Classic') },
    { id: 'royal', label: L('ରାଜକୀୟ', 'शाही', 'Royal') },
    { id: 'soft', label: L('କୋମଳ', 'कोमल', 'Flowing') },
  ];
  const sample = inv.groom.trim() || inv.bride.trim();

  return (
    <section data-testid="vivah-step-design" className={`${cardClass} dj-gloss-still space-y-3`}>
      <Segments<Tab>
        items={[
          { id: 'look', label: L('ରୂପ', 'रूप', 'Look') },
          { id: 'letters', label: L('ଅକ୍ଷର', 'अक्षर', 'Letters') },
          { id: 'video', label: L('ଭିଡିଓ', 'वीडियो', 'Video') },
          { id: 'music', label: L('ସଙ୍ଗୀତ', 'संगीत', 'Music') },
        ]}
        value={tab}
        onChange={openTab}
        label={L('କଣ ବଦଳାଇବେ', 'क्या बदलना है', 'What to change')}
        testId="vivah-design-tab"
      />

      {tab === 'look' && (
        <>
          <div ref={strip} data-testid="vivah-looks" className="no-scrollbar relative -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {looks.map((look) => (
              <button
                key={look.id}
                type="button"
                data-testid={`vivah-look-${look.id}`}
                aria-pressed={inv.look === look.id}
                onClick={() => {
                  set('look', look.id);
                  onView('cover');
                }}
                className={`w-[6.25rem] shrink-0 rounded-2xl border-2 p-1 text-center cursor-pointer ${inv.look === look.id ? 'border-dj-accent bg-dj-surface-2' : 'border-transparent'}`}
              >
                <PageCanvas inv={{ ...inv, look: look.id, tone: inv.look === look.id ? inv.tone : 0 }} page="cover" guest="" photo={photo} fonts={fonts} width={216} delay={60} className="block w-full rounded-lg" />
                <span className="mt-1 block text-[0.8125rem] font-semibold leading-tight">{pick(look.name, language)}</span>
              </button>
            ))}
          </div>
          {inv.look === 'photo' && !hasPhoto && (
            <label className={`${rowButtonClass} w-full`} data-testid="vivah-look-photo-pick">
              <Camera className="h-4 w-4" aria-hidden="true" />
              {L('ଏହି ରୂପ ପାଇଁ ଦମ୍ପତିଙ୍କ ଫଟୋ ଦିଅନ୍ତୁ', 'इस रूप के लिए जोड़े की फ़ोटो लगाएँ', "Add the couple's photo for this look")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPickPhoto(e.target.files?.[0])} />
            </label>
          )}
          <div className="flex items-center gap-3" role="group" aria-label={L('ରଙ୍ଗ', 'रंग', 'Colour')}>
            <span className="text-sm font-semibold">{L('ରଙ୍ଗ', 'रंग', 'Colour')}</span>
            {([0, 1, 2] as VivahTone[]).map((tone) => {
              const c = lookOf(current.id, tone);
              const main = c.frame === 'floral' ? c.gold[1] : c.outer[0];
              return (
                <button
                  key={tone}
                  type="button"
                  data-testid={`vivah-tone-${tone}`}
                  aria-pressed={inv.tone === tone}
                  aria-label={`${L('ରଙ୍ଗ', 'रंग', 'Colour')} ${tone + 1}`}
                  onClick={() => set('tone', tone)}
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-full border-[3px] cursor-pointer ${inv.tone === tone ? 'border-dj-accent' : 'border-dj-line'}`}
                  style={{ background: `linear-gradient(135deg, ${main} 55%, ${c.frame === 'floral' ? c.paper[1] : c.gold[0]} 55%)` }}
                >
                  {inv.tone === tone && <Check className="h-5 w-5 text-white drop-shadow" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === 'letters' && (
        <>
          <h3 className="text-sm font-semibold">{L('ନାମର ଅକ୍ଷର', 'नाम के अक्षर', 'Letters of the names')}</h3>
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map((s) => {
              const text = sample || s.label;
              const f = nameFont(s.id, text);
              return (
                <button
                  key={s.id}
                  type="button"
                  data-testid={`vivah-name-style-${s.id}`}
                  aria-pressed={inv.nameStyle === s.id}
                  onClick={() => set('nameStyle', s.id)}
                  className={`min-w-0 rounded-2xl border-2 px-1.5 py-2 text-center cursor-pointer ${inv.nameStyle === s.id ? 'border-dj-accent bg-dj-surface-2' : 'border-dj-line'}`}
                >
                  <span className="block truncate py-1 text-lg leading-normal" style={{ fontFamily: f.family, fontWeight: Number(f.weight) }}>
                    {text}
                  </span>
                  <span className="block text-[0.8125rem] text-dj-muted">{s.label}</span>
                </button>
              );
            })}
          </div>
          <h3 className="text-sm font-semibold">{L('କାର୍ଡର ଭାଷା', 'कार्ड की भाषा', 'Card language')}</h3>
          <Segments<Language>
            items={[
              { id: 'or', label: 'ଓଡ଼ିଆ' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'en', label: 'English' },
            ]}
            value={inv.lang}
            onChange={(id) => set('lang', id)}
            label={L('କାର୍ଡର ଭାଷା', 'कार्ड की भाषा', 'Card language')}
            testId="vivah-lang"
          />
          <p className="text-[0.8125rem] text-dj-muted">{L('ନାମ ଯେପରି ଲେଖିଛନ୍ତି ସେପରି ରହିବ।', 'नाम जैसे लिखे हैं वैसे ही रहेंगे।', 'Names stay as you typed them.')}</p>
        </>
      )}

      {tab === 'video' && (
        <>
          <VivahFormatPicker language={language} inv={inv} set={set} photo={photo} fonts={fonts} />
          <h3 className="text-sm font-semibold">{L('ଭିଡିଓ କେତେ ଲମ୍ବ', 'वीडियो कितना लंबा', 'How long')}</h3>
          <Segments<string>
            items={VIDEO_LENGTHS.map((s) => ({ id: String(s), label: s === 60 ? L('୧ ମିନିଟ୍', '१ मिनट', '1 minute') : L(`${s === 15 ? '୧୫' : '୩୦'} ସେକେଣ୍ଡ`, `${s === 15 ? '१५' : '३०'} सेकंड`, `${s} seconds`) }))}
            value={String(inv.videoSec)}
            onChange={(id) => set('videoSec', Number(id) as VideoLength)}
            label={L('ଭିଡିଓ ଲମ୍ବ', 'वीडियो की लंबाई', 'Video length')}
            testId="vivah-video-length"
          />
          <p data-testid="vivah-video-what" className="text-[0.8125rem] leading-snug text-dj-muted">
            {inv.videoSec === 15
              ? L('ନାମ, ତାରିଖ, କାର୍ଯ୍ୟକ୍ରମ, ସ୍ଥଳ ଓ ଅତିଥିଙ୍କ ନାମ। WhatsApp Status ପାଇଁ ଭଲ।', 'नाम, तारीख़, कार्यक्रम, स्थल और मेहमान का नाम। WhatsApp Status के लिए अच्छा।', "Names, date, programme, venue and the guest's name. Good for WhatsApp Status.")
              : inv.videoSec === 30
                ? L('ଏହା ସହିତ ଉଭୟ ପରିବାର ଓ ଦମ୍ପତିଙ୍କ ବଡ଼ ଫଟୋ।', 'साथ में दोनों परिवार और जोड़े की बड़ी फ़ोटो।', 'Adds both families and a large photo of the couple.')
                : L('ଏହା ସହିତ ପ୍ରତ୍ୟେକ କାର୍ଯ୍ୟକ୍ରମର ଅଲଗା ଦୃଶ୍ୟ।', 'साथ में हर रस्म का अपना अलग दृश्य।', 'Adds a scene of its own for every ceremony.')}
          </p>
          <h3 className="text-sm font-semibold">{L('ଉପରେ କଣ ଉଡ଼ିବ', 'ऊपर क्या उड़े', 'What moves over it')}</h3>
          <Chips items={EFFECTS} value={inv.effect} onChange={(id) => set('effect', id)} label={L('ପ୍ରଭାବ', 'प्रभाव', 'Effect')} testId="vivah-effect" />
          {inv.videoFormat !== 'classic' && (
            <p data-testid="vivah-effect-note" className="text-[0.8125rem] leading-snug text-dj-muted">
              {L('ଆଡଭାନ୍ସ ଢାଞ୍ଚାର ଭିଡିଓରେ ନିଜ ଚଳନ ଅଛି; ଏହା ଚଳନ୍ତା କାର୍ଡରେ ଲାଗେ।', 'एडवांस ढाँचे के वीडियो में अपनी चाल है; यह चलते कार्ड पर लगता है।', 'An advance format has its own motion; this applies to the moving card.')}
            </p>
          )}
        </>
      )}

      {tab === 'music' && (
        <>
          <Chips items={VIVAH_MOODS.map((m) => ({ id: m.id, label: pick(m.label, language) }))} value={mood} onChange={setMood} label={L('ଭାବ', 'भाव', 'Mood')} testId="vivah-mood" scroll />
          <ul className="space-y-1.5" data-testid="vivah-music-list">
            {VIVAH_MOODS.find((m) => m.id === mood)!
              .tracks.map(trackOf)
              .filter((t): t is RoyalMusicTrack => Boolean(t))
              .map((t) => (
                <li key={t.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`vivah-music-${t.id}`}
                    aria-pressed={inv.music === t.id}
                    onClick={() => set('music', t.id)}
                    className={`flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 rounded-2xl border px-3 text-left text-sm cursor-pointer ${inv.music === t.id ? 'border-dj-accent bg-dj-surface-2 font-semibold' : 'border-dj-line'}`}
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
                        onView('cover');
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
          <p data-testid="vivah-music-note" className="break-words text-[0.8125rem] leading-snug text-dj-muted">
            {selectedTrack.credit
              ? `${selectedTrack.name.en} — ${musicCreditLine(selectedTrack.credit)} · ${L('ସମସ୍ତଙ୍କ ପାଇଁ ମାଗଣା', 'सबके लिए मुफ़्त', 'free for anyone to use')}`
              : `${selectedTrack.moodTag[language]} · ${L('ଦିବ୍ୟଜ୍ୟୋତିର ନିଜ ଧୁନ୍', 'दिव्यज्योति की अपनी धुन', "DivyaJyoti's own tune")}`}
          </p>
        </>
      )}
    </section>
  );
};
