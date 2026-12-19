// Small counting rules of the Mala, kept apart from the page so tests can check them.
// Nothing here guesses: every number is what was tapped (or auto-counted) on this phone.
import type { AnushthanaVow } from './anushthanaEngine';

export const BEADS_PER_MALA = 108;

/**
 * Full malas finished by one more bead. A mala is 108 counts; with a target of 108 or more
 * every 108th bead of the round is one mala (so a 1008 round gives a mala at 108, 216 … 972).
 * Smaller targets (11, 21, 27, 54) never make a mala on their own.
 */
export function malasEarned(nextBead: number, target: number): number {
  if (target < BEADS_PER_MALA) return 0;
  return nextBead > 0 && nextBead % BEADS_PER_MALA === 0 ? 1 : 0;
}

/** A vow takes a count only while it is not finished, and only for its own mantra (a mandala vow takes any). */
export function vowTakesJapa(v: AnushthanaVow, mantraId: string): boolean {
  if (v.completedChants >= v.targetChants) return false;
  return v.mantraId === mantraId || v.kind === 'mandala';
}

/** One more count for the vows that take it. */
export function addJapaToVows(vows: AnushthanaVow[], mantraId: string, dateKey: string): { vows: AnushthanaVow[]; changed: boolean } {
  let changed = false;
  const next = vows.map(v => {
    if (!vowTakesJapa(v, mantraId)) return v;
    changed = true;
    return {
      ...v,
      completedChants: v.completedChants + 1,
      daysLogged: v.daysLogged.includes(dateKey) ? v.daysLogged : [...v.daysLogged, dateKey],
    };
  });
  return { vows: changed ? next : vows, changed };
}

// Today's count of each mantra, so the certificate and the card name the count of the mantra
// they show, not the day's total of all mantras. Only today's date is kept.
const BY_MANTRA_KEY = 'divyajyoti_japa_today_by_mantra_v1';

interface ByMantraDay {
  date: string;
  counts: Record<string, number>;
}

function readByMantra(): ByMantraDay | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(BY_MANTRA_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as ByMantraDay;
    return v && typeof v.date === 'string' && v.counts && typeof v.counts === 'object' ? v : null;
  } catch {
    return null;
  }
}

export function loadMantraJapaToday(mantraId: string, dateKey: string): number {
  const d = readByMantra();
  if (!d || d.date !== dateKey) return 0;
  const n = d.counts[mantraId];
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function recordMantraJapaToday(mantraId: string, dateKey: string, delta = 1): number {
  const d = readByMantra();
  const counts = d && d.date === dateKey ? { ...d.counts } : {};
  counts[mantraId] = (counts[mantraId] || 0) + delta;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BY_MANTRA_KEY, JSON.stringify({ date: dateKey, counts }));
    }
  } catch {
    /* ignore storage errors */
  }
  return counts[mantraId];
}
