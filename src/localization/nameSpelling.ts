/**
 * Spelling suggestions for a person's name.
 *
 * "Sunita" in English does not say whether the family writes सुनीता or सुनिता, so the
 * app never decides alone: it writes its best guess and offers the other spellings to tap.
 * A spelling the user picked is kept on the phone and comes first from then on.
 */
import { devanagariToOdia } from './odiaTranslit';
import { odiaNasals, rememberedSpelling, rememberSpelling } from './nameMemory';
import { transliterateName } from './nameTransliteration';

export type NameLang = 'en' | 'hi' | 'or';
export interface WordSpellings {
  /** Place of the word in the name. */
  index: number;
  options: string[];
}

export const MAX_SPELLINGS = 4;
/** After "More". */
export const ALL_SPELLINGS = 14;

const LATIN = /^[A-Za-z]{2,}$/;
const CONS = '\u0915-\u0939\u0958-\u095f';

/** Single changes an Indian family might have made to the guess, the likelier ones first. */
function singleChanges(base: string, latin: string): { text: string; weight: number }[] {
  const found: { text: string; weight: number }[] = [];
  const add = (text: string, weight: number) => {
    if (text !== base && !found.some((f) => f.text === text)) found.push({ text, weight });
  };
  const at = (i: number, len: number, put: string) => base.slice(0, i) + put + base.slice(i + len);

  if (/ि$/.test(base)) add(base.slice(0, -1) + 'ी', 9);
  if (/ी$/.test(base) && !/श्री$/.test(base)) add(base.slice(0, -1) + 'ि', 8.5);
  if (/ु$/.test(base)) add(base.slice(0, -1) + 'ू', 5);
  if (/ू$/.test(base)) add(base.slice(0, -1) + 'ु', 6);
  if (/[^ा-ौ]ा$/.test(base) && /a$/i.test(latin) && /्.ा$/.test(base)) add(base.slice(0, -1), 4.5);
  if (new RegExp(`[${CONS}]$`).test(base) && /a$/i.test(latin)) add(base + 'ा', 8);

  // A written "a" may be a long आ, most often in the first syllable.
  const first = base.match(new RegExp(`^((?:[${CONS}]़?्)*[${CONS}]़?)(?=[${CONS}ं])`));
  if (first && /^[^aeiou]+a(?!a)/i.test(latin)) add(first[1] + 'ा' + base.slice(first[1].length), 6.5);
  if (/^अ/.test(base)) add('आ' + base.slice(1), 5.5);
  if (/^आ/.test(base) && !/^aa/i.test(latin)) add('अ' + base.slice(1), 5.5);
  if (/^इ/.test(base)) add('ई' + base.slice(1), 4);

  for (let i = 1; i < base.length; i++) {
    const c = base[i];
    const last = i === base.length - 1;
    const prev = base[i - 1];
    if (!last && c === 'ि') add(at(i, 1, 'ी'), 7);
    if (!last && c === 'ी' && !/ee/i.test(latin)) add(at(i, 1, 'ि'), 7);
    if (!last && c === 'ु') add(at(i, 1, 'ू'), 4);
    if (!last && c === 'ू' && !/oo/i.test(latin)) add(at(i, 1, 'ु'), 4);
    if (c === 'श' && /[िीुू]/.test(prev)) add(at(i, 1, 'ष'), 6);
    if (c === 'ष') add(at(i, 1, 'श'), 4);
    if (c === 'श' && last) add(at(i, 1, 'ष'), 4.1);
    if (c === 'ा' && !last && !/aa/i.test(latin)) add(at(i, 1, ''), 3);
    if (i > 1 && !last && new RegExp(`[${CONS}]`).test(c) && new RegExp(`[${CONS}]`).test(base[i + 1])) add(at(i, 1, c + 'ा'), 4.5);
  }
  // Every written "a" long: Tukaram -> तुकाराम.
  const allLong = base.replace(new RegExp(`([${CONS}])(?=[${CONS}])`, 'g'), '$1ा');
  if (allLong !== base) add(allLong, 4.3);
  // A hidden "a" between two consonants: Shubhda -> शुभदा.
  const open = base.replace(new RegExp(`([${CONS}])्(?=[कखगघचछजझटठडढतथदधनपफबभमवशसह])`, 'g'), (m, c, at) => (at === 0 || /[सशनदतजचकब]/.test(c) && /्[सशधथठटछखझभनमदतजचकब]/.test(base.slice(at + 1, at + 3)) && !/न/.test(c) ? m : c));
  if (open !== base && !/ng|gn/i.test(latin)) add(open, 5.2);
  for (let i = 0; i < base.length; i++) {
    const c = base[i];
    if (c === 'र' && base[i + 1] === 'ि') {
      if (i === 0) add('ऋ' + base.slice(2), 5);
      else if (base[i - 1] === '्') add(base.slice(0, i - 1) + 'ृ' + base.slice(i + 2), 5.5);
    }
    if (c === 'त' && base[i + 1] !== '्' && base[i - 1] !== '्') add(at(i, 1, 'ट'), 3.5);
    if (c === 'द') add(at(i, 1, 'ड'), 3.6);
    if (c === 'ड' && i > 0 && base[i + 1] !== '़' && base[i + 1] !== '्') add(at(i, 1, 'ड़'), 3.8);
    if (c === 'न' && i > 0 && base[i + 1] !== '्') add(at(i, 1, 'ण'), 3.4);
    if (c === 'ब' && base[i + 1] !== '्') add(at(i, 1, 'व'), i === 0 ? 5.8 : 4.4);
    if (c === 'स' && base[i + 1] !== '्' && !/sh/i.test(latin)) add(at(i, 1, 'श'), 3.1);
    if (c === 'ल' && base[i + 1] !== '्') add(at(i, 1, 'ळ'), 2);
  }
  return found.sort((a, b) => b.weight - a.weight);
}

/** One change first; then two changes together, for "More". */
function variantsOf(base: string, latin: string): string[] {
  const one = singleChanges(base, latin);
  const two = one.slice(0, 9).flatMap((v) => singleChanges(v.text, latin).map((w) => ({ text: w.text, weight: v.weight + w.weight })));
  two.sort((a, b) => b.weight - a.weight);
  const head = one.slice(0, MAX_SPELLINGS - 1).map((v) => v.text);
  const rest: string[] = [];
  const more = one.slice(MAX_SPELLINGS - 1);
  for (let i = 0; i < Math.max(more.length, two.length); i++) {
    if (two[i]) rest.push(two[i].text);
    if (more[i]) rest.push(more[i].text);
  }
  return [...new Set([...head, ...rest])].filter((t) => t !== base);
}

const toOdia = (deva: string) => odiaNasals(devanagariToOdia(deva));

/** The app's best guess, the likeliest other spellings (the first MAX_SPELLINGS) and the rarer ones of one English-letter word; [] for anything else. */
export function spellingsOfWord(word: string, lang: NameLang): string[] {
  if (lang === 'en' || !LATIN.test(word)) return [];
  const best = transliterateName(word);
  const guess = lang === 'hi' ? best.hi : best.or;
  // "A.P." and the like are read as letters: nothing to choose.
  if (/[.]/.test(guess)) return [];
  const others = variantsOf(best.hi, word);
  const list = lang === 'hi' ? others.filter((o) => !o.includes('ळ')) : odiaOptions(best.or, others, word);
  return [...new Set([guess, ...list])].slice(0, ALL_SPELLINGS);
}

/** Odia tells ଲ from ଳ, so that choice comes early. */
function odiaOptions(guess: string, others: string[], word: string): string[] {
  const list = others.filter((o) => !o.includes('ळ')).map(toOdia);
  if (!/l/i.test(word)) return list;
  const l = guess.includes('ଳ') ? guess.replace(/ଳ/g, 'ଲ') : guess.replace(/([^୍])ଲ(?!୍)/g, '$1ଳ');
  return l === guess ? list : [...list.slice(0, 1), l, ...list.slice(1)];
}

/** For every word of the typed name that can be written in more than one way. */
export function nameSpellings(typed: string, lang: NameLang): WordSpellings[] {
  // "APJ" beside small letters is read letter by letter.
  const small = /[a-z]/.test(typed);
  return typed
    .trim()
    .split(/\s+/)
    .map((word, index) => ({ index, options: small && /^[A-Z]{2,4}$/.test(word) ? [] : spellingsOfWord(word, lang) }))
    .filter((w) => w.options.length > 1);
}

/** Puts the picked spelling in its place in the shown name and keeps it for next time. */
export function pickSpelling(typed: string, shown: string, index: number, spelling: string, lang: NameLang): string {
  const word = typed.trim().split(/\s+/)[index];
  if (word) rememberSpelling(word, lang, spelling);
  const words = shown.trim().split(/\s+/);
  if (index < words.length) words[index] = spelling;
  return words.join(' ');
}

export { rememberedSpelling };
