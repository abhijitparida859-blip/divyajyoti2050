// What is useful right now, for the strip under the city: the good time (same Choghadiya slots, Rahu
// Kaal and Yamagandam as the first card of the Panchang page), today's or the next festival, moonrise.
import { calculatePanjika } from '../../../core/panjika/panjika_engine';
import { calculateOdiaCalendarDay } from '../../../core/panjika/odia_calendar_engine';
import { addCivilDays, civilDate, formatIstClock, getIstCivilDateParts, istInstantFromMinutes, type CivilDateParts } from '../../../core/astronomy/istTime';
import { skyBodiesAt } from '../../../core/astronomy/skyNow';
import { festivalDayPlan } from '../../../core/daily/festivalToday';
import { clockMinutes } from '../../../core/ui/welcomeSplash';
import { placeKey, type DailyPlace, type Tri } from '../../../core/daily/dailyCommon';
import { buildChoghadiyaClock } from '../../home/choghadiyaClock';
import { buildRibbonParts, ribbonNow } from '../../panjika/dayRibbon';

export interface NagariFacts {
  /** Running good time (ends at `clock`) or the next one (starts at `clock`), as '04:13 PM'. */
  good: { now: boolean; clock: string } | null;
  /** The next moonrise from now on; `tomorrow` when it is on the next date. */
  moonrise: { clock: string; tomorrow: boolean } | null;
  /** Festivals of today at the place. */
  today: Tri | null;
}

const dayOf = (parts: CivilDateParts, p: DailyPlace) => calculateOdiaCalendarDay(civilDate(parts.year, parts.month, parts.day), p.lat, p.lon, p.editionId, p.stateEn);

/** A long name without what stands in brackets behind it. */
export const shortName = (n: Tri): Tri => {
  const cut = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, '').trim() || s;
  return { or: cut(n.or), hi: cut(n.hi), en: cut(n.en) };
};

/** Lamps are lit from sunset to sunrise at the saved place. */
export const isNight = (at: Date, p: DailyPlace): boolean => skyBodiesAt(at, p.lat, p.lon).sun.altitude < -0.8;

export function nagariFacts(now: Date, place: DailyPlace): NagariFacts {
  const parts = getIstCivilDateParts(now);
  const day = dayOf(parts, place);
  const sun = (n: number) => {
    const c = addCivilDays(parts, n);
    return calculatePanjika(civilDate(c.year, c.month, c.day), place.lat, place.lon);
  };
  const clock = buildChoghadiyaClock({ panjika: day.panjika, tomorrowSunrise: sun(1).sunrise, yesterdaySunset: sun(-1).sunset, now });
  const day0 = istInstantFromMinutes(parts, 0).getTime();
  const adv = day.advanceMuhurtas;
  const avoid = [adv?.rahuKaal, adv?.yamaganda].flatMap((w) => (w ? [{ from: day0 + w.startMin * 60000, to: day0 + w.endMin * 60000 }] : []));
  const slots = clock.morningNight ? [...clock.nightSlots, ...clock.daySlots] : [...clock.daySlots, ...clock.nightSlots];
  const { part, nextGood } = ribbonNow(buildRibbonParts(slots, avoid), now.getTime());
  const good = part?.tone === 'good' ? { now: true, clock: formatIstClock(new Date(part.to)) } : nextGood ? { now: false, clock: formatIstClock(new Date(nextGood.from)) } : null;
  // Each day of the engine runs from sunrise to sunrise, so a rise after midnight belongs to the day before
  const rises = [sun(-1), day.panjika, sun(1)].flatMap((p, i) => {
    const min = p.noMoonrise ? null : clockMinutes(p.moonrise);
    return min === null ? [] : [{ at: day0 + ((i - 1) * 1440 + min + (p.moonriseNextDay ? 1440 : 0)) * 60000, clock: p.moonrise }];
  });
  const rise = rises.find((r) => r.at > now.getTime());
  const first = festivalDayPlan(day, place.lat, place.lon).festivals[0];
  return { good, moonrise: rise ? { clock: rise.clock, tomorrow: rise.at >= day0 + 86400000 } : null, today: first ? shortName(first.name) : null };
}

/** The next festival after today, one day a step (each day takes the engine a few ms). */
export class NextFestival {
  days = 0;
  hit: { name: Tri; days: number } | null = null;
  readonly key: string;
  constructor(private from: CivilDateParts, private place: DailyPlace) {
    this.key = `${from.year}-${from.month}-${from.day}|${placeKey(place)}`;
  }

  get done(): boolean {
    return this.hit !== null || this.days >= 60;
  }

  step() {
    if (this.done) return;
    this.days += 1;
    const first = festivalDayPlan(dayOf(addCivilDays(this.from, this.days), this.place), this.place.lat, this.place.lon).festivals[0];
    if (first) this.hit = { name: shortName(first.name), days: this.days };
  }
}
