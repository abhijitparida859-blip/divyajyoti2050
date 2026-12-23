import type { VedicYoga } from '../../types/jataka';

/**
 * The yogas the engine looks for, each with its rule in one line. The book lists
 * those a chart does NOT have, so the reader sees what was looked at. The rules are
 * the ones of `advanced_yogas_engine.ts` and `kundali_engine.ts`: change them together.
 */
type Tri = { or: string; hi: string; en: string };

const MAHAPURUSHA: { id: string; name: Tri }[] = [
  { id: 'ruchaka', name: { or: 'ରୁଚକ (ମଙ୍ଗଳ)', hi: 'रुचक (मंगल)', en: 'Ruchaka (Mars)' } },
  { id: 'bhadra', name: { or: 'ଭଦ୍ର (ବୁଧ)', hi: 'भद्र (बुध)', en: 'Bhadra (Mercury)' } },
  { id: 'hamsa', name: { or: 'ହଂସ (ଗୁରୁ)', hi: 'हंस (गुरु)', en: 'Hamsa (Jupiter)' } },
  { id: 'malavya', name: { or: 'ମାଲବ୍ୟ (ଶୁକ୍ର)', hi: 'मालव्य (शुक्र)', en: 'Malavya (Venus)' } },
  { id: 'shasha', name: { or: 'ଶଶ (ଶନି)', hi: 'शश (शनि)', en: 'Shasha (Saturn)' } },
];

const OTHERS: { ids: string[]; name: Tri; rule: Tri }[] = [
  {
    ids: ['gaja_kesari'],
    name: { or: 'ଗଜକେଶରୀ', hi: 'गजकेसरी', en: 'Gaja Kesari' },
    rule: { or: 'ଚନ୍ଦ୍ରଙ୍କଠାରୁ 1, 4, 7 ବା 10 ସ୍ଥାନରେ ଗୁରୁ', hi: 'चंद्र से 1, 4, 7 या 10 स्थान में गुरु', en: 'Jupiter 1st, 4th, 7th or 10th from the Moon' },
  },
  {
    ids: ['budhaditya'],
    name: { or: 'ବୁଧାଦିତ୍ୟ', hi: 'बुधादित्य', en: 'Budhaditya' },
    rule: { or: 'ସୂର୍ଯ୍ୟ ଓ ବୁଧ ଗୋଟିଏ ଭାବରେ', hi: 'सूर्य और बुध एक ही भाव में', en: 'The Sun and Mercury in one house' },
  },
  {
    ids: ['chandra_mangala'],
    name: { or: 'ଚନ୍ଦ୍ର-ମଙ୍ଗଳ', hi: 'चंद्र-मंगल', en: 'Chandra-Mangala' },
    rule: { or: 'ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳ ଗୋଟିଏ ଭାବରେ', hi: 'चंद्र और मंगल एक ही भाव में', en: 'The Moon and Mars in one house' },
  },
  {
    ids: ['vipareeta_rajayoga'],
    name: { or: 'ବିପରୀତ ରାଜଯୋଗ', hi: 'विपरीत राजयोग', en: 'Vipareeta Rajayoga' },
    rule: { or: '6, 8 ବା 12 ଭାବର ସ୍ୱାମୀ ଏହି ତିନି ଭାବରୁ ଗୋଟିଏରେ', hi: '6, 8 या 12 भाव का स्वामी इन्हीं तीन भावों में से एक में', en: 'A lord of the 6th, 8th or 12th in one of these houses' },
  },
  {
    ids: ['amala_yoga'],
    name: { or: 'ଅମଳା', hi: 'अमला', en: 'Amala' },
    rule: { or: 'ଲଗ୍ନ ବା ଚନ୍ଦ୍ରଠାରୁ ଦଶମରେ ବୁଧ, ଗୁରୁ ବା ଶୁକ୍ର', hi: 'लग्न या चंद्र से दशम में बुध, गुरु या शुक्र', en: 'Mercury, Jupiter or Venus 10th from the Lagna or the Moon' },
  },
  {
    ids: ['dharma_karmadhipati'],
    name: { or: 'ଧର୍ମ-କର୍ମାଧିପତି', hi: 'धर्म-कर्माधिपति', en: 'Dharma-Karmadhipati' },
    rule: { or: 'ନବମେଶ ଓ ଦଶମେଶ ସାଙ୍ଗରେ, ବା ପରସ୍ପରର ରାଶିରେ', hi: 'नवमेश और दशमेश साथ, या एक-दूसरे की राशि में', en: "Lords of the 9th and 10th together, or in each other's sign" },
  },
  {
    ids: ['kemadruma_bhanga', 'kemadruma_dosha'],
    name: { or: 'କେମଦ୍ରୁମ', hi: 'केमद्रुम', en: 'Kemadruma' },
    rule: { or: 'ଚନ୍ଦ୍ରଙ୍କଠାରୁ 2 ଓ 12 ସ୍ଥାନ ଖାଲି (ସୂର୍ଯ୍ୟ, ରାହୁ, କେତୁ ଗଣାଯାଆନ୍ତି ନାହିଁ)', hi: 'चंद्र से 2 और 12 स्थान खाली (सूर्य, राहु, केतु नहीं गिनते)', en: '2nd and 12th from the Moon empty (Sun, Rahu, Ketu not counted)' },
  },
  {
    ids: ['grahan_dosha'],
    name: { or: 'ଗ୍ରହଣ', hi: 'ग्रहण', en: 'Grahan' },
    rule: { or: 'ସୂର୍ଯ୍ୟ ବା ଚନ୍ଦ୍ର ରାହୁ ବା କେତୁଙ୍କ 14 ଅଂଶ ଭିତରେ', hi: 'सूर्य या चंद्र राहु या केतु से 14 अंश के भीतर', en: 'The Sun or Moon within 14 degrees of Rahu or Ketu' },
  },
  {
    ids: ['guru_chandal'],
    name: { or: 'ଗୁରୁ-ଚାଣ୍ଡାଳ', hi: 'गुरु-चांडाल', en: 'Guru-Chandal' },
    rule: { or: 'ଗୁରୁ ଓ ରାହୁ ଗୋଟିଏ ଭାବରେ', hi: 'गुरु और राहु एक ही भाव में', en: 'Jupiter and Rahu in one house' },
  },
];

/** The yogas that were looked for and are not in this chart, with the rule of each. */
export function yogasNotFormed(yogas: Pick<VedicYoga, 'id'>[], lang: 'or' | 'hi' | 'en'): { name: string; rule: string }[] {
  const has = new Set(yogas.map((y) => y.id));
  const great = MAHAPURUSHA.filter((m) => !has.has(m.id)).map((m) => m.name[lang]).join(', ');
  const rows = OTHERS.filter((o) => !o.ids.some((id) => has.has(id))).map((o) => ({ name: o.name[lang], rule: o.rule[lang] }));
  if (great) {
    rows.unshift({
      name: great,
      rule: {
        or: 'ସେହି ଗ୍ରହ 1, 4, 7 ବା 10 ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚରେ',
        hi: 'वही ग्रह 1, 4, 7 या 10 भाव में स्वराशि, मूलत्रिकोण या उच्च में',
        en: 'That planet in house 1, 4, 7 or 10 in its own, Moolatrikona or exalted sign',
      }[lang],
    });
  }
  return rows;
}
