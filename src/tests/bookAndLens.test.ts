// The book engine, the zoom lens and the graphs of the PDFs: the parts that can be checked without a screen.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layPages, pageKeys } from '../components/book/flowPages';
import { clampZoom, fitScale, nextZoom } from '../components/book/bookZoom';
import { clampLensCentre, handleAngle, lensTransform, nextLensZoom, throughLens } from '../core/ui/zoomLens';
import { spreadOnWheel, tattvaShares } from '../components/jataka/KundaliPdfGraphs';
import { wheelAngle } from '../components/panjika/PanchangDayWheel';
import { printRowPadding } from '../components/panjika/PanchangBookPages';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';

const src = (path: string) => readFileSync(path, 'utf8');

describe('FlowBook: a list laid out on pages', () => {
  const rows = (group: string, heights: number[]) => heights.map((height, i) => ({ key: `${group}${i}`, group, height }));

  it('keeps every row once, in order, and never fills a page over its room', () => {
    const list = [...rows('a', [90, 90, 90, 90, 90]), ...rows('b', [60]), ...rows('c', [60, 60]), ...rows('d', [300, 40])];
    const pages = layPages(list, { room: 320, head: 30, gap: 6 });
    expect(pages.flatMap(pageKeys)).toEqual(list.map((r) => r.key));
    for (const p of pages) expect(p.height).toBeLessThanOrEqual(p.blocks[0].keys.length === 1 ? 336 : 320);
    // Short months share a page
    expect(pages.some((p) => p.blocks.length > 1)).toBe(true);
  });

  it('gives a row taller than the page a page of its own', () => {
    const pages = layPages(rows('a', [50, 900, 50]), { room: 300, head: 20, gap: 4 });
    expect(pages.map((p) => pageKeys(p).length)).toEqual([1, 1, 1]);
  });
});

describe('Size of a book page', () => {
  it('shows the whole page first, then larger steps, then the whole page again', () => {
    const fit = fitScale({ roomW: 340, roomH: 560, pageW: 794, pageH: 1123, across: 1, gap: 0 });
    expect(794 * fit).toBeLessThanOrEqual(340);
    expect(1123 * fit).toBeLessThanOrEqual(560);
    const a = nextZoom(1, fit);
    const b = nextZoom(a, fit);
    expect(a).toBeGreaterThan(1);
    expect(b).toBeGreaterThan(a);
    expect(nextZoom(b, fit)).toBe(1);
    expect(clampZoom(0.4)).toBe(1);
  });
});

describe('Zoom lens', () => {
  it('keeps the point under the centre in the centre', () => {
    const [, tx, ty, k] = lensTransform(120, 300, 112, 2).match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/)!.map(Number);
    expect([120 * k + tx, 300 * k + ty]).toEqual([112, 112]);
    expect(throughLens(120, 300, 120, 300, 2)).toEqual({ x: 120, y: 300 });
    expect(throughLens(160, 300, 120, 300, 2)).toEqual({ x: 140, y: 300 });
  });

  it('reaches every corner of the screen, and the red switch always stays on it', () => {
    expect(clampLensCentre(-20, 900, 360, 740)).toEqual({ x: 0, y: 740 });
    const reach = 150;
    for (const x of [0, 60, 180, 300, 360]) {
      for (const y of [0, 60, 370, 680, 740]) {
        const a = (handleAngle({ x, y, vw: 360, vh: 740, reach }) * Math.PI) / 180;
        const end = { x: x - Math.sin(a) * reach, y: y + Math.cos(a) * reach };
        expect(end.x >= 0 && end.x <= 360 && end.y >= 0 && end.y <= 740, `switch at ${x},${y}`).toBe(true);
      }
    }
  });

  it('steps 1.5 → 2 → 3 → 1.5', () => {
    expect([1.5, 2, 3].map(nextLensZoom)).toEqual([2, 3, 1.5]);
  });
});

describe('Graphs of the Kundali PDF', () => {
  it('spreads the graha names: same order, enough room, a group around 0° stays together', () => {
    for (const longitudes of [[358, 1, 3, 120, 200], [10, 11, 12, 13, 14, 15, 16, 17, 18, 250], [0, 90, 180, 270], [42]]) {
      const names = spreadOnWheel(longitudes, 19);
      const order = (a: number[]) => {
        const line = a.map((_, i) => i).sort((p, q) => a[p] - a[q]);
        const k = line.indexOf(0);
        return [...line.slice(k), ...line.slice(0, k)].join();
      };
      const turn = names.map((d) => ((d % 360) + 360) % 360);
      expect(order(turn)).toBe(order(longitudes));
      const sorted = [...turn].sort((a, b) => a - b);
      if (sorted.length > 1) sorted.forEach((d, i) => expect((sorted[(i + 1) % sorted.length] - d + 360) % 360).toBeGreaterThanOrEqual(18.99));
    }
    expect(spreadOnWheel([0, 90, 180, 270], 19).map((d) => ((Math.round(d) % 360) + 360) % 360)).toEqual([0, 90, 180, 270]);
  });

  it('shows the same Tattva shares as the Janma Panchang engine, and names every Tattva of a tie', () => {
    let ties = 0;
    const en = ['Fire', 'Earth', 'Air', 'Water'];
    for (let d = 1; d <= 24; d++) {
      const day = `1994-0${1 + (d % 9)}-${String(d).padStart(2, '0')}`;
      const chart = calculateBirthChart('Test', parseDateTimeWithTimezone(day, String(d % 24).padStart(2, '0') + ':20', 5.5), 20.27, 85.84, 'Bhubaneswar', 'male', 5.5);
      const shares = tattvaShares(chart.planets, chart.ascendantSignIndex);
      expect(shares.reduce((s, t) => s + t.points, 0)).toBe(12);
      const said = chart.janmaPanchanga.elementalBalance;
      shares.forEach((t, i) => expect(said.summary.en).toContain(`${en[i]} ${t.percent}%`));
      const most = Math.max(...shares.map((t) => t.percent));
      const top = en.filter((_, i) => shares[i].percent === most);
      top.forEach((name) => expect(said.dominantElement.en).toContain(name));
      expect(said.dominantElement.en.includes('Equal')).toBe(top.length > 1);
      if (top.length > 1) ties++;
    }
    expect(ties).toBeGreaterThan(0);
  });
});

describe('Panchang book pages', () => {
  it('puts noon at the top and midnight at the bottom of the day wheel', () => {
    expect([720, 1080, 1440, 0, 360].map(wheelAngle)).toEqual([0, 90, 180, 180, 270]);
  });

  it('gives short tables more room and keeps long ones tight', () => {
    const page = (n: number) => ({ intro: 'x', sections: [{ rows: Array.from({ length: n }, () => ({ label: 'a', value: '06:00 – 07:00' })) }] }) as never;
    expect(printRowPadding(page(7))).toBe(0.62);
    expect(printRowPadding(page(30))).toBe(0.24);
  });
});

describe('Every PDF opens as a book', () => {
  it('uses the one full-screen reader', () => {
    for (const file of [
      'jataka/KundaliRenderer', 'milan/MilanMatchView', 'mala/JapaCertificateModal', 'meditation/DhyanaCertificateModal',
      'palm/PalmPatrikaPdfModal', 'todo/MuhurtaFinderPanel', 'print/CalendarPrintStudio',
    ]) expect(src(`src/components/${file}.tsx`), file).toContain('<BookScreen');
  });

  it('gives no certificate for Japa or meditation that was not done', () => {
    expect(src('src/components/mala/DigitalMala108.tsx')).not.toMatch(/verifiedChants=\{[^}]*108/);
    expect(src('src/components/meditation/CalmStudio.tsx')).not.toMatch(/Math\.max\(1, (totalMin|stats\.sessions)\)/);
    for (const f of ['mala/JapaCertificateModal', 'meditation/DhyanaCertificateModal']) expect(src(`src/components/${f}.tsx`)).toContain('nothingYet ? undefined : <CertificateActions');
  });

  it('never fades a printed heading to "transparent" (the PDF draws that grey)', () => {
    for (const line of src('src/index.css').split('\n').filter((l) => /linear-gradient/.test(l) && /book-subhead/.test(l))) expect(line).not.toContain('transparent');
    const css = src('src/index.css');
    for (const block of css.match(/\.book-subhead\s*\{[^}]*\}/g) || []) expect(block).not.toMatch(/gradient[^;]*transparent/);
  });
});