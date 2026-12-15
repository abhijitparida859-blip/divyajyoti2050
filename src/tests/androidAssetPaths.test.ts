import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The APK keeps the web app under assets/public, but Vite writes absolute
// paths like /assets/index-*.js. Every such path must be moved under
// /assets/public/, or the app opens on a white screen.
describe('Android WebView asset paths', () => {
  const setup = readFileSync('setup_android.cjs', 'utf8').replace(/\r\n/g, '\n');

  it('moves every path that is not already under /assets/public/', () => {
    expect(setup).toContain('if (!p.startsWith("/assets/public/")) {');
    expect(setup).not.toContain('if (!p.startsWith("/assets/")) {');
    expect(setup).toContain('uri.buildUpon().path("/assets/public" + p).build()');
  });

  it('opens the app from /assets/public/index.html', () => {
    expect(setup).toContain('APP_ORIGIN + "/assets/public/index.html"');
  });
});
