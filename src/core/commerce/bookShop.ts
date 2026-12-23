// Opens the price list at the books of one person. Everything on the Kundali page that sells a book
// (locked tools, the closed part of a book, the PDF buttons) comes through here.
import { entitlementService } from './entitlementService';
import { formatPlanPrice, getPlanBySku, type PlanSku } from './plans';

type Lang = 'or' | 'hi' | 'en';
export type SoldBook = 'full' | 'year' | 'maha';

export const BOOK_SKU: Record<SoldBook, PlanSku> = { full: 'pdf_full_life', year: 'pdf_year_365', maha: 'pdf_maha_199' };

/** A price as it is written on screen, always read from the price list. */
export function priceOf(sku: PlanSku, formatNumber: (v: string) => string): string {
  const plan = getPlanBySku(sku);
  return plan ? formatNumber(formatPlanPrice(plan, entitlementService.getState().currency)) : '';
}

/** In November and December a new year book is for the coming year: the running one is nearly over. */
export function defaultBookYear(now = new Date()): number {
  return now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);
}

export function openKundaliBooks(opts: { profileKey: string; book?: SoldBook; year?: number; language: Lang }): void {
  const text = {
    or: 'ଏହି କୁଣ୍ଡଳୀର ଯେକୌଣସି ପୁସ୍ତକ ନେଲେ ତାର ସବୁ ଟୁଲ୍ ମଧ୍ୟ ଖୋଲିଯାଏ।',
    hi: 'इस कुण्डली की कोई भी किताब लेने पर उसके सारे टूल भी खुल जाते हैं।',
    en: 'Any book of this Kundali also opens all of its tools.',
  };
  entitlementService.openModal({
    tab: 'plans',
    focusSku: opts.book ? BOOK_SKU[opts.book] : 'pdf_three_299',
    profileKey: `${opts.profileKey}|${opts.year ?? defaultBookYear()}`,
    reason: text[opts.language],
  });
}
