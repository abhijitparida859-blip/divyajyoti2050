/**
 * Authentic Devanagari → Odia transliterator.
 *
 * Odia panjikas and Sanskrit texts in Odisha are written in the Odia script, so
 * every Devanagari (Sanskrit) word has a one-to-one Odia representation. This
 * module converts any Devanagari string into that canonical Odia form using the
 * same orthographic conventions already used across `or.json` (verified against
 * words like पञ्चाङ्ग → ପଞ୍ଚାଙ୍ଗ, अध्याय → ଅଧ୍ୟାୟ, विंशोत्तरी → ବିଂଶୋତ୍ତରୀ).
 *
 * It is used as a safety net by the i18n layer so that hard-coded Devanagari
 * strings render in the Odia script whenever the user picks Odia.
 */

// Independent vowels
const VOWELS: Record<string, string> = {
  'अ': 'ଅ', 'आ': 'ଆ', 'इ': 'ଇ', 'ई': 'ଈ', 'उ': 'ଉ', 'ऊ': 'ଊ',
  'ऋ': 'ଋ', 'ॠ': 'ୠ', 'ऌ': 'ଌ', 'ए': 'ଏ', 'ऐ': 'ଐ', 'ओ': 'ଓ', 'औ': 'ଔ',
};

// Consonants
const CONSONANTS: Record<string, string> = {
  'क': 'କ', 'ख': 'ଖ', 'ग': 'ଗ', 'घ': 'ଘ', 'ङ': 'ଙ',
  'च': 'ଚ', 'छ': 'ଛ', 'ज': 'ଜ', 'झ': 'ଝ', 'ञ': 'ଞ',
  'ट': 'ଟ', 'ठ': 'ଠ', 'ड': 'ଡ', 'ढ': 'ଢ', 'ण': 'ଣ',
  'त': 'ତ', 'थ': 'ଥ', 'द': 'ଦ', 'ध': 'ଧ', 'न': 'ନ',
  'प': 'ପ', 'फ': 'ଫ', 'ब': 'ବ', 'भ': 'ଭ', 'म': 'ମ',
  'य': 'ଯ', 'र': 'ର', 'ल': 'ଲ', 'ळ': 'ଳ',
  'श': 'ଶ', 'ष': 'ଷ', 'स': 'ସ', 'ह': 'ହ',
  // व handled separately (conjunct → ୱ, otherwise ବ)
};

// Vowel signs (matras)
const MATRAS: Record<string, string> = {
  'ा': 'ା', 'ि': 'ି', 'ी': 'ୀ', 'ु': 'ୁ', 'ू': 'ୂ', 'ृ': 'ୃ', 'ॄ': 'ୄ',
  'े': 'େ', 'ै': 'ୈ', 'ो': 'ୋ', 'ौ': 'ୌ',
};

const VIRAMA = '्';
const ODIA_VIRAMA = '୍';
const ODIA_NUKTA = '଼';

// Devanagari code-point ranges
function isDevanagari(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= 0x0900 && c <= 0x097f;
}

function containsDevanagari(s: string): boolean {
  for (const ch of s) if (isDevanagari(ch)) return true;
  return false;
}

/** ड़ written as one letter becomes letter + dot below; Odia letters are left as they are. */
const splitDots = (s: string): string => s.replace(/[\u0929\u0931\u0934\u0958-\u095f]/g, (c) => c.normalize('NFD'));

/**
 * Transliterate a single Devanagari run into Odia script.
 * Non-Devanagari characters (English, Odia, digits, punctuation) pass through.
 */
export function devanagariToOdia(input: string): string {
  if (!input || !containsDevanagari(input)) return input;

  let out = '';
  // ड़ and ढ़ may come as one letter or as letter + dot below: read both the same
  const chars = Array.from(splitDots(input));

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    // Sacred Pranava Om symbol
    if (ch === 'ॐ') { out += 'ଓଁ'; continue; }

    // Vowels
    if (VOWELS[ch]) { out += VOWELS[ch]; continue; }

    // Matras (dependent vowel signs)
    if (MATRAS[ch]) { out += MATRAS[ch]; continue; }

    // Virama (halant)
    if (ch === VIRAMA) { out += ODIA_VIRAMA; continue; }

    // Anusvara / chandrabindu / visarga / avagraha / nukta
    if (ch === 'ं') { out += 'ଂ'; continue; }
    if (ch === 'ँ') { out += 'ଁ'; continue; }
    if (ch === 'ः') { out += 'ଃ'; continue; }
    if (ch === 'ऽ') { out += 'ଽ'; continue; }
    if (ch === '़') { out += ODIA_NUKTA; continue; }

    // Devanagari digits → Odia digits
    const d = ch.charCodeAt(0);
    if (d >= 0x0966 && d <= 0x096f) {
      out += String.fromCharCode(0x0b66 + (d - 0x0966));
      continue;
    }

    // य (ya): at word-start (or after a space) it is the base
    // letter ଯ (U+0B2F, e.g. योग→ଯୋଗ); mid-word — after a vowel (आयु→ଆୟୁ), consonant, matra,
    // virama or anusvara — it is the ya-phala ୟ (U+0B5F, e.g. अध्याय→ଅଧ୍ୟାୟ,
    // सूर्य→ସୂର୍ଯ୍ୟ). Mirrors the convention used across or.json.
    if (ch === 'य') {
      const prev = i > 0 ? chars[i - 1] : '';
      const midWord =
        !!prev &&
        (!!CONSONANTS[prev] || !!VOWELS[prev] || prev === 'व' || prev === 'ऽ' || !!MATRAS[prev] || prev === VIRAMA ||
          prev === 'ं' || prev === 'ँ' || prev === 'ः' || prev === '़');
      // After र the Odia spelling is ର୍ଯ୍ୟ (ସୂର୍ଯ୍ୟ, କାର୍ଯ୍ୟ), but ତ୍ର୍ୟ, ଦ୍ର୍ୟ
      if (/(^|[^୍])ର୍$/.test(out)) out += 'ଯ' + ODIA_VIRAMA + 'ୟ';
      else out += midWord ? 'ୟ' : 'ଯ';
      continue;
    }

    // व (va): after a virama (conjunct) it is the "wa" ୱ, otherwise it is ବ; after र too (ସର୍ବ, ପୂର୍ବ).
    if (ch === 'व') {
      out += out.endsWith(ODIA_VIRAMA) && !out.endsWith('ର' + ODIA_VIRAMA) ? 'ୱ' : 'ବ';
      continue;
    }

    // Consonants
    if (CONSONANTS[ch]) { out += CONSONANTS[ch]; continue; }

    // Danda / double danda → Odia punctuation
    if (ch === '।') { out += '।'; continue; }
    if (ch === '॥') { out += '॥'; continue; }

    // Anything else (Latin, Odia, spaces, punctuation) passes through unchanged
    out += ch;
  }

  return out;
}

/** Before a letter of a row the dot is written as the nasal of that row: चंद्राय → चन्द्राय, मंगल → मङ्गल. */
const ROW_NASAL: readonly (readonly [string, string])[] = [['कखगघ', 'ङ'], ['चछजझ', 'ञ'], ['टठडढ', 'ण'], ['तथदध', 'न'], ['पफबभ', 'म']];
/** A root that begins with ल keeps ଲ inside a longer word (ଶିବଲିଙ୍ଗ, ତ୍ରିଲୋକ); पुलक too (not विपुल). Every other single ल between vowels is ଳ. */
const KEEPS_L = /^(?:लि(?:ङ्|ं)ग|लील|लोक|लोच|लेप|लेख|लक्ष्म|लक्षण|लाट|लभ(?!द्र|ै|ा)|लब्ध|लाभ(?!र)|लसत|लोभ|लम्ब|ललि|लग्न|लारे)/;
/** A root that begins with य keeps ଯ inside a longer word (ସୁଯଜ୍ଞ, ପ୍ରଯୁକ୍ତ). */
const KEEPS_Y = /^(?:यज्ञ|युक्त|युग|योनि|योग|यजन्त|यजत्र|यन्त्र|यात्रा|यथा)/;

/**
 * Sanskrit written in Odia letters as Odia books print it (mantras, stotras):
 *   ସୂର୍ଯ୍ୟ, ସର୍ବ, ମୂର୍ତ୍ତି, ଅର୍ଦ୍ଧ, ବର୍ଣ୍ଣ · ଳ for a single ल between vowels · ଡ଼, ଢ଼ between vowels · nasal of the row for the dot.
 * Names and everyday words use devanagariToOdia, because there ଲ or ଳ is the person's own choice.
 */
export function sanskritToOdia(input: string): string {
  if (!input || !containsDevanagari(input)) return input;
  const word = splitDots(input)
    .replace(/(^|[^ऀ-ॿ])(सं)(?=क्र|क्ष|ख्य|कल्प|ग्र|घ)/g, '$1स\u0b02')
    .replace(/ं(?!ब्र)([क-घच-झट-ढत-धप-भ])/g, (_, c: string) => (ROW_NASAL.find(([row]) => row.includes(c))?.[1] ?? '') + VIRAMA + c)
    // doubled after र, but not where a word was joined to ध्यान, धृत …
    .replace(/र्त(?!्[तम])/g, 'र्त्त')
    .replace(/र्ण(?!्ण)/g, 'र्ण्ण')
    .replace(/([^िु])र्ध/g, '$1र्द्ध');
  const letter = /[ऀ-ःअ-ऽा-ौ]/;
  let marked = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const prev = word[i - 1] ?? '';
    const next = word[i + 1] ?? '';
    const inside = letter.test(prev) && prev !== 'ऽ';
    const between = inside && !'ंः'.includes(prev) && next !== VIRAMA;
    const rest = /^[ऀ-ॿ]*/.exec(word.slice(i))![0];
    // ଶୁକ୍ଳ, ଶ୍ଳୋକ, ଗ୍ଳାନି, କଳ୍ପ, but କ୍ଲୀଂ
    if (ch === 'ल' && ((/[कगशपम]्$/.test(word.slice(0, i)) && !/^लीं/.test(rest)) || /^ल्[पक]/.test(rest))) marked += 'ळ';
    else if (ch === 'ल' && between && (/मृणा$/.test(word.slice(0, i)) || !KEEPS_L.test(rest)) && !(rest.startsWith('लक') && /(^|[^ि])पु$/.test(word.slice(0, i)))) marked += 'ळ';
    else if ((ch === 'ड' || ch === 'ढ') && between && next !== '़') marked += ch + '़';
    // ଯ: marked with the Odia letter itself, which passes through unchanged
    else if (ch === 'य' && ((inside && ('ंः'.includes(prev) || (KEEPS_Y.test(rest) && !(rest.startsWith('योग') && /(प्र|वि)$/.test(word.slice(0, i)))))) || /िर्$/.test(word.slice(0, i)))) marked += 'ଯ';
    // a joined व with ृ is not readable as ୱୃ
    else if (ch === 'व' && prev === VIRAMA && next === 'ृ') marked += '\u200cବ';
    else marked += ch;
  }
  return devanagariToOdia(marked);
}

/**
 * Convenience: transliterate only when Odia is the active language, otherwise
 * return the string untouched. Used as a render-time safety net.
 */
export function toOdiaScript(text: string, language: 'en' | 'hi' | 'or'): string {
  if (language !== 'or') return text;
  return sanskritToOdia(text);
}
