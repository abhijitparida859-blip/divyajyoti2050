import { describe, expect, it } from 'vitest';
import { MANTRA_LIBRARY, getMantraById } from '../core/japa/mantra_library';
import { DAILY_GITA_SHLOKAS } from '../core/panjika/daily_gita_shlokas';

// Guards the texts that were compared with printed books (docs/cloud/mantra-texts.md).
// A wrong or lost letter in a metrical verse changes its count of syllables or its
// pattern of short and long, so the metre itself catches most slips of typing.

const CONSONANT = /[क-ह]/;
const LONG_MARK = /[ाीूेैोौ]/;

/** 'g' for a long and 'l' for a short syllable. */
function scan(text: string): string {
  const s = text.replace(/[^\u0900-\u0963]/g, '');
  const long: boolean[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const next = s[i + 1] ?? '';
    if (/[अइउऋ]/.test(c)) long.push(false);
    else if (/[आईऊएऐओऔॐ]/.test(c)) long.push(true);
    else if (CONSONANT.test(c)) {
      if (next === '्') {
        if (long.length && s[i - 1] !== '्') long[long.length - 1] = true;
      } else long.push(LONG_MARK.test(next));
    } else if (/[ंः]/.test(c) && long.length) long[long.length - 1] = true;
  }
  return long.map(x => (x ? 'g' : 'l')).join('');
}

const halves = (sanskrit: string) => sanskrit.replace(/\n/g, '').split(/[।॥]/).filter(h => h.trim());

function offMetre(id: string, pattern: string, verses: number[]): string[] {
  const all = getMantraById(id)?.verses ?? [];
  const bad: string[] = [];
  for (const n of verses) {
    for (const half of halves(all[n - 1].sanskrit)) {
      const g = scan(half);
      // The last syllable of a pada may be short or long.
      const want = pattern.slice(0, -1);
      if (g.length % pattern.length) bad.push(`${id} ${n}: ${half}`);
      else for (let i = 0; i < g.length; i += pattern.length)
        if (g.slice(i, i + want.length) !== want) bad.push(`${id} ${n}: ${half}`);
    }
  }
  return bad;
}
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Sound skeleton that a Devanagari text and its Odia or roman form must share. */
function sounds(text: string): string {
  const cons: Record<string, string> = { क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'c', छ: 'c', ज: 'j', झ: 'j', ञ: 'n', ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', प: 'p', फ: 'p', ब: 'v', भ: 'v', म: 'n', य: 'y', र: 'r', ल: 'l', व: 'v', श: 's', ष: 's', स: 's', ह: '' };
  const vow: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' };
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === 'ङ' && text[i + 1] === '्' && /\s/.test(text[i + 2] ?? '')) out += 'ng';
    else if (c in cons) {
      const next = text[i + 1] === '़' ? text[i + 2] : text[i + 1];
      out += cons[c] + (next && (next === '्' || /[ा-ौृ]/.test(next)) ? '' : 'a');
    } else if (c in vow) out += vow[c];
    else if (c === 'ं' || c === 'ँ') out += 'n';
    else if (c === 'ऽ') out += '';
    else if (c === 'ॐ') out += 'on';
  }
  return tidy(out);
}
const tidy = (s: string) => s.replace(/n+/g, 'n').replace(/(.)\1+/g, '$1');
const roman = (s: string) => tidy(s.toLowerCase().replace(/([oe])-a(?=[a-z])/g, '$1').replace(/[’'](?=[a-z])/g, '').replace(/[^a-z]/g, '')
  .replace(/chh?/g, 'c').replace(/ee/g, 'i').replace(/w/g, 'v').replace(/m/g, 'n').replace(/b/g, 'v').replace(/h/g, ''));

describe('mantra texts against the printed books', () => {
  it('keeps every metrical stotra in its own metre', () => {
    expect([
      ...offMetre('stotra-jagannathashtakam', 'lggggglllllgglllg', upTo(8)),
      ...offMetre('suktam-rudra', 'lgglgglgglgg', upTo(8)),
      ...offMetre('stotra-kalabhairava', 'glglglglglglglg', upTo(9)),
      ...offMetre('stotra-kanakadhara', 'gglglllgllglgg', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 16]),
    ]).toEqual([]);
  });

  it('shows the whole of the stotras that are named as whole', () => {
    const count = (id: string) => getMantraById(id)?.verses?.length;
    expect(count('suktam-purusha')).toBe(16);
    expect(count('stotra-kalabhairava')).toBe(9);
    expect(count('stotra-kanakadhara')).toBe(18);
    expect(count('stotra-hanuman-chalisa')).toBe(22); // two dohas and forty chaupais, two to a card
    expect(getMantraById('stotra-ramaraksha')?.name.en).toContain('Selected');
    expect(getMantraById('suktam-ganapati-atharva')?.name.en).toContain('Selected');
  });

  it('gives a roman form that sounds as the Devanagari does', () => {
    const bad: string[] = [];
    for (const m of MANTRA_LIBRARY) {
      for (const v of m.verses ?? []) {
        if (v.sanskrit === 'ॐ') continue;
        if (sounds(v.sanskrit) !== roman(v.translit)) bad.push(`${m.id} ${v.verseNumber}\n${sounds(v.sanskrit)}\n${roman(v.translit)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('names a source for every mantra and promises nothing', () => {
    for (const m of MANTRA_LIBRARY) {
      expect(m.shastraSource?.or && m.shastraSource?.hi && m.shastraSource?.en, m.id).toBeTruthy();
      expect(m.benefit.en, m.id).toMatch(/^A (prayer|practice)/);
      expect(m.benefit.hi, m.id).toMatch(/प्रार्थना|साधना/);
      expect(m.benefit.or, m.id).toMatch(/ପ୍ରାର୍ଥନା|ସାଧନା/);
    }
  });
});

describe('daily Gita verses', () => {
  it('keeps every line at 16 or 22 syllables', () => {
    for (const g of DAILY_GITA_SHLOKAS)
      for (const half of halves(g.saHi)) expect([16, 22], `${g.chap}.${g.verse} ${half}`).toContain(scan(half).length);
  });

  it('says the same in Odia, Devanagari and roman letters', () => {
    // An Odia letter stands 0x200 above its Devanagari one.
    const toNagari = (s: string) =>
      [...s].map(c => (c === 'ୱ' ? 'व' : c === 'ୟ' ? 'य' : c === 'ଳ' ? 'ल' : /[\u0b00-\u0b7f]/.test(c) ? String.fromCharCode(c.charCodeAt(0) - 0x200) : c)).join('');
    for (const g of DAILY_GITA_SHLOKAS) {
      const want = sounds(g.saHi);
      expect(sounds(toNagari(g.saOr)), `Odia ${g.chap}.${g.verse}`).toBe(want);
      expect(roman(g.saEn), `roman ${g.chap}.${g.verse}`).toBe(want);
    }
  });
});
