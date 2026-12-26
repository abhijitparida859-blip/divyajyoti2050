import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP_PACKAGE_ID, APP_PLAY_STORE_URL } from '../core/appLinks';
import { generateQrMatrix } from '../core/qr/offlineQrGenerator';
import { androidFile } from './fixtures/androidProject';

const ROOT = resolve(__dirname, '../..');
const walk = (dir: string, out: string[] = []): string[] => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|java|cjs|html|gradle|xml|pro)$/.test(f)) out.push(p.replace(/\\/g, '/')); // same paths on Windows
  }
  return out;
};

describe('app package', () => {
  it('is in.divyajyoti.panchang, with the Play link built from it', () => {
    expect(APP_PACKAGE_ID).toBe('in.divyajyoti.panchang');
    expect(APP_PLAY_STORE_URL).toBe('https://play.google.com/store/apps/details?id=in.divyajyoti.panchang');
  });

  it('the old package name is gone from the app, the Android files and the privacy page', () => {
    const files = [
      ...walk(join(ROOT, 'src')).filter((f) => !f.includes('/tests/') && !f.endsWith('appLinks.ts')),
      ...walk(join(ROOT, 'native')),
      ...walk(androidFile('app/src/main/java')),
      androidFile('app/build.gradle'),
      androidFile('app/src/main/AndroidManifest.xml'),
      join(ROOT, 'public/privacy-policy.html'),
    ];
    const hits = files.filter((f) => readFileSync(f, 'utf8').includes('kaliapanjika'));
    expect(hits).toEqual([]);
    expect(existsSync(join(ROOT, 'android/app/src/main/java/in/kaliapanjika'))).toBe(false);
    const gradle = readFileSync(androidFile('app/build.gradle'), 'utf8');
    expect(gradle).toContain('applicationId "in.divyajyoti.panchang"');
  });

  it('no file writes the Play link by hand', () => {
    const files = walk(join(ROOT, 'src')).filter((f) => !f.includes('/tests/') && !f.endsWith('appLinks.ts'));
    const hand = files.filter((f) => readFileSync(f, 'utf8').includes('play.google.com/store/apps/details?id='));
    expect(hand).toEqual([]);
  });

  it('the share QR holds the new link', () => {
    const empty = generateQrMatrix('');
    const own = generateQrMatrix(APP_PLAY_STORE_URL);
    expect(empty).toEqual(own);
  });
});
