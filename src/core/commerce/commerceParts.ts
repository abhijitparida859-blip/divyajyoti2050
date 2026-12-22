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
