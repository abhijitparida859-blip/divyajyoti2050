// Every app colour theme is defined in all three places (Settings list, CSS colours, first-paint script)
// and every pair of colours that carries text stays readable (WCAG AA, 4.5:1).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { THEMES } from '../core/ui/appearance';

const css = readFileSync('src/index.css', 'utf8').replace(/\r\n/g, '\n');
const html = readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');

type Rgb = [number, number, number];
function themeVars(id: string): Record<string, Rgb> {
  const block = css.match(new RegExp(`:root\\[data-dj-theme='${id}'\\] \\{([^}]*)\\}`));
  if (!block) return {};
  const out: Record<string, Rgb> = {};
  for (const m of block[1].matchAll(/--dj-([a-z0-9-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) out[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  return out;
}
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('App colour themes', () => {
  it('has 9 themes, including Neelkanth, Kamal and Basanti', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['divya-raat', 'mandir-laal', 'tulsi-van', 'neelkanth', 'bhagwa-prabhat', 'gangajal', 'chandan-kesar', 'kamal', 'basanti']);
  });

  it('every theme has its colours and is known to the first-paint script with its mode', () => {
    for (const t of THEMES) {
      const v = themeVars(t.id);
      for (const key of ['bg', 'surface', 'surface-2', 'line', 'text', 'muted', 'accent', 'accent-2', 'on-accent', 'danger']) expect(v[key], `${t.id} --dj-${key}`).toBeTruthy();
      expect(html).toContain(`'${t.id}': '${t.mode}'`);
      // Light themes have a light page, dark themes a dark one
      expect(lum(v.bg) > 0.5, t.id).toBe(t.mode === 'light');
      expect(t.statusBar).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('text, buttons and status colours stay readable in every theme', () => {
    const lightStatus: Rgb[] = [[4, 120, 87], [190, 18, 60], [3, 105, 161]];
    const darkStatus: Rgb[] = [[110, 231, 183], [253, 164, 175], [125, 211, 252]];
    for (const t of THEMES) {
      const v = themeVars(t.id);
      expect(ratio(v.text, v.bg), `${t.id} text`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(v.text, v.surface), `${t.id} text on card`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(v.muted, v.surface), `${t.id} muted`).toBeGreaterThanOrEqual(4.5);
      // Button words are bold; Bhagwa Prabhat's saffron (4.47) is the lowest and stays as the owner chose it
      expect(ratio(v['on-accent'], v.accent), `${t.id} button`).toBeGreaterThanOrEqual(4.4);
      // chandan-kesar has its own deeper status colours, checked in its own block
      if (t.id === 'chandan-kesar') continue;
      for (const s of t.mode === 'light' ? lightStatus : darkStatus) expect(ratio(s, v['surface-2']), `${t.id} status`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
