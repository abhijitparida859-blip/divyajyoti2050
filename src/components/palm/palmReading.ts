// One palm reading as the Palm page keeps it, and the plain words shown for it.
//
// Owner, 18 Dec 2026: "data jitna ham ko milega usi hisab se ham user ko denge … hame koi jhoot
// nehi bolna hai". So a reading only holds what the photo measured or what the user picked, each
// item says which of the two it is, and every meaning comes from `palmSources.ts` with its book.
// Nothing here gives an age, a date, an illness, a score or a promise.
import type { AutoPalm } from './palmAutoScan';
import { toRekhaObs } from './palmAutoScan';
import type { AnguliTip, HastaType, ParvatKey, ParvatObs, RekhaKey, RekhaObs } from './palmShastra1';
import {
  FLEX_LABEL,
  HASTA_SHAPE,
  KNOT_LABEL,
  LINE_NAME,
  MARK_NAME,
  MOUNT_NAME,
  pick,
  TIP_LABEL,
  type PalmLang,
  type Tri,
} from './palmSources';

export const REKHA_KEYS: RekhaKey[] = ['ayu', 'buddhi', 'hridaya', 'bhagya', 'surya', 'vivaha', 'swasthya'];
export const PARVAT_KEYS: ParvatKey[] = [
  'guru',
  'shani',
  'surya',
  'budha',
  'mangalPos',
  'mangalNeg',
  'chandra',
  'shukra',
  'ketuRahu',
];
export const MARK_KEYS = ['cross', 'star', 'island', 'triangle', 'square', 'dot', 'chain', 'fork'] as const;

export type PalmHand = 'right' | 'left';
export type ThumbFlex = 'flexible' | 'medium' | 'stiff';
export type FingerKnots = 'smooth' | 'knotted' | 'mixed';

export interface PalmShape {
  hasta: HastaType;
  flex: ThumbFlex;
  tip: AnguliTip;
  knots: FingerKnots;
  /** Wrist lines counted in the photo or by the user. */
  manibandha: number;
}

/** Item keys used in `PalmReading.mine` / `known`: `line:ayu`, `mount:guru`, `shape:hasta`… */
export type PalmItemKey = `line:${RekhaKey}` | `mount:${ParvatKey}` | `shape:${keyof PalmShape}`;

export interface PalmReading {
  v: 2;
  id: string;
  /** yyyy-mm-dd of the reading. */
  date: string;
  hand: PalmHand;
  source: 'photo' | 'manual';
  /** Small jpeg of the photo, kept only on this phone. */
  photo?: string;
  quality?: AutoPalm['quality'];
  warnings?: string[];
  rekha: Record<RekhaKey, RekhaObs>;
  parvat: Record<ParvatKey, ParvatObs>;
  shape: PalmShape;
  /** Items the photo measured (only for a photo reading). */
  known: PalmItemKey[];
  /** Items the user picked or changed; these win over the photo. */
  mine: PalmItemKey[];
}

export type ItemOrigin = 'photo' | 'mine' | 'none';

export function itemOrigin(r: PalmReading, key: PalmItemKey): ItemOrigin {
  if (r.mine.includes(key)) return 'mine';
  if (r.source === 'photo' && r.known.includes(key)) return 'photo';
  return 'none';
}

export const ORIGIN_LABEL: Record<ItemOrigin, Tri> = {
  photo: { or: 'ଫଟୋରୁ ଅନୁମାନ', hi: 'फोटो से अंदाज़ा', en: 'Guessed from the photo' },
  mine: { or: 'ଆପଣ ବାଛିଲେ', hi: 'आपने चुना', en: 'You picked' },
  none: { or: 'ଏପର୍ଯ୍ୟନ୍ତ ବଛାଯାଇନାହିଁ', hi: 'अभी चुना नहीं', en: 'Not picked yet' },
};

const BLANK_LINE: RekhaObs = { visible: 'faint', length: 'medium', depth: 'medium', marks: [], conf: 0 };
const BLANK_MOUNT: ParvatObs = { level: 'normal', marks: [] };
export const BLANK_SHAPE: PalmShape = { hasta: 'akasha', flex: 'medium', tip: 'mixed', knots: 'mixed', manibandha: 0 };

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const newId = () => `palm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function allRekha(o: RekhaObs): Record<RekhaKey, RekhaObs> {
  return Object.fromEntries(REKHA_KEYS.map(k => [k, { ...o, marks: [] }])) as unknown as Record<RekhaKey, RekhaObs>;
}
function allParvat(o: ParvatObs): Record<ParvatKey, ParvatObs> {
  return Object.fromEntries(PARVAT_KEYS.map(k => [k, { ...o, marks: [] }])) as unknown as Record<ParvatKey, ParvatObs>;
}

/** An empty reading the user fills by hand: nothing counts until they pick it. */
export function blankReading(hand: PalmHand): PalmReading {
  return {
    v: 2,
    id: newId(),
    date: today(),
    hand,
    source: 'manual',
    rekha: allRekha(BLANK_LINE),
    parvat: allParvat(BLANK_MOUNT),
    shape: { ...BLANK_SHAPE },
    known: [],
    mine: [],
  };
}

/**
 * A reading from the photo scanner. Only what a flat photo can show is marked as measured:
 * the lines, the mounts (rough), the hand's length : width and the wrist lines. Thumb bend,
 * finger tips and joints are left for the user to pick (the photo can only hint at them).
 */
export function readingFromScan(ap: AutoPalm, hand: PalmHand, photo?: string): PalmReading {
  const rekha = {} as Record<RekhaKey, RekhaObs>;
  for (const k of REKHA_KEYS) {
    rekha[k] = ap.lines[k] ? toRekhaObs(ap.lines[k]) : { visible: 'absent', length: 'short', depth: 'shallow', marks: [], conf: 0 };
  }
  const parvat = {} as Record<ParvatKey, ParvatObs>;
  for (const k of PARVAT_KEYS) parvat[k] = ap.mounts[k] ? { ...ap.mounts[k], marks: [...(ap.mounts[k].marks || [])] } : { ...BLANK_MOUNT };
  const known: PalmItemKey[] = [
    ...REKHA_KEYS.map(k => `line:${k}` as PalmItemKey),
    ...PARVAT_KEYS.map(k => `mount:${k}` as PalmItemKey),
  ];
  if (ap.hasta !== 'akasha') known.push('shape:hasta');
  if (typeof ap.manibandhaCount === 'number') known.push('shape:manibandha');
  return {
    v: 2,
    id: newId(),
    date: today(),
    hand,
    source: 'photo',
    photo,
    quality: ap.quality,
    warnings: ap.warnings,
    rekha,
    parvat,
    shape: {
      hasta: ap.hasta,
      // Hints only; not in `known` (see above).
      flex: ap.thumbFlex || 'medium',
      tip: ap.fingerTip || 'mixed',
      knots: ap.fingerKnots || 'mixed',
      manibandha: ap.manibandhaCount ?? 0,
    },
    known,
    mine: [],
  };
}

export function withMine(r: PalmReading, key: PalmItemKey): PalmReading {
  return r.mine.includes(key) ? r : { ...r, mine: [...r.mine, key] };
}

export function setLine(r: PalmReading, k: RekhaKey, patch: Partial<RekhaObs>): PalmReading {
  return withMine({ ...r, rekha: { ...r.rekha, [k]: { ...r.rekha[k], ...patch } } }, `line:${k}`);
}

export function setMount(r: PalmReading, k: ParvatKey, patch: Partial<ParvatObs>): PalmReading {
  return withMine({ ...r, parvat: { ...r.parvat, [k]: { ...r.parvat[k], ...patch } } }, `mount:${k}`);
}

export function setShape<K extends keyof PalmShape>(r: PalmReading, k: K, value: PalmShape[K]): PalmReading {
  return withMine({ ...r, shape: { ...r.shape, [k]: value } }, `shape:${k}`);
}

/** Readings saved by older versions of the page had another shape; only v2 is reopened. */
export function isPalmReading(x: unknown): x is PalmReading {
  const r = x as PalmReading | null;
  return !!r && r.v === 2 && !!r.rekha && !!r.parvat && !!r.shape && Array.isArray(r.mine) && Array.isArray(r.known);
}

// ---------------------------------------------------------------- words

export const VISIBLE_LABEL: Record<RekhaObs['visible'], Tri> = {
  clear: { or: 'ସ୍ପଷ୍ଟ', hi: 'साफ़', en: 'clear' },
  faint: { or: 'ହାଲୁକା', hi: 'हल्की', en: 'faint' },
  broken: { or: 'ଭଙ୍ଗା', hi: 'टूटी हुई', en: 'broken' },
  absent: { or: 'ଦେଖାଗଲା ନାହିଁ', hi: 'नहीं दिखी', en: 'not seen' },
};
export const LENGTH_LABEL: Record<RekhaObs['length'], Tri> = {
  long: { or: 'ଲମ୍ବା', hi: 'लंबी', en: 'long' },
  medium: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'medium' },
  short: { or: 'ଛୋଟ', hi: 'छोटी', en: 'short' },
};
export const DEPTH_LABEL: Record<RekhaObs['depth'], Tri> = {
  deep: { or: 'ଗଭୀର', hi: 'गहरी', en: 'deep' },
  medium: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'medium' },
  shallow: { or: 'ପତଳା', hi: 'पतली', en: 'thin' },
};
export const LEVEL_LABEL: Record<ParvatObs['level'], Tri> = {
  raised: { or: 'ଉଠା', hi: 'उभरा', en: 'raised' },
  normal: { or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'normal' },
  flat: { or: 'ସମତଳ', hi: 'सपाट', en: 'flat' },
  depressed: { or: 'ଦବା', hi: 'दबा हुआ', en: 'sunken' },
};

/** "साफ़ · लंबी · गहरी" — what was seen, nothing more. */
export function lineSeen(lang: PalmLang, o: RekhaObs): string {
  if (o.visible === 'absent') return pick(lang, VISIBLE_LABEL.absent);
  return [pick(lang, VISIBLE_LABEL[o.visible]), pick(lang, LENGTH_LABEL[o.length]), pick(lang, DEPTH_LABEL[o.depth])].join(' · ');
}

export function marksText(lang: PalmLang, marks: string[]): string {
  return marks.map(m => (MARK_NAME[m] ? pick(lang, MARK_NAME[m]) : '')).filter(Boolean).join(', ');
}

export function shapeSeen(lang: PalmLang, s: PalmShape): { hasta: string; flex: string; tip: string; knots: string } {
  return {
    hasta: `${pick(lang, HASTA_SHAPE[s.hasta].name)} · ${pick(lang, HASTA_SHAPE[s.hasta].shape)}`,
    flex: pick(lang, FLEX_LABEL[s.flex]),
    tip: pick(lang, TIP_LABEL[s.tip]),
    knots: pick(lang, KNOT_LABEL[s.knots]),
  };
}

export interface SeenMark {
  mark: string;
  where: 'line' | 'mount';
  key: RekhaKey | ParvatKey;
  origin: ItemOrigin;
}

/** Every mark in the reading with where it sits. */
export function seenMarks(r: PalmReading): SeenMark[] {
  const out: SeenMark[] = [];
  for (const k of REKHA_KEYS) {
    const origin = itemOrigin(r, `line:${k}`);
    if (origin === 'none') continue;
    for (const m of r.rekha[k].marks) out.push({ mark: m, where: 'line', key: k, origin });
  }
  for (const k of PARVAT_KEYS) {
    const origin = itemOrigin(r, `mount:${k}`);
    if (origin === 'none') continue;
    for (const m of r.parvat[k].marks) out.push({ mark: m, where: 'mount', key: k, origin });
  }
  return out;
}

export function markPlace(lang: PalmLang, m: SeenMark): string {
  return m.where === 'line' ? pick(lang, LINE_NAME[m.key as RekhaKey]) : pick(lang, MOUNT_NAME[m.key as ParvatKey]);
}

export interface ReadingCounts {
  linesKnown: number;
  linesClear: number;
  mountsKnown: number;
  mountsRaised: number;
  marks: number;
}

export function readingCounts(r: PalmReading): ReadingCounts {
  const lines = REKHA_KEYS.filter(k => itemOrigin(r, `line:${k}`) !== 'none');
  const mounts = PARVAT_KEYS.filter(k => itemOrigin(r, `mount:${k}`) !== 'none');
  return {
    linesKnown: lines.length,
    linesClear: lines.filter(k => r.rekha[k].visible === 'clear').length,
    mountsKnown: mounts.length,
    mountsRaised: mounts.filter(k => r.parvat[k].level === 'raised').length,
    marks: seenMarks(r).length,
  };
}

const n = (lang: PalmLang, x: number) => {
  if (lang === 'en' || lang === 'hi') return String(x);
  return String(x).replace(/[0-9]/g, d => '୦୧୨୩୪୫୬୭୮୯'[Number(d)]);
};

/** Plain counts, e.g. "7 में से 5 रेखाएँ साफ़ दिखीं". No verdict, no score. */
export function readingSummary(lang: PalmLang, r: PalmReading): string {
  const c = readingCounts(r);
  if (!c.linesKnown && !c.mountsKnown) {
    return pick(lang, {
      or: 'ଏପର୍ଯ୍ୟନ୍ତ କିଛି ବଛାଯାଇନାହିଁ। ରେଖା ଓ ପର୍ବତ ବାଛନ୍ତୁ।',
      hi: 'अभी कुछ नहीं चुना गया। रेखाएँ और पर्वत चुनें।',
      en: 'Nothing picked yet. Pick your lines and mounts.',
    });
  }
  const lines = pick(lang, {
    or: `${n(lang, c.linesKnown)} ରୁ ${n(lang, c.linesClear)} ରେଖା ସ୍ପଷ୍ଟ`,
    hi: `${c.linesKnown} में से ${c.linesClear} रेखाएँ साफ़`,
    en: `${c.linesClear} of ${c.linesKnown} lines clear`,
  });
  const mounts = pick(lang, {
    or: `${n(lang, c.mountsKnown)} ରୁ ${n(lang, c.mountsRaised)} ପର୍ବତ ଉଠା`,
    hi: `${c.mountsKnown} में से ${c.mountsRaised} पर्वत उभरे`,
    en: `${c.mountsRaised} of ${c.mountsKnown} mounts raised`,
  });
  const marks = pick(lang, {
    or: `${n(lang, c.marks)} ଚିହ୍ନ`,
    hi: `${c.marks} निशान`,
    en: `${c.marks} marks`,
  });
  return `${lines} · ${mounts} · ${marks}`;
}

export const HAND_LABEL: Record<PalmHand, Tri> = {
  right: { or: 'ଡାହାଣ ହାତ', hi: 'दायाँ हाथ', en: 'Right hand' },
  left: { or: 'ବାମ ହାତ', hi: 'बायाँ हाथ', en: 'Left hand' },
};

/**
 * Which hand to read: Brihat Samhita 70.10 (footnote of the 1884 translation) reads a woman's
 * left hand and a man's right hand. Shown as that book's view only.
 */
export const HAND_NOTE: Tri = {
  or: 'ବୃହତ୍ ସଂହିତା (୭୦.୧୦ ର ଟିପ୍ପଣୀ) ପୁରୁଷଙ୍କ ଡାହାଣ ଓ ସ୍ତ୍ରୀଙ୍କ ବାମ ହାତ ଦେଖିବାକୁ କହେ। ଆପଣ ଯେକୌଣସି ହାତ ବାଛି ପାରିବେ।',
  hi: 'बृहत् संहिता (70.10 की टिप्पणी) पुरुष का दायाँ और स्त्री का बायाँ हाथ देखने को कहती है। आप कोई भी हाथ चुन सकते हैं।',
  en: 'Brihat Samhita (note on 70.10) reads a man’s right hand and a woman’s left. You can pick either hand.',
};

/** Words of a photo that could not be read well. */
export function scanWarningText(lang: PalmLang, code: string): string {
  const t: Record<string, Tri> = {
    low_skin: { or: 'ହାତ ଛୋଟ ଦେଖାଯାଉଛି। ଟିକେ ପାଖକୁ ଆଣନ୍ତୁ।', hi: 'हाथ छोटा दिख रहा है। थोड़ा पास लाएँ।', en: 'The hand looks small. Bring it a little closer.' },
    no_palm: { or: 'ହାତ ଠିକ୍ ଚିହ୍ନଟ ହେଲା ନାହିଁ।', hi: 'हाथ ठीक से पहचाना नहीं गया।', en: 'The hand was not found clearly.' },
    cropped: { or: 'ହାତର କିଛି ଅଂଶ ଫ୍ରେମ୍ ବାହାରେ।', hi: 'हाथ का कुछ हिस्सा फ्रेम से बाहर है।', en: 'Part of the hand is outside the frame.' },
    flat_light: { or: 'ଆଲୋକ ସମାନ ନୁହେଁ, ରେଖା ହାଲୁକା ଦେଖାଯାଏ।', hi: 'रोशनी बराबर नहीं, रेखाएँ हल्की दिखती हैं।', en: 'Light is uneven, lines look faint.' },
  };
  return t[code] ? pick(lang, t[code]) : '';
}
