import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { androidFile } from './fixtures/androidProject';

// The Android resource build (aapt2, mergeDebugResources) stops on an apostrophe or a double
// quote that is not written \' / \" inside a string, and on a bare &. setup_android.cjs writes
// these files, so it is checked here: what it writes now and the source template.
const root = path.resolve(__dirname, '../..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

function resourceFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...resourceFiles(p));
    else if (e.name.endsWith('.xml')) out.push(p);
  }
  return out;
}

function badText(value: string): string | null {
  if (/^".*"$/s.test(value)) return null; // a fully quoted string may hold '
  if (/(^|[^\\])['"]/.test(value)) return 'unescaped apostrophe or quote';
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(value)) return 'bare &';
  return null;
}

const TEXT_ATTRS = /android:(text|label|contentDescription|description|hint|title)="([^"]*)"/g;

describe('generated Android resources', () => {
  const files = [
    ...resourceFiles(androidFile('app/src/main/res')),
    ...resourceFiles(path.join(root, 'native/android/res')),
    androidFile('app/src/main/AndroidManifest.xml'),
  ];

  it('has no string the Android resource build would refuse', () => {
    const problems: string[] = [];
    for (const f of files) {
      const xml = fs.readFileSync(f, 'utf8');
      for (const m of xml.matchAll(/<string[^>]*>([\s\S]*?)<\/string>/g)) {
        const why = badText(m[1]);
        if (why) problems.push(`${path.relative(root, f)}: ${m[1]} (${why})`);
      }
      for (const m of xml.matchAll(TEXT_ATTRS)) {
        if (m[2].startsWith('@') || m[2].startsWith('?')) continue;
        if (/'/.test(m[2]) && !/\\'/.test(m[2])) problems.push(`${path.relative(root, f)}: ${m[2]} (apostrophe)`);
        if (/&(?!(amp|lt|gt|quot|apos|#\d+);)/.test(m[2])) problems.push(`${path.relative(root, f)}: ${m[2]} (bare &)`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('writes the widget label with an escaped apostrophe', () => {
    expect(fs.readFileSync(androidFile('app/src/main/res/values/strings.xml'), 'utf8')).toContain("Today\\'s Panchang");
    expect(read('setup_android.cjs')).toContain("Today\\\\'s Panchang");
  });
});
