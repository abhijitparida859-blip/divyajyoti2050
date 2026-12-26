// The open book: the pages lying flat and the page that is being turned (see useBookTurn).
import React from 'react';
import { type SheetPage, flipLayout, slideLayout } from '../panjika/bookFlip';
import { isBookMotionCalm } from './BookOpening';
import type { BookTurn } from './useBookTurn';

/** Half the gap between the two pages of a spread (gap-1.5 = 0.375rem): the spine runs through it. */
const SPINE_HALF_GAP = '0.1875rem';
const FACE_STYLE: React.CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
/** Shadow the lifted page throws on the paper below (drawn from the spine outwards). */
const SHADOW_STRIP =
  'linear-gradient(to right, rgb(40 25 10 / 0.34), rgb(40 25 10 / 0.14) 10%, rgb(40 25 10 / 0) 30%)';
/** The fold of the binding near the spine. */
const GUTTER = 'linear-gradient(to right, rgb(70 45 20 / 0.16), rgb(70 45 20 / 0) 100%)';
/** Turning leaf: darker towards its free edge on the face, towards the spine on the back. */
const shadeFrom = (dark: 'left' | 'right') =>
  `linear-gradient(to ${dark}, rgb(0 0 0 / 0.05), rgb(0 0 0 / 0.3))`;

/** The binding fold on a turning page, so it matches the pages lying open. */
const LeafGutter: React.FC<{ spineOnRight: boolean }> = ({ spineOnRight }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.5rem]"
    style={spineOnRight ? { transform: 'scaleX(-1)' } : undefined}
  >
    <div className="absolute inset-y-0 left-0 w-[7%]" style={{ background: GUTTER }} />
  </div>
);

interface Props {
  turn: BookTurn;
  total: number;
  testId: string;
  /** Invisible content that gives the book its size. */
  sizer: React.ReactNode;
  /** `live` is false on the turning page: nothing on it can be tapped. */
  renderSheet: (page: SheetPage, live: boolean) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  /** Grows with an enlarged page, so the turn keeps its shape. */
  depth?: number;
}

export const BookStage: React.FC<Props> = ({ turn, total, testId, sizer, renderSheet, className = '', style, onClick, depth = 1 }) => {
  const { isSpread, viewStart, flip, bookRef, leafRef, frontShadeRef, backShadeRef, castRef, landRef, curl, slide, faceRef, flapRef, flapShadeRef, foldShadeRef } = turn;
  const columns = isSpread ? 'grid-cols-2 gap-1.5' : 'grid-cols-1';
  const sliding = flip && slide ? slideLayout(flip, total, isSpread) : null;
  const layout = flip && !slide ? flipLayout(flip, total, isSpread) : null;
  /** Weak phone or calm motion: the curl without its soft shadow and the print showing through. */
  const light = !!flip && isBookMotionCalm();
  const baseSheets: SheetPage[] = sliding ? sliding.base : layout ? layout.base : isSpread ? [viewStart, viewStart + 1 < total ? viewStart + 1 : null] : [viewStart];
  return (
    <div ref={bookRef} className={`mx-auto grid ${className}`} style={style} onClick={onClick}>
      {/* Every page, stacked invisibly in one cell: the book keeps the height of its
          tallest page, so all pages are the same size (short ones keep space at the bottom). */}
      {sizer}

      {/* Pages lying open (during a turn: the pages under the moving leaf) */}
      <div data-testid={`${testId}-view`} className={`[grid-area:1/1] grid items-stretch ${columns}`}>
        {baseSheets.map((pg, col) => {
          // Where this page meets the spine: its left edge on phones / right page, right edge on the left page.
          const spineOnRight = isSpread && col === 0;
          return (
            <div key={pg === null ? `blank-${col}` : `page-${pg}`} className="relative grid min-w-0 grid-cols-1 items-stretch">
              {renderSheet(pg, true)}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.5rem]"
                style={spineOnRight ? { transform: 'scaleX(-1)' } : undefined}
              >
                <div className="absolute inset-y-0 left-0 w-[7%]" style={{ background: GUTTER }} />
                {layout && col === layout.revealedCol && (
                  <div ref={castRef} className="absolute inset-0 opacity-0" style={{ background: SHADOW_STRIP }} />
                )}
                {layout && col === layout.landingCol && (
                  <div ref={landRef} className="absolute inset-0 opacity-0" style={{ background: SHADOW_STRIP }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* The sliding sheet: only one flat layer moves, the lightest turn there is */}
      {sliding && flip && (
        <div key={flip.id} aria-hidden="true" data-testid={`${testId}-slide`} className="pointer-events-none [grid-area:1/1] grid grid-cols-1 overflow-hidden rounded-[0.5rem]">
          <div ref={leafRef} className={`grid min-w-0 items-stretch ${columns}`} style={{ willChange: 'transform' }}>
            {sliding.moving.map((pg, col) => (
              <div key={col} className="relative grid min-w-0 grid-cols-1 items-stretch">
                {renderSheet(pg, false)}
                <LeafGutter spineOnRight={isSpread && col === 0} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* The turning leaf: a sheet with a page on each side, swinging round the spine */}
      {layout && flip && (
        <div
          key={flip.id}
          aria-hidden="true"
          data-testid={`${testId}-leaf`}
          className={`pointer-events-none [grid-area:1/1] grid items-stretch ${columns}`}
          style={{ perspective: `${Math.round((isSpread ? 2600 : 1700) * depth)}px` }}
        >
          <div
            ref={leafRef}
            className="relative grid min-w-0 grid-cols-1 items-stretch"
            style={{
              gridColumn: layout.leafCol + 1,
              gridRow: 1,
              transformStyle: curl ? 'flat' : 'preserve-3d',
              transformOrigin: layout.hingeRight
                ? `calc(100% + ${SPINE_HALF_GAP}) 50%`
                : isSpread
                  ? `-${SPINE_HALF_GAP} 50%`
                  : '0% 50%',
              willChange: 'transform',
            }}
          >
            {curl && (
              <div
                className="relative grid min-w-0 grid-cols-1 items-stretch [grid-area:1/1]"
                style={{ transformStyle: 'flat', filter: light ? undefined : 'drop-shadow(-5px 6px 9px rgb(40 25 10 / 0.38))', zIndex: 2 }}
              >
                {/* The folded-over corner: the back of the paper, mirrored across the fold. */}
                <div
                  ref={flapRef}
                  data-testid={`${testId}-flap`}
                  className="absolute inset-0 overflow-hidden rounded-[0.5rem]"
                  style={{ transformOrigin: '0 0', visibility: 'hidden', background: '#f7eedb', willChange: 'transform, clip-path' }}
                >
                  {!light && <div className="grid h-full opacity-[0.12]">{renderSheet(layout.front, false)}</div>}
                  <div ref={flapShadeRef} className="absolute inset-0" />
                </div>
              </div>
            )}
            <div ref={faceRef} className="relative grid min-w-0 grid-cols-1 items-stretch [grid-area:1/1]" style={FACE_STYLE}>
              {renderSheet(layout.front, false)}
              {curl && <div ref={foldShadeRef} className="pointer-events-none absolute inset-0" />}
              <LeafGutter spineOnRight={layout.hingeRight} />
              <div
                ref={frontShadeRef}
                className="absolute inset-0 rounded-[0.5rem] opacity-0"
                style={{ background: shadeFrom(layout.hingeRight ? 'left' : 'right') }}
              />
            </div>
            <div
              className="relative grid min-w-0 grid-cols-1 items-stretch [grid-area:1/1]"
              style={{ ...FACE_STYLE, transform: 'rotateY(180deg)' }}
            >
              {renderSheet(layout.back, false)}
              {/* Seen from behind, the spine is on the other side of this face. */}
              <LeafGutter spineOnRight={!layout.hingeRight} />
              <div
                ref={backShadeRef}
                className="absolute inset-0 rounded-[0.5rem] opacity-0"
                style={{ background: shadeFrom(layout.hingeRight ? 'left' : 'right') }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
