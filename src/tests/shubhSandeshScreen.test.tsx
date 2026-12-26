import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { StatusStudio } from '../components/studio/StatusStudio';
import { OccasionEmblem, type EmblemKind } from '../components/studio/OccasionEmblem';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { coupleNameHint, festivalGreetingTitle, isSolemnDay } from '../core/social/posterContent';
import { POSTER_LAYOUTS } from '../core/social/posterLayouts';
import { VIDEO_STYLES } from '../core/social/videoStyles';
import { PHOTO_SCENIC_FRAMES, VIDEO_SCENIC_FRAMES } from '../core/social/scenicFramesCatalog';
import { festivalScene, frameOfScene, greetingScene, isQuietCard, layoutFits, videoStyleFits } from '../core/social/studioScenes';
import { sceneAllowedIn } from '../core/ui/regionalScenes';

// The inner screen of Shubh Sandesh (owner, 22 Dec 2026: "dikhne me aur samajhne me achha lage").

const STATES = ['Odisha', 'Uttar Pradesh', 'Tamil Nadu', 'Punjab', 'West Bengal', 'Kerala', 'Ladakh', 'Gujarat'];
const memory = new Map<string, string>();

const studio = (lang: 'or' | 'hi' | 'en', date = new Date(2026, 11, 22), extra: Record<string, unknown> = {}) => {
  memory.set('divyajyoti_lang', lang);
  const day = calculateOdiaCalendarDay(date, 28.6139, 77.209, 'drik_all_india', 'Delhi');
  return renderToStaticMarkup(
    <I18nProvider>
      <StatusStudio selectedDayInfo={day} cityLabel="New Delhi" stateLabel="Delhi" stateEn="Delhi" editionId="drik_all_india" lat={28.6139} lon={77.209} host="sheet" {...extra} />
    </I18nProvider>
  );
};

beforeEach(() => {
  memory.clear();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  };
});

describe('Shubh Sandesh inner screen', () => {
  it('1. The first screen offers cards that are ready to send, before anything is chosen', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = studio(lang, new Date(2026, 11, 25));
      // 25 December: a festival day, so its card is there at once (other days: after the first moment)
      for (const id of ['festival', 'greeting', 'panchang', 'gita']) {
        expect(html, `${lang} ${id}`).toContain(`data-testid="studio-ready-send-${id}"`);
        expect(html).toContain(`data-testid="studio-ready-change-${id}"`);
      }
      // ready cards, greetings, coming festivals, special occasions: in this order
      const order = ['studio-ready-row', 'daily-greeting-preset-strip', 'studio-festival-strip', 'royal-occasion-strip'].map((t) => html.indexOf(t));
      expect(order.every((n) => n > 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
    }
  });

  it('2. Festivals always come with a date: the undated quick names are gone', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../components/studio/StatusStudio.tsx'), 'utf8');
    expect(src).not.toContain('FESTIVAL_QUICK_PRESETS');
    expect(src).toContain('data-testid={`studio-fest-chip-${f.iso}`}');
    expect(studio('hi')).toContain('साल के सारे त्योहार');
  });

  it('3. A quiet day is never "Happy", a joyful one is, in the three languages', () => {
    for (const day of ['Muharram', 'Good Friday', 'Mahatma Gandhi Punyatithi']) {
      if (!isSolemnDay(day)) continue;
      expect(festivalGreetingTitle(day, day, 'en')).not.toMatch(/happy/i);
      expect(isQuietCard('festival', day)).toBe(true);
    }
    expect(isSolemnDay('Good Friday')).toBe(true);
    expect(isSolemnDay('Diwali')).toBe(false);
    expect(festivalGreetingTitle('Diwali', 'Diwali', 'en')).toContain('Diwali');
    expect(festivalGreetingTitle('दीपावली', 'Diwali', 'hi')).toContain('हार्दिक शुभकामनाएँ');
    expect(festivalGreetingTitle('ଦୀପାବଳି', 'Diwali', 'or')).toContain('ଶୁଭେଚ୍ଛା');
  });

  it('4. Shraddhanjali gets no garland, shop, kite or petal design, and still has a wide choice', () => {
    expect(isQuietCard('shraddhanjali', '')).toBe(true);
    for (const id of ['festive', 'shop', 'toran'] as const) expect(layoutFits(id, true)).toBe(false);
    for (const id of ['patang', 'pushpdwar', 'petals'] as const) expect(videoStyleFits(id, true)).toBe(false);
    expect(POSTER_LAYOUTS.filter((l) => layoutFits(l.id, true)).length).toBeGreaterThanOrEqual(8);
    expect(VIDEO_STYLES.filter((v) => videoStyleFits(v.id, true)).length).toBeGreaterThanOrEqual(5);
    expect(POSTER_LAYOUTS.every((l) => layoutFits(l.id, false))).toBe(true);
    expect(VIDEO_STYLES.every((v) => videoStyleFits(v.id, false))).toBe(true);
  });

  it('5. The scene of a card belongs to the state and exists for photo and video', () => {
    for (const st of STATES) {
      const kinds = [
        ...(['morning', 'afternoon', 'evening', 'night'] as const).map((g) => greetingScene(g, st)),
        ...['Diwali', 'Holi', 'Makar Sankranti', 'Margashira Gurubar', 'Maha Shivaratri', 'Independence Day', 'Christmas'].map((f, i) => festivalScene(f, st, i)),
      ];
      for (const k of kinds) {
        expect(sceneAllowedIn(k, st), `${st} ${k}`).toBe(true);
        const f = frameOfScene(k);
        expect(PHOTO_SCENIC_FRAMES.some((x) => x.id === f.id), f.id).toBe(true);
        expect(VIDEO_SCENIC_FRAMES.some((x) => x.id === f.id.replace('photo_', 'video_')), f.id).toBe(true);
      }
    }
  });

  it('6. An anniversary asks for husband and wife, with a label over each field, and waits for both names', () => {
    expect(coupleNameHint('anniversary', 1, 'hi')).toBe('पति का नाम');
    expect(coupleNameHint('anniversary', 2, 'en')).toBe("Wife's name");
    const html = studio('hi', undefined, { initialOccasion: 'anniversary' });
    expect(html).toContain('data-testid="poster-partner1-input"');
    expect(html).toContain('पति का नाम');
    const src = fs.readFileSync(path.resolve(__dirname, '../components/studio/StatusStudio.tsx'), 'utf8').replace(/\r\n/g, '\n');
    for (const fn of ['canExportPoster', 'canExportVideo']) {
      const at = src.indexOf(`const ${fn} = (): boolean => {`);
      expect(src.slice(at, at + 120)).toContain('if (!namesReady()) return false;');
    }
  });

  it('7. The card has a way back to the occasions, one Send button and the word Save', () => {
    const html = studio('en', undefined, { initialOccasion: 'festival' });
    expect(html).toContain('data-testid="studio-change-occasion"');
    const bar = html.slice(html.indexOf('data-testid="studio-send-bar"'));
    expect(bar).toContain('Send the photo');
    expect(bar).toContain('Save');
  });

  it('8. Every occasion has its own small drawing', () => {
    const kinds: EmblemKind[] = ['birthday', 'anniversary', 'griha_pravesh', 'sanskar_invite', 'congrats', 'shraddhanjali', 'festival'];
    const drawn = kinds.map((kind) => renderToStaticMarkup(<OccasionEmblem kind={kind} />));
    expect(new Set(drawn).size).toBe(kinds.length);
    for (const d of drawn) expect(d).not.toContain('NaN');
  });

  it('9. A recorded video keeps one set of words, so its pages are painted only once', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../core/social/royalWishVideoEngine.ts'), 'utf8');
    expect(src).not.toMatch(/renderRoyalVideoFrame\([^)]*\{ \.\.\.spec/);
    expect(src.match(/recordSpec, images\)/g)?.length).toBe(3);
  });
});
