// "2 Kundalis · 1 couple": what is kept, in plain counts, the same words in Backup and on the account page.
import { localDigits } from '../../core/daily/dailyCommon';
import type { Language } from '../../localization/i18n';

type Word = { or: string; hi: string; en: string; one: string };

/** In the order of `Counts` (core/backup/backupData.ts). */
const COUNT_NAME: readonly Word[] = [
  { or: 'କୁଣ୍ଡଳୀ', hi: 'कुण्डली', en: 'Kundalis', one: 'Kundali' },
  { or: 'ଯୋଡ଼ି', hi: 'जोड़ी', en: 'couples', one: 'couple' },
  { or: 'ହାତ ପଢ଼ା', hi: 'हस्तरेखा', en: 'palm readings', one: 'palm reading' },
  { or: 'ପରିବାର ତିଥି', hi: 'परिवार की तिथियाँ', en: 'family dates', one: 'family date' },
  { or: 'କାମ', hi: 'काम', en: 'tasks', one: 'task' },
];
const PHOTOS: Word = { or: 'ଫଟୋ', hi: 'फ़ोटो', en: 'photos', one: 'photo' };

export function countText(lang: Language, counts: readonly number[], photos = 0): string {
  const word = (v: number, w: Word) => (v > 0 ? `${localDigits(lang, v)} ${lang === 'en' && v === 1 ? w.one : lang === 'hi' && v === 1 && w === COUNT_NAME[3] ? 'परिवार की तिथि' : w[lang]}` : '');
  return [...counts.map((v, i) => word(v, COUNT_NAME[i])), word(photos, PHOTOS)].filter(Boolean).join(' · ');
}
