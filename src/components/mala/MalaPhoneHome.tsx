// Digital Mala on phones and tablets (< 1024px): the counter first (ring, tap, start, eyes-closed),
// then six option cards, each with a live fact, and two quick actions. Every section of the page
// belongs to exactly one option; a new Mala feature goes into an option's tools, never as another
// card on this home.
import React from 'react';
import {
  BookOpen,
  CalendarCheck,
  FileText,
  History,
  Info,
  Library,
  MessageCircle,
  Music,
  Palette,
  PenLine,
  ScrollText,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';

type Tri = { or: string; hi: string; en: string };
const L = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

export type MalaToolId = 'today' | 'library' | 'own' | 'reader' | 'viniyoga' | 'sankalp' | 'vows' | 'history' | 'skin' | 'sound';
export type MalaHubId = 'mantra' | 'path' | 'sankalp' | 'anushthan' | 'itihas' | 'dhvani';
export type MalaTone = 'accent' | 'info' | 'good' | 'warm' | 'bad' | 'plum';

export interface MalaTool {
  id: MalaToolId;
  label: Tri;
  icon: React.ComponentType<{ className?: string }>;
}

export interface MalaHub {
  id: MalaHubId;
  title: Tri;
  tone: MalaTone;
  icon: React.ComponentType<{ className?: string }>;
  tools: MalaTool[];
}

export const MALA_HUBS: MalaHub[] = [
  {
    id: 'mantra',
    title: { or: 'ମନ୍ତ୍ର ବାଛନ୍ତୁ', hi: 'मंत्र चुनें', en: 'Choose a mantra' },
    tone: 'accent',
    icon: Sparkles,
    tools: [
      { id: 'today', label: { or: 'ଆଜିର ମନ୍ତ୍ର', hi: 'आज के मंत्र', en: "Today's mantras" }, icon: Sparkles },
      { id: 'library', label: { or: 'ସବୁ ମନ୍ତ୍ର', hi: 'सभी मंत्र', en: 'All mantras' }, icon: Library },
      { id: 'own', label: { or: 'ନିଜ ମନ୍ତ୍ର', hi: 'अपना मंत्र', en: 'My own mantra' }, icon: PenLine },
    ],
  },
  {
    id: 'path',
    title: { or: 'ପାଠ', hi: 'पाठ', en: 'Read along' },
    tone: 'info',
    icon: BookOpen,
    tools: [
      { id: 'reader', label: { or: 'ଶ୍ଳୋକ ପଢ଼ନ୍ତୁ', hi: 'श्लोक पढ़ें', en: 'Read the verses' }, icon: ScrollText },
      { id: 'viniyoga', label: { or: 'ବିନିଯୋଗ', hi: 'विनियोग', en: 'About the mantra' }, icon: Info },
    ],
  },
  {
    id: 'sankalp',
    title: { or: 'ସଂକଳ୍ପ', hi: 'संकल्प', en: 'Sankalpa' },
    tone: 'warm',
    icon: UserRound,
    tools: [{ id: 'sankalp', label: { or: 'ଆଜିର ସଂକଳ୍ପ', hi: 'आज का संकल्प', en: "Today's sankalpa" }, icon: UserRound }],
  },
  {
    id: 'anushthan',
    title: { or: 'ଅନୁଷ୍ଠାନ', hi: 'अनुष्ठान', en: 'Japa vows' },
    tone: 'good',
    icon: Target,
    tools: [{ id: 'vows', label: { or: 'ଦିନ ସଂକଳ୍ପ', hi: 'दिनों का संकल्प', en: 'Day vows' }, icon: CalendarCheck }],
  },
  {
    id: 'itihas',
    title: { or: 'ମୋ ଜପ', hi: 'मेरा जप', en: 'My japa' },
    tone: 'plum',
    icon: History,
    tools: [{ id: 'history', label: { or: 'ଜପ ଇତିହାସ', hi: 'जप इतिहास', en: 'Japa history' }, icon: History }],
  },
  {
    id: 'dhvani',
    title: { or: 'ମାଳା ଓ ଧ୍ୱନି', hi: 'माला व ध्वनि', en: 'Mala & sounds' },
    tone: 'bad',
    icon: Music,
    tools: [
      { id: 'skin', label: { or: 'ମାଳା ବାଛନ୍ତୁ', hi: 'माला चुनें', en: 'Choose a mala' }, icon: Palette },
      { id: 'sound', label: { or: 'ଧ୍ୱନି', hi: 'ध्वनि', en: 'Sounds' }, icon: Music },
    ],
  },
];

/** The order of the tool screens (prev / next walk through it). */
export const MALA_SCREEN_TOOLS: MalaTool[] = MALA_HUBS.flatMap(h => h.tools);

export const hubOfMalaTool = (id: MalaToolId): MalaHub | undefined => MALA_HUBS.find(h => h.tools.some(t => t.id === id));

const digits = (language: Language, s: string) =>
  s.replace(/[0-9]/g, d => (language === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : language === 'hi' ? '०१२३४५६७८९' : '0123456789')[Number(d)]);

export interface MalaPhoneHomeProps {
  language: Language;
  /** The counter card (ring, tap, start …) drawn by DigitalMala108. */
  hero: React.ReactNode;
  hubFacts: Partial<Record<MalaHubId, string>>;
  onOpenHub: (id: MalaHubId) => void;
  onCard: () => void;
  onCertificate: () => void;
}

export const MalaPhoneHome: React.FC<MalaPhoneHomeProps> = ({ language, hero, hubFacts, onOpenHub, onCard, onCertificate }) => {
  const t = (or: string, hi: string, en: string) => L(language, { or, hi, en });
  return (
    <div data-testid="mala-phone-home" className="space-y-3">
      {hero}

      <div data-testid="mala-hub-grid" className="grid grid-cols-2 gap-2.5">
        {MALA_HUBS.map(hub => {
          const Icon = hub.icon;
          const fact = hubFacts[hub.id];
          return (
            <button
              key={hub.id}
              type="button"
              data-testid={`mala-hub-${hub.id}`}
              onClick={() => onOpenHub(hub.id)}
              className={`dj-hub-card dj-tone-${hub.tone} dj-3d-press relative flex min-h-[8rem] min-w-0 flex-col overflow-hidden rounded-3xl border p-3 text-left shadow-md`}
            >
              <span className="flex items-start justify-between gap-1">
                <span className={`dj-3d-tile dj-tone-tile-${hub.tone} grid h-11 w-11 shrink-0 place-items-center rounded-2xl`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {hub.tools.length > 1 && (
                  <span className="dj-tone-chip rounded-full px-2 py-0.5 text-[0.6875rem] font-bold leading-tight">
                    {digits(language, L(language, { or: `${hub.tools.length} ଟି`, hi: `${hub.tools.length} टूल`, en: `${hub.tools.length} tools` }))}
                  </span>
                )}
              </span>
              <span className="mt-2 block text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
              {fact && (
                <span data-testid={`mala-hub-fact-${hub.id}`} className="dj-tone-text mt-1 line-clamp-2 block text-xs font-semibold leading-snug">
                  {fact}
                </span>
              )}
              <span className="mt-auto block truncate pt-1.5 text-[0.6875rem] leading-tight text-dj-muted">
                {hub.tools.map(tl => L(language, tl.label)).join(' · ')}
              </span>
            </button>
          );
        })}
      </div>

      <div data-testid="mala-quick-row" className="grid grid-cols-2 gap-2">
        {[
          { id: 'card', icon: MessageCircle, label: t('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card'), on: onCard, cls: 'text-dj-good' },
          { id: 'cert', icon: FileText, label: t('ଜପ ପ୍ରମାଣପତ୍ର PDF', 'जप प्रमाणपत्र PDF', 'Japa certificate PDF'), on: onCertificate, cls: 'text-dj-accent' },
        ].map(a => {
          const Icon = a.icon;
          return (
            <button
              key={a.id}
              type="button"
              data-testid={`mala-quick-${a.id}`}
              onClick={a.on}
              className="dj-3d-press flex min-h-[3.25rem] min-w-0 items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface px-2 py-2 text-center shadow-sm"
            >
              <Icon className={`h-5 w-5 shrink-0 ${a.cls}`} aria-hidden="true" />
              <span className="line-clamp-2 text-[0.8125rem] font-semibold leading-tight text-dj-text">{a.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
