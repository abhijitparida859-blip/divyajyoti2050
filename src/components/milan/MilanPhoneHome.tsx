// Marriage Match (Vivah Milan) on phones and tablets (< 1024px): one short home and six options.
// A new user sees the welcome page (fill both birth details, or look at the sample couple; wedding
// card, good days, one Kundali, Acharya Studio);
// nothing is worked out from made-up dates. With details: the couple card, the score card, six
// option cards (each with a live fact from the match), quick actions and saved couples. Every
// section of the page belongs to exactly one option; new Milan features go into an option's
// tools, never as another card on this home.
import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  BookmarkPlus,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Crown,
  Grid,
  Heart,
  HeartHandshake,
  MessageCircle,
  Orbit,
  PenLine,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { OCCASIONS, type VivahOccasion } from '../../core/wedding/vivahInvite';
import { VIVAH_LOOKS } from '../../core/wedding/vivahLooks';

const MilanCardFan = lazy(() => import('./MilanCardFan'));

type Tri = { or: string; hi: string; en: string };
const L = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

export type MilanToolId =
  | 'kootas'
  | 'extras'
  | 'dosha'
  | 'upaya'
  | 'remedies'
  | 'charts'
  | 'planets'
  | 'sky3d'
  | 'muhurta'
  | 'report';

export type MilanHubId = 'guna' | 'dosh' | 'kundali' | 'muhurta';
export type MilanTone = 'accent' | 'info' | 'good' | 'warm' | 'bad' | 'plum';

export interface MilanTool {
  id: MilanToolId;
  label: Tri;
  icon: React.ComponentType<{ className?: string }>;
}

export interface MilanHub {
  id: MilanHubId;
  title: Tri;
  tone: MilanTone;
  icon: React.ComponentType<{ className?: string }>;
  tools: MilanTool[];
}

export const MILAN_HUBS: MilanHub[] = [
  {
    id: 'guna',
    title: { or: 'ଗୁଣ ମେଳକ', hi: 'गुण मिलान', en: 'Guna match' },
    tone: 'accent',
    icon: Star,
    tools: [
      { id: 'kootas', label: { or: '୮ କୁଟ', hi: '८ कूट', en: '8 Kootas' }, icon: Star },
      { id: 'extras', label: { or: 'ରଜ୍ଜୁ, ବେଧ ଓ ଗୋତ୍ର', hi: 'रज्जु, वेध व गोत्र', en: 'Rajju, Vedha & Gotra' }, icon: ScrollText },
    ],
  },
  {
    id: 'dosh',
    title: { or: 'ଦୋଷ ଓ ଉପାୟ', hi: 'दोष व उपाय', en: 'Doshas & remedies' },
    tone: 'bad',
    icon: Shield,
    tools: [
      { id: 'dosha', label: { or: 'ଦୋଷ ଯାଞ୍ଚ', hi: 'दोष जाँच', en: 'Dosha check' }, icon: Shield },
      { id: 'upaya', label: { or: 'ପରମ୍ପରାରୁ ଉପାୟ', hi: 'परंपरा के उपाय', en: 'Traditional remedies' }, icon: ShieldCheck },
      { id: 'remedies', label: { or: 'ସହଜ ଉପାୟ', hi: 'आसान उपाय', en: 'Simple remedies' }, icon: Sparkles },
    ],
  },
  {
    id: 'kundali',
    title: { or: 'ଦୁହିଁଙ୍କ କୁଣ୍ଡଳୀ', hi: 'दोनों की कुण्डली', en: 'Both charts' },
    tone: 'info',
    icon: Grid,
    tools: [
      { id: 'charts', label: { or: 'ଚକ୍ର', hi: 'चक्र', en: 'Charts' }, icon: Grid },
      { id: 'planets', label: { or: '୯ ଗ୍ରହ', hi: '९ ग्रह', en: '9 planets' }, icon: Orbit },
      { id: 'sky3d', label: { or: '3D ଆକାଶ', hi: '3D आकाश', en: '3D sky' }, icon: Sparkles },
    ],
  },
  {
    id: 'muhurta',
    title: { or: 'ବିବାହ ମୁହୂର୍ତ୍ତ', hi: 'विवाह मुहूर्त', en: 'Wedding dates' },
    tone: 'warm',
    icon: CalendarDays,
    tools: [{ id: 'muhurta', label: { or: 'ଶୁଭ ଦିନ', hi: 'शुभ दिन', en: 'Good days' }, icon: CalendarDays }],
  },
];

/** The order of the tool screens (prev / next walk through it). */
export const MILAN_SCREEN_TOOLS: MilanTool[] = MILAN_HUBS.flatMap(h => h.tools);

export const hubOfMilanTool = (id: MilanToolId): MilanHub | undefined => MILAN_HUBS.find(h => h.tools.some(t => t.id === id));

const digits = (language: Language, s: string) =>
  s.replace(/[0-9]/g, d => (language === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : language === 'hi' ? '०१२३४५६७८९' : '0123456789')[Number(d)]);

/* ───────────────────────────── New user ───────────────────────────── */

export interface SavedCouple {
  id: string;
  label: string;
  /** The gun as it is written: one number, or a range. */
  score: string;
}

const SAVED_SHOWN = 4;

/** The couples kept on the phone: on the result and on the first page, so "New" never hides them. */
const SavedCouples: React.FC<{
  language: Language;
  formatNumber: (v: string | number) => string;
  saved: SavedCouple[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}> = ({ language, formatNumber, saved, onOpen, onRemove }) => {
  const [all, setAll] = useState(false);
  if (!saved.length) return null;
  return (
    <section data-testid="milan-phone-saved" className="rounded-3xl border border-dj-line bg-dj-surface p-3 text-dj-text">
      <h3 className="mb-2 text-sm font-semibold text-dj-muted">{L(language, { or: 'ସଂରକ୍ଷିତ ଯୋଡ଼ି', hi: 'सहेजी गई जोड़ियाँ', en: 'Saved couples' })}</h3>
      <ul className="space-y-1.5">
        {(all ? saved : saved.slice(0, SAVED_SHOWN)).map(c => (
          <li key={c.id} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className="flex min-h-[2.75rem] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-dj-surface-2 px-3 text-left text-sm"
            >
              <span className="line-clamp-2 min-w-0 py-1.5 font-semibold leading-snug">{c.label}</span>
              <span className="shrink-0 tabular-nums text-dj-accent">
                {formatNumber(c.score)}/{formatNumber(36)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(c.id)}
              aria-label={L(language, { or: `${c.label} ହଟାନ୍ତୁ`, hi: `${c.label} हटाएँ`, en: `Remove ${c.label}` })}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-dj-muted"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {!all && saved.length > SAVED_SHOWN && (
        <button type="button" data-testid="milan-saved-all" onClick={() => setAll(true)} className="mt-1 min-h-[2.75rem] w-full text-sm font-semibold text-dj-accent">
          {L(language, { or: 'ସବୁ ଦେଖନ୍ତୁ', hi: 'सभी देखें', en: 'Show all' })} ({formatNumber(saved.length)})
        </button>
      )}
    </section>
  );
};

export interface MilanWelcomeProps {
  language: Language;
  formatNumber: (v: string | number) => string;
  saved: SavedCouple[];
  onOpenSaved: (id: string) => void;
  onRemoveSaved: (id: string) => void;
  onFill: () => void;
  onSample: () => void;
  /** Opens the wedding card maker, with the kind of card that was tapped. */
  onWedding: (occasion?: VivahOccasion) => void;
  onGoodDays: () => void;
  onKundali: () => void;
  /** Opens Acharya Studio: the pandit's own page in the match PDF. */
  onAcharya: () => void;
}

/** Only things about a wedding belong here, and only ones the app has (owner, 20 Dec 2026). */
export const MilanWelcome: React.FC<MilanWelcomeProps> = ({ language, formatNumber, saved, onOpenSaved, onRemoveSaved, onFill, onSample, onWedding, onGoodDays, onKundali, onAcharya }) => (
  <div className="space-y-3">
    <section data-testid="milan-phone-welcome" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-4 text-dj-text">
      <div className="flex items-center gap-3">
        <span className="dj-3d-tile dj-tone-tile-bad grid h-12 w-12 shrink-0 place-items-center rounded-2xl">
          <HeartHandshake className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight">{L(language, { or: 'ବିବାହ ମେଳକ', hi: 'विवाह मिलान', en: 'Marriage match' })}</h2>
          <p className="text-sm leading-snug text-dj-muted">
            {L(language, {
              or: 'ଦୁହିଁଙ୍କ ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ ଦିଅନ୍ତୁ। ୩୬ ଗୁଣ, ଦୋଷ ଓ ଶୁଭ ଦିନ ଏଠାରେ ଦେଖିବେ।',
              hi: 'दोनों की जन्म तारीख, समय और स्थान भरें। ३६ गुण, दोष और शुभ दिन यहीं दिखेंगे।',
              en: "Enter both people's birth date, time and place. You'll see the 36 Gunas, doshas and good wedding days here.",
            })}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        <button
          type="button"
          data-testid="milan-phone-fill"
          onClick={onFill}
          className="dj-3d-press flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-[0.9375rem] font-bold text-dj-on-accent shadow"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          {L(language, { or: 'ଜନ୍ମ ବିବରଣୀ ଦିଅନ୍ତୁ', hi: 'जन्म विवरण भरें', en: 'Enter birth details' })}
        </button>
        <button
          type="button"
          data-testid="milan-try-sample-btn"
          onClick={onSample}
          className="dj-3d-press flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-[0.9375rem] font-semibold text-dj-text"
        >
          <Users className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          {L(language, { or: 'ନମୁନା ଯୋଡ଼ି ଦେଖନ୍ତୁ', hi: 'उदाहरण जोड़ी देखें', en: 'See a sample couple' })}
        </button>
      </div>
    </section>

    <SavedCouples language={language} formatNumber={formatNumber} saved={saved} onOpen={onOpenSaved} onRemove={onRemoveSaved} />

    {/* What the match will show: a list to read, so it does not look like buttons */}
    <section data-testid="milan-welcome-shows" className="rounded-3xl border border-dj-line bg-dj-surface p-3">
      <h3 className="mb-2 text-sm font-semibold text-dj-muted">{L(language, { or: 'ମେଳକରେ କ’ଣ କ’ଣ ଦେଖାଯିବ', hi: 'मिलान में क्या-क्या दिखेगा', en: 'What the match shows' })}</h3>
      <ul className="grid grid-cols-4 gap-1.5">
        {MILAN_HUBS.map(hub => {
          const Icon = hub.icon;
          return (
            <li key={hub.id} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
              <span className={`dj-3d-tile dj-tone-tile-${hub.tone} grid h-10 w-10 place-items-center rounded-2xl`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="max-w-full break-words text-[0.75rem] font-semibold leading-tight text-dj-text">{L(language, hub.title)}</span>
            </li>
          );
        })}
      </ul>
    </section>

    <section data-testid="milan-welcome-card" className="dj-gloss dj-gloss-still overflow-hidden rounded-3xl border border-dj-line bg-dj-surface p-4">
      <button
        type="button"
        data-testid="milan-welcome-card-art"
        onClick={() => onWedding()}
        aria-label={L(language, { or: 'ବିବାହ କାର୍ଡ ଖୋଲନ୍ତୁ', hi: 'विवाह कार्ड खोलें', en: 'Open the wedding card maker' })}
        className="relative mb-3 block h-[200px] w-full cursor-pointer"
      >
        <Suspense fallback={null}>
          <MilanCardFan language={language} />
        </Suspense>
      </button>
      <h3 className="text-lg font-bold leading-tight text-dj-text">{L(language, { or: 'ବିବାହ କାର୍ଡ ଓ ଭିଡିଓ ତିଆରି କରନ୍ତୁ', hi: 'शादी का कार्ड और वीडियो बनाएँ', en: 'Make the wedding card and video' })}</h3>
      <p className="mt-1 text-sm leading-snug text-dj-muted">
        {L(language, {
          or: `${digits(language, String(VIVAH_LOOKS.length))}ଟି ଡିଜାଇନ୍, ପ୍ରତି ଅତିଥିଙ୍କ ନାମରେ, ସଙ୍ଗୀତ ସହ ଭିଡିଓ`,
          hi: `${digits(language, String(VIVAH_LOOKS.length))} डिज़ाइन, हर मेहमान के नाम से, संगीत वाला वीडियो`,
          en: `${VIVAH_LOOKS.length} designs, each guest by name, a video with music`,
        })}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {OCCASIONS.map(o => (
          <button
            key={o.id}
            type="button"
            data-testid={`milan-welcome-card-${o.id}`}
            onClick={() => onWedding(o.id)}
            className="inline-flex min-h-[2.75rem] items-center rounded-full border border-dj-line bg-dj-surface-2 px-3 text-[0.8125rem] font-semibold text-dj-text cursor-pointer active:scale-95"
          >
            {L(language, o.label)}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="milan-welcome-card-start"
        onClick={() => onWedding()}
        className="dj-3d-press mt-3 flex min-h-[3rem] w-full items-center justify-center rounded-2xl bg-dj-accent px-3 text-[0.9375rem] font-bold text-dj-on-accent shadow cursor-pointer"
      >
        {L(language, { or: 'କାର୍ଡ ତିଆରି ଆରମ୍ଭ କରନ୍ତୁ', hi: 'कार्ड बनाना शुरू करें', en: 'Start making the card' })}
      </button>
    </section>

    <div className="grid grid-cols-2 gap-2.5">
      {(
        [
          { id: 'days', tone: 'good', icon: CalendarCheck, on: onGoodDays, title: { or: 'ବିବାହର ଶୁଭ ଦିନ', hi: 'शादी के शुभ दिन', en: 'Good wedding days' }, sub: { or: 'ଏହି ମାସର ଓ ଆଗକୁ', hi: 'इस महीने और आगे के', en: 'This month and ahead' } },
          { id: 'kundali', tone: 'info', icon: Grid, on: onKundali, title: { or: 'ଜଣଙ୍କ କୁଣ୍ଡଳୀ', hi: 'एक की कुण्डली', en: "One person's Kundali" }, sub: { or: 'ବର କିମ୍ବା କନ୍ୟାଙ୍କ ପୂରା କୁଣ୍ଡଳୀ', hi: 'वर या वधू की पूरी कुण्डली', en: 'The full chart of either one' } },
        ] as const
      ).map(x => (
        <button key={x.id} type="button" data-testid={`milan-welcome-${x.id}`} onClick={x.on} className={`dj-hub-card dj-tone-${x.tone} flex min-w-0 flex-col items-start rounded-3xl border p-3 text-left cursor-pointer active:scale-[0.98]`}>
          <span className={`dj-3d-tile dj-tone-tile-${x.tone} grid h-10 w-10 place-items-center rounded-2xl`}>
            <x.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="mt-2 text-[0.875rem] font-bold leading-tight text-dj-text">{L(language, x.title)}</span>
          <span className="mt-0.5 text-[0.75rem] leading-snug text-dj-muted">{L(language, x.sub)}</span>
        </button>
      ))}
    </div>

    <button
      type="button"
      data-testid="milan-welcome-acharya"
      aria-haspopup="dialog"
      onClick={onAcharya}
      className="flex w-full items-center gap-3 rounded-3xl border border-dj-line bg-dj-surface p-3 text-left cursor-pointer active:scale-[0.99]"
    >
      <span className="dj-3d-tile dj-tone-tile-accent grid h-12 w-12 shrink-0 place-items-center rounded-2xl">
        <Award className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-bold leading-tight text-dj-text">{L(language, { or: 'ପଣ୍ଡିତ ଓ ମ୍ୟାରେଜ୍ ବ୍ୟୁରୋ', hi: 'पंडित जी और मैरिज ब्यूरो', en: 'Pandits and marriage bureaus' })}</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-dj-muted">{L(language, { or: 'ମେଳକ PDF ରେ ନିଜ ନାମ, ଲୋଗୋ ଓ QR ଦିଅନ୍ତୁ', hi: 'मिलान की PDF पर अपना नाम, लोगो और QR लगाएँ', en: 'Put your own name, logo and QR on the match PDF' })}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
    </button>
  </div>
);

/* ───────────────────────────── With details ───────────────────────────── */

export interface MilanPhoneHomeProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  groomName: string;
  brideName: string;
  groomLine: string;
  brideLine: string;
  isSample: boolean;
  matchMode: 'arranged' | 'love';
  onMode: (m: 'arranged' | 'love') => void;
  /** The gun as it is written: one number, or a range when a birth time is not known. */
  gun: string;
  /** Empty for a range. */
  percentLabel: string;
  percentage: number;
  /** Said under the score when a cancelled dosha gave its points back. */
  scoreNote: string;
  /** The couple is in the saved list already: "New" loses nothing. */
  isSaved: boolean;
  verdictLabel: string;
  verdictTone: 'good' | 'accent' | 'bad';
  chips: { id: string; label: string; tone: 'good' | 'bad' | 'muted' }[];
  hubFacts: Partial<Record<MilanHubId, string>>;
  onOpenHub: (id: MilanHubId) => void;
  onEdit: () => void;
  onSwap: () => void;
  onSave: () => void;
  onClear: () => void;
  onBook: () => void;
  onCard: () => void;
  onWedding: () => void;
  saved: SavedCouple[];
  onOpenSaved: (id: string) => void;
  onRemoveSaved: (id: string) => void;
}

export const MilanPhoneHome: React.FC<MilanPhoneHomeProps> = (p) => {
  const { language, formatNumber } = p;
  const t = (or: string, hi: string, en: string) => L(language, { or, hi, en });
  const [askNew, setAskNew] = useState(false);
  const onNew = () => (p.isSample || p.isSaved ? p.onClear() : setAskNew(true));
  const ringR = 34;
  const ringC = 2 * Math.PI * ringR;
  const shownPct = p.percentage;
  const toneText = p.verdictTone === 'good' ? 'text-dj-good' : p.verdictTone === 'bad' ? 'text-dj-bad' : 'text-dj-accent';
  const toneBg = p.verdictTone === 'good' ? 'bg-dj-good/15' : p.verdictTone === 'bad' ? 'bg-dj-bad/15' : 'bg-dj-accent/15';
  const iconBtn =
    'dj-3d-press flex min-h-[2.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border border-dj-line bg-dj-surface-2 px-0.5 py-1.5 text-center text-[min(0.75rem,3.4vw)] font-semibold leading-tight text-dj-text';

  return (
    <div data-testid="milan-phone-home" className="space-y-3">
      {p.isSample && (
        <div data-testid="milan-phone-sample-banner" className="flex items-center gap-2 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 px-3 py-2 text-sm">
          <Users className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1 leading-snug">
            {t('ଏହା ନମୁନା ଯୋଡ଼ି। ନିଜର ବିବରଣୀ ଦେବାକୁ "ବଦଳାନ୍ତୁ" ଦବାନ୍ତୁ।', 'यह उदाहरण जोड़ी है। अपना विवरण भरने के लिए "बदलें" दबाएँ।', 'This is a sample couple. Tap "Edit" to enter your own details.')}
          </span>
        </div>
      )}

      {/* The couple */}
      <section data-testid="milan-phone-couple" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-3 text-dj-text">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="min-w-0 text-center">
            <div className="line-clamp-2 break-words text-[0.9375rem] font-bold leading-snug">{p.groomName}</div>
            <div className="line-clamp-2 text-[0.6875rem] leading-tight text-dj-muted">{p.groomLine}</div>
          </div>
          <Heart className="h-5 w-5 shrink-0 fill-current text-dj-pink" aria-hidden="true" />
          <div className="min-w-0 text-center">
            <div className="line-clamp-2 break-words text-[0.9375rem] font-bold leading-snug">{p.brideName}</div>
            <div className="line-clamp-2 text-[0.6875rem] leading-tight text-dj-muted">{p.brideLine}</div>
          </div>
        </div>
        <div className="mt-2.5 flex gap-1.5">
          <button type="button" data-testid="milan-phone-edit" onClick={p.onEdit} className={iconBtn}>
            <PenLine className="h-4 w-4 text-dj-accent" aria-hidden="true" />
            <span>{t('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}</span>
          </button>
          <button type="button" data-testid="milan-phone-swap" onClick={p.onSwap} className={iconBtn} aria-label={t('ବର ⇄ କନ୍ୟା', 'वर ⇄ वधू', 'Swap')}>
            <ArrowLeftRight className="h-4 w-4 text-dj-info" aria-hidden="true" />
            <span>{t('ଅଦଳବଦଳ', 'अदला-बदली', 'Swap')}</span>
          </button>
          {!p.isSample && (
            <button type="button" data-testid="milan-phone-save" onClick={p.onSave} className={iconBtn}>
              <BookmarkPlus className="h-4 w-4 text-dj-good" aria-hidden="true" />
              <span>{t('ସଂରକ୍ଷଣ', 'सहेजें', 'Save')}</span>
            </button>
          )}
          <button type="button" data-testid="milan-reset-btn" onClick={onNew} aria-expanded={askNew} className={iconBtn}>
            <RotateCcw className="h-4 w-4 text-dj-muted" aria-hidden="true" />
            <span>{t('ନୂଆ', 'नया', 'New')}</span>
          </button>
        </div>
        {askNew && (
          <div data-testid="milan-new-ask" role="alertdialog" aria-label={t('ନୂଆ ଯୋଡ଼ି', 'नई जोड़ी', 'New couple')} className="mt-2.5 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 p-3">
            <p className="text-sm leading-snug">
              {t('ଏହି ଯୋଡ଼ି ସଂରକ୍ଷିତ ହୋଇନାହିଁ। ନୂଆ ଆରମ୍ଭ କଲେ ଏହାର ବିବରଣୀ ଚାଲିଯିବ।', 'यह जोड़ी सहेजी नहीं है। नया शुरू करने पर इसका विवरण चला जाएगा।', 'This couple is not saved. Starting a new one removes these details.')}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="milan-new-save"
                onClick={() => {
                  p.onSave();
                  p.onClear();
                }}
                className="min-h-[2.75rem] rounded-xl bg-dj-accent px-2 text-[0.8125rem] font-bold leading-tight text-dj-on-accent"
              >
                {t('ସଂରକ୍ଷଣ କରି ନୂଆ', 'सहेजकर नया', 'Save, then new')}
              </button>
              <button type="button" data-testid="milan-new-drop" onClick={p.onClear} className="min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface px-2 text-[0.8125rem] font-semibold leading-tight">
                {t('ସଂରକ୍ଷଣ ନକରି ନୂଆ', 'बिना सहेजे नया', 'New without saving')}
              </button>
            </div>
            <button type="button" data-testid="milan-new-cancel" onClick={() => setAskNew(false)} className="mt-1 min-h-[2.75rem] w-full text-[0.8125rem] font-semibold text-dj-muted">
              {t('ରହିବାକୁ ଦିଅନ୍ତୁ', 'रहने दें', 'Keep this couple')}
            </button>
          </div>
        )}
      </section>

      {/* Score */}
      <section data-testid="milan-phone-score" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-3 text-dj-text">
        <div className="flex items-center gap-3">
          <div data-testid="milan-hero-score-ring" className="relative h-[5.5rem] w-[5.5rem] shrink-0">
            <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="40" cy="40" r={ringR} fill="none" stroke="rgb(var(--dj-line))" strokeWidth="7" />
              <circle
                cx="40"
                cy="40"
                r={ringR}
                fill="none"
                stroke={p.matchMode === 'love' ? 'rgb(var(--dj-pink))' : 'rgb(var(--dj-accent))'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringC * (1 - Math.min(100, Math.max(0, shownPct)) / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className={`${p.gun.length > 5 ? 'text-sm' : 'text-xl'} whitespace-nowrap font-extrabold text-dj-accent`}>{formatNumber(p.gun)}</span>
              <span className="text-[0.6875rem] text-dj-muted">/ {formatNumber(36)}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-dj-muted">
              {t('ଗୁଣ ମେଳ', 'गुण मिलान', 'Guna score')}{p.percentLabel && ` · ${p.percentLabel}`}
            </div>
            <div data-testid="milan-phone-verdict" className={`mt-1 inline-flex max-w-full rounded-full px-2.5 py-1 text-sm font-bold leading-tight ${toneBg} ${toneText}`}>
              {p.verdictLabel}
            </div>
            {p.chips.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {p.chips.map(c => (
                  <span
                    key={c.id}
                    data-testid={`milan-phone-chip-${c.id}`}
                    className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${
                      c.tone === 'good' ? 'bg-dj-good/15 text-dj-good' : c.tone === 'bad' ? 'bg-dj-bad/15 text-dj-bad' : 'bg-dj-surface-2 text-dj-muted'
                    }`}
                  >
                    {c.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {p.scoreNote && (
          <p data-testid="milan-phone-score-note" className="mt-2.5 rounded-xl bg-dj-surface-2 px-3 py-2 text-[0.75rem] leading-snug text-dj-muted">{formatNumber(p.scoreNote)}</p>
        )}
        <div role="radiogroup" aria-label={t('ମେଳକ ପ୍ରକାର', 'मिलान का प्रकार', 'Kind of match')} className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-dj-surface-2 p-1">
          {(['arranged', 'love'] as const).map(m => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={p.matchMode === m}
              data-testid={`milan-mode-${m}`}
              onClick={() => p.onMode(m)}
              className={`flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl px-2 text-[0.8125rem] font-semibold ${
                p.matchMode === m ? 'bg-dj-surface text-dj-text shadow' : 'text-dj-muted'
              }`}
            >
              {m === 'arranged' ? <Crown className="h-4 w-4 text-dj-accent" aria-hidden="true" /> : <Heart className="h-4 w-4 text-dj-pink" aria-hidden="true" />}
              {m === 'arranged' ? t('ପାରମ୍ପରିକ', 'पारंपरिक', 'Arranged') : t('ପ୍ରେମ ବିବାହ', 'प्रेम विवाह', 'Love')}
            </button>
          ))}
        </div>
      </section>

      {/* Four options */}
      <div data-testid="milan-hub-grid" className="grid grid-cols-2 gap-2.5">
        {MILAN_HUBS.map(hub => {
          const Icon = hub.icon;
          const fact = p.hubFacts[hub.id];
          return (
            <button
              key={hub.id}
              type="button"
              data-testid={`milan-hub-${hub.id}`}
              onClick={() => p.onOpenHub(hub.id)}
              className={`dj-hub-card dj-tone-${hub.tone} dj-3d-press relative flex min-h-[8.25rem] min-w-0 flex-col overflow-hidden rounded-3xl border p-3 text-left shadow-md`}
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
                <span data-testid={`milan-hub-fact-${hub.id}`} className="dj-tone-text mt-1 line-clamp-2 block text-xs font-semibold leading-snug">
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

      {/* Quick actions */}
      <div data-testid="milan-quick-row" className="grid grid-cols-3 gap-2">
        {[
          { id: 'book', icon: BookOpen, label: t('PDF ବହି', 'PDF किताब', 'PDF book'), on: p.onBook, cls: 'text-dj-accent' },
          { id: 'card', icon: MessageCircle, label: t('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card'), on: p.onCard, cls: 'text-dj-good' },
          { id: 'wedding', icon: Crown, label: t('ବିବାହ କାର୍ଡ ଓ ଭିଡିଓ', 'विवाह कार्ड व वीडियो', 'Wedding cards & video'), on: p.onWedding, cls: 'text-dj-pink' },
        ].map(a => {
          const Icon = a.icon;
          return (
            <button
              key={a.id}
              type="button"
              data-testid={`milan-quick-${a.id}`}
              onClick={a.on}
              className="dj-3d-press flex min-h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dj-line bg-dj-surface px-1 py-2 text-center shadow-sm"
            >
              <Icon className={`h-5 w-5 ${a.cls}`} aria-hidden="true" />
              <span className="line-clamp-2 text-[0.75rem] font-semibold leading-tight text-dj-text">{a.label}</span>
            </button>
          );
        })}
      </div>

      <SavedCouples language={language} formatNumber={formatNumber} saved={p.saved} onOpen={p.onOpenSaved} onRemove={p.onRemoveSaved} />
    </div>
  );
};
