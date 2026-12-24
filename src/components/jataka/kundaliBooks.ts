// The four Kundali books, named once for the print card and for the row above the open book.
import type { BookChoice } from '../book/BookPicker';
import type { PrintMode } from './PrintControls';

type Lang = 'or' | 'hi' | 'en';

export const KUNDALI_BOOK_IDS: readonly PrintMode[] = ['short', 'full', 'year', 'maha'];

export const KUNDALI_BOOK_NAME: Record<PrintMode, Record<Lang, string>> = {
  short: { or: 'ସଂକ୍ଷିପ୍ତ', hi: 'संक्षिप्त', en: 'Short' },
  full: { or: 'ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ', hi: 'संपूर्ण जीवन', en: 'Full Life' },
  year: { or: 'ବର୍ଷ', hi: 'वर्ष', en: 'Year' },
  maha: { or: 'ମହା ଗ୍ରନ୍ଥ', hi: 'महा ग्रंथ', en: 'Great Book' },
};

/** Years a year book can be made for. */
export function kundaliBookYears(birthYear: number): number[] {
  const from = Math.min(1900, birthYear || 1990);
  return Array.from({ length: 2150 - from + 1 }, (_, i) => from + i);
}

export function kundaliBookChoices(o: {
  language: Lang;
  num: (v: number) => string;
  year: number;
  birthYear: number;
  onYear: (year: number) => void;
}): BookChoice[] {
  const L = (or: string, hi: string, en: string) => (o.language === 'or' ? or : o.language === 'hi' ? hi : en);
  const sub: Record<PrintMode, string> = {
    short: L(`${o.num(6)} ପୃଷ୍ଠା`, `${o.num(6)} पृष्ठ`, '6 pages'),
    full: L(`${o.num(18)} ଅଧ୍ୟାୟ`, `${o.num(18)} अध्याय`, '18 chapters'),
    year: o.num(o.year),
    maha: L(`${o.num(38)} ପୃଷ୍ଠା`, `${o.num(38)} पृष्ठ`, '38 pages'),
  };
  return KUNDALI_BOOK_IDS.map((id) => ({
    id,
    label: KUNDALI_BOOK_NAME[id][o.language],
    sub: sub[id],
    more:
      id === 'year'
        ? { label: L('ବର୍ଷ ବାଛନ୍ତୁ', 'वर्ष चुनें', 'Select year'), value: o.year, options: kundaliBookYears(o.birthYear), text: o.num, onPick: o.onYear }
        : undefined,
  }));
}
