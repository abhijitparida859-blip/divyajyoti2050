// Odia (and Hindi) words of the app: right letters, and a font that joins them everywhere.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files: { f: string; text: string }[] = [];
const walk = (d: string) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) n !== 'tests' && walk(p);
    else if (/\.(tsx?|json|css)$/.test(n)) files.push({ f: p, text: readFileSync(p, 'utf8') });
  }
};
walk('src');

/** Misspellings that stood in the app until 26 December 2026 (found against 3.6 million words of Odia Wikipedia). */
const WRONG = ['ଦସହରା', 'ନବଂଶ', 'नवंश', 'ଛୁଅଁନ୍ତୁ', 'ସେୟାର', 'ୟମଗଣ୍ଡ', 'ଯୋତକ', 'ପଶ୍ଚିମାତ୍ୟ', 'ମିଳାନ ', 'ତାମିଲନାଡ଼ୁ', 'ଚଣ୍ଡିଗଡ଼', 'ମହାଶିବରାତ୍ରୀ', 'ପର୍ବପର୍ବାଣୀ', 'ବୈସାଖୀ', 'ଉଦ୍ୟାପନ', 'ବନଭୋଜି', 'ଡ଼ାହାଣ', 'ବାତିଳ', 'ଦୁତିବାହନ', 'ଚାଳିସା', 'ବିଲ୍ବ', 'ରୋଶହୋମ'];

describe('Odia words', () => {
  it('has none of the misspellings found before', () => {
    for (const { f, text } of files) for (const w of WRONG) expect(text.includes(w), `${f}: ${w}`).toBe(false);
  });

  it('never mixes letters of two Indian scripts in one word, nor puts a sign on nothing', () => {
    const script = (c: string) => (/[\u200c\u200d\u0964\u0965]/.test(c) ? null : (c.charCodeAt(0) - 0x900) >> 7);
    for (const { f, text } of files) {
      if (/firstLetter/.test(f)) continue;
      for (const w of text.match(/[\u0900-\u0DFF\u200c\u200d]+/g) ?? []) {
        if (/[୦-୯०-९]/.test(w)) continue; // digit ranges of patterns
        expect(new Set([...w].map(script).filter((x) => x !== null)).size, `${f}: ${w}`).toBeLessThan(2);
        expect(/\u0B35/.test(w), `${f}: ${w} (the letter ଵ is not used in Odia, it is ବ or ୱ)`).toBe(false);
        expect(/\u0B4D\u0B4D|[\u0B3E-\u0B4C]{2}|[ଅ-ଔ][\u0B3E-\u0B4D]/.test(w), `${f}: ${w}`).toBe(false);
      }
    }
  });
});

describe('the font of the letters', () => {
  it('every font family of the app names an Odia font', () => {
    const config = readFileSync('tailwind.config.js', 'utf8');
    for (const k of ['sans', 'serif', 'mono']) expect(new RegExp(`${k}: \\[([^\\]]*)\\]`).exec(config)?.[1], k).toMatch(/Oriya/);
  });

  it('nothing is written on a canvas with a bare system font', () => {
    for (const { f, text } of files) for (const m of text.match(/\.font = [`'"][^\n]*\d+px (system-ui, |-apple-system, )*(sans-serif|serif|monospace|system-ui)[`'"]/g) ?? []) throw new Error(`${f}: ${m}`);
  });

  it('the letters are loaded before the app is drawn, and again when the language changes', () => {
    expect(files.find((x) => x.f.endsWith('main.tsx'))!.text).toContain('loadAppFonts(lang)');
    expect(files.find((x) => x.f.endsWith('i18n.tsx'))!.text).toContain('void loadAppFonts(lang)');
    const css = files.find((x) => x.f.endsWith('fonts.css'))!.text;
    for (const [, name] of files.find((x) => x.f.endsWith('appFonts.ts'))!.text.matchAll(/px "([^"]+)"/g)) expect(css).toContain(`'${name}'`);
  });

  it('the stroke at the end of a sentence stands apart from the letter (ଭଲ। must not read as ଭଲା)', () => {
    const faces = readFileSync('src/fonts.css', 'utf8').match(/@font-face \{[^}]*\}/g) || [];
    for (const f of ['Noto Sans Oriya', 'Noto Serif Oriya', 'Baloo Bhaina 2']) {
      const own = faces.filter((x) => x.includes(`'${f}'`) && x.includes('U+0964-0965'));
      expect(own, f).toHaveLength(1);
      expect(own[0]).toMatch(/devanagari\.woff2/);
    }
  });
});
