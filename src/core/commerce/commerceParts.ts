/**
 * The purchase record stays small and in localStorage; the saved Kundalis and the pictures that
 * used to sit inside it go to the big store (core/storage/bigStore.ts). So a phone full of photos
 * can never keep a purchase from being saved.
 */
import {
  COMMERCE_PICTURES_KEY,
  VAULT_KEY,
  joinLists,
  listRecords,
  readListFrom,
  type Mover,
} from '../storage/bigStore';

export const COMMERCE_KEY = 'divyajyoti_commerce_v1';

type Rec = Record<string, unknown>;
const PICTURES: Record<string, readonly string[]> = {
  account: ['photoDataUrl'],
  acharyaBranding: ['logoDataUrl', 'photoDataUrl', 'signatureDataUrl'],
  kundaliPanditProfile: ['logoDataUrl', 'photoDataUrl', 'signatureDataUrl'],
  calendarBusinessProfile: ['logoDataUrl', 'photoDataUrl'],
};
const rec = (v: unknown): Rec | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);

/** The record without its Kundalis and pictures, and these two apart. */
export function splitCommerce(state: object): { slim: Rec; vault: { id: string }[]; pictures: Record<string, string> } {
  const slim: Rec = { ...state };
  const vault = Array.isArray(slim.vault) ? (slim.vault as { id: string }[]).filter((v) => typeof rec(v)?.id === 'string') : [];
  delete slim.vault;
  const pictures: Record<string, string> = {};
  for (const [part, fields] of Object.entries(PICTURES)) {
    const p = rec(slim[part]);
    if (!p) continue;
    const copy = { ...p };
    for (const f of fields) {
      const v = copy[f];
      if (typeof v !== 'string' || !v.startsWith('data:')) continue;
      pictures[`${part}.${f}`] = v;
      delete copy[f];
    }
    slim[part] = copy;
  }
  return { slim, vault, pictures };
}

export function parsePictures(raw: string | null | undefined): Record<string, string> {
  try {
    const v = rec(raw ? JSON.parse(raw) : null) ?? {};
    return Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'));
  } catch {
    return {};
  }
}

/**
 * What the user typed or chose themselves in the purchase record: name and photo, Acharya Studio,
 * shop details. Nothing here says what was bought, so a backup that holds it can unlock nothing.
 */
export type OwnProfile = Record<string, Record<string, unknown>>;
const ACHARYA = [
  'enabled', 'studioName', 'astrologerName', 'phone', 'address', 'tagline', 'qrLink', 'logoDataUrl', 'title', 'phone2', 'email',
  'website', 'upiId', 'services', 'message', 'photoDataUrl', 'signatureDataUrl', 'cardPage', 'cardDesign',
] as const;
const OWN: Record<string, readonly string[]> = {
  account: ['displayName', 'photoDataUrl', 'avatarPresetId', 'homeCity', 'homeState', 'birthDob'],
  acharyaBranding: ACHARYA,
  kundaliPanditProfile: ACHARYA,
  calendarBusinessProfile: [
    'greeting', 'businessName', 'subtitle', 'addressLine', 'pinAndPhone', 'footerHeadline', 'footerSubtext', 'qrLink',
    'logoDataUrl', 'photoDataUrl', 'themeColor',
  ],
};
const plainValue = (field: string, v: unknown): boolean =>
  field.endsWith('DataUrl')
    ? typeof v === 'string' && v.startsWith('data:image/') && v.length < 2_000_000
    : typeof v === 'boolean' || (typeof v === 'string' && v !== '' && v.length < 5000) || (Array.isArray(v) && v.length < 100 && v.every((x) => typeof x === 'string' && x.length < 500));

/** Only the known fields, and only plain values. */
export function ownProfileOf(state: unknown): OwnProfile {
  const s = rec(state) ?? {};
  const out: OwnProfile = {};
  for (const [part, fields] of Object.entries(OWN)) {
    const p = rec(s[part]);
    if (!p) continue;
    const mine = Object.fromEntries(fields.filter((f) => plainValue(f, p[f])).map((f) => [f, p[f]]));
    if (Object.keys(mine).length) out[part] = mine;
  }
  return out;
}

/** The record with these fields filled in; everything about purchases stays as it is. */
export function withOwnProfile(state: Rec, own: unknown): Rec {
  const next: Rec = { ...state };
  for (const [part, fields] of Object.entries(ownProfileOf(own))) next[part] = { ...(rec(next[part]) ?? {}), ...fields };
  return next;
}

/** Puts the pictures back where the app looks for them. */
export function withPictures(state: Rec, pictures: Record<string, string>): Rec {
  const next: Rec = { ...state };
  for (const [name, value] of Object.entries(pictures)) {
    const [part, field] = name.split('.');
    if (!PICTURES[part]?.includes(field)) continue;
    const p = rec(next[part]) ?? {};
    if (!p[field]) next[part] = { ...p, [field]: value };
  }
  return next;
}

/** Moves the Kundalis and pictures of an older version (or of a session without the big store). */
export const commerceMover: Mover = {
  key: COMMERCE_KEY,
  take(raw, kept) {
    let parsed: Rec | null;
    try {
      parsed = rec(JSON.parse(raw));
    } catch {
      return null;
    }
    if (!parsed) return null;
    const { vault, pictures } = splitCommerce(parsed);
    const out: [string, string][] = [];
    if (vault.length) out.push(...listRecords(VAULT_KEY, joinLists(vault, readListFrom(kept, VAULT_KEY))));
    if (Object.keys(pictures).length) {
      out.push([COMMERCE_PICTURES_KEY, JSON.stringify({ ...parsePictures(kept.get(COMMERCE_PICTURES_KEY)), ...pictures })]);
    }
    return out.length ? out : null;
  },
  done() {
    // Read again: the record may have changed since (a purchase while the phone was full).
    const raw = localStorage.getItem(COMMERCE_KEY);
    if (!raw) return;
    try {
      localStorage.setItem(COMMERCE_KEY, JSON.stringify(splitCommerce(JSON.parse(raw) as object).slim));
    } catch {
      /* the large record stays; the next start moves it */
    }
  },
};
