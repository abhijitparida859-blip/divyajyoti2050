// Cloud check of the Palm page (19 Dec 2026, CLOUD_KAAM.md task 3): the fixes found while going
// through every feature.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { blankReading, itemOrigin, setShape } from '../components/palm/palmReading';
import { LINE_TRADITION, MOUNT_TRADITION, PALM_BOOKS, refLabel } from '../components/palm/palmSources';
import { loadReadings, PALM_MAX_READINGS, saveReading } from '../components/palm/palmStore';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const LANGS = ['or', 'hi', 'en'] as const;

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? (this.m.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe('Palm cloud check (CLOUD_KAAM task 3)', () => {
  beforeEach(() => {
    (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
  });

  it('closing the scan screen while the camera is still opening turns the camera off', () => {
    const src = read('components/palm/PalmScanScreen.tsx');
    const start = src.slice(src.indexOf('const stream = await md.getUserMedia'), src.indexOf('streamRef.current = stream;'));
    expect(start).toContain('if (!alive.current)');
    expect(start).toContain('stream.getTracks().forEach(tr => tr.stop());');
    expect(src).toMatch(/return \(\) => \{\n\s+alive\.current = false;\n\s+stopHum\(\);\n\s+stopCamera\(\);/);
  });

  it('a photo still being read is not kept after the user went back', () => {
    const src = read('components/palm/PalmScanScreen.tsx');
    const rp = src.slice(src.indexOf('const readPhoto'), src.indexOf('const takePhoto'));
    expect(rp).toContain('if (!alive.current) return;');
    // The reading is handed over only by finish(), once, and only while the screen is open
    const fin = src.slice(src.indexOf('const finish = '), src.indexOf('const close = '));
    expect(fin).toContain('if (finished.current || !alive.current) return;');
    expect(fin).toContain('if (alive.current) onDone();');
    expect(rp).not.toContain('onDone()');
    expect(rp).not.toMatch(/setTimeout\(onDone,/);
  });

  it('without WebGL the 3D hand shows a still picture and a line, not an endless "loading"', () => {
    const src = read('components/palm/PalmHero3D.tsx');
    expect(src).toMatch(/\} catch \{\n\s+setGlFailed\(true\);\n\s+return;/);
    expect(src).toContain('data-testid="palm-3d-still"');
    expect(src).toContain('{!meshLoaded && !glFailed && (');
    const still = src.slice(src.indexOf('palm-3d-still'), src.indexOf('{!meshLoaded && !glFailed'));
    for (const word of ['ଏହି ଫୋନରେ 3D ଖୋଲିଲା ନାହିଁ', 'इस फ़ोन पर 3D नहीं खुला', '3D does not open on this phone']) expect(still).toContain(word);
  });

  it('the view buttons on the 3D hand get a 44 px tap area', () => {
    const src = read('components/palm/PalmHero3D.tsx');
    expect(src).toContain("const HUD_HIT = \"relative before:absolute before:-inset-x-0.5 before:-inset-y-3 before:content-['']\";");
    expect(src.match(/\$\{HUD_HIT\} px-2 py-0\.5 rounded-full/g)?.length).toBe(5);
    expect(src).not.toMatch(/className=\{`px-2 py-0\.5 rounded-full/);
  });

  it('the PDF shows "not picked yet" for a thumb, tip or joint nobody picked', () => {
    const r = blankReading('right');
    for (const k of ['hasta', 'flex', 'tip', 'knots'] as const) expect(itemOrigin(r, `shape:${k}`)).toBe('none');
    expect(itemOrigin(setShape(r, 'flex', 'stiff'), 'shape:flex')).toBe('mine');
    const src = read('components/palm/AdvancePalmReader.tsx');
    expect(src).toContain("const shapeVal = (k: 'hasta' | 'flex' | 'tip' | 'knots') => (itemOrigin(reading, `shape:${k}`) === 'none' ? T(ORIGIN_LABEL.none) : s[k]);");
    for (const k of ['hasta', 'flex', 'tip', 'knots']) expect(src).toContain(`seen: shapeVal('${k}')`);
    expect(src).not.toMatch(/seen: s\.(flex|tip|knots|hasta),/);
  });

  it('option card counts are written in Odia digits in Odia', () => {
    const src = read('components/palm/AdvancePalmReader.tsx');
    expect(src).toContain('`${n(7)} ରୁ ${n(c.linesKnown)}`');
    expect(src).toContain('`${n(9)} ରୁ ${n(c.mountsKnown)}`');
    expect(src).toContain('const n = (x: number) => palmDigits(lang, x);');
    expect(src).toContain('${n(c.marks + c.figures)} ଚିହ୍ନ');
  });

  it('a long name breaks on the PDF instead of running off the sheet', () => {
    expect(read('components/palm/PalmPatrikaPdfModal.tsx')).toContain('<div className="break-words text-base font-black text-stone-900">{name}</div>');
  });

  it('every meaning names its book and place in all three languages', () => {
    // The page gives no meaning for the centre of the palm (ketuRahu), so no source either.
    const all = [...Object.values(LINE_TRADITION), ...Object.entries(MOUNT_TRADITION).filter(([k]) => k !== 'ketuRahu').map(([, t]) => t)];
    for (const t of all) {
      expect(t.refs.length).toBeGreaterThan(0);
      for (const k of LANGS) {
        expect(t.meaning[k]).toBeTruthy();
        for (const r of t.refs) {
          expect(r.where[k]).toBeTruthy();
          expect(PALM_BOOKS.some(b => b.id === r.src)).toBe(true);
          expect(refLabel(k, r)).toBeTruthy();
        }
      }
      expect(t.meaning.en).not.toMatch(/lifespan|long life|illness|disease|death|children/i);
    }
  });

  it('keeps at most 12 past readings, newest first', () => {
    for (let i = 0; i < PALM_MAX_READINGS + 3; i++) saveReading({ ...blankReading('left'), id: `r${i}` });
    const list = loadReadings();
    expect(list).toHaveLength(PALM_MAX_READINGS);
    expect(list[0].id).toBe(`r${PALM_MAX_READINGS + 2}`);
  });
});

describe('Palm: confirm before deleting all readings (added on the owner Abhi’s yes, 19 Dec 2026)', () => {
  it('the first tap only asks; nothing is deleted until "Yes, delete all"', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { HistoryTool } = await import('../components/palm/PalmTools');
    const html = renderToStaticMarkup(
      React.createElement(HistoryTool, {
        lang: 'hi',
        list: [blankReading('right')],
        onOpen: () => {},
        onClear: () => {},
        fmtDate: (d: string) => d,
      }),
    );
    expect(html).toContain('palm-history-clear');
    expect(html).not.toContain('palm-history-confirm');
    const src = read('components/palm/PalmTools.tsx');
    const tool = src.slice(src.indexOf('export const HistoryTool'), src.indexOf('export const SourcesTool'));
    expect(tool).toContain("data-testid=\"palm-history-clear\" onClick={() => setConfirming(true)}");
    // onClear runs only from the yes button
    expect(tool.match(/onClear\(\)/g)?.length).toBe(1);
    const yes = tool.slice(tool.indexOf('palm-history-confirm-yes'), tool.indexOf('palm-history-confirm-no'));
    expect(yes).toContain('onClear();');
    for (const w of ['पक्का?', 'Are you sure?', 'ପକ୍କା?', 'हाँ, सब मिटाएँ', 'Yes, delete all', 'ହଁ, ସବୁ ଡିଲିଟ୍', 'नहीं, रहने दें', 'No, keep them', 'ନା, ରଖନ୍ତୁ']) expect(tool).toContain(w);
  });
});
