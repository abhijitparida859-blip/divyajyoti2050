// The three looks of the Meditation phone page (owner's choice, 23 Dec 2026: "Teeno banao", the user picks):
// "Pran Yogi" (default: a glass yogi whose body shows where the breath goes), "Him Sarovar" (a snow mountain
// over a lake, the Moon rises with the breath) and "Shvaas Rangoli" (one line that each breath draws on).
// A look only draws: practice, timer, sounds and minutes belong to the page.
export type DhyanLook = 'yogi' | 'sarovar' | 'rangoli';
export const DHYAN_LOOKS: readonly DhyanLook[] = ['yogi', 'sarovar', 'rangoli'];
export const DHYAN_LOOK_KEY = 'divyajyoti_dhyan_look_v1';
export const DEFAULT_DHYAN_LOOK: DhyanLook = 'yogi';

export function loadDhyanLook(): DhyanLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(DHYAN_LOOK_KEY) : null) ?? '';
    return (DHYAN_LOOKS as readonly string[]).includes(v) ? (v as DhyanLook) : DEFAULT_DHYAN_LOOK;
  } catch {
    return DEFAULT_DHYAN_LOOK;
  }
}

export function saveDhyanLook(look: DhyanLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(DHYAN_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}

/** What the user likes while practising: sound cue, vibration cue, and the picture to look at. */
export type DhyanView = 'look' | 'orb' | 'trataka' | 'sriyantra' | 'chakra';
export interface DhyanPrefs {
  cues: boolean;
  buzz: boolean;
  view: DhyanView;
}
export const DHYAN_PREFS_KEY = 'dj_dhyana_prefs_v1';
const VIEWS: readonly string[] = ['look', 'orb', 'trataka', 'sriyantra', 'chakra'];

export function loadDhyanPrefs(): DhyanPrefs {
  try {
    const p = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(DHYAN_PREFS_KEY)) || '{}') as Partial<DhyanPrefs>;
    return { cues: p.cues !== false, buzz: p.buzz === true, view: VIEWS.includes(String(p.view)) ? (p.view as DhyanView) : 'look' };
  } catch {
    return { cues: true, buzz: false, view: 'look' };
  }
}

export function saveDhyanPrefs(p: DhyanPrefs): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(DHYAN_PREFS_KEY, JSON.stringify(p));
  } catch {
    /* kept for this visit only */
  }
}

export const dhyanDayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Days of the sankalpa that are done: practised days among the last `target` days. A missed day takes one step
 * back, it does not throw the user down to zero. A day that has only begun does not count against anybody.
 */
export function sankalpaDaysDone(days: Record<string, number>, target: number, today = new Date()): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!((days[dhyanDayKey(d)] || 0) > 0)) d.setDate(d.getDate() - 1);
  let n = 0;
  for (let i = 0; i < target; i++) {
    if ((days[dhyanDayKey(d)] || 0) > 0) n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Size of the rangoli of one day: under 5 minutes small, under 15 middle, else large; 0 = no practice. */
export function rangoliSize(seconds: number): 0 | 1 | 2 | 3 {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return seconds < 300 ? 1 : seconds < 900 ? 2 : 3;
}

/** `n` places spread evenly along a line of points (first and last point included). */
export function alongPath(pts: readonly (readonly [number, number])[], n: number): [number, number][] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const all = len[len.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const s = n === 1 ? all : (all * k) / (n - 1);
    let i = 1;
    while (i < pts.length - 1 && len[i] < s) i++;
    const u = (s - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
  });
}
