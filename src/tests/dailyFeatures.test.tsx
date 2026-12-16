import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { heroTempleSize } from '../components/home/DivineHeroSection';
import { splashDayLine } from '../core/ui/welcomeSplash';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const readRoot = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8').replace(/\r\n/g, '\n');

describe('Home top card: the 3D temple fills the card when the text is short', () => {
  it('stays at 160px when the card has no spare height', () => {
    expect(heroTempleSize(0, 360)).toBe(160);
    expect(heroTempleSize(120, 360)).toBe(160);
    expect(heroTempleSize(164, 360)).toBe(160);
  });
  it('grows with the spare height of the card, up to about half its width', () => {
    expect(heroTempleSize(200, 390)).toBe(196);
    // a 390px card leaves (390 - 36) * 0.56 = 198px for the temple at most
    expect(heroTempleSize(400, 390)).toBe(198);
    // tablets: never past 280px
    expect(heroTempleSize(600, 900)).toBe(280);
  });
  it('the temple slot only asks for 160px, so the card height never follows the temple', () => {
    const src = read('components/home/DivineHeroSection.tsx');
    expect(src).toContain('data-testid="hero-temple-slot"');
    expect(src).toContain('min-h-[160px]');
  });
});

describe('Welcome screen', () => {
  const html = readRoot('index.html');
  it('is plain HTML in index.html, before the app root, so it shows before the code loads', () => {
    expect(html.indexOf('id="dj-splash"')).toBeGreaterThan(0);
    expect(html.indexOf('id="dj-splash"')).toBeLessThan(html.indexOf('id="root"'));
    expect(html).toContain('/splash-logo.jpg');
  });
  it('stays 3.5 s on the first open, 1.5 s later, never past 8 s, and a tap moves on', () => {
    expect(html).toContain('min: seen ? 1500 : 3500');
    expect(html).toContain('setTimeout(hide, 8000)');
    expect(html).toContain("el.addEventListener('click'");
    expect(html).toContain("'divyajyoti_splash_seen_v1'");
  });
  it('has its words in Odia, Hindi and English, and no blur that could blank a phone screen', () => {
    for (const w of ['ଆପଣଙ୍କୁ ହାର୍ଦ୍ଦିକ ସ୍ୱାଗତ', 'आपका हार्दिक स्वागत है', 'A warm welcome to you']) expect(html).toContain(w);
    const css = html.slice(html.indexOf('#dj-splash{'), html.indexOf('</style>', html.indexOf('#dj-splash{')));
    expect(css).not.toMatch(/blur\(/);
    expect(css).toContain('prefers-reduced-motion');
  });
  it('the greeting and the day line sit in one column, so a long line never runs over the other', () => {
    expect(html).toMatch(/<div class="dj-s-foot">\s*<div class="dj-s-greet"[^]*?<div class="dj-s-day"/);
  });
  it('names the weekday and the Tithi from the engine, in the chosen language', () => {
    expect(splashDayLine('hi', 'Budhavara', 'Shukla Saptami')).toBe('बुधवार · शुक्ल सप्तमी');
    expect(splashDayLine('en', 'Guruvara', 'Krishna Ashtami')).toBe('Thursday · Krishna Ashtami');
    expect(splashDayLine('or', 'Guruvara', 'Shukla Ashtami')).toMatch(/^ଗୁରୁବାର · ଶୁକ୍ଳ /);
    // Purnima and Amavasya carry no paksha word
    expect(splashDayLine('hi', 'Guruvara', 'Shukla Purnima')).toBe('गुरुवार · पूर्णिमा');
  });
  it('the Android window behind the web page is the same night colour, so no white flash', () => {
    const java = readRoot('setup_android.cjs');
    expect(java).toContain('new ColorDrawable(0xFF140927)');
    expect(java).toContain('webView.setBackgroundColor(0xFF140927)');
  });
});
