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
  return plan ? formatNumber(formatPlanPrice(plan)) : '';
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

/** The passes of the Marriage Match page; with `video` the first one that holds wedding videos. */
export function openMilanPasses(language: Lang, video = false): void {
  const text = {
    or: 'ପାସ୍ ଚାଲୁ ଥିବା ପର୍ଯ୍ୟନ୍ତ ମେଳକର ସବୁ ଟୁଲ୍ ଖୋଲା ରହେ ଏବଂ ଏହି ପେଜ୍‌ରେ ବିଜ୍ଞାପନ ଆସେ ନାହିଁ।',
    hi: 'पास जब तक चालू है, मिलान के सारे टूल खुले रहते हैं और इस पेज पर विज्ञापन नहीं आते।',
    en: 'While a pass runs every tool of the match is open and this page has no ads.',
  };
  entitlementService.openModal({ tab: 'plans', focusSku: video ? 'milan_pass_1m_101' : 'milan_pass_1m_51', reason: text[language] });
}

/** The passes that print a pandit's own name on the PDFs of this page. */
export function openPanditPasses(page: 'kundali' | 'milan', language: Lang): void {
  const text = {
    or: 'ପଣ୍ଡିତ ପାସ୍ ରେ PDF ଉପରେ ଆପଣଙ୍କ ନିଜ ନାମ ଛପେ।',
    hi: 'पंडित पास में PDF पर आपका अपना नाम छपता है।',
    en: 'With a pandit pass your own name is printed on the PDFs.',
  };
  entitlementService.openModal({ tab: 'plans', focusSku: page === 'kundali' ? 'pandit_kundali_1m_399' : 'pandit_milan_1m_299', reason: text[language] });
}
