// Palm page home (all widths, one column). Before a reading: the 3D hand, a choice of hand and
// three ways in (camera, gallery, fill by hand) with the notice. After a reading: who and when,
// the 3D hand with the reading on it, plain counts, six option cards and a quick row.
// Each option opens its tools on a full screen (see AdvancePalmReader).
import React from 'react';
import {
  BookOpen,
  Camera,
  FileText,
  Hand,
  Heart,
  History,
  ImageIcon,
  Library,
  MessageCircle,
  Mountain,
  PenLine,
  ScanLine,
  ScrollText,
  Shapes,
  ShieldCheck,
  Sparkles,
  Spline,
  type LucideIcon,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { LINE_PATH } from './palmGeometry';
import { LineIcon } from './look/palmPics';
import type { RekhaKey } from './palmShastra1';
import { HAND_LABEL, HAND_NOTE, ORIGIN_LABEL, type PalmHand, type PalmReading } from './palmReading';
import { ResultButton } from './PalmResultTool';
import { LINE_NAME, PALM_NOTICE, PALM_PHOTO_NOTE, pick, type Tri } from './palmSources';

export type PalmToolId =
  | `line-${RekhaKey}`
  | 'mounts'
  | 'shape'
  | 'signs'
  | 'result'
  | 'marks'
  | 'bs-figures'
  | 'kundali-link'
  | 'patrika'
  | 'history'
  | 'sources';

export type PalmHubId = 'rekha' | 'parvat' | 'banavat' | 'chinh' | 'milan' | 'patrika';

type IconT = LucideIcon | React.FC<{ className?: string }>;

/** Every line has its own small picture: the palm with only that line. */
const lineIcon = (k: RekhaKey): IconT => ({ className }: { className?: string }) => <LineIcon path={LINE_PATH[k]} className={className} />;

export interface PalmHub {
  id: PalmHubId;
  title: Tri;
  tone: 'accent' | 'good' | 'info' | 'warm' | 'plum' | 'bad';
  icon: IconT;
  tools: { id: PalmToolId; label: Tri; icon: IconT }[];
  /** The tool a tap on the card opens, when it is not the first one. */
  opens?: PalmToolId;
}

const LINE_ORDER: RekhaKey[] = ['ayu', 'buddhi', 'hridaya', 'bhagya', 'surya', 'vivaha', 'swasthya'];

export const PALM_HUBS: PalmHub[] = [
  {
    id: 'rekha',
    title: { or: 'ରେଖା', hi: 'रेखाएँ', en: 'Lines' },
    tone: 'accent',
    icon: Spline,
    tools: LINE_ORDER.map(k => ({ id: `line-${k}` as PalmToolId, label: LINE_NAME[k], icon: lineIcon(k) })),
  },
  {
    id: 'parvat',
    title: { or: 'ପର୍ବତ', hi: 'पर्वत', en: 'Mounts' },
    tone: 'warm',
    icon: Mountain,
    tools: [{ id: 'mounts', label: { or: 'ପର୍ବତ', hi: 'पर्वत', en: 'Mounts' }, icon: Mountain }],
  },
  {
    id: 'banavat',
    title: { or: 'ହାତର ଗଢ଼ଣ', hi: 'हाथ की बनावट', en: 'Hand shape' },
    tone: 'info',
    icon: Shapes,
    tools: [
      { id: 'shape', label: { or: 'ଗଢ଼ଣ, ବୁଢ଼ା ଆଙ୍ଗୁଠି, ଆଙ୍ଗୁଠି', hi: 'बनावट, अँगूठा, उँगलियाँ', en: 'Shape, thumb, fingers' }, icon: Shapes },
      { id: 'signs', label: { or: 'ଆଉ ଲକ୍ଷଣ', hi: 'और लक्षण', en: 'More signs' }, icon: Hand },
    ],
  },
  {
    id: 'chinh',
    title: { or: 'ଚିହ୍ନ', hi: 'निशान व चिह्न', en: 'Marks & figures' },
    tone: 'plum',
    icon: Sparkles,
    tools: [
      { id: 'marks', label: { or: 'ଦେଖାଯାଇଥିବା ଚିହ୍ନ', hi: 'दिखे निशान', en: 'Marks seen' }, icon: Sparkles },
      { id: 'bs-figures', label: { or: 'ଶଙ୍ଖ, ଚକ୍ର ଭଳି ଆକୃତି', hi: 'शंख, चक्र जैसी आकृतियाँ', en: 'Figures like conch, wheel' }, icon: BookOpen },
    ],
  },
  {
    id: 'milan',
    title: { or: 'ଯୋଡ଼ି ଓ କୁଣ୍ଡଳୀ', hi: 'जोड़ी व कुण्डली', en: 'Couple & Kundali' },
    tone: 'bad',
    icon: Heart,
    tools: [{ id: 'kundali-link', label: { or: 'ଯୋଡ଼ି ମିଳାନ', hi: 'जोड़ी मिलान', en: 'Matching' }, icon: Heart }],
  },
  {
    id: 'patrika',
    title: { or: 'ଫଳ, PDF ଓ ସ୍ରୋତ', hi: 'फल, PDF व स्रोत', en: 'Result, PDF & sources' },
    tone: 'good',
    icon: FileText,
    opens: 'patrika',
    tools: [
      { id: 'result', label: { or: 'ହାତର ଫଳ', hi: 'हाथ का फल', en: 'Result' }, icon: ScrollText },
      { id: 'patrika', label: { or: 'PDF ଓ କାର୍ଡ', hi: 'PDF व कार्ड', en: 'PDF & card' }, icon: FileText },
      { id: 'history', label: { or: 'ପୁରୁଣା ପଢ଼ା', hi: 'पुरानी पढ़ाई', en: 'Past readings' }, icon: History },
      { id: 'sources', label: { or: 'ସ୍ରୋତ ଓ ସୂଚନା', hi: 'स्रोत व सूचना', en: 'Sources & notice' }, icon: Library },
    ],
  },
];

export const PALM_SCREEN_TOOLS = PALM_HUBS.flatMap(h => h.tools);

export function hubOfPalmTool(id: PalmToolId): PalmHub | undefined {
  return PALM_HUBS.find(h => h.tools.some(t => t.id === id));
}

const L = (lang: Language, t: Tri) => pick(lang, t);

const bigBtn =
  'dj-3d-press flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 text-left text-[0.9375rem] font-bold text-dj-text cursor-pointer active:scale-[0.99]';

export const PalmHandChoice: React.FC<{ language: Language; hand: PalmHand; onHand: (h: PalmHand) => void }> = ({ language, hand, onHand }) => (
  <div className="space-y-2">
    <div className="grid grid-cols-2 gap-2" role="radiogroup">
      {(['right', 'left'] as PalmHand[]).map(h => (
        <button
          key={h}
          type="button"
          role="radio"
          aria-checked={hand === h}
          data-testid={`palm-hand-${h}`}
          onClick={() => onHand(h)}
          className={`min-h-[2.75rem] rounded-xl border px-3 text-sm font-bold cursor-pointer ${
            hand === h ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface text-dj-text'
          }`}
        >
          {L(language, HAND_LABEL[h])}
        </button>
      ))}
    </div>
    <p className="text-xs leading-snug text-dj-muted">{L(language, HAND_NOTE)}</p>
  </div>
);

export const PalmTrustCard: React.FC<{ language: Language; onSources?: () => void }> = ({ language, onSources }) => (
  <div data-testid="palm-trust-card" className="dj-gloss dj-gloss-still space-y-1.5 rounded-2xl border border-dj-line bg-dj-surface p-3">
    <div className="flex items-center gap-2 text-sm font-bold text-dj-text">
      <ShieldCheck className="h-4 w-4 text-dj-accent" aria-hidden="true" />
      {L(language, { or: 'ଆପଣ ଜାଣିବା ଦରକାର', hi: 'पहले यह जान लें', en: 'Good to know' })}
    </div>
    {PALM_NOTICE.map(n => (
      <p key={n.en} className="text-xs leading-snug text-dj-muted">
        {L(language, n)}
      </p>
    ))}
    <p className="text-xs leading-snug text-dj-muted">{L(language, PALM_PHOTO_NOTE)}</p>
    {onSources && (
      <button type="button" data-testid="palm-open-sources" onClick={onSources} className="min-h-[2.75rem] text-sm font-bold text-dj-accent underline-offset-2 hover:underline cursor-pointer">
        {L(language, { or: 'ଅର୍ଥ କେଉଁ ଗ୍ରନ୍ଥରୁ ନିଆଯାଇଛି →', hi: 'अर्थ किन ग्रंथों से लिए गए →', en: 'Which books the meanings come from →' })}
      </button>
    )}
  </div>
);

interface WelcomeProps {
  language: Language;
  hand: PalmHand;
  onHand: (h: PalmHand) => void;
  hero: React.ReactNode;
  busy: boolean;
  onCamera: () => void;
  onGallery: () => void;
  onManual: () => void;
  onSources: () => void;
}

export const PalmWelcome: React.FC<WelcomeProps> = ({ language, hand, onHand, hero, busy, onCamera, onGallery, onManual, onSources }) => (
  <div data-testid="palm-welcome" className="space-y-3">
    <div className="space-y-1 px-1">
      <h1 className="text-xl font-black leading-tight text-dj-text">{L(language, { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' })}</h1>
      <p className="text-sm leading-snug text-dj-muted">
        {L(language, {
          or: 'ସାମୁଦ୍ରିକ ପରମ୍ପରା ଅନୁସାରେ ନିଜ ହାତର ରେଖା ଦେଖନ୍ତୁ। ପ୍ରତି ଅର୍ଥ ସହ ତାହାର ଗ୍ରନ୍ଥର ନାମ ଦିଆଯାଏ।',
          hi: 'सामुद्रिक परंपरा के अनुसार अपने हाथ की रेखाएँ देखें। हर अर्थ के साथ उसके ग्रंथ का नाम दिया जाता है।',
          en: 'See the lines of your hand as the Samudrika tradition reads them. Every meaning names the book it comes from.',
        })}
      </p>
    </div>
    <div className="dj-stage overflow-hidden rounded-3xl">{hero}</div>
    <PalmHandChoice language={language} hand={hand} onHand={onHand} />
    <div className="space-y-2">
      <button type="button" data-testid="palm-start-camera" disabled={busy} onClick={onCamera} className={`${bigBtn} border-dj-accent bg-dj-accent text-dj-on-accent disabled:opacity-60`}>
        <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
        {L(language, { or: 'କ୍ୟାମେରାରେ ହାତ ସ୍କାନ୍ କରନ୍ତୁ', hi: 'कैमरे से हाथ स्कैन करें', en: 'Scan your hand with the camera' })}
      </button>
      <button type="button" data-testid="palm-start-gallery" disabled={busy} onClick={onGallery} className={`${bigBtn} disabled:opacity-60`}>
        <ImageIcon className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
        {busy
          ? L(language, { or: 'ଫଟୋ ପଢ଼ାଯାଉଛି…', hi: 'फोटो पढ़ी जा रही है…', en: 'Reading the photo…' })
          : L(language, { or: 'ଗ୍ୟାଲେରୀରୁ ଫଟୋ ବାଛନ୍ତୁ', hi: 'गैलरी से फोटो चुनें', en: 'Pick a photo from the gallery' })}
      </button>
      <button type="button" data-testid="palm-start-manual" disabled={busy} onClick={onManual} className={`${bigBtn} disabled:opacity-60`}>
        <PenLine className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
        {L(language, { or: 'ଫଟୋ ବିନା ନିଜେ ଭରନ୍ତୁ', hi: 'बिना फोटो खुद भरें', en: 'Fill it in yourself, no photo' })}
      </button>
    </div>
    <PalmTrustCard language={language} onSources={onSources} />
  </div>
);

interface HomeProps {
  language: Language;
  reading: PalmReading;
  name: string;
  dateLabel: string;
  summary: string;
  hero: React.ReactNode;
  hubFacts: Partial<Record<PalmHubId, string>>;
  onOpenHub: (id: PalmHubId) => void;
  onResult: () => void;
  onPdf: () => void;
  onCard: () => void;
  onNewScan: () => void;
  arrive: boolean;
}

export const PalmHome: React.FC<HomeProps> = ({ language, reading, name, dateLabel, summary, hero, hubFacts, onOpenHub, onResult, onPdf, onCard, onNewScan, arrive }) => {
  const sourceLine =
    reading.source === 'photo'
      ? L(language, { or: 'ଫଟୋରୁ ଅନୁମାନ, ଆପଣ ବଦଳାଇ ପାରିବେ', hi: 'फोटो से अंदाज़ा, आप बदल सकते हैं', en: 'Guessed from the photo, you can change it' })
      : L(language, ORIGIN_LABEL.mine);
  return (
    <div data-testid="palm-home" className={`space-y-3 ${arrive ? 'dj-palm-arrive' : ''}`}>
      <div data-testid="palm-profile" className="dj-gloss dj-gloss-still flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-3">
        {reading.photo ? (
          <img src={reading.photo} alt="" className="h-14 w-11 shrink-0 rounded-xl border border-dj-line object-cover" />
        ) : (
          <span className="grid h-14 w-11 shrink-0 place-items-center rounded-xl bg-dj-surface-2 text-dj-accent">
            <Hand className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.9375rem] font-bold text-dj-text">{name}</div>
          <div className="truncate text-xs text-dj-muted">
            {L(language, HAND_LABEL[reading.hand])} · {dateLabel}
          </div>
          <div className="truncate text-[0.6875rem] font-semibold text-dj-accent">{sourceLine}</div>
        </div>
      </div>

      <div className="dj-stage overflow-hidden rounded-3xl">{hero}</div>

      <div data-testid="palm-summary" className="rounded-2xl border border-dj-line bg-dj-surface px-3 py-2.5 text-sm font-semibold leading-snug text-dj-text">
        {summary}
      </div>

      <ResultButton lang={language} reading={reading} onOpen={onResult} peek />

      <div data-testid="palm-hub-grid" className="grid grid-cols-2 gap-2.5">
        {PALM_HUBS.map(hub => {
          const Icon = hub.icon;
          const fact = hubFacts[hub.id];
          return (
            <button
              key={hub.id}
              type="button"
              data-testid={`palm-hub-${hub.id}`}
              onClick={() => onOpenHub(hub.id)}
              className={`dj-hub-card dj-tone-${hub.tone} dj-3d-press relative flex min-h-[8rem] min-w-0 flex-col overflow-hidden rounded-3xl border p-3 text-left shadow-md`}
            >
              <span className={`dj-3d-tile dj-tone-tile-${hub.tone} grid h-11 w-11 shrink-0 place-items-center rounded-2xl`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2 block text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
              {fact && (
                <span data-testid={`palm-hub-fact-${hub.id}`} className="dj-tone-text mt-1 line-clamp-2 block text-xs font-semibold leading-snug">
                  {fact}
                </span>
              )}
              <span className="mt-auto line-clamp-2 pt-1.5 text-[0.6875rem] leading-tight text-dj-muted">
                {hub.tools.map(t => L(language, t.label)).join(' · ')}
              </span>
            </button>
          );
        })}
      </div>

      <div data-testid="palm-quick-row" className="grid grid-cols-3 gap-2">
        {[
          { id: 'pdf', icon: FileText, label: { or: 'PDF', hi: 'PDF', en: 'PDF' }, on: onPdf },
          { id: 'card', icon: MessageCircle, label: { or: 'କାର୍ଡ', hi: 'कार्ड', en: 'Card' }, on: onCard },
          { id: 'scan', icon: ScanLine, label: { or: 'ନୂଆ ସ୍କାନ୍', hi: 'नया स्कैन', en: 'New scan' }, on: onNewScan },
        ].map(q => {
          const Icon = q.icon;
          return (
            <button
              key={q.id}
              type="button"
              data-testid={`palm-quick-${q.id}`}
              onClick={q.on}
              className="dj-3d-press flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-2xl border border-dj-line bg-dj-surface px-2 text-xs font-bold text-dj-text cursor-pointer"
            >
              <Icon className="h-5 w-5 text-dj-accent" aria-hidden="true" />
              {L(language, q.label)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
