// ============================================================================
//  HOW LONG, AND AT WHAT AGE
//  The dasha running at the birth may have only days left. "0 years" and "age 0–0" say
//  nothing then, so short spans are written in months or days.
// ============================================================================
type Lang = 'or' | 'hi' | 'en';

const DAY = 86400000;
const YEAR = 365.2425 * DAY;
const pick = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);

/** "7 years", "5.4 years", "8 months", "4 days". Latin digits: the caller turns them into its own. */
export function spanText(ms: number, lang: Lang): string {
  const days = Math.max(1, Math.round(ms / DAY));
  const years = Math.round((ms / YEAR) * 10) / 10;
  if (years >= 1) return `${years} ${pick(lang, 'ବର୍ଷ', 'वर्ष', years === 1 ? 'year' : 'years')}`;
  if (days >= 60) return `${Math.round(days / 30.44)} ${pick(lang, 'ମାସ', 'महीने', 'months')}`;
  return `${days} ${pick(lang, 'ଦିନ', 'दिन', days === 1 ? 'day' : 'days')}`;
}

export const ageOn = (birthMs: number, at: number): number => Math.max(0, Math.floor((at - birthMs) / YEAR + 1e-6));

/** "age 7–27"; when it all ends before the first birthday: "the first 4 days". */
export function ageSpanText(birthMs: number, from: number, to: number, lang: Lang): string {
  const a = ageOn(birthMs, from);
  const b = ageOn(birthMs, to);
  if (b === 0) return `${pick(lang, 'ଜନ୍ମ ପରର ପ୍ରଥମ', 'जन्म के बाद पहले', 'the first')} ${spanText(to - Math.max(from, birthMs), lang)}`;
  return `${pick(lang, 'ବୟସ', 'उम्र', 'age')} ${a}–${b}`;
}
