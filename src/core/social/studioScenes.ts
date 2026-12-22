// Which painted scene Shubh Sandesh starts with: one that fits the greeting or the festival and
// the user's own state (Puri's temple is not the morning of every state). The user can pick any other.
import { sceneAllowedIn, sceneForFestival, sceneForState } from '../ui/regionalScenes';
import type { DailyGreetingId, ScenicLandscapeKind } from './scenicFramesCatalog';
import { PHOTO_SCENIC_FRAMES, type ScenicFrameMeta } from './scenicFramesCatalog';
import { isSolemnDay } from './posterContent';
import type { PosterLayoutId } from './posterLayouts';
import type { VideoStyleId } from './videoStyles';
import type { WishOccasionId } from './royalWishCatalog';

/** The first scene that belongs in this state. */
const firstAllowed = (list: ScenicLandscapeKind[], stateEn: string): ScenicLandscapeKind =>
  list.find((k) => sceneAllowedIn(k, stateEn)) ?? list[list.length - 1];

const GREETING_SCENES: Record<DailyGreetingId, ScenicLandscapeKind[]> = {
  morning: ['puri_sunrise', 'lotus_pond'],
  afternoon: ['konark_beach', 'bamboo_birds'],
  evening: ['varanasi_ghat', 'tulsi_chaura'],
  night: ['moonlit_jasmine'],
};

export function greetingScene(id: DailyGreetingId, stateEn: string): ScenicLandscapeKind {
  return firstAllowed(GREETING_SCENES[id], stateEn);
}

/** For festivals without a scene of their own: by the kind of day, then the state's month, then in turn. */
const BY_KIND: ReadonlyArray<[RegExp, ScenicLandscapeKind[]]> = [
  [/manabasa|lakshmi|laxmi/, ['kalash_aarti']],
  [/ekadashi|vishnu|satyanarayan|gita jayanti|margashira/, ['tulsi_chaura']],
  [/amavasya|shraddha|mahalaya|pitru|eclipse/, ['marble_reflection', 'cosmic_nakshatra']],
  [/purnima|poornima/, ['sharad_cranes']],
  [/shiva|pradosh/, ['himalayan_dawn']],
  [/christmas|new year|guru nanak|gurpurab/, ['cosmic_nakshatra']],
  [/karwa|chauth|teej|savitri/, ['moonlit_jasmine']],
];
const IN_TURN: ScenicLandscapeKind[] = ['kalash_aarti', 'lotus_pond', 'marigold_arch', 'hibiscus_temple', 'peacock_garden', 'parijat_blossom'];

export function festivalScene(nameEn: string, stateEn: string, month: number): ScenicLandscapeKind {
  const own = sceneForFestival(nameEn, stateEn);
  if (own) return own;
  const n = nameEn.toLowerCase();
  for (const [re, kinds] of BY_KIND) if (re.test(n)) return firstAllowed(kinds, stateEn);
  const local = sceneForState(month, stateEn);
  if (local) return local;
  let h = 0;
  for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return IN_TURN[h % IN_TURN.length];
}

/** The photo frame of a scene (`photo_…`); the video frame has the same ending. */
export function frameOfScene(kind: ScenicLandscapeKind): ScenicFrameMeta {
  return PHOTO_SCENIC_FRAMES.find((f) => f.sceneKind === kind) ?? PHOTO_SCENIC_FRAMES[0];
}

/** A quiet card: remembrance, or a festival day kept without joy. */
export const isQuietCard = (occasion: WishOccasionId, festivalNameEn: string): boolean =>
  occasion === 'shraddhanjali' || (occasion === 'festival' && Boolean(festivalNameEn) && isSolemnDay(festivalNameEn));

/** Designs with garlands, a shop front or party colours are not offered for a quiet card. */
const NOT_QUIET_LAYOUTS: PosterLayoutId[] = ['festive', 'shop', 'toran'];
const NOT_QUIET_VIDEOS: VideoStyleId[] = ['patang', 'pushpdwar', 'petals'];
export const layoutFits = (id: PosterLayoutId, quiet: boolean) => !quiet || !NOT_QUIET_LAYOUTS.includes(id);
export const videoStyleFits = (id: VideoStyleId, quiet: boolean) => !quiet || !NOT_QUIET_VIDEOS.includes(id);
