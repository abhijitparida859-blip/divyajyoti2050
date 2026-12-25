// ============================================================================
//  BOOK SETTINGS — how every book of the app turns, sounds and is enlarged.
//  The same choices stand in Settings → Colours and text and behind the button in each
//  full-screen book. A small sample book on top turns with every change, so the choice
//  is seen and heard at once. Kept in core/ui/pageTurn.ts, core/audio/pageTurnSound.ts
//  and core/ui/zoomLens.ts.
// ============================================================================
import React, { useEffect, useRef } from 'react';
import { BookOpen, RotateCcw, Volume2, VolumeX, ZoomIn } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { DEFAULT_PAGE_SOUND, PAGE_PAPERS, PAGE_VOLUME_MAX, PAGE_VOLUME_MIN, savePageSound, usePageSound } from '../../core/audio/pageTurnSound';
import { DEFAULT_PAGE_TURN, PAGE_TURN_SPEED_MAX, PAGE_TURN_SPEED_MIN, PAGE_TURN_STYLES, savePageTurn, usePageTurn, type PageTurnStyle } from '../../core/ui/pageTurn';
import { DEFAULT_LENS, LENS_SHAPES, LENS_SIZES, askForLens, saveLensSetting, useLensSetting, type LensShape, type LensSize } from '../../core/ui/zoomLens';
import { BottomSheet } from '../ui/BottomSheet';
import type { SheetPage } from '../panjika/bookFlip';
import { BookStage } from './BookStage';
import { useBookTurn } from './useBookTurn';

type Tri = { or: string; hi: string; en: string };
const useSay = () => {
  const { language } = useI18n();
  return (t: Tri) => t[language] ?? t.en;
};

const STYLE_NAME: Record<PageTurnStyle, Tri> = {
  curl: { or: 'କାଗଜ ମୋଡ଼', hi: 'कागज़ मुड़े', en: 'Paper curl' },
  swing: { or: 'ପୂରା ପୃଷ୍ଠା ଘୂରେ', hi: 'पूरा पन्ना घूमे', en: 'Whole page swings' },
  slide: { or: 'ସିଧା ଖସେ', hi: 'सीधा सरके', en: 'Slides' },
};
const SIZE_NAME: Record<LensSize, Tri> = {
  small: { or: 'ଛୋଟ', hi: 'छोटा', en: 'Small' },
  medium: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Medium' },
  large: { or: 'ବଡ଼', hi: 'बड़ा', en: 'Large' },
};
const SHAPE_NAME: Record<LensShape, Tri> = {
  round: { or: 'ଗୋଲ', hi: 'गोल', en: 'Round' },
  wide: { or: 'ଲମ୍ବା (ଧାଡ଼ି ପଢ଼ିବାକୁ)', hi: 'लंबा (लाइन पढ़ने को)', en: 'Long (to read a line)' },
};

const chip = (on: boolean) =>
  `min-h-[3rem] cursor-pointer rounded-xl border px-2 py-1.5 text-[0.9375rem] leading-tight active:scale-[0.98] ${
    on ? 'border-dj-accent bg-dj-accent/15 font-semibold text-dj-text' : 'border-dj-line bg-dj-bg text-dj-text'
  }`;

const Card: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <section className="space-y-3 rounded-2xl border border-dj-line bg-dj-surface p-4">
    <h3 className="flex items-center gap-2 text-base font-semibold">
      <span className="text-dj-accent">{icon}</span>
      {title}
    </h3>
    {children}
  </section>
);

const Switch: React.FC<{ on: boolean; label: string; testId: string; onChange: (on: boolean) => void }> = ({ on, label, testId, onChange }) => (
  <button type="button" role="switch" aria-checked={on} data-testid={testId} onClick={() => onChange(!on)} className="flex min-h-[2.75rem] w-full cursor-pointer items-center gap-3 text-left">
    <span className="min-w-0 flex-1 text-sm leading-snug">{label}</span>
    <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-dj-accent' : 'bg-dj-line'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-6' : 'left-1'}`} />
    </span>
  </button>
);

const Slider: React.FC<{ label: string; now: string; testId: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }> = ({ label, now, testId, min, max, step, value, onChange }) => (
  <label className="block">
    <span className="flex items-center justify-between gap-3 text-sm text-dj-muted">
      <span>{label}</span>
      <span className="font-semibold text-dj-text">{now}</span>
    </span>
    <input
      type="range"
      data-testid={testId}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 h-11 w-full cursor-pointer accent-[rgb(var(--dj-accent))]"
    />
  </label>
);

const Choice: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-1.5" role="group" aria-label={label}>
    <p className="text-sm text-dj-muted">{label}</p>
    {children}
  </div>
);

// ── The sample book ─────────────────────────────────────────────────────────

const SAMPLE_PAGES = 400;
const SAMPLE = { width: 132, height: 176 };

/** A page of the sample: cream paper, a heading and lines of text. */
const SamplePage: React.FC<{ page: SheetPage; number: (n: number) => string }> = ({ page, number }) => (
  <div
    className="relative overflow-hidden rounded-[0.5rem] px-3 pt-3"
    style={{ ...SAMPLE, visibility: page === null ? 'hidden' : undefined, background: '#fffaf0', color: '#6b2413', boxShadow: '0 6px 14px -8px rgb(40 25 10 / 0.6)' }}
  >
    <div className="h-2.5 w-3/5 rounded-full" style={{ background: '#a63f19' }} />
    <div
      className="mt-3 h-[7rem]"
      style={{ background: 'repeating-linear-gradient(to bottom, rgb(107 36 19 / 0.28) 0 2px, transparent 2px 10px)' }}
    />
    <span className="absolute inset-x-0 bottom-1.5 text-center text-xs font-semibold tabular-nums">{number((page ?? 0) + 1)}</span>
  </div>
);

/** Turns a page whenever `sign` changes (a setting was changed), and like any book when it is touched. */
const SampleBook: React.FC<{ sign: string }> = ({ sign }) => {
  const say = useSay();
  const { formatNumber } = useI18n();
  const turn = useBookTurn({ open: true, total: SAMPLE_PAGES, startAt: 0, spreadQuery: '(min-width: 100000px)' });
  const nextRef = useRef(turn.goNext);
  nextRef.current = turn.goNext;
  const first = useRef(sign);
  useEffect(() => {
    if (first.current === sign) return;
    first.current = sign;
    // A slider passes many values: the page turns when it rests.
    const t = window.setTimeout(() => nextRef.current(), 180);
    return () => window.clearTimeout(t);
  }, [sign]);
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-dj-line bg-dj-surface-2 p-3" data-no-lens="">
      <div className="shrink-0 cursor-pointer select-none overflow-hidden py-1 pl-1 pr-2" style={{ touchAction: 'pan-y' }} data-no-drag-scroll="" {...turn.dragProps}>
        <BookStage
          turn={turn}
          total={SAMPLE_PAGES}
          testId="book-sample"
          sizer={<div aria-hidden="true" className="[grid-area:1/1]" style={SAMPLE} />}
          renderSheet={(page) => <SamplePage page={page} number={(n) => formatNumber(n)} />}
          onClick={turn.goNext}
          depth={0.5}
        />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm leading-snug text-dj-muted">
          {say({
            or: 'ଯାହା ବାଛିବେ, ଏହି ପୃଷ୍ଠା ସେହିପରି ଓଲଟିବ।',
            hi: 'जो चुनेंगे, यह पन्ना वैसे ही पलटेगा।',
            en: 'This page turns the way you choose.',
          })}
        </p>
        <button type="button" data-testid="book-sample-turn" onClick={turn.goNext} className="min-h-[2.75rem] w-full cursor-pointer rounded-xl bg-dj-accent px-3 text-sm font-semibold text-dj-on-accent active:scale-[0.98]">
          {say({ or: 'ଓଲଟାଇ ଦେଖନ୍ତୁ', hi: 'पलटकर देखें', en: 'Turn the page' })}
        </button>
      </div>
    </div>
  );
};

// ── The choices ─────────────────────────────────────────────────────────────

/** Size, shape and strength of the glass (its switch stands apart in Settings). */
export const LensChoices: React.FC = () => {
  const say = useSay();
  const { formatNumber } = useI18n();
  const lens = useLensSetting();
  return (
    <>
      <Choice label={say({ or: 'ଲେନ୍ସର ଆକାର', hi: 'लेंस का आकार', en: 'Size of the lens' })}>
        <div className="grid grid-cols-3 gap-2">
          {LENS_SIZES.map((s) => (
            <button key={s} type="button" data-testid={`book-lens-size-${s}`} aria-pressed={lens.size === s} onClick={() => saveLensSetting({ size: s })} className={chip(lens.size === s)}>
              {say(SIZE_NAME[s])}
            </button>
          ))}
        </div>
      </Choice>
      <Choice label={say({ or: 'ଲେନ୍ସର ରୂପ', hi: 'लेंस का रूप', en: 'Shape of the lens' })}>
        <div className="grid grid-cols-2 gap-2">
          {LENS_SHAPES.map((s) => (
            <button key={s} type="button" data-testid={`book-lens-shape-${s}`} aria-pressed={lens.shape === s} onClick={() => saveLensSetting({ shape: s })} className={chip(lens.shape === s)}>
              {say(SHAPE_NAME[s])}
            </button>
          ))}
        </div>
      </Choice>
      <Slider
        testId="book-lens-zoom"
        label={say({ or: 'କେତେ ବଡ଼ ଦେଖିବେ', hi: 'कितना बड़ा दिखे', en: 'How much to enlarge' })}
        now={`${formatNumber(Number(lens.zoom.toFixed(1)))}×`}
        min={1.5}
        max={4}
        step={0.5}
        value={lens.zoom}
        onChange={(zoom) => saveLensSetting({ zoom })}
      />
      <button
        type="button"
        data-testid="book-lens-try"
        onClick={() => askForLens(window.innerWidth / 2, window.innerHeight * 0.34)}
        className="min-h-[2.75rem] w-full cursor-pointer rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold active:scale-[0.98]"
      >
        {say({ or: 'ଲେନ୍ସ ଖୋଲି ଦେଖନ୍ତୁ', hi: 'लेंस खोलकर देखें', en: 'Try the lens' })}
      </button>
    </>
  );
};

/** Turn and sound, with the sample book. */
export const TurnChoices: React.FC = () => {
  const say = useSay();
  const turn = usePageTurn();
  const sound = usePageSound();
  return (
    <>
      <SampleBook sign={JSON.stringify([turn.style, turn.speed, sound])} />
      <Choice label={say({ or: 'ପୃଷ୍ଠା କିପରି ଓଲଟିବ', hi: 'पन्ना कैसे पलटे', en: 'How the page turns' })}>
        <div className="grid grid-cols-3 gap-2">
          {PAGE_TURN_STYLES.map((st) => (
            <button key={st} type="button" data-testid={`settings-page-turn-${st}`} aria-pressed={turn.style === st} onClick={() => savePageTurn({ style: st })} className={chip(turn.style === st)}>
              {say(STYLE_NAME[st])}
            </button>
          ))}
        </div>
        <p className="text-xs leading-snug text-dj-muted">
          {say({
            or: 'ଫୋନ୍ ଅଟକିଲେ "ସିଧା ଖସେ" ସବୁଠାରୁ ହାଲୁକା।',
            hi: 'फ़ोन अटके तो "सीधा सरके" सबसे हल्का है।',
            en: 'If the phone lags, "Slides" is the lightest.',
          })}
        </p>
      </Choice>
      <Slider
        testId="settings-page-turn-speed"
        label={say({ or: 'ଗତି', hi: 'गति', en: 'Speed' })}
        now={say(turn.speed < 0.85 ? { or: 'ଧୀରେ', hi: 'धीरे', en: 'Slow' } : turn.speed > 1.25 ? { or: 'ଶୀଘ୍ର', hi: 'तेज़', en: 'Fast' } : { or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'Normal' })}
        min={PAGE_TURN_SPEED_MIN}
        max={PAGE_TURN_SPEED_MAX}
        step={0.25}
        value={turn.speed}
        onChange={(speed) => savePageTurn({ speed })}
      />
      <Switch
        testId="book-edge-tap"
        on={turn.edgeTap}
        label={say({
          or: 'ବହିର ଡାହାଣ ବା ବାମ ଧାର ଛୁଇଁଲେ ପୃଷ୍ଠା ଓଲଟିବ',
          hi: 'किताब का दायाँ या बायाँ किनारा छूने से पन्ना पलटे',
          en: 'A tap on the right or left edge of the book turns the page',
        })}
        onChange={(edgeTap) => savePageTurn({ edgeTap })}
      />
      <Switch testId="book-sound-on" on={sound.on} label={say({ or: 'ପୃଷ୍ଠା ଓଲଟାଇବା ଶବ୍ଦ', hi: 'पन्ना पलटने की आवाज़', en: 'Page-turn sound' })} onChange={(on) => savePageSound({ on })} />
      {sound.on && (
        <>
          <Choice label={say({ or: 'କେଉଁ କାଗଜର ଶବ୍ଦ', hi: 'किस काग़ज़ की आवाज़', en: 'Sound of which paper' })}>
            <div className="grid grid-cols-3 gap-2">
              {PAGE_PAPERS.map((x) => (
                <button key={x.id} type="button" data-testid={`book-sound-${x.id}`} aria-pressed={sound.paper === x.id} onClick={() => savePageSound({ paper: x.id })} className={chip(sound.paper === x.id)}>
                  {say(x.name)}
                </button>
              ))}
            </div>
          </Choice>
          <Slider
            testId="book-sound-volume"
            label={say({ or: 'ଶବ୍ଦ କେତେ ଜୋରରେ', hi: 'आवाज़ कितनी तेज़', en: 'How loud' })}
            now={say(sound.volume < 0.8 ? { or: 'ଧୀର', hi: 'धीमी', en: 'Soft' } : sound.volume > 1.3 ? { or: 'ଜୋର୍', hi: 'तेज़', en: 'Loud' } : { or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'Normal' })}
            min={PAGE_VOLUME_MIN}
            max={PAGE_VOLUME_MAX}
            step={0.25}
            value={sound.volume}
            onChange={(volume) => savePageSound({ volume })}
          />
        </>
      )}
    </>
  );
};

/** The settings as they open inside a book. */
export const BookSettingsSheet: React.FC<{ open: boolean; onClose: () => void; backKey: string; zClass?: string }> = ({ open, onClose, backKey, zClass }) => {
  const say = useSay();
  const lens = useLensSetting();
  const sound = usePageSound();
  const reset = () => {
    savePageTurn(DEFAULT_PAGE_TURN);
    savePageSound(DEFAULT_PAGE_SOUND);
    saveLensSetting(DEFAULT_LENS);
  };
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      backKey={backKey}
      zClass={zClass}
      testId="book-settings"
      title={say({ or: 'ବହିର ସେଟିଂସ', hi: 'किताब की सेटिंग', en: 'Book settings' })}
      closeLabel={say({ or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
    >
      {/* Arrow keys move the sliders here, they do not turn the book behind */}
      <div className="space-y-3" onKeyDown={(e) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); }}>
        <Card
          icon={sound.on ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
          title={say({ or: 'ପୃଷ୍ଠା ଓଲଟା ଓ ଶବ୍ଦ', hi: 'पन्ना पलटना और आवाज़', en: 'Page turn and sound' })}
        >
          <TurnChoices />
        </Card>
        <Card icon={<ZoomIn className="h-5 w-5" aria-hidden="true" />} title={say({ or: 'ଜୁମ୍ ଲେନ୍ସ', hi: 'ज़ूम लेंस', en: 'Zoom lens' })}>
          <Switch
            testId="book-lens-on"
            on={lens.on}
            label={say({
              or: 'ଆଙ୍ଗୁଠି ଦବାଇ ରଖିଲେ ଲେନ୍ସ ଖୋଲିବ',
              hi: 'उँगली दबाकर रखने से लेंस खुले',
              en: 'Press and hold to open the lens',
            })}
            onChange={(on) => saveLensSetting({ on })}
          />
          <LensChoices />
        </Card>
        <button type="button" data-testid="book-settings-reset" onClick={reset} className="flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold active:scale-[0.98]">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {say({ or: 'ସବୁ ପୂର୍ବ ପରି କରନ୍ତୁ', hi: 'सब पहले जैसा करें', en: 'Back to the usual settings' })}
        </button>
        <p className="flex items-start gap-2 px-1 text-xs leading-snug text-dj-muted">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {say({
            or: 'ଏହା ଆପର ସବୁ ବହି ଓ କ୍ୟାଲେଣ୍ଡରର ପୃଷ୍ଠାରେ ଲାଗୁ ହୁଏ।',
            hi: 'यह ऐप की हर किताब और कैलेंडर के पन्नों पर लागू होता है।',
            en: 'This applies to every book of the app and to the calendar pages.',
          })}
        </p>
      </div>
    </BottomSheet>
  );
};
