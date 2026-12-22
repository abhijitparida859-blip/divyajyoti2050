// Short names used inside the pictures of the Kundali looks (the full ones do not fit on a wheel).
import type { PlanetName } from '../../../types/jataka';
import type { KundaliLook } from '../../../core/jataka/kundaliLook';

export type Lang = 'or' | 'hi' | 'en';
export const lang3 = (l: string): Lang => (l === 'or' || l === 'hi' ? l : 'en');
export const say = (l: Lang, or: string, hi: string, en: string): string => (l === 'or' ? or : l === 'hi' ? hi : en);

export const SIGN_NAME: Record<Lang, readonly string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
};

export const GRAHA_NAME: Record<Lang, Record<PlanetName, string>> = {
  or: { Surya: 'ସୂର୍ଯ୍ୟ', Chandra: 'ଚନ୍ଦ୍ର', Mangala: 'ମଙ୍ଗଳ', Budha: 'ବୁଧ', Guru: 'ଗୁରୁ', Shukra: 'ଶୁକ୍ର', Shani: 'ଶନି', Rahu: 'ରାହୁ', Ketu: 'କେତୁ' },
  hi: { Surya: 'सूर्य', Chandra: 'चंद्र', Mangala: 'मंगल', Budha: 'बुध', Guru: 'गुरु', Shukra: 'शुक्र', Shani: 'शनि', Rahu: 'राहु', Ketu: 'केतु' },
  en: { Surya: 'Sun', Chandra: 'Moon', Mangala: 'Mars', Budha: 'Mercury', Guru: 'Jupiter', Shukra: 'Venus', Shani: 'Saturn', Rahu: 'Rahu', Ketu: 'Ketu' },
};

/** Letters that stand on the line (vowel signs do not make a word wider). */
export const letters = (text: string): number => Array.from(text.replace(/[\u0300-\u036f\u0900-\u0903\u093a-\u094f\u0b01-\u0b03\u0b3c-\u0b57]/g, '')).length;
/** Rough width of a name at a font size, for the layout of the wheel. */
export const nameWidth = (text: string, size: number): number => letters(text) * size * 0.68 + 4;

export const LOOK_NAME: Record<KundaliLook, Record<Lang, string>> = {
  aakash: { or: 'ଜନ୍ମର ଆକାଶ', hi: 'जन्म का आकाश', en: 'Birth sky' },
  ratna: { or: 'ରତ୍ନ ମଣ୍ଡଳ', hi: 'रत्न मंडल', en: 'Gem mandala' },
  patrika: { or: 'ଚିତ୍ରିତ ପତ୍ରିକା', hi: 'चित्रित पत्रिका', en: 'Painted patrika' },
};

const MONTHS: Record<Lang, readonly string[]> = {
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सित', 'अक्टू', 'नव', 'दिस'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
/** "9 जून 2026" in Indian time. */
export function dayText(ms: number, l: Lang, num: (n: number | string) => string): string {
  const d = new Date(ms + 5.5 * 3600_000);
  return `${num(d.getUTCDate())} ${MONTHS[l][d.getUTCMonth()]} ${num(d.getUTCFullYear())}`;
}
export const monthName = (month: number, l: Lang): string => MONTHS[l][month];
export const yearOf = (ms: number): number => new Date(ms + 5.5 * 3600_000).getUTCFullYear();
