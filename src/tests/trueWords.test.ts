import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { executeCheckout, testPurchasesAllowed } from '../core/commerce/billingBridge';
import { getAllBillingPlans, NOT_ON_SALE } from '../core/commerce/plans';

const ROOT = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

const filesIn = (dir: string): string[] =>
  readdirSync(resolve(ROOT, dir)).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(resolve(ROOT, p)).isDirectory()) return n === 'tests' ? [] : filesIn(p);
    return /\.(ts|tsx|json)$/.test(n) ? [p] : [];
  });

/** Not drawn by any page. */
const UNUSED = /SevaMandala\.tsx$/;
/** Words that promise what nobody can prove. */
const CLAIM =
  /100%\s*(authentic|genuine|accurate|real|pure|ad-free)|१००%\s*(प्रामाणिक|असली|सही|शुद्ध|विज्ञापन)|୧୦୦%\s*(ପ୍ରାମାଣିକ|ଅସଲି|ଠିକ୍|ଶୁଦ୍ଧ|ବିଜ୍ଞାପନ)|BEST SELLER|Certified DivyaJyoti|Sound Therapy|ध्वनि चिकित्सा|ଧ୍ୱନି ଚିକିତ୍ସା|solfeggio (tone|frequency|healing)|सोलफेजियो|ସୋଲଫେଜିଓ|healing (bloom|frequency|bowl|tone)|हीलिंग|Schumann (wave|resonance)|\d(\.\d+)?\s?Hz\s+(healing|cosmic|resonance)|brain hemispheres|प्रमाणित मुहर|ପ୍ରମାଣିତ ମୋହର|Authentic (Amanta|All-India|12-Rashi|Vedic)/i;

describe('True words', () => {
  it('no page promises what cannot be proved', () => {
    const hits: string[] = [];
    for (const f of filesIn('src')) {
      // The palm page quotes such words to say that it never uses them.
      if (UNUSED.test(f) || f.endsWith('palmSources.ts')) continue;
      read(f).split('\n').forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line)) return;
        const m = line.match(CLAIM);
        if (m) hits.push(`${f}:${i + 1} ${m[0]}`);
      });
    }
    expect(hits).toEqual([]);
    expect(read('public/manifest.json')).not.toMatch(CLAIM);
  });

  it('the price list names no Hz, seal, page count that is wrong, or thing that does not exist', () => {
    for (const p of getAllBillingPlans().filter((x) => !NOT_ON_SALE.has(x.sku))) {
      const words = JSON.stringify([p.badge, p.title, p.subtitle, p.features]);
      expect(words, p.sku).not.toMatch(/\d\s?Hz|29-Page|29p|२९-पृष्ठ|୨୯-ପୃଷ୍ଠା|Holoscan|X-Ray|Prescription|Diploma|Verified/i);
    }
    expect(read('src/components/commerce/AccountVaultModal.tsx')).toContain('!NOT_ON_SALE.has(p.sku)');
  });
});

describe('Nothing opens without a payment in a built app', () => {
  it('only the developer machine and the tests may', () => {
    expect(testPurchasesAllowed({ DEV: false, MODE: 'production' })).toBe(false);
    expect(testPurchasesAllowed({})).toBe(false);
    expect(testPurchasesAllowed({ DEV: true, MODE: 'development' })).toBe(true);
    expect(testPurchasesAllowed({ DEV: false, MODE: 'test' })).toBe(true);
  });
  it('a built app without a shop refuses and says that no money was taken', async () => {
    const res = await executeCheckout({ plan: getAllBillingPlans()[0], currency: 'INR', userId: 'u' }, false);
    expect(res.success).toBe(false);
    expect(res.message).toContain('No money was taken');
  });
});

describe('Privacy policy holds what Google Play asks for', () => {
  const page = read('public/privacy-policy.html');
  it('is named so, tells who made the app, how to reach them, how long and how safely data is kept', () => {
    expect(page).toContain('<title>Privacy Policy');
    expect(page).toContain('App and developer:');
    expect(page).toContain('Privacy contact:');
    expect(page).toContain('how safely and for how long');
    expect(page).toContain('encrypted connection');
  });
  it('has a place of its own for deleting data, which a form can link to', () => {
    expect(page).toContain('<h2 id="delete">');
    expect(page).toContain('there is no account to delete');
  });
  it('names the backup that Android itself makes, as long as the app allows it', () => {
    if (read('setup_android.cjs').includes('android:allowBackup="true"')) expect(page).toContain("Android's own phone backup");
  });
  it('every link inside the page leads somewhere, and the chapters are counted right', () => {
    for (const m of page.matchAll(/href="#([a-z]+)"/g)) expect(page).toContain(`id="${m[1]}"`);
    const nums = [...page.matchAll(/<h2[^>]*>(\d+)\./g)].map((m) => Number(m[1]));
    expect(nums).toEqual(nums.map((_, i) => i + 1));
  });
});
