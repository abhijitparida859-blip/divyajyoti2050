// The three looks of the Palm phone page (core/palm/palmLook.ts): the page in its colours, the living hand, the
// first page, the page of a reading and the switch. A look only draws; scan, reading, meanings, PDF and card stand
// once, in AdvancePalmReader and PalmTools. The 3D code of a look is loaded only while that look is in use.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeftRight, BookOpen, FileText, Hand, HeartHandshake, ImageIcon, MessageCircle, Mountain, PenLine, Rotate3d, ScanLine, Sparkles, Spline, type LucideIcon } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { PALM_LOOKS, type PalmLook } from '../../core/palm/palmLook';
import { useSkyTopBar } from '../jataka/look/useSkyTopBar';
import type { ParvatKey } from './palmShastra1';
import { HAND_LABEL, LEVEL_LABEL, mountLevel, ORIGIN_LABEL, PARVAT_KEYS, type PalmHand, type PalmReading } from './palmReading';
import { ResultButton } from './PalmResultTool';
import { MOUNT_NAME, pick, type Tri } from './palmSources';
import { PalmTrustCard, type PalmHubId } from './PalmPhoneHome';
import { FlatHand } from './look/FlatHand';
import type { PalmFocus, PalmStage, Placed, StageHost, StageView } from './look/stage';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Class that sets the dj-* colours of a look; tool screens take it too. The same in every app theme. */
export const palmLookClass = (look: PalmLook): string => `dj-palm dj-palm-${look}`;

export const PALM_LOOK_LABEL: Record<PalmLook, Tri> = {
  dweep: { or: 'ହସ୍ତ ଦ୍ୱୀପ', hi: 'हस्त द्वीप', en: 'Hand island' },
  graha: { or: 'ଗ୍ରହ ହସ୍ତ', hi: 'ग्रह हस्त', en: 'Planet hand' },
  pothi: { or: 'ସାମୁଦ୍ରିକ ପୋଥି', hi: 'सामुद्रिक पोथी', en: 'Old book' },
};

/** The short name of a mount for a tag: "गुरु", not "गुरु पर्वत". */
export const shortMount = (lang: Language, k: ParvatKey): string => pick(lang, MOUNT_NAME[k]).replace(/ (पर्वत|ପର୍ବତ|mount)$/, '');

// ═══ The stage ═══
interface StageBox {
  stage: PalmStage | null;
  /** No WebGL on this phone: the hand is drawn flat. */
  flat: boolean;
}
const StageContext = createContext<StageBox>({ stage: null, flat: false });

export const PalmStageProvider: React.FC<{ look: PalmLook | null; reading: PalmReading | null; hand: PalmHand; hold: boolean; children: React.ReactNode }> = ({ look, reading, hand, hold, children }) => {
  const [box, setBox] = useState<StageBox>({ stage: null, flat: false });
  useEffect(() => {
    if (!look || look === 'pothi') {
      setBox({ stage: null, flat: false });
      return;
    }
    let gone = false;
    let made: PalmStage | null = null;
    void (async () => {
      try {
        const [{ PalmStage: Stage }, drawing] = await Promise.all([
          import('./look/stage'),
          look === 'dweep' ? import('./look/dweep').then((m) => () => m.dweepDrawing()) : import('./look/graha').then((m) => (wake: () => void) => m.grahaDrawing(wake)),
        ]);
        if (gone) return;
        made = new Stage(drawing(() => made?.wake()));
        setBox({ stage: made, flat: false });
      } catch {
        if (!gone) setBox({ stage: null, flat: true });
      }
    })();
    return () => {
      gone = true;
      made?.dispose();
      setBox({ stage: null, flat: false });
    };
  }, [look]);
  useEffect(() => {
    box.stage?.read(reading, reading?.hand ?? hand);
  }, [box.stage, reading, hand]);
  useEffect(() => {
    box.stage?.rest(hold);
  }, [box.stage, hold]);
  return <StageContext.Provider value={box}>{children}</StageContext.Provider>;
};

/** Name tags over the mounts the user picked; each keeps clear of the ones beside it. */
const Tags = React.forwardRef<{ place: (at: (k: ParvatKey) => Placed) => void }, { language: Language; look: PalmLook; reading: PalmReading; top: number; onTap?: (f: PalmFocus) => void }>(({ language, look, reading, top, onTap }, ref) => {
  const els = useRef(new Map<ParvatKey, HTMLButtonElement>());
  const keys = PARVAT_KEYS.filter((k) => mountLevel(reading, k));
  const last = useRef<((k: ParvatKey) => Placed) | null>(null);
  const lay = (at: (k: ParvatKey) => Placed) => {
    last.current = at;
    const done: { l: number; r: number; t: number; b: number }[] = [];
    const list = keys.map((k) => ({ k, el: els.current.get(k), p: at(k) })).filter((x) => x.el);
    list.sort((a, b) => b.p.y - a.p.y);
    for (const { el, p } of list) {
      const w = el!.offsetWidth;
      const h = el!.offsetHeight;
      const wide = el!.parentElement?.clientWidth ?? 360;
      const inside = (v: number) => Math.max(w / 2 + 4, Math.min(wide - w / 2 - 4, v));
      let x = inside(p.x);
      let y = p.y - (look === 'dweep' ? 14 : 20);
      const hitAt = (cx: number) => done.find((d) => cx - w / 2 < d.r + 3 && cx + w / 2 > d.l - 3 && y - h < d.b && y > d.t);
      for (let i = 0; i < 6; i++) {
        const hit = hitAt(x);
        if (!hit) break;
        y = hit.t - 3;
      }
      if (y - h < top) {
        // no room above (small phone, very large letters): under the name of the reading, moved to the nearest free side
        y = top + h;
        for (let d = 0; d < wide; d += 6) {
          const free = [p.x - d, p.x + d].map(inside).find((v) => !hitAt(v));
          if (free === undefined) continue;
          x = free;
          break;
        }
      }
      done.push({ l: x - w / 2, r: x + w / 2, t: y - h, b: y });
      el!.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - h).toFixed(1)}px)`;
      el!.style.opacity = String(p.shown);
      el!.style.setProperty('--pole', `${Math.max(4, p.y - y).toFixed(1)}px`);
      el!.style.setProperty('--foot', `${(p.x - x).toFixed(1)}px`);
    }
  };
  React.useImperativeHandle(ref, () => ({ place: lay }));
  useLayout(() => {
    if (last.current) lay(last.current);
  });
  return (
    <>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          ref={(el) => {
            if (el) els.current.set(k, el);
            else els.current.delete(k);
          }}
          data-testid={`palm-tag-mount-${k}`}
          onClick={() => onTap?.({ type: 'mount', k })}
          style={{ opacity: 0 }}
          className="dj-palm-tag absolute left-0 top-0 whitespace-nowrap text-center text-xs font-bold leading-tight cursor-pointer"
          data-mount={k}
        >
          {shortMount(language, k)}
          <span className="block text-[0.6875rem] font-medium">{pick(language, LEVEL_LABEL[mountLevel(reading, k)!])}</span>
        </button>
      ))}
    </>
  );
});
Tags.displayName = 'Tags';

export const PalmPicture: React.FC<{
  language: Language;
  look: PalmLook;
  reading: PalmReading | null;
  hand: PalmHand;
  focus: PalmFocus;
  top?: number;
  bottom?: number;
  tags?: boolean;
  /** In a tool screen, over the page. */
  over?: boolean;
  onTap?: (f: PalmFocus) => void;
}> = ({ language, look, reading, hand, focus, top = 0, bottom = 0, tags, over, onTap }) => {
  const { stage, flat } = useContext(StageContext);
  const el = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<{ place: (at: (k: ParvatKey) => Placed) => void } | null>(null);
  const tap = useRef(onTap);
  tap.current = onTap;
  const host = useRef<StageHost | null>(null);
  const view: StageView = { focus, top, bottom };
  const seen = useRef(view);
  seen.current = view;
  useLayout(() => {
    if (!stage || !el.current) return;
    const h: StageHost = { el: el.current, view: seen.current, over, onTap: (f) => tap.current?.(f), onPlace: (at) => tagRef.current?.place(at) };
    host.current = h;
    const off = stage.attach(h);
    return () => {
      host.current = null;
      off();
    };
  }, [stage]);
  const id = focus.type === 'all' ? 'all' : `${focus.type}-${focus.k}`;
  useLayout(() => {
    if (!host.current) return;
    host.current.view = seen.current;
    stage?.update(host.current);
  }, [stage, id, top, bottom]);
  if (look === 'pothi' || flat) return <FlatHand language={language} ink={look === 'pothi' ? 'etch' : 'glass'} reading={reading} hand={reading?.hand ?? hand} view={view} labels={look === 'pothi' && tags} onTap={onTap} />;
  return (
    <div ref={el} data-testid="palm-picture" data-look={look} className="absolute inset-0 overflow-hidden">
      {tags && reading && stage && <Tags ref={tagRef} language={language} look={look} reading={reading} top={top} onTap={onTap} />}
    </div>
  );
};

// ═══ The page ═══
export const PalmLookPage: React.FC<{ look: PalmLook; children: React.ReactNode }> = ({ look, children }) => {
  useSkyTopBar();
  return (
    <div data-testid="palm-look-page" data-look={look} className={`${palmLookClass(look)} dj-sky-hero dj-palm-page relative overflow-hidden`}>
      {children}
    </div>
  );
};

export const PalmLookSwitch: React.FC<{ language: Language; look: PalmLook; onChange: (l: PalmLook) => void }> = ({ language, look, onChange }) => (
  <div data-testid="palm-look-switch" className="flex items-center gap-2">
    <span className="shrink-0 text-xs font-semibold text-dj-muted">{pick(language, { or: 'ରୂପ', hi: 'रूप', en: 'Look' })}</span>
    <div role="radiogroup" aria-label={pick(language, { or: 'ହସ୍ତରେଖା ପୃଷ୍ଠାର ରୂପ', hi: 'हस्तरेखा पेज का रूप', en: 'Look of the palm page' })} className="flex min-w-0 flex-1 gap-1.5">
      {PALM_LOOKS.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={look === id} data-testid={`palm-look-switch-${id}`} onClick={() => onChange(id)} className={`min-h-[2.75rem] min-w-0 flex-1 rounded-xl border px-1 text-[0.8125rem] font-bold leading-tight cursor-pointer ${look === id ? 'dj-palm-cta border-transparent' : 'dj-palm-ghost'}`}>
          {pick(language, PALM_LOOK_LABEL[id])}
        </button>
      ))}
    </div>
  </div>
);

/** Height of a part of the page in px, 0 before it is on screen. */
function useHeight(): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useLayout(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setH(Math.round(el.getBoundingClientRect().height));
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, h];
}

const headHeight = () => (typeof document === 'undefined' ? 60 : parseInt(getComputedStyle(document.documentElement).getPropertyValue('--dj-head-h'), 10) || 60);

const CornerButton: React.FC<{ language: Language; onClick: () => void }> = ({ language, onClick }) => (
  <button type="button" data-testid="palm-open-3d" onClick={onClick} aria-label={pick(language, { or: 'ହାତକୁ 3D ରେ ଦେଖନ୍ତୁ', hi: 'हाथ को 3D में देखें', en: 'See the hand in 3D' })} className="dj-palm-ghost flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold cursor-pointer active:scale-95">
    <Rotate3d className="h-5 w-5" aria-hidden="true" />
    3D
  </button>
);

const Leaves: React.FC = () => (
  <div className="dj-palm-frame pointer-events-none absolute inset-0" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
  </div>
);

const TITLE: Record<PalmLook, Tri> = {
  dweep: { or: 'ଆପଣଙ୍କ ହାତର ଦୁନିଆ', hi: 'आपके हाथ की दुनिया', en: 'The world of your hand' },
  graha: { or: 'ପାପୁଲିରେ ଗ୍ରହମାନଙ୍କ ପର୍ବତ', hi: 'हथेली पर ग्रहों के पर्वत', en: 'Mounts of the planets on your palm' },
  pothi: { or: 'ପାପୁଲି, ଯେପରି ଗ୍ରନ୍ଥ ପଢ଼େ', hi: 'हथेली, जैसी ग्रंथ पढ़ते हैं', en: 'The palm as the books read it' },
};

export interface LookWelcomeProps {
  language: Language;
  look: PalmLook;
  hand: PalmHand;
  busy: boolean;
  onHand: (h: PalmHand) => void;
  onLook: (l: PalmLook) => void;
  onCamera: () => void;
  onGallery: () => void;
  onManual: () => void;
  onSources: () => void;
  on3D: () => void;
}

export const LookWelcome: React.FC<LookWelcomeProps> = ({ language, look, hand, busy, onHand, onLook, onCamera, onGallery, onManual, onSources, on3D }) => {
  const [foot, footH] = useHeight();
  const t = (x: Tri) => pick(language, x);
  const second = 'dj-palm-ghost flex min-h-[3rem] min-w-0 items-center justify-center gap-2 rounded-full px-2 text-sm font-bold leading-tight cursor-pointer disabled:opacity-60 active:scale-[0.98]';
  return (
    <div data-testid="palm-welcome">
      <section className="dj-palm-first relative flex flex-col">
        <div className="dj-palm-sky absolute inset-0">
          <PalmPicture language={language} look={look} reading={null} hand={hand} focus={{ type: 'all' }} top={headHeight() + (look === 'pothi' ? 26 : 8)} bottom={Math.max(0, footH - (look === 'pothi' ? 0 : 46))} />
          {look === 'pothi' ? <Leaves /> : <div className="dj-palm-shade pointer-events-none absolute inset-0" />}
        </div>
        <div className={`relative flex ${look === 'pothi' ? `px-9 pt-8 ${hand === 'left' ? '' : 'justify-end'}` : 'justify-end px-3 pt-1'}`}>
          <CornerButton language={language} onClick={on3D} />
        </div>
        <div className="pointer-events-none min-h-[15rem] flex-1" />
        <div ref={foot} className={`relative mx-auto w-full max-w-xl space-y-3 pt-1 text-center ${look === 'pothi' ? 'px-10 pb-10' : 'px-4 pb-4'}`}>
          <div>
            <h1 className="dj-palm-title text-2xl font-bold leading-tight">{t(TITLE[look])}</h1>
            <p className="dj-palm-title mt-0.5 text-sm font-medium">{t({ or: 'ପ୍ରତି ଅର୍ଥ ଗ୍ରନ୍ଥର ନାମ ସହିତ', hi: 'हर अर्थ ग्रंथ के नाम के साथ', en: 'Every meaning with the name of its book' })}</p>
          </div>
          <div role="radiogroup" className="dj-palm-ghost mx-auto inline-flex rounded-full p-[0.1875rem]">
            {(['right', 'left'] as PalmHand[]).map((h) => (
              <button key={h} type="button" role="radio" aria-checked={hand === h} data-testid={`palm-hand-${h}`} onClick={() => onHand(h)} className={`min-h-[2.625rem] rounded-full px-4 text-sm font-bold cursor-pointer ${hand === h ? 'dj-palm-on bg-dj-accent text-dj-on-accent' : ''}`}>
                {t(HAND_LABEL[h])}
              </button>
            ))}
          </div>
          <button type="button" data-testid="palm-start-camera" disabled={busy} onClick={onCamera} className="dj-palm-cta flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-full px-4 text-lg font-bold cursor-pointer disabled:opacity-60 active:scale-[0.98]">
            <ScanLine className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
            {t({ or: 'ହାତ ସ୍କାନ୍ କରନ୍ତୁ', hi: 'हाथ स्कैन करें', en: 'Scan your hand' })}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="palm-start-gallery" disabled={busy} onClick={onGallery} className={second}>
              <ImageIcon className="h-[1.125rem] w-[1.125rem] shrink-0 text-dj-accent" aria-hidden="true" />
              {busy ? t({ or: 'ଫଟୋ ପଢ଼ାଯାଉଛି…', hi: 'फोटो पढ़ी जा रही है…', en: 'Reading…' }) : t({ or: 'ଗ୍ୟାଲେରୀ ଫଟୋ', hi: 'गैलरी से फोटो', en: 'From gallery' })}
            </button>
            <button type="button" data-testid="palm-start-manual" disabled={busy} onClick={onManual} className={second}>
              <PenLine className="h-[1.125rem] w-[1.125rem] shrink-0 text-dj-accent" aria-hidden="true" />
              {t({ or: 'ନିଜେ ବାଛନ୍ତୁ', hi: 'खुद चुनकर भरें', en: 'Pick yourself' })}
            </button>
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-xl space-y-3 px-4 pb-4 pt-1">
        <PalmTrustCard language={language} onSources={onSources} />
        <PalmLookSwitch language={language} look={look} onChange={onLook} />
      </div>
    </div>
  );
};

const HUB: { id: PalmHubId; icon: LucideIcon; name: Tri }[] = [
  { id: 'rekha', icon: Spline, name: { or: 'ରେଖା', hi: 'रेखाएँ', en: 'Lines' } },
  { id: 'parvat', icon: Mountain, name: { or: 'ପର୍ବତ', hi: 'पर्वत', en: 'Mounts' } },
  { id: 'banavat', icon: Hand, name: { or: 'ଗଢ଼ଣ', hi: 'बनावट', en: 'Shape' } },
  { id: 'chinh', icon: Sparkles, name: { or: 'ଚିହ୍ନ', hi: 'चिह्न', en: 'Marks' } },
  { id: 'milan', icon: HeartHandshake, name: { or: 'ଯୋଡ଼ି', hi: 'जोड़ी', en: 'Couple' } },
  { id: 'patrika', icon: BookOpen, name: { or: 'ପତ୍ରିକା', hi: 'पत्रिका', en: 'Report' } },
];

/** Six in an arc where there is room for them, else three and three. */
function useSix(on: boolean): boolean {
  const [six, setSix] = useState(true);
  useLayout(() => {
    if (!on) return;
    const fit = () => setSix(window.innerWidth / parseFloat(getComputedStyle(document.documentElement).fontSize) > 21.5);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [on]);
  return six;
}

export interface LookHomeProps {
  language: Language;
  look: PalmLook;
  reading: PalmReading;
  name: string;
  dateLabel: string;
  summary: string;
  hubFacts: Partial<Record<PalmHubId, string>>;
  arrive: boolean;
  /** The other hand has a reading of its own already. */
  otherKept: boolean;
  onLook: (l: PalmLook) => void;
  onOpenHub: (id: PalmHubId) => void;
  onResult: () => void;
  onTap: (f: PalmFocus) => void;
  onPdf: () => void;
  onCard: () => void;
  onNewScan: () => void;
  onOther: () => void;
  onSwapHand: () => void;
  on3D: () => void;
}

export const LookHome: React.FC<LookHomeProps> = ({ language, look, reading, name, dateLabel, summary, hubFacts, arrive, otherKept, onLook, onOpenHub, onResult, onTap, onPdf, onCard, onNewScan, onOther, onSwapHand, on3D }) => {
  const [foot, footH] = useHeight();
  const [strip, stripH] = useHeight();
  const six = useSix(look === 'graha');
  const t = (x: Tri) => pick(language, x);
  const other: PalmHand = reading.hand === 'right' ? 'left' : 'right';
  const touch: Record<PalmLook, Tri> = {
    dweep: { or: 'ନଦୀ ବା ପାହାଡ଼ ଛୁଇଁ ପଢ଼ନ୍ତୁ', hi: 'नदी या पहाड़ छूकर पढ़ें', en: 'Touch a river or mountain to read' },
    graha: { or: 'ରେଖା ବା ଗ୍ରହ ଛୁଅନ୍ତୁ, ହାତ ଘୁରାନ୍ତୁ', hi: 'रेखा या ग्रह छुएँ, हाथ घुमाएँ', en: 'Touch a line or planet, turn the hand' },
    pothi: { or: 'ରେଖା ବା ପର୍ବତ ଛୁଇଁ ପଢ଼ନ୍ତୁ', hi: 'रेखा या पर्वत छूकर पढ़ें', en: 'Touch a line or mount to read' },
  };
  return (
    <div data-testid="palm-home" className={arrive ? 'dj-palm-arrive' : ''}>
      <section className="dj-palm-first relative flex flex-col">
        <div className="dj-palm-sky absolute inset-0">
          <PalmPicture language={language} look={look} reading={reading} hand={reading.hand} focus={{ type: 'all' }} top={headHeight() + stripH - (look === 'pothi' ? 4 : 14)} bottom={Math.max(0, footH - (look === 'dweep' ? 34 : look === 'graha' ? 40 : 0))} tags onTap={onTap} />
          {look !== 'pothi' && <div className="dj-palm-shade pointer-events-none absolute inset-0" />}
        </div>
        <div ref={strip} data-testid="palm-profile" className="relative flex items-center gap-2.5 px-3.5 pb-1 pt-1">
          {reading.photo && <img src={reading.photo} alt="" className="h-11 w-9 shrink-0 rounded-lg border border-dj-line object-cover" />}
          <div className="dj-palm-title min-w-0 flex-1">
            <div className="truncate text-lg font-bold leading-tight">{name}</div>
            <div className="truncate text-xs">
              {t(HAND_LABEL[reading.hand])} · {dateLabel}
              {reading.source === 'photo' ? ` · ${t(ORIGIN_LABEL.photo)}` : ''}
            </div>
          </div>
          <CornerButton language={language} onClick={on3D} />
        </div>
        <div className="pointer-events-none min-h-[17rem] flex-1" />
        <div ref={foot} className="relative mx-auto w-full max-w-xl px-2.5 pb-2.5">
          {reading.seenHand && (
            <div data-testid="palm-wrong-hand" className="dj-palm-panel mb-2 flex items-center gap-2 rounded-2xl p-2 pl-3 text-[0.8125rem] font-semibold leading-snug">
              <span className="min-w-0 flex-1">
                {reading.seenHand === 'left'
                  ? t({ or: 'ଏହି ଫଟୋ ବାମ ହାତ ପରି ଲାଗୁଛି।', hi: 'यह फोटो बाएँ हाथ जैसी लगती है।', en: 'This photo looks like a left hand.' })
                  : t({ or: 'ଏହି ଫଟୋ ଡାହାଣ ହାତ ପରି ଲାଗୁଛି।', hi: 'यह फोटो दाएँ हाथ जैसी लगती है।', en: 'This photo looks like a right hand.' })}
              </span>
              <button type="button" data-testid="palm-swap-hand" onClick={onSwapHand} className="dj-palm-cta min-h-[2.75rem] shrink-0 rounded-full px-3.5 font-bold cursor-pointer">
                {t({ or: 'ହାତ ବଦଳାନ୍ତୁ', hi: 'हाथ बदलें', en: 'Change hand' })}
              </button>
            </div>
          )}
          <div className="dj-palm-panel rounded-3xl p-2.5">
            <div className="flex items-center gap-2.5 px-1 pb-2.5">
              <span className="min-w-0 flex-1">
                <b data-testid="palm-summary" className="block text-base leading-snug">
                  {summary}
                </b>
                <span className="block text-xs text-dj-muted">{t(touch[look])}</span>
              </span>
              <button type="button" data-testid="palm-quick-scan" onClick={onNewScan} className="dj-palm-cta flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold cursor-pointer active:scale-95">
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                {t({ or: 'ନୂଆ ସ୍କାନ୍', hi: 'नया स्कैन', en: 'New scan' })}
              </button>
            </div>
            <ResultButton lang={language} reading={reading} onOpen={onResult} />
            <div data-testid="palm-hub-grid" className={`dj-palm-hubs grid ${look === 'graha' && six ? 'dj-palm-arc grid-cols-6' : 'grid-cols-3 gap-2'}`}>
              {HUB.map((h, i) => (
                <button key={h.id} type="button" data-testid={`palm-hub-${h.id}`} data-hub={h.id} onClick={() => onOpenHub(h.id)} style={{ '--i': i } as React.CSSProperties} className="dj-palm-hub flex min-w-0 flex-col items-center justify-center gap-0.5 text-center text-[0.8125rem] font-bold leading-tight cursor-pointer active:scale-[0.97]">
                  <span className="dj-palm-hub-pic grid place-items-center">
                    <h.icon className="h-[1.3125rem] w-[1.3125rem]" aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate">{t(h.name)}</span>
                  <span data-testid={`palm-hub-fact-${h.id}`} className="dj-palm-fact block max-w-full text-[0.6875rem] font-medium leading-tight">
                    {hubFacts[h.id]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-xl space-y-3 px-2.5 pb-4 pt-1">
        <ResultButton lang={language} reading={reading} onOpen={onResult} peek />
        <div data-testid="palm-quick-row" className="grid grid-cols-3 gap-2">
          {[
            { id: 'pdf', icon: FileText, label: 'PDF', on: onPdf },
            { id: 'card', icon: MessageCircle, label: t({ or: 'କାର୍ଡ', hi: 'कार्ड', en: 'Card' }), on: onCard },
            {
              id: 'other',
              icon: ArrowLeftRight,
              label: otherKept
                ? other === 'left'
                  ? t({ or: 'ବାମ ହାତ ଦେଖନ୍ତୁ', hi: 'बायाँ हाथ देखें', en: 'See left hand' })
                  : t({ or: 'ଡାହାଣ ହାତ ଦେଖନ୍ତୁ', hi: 'दायाँ हाथ देखें', en: 'See right hand' })
                : other === 'left'
                  ? t({ or: 'ବାମ ହାତ ଭରନ୍ତୁ', hi: 'बायाँ हाथ भरें', en: 'Fill left hand' })
                  : t({ or: 'ଡାହାଣ ହାତ ଭରନ୍ତୁ', hi: 'दायाँ हाथ भरें', en: 'Fill right hand' }),
              on: onOther,
            },
          ].map((q) => (
            <button key={q.id} type="button" data-testid={`palm-quick-${q.id}`} onClick={q.on} className="dj-palm-ghost flex min-h-[3rem] min-w-0 items-center justify-center gap-1.5 rounded-2xl px-1.5 text-[0.8125rem] font-bold leading-tight cursor-pointer active:scale-[0.98]">
              <q.icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-dj-accent" aria-hidden="true" />
              {q.label}
            </button>
          ))}
        </div>
        <PalmLookSwitch language={language} look={look} onChange={onLook} />
      </div>
    </div>
  );
};

/** A page of the old book round a tool (look "Samudrik Pothi"). */
export const PothiPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="dj-palm-paper relative min-h-[70dvh] px-[1.875rem] py-[1.875rem]">
    <Leaves />
    <div className="relative">{children}</div>
  </div>
);
