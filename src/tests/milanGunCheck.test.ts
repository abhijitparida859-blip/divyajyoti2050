// The 36 gun worked out a second time, from the lists as published (astrocentral.com "The Ashtakoota
// System", which follows Muhurta Chintamani ch. 6; varna and vashya signs also as on
// sahitavivahamatching.com), for every pair of nakshatra padas. Shares no table with the engine.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { calculateBirthChart, parseDateTimeWithTimezone, ZODIAC_SIGNS } from '../core/jataka/kundali_engine';
import { coupleWeddingDays } from '../core/milan/coupleWeddingDays';
import { gunText, gunVaries, plainScoreNote } from '../core/milan/gunText';

const STARS = 'Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha PPhalguni UPhalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula PAshadha UAshadha Shravana Dhanishta Shatabhisha PBhadra UBhadra Revati'.split(' ');
const SIGNS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const groupOf = (groups: Record<string, string>, name: string) => Object.keys(groups).find((k) => groups[k].split(' ').includes(name))!;

const GANA = {
  Deva: 'Ashwini Mrigashira Punarvasu Pushya Hasta Swati Anuradha Shravana Revati',
  Manushya: 'Bharani Rohini Ardra PPhalguni UPhalguni PAshadha UAshadha PBhadra UBhadra',
  Rakshasa: 'Krittika Ashlesha Magha Chitra Vishakha Jyeshtha Mula Dhanishta Shatabhisha',
};
const NADI = {
  Aadi: 'Ashwini Ardra Punarvasu UPhalguni Hasta Jyeshtha Mula Shatabhisha PBhadra',
  Madhya: 'Bharani Mrigashira Pushya PPhalguni Chitra Anuradha PAshadha Dhanishta UBhadra',
  Antya: 'Krittika Rohini Ashlesha Magha Swati Vishakha UAshadha Shravana Revati',
};
const YONI = {
  Horse: 'Ashwini Shatabhisha', Elephant: 'Bharani Revati', Sheep: 'Pushya Krittika', Serpent: 'Rohini Mrigashira', Dog: 'Mula Ardra',
  Cat: 'Ashlesha Punarvasu', Rat: 'Magha PPhalguni', Cow: 'UPhalguni UBhadra', Buffalo: 'Swati Hasta', Tiger: 'Chitra Vishakha',
  Deer: 'Jyeshtha Anuradha', Monkey: 'PAshadha Shravana', Mongoose: 'UAshadha', Lion: 'PBhadra Dhanishta',
};
const SWORN_ENEMIES = ['Horse Buffalo', 'Elephant Lion', 'Sheep Monkey', 'Serpent Mongoose', 'Dog Deer', 'Cat Rat', 'Cow Tiger'];
const VARNA = { 3: 'Cancer Scorpio Pisces', 2: 'Aries Leo Sagittarius', 1: 'Taurus Virgo Capricorn', 0: 'Gemini Libra Aquarius' };
const LORD: Record<string, string> = { Aries: 'Ma', Taurus: 'Ve', Gemini: 'Me', Cancer: 'Mo', Leo: 'Su', Virgo: 'Me', Libra: 'Ve', Scorpio: 'Ma', Sagittarius: 'Ju', Capricorn: 'Sa', Aquarius: 'Sa', Pisces: 'Ju' };
const FRIENDS: Record<string, string> = { Su: 'Mo Ma Ju', Mo: 'Su Me', Ma: 'Su Mo Ju', Me: 'Su Ve', Ju: 'Su Mo Ma', Ve: 'Me Sa', Sa: 'Me Ve' };
const ENEMIES: Record<string, string> = { Su: 'Ve Sa', Mo: '', Ma: 'Me', Me: 'Mo', Ju: 'Me Ve', Ve: 'Su Mo', Sa: 'Su Mo Ma' };
const feel = (a: string, b: string) => (FRIENDS[a].split(' ').includes(b) ? 'F' : ENEMIES[a].split(' ').includes(b) ? 'E' : 'N');
const MAITRI: Record<string, number> = { FF: 5, FN: 4, NN: 3, EF: 1, EN: 0.5, EE: 0 };

const base = calculateBirthChart('A', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male');
const PADA = 360 / 108;
const withMoon = (i: number) => {
  const longitude = (i + 0.5) * PADA;
  const signIndex = Math.floor(longitude / 30);
  const nakshatraIndex = Math.floor(i / 4);
  return {
    ...base,
    planets: {
      ...base.planets,
      Chandra: { ...base.planets.Chandra, longitude, signIndex, sign: ZODIAC_SIGNS[signIndex], degreeInSign: longitude % 30, nakshatraIndex: nakshatraIndex + 1, nakshatra: STARS[nakshatraIndex], pada: (i % 4) + 1 },
    },
  } as typeof base;
};
const charts = Array.from({ length: 108 }, (_, i) => withMoon(i));
const points = (r: ReturnType<typeof calculateAdvancedMilan>) => Object.fromEntries(r.kootas.map((k) => [k.key, k.points]));

describe('36 gun against the published lists', () => {
  it('all 108 × 108 pada pairs', () => {
    const wrong: string[] = [];
    const taraGood = (from: number, to: number) => ![3, 5, 7].includes((((to - from + 27) % 27) + 1) % 9);
    for (let g = 0; g < 108; g++) {
      for (let b = 0; b < 108; b++) {
        const r = calculateAdvancedMilan(charts[g], charts[b], { skipWeddingDays: true });
        const p = points(r);
        const [gn, bn] = [Math.floor(g / 4), Math.floor(b / 4)];
        const [gs, bs] = [Math.floor(((g + 0.5) * PADA) / 30), Math.floor(((b + 0.5) * PADA) / 30)];
        const [gStar, bStar, gSign, bSign] = [STARS[gn], STARS[bn], SIGNS[gs], SIGNS[bs]];
        const say = (k: string, want: unknown, got: unknown) => {
          if (want !== got && wrong.length < 20) wrong.push(`${k} groom ${gStar}/${gSign} bride ${bStar}/${bSign}: want ${want}, got ${got}`);
        };
        say('varna', Number(groupOf(VARNA as never, gSign)) >= Number(groupOf(VARNA as never, bSign)) ? 1 : 0, p.varna);
        say('tara', (taraGood(bn, gn) ? 1.5 : 0) + (taraGood(gn, bn) ? 1.5 : 0), p.tara);
        const [ga, ba] = [groupOf(GANA, gStar), groupOf(GANA, bStar)];
        if (ga === ba) say('gana', 6, p.gana);
        const [gy, by] = [groupOf(YONI, gStar), groupOf(YONI, bStar)];
        const enemies = SWORN_ENEMIES.some((e) => e === `${gy} ${by}` || e === `${by} ${gy}`);
        say('yoni same', gy === by, p.yoni === 4);
        say('yoni enemies', enemies, p.yoni === 0);
        const [gl, bl] = [LORD[gSign], LORD[bSign]];
        const maitri = gl === bl ? 5 : MAITRI[[feel(gl, bl), feel(bl, gl)].sort().join('')];
        say('maitri', maitri, p.grahaMaitri);
        // Bhakoot: 2/12, 5/9, 6/8 is the dosha. Given back for one lord, and for friends outside 6/8.
        const rel = ((bs - gs + 12) % 12) + 1;
        const bad = [2, 12, 5, 9, 6, 8].includes(rel);
        const bhakootBack = bad && (gl === bl || (maitri === 5 && ![6, 8].includes(rel)));
        say('bhakoot', bad && !bhakootBack ? 0 : 7, p.bhakoot);
        // Nadi: the three exceptions (same sign / other star, same star / other sign, same star / other pada)
        const sameNadi = groupOf(NADI, gStar) === groupOf(NADI, bStar);
        const nadiBack = sameNadi && ((gs === bs && gn !== bn) || (gn === bn && g !== b));
        say('nadi', sameNadi && !nadiBack ? 0 : 8, p.nadi);
        // The other number, without what a cancelled dosha gave back
        const back = (bhakootBack ? 7 : 0) + (nadiBack ? 8 : 0);
        say('plain', back ? r.totalScore - back : undefined, r.plainScore);
        say('sum', r.kootas.reduce((s, k) => s + k.points, 0), r.totalScore);
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('the published example: Hasta groom, Rohini bride', () => {
    const r = calculateAdvancedMilan(charts[12 * 4 + 1], charts[3 * 4 + 1], { skipWeddingDays: true });
    expect(points(r)).toMatchObject({ varna: 1, vashya: 1, tara: 3, grahaMaitri: 5, nadi: 8 });
    // Gana: that page writes 5 for Deva groom + Manushya bride; the usual printed table has 6 there and 5 the other way round.
    expect(points(r).gana).toBe(6);
    // That page keeps the Bhakoot points at 0 and calls the blemish cancelled; the app says both numbers.
    expect(r.plainScore).toBe(r.totalScore - 7);
    expect(plainScoreNote(r, 'en')).toContain(`${r.plainScore}/36`);
  });

  it('a dosha that depends on the hour of birth is "not sure", never clear, and Gotras not given are not "clear"', () => {
    const r = calculateAdvancedMilan(charts[40], charts[51], { skipWeddingDays: true, brideTimeUnknown: true, unsteadyDoshas: ['nadi', 'bhakoot'] });
    for (const key of ['mangal', 'nadi', 'bhakoot', 'gotra']) expect(r.doshaChecks.find((d) => d.key === key)).toMatchObject({ unsure: true, active: false });
    expect(r.shastricUpayaPlan!.items.map((i) => i.id)).not.toContain('nadi_shanti');
    expect(JSON.stringify([r.remedies, r.shastricUpayaPlan!.headline])).not.toContain('No major');
    const given = calculateAdvancedMilan(charts[40], charts[51], { skipWeddingDays: true, groomGotra: 'Kashyapa', brideGotra: 'Bharadvaja' });
    expect(given.doshaChecks.find((d) => d.key === 'gotra')!.unsure).toBeUndefined();
  });

  it('with the birth time not known, a wedding day suits every Moon of that day', () => {
    const place = { lat: 28.6139, lon: 77.209 };
    const now = new Date('2026-12-20T06:00:00Z');
    const one = { groomNak: 3, groomSign: 1, brideNak: 12, brideSign: 5 };
    const list = (brideMoons: { nak: number; sign: number }[]) => coupleWeddingDays({ ...one, brideMoons }, place, 99, now).map((d) => `${d.day.month}-${d.day.day}`);
    const [a, b] = [list([{ nak: 12, sign: 5 }]), list([{ nak: 13, sign: 6 }])];
    expect(a).toEqual(coupleWeddingDays(one, place, 99, now).map((d) => `${d.day.month}-${d.day.day}`));
    expect(list([{ nak: 12, sign: 5 }, { nak: 13, sign: 6 }])).toEqual(a.filter((d) => b.includes(d)));
  }, 60_000);

  it('writes a range when the birth time is not known, and one number otherwise', () => {
    expect(gunText({ totalScore: 24.5 })).toBe('24.5');
    const r = { totalScore: 24.5, plainScore: 17.5, gunRange: { min: 18, max: 26 } };
    expect(gunVaries(r)).toBe(true);
    expect(gunText(r)).toBe('18–26');
    expect(plainScoreNote(r, 'hi')).toBe('');
    expect(gunText({ totalScore: 24.5, gunRange: { min: 24.5, max: 24.5 } })).toBe('24.5');
  });
});

describe('Kundali Milan page', () => {
  const read = (f: string) => readFileSync(`src/components/milan/${f}`, 'utf8');
  it('prints the clock offset the chart was made with, and a city change makes a new PDF', () => {
    const view = read('MilanMatchView.tsx');
    expect(view).not.toContain('loc.timezone, groom.timeUnknown');
    expect(view).toContain('formatBirthInfo(groom.date, groom.time, resolveBirthTzOffset(');
    expect(view).toContain('formatBirthInfo(bride.date, bride.time, resolveBirthTzOffset(');
    expect(view).toMatch(/const key = JSON\.stringify\(\[.*weddingPlace/);
  });
  it('makes no NASA or 3D-video claim', () => {
    expect(read('MilanSynastry3D.tsx')).not.toMatch(/['`][^'`\n]*NASA [^'`\n]*['`]\}/);
    expect(read('MilanMatchView.tsx')).not.toMatch(/3D वीडियो|3D ଭିଡିଓ|3D Video/);
  });
  it('the WhatsApp card is a sheet the back button closes', () => {
    const card = read('ViralMilanCardModal.tsx');
    expect(card).toContain('backKey="djMilanCard"');
    expect(card).not.toContain('backdrop-blur');
  });
});
