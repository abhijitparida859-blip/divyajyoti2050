// Every PDF is drawn by capturePage() and saved through savePdfBlob() / sharePdfBlob().
// Direct html2canvas puts the text too low; jsPDF's own save() does nothing in the Android app.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? (n === 'tests' ? [] : files(p)) : /\.tsx?$/.test(n) ? [p] : [];
  });

describe('PDF pages', () => {
  it('use the shared capture and the Android-aware save everywhere', () => {
    const direct: string[] = [];
    const save: string[] = [];
    for (const f of files('src')) {
      const t = readFileSync(f, 'utf8');
      if (/import\('html2canvas'\)/.test(t) && !f.endsWith('capturePage.ts')) direct.push(f);
      if (/\b(pdf|doc)\.save\(/.test(t)) save.push(f);
    }
    expect(direct).toEqual([]);
    expect(save).toEqual([]);
  });
});
