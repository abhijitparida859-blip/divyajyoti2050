/**
 * Festivals of Tamil Nadu and Kerala that go by a star (nakshatra) inside a solar month.
 *
 * Each festival looks at the star at its own time of day. The rules were fitted to the days the
 * temples and the state holiday lists kept (2018–2027), see src/tests/starFestivals.test.ts:
 *  - morning (10 ghati after sunrise): Masi Magam, Panguni Uthiram, Vaikasi Visakam, Arudra / Thiruvathira
 *  - 6 ghati after sunrise: Thiruvonam, Chathayam
 *  - sunset: Aadi Krithigai, Attukal Pongala
 *  - dusk, when the lamp is lit: Karthigai Deepam
 *  - 3 in the night, when the fireworks are lit: Thrissur Pooram
 *
 * A star can come twice in one solar month (27.3 days against 29–32). The second one counts, unless the
 * first is a full Purnima day; Thrissur Pooram takes the first one that holds at night.
 */
export type StarFestivalId =
  | 'thai_poosam'
  | 'masi_magam'
  | 'panguni_uthiram'
  | 'vaikasi_visakam'
  | 'aadi_krithigai'
  | 'arudra_darshan'
  | 'karthigai_deepam'
  | 'attukal_pongala'
  | 'thrissur_pooram'
  | 'thiruvonam'
  | 'chathayam';

type Moment = 'morning' | 'sixGhati' | 'sunset' | 'dusk' | 'lateNight';

interface StarRule {
  nak: number; // 0 = Ashwini
  rashi: number; // solar month, 0 = Mesha
  at: Moment;
  pick: 'first' | 'last';
  purnimaFirst?: boolean;
}

const RULES: Record<StarFestivalId, StarRule> = {
  thai_poosam: { nak: 7, rashi: 9, at: 'morning', pick: 'last', purnimaFirst: true },
  masi_magam: { nak: 9, rashi: 10, at: 'morning', pick: 'last', purnimaFirst: true },
  panguni_uthiram: { nak: 11, rashi: 11, at: 'morning', pick: 'last', purnimaFirst: true },
  vaikasi_visakam: { nak: 15, rashi: 1, at: 'morning', pick: 'last', purnimaFirst: true },
  arudra_darshan: { nak: 5, rashi: 8, at: 'morning', pick: 'last', purnimaFirst: true },
  aadi_krithigai: { nak: 2, rashi: 3, at: 'sunset', pick: 'last' },
  karthigai_deepam: { nak: 2, rashi: 7, at: 'dusk', pick: 'last', purnimaFirst: true },
  attukal_pongala: { nak: 10, rashi: 10, at: 'sunset', pick: 'last' },
  thrissur_pooram: { nak: 10, rashi: 0, at: 'lateNight', pick: 'first' },
  thiruvonam: { nak: 21, rashi: 4, at: 'sixGhati', pick: 'last' },
  chathayam: { nak: 23, rashi: 4, at: 'sixGhati', pick: 'last' },
};

/** What the engine gives for the day `offset` days from the shown one. Minutes count from 00:00 IST. */
export interface StarSky {
  sunTimes: (offset: number) => { sunrise: number; sunset: number };
  /** Sidereal longitudes (degrees, 0–360) at a minute of that day. */
  at: (offset: number, minute: number) => { sun: number; moon: number };
}

const NAK = 360 / 27;

export function isStarFestivalDay(id: StarFestivalId, sky: StarSky, base = 0): boolean {
  const rule = RULES[id];
  const nakAt = (o: number): number => {
    const { sunrise, sunset } = sky.sunTimes(o);
    const minute =
      rule.at === 'morning'
        ? sunrise + 240
        : rule.at === 'sixGhati'
          ? sunrise + 144
          : rule.at === 'sunset'
            ? sunset
            : rule.at === 'dusk'
              ? sunset + 36
              : 1440 + 180;
    return Math.floor(sky.at(o, minute).moon / NAK) % 27;
  };
  const inMonth = (o: number): boolean => Math.floor(sky.at(o, sky.sunTimes(o).sunset).sun / 30) % 12 === rule.rashi;
  /** 2 = the star holds at its hour, 1 = it falls wholly between the hours of two days, 0 = not this day. */
  const hit = (o: number): 0 | 1 | 2 => {
    const now = nakAt(o);
    if (now !== rule.nak && now !== (rule.nak + 26) % 27) return 0;
    if (!inMonth(o)) return 0;
    if (now === rule.nak) return nakAt(o + 1) === rule.nak && inMonth(o + 1) ? 0 : 2; // at two days: the later one
    return nakAt(o + 1) === (rule.nak + 1) % 27 ? 1 : 0;
  };

  const today = hit(base);
  if (!today) return false;
  const near = (from: number, to: number): { o: number; kind: 0 | 1 | 2 } => {
    for (let o = from; o <= to; o++) {
      const kind = hit(base + o);
      if (kind) return { o: base + o, kind };
    }
    return { o: 0, kind: 0 };
  };
  const before = near(-29, -26);
  const after = near(26, 29);

  if (rule.pick === 'first') {
    if (before.kind) return today > before.kind;
    return !after.kind || today >= after.kind;
  }
  const fullMoon = (o: number): boolean => {
    const { sunrise, sunset } = sky.sunTimes(o);
    const p = sky.at(o, (sunrise + sunset) / 2);
    return Math.floor(((p.moon - p.sun + 720) % 360) / 12) === 14;
  };
  if (after.kind) return !!rule.purnimaFirst && fullMoon(base);
  if (before.kind) return !(rule.purnimaFirst && fullMoon(before.o));
  return true;
}
