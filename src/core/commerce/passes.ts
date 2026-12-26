// ============================================================================
//  PASSES (docs/plans-list.md, all decided by the owner on 23 Dec 2026)
//  What each pass opens, for how long and how much of it. Pure rules without storage: the owned
//  passes lie in the purchase record (entitlementService.ts), the words are in passPlans.ts.
//
//  - Milan pass: match PDFs are counted by couple (a family matches several proposals), wedding cards
//    by wedding, videos one by one.
//  - Pandit pass: opens only its own page (Kundali, Milan or both), with the pandit's own name.
//  - Family pack and PRO: the year and whole-life books of a number of people.
//  The same couple, wedding or person again costs nothing, also after one detail was corrected.
// ============================================================================
import type { PlanSku } from './plans';
import { isPairKey, personOnly, samePerson } from './toolLocks';

export type PassPage = 'kundali' | 'milan';
export type BookMode = 'year' | 'full' | 'maha';

/** A missing number means: no limit. */
export type PassGrant =
  | { kind: 'milan'; matches: number; weddings: number; videos: number }
  | { kind: 'pandit'; pages: readonly PassPage[]; items?: number }
  | { kind: 'people'; people: number; modes: readonly BookMode[]; noAds: boolean }
  | { kind: 'planner' }
  | { kind: 'palm'; items: number };

export interface PassRule {
  /** null: no end date, it lasts until its number is used up. */
  days: number | null;
  grants: readonly PassGrant[];
}

/** The longest that many calendar months can be. */
const M1 = 31;
const M3 = 92;
const M6 = 184;
const Y1 = 366;

const YEAR_AND_LIFE: readonly BookMode[] = ['year', 'full'];
const milan = (matches: number, weddings: number, videos: number): PassGrant => ({ kind: 'milan', matches, weddings, videos });
const pandit = (pages: readonly PassPage[], items?: number): PassGrant => ({ kind: 'pandit', pages, items });
const people = (n: number, modes: readonly BookMode[], noAds: boolean): PassGrant => ({ kind: 'people', people: n, modes, noAds });

const MILAN_51 = milan(5, 1, 0);
const MILAN_149 = milan(25, 1, 100);
const MILAN_251 = milan(50, 2, 200);
const MILAN_451 = milan(100, 3, 300);

export const PASS_RULES: Partial<Record<PlanSku, PassRule>> = {
  milan_pass_1m_51: { days: M1, grants: [MILAN_51] },
  milan_pass_1m_101: { days: M1, grants: [milan(10, 1, 100)] },
  milan_pass_3m_149: { days: M3, grants: [MILAN_149] },
  milan_pass_6m_251: { days: M6, grants: [MILAN_251] },
  milan_pass_12m_451: { days: Y1, grants: [MILAN_451] },

  pandit_milan_try_149: { days: null, grants: [pandit(['milan'], 5)] },
  pandit_milan_1m_299: { days: M1, grants: [pandit(['milan'])] },
  pandit_milan_3m_799: { days: M3, grants: [pandit(['milan'])] },
  pandit_milan_6m_1399: { days: M6, grants: [pandit(['milan'])] },
  pandit_milan_12m_2499: { days: Y1, grants: [pandit(['milan'])] },

  pandit_kundali_try_199: { days: null, grants: [pandit(['kundali'], 5)] },
  pandit_kundali_1m_399: { days: M1, grants: [pandit(['kundali'])] },
  pandit_kundali_3m_999: { days: M3, grants: [pandit(['kundali'])] },
  pandit_kundali_6m_1799: { days: M6, grants: [pandit(['kundali'])] },
  pandit_kundali_12m_2999: { days: Y1, grants: [pandit(['kundali'])] },

  pandit_both_1m_599: { days: M1, grants: [pandit(['kundali', 'milan'])] },
  pandit_both_3m_1499: { days: M3, grants: [pandit(['kundali', 'milan'])] },
  pandit_both_6m_2699: { days: M6, grants: [pandit(['kundali', 'milan'])] },
  pandit_both_12m_4499: { days: Y1, grants: [pandit(['kundali', 'milan'])] },

  family_pack_499: { days: Y1, grants: [people(5, YEAR_AND_LIFE, true)] },
  family_pack_699: { days: Y1, grants: [people(5, ['year', 'full', 'maha'], true)] },

  planner_pass_3m_51: { days: M3, grants: [{ kind: 'planner' }] },
  planner_pass_6m_75: { days: M6, grants: [{ kind: 'planner' }] },
  planner_pass_12m_101: { days: Y1, grants: [{ kind: 'planner' }] },

  palm_pdf_10_29: { days: null, grants: [{ kind: 'palm', items: 10 }] },

  // PRO: no ads in the whole app, Greetings VIP and all dials come from the tier itself. It also holds
  // the Milan pass of the same length (one month: the smallest) and big books, but none for one month.
  pro_1m_149: { days: M1, grants: [MILAN_51] },
  pro_3m_349: { days: M3, grants: [MILAN_149, people(1, YEAR_AND_LIFE, false)] },
  pro_6m_599: { days: M6, grants: [MILAN_251, people(2, YEAR_AND_LIFE, false)] },
  pro_12m_999: { days: Y1, grants: [MILAN_451, people(5, YEAR_AND_LIFE, false)] },
};

export const PRO_SKUS: readonly PlanSku[] = ['pro_1m_149', 'pro_3m_349', 'pro_6m_599', 'pro_12m_999'];
export const isProSku = (sku: PlanSku): boolean => PRO_SKUS.includes(sku);
export const isPassSku = (sku: PlanSku): boolean => !!PASS_RULES[sku];

/** One bought pass, as it is kept on the phone. What it may do is always read from PASS_RULES. */
export interface OwnedPass {
  sku: PlanSku;
  from: number;
  until: number | null;
  /** Couples, books ("person#mode"), people or palm readings that took a place. */
  used: string[];
  weddings: string[];
  videosUsed: number;
}

const DAY = 86400 * 1000;

export function cleanPasses(raw: unknown): OwnedPass[] {
  if (!Array.isArray(raw)) return [];
  const words = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
  return raw
    .filter((p) => p && typeof p === 'object' && PASS_RULES[(p as OwnedPass).sku])
    .map((p: OwnedPass) => ({
      sku: p.sku,
      from: Number(p.from) || 0,
      // A timed pass with a damaged date must not become endless
      until: PASS_RULES[p.sku]!.days === null ? null : Number(p.until) || 0,
      used: words(p.used),
      weddings: words(p.weddings),
      videosUsed: Math.max(0, Number(p.videosUsed) || 0),
    }));
}

export const isLive = (p: OwnedPass, now = Date.now()): boolean => p.until === null || p.until > now;

/** Adds a bought pass. Bought again before the end, the days that were left are added to the new one. */
export function addPass(list: readonly OwnedPass[], sku: PlanSku, now = Date.now()): OwnedPass[] {
  const rule = PASS_RULES[sku];
  if (!rule) return [...list];
  const left = Math.max(0, ...list.filter((p) => p.sku === sku && p.until !== null).map((p) => p.until! - now));
  const until = rule.days === null ? null : now + rule.days * DAY + left;
  return [{ sku, from: now, until, used: [], weddings: [], videosUsed: 0 }, ...list];
}

// ── Whose is it ──

/** The same two people on the match page: three of the two names and two birth dates are equal. */
export function sameCouple(a: string, b: string): boolean {
  if (a === b) return true;
  if (!isPairKey(a) || !isPairKey(b)) return false;
  const cut = (k: string) => /^(.*)\|(\d{4}-\d{2}-\d{2})\|(.*)\|(\d{4}-\d{2}-\d{2})$/.exec(k)?.slice(1) ?? [];
  const x = cut(a);
  const y = cut(b);
  return x.filter((v, i) => v && v === y[i]).length >= 3;
}

/** A wedding on the card maker: "groom|bride|date". Two of the three equal = the same wedding. */
export const weddingKey = (groom: string, bride: string, date: string): string =>
  [groom, bride, date].map((v) => v.trim().toLowerCase().replace(/\|/g, ' ')).join('|');

export function sameWedding(a: string, b: string): boolean {
  if (a === b) return true;
  const y = b.split('|');
  return a.split('|').filter((v, i) => v && v === y[i]).length >= 2;
}

const bookKey = (person: string, mode: BookMode) => `${personOnly(person)}#${mode}`;
const sameBook = (a: string, b: string) => a.split('#')[1] === b.split('#')[1] && samePerson(a.split('#')[0], b.split('#')[0]);

// ── May this be done, and with which pass ──

export type PassNeed =
  | { of: 'match'; couple: string }
  | { of: 'card'; wedding: string }
  | { of: 'video'; wedding: string }
  | { of: 'book'; person: string; mode: BookMode }
  | { of: 'palm'; doc: string };

interface Fit {
  index: number;
  /** A place of a counted pass is taken when this is really made. */
  takes: boolean;
  /** With the pandit's own name on it. */
  brand: boolean;
  /** Places left in this pass before this one is made; null: no limit. */
  left: number | null;
}

function fitOf(p: OwnedPass, index: number, need: PassNeed): Fit | null {
  const counted = (list: string[], limit: number, key: string, same: (a: string, b: string) => boolean, brand = false): Fit | null => {
    const known = list.some((k) => same(k, key));
    if (!known && list.length >= limit) return null;
    return { index, takes: !known, brand, left: limit - list.length };
  };
  for (const g of PASS_RULES[p.sku]?.grants ?? []) {
    let fit: Fit | null = null;
    if (g.kind === 'milan') {
      // In a PRO pass the people of the books lie in the same list; they take no match places
      if (need.of === 'match') fit = counted(p.used.filter(isPairKey), g.matches, need.couple, sameCouple);
      if (need.of === 'card') fit = counted(p.weddings, g.weddings, need.wedding, sameWedding);
      if (need.of === 'video' && p.videosUsed < g.videos) {
        fit = counted(p.weddings, g.weddings, need.wedding, sameWedding);
        if (fit) fit = { ...fit, takes: true, left: g.videos - p.videosUsed };
      }
    } else if (g.kind === 'pandit') {
      const page: PassPage | null = need.of === 'book' ? 'kundali' : need.of === 'palm' ? null : 'milan';
      if (!page || !g.pages.includes(page)) continue;
      if (g.items === undefined) fit = { index, takes: false, brand: true, left: null };
      // The try pack holds PDFs only
      else if (need.of === 'match') fit = counted(p.used, g.items, need.couple, sameCouple, true);
      else if (need.of === 'book') fit = counted(p.used, g.items, bookKey(need.person, need.mode), sameBook, true);
    } else if (g.kind === 'people') {
      if (need.of === 'book' && g.modes.includes(need.mode)) {
        const persons = p.used.filter((k) => !isPairKey(k));
        fit = counted(persons, g.people, personOnly(need.person), samePerson);
      }
    } else if (g.kind === 'palm') {
      if (need.of === 'palm') fit = counted(p.used, g.items, need.doc, (a, b) => a === b);
    }
    if (fit) return fit;
  }
  return null;
}

/** The best pass for this: one that costs no place first, then the one that ends first. */
export function findPass(list: readonly OwnedPass[], need: PassNeed, now = Date.now()): Fit | null {
  const fits = list
    .map((p, i) => (isLive(p, now) ? fitOf(p, i, need) : null))
    .filter((f): f is Fit => !!f);
  const rank = (f: Fit) => (f.takes ? 1 : 0);
  fits.sort((a, b) => rank(a) - rank(b) || Number(b.brand) - Number(a.brand) || (list[a.index].until ?? Infinity) - (list[b.index].until ?? Infinity));
  return fits[0] ?? null;
}

/** Notes that it was really made. Returns the changed list, or null when no pass allowed it. */
export function takeFromPass(list: readonly OwnedPass[], need: PassNeed, now = Date.now()): OwnedPass[] | null {
  const fit = findPass(list, need, now);
  if (!fit) return null;
  if (!fit.takes) return [...list];
  const p = list[fit.index];
  const next: OwnedPass = { ...p, used: [...p.used], weddings: [...p.weddings] };
  if (need.of === 'card' || need.of === 'video') {
    if (!next.weddings.some((k) => sameWedding(k, need.wedding))) next.weddings.push(need.wedding);
    if (need.of === 'video') next.videosUsed += 1;
  } else if (need.of === 'match') next.used.push(need.couple);
  else if (need.of === 'palm') next.used.push(need.doc);
  else next.used.push(fit.brand ? bookKey(need.person, need.mode) : personOnly(need.person));
  return list.map((x, i) => (i === fit.index ? next : x));
}

/** Is a pass of this kind running now (ads of a page, the dials of the Planner)? */
export function hasLive(list: readonly OwnedPass[], test: (g: PassGrant) => boolean, now = Date.now()): boolean {
  return list.some((p) => isLive(p, now) && (PASS_RULES[p.sku]?.grants ?? []).some(test));
}

/** A pandit pass for this page (any page when none is named) that is running and not used up. */
export function panditPassOf(list: readonly OwnedPass[], page?: PassPage, now = Date.now()): OwnedPass | null {
  return (
    list.find(
      (p) =>
        isLive(p, now) &&
        (PASS_RULES[p.sku]?.grants ?? []).some(
          (g) => g.kind === 'pandit' && (!page || g.pages.includes(page)) && (g.items === undefined || p.used.length < g.items),
        ),
    ) ?? null
  );
}
