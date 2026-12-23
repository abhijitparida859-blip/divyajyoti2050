import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { buildProfileKey, entitlementService } from '../core/commerce/entitlementService';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';
import { getAllBillingPlans, getPlanBySku, NOT_ON_SALE, type PlanSku } from '../core/commerce/plans';
import { KUNDALI_BOOK_SKUS, TOOL_LOCKS, planFitsKey, samePerson, toolPassKey, type ToolLockId } from '../core/commerce/toolLocks';
import { defaultBookYear } from '../core/commerce/bookShop';
import { BookWall, LockedPart, ToolLockProvider } from '../components/commerce/ToolLock';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { ShadbalaView } from '../components/jataka/ShadbalaView';
import { JaiminiAstrologyView } from '../components/jataka/JaiminiAstrologyView';
import { AshtakavargaMatrixView } from '../components/jataka/AshtakavargaMatrixView';
import { VimsopakaBalaView } from '../components/jataka/VimsopakaBalaView';
import { SpecialLagnasView } from '../components/jataka/SpecialLagnasView';
import { PratyantardashaTimeline } from '../components/jataka/PratyantardashaTimeline';
import { GocharaTransitView } from '../components/jataka/GocharaTransitView';
import { YearlyForecastView } from '../components/jataka/YearlyForecastView';
import { YogasAndPredictions } from '../components/jataka/YogasAndPredictions';
import { ToolArt } from '../components/jataka/look/ToolArt';
import { buildGranthItems, isFreeGranthItem } from '../components/jataka/PhalGranthBook';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    key(i: number) { return Array.from(store.keys())[i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, String(v)); },
  };
}

const chart = calculateBirthChart('Meera Iyer', parseDateTimeWithTimezone('1999-02-18', '10:40', 5.5), 13.0827, 80.2707, 'Chennai', 'female', 5.5);
const KEY = buildProfileKey('Meera Iyer', '1999-02-18', '10:40');
const PAIR = 'arun|1995-03-10|meera|1997-08-21';
const ALL = Object.keys(TOOL_LOCKS) as ToolLockId[];
const KUNDALI = ALL.filter((id) => id.startsWith('kundali:'));
const MILAN = ALL.filter((id) => id.startsWith('milan:'));

const draw = (node: React.ReactNode, sample = false) =>
  renderToStaticMarkup(
    <I18nProvider>
      <ToolLockProvider page="kundali" ownerKey={KEY} sample={sample}>
        {node}
      </ToolLockProvider>
    </I18nProvider>,
  );
const buy = (sku: PlanSku, key?: string) => entitlementService.applyVerifiedPlan(sku, `T-${sku}`, 'sandbox_preview', key);

beforeEach(() => {
  installMemoryStorage();
  localStorage.setItem('divyajyoti_lang', 'en');
  entitlementService.resetSandboxState();
  setFreeForNowForTests({});
});
afterEach(() => setFreeForNowForTests({}));

describe('Locks of the Kundali and Marriage Match tools', () => {
  it('#1 while the app is free nothing is locked', () => {
    expect(ALL.some((id) => entitlementService.isToolOpen(id, KEY))).toBe(false);
    setFreeForNowForTests({ allFree: true });
    expect(ALL.every((id) => entitlementService.isToolOpen(id))).toBe(true);
  });

  it('#2 one ad opens one tool for a day, and a clock that is turned back gives nothing more', () => {
    entitlementService.grantRewardedPass(toolPassKey('kundali:kp'));
    expect(ALL.filter((id) => entitlementService.isToolOpen(id, KEY))).toEqual(['kundali:kp']);
    entitlementService.grantRewardedPass(toolPassKey('kundali:kp'), 24 * 9);
    expect(entitlementService.isToolOpen('kundali:kp', KEY)).toBe(false);
  });

  it('#3 any paid book opens every tool of that Kundali, and of no other', () => {
    for (const sku of KUNDALI_BOOK_SKUS) {
      entitlementService.resetSandboxState();
      buy(sku, `${KEY}|2027`);
      expect(KUNDALI.every((id) => entitlementService.isToolOpen(id, KEY)), sku).toBe(true);
      expect(KUNDALI.some((id) => entitlementService.isToolOpen(id, buildProfileKey('Ravi', '1980-01-01', '05:00'))), sku).toBe(false);
      expect(MILAN.some((id) => entitlementService.isToolOpen(id, PAIR)), sku).toBe(false);
    }
    entitlementService.resetSandboxState();
    buy('pdf_milan_3p', PAIR);
    expect(MILAN.every((id) => entitlementService.isToolOpen(id, PAIR))).toBe(true);
    expect(KUNDALI.some((id) => entitlementService.isToolOpen(id, KEY))).toBe(false);
  });

  it('#4 each item gives exactly its books, and the year book its year', () => {
    const open = () => (['full', 'year', 'maha'] as const).filter((m) => entitlementService.canExportKundaliPdf(m, KEY, 2027).allowed);
    const gives: Record<string, string[]> = {
      pdf_full_life: ['full'],
      pdf_year_365: ['year'],
      pdf_maha_199: ['maha'],
      pdf_year_life_199: ['full', 'year'],
      pdf_three_299: ['full', 'year', 'maha'],
    };
    for (const sku of KUNDALI_BOOK_SKUS) {
      entitlementService.resetSandboxState();
      buy(sku, `${KEY}|2027`);
      expect(open(), sku).toEqual(gives[sku]);
      expect(entitlementService.canExportKundaliPdf('year', KEY, 2028).allowed, sku).toBe(false);
      expect(entitlementService.canExportKundaliPdf('short', KEY).allowed, sku).toBe(true);
    }
  });

  it('#5 one corrected birth detail costs nothing, another person does', () => {
    buy('pdf_full_life', KEY);
    expect(entitlementService.canExportKundaliPdf('full', buildProfileKey('Mira Iyer', '1999-02-18', '10:40')).allowed).toBe(true);
    expect(entitlementService.canExportKundaliPdf('full', buildProfileKey('Meera Iyer', '1999-02-18', '10:46')).allowed).toBe(true);
    expect(entitlementService.canExportKundaliPdf('full', buildProfileKey('Meera Iyer', '1999-03-18', '10:46')).allowed).toBe(false);
    // Two people without a name are not one person because of an equal time
    expect(samePerson('|1999-02-18|10:40', '|1980-05-05|10:40')).toBe(false);
  });

  it('#6 no money is taken for an item that could be given to nobody', async () => {
    for (const sku of [...KUNDALI_BOOK_SKUS, 'pdf_milan_3p', 'milan_love_cert_29', 'japa_cert_19'] as PlanSku[]) {
      const res = await entitlementService.purchasePlan(sku);
      expect(res.success, sku).toBe(false);
    }
    expect(planFitsKey('pdf_full_life', PAIR)).toBe(false);
    expect(planFitsKey('pdf_milan_3p', KEY)).toBe(false);
    expect(planFitsKey('pdf_milan_3p', PAIR)).toBe(true);
    expect(planFitsKey('pro_annual', undefined)).toBe(true);
    expect(entitlementService.getState().unlockedFullPdfKeys).toEqual([]);
  });

  it('#7 the prices are the decided ones and every book is in the billing list', () => {
    const price = Object.fromEntries(KUNDALI_BOOK_SKUS.map((s) => [s, getPlanBySku(s)?.priceInr]));
    expect(price).toEqual({ pdf_three_299: 299, pdf_year_life_199: 199, pdf_maha_199: 199, pdf_full_life: 149, pdf_year_365: 99 });
    const listed = getAllBillingPlans().map((p) => p.sku);
    expect(KUNDALI_BOOK_SKUS.every((s) => listed.includes(s))).toBe(true);
    expect(new Set(getAllBillingPlans().map((p) => p.playProductId)).size).toBe(getAllBillingPlans().length);
    expect(NOT_ON_SALE.has('kundali_short_pdf_29')).toBe(true);
    expect(defaultBookYear(new Date(2026, 5, 1))).toBe(2026);
    expect(defaultBookYear(new Date(2026, 11, 23))).toBe(2027);
  });

  it('#8 a part lock shows its free part, and the locked values are not in the page', () => {
    const views: [ToolLockId, React.ReactNode, string, string][] = [
      ['kundali:shadbala', <ShadbalaView shadbala={chart.shadbala} />, 'Rupas', '>Naisarg<'],
      ['kundali:jaimini', <JaiminiAstrologyView jaimini={chart.jaimini} />, chart.jaimini.charaKarakas[0].karakaName.en, chart.jaimini.charaKarakas[1].karakaName.en],
      ['kundali:ashtakavarga', <AshtakavargaMatrixView ashtakavarga={chart.ashtakavarga} />, 'SARVASHTAKAVARGA', 'ashtaka-pick-Guru'],
      ['kundali:vimsopaka', <VimsopakaBalaView vimsopakaBala={chart.vimsopakaBala} />, 'Lowest Vimsopaka', chart.vimsopakaBala.planets.Surya.significance.en.slice(0, 24)],
      ['kundali:lagnas', <SpecialLagnasView specialLagnas={chart.specialLagnas} />, 'Indu', chart.specialLagnas.upagrahas[0].name.en],
      ['kundali:gochar', <GocharaTransitView gochara={chart.gochara} birthMs={new Date(chart.dateTime).getTime()} moonSign={chart.planets.Chandra.signIndex} />, 'Sade Sati', 'gochara-life-sadesati'],
      ['kundali:varsh', <YearlyForecastView chartData={chart} />, 'Tajika Muntha', 'kundali-year-counts'],
      ['kundali:dasha', <PratyantardashaTimeline dashas={chart.dashas} currentDasha={chart.currentDasha} />, 'Antar', '(Pratyantar'],
    ];
    for (const [id, node, free, hidden] of views) {
      const card = `tool-lock-${id.replace(':', '-')}`;
      const shut = draw(node);
      expect(shut.includes(free), id).toBe(true);
      expect(shut.includes(card), id).toBe(true);
      expect(shut.includes(hidden), id).toBe(false);
      const sample = draw(node, true);
      expect(sample.includes(card), id).toBe(false);
      if (id !== 'kundali:dasha') expect(sample.includes(hidden), id).toBe(true);
      // Without a provider (PDF sheets) nothing is locked
      expect(renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>), id).not.toContain('tool-lock-');
    }
  });

  it('#9 a dosha, its cancellation and its remedy are never behind a lock', () => {
    const html = draw(
      <YogasAndPredictions viewType="yogas" yogas={chart.yogas} predictions={chart.predictions} kalaSarpa={chart.kalaSarpa} manglik={chart.manglik} sadeSati={chart.gochara.sadeSati} />,
    );
    expect(html).toContain('tool-lock-kundali-granth');
    expect(html).toContain('Manglik');
    const items = buildGranthItems(chart, 'en', { tRashi: (s) => String(s), tGraha: (s) => String(s), tNakshatra: (s) => String(s), formatNumber: (n) => String(n), padaLabel: 'Pada' }, '18 Feb 1999');
    const free = items.filter(isFreeGranthItem).map((i) => i.key);
    expect(free).toEqual(expect.arrayContaining(['parichay-name', 'dosha-manglik', 'dosha-kalasarpa', 'dosha-sadesati', 'dosha-note', 'ratna-0']));
    expect(items.filter((i) => !isFreeGranthItem(i)).length).toBeGreaterThan(20);
    for (const id of ALL) expect(TOOL_LOCKS[id].inside.en.toLowerCase()).not.toMatch(/remedy|remedies|danger|warning/);
  });

  it('#10 the picture above a locked tool does not show what is locked', () => {
    for (const tool of ['kp', 'chalit', 'avasthas', 'jaimini', 'vimsopaka', 'specialLagnas'] as const) {
      expect(draw(<ToolArt tool={tool} chart={chart} look="aakash" />), tool).toBe('');
      expect(draw(<ToolArt tool={tool} chart={chart} look="aakash" />, true), tool).toContain(`kundali-art-${tool}`);
    }
    expect(draw(<ToolArt tool="shadbala" chart={chart} look="aakash" />)).toContain('kundali-art-shadbala');
  });

  it('#11 the words are there in three languages, with the price from the price list', () => {
    for (const lang of ['or', 'hi', 'en']) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = draw(<LockedPart id="kundali:kp">SECRET</LockedPart>);
      expect(html).not.toContain('SECRET');
      expect(html).toContain(TOOL_LOCKS['kundali:kp'].name[lang as 'or']);
      expect(html).toContain({ or: '₹୯୯', hi: '₹९९', en: '₹99' }[lang]);
      const wall = draw(<BookWall hidden={38} price="₹149" buyLabel="B" onBuy={() => {}} />);
      expect(wall).toContain({ or: '୩୮', hi: '३८', en: '38' }[lang]);
    }
    setFreeForNowForTests({ adsOff: true });
    expect(draw(<LockedPart id="kundali:kp">SECRET</LockedPart>)).not.toContain('Watch 1 ad');
  });
});
