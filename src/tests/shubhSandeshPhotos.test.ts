import { describe, it, expect } from 'vitest';
import { POSTER_LAYOUTS, PREMIUM_POSTER_LAYOUTS, isPlusLayout } from '../core/social/posterLayouts';
import { festivalTouch, folkArtForState, folkArtName, layoutText } from '../core/social/posterLayoutsPlus';
import { buildPosterContent } from '../core/social/posterContent';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';

// The seven new photo designs (owner's pick, 21 Dec 2026).

/** A canvas stand-in: every letter is 0.6 of the font size wide. */
function fakeCtx() {
  let font = '700 40px serif';
  return {
    get font() {
      return font;
    },
    set font(f: string) {
      font = f;
    },
    measureText(s: string) {
      const px = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] || 10);
      return { width: Array.from(s).length * px * 0.6 } as TextMetrics;
    },
  } as unknown as CanvasRenderingContext2D;
}

describe('Shubh Sandesh photo designs', () => {
  it('1. All seven new designs are listed, named in Odia, Hindi and English', () => {
    const ids = ['photoframe', 'family', 'shop', 'folkart', 'festive', 'scenefull', 'fullstatus'];
    for (const id of ids) {
      const l = POSTER_LAYOUTS.find((x) => x.id === id);
      expect(l, id).toBeTruthy();
      expect(isPlusLayout(l!.id)).toBe(true);
      expect(/[\u0B00-\u0B7F]/.test(l!.label.or)).toBe(true);
      expect(/[\u0900-\u097F]/.test(l!.label.hi)).toBe(true);
      expect(/^[A-Za-z ]+$/.test(l!.label.en)).toBe(true);
    }
    // The older designs stay
    for (const old of ['bold', 'verse', 'classic', 'mandala', 'patra', 'modern', 'toran']) expect(POSTER_LAYOUTS.some((x) => x.id === old)).toBe(true);
  });

  it('2. Folk art and full screen stay free with today\'s Panchang; the special-occasion ones are 1 ad or a pack', () => {
    expect(PREMIUM_POSTER_LAYOUTS).toEqual(['photoframe', 'family', 'shop', 'festive', 'scenefull']);
    expect(PREMIUM_POSTER_LAYOUTS).not.toContain('folkart');
    expect(PREMIUM_POSTER_LAYOUTS).not.toContain('fullstatus');
  });

  it('3. Each state gets its own folk art, named as a style in three languages', () => {
    expect(folkArtForState('Odisha')).toBe('pattachitra');
    expect(folkArtForState('Bihar')).toBe('madhubani');
    expect(folkArtForState('Maharashtra')).toBe('warli');
    expect(folkArtForState('Tamil Nadu')).toBe('kolam');
    expect(folkArtForState('Punjab')).toBe('rangoli');
    expect(folkArtForState(undefined)).toBe('rangoli');
    expect(folkArtName('pattachitra', 'hi')).toBe('पट्टचित्र शैली');
    expect(folkArtName('warli', 'or')).toContain('ଶୈଳୀ');
    expect(folkArtName('kolam', 'en')).toBe('Kolam style');
  });

  it('4. The festival design knows kites, diyas and colours in all three scripts', () => {
    expect(festivalTouch('मकर संक्रांति (उत्तरायण प्रारंभ)')).toBe('kites');
    expect(festivalTouch('ମକର ସଂକ୍ରାନ୍ତି')).toBe('kites');
    expect(festivalTouch('Makara Sankranti (Uttarayana)')).toBe('kites');
    expect(festivalTouch('दीपावली की हार्दिक शुभकामनाएँ')).toBe('diyas');
    expect(festivalTouch('Happy Holi')).toBe('colours');
    expect(festivalTouch('जन्मदिन की हार्दिक शुभकामनाएँ')).toBe('garland');
  });

  it('5. A long name is never cut: it gets smaller or takes another line, every word kept', () => {
    const ctx = fakeCtx();
    const long = 'Smt. Rajalakshmi Priyadarshini Mahapatra and the whole family';
    const r = layoutText(ctx, long, { size: 76, min: 40, family: 'serif', color: '#fff', maxW: 800, maxLines: 2 });
    expect(r.lines.join(' ')).toBe(long);
    expect(r.lines.join('')).not.toContain('…');
    ctx.font = `700 ${r.px}px serif`;
    for (const line of r.lines) expect(ctx.measureText(line).width).toBeLessThanOrEqual(800);
    const odia = 'ଶ୍ରୀମତୀ ରାଜଲକ୍ଷ୍ମୀ ପ୍ରିୟଦର୍ଶିନୀ ମହାପାତ୍ର ଓ ସମସ୍ତ ପରିବାର';
    expect(layoutText(ctx, odia, { size: 60, min: 30, family: 'serif', color: '#fff', maxW: 700, maxLines: 2 }).lines.join(' ')).toBe(odia);
  });

  it('6. An anniversary with no names typed asks for husband and wife, never a made-up couple', () => {
    const day = calculateOdiaCalendarDay(new Date(2026, 11, 21), 19.8135, 85.8312, 'srimandir', 'Odisha');
    for (const [lang, a, b] of [['hi', 'पति का नाम', 'पत्नी का नाम'], ['or', 'ପତିଙ୍କ ନାମ', 'ପତ୍ନୀଙ୍କ ନାମ'], ['en', "Husband's name", "Wife's name"]] as const) {
      const c = buildPosterContent({ dayInfo: day, cityLabel: 'Puri', stateLabel: 'Odisha', stateEn: 'Odisha', language: lang, occasion: 'anniversary' });
      expect(c.couple?.p1).toBe(a);
      expect(c.couple?.p2).toBe(b);
      expect(c.stateEn).toBe('Odisha');
      expect(JSON.stringify(c)).not.toMatch(/अथर्व|Atharv|ଶୁଭମ୍/);
    }
  });
});
