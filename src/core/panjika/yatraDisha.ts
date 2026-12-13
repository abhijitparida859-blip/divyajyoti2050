// ============================================================================
//  YATRA DISHA — which directions suit travel on a given day
//  • Dishashool: one direction to avoid, decided by the weekday.
//  • Yogini Vasa: the direction of the Yogini, decided by the Tithi
//    (1/9 East, 2/10 North, 3/11 South-East, 4/12 South-West, 5/13 South, 6/14 West,
//    7/Purnima North-West, 8/Amavasya North-East). Left of or behind the traveller is
//    good, in front or to the right is avoided ("yogini sukhada vame prishthe …").
//    The Tithi table was checked against several published Yatra Muhurta pages (Dec 2026).
//  The texts name only front / right / back / left. For the four in-between angles we call a
//  direction "avoid" when both neighbours are bad, "good" when both are good, else "medium".
// ============================================================================

/** 0 = North, then clockwise in steps of 45°. */
export type DishaIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type DishaVerdict = 'good' | 'medium' | 'avoid';
export type YoginiSide = 'front' | 'front-right' | 'right' | 'back-right' | 'back' | 'back-left' | 'left' | 'front-left';

export interface DishaMeta {
  label: { or: string; hi: string; en: string };
  /** One short mark for the wheel. */
  short: { or: string; hi: string; en: string };
  /** Guardian deity of the direction (Ashta Dikpala). */
  lord: { or: string; hi: string; en: string };
}

export const DISHAS: readonly DishaMeta[] = [
  { label: { or: 'ଉତ୍ତର', hi: 'उत्तर', en: 'North' }, short: { or: 'ଉ', hi: 'उ', en: 'N' }, lord: { or: 'କୁବେର', hi: 'कुबेर', en: 'Kubera' } },
  { label: { or: 'ଐଶାନ୍ୟ', hi: 'ईशान', en: 'North-East' }, short: { or: 'ଐ', hi: 'ई', en: 'NE' }, lord: { or: 'ଈଶାନ (ଶିବ)', hi: 'ईशान (शिव)', en: 'Ishana (Shiva)' } },
  { label: { or: 'ପୂର୍ବ', hi: 'पूर्व', en: 'East' }, short: { or: 'ପୂ', hi: 'पू', en: 'E' }, lord: { or: 'ଇନ୍ଦ୍ର', hi: 'इंद्र', en: 'Indra' } },
  { label: { or: 'ଆଗ୍ନେୟ', hi: 'आग्नेय', en: 'South-East' }, short: { or: 'ଆ', hi: 'आ', en: 'SE' }, lord: { or: 'ଅଗ୍ନି', hi: 'अग्नि', en: 'Agni' } },
  { label: { or: 'ଦକ୍ଷିଣ', hi: 'दक्षिण', en: 'South' }, short: { or: 'ଦ', hi: 'द', en: 'S' }, lord: { or: 'ଯମ', hi: 'यम', en: 'Yama' } },
  { label: { or: 'ନୈଋତ', hi: 'नैऋत्य', en: 'South-West' }, short: { or: 'ନୈ', hi: 'नै', en: 'SW' }, lord: { or: 'ନିର୍ଋତି', hi: 'निर्ऋति', en: 'Nirriti' } },
  { label: { or: 'ପଶ୍ଚିମ', hi: 'पश्चिम', en: 'West' }, short: { or: 'ପ', hi: 'प', en: 'W' }, lord: { or: 'ବରୁଣ', hi: 'वरुण', en: 'Varuna' } },
  { label: { or: 'ବାୟବ୍ୟ', hi: 'वायव्य', en: 'North-West' }, short: { or: 'ବା', hi: 'वा', en: 'NW' }, lord: { or: 'ବାୟୁ', hi: 'वायु', en: 'Vayu' } },
];

/** Sunday … Saturday (same rule as DIGASHULA_DATA in odia_calendar_engine.ts). */
const DISHASHOOL_BY_WEEKDAY: readonly DishaIndex[] = [6, 2, 0, 0, 4, 6, 2];

/** Tithi step in the paksha 1…8 (9…14 repeat 1…6; Purnima = 7, Amavasya = 8). */
const YOGINI_BY_STEP: readonly DishaIndex[] = [2, 0, 3, 5, 4, 6, 7, 1];

export function dishashoolDirection(weekday: number): DishaIndex {
  return DISHASHOOL_BY_WEEKDAY[((weekday % 7) + 7) % 7];
}

/** `tithiNumber` 1…30 (15 = Purnima, 30 = Amavasya). */
export function yoginiDirection(tithiNumber: number): DishaIndex {
  const n = ((((tithiNumber - 1) % 30) + 30) % 30) + 1;
  if (n === 30) return YOGINI_BY_STEP[7];
  const step = ((n - 1) % 15) + 1;
  return YOGINI_BY_STEP[(step - 1) % 8];
}

const SIDES: readonly YoginiSide[] = ['front', 'front-right', 'right', 'back-right', 'back', 'back-left', 'left', 'front-left'];
const SIDE_VERDICT: Record<YoginiSide, DishaVerdict> = {
  front: 'avoid',
  'front-right': 'avoid',
  right: 'avoid',
  'back-right': 'medium',
  back: 'good',
  'back-left': 'good',
  left: 'good',
  'front-left': 'medium',
};

/** Where the Yogini stands for somebody facing `travel`. */
export function yoginiSide(travel: number, yogini: number): YoginiSide {
  return SIDES[(((yogini - travel) % 8) + 8) % 8];
}

export interface DishaResult {
  index: DishaIndex;
  verdict: DishaVerdict;
  isDishashool: boolean;
  hasYogini: boolean;
  side: YoginiSide;
}

export function computeYatraDisha(weekday: number, tithiNumber: number): {
  dishashool: DishaIndex;
  yogini: DishaIndex;
  directions: DishaResult[];
} {
  const dishashool = dishashoolDirection(weekday);
  const yogini = yoginiDirection(tithiNumber);
  const directions = DISHAS.map((_, i) => {
    const side = yoginiSide(i, yogini);
    const isDishashool = i === dishashool;
    return {
      index: i as DishaIndex,
      side,
      isDishashool,
      hasYogini: i === yogini,
      verdict: isDishashool ? ('avoid' as const) : SIDE_VERDICT[side],
    };
  });
  return { dishashool, yogini, directions };
}
