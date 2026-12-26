// Calendar page, what the user reads: two Tithis on one day, the Sankalpa without a name, whose rule the
// good days follow, and no hidden points.
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { CalendarDayCard } from '../components/calendar/CalendarDayCard';
import { CalendarMuhurtaScreen } from '../components/calendar/CalendarMuhurtaScreen';
import { CalendarSankalpa } from '../components/calendar/CalendarPujaScreens';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';
import { ruleNoteFor } from '../core/panjika/ruleNote';
import { MuhurtaFinderPanel } from '../components/todo/MuhurtaFinderPanel';
import { calculateOdiaCalendarDay, ODISHA_CITIES, SRIMANDIR_32_BESHAS, SRIMANDIR_DAILY_NITI } from '../core/panjika/odia_calendar_engine';
import { localizeSrimandirBesha, localizeSrimandirNiti } from '../core/panjika/srimandirLocalization';
import { dayPart } from '../core/ui/dayPart';
import { calculatePanjika } from '../core/panjika/panjika_engine';

const PURI = { lat: 19.8135, lon: 85.8312, editionId: 'kohinoor', stateEn: 'Odisha' };
const no = () => undefined;
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };
});
const html = (lang: 'or' | 'hi' | 'en', node: React.ReactNode) => {
  store.set('divyajyoti_language', lang);
  store.set('divyajyoti_lang', lang);
  return renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>);
};

describe('Day card', () => {
  const day = calculateOdiaCalendarDay(new Date(2026, 11, 24), PURI.lat, PURI.lon, PURI.editionId, PURI.stateEn);
  const card = (at?: Date) => {
    const live = at ? calculatePanjika(at, PURI.lat, PURI.lon) : day.panjika;
    return <CalendarDayCard day={day} vrats={[]} panjika={live} nowMs={at?.getTime()} daysAway={0} isOdisha onFullPanchang={no} onMoon={no} />;
  };
  it('says which Tithi the calendar box holds once another one has begun', () => {
    const evening = new Date('2026-12-24T15:00:00Z');
    expect(calculatePanjika(evening, PURI.lat, PURI.lon).tithi.nameKey).not.toBe(day.panjika.tithi.nameKey);
    expect(html('en', card(evening))).toContain('data-testid="calendar-day-sunrise-tithi"');
    // The same Tithi as at sunrise needs no line
    expect(html('en', card())).not.toContain('calendar-day-sunrise-tithi');
  });
});

describe('Sankalpa', () => {
  const day = calculateOdiaCalendarDay(new Date(2026, 11, 24), PURI.lat, PURI.lon, PURI.editionId, PURI.stateEn);
  it('never gives the user a gotra, and names the Tithi it holds', () => {
    const out = html('en', <CalendarSankalpa day={day} city={ODISHA_CITIES[0]} isToday isOdisha onToast={no} />);
    const mantra = /data-testid="sankalpa-mantra"[^>]*>([^<]*)</.exec(out)![1];
    expect(mantra).toContain('Amuka-Gotre');
    expect(mantra).not.toMatch(/Kashyap/);
    expect(out).toContain('data-testid="sankalpa-amuka-note"');
    expect(out).toContain('data-testid="sankalpa-tithi-note"');
  });
});

describe('Good days', () => {
  it('Tamil Nadu and Kerala say whose rule the wedding days follow', () => {
    const index = monthIndex(2027, 4);
    for (const [stateEn, lat, lon, word] of [['Tamil Nadu', 13.08, 80.27, 'Tamil almanac'], ['Kerala', 8.52, 76.94, 'Kerala almanacs']] as const) {
      const place = { lat, lon, editionId: 'amanta_west_south', stateEn };
      const data = buildMonth(place, index);
      const out = html('en', <CalendarMuhurtaScreen place={place} placeLabel={stateEn} index={index} monthAt={() => data} today={new Date(2026, 11, 26)} onSelectDate={no} onOpenMilan={no} />);
      expect(out).toContain('muhurta-card');
      expect(out).toContain(word);
    }
  });

  it('housewarming: Kharmas is named where its days are shown, not where the rule leaves them out', () => {
    expect(ruleNoteFor('gruhapravesha', 'Delhi')?.en).toContain('Kharmas');
    for (const state of ['Odisha', 'Tamil Nadu', 'Kerala']) expect(ruleNoteFor('gruhapravesha', state)?.en).not.toContain('Kharmas');
  });

  it('the finder gives dates in order with no points or "Very good"', () => {
    const out = html('en', <MuhurtaFinderPanel lat={PURI.lat} lon={PURI.lon} defaultYear={2027} defaultMonth={4} allFree />);
    expect(out).toContain('in order of date');
    expect(out).not.toContain('Very good');
    expect(out).not.toContain('Best days first');
    expect(out).not.toContain('muhurta-finder-fit'); // the birth Rashi is not known
    expect(out).toContain('Wedding days follow the Odia almanac rule');
  });

  it('a good time across midnight keeps AM or PM on both ends (Kochi, 2 Feb 2027)', () => {
    const out = html('en', <MuhurtaFinderPanel lat={9.93} lon={76.27} defaultYear={2027} defaultMonth={1} allFree />);
    expect(out).toContain('09:21 AM – 06:47 AM (ends on date 3)');
    expect(out).toContain('Printed Kerala almanacs keep other rules');
  });
});

describe('Srimandir', () => {
  it('the written times use the words of the shared table (dayPart)', () => {
    const digits: Record<string, string> = Object.fromEntries([...'୦୧୨୩୪୫୬୭୮୯'].map((c, i) => [c, String(i)]));
    const words = { or: ['ନିଶୀଥ', 'ପ୍ରାତଃ', 'ପୂର୍ବାହ୍ନ', 'ଅପରାହ୍ନ', 'ସନ୍ଧ୍ୟା', 'ରାତ୍ରି'], hi: ['निशीथ', 'प्रातः', 'पूर्वाह्न', 'अपराह्न', 'सायं', 'रात्रि'] };
    for (const lang of ['or', 'hi'] as const) {
      const times = [
        ...SRIMANDIR_DAILY_NITI.map((n) => localizeSrimandirNiti(n, lang).timeApprox),
        ...SRIMANDIR_32_BESHAS.map((b) => localizeSrimandirBesha(b, lang).darshanTime),
      ];
      let seen = 0;
      for (const text of times) {
        for (const m of text.replace(/[୦-୯]/g, (c) => digits[c]).matchAll(/(\S+) (\d\d):\d\d/g)) {
          if (!words[lang].includes(m[1])) continue; // "to 07:30" shares the word before it
          const h = Number(m[2]) % 12;
          expect([dayPart(h, lang), dayPart(h + 12, lang)], text).toContain(m[1]);
          seen++;
        }
        expect(text).not.toMatch(/(ରାତ୍ର|ପ୍ରଭାତ|ମଧ୍ୟାହ୍ନ|मध्याह्न|प्रभात) [\d୦-୯]/);
      }
      expect(seen).toBeGreaterThan(30);
    }
  });
});
