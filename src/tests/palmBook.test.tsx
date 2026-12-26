// What the old books say about a hand (palmBook.ts, palmResults.ts): only for what was seen, each with its book.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import * as book from '../components/palm/palmBook';
import type { BookSay, PalmSign } from '../components/palm/palmBook';
import { firstResults, palmResults } from '../components/palm/palmResults';
import { ResultButton, ResultTool } from '../components/palm/PalmResultTool';
import { LineTool, MountsTool, SignsTool, FiguresTool, SourcesTool } from '../components/palm/PalmTools';
import { layPages } from '../components/palm/PalmPatrikaPdfModal';
import { FIGURE_IDS } from '../components/palm/look/palmPics';
import { blankReading, isEmptyReading, MARK_KEYS, PARVAT_KEYS, REKHA_KEYS, setLine, setMount, setShape, toggleFigure, toggleSign, type PalmReading } from '../components/palm/palmReading';
import { PALM_BOOKS, refLabel, type Tri } from '../components/palm/palmSources';

const LANGS = ['or', 'hi', 'en'] as const;

/** Every sentence of the file, wherever it stands. */
function allSays(x: unknown, out: BookSay[] = [], seen = new Set<unknown>()): BookSay[] {
  if (!x || typeof x !== 'object' || seen.has(x)) return out;
  seen.add(x);
  const s = x as BookSay;
  if (s.text && s.ref) out.push(s);
  else for (const v of Object.values(x)) allSays(v, out, seen);
  return out;
}
const says = allSays({ ...book }).concat(REKHA_KEYS.flatMap(k => MARK_KEYS.flatMap(m => book.lineMarkSays(k, m) ?? [])), PARVAT_KEYS.flatMap(k => MARK_KEYS.flatMap(m => book.mountMarkSays(k, m) ?? [])));
const signs: PalmSign[] = [...Object.values(book.LINE_SIGNS).flat(), ...book.HAND_SIGNS.flatMap(g => g.signs)];

const full = (): PalmReading => {
  let r = blankReading('right');
  for (const k of REKHA_KEYS) r = setLine(r, k, { visible: 'clear', length: 'long', depth: 'deep', marks: [...MARK_KEYS] });
  for (const k of PARVAT_KEYS) r = setMount(r, k, { level: 'raised', marks: ['star', 'cross'] });
  r = setShape(setShape(setShape(setShape(r, 'tip', 'conic'), 'flex', 'stiff'), 'knots', 'knotted'), 'manibandha', 3);
  for (const s of signs) r = toggleSign(r, s.id);
  for (const f of book.PALM_FIGURES) r = toggleFigure(r, f.id);
  return r;
};

describe('the words of the books', () => {
  it('has a good number of meanings, each in three languages with its book and place', () => {
    expect(says.length).toBeGreaterThan(200);
    const ids = PALM_BOOKS.map(b => b.id);
    for (const s of says) {
      expect(ids).toContain(s.ref.src);
      expect(s.ref.src).not.toBe('app');
      for (const l of LANGS) {
        expect(s.text[l], s.text.en).toBeTruthy();
        expect(refLabel(l, s.ref)).toContain(' · ');
      }
      expect(s.text.hi, s.text.hi).not.toMatch(/[0-9A-Za-z\u0B00-\u0B7F]/);
      expect(s.text.or, s.text.or).not.toMatch(/[0-9A-Za-z\u0900-\u0963]/);
      expect(s.text.en).not.toMatch(/[\u0900-\u0D7F]/);
    }
  });

  it('never speaks of lifespan, illness, death, accidents or children', () => {
    const all: Tri[] = [...says.map(s => s.text), ...signs.map(s => s.cond)];
    for (const t of all) {
      expect(t.en, t.en).not.toMatch(/life ?span|long life|die\b|death|dead|illness|disease|sick|health(?!, wealth)|accident|fatal|violent|murder|child|\bsons?\b|barren|widow|poor\b|100/i);
      expect(t.hi, t.hi).not.toMatch(/आयु|मृत्यु|मौत|बीमार|रोग|दुर्घटना|संतान|पुत्र|विधवा|गरीब/);
      expect(t.or, t.or).not.toMatch(/ଆୟୁ|ମୃତ୍ୟୁ|ରୋଗ|ଦୁର୍ଘଟଣା|ସନ୍ତାନ|ପୁତ୍ର|ବିଧବା|ଗରିବ/);
    }
  });

  it('names each sign and figure once, and draws every figure', () => {
    const ids = signs.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(book.PALM_FIGURES.map(f => f.id).sort()).toEqual([...FIGURE_IDS].sort());
    for (const f of book.PALM_FIGURES) expect(f.says.length).toBeGreaterThan(0);
  });
});

describe('the result of a reading', () => {
  it('says nothing while nothing is picked, and only what was picked after that', () => {
    const r = blankReading('right');
    expect(palmResults(r)).toEqual([]);
    const one = setLine(r, 'hridaya', { visible: 'clear' });
    const list = palmResults(one);
    expect(list.map(x => x.key)).toEqual(['line:hridaya']);
    expect(list[0].says).toEqual(book.LINE_STATE.hridaya['visible:clear']);
    // length and depth are still open: their meanings are not guessed
    expect(palmResults(setLine(one, 'hridaya', { length: 'long' }))[0].says).toHaveLength(2);
  });

  it('gives another answer for another look of the same line', () => {
    const r = blankReading('right');
    for (const k of ['ayu', 'buddhi', 'hridaya', 'bhagya', 'surya', 'vivaha'] as const) {
      const a = palmResults(setLine(r, k, { visible: 'clear' }))[0].says[0].text.en;
      const b = palmResults(setLine(r, k, { visible: 'broken' }))[0].says[0].text.en;
      expect(a, k).not.toBe(b);
    }
  });

  it('a line the photo did not find gives no meaning until the reader says it is not there', () => {
    const r: PalmReading = { ...blankReading('right'), source: 'photo', known: ['line:surya'] };
    r.rekha = { ...r.rekha, surya: { ...r.rekha.surya, visible: 'absent', open: ['length', 'depth'] } };
    expect(palmResults(r)).toEqual([]);
    expect(palmResults(setLine(r, 'surya', { visible: 'absent' }))[0].says[0].text.en).toMatch(/noticed/);
  });

  it('a mark whose meaning is left out says so instead of nothing', () => {
    const r = setLine(blankReading('right'), 'ayu', { visible: 'clear', marks: ['island'] });
    const html = renderToStaticMarkup(<LineTool lang="hi" reading={r} k="ayu" onChange={() => {}} />);
    expect(html).toContain('data-testid="palm-mark-left-out"');
  });

  it('every picked thing has a meaning on its own page and in the whole result', () => {
    const r = full();
    const list = palmResults(r);
    expect(list.length).toBeGreaterThan(60);
    for (const x of list) expect(x.says.length, x.key).toBeGreaterThan(0);
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<ResultTool lang={lang} reading={r} onOpen={() => {}} />);
      for (const t of ['mind', 'heart', 'work', 'energy', 'blessing']) expect(html).toContain(`data-testid="palm-result-${t}"`);
      expect(html).toContain('data-testid="palm-result-notice"');
      expect(html).not.toContain('undefined');
      for (const k of REKHA_KEYS) expect(renderToStaticMarkup(<LineTool lang={lang} reading={r} k={k} onChange={() => {}} />)).toContain(`data-testid="palm-line-says-${k}"`);
      for (const k of PARVAT_KEYS) expect(renderToStaticMarkup(<MountsTool lang={lang} reading={r} k={k} onChange={() => {}} />)).toContain('data-palm-ref');
      expect(renderToStaticMarkup(<SignsTool lang={lang} reading={r} onChange={() => {}} />)).toContain('palm-sign-x-long');
      expect(renderToStaticMarkup(<FiguresTool lang={lang} reading={r} onChange={() => {}} />)).toContain('palm-figure-says-matsya');
    }
  });

  it('the first page shows how much there is and three sentences from different parts of life', () => {
    const r = full();
    const first = firstResults(palmResults(r));
    expect(new Set(first.map(x => x.theme)).size).toBe(3);
    expect(renderToStaticMarkup(<ResultButton lang="en" reading={r} onOpen={() => {}} />)).toMatch(/\d+ points/);
    expect(renderToStaticMarkup(<ResultButton lang="en" reading={r} onOpen={() => {}} peek />)).toContain('Cheiro');
  });

  it('a ticked sign alone is a reading worth keeping', () => {
    expect(isEmptyReading(toggleSign(blankReading('right'), 'x-long'))).toBe(false);
  });

  it('names all the books and what is left out of them', () => {
    const html = renderToStaticMarkup(<SourcesTool lang="en" />);
    for (const w of ['Chapters 68, 69 and 70', 'Garuda Purana', 'pages 162-170', 'Palmistry for All', 'We leave those out on purpose']) expect(html).toContain(w);
  });
});

describe('pages of the PDF', () => {
  it('puts every block on a page, in order, and starts a new one when asked or full', () => {
    const b = [{ h: 400, id: 1 }, { h: 400, id: 2 }, { h: 100, id: 3 }, { h: 50, id: 4, fresh: true }, { h: 2000, id: 5 }];
    expect(layPages(b, 860).map(p => p.map(x => x.id))).toEqual([[1, 2], [3], [4], [5]]);
  });
});
