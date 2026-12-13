// ============================================================================
//  REAL ASTRONOMICAL ECLIPSE ENGINE (1900–2150+ Future-Proof)
//  • Computes genuine Solar & Umbral Lunar Eclipses from real ephemeris syzygies
//  • Contacts, kind and size from the real shadow geometry (core/astronomy/eclipseGeometry.ts),
//    within about a minute of NASA's catalogs
//  • Solar: contacts as seen from the user's place; lunar: the same instants everywhere, plus moonrise / moonset
//  • Shastric Pakatyaga / Sutaka (12h/9h)
//  • 100% Pure Trilingual Odia, Hindi (Devanagari), and English output
// ============================================================================
import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import { lunarEclipseNear, lunarSeenFrom, solarEclipseNear, solarSeenFrom } from '../astronomy/eclipseGeometry';
import { IST_OFFSET_MS, getIstCivilDateParts } from '../astronomy/istTime';

export interface OdishaEclipseEvent {
  id: string;
  year: number;
  dateStr: string; // YYYY-MM-DD (IST)
  type: 'solar' | 'lunar';
  typeOr: string;
  typeHi: string;
  typeEn: string;
  subTypeOr: string;
  subTypeHi?: string;
  subTypeEn?: string;
  tithiOr: string;
  tithiHi?: string;
  tithiEn?: string;
  /** Seen from the place given to calculateEclipsesForYear (the name is historic). */
  visibleInOdisha: boolean;
  /** What is seen from the place: how much is covered, and whether it rises or sets during the eclipse. */
  hereOr?: string;
  hereHi?: string;
  hereEn?: string;
  sparshaTime: string;
  sparshaTimeHi?: string;
  sparshaTimeEn?: string;
  madhyaTime: string;
  madhyaTimeHi?: string;
  madhyaTimeEn?: string;
  mokshaTime: string;
  mokshaTimeHi?: string;
  mokshaTimeEn?: string;
  pakatyagaTime: string;
  pakatyagaTimeHi?: string;
  pakatyagaTimeEn?: string;
  guidelinesOr: string;
  guidelinesHi: string;
  guidelinesEn: string;
}

const ODIA_DIGITS = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

const toOrNum = (s: string | number) => String(s).replace(/\d/g, (d) => ODIA_DIGITS[+d]);
const toHiNum = (s: string | number) => String(s).replace(/\d/g, (d) => HI_DIGITS[+d]);

// Solar Rashi (0=Mesha..11=Meena) -> canonical Odia Purnimanta lunar month at syzygy
const LUNAR_MONTHS_BY_SOLAR_RASHI: ReadonlyArray<{ or: string; hi: string; en: string }> = [
  { or: 'ବୈଶାଖ', hi: 'वैशाख', en: 'Vaishakha' },
  { or: 'ଜ୍ୟେଷ୍ଠ', hi: 'ज्येष्ठ', en: 'Jyeshtha' },
  { or: 'ଆଷାଢ଼', hi: 'आषाढ़', en: 'Ashadha' },
  { or: 'ଶ୍ରାବଣ', hi: 'श्रावण', en: 'Shravana' },
  { or: 'ଭାଦ୍ରବ', hi: 'भाद्रपद', en: 'Bhadrapada' },
  { or: 'ଆଶ୍ୱିନ', hi: 'अश्विन', en: 'Ashwina' },
  { or: 'କାର୍ତ୍ତିକ', hi: 'कार्तिक', en: 'Kartika' },
  { or: 'ମାର୍ଗଶୀର', hi: 'मार्गशीर्ष', en: 'Margashirsha' },
  { or: 'ପୌଷ', hi: 'पौष', en: 'Pausha' },
  { or: 'ମାଘ', hi: 'माघ', en: 'Magha' },
  { or: 'ଫାଲ୍ଗୁନ', hi: 'फाल्गुन', en: 'Phalguna' },
  { or: 'ଚୈତ୍ର', hi: 'चैत्र', en: 'Chaitra' },
];

function signedAngleDiff(a: number, b: number): number {
  let d = normalizeDegrees(a - b);
  if (d > 180) d -= 360;
  return d;
}

const MONTHS_OR = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମଇ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
const MONTHS_HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** IST clock time; the date is added when it is not the day the eclipse is listed under (cardDay). */
function formatEclipseClock(instant: Date, cardDay: number): { or: string; hi: string; en: string } {
  const ist = new Date(Math.round(instant.getTime() / 60000) * 60000 + IST_OFFSET_MS);
  const day = ist.getUTCDate();
  const month = ist.getUTCMonth();
  const other = day !== cardDay;
  const h = ist.getUTCHours();
  const m = ist.getUTCMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';

  let pOr = 'ଦିବା';
  let pHi = 'दोपहर';
  if (h >= 4 && h < 8) {
    pOr = 'ପ୍ରାତଃ';
    pHi = 'प्रातः';
  } else if (h >= 8 && h < 12) {
    pOr = 'ପୂର୍ବାହ୍ନ';
    pHi = 'पूर्वाह्न';
  } else if (h >= 12 && h < 16) {
    pOr = 'ଦିବା';
    pHi = 'दोपहर';
  } else if (h >= 16 && h < 19) {
    pOr = 'ସନ୍ଧ୍ୟା';
    pHi = 'सायं';
  } else if (h >= 19 && h < 24) {
    pOr = 'ରାତ୍ର';
    pHi = 'रात्रि';
  } else {
    pOr = 'ନିଶୀଥ';
    pHi = 'मध्यरात्रि';
  }

  return {
    or: `${pOr} ${toOrNum(hh)}:${toOrNum(mm)}${other ? ` (${toOrNum(day)} ${MONTHS_OR[month]})` : ''}`,
    hi: `${pHi} ${toHiNum(hh)}:${toHiNum(mm)}${other ? ` (${toHiNum(day)} ${MONTHS_HI[month]})` : ''}`,
    en: `${hh}:${mm} ${ap} IST${other ? ` (${day} ${MONTHS_EN[month]})` : ''}`,
  };
}

/** One line on what the eclipse looks like from the place. */
function describeHere(o: { solar: boolean; percent: number; kind: 'total' | 'annular' | 'partial'; rises: string[] | null; sets: string[] | null }) {
  const n = Math.min(100, Math.max(1, Math.round(o.percent)));
  const size = o.solar
    ? o.kind === 'total'
      ? ['ଏଠାରୁ ପୂର୍ଣ୍ଣ ସୂର୍ଯ୍ୟ ଢାଙ୍କିହେବ।', 'यहाँ से पूरा सूर्य ढका दिखेगा।', 'The whole Sun is covered here.']
      : o.kind === 'annular'
        ? ['ଏଠାରୁ ସୂର୍ଯ୍ୟ ବଳୟ ଭଳି ଦେଖାଯିବେ।', 'यहाँ से सूर्य कंगन जैसा दिखेगा।', 'The Sun looks like a ring here.']
        : [`ଏଠାରୁ ସୂର୍ଯ୍ୟଙ୍କ ଚଉଡ଼ାର ପ୍ରାୟ ${toOrNum(n)}% ଢାଙ୍କିହେବ।`, `यहाँ से सूर्य की चौड़ाई का लगभग ${toHiNum(n)}% ढका दिखेगा।`, `About ${n}% of the Sun's width is covered here.`]
    : ['', '', ''];
  const body = o.solar ? ['ସୂର୍ଯ୍ୟ', 'सूर्य', 'The Sun'] : ['ଚନ୍ଦ୍ର', 'चंद्रमा', 'The Moon'];
  const more: string[][] = [size];
  if (o.rises) more.push([`${body[0]} ଗ୍ରହଣ ଲାଗିଥିବା ଅବସ୍ଥାରେ ${o.rises[0]}ରେ ଉଦୟ ହେବେ।`, `${body[1]} ग्रहण लगा हुआ ही ${o.rises[1]} पर उदय होगा।`, `${body[2]} rises already eclipsed at ${o.rises[2]}.`]);
  if (o.sets) more.push([`ଗ୍ରହଣ ଚାଲିଥିବା ବେଳେ ${o.sets[0]}ରେ ${body[0]} ଅସ୍ତ ହେବେ।`, `ग्रहण चलते हुए ही ${o.sets[1]} पर ${body[1]} अस्त होगा।`, `${body[2]} sets at ${o.sets[2]}, before the eclipse ends.`]);
  const join = (i: number) => more.map((m) => m[i]).filter(Boolean).join(' ') || undefined;
  return { hereOr: join(0), hereHi: join(1), hereEn: join(2) };
}

function bisectSyzygy(loMs: number, hiMs: number, targetElong: number): number {
  let lo = loMs;
  let hi = hiMs;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) * 0.5;
    const p = calculatePlanetaryPositions(new Date(mid));
    const el = normalizeDegrees(p.moon - p.sun);
    const diff = signedAngleDiff(el, targetElong);
    if (diff < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

const eclipseYearCache = new Map<string, OdishaEclipseEvent[]>();

/**
 * All solar eclipses and all lunar eclipses that touch the dark shadow (the ones with Sutaka)
 * in a Gregorian year, with times and visibility for a place (default: Srikshetra Puri).
 */
export function calculateEclipsesForYear(
  year: number,
  lat: number = 19.8135,
  lon: number = 85.8312,
  isAmanta: boolean = false
): OdishaEclipseEvent[] {
  const key = `${year}|${lat.toFixed(1)}|${lon.toFixed(1)}|${isAmanta ? 'A' : 'P'}`;
  const cached = eclipseYearCache.get(key);
  if (cached) return cached;

  const events: OdishaEclipseEvent[] = [];
  const startMs = Date.UTC(year, 0, 1) - IST_OFFSET_MS;
  const endMs = Date.UTC(year + 1, 0, 1) - IST_OFFSET_MS;
  const stepMs = 2 * 86400000; // 2-day scan (< synodic month 29.53d)

  let prevMs = startMs - stepMs;
  let prevP = calculatePlanetaryPositions(new Date(prevMs));
  let prevEl = normalizeDegrees(prevP.moon - prevP.sun);

  for (let ms = startMs; ms <= endMs + stepMs; ms += stepMs) {
    const curP = calculatePlanetaryPositions(new Date(ms));
    const curEl = normalizeDegrees(curP.moon - curP.sun);

    // Detect New Moon crossing (360° -> 0°) for Solar Eclipse
    const isNewMoon = prevEl > 300 && curEl < 60;
    // Detect Full Moon crossing (<= 180° -> > 180°) for Lunar Eclipse
    const isFullMoon = prevEl <= 180 && curEl > 180;

    if (isNewMoon || isFullMoon) {
      const targetElong = isNewMoon ? 0 : 180;
      const syzygyMs = bisectSyzygy(prevMs, ms, targetElong);
      const atSyzygy = calculatePlanetaryPositions(new Date(syzygyMs));
      const nodeDist = Math.min(
        Math.abs(signedAngleDiff(atSyzygy.moon, atSyzygy.rahu)),
        Math.abs(signedAngleDiff(atSyzygy.moon, atSyzygy.ketu))
      );
      const isSolar = isNewMoon;
      // Farther from the node than this an eclipse is impossible; nearer, the geometry decides.
      const lunar = !isSolar && nodeDist <= 13.5 ? lunarEclipseNear(syzygyMs) : null;
      const solar = isSolar && nodeDist <= 20 ? solarEclipseNear(syzygyMs) : null;

      if (lunar || solar) {
        const here = solar ? solarSeenFrom(solar, lat, lon) : null;
        const seen = lunar ? lunarSeenFrom(lunar, lat, lon) : here;
        const visible = seen !== null;
        // Solar contacts differ from place to place; where it is not seen, the times are for the whole Earth.
        const madhyaMs = here ? here.deepest : (lunar ?? solar)!.greatest;
        const madhyaDate = new Date(madhyaMs);
        const sparshaDate = new Date(here ? here.from : (lunar ?? solar)!.begins);
        const mokshaDate = new Date(here ? here.to : (lunar ?? solar)!.ends);
        const istParts = getIstCivilDateParts(madhyaDate);

        if (istParts.year === year) {
          const p = calculatePlanetaryPositions(madhyaDate);

          let subTypeOr: string;
          let subTypeHi: string;
          let subTypeEn: string;

          if (solar) {
            [subTypeOr, subTypeHi, subTypeEn] = {
              total: ['ପୂର୍ଣ୍ଣ ସୂର୍ଯ୍ୟ ପରାଗ', 'पूर्ण सूर्य ग्रहण', 'Total Solar Eclipse'],
              annular: ['ବଳୟ ସୂର୍ଯ୍ୟ ପରାଗ', 'वलयाकार सूर्य ग्रहण', 'Annular Solar Eclipse'],
              hybrid: ['ସଙ୍କର ସୂର୍ଯ୍ୟ ପରାଗ (କେଉଁଠି ପୂର୍ଣ୍ଣ, କେଉଁଠି ବଳୟ)', 'संकर सूर्य ग्रहण (कहीं पूर्ण, कहीं वलयाकार)', 'Hybrid Solar Eclipse (total in some places, annular in others)'],
              partial: ['ଆଂଶିକ ସୂର୍ଯ୍ୟ ପରାଗ', 'आंशिक सूर्य ग्रहण', 'Partial Solar Eclipse'],
            }[solar.kind];
          } else if (lunar!.magnitude >= 1) {
            [subTypeOr, subTypeHi, subTypeEn] = ['ପୂର୍ଣ୍ଣ ଚନ୍ଦ୍ର ଗ୍ରହଣ', 'पूर्ण चंद्र ग्रहण', 'Total Lunar Eclipse'];
          } else {
            [subTypeOr, subTypeHi, subTypeEn] = ['ଆଂଶିକ ଚନ୍ଦ୍ର ଗ୍ରହଣ', 'आंशिक चंद्र ग्रहण', 'Partial Lunar Eclipse'];
          }

          const clock = (d: Date) => formatEclipseClock(d, istParts.day);
          const sparsha = clock(sparshaDate);
          const madhya = clock(madhyaDate);
          const moksha = clock(mokshaDate);
          const said = (ms: number) => {
            const c = clock(new Date(ms));
            return [c.or, c.hi, c.en];
          };
          const hereText = seen
            ? describeHere({
                solar: isSolar,
                percent: (here?.magnitude ?? 0) * 100,
                kind: here?.kind ?? 'partial',
                rises: seen.afterRise ? said(seen.from) : null,
                sets: seen.beforeSet ? said(seen.to) : null,
              })
            : {};

          const sutakaHours = isSolar ? 12 : 9;
          const pakatyagaDate = new Date(sparshaDate.getTime() - sutakaHours * 3600000);
          const pakatyagaClk = clock(pakatyagaDate);

          // Exact lunation-anchored lunar month (properly handles Adhika Masa shifts & Amanta vs Purnimanta!)
          const DAY_MS = 86400000;
          let lunarMonthIdx: number;
          let isAdhikaEclipse = false;
          if (!isSolar) {
            // Lunar Eclipse (Purnima): month is defined by the preceding Amavasya's Nirayana solar sign
            const prevAmaMs = bisectSyzygy(madhyaMs - 16.8 * DAY_MS, madhyaMs - 12.8 * DAY_MS, 0);
            const nextAmaMs = bisectSyzygy(madhyaMs + 12.8 * DAY_MS, madhyaMs + 16.8 * DAY_MS, 0);
            const prevAmaRashi = Math.floor(normalizeDegrees(calculatePlanetaryPositions(new Date(prevAmaMs)).sun) / 30) % 12;
            const nextAmaRashi = Math.floor(normalizeDegrees(calculatePlanetaryPositions(new Date(nextAmaMs)).sun) / 30) % 12;
            isAdhikaEclipse = prevAmaRashi === nextAmaRashi;
            lunarMonthIdx = prevAmaRashi;
          } else {
            // Solar Eclipse (Amavasya): ending lunation spans prevAma -> madhyaMs (Amanta = prevAmaRashi, Purnimanta = curAmaRashi)
            const prevAmaMs = bisectSyzygy(madhyaMs - 31.2 * DAY_MS, madhyaMs - 27.8 * DAY_MS, 0);
            const prevAmaRashi = Math.floor(normalizeDegrees(calculatePlanetaryPositions(new Date(prevAmaMs)).sun) / 30) % 12;
            const curAmaRashi = Math.floor(normalizeDegrees(p.sun) / 30) % 12;
            isAdhikaEclipse = prevAmaRashi === curAmaRashi;
            lunarMonthIdx = isAmanta ? prevAmaRashi : curAmaRashi;
          }
          const lunarM = LUNAR_MONTHS_BY_SOLAR_RASHI[lunarMonthIdx];
          const adhOr = isAdhikaEclipse ? 'ଅଧିକ ' : '';
          const adhHi = isAdhikaEclipse ? 'अधिक ' : '';
          const adhEn = isAdhikaEclipse ? 'Adhika ' : '';
          const tithiOr = isSolar ? `${adhOr}${lunarM.or} ଅମାବାସ୍ୟା` : `${adhOr}${lunarM.or} ପୂର୍ଣ୍ଣିମା`;
          const tithiHi = isSolar ? `${adhHi}${lunarM.hi} अमावस्या` : `${adhHi}${lunarM.hi} पूर्णिमा`;
          const tithiEn = isSolar ? `${adhEn}${lunarM.en} Amavasya` : `${adhEn}${lunarM.en} Purnima`;

          const dateStr = `${istParts.year}-${String(istParts.month + 1).padStart(2, '0')}-${String(istParts.day).padStart(2, '0')}`;

          events.push({
            id: `${isSolar ? 'solar' : 'lunar'}_${dateStr.replace(/-/g, '_')}`,
            year: istParts.year,
            dateStr,
            type: isSolar ? 'solar' : 'lunar',
            typeOr: isSolar ? 'ସୂର୍ଯ୍ୟ ପରାଗ' : 'ଚନ୍ଦ୍ର ଗ୍ରହଣ',
            typeHi: isSolar ? 'सूर्य ग्रहण' : 'चंद्र ग्रहण',
            typeEn: isSolar ? 'Solar Eclipse' : 'Lunar Eclipse',
            subTypeOr,
            subTypeHi,
            subTypeEn,
            tithiOr,
            tithiHi,
            tithiEn,
            visibleInOdisha: visible,
            ...hereText,
            sparshaTime: sparsha.or,
            sparshaTimeHi: sparsha.hi,
            sparshaTimeEn: sparsha.en,
            madhyaTime: madhya.or,
            madhyaTimeHi: madhya.hi,
            madhyaTimeEn: madhya.en,
            mokshaTime: moksha.or,
            mokshaTimeHi: moksha.hi,
            mokshaTimeEn: moksha.en,
            pakatyagaTime: visible
              ? `${pakatyagaClk.or} (${toOrNum(sutakaHours)} ଘଣ୍ଟା ପୂର୍ବରୁ)`
              : 'ଅଦୃଶ୍ୟ ହେତୁ ପାକତ୍ୟାଗ ନାହିଁ',
            pakatyagaTimeHi: visible
              ? `${pakatyagaClk.hi} (${toHiNum(sutakaHours)} घंटे पूर्व)`
              : 'अदृश्य होने से सूतक मान्य नहीं',
            pakatyagaTimeEn: visible
              ? `${pakatyagaClk.en} (${sutakaHours}h prior)`
              : 'Not visible locally — No Sutaka',
            guidelinesOr: visible
              ? isSolar
                ? 'ସ୍ଥାନୀୟ କ୍ଷେତ୍ରରେ ଦୃଶ୍ୟମାନ। ସୂର୍ଯ୍ୟଙ୍କୁ ଖାଲି ଆଖିରେ ଦେଖନ୍ତୁ ନାହିଁ। ଗ୍ରହଣ କାଳରେ ମନ୍ତ୍ର ଜପ ଓ ମୋକ୍ଷ ପରେ ସ୍ନାନ-ଦାନ ବିହିତ।'
                : 'ସ୍ଥାନୀୟ କ୍ଷେତ୍ରରେ ଦୃଶ୍ୟମାନ। ପାକତ୍ୟାଗ ପରେ ଅନ୍ନ ଭୋଜନ ବର୍ଜନ କରି ଗ୍ରହଣ କାଳରେ ଜପ-ଧ୍ୟାନ ଓ ମୋକ୍ଷ ପରେ ସ୍ନାନ-ଦାନ କରନ୍ତୁ।'
              : 'ସ୍ଥାନୀୟ କ୍ଷେତ୍ରରେ ଅଦୃଶ୍ୟ ହୋଇଥିବାରୁ କୌଣସି ପାକତ୍ୟାଗ କିମ୍ବା ଧାର୍ମିକ ନିଷେଧ ଲାଗୁ ହେବ ନାହିଁ।',
            guidelinesHi: visible
              ? isSolar
                ? 'स्थानीय रूप से दृश्य। सूर्य को नग्न आँखों से न देखें। ग्रहण काल में जप-ध्यान व मोक्ष उपरांत स्नान-दान करें।'
                : 'स्थानीय रूप से दृश्य। सूतक में भोजन वर्जित है; ग्रहण काल में मंत्र जप और मोक्ष उपरांत स्नान-दान करें।'
              : 'स्थानीय क्षेत्र में अदृश्य होने के कारण सूतक या पाकत्याग मान्य नहीं है।',
            guidelinesEn: visible
              ? isSolar
                ? 'Visible locally. Never look directly at the Sun without eclipse filters. Chant mantras during eclipse and bathe after Moksha.'
                : 'Visible locally. Observe Pakatyaga/Sutaka before Sparsha, meditate during eclipse, and take a holy bath after Moksha.'
              : 'Not visible from this location. No Sutaka or Pakatyaga restrictions apply; daily temple rituals continue normally.',
          });
        }
      }
    }

    prevMs = ms;
    prevP = curP;
    prevEl = curEl;
  }

  if (eclipseYearCache.size > 160) eclipseYearCache.clear();
  eclipseYearCache.set(key, events);
  return events;
}

