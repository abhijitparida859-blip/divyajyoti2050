import React from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider, useI18n } from '../localization/i18n';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { getRecommendedPanjikaForState } from '../core/panjika/indianStateFestivals';
import { lunarMonthShift } from '../core/panjika/dayLimbs';
import { civilDate } from '../core/astronomy/istTime';
import { buildPanchangBook, type BookRow, type PanchangBookData } from '../components/panjika/panchangBook';
import { buildShubhAshubhItems } from '../components/panjika/PanjikaTodayCards';
import { MoonPhaseDisc, litMoonPath } from '../components/home/SunMoonPicture';

const PREFERRED: Record<string, string> = {
  Odisha: 'Puri',
  Rajasthan: 'Jaipur',
  Maharashtra: 'Mumbai',
  'Tamil Nadu': 'Chennai',
  Kerala: 'Thiruvananthapuram',
  'West Bengal': 'Kolkata',
  'Uttar Pradesh': 'Varanasi',
  Delhi: 'New Delhi',
};

type I18nApi = ReturnType<typeof useI18n>;

function installMemoryStorage() {
  const make = () => {
    const store = new Map<string, string>();
    return {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };
  };
  (globalThis as { localStorage?: unknown }).localStorage = make();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = make();
}

/** The real i18n helpers (numbers, times, names) for one UI language. */
function captureI18n(lang: 'or' | 'hi' | 'en'): I18nApi {
  localStorage.setItem('divyajyoti_lang', lang);
  let captured: I18nApi | null = null;
  const Grab: React.FC = () => {
    captured = useI18n();
    return null;
  };
  renderToStaticMarkup(
    <I18nProvider>
      <Grab />
    </I18nProvider>
  );
  if (!captured) throw new Error('i18n not captured');
  return captured;
}

function placeFor(stateEn: string) {
  const districts = OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn];
  return districts.find((x) => x.en === PREFERRED[stateEn]) || districts[0];
}

// What the text of the Panchang book reads like (Dec 2026 audit): word order of "until", nothing
// said twice, and a reason beside a sign whose good day a Ghata day lowers.

type Lang = 'or' | 'hi' | 'en';

function book(stateEn: string, selectedDate: string, lang: Lang) {
  const d = placeFor(stateEn);
  const isOdishaState = stateEn === 'Odisha';
  const editionId = isOdishaState ? 'srimandir' : getRecommendedPanjikaForState(stateEn);
  const [y, m, dd] = selectedDate.split('-').map(Number);
  const dayInfo = calculateOdiaCalendarDay(civilDate(y, m - 1, dd), d.lat, d.lon, editionId, stateEn);
  const data = buildPanchangBook({
    i18n: captureI18n(lang),
    dayInfo,
    selectedDate,
    latitude: d.lat,
    longitude: d.lon,
    isOdishaState,
    isViewingToday: false,
    placeLabel: d[lang],
    dateLabel: selectedDate,
    regionalDateLine: '',
    paddhatiLabel: editionId,
    upcoming: [],
  });
  return { data, dayInfo };
}

const rowsOf = (data: PanchangBookData, id: string): BookRow[] =>
  (data.pages.find((p) => p.id === id)?.sections ?? []).flatMap((s) => s.rows);

describe('Panchang book wording', () => {
  const g = globalThis as { localStorage?: unknown; sessionStorage?: unknown };
  const before = { ls: g.localStorage, ss: g.sessionStorage };
  beforeAll(() => installMemoryStorage());
  afterAll(() => {
    g.localStorage = before.ls;
    g.sessionStorage = before.ss;
  });

  it('puts "until" after the time in Hindi and Odia, before it in English', () => {
    for (const [lang, re] of [
      ['hi', /^[०-९:]+ \S+ तक(, उपरांत .+)?$/],
      ['or', /^[୦-୯:]+ \S+ ପର୍ଯ୍ୟନ୍ତ(, ତଦନ୍ତେ .+)?$/],
      ['en', /^Until [\d:]+ [AP]M(, then .+)?$/],
    ] as const) {
      const limbs = rowsOf(book('Odisha', '2026-12-23', lang).data, 'limbs');
      expect(limbs[3].note, `${lang} yoga`).toMatch(re);
      expect(limbs[4].note, `${lang} karana`).toMatch(re);
    }
  });

  it('does not tie the Pada of sunrise to the end of the whole Nakshatra', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const row = rowsOf(book('Odisha', '2027-01-14', lang).data, 'limbs')[2];
      expect(row.value, lang).toMatch(/ପାଦ|पाद|चरण|Pada/);
      expect(row.note, lang).not.toMatch(/ପାଦ|पाद|चरण|Pada/);
    }
  });

  it('never gives the same date or the Samvatsara in two rows', () => {
    for (const stateEn of ['Odisha', 'Tamil Nadu', 'Maharashtra', 'Karnataka', 'Kerala', 'Gujarat', 'West Bengal']) {
      for (const lang of ['or', 'hi', 'en'] as const) {
        const { data, dayInfo } = book(stateEn, '2026-12-23', lang);
        const rows = rowsOf(data, 'limbs').slice(5);
        const values = rows.map((r) => r.value.toLowerCase());
        expect(new Set(values).size, `${stateEn} ${lang}`).toBe(values.length);
        const samvatsara = dayInfo.regionalCalendar?.samvatsara?.[lang];
        const era = dayInfo.regionalCalendar?.primaryEra?.[lang] ?? '';
        if (samvatsara) expect(values.includes(samvatsara.toLowerCase()), `${stateEn} ${lang}`).toBe(!era.includes(samvatsara));
      }
    }
  });

  it('says that it is a Ghata day where that lowers a sign the Chandrabala list calls good', () => {
    // 23 Dec 2026: Moon in Vrishabha (11th from Karka), Wednesday is the Ghata Vaara of Karka
    const rashi = rowsOf(book('Odisha', '2026-12-23', 'hi').data, 'rashifal');
    expect(rashi[3].value).toBe('मध्यम दिन');
    expect(rashi[3].note).toContain('घात वार/तिथि');
    expect(rashi[4].note).not.toContain('घात');
  });

  it('gives day and night lengths that add up to 60 Ghati', () => {
    for (const day of ['2026-12-23', '2026-03-20', '2026-06-21', '2026-09-23']) {
      const { dayInfo } = book('Odisha', day, 'en');
      const dayLen = dayInfo.dinamana!;
      const night = dayInfo.ratrimana!;
      const palas = (dayLen.danda + night.danda) * 60 + dayLen.pala + night.pala;
      expect(Math.abs(palas - 3600), day).toBeLessThanOrEqual(Math.abs(dayLen.totalMinutes + night.totalMinutes - 1440) * 3);
    }
  });
});

describe('The month beside the Tithi of this moment', () => {
  it('is the new month once Purnima (north, Odisha) or Amavasya (south, west) is over', () => {
    // 24 Dec 2026, Puri: Purnima at sunrise, Krishna Pratipada from 06:58 AM, so Pausha has begun
    expect(lunarMonthShift(15, 16, false)).toBe(1);
    expect(lunarMonthShift(15, 16, true)).toBe(0);
    expect(lunarMonthShift(30, 1, true)).toBe(1);
    expect(lunarMonthShift(30, 1, false)).toBe(0);
  });
  it('is still the old month before sunrise of the first day', () => {
    expect(lunarMonthShift(16, 15, false)).toBe(-1);
    expect(lunarMonthShift(1, 30, true)).toBe(-1);
  });
  it('does not move on any other day', () => {
    for (const amanta of [true, false]) for (let n = 2; n <= 14; n++) for (const off of [0, 15]) {
      expect(lunarMonthShift(n + off, n + off + 1 > 30 ? 30 : n + off + 1, amanta)).toBe(0);
    }
  });
});

describe('The night ends at the next sunrise', () => {
  it('for the last Hora and the last Choghadiya alike', () => {
    for (const [stateEn, lat, lon] of [['Ladakh', 34.15, 77.58], ['Kerala', 8.52, 76.94], ['Assam', 26.14, 91.74]] as const) {
      for (const month of [2, 5, 8, 11]) {
        for (let day = 1; day <= 28; day += 9) {
          const today = calculateOdiaCalendarDay(civilDate(2026, month, day), lat, lon, undefined, stateEn);
          const next = calculateOdiaCalendarDay(civilDate(2026, month, day + 1), lat, lon, undefined, stateEn);
          const [, h, m] = /(\d+):(\d+)/.exec(next.panjika.sunrise)!;
          const sunrise = Number(h) * 60 + Number(m);
          const tag = `${stateEn} ${month + 1}/${day}`;
          expect(today.planetaryHoras!.at(-1)!.endMinutes, `${tag} hora`).toBe(sunrise);
          expect(today.choghadiya!.nightChoghadiya.at(-1)!.endMinutes, `${tag} choghadiya`).toBe(sunrise);
        }
      }
    }
  });
});

describe('A good time that lies in Rahu Kaal', () => {
  const at = (startMin: number, endMin: number) => ({ or: 'x', hi: 'x', en: 'x', startMin, endMin });
  const noteOf = (vijaya: ReturnType<typeof at>) =>
    buildShubhAshubhItems({
      language: 'en',
      adv: { vijaya, rahuKaal: at(828, 916) },
      mu: {
        abhijit: { start: '11:58 AM', end: '12:44 PM' },
        rahuKaal: { start: '01:48 PM', end: '03:16 PM' },
        yamaganda: { start: '06:32 AM', end: '07:59 AM' },
        gulika: { start: '09:27 AM', end: '10:54 AM' },
      },
      isAbhijitAuspicious: true,
      formatTime: (s) => s,
    }).find((i) => i.key === 'vijaya')?.note;

  it('says all of it when nothing is left, and names the part otherwise', () => {
    expect(noteOf(at(857, 904))).toBe('All of it is in Rahu Kaal: start nothing new');
    expect(noteOf(at(800, 850))).toMatch(/01:48.*leave that part out/);
    expect(noteOf(at(700, 750))).toBeUndefined();
  });
});

describe('Moon without WebGL', () => {
  it('draws the same phase as a flat picture', () => {
    const svg = renderToStaticMarkup(<MoonPhaseDisc large illum={0.25} waxing ariaLabel="Moon" />);
    expect(svg).toContain(litMoonPath(27, 0.25, true));
    expect(svg).not.toContain('<rect');
  });
});
