import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import {
  DEFAULT_KUNDALI_LOOK,
  KUNDALI_LOOK_KEY,
  dashaRibbon,
  loadKundaliLook,
  mandalPoint,
  moonElongation,
  saveKundaliLook,
  savByHouse,
} from '../core/jataka/kundaliLook';
import { JatakaPhoneHome } from '../components/jataka/JatakaPhoneHome';
import { BACKUP_GROUPS } from '../core/backup/backupData';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  };
}

// Jagatsinghpur, 14 Aug 1995 05:20: Lagna Karka, Moon Meena (Uttara Bhadrapada 2), Krishna Chaturthi.
const chart = calculateBirthChart('T', parseDateTimeWithTimezone('1995-08-14', '05:20', 5.5), 20.2549, 86.1706, 'jsp', 'male', 5.5);
const NOW = Date.UTC(2026, 11, 22); // Ketu Mahadasha (2023–2030), Rahu Antardasha (May 2026 – May 2027)

describe('Kundali page look', () => {
  beforeEach(() => installMemoryStorage());
  it('starts on Mandal and keeps the user\'s pick on the phone', () => {
    expect(loadKundaliLook()).toBe(DEFAULT_KUNDALI_LOOK);
    expect(DEFAULT_KUNDALI_LOOK).toBe('mandal');
    saveKundaliLook('patrika');
    expect(localStorage.getItem(KUNDALI_LOOK_KEY)).toBe('patrika');
    expect(loadKundaliLook()).toBe('patrika');
    localStorage.setItem(KUNDALI_LOOK_KEY, 'something-old');
    expect(loadKundaliLook()).toBe('mandal');
  });
  it('the pick travels with the Drive backup', () => {
    expect(BACKUP_GROUPS.some(g => g.keys.includes(KUNDALI_LOOK_KEY))).toBe(true);
  });
});

describe('Pictures come from the chart', () => {
  it('dasha ribbon: running Ketu / Rahu, today inside the ribbon', () => {
    const r = dashaRibbon(chart, NOW);
    expect(r.maha).toBe('Ketu');
    expect(r.antar).toBe('Rahu');
    expect(r.parts[0].planet).toBe('Ketu');
    expect(r.nowAt).toBeGreaterThan(0);
    expect(r.nowAt).toBeLessThan(0.15);
    expect(r.antarDone).toBeGreaterThan(50);
    expect(r.antarDone).toBeLessThan(70);
    expect(r.parts.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1, 6);
  });
  it('Ashtakavarga by house starts at the Lagna sign', () => {
    const byHouse = savByHouse(chart);
    expect(byHouse[0]).toBe(chart.ashtakavarga.sarvashtakavarga[3]); // Karka
    expect(byHouse.reduce((a, b) => a + b, 0)).toBe(337);
  });
  it('Moon phase: Krishna Chaturthi is past full moon', () => {
    const e = moonElongation(chart);
    expect(e).toBeGreaterThan(216);
    expect(e).toBeLessThan(228);
  });
  it('Mandal wheel: the Lagna on the left, the next sign below it (anticlockwise)', () => {
    const asc = chart.ascendantDegree;
    const lagna = mandalPoint(asc, asc, 100);
    expect(lagna.x).toBeCloseTo(50, 5);
    expect(lagna.y).toBeCloseTo(150, 5);
    const next = mandalPoint(asc + 30, asc, 100);
    expect(next.y).toBeGreaterThan(150);
  });
});

describe('Phone home in the three looks', () => {
  beforeEach(() => installMemoryStorage());
  const render = (look: 'mandal' | 'patrika' | 'rangeen') =>
    renderToStaticMarkup(
      <I18nProvider>
        <JatakaPhoneHome
          language="hi"
          hasDetails
          nativeName="अभिजीत"
          birthLine="१४ अग १९९५"
          rashiSign="Meena"
          rashiLabel="मीन"
          isSampleActive={false}
          onEdit={() => {}}
          onLoadSample={() => {}}
          onResetToMine={() => {}}
          onOpenTool={() => {}}
          onOpenHub={() => {}}
          hubFacts={{ janma: 'उत्तरभाद्रपद', dasha: 'केतु / राहु' }}
          onSave={() => {}}
          chartSlot={<div data-testid="chart-slot" />}
          look={look}
          onChangeLook={() => {}}
          chartData={chart}
          patrikaFacts={[{ label: 'लग्न', value: 'कर्क' }]}
        />
      </I18nProvider>
    );
  it('Mandal: switch, wheel, dasha ribbon and a picture in every tile', () => {
    const html = render('mandal');
    expect(html).toContain('data-testid="kundali-look-switch"');
    expect(html).toContain('aria-checked="true" data-testid="kundali-look-mandal"');
    expect(html).toContain('data-testid="kundali-mandala"');
    expect(html).toContain('data-testid="kundali-dasha-ribbon"');
    for (const id of ['janma', 'chakra', 'upay']) expect(html).toContain(`data-testid="kundali-hub-art-${id}"`);
    expect(html).toContain('data-testid="kundali-bal-bars"');
    for (const id of ['janma', 'chakra', 'bal', 'dasha', 'phal', 'upay']) expect(html).toContain(`data-testid="kundali-hub-${id}"`);
  });
  it('Patrika: paper with the chart, facts and the six options as rows', () => {
    const html = render('patrika');
    expect(html).toContain('data-testid="kundali-look-patrika"');
    expect(html).toContain('dj-patrika');
    expect(html).toContain('data-testid="chart-slot"');
    expect(html).toContain('data-testid="kundali-patrika-facts"');
    expect(html).toContain('अभिजीत की जन्म पत्रिका');
    expect(html).not.toContain('data-testid="kundali-mandala"');
    for (const id of ['janma', 'chakra', 'bal', 'dasha', 'phal', 'upay']) expect(html).toContain(`data-testid="kundali-hub-${id}"`);
  });
  it('Rangeen: wheel, strength bars, ribbon and bright tiles', () => {
    const html = render('rangeen');
    expect(html).toContain('data-testid="kundali-rangeen-bal"');
    expect(html).toContain('data-testid="kundali-dasha-ribbon"');
    expect(html).toContain('dj-look-tile-upay');
    expect(html).toContain('data-testid="kundali-hub-fact-dasha"');
  });
});
