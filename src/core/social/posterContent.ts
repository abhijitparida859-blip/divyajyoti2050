// ============================================================================
//  POSTER CONTENT — every word a Status Studio poster shows, resolved once.
//  Pure (no canvas), so the same text feeds all poster layouts and is tested
//  in node. Values come only from the Panchang engine and the user's own
//  entries: a muhurta the engine did not give is left out, never guessed.
// ============================================================================
import { DynamicOdiaDayInfo, formatCityWithState, formatOdiaNum } from '../panjika/odia_calendar_engine';
import { LangCode, WishOccasionId, getOfficialAppBrandName, getWishOccasionMeta } from './royalWishCatalog';
import { DailyGreetingId, buildSmartDailyCalendarLine, getDailyGreetingPreset, localizeClockForScenic } from './scenicFramesCatalog';

export interface PosterContentInput {
  dayInfo: DynamicOdiaDayInfo;
  cityLabel: string;
  stateLabel: string;
  stateEn?: string;
  language: LangCode;
  isViewingToday?: boolean;
  tithiLabel?: string;
  nakshatraLabel?: string;
  tithiDuration?: string;
  nakshatraDuration?: string;
  shlokaSanskrit?: string;
  shlokaMeaning?: string;
  shlokaReference?: string;
  occasion?: WishOccasionId;
  posterMode?: 'panchang' | 'festival_greeting';
  dailyGreeting?: DailyGreetingId;
  customGreetingTitle?: string;
  /** English name of the festival the card is for (a day can hold several; without it the first one counts). */
  festivalNameEn?: string;
  customGreetingBlessing?: string;
  recipientName?: string;
  partnerOneName?: string;
  partnerOneParents?: string;
  partnerTwoName?: string;
  partnerTwoParents?: string;
  eventDateStr?: string;
  eventTimeStr?: string;
  eventVenue?: string;
  customSenderName?: string;
  customSenderSubtitle?: string;
}

export type PosterRowTone = 'good' | 'bad' | 'plain';

export interface PosterRow {
  label: string;
  value: string;
  tone: PosterRowTone;
}

export interface PosterContent {
  kind: 'panchang' | 'couple' | 'greeting';
  lang: LangCode;
  occasion: WishOccasionId;
  appName: string;
  mantra: string;
  /** Small line above the title (e.g. "Good Morning"), may be empty. */
  kicker: string;
  /** Main title: the day's Panchang title, the greeting, or the invitation headline. */
  title: string;
  recipientName: string;
  couple: { p1: string; p2: string; parents: string; intro: string } | null;
  /** Long date with weekday, e.g. "6 December 2026 (Sunday)". */
  dateText: string;
  /** The poster's day as parts, for big calendar-style dates. */
  date: { day: string; month: string; weekday: string; year: string };
  locText: string;
  tithi: string;
  nakshatra: string;
  /** "Krishna Paksha · Margashirsha" style line. */
  pakshaLine: string;
  /** Panchang rows (sunrise, muhurta, Rahu Kaal…); empty for greetings. */
  rows: PosterRow[];
  blessing: string;
  /** Invitation time / venue, when given. */
  eventLine: string;
  /** One-line smart calendar note for daily greetings, may be empty. */
  smartLine: string;
  verse: { title: string; sanskrit: string; meaning: string } | null;
  sender: { kicker: string; title: string; sub: string; custom: boolean };
  footer: { title: string; sub: string };
  /** A quiet occasion (remembrance, Shraddha, eclipse…): no fireworks, kites or colours on the page. */
  quiet?: boolean;
  /** English state name, for the folk art of the state (may be empty). */
  stateEn?: string;
}

const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const MONTHS: Record<LangCode, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WEEKDAYS: Record<LangCode, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export function posterDigits(val: number | string, lang: LangCode): string {
  const s = String(val);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)] ?? d);
  return s;
}

/** Days that are kept quietly (fasts for the dead, eclipses, days of mourning): nobody is wished a happy one. */
const SOLEMN = /shrad+h|mahalaya|pitru|pitri|tarpan|amavas|eclipse|grahan|good friday|martyr|shaheed|balidan|punya ?tithi|muharram|ashura|jallianwala/i;
const JOYFUL = /diwali|deepavali|dipabali|deepabali|kali puja|hariyali|kojagara/i;
export const isSolemnDay = (nameEn: string): boolean => SOLEMN.test(nameEn) && !JOYFUL.test(nameEn);

/** Christmas, a Gurpurab, Republic Day…: a line to Shri Ganesha does not belong over these. */
const NOT_GANESHA = /christmas|easter|\bid\b|\beid\b|milad|bakrid|january 1|^new year|republic|independence|constitution|national|international|labour|teacher|children|women|youth|yoga|gandhi|shastri|ambedkar|patel|vivekananda|subhas|netaji|guru nanak|gurpurab|prakash parv|baisakhi|losar|losoong|hemis|tsechu|buddha|mahavir|paryushan/i;

/** Small line at the very top of a card. A quiet day and a day of another faith or of the nation get plain words. */
export function topLineOf(occasion: WishOccasionId, festivalNameEn: string, lang: LangCode): string {
  if (occasion === 'festival' && festivalNameEn) {
    if (isSolemnDay(festivalNameEn)) return tr(lang, 'ସାଦର ନମନ', 'सादर नमन', 'With respect');
    if (NOT_GANESHA.test(festivalNameEn)) return tr(lang, 'ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା', 'हार्दिक शुभकामनाएँ', 'Warm wishes');
  }
  return getWishOccasionMeta(occasion).topMantra[lang];
}

/** The wish under the title when the user wrote none: on a quiet day nobody is wished joy and wealth. */
export function defaultBlessingOf(occasion: WishOccasionId, festivalNameEn: string, lang: LangCode): string {
  if (occasion === 'festival' && festivalNameEn && isSolemnDay(festivalNameEn)) {
    return tr(lang, 'ଏହି ଦିନକୁ ଶ୍ରଦ୍ଧା ଓ ଶାନ୍ତିର ସହ ସ୍ମରଣ କରୁଛୁ।', 'इस दिन को श्रद्धा और शांति के साथ स्मरण करते हैं।', 'We remember this day with reverence and in peace.');
  }
  return getWishOccasionMeta(occasion).defaultBlessing[lang];
}

/** The words over a festival card: a greeting with the festival's name, or the plain name on a quiet day. */
export function festivalGreetingTitle(name: string, nameEn: string, lang: LangCode): string {
  let n = name.replace(/\s*[([][^)\]]*[)\]]\s*/g, ' ').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/\s+/g, ' ').replace(/[!।]+$/, '').trim();
  if (n.length > 30 && /\s[/•|]\s/.test(n)) n = n.split(/\s[/•|]\s/)[0].trim();
  if (!n || isSolemnDay(nameEn)) return n || name;
  if (lang === 'or') return /^ଶୁଭ|ଶୁଭେଚ୍ଛା/.test(n) ? n : `${n}ର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା`;
  if (lang === 'hi') return /शुभकामना|^शुभ /.test(n) ? n : `${n} की हार्दिक शुभकामनाएँ`;
  return /^happy /i.test(n) ? n : `Happy ${n}!`;
}

const tr = (lang: LangCode, or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

function clock(raw: string, lang: LangCode): string {
  if (!raw) return '';
  return lang === 'en' ? raw : localizeClockForScenic(raw, lang);
}

/** Drops the edition note in brackets and anything after "then" from an engine duration. */
function compactDuration(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/\s*\([^)]*(?:ମତେ|अनुसार|Panjika|Panchang|Press|Drik|Amanta|Purnimanta)[^)]*\)/gi, '')
    .split(/,\s*(?:ତଦନ୍ତେ|उपरांत|then\b)/i)[0]
    .trim();
}

function localizedDuration(
  timing: { durationStrOr?: string; durationStrHi?: string; durationStrEn?: string } | undefined,
  lang: LangCode
): string {
  if (!timing) return '';
  if (lang === 'or') return timing.durationStrOr || timing.durationStrEn || '';
  if (lang === 'hi') return timing.durationStrHi || timing.durationStrEn || '';
  return timing.durationStrEn || '';
}

/** What stands in a couple's name field until it is typed (never sent: the send step asks for the names first). */
export function coupleNameHint(occasion: WishOccasionId, who: 1 | 2, lang: LangCode): string {
  if (occasion === 'anniversary') return who === 1 ? tr(lang, 'ପତିଙ୍କ ନାମ', 'पति का नाम', "Husband's name") : tr(lang, 'ପତ୍ନୀଙ୍କ ନାମ', 'पत्नी का नाम', "Wife's name");
  return who === 1 ? tr(lang, 'ବରଙ୍କ ନାମ', 'वर का नाम', "Groom's name") : tr(lang, 'କନ୍ୟାଙ୍କ ନାମ', 'वधू का नाम', "Bride's name");
}

export function buildPosterContent(input: PosterContentInput): PosterContent {
  const { dayInfo, language: lang } = input;
  const occasion: WishOccasionId = input.occasion || (input.posterMode === 'festival_greeting' ? 'festival' : 'panchang');
  const meta = getWishOccasionMeta(occasion);
  const presetAllowed =
    Boolean(input.dailyGreeting) &&
    !meta.isInvitation &&
    occasion !== 'birthday' &&
    occasion !== 'anniversary' &&
    occasion !== 'congrats' &&
    occasion !== 'shraddhanjali';
  const preset = presetAllowed && input.dailyGreeting ? getDailyGreetingPreset(input.dailyGreeting) : null;
  const kind: PosterContent['kind'] =
    occasion === 'panchang' ? 'panchang' : occasion === 'anniversary' ? 'couple' : 'greeting';

  const tithi = (input.tithiLabel || dayInfo.panjika.tithi.nameKey || '').trim();
  const nakshatra = (input.nakshatraLabel || dayInfo.panjika.nakshatra.nameKey || '').trim();

  // The poster's date: an invitation's own event date, otherwise the day being shown.
  let yr = dayInfo.gregorianYear;
  let m0 = dayInfo.gregorianMonth;
  let dNum = dayInfo.dayOfMonth;
  let wd = dayInfo.weekdayIdx;
  if (meta.needsVenueTime && input.eventDateStr && /^\d{4}-\d{2}-\d{2}$/.test(input.eventDateStr)) {
    const [y, m, d] = input.eventDateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (!Number.isNaN(dt.getTime())) {
      yr = y;
      m0 = m - 1;
      dNum = d;
      wd = dt.getDay();
    }
  }
  const date = {
    day: posterDigits(dNum, lang),
    month: MONTHS[lang][m0] || '',
    weekday: WEEKDAYS[lang][wd] || '',
    year: posterDigits(yr, lang),
  };
  const dateText = `${date.day} ${date.month} ${date.year} (${date.weekday})`;
  const locText = formatCityWithState(input.cityLabel, input.stateLabel);
  const paksha = dayInfo.isShukla
    ? tr(lang, 'ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla Paksha')
    : tr(lang, 'କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna Paksha');
  const pakshaLine = `${dayInfo.lunarMonthName[lang]} · ${paksha}`;

  // Panchang rows — straight from the engine.
  const rows: PosterRow[] = [];
  if (kind === 'panchang') {
    const tDur = compactDuration(input.tithiDuration ?? localizedDuration(dayInfo.tithiTiming, lang));
    const nDur = compactDuration(input.nakshatraDuration ?? localizedDuration(dayInfo.nakshatraTiming, lang));
    rows.push({
      label: tr(lang, 'ତିଥି', 'तिथि', 'Tithi'),
      value: tDur ? (tDur.startsWith(tithi) ? tDur : `${tithi} (${tDur})`) : tithi,
      tone: 'plain',
    });
    rows.push({
      label: tr(lang, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'),
      value: nDur ? (nDur.startsWith(nakshatra) ? nDur : `${nakshatra} (${nDur})`) : nakshatra,
      tone: 'plain',
    });
    const rise = clock(dayInfo.panjika.sunrise, lang);
    const set = clock(dayInfo.panjika.sunset, lang);
    if (rise && set) {
      rows.push({ label: tr(lang, 'ସୂର୍ଯ୍ୟୋଦୟ / ଅସ୍ତ', 'सूर्योदय / सूर्यास्त', 'Sunrise / Sunset'), value: `${rise} – ${set}`, tone: 'plain' });
    }
    const adv = dayInfo.advanceMuhurtas;
    const abhijitGood = dayInfo.panjika.muhurtas?.abhijit?.isAuspicious !== false;
    if (adv) {
      if (abhijitGood && adv.abhijit?.[lang]) {
        rows.push({ label: tr(lang, 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित मुहूर्त', 'Abhijit Muhurta'), value: adv.abhijit[lang], tone: 'good' });
      } else if (adv.vijaya?.[lang]) {
        rows.push({ label: tr(lang, 'ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta'), value: adv.vijaya[lang], tone: 'good' });
      }
      if (adv.rahuKaal?.[lang]) {
        rows.push({ label: tr(lang, 'ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), value: adv.rahuKaal[lang], tone: 'bad' });
      }
    }
  }

  // Titles and wording.
  const autoFest =
    occasion === 'festival' && dayInfo.festivals.length > 0
      ? dayInfo.festivals[0][lang === 'or' ? 'nameOr' : lang === 'hi' ? 'nameHi' : 'nameEn']
      : '';
  const festNameEn = occasion === 'festival' ? input.festivalNameEn || dayInfo.festivals[0]?.nameEn || '' : '';
  const customTitle = (input.customGreetingTitle || '').trim();
  const isToday = input.isViewingToday !== false;
  let title: string;
  if (kind === 'panchang') {
    title = isToday ? meta.defaultHeadline[lang] : tr(lang, 'ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'पावन वैदिक पंचांग', 'Sacred Vedic Panchang');
  } else if (customTitle) {
    title = customTitle;
  } else if (autoFest) {
    title = festivalGreetingTitle(autoFest, dayInfo.festivals[0].nameEn, lang);
  } else if (preset && kind === 'greeting') {
    title = preset.headline[lang];
  } else {
    title = meta.defaultHeadline[lang];
  }
  const blessing =
    (input.customGreetingBlessing || '').trim() || (preset ? preset.blessing[lang] : defaultBlessingOf(occasion, festNameEn, lang));

  const couple =
    kind === 'couple'
      ? {
          p1: (input.partnerOneName || '').trim() || coupleNameHint(occasion, 1, lang),
          p2: (input.partnerTwoName || '').trim() || coupleNameHint(occasion, 2, lang),
          parents: [input.partnerOneParents?.trim(), input.partnerTwoParents?.trim()].filter(Boolean).join('  •  '),
          intro: title,
        }
      : null;

  const eventTime = meta.needsVenueTime ? (input.eventTimeStr || '').trim() : '';
  const eventVenue = meta.needsVenueTime ? (input.eventVenue || '').trim() : '';
  const eventLine = [eventTime, eventVenue].filter(Boolean).join('  •  ');

  const smartLine =
    kind === 'greeting' && (preset || occasion === 'gita_suvichar')
      ? buildSmartDailyCalendarLine(dayInfo, lang, preset ? preset.id : 'morning', tithi, nakshatra)
      : '';

  const verseWanted =
    kind === 'panchang' || occasion === 'gita_suvichar';
  const verse =
    verseWanted && input.shlokaSanskrit
      ? {
          title:
            input.shlokaReference ||
            tr(lang, 'ଶ୍ରୀମଦ୍ଭଗବଦ୍ଗୀତା', 'श्रीमद्भगवद्गीता', 'Bhagavad Gita'),
          sanskrit: input.shlokaSanskrit,
          meaning: input.shlokaMeaning || '',
        }
      : null;

  const customName = (input.customSenderName || '').trim();
  const customSub = (input.customSenderSubtitle || '').trim();
  const appName = getOfficialAppBrandName(lang, input.stateEn);
  const mourning = occasion === 'shraddhanjali';
  const quietDay = occasion === 'festival' && isSolemnDay(festNameEn);
  const sender = {
    kicker: quietDay ? tr(lang, 'ସାଦର', 'सादर', 'With respect') : mourning ? tr(lang, 'ଶ୍ରଦ୍ଧାଞ୍ଜଳି', 'श्रद्धावनत', 'In loving memory') : kind === 'couple' ? tr(lang, 'ବିନୀତ', 'निवेदक', 'With love') : tr(lang, 'ଶୁଭେଚ୍ଛା ସହିତ', 'शुभेच्छु', 'Warm wishes from'),
    title:
      customName ||
      (mourning || quietDay
        ? tr(lang, 'ପରିବାରବର୍ଗ', 'समस्त परिवार', 'The family')
        : kind === 'couple'
        ? tr(lang, 'ଆପଣଙ୍କ ଶୁଭେଚ୍ଛୁ ପରିବାର', 'निवेदक परिवार', 'All family members')
        : tr(lang, 'ଆପଣଙ୍କ ଶୁଭେଚ୍ଛୁ ପରିବାର', 'आपका शुभेच्छु परिवार', 'Your well-wishers')),
    sub: customSub || locText,
    custom: Boolean(customName),
  };

  return {
    kind,
    lang,
    occasion,
    appName,
    mantra: preset ? preset.mantra[lang] : topLineOf(occasion, festNameEn, lang),
    kicker: preset && kind !== 'couple' ? preset.shortLabel[lang] : '',
    title,
    recipientName: kind === 'greeting' ? (input.recipientName || '').trim() : '',
    couple,
    dateText,
    date,
    locText,
    tithi,
    nakshatra,
    pakshaLine,
    rows,
    blessing,
    eventLine,
    smartLine,
    verse,
    sender,
    quiet: mourning || quietDay,
    stateEn: input.stateEn || '',
    footer: {
      title: tr(lang, `${appName} (ମାଗଣା ଆପ୍)`, `${appName} (निःशुल्क ऐप)`, `${appName} (Free App)`),
      sub: tr(
        lang,
        'QR ସ୍କାନ୍ କରି Google Play ରୁ ଡାଉନଲୋଡ଼ କରନ୍ତୁ',
        'QR स्कैन कर Google Play से डाउनलोड करें',
        'Scan the QR to get it on Google Play'
      ),
    },
  };
}
