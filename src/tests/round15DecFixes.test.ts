// Owner's three fixes of 15 Dec 2026: names in the PDF, the Panji page bottom, the Kundali 3D on phones.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { transliterateName } from '../localization/nameTransliteration';
import { clearIndicLetterSpacing } from '../core/ui/capturePage';
import {
  fitKundaliCameraDistance,
  kundaliLabelPlan,
  kundaliLabelWorldHeight,
} from '../components/jataka/Kundali3DView';

const src = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('names in Odia and Hindi', () => {
  it('writes Dr. A.P.J. Abdul Kalam the way it is printed', () => {
    const n = transliterateName('Dr. A.P.J. Abdul Kalam');
    expect(n.hi).toBe('डॉ. ए.पी.जे. अब्दुल कलाम');
    expect(n.or).toBe('ଡା. ଏ.ପି.ଜେ. ଅବଦୁଲ କଲାମ');
  });

  it('reads initials as letter names and keeps ordinary names', () => {
    expect(transliterateName('A. R. Rahman').hi).toBe('ए. आर. रहमान');
    expect(transliterateName('Ravi').hi).toBe('रवि');
    expect(transliterateName('Kavita').hi).toBe('कविता');
    expect(transliterateName('Narendra Modi').hi).toContain('मोदी');
    // An all-capital name is a name, not initials.
    const caps = transliterateName('DEEPAK KUMAR');
    expect(caps.hi).not.toContain('.');
  });
});

describe('PDF capture keeps Indic letters joined', () => {
  it('clears letter-spacing only on Odia / Hindi text', () => {
    const mk = (text: string) => {
      const el = { style: { letterSpacing: '' }, childNodes: [{ nodeType: 3, nodeValue: text }], querySelectorAll: () => [] };
      return el as unknown as HTMLElement;
    };
    const doc = { defaultView: { getComputedStyle: () => ({ letterSpacing: '2px' }) } } as unknown as Document;
    const odia = mk('ଅବଦୁଲ କଲାମ');
    clearIndicLetterSpacing(doc, odia);
    expect(odia.style.letterSpacing).toBe('0px');
    const en = mk('Abdul Kalam');
    clearIndicLetterSpacing(doc, en);
    expect(en.style.letterSpacing).toBe('');
    expect(src('src/core/ui/capturePage.ts')).toMatch(/clearIndicLetterSpacing\(doc, copy\)/);
  });
});

describe('Panji first screen has no empty band', () => {
  it('lets the first screen fill the phone height and stops the bounce', () => {
    expect(src('src/components/panjika/PanjikaView.tsx')).toMatch(/data-dj-fill=\{fillFirstScreen/);
    const css = src('src/index.css');
    expect(css).toMatch(/main\.dj-page:has\(\[data-dj-fill\]\)/);
    expect(css).toMatch(/overscroll-behavior-y: none/);
    expect(src('src/App.tsx')).toMatch(/min-h-screen min-h-dvh/);
  });
});

describe('Kundali 3D on a phone', () => {
  it('pulls the camera back on a tall canvas so the wheel fits', () => {
    const base = Math.hypot(14.5, 20.5);
    expect(fitKundaliCameraDistance(base, 330 / 416, 27)).toBeGreaterThan(base + 10);
    expect(fitKundaliCameraDistance(base, 2.5, 27)).toBe(base);
  });

  it('gives labels a readable size on screen', () => {
    expect(kundaliLabelPlan(330)).toMatchObject({ oneLine: true, px: 20 });
    expect(kundaliLabelPlan(968).oneLine).toBe(false);
    // 20 px on a 416 px canvas at distance 40 (32.3 units in view) → about 1.55 world units.
    expect(kundaliLabelWorldHeight(20, 416, 40)).toBeCloseTo(1.554, 2);
  });

  it('shows a card instead of a page error when WebGL is missing, and keeps text sharp', () => {
    const t = src('src/components/jataka/Kundali3DView.tsx');
    expect(t).toMatch(/catch \{\n\s*setGlFailed\(true\);/);
    expect(t).toMatch(/webglcontextlost/);
    expect(t).toMatch(/data-testid="kundali-3d-unavailable"/);
    expect(t).toMatch(/getSafePixelRatio\(2\.5, 2\)/);
    expect(t).toMatch(/sizeAttenuation: false/);
  });
});
