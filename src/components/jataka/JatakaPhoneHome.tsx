import React from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookmarkPlus,
  Briefcase,
  Building2,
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
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  TreePine,
  Zap,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { RashiEmblem } from './RashiEmblem';

/** What a Kundali tool tile opens: a section of the Kundali, or one of the actions below. */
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
  | 'vimsopaka'
  | 'vargottama'
  | 'avasthas'
  | 'charts'
  | 'dashas'
  | 'bhavas'
  | 'lifeDomains'
  | 'yogas'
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

export interface KundaliToolGroup {
  id: string;
  title: Tri;
  tone: KundaliToolTone;
  tools: readonly KundaliTool[];
}

/**
 * Every part of the Kundali as a small tool, in five groups. Each tile opens its part on its own
 * full screen (the book and the card open their own windows). Short names; the screen bar shows them.
 */
export const KUNDALI_TOOL_GROUPS: readonly KundaliToolGroup[] = [
  {
    id: 'kundali',
    title: { or: 'ମୋ କୁଣ୍ଡଳୀ', hi: 'मेरी कुण्डली', en: 'My Kundali' },
    tone: 'accent',
    tools: [
      { id: 'overview', label: { or: 'ଜୀବନ ସାର', hi: 'जीवन सार', en: 'Life summary' }, icon: Sparkles },
      { id: 'chart', label: { or: 'ଚକ୍ର ଓ ୧୬ ବର୍ଗ', hi: 'चक्र व १६ वर्ग', en: 'Charts D1–D60' }, icon: Grid },
      { id: 'chart3d', label: { or: '୩D ଆକାଶ', hi: '३D आकाश', en: '3D sky' }, icon: Orbit },
      { id: 'planets', label: { or: 'ଗ୍ରହ ସ୍ଫୁଟ', hi: 'ग्रह स्पष्ट', en: 'Planets' }, icon: Sun },
      { id: 'panchanga', label: { or: 'ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', hi: 'जन्म पंचांग', en: 'Birth Panchang' }, icon: Moon },
      { id: 'avakhada', label: { or: 'ଅବକହଡ଼ା', hi: 'अवकहड़ा', en: 'Avakhada' }, icon: Compass },
      { id: 'specialLagnas', label: { or: 'ବିଶେଷ ଲଗ୍ନ', hi: 'विशेष लग्न', en: 'Special Lagnas' }, icon: Star },
      { id: 'avasthas', label: { or: 'ଗ୍ରହ ଅବସ୍ଥା', hi: 'ग्रह अवस्था', en: 'Planet states' }, icon: Orbit },
    ],
  },
  {
    id: 'strength',
    title: { or: 'ଗ୍ରହ ବଳ', hi: 'ग्रहों का बल', en: 'Planet strength' },
    tone: 'info',
    tools: [
      { id: 'shadbala', label: { or: 'ଷଡ଼ବଳ', hi: 'षड्बल', en: 'Shadbala' }, icon: Zap },
      { id: 'ashtakavarga', label: { or: 'ଅଷ୍ଟକବର୍ଗ', hi: 'अष्टकवर्ग', en: 'Ashtakavarga' }, icon: Layers },
      { id: 'vimsopaka', label: { or: 'ବିଂଶୋପକ', hi: 'विंशोपक', en: 'Vimsopaka' }, icon: Shield },
      { id: 'vargottama', label: { or: 'ବର୍ଗୋତ୍ତମ', hi: 'वर्गोत्तम', en: 'Vargottama' }, icon: Gem },
      { id: 'charts', label: { or: 'ଗ୍ରାଫ', hi: 'ग्राफ', en: 'Graphs' }, icon: BarChart3 },
    ],
  },
  {
    id: 'life',
    title: { or: 'ଦଶା, ଆଜି ଓ ଆଗାମୀ', hi: 'दशा, आज व आगे', en: 'Dasha, today & ahead' },
    tone: 'good',
    tools: [
      { id: 'dashas', label: { or: 'ମହାଦଶା', hi: 'महादशा', en: 'Dasha' }, icon: Clock },
      { id: 'dailyGuide', label: { or: 'ଆଜି ମୋ ପାଇଁ', hi: 'आज मेरे लिए', en: 'Today for me' }, icon: Sun },
      { id: 'gochara', label: { or: 'ଗୋଚର ଓ ସାଢ଼େସାତୀ', hi: 'गोचर व साढ़ेसाती', en: 'Transits' }, icon: Eye },
      { id: 'yearly', label: { or: 'ବର୍ଷ ଫଳ', hi: 'वर्ष फल', en: 'Year ahead' }, icon: CalendarDays },
      { id: 'bhavas', label: { or: '୧୨ ଭାବ', hi: '१२ भाव', en: '12 houses' }, icon: Building2 },
      { id: 'lifeDomains', label: { or: 'କର୍ମ, ଧନ, ବିବାହ', hi: 'काम, धन, विवाह', en: 'Work, money, marriage' }, icon: Briefcase },
      { id: 'yogas', label: { or: 'ଯୋଗ ଓ ଦୋଷ', hi: 'योग व दोष', en: 'Yogas & doshas' }, icon: ShieldCheck },
      { id: 'predictions', label: { or: 'ଜୀବନ ଫଳ', hi: 'जीवन फल', en: 'Life predictions' }, icon: BookOpen },
    ],
  },
  {
    id: 'deep',
    title: { or: 'ଗଭୀର ପଦ୍ଧତି', hi: 'गहन पद्धतियाँ', en: 'Deeper methods' },
    tone: 'plum',
    tools: [
      { id: 'nadi', label: { or: 'ଭୃଗୁ ନାଡ଼ୀ', hi: 'भृगु नाड़ी', en: 'Bhrigu Nadi' }, icon: Orbit },
      { id: 'kp', label: { or: 'KP ପଦ୍ଧତି', hi: 'KP पद्धति', en: 'KP system' }, icon: Compass },
      { id: 'jaimini', label: { or: 'ଜୈମିନି', hi: 'जैमिनी', en: 'Jaimini' }, icon: Star },
      { id: 'chalit', label: { or: 'ଭାବ ଚଳିତ', hi: 'भाव चलित', en: 'Bhava Chalit' }, icon: Grid },
    ],
  },
  {
    id: 'remedy',
    title: { or: 'ଉପଚାର ଓ ବହି', hi: 'उपाय व किताब', en: 'Remedies & book' },
    tone: 'bad',
    tools: [
      { id: 'remedies', label: { or: 'ଉପଚାର ଓ ରତ୍ନ', hi: 'उपाय व रत्न', en: 'Remedies & gems' }, icon: HeartHandshake },
      { id: 'sacredNakshatra', label: { or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ', hi: 'नक्षत्र वृक्ष', en: 'Nakshatra tree' }, icon: TreePine },
      { id: 'print', label: { or: 'କୁଣ୍ଡଳୀ ବହି (PDF)', hi: 'कुण्डली किताब (PDF)', en: 'Kundali book (PDF)' }, icon: ScrollText },
      { id: 'share', label: { or: 'WhatsApp କାର୍ଡ', hi: 'WhatsApp कार्ड', en: 'WhatsApp card' }, icon: MessageCircle },
    ],
  },
];

/** Tools that open a screen, in tile order (for the screen's previous / next buttons). */
export const KUNDALI_SCREEN_TOOLS: readonly KundaliTool[] = KUNDALI_TOOL_GROUPS.flatMap(g => g.tools).filter(
  t => t.id !== 'print' && t.id !== 'share' && t.id !== 'save'
);

export function findKundaliTool(id: string): KundaliTool | undefined {
  for (const g of KUNDALI_TOOL_GROUPS) {
    const hit = g.tools.find(t => t.id === id);
    if (hit) return hit;
  }
  return undefined;
}

export function kundaliToolTone(id: string): KundaliToolTone {
  return KUNDALI_TOOL_GROUPS.find(g => g.tools.some(t => t.id === id))?.tone || 'accent';
}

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
  onOpenTool: (id: KundaliToolId) => void;
  /** Saves this Kundali among the family's profiles. */
  onSave: () => void;
  /** The chart card (chart, style switch and key facts). */
  chartSlot: React.ReactNode;
  /** Marriage match door, under the chart. */
  milanSlot?: React.ReactNode;
  toast?: string;
}

/**
 * The phone Kundali page: who it is for, the chart, then every part of the Kundali as small
 * tool tiles in five groups. A tile opens its part on its own screen, so the page stays short.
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
  onSave,
  chartSlot,
  milanSlot,
  toast,
}) => {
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
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {[
              t3('ଚକ୍ର ଓ ୧୬ ବର୍ଗ', 'चक्र व १६ वर्ग', 'Charts D1–D60'),
              t3('ଦଶା ଓ ଯୋଗ', 'दशा व योग', 'Dasha & yogas'),
              t3('ଉପଚାର', 'उपाय', 'Remedies'),
              t3('PDF ବହି', 'PDF किताब', 'PDF book'),
            ].map(chip => (
              <span key={chip} className="rounded-full border border-dj-line bg-dj-surface-2 px-2.5 py-1 text-xs font-semibold text-dj-muted">
                {chip}
              </span>
            ))}
          </div>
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

      {chartSlot}
      {milanSlot}

      {toast && (
        <div role="status" className="rounded-xl border border-dj-good/40 bg-dj-good/10 px-3 py-1.5 text-center text-sm font-semibold text-dj-good">
          {toast}
        </div>
      )}

      {/* Every part of the Kundali as a small tool */}
      <div data-testid="kundali-tool-grid" className="space-y-3">
        {KUNDALI_TOOL_GROUPS.map(group => (
          <div key={group.id} data-testid={`kundali-tool-group-${group.id}`} className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-3 shadow-md">
            <h3 className={`mb-2 flex items-center gap-2 px-0.5 text-sm font-bold text-dj-text`}>
              <span className={`dj-tone-dot dj-tone-${group.tone}`} aria-hidden="true" />
              {L(language, group.title)}
            </h3>
            <div className="grid grid-cols-4 gap-x-1.5 gap-y-2.5">
              {group.tools.map(tool => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`kundali-tool-${tool.id}`}
                    onClick={() => onOpenTool(tool.id)}
                    className="dj-3d-press flex min-h-[4.75rem] min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-1 text-center"
                  >
                    <span className={`dj-3d-tile dj-tone-tile-${group.tone} grid h-11 w-11 place-items-center rounded-2xl`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="line-clamp-2 w-full break-words text-[0.75rem] font-semibold leading-tight text-dj-text">
                      {L(language, tool.label)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
