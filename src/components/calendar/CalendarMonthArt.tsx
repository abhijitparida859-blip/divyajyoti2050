// The small paintings at the top of a calendar page. They come in their own chunk (the scene painter
// is large) and are only pictures: the festival under each is real data of that month.
import { ScenicThumb } from '../studio/ScenicThumb';
import { PHOTO_SCENIC_FRAMES, type ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';


export default function CalendarMonthArt({ kind }: { kind: ScenicLandscapeKind }) {
  const frame = PHOTO_SCENIC_FRAMES.find((f) => f.sceneKind === kind && !f.premium) ?? PHOTO_SCENIC_FRAMES[0];
  return <ScenicThumb frame={frame} className="rounded-none" />;
}
