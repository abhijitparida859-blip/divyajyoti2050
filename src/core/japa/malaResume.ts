// An unfinished mala is kept on the phone, so it goes on at the same bead after the app was closed,
// the phone ran out of battery or another page was opened. Only the place in the round is kept here:
// the day's count, malas and vows are written bead by bead elsewhere and are not counted again.

export const MALA_RESUME_KEY = 'divyajyoti_mala_unfinished_v1';
/** The largest round of the page is 1008; anything far above is not ours. */
const MAX_TARGET = 100008;

export interface UnfinishedMala {
  mantraId: string;
  count: number;
  target: number;
}

export function loadUnfinishedMala(): UnfinishedMala | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const v = JSON.parse(localStorage.getItem(MALA_RESUME_KEY) || 'null') as Partial<UnfinishedMala> | null;
    if (!v || typeof v.mantraId !== 'string' || !v.mantraId) return null;
    const { count, target } = v;
    if (!Number.isInteger(count) || !Number.isInteger(target)) return null;
    if (count! <= 0 || target! > MAX_TARGET || count! >= target!) return null;
    return { mantraId: v.mantraId, count: count!, target: target! };
  } catch {
    return null;
  }
}

/** Keeps the place in the round; a round not begun or finished leaves nothing behind. */
export function saveUnfinishedMala(m: UnfinishedMala): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (m.count <= 0 || m.count >= m.target) localStorage.removeItem(MALA_RESUME_KEY);
    else localStorage.setItem(MALA_RESUME_KEY, JSON.stringify(m));
  } catch {
    /* storage full or blocked: the count on screen goes on */
  }
}
