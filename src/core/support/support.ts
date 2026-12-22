// Support for the maker of the app: a free gift by UPI, from person to person. Nothing in the app
// opens, changes or is marked by it. That is a rule, not a style: Google Play lets a tip go outside
// its own billing only when all of it reaches the maker and the payer gets nothing digital for it,
// "stickers, badges, special emojis" included (support.google.com/googleplay/android-developer/
// answer/10281818, read 22 Dec 2026). Never add a badge, a theme or an ad-free time to a gift.
import { isUpiId } from '../commerce/acharyaBrand';

/**
 * The owner's UPI ID and the name their bank shows for it. While either is empty the feature is
 * hidden everywhere: no tile, no settings row, no search hit.
 */
export const SUPPORT_UPI_ID = 'parida.149@superyes';
export const SUPPORT_PAYEE_NAME = 'Mr. Abhijit Parida';

export interface SupportPayee {
  upiId: string;
  name: string;
}
export const SUPPORT_PAYEE: SupportPayee = { upiId: SUPPORT_UPI_ID, name: SUPPORT_PAYEE_NAME };

export const supportReady = (p: SupportPayee = SUPPORT_PAYEE): boolean => isUpiId(p.upiId) && p.name.trim().length > 1;

/** Shagun amounts, in rupees. None is picked for the user. */
export const SUPPORT_AMOUNTS: readonly number[] = [11, 21, 51, 101, 251, 501];
/** Most banks let one person send at most this much to another by UPI in a day. */
export const SUPPORT_MAX = 100000;

/** Whole rupees from what was typed, in Latin, Hindi or Odia digits; null when it is no amount. */
export function readAmount(text: string): number | null {
  const plain = text
    .replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966))
    .replace(/[\u0B66-\u0B6F]/g, (c) => String(c.charCodeAt(0) - 0x0b66))
    .replace(/[₹,\s]/g, '');
  if (!/^\d{1,6}$/.test(plain)) return null;
  const n = Number(plain);
  return n >= 1 && n <= SUPPORT_MAX ? n : null;
}

/** What the payment app opens with: who, how much (when picked) and what for. */
export function supportUpiLink(amount: number | null, p: SupportPayee = SUPPORT_PAYEE): string {
  const parts = [`pa=${p.upiId.trim()}`, `pn=${encodeURIComponent(p.name.trim())}`];
  if (amount) parts.push(`am=${amount}.00`);
  parts.push('cu=INR', `tn=${encodeURIComponent('DivyaJyoti app support')}`);
  return `upi://pay?${parts.join('&')}`;
}

/** Lamps on the river for the picked amount: one is always there, seven at most. */
export const lampsFor = (amount: number | null): number => (amount ? 1 + SUPPORT_AMOUNTS.filter((a) => amount >= a).length : 1);

export const OPEN_SUPPORT_EVENT = 'divyajyoti:open-support';

export function openSupport(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(OPEN_SUPPORT_EVENT));
  }
}
