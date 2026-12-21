import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Portals render inline so the static markup can be checked here.
vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return { ...actual, createPortal: (node: React.ReactNode) => node };
});

import { I18nProvider } from '../localization/i18n';
import { StatusStudio } from '../components/studio/StatusStudio';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { buildPosterContent, posterDigits } from '../core/social/posterContent';
import { POSTER_LAYOUTS, firstLetter, isPosterLayoutId } from '../core/social/posterLayouts';
import { VIDEO_INTRO_SEC, VIDEO_STYLES, defaultVideoStyleFor, isVideoStyleId } from '../core/social/videoStyles';
import type { WishOccasionId } from '../core/social/royalWishCatalog';

const ODIA = /[଀-୿]/;
// Devanagari letters and digits; the danda (U+0964/5) is shared with Odia and allowed.
const DEVANAGARI = /[ऀ-ॣ०-ॿ]/;
const LANGS = ['or', 'hi', 'en'] as const;

function installMemoryStorage() {
  const map = new Map<string, string>();
  const store = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  } as Storage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = store;
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = store;
}

const DELHI = { lat: 28.6139, lon: 77.209, edition: 'kashi_purnimanta', state: 'Delhi' };
const DAY = calculateOdiaCalendarDay(new Date(2026, 11, 6), DELHI.lat, DELHI.lon, DELHI.edition, DELHI.state);

function content(lang: (typeof LANGS)[number], occasion: WishOccasionId, extra: Record<string, unknown> = {}) {
  return buildPosterContent({
    dayInfo: DAY,
    cityLabel: lang === 'or' ? 'ନୂଆ ଦିଲ୍ଲୀ' : lang === 'hi' ? 'नई दिल्ली' : 'New Delhi',
    stateLabel: lang === 'or' ? 'ଦିଲ୍ଲୀ' : lang === 'hi' ? 'दिल्ली' : 'Delhi',
    stateEn: 'Delhi',
    language: lang,
    tithiLabel: lang === 'or' ? 'ତ୍ରୟୋଦଶୀ' : lang === 'hi' ? 'त्रयोदशी' : 'Trayodashi',
    nakshatraLabel: lang === 'or' ? 'ସ୍ୱାତୀ' : lang === 'hi' ? 'स्वाति' : 'Swati',
    occasion,
    ...extra,
  });
}

describe('Status Studio — photo layouts and video styles', () => {
  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
  });

  it('1. seven photo layouts and five video openings, each named in Odia, Hindi and English', () => {
    // Shubh Sandesh (Dec 2026): seven new photo designs after 'bold' and four whole-story videos
    // in front; every older design and opening is still there, in its old order.
    expect(POSTER_LAYOUTS.map((l) => l.id)).toEqual([
      'bold', 'photoframe', 'family', 'shop', 'folkart', 'festive', 'scenefull', 'fullstatus',
      'verse', 'classic', 'mandala', 'patra', 'modern', 'toran',
    ]);
    expect(VIDEO_STYLES.map((s) => s.id)).toEqual(['deepjyoti', 'pushpdwar', 'patang', 'status3', 'envelope', 'diya', 'petals', 'mandala', 'doors']);
    for (const item of [...POSTER_LAYOUTS, ...VIDEO_STYLES]) {
      expect(item.label.or.length).toBeGreaterThan(0);
      expect(ODIA.test(item.label.or)).toBe(true);
      expect(DEVANAGARI.test(item.label.hi)).toBe(true);
      expect(ODIA.test(item.label.hi) || ODIA.test(item.label.en)).toBe(false);
      expect(DEVANAGARI.test(item.label.or) || DEVANAGARI.test(item.label.en)).toBe(false);
      // No Unicode 14+ emoji (empty boxes on Windows 10 / older Android).
      expect(item.emoji).not.toMatch(/[\u{1FAE0}-\u{1FAFF}\u{1FAB7}-\u{1FABF}\u{1FAC3}-\u{1FACF}]/u);
    }
    expect(isPosterLayoutId('toran')).toBe(true);
    expect(isPosterLayoutId('bogus')).toBe(false);
    expect(isVideoStyleId('doors')).toBe(true);
    expect(isVideoStyleId('classic')).toBe(false);
    expect(VIDEO_INTRO_SEC).toBeGreaterThan(1);
  });

  it('2. each occasion opens with a fitting video style', () => {
    expect(defaultVideoStyleFor('wedding_invite')).toBe('envelope');
    expect(defaultVideoStyleFor('anniversary')).toBe('envelope');
    expect(defaultVideoStyleFor('festival')).toBe('deepjyoti');
    expect(defaultVideoStyleFor('shraddhanjali')).toBe('diya');
    expect(defaultVideoStyleFor('birthday')).toBe('pushpdwar');
    expect(defaultVideoStyleFor('congrats')).toBe('pushpdwar');
    expect(defaultVideoStyleFor('griha_pravesh')).toBe('pushpdwar');
    expect(defaultVideoStyleFor('panchang')).toBe('status3');
  });

  it('3. poster rows come only from the engine, in the poster language', () => {
    for (const lang of LANGS) {
      const c = content(lang, 'panchang');
      expect(c.kind).toBe('panchang');
      expect(c.rows.length).toBeGreaterThanOrEqual(3);
      expect(c.rows[0].value).toContain(lang === 'or' ? 'ତ୍ରୟୋଦଶୀ' : lang === 'hi' ? 'त्रयोदशी' : 'Trayodashi');
      const adv = DAY.advanceMuhurtas;
      const rahu = c.rows.find((r) => r.tone === 'bad');
      if (adv?.rahuKaal?.[lang]) expect(rahu?.value).toBe(adv.rahuKaal[lang]);
      else expect(rahu).toBeUndefined();
      expect(c.date.day).toBe(posterDigits(6, lang));
      const text = [c.title, c.dateText, c.pakshaLine, ...c.rows.map((r) => r.label)].join(' ');
      if (lang !== 'or') expect(ODIA.test(text)).toBe(false);
      if (lang !== 'hi') expect(DEVANAGARI.test(text)).toBe(false);
    }
    // Without engine muhurtas the poster leaves them out instead of guessing.
    const bare = buildPosterContent({
      dayInfo: { ...DAY, advanceMuhurtas: undefined } as typeof DAY,
      cityLabel: 'Delhi',
      stateLabel: 'Delhi',
      language: 'en',
      tithiLabel: 'Trayodashi',
      occasion: 'panchang',
    });
    expect(bare.rows.some((r) => r.tone === 'good' || r.tone === 'bad')).toBe(false);
  });

  it('4. invitation and greeting content: names, event date, sender', () => {
    const wed = content('hi', 'wedding_invite', {
      partnerOneName: 'श्रीकांत',
      partnerTwoName: 'क्षमा',
      eventDateStr: '2027-02-14',
      eventTimeStr: '07:30 PM',
      eventVenue: 'राजमहल, जयपुर',
      customSenderName: 'शर्मा परिवार',
    });
    expect(wed.kind).toBe('couple');
    expect(wed.couple?.p1).toBe('श्रीकांत');
    expect(wed.date.day).toBe('१४');
    expect(wed.date.month).toBe('फ़रवरी');
    expect(wed.eventLine).toContain('राजमहल');
    expect(wed.sender.title).toBe('शर्मा परिवार');
    expect(wed.rows).toEqual([]);

    const bday = content('or', 'birthday', { recipientName: 'ଆରବ' });
    expect(bday.kind).toBe('greeting');
    expect(bday.recipientName).toBe('ଆରବ');
    expect(DEVANAGARI.test(`${bday.title} ${bday.blessing} ${bday.footer.title}`)).toBe(false);
  });

  it('5. monogram letters keep vowel signs and conjuncts together', () => {
    expect(firstLetter('अथर्व')).toBe('अ');
    expect(firstLetter('श्रीकांत')).toBe('श्री');
    expect(firstLetter('क्षमा')).toBe('क्षमा'.slice(0, 3));
    expect(firstLetter('ଶ୍ରୀମୟୀ')).toBe('ଶ୍ରୀ');
    expect(firstLetter('ମୀରା')).toBe('ମୀ');
    expect(firstLetter('  Anaya ')).toBe('A');
    expect(firstLetter('')).toBe('');
  });

  it('6. the Design section shows the layout strip for photos and the opening strip for videos', () => {
    for (const lang of LANGS) {
      localStorage.setItem('divyajyoti_lang', lang);
      const photo = renderToStaticMarkup(
        <I18nProvider>
          <StatusStudio selectedDayInfo={DAY} cityLabel="Delhi" stateLabel="Delhi" stateEn="Delhi" editionId={DELHI.edition} lat={DELHI.lat} lon={DELHI.lon} host="sheet" />
        </I18nProvider>
      );
      expect(photo).toContain('data-testid="studio-layout-strip"');
      for (const l of POSTER_LAYOUTS) expect(photo).toContain(`data-testid="studio-layout-${l.id}"`);
      expect(photo).toMatch(/data-testid="studio-layout-bold"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-testid="studio-layout-bold"/);
      expect(photo).toContain(POSTER_LAYOUTS[2].label[lang]);
      expect(photo).not.toContain('data-testid="studio-video-style-strip"');

      const video = renderToStaticMarkup(
        <I18nProvider>
          <StatusStudio
            selectedDayInfo={DAY}
            cityLabel="Delhi"
            stateLabel="Delhi"
            stateEn="Delhi"
            editionId={DELHI.edition}
            lat={DELHI.lat}
            lon={DELHI.lon}
            host="sheet"
            initialOccasion="birthday"
            initialFormat="royal_video_916"
          />
        </I18nProvider>
      );
      expect(video).toContain('data-testid="studio-video-style-strip"');
      for (const s of VIDEO_STYLES) expect(video).toContain(`data-testid="studio-video-style-${s.id}"`);
      expect(video).toMatch(/data-testid="studio-video-style-pushpdwar"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-testid="studio-video-style-pushpdwar"/);
      expect(video).not.toContain('data-testid="studio-layout-strip"');
    }
  });
});
