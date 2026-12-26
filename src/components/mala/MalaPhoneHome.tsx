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
import { FLOWER_ORDER, type FlowerId, type MalaLook } from '../../core/japa/malaLook';
import type { MalaSkinId } from '../../core/japa/vedicMalaSkins';
import { MalaLookSwitch } from './MalaLooks';
import { malaArtUrl } from './look/malaPainter';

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
  look?: MalaLook;
  onLook?: (look: MalaLook) => void;
}

/** One bead of a mala, or one flower, cut out of its picture sheet. */
export const BeadPicture: React.FC<{ skin: MalaSkinId; className?: string }> = ({ skin, className }) => (
  <span
    aria-hidden="true"
    className={`block bg-no-repeat ${className ?? ''}`}
    style={{ backgroundImage: `url(${malaArtUrl(`beads-${skin}`)})`, backgroundSize: skin === 'navaratna' ? '900% 200%' : '300% 200%', backgroundPosition: skin === 'navaratna' ? '37.5% 0' : '0 0' }}
  />
);
const FlowerPicture: React.FC<{ id: FlowerId; className?: string }> = ({ id, className }) => (
  <span
    aria-hidden="true"
    className={`block bg-no-repeat ${className ?? ''}`}
    style={{ backgroundImage: `url(${malaArtUrl('flowers')})`, backgroundSize: `${FLOWER_ORDER.length * 100}% 200%`, backgroundPosition: `${(FLOWER_ORDER.indexOf(id) / (FLOWER_ORDER.length - 1)) * 100}% 0` }}
  />
);
const HUB_BEAD: Record<MalaHubId, MalaSkinId> = { mantra: 'rudraksha', path: 'tulasi', sankalp: 'rakta_chandan', anushthan: 'kamal_gatta', itihas: 'sphatika', dhvani: 'navaratna' };
const HUB_FLOWER: Record<MalaHubId, FlowerId> = { mantra: 'kamal', path: 'bel', sankalp: 'safed', anushthan: 'genda', itihas: 'gulab', dhvani: 'gudhal' };

export const MalaPhoneHome: React.FC<MalaPhoneHomeProps> = ({ language, hero, hubFacts, onOpenHub, onCard, onCertificate, look = 'tapovan', onLook }) => {
  const t = (or: string, hi: string, en: string) => L(language, { or, hi, en });
  return (
    <div data-testid="mala-phone-home" data-look={look}>
      {hero}

      <div className="dj-mala-sheet relative mx-auto w-full max-w-2xl space-y-2.5 px-3 pb-4 sm:px-5">
        <div data-testid="mala-hub-grid" className={`grid gap-2.5 ${look === 'stambh' ? 'grid-cols-3 gap-x-2' : 'grid-cols-2'}`}>
          {MALA_HUBS.map(hub => {
            const Icon = hub.icon;
            const fact = hubFacts[hub.id];
            const names = hub.tools.map(tl => L(language, tl.label)).join(' · ');
            const howMany = hub.tools.length > 1 ? digits(language, L(language, { or: `${hub.tools.length} ଟି`, hi: `${hub.tools.length} टूल`, en: `${hub.tools.length} tools` })) : '';
            const words = (
              <>
                <span className="block text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
                {fact && (
                  <span data-testid={`mala-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 block break-words text-xs font-semibold leading-snug text-dj-accent">
                    {fact}
                  </span>
                )}
              </>
            );
            const button = { type: 'button' as const, 'data-testid': `mala-hub-${hub.id}`, onClick: () => onOpenHub(hub.id) };
            if (look === 'stambh') {
              return (
                <button key={hub.id} {...button} aria-label={`${L(language, hub.title)}. ${names}`} className="dj-mala-niche dj-3d-press flex min-h-[8.25rem] min-w-0 flex-col items-center px-1.5 pb-2.5 pt-3.5 text-center">
                  <span className="dj-mala-lamp mb-1.5 grid h-[2.625rem] w-[2.625rem] shrink-0 place-items-center rounded-full">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {words}
                  {howMany && <span className="mt-0.5 text-[0.6875rem] leading-tight text-dj-muted">{howMany}</span>}
                </button>
              );
            }
            if (look === 'pushp') {
              return (
                <button key={hub.id} {...button} className="dj-mala-card dj-3d-press flex min-h-[5.75rem] min-w-0 items-center gap-1.5 rounded-3xl p-2 text-left">
                  <FlowerPicture id={HUB_FLOWER[hub.id]} className="h-[3.25rem] w-[3.25rem] shrink-0" />
                  <span className="min-w-0 flex-1">
                    {words}
                    <span className="mt-0.5 line-clamp-2 block text-[0.6875rem] leading-tight text-dj-muted">{names}</span>
                  </span>
                </button>
              );
            }
            return (
              <button key={hub.id} {...button} className="dj-mala-card dj-3d-press relative flex min-h-[6.5rem] min-w-0 flex-col overflow-hidden rounded-[1.375rem] p-3 text-left">
                <BeadPicture skin={HUB_BEAD[hub.id]} className="absolute -right-3.5 -top-4 h-[4.25rem] w-[4.25rem]" />
                <Icon className="absolute right-2.5 top-2.5 h-5 w-5 text-[#fff8e2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" aria-hidden="true" />
                <span className="flex min-h-[2.375rem] items-center pr-12 text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, hub.title)}</span>
                {fact && (
                  <span data-testid={`mala-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 block break-words text-xs font-semibold leading-snug text-dj-accent">
                    {fact}
                  </span>
                )}
                <span className="mt-auto line-clamp-2 pt-1 text-[0.6875rem] leading-tight text-dj-muted">{names}</span>
              </button>
            );
          })}
        </div>

        <div data-testid="mala-quick-row" className="grid grid-cols-2 gap-2.5">
          {[
            { id: 'card', icon: MessageCircle, label: t('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card'), on: onCard },
            { id: 'cert', icon: FileText, label: t('ଜପ ପ୍ରମାଣପତ୍ର PDF', 'जप प्रमाणपत्र PDF', 'Japa certificate PDF'), on: onCertificate },
          ].map(a => {
            const Icon = a.icon;
            return (
              <button
                key={a.id}
                type="button"
                data-testid={`mala-quick-${a.id}`}
                onClick={a.on}
                className="dj-mala-card dj-3d-press flex min-h-[3.25rem] min-w-0 items-center justify-center gap-2 rounded-2xl px-2 py-2 text-center"
              >
                <Icon className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="min-w-0 break-words text-[0.8125rem] font-semibold leading-tight text-dj-text">{a.label}</span>
              </button>
            );
          })}
        </div>

        {onLook && <MalaLookSwitch language={language} look={look} onChange={onLook} />}
      </div>
    </div>
  );
};
