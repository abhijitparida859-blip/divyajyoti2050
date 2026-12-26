// The decided prices, limits and rules (docs/plans-list.md, owner, 23 Dec 2026).
import React from 'react';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { MuhurtaFinderPanel } from '../components/todo/MuhurtaFinderPanel';
import { adDocKey, entitlementService } from '../core/commerce/entitlementService';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';
import { PASS_RULES, addPass, cleanPasses, findPass, sameCouple, sameWedding, takeFromPass, weddingKey, type OwnedPass } from '../core/commerce/passes';
import { getAllBillingPlans, getPlanBySku, type PlanSku } from '../core/commerce/plans';

const DAY = 86400000;
const S = entitlementService;
const buy = (sku: PlanSku, key?: string) => S.applyVerifiedPlan(sku, `T-${sku}`, 'sandbox_preview', key);
const couple = (n: number) => `groom ${n}|1990-01-${10 + n}|bride ${n}|1992-02-${10 + n}`;
const person = (n: number) => `person ${n}|1990-01-${10 + n}|0${n}:15`;

const memory = () => {
  const m = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; },
  };
};

beforeEach(() => {
  memory();
  S.resetSandboxState();
  setFreeForNowForTests({});
});

describe('Price list', () => {
  it('holds exactly the decided items', () => {
    const want: Record<string, number> = {
      pro_1m_149: 149, pro_3m_349: 349, pro_6m_599: 599, pro_12m_999: 999,
      milan_pass_1m_51: 51, milan_pass_1m_101: 101, milan_pass_3m_149: 149, milan_pass_6m_251: 251, milan_pass_12m_451: 451,
      pandit_milan_try_149: 149, pandit_milan_1m_299: 299, pandit_milan_3m_799: 799, pandit_milan_6m_1399: 1399, pandit_milan_12m_2499: 2499,
      pandit_kundali_try_199: 199, pandit_kundali_1m_399: 399, pandit_kundali_3m_999: 999, pandit_kundali_6m_1799: 1799, pandit_kundali_12m_2999: 2999,
      pandit_both_1m_599: 599, pandit_both_3m_1499: 1499, pandit_both_6m_2699: 2699, pandit_both_12m_4499: 4499,
      family_pack_499: 499, family_pack_699: 699, planner_pass_3m_51: 51, planner_pass_6m_75: 75, planner_pass_12m_101: 101, palm_pdf_10_29: 29,
      pdf_full_life: 149, pdf_year_365: 99, pdf_maha_199: 199, pdf_year_life_199: 199, pdf_three_299: 299,
      calendar_print_personal_5: 20, calendar_print_business_5: 99, status_pack_21: 21,
      status_vip_3m_101: 101, status_vip_6m_151: 151, status_vip_12m_251: 251,
    };
    expect(Object.fromEntries(getAllBillingPlans().map((p) => [p.sku, p.priceInr]))).toEqual(want);
    expect(new Set(getAllBillingPlans().map((p) => p.playProductId)).size).toBe(Object.keys(want).length);
    for (const p of getAllBillingPlans()) {
      expect(p.isSubscription, p.sku).toBe(false); // nothing renews by itself
      expect(p.playProductId, p.sku).toMatch(/^[a-z][a-z0-9_]{2,39}$/);
      for (const t of [p.title, p.subtitle, ...p.features]) {
        expect(t.or, p.sku).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
        expect(t.hi, p.sku).not.toMatch(/[\u0B00-\u0B7F]/);
        expect(t.en, p.sku).not.toMatch(/[\u0900-\u097F\u0B00-\u0B7F]/);
      }
    }
    for (const sku of Object.keys(PASS_RULES) as PlanSku[]) expect(getPlanBySku(sku)?.durationDays, sku).toBe(PASS_RULES[sku]!.days);
  });

  it('the plan list for the owner names every price', () => {
    const doc = readFileSync('docs/plans-list.md', 'utf8').replace(/,/g, '');
    for (const p of getAllBillingPlans()) expect(doc, p.sku).toContain(`₹${p.priceInr}`);
  });
});

describe('Passes', () => {
  it('match PDFs are counted by couple; the same couple with one correction costs nothing', () => {
    expect(sameCouple(couple(1), couple(1).replace('groom 1', 'grom 1'))).toBe(true);
    expect(sameCouple(couple(1), couple(2))).toBe(false);
    const limits: [PlanSku, number][] = [['milan_pass_1m_51', 5], ['milan_pass_1m_101', 10], ['milan_pass_3m_149', 25], ['milan_pass_6m_251', 50], ['milan_pass_12m_451', 100]];
    for (const [sku, n] of limits) {
      let list = addPass([], sku);
      for (let i = 0; i < n; i++) {
        const key = `g${i}|19${50 + (i % 50)}-01-01|b${i}|19${50 + (i % 50)}-0${1 + (i % 9)}-02`;
        list = takeFromPass(list, { of: 'match', couple: key })!;
        list = takeFromPass(list, { of: 'match', couple: key.replace(`g${i}|`, `g${i}x|`) })!;
      }
      expect(list[0].used, sku).toHaveLength(n);
      expect(findPass(list, { of: 'match', couple: 'new|2001-01-01|other|2002-02-02' }), sku).toBeNull();
    }
  });

  it('cards and videos are counted by wedding', () => {
    const a = weddingKey('Ram', 'Sita', '2027-02-08');
    expect(sameWedding(a, weddingKey('Ram ', 'sita', '2027-02-10'))).toBe(true); // the day was moved
    expect(sameWedding(a, weddingKey('Ram', 'Gita', '2027-03-01'))).toBe(false);
    const rows: [PlanSku, number, number][] = [['milan_pass_1m_51', 1, 0], ['milan_pass_1m_101', 1, 100], ['milan_pass_3m_149', 1, 100], ['milan_pass_6m_251', 2, 200], ['milan_pass_12m_451', 3, 300]];
    for (const [sku, weddings, videos] of rows) {
      let list = addPass([], sku);
      for (let w = 0; w < weddings; w++) list = takeFromPass(list, { of: 'card', wedding: weddingKey(`g${w}`, `b${w}`, `2027-0${w + 1}-01`) })!;
      expect(findPass(list, { of: 'card', wedding: a }), sku).toBeNull();
      const known = weddingKey('g0', 'b0', '2027-01-01');
      for (let v = 0; v < videos; v++) list = takeFromPass(list, { of: 'video', wedding: known })!;
      expect(list[0].videosUsed, sku).toBe(videos);
      expect(findPass(list, { of: 'video', wedding: known }), sku).toBeNull();
      expect(findPass(list, { of: 'card', wedding: known }), sku).not.toBeNull();
    }
  });

  it('one ad opens one wedding card, the next after ten minutes, and never a video', () => {
    expect(S.weddingAdWaitMinutes()).toBe(0);
    S.noteWeddingAd();
    expect(S.weddingAdWaitMinutes()).toBe(10);
    const now = Date.now;
    try {
      Date.now = () => now() + 11 * 60000;
      expect(S.weddingAdWaitMinutes()).toBe(0);
    } finally {
      Date.now = now;
    }
    expect(S.getWeddingInviteAccess('video', 'a|b|2027-01-01').allowed).toBe(false);
  });

  it('a pandit pass opens its own page only, with the own name', () => {
    S.updateAcharyaBranding({ enabled: true, astrologerName: 'Pt. Sample' });
    buy('pandit_kundali_1m_399');
    expect(S.canExportKundaliPdf('maha', person(1))).toMatchObject({ allowed: true, brand: true });
    expect(S.getMilanPdfAccess('grantha_4p', couple(1)).allowed).toBe(false);
    expect(S.isToolOpen('milan:planets', couple(1))).toBe(false);
    S.resetSandboxState();
    buy('pandit_both_1m_599');
    expect(S.canExportKundaliPdf('full', person(1)).brand && S.getMilanPdfAccess('love_2p', couple(1)).brand).toBe(true);
    expect(S.getWeddingInviteAccess('video', 'a|b|2027-01-01').allowed).toBe(true);
  });

  it('family packs and PRO hold the books of their number of people', () => {
    const rows: [PlanSku, number, boolean][] = [['family_pack_499', 5, false], ['family_pack_699', 5, true], ['pro_1m_149', 0, false], ['pro_3m_349', 1, false], ['pro_6m_599', 2, false], ['pro_12m_999', 5, false]];
    for (const [sku, n, maha] of rows) {
      S.resetSandboxState();
      buy(sku);
      expect(S.canExportKundaliPdf('maha', person(1)).allowed, sku).toBe(maha);
      let made = 0;
      for (let i = 1; i <= 7; i++) {
        if (!S.canExportKundaliPdf('full', person(i)).allowed) continue;
        S.takeFromPasses({ of: 'book', person: person(i), mode: 'full' });
        S.takeFromPasses({ of: 'book', person: person(i), mode: 'year' });
        made += 1;
      }
      expect(made, sku).toBe(n);
    }
    // PRO prints no own pandit name
    S.updateAcharyaBranding({ enabled: true, astrologerName: 'Pt. Sample' });
    expect(S.getActiveAcharyaBranding('kundali')).toBeNull();
  });

  it('a pass ends on its day; bought again in time the days left are kept; damaged data opens nothing', () => {
    const t0 = 1_800_000_000_000;
    const one = addPass([], 'milan_pass_1m_51', t0);
    expect(findPass(one, { of: 'match', couple: couple(1) }, t0 + 30.9 * DAY)).not.toBeNull();
    expect(findPass(one, { of: 'match', couple: couple(1) }, t0 + 31 * DAY)).toBeNull();
    const two = addPass(one, 'milan_pass_1m_51', t0 + 21 * DAY);
    expect(two[0].until).toBe(t0 + 21 * DAY + 41 * DAY);
    const bad = cleanPasses([{ sku: 'pro_12m_999', from: 'x', until: null }, { sku: 'nothing' }, null, 5]) as OwnedPass[];
    expect(bad).toHaveLength(1);
    expect(findPass(bad, { of: 'match', couple: couple(1) })).toBeNull();
  });
});

describe('One ad, and free for now', () => {
  it('one ad opens one document for a day', () => {
    S.grantRewardedPass(adDocKey('puja', 'ganesh|2026'));
    expect(S.getAdPdfAccess('puja', 'ganesh|2026').allowed).toBe(true);
    expect(S.getAdPdfAccess('puja', 'kali|2026').allowed).toBe(false);
    expect(S.getAdPdfAccess('family', 'ganesh|2026').allowed).toBe(false);
  });

  it('a shop number on a greeting is for VIP and PRO', () => {
    expect(S.canPrintShopOnGreeting()).toBe(false);
    buy('status_pack_21');
    expect(S.canPrintShopOnGreeting()).toBe(false);
    buy('status_vip_3m_101');
    expect(S.canPrintShopOnGreeting()).toBe(true);
  });

  it('while the app is free everything is open and no place of a pass is used', () => {
    buy('milan_pass_1m_51');
    setFreeForNowForTests({ allFree: true, adsOff: true });
    expect(S.canExportKundaliPdf('maha', person(1)).allowed && S.getMilanPdfAccess('grantha_4p', couple(1)).allowed).toBe(true);
    expect(S.getWeddingInviteAccess('video', 'a|b|2027-01-01').allowed && S.getAdPdfAccess('palm', 'x').allowed && S.canPrintShopOnGreeting()).toBe(true);
    S.takeFromPasses({ of: 'match', couple: couple(1) });
    expect(S.livePasses()[0].used).toEqual([]);
    const finder = (allFree?: boolean) =>
      renderToStaticMarkup(<I18nProvider><MuhurtaFinderPanel allFree={allFree} lat={20.2961} lon={85.8245} cityLabel="Bhubaneswar" defaultYear={2026} defaultMonth={11} /></I18nProvider>);
    expect(finder()).not.toMatch(/₹|1 ad|१ विज्ञापन/);
  });
});

describe('Google Play', () => {
  type Held = { productId: string; token: string; time: number; orderId: string };
  const shop = (held: Held[]) => {
    const finished: [string, boolean][] = [];
    (globalThis as unknown as { window: unknown }).window = {
      setTimeout, clearTimeout, addEventListener: () => {}, dispatchEvent: () => true, localStorage,
      DivyaJyotiPlayBilling: {
        purchaseProduct: async (id: string) => ({ success: true, purchaseToken: `tok-${id}`, orderId: `GPA-${id}` }),
        restorePurchases: async () => held,
        finishPurchase: async (token: string, consume: boolean) => { finished.push([token, consume]); return true; },
      },
    };
    return finished;
  };
  const close = () => delete (globalThis as unknown as { window?: unknown }).window;

  it('a pass stays with Play and comes back with its first day; one that is over is handed back', async () => {
    const start = Date.now() - 10 * DAY;
    const finished = shop([
      { productId: getPlanBySku('milan_pass_1m_51')!.playProductId, token: 'live', time: start, orderId: 'A' },
      { productId: getPlanBySku('pro_1m_149')!.playProductId, token: 'over', time: Date.now() - 40 * DAY, orderId: 'B' },
      { productId: getPlanBySku('pdf_full_life')!.playProductId, token: 'book', time: start, orderId: 'C' },
    ]);
    try {
      expect(await S.restoreFromPlay()).toEqual({ reached: true, restored: ['milan_pass_1m_51'] });
      expect(S.livePasses()[0].until).toBe(start + 31 * DAY);
      expect(S.getActiveTier()).toBe('free');
      expect((await S.restoreFromPlay()).restored).toEqual([]); // not a second time
      expect(finished).toContainEqual(['live', false]);
      expect(finished).toContainEqual(['over', true]);
      // The book of nobody waits: it is neither given nor used up
      expect(finished.some(([t]) => t === 'book')).toBe(false);
    } finally {
      close();
    }
  });

  it('the same purchase is given once, also when Play is asked while the buyer comes back from paying', async () => {
    const plan = getPlanBySku('milan_pass_1m_51')!;
    const paid = { productId: plan.playProductId, token: 'tok-late', time: Date.now(), orderId: 'L' };
    shop([paid]);
    const play = (globalThis as unknown as { window: { DivyaJyotiPlayBilling: { purchaseProduct: unknown } } }).window.DivyaJyotiPlayBilling;
    play.purchaseProduct = async () => {
      await S.restoreFromPlay();
      return { success: true, purchaseToken: 'tok-late', orderId: 'L' };
    };
    try {
      expect((await S.purchasePlan('milan_pass_1m_51')).success).toBe(true);
      expect(S.livePasses().length).toBe(1);
      expect(S.getState().orders.length).toBe(1);
      expect(S.livePasses()[0].until).toBeLessThan(Date.now() + 32 * DAY);
    } finally {
      close();
    }
  });

  it('no answer from Play is never called a failure: the book finds its person when the payment is seen', async () => {
    const held: Held[] = [];
    shop(held);
    const play = (globalThis as unknown as { window: { DivyaJyotiPlayBilling: { purchaseProduct: unknown } } }).window.DivyaJyotiPlayBilling;
    play.purchaseProduct = async () => ({ success: false, error: 'billing_timeout' });
    try {
      expect((await S.purchasePlan('pdf_full_life', person(3))).reason).toBe('pending');
      held.push({ productId: getPlanBySku('pdf_full_life')!.playProductId, token: 'upi', time: Date.now(), orderId: 'U' });
      expect((await S.restoreFromPlay()).restored).toEqual(['pdf_full_life']);
      expect(S.canExportKundaliPdf('full', person(3)).allowed).toBe(true);
    } finally {
      close();
    }
  });

  it('a bought book is consumed at once, a pass is not, and a book is never sold to nobody', async () => {
    const finished = shop([]);
    try {
      expect((await S.purchasePlan('pdf_full_life')).reason).toBe('no_person');
      expect((await S.purchasePlan('pdf_full_life', person(1))).success).toBe(true);
      expect(S.canExportKundaliPdf('full', person(1)).allowed).toBe(true);
      expect((await S.purchasePlan('pro_1m_149')).success).toBe(true);
      expect(finished).toEqual([[`tok-${getPlanBySku('pdf_full_life')!.playProductId}`, true], [`tok-${getPlanBySku('pro_1m_149')!.playProductId}`, false]]);
    } finally {
      close();
    }
  });

  it('the back button closes only the ad window, and an ad seen to its end is never lost', () => {
    const src = readFileSync('src/components/commerce/RewardedAdModal.tsx', 'utf8');
    expect(src).toContain("useBackToClose(open && !adsOff, 'djAdWindow', leave)");
    expect(src).toMatch(/const leave = \(\) => \{\s*if \(phase === 'done'\) onUnlocked\(\);\s*onClose\(\);/);
    // Every way out of the window goes through leave()
    expect(src).not.toMatch(/onClick=\{onClose\}/);
  });

  it('the purchases page says what does not come back after a new install', () => {
    const src = readFileSync('src/components/commerce/AccountVaultModal.tsx', 'utf8');
    expect(src).toMatch(/\(!allFree \|\| state\.orders\.length > 0\) && \(\s*<p[^>]*data-testid="account-restore-note"/);
  });

  it('what a pass does not hold is said without a tick', () => {
    const no = getAllBillingPlans().flatMap((p) => p.features.filter((f) => f.no).map(() => p.sku));
    expect(no).toEqual(['milan_pass_1m_51']);
  });

  it('the Android side gives the purchase to the page before it is consumed', () => {
    const java = readFileSync('setup_android.cjs', 'utf8');
    const got = java.slice(java.indexOf('public void onPurchasesUpdated'), java.indexOf('public class AndroidPlayBillingBridge'));
    expect(got).not.toMatch(/consumeAsync|acknowledgePurchase/);
    expect(java).toContain('public void finishPurchase(final String requestId, final String purchaseToken, final boolean consume)');
    expect(java).toContain('out.put("purchases", held)');
  });
});
