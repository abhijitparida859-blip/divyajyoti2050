import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { androidFile } from './fixtures/androidProject';

const root = path.resolve(__dirname, '../..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

describe('release signing', () => {
  it('signs a release only when android/key.properties exists', () => {
    const gradle = fs.readFileSync(androidFile('app/build.gradle'), 'utf8').replace(/\r\n/g, '\n');
    expect(gradle).toContain("rootProject.file('key.properties')");
    expect(gradle).toMatch(/signingConfigs \{\n\s+if \(keystorePropsFile\.exists\(\)\)/);
    expect(gradle).toMatch(/if \(keystorePropsFile\.exists\(\)\) \{\n\s+signingConfig signingConfigs\.release/);
    expect(read('setup_android.cjs')).toContain('signingConfig signingConfigs.release');
  });

  it('keeps keys out of git', () => {
    const ignore = read('.gitignore');
    for (const line of ['android/key.properties', '*.jks', '*.keystore']) expect(ignore).toContain(line);
  });
});
