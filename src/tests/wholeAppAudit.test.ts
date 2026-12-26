// Whole-app check, 26 Dec 2026: what the first file holds, and a website that changed while it was open.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { firstFileOf, isMissingPart, isNewVersionOut } from '../core/perf/newVersion';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8').replace(/\r\n/g, '\n');

/** Every file that comes with the first file: plain imports only, `import()` and type imports left out. */
function firstFile(): Set<string> {
  const seen = new Set<string>();
  const todo = ['src/main.tsx'];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of read(f).matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:([^;'"]*?)from\s*)?['"](\.[^'"]+)['"]/gm)) {
      const names = /^\s*\{([\s\S]*)\}\s*$/.exec(m[1] ?? '');
      if (names && names[1].split(',').every((n) => !n.trim() || n.trim().startsWith('type '))) continue;
      const base = resolve(root, dirname(f), m[2]);
      const hit = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => statSync(p, { throwIfNoEntry: false })?.isFile());
      if (hit) todo.push(hit.slice(root.length + 1).replace(/\\/g, '/'));
    }
  }
  return seen;
}

describe('the first file of the app', () => {
  it('holds no mantra library, no Kundali engine and no Settings page', () => {
    const files = firstFile();
    expect(files.size).toBeGreaterThan(200);
    for (const f of [
      'src/core/japa/mantra_library.ts',
      'src/core/jataka/kundali_engine.ts',
      'src/core/jataka/yearly_forecast_engine.ts',
      'src/components/settings/SettingsSheet.tsx',
      'src/components/jataka/KundaliRenderer.tsx',
    ]) expect(files.has(f), f).toBe(false);
  });

  it('shows a small picture of the logo in the top bar', () => {
    for (const f of readdirSync(resolve(root, 'src/assets/small'))) expect(statSync(resolve(root, 'src/assets/small', f)).size).toBeLessThan(25_000);
    expect(read('src/components/common/DivyaJyotiBrandLogo.tsx')).toContain('brandLogoSmallUrl');
  });
});

describe('a new version of the website', () => {
  const page = (n: string) => `<html><script type="module" crossorigin src="/assets/index-${n}.js"></script></html>`;
  const server = (html: string, ok = true) => vi.fn(async () => ({ ok, text: async () => html })) as unknown as typeof fetch;

  it('is noticed only when the first file has another name', async () => {
    expect(firstFileOf(page('AAA'))).toBe('assets/index-AAA.js');
    expect(await isNewVersionOut('https://x.app/assets/index-AAA.js', server(page('BBB')))).toBe(true);
    expect(await isNewVersionOut('https://x.app/assets/index-AAA.js', server(page('AAA')))).toBe(false);
    expect(await isNewVersionOut('https://x.app/assets/index-AAA.js', server('busy', false))).toBe(false);
    expect(await isNewVersionOut('https://x.app/assets/index-AAA.js', vi.fn(async () => Promise.reject(new Error('offline'))) as unknown as typeof fetch)).toBe(false);
    expect(await isNewVersionOut(null, server(page('BBB')))).toBe(false);
  });

  it('tells a part that did not load from a real fault', () => {
    expect(isMissingPart(new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true);
    expect(isMissingPart(new Error("Cannot read properties of undefined (reading 'x')"))).toBe(false);
  });
});
