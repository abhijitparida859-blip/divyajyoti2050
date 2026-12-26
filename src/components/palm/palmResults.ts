// The result of a reading: everything the old books say about what was seen on this hand, and nothing about what
// was not. Shown on the result screen, on each tool, in the PDF and on the card.
import type { ParvatKey, RekhaKey } from './palmShastra1';
import {
  BRACELET_NOTE,
  FLEX_SAYS,
  HAND_SIGNS,
  KNOT_SAYS,
  LINE_SIGNS,
  LINE_STATE,
  LINE_THEME,
  lineMarkSays,
  MOUNT_BASE,
  MOUNT_STATE,
  MOUNT_THEME,
  mountMarkSays,
  PALM_FIGURES,
  TIP_SAYS,
  type BookSay,
  type PalmTheme,
} from './palmBook';
import { itemOrigin, LEVEL_LABEL, lineField, lineSeen, mountLevel, PARVAT_KEYS, REKHA_KEYS, type PalmReading } from './palmReading';
import { FLEX_LABEL, KNOT_LABEL, LINE_NAME, LINE_TRADITION, MARK_NAME, MOUNT_NAME, TIP_LABEL, type PalmRef, type Tri } from './palmSources';

export interface PalmResult {
  key: string;
  part: 'line' | 'mount' | 'shape' | 'sign' | 'figure';
  theme: PalmTheme;
  title: Tri;
  /** What was seen or picked: "clear · long". */
  seen?: Tri;
  says: BookSay[];
  /** A mark is there for which the book has only illness or an accident. */
  hidden?: boolean;
}

export const THEME_NAME: Record<PalmTheme, Tri> = {
  mind: { or: 'ମନ ଓ ଚିନ୍ତା', hi: 'मन और सोच', en: 'Mind and thinking' },
  heart: { or: 'ପ୍ରେମ ଓ ସମ୍ପର୍କ', hi: 'प्रेम और रिश्ते', en: 'Love and bonds' },
  work: { or: 'କାମ, ନାମ ଓ ସଫଳତା', hi: 'काम, नाम और सफलता', en: 'Work, name and success' },
  energy: { or: 'ଶକ୍ତି ଓ ସ୍ୱଭାବ', hi: 'शक्ति और स्वभाव', en: 'Energy and nature' },
  blessing: { or: 'ଶୁଭ ଲକ୍ଷଣ', hi: 'शुभ लक्षण', en: 'Lucky signs' },
};
export const THEMES = Object.keys(THEME_NAME) as PalmTheme[];

const tri = (f: (l: 'or' | 'hi' | 'en') => string): Tri => ({ or: f('or'), hi: f('hi'), en: f('en') });
const base = (text: Tri, ref: PalmRef): BookSay => ({ text, ref });

/** What the books say about the marks on a line or a mount; a mark whose meaning is left out says so. */
function marksSay(marks: string[], of: (m: string) => BookSay[] | null): { says: BookSay[]; hidden: boolean } {
  const says: BookSay[] = [];
  let hidden = false;
  for (const m of marks) {
    const found = of(m);
    if (!found) hidden = true;
    else for (const s of found) says.push({ ref: s.ref, text: tri(l => `${MARK_NAME[m][l]}: ${s.text[l]}`) });
  }
  return { says, hidden };
}

export function lineResult(r: PalmReading, k: RekhaKey): PalmResult | null {
  const visible = lineField(r, k, 'visible');
  const signs = LINE_SIGNS[k].filter(s => r.signs?.includes(s.id));
  if (visible === null && !signs.length && itemOrigin(r, `line:${k}`) === 'none') return null;
  // A line the photo did not find may still be on the hand: only the reader can say that it is not there
  if (visible === 'absent' && itemOrigin(r, `line:${k}`) !== 'mine') return null;
  const o = r.rekha[k];
  const says: BookSay[] = [];
  const add = (f: 'visible' | 'length' | 'depth') => {
    const v = lineField(r, k, f);
    if (v) says.push(...(LINE_STATE[k][`${f}:${v}` as `visible:${typeof o.visible}`] ?? []));
  };
  add('visible');
  if (visible !== 'absent') {
    add('length');
    add('depth');
    for (const s of signs) for (const x of s.says) says.push({ ref: x.ref, text: tri(l => `${s.cond[l]}: ${l === 'en' ? x.text.en.charAt(0).toLowerCase() + x.text.en.slice(1) : x.text[l]}`) });
  }
  const marks = visible === 'absent' ? { says: [], hidden: false } : marksSay(o.marks, m => lineMarkSays(k, m));
  says.push(...marks.says);
  if (!says.length) says.push(base(LINE_TRADITION[k].meaning, LINE_TRADITION[k].refs[0]));
  return { key: `line:${k}`, part: 'line', theme: LINE_THEME[k], title: LINE_NAME[k], seen: visible === null ? undefined : tri(l => lineSeen(l, o)), says, hidden: marks.hidden };
}

export function mountResult(r: PalmReading, k: ParvatKey): PalmResult | null {
  const level = mountLevel(r, k);
  if (!level) return null;
  const marks = marksSay(r.parvat[k].marks, m => mountMarkSays(k, m));
  const b = MOUNT_BASE[k];
  const says = [...(MOUNT_STATE[k][level] ?? []), ...marks.says];
  // An ordinary mount has no words of its own in the book: what the place stands for is still worth reading
  if (!says.length && b) says.push(b);
  return { key: `mount:${k}`, part: 'mount', theme: MOUNT_THEME[k], title: MOUNT_NAME[k], seen: LEVEL_LABEL[level], says, hidden: marks.hidden };
}

export function shapeResults(r: PalmReading): PalmResult[] {
  const out: PalmResult[] = [];
  const has = (k: 'flex' | 'tip' | 'knots' | 'manibandha') => itemOrigin(r, `shape:${k}`) !== 'none';
  const push = (key: string, theme: PalmTheme, title: Tri, seen: Tri, says?: BookSay[]) => says?.length && out.push({ key: `shape:${key}`, part: 'shape', theme, title, seen, says });
  const s = r.shape;
  if (has('tip')) push('tip', 'mind', { or: 'ଆଙ୍ଗୁଠି ମୁନ', hi: 'उँगलियों के सिरे', en: 'Finger tips' }, TIP_LABEL[s.tip], TIP_SAYS[s.tip]);
  if (has('flex')) push('flex', 'energy', { or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'अँगूठा', en: 'Thumb' }, FLEX_LABEL[s.flex], FLEX_SAYS[s.flex]);
  if (has('knots')) push('knots', 'mind', { or: 'ଆଙ୍ଗୁଠି ଗଣ୍ଠି', hi: 'उँगलियों के जोड़', en: 'Finger joints' }, KNOT_LABEL[s.knots], KNOT_SAYS[s.knots]);
  if (has('manibandha') && s.manibandha === 3) push('manibandha', 'blessing', { or: 'କଲାଇ ରେଖା', hi: 'कलाई की रेखाएँ', en: 'Wrist lines' }, { or: 'ତିନି', hi: 'तीन', en: 'three' }, [BRACELET_NOTE]);
  return out;
}

export function signResults(r: PalmReading): PalmResult[] {
  return HAND_SIGNS.flatMap(g => g.signs)
    .filter(s => r.signs?.includes(s.id))
    .map(s => ({ key: `sign:${s.id}`, part: 'sign', theme: s.theme ?? 'mind', title: s.cond, says: s.says }));
}

export function figureResults(r: PalmReading): PalmResult[] {
  return PALM_FIGURES.filter(f => r.figures?.includes(f.id)).map(f => ({ key: `figure:${f.id}`, part: 'figure', theme: 'blessing', title: f.name, says: f.says }));
}

const LINE_ORDER: RekhaKey[] = ['hridaya', 'buddhi', 'bhagya', 'surya', 'ayu', 'vivaha', 'swasthya'];

/** All of it, lines first. */
export function palmResults(r: PalmReading): PalmResult[] {
  return [
    ...LINE_ORDER.map(k => lineResult(r, k)),
    ...PARVAT_KEYS.map(k => mountResult(r, k)),
    ...shapeResults(r),
    ...signResults(r),
    ...figureResults(r),
  ].filter((x): x is PalmResult => !!x);
}

/** The same words from two books stand once, with both places; so do sentences of one place that follow each other. */
export function mergeSays(says: BookSay[]): { text: Tri; refs: PalmRef[] }[] {
  const out: { text: Tri; refs: PalmRef[] }[] = [];
  for (const s of says) {
    const same = out.find(o => o.text.en === s.text.en);
    if (!same) out.push({ text: s.text, refs: [s.ref] });
    else if (!same.refs.some(r => r.src === s.ref.src && r.where.en === s.ref.where.en)) same.refs.push(s.ref);
  }
  return out;
}
export const refsKey = (refs: PalmRef[]) => refs.map(r => `${r.src} ${r.where.en}`).join('|');

export const countSays = (list: PalmResult[]): number => list.reduce((n, x) => n + mergeSays(x.says).length, 0);

/** A few to show on the first page: each from another part of life. */
export function firstResults(list: PalmResult[], n = 3): PalmResult[] {
  const out: PalmResult[] = [];
  for (const x of list) if (out.length < n && !out.some(o => o.theme === x.theme)) out.push(x);
  for (const x of list) if (out.length < n && !out.includes(x)) out.push(x);
  return out;
}

/** What is still open, so that the page can say where more can be picked. */
export function openParts(r: PalmReading): { lines: number; mounts: number; shape: boolean; signs: boolean; figures: boolean } {
  return {
    lines: REKHA_KEYS.filter(k => lineField(r, k, 'visible') === null).length,
    mounts: PARVAT_KEYS.filter(k => mountLevel(r, k) === null).length,
    shape: !shapeResults(r).length,
    signs: !signResults(r).length,
    figures: !r.figures?.length,
  };
}
