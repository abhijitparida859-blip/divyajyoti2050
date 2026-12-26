// ============================================================================
//  LOCKED PARTS of the Kundali and Marriage Match tools (rules: core/commerce/toolLocks.ts).
//  `ToolLockProvider` says whose Kundali or match is on screen; `LockedPart` shows its children or,
//  while locked, a card that says what is inside and how it opens. The locked values are not in the
//  page at all, so nothing can be read behind the card.
//  Without a provider (the PDF sheets) everything is open.
// ============================================================================
import React, { createContext, useContext, useMemo, useState } from 'react';
import { BookOpen, Lock, Play, Unlock } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { openKundaliBooks, openMilanPasses, priceOf, type SoldBook } from '../../core/commerce/bookShop';
import { entitlementService } from '../../core/commerce/entitlementService';
import { areAdsOff } from '../../core/commerce/freeForNow';
import { TOOL_LOCKS, toolPassKey, type ToolLockId } from '../../core/commerce/toolLocks';
import { useCommerce } from '../../core/commerce/useCommerce';
import { RewardedAdModal } from './RewardedAdModal';

interface LockApi {
  page: 'kundali' | 'milan';
  ownerKey: string;
  isOpen: (id: ToolLockId) => boolean;
  ask: (id: ToolLockId) => void;
}

const LockContext = createContext<LockApi | null>(null);

export const ToolLockProvider: React.FC<{
  page: 'kundali' | 'milan';
  /** Key of the person or of the couple. */
  ownerKey: string;
  /** The sample chart shows everything, so a new user can see what the tools are. */
  sample?: boolean;
  children: React.ReactNode;
}> = ({ page, ownerKey, sample = false, children }) => {
  const { language } = useI18n();
  const commerce = useCommerce();
  const [asked, setAsked] = useState<ToolLockId | null>(null);
  const api = useMemo<LockApi>(
    () => ({
      page,
      ownerKey,
      isOpen: (id) => sample || entitlementService.isToolOpen(id, ownerKey),
      ask: setAsked,
    }),
    // `commerce` changes with every pass and purchase, so the cards open at once
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, ownerKey, sample, commerce],
  );
  return (
    <LockContext.Provider value={api}>
      {children}
      <RewardedAdModal
        open={asked !== null}
        passKey={asked ? toolPassKey(asked) : ''}
        rewardTitle={asked ? TOOL_LOCKS[asked].name[language] : ''}
        onClose={() => setAsked(null)}
        onUnlocked={() => setAsked(null)}
      />
    </LockContext.Provider>
  );
};

/** True when the part may be shown (also when there is no lock for it). */
export function useToolOpen(id: ToolLockId | undefined): boolean {
  const api = useContext(LockContext);
  return !api || !id || api.isOpen(id);
}

const mainBtn = 'inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-dj-accent px-4 py-2 text-center text-sm font-bold leading-snug text-dj-on-accent active:scale-[0.98]';
const sideBtn = 'inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dj-accent/50 bg-dj-surface px-4 py-2 text-center text-sm font-semibold leading-snug text-dj-text active:scale-[0.98]';

/** What is inside, and the ways to open it. */
export const LockCard: React.FC<{ id: ToolLockId; className?: string }> = ({ id, className = '' }) => {
  const { language, formatNumber } = useI18n();
  const api = useContext(LockContext);
  if (!api) return null;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const text = TOOL_LOCKS[id];
  const from = priceOf(api.page === 'milan' ? 'milan_pass_1m_51' : 'pdf_year_365', (v) => formatNumber(v));
  return (
    <section data-testid={`tool-lock-${id.replace(':', '-')}`} className={`rounded-2xl border border-dj-accent/45 bg-dj-surface p-4 text-dj-text ${className}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dj-accent/60 bg-dj-accent/15 text-dj-accent">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="text-base font-bold leading-snug">{text.name[language]}</h4>
          <p className="mt-0.5 text-sm leading-snug text-dj-muted">{text.inside[language]}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button type="button" data-testid="tool-lock-ad" onClick={() => api.ask(id)} className={mainBtn}>
          {areAdsOff() ? <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Play className="h-4 w-4 shrink-0" aria-hidden="true" />}
          {areAdsOff()
            ? L('୨୪ ଘଣ୍ଟା ପାଇଁ ଖୋଲନ୍ତୁ', '२४ घंटे के लिए खोलें', 'Open for 24 hours')
            : L('୧ ବିଜ୍ଞାପନ ଦେଖି ୨୪ ଘଣ୍ଟା ଖୋଲନ୍ତୁ', '१ विज्ञापन देखकर २४ घंटे खोलें', 'Watch 1 ad, open for 24 hours')}
        </button>
        {api.page === 'milan' && (
          <button type="button" data-testid="tool-lock-pass" onClick={() => openMilanPasses(language)} className={sideBtn}>
            <BookOpen className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            {L(`ପାସ୍ ${from}ରୁ: ସବୁ ଟୁଲ୍ ଓ PDF`, `पास ${from} से: सारे टूल और PDF`, `A pass from ${from}: every tool and the PDFs`)}
          </button>
        )}
        {api.page === 'kundali' && (
          <button type="button" data-testid="tool-lock-book" onClick={() => openKundaliBooks({ profileKey: api.ownerKey, language })} className={sideBtn}>
            <BookOpen className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            {L(`ପୁସ୍ତକ ${from}ରୁ: ସବୁ ଟୁଲ୍ ଖୋଲା`, `किताब ${from} से: सारे टूल खुले`, `A book from ${from}: every tool open`)}
          </button>
        )}
      </div>
    </section>
  );
};

/** The children, or the card while the part is locked. */
export const LockedPart: React.FC<{ id: ToolLockId; children: React.ReactNode }> = ({ id, children }) =>
  useToolOpen(id) ? <>{children}</> : <LockCard id={id} />;

/** The page of a book that is not bought yet, after its free pages. The paper keeps its colour in every theme. */
export const BookWall: React.FC<{
  /** How many pages come after this one. */
  hidden: number;
  price: string;
  buyLabel: string;
  onBuy: () => void;
  allPrice?: string;
  onAll?: () => void;
  opensTools?: boolean;
}> = ({ hidden, price, buyLabel, onBuy, allPrice, onAll, opensTools }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const press = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  const btn = 'min-h-[2.75rem] w-full cursor-pointer rounded-xl px-3 py-2 text-sm font-bold leading-snug active:scale-[0.98]';
  return (
    <div data-testid="book-wall" className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#fff9ec] p-4 text-center text-[#4a2410]">
      <div className="m-auto w-full max-w-sm rounded-2xl border-2 border-double border-[#b8862f] p-4">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border-2 border-[#b8862f] bg-[#f6e3b4] text-[#7a3b10]">
          <BookOpen className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-2 text-lg font-bold leading-snug">
          {L(`ଏହି ପୁସ୍ତକରେ ଆଉ ${formatNumber(hidden)} ପୃଷ୍ଠା ଅଛି`, `इस किताब में ${formatNumber(hidden)} पृष्ठ और हैं`, `${formatNumber(hidden)} more pages in this book`)}
        </h3>
        <p className="mt-1 text-sm leading-snug">
          {L('ଭିତରେ କ’ଣ ଅଛି, ସୂଚୀପତ୍ରରେ ଦେଖନ୍ତୁ।', 'अंदर क्या है, विषय-सूची में देखें।', 'See the contents for what is inside.')}
          {opensTools && ` ${L('ପୁସ୍ତକ ନେଲେ ଏହି କୁଣ୍ଡଳୀର ସବୁ ଟୁଲ୍ ମଧ୍ୟ ଖୋଲିଯାଏ।', 'किताब लेने पर इस कुण्डली के सारे टूल भी खुल जाते हैं।', 'The book also opens every tool of this Kundali.')}`}
        </p>
        <div className="mt-3 space-y-2">
          <button type="button" data-testid="book-wall-buy" onClick={press(onBuy)} className={`${btn} bg-[#8a3d0c] text-[#fff6e0]`}>
            {`${buyLabel} · ${price}`}
          </button>
          {onAll && allPrice && (
            <button type="button" data-testid="book-wall-all" onClick={press(onAll)} className={`${btn} border border-[#b8862f] bg-white`}>
              {L(`ତିନୋଟି ଯାକ ପୁସ୍ତକ · ${allPrice}`, `तीनों किताबें · ${allPrice}`, `All three books · ${allPrice}`)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export type { SoldBook };
