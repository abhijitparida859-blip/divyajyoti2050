// Shops / people whose name goes on printed calendars. One phone can keep several, so a printer or
// an agent makes calendars for many customers. Stored on the phone only.
import { entitlementService } from '../commerce/entitlementService';
import { bigStore, loadBigList, saveBigList } from '../storage/bigStore';

export interface PrintShop {
  id: string;
  name: string;
  /** What they do: "Sweets & namkeen", "LIC agent"… */
  line: string;
  phone: string;
  address: string;
  /** One short offer or greeting line. */
  offer: string;
  /** Website / UPI / map link for the QR. Empty = QR calls the phone number. */
  link: string;
  logo: string;
  photo: string;
  /** The other cut of the photo (whole or close to the face), to change over; empty when there is one cut only. */
  photoOther?: string;
  /** What they offer, one item a line, for the "services" back page. */
  services: string;
  /** An offer for each month (January = 0). Empty = the month page shows `offer`. Always 12 long. */
  monthOffers: string[];
}

/** Back page of a shop's 12-month book: the year's months, a big offer, or the list of services. */
export type ShopBackDesign = 'year' | 'offer' | 'services';
export const SHOP_BACK_DESIGNS: readonly ShopBackDesign[] = ['year', 'offer', 'services'];

export const MAX_PRINT_SHOPS = 20;
const KEY = 'divyajyoti_print_shops_v1';

export const MAX_SERVICE_LINES = 16;
const noOffers = () => Array.from({ length: 12 }, () => '');

export const emptyShop = (id: string): PrintShop => ({ id, name: '', line: '', phone: '', address: '', offer: '', link: '', logo: '', photo: '', photoOther: '', services: '', monthOffers: noOffers() });
export const isShopEmpty = (s: PrintShop) =>
  !(s.name || s.line || s.phone || s.address || s.offer || s.link || s.logo || s.photo || s.services.trim() || s.monthOffers.some((o) => o.trim()));

/** The services as lines, empty ones left out. */
export const serviceLines = (s: PrintShop): string[] =>
  s.services
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, MAX_SERVICE_LINES);

/** The offer printed on one month's page (month 0 = January). */
export const offerForMonth = (s: PrintShop, month: number): string => s.monthOffers[month]?.trim() || s.offer;

/** The shop as it is printed on that month's page. */
export const shopForMonth = (s: PrintShop, month: number): PrintShop => ({ ...s, offer: offerForMonth(s, month) });

function clean(raw: unknown, i: number): PrintShop {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const s = (k: string) => (typeof r[k] === 'string' ? (r[k] as string) : '');
  const offers = Array.isArray(r.monthOffers) ? r.monthOffers : [];
  return {
    id: s('id') || `shop-${i}`, name: s('name'), line: s('line'), phone: s('phone'), address: s('address'), offer: s('offer'), link: s('link'), logo: s('logo'), photo: s('photo'), photoOther: s('photoOther'),
    services: s('services'),
    monthOffers: noOffers().map((_, m) => (typeof offers[m] === 'string' ? (offers[m] as string).slice(0, 80) : '')),
  };
}

/** An empty list the user left empty is not filled again from the older version's business name. */
function shopsWereSaved(): boolean {
  try {
    return Array.isArray(JSON.parse(bigStore.getItem(KEY) || 'null'));
  } catch {
    return false;
  }
}

/** Saved shops; a business name saved by an older version of the app becomes the first one. */
export function loadPrintShops(): PrintShop[] {
  try {
    const list = loadBigList(KEY);
    if (list.length || shopsWereSaved()) return list.slice(0, MAX_PRINT_SHOPS).map(clean);
  } catch {
    /* damaged entry: start fresh */
  }
  const old = entitlementService.getCalendarBusinessProfile();
  if (!old.businessName.trim()) return [];
  return [{
    ...emptyShop('shop-1'), name: old.businessName, line: old.subtitle, phone: old.pinAndPhone, address: old.addressLine,
    offer: old.footerHeadline, link: old.qrLink || '', logo: old.logoDataUrl || '', photo: old.photoDataUrl || '',
  }];
}

/** False when localStorage is used and full; a full big store is told by the storage notice. */
export function savePrintShops(list: PrintShop[]): boolean {
  try {
    saveBigList(KEY, list.slice(0, MAX_PRINT_SHOPS));
    return true;
  } catch {
    return false;
  }
}
