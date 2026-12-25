/**
 * Festival days as the government holiday lists print them, and the one line about a list with another day.
 *
 * The rule of the owner (24 Dec 2026): where the printed lists differ, a state shows the day of its own government
 * list; a festival its list does not name goes by the Government of India list; a festival no government list names
 * keeps the day of the app's own rule. The other day stands in one short line of the same festival, so that no
 * festival shows on two days.
 *
 * Read on 24 Dec 2026. Government of India: DoPT order of 16 July 2026 (closed and restricted holidays 2027) and of
 * 3 July 2025 (2026). States: the holiday orders for 2027, as printed by newspapers and holiday sites, with the
 * restricted / optional list where one was printed. No list of 2027 was found for Delhi, Madhya Pradesh, Chandigarh,
 * Ladakh and the Andamans: they go by the Government of India list.
 * For 2026 only the lists named here were read; the other states keep the app's own rule there. Odisha's list of 2026
 * says that Mahalaya, Mahastami and Diwali fall on a Sunday or a second Saturday: Mahastami is Sunday 18 October.
 *
 * Years with no list here go by rule: see TRANSIT_DAY_STATES (Makar Sankranti) and MIDNIGHT_JANMASHTAMI_STATES.
 */
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';

export type ListedFestival =
  | 'makara_sankranti' | 'thai_pongal' | 'holika_dahan' | 'holi' | 'cheti_chand' | 'rama_navami' | 'janmashtami'
  | 'mahalaya' | 'maha_saptami' | 'durga_ashtami' | 'maha_navami' | 'vijaya_dashami';

/** 'MM-DD' of each festival a list names. */
type ListedDays = Partial<Record<ListedFestival, string>>;

export const INDIA_LIST = 'India';

export const GOVERNMENT_LISTS: Record<number, Record<string, ListedDays>> = {
  2023: {
    [INDIA_LIST]: { makara_sankranti: '01-14', thai_pongal: '01-15', holika_dahan: '03-07', holi: '03-08', cheti_chand: '03-22', rama_navami: '03-30', janmashtami: '09-07', maha_navami: '10-23' },
    'Tamil Nadu': { thai_pongal: '01-15', janmashtami: '09-06', maha_navami: '10-23', vijaya_dashami: '10-24' },
  },
  2026: {
    [INDIA_LIST]: { makara_sankranti: '01-14', thai_pongal: '01-14', holika_dahan: '03-03', holi: '03-04', cheti_chand: '03-19', rama_navami: '03-26', janmashtami: '09-04', maha_saptami: '10-18', durga_ashtami: '10-19', maha_navami: '10-20', vijaya_dashami: '10-20' },
    Odisha: { makara_sankranti: '01-14', holi: '03-04', rama_navami: '03-27', janmashtami: '09-04', maha_saptami: '10-17', durga_ashtami: '10-18', maha_navami: '10-19', vijaya_dashami: '10-20' },
    'Andhra Pradesh': { makara_sankranti: '01-15', holi: '03-03', rama_navami: '03-27', janmashtami: '09-04', mahalaya: '10-10', durga_ashtami: '10-18', vijaya_dashami: '10-20' },
    Telangana: { makara_sankranti: '01-15', holi: '03-03', rama_navami: '03-27', janmashtami: '09-04', durga_ashtami: '10-18', maha_navami: '10-19', vijaya_dashami: '10-20' },
    'Tamil Nadu': { thai_pongal: '01-15', janmashtami: '09-04', maha_navami: '10-19', vijaya_dashami: '10-20' },
    Karnataka: { makara_sankranti: '01-15', maha_navami: '10-20', vijaya_dashami: '10-21' },
  },
  2027: {
    [INDIA_LIST]: { makara_sankranti: '01-14', thai_pongal: '01-15', holika_dahan: '03-22', holi: '03-23', cheti_chand: '04-07', rama_navami: '04-15', janmashtami: '08-25', maha_saptami: '10-06', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Odisha: { makara_sankranti: '01-14', holi: '03-23', rama_navami: '04-15', janmashtami: '08-24', mahalaya: '09-30', maha_saptami: '10-06', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-10' },
    'Andhra Pradesh': { makara_sankranti: '01-15', holi: '03-22', rama_navami: '04-15', janmashtami: '08-24', mahalaya: '09-29', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    'Arunachal Pradesh': { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Assam: { makara_sankranti: '01-15', janmashtami: '08-25', vijaya_dashami: '10-10' },
    Bihar: { makara_sankranti: '01-15', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Chhattisgarh: { makara_sankranti: '01-15', holi: '03-22', cheti_chand: '04-08', rama_navami: '04-15', janmashtami: '08-25', mahalaya: '09-29', durga_ashtami: '10-07', maha_navami: '10-08' },
    'Dadra and Nagar Haveli and Daman and Diu': { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Goa: { makara_sankranti: '01-15', holi: '03-22', rama_navami: '04-15', janmashtami: '08-24', vijaya_dashami: '10-09' },
    Gujarat: { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', cheti_chand: '04-07', rama_navami: '04-15', janmashtami: '08-25' },
    Haryana: { holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', vijaya_dashami: '10-09' },
    'Himachal Pradesh': { makara_sankranti: '01-14', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', vijaya_dashami: '10-09' },
    'Jammu and Kashmir': { holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Jharkhand: { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', maha_saptami: '10-06', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Karnataka: { makara_sankranti: '01-15', rama_navami: '04-15', janmashtami: '08-24', mahalaya: '09-29', maha_navami: '10-09', vijaya_dashami: '10-10' },
    Kerala: { janmashtami: '08-24', maha_navami: '10-09', vijaya_dashami: '10-10' },
    Lakshadweep: { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Maharashtra: { holi: '03-22', rama_navami: '04-15', vijaya_dashami: '10-09' },
    Manipur: { makara_sankranti: '01-14', janmashtami: '08-25', durga_ashtami: '10-08', vijaya_dashami: '10-10' },
    Meghalaya: { holi: '03-23', janmashtami: '08-25', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Mizoram: { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Nagaland: { holi: '03-23', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Puducherry: { thai_pongal: '01-15', holi: '03-22', rama_navami: '04-15', janmashtami: '08-25', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Punjab: { holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', vijaya_dashami: '10-09' },
    Rajasthan: { holika_dahan: '03-22', holi: '03-23', cheti_chand: '04-07', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Sikkim: { makara_sankranti: '01-15', holi: '03-22', rama_navami: '04-15', janmashtami: '08-25' },
    'Tamil Nadu': { thai_pongal: '01-15', janmashtami: '08-25', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Telangana: { makara_sankranti: '01-15', holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Tripura: { makara_sankranti: '01-15', janmashtami: '08-25', mahalaya: '09-29', maha_saptami: '10-06', durga_ashtami: '10-07', maha_navami: '10-08' },
    'Uttar Pradesh': { makara_sankranti: '01-14', holika_dahan: '03-22', holi: '03-23', cheti_chand: '04-07', rama_navami: '04-15', janmashtami: '08-24', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-09' },
    Uttarakhand: { makara_sankranti: '01-14', holika_dahan: '03-21', holi: '03-22', cheti_chand: '04-08', rama_navami: '04-15', janmashtami: '08-24', maha_navami: '10-08', vijaya_dashami: '10-09' },
    'West Bengal': { holi: '03-23', rama_navami: '04-15', janmashtami: '08-25', mahalaya: '09-29', maha_saptami: '10-06', durga_ashtami: '10-07', maha_navami: '10-08', vijaya_dashami: '10-10' },
  },
};

/**
 * Dates a list prints beside a weekday of another day. Where a list contradicts itself so, the day the Government of
 * India list confirms stands above, and the printed date goes into the line. Telangana's order of 2027 has
 * "August 26, Wednesday" for Krishna Ashtami: Wednesday is the 25th, as in the Government of India list and in that
 * of the central offices in Hyderabad. (Its Holi, "March 23, Monday", and Vijaya Dashami, "October 9, Sunday", have
 * the date of the Government of India list, and keep it.)
 */
const PRINTED_WITH_OTHER_WEEKDAY: Record<number, Record<string, ListedDays>> = {
  2027: { Telangana: { janmashtami: '08-26' } },
};

/** Years in which every state's list was looked for; only then does the Government of India list fill the gaps. */
const YEARS_WITH_ALL_LISTS = [2027];
/**
 * What the Government of India list may settle for a state. Saptami, Ashtami and Dashami are left out: they hang
 * together with the Durga Puja of the state (Tripura names no Dashami, and keeps it a day after Delhi).
 */
const INDIA_FILLS: readonly ListedFestival[] = ['cheti_chand', 'rama_navami', 'janmashtami', 'maha_navami'];

/** The day ('MM-DD') a government list gives this festival for the state, or undefined when no list names it. */
export function governmentDay(stateEn: string, id: ListedFestival, year: number): string | undefined {
  const lists = GOVERNMENT_LISTS[year];
  if (!lists) return undefined;
  const own = lists[stateEn]?.[id];
  if (own) return own;
  return YEARS_WITH_ALL_LISTS.includes(year) && INDIA_FILLS.includes(id) ? lists[INDIA_LIST][id] : undefined;
}

/**
 * States that keep Makar Sankranti on the civil day of the Sun's transit even when it comes after sunset, as their
 * lists and the Government of India list do (Odisha 14 Jan 2023, India 14 Jan 2019, all of them 14 Jan 2027).
 * The others keep the next day then (Andhra Pradesh, Telangana, Karnataka, Bihar, Chhattisgarh, Goa, Sikkim: 15 Jan 2027).
 */
export const TRANSIT_DAY_STATES: readonly string[] = [
  'Odisha', 'Uttar Pradesh', 'Gujarat', 'Dadra and Nagar Haveli and Daman and Diu', 'Jharkhand', 'Manipur', 'Delhi',
  'Maharashtra', 'Madhya Pradesh', 'Rajasthan', 'Meghalaya', 'Nagaland', 'Mizoram', 'Ladakh', 'All India',
];

/** Lists that print Makar Sankranti / Pongal a day after the rule of the state. */
export const SANKRANTI_ONE_DAY_LATER: Record<number, readonly string[]> = {
  2026: ['Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Karnataka'],
  2027: ['Tripura'],
};

/**
 * Janmashtami: these states' lists take the Ashtami of midnight (Odisha 2019, 2022, 2023, 2025, 2027). The Government
 * of India list and the others take the Ashtami of sunrise (24 Aug 2019, 7 Sep 2023, 26 Aug 2024, 25 Aug 2027).
 */
export const MIDNIGHT_JANMASHTAMI_STATES: readonly string[] = [
  'Odisha', 'Uttar Pradesh', 'Uttarakhand', 'Andhra Pradesh', 'Karnataka', 'Kerala', 'Goa',
];

/** Festival ids of the app that stand for one name of the lists. */
const LISTED_AS: Record<string, ListedFestival> = {
  makara_sankranti: 'makara_sankranti', uttarayan: 'makara_sankranti', tusu_parab: 'makara_sankranti',
  uttarayani_ghughutiya: 'makara_sankranti', maghi: 'makara_sankranti', magh_bihu: 'makara_sankranti',
  thai_pongal: 'thai_pongal', holika_dahan: 'holika_dahan', holi: 'holi', holi_odisha: 'holi', dhuleti: 'holi',
  cheti_chand: 'cheti_chand', rama_navami: 'rama_navami', janmashtami: 'janmashtami', mahalaya: 'mahalaya',
  maha_saptami: 'maha_saptami', durga_ashtami: 'durga_ashtami', maha_navami: 'maha_navami', vijaya_dashami: 'vijaya_dashami',
};

type Trilingual = { or: string; hi: string; en: string };

const MONTHS: Trilingual[] = [
  { or: 'ଜାନୁଆରୀ', hi: 'जनवरी', en: 'January' }, { or: 'ଫେବୃଆରୀ', hi: 'फ़रवरी', en: 'February' },
  { or: 'ମାର୍ଚ୍ଚ', hi: 'मार्च', en: 'March' }, { or: 'ଏପ୍ରିଲ', hi: 'अप्रैल', en: 'April' },
  { or: 'ମଇ', hi: 'मई', en: 'May' }, { or: 'ଜୁନ', hi: 'जून', en: 'June' }, { or: 'ଜୁଲାଇ', hi: 'जुलाई', en: 'July' },
  { or: 'ଅଗଷ୍ଟ', hi: 'अगस्त', en: 'August' }, { or: 'ସେପ୍ଟେମ୍ବର', hi: 'सितंबर', en: 'September' },
  { or: 'ଅକ୍ଟୋବର', hi: 'अक्टूबर', en: 'October' }, { or: 'ନଭେମ୍ବର', hi: 'नवंबर', en: 'November' },
  { or: 'ଡିସେମ୍ବର', hi: 'दिसंबर', en: 'December' },
];
const digits = (n: number, set: string) => String(n).replace(/\d/g, (d) => set[Number(d)]);

/** '08-25' → 25 August, in the three languages, with the digits of the page. */
export function dayInWords(monthDay: string): Trilingual {
  const [m, d] = monthDay.split('-').map(Number);
  const month = MONTHS[m - 1];
  return { or: `${digits(d, '୦୧୨୩୪୫୬୭୮୯')} ${month.or}`, hi: `${digits(d, '०१२३४५६७८९')} ${month.hi}`, en: `${d} ${month.en}` };
}

/** What another government list prints for a festival the state keeps on `today` ('MM-DD'). */
function otherListLine(
  stateEn: string,
  id: ListedFestival,
  year: number,
  today: string,
  stateName: (stateEn: string) => Trilingual
): Trilingual | null {
  const lists = GOVERNMENT_LISTS[year];
  if (!lists) return null;
  const printed = PRINTED_WITH_OTHER_WEEKDAY[year]?.[stateEn]?.[id];
  if (printed && printed !== today) {
    const d = dayInWords(printed);
    const s = stateName(stateEn);
    return {
      or: `${s.or} ସରକାରଙ୍କ ତାଲିକାରେ ଛପା ତାରିଖ: ${d.or}।`,
      hi: `${s.hi} सरकार की सूची में छपी तारीख: ${d.hi}।`,
      en: `Date printed in the ${s.en} government list: ${d.en}.`,
    };
  }
  const india = lists[INDIA_LIST]?.[id];
  if (india && india !== today) {
    const d = dayInWords(india);
    return {
      or: `ଭାରତ ସରକାରଙ୍କ ତାଲିକାରେ: ${d.or}।`,
      hi: `भारत सरकार की सूची में: ${d.hi}।`,
      en: `In the Government of India list: ${d.en}.`,
    };
  }
  const byDay = new Map<string, string[]>();
  for (const [state, days] of Object.entries(lists)) {
    const day = days[id];
    if (state !== INDIA_LIST && state !== stateEn && day && day !== today) byDay.set(day, [...(byDay.get(day) ?? []), state]);
  }
  const most = [...byDay.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (!most || most[1].length < 2) return null;
  const d = dayInWords(most[0]);
  const [a, b] = most[1].map(stateName);
  const more = most[1].length > 2;
  return {
    or: `${a.or}, ${b.or}${more ? ' ଆଦି' : ''} ରାଜ୍ୟର ସରକାରୀ ତାଲିକାରେ: ${d.or}।`,
    hi: `${a.hi}, ${b.hi}${more ? ' आदि' : ''} की सरकारी सूची में: ${d.hi}।`,
    en: `In the government lists of ${a.en}${more ? `, ${b.en} and others` : ` and ${b.en}`}: ${d.en}.`,
  };
}

/** Manipur's lists have two holidays of this name: the lunar one of the app and 14 April (2026, 2027). */
const CHEIRAOBA_LINE: Trilingual = {
  or: 'ସରକାରୀ ତାଲିକାରେ ଆଉ ଏକ ଚେରାଓବା: ୧୪ ଏପ୍ରିଲ।',
  hi: 'सरकारी सूची में एक और चेराओबा: १४ अप्रैल।',
  en: 'The government list has a second Cheiraoba: 14 April.',
};

/**
 * Puts the line about the other day in front of the text of each festival of `today`, as a line of its own ('\n';
 * where a screen does not keep the line break it reads on as the first sentence).
 * `ruleLines` hold the same line for the festivals whose two rules give two days, for years without lists.
 */
export function addOtherDayLines(
  stateEn: string,
  festivals: DynamicOdiaDayInfo['festivals'],
  year: number,
  today: string,
  ruleLines: Partial<Record<ListedFestival, Trilingual | null>>,
  stateName: (stateEn: string) => Trilingual
): void {
  festivals.forEach((f, i) => {
    const id = LISTED_AS[f.id];
    const line =
      f.id === 'cheiraoba' && (year === 2026 || year === 2027)
        ? CHEIRAOBA_LINE
        : id && (otherListLine(stateEn, id, year, today, stateName) ?? ruleLines[id] ?? null);
    if (!line) return;
    festivals[i] = {
      ...f,
      descriptionOr: `${line.or}\n${f.descriptionOr}`,
      descriptionHi: `${line.hi}\n${f.descriptionHi || f.descriptionEn}`,
      descriptionEn: `${line.en}\n${f.descriptionEn}`,
    };
  });
}
