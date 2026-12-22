import React from 'react';
import {
  BookMarked,
  BookOpen,
  BookmarkPlus,
  CalendarDays,
  Clock,
  Compass,
  Eye,
  Gem,
  Grid,
  HeartHandshake,
  Layers,
  MessageCircle,
  Moon,
  Orbit,
  PenLine,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Star,
  Sun,
  TreePine,
  Users,
  Zap,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { RashiEmblem } from './RashiEmblem';
import type { BirthChartData } from '../../types/jataka';
import type { KundaliLook } from '../../core/jataka/kundaliLook';
import { DashaRibbonCard, HubGraphic, KundaliLookSwitch, KundaliMandala, ShadbalaBars } from './KundaliLooks';

/** What a Kundali tool opens: a section of the Kundali, or one of the actions below. */
export type KundaliToolId =
  | 'overview'
  | 'chart'
  | 'chart3d'
  | 'planets'
  | 'specialLagnas'
  | 'panchanga'
  | 'avakhada'
  | 'shadbala'
  | 'ashtakavarga'
  | 'maitri'
  | 'vimsopaka'
  | 'vargottama'
  | 'avasthas'
  | 'charts'
  | 'dashas'
  | 'bhavas'
  | 'lifeDomains'
  | 'yogas'
  | 'granth'
  | 'predictions'
  | 'dailyGuide'
  | 'gochara'
  | 'yearly'
  | 'nadi'
  | 'kp'
  | 'jaimini'
  | 'chalit'
  | 'remedies'
  | 'sacredNakshatra'
  | 'print'
  | 'share'
  | 'save';

type Tri = { or: string; hi: string; en: string };
export type KundaliToolTone = 'accent' | 'info' | 'good' | 'warm' | 'bad' | 'plum';

export interface KundaliTool {
  id: KundaliToolId;
  label: Tri;
  icon: React.ComponentType<{ className?: string }>;
}

export type KundaliHubId = 'janma' | 'chakra' | 'bal' | 'dasha' | 'phal' | 'upay';

export interface KundaliHub {
  id: KundaliHubId;
  title: Tri;
  tone: KundaliToolTone;
  icon: React.ComponentType<{ className?: string }>;
  tools: readonly KundaliTool[];
}

/**
 * The phone Kundali home shows only these six options. Every part of the Kundali sits inside the
 * option it belongs to: an option opens on its own screen with a row of its tools at the top.
 */
export const KUNDALI_HUBS: readonly KundaliHub[] = [
  {
    id: 'janma',
    title: { or: 'ଜନ୍ମ ବିବରଣୀ', hi: 'जन्म विवरण', en: 'Birth details' },
    tone: 'warm',
    icon: Moon,
    tools: [
      { id: 'panchanga', label: { or: 'ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', hi: 'जन्म पंचांग', en: 'Birth Panchang' }, icon: Moon },
      { id: 'avakhada', label: { or: 'ଅବକହଡ଼ା', hi: 'अवकहड़ा', en: 'Avakhada' }, icon: Compass },
      { id: 'specialLagnas', label: { or: 'ବିଶେଷ ଲଗ୍ନ', hi: 'विशेष लग्न', en: 'Special Lagnas' }, icon: Star },
      { id: 'sacredNakshatra', label: { or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ', hi: 'नक्षत्र वृक्ष', en: 'Nakshatra tree' }, icon: TreePine },
    ],
  },
  {
    id: 'chakra',
    title: { or: 'ଚକ୍ର ଓ ପଦ୍ଧତି', hi: 'चक्र व पद्धति', en: 'Charts & systems' },
    tone: 'accent',
    icon: Grid,
    tools: [
      { id: 'chart', label: { or: 'ଚକ୍ର ଓ ୧୬ ବର୍ଗ', hi: 'चक्र व १६ वर्ग', en: 'Charts D1–D60' }, icon: Grid },
      { id: 'planets', label: { or: 'ଗ୍ରହ ସ୍ଫୁଟ', hi: 'ग्रह स्पष्ट', en: 'Planets' }, icon: Sun },
      { id: 'avasthas', label: { or: 'ଗ୍ରହ ଅବସ୍ଥା', hi: 'ग्रह अवस्था', en: 'Planet states' }, icon: Orbit },
      { id: 'chalit', label: { or: 'ଭାବ ଚଳିତ', hi: 'भाव चलित', en: 'Bhava Chalit' }, icon: Grid },
      { id: 'kp', label: { or: 'KP ପଦ୍ଧତି', hi: 'KP पद्धति', en: 'KP system' }, icon: Compass },
      { id: 'jaimini', label: { or: 'ଜୈମିନି', hi: 'जैमिनी', en: 'Jaimini' }, icon: Star },
    ],
  },
  {
    id: 'bal',
    title: { or: 'ଗ୍ରହ ବଳ', hi: 'ग्रहों का बल', en: 'Planet strength' },
    tone: 'info',
    icon: Zap,
    tools: [
      { id: 'shadbala', label: { or: 'ଷଡ଼ବଳ', hi: 'षड्बल', en: 'Shadbala' }, icon: Zap },
      { id: 'ashtakavarga', label: { or: 'ଅଷ୍ଟକବର୍ଗ', hi: 'अष्टकवर्ग', en: 'Ashtakavarga' }, icon: Layers },
      { id: 'maitri', label: { or: 'ଗ୍ରହ ମୈତ୍ରୀ', hi: 'ग्रह मैत्री', en: 'Planet friendship' }, icon: Users },
      { id: 'vimsopaka', label: { or: 'ବିଂଶୋପକ', hi: 'विंशोपक', en: 'Vimsopaka' }, icon: Shield },
      { id: 'vargottama', label: { or: 'ବର୍ଗୋତ୍ତମ', hi: 'वर्गोत्तम', en: 'Vargottama' }, icon: Gem },
    ],
  },
  {
    id: 'dasha',
    title: { or: 'ଦଶା ଓ ଗୋଚର', hi: 'दशा व गोचर', en: 'Dasha & transits' },
    tone: 'good',
    icon: Clock,
    tools: [
      { id: 'dashas', label: { or: 'ମହାଦଶା', hi: 'महादशा', en: 'Dasha' }, icon: Clock },
      { id: 'dailyGuide', label: { or: 'ଆଜି ମୋ ପାଇଁ', hi: 'आज मेरे लिए', en: 'Today for me' }, icon: Sun },
      { id: 'gochara', label: { or: 'ଗୋଚର ଓ ସାଢ଼େସାତୀ', hi: 'गोचर व साढ़ेसाती', en: 'Transits' }, icon: Eye },
      { id: 'yearly', label: { or: 'ବର୍ଷ ଫଳ', hi: 'वर्ष फल', en: 'Year ahead' }, icon: CalendarDays },
    ],
  },
  {
    id: 'phal',
    title: { or: 'ଫଳାଦେଶ ଗ୍ରନ୍ଥ', hi: 'फलादेश ग्रंथ', en: 'Readings book' },
    tone: 'plum',
    icon: BookOpen,
    tools: [
      { id: 'overview', label: { or: 'ଜୀବନ ସାର', hi: 'जीवन सार', en: 'Life summary' }, icon: Sparkles },
      { id: 'granth', label: { or: 'ଫଳ ଗ୍ରନ୍ଥ', hi: 'फल ग्रंथ', en: 'Book of readings' }, icon: BookOpen },
    ],
  },
  {
    id: 'upay',
    title: { or: 'ଉପଚାର ଓ ରତ୍ନ', hi: 'उपाय व रत्न', en: 'Remedies & gems' },
    tone: 'bad',
    icon: HeartHandshake,
    tools: [{ id: 'remedies', label: { or: 'ଉପଚାର ଓ ରତ୍ନ', hi: 'उपाय व रत्न', en: 'Remedies & gems' }, icon: HeartHandshake }],
  },
];

/** The quick actions under the options (they act at once, they are not screens). */
export const KUNDALI_ACTIONS: readonly KundaliTool[] = [
  { id: 'print', label: { or: 'କୁଣ୍ଡଳୀ ବହି (PDF)', hi: 'कुण्डली किताब (PDF)', en: 'Kundali book (PDF)' }, icon: ScrollText },
  { id: 'share', label: { or: 'WhatsApp କାର୍ଡ', hi: 'WhatsApp कार्ड', en: 'WhatsApp card' }, icon: MessageCircle },
];

/** Tools that open a screen, in option order (for the screen's previous / next buttons). */
export const KUNDALI_SCREEN_TOOLS: readonly KundaliTool[] = KUNDALI_HUBS.flatMap(h => h.tools);

/** Sections that are no screen of their own on a phone, and where they are read instead. */
const MOVED_TOOLS: Partial<Record<KundaliToolId, KundaliToolId>> = {
  // The book of readings holds these chapters, so they are not a second screen of their own.
  predictions: 'granth',
  lifeDomains: 'granth',
  bhavas: 'granth',
  yogas: 'granth',
  nadi: 'granth',
  // The graphs repeated Shadbala, Ashtakavarga, Vimsopaka and the year: each is in its own tool.
  charts: 'shadbala',
  // The 3D sky is the chart screen drawn in 3D (the chart's style row has 3D).
  chart3d: 'chart',
};

/** The chapter of the book of readings a moved section opens on. */
const GRANTH_CHAPTER_OF: Partial<Record<KundaliToolId, string>> = {
  predictions: 'jeevan',
  lifeDomains: 'kshetra',
  bhavas: 'bhava',
  yogas: 'dosha',
  nadi: 'nadi',
};

/** The screen a section opens on a phone (readings are in the book, graphs in their own tool). */
export function phoneScreenFor(id: KundaliToolId): KundaliToolId {
  return MOVED_TOOLS[id] ?? id;
}

/** For a section read in the book of readings: the chapter to open (undefined = first page). */
export function granthChapterFor(id: string): string | undefined {
  return GRANTH_CHAPTER_OF[id as KundaliToolId];
}

export function findKundaliTool(id: string): KundaliTool | undefined {
  return KUNDALI_SCREEN_TOOLS.find(t => t.id === id) ?? KUNDALI_ACTIONS.find(t => t.id === id);
}

export function findKundaliHub(toolId: string): KundaliHub | undefined {
  return KUNDALI_HUBS.find(h => h.tools.some(t => t.id === toolId));
}

export function kundaliToolTone(id: string): KundaliToolTone {
  return findKundaliHub(id)?.tone || 'accent';
}

/** Seal colour of each option on the Patrika look. */
const PATRIKA_SEAL: Record<KundaliHubId, string> = {
  janma: '#c2410c',
  chakra: '#a16207',
  bal: '#0369a1',
  dasha: '#047857',
  phal: '#7e22ce',
  upay: '#be123c',
};

const L = (language: Language, tri: Tri) => (language === 'or' ? tri.or : language === 'hi' ? tri.hi : tri.en);

interface HomeProps {
  language: Language;
  /** True once birth details were entered, loaded, remembered or the sample is shown. */
  hasDetails: boolean;
  nativeName: string;
  nativePhotoUrl?: string;
  birthLine: string;
  rashiSign: string;
  rashiLabel: string;
  isSampleActive: boolean;
  onEdit: () => void;
  onLoadSample: () => void;
  onResetToMine: () => void;
  /** A quick action (PDF book, WhatsApp card). */
  onOpenTool: (id: KundaliToolId) => void;
  /** Opens one of the six options on its own screen. */
  onOpenHub: (id: KundaliHubId) => void;
  /** One live line per option, worked out from this Kundali (e.g. the running dasha). */
  hubFacts?: Partial<Record<KundaliHubId, string>>;
  /** Opens the marriage match page. */
  onOpenMilan?: () => void;
  /** Saves this Kundali among the family's profiles. */
  onSave: () => void;
  /** The chart card (chart, style switch and key facts). */
  chartSlot: React.ReactNode;
  /** Marriage match door on the welcome card (before any details are given). */
  milanSlot?: React.ReactNode;
  toast?: string;
  /** Look of the page (owner's choice, 22 Dec 2026): Mandal (default), Patrika or Rangeen. */
  look?: KundaliLook;
  onChangeLook?: (look: KundaliLook) => void;
  /** The chart, for the pictures of the Mandal and Rangeen looks. */
  chartData?: BirthChartData;
  /** Lagna, Moon sign, nakshatra and dasha in words, for the Patrika facts. */
  patrikaFacts?: { label: string; value: string }[];
}

/**
 * The phone Kundali page: who it is for, the chart, six options and two quick actions. Every part
 * of the Kundali is inside one option, which opens on its own screen, so the page stays short.
 */
export const JatakaPhoneHome: React.FC<HomeProps> = ({
  language,
  hasDetails,
  nativeName,
  nativePhotoUrl,
  birthLine,
  rashiSign,
  rashiLabel,
  isSampleActive,
  onEdit,
  onLoadSample,
  onResetToMine,
  onOpenTool,
  onOpenHub,
  hubFacts,
  onOpenMilan,
  onSave,
  chartSlot,
  milanSlot,
  toast,
  look = 'mandal',
  onChangeLook,
  chartData,
  patrikaFacts,
}) => {
  const [heroView, setHeroView] = React.useState<'mandala' | 'chart'>('mandala');
  const t3 = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const name = nativeName.trim() || t3('ମୋ ଜନ୍ମ କୁଣ୍ଡଳୀ', 'मेरी जन्म कुण्डली', 'My birth chart');

  if (!hasDetails) {
    return (
      <section data-testid="jataka-phone-home" className="lg:hidden print:hidden space-y-3">
        <div data-testid="jataka-phone-welcome" className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-accent/40 bg-dj-surface p-5 text-center shadow-lg">
          <div className="mx-auto h-20 w-20 rounded-full p-[3px] bg-gradient-to-br from-dj-accent to-dj-accent-2 shadow-lg">
            <img
              src="/textures/jataka_royal_seal.jpg"
              alt=""
              width={80}
              height={80}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <h2 className="mt-3 text-xl font-bold leading-snug text-dj-text">
            {t3('ନିଜ ଜନ୍ମ କୁଣ୍ଡଳୀ ବନାନ୍ତୁ', 'अपनी जन्म कुण्डली बनाएँ', 'Make your birth chart')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-dj-muted">
            {t3(
              'ନାମ, ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ଜନ୍ମ ସ୍ଥାନ ଦିଅନ୍ତୁ। ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ ଏହି ଫୋନରେ ତୁରନ୍ତ ତିଆରି ହେବ।',
              'नाम, जन्म तिथि, समय और जन्म स्थान भरें। पूरी कुण्डली इसी फ़ोन पर तुरंत बनेगी।',
              'Enter name, birth date, time and place. The full chart is worked out right on this phone.'
            )}
          </p>
          <button
            type="button"
            data-testid="jataka-phone-start-btn"
            onClick={onEdit}
            className="dj-3d-press mt-4 inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-dj-accent to-dj-accent-2 px-4 text-base font-bold text-dj-on-accent shadow-lg"
          >
            <PenLine className="h-5 w-5" aria-hidden="true" />
            {t3('ଜନ୍ମ ବିବରଣୀ ଦିଅନ୍ତୁ', 'जन्म विवरण भरें', 'Enter birth details')}
          </button>
          <button
            type="button"
            data-testid="jataka-phone-sample-btn"
            onClick={onLoadSample}
            className="mt-2 inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-2xl border border-dj-accent/40 px-4 text-sm font-semibold text-dj-accent"
          >
            <BookMarked className="h-4 w-4" aria-hidden="true" />
            {t3('ଉଦାହରଣ ଦେଖନ୍ତୁ (ଡ. କଲାମ)', 'उदाहरण देखें (डॉ. कलाम)', 'See a sample (Dr. Kalam)')}
          </button>
        </div>
        {milanSlot}
        {/* What the Kundali will hold: the same six options, opened once the details are in */}
        <div data-testid="jataka-phone-preview" className="rounded-3xl border border-dj-line bg-dj-surface p-3">
          <h3 className="px-1 text-sm font-bold text-dj-text">
            {t3('ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ଯାହା ମିଳିବ', 'आपकी कुण्डली में क्या मिलेगा', 'What your Kundali will hold')}
          </h3>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {KUNDALI_HUBS.map(hub => {
              const Icon = hub.icon;
              return (
                <button
                  key={hub.id}
                  type="button"
                  data-testid={`jataka-phone-preview-${hub.id}`}
                  onClick={onEdit}
                  className={`dj-hub-card dj-tone-${hub.tone} dj-3d-press flex min-h-[5.75rem] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 text-center`}
                >
                  <span className={`dj-3d-tile dj-tone-tile-${hub.tone} grid h-10 w-10 place-items-center rounded-xl`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="block w-full text-xs font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section data-testid="jataka-phone-home" className="lg:hidden print:hidden space-y-3">
      {/* Who the Kundali is for */}
      <div data-testid="jataka-mobile-profile-pill" className="dj-gloss flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-2.5 shadow-md">
        <button
          type="button"
          onClick={onEdit}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          aria-label={t3('ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Change birth details')}
        >
          <span className="relative h-12 w-12 shrink-0">
            <span className="block h-full w-full rounded-full p-[2px] bg-gradient-to-br from-dj-accent to-dj-accent-2">
              <img
                src={nativePhotoUrl || '/textures/jataka_royal_seal.jpg'}
                alt=""
                width={48}
                height={48}
                className="h-full w-full rounded-full object-cover"
              />
            </span>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-dj-accent bg-dj-surface">
              <RashiEmblem sign={rashiSign} size={13} variant="cosmic" />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-bold leading-tight text-dj-text">{name}</span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 rounded-md bg-dj-accent/15 px-1.5 py-px text-xs font-semibold text-dj-accent">{rashiLabel}</span>
              <span className="truncate text-xs text-dj-muted">{birthLine}</span>
            </span>
          </span>
        </button>
        <button
          type="button"
          data-testid="kundali-tool-save"
          onClick={onSave}
          aria-label={t3('ପରିବାର ତାଲିକାରେ ସେଭ୍ କରନ୍ତୁ', 'परिवार की सूची में सहेजें', 'Save to family list')}
          title={t3('ପରିବାର ତାଲିକାରେ ସେଭ୍ କରନ୍ତୁ', 'परिवार की सूची में सहेजें', 'Save to family list')}
          className="dj-3d-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dj-line bg-dj-surface-2 text-dj-accent"
        >
          <BookmarkPlus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="jataka-pill-edit-btn"
          onClick={onEdit}
          className="dj-3d-press inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent-2 px-3 text-sm font-bold text-dj-on-accent shadow-md"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          {t3('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
        </button>
      </div>

      {isSampleActive && (
        <div data-testid="jataka-phone-sample-banner" className="flex items-center justify-between gap-2 rounded-xl border border-dj-accent/30 bg-dj-accent/10 px-3 py-1.5 text-xs">
          <span className="min-w-0 truncate text-dj-text">
            {t3('ଉଦାହରଣ: ଡ. ଏ.ପି.ଜେ. ଅବଦୁଲ କଲାମ', 'उदाहरण: डॉ. ए.पी.जे. अब्दुल कलाम', 'Sample: Dr. A.P.J. Abdul Kalam')}
          </span>
          <button
            type="button"
            data-testid="jataka-phone-mine-btn"
            onClick={onResetToMine}
            className="inline-flex min-h-[2.25rem] shrink-0 items-center gap-1 rounded-lg border border-dj-accent/40 px-2.5 font-semibold text-dj-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t3('ମୋ କୁଣ୍ଡଳୀ', 'मेरी कुण्डली', 'Mine')}
          </button>
        </div>
      )}

      {onChangeLook && <KundaliLookSwitch look={look} onChange={onChangeLook} />}

      {look === 'patrika' ? (
        <div data-testid="kundali-look-patrika" className="dj-patrika space-y-2.5">
          <div className="dj-patrika-paper relative rounded-3xl p-3 shadow-lg">
            <p className="text-center font-serif text-base font-bold text-dj-accent">
              {t3('॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', '॥ श्री गणेशाय नमः ॥', '॥ Shri Ganeshaya Namah ॥')}
            </p>
            <h2 className="mt-0.5 text-center font-serif text-xl font-bold leading-snug text-dj-text">
              {t3(`${name}ଙ୍କ ଜନ୍ମ ପତ୍ରିକା`, `${name} की जन्म पत्रिका`, `Birth patrika of ${name}`)}
            </h2>
            <p className="text-center text-xs text-dj-muted">{birthLine}</p>
            <div className="mt-2">{chartSlot}</div>
            {patrikaFacts && patrikaFacts.length > 0 && (
              <div data-testid="kundali-patrika-facts" className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                {patrikaFacts.map(f => (
                  <div key={f.label} className="border-b border-dotted border-dj-line pb-1">
                    <span className="text-dj-muted">{f.label}: </span>
                    <span className="font-bold text-dj-text">{f.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {toast && (
            <div role="status" className="rounded-xl border border-dj-good/40 bg-dj-good/10 px-3 py-1.5 text-center text-sm font-semibold text-dj-good">
              {toast}
            </div>
          )}


          <div data-testid="kundali-hub-grid" className="space-y-2">
            {KUNDALI_HUBS.map(hub => {
              const fact = hubFacts?.[hub.id];
              const seal = PATRIKA_SEAL[hub.id];
              return (
                <button
                  key={hub.id}
                  type="button"
                  data-testid={`kundali-hub-${hub.id}`}
                  onClick={() => onOpenHub(hub.id)}
                  className="dj-3d-press flex min-h-[4.25rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-3 py-2.5 text-left shadow-sm"
                  style={{ borderLeft: `6px solid ${seal}` }}
                >
                  <span className="dj-patrika-seal grid h-11 w-11 shrink-0 place-items-center rounded-full font-serif text-lg font-bold" style={{ ['--seal' as string]: seal }}>
                    {L(language, hub.title).charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
                    {fact && (
                      <span data-testid={`kundali-hub-fact-${hub.id}`} className="mt-0.5 block truncate text-xs font-semibold text-dj-muted">
                        {fact}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-dj-muted">›</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div data-testid="kundali-look-hero" className={`rounded-3xl border p-3 shadow-lg ${look === 'mandal' ? 'border-dj-accent/40 bg-gradient-to-b from-dj-accent/10 via-dj-surface to-dj-surface' : 'border-dj-line bg-dj-surface'}`}>
            <div role="tablist" className="mb-2 flex gap-1.5">
              {(['mandala', 'chart'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={heroView === v}
                  data-testid={`kundali-hero-view-${v}`}
                  onClick={() => setHeroView(v)}
                  className={`min-h-[2.5rem] flex-1 rounded-xl text-sm font-bold ${heroView === v ? 'bg-dj-accent/20 text-dj-accent' : 'text-dj-muted'}`}
                >
                  {v === 'mandala' ? t3('ମଣ୍ଡଳ ଚକ୍ର', 'मंडल चक्र', 'Mandal wheel') : t3('କୁଣ୍ଡଳୀ ଚକ୍ର', 'कुण्डली चक्र', 'Kundali chart')}
                </button>
              ))}
            </div>
            {heroView === 'mandala' && chartData ? (
              <div className="flex justify-center"><KundaliMandala chart={chartData} /></div>
            ) : (
              chartSlot
            )}
          </div>
      {toast && (
        <div role="status" className="rounded-xl border border-dj-good/40 bg-dj-good/10 px-3 py-1.5 text-center text-sm font-semibold text-dj-good">
          {toast}
        </div>
      )}


          {look === 'rangeen' && chartData && (
            <div data-testid="kundali-rangeen-bal" className="rounded-3xl border border-dj-line bg-dj-surface p-3.5 shadow-md">
              <h3 className="mb-2 text-[0.9375rem] font-bold text-dj-text">{t3('ଗ୍ରହଙ୍କ ବଳ', 'ग्रहों का बल', 'Strength of the grahas')}</h3>
              <ShadbalaBars chart={chartData} />
            </div>
          )}

          {chartData && <DashaRibbonCard chart={chartData} onOpen={() => onOpenHub('dasha')} tone={look === 'rangeen' ? 'bright' : 'plain'} />}

          <div data-testid="kundali-hub-grid" className={look === 'rangeen' ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-2 gap-2.5'}>
            {KUNDALI_HUBS.map(hub => {
              const Icon = hub.icon;
              const fact = hubFacts?.[hub.id];
              if (look === 'rangeen') {
                return (
                  <button
                    key={hub.id}
                    type="button"
                    data-testid={`kundali-hub-${hub.id}`}
                    onClick={() => onOpenHub(hub.id)}
                    className={`dj-look-tile dj-look-tile-${hub.id} dj-3d-press flex min-h-[6.5rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center shadow-md`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                    <span className="block text-[0.8125rem] font-bold leading-tight">{L(language, hub.title)}</span>
                    {fact && (
                      <span data-testid={`kundali-hub-fact-${hub.id}`} className="line-clamp-2 block text-[0.6875rem] font-semibold leading-snug opacity-95">
                        {fact}
                      </span>
                    )}
                  </button>
                );
              }
              return (
                <button
                  key={hub.id}
                  type="button"
                  data-testid={`kundali-hub-${hub.id}`}
                  onClick={() => onOpenHub(hub.id)}
                  className={`dj-look-tile dj-look-tile-${hub.id} dj-3d-press relative flex min-h-[9.25rem] min-w-0 flex-col overflow-hidden rounded-3xl p-3 text-left shadow-md`}
                >
                  <span className="flex items-start justify-between gap-1">
                    <span className="block text-[0.9375rem] font-bold leading-tight">{L(language, hub.title)}</span>
                    {hub.tools.length > 1 && (
                      <span className="shrink-0 rounded-full bg-black/25 px-2 py-0.5 text-[0.6875rem] font-bold leading-tight">
                        {t3(`${hub.tools.length} ଟି`, `${hub.tools.length} टूल`, `${hub.tools.length} tools`)
                          .replace(/[0-9]/g, d => (language === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : language === 'hi' ? '०१२३४५६७८९' : '0123456789')[Number(d)])}
                      </span>
                    )}
                  </span>
                  {fact && (
                    <span data-testid={`kundali-hub-fact-${hub.id}`} className="mt-1 line-clamp-2 block text-xs font-semibold leading-snug opacity-95">
                      {fact}
                    </span>
                  )}
                  {chartData ? <HubGraphic hub={hub.id} chart={chartData} /> : <Icon className="mt-2 h-7 w-7" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Quick actions */}
      <div data-testid="kundali-quick-row" className="grid grid-cols-3 gap-2">
        {KUNDALI_ACTIONS.map(act => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              data-testid={`kundali-tool-${act.id}`}
              onClick={() => onOpenTool(act.id)}
              className="dj-3d-press flex min-h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dj-line bg-dj-surface px-1 py-2 text-center shadow-sm"
            >
              <Icon className="h-5 w-5 text-dj-accent" aria-hidden="true" />
              <span className="line-clamp-2 text-[0.75rem] font-semibold leading-tight text-dj-text">{L(language, act.label)}</span>
            </button>
          );
        })}
        {onOpenMilan && (
          <button
            type="button"
            data-testid="kundali-milan-btn"
            onClick={onOpenMilan}
            className="dj-3d-press flex min-h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dj-bad/40 bg-dj-surface px-1 py-2 text-center shadow-sm"
          >
            <HeartHandshake className="h-5 w-5 text-dj-bad" aria-hidden="true" />
            <span className="line-clamp-2 text-[0.75rem] font-semibold leading-tight text-dj-bad">
              {t3('ବିବାହ ମିଳନ', 'विवाह मिलान', 'Marriage match')}
            </span>
          </button>
        )}
      </div>
    </section>
  );
};
