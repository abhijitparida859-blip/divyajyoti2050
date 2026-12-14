import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider, useI18n } from '../localization/i18n';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { getRecommendedPanjikaForState } from '../core/panjika/indianStateFestivals';
import { civilDate } from '../core/astronomy/istTime';
import { scanUpcomingFestivals } from '../components/home/UpcomingFestivals';
import {
  PANCHANG_BOOK_PAGE_COUNT,
  buildPanchangBook,
  type BookRow,
  type PanchangBookData,
} from '../components/panjika/panchangBook';
import { PanchangBookPage } from '../components/panjika/PanchangBookPages';
import { PanjikaBookCard, buildShubhAshubhItems, type FestivalPreviewItem } from '../components/panjika/PanjikaTodayCards';
import { PANCHANG_BOOK_PDF_PASS, entitlementService } from '../core/commerce/entitlementService';
import { isDecorMotionCalm } from '../core/ui/appearance';

// Panchang book (Dec 2026): the page-turn "book" of one day and its PDF are built only from
// engine output. Every State/UT × OR/HI/EN must give all 15 pages with real values — no NaN /
// undefined / broken text, no Odisha-only text outside Odisha — and the same Rahu Kaal,
// Choghadiya, 24 Horas, 12 Lagnas and 12 Rashis as the Panchang page.

const ODIA_RE = /[଀-୿]/;
const BROKEN_RE = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]|\bnull\b/;
const ODISHA_ONLY = ['Kalia Panjika', 'Kohinoor Press', 'Gajapati', 'ରତ୍ନସିଂହାସନ', 'କୋହିନୂର', 'Amrita Bela', 'अमृत बेला', 'Odia Belas', 'ओड़िया बेला'];
const PAGE_IDS = ['cover', 'contents', 'limbs', 'sun-moon', 'timings', 'day-wheel', 'rules', 'choghadiya', 'hora-day', 'hora-night', 'lagna', 'rashifal', 'festivals', 'gita', 'back'];
const DATES = ['2026-12-05', '2026-10-20'];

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

function allRows(data: PanchangBookData): BookRow[] {
  return data.pages.flatMap((pg) => (pg.sections || []).flatMap((s) => s.rows));
}

function page(data: PanchangBookData, id: string) {
  const pg = data.pages.find((x) => x.id === id);
  if (!pg) throw new Error(`missing page ${id}`);
  return pg;
}

describe('Panchang book — all 36 States/UTs × OR/HI/EN', () => {
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;
  const origSS = (globalThis as { sessionStorage?: Storage }).sessionStorage;

  beforeEach(() => installMemoryStorage());
  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = origSS;
  });

  const STATES = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).sort();

  it('covers exactly 36 States/UTs and 15 pages', () => {
    expect(STATES).toHaveLength(36);
    expect(PANCHANG_BOOK_PAGE_COUNT).toBe(PAGE_IDS.length);
  });

  for (const stateEn of STATES) {
    it(`${stateEn}: every page is complete and clean in OR/HI/EN`, () => {
      const d = placeFor(stateEn);
      const isOdishaState = stateEn === 'Odisha';
      // Same edition the page picks for this State (Odisha: Mukti Mandap → srimandir)
      const editionId = isOdishaState ? 'srimandir' : getRecommendedPanjikaForState(stateEn);

      for (const selectedDate of DATES) {
        const [y, m, dd] = selectedDate.split('-').map(Number);
        const dayInfo = calculateOdiaCalendarDay(civilDate(y, m - 1, dd), d.lat, d.lon, editionId, stateEn);
        const { upcoming } = scanUpcomingFestivals({
          latitude: d.lat,
          longitude: d.lon,
          selectedDate,
          editionId,
          stateEn,
          maxCount: 6,
          startOffset: 1,
          maxDays: 60,
        });

        for (const lang of ['or', 'hi', 'en'] as const) {
          const i18n = captureI18n(lang);
          const tag = `${stateEn} ${selectedDate} (${lang})`;
          const placeLabel = `${lang === 'or' ? d.or : lang === 'hi' ? d.hi : d.en}, ${stateEn}`;
          const preview: FestivalPreviewItem[] = upcoming.map((f) => ({
            iso: f.iso,
            title: lang === 'or' ? f.titleOr : lang === 'hi' ? f.titleHi : f.titleEn,
            dateLabel: f.iso,
            daysAway: f.daysAway,
            isHoliday: f.isHoliday,
          }));
          const data = buildPanchangBook({
            i18n: {
              language: i18n.language,
              t: i18n.t,
              tVaara: i18n.tVaara,
              tNakshatra: i18n.tNakshatra,
              tYoga: i18n.tYoga,
              tKarana: i18n.tKarana,
              tKaranaType: i18n.tKaranaType,
              tTithiFromKey: i18n.tTithiFromKey,
              tGraha: i18n.tGraha,
              formatNumber: i18n.formatNumber,
              formatTime: i18n.formatTime,
            },
            dayInfo,
            selectedDate,
            latitude: d.lat,
            longitude: d.lon,
            isOdishaState,
            isViewingToday: false,
            placeLabel,
            dateLabel: selectedDate,
            regionalDateLine: '',
            paddhatiLabel: editionId,
            upcoming: preview,
          });

          // 14 pages in book order
          expect(data.pages.map((p) => p.id), tag).toEqual(PAGE_IDS);
          // The tithi name already carries its paksha — never "कृष्ण पक्ष द्वादशी · कृष्ण पक्ष"
          const pakshaRe = lang === 'hi' ? /पक्ष/g : lang === 'or' ? /ପକ୍ଷ/g : /Shukla|Krishna/g;
          expect(data.tithiLine.match(pakshaRe)?.length ?? 0, `${tag} paksha twice in "${data.tithiLine}"`).toBe(1);
          const tithiRow = page(data, 'limbs').sections![0].rows[0];
          expect(tithiRow.value.match(pakshaRe)?.length ?? 0, `${tag} paksha twice in "${tithiRow.value}"`).toBe(1);
          expect(data.fileName).toBe(`DivyaJyoti_Panchang_${selectedDate}.pdf`);

          // Every row has a label and no broken value
          for (const r of allRows(data)) {
            expect(r.label.trim().length, `${tag} empty label`).toBeGreaterThan(0);
            const txt = `${r.label} | ${r.value} | ${r.note ?? ''}`;
            expect(txt.match(BROKEN_RE), `${tag} broken row "${txt}"`).toBeNull();
          }

          // Same Shubh-Ashubh windows as the Panchang page
          const p = dayInfo.panjika;
          const items = buildShubhAshubhItems({
            language: lang,
            adv: dayInfo.advanceMuhurtas,
            mu: p.muhurtas,
            isAbhijitAuspicious: p.muhurtas.abhijit.isAuspicious !== false,
            formatTime: i18n.formatTime,
          });
          const rahu = items.find((x) => x.key === 'rahu');
          expect(rahu, `${tag} rahu`).toBeTruthy();
          const timingRows = page(data, 'timings').sections!.flatMap((s) => s.rows);
          expect(timingRows.some((r) => r.label === rahu!.label && r.value === rahu!.window && r.tone === 'bad'), `${tag} rahu row`).toBe(true);
          expect(page(data, 'timings').sections!.length, `${tag} Odia belas only in Odisha`).toBe(isOdishaState ? 2 : 1);

          // Choghadiya: 8 day slots from sunrise + 8 night slots from sunset
          const cg = page(data, 'choghadiya').sections!;
          expect(cg.map((s) => s.rows.length), `${tag} choghadiya`).toEqual([8, 8]);
          expect(cg[0].rows[0].value.startsWith(i18n.formatTime(p.sunrise).split(' ')[0]), `${tag} day choghadiya starts at sunrise`).toBe(true);
          expect(cg[0].rows[7].value.endsWith(i18n.formatTime(p.sunset)), `${tag} day choghadiya ends at sunset`).toBe(true);
          expect(cg[1].rows[0].value.startsWith(i18n.formatTime(p.sunset).split(' ')[0]), `${tag} night choghadiya starts at sunset`).toBe(true);

          // 24 Horas, 12 Lagnas, 12 Rashis, 2 Gita verses
          expect(page(data, 'hora-day').sections![0].rows, `${tag} day horas`).toHaveLength(12);
          expect(page(data, 'hora-night').sections![0].rows, `${tag} night horas`).toHaveLength(12);
          expect([12, 13, 14], `${tag} lagnas`).toContain(page(data, 'lagna').sections![0].rows.length);
          expect(page(data, 'rashifal').sections![0].rows, `${tag} rashis`).toHaveLength(12);
          expect(page(data, 'gita').shlokas, `${tag} verses`).toHaveLength(2);
          for (const s of page(data, 'gita').shlokas!) {
            expect(s.sanskrit.trim().length && s.meaning.trim().length && s.reference.trim().length, `${tag} verse`).toBeTruthy();
          }
          if (preview.length) {
            expect(page(data, 'festivals').sections!.length, `${tag} coming festivals`).toBe(2);
          }

          // Render every page (screen + PDF) and check the visible text
          let book = '';
          const renderedRows = { screen: 0, print: 0 };
          for (let i = 0; i < data.pages.length; i++) {
            for (const variant of ['screen', 'print'] as const) {
              const html = renderToStaticMarkup(
                <PanchangBookPage data={data} index={i} formatNumber={i18n.formatNumber} variant={variant} onJump={() => {}} />
              );
              expect(html, `${tag} page ${data.pages[i].id}`).toContain(`data-testid="panchang-book-page-${data.pages[i].id}"`);
              if (variant === 'print') expect(html).toContain(`data-book-print-page="${data.pages[i].id}"`);
              if (variant === 'screen') book += ` ${html.replace(/<[^>]+>/g, ' ')}`;
              renderedRows[variant] += html.match(/data-book-row=""/g)?.length ?? 0;
            }
          }
          // Every data row is printed on screen and in the PDF
          expect(renderedRows, `${tag} rendered rows`).toEqual({ screen: allRows(data).length, print: allRows(data).length });
          const contents = renderToStaticMarkup(
            <PanchangBookPage data={data} index={1} formatNumber={i18n.formatNumber} variant="screen" onJump={() => {}} />
          );
          expect(contents.match(/data-testid="panchang-book-toc-/g)?.length, `${tag} contents`).toBe(PAGE_IDS.length - 2);

          expect(book, `${tag} place`).toContain(placeLabel);
          // Odia: the almanac is "ପାଞ୍ଜି" (not "ପଞ୍ଜି"); the app name is "… ବୈଦିକ ପଞ୍ଚାଙ୍ଗ"
          if (lang === 'or') {
            expect(book, `${tag} misspelt ପାଞ୍ଜି`).not.toMatch(/ପଞ୍ଜି(?!କ)/);
            expect(data.title).toContain('ପାଞ୍ଜି');
            expect(data.brandLine).toBe('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ');
          }
          const broken = book.match(BROKEN_RE);
          expect(broken, `${tag} broken text near "${broken ? book.slice(Math.max(0, broken.index! - 60), broken.index! + 40) : ''}"`).toBeNull();
          if (!isOdishaState) {
            for (const bad of ODISHA_ONLY) {
              expect(book, `${tag} leaked Odisha-only text "${bad}"`).not.toContain(bad);
            }
            if (lang !== 'or') {
              const mm = book.match(ODIA_RE);
              expect(mm, `${tag} shows Odia script near "${mm ? book.slice(Math.max(0, mm.index! - 40), mm.index! + 30) : ''}"`).toBeNull();
            }
          }
        }
      }
    }, 60000);
  }
});

describe('Panchang book card, PDF pass and calm decor', () => {
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;
  const origSS = (globalThis as { sessionStorage?: Storage }).sessionStorage;

  beforeEach(() => installMemoryStorage());
  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = origSS;
  });

  it('book card shows open + PDF buttons and the page count in OR/HI/EN', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const i18n = captureI18n(lang);
      const html = renderToStaticMarkup(
        <PanjikaBookCard
          language={lang}
          formatNumber={i18n.formatNumber}
          pageCount={PANCHANG_BOOK_PAGE_COUNT}
          isViewingToday
          dateLabel="5 Dec 2026"
          onOpen={() => {}}
          onOpenPdf={() => {}}
        />
      );
      for (const id of ['panjika-book-card', 'panjika-book-open', 'panjika-book-pdf']) {
        expect(html, `${lang} ${id}`).toContain(`data-testid="${id}"`);
      }
      expect(html).toContain('dj-gloss');
      expect(html).toContain('data-dj-decor="twinkle"');
      expect(html).toContain(i18n.formatNumber(PANCHANG_BOOK_PAGE_COUNT));
      if (lang !== 'or') expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(ODIA_RE);
    }
  });

  it('PDF is locked on free, opens after a rewarded ad (24h pass)', () => {
    entitlementService.resetSandboxState();
    expect(entitlementService.getPanchangBookPdfAccess()).toEqual({ allowed: false, via: 'locked' });
    entitlementService.grantRewardedPass(PANCHANG_BOOK_PDF_PASS);
    expect(entitlementService.getPanchangBookPdfAccess()).toEqual({ allowed: true, via: 'rewarded' });
    entitlementService.resetSandboxState();
    expect(entitlementService.getPanchangBookPdfAccess().allowed).toBe(false);
  });

  it('twinkling stars hold still on 3D Lite and move on Full', () => {
    expect(isDecorMotionCalm('lite')).toBe(true);
    expect(isDecorMotionCalm('full')).toBe(false);
  });
});
