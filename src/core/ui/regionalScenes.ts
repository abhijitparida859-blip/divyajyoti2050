// Which app-drawn scene (core/social/sceneArt.ts) a calendar page shows: one that fits the festival,
// else one that fits the user's state and the season. All pictures are painted by the app itself,
// so nothing is downloaded and nothing belongs to anyone else. Scenes that show a real place
// (Puri, Konark, Chilika, Varanasi, the Taj) are used only for that place's state or festival.
import type { ScenicLandscapeKind } from '../social/scenicFramesCatalog';

/** Festival words (English name, lower case) → scene. First match wins. */
/** `true` in the third place: the festival belongs to that place, so its picture fits in every state. */
const FESTIVAL_SCENES: ReadonlyArray<[RegExp, ScenicLandscapeKind, boolean?]> = [
  [/rath|ratha|snana purnima|bahuda|suna besha|niladri/, 'puri_sunrise', true],
  [/boita|kartika purnima|kartik purnima/, 'chilika_swans'],
  [/dev deepawali|ganga dussehra|ganga snan/, 'varanasi_ghat'],
  [/diwali|deepavali|dipavali|dhanteras|lakshmi puja|kali puja/, 'kalash_aarti'],
  [/janmashtami|janmastami|govardhan|radhashtami|jhulan/, 'bansuri_plume'],
  [/durga|navaratri|navratri|dussehra|vijaya|dasara|dashami puja/, 'hibiscus_temple'],
  [/sharad purnima|kumar purnima|kojagari|lakshmi purnima/, 'sharad_cranes'],
  [/shivaratri|maha shivratri|mahashivaratri/, 'himalayan_dawn'],
  [/ganesh|vinayak/, 'marigold_arch'],
  [/holi|dol purnima|dola|basant|vasant panchami|saraswati/, 'sunflower_meadow'],
  [/makar|pongal|lohri|bihu|uttarayan|sankranti/, 'sunflower_meadow'],
  [/tulsi|tulasi|prabodhini|dev uthani/, 'tulsi_chaura'],
  [/raja|raja parba|teej|hariyali/, 'peacock_garden'],
  [/onam|vishu|ugadi|gudi padwa|puthandu/, 'lotus_pond'],
  [/ram navami|rama navami|hanuman/, 'marigold_arch'],
];

/** Scenes of the user's own state, by month (0 = January). Missing months use the season list. */
const STATE_SCENES: Record<string, Partial<Record<number, ScenicLandscapeKind>>> = {
  Odisha: { 0: 'konark_beach', 1: 'chilika_swans', 5: 'puri_sunrise', 6: 'puri_sunrise', 10: 'chilika_swans' },
  'Uttar Pradesh': { 0: 'varanasi_ghat', 5: 'marble_reflection', 10: 'varanasi_ghat' },
  Bihar: { 10: 'varanasi_ghat' },
  Rajasthan: { 0: 'rose_jharokha', 2: 'rose_jharokha', 9: 'rose_jharokha' },
  Gujarat: { 0: 'marigold_arch', 9: 'marigold_arch' },
  Punjab: { 0: 'sunflower_meadow', 3: 'sunflower_meadow' },
  Haryana: { 3: 'sunflower_meadow' },
  'Himachal Pradesh': { 0: 'himalayan_dawn', 4: 'himalayan_dawn', 5: 'himalayan_dawn' },
  Uttarakhand: { 0: 'himalayan_dawn', 4: 'himalayan_dawn', 5: 'himalayan_dawn' },
  'Jammu and Kashmir': { 0: 'himalayan_dawn', 4: 'himalayan_dawn' },
  Ladakh: { 0: 'himalayan_dawn', 4: 'himalayan_dawn', 5: 'himalayan_dawn' },
  Sikkim: { 0: 'himalayan_dawn', 4: 'himalayan_dawn' },
  Assam: { 0: 'bamboo_birds', 3: 'bamboo_birds' },
  Meghalaya: { 5: 'bamboo_birds' },
  'Arunachal Pradesh': { 0: 'himalayan_dawn', 5: 'bamboo_birds' },
  'West Bengal': { 8: 'hibiscus_temple', 9: 'hibiscus_temple' },
  Tripura: { 9: 'hibiscus_temple' },
  Kerala: { 3: 'lotus_pond', 7: 'lotus_pond', 8: 'lotus_pond' },
  'Tamil Nadu': { 0: 'kalash_aarti', 3: 'lotus_pond' },
  Karnataka: { 9: 'peacock_garden' },
  Maharashtra: { 7: 'marigold_arch', 8: 'marigold_arch' },
  Goa: { 0: 'lotus_pond' },
};

/** Scenes of a real place: only for their own state, unless a festival of that place asks for them. */
const PLACE_SCENES: Partial<Record<ScenicLandscapeKind, string[]>> = {
  puri_sunrise: ['Odisha'],
  konark_beach: ['Odisha'],
  chilika_swans: ['Odisha'],
  varanasi_ghat: ['Uttar Pradesh', 'Bihar'],
  marble_reflection: ['Uttar Pradesh'],
};

export function isPlaceScene(kind: ScenicLandscapeKind): boolean {
  return Boolean(PLACE_SCENES[kind]);
}

/** Scene that fits a festival (by its English name), or null. */
export function sceneForFestival(nameEn: string | undefined, stateEn: string): ScenicLandscapeKind | null {
  if (!nameEn) return null;
  const n = nameEn.toLowerCase();
  for (const [re, kind, anywhere] of FESTIVAL_SCENES) {
    if (!re.test(n)) continue;
    if (!anywhere && !sceneAllowedIn(kind, stateEn)) continue;
    return kind;
  }
  return null;
}

/** The state's own scene for a month, or null when the state has none for it. */
export function sceneForState(month: number, stateEn: string): ScenicLandscapeKind | null {
  return STATE_SCENES[stateEn]?.[month] ?? null;
}

/** A place scene may be shown here only in its own state. */
export function sceneAllowedIn(kind: ScenicLandscapeKind, stateEn: string): boolean {
  const states = PLACE_SCENES[kind];
  return !states || states.includes(stateEn);
}
