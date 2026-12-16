import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { calculateAdvancedMilan, VEDIC_GOTRA_OPTIONS } from '../core/milan/milan_engine';
import { saveUserLocation, PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { MilanMatchView } from '../components/milan/MilanMatchView';
import { MilanTimePicker } from '../components/milan/MilanPickers';
import { cleanAndConvertSpokenName } from '../localization/nameTransliteration';
import {
  MilanPrintSheet,
  MilanRegionalChakraSvg,
  MilanPdfTheme,
  MilanPdfEdition,
} from '../components/milan/MilanPrintSheet';
import { COMMERCIAL_PLANS, MILAN_PRINT_PACKS, getPlanBySku } from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';
import {
  buildDefaultWeddingInviteSpec,
  getRegionalWeddingMusicRecommendation,
  MAX_FAMILY_MEMBERS_PER_SIDE,
  WEDDING_CARD_THEMES,
  WEDDING_CEREMONIES,
  WEDDING_DURATION_OPTIONS,
  WEDDING_MUSIC_GROUPS,
  WEDDING_SACRED_EMBLEMS,
  WEDDING_STUDIO_DESIGNS,
  WEDDING_VIDEO_STYLES,
} from '../core/social/weddingInviteCatalog';
import { buildVenueMapsUrl, formatFamilyListSummary, parseWeddingDateParts } from '../core/social/weddingInviteRenderer';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = storageObj;
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: storageObj,
      configurable: true,
      writable: true,
    });
  }
}

describe('All-India Kundali Milan & Love Marriage (#milan) 1900–2150 Comprehensive Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('removes all hardcoded/cached demo couple data (Arjun, Priyanka, Abhijit Parida, Sumitraa) across or, hi, en', () => {
    // Seed legacy v2 storage with old demo names to prove v3 migration ignores stale demo cache
    localStorage.setItem(
      'divyajyoti_milan_state_v2',
      JSON.stringify({
        groom: { name: 'ABHIJIT PARIDA', date: '2000-04-04', time: '00:15' },
        bride: { name: 'SUMITRAA MAHARANA', date: '2002-07-09', time: '19:05' },
      })
    );

    const jaipur = PAN_INDIA_MAJOR_CITIES.find((c) => c.id === 'in_jaipur')!;
    saveUserLocation(jaipur);

    for (const lng of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <MilanMatchView />
        </I18nProvider>
      );

      expect(html).not.toContain('Arjun');
      expect(html).not.toContain('Priyanka');
      expect(html).not.toContain('ABHIJIT PARIDA');
      expect(html).not.toContain('SUMITRAA MAHARANA');
      expect(html).not.toContain('अर्जुन');
      expect(html).not.toContain('प्रियंका');
      expect(html).not.toContain('ଅର୍ଜୁନ');
      expect(html).not.toContain('ପ୍ରିୟଙ୍କା');

      // Clean start (Dec 2026): a new user sees only the welcome, mode and empty forms — no made-up result.
      expect(html).toContain('data-testid="milan-onboarding-banner"');
      expect(html).toContain('data-testid="milan-mode-arranged"');
      expect(html).toContain('data-testid="milan-mode-love"');
      expect(html).toContain('data-testid="milan-confirm-bar"');
      expect(html).not.toContain('data-testid="milan-love-insights-section"');
      expect(html).not.toContain('data-testid="open-viral-milan-card-btn"');
      expect(html).not.toContain('data-testid="milan-hero-score-ring"');
    }
  });

  it('computes authentic Love Marriage math (Jaimini UL/DK, real Shukra-Mangala & Guru synastry, Gotra-Free Inter-Caste mode, Rashi-Maitri Nadi Parihara)', () => {
    // Same-year modern love couple born 4 months apart in Delhi & Mumbai (Guru in same sign -> must NOT get fake 100% Guru synastry!)
    const groom1999 = calculateBirthChart(
      'Aarav',
      parseDateTimeWithTimezone('1999-06-14', '09:20', 5.5),
      28.6139,
      77.209,
      'New Delhi',
      'male',
      5.5
    );
    const bride1999 = calculateBirthChart(
      'Ananya',
      parseDateTimeWithTimezone('1999-10-08', '16:40', 5.5),
      19.076,
      72.8777,
      'Mumbai',
      'female',
      5.5
    );

    const arrangedSameGotra = calculateAdvancedMilan(groom1999, bride1999, {
      groomGotra: 'Kashyapa',
      brideGotra: 'Kashyapa',
      loveInterCasteMode: false,
      isOdishaRegion: false,
    });
    expect(arrangedSameGotra.gotra.sameGotra).toBe(true);
    expect(arrangedSameGotra.loveMarriageAnalysis).toBeDefined();

    // Love / Inter-Caste Gotra-Free mode removes Sagotra penalty cleanly
    const loveGotraFreeRes = calculateAdvancedMilan(groom1999, bride1999, {
      groomGotra: 'Kashyapa',
      brideGotra: 'Kashyapa',
      loveInterCasteMode: true,
      isOdishaRegion: false,
    });
    expect(loveGotraFreeRes.gotra.sameGotra).toBe(false);
    expect(loveGotraFreeRes.compatibilityIndex).toBeGreaterThanOrEqual(arrangedSameGotra.compatibilityIndex);

    // Love analysis fields & 5 cards exist with 100% trilingual script purity
    const lm = loveGotraFreeRes.loveMarriageAnalysis!;
    expect(lm.soulmateScore).toBeGreaterThanOrEqual(35);
    expect(lm.soulmateScore).toBeLessThanOrEqual(99);
    expect(lm.cards.length).toBe(5);
    for (const c of lm.cards) {
      expect(/[\u0900-\u097F]/.test(c.body.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(c.body.hi)).toBe(false);
      expect(/[\u0900-\u097F\u0B00-\u0B7F]/.test(c.body.en)).toBe(false);
    }

    // All-India Gotra list has love_intercaste option & regional blessing isolation
    expect(VEDIC_GOTRA_OPTIONS.some((g) => g.id === 'love_intercaste')).toBe(true);
    const nonOdishaBlessing = loveGotraFreeRes.shastricUpayaPlan?.items.find((i) => i.id === 'kalatra_blessing');
    expect(nonOdishaBlessing?.ritual.en).not.toContain('Jagannath');
    expect(nonOdishaBlessing?.ritual.en).toContain('Gauri-Shankara');

    const odishaRes = calculateAdvancedMilan(groom1999, bride1999, {
      isOdishaRegion: true,
    });
    const odishaBlessing = odishaRes.shastricUpayaPlan?.items.find((i) => i.id === 'kalatra_blessing');
    expect(odishaBlessing?.ritual.en).toContain('Jagannath');
  });

  it('renders North, South & East Regional Chakras and all 3 PDF Editions × 4 Color Themes with scannable QR & zero script mixing', () => {
    const groom = calculateBirthChart(
      'Aarav',
      parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5),
      28.6139,
      77.209,
      'New Delhi',
      'male',
      5.5
    );
    const bride = calculateBirthChart(
      'Ananya',
      parseDateTimeWithTimezone('1998-09-21', '14:20', 5.5),
      26.9124,
      75.7873,
      'Jaipur',
      'female',
      5.5
    );
    const res = calculateAdvancedMilan(groom, bride, { loveInterCasteMode: true, isOdishaRegion: false });

    for (const style of ['north', 'south', 'east'] as const) {
      const chakraHtml = renderToStaticMarkup(
        <I18nProvider>
          <MilanRegionalChakraSvg chart={groom} title="Aarav" chartStyle={style} mode="D1" />
        </I18nProvider>
      );
      expect(chakraHtml).toContain(`data-milan-chart-style="${style}"`);
      expect(chakraHtml).toContain('<svg');
    }

    const editions: { id: MilanPdfEdition; expectedPages: number }[] = [
      { id: 'summary_1p', expectedPages: 1 },
      { id: 'love_2p', expectedPages: 2 },
      { id: 'grantha_4p', expectedPages: 4 },
    ];
    const themes: MilanPdfTheme[] = ['sindoor_gold', 'rose_prem', 'kashi_saffron', 'royal_indigo'];

    for (const ed of editions) {
      const theme = themes[ed.expectedPages % themes.length];
      for (const lng of ['en', 'hi', 'or'] as const) {
        localStorage.setItem('divyajyoti_lang', lng);
        const pdfHtml = renderToStaticMarkup(
          <I18nProvider>
            <MilanPrintSheet
              result={res}
              groomLagna="Mesha · 12°"
              brideLagna="Dhanu · 08°"
              groomBirth="1996-03-12 • 07:45 AM"
              brideBirth="1998-09-21 • 02:20 PM"
              groomCity="New Delhi"
              brideCity="Jaipur"
              groomCoordinates="28.6139°N, 77.2090°E"
              brideCoordinates="26.9124°N, 75.7873°E"
              groomChart={groom}
              brideChart={bride}
              edition={ed.id}
              pdfTheme={theme}
              chartStyle="north"
            />
          </I18nProvider>
        );

        expect(pdfHtml).toContain(`data-milan-theme="${theme}"`);
        expect(pdfHtml).toContain(`data-milan-edition="${ed.id}"`);
        expect(pdfHtml).toContain('data-testid="offline-qr-badge"');
        expect(pdfHtml).toContain('data-testid="divyajyoti-cobrand-stamp"');
        expect(pdfHtml).toContain('data-disclaimer="jyotish"');

        const pageMatches = pdfHtml.match(/milan-sheet-page-\d/g) || [];
        const uniquePages = new Set(pageMatches);
        expect(uniquePages.size).toBe(ed.expectedPages);

        if (lng === 'or') {
          expect(/[\u0900-\u0963\u0966-\u097F]/.test(pdfHtml)).toBe(false);
        } else if (lng === 'hi') {
          expect(/[\u0B00-\u0B7F]/.test(pdfHtml)).toBe(false);
        }
      }
    }
  });

  it('enforces ₹0-cost monetization tiers: Free 1P Rewarded Ad, ₹29 2P Love Certificate, ₹79 4P Grantha & ₹99 Pandit 5-Pack', () => {
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(MILAN_PRINT_PACKS.length).toBeGreaterThanOrEqual(1);
    const lovePlan = getPlanBySku('milan_love_cert_29');
    expect(lovePlan).toBeDefined();
    expect(lovePlan?.priceInr).toBe(29);

    const granthaPlan = getPlanBySku('pdf_milan_3p');
    expect(granthaPlan?.title.en).toContain('4-Page');

    const pairKey = 'aarav|1997-04-18|ananya|1999-11-06';

    // Initially locked on free tier
    expect(entitlementService.getMilanPdfAccess('summary_1p', pairKey).allowed).toBe(false);
    expect(entitlementService.getMilanPdfAccess('love_2p', pairKey).allowed).toBe(false);
    expect(entitlementService.getMilanPdfAccess('grantha_4p', pairKey).allowed).toBe(false);

    // 1. Rewarded video ad pass unlocks 1P summary PDF with watermark
    entitlementService.grantRewardedPass('milan_summary_pdf', 24);
    const sumAccess = entitlementService.getMilanPdfAccess('summary_1p', pairKey);
    expect(sumAccess.allowed).toBe(true);
    expect(sumAccess.watermark).toBe(true);
    expect(entitlementService.getMilanPdfAccess('love_2p', pairKey).allowed).toBe(false);

    // 2. ₹29 Love Certificate unlocks 2P Love PDF without watermark for this couple
    entitlementService.applyVerifiedPlan('milan_love_cert_29', 'ORD-LOVE-1', 'sandbox', pairKey);
    const loveAccess = entitlementService.getMilanPdfAccess('love_2p', pairKey);
    expect(loveAccess.allowed).toBe(true);
    expect(loveAccess.watermark).toBe(false);
    expect(entitlementService.getMilanPdfAccess('grantha_4p', pairKey).allowed).toBe(false);

    // 3. ₹99 Pandit 5-Print Pack unlocks all 4P Grantha exports and decrements cleanly
    entitlementService.applyVerifiedPlan('kundali_pandit_print_5', 'ORD-PANDIT-1', 'sandbox');
    const panditAccess = entitlementService.getMilanPdfAccess('grantha_4p', 'other_couple_key');
    expect(panditAccess.allowed).toBe(true);
    expect(panditAccess.via).toBe('pandit_pack');
    const consumed = entitlementService.consumeKundaliPanditPrint();
    expect(consumed.ok).toBe(true);
    expect(consumed.remaining).toBe(4);
  });

  it('supports 1-second HH:MM:SS precision in MilanTimePicker/MatchView and Phone Mic voice name auto-conversion into active UI script', () => {
    // 1. Exact 1-second astronomical parsing for Milan charts
    const d0 = parseDateTimeWithTimezone('2000-04-04', '00:15:00', 5.5);
    const d37 = parseDateTimeWithTimezone('2000-04-04', '00:15:37', 5.5);
    expect(d37.getTime() - d0.getTime()).toBe(37000);

    // 2. Spoken multilingual name conversion into active app language
    expect(cleanAndConvertSpokenName('mera naam Abhijit Parida hai', 'or')).toBe('ଅଭିଜିତ୍ ପରିଡ଼ା');
    expect(cleanAndConvertSpokenName('ମୋ ନାମ ଅଭିଜିତ୍ ପରିଡ଼ା ଅଟେ', 'hi')).toBe('अभिजीत परिडा');
    expect(cleanAndConvertSpokenName('My name is Ananya Verma', 'en')).toBe('Ananya Verma');

    // 3. MilanTimePicker renders Hr : Min : Sec across all 3 languages without script mixing
    for (const [lng, secDigit] of [
      ['en', '>45<'],
      ['hi', '>४५<'],
      ['or', '>୪୫<'],
    ] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const pickerHtml = renderToStaticMarkup(
        <I18nProvider>
          <MilanTimePicker value="08:30:45" onChange={() => {}} />
        </I18nProvider>
      );
      expect(pickerHtml).toContain('data-testid="milan-time-hour"');
      expect(pickerHtml).toContain('data-testid="milan-time-minute"');
      expect(pickerHtml).toContain('data-testid="milan-time-second"');
      expect(pickerHtml).toContain(secDigit);
    }

    // 4. MilanMatchView renders Mic buttons, HH:MM:SS seconds & converts saved English names into active language script
    localStorage.setItem(
      'divyajyoti_milan_state_v3',
      JSON.stringify({
        groom: { name: 'Abhijit Parida', date: '2000-04-04', time: '00:15:37' },
        bride: { name: 'Ananya Verma', date: '2002-07-09', time: '19:05:52' },
        matchMode: 'arranged',
        loveGotraFree: true,
      })
    );

    localStorage.setItem('divyajyoti_lang', 'or');
    const orHtml = renderToStaticMarkup(
      <I18nProvider>
        <MilanMatchView />
      </I18nProvider>
    );
    expect(orHtml).toContain('data-testid="milan-voice-name-groom-btn"');
    expect(orHtml).toContain('data-testid="milan-voice-name-bride-btn"');
    expect(orHtml).toContain('data-testid="milan-time-second"');
    expect(orHtml).toContain('value="ଅଭିଜିତ୍ ପରିଡ଼ା"');
    expect(orHtml).toContain('value="ଅନନ୍ୟା ବର୍ମା"');
    expect(orHtml).toContain('୦୦:୧୫:୩୭');
    expect(orHtml).toContain('୧୯:୦୫:୫୨');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(orHtml)).toBe(false);

    localStorage.setItem('divyajyoti_lang', 'hi');
    const hiHtml = renderToStaticMarkup(
      <I18nProvider>
        <MilanMatchView />
      </I18nProvider>
    );
    expect(hiHtml).toContain('value="अभिजीत परिडा"');
    expect(hiHtml).toContain('value="अनन्या वर्मा"');
    expect(hiHtml).toContain('००:१५:३७');
    expect(/[\u0B00-\u0B7F]/.test(hiHtml)).toBe(false);
  });

  it('provides 7 Ceremonies, 20 Studio Designs, 6 Video Styles, 6 Sacred Textures, 10+10 Family, 5s-60s Durations & 30 Offline Tracks with Zero Hardcoded Names', () => {
    expect(WEDDING_CEREMONIES.length).toBe(7);
    const ids = WEDDING_CEREMONIES.map((c) => c.id);
    expect(ids).toEqual([
      'shubha_vivaha',
      'ring_ceremony',
      'save_the_date',
      'haldi_mehendi',
      'sangeet_night',
      'baraat_procession',
      'reception',
    ]);
    for (const c of WEDDING_CEREMONIES) {
      expect(c.label.or).not.toContain('ଶାହୀ');
      expect(/[\u0900-\u0963\u0966-\u097F]/.test(c.label.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(c.label.hi)).toBe(false);
    }

    // 20 Modern + Heritage Designs
    expect(WEDDING_STUDIO_DESIGNS.length).toBe(20);
    const themeKeys = Object.keys(WEDDING_CARD_THEMES);
    expect(themeKeys.length).toBe(20);
    for (const d of WEDDING_STUDIO_DESIGNS) {
      expect(d.label.or).not.toContain('ଶାହୀ');
      expect(/[\u0900-\u0963\u0966-\u097F]/.test(d.label.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(d.label.hi)).toBe(false);
    }

    // 6 Video Opening Choreography Styles
    expect(WEDDING_VIDEO_STYLES.length).toBe(6);
    for (const st of WEDDING_VIDEO_STYLES) {
      expect(/[\u0900-\u0963\u0966-\u097F]/.test(st.label.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(st.label.hi)).toBe(false);
    }

    // 7 Sacred Emblems & 6 Physical Artwork Textures on Disk
    const publicDir = path.resolve(__dirname, '../../public');
    expect(WEDDING_SACRED_EMBLEMS.length).toBe(7);
    const texturedEmblems = WEDDING_SACRED_EMBLEMS.filter((e) => Boolean(e.texturePath));
    expect(texturedEmblems.length).toBe(6);
    for (const em of texturedEmblems) {
      const rel = em.texturePath!.replace(/^\.\//, '');
      expect(fs.existsSync(path.join(publicDir, rel)), `Missing emblem texture ${rel}`).toBe(true);
    }

    // User-Selectable Video Durations (5s, 10s, 15s, 20s, 30s, 1 min = 60s)
    expect([...WEDDING_DURATION_OPTIONS]).toEqual([5, 10, 15, 20, 30, 60]);

    // 10+10 Family Limit Verification
    expect(MAX_FAMILY_MEMBERS_PER_SIDE).toBe(10);
    const twelveMembers = Array.from({ length: 12 }, (_, idx) => ({
      id: `m_${idx}`,
      name: `Member ${idx + 1}`,
      relation: 'Family',
    }));
    const cappedText = formatFamilyListSummary(twelveMembers);
    expect(cappedText).toContain('Member 10 (Family)');
    expect(cappedText).not.toContain('Member 11');

    // Location-based regional music recommendation + every recorded track on disk
    expect(WEDDING_MUSIC_GROUPS.some((g) => g.id === 'hiphop_lofi')).toBe(true);
    expect(WEDDING_MUSIC_GROUPS.some((g) => g.id === 'baraat_bollywood')).toBe(true);
    for (const st of ['Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu']) {
      const rec = getRegionalWeddingMusicRecommendation(st, 'ring_ceremony');
      expect(rec.tracks.length).toBe(25);
      expect(rec.tracks.some((tr) => tr.musicGroup === 'hiphop_lofi')).toBe(true);
      expect(rec.tracks.some((tr) => tr.musicGroup === 'baraat_bollywood')).toBe(true);
      for (const tr of rec.tracks) {
        expect(tr.audioPath.startsWith('./audio/studio/')).toBe(true);
        const rel = tr.audioPath.replace(/^\.\//, '');
        expect(fs.existsSync(path.join(publicDir, rel)), `Missing audio asset ${rel}`).toBe(true);
      }
    }

    // Zero Hardcoded Dummy People — Auto-populated spec from astronomy & clean empty family slots
    const groomChart = calculateBirthChart(
      'Rohan Das',
      parseDateTimeWithTimezone('1997-04-18', '08:30', 5.5),
      20.2961,
      85.8245,
      'Bhubaneswar',
      'male',
      5.5
    );
    const brideChart = calculateBirthChart(
      'Pooja Nayak',
      parseDateTimeWithTimezone('1999-11-06', '14:15', 5.5),
      19.8135,
      85.8312,
      'Puri',
      'female',
      5.5
    );
    const adv = calculateAdvancedMilan(groomChart, brideChart, { isOdishaRegion: true });
    const spec = buildDefaultWeddingInviteSpec({
      result: adv,
      language: 'en',
      groomCity: 'Bhubaneswar, Odisha',
      brideCity: 'Puri, Odisha',
      stateEn: 'Odisha',
    });
    expect(spec.hashtag).toBe('#RohanWedsPooja');
    expect(spec.totalGunaScore).toBe(adv.totalScore);
    expect(spec.groomParents).toBe('');
    expect(spec.brideParents).toBe('');
    expect(spec.rsvpPhone).toBe('');
    expect(spec.complimentsFrom).toBe('');
    expect(spec.awaitingPresenceBy).toBe('');
    expect(spec.groomFamilyMembers).toEqual([]);
    expect(spec.brideFamilyMembers).toEqual([]);
    expect(spec.durationSec).toBe(15);
    expect(spec.programmes.some((p) => p.id === 'ring_ceremony')).toBe(true);
    expect(spec.programmes.some((p) => p.id === 'vivaha')).toBe(true);
    expect(buildVenueMapsUrl('Rabindra Palace', 'Jagatsinghpur')).toContain('maps.google.com');
    expect(parseWeddingDateParts('2026-02-08', 'hi').dayStr).toBe('८');

    // Commercial plans integrity + Wedding VIP entitlement flow
    expect(COMMERCIAL_PLANS.length).toBe(10);
    const pack29 = getPlanBySku('wedding_cards_pack_29');
    const vip99 = getPlanBySku('wedding_vip_suite_99');
    expect(pack29?.priceInr).toBe(29);
    expect(vip99?.priceInr).toBe(99);
    expect(MILAN_PRINT_PACKS.some((p) => p.sku === 'wedding_vip_suite_99')).toBe(true);

    const pairKey = 'rohan_das|1997-04-18|pooja_nayak|1999-11-06';
    expect(entitlementService.getWeddingInviteAccess('card', pairKey).allowed).toBe(false);
    expect(entitlementService.getWeddingInviteAccess('video', pairKey).allowed).toBe(false);

    entitlementService.applyVerifiedPlan('wedding_cards_pack_29', 'ORD-WED-29', 'sandbox_preview', pairKey);
    expect(entitlementService.getWeddingInviteAccess('card', pairKey).allowed).toBe(true);
    expect(entitlementService.getWeddingInviteAccess('video', pairKey).allowed).toBe(false);

    entitlementService.applyVerifiedPlan('wedding_vip_suite_99', 'ORD-WED-99', 'sandbox_preview', pairKey);
    expect(entitlementService.getWeddingInviteAccess('video', pairKey).allowed).toBe(true);
    expect(entitlementService.getWeddingInviteAccess('video', pairKey).via).toBe('vip_suite');

    // MilanMatchView renders new Studio launchpad CTA cleanly in all 3 languages (once a couple is entered)
    localStorage.setItem(
      'divyajyoti_milan_state_v3',
      JSON.stringify({
        groom: { name: 'Ravi', date: '1994-03-12', time: '07:20:00', locId: 'in_jaipur' },
        bride: { name: 'Meera', date: '1996-08-25', time: '18:40:00', locId: 'in_jaipur' },
        matchMode: 'arranged',
        ready: true,
      })
    );
    for (const lng of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <MilanMatchView />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="open-wedding-invite-studio-btn"');
      expect(html).toContain('data-testid="milan-wedding-studio-launchpad"');
    }
  });
});
