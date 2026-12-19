import { describe, expect, it } from 'vitest';
import { generateQrMatrix, resolveSmartQrTarget } from '../core/qr/offlineQrGenerator';
import { APP_PLAY_STORE_URL } from '../core/appLinks';
import { venueMapUrl, type VivahInvite } from '../core/wedding/vivahInvite';
import { readQr } from './fixtures/qrReader';

const back = (text: string) => readQr(generateQrMatrix(text)).text;

describe('QR codes read back as the text they were made from', () => {
  it('the app link', () => {
    expect(back(APP_PLAY_STORE_URL)).toBe(APP_PLAY_STORE_URL);
  });

  it('what a shop types: phone, UPI id, website', () => {
    for (const [link, phone] of [['', '+91 98765 43210'], ['shop.name@okicici', ''], ['www.example.in/menu', '']]) {
      const target = resolveSmartQrTarget(link, phone);
      expect(target).not.toBe('');
      expect(back(target)).toBe(target);
    }
  });

  it('every length up to 500 letters', () => {
    const long = 'https://example.in/' + 'abcdefghij-klmnopq_rstuvwxyz~'.repeat(20);
    for (let n = 20; n <= 500; n += 7) expect(back(long.slice(0, n)), `${n} letters`).toBe(long.slice(0, n));
  });

  it('the wedding map of a long Odia, Hindi and English address is whole', () => {
    const places: [string, string][] = [
      ['ଶ୍ରୀ ଜଗନ୍ନାଥ କଲ୍ୟାଣ ମଣ୍ଡପ', 'ବଡ଼ଦାଣ୍ଡ, ମାର୍କଣ୍ଡେଶ୍ୱର ସାହି, ପୁରୀ, ଓଡ଼ିଶା ୭୫୨୦୦୧'],
      ['राजमहल गार्डन मैरिज हॉल', 'स्टेशन रोड, सिविल लाइंस के पास, गोरखपुर, उत्तर प्रदेश 273001'],
      ['Shree Krishna Convention Centre and Gardens', 'Plot 214, Old Station Road, near the District Court, Jagatsinghpur, Odisha 754103'],
    ];
    for (const [venue, address] of places) {
      const url = venueMapUrl({ venue, address } as VivahInvite);
      const read = back(url);
      expect(read).toBe(url);
      expect(decodeURIComponent(read)).toContain(address);
    }
  });

  it('the longest address keeps the hall, the town and the PIN, in whole words', () => {
    const venue = 'ଶ୍ରୀ ଜଗନ୍ନାଥ କଲ୍ୟାଣ ମଣ୍ଡପ';
    const address = `${'ମାର୍କଣ୍ଡେଶ୍ୱର ସାହି '.repeat(12).slice(0, 140).trim()} ପୁରୀ ୭୫୨୦୦୧`;
    const url = venueMapUrl({ venue, address } as VivahInvite);
    const read = decodeURIComponent(back(url));
    expect(read).toContain(venue);
    expect(read.endsWith('ପୁରୀ ୭୫୨୦୦୧')).toBe(true);
  });

  it('a text too long for any code gives no code, not a shortened one', () => {
    expect(generateQrMatrix('https://example.in/' + 'a'.repeat(2000))).toEqual([]);
  });
});
