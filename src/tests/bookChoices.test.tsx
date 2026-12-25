// What the reader of a book can choose: the paper it sounds like, how the page turns, the glass,
// and which of the page's books is open.
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { PAPER_PEAK, paperSteps, renderPaper, type PaperId } from '../core/audio/paperSound';
import { DEFAULT_PAGE_SOUND, PAGE_PAPERS, PAGE_VOLUME_MAX, isPageTurnSoundOn, playPageTurnSound, readPageSound, savePageSound } from '../core/audio/pageTurnSound';
import { PAGE_TURN_STYLES, curlHold, curlPose, readPageTurn, restMs, savePageTurn, styleMs } from '../core/ui/pageTurn';
import { DEFAULT_LENS, lensHalf, lensTransform, readLensSetting, saveLensSetting, wideHandleAngle } from '../core/ui/zoomLens';
import { slideAt, slideLayout } from '../components/panjika/bookFlip';
import { LensChoices, TurnChoices } from '../components/book/BookSettings';
import { BookPicker } from '../components/book/BookPicker';
import { readBookChoice, saveBookChoice } from '../components/book/bookChoice';
import { KUNDALI_BOOK_IDS, kundaliBookChoices } from '../components/jataka/kundaliBooks';
import { BACKUP_GROUPS } from '../core/backup/backupData';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
});

const LANGS = ['or', 'hi', 'en'] as const;
const inLang = (lang: string, el: React.ReactElement) => {
  store.set('divyajyoti_lang', lang);
  return renderToStaticMarkup(<I18nProvider>{el}</I18nProvider>);
};
const PAPERS: PaperId[] = ['pothi', 'patla', 'karara'];
const rms = (c: Float32Array, from: number, to: number) => {
  let e = 0;
  const a = Math.max(0, Math.floor(from));
  const b = Math.min(c.length, Math.floor(to));
  for (let i = a; i < b; i++) e += c[i] * c[i];
  return Math.sqrt(e / Math.max(1, b - a));
};

describe('Sound of the page', () => {
  it('never pricks the ear, begins and ends in silence, and is over soon after the page lies still', () => {
    for (const id of PAPERS)
      for (const sec of [0.21, 0.69, 1.38])
        for (const part of ['full', 'lift', 'fall'] as const) {
          const { channels, sampleRate } = renderPaper(id, 1, sec, part);
          const what = `${id} ${part} ${sec}`;
          for (const c of channels) {
            let peak = 0;
            for (const v of c) peak = Math.max(peak, Number.isFinite(v) ? Math.abs(v) : 99);
            expect(peak, what).toBeLessThanOrEqual(PAPER_PEAK + 1e-6);
            expect(peak, what).toBeGreaterThan(0.02);
            expect(Math.abs(c[0]), what).toBeLessThan(0.01);
            expect(Math.abs(c[c.length - 1]), what).toBeLessThan(0.002);
            expect(c.length / sampleRate, what).toBeLessThanOrEqual(sec + 0.4);
          }
        }
  });

  it('the old book lands when the page lands: a quick turn and a slow one each have their thud at their own end', () => {
    for (const sec of [0.46, 0.69, 1.05]) {
      const { channels, sampleRate } = renderPaper('pothi', 0, sec);
      const c = channels[0];
      // The thud is the low part of the sound.
      const low = new Float32Array(c.length);
      let y = 0;
      let z = 0;
      const k = 1 - Math.exp((-2 * Math.PI * 500) / sampleRate);
      for (let i = 0; i < c.length; i++) low[i] = z += k * ((y += k * (c[i] - y)) - z);
      const w = 0.03 * sampleRate;
      let best = 0;
      let at = 0;
      for (let i = 0; i + w < low.length; i += w / 6) {
        const e = rms(low, i, i + w);
        if (e > best) [best, at] = [e, (i + w / 2) / sampleRate];
      }
      expect(Math.abs(at - sec), `${sec}: heard at ${at.toFixed(3)}`).toBeLessThan(0.09);
      expect(rms(c, (sec + 0.22) * sampleRate, c.length)).toBeLessThan(rms(c, (sec - 0.2) * sampleRate, sec * sampleRate) * 0.12);
    }
  });

  it('is made in small steps, so a slow phone never stops for it', () => {
    const steps = paperSteps('pothi', 0, 0.69);
    let n = 0;
    while (!steps.next().done) n++;
    expect(n).toBeGreaterThan(12);
  });

  it('the old book is the usual paper; paper, loudness and off are kept, and wrong values do no harm', () => {
    expect(readPageSound()).toEqual({ on: true, paper: 'pothi', volume: 1 });
    expect(DEFAULT_PAGE_SOUND.paper).toBe('pothi');
    expect(PAGE_PAPERS.map((x) => x.id).sort()).toEqual([...PAPERS].sort());
    savePageSound({ paper: 'karara', volume: 99 });
    expect(readPageSound()).toEqual({ on: true, paper: 'karara', volume: PAGE_VOLUME_MAX });
    savePageSound({ on: false });
    expect(isPageTurnSoundOn()).toBe(false);
    expect(readPageSound().paper).toBe('karara');
    store.set('dj_book_page_paper_v1', '{"paper":"plastic","volume":"x"}');
    expect(readPageSound()).toMatchObject({ paper: 'pothi', volume: 1 });
    store.set('dj_book_page_paper_v1', 'not json');
    expect(readPageSound()).toMatchObject({ paper: 'pothi', volume: 1 });
    expect(() => playPageTurnSound()).not.toThrow();
  });

  it('a phone where the sound was off before keeps it off', () => {
    store.set('dj_book_page_sound_v1', '0');
    expect(readPageSound().on).toBe(false);
  });
});

describe('How the page turns', () => {
  it('three ways; slides is the quickest and lightest', () => {
    expect([...PAGE_TURN_STYLES]).toEqual(['curl', 'swing', 'slide']);
    expect(styleMs(600, 'slide')).toBeLessThan(styleMs(600, 'swing'));
    savePageTurn({ style: 'slide', edgeTap: false });
    expect(readPageTurn()).toEqual({ style: 'slide', speed: 1, edgeTap: false });
    store.set('divyajyoti_page_turn_v1', '{"style":"swing","speed":1.5}'); // saved before edge taps existed
    expect(readPageTurn()).toEqual({ style: 'swing', speed: 1.5, edgeTap: true });
  });

  it('slide: the right page lies under the moving one, both ways, on one page and on two', () => {
    expect(slideLayout({ dir: 'next', from: 3, to: 4 }, 14, false)).toEqual({ base: [4], moving: [3] });
    expect(slideLayout({ dir: 'prev', from: 4, to: 3 }, 14, false)).toEqual({ base: [4], moving: [3] });
    expect(slideLayout({ dir: 'next', from: 12, to: 14 }, 15, true)).toEqual({ base: [14, null], moving: [12, 13] });
    expect(slideAt(0, 'next')).toBeCloseTo(0);
    expect(slideAt(1, 'next')).toBe(-1);
    expect(slideAt(0, 'prev')).toBe(-1);
    expect(slideAt(1, 'prev')).toBeCloseTo(0);
  });

  it('the curled page goes where the finger is, from the lower corner, the upper corner and the middle', () => {
    const [w, h] = [340, 480];
    for (const y0 of [460, 20, 240]) {
      const start = curlHold({ dir: 'next', w, h, x0: 320, y0, x: 320, y: y0 });
      expect(start.p).toBeCloseTo(0, 2);
      let last = -1;
      for (const x of [300, 240, 180, 100, 20]) {
        const { p, grip } = curlHold({ dir: 'next', w, h, x0: 320, y0, x, y: y0 - 30 });
        expect(p).toBeGreaterThan(last);
        last = p;
        const pose = curlPose(p, w, h, grip);
        for (const pt of [...pose.keep, ...pose.lifted]) expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
      }
      // Back: the page that was turned away comes back with the finger.
      expect(curlHold({ dir: 'prev', w, h, x0: 20, y0, x: 300, y: y0 }).p).toBeGreaterThan(curlHold({ dir: 'prev', w, h, x0: 20, y0, x: 60, y: y0 }).p);
    }
  });

  it('a page let go near its end needs less time than one let go in the middle, and a flick is quicker', () => {
    expect(restMs(40, 700, 340, 0.2)).toBeLessThanOrEqual(restMs(170, 700, 340, 0.2));
    expect(restMs(170, 700, 340, 2)).toBeLessThan(restMs(170, 700, 340, 0.1));
  });
});

describe('Zoom lens choices', () => {
  it('no size or shape is wider than a small phone, and the old usual glass is unchanged', () => {
    for (const [vw, vh] of [[320, 568], [360, 740], [800, 1200], [740, 360]]) {
      for (const size of ['small', 'medium', 'large'] as const)
        for (const shape of ['round', 'wide'] as const) {
          const { rx, ry } = lensHalf(vw, vh, size, shape);
          expect(2 * rx, `${vw} ${size} ${shape}`).toBeLessThanOrEqual(vw - 28);
          expect(2 * ry, `${vh} ${size} ${shape}`).toBeLessThan(vh);
          if (shape === 'wide') expect(rx).toBeGreaterThan(ry);
        }
    }
    expect(readLensSetting()).toEqual(DEFAULT_LENS);
    saveLensSetting({ size: 'large', shape: 'wide', zoom: 3 });
    expect(readLensSetting()).toEqual({ on: true, zoom: 3, size: 'large', shape: 'wide' });
  });

  it('the long glass keeps the point under it in its middle, and its switch on the screen', () => {
    const [, tx, ty, k] = lensTransform(180, 300, 166, 2, 62).match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/)!.map(Number);
    expect([180 * k + tx, 300 * k + ty]).toEqual([166, 62]);
    expect(wideHandleAngle({ y: 100, vh: 740, ry: 62, arm: 60 })).toBe(0);
    expect(wideHandleAngle({ y: 700, vh: 740, ry: 62, arm: 60 })).toBe(180);
  });
});

describe('Settings of the book', () => {
  it('every choice is there in the three languages', () => {
    for (const lang of LANGS) {
      const html = inLang(lang, <><TurnChoices /><LensChoices /></>);
      for (const id of [
        ...PAGE_TURN_STYLES.map((s) => `settings-page-turn-${s}`),
        ...PAPERS.map((s) => `book-sound-${s}`),
        ...['settings-page-turn-speed', 'book-edge-tap', 'book-sound-on', 'book-sound-volume', 'book-sample-turn', 'book-lens-size-large', 'book-lens-shape-wide', 'book-lens-zoom', 'book-lens-try'],
      ]) expect(html, `${lang} ${id}`).toContain(`data-testid="${id}"`);
      if (lang === 'or') expect(html).toMatch(/ପୃଷ୍ଠା କିପରି ଓଲଟିବ/);
      if (lang === 'hi') expect(html).toMatch(/पन्ना कैसे पलटे/);
      if (lang === 'en') expect(html.replace(/<[^>]+>/g, '')).not.toMatch(/[\u0900-\u0B7F]/);
    }
  });

  it('all that is chosen goes into the backup', () => {
    const keys = BACKUP_GROUPS.flatMap((g) => g.keys);
    for (const k of ['dj_book_page_sound_v1', 'dj_book_page_paper_v1', 'divyajyoti_page_turn_v1', 'divyajyoti_zoom_lens_v1', 'dj_book_choice_v1']) expect(keys).toContain(k);
  });
});

describe('The books of a page, above the open one', () => {
  const choices = (lang: (typeof LANGS)[number]) => kundaliBookChoices({ language: lang, num: String, year: 2027, birthYear: 1985, onYear: () => undefined });

  it('Kundali: four books, all named, the open one marked, and only the open year book lets the year be picked', () => {
    for (const lang of LANGS) {
      const items = choices(lang);
      expect(items.map((b) => b.id)).toEqual(['short', 'full', 'year', 'maha']);
      for (const b of items) {
        expect(b.label.length).toBeGreaterThan(1);
        expect(b.sub).toBeTruthy();
      }
      const html = renderToStaticMarkup(<BookPicker testId="k" label="books" value="maha" items={items} onPick={() => undefined} />);
      expect(html.match(/role="radio"/g)).toHaveLength(4);
      expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
      expect(html).toMatch(/aria-checked="true" data-testid="k-book-maha"/);
      expect(html).toContain('grid-cols-4');
      expect(html).not.toContain('<select');
      const year = renderToStaticMarkup(<BookPicker testId="k" label="books" value="year" items={items} onPick={() => undefined} />);
      expect(year).toContain('data-testid="k-book-year-more"');
      expect(year).toMatch(/<option value="2027" selected="">2027/);
    }
  });

  it('years reach from the birth (or 1900) to 2150', () => {
    const years = choices('en')[2].more!.options;
    expect([years[0], years[years.length - 1]]).toEqual([1900, 2150]);
    expect(kundaliBookChoices({ language: 'en', num: String, year: 2027, birthYear: 1880, onYear: () => undefined })[2].more!.options[0]).toBe(1880);
  });

  it('the pick is kept for each page apart; a book that is no more falls back to the first', () => {
    expect(readBookChoice('kundali', KUNDALI_BOOK_IDS, 'short')).toBe('short');
    saveBookChoice('kundali', 'maha');
    saveBookChoice('milan_love', 'summary_1p');
    expect(readBookChoice('kundali', KUNDALI_BOOK_IDS, 'short')).toBe('maha');
    expect(readBookChoice('milan_love', ['summary_1p', 'love_2p'] as const, 'love_2p')).toBe('summary_1p');
    saveBookChoice('kundali', 'gone');
    expect(readBookChoice('kundali', KUNDALI_BOOK_IDS, 'short')).toBe('short');
    store.set('dj_book_choice_v1', '[]');
    expect(readBookChoice('kundali', KUNDALI_BOOK_IDS, 'short')).toBe('short');
  });

  it('Kundali and Milan give their books to the row above the page, and hold no second row in the panel', () => {
    const src = (f: string) => readFileSync(`src/components/${f}`, 'utf8').replace(/\r\n/g, '\n');
    const kundali = src('jataka/KundaliRenderer.tsx');
    const book = kundali.slice(kundali.indexOf('testId="kundali-book"'));
    expect(book).toContain('books={{');
    expect(book).toContain('hideBooks');
    const milan = src('milan/MilanMatchView.tsx');
    const milanBook = milan.slice(milan.indexOf('testId="milan-book"'));
    expect(milanBook).toContain('books={{');
    expect(milanBook.slice(milanBook.indexOf('panel={'))).not.toContain('MILAN_PDF_EDITIONS.map');
  });
});
