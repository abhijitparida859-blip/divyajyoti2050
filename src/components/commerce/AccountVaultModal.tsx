// The account window: saved Kundalis, purchases and telling friends, and (when prices are on) the
// plans. Everything here is kept on the phone; there is no sign-in and nothing is sent to a server of
// ours. Opened from anywhere with entitlementService.openModal({ tab }).
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Award, BookOpen, Check, Crown, Gift, Minus, ReceiptText, RotateCcw, Search, Share2, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { detectBillingChannel, hasProductionBillingConfigured, PURCHASE_FAILED, testPurchasesAllowed } from '../../core/commerce/billingBridge';
import { entitlementService, type CommerceModalTab, type OpenCommerceModalDetail, type VaultKundaliProfile } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { isPairKey, KUNDALI_BOOK_SKUS, parsePersonKey, personOnly, planFitsKey } from '../../core/commerce/toolLocks';
import {
  formatPlanPrice,
  getAllBillingPlans,
  getPlanBySku,
  type CommercialPlan,
  type PlanCategory,
  type PlanSku,
} from '../../core/commerce/plans';
import { FAMILY_PACK_PLANS, MILAN_PASS_PLANS, PALM_PACK_PLANS, PANDIT_PLANS, PLANNER_PASS_PLANS, PRO_PLANS } from '../../core/commerce/passPlans';
import { PASS_RULES, type OwnedPass } from '../../core/commerce/passes';
import { useCommerce } from '../../core/commerce/useCommerce';
import { dateKey, longDate } from '../../core/daily/dailyCommon';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { DetailScreen } from '../ui/DetailScreen';

const AcharyaFromAccount = lazy(() => import('../brand/AcharyaFromAccount'));

interface Props {
  onNavigateJataka?: () => void;
  /** Leaves Settings too, when this window was opened from there. */
  onLeave?: () => void;
}

type Tab = 'plans' | 'vault' | 'account';

/** Sends the app's link to a friend; true only when it really went on. */
async function tellFriend(text: string): Promise<boolean> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return true;
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return false;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  return true;
}

export const AccountVaultModal: React.FC<Props> = ({ onNavigateJataka, onLeave }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const state = useCommerce();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const [open, setOpen] = useState(false);
  const [acharya, setAcharya] = useState(false);
  const [tab, setTab] = useState<Tab>('vault');
  const [category, setCategory] = useState<PlanCategory>('pro');
  const [focusSku, setFocusSku] = useState<PlanSku | undefined>();
  const [profileKey, setProfileKey] = useState<string | undefined>();
  /** Which year the year book is for. */
  const [bookYear, setBookYear] = useState(() => new Date().getFullYear());
  const [reason, setReason] = useState<string | undefined>();
  const [busySku, setBusySku] = useState<PlanSku | null>(null);
  const [toast, setToast] = useState('');
  const [query, setQuery] = useState('');
  const [removing, setRemoving] = useState<VaultKundaliProfile | null>(null);

  useEffect(
    () =>
      entitlementService.onOpenModal((detail: OpenCommerceModalDetail) => {
        const want: CommerceModalTab = detail.tab || 'plans';
        if (want === 'acharya') return setAcharya(true);
        // While everything is free there is nothing to buy, so the plans are hidden.
        setTab(want === 'plans' && isAppAllFree() ? 'vault' : want);
        const hit = detail.focusSku ? getPlanBySku(detail.focusSku) : undefined;
        if (hit) setCategory(hit.category);
        setFocusSku(detail.focusSku);
        setProfileKey(detail.profileKey);
        setBookYear(parsePersonKey(detail.profileKey)?.year ?? new Date().getFullYear());
        setReason(detail.reason);
        setToast('');
        setQuery('');
        setRemoving(null);
        setOpen(true);
      }),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);
  const close = () => setOpen(false);
  useBackToClose(open, 'djAccount', close);

  if (typeof document === 'undefined') return null;

  const allFree = isAppAllFree();

  // Whose book is being bought (the Kundali page sends the key); a couple's key never buys a Kundali book
  const person = parsePersonKey(profileKey);
  const personKey = person && profileKey ? personOnly(profileKey) : '';
  const buyKey = person ? `${personKey}|${bookYear}` : profileKey;

  const buy = async (plan: CommercialPlan) => {
    setBusySku(plan.sku);
    try {
      const res = await entitlementService.purchasePlan(plan.sku, planFitsKey(plan.sku, buyKey) ? buyKey : undefined);
      if (res.success) setToast(L(`ଖୋଲିଗଲା: ${plan.title.or}`, `खुल गया: ${plan.title.hi}`, `Unlocked: ${plan.title.en}`));
      else if (!res.cancelled) setToast(PURCHASE_FAILED[res.reason ?? 'failed'][language]);
    } finally {
      setBusySku(null);
    }
  };

  const restore = async () => {
    if (detectBillingChannel() !== 'android_play_billing') {
      setToast(L('ଏହା କେବଳ Google Play ର Android ଆପରେ ଚାଲେ।', 'यह केवल Google Play के Android ऐप में चलता है।', 'This works only in the Android app from Google Play.'));
      return;
    }
    const res = await entitlementService.restoreFromPlay();
    setToast(
      !res.reached
        ? L('Google Play ସହ ଯୋଗାଯୋଗ ହେଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'Google Play से बात नहीं हो पाई। फिर कोशिश करें।', 'Google Play could not be reached. Please try again.')
        : res.restored.length
          ? `${L('ଫେରିଆସିଲା', 'वापस आ गया', 'Back again')}: ${res.restored.map((sku) => getPlanBySku(sku)?.title[language] ?? sku).join(', ')}`
          : L('ଏହି Google ଖାତାରେ ଆଉ କୌଣସି ଚାଲୁ ପାସ୍ ନାହିଁ।', 'इस Google खाते में और कोई चालू पास नहीं है।', 'There is no other running pass in this Google account.'),
    );
  };

  const invite = () =>
    tellFriend(
      L(
        `ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍: ପାଞ୍ଜି, କ୍ୟାଲେଣ୍ଡର, କୁଣ୍ଡଳୀ ଓ ଯୋଟକ ମେଳକ, ନିଜ ଭାଷାରେ।\n${APP_PLAY_STORE_URL}`,
        `दिव्यज्योति ऐप: पंचांग, कैलेंडर, कुण्डली और मिलान, अपनी भाषा में।\n${APP_PLAY_STORE_URL}`,
        `The DivyaJyoti app: Panchang, calendar, Kundali and matching in your own language.\n${APP_PLAY_STORE_URL}`,
      ),
    );

  const q = query.trim().toLowerCase();
  const saved = state.vault.filter(
    (v) => !q || [v.nativeName, getLocalizedNativeName(v.nativeName, language), v.locName, v.relation || ''].some((x) => x.toLowerCase().includes(q)),
  );
  const bySku = (skus: readonly PlanSku[]) => skus.map((sku) => getPlanBySku(sku)).filter((p): p is CommercialPlan => !!p);
  // A book belongs to one person and is offered only where that person is known: bought from the bare list
  // it could be given to nobody.
  const passGroups: { id: string; name: string; plans: readonly CommercialPlan[] }[] = [
    { id: 'milan', name: L('ଯୋଟକ ମେଳକ', 'कुण्डली मिलान', 'Marriage Match'), plans: MILAN_PASS_PLANS },
    { id: 'family', name: L('ପରିବାରର କୁଣ୍ଡଳୀ ପୁସ୍ତକ', 'परिवार की कुण्डली किताबें', 'Kundali books for the family'), plans: FAMILY_PACK_PLANS },
    { id: 'planner', name: L('ପ୍ଲାନର୍ ଘଡ଼ି', 'प्लानर की घड़ियाँ', 'Planner dials'), plans: PLANNER_PASS_PLANS },
  ];
  const groups =
    category === 'pro'
      ? [{ id: 'pro', name: '', plans: PRO_PLANS }]
      : category === 'pass'
        ? [...passGroups].sort((a, b) => Number(b.plans.some((p) => p.sku === focusSku)) - Number(a.plans.some((p) => p.sku === focusSku)))
        : category === 'acharya'
          ? [
              { id: 'pandit-kundali', name: L('କୁଣ୍ଡଳୀ ପେଜ୍', 'कुण्डली पेज', 'Kundali page'), plans: PANDIT_PLANS.filter((p) => p.sku.startsWith('pandit_kundali')) },
              { id: 'pandit-milan', name: L('ଯୋଟକ ମେଳକ ପେଜ୍', 'कुण्डली मिलान पेज', 'Marriage Match page'), plans: PANDIT_PLANS.filter((p) => p.sku.startsWith('pandit_milan')) },
              { id: 'pandit-both', name: L('ଦୁଇଟି ଯାକ ପେଜ୍', 'दोनों पेज', 'Both pages'), plans: PANDIT_PLANS.filter((p) => p.sku.startsWith('pandit_both')) },
            ].sort((a, b) => Number(b.plans.some((p) => p.sku === focusSku)) - Number(a.plans.some((p) => p.sku === focusSku)))
          : [{ id: 'single', name: '', plans: person ? bySku(KUNDALI_BOOK_SKUS) : getAllBillingPlans().filter((p) => (p.category === 'sachet' || PALM_PACK_PLANS.some((x) => x.sku === p.sku)) && planFitsKey(p.sku, undefined)) }];
  /** What is left of a running pass, in one line. */
  const leftOf = (p: OwnedPass) => {
    const parts: string[] = [];
    for (const g of PASS_RULES[p.sku]?.grants ?? []) {
      const books = p.used.filter((k) => !isPairKey(k)).length;
      const couples = p.used.filter(isPairKey).length;
      if (g.kind === 'milan') {
        parts.push(L(`${formatNumber(g.matches - couples)} ମେଳକ PDF`, `${formatNumber(g.matches - couples)} मिलान PDF`, `${g.matches - couples} match PDFs`));
        if (g.videos) parts.push(L(`${formatNumber(g.videos - p.videosUsed)} ଭିଡିଓ`, `${formatNumber(g.videos - p.videosUsed)} वीडियो`, `${g.videos - p.videosUsed} videos`));
      } else if (g.kind === 'people') parts.push(L(`${formatNumber(g.people - books)} ଲୋକଙ୍କ ପୁସ୍ତକ`, `${formatNumber(g.people - books)} लोगों की किताबें`, `books of ${g.people - books} people`));
      else if ((g.kind === 'palm' || g.kind === 'pandit') && g.items !== undefined) parts.push(L(`${formatNumber(g.items - p.used.length)} PDF`, `${formatNumber(g.items - p.used.length)} PDF`, `${g.items - p.used.length} PDFs`));
    }
    const left = parts.length ? `${L('ବାକି', 'बाकी', 'Left')}: ${parts.join(', ')}` : '';
    const until = p.until ? `${longDate(language, dateKey(new Date(p.until)), true)} ${L('ପର୍ଯ୍ୟନ୍ତ', 'तक', '(last day)')}` : '';
    return [until, left].filter(Boolean).join(' · ');
  };
  const has = (mode: 'full' | 'year' | 'maha') => !!person && entitlementService.canExportKundaliPdf(mode, personKey, bookYear).via === 'sachet';
  /** The books of this person that an item holds and that are already bought. */
  const owned = (sku: PlanSku) =>
    sku === 'pdf_full_life' ? has('full')
    : sku === 'pdf_year_365' ? has('year')
    : sku === 'pdf_maha_199' ? has('maha')
    : sku === 'pdf_year_life_199' ? has('full') && has('year')
    : sku === 'pdf_three_299' ? has('full') && has('year') && has('maha')
    : false;
  const running = entitlementService.livePasses();
  const nowYear = new Date().getFullYear();
  const bookYears = Array.from(new Set([nowYear, nowYear + 1, bookYear])).sort((a, b) => a - b);
  const sandbox = testPurchasesAllowed() && !hasProductionBillingConfigured();
  const channel = detectBillingChannel();

  const card = 'rounded-2xl border border-dj-line bg-dj-surface p-4';
  const main = 'inline-flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-2 rounded-xl bg-dj-accent px-4 text-sm font-bold text-dj-on-accent active:scale-95 disabled:opacity-60';
  const plain = 'inline-flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dj-line bg-dj-bg px-4 text-sm font-semibold active:scale-95';
  const pill = (on: boolean) => `inline-flex min-h-[2.75rem] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface'}`;

  const vaultPage = (
    <>
      {state.vault.length > 3 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
          <input
            type="text"
            value={query}
            data-testid="account-vault-search"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L('ନାମ, ସହର ବା ସମ୍ପର୍କ', 'नाम, शहर या संबंध', 'Name, city or relation')}
            aria-label={L('କୁଣ୍ଡଳୀ ଖୋଜନ୍ତୁ', 'कुण्डली खोजें', 'Find a Kundali')}
            className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface pl-11 pr-4 text-base outline-none placeholder:text-dj-muted focus:border-dj-accent"
          />
        </div>
      )}
      {!saved.length && (
        <div className={`${card} py-8 text-center`}>
          <BookOpen className="mx-auto h-9 w-9 text-dj-accent" aria-hidden="true" />
          <p className="mt-2 text-base font-semibold">{q ? L('ଏହି ନାମରେ କିଛି ମିଳିଲା ନାହିଁ', 'इस नाम से कुछ नहीं मिला', 'Nothing found for this') : L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କୁଣ୍ଡଳୀ ସେଭ୍ ନାହିଁ', 'अभी कोई कुण्डली सहेजी नहीं है', 'No Kundali is saved yet')}</p>
          {!q && (
            <button
              type="button"
              data-testid="account-make-kundali"
              onClick={() => {
                close();
                onNavigateJataka?.();
              }}
              className={`${main} mt-4`}
            >
              {L('କୁଣ୍ଡଳୀ ତିଆରି କରନ୍ତୁ', 'कुण्डली बनाएँ', 'Make a Kundali')}
            </button>
          )}
        </div>
      )}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {saved.map((v) => {
          const name = getLocalizedNativeName(v.nativeName, language) || v.nativeName;
          const clock = new Date(`2000-01-01T${v.tob.length === 5 ? `${v.tob}:00` : v.tob}`);
          const time = Number.isNaN(clock.getTime()) ? v.tob : formatTime(clock.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
          return (
            <div key={v.id} data-testid="account-vault-row" className={`${card} space-y-3`}>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-dj-accent/15 text-dj-accent">
                  {v.photoDataUrl ? <img src={v.photoDataUrl} alt="" className="h-full w-full object-cover" /> : <Users className="h-6 w-6" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-base font-bold leading-snug">{name}</p>
                  <p className="text-sm leading-snug text-dj-muted">{longDate(language, v.dob, true)}, {time}</p>
                  <p className="text-sm leading-snug text-dj-muted">{v.locName}{v.relation ? ` · ${v.relation}` : ''}</p>
                </div>
              </div>
              {removing?.id === v.id ? (
                <div className="space-y-2 rounded-xl bg-dj-surface-2 p-3" data-testid="account-vault-ask">
                  <p className="text-sm font-semibold">{L('ଏହି କୁଣ୍ଡଳୀ ଏହି ଫୋନରୁ ହଟାଇବେ?', 'यह कुण्डली इस फ़ोन से हटाएँ?', 'Remove this Kundali from the phone?')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setRemoving(null)} className={plain}>{L('ରଖନ୍ତୁ', 'रहने दें', 'Keep it')}</button>
                    <button
                      type="button"
                      data-testid="account-vault-remove"
                      onClick={() => {
                        entitlementService.deleteVaultProfile(v.id);
                        setRemoving(null);
                      }}
                      className={`${plain} border-dj-bad text-dj-bad`}
                    >
                      {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-testid="account-vault-open"
                    onClick={() => {
                      entitlementService.loadVaultProfileInJataka(v);
                      close();
                      onNavigateJataka?.();
                    }}
                    className={`${main} flex-1`}
                  >
                    {L('ଖୋଲନ୍ତୁ', 'खोलें', 'Open')}
                  </button>
                  <button type="button" onClick={() => setRemoving(v)} aria-label={L(`${name}: ହଟାନ୍ତୁ`, `${name}: हटाएँ`, `Remove ${name}`)} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-dj-line text-dj-bad">
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );

  const accountPage = (
    <>
      <div className={card}>
        <p className="flex items-center gap-2 text-base font-semibold"><ReceiptText className="h-5 w-5 text-dj-accent" aria-hidden="true" />{L('ମୋ କ୍ରୟ', 'मेरी ख़रीद', 'My purchases')}</p>
        {allFree && <p className="mt-1.5 text-sm text-dj-muted">{L('ଏବେ ଆପର ସବୁ କିଛି ମାଗଣା, କିଛି କିଣିବାକୁ ପଡ଼ିବ ନାହିଁ।', 'अभी ऐप में सब कुछ मुफ़्त है, कुछ ख़रीदना नहीं है।', 'Everything in the app is free for now; there is nothing to buy.')}</p>}
        {running.length > 0 && (
          <ul className="mt-2 space-y-2" data-testid="account-passes">
            {running.map((p, i) => (
              <li key={i} className="rounded-xl bg-dj-surface-2 p-3 text-sm leading-snug">
                <b className="block">{getPlanBySku(p.sku)?.title[language] ?? p.sku}</b>
                <span className="text-dj-muted">{leftOf(p)}</span>
              </li>
            ))}
          </ul>
        )}
        {state.orders.length > 0 && (
          <ul className="mt-2 divide-y divide-dj-line" data-testid="account-orders">
            {state.orders.map((o) => (
              <li key={o.orderId} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{getPlanBySku(o.sku)?.title[language] ?? o.sku}</span>
                  <span className="block text-dj-muted">{longDate(language, dateKey(new Date(o.purchasedAt)), true)}</span>
                </span>
                <b className="shrink-0">{formatNumber(o.amountLabel)}</b>
              </li>
            ))}
          </ul>
        )}
        <button type="button" data-testid="account-restore" onClick={restore} className={`${plain} mt-3 w-full`}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {L('Google Play କ୍ରୟ ଫେରାନ୍ତୁ', 'Google Play की ख़रीद वापस लाएँ', 'Restore Google Play purchases')}
        </button>
        {(!allFree || state.orders.length > 0) && (
          <p className="mt-2 text-sm leading-snug text-dj-muted" data-testid="account-restore-note">
            {L(
              'ଆପ୍ ହଟାଇ ପୁଣି ଲଗାଇଲେ ଚାଲୁ ଥିବା ପାସ୍ ଫେରିଆସେ। ଯାହାର ଶେଷ ତାରିଖ ନାହିଁ (ବହି, ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍), ତାହା ଫେରେ ନାହିଁ।',
              'ऐप हटाकर फिर लगाने पर चालू पास वापस आ जाता है। जिसकी आख़िरी तारीख़ नहीं है (किताब, प्रिंट पैक), वह वापस नहीं आता।',
              'After the app is removed and installed again, a running pass comes back. A thing without an end date (a book, a print pack) does not.',
            )}
          </p>
        )}
      </div>
      <div className={card}>
        <p className="flex items-center gap-2 text-base font-semibold"><Gift className="h-5 w-5 text-dj-accent" aria-hidden="true" />{L('ବନ୍ଧୁମାନଙ୍କୁ ଜଣାନ୍ତୁ', 'दोस्तों को बताएँ', 'Tell your friends')}</p>
        <p className="mt-1.5 text-sm leading-snug text-dj-muted">
          {L('ଆପର ଲିଙ୍କ୍ ନିଜ ପରିବାର ଓ ବନ୍ଧୁଙ୍କୁ ପଠାନ୍ତୁ।', 'ऐप का लिंक अपने परिवार और दोस्तों को भेजें।', 'Send the link of the app to family and friends.')}
        </p>
        <button type="button" data-testid="account-invite" onClick={invite} className={`${main} mt-3 w-full`}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          {L('ଲିଙ୍କ୍ ପଠାନ୍ତୁ', 'लिंक भेजें', 'Send the link')}
        </button>
      </div>
    </>
  );

  const plansPage = (
    <>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {(['pro', 'pass', 'sachet', 'acharya'] as const).map((c) => (
          <button key={c} type="button" data-testid={`plans-${c}`} aria-pressed={category === c} onClick={() => setCategory(c)} className={pill(category === c)}>
            {c === 'pro' ? 'PRO' : c === 'pass' ? L('ପାସ୍', 'पास', 'Passes') : c === 'sachet' ? (person ? L('ପୁସ୍ତକ', 'किताबें', 'Books') : L('ଗୋଟିଏ ଗୋଟିଏ', 'एक-एक चीज़', 'Single items')) : L('ପଣ୍ଡିତ', 'पंडित', 'Pandits')}
          </button>
        ))}
      </div>
      {category === 'sachet' && person && (
        <div data-testid="books-for" className="rounded-2xl border border-dj-line bg-dj-surface p-3.5">
          <p className="text-sm font-semibold leading-snug">
            {L('ଏହି ବ୍ୟକ୍ତିଙ୍କ ପାଇଁ', 'इनके लिए', 'For')}: {[person.name && getLocalizedNativeName(person.name, language), formatNumber(person.date.split('-').reverse().join('/')), formatNumber(person.time)].filter(Boolean).join(' • ')}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm text-dj-muted">{L('ବର୍ଷ ପୁସ୍ତକ କେଉଁ ବର୍ଷର?', 'वर्ष की किताब किस साल की?', 'Year book for which year?')}</span>
            {bookYears.map((y) => (
              <button key={y} type="button" data-testid={`book-year-${y}`} aria-pressed={bookYear === y} onClick={() => setBookYear(y)} className={pill(bookYear === y)}>
                {formatNumber(y)}
              </button>
            ))}
          </div>
        </div>
      )}
      {category === 'sachet' && !person && (
        <p data-testid="books-where" className="rounded-2xl bg-dj-surface-2 p-3.5 text-sm leading-snug">
          {L('କୁଣ୍ଡଳୀ ପୁସ୍ତକ କୁଣ୍ଡଳୀ ପୃଷ୍ଠାରୁ ମିଳେ, ଯାହାଦ୍ୱାରା ଠିକ୍ ବ୍ୟକ୍ତିଙ୍କ ପାଇଁ ତିଆରି ହୁଏ।', 'कुण्डली की किताब कुण्डली पेज से मिलती है, ताकि सही व्यक्ति के लिए बने।', 'A Kundali book is bought on the Kundali page, so that it is made for the right person.')}
        </p>
      )}
      {groups.map((g) => (
      <section key={g.id} data-testid={`plan-group-${g.id}`} className="space-y-2.5">
      {g.name && <h3 className="pt-1 text-base font-bold">{g.name}</h3>}
      <div className="grid gap-3 md:grid-cols-2">
        {g.plans.map((plan) => {
          const lit = plan.highlight || focusSku === plan.sku;
          const mine = owned(plan.sku);
          return (
            <div key={plan.sku} className={`flex flex-col gap-3 rounded-2xl border bg-dj-surface p-4 ${lit ? 'border-dj-accent ring-1 ring-dj-accent/50' : 'border-dj-line'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {plan.badge && <span className="mb-1 inline-block rounded-full bg-dj-accent px-2.5 py-0.5 text-xs font-bold text-dj-on-accent">{plan.badge[language]}</span>}
                  <h4 className="text-base font-bold leading-snug">{plan.title[language]}</h4>
                  <p className="text-sm leading-snug text-dj-muted">{plan.subtitle[language]}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xl font-extrabold text-dj-accent">{formatNumber(formatPlanPrice(plan))}</p>
                  <p className="text-xs text-dj-muted">
                    {L('ଥରେ ମାତ୍ର', 'एक बार', 'one time')}
                  </p>
                </div>
              </div>
              <ul className="flex-1 space-y-1.5">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-snug">
                    {f.no ? <Minus className="mt-0.5 h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />}
                    <span>{f[language]}</span>
                  </li>
                ))}
              </ul>
              <button type="button" data-testid={`buy-${plan.sku}`} disabled={busySku !== null || mine} onClick={() => buy(plan)} className={`${main} w-full`}>
                {mine
                  ? L('✓ ଆପଣଙ୍କ ପାଖରେ ଅଛି', '✓ आपके पास है', '✓ You have it')
                  : busySku === plan.sku
                  ? L('ଅପେକ୍ଷା କରନ୍ତୁ…', 'रुकिए…', 'Please wait…')
                  : sandbox
                    ? `${L('ପରୀକ୍ଷା: ବିନା ପେମେଣ୍ଟରେ ଖୋଲନ୍ତୁ', 'परीक्षण: बिना भुगतान खोलें', 'Test: open without paying')}`
                    : `${L('କିଣନ୍ତୁ', 'ख़रीदें', 'Buy')} · ${formatNumber(formatPlanPrice(plan))}`}
              </button>
            </div>
          );
        })}
      </div>
      </section>
      ))}
      <p className="flex items-start gap-2 rounded-2xl bg-dj-surface-2 p-3.5 text-sm leading-snug">
        <ShieldCheck className="h-5 w-5 shrink-0 text-dj-good" aria-hidden="true" />
        {channel === 'android_play_billing'
          ? L('ପେମେଣ୍ଟ Google Play ଦ୍ୱାରା ହୁଏ। ଆପ୍ ଆପଣଙ୍କ ନାମ, ଫୋନ୍ ବା ଇମେଲ୍ ମାଗେ ନାହିଁ। ପାସ୍ ଶେଷ ହେଲେ ଆପେ ଆପେ ପୁଣି ଟଙ୍କା କଟେ ନାହିଁ।', 'भुगतान Google Play से होता है। ऐप आपका नाम, फ़ोन या ईमेल नहीं माँगता। पास ख़त्म होने पर अपने आप दोबारा पैसा नहीं कटता।', 'Payment is made through Google Play. The app does not ask for your name, phone or email. When a pass ends nothing is charged again by itself.')
          : channel === 'web_razorpay'
            ? L('ପେମେଣ୍ଟ Razorpay ଦ୍ୱାରା ହୁଏ।', 'भुगतान Razorpay से होता है।', 'Payment is made through Razorpay.')
            : !sandbox
              ? PURCHASE_FAILED.not_ready[language]
              : L('ଏହା ପରୀକ୍ଷା ସଂସ୍କରଣ: ଏଠାରେ କୌଣସି ଟଙ୍କା କଟେ ନାହିଁ।', 'यह परीक्षण संस्करण है: यहाँ कोई पैसा नहीं कटता।', 'This is a test version: no money is charged here.')}
      </p>
    </>
  );

  return (
    <>
      {open && (
        <DetailScreen
          language={language}
          title={tab === 'vault' ? L('ମୋ କୁଣ୍ଡଳୀ', 'मेरी कुण्डलियाँ', 'My Kundalis') : tab === 'account' ? L('ମୋ କ୍ରୟ ଓ ବନ୍ଧୁ', 'मेरी ख़रीद और दोस्त', 'Purchases and friends') : L('ପ୍ଲାନ୍ ଓ ମୂଲ୍ୟ', 'प्लान और दाम', 'Plans and prices')}
          onClose={close}
          testId="account-screen"
          zClass="z-[120000]"
          wide={tab === 'plans'}
        >
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {!allFree && (
              <button type="button" data-testid="account-tab-plans" aria-pressed={tab === 'plans'} onClick={() => setTab('plans')} className={pill(tab === 'plans')}>
                <Crown className="h-4 w-4" aria-hidden="true" />{L('ପ୍ଲାନ୍', 'प्लान', 'Plans')}
              </button>
            )}
            <button type="button" data-testid="account-tab-vault" aria-pressed={tab === 'vault'} onClick={() => setTab('vault')} className={pill(tab === 'vault')}>
              <Users className="h-4 w-4" aria-hidden="true" />{L('କୁଣ୍ଡଳୀ', 'कुण्डलियाँ', 'Kundalis')}{state.vault.length ? ` ${formatNumber(state.vault.length)}` : ''}
            </button>
            <button type="button" data-testid="account-tab-account" aria-pressed={tab === 'account'} onClick={() => setTab('account')} className={pill(tab === 'account')}>
              <ReceiptText className="h-4 w-4" aria-hidden="true" />{L('କ୍ରୟ ଓ ବନ୍ଧୁ', 'ख़रीद और दोस्त', 'Purchases')}
            </button>
            <button type="button" data-testid="account-tab-acharya" onClick={() => { close(); setAcharya(true); }} className={pill(false)}>
              <Award className="h-4 w-4" aria-hidden="true" />{L('ଆଚାର୍ଯ୍ୟ', 'आचार्य', 'Acharya')}
            </button>
          </div>
          {(toast || reason) && (
            <p role="status" data-testid="account-toast" className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${toast ? 'border-dj-good/40 bg-dj-good/10' : 'border-dj-accent/40 bg-dj-accent/10'}`}>{toast || reason}</p>
          )}
          {tab === 'vault' ? vaultPage : tab === 'account' ? accountPage : plansPage}
        </DetailScreen>
      )}
      {acharya && (
        <Suspense fallback={null}>
          <AcharyaFromAccount
            onClose={() => setAcharya(false)}
            onMilan={() => {
              setAcharya(false);
              onLeave?.();
              window.setTimeout(() => {
                window.location.hash = 'milan';
              }, 50);
            }}
          />
        </Suspense>
      )}
    </>
  );
};
