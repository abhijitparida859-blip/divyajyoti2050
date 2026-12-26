// Meditation on phones and tablets (< 1024px): the picture of the chosen look with the practice and its start,
// then six option cards, each with a live fact, the user's numbers, two quick actions and the look switch.
// Every section of the page belongs to exactly one option; a new Meditation feature goes into an
// option's tools, never as another card on this home.
import React from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  Eye,
  Flame,
  Headphones,
  History,
  MessageCircle,
  Music,
  Orbit,
  PenLine,
  Sparkles,
  Sun,
  Target,
  Timer,
  Waves,
  Wind,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { DhyanLook } from '../../core/meditation/dhyanLook';
import { DhyanLookSwitch } from './DhyanLooks';

type Tri = { or: string; hi: string; en: string };
const L = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

export type MeditationToolId =
  | 'practice'
  | 'own'
  | 'guide'
  | 'goals'
  | 'timer'
  | 'visual'
  | 'today'
  | 'graha'
  | 'ambient'
  | 'tones'
  | 'journey'
  | 'history';
export type MeditationHubId = 'shvas' | 'dhyan' | 'drishti' | 'aaj' | 'naad' | 'yatra';
export type MeditationTone = 'accent' | 'info' | 'good' | 'warm' | 'bad' | 'plum';

export interface MeditationTool {
  id: MeditationToolId;
  label: Tri;
  icon: React.ComponentType<{ className?: string }>;
}

export interface MeditationHub {
  id: MeditationHubId;
  title: Tri;
  tone: MeditationTone;
  icon: React.ComponentType<{ className?: string }>;
  tools: MeditationTool[];
}

export const MEDITATION_HUBS: MeditationHub[] = [
  {
    id: 'shvas',
    title: { or: 'ପ୍ରାଣାୟାମ', hi: 'प्राणायाम', en: 'Breathing' },
    tone: 'accent',
    icon: Wind,
    tools: [
      { id: 'practice', label: { or: 'ଅଭ୍ୟାସ ବାଛନ୍ତୁ', hi: 'अभ्यास चुनें', en: 'Choose a practice' }, icon: Wind },
      { id: 'own', label: { or: 'ମୋ ଶ୍ୱାସ କ୍ରମ', hi: 'मेरा श्वास क्रम', en: 'My own pattern' }, icon: PenLine },
      { id: 'guide', label: { or: 'କିପରି କରିବେ', hi: 'कैसे करें', en: 'How to do it' }, icon: BookOpen },
    ],
  },
  {
    id: 'dhyan',
    title: { or: 'ଧ୍ୟାନ', hi: 'ध्यान', en: 'Meditation' },
    tone: 'info',
    icon: Target,
    tools: [
      { id: 'goals', label: { or: 'ତିଆରି ଯୋଜନା', hi: 'तैयार योजना', en: 'Ready plans' }, icon: Target },
      { id: 'timer', label: { or: 'ଧ୍ୟାନ ଟାଇମର୍', hi: 'ध्यान टाइमर', en: 'Timer' }, icon: Timer },
    ],
  },
  {
    id: 'drishti',
    title: { or: 'ଦୃଷ୍ଟି ଧ୍ୟାନ', hi: 'दृष्टि ध्यान', en: 'Visual focus' },
    tone: 'plum',
    icon: Eye,
    tools: [{ id: 'visual', label: { or: 'ମଣ୍ଡଳ ଓ ଦୀପ', hi: 'मंडल व दीप', en: 'Orb, flame, yantra' }, icon: Orbit }],
  },
  {
    id: 'aaj',
    title: { or: 'ଆଜି ଓ ଗ୍ରହ', hi: 'आज व ग्रह', en: 'Today & graha' },
    tone: 'warm',
    icon: Sun,
    tools: [
      { id: 'today', label: { or: 'ଆଜିର ଦିନ', hi: 'आज का दिन', en: 'Today' }, icon: Sun },
      { id: 'graha', label: { or: 'ଗ୍ରହ ଧ୍ୟାନ', hi: 'ग्रह ध्यान', en: 'Graha meditation' }, icon: Sparkles },
    ],
  },
  {
    id: 'naad',
    title: { or: 'ନାଦ ଓ ପ୍ରକୃତି', hi: 'नाद व प्रकृति', en: 'Sounds' },
    tone: 'good',
    icon: Headphones,
    tools: [
      { id: 'ambient', label: { or: 'ପ୍ରକୃତି ଧ୍ୱନି', hi: 'प्रकृति ध्वनि', en: 'Nature sounds' }, icon: Waves },
      { id: 'tones', label: { or: 'ଓଁ ଓ ସ୍ୱର', hi: 'ॐ व स्वर', en: 'Om & tones' }, icon: Music },
    ],
  },
  {
    id: 'yatra',
    title: { or: 'ମୋ ସାଧନା', hi: 'मेरी साधना', en: 'My practice' },
    tone: 'bad',
    icon: Flame,
    tools: [
      { id: 'journey', label: { or: 'ସଂକଳ୍ପ ଓ ଧାରା', hi: 'संकल्प व लय', en: 'Sankalpa & streak' }, icon: CalendarDays },
      { id: 'history', label: { or: 'ଧ୍ୟାନ ଇତିହାସ', hi: 'ध्यान इतिहास', en: 'History' }, icon: History },
    ],
  },
];

/** The order of the tool screens (prev / next walk through it). */
export const MEDITATION_SCREEN_TOOLS: MeditationTool[] = MEDITATION_HUBS.flatMap(h => h.tools);

export const hubOfMeditationTool = (id: MeditationToolId): MeditationHub | undefined =>
  MEDITATION_HUBS.find(h => h.tools.some(t => t.id === id));

const digits = (language: Language, s: string) =>
  s.replace(/[0-9]/g, d => (language === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : language === 'hi' ? '०१२३४५६७८९' : '0123456789')[Number(d)]);

export interface MeditationPhoneHomeProps {
  language: Language;
  /** The picture, the practice and the start button, given by CalmStudio. */
  hero: React.ReactNode;
  hubFacts: Partial<Record<MeditationHubId, string>>;
  onOpenHub: (id: MeditationHubId) => void;
  onCard: () => void;
  onCertificate: () => void;
  look?: DhyanLook;
  onLook?: (l: DhyanLook) => void;
  /** Today, days in a row, sessions. */
  stats?: React.ReactNode;
}

export const MeditationPhoneHome: React.FC<MeditationPhoneHomeProps> = ({ language, hero, hubFacts, onOpenHub, onCard, onCertificate, look, onLook, stats }) => {
  const t = (or: string, hi: string, en: string) => L(language, { or, hi, en });
  return (
    <div data-testid="dhyana-phone-home" className="space-y-3">
      {hero}

      <div className="relative space-y-3 px-3 sm:px-5">
      <div data-testid="dhyana-hub-grid" className={look ? 'dj-dhyan-hubs grid gap-2' : 'grid grid-cols-2 gap-2.5'}>
        {MEDITATION_HUBS.map(hub => {
          const Icon = hub.icon;
          const fact = hubFacts[hub.id];
          if (look)
            return (
              <button
                key={hub.id}
                type="button"
                data-testid={`dhyana-hub-${hub.id}`}
                onClick={() => onOpenHub(hub.id)}
                className="dj-dhyan-tile flex min-h-[5.75rem] min-w-0 flex-col items-center rounded-2xl border px-1 pb-1.5 pt-2.5 text-center cursor-pointer active:scale-[0.98]"
              >
                <Icon className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="mt-1 block text-[0.8125rem] font-bold leading-tight">{L(language, hub.title)}</span>
                {fact && (
                  <span data-testid={`dhyana-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 block text-[0.6875rem] leading-snug text-dj-muted">
                    {fact}
                  </span>
                )}
              </button>
            );
          return (
            <button
              key={hub.id}
              type="button"
              data-testid={`dhyana-hub-${hub.id}`}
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
                <span data-testid={`dhyana-hub-fact-${hub.id}`} className="dj-tone-text mt-1 line-clamp-2 block text-xs font-semibold leading-snug">
                  {fact}
                </span>
              )}
              <span className="mt-auto line-clamp-2 pt-1.5 text-[0.6875rem] leading-tight text-dj-muted">
                {hub.tools.map(tl => L(language, tl.label)).join(' · ')}
              </span>
            </button>
          );
        })}
      </div>

      {stats}

      <div data-testid="dhyana-quick-row" className="grid grid-cols-2 gap-2">
        {[
          { id: 'card', icon: MessageCircle, label: t('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card'), on: onCard, cls: 'text-dj-good' },
          { id: 'cert', icon: Award, label: t('ଧ୍ୟାନ ପ୍ରମାଣପତ୍ର PDF', 'ध्यान प्रमाणपत्र PDF', 'Meditation certificate PDF'), on: onCertificate, cls: 'text-dj-accent' },
        ].map(a => {
          const Icon = a.icon;
          return (
            <button
              key={a.id}
              type="button"
              data-testid={`dhyana-quick-${a.id}`}
              onClick={a.on}
              className="dj-3d-press flex min-h-[3.25rem] min-w-0 items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface px-2 py-2 text-center shadow-sm"
            >
              <Icon className={`h-5 w-5 shrink-0 ${a.cls}`} aria-hidden="true" />
              <span className="min-w-0 break-words text-[0.8125rem] font-semibold leading-tight text-dj-text">{a.label}</span>
            </button>
          );
        })}
      </div>
      {look && onLook && <DhyanLookSwitch language={language} look={look} onChange={onLook} />}
      </div>
    </div>
  );
};
