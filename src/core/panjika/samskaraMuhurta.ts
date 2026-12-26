// ============================================================================
//  GOOD DAYS FOR WEDDINGS, HOUSEWARMING AND OTHER WORK
//  A day counts when a favourable nakshatra, tithi and yoga stand together for long enough, without
//  Bhadra (not only at the moment of sunrise), in the right season; weddings, housewarming and
//  Upanayana also need Guru and Shukra to be visible. The wedding and housewarming rules are those of
//  the common almanacs, checked against the 2026 lists published by Drik Panchang
//  (src/tests/samskaraMuhurta.test.ts).
//  Weddings with the Sun still in Tula: the solar rule names Vrischika, but from the Dwadashi after Dev
//  Uthani the published lists hold weddings all the same (Drik 12, 13, 16 Nov 2024 and 10, 11, 15, 16 Nov
//  2027; the Telugu, Marathi, Gujarati and Bengali lists of 2027 too).
//  Vehicle, property, Mundan and Karnavedha follow the rules Drik Panchang states on its page of
//  each, checked day by day against its 2026 and 2027 results (src/tests/samskaraKinds.test.ts).
//  First rice and Vidyarambha were tried the same way (Dec 2026) and left out: on days not used to
//  find the rules, several of ours were not in its list. Upanayana and business keep the strict common
//  almanac rules: the published lists of 2027 differ among themselves (Upanayana 9 and 22 days, 6 of our
//  11 are in the longer one; business: 11 of our 16 are in a list of 60). Bhoomi Puja follows the rules
//  that the 2027 lists of KundliGPT and GaneshaSpeaks share (every day of the shorter is in the longer).
//  Tamil Nadu and Puducherry have their own wedding rule (TAMIL_VIVAHA), read from printed Tamil lists, and
//  Odisha has one (ODIA_VIVAHA), read from the Odia ones. Neither holds a housewarming with the Sun in Dhanu
//  (Margazhi; the Odia lists of 2026 and 2027 have no Gruha Pratistha then).
//  Guru in Simha (Simhastha): Muhurta Chintamani, Shubhashubha 51, leaves out the whole stay for
//  weddings and Upanayana in Kalinga, except with the Sun in Mesha (Dharmasindhu). Applied to Odisha,
//  where the local calendars keep it: a printed one has "Vivah, Brata: none" in December 2026, and the
//  2027 Odia list has no wedding before 28 January (Guru leaves Simha on the 25th) nor after 26 June.
//  The verse names Gauda and Gurjara too, but the 2027 Bengali and Gujarati lists do give weddings before
//  25 January, with Guru in Simha: the rule is not applied there.
// ============================================================================
import { getLahiriAyanamsha } from '../astronomy/ayanamsha';
import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';

export type SamskaraKind = 'vivaha' | 'gruhapravesha' | 'bratopanayana' | 'vahana' | 'vyavasaya' | 'namakarana' | 'bhoomipuja' | 'sampatti' | 'mundana' | 'karnavedha';

export interface SamskaraWindow {
  /** Longest favourable stretch, epoch ms. */
  from: number;
  to: number;
  /** Nakshatra (0 = Ashwini) and tithi (1–30) in the middle of it. */
  nakshatra: number;
  tithi: number;
}

const DAY_MS = 86400000;
const NAK = 360 / 27;
const apart = (a: number, b: number) => {
  const d = normalizeDegrees(a - b);
  return d > 180 ? 360 - d : d;
};

/** Guru and Shukra are visible: not lost in the Sun's light now, nor (Shukra) in the last three days, nor (Guru) in the next three. */
export function areGuruShukraVisible(ms: number): boolean {
  const ok = (t: number, guru: boolean) => {
    const p = calculatePlanetaryPositions(new Date(t));
    // Shukra is seen again about 6° from the Sun on the far side and 8° on the near (retrograde) side.
    const limit = p.isRetrograde?.venus ? 8 : 6.3;
    return apart(p.venus, p.sun) >= limit && (!guru || apart(p.jupiter, p.sun) >= 11);
  };
  return ok(ms, true) && ok(ms - 3 * DAY_MS, false) && ok(ms + 3 * DAY_MS, true);
}

// 0 = Vishkambha … 26 = Vaidhriti: Shula, Ganda, Vajra, Vyatipata, Parigha, Vaidhriti
const BAD_YOGAS = new Set([8, 9, 14, 16, 18, 26]);

/**
 * The bad part of a yoga, in sixtieths of it (Muhurta Chintamani): Vishkambha and Vajra 3, Shula 5,
 * Ganda and Atiganda 6, Vyaghata 9, Parigha the first half, Vyatipata and Vaidhriti all of it.
 */
const BAD_YOGA_PART: Record<number, number> = { 0: 3, 5: 6, 8: 5, 9: 6, 12: 9, 14: 3, 16: 60, 18: 30, 26: 60 };

/** Kranti Samya: the Sun and the Moon stand within this many degrees of the same declination. */
const KRANTI_SAMYA_DEG = 0.6;
const RAD = Math.PI / 180;
const declination = (lon: number, lat: number) => {
  const e = 23.44 * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.cos(e) + Math.cos(lat * RAD) * Math.sin(e) * Math.sin(lon * RAD)) / RAD;
};

/** Varjyam (tyajya): four sixtieths of each nakshatra to leave out, from here on. 0 = Ashwini. */
const VARJYAM_START = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30];

/** Houses 1-12 of the seven grahas from the rising sign. */
type Houses = Record<'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn', number>;
const GRAHAS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const;
const inHouse = (h: Houses, house: number) => GRAHAS.filter((g) => h[g] === house);
const KENDRA = [1, 4, 7, 10];

interface Rule {
  /** 0 = Ashwini … 26 = Revati */
  nakshatras: ReadonlySet<number>;
  tithi: (t: number) => boolean;
  /** 0 = Sunday */
  weekdays: ReadonlySet<number>;
  guruShukra: boolean;
  /** Shortest useful window, hours. */
  minHours: number;
  /** Only between sunrise and sunset. */
  dayOnly: boolean;
  season: (day: SamskaraDay, sunSign: number, sunSignNext: number) => boolean;
  /**
   * What spoils a moment besides tithi and nakshatra: 'whole' = Bhadra and the whole of a bad yoga
   * (default); 'part' = Bhadra, only the bad part of a yoga, Varjyam, Gandanta, Kranti Samya,
   * and the time from 16 ghatis before to 40 ghatis after a Sankranti; 'none' = nothing (buying a
   * vehicle or property).
   */
  dosha?: 'whole' | 'part' | 'none';
  /** Good rising signs (0 = Mesha). Needs the Lagnas of the day. */
  lagnas?: ReadonlySet<number>;
  /** The grahas stand well from the rising sign. */
  houses?: (h: Houses) => boolean;
  /** Only before Aparahna, the fourth fifth of the day. */
  beforeAparahna?: boolean;
  /** Star and weekday that do not go together: weekday (0 = Sunday) to nakshatras. */
  notOn?: Record<number, ReadonlySet<number>>;
  /** Yogas that spoil the whole time, in place of BAD_YOGAS. */
  badYogas?: ReadonlySet<number>;
  /** The day is named by its morning: the good time has to begin within this many hours of sunrise. */
  morningHours?: number;
}
const set = (...n: number[]) => new Set(n);
const EVERY_DAY = set(0, 1, 2, 3, 4, 5, 6);
/** `amantaMonth` of Kartika: its bright half has Dev Uthani, the Ekadashi that ends Chaturmas. */
const KARTIKA = 6;
const notAdhika = (d: SamskaraDay) => !d.isAdhikaMasa;
/** The tithi counted inside its own paksha (1-15). */
const inPaksha = (t: number, ...allowed: number[]) => t !== 30 && allowed.includes(t > 15 ? t - 15 : t);
// Nakshatra groups: fixed, movable, soft (friendly), short
const FIXED = [3, 11, 20, 25];
const MOVABLE = [6, 14, 21, 22, 23];
const SOFT = [4, 13, 16, 26];
const SHORT = [0, 7, 12];

const RULES: Record<SamskaraKind, Rule> = {
  vivaha: {
    nakshatras: set(3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26),
    // Not on Krishna Chaturdashi and Amavasya.
    tithi: (t) => t !== 29 && t !== 30,
    weekdays: EVERY_DAY,
    guruShukra: true,
    minHours: 1.75,
    dayOnly: false,
    // The Sun in Mesha, Vrishabha, Mithuna, Vrischika, Makara or Kumbha from midnight to midnight (not the day
    // of a Sankranti); after Dev Uthani also in Tula.
    season: (d, a, b) => notAdhika(d) && !d.isChaturmas && a === b && ([0, 1, 2, 7, 9, 10].includes(a) || (a === 6 && d.amantaMonth === KARTIKA)),
  },
  gruhapravesha: {
    nakshatras: set(3, 4, 11, 13, 16, 20, 25, 26),
    tithi: (t) => [2, 3, 5, 7, 10, 11, 13, 17, 18, 20, 22, 25, 26].includes(t),
    weekdays: set(1, 3, 4, 5, 6),
    guruShukra: true,
    minHours: 0.75,
    dayOnly: false,
    // Vaishakha, Jyeshtha, Kartika, Margashirsha, Magha, Phalguna
    season: (d) => notAdhika(d) && [0, 1, 6, 7, 9, 10].includes(d.amantaMonth),
  },
  bratopanayana: {
    nakshatras: set(0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23),
    tithi: (t) => [2, 3, 5, 7, 10, 11].includes(t),
    weekdays: set(0, 1, 3, 4, 5),
    guruShukra: true,
    minHours: 1.75,
    dayOnly: true,
    // Uttarayana, up to the Sun in Vrishabha
    season: (d, a) => notAdhika(d) && [9, 10, 11, 0, 1].includes(a),
  },
  vahana: {
    nakshatras: set(3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26),
    // Not on the first day after Amavasya
    tithi: (t) => t !== 1 && inPaksha(t, 1, 3, 5, 6, 8, 10, 11, 13, 15),
    weekdays: set(0, 1, 3, 4, 5),
    guruShukra: false,
    minHours: 0.75,
    dayOnly: true,
    dosha: 'none',
    season: (d) => notAdhika(d) && !d.isPitruPaksha,
  },
  sampatti: {
    nakshatras: set(4, 6, 8, 10, 15, 16, 18, 19, 24, 26),
    tithi: () => true,
    weekdays: set(4, 5),
    guruShukra: false,
    minHours: 0.75,
    dayOnly: true,
    dosha: 'none',
    season: notAdhika,
  },
  vyavasaya: {
    nakshatras: set(7, 11, 12, 13, 16, 26),
    tithi: (t) => [2, 3, 5, 7, 10, 11].includes(t),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    season: () => true,
  },
  namakarana: {
    nakshatras: set(...FIXED, ...MOVABLE, ...SOFT, ...SHORT),
    tithi: (t) => inPaksha(t, 1, 2, 3, 5, 7, 10, 11, 12, 13),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 0.5,
    dayOnly: true,
    dosha: 'part',
    season: () => true,
    lagnas: set(1, 2, 4, 5, 7, 8, 10, 11),
    // The eighth house empty; Sun, Mars and Saturn neither in the Lagna nor looking at it
    houses: (h) => !inHouse(h, 8).length && ![1, 7].includes(h.sun) && ![1, 5, 6, 7, 10].includes(h.mars) && ![1, 4, 7, 11].includes(h.saturn),
  },
  bhoomipuja: {
    nakshatras: set(3, 4, 7, 11, 12, 13, 14, 16, 20, 21),
    tithi: (t) => inPaksha(t, 1, 2, 3, 5, 6, 7, 10, 11, 13),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    // Not in Chaturmas, nor with the Sun in Dhanu or Mina
    season: (d, a) => notAdhika(d) && !d.isChaturmas && ![8, 11].includes(a),
  },
  mundana: {
    nakshatras: set(...MOVABLE, 4, 13, 26, ...SHORT, 17),
    tithi: (t) => inPaksha(t, 2, 3, 5, 7, 10, 11, 13),
    weekdays: set(1, 3, 4, 5),
    guruShukra: true,
    minHours: 0.5,
    dayOnly: true,
    dosha: 'part',
    season: (d, a) => notAdhika(d) && !d.isChaturmas && [9, 10, 0, 1, 2].includes(a),
    lagnas: set(1, 2, 3, 5, 6, 8, 11),
    // The eighth house empty (Shukra may stand there); Sun, Mars and Saturn not in a Kendra
    houses: (h) => inHouse(h, 8).every((g) => g === 'venus') && ![h.sun, h.mars, h.saturn].some((x) => KENDRA.includes(x)),
  },
  karnavedha: {
    nakshatras: set(...SOFT, ...SHORT, 6, 21, 22),
    tithi: (t) => t !== 30 && !inPaksha(t, 4, 9, 14),
    weekdays: set(1, 3, 4, 5),
    guruShukra: true,
    minHours: 0.5,
    dayOnly: true,
    dosha: 'part',
    season: (d, a) => notAdhika(d) && !d.isChaturmas && ![8, 11].includes(a),
    lagnas: set(1, 6, 8, 11),
    houses: (h) => !inHouse(h, 8).length,
    beforeAparahna: true,
  },
};

/**
 * Weddings by the Tamil almanacs: not in Aadi, Purattasi and Margazhi (the Sun in Karka, Kanya, Dhanu), but
 * held in Aavani and Aippasi; the star and tithi of the morning count, Tuesday and Saturday are left out, and
 * so are the pairs of weekday and star that spoil a day. Worked out from the printed lists of 2026 and 2027
 * and then tried on the list of 2024, which was not used for it (src/tests/samskaraStates.test.ts).
 */
const TAMIL_VIVAHA: Rule = {
  nakshatras: set(3, 4, 6, 7, 11, 12, 13, 14, 16, 18, 20, 21, 22, 23, 25, 26),
  tithi: (t) => ![1, 8, 9, 15, 16, 23, 24, 30].includes(t),
  weekdays: set(0, 1, 3, 4, 5),
  guruShukra: false,
  minHours: 1.5,
  dayOnly: true,
  dosha: 'none',
  season: (_d, a) => ![3, 5, 8].includes(a),
  notOn: { 0: set(9, 15, 16, 17), 1: set(2, 9, 13, 15, 20, 24), 3: set(0, 12, 18, 22), 4: set(2, 3, 4, 5, 11, 23), 5: set(3, 7, 8, 9, 17, 21) },
  morningHours: 1,
};

/**
 * Weddings by the Odia almanacs: Ashwini, Chitra, Shravana and Dhanishta count too, the last three Tithis of
 * the dark half, Purnima and Shukla Pratipada do not, and there is none with the Sun in Tula. Compared with the
 * Odia lists of 2024 to 2027 (src/tests/samskaraStates.test.ts): of the 29 days of 2027 on which three printed
 * lists agree it has all, the common rule had 21. The lists themselves differ (38, 63 and 76 days in 2027).
 */
const ODIA_VIVAHA: Rule = {
  ...RULES.vivaha,
  nakshatras: set(0, 3, 4, 9, 11, 12, 13, 14, 16, 18, 20, 21, 22, 25, 26),
  tithi: (t) => ![1, 15, 28, 29, 30].includes(t),
  badYogas: set(16, 26),
  season: (d, a, b) => notAdhika(d) && !d.isChaturmas && a === b && [0, 1, 2, 7, 9, 10].includes(a),
};

/** Whose local rules a day follows; without one, the common rules hold. */
export type LocalAlmanac = 'odia' | 'tamil' | 'malayalam';
export const localAlmanacOf = (stateEn: string | null | undefined): LocalAlmanac | undefined =>
  stateEn === 'Odisha' ? 'odia' : stateEn === 'Tamil Nadu' || stateEn === 'Puducherry' ? 'tamil' : stateEn === 'Kerala' ? 'malayalam' : undefined;

export interface SamskaraDay {
  /** Epoch ms of sunrise and of the next sunrise. */
  sunrise: number;
  sunset: number;
  nextSunrise: number;
  weekday: number;
  isAdhikaMasa: boolean;
  /** Chaturmas: from Ashadha Shukla Ekadashi to Kartika Shukla Ekadashi. */
  isChaturmas: boolean;
  /** Month from Amavasya to Amavasya, 0 = Vaishakha … 11 = Chaitra. */
  amantaMonth: number;
  /** Pitru Paksha: the dark half of Bhadrapada (Amavasya to Amavasya month). */
  isPitruPaksha?: boolean;
  /** `localAlmanacOf` the state: Odisha keeps the Simhastha rule; Odisha and Tamil Nadu have their own wedding days. */
  almanac?: LocalAlmanac;
  /** Rising signs of the day, epoch ms. Without them the ceremonies that need a Lagna have no window. */
  lagnas?: ReadonlyArray<{ sign: number; from: number; to: number }>;
}

/** Chaturmas from the month and the tithi at sunrise: Ashadha Shukla Ekadashi … Kartika Shukla Dashami. */
export const isChaturmasDay = (amantaMonth: number, tithiAtSunrise: number): boolean =>
  (amantaMonth === 2 && tithiAtSunrise >= 11) || (amantaMonth > 2 && amantaMonth < 6) || (amantaMonth === 6 && tithiAtSunrise < 11);

/** Pitru Paksha from the month and the tithi at sunrise. */
export const isPitruPakshaDay = (amantaMonth: number, tithiAtSunrise: number): boolean => amantaMonth === 4 && tithiAtSunrise > 15;

/** Month (Amavasya to Amavasya, 0 = Vaishakha), Adhika Masa and tithi at a moment. */
export function lunarMonthAt(ms: number): { amantaMonth: number; isAdhikaMasa: boolean; tithi: number } {
  const elongation = (t: number) => {
    const p = calculatePlanetaryPositions(new Date(t));
    return { e: normalizeDegrees(p.moon - p.sun), sun: p.sun };
  };
  const now = elongation(ms);
  const amavasya = (guess: number) => {
    let t = guess;
    for (let i = 0; i < 6; i++) {
      const { e } = elongation(t);
      t -= ((e > 180 ? e - 360 : e) / 12.19) * DAY_MS;
    }
    return Math.floor(elongation(t).sun / 30) % 12;
  };
  const before = amavasya(ms - (now.e / 12.19) * DAY_MS);
  const after = amavasya(ms + ((360 - now.e) / 12.19) * DAY_MS);
  return { amantaMonth: before, isAdhikaMasa: before === after, tithi: Math.floor(now.e / 12) + 1 };
}

/** States whose own almanacs give no wedding or Upanayana day while Guru stands in Simha. */
export const keepsSimhasthaGuru = (stateEn: string | null | undefined): boolean => localAlmanacOf(stateEn) === 'odia';
/** Guru in Simha, and the Sun not in Mesha (which lifts the rule). */
export function isSimhasthaGuru(ms: number): boolean {
  const p = calculatePlanetaryPositions(new Date(ms));
  return Math.floor(normalizeDegrees(p.jupiter) / 30) === 4 && Math.floor(normalizeDegrees(p.sun) / 30) !== 0;
}

/** Said wherever a list of wedding days is empty or short because of it. */
export const SIMHASTHA_NOTE = {
  or: 'ଏହି ସମୟରେ ବୃହସ୍ପତି (ଗୁରୁ) ସିଂହ ରାଶିରେ ଅଛନ୍ତି। ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି ଅନୁସାରେ ଓଡ଼ିଶାରେ ସେତେଦିନ ବିବାହ ଓ ବ୍ରତଘର ହୁଏ ନାହିଁ, ତେଣୁ ସେହି ଦିନ ଏଠାରେ ଦିଆଯାଇ ନାହିଁ।',
  hi: 'इस समय गुरु (बृहस्पति) सिंह राशि में हैं। मुहूर्त चिंतामणि के अनुसार ओड़िशा में तब तक विवाह और उपनयन नहीं होते, इसलिए वे दिन यहाँ नहीं दिए गए।',
  en: 'Guru (Jupiter) is in Simha (Leo) now. By the Muhurta Chintamani, weddings and Upanayana are not held in Odisha while it stays there, so those days are not listed.',
};

/** The good windows of one day; null for a kind of work that has none. */
export function samskaraWindows(day: SamskaraDay): Record<SamskaraKind, SamskaraWindow | null> {
  const a = calculatePlanetaryPositions(new Date(day.sunrise));
  const c = calculatePlanetaryPositions(new Date(day.nextSunrise));
  // Sign of the Sun from midnight to midnight (a Sankranti up to about 2 am still belongs to the day before)
  const signBefore = Math.floor(normalizeDegrees(a.sun - 0.25) / 30);
  const signAfter = Math.floor(normalizeDegrees(a.sun + 0.85) / 30);
  const visible = areGuruShukraVisible(day.sunrise);
  const simhastha = day.almanac === 'odia' && (isSimhasthaGuru(day.sunrise) || isSimhasthaGuru(day.nextSunrise));
  const ayanamsha = getLahiriAyanamsha(day.sunrise / DAY_MS + 2440587.5);

  // Sun and Moon at sunrise, midway and next sunrise; a parabola through them is good to a few arc seconds.
  const span = day.nextSunrise - day.sunrise;
  const b = calculatePlanetaryPositions(new Date(day.sunrise + span / 2));
  const path = (x: number, y: number, z: number) => {
    const p = normalizeDegrees(y - x);
    const q = normalizeDegrees(z - x);
    return (f: number) => x + (4 * p - q) * f + (2 * q - 4 * p) * f * f;
  };
  const moonAt = path(a.moon, b.moon, c.moon);
  const sunAt = path(a.sun, b.sun, c.sun);
  const stateAt = (f: number) => {
    const moon = moonAt(f);
    const sun = sunAt(f);
    const elong = normalizeDegrees(moon - sun);
    const karana = Math.floor(elong / 6);
    return {
      nakshatra: Math.floor(normalizeDegrees(moon) / NAK) % 27,
      tithi: Math.floor(elong / 12) + 1,
      /** Sixtieths of the nakshatra and of the yoga that are over. */
      nakshatraPart: ((normalizeDegrees(moon) / NAK) % 1) * 60,
      yoga: Math.floor(normalizeDegrees(moon + sun) / NAK) % 27,
      yogaPart: ((normalizeDegrees(moon + sun) / NAK) % 1) * 60,
      moon,
      sun,
      bhadra: karana >= 1 && karana <= 56 && (karana - 1) % 7 === 6,
    };
  };
  const signOf = (deg: number) => Math.floor(normalizeDegrees(deg) / 30) % 12;
  const housesAt = (f: number, s: ReturnType<typeof stateAt>, lagna: number) => {
    const h = {} as Houses;
    for (const g of GRAHAS) {
      // The slow ones move less than two degrees a day: a straight line is enough.
      const deg = g === 'moon' ? s.moon : g === 'sun' ? s.sun : a[g] + (normalizeDegrees(c[g] - a[g] + 180) - 180) * f;
      h[g] = ((signOf(deg) - lagna + 12) % 12) + 1;
    }
    return h;
  };
  const good = (rule: Rule, f: number) => {
    const s = stateAt(f);
    if (!rule.nakshatras.has(s.nakshatra) || !rule.tithi(s.tithi)) return false;
    if (rule.notOn?.[day.weekday]?.has(s.nakshatra)) return false;
    // Dev Uthani itself is still Chaturmas: weddings begin with the Dwadashi.
    if (rule === RULES.vivaha && day.amantaMonth === KARTIKA && s.tithi <= 11) return false;
    const dosha = rule.dosha ?? 'whole';
    if (dosha !== 'none' && s.bhadra) return false;
    if (dosha === 'whole' && (rule.badYogas ?? BAD_YOGAS).has(s.yoga)) return false;
    if (dosha === 'part') {
      if (s.yogaPart < (BAD_YOGA_PART[s.yoga] ?? 0)) return false;
      const v = s.nakshatraPart - VARJYAM_START[s.nakshatra];
      if (v >= 0 && v < 4) return false;
      // Gandanta: two ghatis on each side of Revati-Ashwini, Ashlesha-Magha and Jyeshtha-Mula
      if ((s.nakshatra % 9 === 8 && s.nakshatraPart > 58) || (s.nakshatra % 9 === 0 && s.nakshatraPart < 2)) return false;
      // Sankranti: 6 h 24 min before (0.265 degrees of the Sun) to 16 h after (0.67 degrees)
      const x = normalizeDegrees(s.sun) % 30;
      if (x < 0.67 || x > 29.735) return false;
      const moonLat = 5.128 * Math.sin((s.moon - a.rahu) * RAD) + 0.173 * Math.sin((2 * (s.moon - s.sun) - (s.moon - a.rahu)) * RAD);
      const kranti = Math.abs(declination(s.sun + ayanamsha, 0)) - Math.abs(declination(s.moon + ayanamsha, moonLat));
      if (Math.abs(kranti) < KRANTI_SAMYA_DEG) return false;
    }
    if (rule.lagnas) {
      const ms = day.sunrise + f * span;
      const lagna = day.lagnas?.find((l) => ms >= l.from && ms < l.to);
      if (!lagna || !rule.lagnas.has(lagna.sign)) return false;
      if (rule.houses && !rule.houses(housesAt(f, s, lagna.sign))) return false;
    }
    return true;
  };
  const steps = Math.round(span / 120000);
  const daySteps = Math.round((day.sunset - day.sunrise) / 120000);
  const find = (rule: Rule): SamskaraWindow | null => {
    if (!rule.weekdays.has(day.weekday) || (rule.guruShukra && !visible)) return null;
    if (!rule.season(day, signBefore, signAfter)) return null;
    if (simhastha && (rule === ODIA_VIVAHA || rule === RULES.bratopanayana)) return null;
    // The month changes during the day: the new one has not been checked.
    if (rule === RULES.gruhapravesha && stateAt(0).tithi === 30) return null;
    // No housewarming in Kumbham in Kerala, nor with the Sun in Dhanu in Tamil Nadu and Odisha (their other
    // closed months, Karka and Kanya, are outside the season anyway)
    if (rule === RULES.gruhapravesha && day.almanac && signBefore === (day.almanac === 'malayalam' ? 10 : 8)) return null;
    const end = rule.beforeAparahna ? Math.round(daySteps * 0.6) : rule.dayOnly ? daySteps : steps;
    let best: [number, number] | null = null;
    let start = -1;
    for (let i = 0; i <= end; i++) {
      const ok = i < end && good(rule, (i + 0.5) / steps);
      if (ok && start < 0) start = i;
      if (!ok && start >= 0) {
        const early = !rule.morningHours || start <= rule.morningHours * 30;
        if (early && (!best || i - start > best[1] - best[0])) best = [start, i];
        start = -1;
      }
    }
    if (!best) return null;
    const from = day.sunrise + (best[0] / steps) * span;
    const to = day.sunrise + (best[1] / steps) * span;
    if (to - from < rule.minHours * 3600000) return null;
    const mid = stateAt((best[0] + best[1]) / 2 / steps);
    return { from, to, nakshatra: mid.nakshatra, tithi: mid.tithi };
  };
  const ruleOf = (k: SamskaraKind) => (k !== 'vivaha' ? RULES[k] : day.almanac === 'tamil' ? TAMIL_VIVAHA : day.almanac === 'odia' ? ODIA_VIVAHA : RULES.vivaha);
  return Object.fromEntries((Object.keys(RULES) as SamskaraKind[]).map((k) => [k, find(ruleOf(k))])) as Record<SamskaraKind, SamskaraWindow | null>;
}
