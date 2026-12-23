// The three looks of the Palm phone page (owner's choice, 23 Dec 2026: "Teeno banao", the user picks):
// "Hast Dweep" (default: the palm is an island, mounts are mountains, lines are rivers), "Graha Hast" (a glass
// hand at night, every mount carries its planet) and "Samudrik Pothi" (an engraved hand in an old book).
// A look only draws: scan, reading, meanings, PDF and card belong to the page.
export type PalmLook = 'dweep' | 'graha' | 'pothi';
export const PALM_LOOKS: readonly PalmLook[] = ['dweep', 'graha', 'pothi'];
export const PALM_LOOK_KEY = 'divyajyoti_palm_look_v1';
export const DEFAULT_PALM_LOOK: PalmLook = 'dweep';

export function loadPalmLook(): PalmLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(PALM_LOOK_KEY) : null) ?? '';
    return (PALM_LOOKS as readonly string[]).includes(v) ? (v as PalmLook) : DEFAULT_PALM_LOOK;
  } catch {
    return DEFAULT_PALM_LOOK;
  }
}

export function savePalmLook(look: PalmLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PALM_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}
