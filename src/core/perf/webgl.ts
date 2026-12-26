// ============================================================================
//  3D SCENES THAT ARE KIND TO THE PHONE
//  • releaseGl    gives the graphics memory back soon after a page is left. `renderer.dispose()` alone
//                 keeps the WebGL context until the browser cleans up some time later; an Android WebView
//                 allows only a few at a time and then takes one away from a scene that is still on screen.
//                 Never call forceContextLoss() while leaving a page: it waits until the graphics chip
//                 has drawn everything that was asked of it. Leaving the Palm page stood still for ten
//                 seconds on a computer without a graphics chip.
//  • sceneGapMs   how often a scene that turns by itself is drawn: about 35 times a second, about 20 on
//                 a weak phone or in "Lite". Under the finger every scene is drawn as fast as it can.
//  • fitTexture   a picture of 4096 px round a ball that is 80 px wide on the screen only fills the
//                 memory: it is made smaller while loading, never below what the screen can show.
// ============================================================================
import type * as THREE from 'three';
import { isDecorMotionCalm, loadAppearance } from '../ui/appearance';

const LOOK_AGAIN_MS = 120;
const GIVE_UP_MS = 20_000;

export function releaseGl(renderer: THREE.WebGLRenderer | null | undefined): void {
  if (!renderer) return;
  renderer.domElement.remove();
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let drawn: WebGLSync | null = null;
  try {
    renderer.dispose();
    // A mark behind the last picture: once the chip has passed it, the context can go without waiting
    drawn = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
  } catch {
    return; // the phone took it away already
  }
  const since = Date.now();
  const look = () => {
    try {
      if (gl.isContextLost()) return;
      const done = !drawn || gl.getSyncParameter(drawn, gl.SYNC_STATUS) === gl.SIGNALED;
      if (done || Date.now() - since > GIVE_UP_MS) renderer.forceContextLoss();
      else window.setTimeout(look, LOOK_AGAIN_MS);
    } catch {
      /* gone already */
    }
  };
  window.setTimeout(look, LOOK_AGAIN_MS);
}

export const isLightPhone = (): boolean => isDecorMotionCalm(loadAppearance().threeD);

export const sceneGapMs = (light = isLightPhone()): number => (light ? 1000 / 20 : 1000 / 35);

/**
 * Largest width a picture round a ball needs when the scene is `sceneWidth` CSS px wide: the Earth in the
 * middle, which one can come close to, and the small balls round it.
 */
export function textureLimit(sceneWidth: number, ball: 'centre' | 'graha', light = isLightPhone()): number {
  if (light) return ball === 'centre' ? 1024 : 512;
  const px = sceneWidth * Math.min(2.5, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  if (ball === 'graha') return px <= 1300 ? 1024 : 2048;
  return px <= 1300 ? 2048 : 4096;
}

/** Makes the picture of a loaded texture smaller when it is wider than `limit`. */
export function fitTexture(texture: THREE.Texture, limit: number): void {
  const img = texture.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!img || typeof document === 'undefined' || !(img.width > limit)) return;
  const c = document.createElement('canvas');
  c.width = limit;
  c.height = Math.max(1, Math.round((img.height * limit) / img.width));
  const x = c.getContext('2d');
  if (!x) return;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  texture.image = c;
  texture.needsUpdate = true;
}
