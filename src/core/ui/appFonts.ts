/**
 * The letters of the app, loaded before the first drawing.
 * Odia and Devanagari join their letters by rules that lie in the font. While a font is still on its way (or is not
 * named at all) the phone draws with a font of its own, and many of those put the joined letters one beside the other
 * with a stroke below: the word is stored rightly and looks misspelt. A page mends itself when the font comes, a
 * picture on a canvas (cards, sky, 3D labels) does not. The fonts lie inside the app (src/fonts.css).
 */
const FAMILIES: Record<string, string[]> = {
  or: ['600 20px "Noto Sans Oriya"', '700 20px "Noto Serif Oriya"', '700 20px "Baloo Bhaina 2"'],
  hi: ['600 20px "Noto Sans Devanagari"', '700 20px "Noto Serif Devanagari"', '400 20px "Rozha One"', '400 20px "Yatra One"'],
};
const SAMPLE: Record<string, string> = { or: 'ଓଁ ଶ୍ରୀ।', hi: 'ॐ श्री' };

/** Never waits longer than `most`: a slow line must not hold the app back. */
export function loadAppFonts(lang: string | null | undefined, most = 1200): Promise<void> {
  const fonts = typeof document === 'undefined' ? undefined : document.fonts;
  const list = FAMILIES[lang || ''];
  if (!fonts?.load || !list) return Promise.resolve();
  const all = Promise.all(list.map((f) => fonts.load(f, SAMPLE[lang!]).catch(() => undefined))).then(() => undefined);
  return Promise.race([all, new Promise<void>((done) => setTimeout(done, most))]);
}
