import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { sanskritToOdia } from '../localization/odiaTranslit';
import { transliterateName } from '../localization/nameTransliteration';
import { MANTRA_LIBRARY } from '../core/japa/mantra_library';
import { DAILY_GITA_SHLOKAS } from '../core/panjika/daily_gita_shlokas';

/** Words as Odia books print them. */
const PRINTED: Record<string, string> = {
  'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।': 'ବକ୍ରତୁଣ୍ଡ ମହାକାୟ ସୂର୍ଯ୍ୟକୋଟି ସମପ୍ରଭ।',
  'निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥': 'ନିର୍ବିଘ୍ନଂ କୁରୁ ମେ ଦେବ ସର୍ବକାର୍ଯ୍ୟେଷୁ ସର୍ବଦା॥',
  'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्': 'ଓଁ ତ୍ର୍ୟମ୍ବକଂ ଯଜାମହେ ସୁଗନ୍ଧିଂ ପୁଷ୍ଟିବର୍ଦ୍ଧନମ୍',
  'तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि': 'ତତ୍ସବିତୁର୍ବରେଣ୍ୟଂ ଭର୍ଗୋ ଦେବସ୍ୟ ଧୀମହି',
  'सर्वमङ्गलमाङ्गल्ये': 'ସର୍ବମଙ୍ଗଳମାଙ୍ଗଲ୍ୟେ',
  'कमले कमलालये': 'କମଳେ କମଳାଳୟେ',
  'गरुडारूढे': 'ଗରୁଡ଼ାରୂଢ଼େ',
  'शिवलिङ्गं त्रिलोचनम् महालक्ष्म्यै': 'ଶିବଲିଙ୍ଗଂ ତ୍ରିଲୋଚନମ୍ ମହାଲକ୍ଷ୍ମ୍ୟୈ',
  'कालभैरवं मृणालाभं मुकुलाभरणं': 'କାଳଭୈରବଂ ମୃଣାଳାଭଂ ମୁକୁଳାଭରଣଂ',
  'संकट संकल्प अंजनि मंगल चंद्राय': 'ସଙ୍କଟ ସଂକଳ୍ପ ଅଞ୍ଜନି ମଙ୍ଗଳ ଚନ୍ଦ୍ରାୟ',
  'शुक्ल श्लोक क्लीं स्वर्णवर्ण आयुः': 'ଶୁକ୍ଳ ଶ୍ଳୋକ କ୍ଲୀଂ ସ୍ୱର୍ଣ୍ଣବର୍ଣ୍ଣ ଆୟୁଃ',
  'यज्ञेन यज्ञमयजन्त प्रयुक्त विनियोग': 'ଯଜ୍ଞେନ ଯଜ୍ଞମଯଜନ୍ତ ପ୍ରଯୁକ୍ତ ବିନିଯୋଗ',
};

describe('mantras in Odia letters', () => {
  it('are spelled as Odia books print them', () => {
    for (const [deva, odia] of Object.entries(PRINTED)) expect(sanskritToOdia(deva)).toBe(odia);
  });

  it('has none of the wrong joined letters in the whole library', () => {
    for (const m of MANTRA_LIBRARY) {
      for (const text of [m.text.original, ...(m.verses ?? []).map((v) => v.sanskrit)]) {
        const o = sanskritToOdia(text);
        expect(o, m.id).not.toMatch(/[\u0900-\u0963]/);
        expect(o, m.id).not.toMatch(/(?:^|[^୍])ର୍[ୱୟ]/); // ସର୍ୱ, ସୂର୍ୟ
        expect(o, m.id).not.toMatch(/(?:^|[\s।॥])[ୟୱ]/); // a word never begins with ୟ or ୱ
        expect(sanskritToOdia(o)).toBe(o);
      }
    }
  });

  it('writes the Gita as its hand-set Odia text does', () => {
    const plain = (s: string) => s.replace(/[\s,;।॥|\u200c\u200d–—-]+/g, '');
    // 2.71 and 15.15: the hand-set text parts the words कामान् यः and अन्तकृद् वेद… there
    const other = DAILY_GITA_SHLOKAS.filter((v) => plain(sanskritToOdia(v.saHi)) !== plain(v.saOr)).map((v) => `${v.chap}.${v.verse}`);
    expect(other.sort()).toEqual(['15.15', '2.71']);
  });

  it('does not change how people write their names', () => {
    expect(transliterateName('Surya').or).toBe('ସୂର୍ଯ୍ୟ');
    expect(transliterateName('Rahul').or).toMatch(/^ରାହୁ[ଲଳ]$/);
  });
});

describe('the letters lie in the app', () => {
  it('has every font file, and asks no outside server', () => {
    const css = readFileSync('src/fonts.css', 'utf8');
    const files = [...css.matchAll(/url\('\.\/(assets\/fonts\/[^']+)'\)/g)].map((m) => m[1]);
    expect(files.length).toBeGreaterThan(12);
    for (const f of files) expect(existsSync(`src/${f}`), f).toBe(true);
    for (const family of ['Noto Sans Oriya', 'Noto Serif Oriya', 'Noto Sans Devanagari', 'Noto Serif Devanagari', 'Outfit']) expect(css).toContain(`'${family}'`);
    expect(css + readFileSync('index.html', 'utf8')).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});
