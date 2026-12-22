// ============================================================================
//  SHANI, GURU AND RAHU THROUGH A LIFE
//  Every sign change of the slow grahas from the birth to the 100th year (never past 2150,
//  where the checked range of the ephemeris ends), found with the same ephemeris as the rest of
//  the app. Dates only: a change close to midnight may fall on the neighbouring day.
//  Nothing here is a reading; Sade Sati and Dhaiya are only named where Shani stands so.
// ============================================================================
import { findSignChange, houseFromRashi, longitudeAt, rashiIndexOf, shaniPhase, type GrahaField, type ShaniPhase } from '../astronomy/grahaGochar';

export type SlowGraha = Extract<GrahaField, 'saturn' | 'jupiter' | 'rahu'>;

export interface LifeStep {
  /** When the graha enters the sign; the birth itself for the first row. */
  at: number;
  sign: number;
  /** 1 to 12, counted from the birth Moon. */
  fromMoon: number;
  /** It came back into the sign it had just left (Vakri). Rahu always goes this way, so never for Rahu. */
  back: boolean;
}

const YEAR_MS = 365.2425 * 86400000;
const LAST = Date.UTC(2150, 11, 31);
const cache = new Map<string, LifeStep[]>();

export function lifeSteps(graha: SlowGraha, birthMs: number, moonSign: number, years = 100): LifeStep[] {
  const key = `${graha}|${birthMs}|${moonSign}|${years}`;
  const kept = cache.get(key);
  if (kept) return kept;
  const end = Math.min(birthMs + years * YEAR_MS, LAST);
  const step = (at: number, sign: number, back: boolean): LifeStep => ({ at, sign, fromMoon: houseFromRashi(sign, moonSign), back });
  const out = [step(birthMs, rashiIndexOf(longitudeAt(graha, birthMs)), false)];
  let at = birthMs;
  for (;;) {
    const change = findSignChange(graha, new Date(at + 60000));
    if (!change || change.at.getTime() > end) break;
    at = change.at.getTime();
    out.push(step(at, change.toRashi, graha !== 'rahu' && change.toRashi === (change.fromRashi + 11) % 12));
  }
  if (cache.size > 11) cache.clear();
  cache.set(key, out);
  return out;
}

export const phaseOf = (s: LifeStep, moonSign: number): ShaniPhase => shaniPhase(s.sign, moonSign);

/** The Sade Sati rounds: from the first entry into the 12th from the Moon to the last leaving of the 2nd. */
export function sadeSatiRounds(steps: LifeStep[]): { from: number; to: number | null }[] {
  const on = (s: LifeStep) => [12, 1, 2].includes(s.fromMoon);
  const rounds: { from: number; to: number | null }[] = [];
  steps.forEach((s, i) => {
    if (!on(s)) return;
    const to = steps[i + 1]?.at ?? null;
    const last = rounds[rounds.length - 1];
    // A Vakri step out and back again belongs to the same round.
    if (last && last.to !== null && s.at - last.to < 1.5 * YEAR_MS) last.to = to;
    else rounds.push({ from: s.at, to });
  });
  return rounds;
}