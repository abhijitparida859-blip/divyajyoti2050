import { PlanetName, PlanetPosition, ZodiacSign } from '../../types/jataka';

export type JatakaLang = 'en' | 'hi' | 'or';

export const SIGN_NAMES_TRILINGUAL: Record<ZodiacSign, { en: string; hi: string; or: string }> = {
  Mesha:     { en: 'Aries (Mesha)',       hi: 'मेष राशि',     or: 'ମେଷ ରାଶି' },
  Vrishabha: { en: 'Taurus (Vrishabha)',  hi: 'वृषभ राशि',    or: 'ବୃଷ ରାଶି' },
  Mithuna:   { en: 'Gemini (Mithuna)',    hi: 'मिथुन राशि',   or: 'ମିଥୁନ ରାଶି' },
  Karka:     { en: 'Cancer (Karka)',      hi: 'कर्क राशि',    or: 'କର୍କଟ ରାଶି' },
  Simha:     { en: 'Leo (Simha)',         hi: 'सिंह राशि',    or: 'ସିଂହ ରାଶି' },
  Kanya:     { en: 'Virgo (Kanya)',       hi: 'कन्या राशि',   or: 'କନ୍ୟା ରାଶି' },
  Tula:      { en: 'Libra (Tula)',        hi: 'तुला राशि',    or: 'ତୁଳା ରାଶି' },
  Vrischika: { en: 'Scorpio (Vrischika)', hi: 'वृश्चिक राशि', or: 'ବିଛା ରାଶି' },
  Dhanu:     { en: 'Sagittarius (Dhanu)', hi: 'धनु राशि',     or: 'ଧନୁ ରାଶି' },
  Makara:    { en: 'Capricorn (Makara)',  hi: 'मकर राशि',    or: 'ମକର ରାଶି' },
  Kumbha:    { en: 'Aquarius (Kumbha)',   hi: 'कुम्भ राशि',   or: 'କୁମ୍ଭ ରାଶି' },
  Meena:     { en: 'Pisces (Meena)',      hi: 'मीन राशि',    or: 'ମୀନ ରାଶି' }
};

export const SIGN_LORDS_BY_INDEX: PlanetName[] = [
  'Mangala', 'Shukra', 'Budha', 'Chandra',
  'Surya',   'Budha',  'Shukra', 'Mangala',
  'Guru',    'Shani',  'Shani',  'Guru'
];

export const PLANET_NAMES_TRILINGUAL: Record<PlanetName, { en: string; hi: string; or: string }> = {
  Surya:   { en: 'Sun (Surya)',     hi: 'सूर्य',   or: 'ସୂର୍ଯ୍ୟ' },
  Chandra: { en: 'Moon (Chandra)',  hi: 'चन्द्र',  or: 'ଚନ୍ଦ୍ର' },
  Mangala: { en: 'Mars (Mangala)',  hi: 'मंगल',   or: 'ମଙ୍ଗଳ' },
  Budha:   { en: 'Mercury (Budha)', hi: 'बुध',    or: 'ବୁଧ' },
  Guru:    { en: 'Jupiter (Guru)',  hi: 'बृहस्पति', or: 'ଗୁରୁ' },
  Shukra:  { en: 'Venus (Shukra)',  hi: 'शुक्र',   or: 'ଶୁକ୍ର' },
  Shani:   { en: 'Saturn (Shani)',  hi: 'शनि',    or: 'ଶନି' },
  Rahu:    { en: 'Rahu',            hi: 'राहु',    or: 'ରାହୁ' },
  Ketu:    { en: 'Ketu',            hi: 'केतु',    or: 'କେତୁ' }
};

export const NAKSHATRA_NAMES_TRILINGUAL: { en: string; hi: string; or: string }[] = [
  { en: 'Ashwini',            hi: 'अश्विनी',       or: 'ଅଶ୍ୱିନୀ' },
  { en: 'Bharani',            hi: 'भरणी',         or: 'ଭରଣୀ' },
  { en: 'Krittika',           hi: 'कृत्तिका',      or: 'କୃତ୍ତିକା' },
  { en: 'Rohini',             hi: 'रोहिणी',        or: 'ରୋହିଣୀ' },
  { en: 'Mrigashira',         hi: 'मृगशिरा',       or: 'ମୃଗଶିରା' },
  { en: 'Ardra',              hi: 'आर्द्रा',        or: 'ଆର୍ଦ୍ରା' },
  { en: 'Punarvasu',          hi: 'पुनर्वसु',       or: 'ପୁନର୍ବସୁ' },
  { en: 'Pushya',             hi: 'पुष्य',         or: 'ପୁଷ୍ୟା' },
  { en: 'Ashlesha',           hi: 'अश्लेषा',       or: 'ଅଶ୍ଳେଷା' },
  { en: 'Magha',              hi: 'मघा',          or: 'ମଘା' },
  { en: 'Purva Phalguni',     hi: 'पूर्वाफाल्गुनी',  or: 'ପୂର୍ବ ଫାଲ୍ଗୁନୀ' },
  { en: 'Uttara Phalguni',    hi: 'उत्तराफाल्गुनी', or: 'ଉତ୍ତର ଫାଲ୍ଗୁନୀ' },
  { en: 'Hasta',              hi: 'हस्त',          or: 'ହସ୍ତା' },
  { en: 'Chitra',             hi: 'चित्रा',        or: 'ଚିତ୍ରା' },
  { en: 'Swati',              hi: 'स्वाती',        or: 'ସ୍ୱାତୀ' },
  { en: 'Vishakha',           hi: 'विशाखा',        or: 'ବିଶାଖା' },
  { en: 'Anuradha',           hi: 'अनुराधा',       or: 'ଅନୁରାଧା' },
  { en: 'Jyeshtha',           hi: 'ज्येष्ठा',       or: 'ଜ୍ୟେଷ୍ଠା' },
  { en: 'Mula',               hi: 'मूल',          or: 'ମୂଳା' },
  { en: 'Purva Ashadha',      hi: 'पूर्वाषाढ़ा',    or: 'ପୂର୍ବାଷାଢ଼ା' },
  { en: 'Uttara Ashadha',     hi: 'उत्तराषाढ़ा',   or: 'ଉତ୍ତରାଷାଢ଼ା' },
  { en: 'Shravana',           hi: 'श्रवण',         or: 'ଶ୍ରବଣା' },
  { en: 'Dhanishta',          hi: 'धनिष्ठा',       or: 'ଧନିଷ୍ଠା' },
  { en: 'Shatabhisha',        hi: 'शतभिषा',        or: 'ଶତଭିଷା' },
  { en: 'Purva Bhadrapada',   hi: 'पूर्वभाद्रपद',   or: 'ପୂର୍ବଭାଦ୍ରପଦ' },
  { en: 'Uttara Bhadrapada',  hi: 'उत्तरभाद्रपद',  or: 'ଉତ୍ତରଭାଦ୍ରପଦ' },
  { en: 'Revati',             hi: 'रेवती',         or: 'ରେବତୀ' }
];

export const DIGNITY_NAMES_TRILINGUAL: Record<string, { en: string; hi: string; or: string }> = {
  Exalted:      { en: 'exalted',      hi: 'उच्च',     or: 'ଉଚ୍ଚ' },
  Moolatrikona: { en: 'moolatrikona', hi: 'मूलत्रिकोण', or: 'ମୂଳତ୍ରିକୋଣ' },
  Own:          { en: 'own sign',     hi: 'स्वगृही',   or: 'ସ୍ୱକ୍ଷେତ୍ରୀ' },
  Friendly:     { en: 'friendly',     hi: 'मित्रगृही',  or: 'ମିତ୍ରକ୍ଷେତ୍ରୀ' },
  Neutral:      { en: 'neutral',      hi: 'समगृही',   or: 'ସମକ୍ଷେତ୍ରୀ' },
  Enemy:        { en: 'inimical',     hi: 'शत्रुगृही',  or: 'ଶତ୍ରୁକ୍ଷେତ୍ରୀ' },
  Debilitated:  { en: 'debilitated',  hi: 'नीच',      or: 'ନୀଚ' }
};

export const TITHI_NAMES_TRILINGUAL: Record<string, { en: string; hi: string; or: string }> = {
  Pratipada:   { en: 'Pratipada',   hi: 'प्रतिपदा',   or: 'ପ୍ରତିପଦା' },
  Dwitiya:     { en: 'Dwitiya',     hi: 'द्वितीया',   or: 'ଦ୍ୱିତୀୟା' },
  Tritiya:     { en: 'Tritiya',     hi: 'तृतीया',     or: 'ତୃତୀୟା' },
  Chaturthi:   { en: 'Chaturthi',   hi: 'चतुर्थी',   or: 'ଚତୁର୍ଥୀ' },
  Panchami:    { en: 'Panchami',    hi: 'पञ्चमी',    or: 'ପଞ୍ଚମୀ' },
  Shashthi:    { en: 'Shashthi',    hi: 'षष्ठी',     or: 'ଷଷ୍ଠୀ' },
  Saptami:     { en: 'Saptami',     hi: 'सप्तमी',    or: 'ସପ୍ତମୀ' },
  Ashtami:     { en: 'Ashtami',     hi: 'अष्टमी',    or: 'ଅଷ୍ଟମୀ' },
  Navami:      { en: 'Navami',      hi: 'नवमी',      or: 'ନବମୀ' },
  Dashami:     { en: 'Dashami',     hi: 'दशमी',      or: 'ଦଶମୀ' },
  Ekadashi:    { en: 'Ekadashi',    hi: 'एकादशी',    or: 'ଏକାଦଶୀ' },
  Dwadashi:    { en: 'Dwadashi',    hi: 'द्वादशी',   or: 'ଦ୍ୱାଦଶୀ' },
  Trayodashi:  { en: 'Trayodashi',  hi: 'त्रयोदशी',   or: 'ତ୍ରୟୋଦଶୀ' },
  Chaturdashi: { en: 'Chaturdashi', hi: 'चतुर्दशी',   or: 'ଚତୁର୍ଦ୍ଦଶୀ' },
  Purnima:     { en: 'Purnima',     hi: 'पूर्णिमा',   or: 'ପୂର୍ଣ୍ଣିମା' },
  Amavasya:    { en: 'Amavasya',    hi: 'अमावस्या',  or: 'ଅମାବାସ୍ୟା' }
};

/**
 * Classical Brihat Parashara Hora Shastra (BPHS Ch.3) Naisargika Maitri (Natural Relationships).
 */
export const NAISARGIKA_MAITRI: Record<PlanetName, { friends: PlanetName[]; neutrals: PlanetName[]; enemies: PlanetName[] }> = {
  Surya:   { friends: ['Chandra', 'Mangala', 'Guru'],         neutrals: ['Budha'],                        enemies: ['Shukra', 'Shani', 'Rahu', 'Ketu'] },
  Chandra: { friends: ['Surya', 'Budha'],                     neutrals: ['Mangala', 'Guru', 'Shukra', 'Shani'], enemies: ['Rahu', 'Ketu'] },
  Mangala: { friends: ['Surya', 'Chandra', 'Guru'],           neutrals: ['Shukra', 'Shani'],              enemies: ['Budha', 'Rahu', 'Ketu'] },
  Budha:   { friends: ['Surya', 'Shukra'],                    neutrals: ['Mangala', 'Guru', 'Shani'],     enemies: ['Chandra'] },
  Guru:    { friends: ['Surya', 'Chandra', 'Mangala'],        neutrals: ['Shani'],                        enemies: ['Budha', 'Shukra'] },
  Shukra:  { friends: ['Budha', 'Shani', 'Rahu'],             neutrals: ['Mangala', 'Guru'],              enemies: ['Surya', 'Chandra'] },
  Shani:   { friends: ['Budha', 'Shukra', 'Rahu'],            neutrals: ['Guru'],                         enemies: ['Surya', 'Chandra', 'Mangala'] },
  Rahu:    { friends: ['Shukra', 'Shani', 'Budha'],           neutrals: ['Guru'],                         enemies: ['Surya', 'Chandra', 'Mangala'] },
  Ketu:    { friends: ['Mangala', 'Guru', 'Shukra'],          neutrals: ['Shani', 'Budha'],               enemies: ['Surya', 'Chandra'] }
};

const EXALTED_SIGNS: Record<PlanetName, number> = {
  Surya: 0, Chandra: 1, Mangala: 9, Budha: 5, Guru: 3, Shukra: 11, Shani: 6, Rahu: 1, Ketu: 7
};

const DEBILITATED_SIGNS: Record<PlanetName, number> = {
  Surya: 6, Chandra: 7, Mangala: 3, Budha: 11, Guru: 9, Shukra: 5, Shani: 0, Rahu: 7, Ketu: 1
};

const OWN_SIGNS: Record<PlanetName, number[]> = {
  Surya: [4], Chandra: [3], Mangala: [0, 7], Budha: [2, 5],
  Guru: [8, 11], Shukra: [1, 6], Shani: [9, 10], Rahu: [10], Ketu: [7]
};

/**
 * Evaluates classical Parashari dignity of a planet in any Rashi or Varga sign (0..11).
 * Optionally uses `degreeInSign` for Moolatrikona distinction in D1 Rashi.
 */
export function evaluatePlanetSignDignity(
  planet: PlanetName,
  signIndex: number,
  degreeInSign?: number
): PlanetPosition['dignity'] {
  const normIdx = ((signIndex % 12) + 12) % 12;

  if (EXALTED_SIGNS[planet] === normIdx) {
    // Mercury in Virgo: 0-15 Exalted, 15-20 Moolatrikona, 20-30 Own (BPHS Ch. 3)
    if (planet === 'Budha' && degreeInSign !== undefined && degreeInSign > 15) {
      return degreeInSign <= 20 ? 'Moolatrikona' : 'Own';
    }
    // Moon in Taurus: 0-3 Exalted, 3-30 Moolatrikona (BPHS Ch. 3)
    if (planet === 'Chandra' && degreeInSign !== undefined && degreeInSign > 3) {
      return 'Moolatrikona';
    }
    return 'Exalted';
  }
  if (DEBILITATED_SIGNS[planet] === normIdx) {
    return 'Debilitated';
  }

  // Check Moolatrikona spans in D1 when degreeInSign is provided
  if (degreeInSign !== undefined) {
    if (planet === 'Surya' && normIdx === 4 && degreeInSign <= 20) return 'Moolatrikona';
    if (planet === 'Mangala' && normIdx === 0 && degreeInSign <= 12) return 'Moolatrikona';
    if (planet === 'Guru' && normIdx === 8 && degreeInSign <= 10) return 'Moolatrikona';
    if (planet === 'Shukra' && normIdx === 6 && degreeInSign <= 15) return 'Moolatrikona';
    if (planet === 'Shani' && normIdx === 10 && degreeInSign <= 20) return 'Moolatrikona';
  }

  if (OWN_SIGNS[planet].includes(normIdx)) {
    return 'Own';
  }

  const signLord = SIGN_LORDS_BY_INDEX[normIdx];
  if (signLord === planet) return 'Own';

  const maitri = NAISARGIKA_MAITRI[planet];
  if (maitri.friends.includes(signLord)) return 'Friendly';
  if (maitri.enemies.includes(signLord)) return 'Enemy';
  return 'Neutral';
}

export function getLocalizedPlanet(planet: PlanetName, lang: JatakaLang): string {
  return (PLANET_NAMES_TRILINGUAL[planet] || { en: planet, hi: planet, or: planet })[lang];
}

export function getLocalizedSign(sign: ZodiacSign, lang: JatakaLang): string {
  return (SIGN_NAMES_TRILINGUAL[sign] || { en: sign, hi: sign, or: sign })[lang];
}

/**
 * Formats any ecliptic degree (0..360 or sign-relative 0..30) into exact sign-relative DMS
 * without ever overflowing to 60" or 60'.
 */
export function formatSignDMS(
  degree: number,
  includeSeconds: boolean = false,
  formatNumber?: (val: number | string) => string
): string {
  const fmt = formatNumber ?? ((v: number | string) => String(v));
  const degInSign = ((degree % 30) + 30) % 30;
  let totalSec = Math.round(degInSign * 3600);
  if (totalSec >= 30 * 3600) totalSec = 30 * 3600 - 1;
  const d = Math.floor(totalSec / 3600);
  const rem = totalSec % 3600;
  const m = Math.floor(rem / 60);
  const s = rem % 60;
  const dStr = fmt(String(d).padStart(2, '0'));
  const mStr = fmt(String(m).padStart(2, '0'));
  if (!includeSeconds) {
    return `${dStr}° ${mStr}'`;
  }
  const sStr = fmt(String(s).padStart(2, '0'));
  return `${dStr}° ${mStr}' ${sStr}"`;
}

/**
 * Returns grammatically accurate ordinal for houses 1..12 across English, Hindi, and Odia.
 */
export function formatHouseOrdinal(house: number, lang: JatakaLang): string {
  const h = Math.max(1, Math.min(12, Math.round(house)));
  if (lang === 'en') {
    if (h === 1) return '1st';
    if (h === 2) return '2nd';
    if (h === 3) return '3rd';
    return `${h}th`;
  }
  if (lang === 'hi') {
    const hiOrd: Record<number, string> = {
      1: 'प्रथम (1)', 2: 'द्वितीय (2)', 3: 'तृतीय (3)', 4: 'चतुर्थ (4)',
      5: 'पंचम (5)', 6: 'षष्ठ (6)', 7: 'सप्तम (7)', 8: 'अष्टम (8)',
      9: 'नवम (9)', 10: 'दशम (10)', 11: 'एकादश (11)', 12: 'द्वादश (12)'
    };
    return hiOrd[h] || `${h}वां`;
  }
  const orOrd: Record<number, string> = {
    1: '୧ମ', 2: '୨ୟ', 3: '୩ୟ', 4: '୪ର୍ଥ', 5: '୫ମ', 6: '୬ଷ୍ଠ',
    7: '୭ମ', 8: '୮ମ', 9: '୯ମ', 10: '୧୦ମ', 11: '୧୧ଶ', 12: '୧୨ଶ'
  };
  return orOrd[h] || `${h}ମ`;
}

/**
 * Formats geographic coordinates with true N/S and E/W hemisphere markers.
 */
export function formatLatLonHemisphere(
  lat: number,
  lon: number,
  decimals: number = 4,
  formatNumber?: (val: number | string) => string
): string {
  const fmt = formatNumber ?? ((v: number | string) => String(v));
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${fmt(Math.abs(lat).toFixed(decimals))}°${latDir}, ${fmt(Math.abs(lon).toFixed(decimals))}°${lonDir}`;
}

/**
 * Unambiguous short planet codes for charts, wheels, and 3D sprites.
 * Prevents collisions like Shukra/Shani both shortening to "Sh".
 */
export const PLANET_SHORT_CODES: Record<PlanetName, { en: string; hi: string; or: string }> = {
  Surya:   { en: 'Su', hi: 'सू', or: 'ସୂ' },
  Chandra: { en: 'Mo', hi: 'चं', or: 'ଚ' },
  Mangala: { en: 'Ma', hi: 'मं', or: 'ମ' },
  Budha:   { en: 'Me', hi: 'बु', or: 'ବୁ' },
  Guru:    { en: 'Ju', hi: 'गु', or: 'ଗୁ' },
  Shukra:  { en: 'Ve', hi: 'शु', or: 'ଶୁ' },
  Shani:   { en: 'Sa', hi: 'श',  or: 'ଶ' },
  Rahu:    { en: 'Ra', hi: 'रा', or: 'ରା' },
  Ketu:    { en: 'Ke', hi: 'के', or: 'କେ' },
};

export function getPlanetShortCode(planet: PlanetName, lang: JatakaLang): string {
  return (PLANET_SHORT_CODES[planet] || { en: planet.slice(0, 2), hi: planet.slice(0, 2), or: planet.slice(0, 2) })[lang];
}

const MONTHS_SHORT: Record<'en' | 'hi' | 'or', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେ', 'ମଇ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
};
/** "2026-12-22" as a person writes it: "22 Dec 2026". Digits stay Arabic: wrap in formatNumber on screen. */
export function dateText(iso: string, lang: 'en' | 'hi' | 'or'): string {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso);
  if (!m) return iso;
  const month = MONTHS_SHORT[lang][Number(m[2]) - 1] ?? m[2];
  return m[3] ? `${Number(m[3])} ${month} ${m[1]}` : `${month} ${m[1]}`;
}
