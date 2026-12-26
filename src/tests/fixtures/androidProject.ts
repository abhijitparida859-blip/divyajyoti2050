// The Android files as setup_android.cjs writes them now, made once per test file in a temporary folder.
// The copy in android/ is never read for this: it is only as new as the last build on some computer, so a
// test that reads it can fail for no reason or, worse, pass on old code.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

let made = '';
afterAll(() => {
  if (made) rmSync(made, { recursive: true, force: true });
  made = '';
});

/** Absolute path of a generated file, e.g. androidFile('app/build.gradle'). */
export function androidFile(file = ''): string {
  if (!made) {
    const dir = mkdtempSync(path.join(tmpdir(), 'dj-android-'));
    execFileSync(process.execPath, [path.resolve(__dirname, '../../../setup_android.cjs'), '--out', dir], { stdio: 'pipe' });
    made = dir;
  }
  return path.join(made, file);
}

export const JAVA_DIR = 'app/src/main/java/in/divyajyoti/panchang';
