// Marriage Match (Vivah Milan) on phones and tablets (< 1024px): one short home and four options.
// A new user sees the welcome page (fill both birth details, or look at the sample couple; wedding
// card, good days, one Kundali, Acharya Studio); nothing is worked out from made-up dates. With details:
// the names, the gun and its picture, the four options (each with a live fact from the match), quick
// actions, edit / swap / save / new and saved couples. The page has three looks (core/milan/milanLook.ts):
// the look changes the top picture, the tiles and the colours (MilanPhoneParts.tsx, look/); every button
// is written once here, so no look can miss one. New Milan features go into an option's tools
// (milanHubs.ts), never as another card on this home.
import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  BookmarkPlus,
  CalendarCheck,
  Check,
  ChevronRight,
  Crown,
  Grid,
  Heart,
  MessageCircle,
  PenLine,
  RotateCcw,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { OCCASIONS, type VivahOccasion } from '../../core/wedding/vivahInvite';
import { VIVAH_LOOKS } from '../../core/wedding/vivahLooks';
import { DEFAULT_MILAN_LOOK, type MilanLook } from '../../core/milan/milanLook';
import type { DoshaCheck } from '../../types/milan';
import { SmartBannerAd } from '../commerce/SmartBannerAd';
import { MilanLookSwitch } from './MilanLooks';
import { MilanHero, MilanHubTiles, MilanLookPage, type MilanHeroData } from './MilanPhoneParts';
import { MILAN_HUBS, type MilanHubId, type MilanToolId } from './milanHubs';

const MilanCardFan = lazy(() => import('./MilanCardFan'));

type Tri = { or: string; hi: string; en: string };
const L = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

export * from './milanHubs';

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

/** Below the picture: a sheet over the river in Deep Setu, the page itself in the other two. */
const SHEET: Record<MilanLook, string> = {
  setu: 'dj-ml-sheet relative z-10 -mt-5 rounded-t-[1.75rem] px-3 pb-4 pt-3.5',
  mandap: 'relative z-10 px-4 pb-4 pt-3',
  yantra: 'relative z-10 px-3 pb-4 pt-3',
};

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
  look?: MilanLook;
  onLook?: (l: MilanLook) => void;
  /** State of the city in use, for the shrines of Deep Setu. */
  stateEn?: string;
}

/** Only things about a wedding belong here, and only ones the app has (owner, 20 Dec 2026). */
export const MilanWelcome: React.FC<MilanWelcomeProps> = ({ language, formatNumber, saved, onOpenSaved, onRemoveSaved, onFill, onSample, onWedding, onGoodDays, onKundali, onAcharya, look = DEFAULT_MILAN_LOOK, onLook, stateEn }) => (
  <MilanLookPage look={look} testId="milan-phone-welcome">
    <MilanHero look={look} data={null} states={{ groom: stateEn, bride: stateEn }} onEdit={onFill} onOpenTool={onFill} />
    <div className={SHEET[look]}>
      <div className="mx-auto max-w-[36rem] space-y-3">
        <p className="px-1 text-center text-sm leading-snug text-dj-muted">
          {L(language, {
            or: 'ଦୁହିଁଙ୍କ ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ ଦିଅନ୍ତୁ। ୩୬ ଗୁଣ, ଦୋଷ ଓ ଶୁଭ ଦିନ ଏଠାରେ ଦେଖିବେ।',
            hi: 'दोनों की जन्म तारीख, समय और स्थान भरें। ३६ गुण, दोष और शुभ दिन यहीं दिखेंगे।',
            en: "Enter both people's birth date, time and place. You'll see the 36 Gunas, doshas and good wedding days here.",
          })}
        </p>
        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
          <button
            type="button"
            data-testid="milan-phone-fill"
            onClick={onFill}
            className="dj-ml-cta dj-3d-press flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl px-3 text-[0.9375rem] font-bold leading-tight text-dj-on-accent shadow"
          >
            <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
            {L(language, { or: 'ଜନ୍ମ ବିବରଣୀ ଦିଅନ୍ତୁ', hi: 'जन्म विवरण भरें', en: 'Enter birth details' })}
          </button>
          <button
            type="button"
            data-testid="milan-try-sample-btn"
            onClick={onSample}
            className="dj-3d-press flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-[0.9375rem] font-semibold leading-tight text-dj-text"
          >
            <Users className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            {L(language, { or: 'ନମୁନା ଯୋଡ଼ି ଦେଖନ୍ତୁ', hi: 'उदाहरण जोड़ी देखें', en: 'See a sample couple' })}
          </button>
        </div>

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
        className="dj-3d-press mt-3 flex min-h-[3rem] w-full items-center justify-center dj-ml-cta rounded-2xl px-3 text-[0.9375rem] font-bold text-dj-on-accent shadow cursor-pointer"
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
        <button key={x.id} type="button" data-testid={`milan-welcome-${x.id}`} onClick={x.on} className={`dj-hub-card dj-tone-${x.tone} relative flex min-w-0 flex-col items-start overflow-hidden rounded-3xl border p-3 text-left cursor-pointer active:scale-[0.98]`}>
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
        {onLook && <MilanLookSwitch look={look} onChange={onLook} />}
      </div>
    </div>
  </MilanLookPage>
);

/* ───────────────────────────── With details ───────────────────────────── */

export interface MilanPhoneHomeProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  /** Names, birth lines, gun and charts for the top of the page. */
  hero: MilanHeroData;
  states: { groom?: string; bride?: string };
  look: MilanLook;
  onLook: (l: MilanLook) => void;
  doshas: DoshaCheck[];
  /** Date number of the next good wedding day; empty when there is none in a year. */
  nextDay: string;
  isSample: boolean;
  matchMode: 'arranged' | 'love';
  onMode: (m: 'arranged' | 'love') => void;
  /** Said under the score when a cancelled dosha gave its points back. */
  scoreNote: string;
  /** The couple is in the saved list already: "New" loses nothing. */
  isSaved: boolean;
  chips: { id: string; label: string; tone: 'good' | 'bad' | 'muted' }[];
  hubFacts: Partial<Record<MilanHubId, string>>;
  onOpenHub: (id: MilanHubId) => void;
  onOpenTool: (id: MilanToolId) => void;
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
  const { language, formatNumber, look } = p;
  const t = (or: string, hi: string, en: string) => L(language, { or, hi, en });
  const [askNew, setAskNew] = useState(false);
  const onNew = () => (p.isSample || p.isSaved ? p.onClear() : setAskNew(true));
  const action =
    'dj-3d-press flex min-h-[2.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border border-dj-line bg-dj-surface px-0.5 py-1.5 text-center text-[min(0.75rem,3.4vw)] font-semibold leading-tight text-dj-text';

  return (
    <MilanLookPage look={look} testId="milan-phone-home">
      <MilanHero look={look} data={p.hero} states={p.states} onEdit={p.onEdit} onOpenTool={p.onOpenTool} />
      <div className={SHEET[look]}>
        <div className="mx-auto max-w-[36rem] space-y-3">
          {p.isSample && (
            <div data-testid="milan-phone-sample-banner" className="flex items-center gap-2 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 px-3 py-2 text-[0.8125rem] text-dj-text">
              <Users className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1 leading-snug">
                {t('ଏହା ନମୁନା ଯୋଡ଼ି। ନିଜର ବିବରଣୀ ଦେବାକୁ "ବଦଳାନ୍ତୁ" ଦବାନ୍ତୁ।', 'यह उदाहरण जोड़ी है। अपना विवरण भरने के लिए "बदलें" दबाएँ।', 'This is a sample couple. Tap "Edit" to enter your own details.')}
              </span>
            </div>
          )}

          {p.chips.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {p.chips.map(c => (
                <span
                  key={c.id}
                  data-testid={`milan-phone-chip-${c.id}`}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold leading-tight ${
                    c.tone === 'good' ? 'bg-dj-good/15 text-dj-good' : c.tone === 'bad' ? 'bg-dj-bad/15 text-dj-bad' : 'bg-dj-surface-2 text-dj-muted'
                  }`}
                >
                  {c.tone === 'good' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : c.tone === 'bad' ? <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                  {c.label}
                </span>
              ))}
            </div>
          )}
          {p.scoreNote && (
            <p data-testid="milan-phone-score-note" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-[0.75rem] leading-snug text-dj-muted">{formatNumber(p.scoreNote)}</p>
          )}

          <MilanHubTiles look={look} language={language} kootas={p.hero.kootas} doshas={p.doshas} nextDay={p.nextDay} facts={p.hubFacts} onOpen={p.onOpenHub} />

        <div role="radiogroup" aria-label={t('ମେଳକ ପ୍ରକାର', 'मिलान का प्रकार', 'Kind of match')} className="grid grid-cols-2 gap-1 rounded-2xl bg-dj-surface-2 p-1">
          {(['arranged', 'love'] as const).map(m => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={p.matchMode === m}
              data-testid={`milan-mode-${m}`}
              onClick={() => p.onMode(m)}
              className={`flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl px-2 text-[0.8125rem] font-semibold ${
                p.matchMode === m ? 'dj-ml-cta text-dj-on-accent shadow' : 'text-dj-muted'
              }`}
            >
              {m === 'arranged' ? <Crown className="h-4 w-4" aria-hidden="true" /> : <Heart className="h-4 w-4" aria-hidden="true" />}
              {m === 'arranged' ? t('ପାରମ୍ପରିକ', 'पारंपरिक', 'Arranged') : t('ପ୍ରେମ ବିବାହ', 'प्रेम विवाह', 'Love')}
            </button>
          ))}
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
              <span className="line-clamp-3 text-[0.75rem] font-semibold leading-tight text-dj-text">{a.label}</span>
            </button>
          );
        })}
      </div>

          {/* The couple: the same four buttons in every look */}
          <div data-testid="milan-phone-couple">
            <div className="flex gap-1.5">
              <button type="button" data-testid="milan-phone-edit" onClick={p.onEdit} className={action}>
                <PenLine className="h-4 w-4 text-dj-accent" aria-hidden="true" />
                <span>{t('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}</span>
              </button>
              <button type="button" data-testid="milan-phone-swap" onClick={p.onSwap} className={action} aria-label={t('ବର ⇄ କନ୍ୟା', 'वर ⇄ वधू', 'Swap')}>
                <ArrowLeftRight className="h-4 w-4 text-dj-info" aria-hidden="true" />
                <span>{t('ଅଦଳବଦଳ', 'अदला-बदली', 'Swap')}</span>
              </button>
              {!p.isSample && (
                <button type="button" data-testid="milan-phone-save" onClick={p.onSave} className={action}>
                  <BookmarkPlus className="h-4 w-4 text-dj-good" aria-hidden="true" />
                  <span>{t('ସଂରକ୍ଷଣ', 'सहेजें', 'Save')}</span>
                </button>
              )}
              <button type="button" data-testid="milan-reset-btn" onClick={onNew} aria-expanded={askNew} className={action}>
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
          </div>

          <SavedCouples language={language} formatNumber={formatNumber} saved={p.saved} onOpen={p.onOpenSaved} onRemove={p.onRemoveSaved} />
          <MilanLookSwitch look={look} onChange={p.onLook} />
          {!p.isSample && <SmartBannerAd page="milan" place="result" />}
        </div>
      </div>
    </MilanLookPage>
  );
};
