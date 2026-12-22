// Shubh Sandesh videos (Dec 2026): the four whole-story videos — names, words from the engine
// only, the tune's beat, and a frame drawn on a fake canvas without errors or cut words.
import { describe, expect, it } from 'vitest';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { SCENE_VIDEO_STYLES, isSceneVideoStyle, sceneBeatSec, sceneWords, type SceneVideoInput } from '../core/social/videoScenes';
import { VIDEO_STYLES, isVideoStyleId } from '../core/social/videoStyles';
import { ORIGINAL_TRACK_DEFS } from '../core/audio/originalMusicScore';

const ODIA = /[\u0B00-\u0B7F]/;
const DEVANAGARI = /[\u0900-\u097F]/;
const DAY = calculateOdiaCalendarDay(new Date(2026, 11, 21), 19.8135, 85.8312, 'kohinoor', 'Odisha');

const input = (over: Partial<SceneVideoInput> = {}): SceneVideoInput => ({
  dayInfo: DAY,
  stateEn: 'Odisha',
  language: 'hi',
  occasion: 'panchang',
  tithiLabel: 'शुक्ल पक्ष द्वादशी',
  nakshatraLabel: 'भरणी',
  gitaMeaning: 'अपने मन से स्वयं अपना उद्धार करो',
  gitaReference: 'श्रीमद्भगवद्गीता ६.५',
  ...over,
});

describe('Shubh Sandesh videos', () => {
  it('four new videos, named in all three languages, kept with the five old openings', () => {
    expect(SCENE_VIDEO_STYLES.map((s) => s.id)).toEqual(['deepjyoti', 'pushpdwar', 'patang', 'status3']);
    for (const s of SCENE_VIDEO_STYLES) {
      expect(ODIA.test(s.label.or)).toBe(true);
      expect(DEVANAGARI.test(s.label.hi)).toBe(true);
      expect(/^[\x20-\x7E]+$/.test(s.label.en)).toBe(true);
      expect(isSceneVideoStyle(s.id)).toBe(true);
      expect(isVideoStyleId(s.id)).toBe(true);
    }
    for (const old of ['envelope', 'diya', 'petals', 'mandala', 'doors']) {
      expect(VIDEO_STYLES.some((s) => s.id === old)).toBe(true);
      expect(isSceneVideoStyle(old)).toBe(false);
    }
  });

  it('Panchang words come from the engine and the app shloka, with no clock greeting', () => {
    const w = sceneWords(input({ dailyGreeting: 'night' }));
    expect(w.kind).toBe('panchang');
    expect(w.title).toBe('शुक्ल पक्ष द्वादशी');
    expect(w.kicker).toBe('शुभ सोमवार');
    expect(w.body).toBe('अपने मन से स्वयं अपना उद्धार करो');
    expect(w.bodyRef).toBe('श्रीमद्भगवद्गीता ६.५');
    expect(w.day).toBe('२१');
    expect(w.rows.map((r) => r.label)).toEqual(['नक्षत्र', 'सूर्योदय', 'राहु काल']);
    expect(w.rows.find((r) => r.label === 'राहु काल')?.value).toBe(DAY.advanceMuhurtas?.rahuKaal?.hi);
    const all = JSON.stringify(w);
    expect(all).not.toMatch(/100%|प्रमाणित|guaranteed/i);
  });

  it('a birthday keeps the long name whole and the sender', () => {
    const long = 'श्रीमती राजलक्ष्मी प्रियदर्शिनी महापात्र';
    const w = sceneWords(input({ occasion: 'birthday', recipientName: long, senderName: 'महापात्र परिवार' }));
    expect(w.kind).toBe('greeting');
    expect(w.name).toBe(long);
    expect(w.sender).toContain('महापात्र परिवार');
    const or = sceneWords(input({ language: 'or', occasion: 'shraddhanjali' }));
    expect(ODIA.test(or.kicker)).toBe(true);
    expect(or.kicker).not.toMatch(/ଶୁଭ/); // no "happy" line on a tribute
  });

  it('beats follow the app tune, else half a second', () => {
    const def = ORIGINAL_TRACK_DEFS[0];
    expect(sceneBeatSec(def.id)).toBeCloseTo(60 / def.bpm, 5);
    expect(sceneBeatSec(undefined)).toBe(0.5);
  });
});
