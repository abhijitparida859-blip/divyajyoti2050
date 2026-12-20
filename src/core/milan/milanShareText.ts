// The message that goes with the Kundali Milan PDF: names, gun, verdict, Mangal and Nadi, and the
// pandit's name and number when the pandit put them on the PDF. Birth details are never written here.
import { APP_PLAY_STORE_URL } from '../appLinks';
import { brandName } from '../commerce/acharyaBrand';
import type { AcharyaBranding } from '../commerce/entitlementService';

type Lang = 'or' | 'hi' | 'en';
export type DoshaWord = 'none' | 'yes' | 'cancelled' | 'unsure';

export interface MilanShareFacts {
  groom: string;
  bride: string;
  gun: string;
  outOf: string;
  /** Empty when the birth time is not known and the gun is a range. */
  verdict: string;
  mangal: DoshaWord;
  nadi: DoshaWord;
  brand: AcharyaBranding | null;
}

export function milanShareText(lang: Lang, f: MilanShareFacts): string {
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
  const dosha = (d: DoshaWord) =>
    d === 'none'
      ? L('ନାହିଁ', 'नहीं है', 'none')
      : d === 'yes'
        ? L('ଅଛି', 'है', 'present')
        : d === 'cancelled'
          ? L('ଅଛି, କିନ୍ତୁ ପରିହାର ହୋଇଛି', 'है, पर परिहार हो गया', 'present, but cancelled')
          : L('ଜନ୍ମ ସମୟ ବିନା ନିଶ୍ଚିତ ନୁହେଁ', 'जन्म समय के बिना पक्का नहीं', 'not sure without the birth time');
  const lines = [
    `🙏 ${L('କୁଣ୍ଡଳୀ ମେଳକ', 'कुंडली मिलान', 'Kundali Milan')}`,
    `${f.groom} ♡ ${f.bride}`,
    '',
    `${L('ଗୁଣ', 'गुण', 'Gun')}: ${f.gun} / ${f.outOf}${f.verdict ? ` (${f.verdict})` : ''}`,
    `${L('ମଙ୍ଗଳ ଦୋଷ', 'मंगल दोष', 'Manglik dosha')}: ${dosha(f.mangal)}`,
    `${L('ନାଡ଼ି ଦୋଷ', 'नाड़ी दोष', 'Nadi dosha')}: ${dosha(f.nadi)}`,
    L('ପୂରା ବିବରଣୀ PDF ରେ ଅଛି।', 'पूरा विवरण PDF में है।', 'The full details are in the PDF.'),
  ];
  const name = f.brand ? brandName(f.brand) : '';
  if (name) {
    lines.push('', name);
    if (f.brand!.phone.trim()) lines.push(`${L('ଫୋନ୍', 'फ़ोन', 'Phone')}: ${f.brand!.phone.trim()}`);
  }
  lines.push('', `${L('ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍', 'दिव्यज्योति ऐप', 'DivyaJyoti app')}: ${APP_PLAY_STORE_URL}`);
  return lines.join('\n');
}
