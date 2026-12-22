/**
 * The Sankalpa sentence, written once in Sanskrit and shown in three scripts, so the words are the same
 * in Odia, Devanagari and Latin letters. Every name of time stands in the case the sentence needs
 * ("त्रयोदश्यां तिथौ", "मङ्गलवासरे"), and the Sun and the Moon are named with their own signs.
 */

export interface SankalpaParts {
  /** Place after "भारतवर्षे", already in Sanskrit; may hold the tokens {STATE} and {CITY}. */
  place: string;
  vikram: number;
  shaka: number;
  kali: number;
  /** Devanagari name of the Samvatsara, when the state's Panchang shows one. */
  samvatsara?: string;
  uttarayana: boolean;
  /** rituInfo.hi of the day. */
  rituHi: string;
  /** Odia solar date (Odisha only): month index 0 = Baisakha and the day. */
  solar?: { month: number; day: number };
  /** Month id as shown for this state's reckoning. */
  lunarMonthId: string;
  adhika: boolean;
  isShukla: boolean;
  tithiNumber: number;
  vaara: string;
  nakshatraHi: string;
  yogaHi: string;
  karanaHi: string;
  /** 0 = Mesha. */
  sunRashi: number;
  moonRashi: number;
  purpose: SankalpaPurpose | null;
}
/** The puja kits of the Puja guide name their own deity. */
export type KitPurpose = 'ganesh_chaturthi' | 'lakshmi_diwali' | 'durga_navaratri' | 'shivaratri_rudra' | 'satyanarayana_puja';
export type SankalpaPurpose = 'daily_puja' | 'vrata' | 'gruha_shanti' | 'dana_dharma' | 'karya_siddhi' | KitPurpose;

const TITHI_LOC = [
  'प्रतिपदि', 'द्वितीयायां', 'तृतीयायां', 'चतुर्थ्यां', 'पञ्चम्यां', 'षष्ठ्यां', 'सप्तम्यां', 'अष्टम्यां',
  'नवम्यां', 'दशम्यां', 'एकादश्यां', 'द्वादश्यां', 'त्रयोदश्यां', 'चतुर्दश्यां',
];
const RASHI = ['मेष', 'वृषभ', 'मिथुन', 'कर्कट', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनू', 'मकर', 'कुम्भ', 'मीन'];
const MONTH: Record<string, string> = {
  baisakha: 'वैशाख', jyestha: 'ज्येष्ठ', asadha: 'आषाढ', sravana: 'श्रावण', bhadraba: 'भाद्रपद', aswina: 'आश्विन',
  kartika: 'कार्तिक', margasira: 'मार्गशीर्ष', pausha: 'पौष', magha: 'माघ', phalguna: 'फाल्गुन', chaitra: 'चैत्र',
};
const SOLAR_ORDER = ['baisakha', 'jyestha', 'asadha', 'sravana', 'bhadraba', 'aswina', 'kartika', 'margasira', 'pausha', 'magha', 'phalguna', 'chaitra'];
const VAARA: Record<string, string> = {
  Ravivara: 'रवि', Somavara: 'सोम', Mangalavara: 'मङ्गल', Budhavara: 'बुध', Guruvara: 'गुरु', Shukravara: 'शुक्र', Shanivara: 'शनि',
};
const RITU: Array<[RegExp, string]> = [
  [/ग्रीष्म/, 'ग्रीष्म'], [/वर्षा/, 'वर्षा'], [/शरद/, 'शरद्'], [/हेम/, 'हेमन्त'], [/शीत|शिशिर/, 'शिशिर'],
];
const PURPOSE: Record<SankalpaPurpose, string> = {
  daily_puja: 'नित्य|पूजा|कर्म',
  vrata: 'व्रतोपवास|कर्म',
  gruha_shanti: 'गृह|शान्ति|कर्म',
  dana_dharma: 'दान|धर्म|कर्म',
  karya_siddhi: 'सर्वकार्य|सिद्ध्यर्थं पूजा|कर्म',
  ganesh_chaturthi: 'श्री|सिद्धिविनायक|महागणपति|पूजनं',
  lakshmi_diwali: 'श्री|गणपति|पूजन|पूर्वकं श्री|महालक्ष्मी|पूजनं',
  durga_navaratri: 'श्री|जगदम्बा|दुर्गा|पूजनं',
  shivaratri_rudra: 'श्री|साम्ब|सदाशिव|पूजनं',
  satyanarayana_puja: 'श्री|सत्यनारायण|व्रत|पूजनं',
};
/** The Hindi spelling of a name with its Sanskrit class nasal. */
const sanskritName = (hi: string) => hi.replace(/\s*\(.*\)\s*/g, '').replace(/पूर्वाफाल्गुनी/, 'पूर्वफल्गुनी').replace(/उत्तराफाल्गुनी/, 'उत्तरफल्गुनी').trim();

/**
 * The sentence in Devanagari with the tokens {STATE} {CITY} {GOTRA} {NAME} {PURPOSE} still in it.
 * "|" marks a joint inside a long word: a hyphen in Latin letters, nothing in the Indian scripts (`joinWords`).
 */
export function sankalpaSanskrit(p: SankalpaParts): string {
  const key = p.tithiNumber === 30 ? 'अमावास्यायां' : p.tithiNumber === 15 ? 'पूर्णिमायां' : TITHI_LOC[(p.tithiNumber - 1) % 15];
  const ritu = RITU.find(([re]) => re.test(p.rituHi))?.[1] ?? 'वसन्त';
  const month = `${p.adhika ? 'अधिक-' : ''}${MONTH[p.lunarMonthId] ?? MONTH.chaitra}`;
  const time = [
    `विक्रमाब्दे ${p.vikram}`,
    `शकाब्दे ${p.shaka}`,
    `कल्यब्दे ${p.kali}`,
    ...(p.samvatsara ? [`${sanskritName(p.samvatsara)}-नाम-संवत्सरे`] : []),
    p.uttarayana ? 'उत्तरायणे' : 'दक्षिणायने',
    `${ritu}-ऋतौ`,
    ...(p.solar ? [`सौर-${MONTH[SOLAR_ORDER[p.solar.month]]}|मासस्य ${p.solar.day} दिवसे`] : []),
    `${month}|मासे`,
    p.isShukla ? 'शुक्ल|पक्षे' : 'कृष्ण|पक्षे',
    `${key} तिथौ`,
    `${VAARA[p.vaara] ?? VAARA.Ravivara}|वासरे`,
    `${sanskritName(p.nakshatraHi)}-नक्षत्रे`,
    `${sanskritName(p.yogaHi)}-योगे`,
    `${sanskritName(p.karanaHi)}-करणे`,
    `${RASHI[p.moonRashi]}|राशि|स्थिते चन्द्रे`,
    `${RASHI[p.sunRashi]}|राशि|स्थिते सूर्ये`,
  ];
  return [
    'ॐ विष्णुर्|विष्णुर्|विष्णुः।',
    'श्रीमद्|भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य अद्य श्री|ब्रह्मणो द्वितीय|परार्धे श्री|श्वेतवाराह|कल्पे वैवस्वत|मन्वन्तरे अष्टाविंशतितमे कलियुगे कलि|प्रथम|चरणे',
    `जम्बूद्वीपे भरतखण्डे भारतवर्षे ${p.place},`,
    `${time.join(', ')},`,
    'शेषेषु ग्रहेषु यथायथं राशि|स्थान|स्थितेषु सत्सु,',
    // "नाम" stays the same for a man and a woman
    '{GOTRA}-गोत्रे {NAME} नाम अहम्,',
    `ममोपात्त|समस्त|दुरित|क्षय|पूर्वकम् आयुरारोग्यैश्वर्याभिवृद्ध्यर्थं श्री|परमेश्वर|प्रीत्यर्थं ${p.purpose ? PURPOSE[p.purpose] : '{PURPOSE}-निमित्तं कर्म'} करिष्ये।`,
    'ॐ तत्|सत्।',
  ].join(' ');
}

/** The sentence as it is printed in Devanagari. */
export const joinWords = (text: string) => text.replace(/\|/g, '');

const cp = (c: string) => c.charCodeAt(0);
const isDeva = (c: string | undefined) => !!c && cp(c) >= 0x0900 && cp(c) <= 0x0963;

/** Sanskrit in Odia letters, with the spellings Odia readers use (ବ / ୱ, ଯ / ୟ, ଲ / ଳ, ର୍ତ୍ତ, ର୍ଦ୍ଧ). */
export function sanskritToOdia(text: string): string {
  const s = joinWords(text).replace(/ॐ/g, '\u0001');
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    const prev = s[i - 1];
    const joined = prev === '्';
    const afterRa = joined && s[i - 2] === 'र';
    const first = !isDeva(prev);
    if (c === '\u0001') out += 'ଓଁ';
    else if (c === '।' || c === '॥') out += c;
    else if (c === 'व') out += joined && !afterRa ? 'ୱ' : 'ବ';
    else if (c === 'य') out += afterRa ? 'ଯ୍ୟ' : first ? 'ଯ' : 'ୟ';
    else if (c === 'ल') out += first || joined || (s[i + 1] === '्' && s[i + 2] !== 'प') ? 'ଲ' : 'ଳ';
    else if ((cp(c) >= 0x0901 && cp(c) <= 0x094d) || (cp(c) >= 0x0966 && cp(c) <= 0x096f)) out += String.fromCharCode(cp(c) + 0x200);
    else out += c;
  }
  return out
    .replace(/ର୍ତ(?!୍)/g, 'ର୍ତ୍ତ')
    .replace(/ର୍ଧ/g, 'ର୍ଦ୍ଧ')
    .replace(/ୟୁଗ/g, 'ଯୁଗ')
    .replace(/ୟଥ/g, 'ଯଥ')
    .replace(/ଆଷାଢ(?!଼)/g, 'ଆଷାଢ଼');
}

const CONS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
};
const VOWEL: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au' };
const SIGN: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' };

/** Sanskrit in plain Latin letters (every written vowel is said, so no letter is dropped). */
export function sanskritToLatin(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '|') out += '-';
    else if (c === 'ॐ') out += 'om';
    else if (CONS[c]) out += CONS[c] + (next === '्' || (next && SIGN[next]) ? '' : 'a');
    else if (VOWEL[c]) out += VOWEL[c];
    else if (SIGN[c]) out += SIGN[c];
    else if (c === '्') continue;
    else if (c === 'ं') out += 'm';
    else if (c === 'ः') out += 'h';
    else if (c === '।') out += '.';
    else if (cp(c) >= 0x0966 && cp(c) <= 0x096f) out += String(cp(c) - 0x0966);
    else out += c;
  }
  return out.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}
