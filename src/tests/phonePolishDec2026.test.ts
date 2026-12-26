import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';

const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

describe('Phone polish (Dec 2026): no launch ad, live glaze, book logo, page bottom', () => {
  it('1. the app no longer shows an ad when it opens; ad strips stand only on their pages', () => {
    const app = read('src/App.tsx');
    expect(app).not.toMatch(/LaunchSessionAdModal/);
    expect(app).not.toMatch(/showNativeLaunchAdAsync|shouldScheduleLaunchAd|LAUNCH_AD_DELAY_MS/);
    expect(app).not.toMatch(/<SmartBannerAd/);
    // Redesigned pages no longer leave a tall empty strip above the bottom bar.
    expect(app).toMatch(/'dj-page pb-4 md:pb-8'/);
    const banner = read('src/components/commerce/SmartBannerAd.tsx');
    expect(banner).toMatch(/relative z-10/);
  });

  it('2. the glossy glaze moves on its own, and holds still for Lite 3D and reduced motion', () => {
    const css = read('src/index.css');
    expect(css).toMatch(/@property --dj-sheen-x/);
    expect(css).toMatch(/@keyframes djGlossSheen/);
    expect(css).toMatch(/\.dj-gloss \{\s*animation: djGlossSheen/);
    expect(css).toMatch(/html\[data-dj-3d='lite'\] \.dj-gloss \{\s*animation: none;/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.dj-gloss \{\s*animation: none;/);
    expect(read('src/core/ui/appearance.ts')).toMatch(/setAttribute\('data-dj-3d'/);
  });

  it('3. the Panchang book shows the app logo (not a drawn emblem) on its cover and contents', () => {
    const pages = read('src/components/panjika/PanchangBookPages.tsx');
    expect(pages).toMatch(/import \{ brandLogoUrl \}/);
    expect(pages).toMatch(/'panchang-book-logo'/);
    expect((pages.match(/<BookLogo /g) || []).length).toBeGreaterThanOrEqual(2);
  });
});
