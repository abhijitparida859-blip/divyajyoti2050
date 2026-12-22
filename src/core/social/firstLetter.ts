/** First letter of a name as the reader sees it (keeps Odia/Devanagari
 *  vowel signs and conjuncts together, e.g. "श्री" → "श्री", not "श"). */
export function firstLetter(name: string): string {
  const chars = Array.from((name || '').trim());
  if (!chars.length) return '';
  let out = chars[0];
  let i = 1;
  while (i < chars.length && /[\p{M}‌‍]/u.test(chars[i])) {
    const mark = chars[i];
    out += mark;
    i += 1;
    // A virama joins the next consonant into the same letter (क्ष, श्री, ଶ୍ରୀ).
    if (/[्্੍્୍்్್്]/.test(mark) && i < chars.length) {
      out += chars[i];
      i += 1;
    }
  }
  return out;
}
