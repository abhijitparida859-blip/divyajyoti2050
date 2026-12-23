// The three looks of the Meditation phone page: the page in its colours, the first screen, the screen of a
// running practice, the road of the sankalpa and the switch. A look only draws: practice, timer, sounds and
// minutes stand once, in CalmStudio. Each look is a chunk of its own; only the one in use is loaded.
import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, ChevronRight, Pause, Play, RotateCcw, Share2, Vibrate, VibrateOff, Volume2, VolumeX, X } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { DHYAN_LOOKS, type DhyanLook } from '../../core/meditation/dhyanLook';
import type { BreathProgram } from '../../core/meditation/sadhanaCatalog';
import { PHASE_SHORT, phaseSays, type RoundStep, type RunState } from '../../core/meditation/breathRun';
import { useSkyTopBar } from '../jataka/look/useSkyTopBar';
import type { ReadBreath } from './look/breathLoop';
import type { JourneyProps, SceneProps } from './look/lookTypes';
import { PracticePicture } from './look/YogiFigure';

type Tri = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

const yogi = () => import('./look/yogi');
const sarovar = () => import('./look/sarovar');
const rangoli = () => import('./look/rangoli');
const SCENE: Record<DhyanLook, React.LazyExoticComponent<React.FC<SceneProps>>> = {
  yogi: lazy(() => yogi().then((m) => ({ default: m.YogiScene }))),
  sarovar: lazy(() => sarovar().then((m) => ({ default: m.SarovarScene }))),
  rangoli: lazy(() => rangoli().then((m) => ({ default: m.RangoliScene }))),
};
const JOURNEY: Record<DhyanLook, React.LazyExoticComponent<React.FC<JourneyProps>>> = {
  yogi: lazy(() => yogi().then((m) => ({ default: m.YogiJourney }))),
  sarovar: lazy(() => sarovar().then((m) => ({ default: m.SarovarJourney }))),
  rangoli: lazy(() => rangoli().then((m) => ({ default: m.RangoliJourney }))),
};
const Corners = lazy(() => rangoli().then((m) => ({ default: m.RangoliCorners })));
const Mark = lazy(() => rangoli().then((m) => ({ default: m.KolamMark })));

/** Class that sets the dj-* colours of a look; tool screens take it too. The same in every app theme. */
export const dhyanLookClass = (look: DhyanLook): string => `dj-dhyan dj-dhyan-${look}`;

export const DHYAN_LOOK_LABEL: Record<DhyanLook, Tri> = {
  yogi: { or: 'ପ୍ରାଣ ଯୋଗୀ', hi: 'प्राण योगी', en: 'Prana yogi' },
  sarovar: { or: 'ହିମ ସରୋବର', hi: 'हिम सरोवर', en: 'Snow lake' },
  rangoli: { or: 'ଶ୍ୱାସ ରଙ୍ଗୋଲି', hi: 'श्वास रंगोली', en: 'Breath rangoli' },
};

/** "भरें ४ · रोकें ७ · छोड़ें ८" */
export const countsLine = (p: BreathProgram, language: Language, formatNumber: (n: number | string) => string): string => {
  const steps = p.phases.map((ph) => `${PHASE_SHORT[ph.kind][language]} ${formatNumber(ph.seconds)}`).join(' · ');
  return p.cyclesPerRound && p.cyclesPerRound > 1 ? `${steps} × ${formatNumber(p.cyclesPerRound)}` : steps;
};
/** The name without its bracket. */
export const shortName = (p: BreathProgram, language: Language): string => p.name[language].split(' (')[0];

const useSafeLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const DhyanLookPage: React.FC<{ look: DhyanLook; children: React.ReactNode }> = ({ look, children }) => {
  useSkyTopBar();
  return (
    <div data-testid="dhyana-look-page" data-look={look} className={`${dhyanLookClass(look)} dj-sky-hero dj-dhyan-page relative overflow-hidden`}>
      {children}
    </div>
  );
};

export const DhyanLookSwitch: React.FC<{ language: Language; look: DhyanLook; onChange: (l: DhyanLook) => void }> = ({ language, look, onChange }) => (
  <div data-testid="dhyana-look-switch" className="flex items-center gap-2">
    <span className="dj-dhyan-plain shrink-0 text-xs font-semibold">{pick(language, { or: 'ରୂପ', hi: 'रूप', en: 'Look' })}</span>
    <div role="radiogroup" aria-label={pick(language, { or: 'ଧ୍ୟାନ ପୃଷ୍ଠାର ରୂପ', hi: 'ध्यान पेज का रूप', en: 'Look of the meditation page' })} className="flex min-w-0 flex-1 gap-1.5">
      {DHYAN_LOOKS.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={look === id}
          data-testid={`dhyana-look-switch-${id}`}
          onClick={() => onChange(id)}
          className={`min-h-[2.75rem] min-w-0 flex-1 rounded-xl border px-1 text-[0.8125rem] font-bold leading-tight cursor-pointer ${look === id ? 'dj-dhyan-cta border-transparent' : 'dj-dhyan-tile'}`}
        >
          {pick(language, DHYAN_LOOK_LABEL[id])}
        </button>
      ))}
    </div>
  </div>
);

export const DhyanJourneyPicture: React.FC<JourneyProps & { look: DhyanLook }> = ({ look, ...p }) => {
  const Part = JOURNEY[look];
  return (
    <Suspense fallback={<div className="min-h-[20rem]" />}>
      <Part {...p} />
    </Suspense>
  );
};

// ═══ The first screen ═══
export interface DhyanHeroProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  look: DhyanLook;
  program: BreathProgram;
  programs: BreathProgram[];
  minutes: string;
  dayLine: string;
  elongation: number;
  which: number;
  /** Something lies over the page: the picture rests. */
  paused: boolean;
  onPick: (id: string) => void;
  onPractice: () => void;
  onStart: () => void;
}

export const DhyanHero: React.FC<DhyanHeroProps> = ({ language, formatNumber, look, program, programs, minutes, dayLine, elongation, which, paused, onPick, onPractice, onStart }) => {
  const Scene = SCENE[look];
  const gap = useRef<HTMLDivElement | null>(null);
  const strip = useRef<HTMLDivElement | null>(null);
  const [shore, setShore] = useState(0);
  // Him Sarovar fills the page behind the words: its shore lies where the first card begins
  useSafeLayout(() => {
    const el = gap.current;
    if (look !== 'sarovar' || !el) return;
    const page = el.closest('[data-testid="dhyana-look-page"]');
    const fit = () => page && setShore(Math.round(el.getBoundingClientRect().bottom - page.getBoundingClientRect().top));
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    if (page) ro?.observe(page);
    return () => ro?.disconnect();
  }, [look]);
  // The picked practice is always in view in the row of pictures
  useSafeLayout(() => {
    const row = strip.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.clientWidth) / 2;
  }, [look, program.id]);

  const line = `${countsLine(program, language, formatNumber)} · ${minutes}`;
  const scene = <Scene programId={program.id} paused={paused} elongation={elongation} which={which} shore={shore} />;
  const start = (
    <button type="button" data-testid="dhyana-start-btn" onClick={onStart} className="dj-dhyan-cta flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-full px-4 text-lg font-bold cursor-pointer active:scale-[0.98]">
      <Play className="h-5 w-5" aria-hidden="true" />
      {look === 'rangoli' ? pick(language, { or: 'ରଙ୍ଗୋଲି ଆରମ୍ଭ କରନ୍ତୁ', hi: 'रंगोली शुरू करें', en: 'Begin the rangoli' }) : pick(language, { or: 'ଆରମ୍ଭ କରନ୍ତୁ', hi: 'शुरू करें', en: 'Begin' })}
    </button>
  );
  const day = <p className="dj-dhyan-day relative text-center text-sm font-medium">{dayLine}</p>;

  return (
    <section data-testid="dhyana-orb-card" className="px-3 pt-1 sm:px-5">
      {look === 'sarovar' && (
        <div className="dj-dhyan-lake pointer-events-none absolute inset-x-0 top-0" style={{ height: shore ? shore + 440 : undefined }} aria-hidden="true">
          <Suspense fallback={null}>{scene}</Suspense>
        </div>
      )}
      {day}
      {look === 'yogi' && (
        <>
          <div className="dj-dhyan-figure mx-auto">
            <Suspense fallback={null}>{scene}</Suspense>
          </div>
          <div ref={strip} data-testid="dhyana-strip" className="no-scrollbar relative -mx-3 flex gap-2.5 overflow-x-auto px-3 pt-1.5 sm:-mx-5 sm:px-5">
            {programs.map((p) => {
              const on = p.id === program.id;
              return (
                <button key={p.id} type="button" data-testid={`dhyana-strip-${p.id}`} aria-pressed={on} onClick={() => onPick(p.id)} className={`flex w-[4.75rem] shrink-0 flex-col items-center text-center text-[0.75rem] font-semibold leading-tight cursor-pointer ${on ? 'text-dj-accent-2' : 'text-dj-muted'}`}>
                  <PracticePicture id={p.id} className={`mb-1 h-[4.25rem] w-[4.25rem] rounded-full ${on ? 'ring-[3px] ring-dj-accent-2' : 'ring-2 ring-white/20'}`} />
                  {shortName(p, language)}
                </button>
              );
            })}
          </div>
          <button type="button" data-testid="dhyana-hero-practice" onClick={onPractice} className="flex min-h-[2.75rem] w-full items-center justify-center gap-1 text-center text-sm font-semibold text-dj-text cursor-pointer">
            <span>{line}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          </button>
          {start}
        </>
      )}
      {look !== 'yogi' && (
        <>
          <div ref={gap} className={look === 'rangoli' ? 'dj-dhyan-kolam relative mx-auto' : 'dj-dhyan-gap'}>{look === 'rangoli' && <Suspense fallback={null}>{scene}</Suspense>}</div>
          {look === 'rangoli' && (
            <div className="pointer-events-none relative -mx-3 -mt-14 h-14 sm:-mx-5">
              <Suspense fallback={null}>
                <Corners />
              </Suspense>
            </div>
          )}
          <button type="button" data-testid="dhyana-hero-practice" onClick={onPractice} className="dj-dhyan-paper relative mt-3 flex min-h-[4rem] w-full items-center gap-3 rounded-[1.25rem] px-3 py-2 text-left cursor-pointer active:scale-[0.99]">
            {look === 'rangoli' ? (
              <span className="h-12 w-12 shrink-0 rounded-xl bg-[#a5411f] p-1">
                <Suspense fallback={null}>
                  <Mark size={2} which={which} width={5} />
                </Suspense>
              </span>
            ) : (
              <PracticePicture id={program.id} className="h-12 w-12 rounded-full" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[1.0625rem] font-bold leading-tight">{shortName(program, language)}</span>
              <span className="dj-dhyan-soft block text-[0.8125rem] leading-snug">{line}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
          </button>
          <div className="relative mt-2.5">{start}</div>
        </>
      )}
    </section>
  );
};

// ═══ A running practice, on the whole screen ═══
export interface DhyanLiveProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  look: DhyanLook;
  title: string;
  program: BreathProgram;
  run: RunState;
  seq: RoundStep[];
  read: ReadBreath;
  running: boolean;
  which: number;
  elongation: number;
  onToggle: () => void;
  onClose: () => void;
  cues: boolean;
  onCues: () => void;
  /** Not given where the phone cannot buzz. */
  buzz?: boolean;
  onBuzz?: () => void;
  /** Words of a ready plan and the time that is left. */
  guide?: string;
  timeLeft?: string;
  /** One of the 3D pictures instead of the picture of the look. */
  view3d?: React.ReactNode;
  over?: { words: string; onAgain: () => void; onCard: () => void; onCertificate: () => void };
}

export const DhyanLiveScreen: React.FC<DhyanLiveProps> = ({ language, formatNumber, look, title, program, run, seq, read, running, which, elongation, onToggle, onClose, cues, onCues, buzz, onBuzz, guide, timeLeft, view3d, over }) => {
  const root = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const [shore, setShore] = useState(0);
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    return () => {
      document.body.style.overflow = before;
    };
  }, []);
  useSafeLayout(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => setShore(Math.round(el.offsetTop + el.offsetHeight));
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  if (typeof document === 'undefined') return null;

  const t = (or: string, hi: string, en: string) => pick(language, { or, hi, en });
  const Scene = SCENE[look];
  const step = seq[Math.min(run.idx, seq.length - 1)] ?? { kind: 'inhale' as const, seconds: 4 };
  const cycles = program.cyclesPerRound ?? 1;
  const left = Math.max(1, Math.ceil(step.seconds - run.elapsed - 1e-6));
  const next = seq[run.idx + 1];
  const nextWords = next
    ? next.rapidStroke
      ? ''
      : `${t('ଆଗକୁ', 'आगे', 'Next')}: ${PHASE_SHORT[next.kind][language]} ${formatNumber(next.seconds)}`
    : run.round < program.rounds || timeLeft
      ? `${t('ଆଗକୁ', 'आगे', 'Next')}: ${t('ନୂଆ ଥର', 'नया दौर', 'new round')}`
      : t('ଶେଷ ଧାପ', 'आख़िरी चरण', 'Last step');
  // The bar of the round: quick breaths stand together as one part
  const parts: { key: string; sec: number; words: string; done: number; kind: RoundStep['kind'] }[] = [];
  seq.forEach((s, i) => {
    const got = i < run.idx ? s.seconds : i === run.idx ? Math.min(s.seconds, run.elapsed + (running ? 1 : 0)) : 0;
    const quick = parts[0];
    if (s.rapidStroke && i > 0 && quick) {
      quick.sec += s.seconds;
      quick.done += got;
      return;
    }
    parts.push({ key: `${i}`, sec: s.seconds, done: got, kind: s.kind, words: s.rapidStroke ? t(`${formatNumber(cycles)} ଶ୍ୱାସ`, `${formatNumber(cycles)} साँसें`, `${cycles} breaths`) : `${PHASE_SHORT[s.kind][language]} ${formatNumber(s.seconds)}` });
  });
  const round = 'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/30 text-white cursor-pointer active:scale-95';

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      data-testid="dhyana-live"
      data-look={look}
      data-no-lens=""
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className={`${dhyanLookClass(look)} dj-dhyan-live fixed inset-0 z-[10034] flex flex-col overflow-hidden outline-none print:hidden`}
    >
      {look === 'sarovar' && !view3d && (
        <Suspense fallback={null}>
          <Scene read={read} programId={program.id} paused={!running} which={which} elongation={elongation} shore={shore} />
        </Suspense>
      )}
      <div className="relative z-[1] flex items-center gap-2.5 px-3 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <button type="button" data-testid="dhyana-live-close" onClick={onClose} aria-label={t('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className={round}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <h2 className="dj-dhyan-clear line-clamp-2 min-w-0 flex-1 text-lg font-bold leading-tight">{title}</h2>
        {onBuzz && (
          <button type="button" data-testid="dhyana-buzz-btn" onClick={onBuzz} aria-pressed={buzz} aria-label={t('କମ୍ପନ ସଙ୍କେତ', 'कंपन संकेत', 'Vibration cue')} className={`${round} ${buzz ? '' : 'opacity-60'}`}>
            {buzz ? <Vibrate className="h-5 w-5" aria-hidden="true" /> : <VibrateOff className="h-5 w-5" aria-hidden="true" />}
          </button>
        )}
        <button type="button" data-testid="dhyana-cues-btn" onClick={onCues} aria-pressed={cues} aria-label={t('ଧ୍ୱନି ସଙ୍କେତ', 'ध्वनि संकेत', 'Sound cue')} className={`${round} ${cues ? '' : 'opacity-60'}`}>
          {cues ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
      {guide && !over && (
        <p data-testid="dhyana-goal-cue" className="dj-dhyan-clear relative z-[1] mx-auto mt-2 max-w-lg px-5 text-center text-[0.9375rem] font-medium leading-snug">
          {guide}
        </p>
      )}
      <div ref={stage} data-testid="dhyana-live-stage" className="relative min-h-0 flex-1 px-3 py-2">
        {view3d ?? (look !== 'sarovar' && (
          <Suspense fallback={null}>
            <Scene read={read} programId={program.id} paused={!running} which={which} elongation={elongation} />
          </Suspense>
        ))}
        {look === 'rangoli' && !view3d && (
          <Suspense fallback={null}>
            <Corners />
          </Suspense>
        )}
        {look === 'yogi' && !view3d && program.id === 'nadi-shodhana' && (
          <div className="pointer-events-none absolute inset-x-5 top-1 flex justify-between text-[0.8125rem] font-semibold">
            <span className="text-[#9fe3ff]">{t('ବାମ', 'बायीं', 'Left')}</span>
            <span className="text-[#ffc65a]">{t('ଡାହାଣ', 'दायीं', 'Right')}</span>
          </div>
        )}
      </div>

      {over ? (
        <div data-testid="dhyana-done" className="dj-dhyan-clear relative z-[1] mx-auto w-full max-w-lg px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
          <CheckCircle2 className="mx-auto h-10 w-10" aria-hidden="true" />
          <h3 className="mt-1 text-2xl font-bold">{t('ଅଭ୍ୟାସ ପୂରା ହେଲା', 'अभ्यास पूरा हुआ', 'Practice complete')}</h3>
          <p className="mt-1 text-[0.9375rem]">{over.words}</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button type="button" data-testid="dhyana-live-card" onClick={over.onCard} className="dj-dhyan-ghost">
              <Share2 className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              {t('କାର୍ଡ ପଠାନ୍ତୁ', 'कार्ड भेजें', 'Send a card')}
            </button>
            <button type="button" data-testid="dhyana-live-cert" onClick={over.onCertificate} className="dj-dhyan-ghost">
              <Award className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              {t('ପ୍ରମାଣପତ୍ର', 'प्रमाणपत्र', 'Certificate')}
            </button>
            <button type="button" data-testid="dhyana-live-again" onClick={over.onAgain} className="dj-dhyan-ghost">
              <RotateCcw className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              {t('ପୁଣି ଥରେ', 'फिर से', 'Again')}
            </button>
            <button type="button" data-testid="dhyana-live-finish" onClick={onClose} className="dj-dhyan-cta flex min-h-[3rem] items-center justify-center rounded-full px-3 font-bold cursor-pointer">
              {t('ହେଲା', 'ठीक है', 'Done')}
            </button>
          </div>
        </div>
      ) : (
        <div className="dj-dhyan-clear relative z-[1] mx-auto w-full max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
          <div data-testid="dhyana-phase-label" aria-live="polite" className="dj-dhyan-says">
            {phaseSays(program.id, run.round, step.kind, language)}
          </div>
          <div data-testid="dhyana-live-count" className="dj-dhyan-num">
            {formatNumber(step.strokeIndex ?? left)}
          </div>
          <div className="min-h-[1.375rem] text-[0.9375rem]">{step.strokeIndex ? t(`${formatNumber(cycles)} ରୁ`, `${formatNumber(cycles)} में से`, `of ${cycles}`) : nextWords}</div>
          <div data-testid="dhyana-live-bars" className="mt-2 flex gap-1.5" aria-hidden="true">
            {parts.map((p) => (
              <span key={p.key} data-kind={p.kind} className="dj-dhyan-bar min-w-[3.25rem] text-[0.75rem] font-semibold leading-tight" style={{ flex: `${p.sec} 1 0%` }}>
                <i className="mb-1 block h-2 overflow-hidden rounded-full">
                  <b key={`${run.round}`} className="block h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.min(1, p.done / p.sec).toFixed(3)})`, transition: running ? 'transform 1s linear' : 'none' }} />
                </i>
                {p.words}
              </span>
            ))}
          </div>
          <div data-testid="dhyana-live-round" className="mt-2 text-[0.8125rem] font-medium">
            {timeLeft ??
              t(`${formatNumber(program.rounds)} ରୁ ${formatNumber(run.round)} ଥର`, `दौर ${formatNumber(run.round)}, ${formatNumber(program.rounds)} में से`, `Round ${run.round} of ${program.rounds}`)}
          </div>
          <button type="button" data-testid="dhyana-live-pause" onClick={onToggle} aria-label={running ? t('ବିରାମ', 'रोकें', 'Pause') : t('ଜାରି ରଖନ୍ତୁ', 'जारी रखें', 'Go on')} className="mx-auto mt-2 flex h-12 min-w-[4.5rem] items-center justify-center gap-2 rounded-full border border-white/40 bg-white/20 px-5 font-bold text-white cursor-pointer active:scale-95">
            {running ? <Pause className="h-6 w-6" aria-hidden="true" /> : <Play className="h-6 w-6" aria-hidden="true" />}
            {!running && t('ଜାରି ରଖନ୍ତୁ', 'जारी रखें', 'Go on')}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
};
