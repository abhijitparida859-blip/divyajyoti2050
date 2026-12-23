// Head of a chapter of the Kundali book in the "Chitrit Patrika" look. It has its own file because the pictures of
// the book (KundaliPdfArt.tsx) use it and the cover (KundaliPdfPatrika.tsx) uses those: no file may wait for itself.
import React from 'react';
import { PAINT, PaintedVine } from './PaintArt';

export type PatrikaTheme = 'sindoor_gold' | 'kashi_saffron' | 'royal_indigo' | 'ivory_maroon';

/** Line colour of the painting for each colour of the book. */
export const PATRIKA_LINE: Record<PatrikaTheme, string> = { sindoor_gold: '#9c1c14', kashi_saffron: '#b3440f', royal_indigo: '#2d2a87', ivory_maroon: '#7f1d1d' };

/** Head of a chapter on painted paper: flowers at the right, the graha in a ring at the left. */
export const PatrikaHead: React.FC<{ theme: PatrikaTheme; pic: React.ReactNode; no: string; name: string; heading?: string }> = ({ theme, pic, no, name, heading }) => {
  const line = PATRIKA_LINE[theme];
  return (
    <div className="book-head-art" data-book-head={heading} style={{ position: 'relative', display: 'flex', alignItems: 'center', minHeight: 42, marginBottom: 8, padding: '4px 112px 5px 62px', border: `2px solid ${line}`, borderRadius: 3, background: '#fdf3d9', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 2.5, right: 2.5, top: 2.5, bottom: 2.5, border: `1px solid ${PAINT.gold}` }} />
      <div style={{ position: 'absolute', right: 12, top: '50%', marginTop: -8 }}>
        <PaintedVine width={94} style={{ width: 94, height: 22, display: 'block', marginTop: -3 }} />
      </div>
      <div style={{ position: 'absolute', left: 12, top: '50%', marginTop: -18, width: 36, height: 36, borderRadius: 18, border: `2px solid ${line}`, background: '#fffaf0', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {pic}
      </div>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        {no && <div style={{ fontSize: 9, lineHeight: 1.3, fontWeight: 800, color: PAINT.green }}>{no}</div>}
        <div style={{ fontSize: no ? 13.2 : 13.8, lineHeight: 1.32, fontWeight: 900, color: line, overflowWrap: 'anywhere' }}>{name}</div>
      </div>
    </div>
  );
};
