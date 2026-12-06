import { useEffect, useRef } from 'react';
import type { ScenicFrameMeta } from '../../core/social/scenicFramesCatalog';
import { paintScenePanorama } from '../../core/social/sceneArt';

/** Internal size of a thumbnail picture (same 13:8 shape as the tile). */
const THUMB_W = 260;
const THUMB_H = 160;

/** A small painting of the scene itself, so every design tile looks different. */
export function ScenicThumb({ frame, className = '' }: { frame: ScenicFrameMeta; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = THUMB_W;
    canvas.height = THUMB_H;
    paintScenePanorama(ctx, { x: 0, y: 0, w: THUMB_W, h: THUMB_H }, frame, 1.8, false);
  }, [frame]);
  return (
    <canvas
      ref={ref}
      width={THUMB_W}
      height={THUMB_H}
      aria-hidden="true"
      data-testid={`scenic-thumb-${frame.sceneKind}`}
      className={`block w-full h-full rounded-xl ${className}`}
    />
  );
}
