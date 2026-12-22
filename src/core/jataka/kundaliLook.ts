// The three looks of the phone Kundali page (owner's choice, 22 Dec 2026): "Janm ka Aakash" (default: the
// sky of the birth moment), "Ratna Mandal" (gold and gems) and "Chitrit Patrika" (painted paper). Same data
// and tools in all three; the pick is kept on the phone. Helpers here turn the chart into the pictures the
// looks draw; every number comes from the chart itself.
import type { BirthChartData, PlanetName } from '../../types/jataka';

export type KundaliLook = 'aakash' | 'ratna' | 'patrika';
export const KUNDALI_LOOKS: readonly KundaliLook[] = ['aakash', 'ratna', 'patrika'];
export const KUNDALI_LOOK_KEY = 'divyajyoti_kundali_look_v1';
export const DEFAULT_KUNDALI_LOOK: KundaliLook = 'aakash';
/** Looks saved by an older version of the app. */
const OLD_LOOKS: Record<string, KundaliLook> = { mandal: 'aakash', rangeen: 'ratna' };

export function loadKundaliLook(): KundaliLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(KUNDALI_LOOK_KEY) : null) ?? '';
    return (KUNDALI_LOOKS as readonly string[]).includes(v) ? (v as KundaliLook) : (OLD_LOOKS[v] ?? DEFAULT_KUNDALI_LOOK);
  } catch {
    return DEFAULT_KUNDALI_LOOK;
  }
}

export function saveKundaliLook(look: KundaliLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KUNDALI_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}

/** One colour per graha, mid tones so they read on dark and on light themes. */
export const GRAHA_COLOUR: Record<PlanetName, string> = {
  Surya: '#e8890c',
  Chandra: '#38a3c9',
  Mangala: '#e0453a',
  Budha: '#1f9d55',
  Guru: '#c79a06',
  Shukra: '#d6408f',
  Shani: '#3b6fd8',
  Rahu: '#7c8aa0',
  Ketu: '#8b5cf6',
};

/** One colour per sign (Mesha … Meena), used for the ring of the Mandal wheel. */
export const SIGN_COLOUR = ['#ef4444', '#22c55e', '#eab308', '#38bdf8', '#f97316', '#84cc16', '#e879f9', '#dc2626', '#f59e0b', '#64748b', '#06b6d4', '#a78bfa'];

export const MANDAL_GRAHAS: readonly PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];
export const BAL_GRAHAS: readonly PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

/** Sarvashtakavarga bindus by house, house 1 = the Lagna sign. */
export function savByHouse(chart: BirthChartData): number[] {
  const sav = chart.ashtakavarga.sarvashtakavarga;
  return Array.from({ length: 12 }, (_, h) => sav[(chart.ascendantSignIndex + h) % 12]);
}

/** Moon − Sun, 0–360°: 0 new moon, 180 full moon (the tithi angle). */
export function moonElongation(chart: BirthChartData): number {
  return (((chart.planets.Chandra.longitude - chart.planets.Surya.longitude) % 360) + 360) % 360;
}

export interface RibbonPart {
  planet: PlanetName;
  startMs: number;
  endMs: number;
  /** Share of the ribbon, 0–1. */
  share: number;
}

export interface DashaRibbon {
  parts: RibbonPart[];
  /** Where "now" stands on the ribbon, 0–1, or null when now is outside it. */
  nowAt: number | null;
  maha?: PlanetName;
  antar?: PlanetName;
  antarStartMs?: number;
  antarEndMs?: number;
  /** How much of the running Antardasha has passed, 0–100. */
  antarDone?: number;
}

/** The Mahadashas from birth, `count` of them, with the running Maha and Antar at `nowMs`. */
export function dashaRibbon(chart: BirthChartData, nowMs: number, count = 5): DashaRibbon {
  const mahas = chart.dashas.filter(d => d.startMs !== undefined && d.endMs !== undefined);
  // Start at the running Maha (or the first) so the ribbon shows what is now and what comes.
  const runIdx = Math.max(0, mahas.findIndex(d => (d.startMs as number) <= nowMs && nowMs < (d.endMs as number)));
  const shown = mahas.slice(runIdx, runIdx + count);
  if (shown.length === 0) return { parts: [], nowAt: null };
  const from = shown[0].startMs as number;
  const to = shown[shown.length - 1].endMs as number;
  const span = to - from || 1;
  const parts = shown.map(d => ({ planet: d.planet, startMs: d.startMs as number, endMs: d.endMs as number, share: ((d.endMs as number) - (d.startMs as number)) / span }));
  const nowAt = nowMs >= from && nowMs <= to ? (nowMs - from) / span : null;
  const maha = mahas.find(d => (d.startMs as number) <= nowMs && nowMs < (d.endMs as number));
  const antar = maha?.subDashas?.find(d => (d.startMs as number) <= nowMs && nowMs < (d.endMs as number));
  const out: DashaRibbon = { parts, nowAt, maha: maha?.planet, antar: antar?.planet };
  if (antar && antar.startMs !== undefined && antar.endMs !== undefined) {
    out.antarStartMs = antar.startMs;
    out.antarEndMs = antar.endMs;
    out.antarDone = Math.round(((nowMs - antar.startMs) / (antar.endMs - antar.startMs)) * 100);
  }
  return out;
}

/** Point on the Mandal wheel for a sidereal longitude: the Lagna on the left, signs anticlockwise. */
export function mandalPoint(longitude: number, ascendant: number, r: number, cx = 150, cy = 150): { x: number; y: number } {
  const a = ((180 + (longitude - ascendant)) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}
