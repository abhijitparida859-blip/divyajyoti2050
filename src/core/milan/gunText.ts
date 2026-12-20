// ============================================================================
//  THE GUN IN WORDS, THE SAME EVERYWHERE
//  Screen, PDF, WhatsApp card and message read the score from here, so a couple whose birth time
//  is not known never sees one sure number in one place and a range in another.
// ============================================================================
import type { AdvancedMilanResult } from '../../types/milan';

type Lang = 'or' | 'hi' | 'en';
type Scored = Pick<AdvancedMilanResult, 'totalScore' | 'gunRange' | 'plainScore'>;

/** The birth time is not known and the hour of birth changes the gun. */
export const gunVaries = (r: Scored): boolean => Boolean(r.gunRange && r.gunRange.min !== r.gunRange.max);

/** "24.5", or "18–26" when it depends on the hour of birth. */
export const gunText = (r: Scored): string => (gunVaries(r) ? `${r.gunRange!.min}–${r.gunRange!.max}` : String(r.totalScore));

/** What the ring may fill: only the sure part of a range. */
export const gunSure = (r: Scored): number => (gunVaries(r) ? r.gunRange!.min : r.totalScore);

/** Stands where the verdict word would be when the gun is a range. */
export const gunVariesLabel = (language: Lang): string =>
  language === 'or' ? 'ଜନ୍ମ ସମୟ ଅନୁସାରେ' : language === 'hi' ? 'जन्म समय के हिसाब से' : 'Depends on birth time';

/**
 * Many printed tables give 0 for Bhakoot or Nadi even when the dosha is cancelled; the app gives the
 * points back. Say so, with the other number, so the two can be compared.
 */
export function plainScoreNote(r: Scored, language: Lang): string {
  if (r.plainScore === undefined || gunVaries(r)) return '';
  return language === 'or'
    ? `ଏଥିରେ ଦୋଷ ପରିହାରର ଅଙ୍କ ଅଛି। ପରିହାର ନ ଗଣିଲେ ${r.plainScore}/36।`
    : language === 'hi'
    ? `इसमें दोष के परिहार के अंक जुड़े हैं। परिहार न गिनें तो ${r.plainScore}/36।`
    : `This counts the points of a cancelled dosha. Without them it is ${r.plainScore}/36.`;
}
