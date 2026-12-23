// ============================================================================
//  THE GREAT BOOK ("Maha Granth"): the pages that only this edition has
//  Rules of this book: a number comes from the chart, a reading only from a book we have
//  read ourselves, and its chapter, verse and page stand right below it. What has no such
//  source is not here. How to read it stands beside the contents, all sources at the end.
//  Letters are HTML and pictures plain images or SVG, because html2canvas copies the pages.
// ============================================================================
import React from 'react';
import type { BirthChartData, HouseInfo, PlanetName, VargaType } from '../../types/jataka';
import { dateText, NAKSHATRA_NAMES_TRILINGUAL, SIGN_LORDS_BY_INDEX } from '../../core/jataka/jataka_localization';
import { ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { HOUSE_MATTERS, placeOf, type Tri } from '../../core/jataka/traditionWords';
import {
  BRIHAT_JATAKA_LINK, goodShare, LAGNA_SIGN, lunarYoga, LUNAR_YOGA, MOON_NAKSHATRA, MOON_SIGN, pairsTogether, planetInHouse, PLANET_SIGN,
  SHARE_SOURCE, SHARE_WORDS, upachayaBenefics, VENUS_IN_MEENA, YOGA_PLANET, type BookLine,
} from '../../core/jataka/brihatJataka';
import { DASHA_LORDS } from '../../core/jataka/vimshottari_dasha';
import { YOGINIS, yoginiDashas } from '../../core/jataka/yogini_dasha';
import { ageSpanText, spanText } from '../../core/jataka/spanText';
import { lifeSteps, phaseOf, sadeSatiRounds, type LifeStep } from '../../core/jataka/lifeTransits';
import { ChapterHead, GRAHA_ORDER, GrahaPic, GrahaWord } from './KundaliPdfArt';
import { GRAHA_COLOR } from './KundaliPdfGraphs';

type Lang = 'or' | 'hi' | 'en';

export interface MahaPage {
  id: string;
  title: string;
  body: React.ReactNode;
}

export interface MahaContext {
  chartData: BirthChartData;
  language: Lang;
  landscape: boolean;
  num: (v: string | number) => string;
  graha: (p: PlanetName) => string;
  shortGraha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
  star: (name: string) => string;
  chart: (title: string, houses: HouseInfo[], asc: string) => React.ReactNode;
  now: number;
}

const YEAR = 365.2425 * 86400000;
const SEVEN: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
const t3 = (or: string, hi: string, en: string): Tri => ({ or, hi, en });

/** What tradition looks at in each division, in a few words. */
const VARGA_MATTERS: Record<VargaType, Tri> = {
  D1: t3('ଶରୀର ଓ ସମଗ୍ର ଜୀବନ', 'शरीर और पूरा जीवन', 'the body and life as a whole'),
  D2: t3('ଧନ', 'धन', 'wealth'),
  D3: t3('ଭାଇ-ଭଉଣୀ', 'भाई-बहन', 'brothers and sisters'),
  D4: t3('ଘର ଓ ଭାଗ୍ୟ', 'घर और भाग्य', 'home and fortune'),
  D7: t3('ସନ୍ତାନ', 'संतान', 'children'),
  D9: t3('ବିବାହ ଓ ଜୀବନସାଥୀ', 'विवाह और जीवनसाथी', 'marriage and spouse'),
  D10: t3('କର୍ମ ଓ ପଦ', 'कर्म और पद', 'work and position'),
  D12: t3('ମାତା-ପିତା', 'माता-पिता', 'parents'),
  D16: t3('ଯାନବାହନ ଓ ସୁଖ', 'वाहन और सुख', 'vehicles and comforts'),
  D20: t3('ଉପାସନା', 'उपासना', 'worship'),
  D24: t3('ବିଦ୍ୟା', 'विद्या', 'learning'),
  D27: t3('ବଳ', 'बल', 'strength'),
  D30: t3('କଷ୍ଟ', 'कष्ट', 'hardships'),
  D40: t3('ଶୁଭ-ଅଶୁଭ', 'शुभ-अशुभ', 'good and bad'),
  D45: t3('ଆଚରଣ', 'आचरण', 'conduct'),
  D60: t3('ସବୁ ବିଷୟ', 'सभी विषय', 'all matters'),
};
const VARGAS = Object.keys(VARGA_MATTERS) as VargaType[];

const HOW: Tri[] = [
  t3('ଅଙ୍କ, ଅଂଶ ଓ ତାରିଖ ସବୁ ଆପଣଙ୍କ ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନରୁ ଗଣନା ହୋଇଛି।', 'अंक, अंश और तारीखें सब आपकी जन्म तारीख, समय और जगह से गिनी गई हैं।', 'Every number, degree and date is worked out from your birth date, time and place.'),
  t3('ଫଳର କଥା କେବଳ ସେହି ପୁରୁଣା ପୁସ୍ତକରୁ ନିଆଯାଇଛି ଯାହା ଆମେ ନିଜେ ପଢ଼ିଛୁ। ପ୍ରତି କଥା ତଳେ ଅଧ୍ୟାୟ, ଶ୍ଳୋକ ଓ ପୃଷ୍ଠା ଲେଖା ଅଛି।', 'फल की बात केवल उसी पुरानी पुस्तक से ली गई है जो हमने खुद पढ़ी है। हर बात के नीचे अध्याय, श्लोक और पृष्ठ लिखा है।', 'A reading is taken only from an old book we have read ourselves. Below each one stand its chapter, verse and page.'),
  t3('ଯେଉଁ ଫଳର ସ୍ରୋତ ଆମେ ଦେଖି ନାହୁଁ, ତାହା ଏହି ବହିରେ ନାହିଁ।', 'जिस फल का स्रोत हमने नहीं देखा, वह इस किताब में नहीं है।', 'A reading whose source we have not seen is not in this book.'),
  t3('ପୁସ୍ତକର କଥା ପରମ୍ପରା, ପ୍ରମାଣିତ ବିଜ୍ଞାନ ନୁହେଁ। ଦୁଇଟି କଥା ପରସ୍ପର ବିରୋଧୀ ମଧ୍ୟ ହୋଇପାରେ; ଆମେ ଦୁଇଟିଯାକ ଲେଖିଛୁ।', 'पुस्तक की बातें परंपरा हैं, सिद्ध विज्ञान नहीं। दो बातें आपस में उलटी भी हो सकती हैं; हमने दोनों लिखी हैं।', 'The words of the book are tradition, not proven science. Two readings may even disagree; we print both.'),
  t3('ସ୍ୱାସ୍ଥ୍ୟ, ଆଇନ, ଧନ ବା ବିବାହର ନିଷ୍ପତ୍ତି କେବଳ ଏହା ଦେଖି ନିଅନ୍ତୁ ନାହିଁ; ଜାଣିଥିବା ଲୋକଙ୍କୁ ପଚାରନ୍ତୁ।', 'सेहत, कानून, पैसे या विवाह का फैसला केवल इसे देखकर न लें; जानकार से पूछें।', 'Do not decide on health, law, money or marriage from this alone; ask someone qualified.'),
  t3('ଜନ୍ମ ସମୟ ୪ ମିନିଟ ବଦଳିଲେ ଲଗ୍ନ ପ୍ରାୟ ୧ ଅଂଶ ବଦଳେ। ସମୟ ଠିକ୍ ନ ଥିଲେ ଭାବ ଓ ବର୍ଗ ଚକ୍ର ବଦଳିପାରେ।', 'जन्म समय ४ मिनट बदले तो लग्न लगभग १ अंश बदलता है। समय ठीक न हो तो भाव और वर्ग चक्र बदल सकते हैं।', 'Four minutes of birth time move the Lagna by about one degree. With an unsure time the houses and divisional charts may change.'),
];

const METHOD: [Tri, Tri][] = [
  [t3('ଗ୍ରହଙ୍କ ସ୍ଥାନ', 'ग्रहों के स्थान', 'Places of the planets'), t3('ଆପର ନିଜ ଖଗୋଳ ଗଣନା। 1905ରୁ 2120 ଭିତରର 10ଟି କୁଣ୍ଡଳୀରେ Swiss Ephemeris ସହ ମିଳାଇ ଦେଖାଯାଇଛି: ଗ୍ରହ 2 କଳା ଭିତରେ, ଲଗ୍ନ 20 ବିକଳା ଭିତରେ।', 'ऐप की अपनी खगोल गणना। 1905 से 2120 के बीच की 10 कुंडलियों में Swiss Ephemeris से मिलाई गई: ग्रह 2 कला के भीतर, लग्न 20 विकला के भीतर।', "The app's own astronomy. Compared with Swiss Ephemeris on 10 charts between 1905 and 2120: planets within 2 minutes of arc, the Lagna within 20 seconds.")],
  [t3('ଅୟନାଂଶ', 'अयनांश', 'Ayanamsha'), t3('ଲାହିରି (ଚିତ୍ରପକ୍ଷ), ଭାରତର ରାଷ୍ଟ୍ରୀୟ ପଞ୍ଚାଙ୍ଗ ପରି', 'लाहिरी (चित्रपक्ष), जैसा भारत के राष्ट्रीय पंचांग में', "Lahiri (Chitra-paksha), as in India's Rashtriya Panchang")],
  [t3('ଭାବ', 'भाव', 'Houses'), t3('ଲଗ୍ନର ରାଶି ପ୍ରଥମ ଭାବ, ତା’ପରେ ପ୍ରତି ରାଶି ଗୋଟିଏ ଭାବ', 'लग्न की राशि पहला भाव, उसके बाद हर राशि एक भाव', 'The rising sign is the first house, then one sign to each house')],
  [t3('ରାହୁ-କେତୁ', 'राहु-केतु', 'Rahu and Ketu'), t3('ମଧ୍ୟମ (ହାରାହାରି) ସ୍ଥାନ, ଯେପରି ଅଧିକାଂଶ ପଞ୍ଚାଙ୍ଗରେ', 'मध्यम (औसत) स्थान, जैसा अधिकतर पंचांगों में', 'Mean node, as in most Panchangs')],
  [t3('ଦଶାର ବର୍ଷ', 'दशा का वर्ष', 'Year of the dashas'), t3('365.2425 ଦିନ', '365.2425 दिन', '365.2425 days')],
];

const SEEN = t3('ପୃଷ୍ଠା ଆମେ ପଢ଼ିଛୁ', 'पृष्ठ हमने पढ़ा है', 'pages read by us');
const RULE = t3('ପ୍ରଚଳିତ ନିୟମରେ ଗଣନା', 'प्रचलित नियम से गणना', 'worked out by the known rule');
const SOURCES: [Tri, Tri, Tri][] = [
  [t3('ଲଗ୍ନର କଥା', 'लग्न की बात', 'Reading of the Lagna'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 18 ର ଟିପ୍ପଣୀ, ପୃଷ୍ଠା 171–175', 'बृहज्जातक, अध्याय 18 की टिप्पणी, पृष्ठ 171–175', 'Brihat Jataka, chapter 18 notes, pages 171–175'), SEEN],
  [t3('ଚନ୍ଦ୍ର ଓ ନକ୍ଷତ୍ର', 'चंद्र और नक्षत्र', 'Moon and nakshatra'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 16–17, ପୃଷ୍ଠା 157–164', 'बृहज्जातक, अध्याय 16–17, पृष्ठ 157–164', 'Brihat Jataka, chapters 16–17, pages 157–164'), SEEN],
  [t3('ରାଶିରେ ଗ୍ରହ', 'राशि में ग्रह', 'Planets in the signs'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 18, ପୃଷ୍ଠା 165–170', 'बृहज्जातक, अध्याय 18, पृष्ठ 165–170', 'Brihat Jataka, chapter 18, pages 165–170'), SEEN],
  [t3('ଭାବରେ ଗ୍ରହ, ଫଳର ଅଂଶ', 'भाव में ग्रह, फल का अंश', 'Planets in houses, share of the result'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 20, ପୃଷ୍ଠା 181–185', 'बृहज्जातक, अध्याय 20, पृष्ठ 181–185', 'Brihat Jataka, chapter 20, pages 181–185'), SEEN],
  [t3('ଦୁଇ ଗ୍ରହ ଏକାଠି', 'दो ग्रह एक साथ', 'Two planets together'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 14, ପୃଷ୍ଠା 142–144', 'बृहज्जातक, अध्याय 14, पृष्ठ 142–144', 'Brihat Jataka, chapter 14, pages 142–144'), SEEN],
  [t3('ଚନ୍ଦ୍ରରୁ ଯୋଗ', 'चंद्र से योग', 'Yogas from the Moon'), t3('ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ 13, ପୃଷ୍ଠା 137–141', 'बृहज्जातक, अध्याय 13, पृष्ठ 137–141', 'Brihat Jataka, chapter 13, pages 137–141'), SEEN],
  [t3('ବିଂଶୋତ୍ତରୀ ଦଶା', 'विंशोत्तरी दशा', 'Vimshottari dasha'), t3('ପାରାଶରୀ ପଦ୍ଧତି, 120 ବର୍ଷ', 'पाराशरी पद्धति, 120 वर्ष', 'Parashari method, 120 years'), RULE],
  [t3('ଷଡ଼ବଳ', 'षड्बल', 'Shadbala'), t3('ବି. ଭି. ରମଣଙ୍କ ପଦ୍ଧତି (Graha and Bhava Balas), ବୃହତ୍ ପାରାଶର ହୋରା ଶାସ୍ତ୍ର ଅଧ୍ୟାୟ 26–27 ଆଧାରରେ', 'बी. वी. रमन की पद्धति (Graha and Bhava Balas), बृहत् पाराशर होरा शास्त्र अध्याय 26–27 पर आधारित', 'Method of B. V. Raman (Graha and Bhava Balas), resting on Brihat Parashara Hora Shastra, chapters 26–27'), t3('ରମଣଙ୍କ ଉଦାହରଣ କୁଣ୍ଡଳୀ ସହ ମିଳାଯାଇଛି', 'रमन की उदाहरण कुंडली से मिलाया गया', 'compared with his example chart')],
  [t3('ବିଂଶୋପକ, ଇଷ୍ଟ-କଷ୍ଟ', 'विंशोपक, इष्ट-कष्ट', 'Vimsopaka, Ishta and Kashta'), t3('ବୃହତ୍ ପାରାଶର ହୋରା ଶାସ୍ତ୍ର, ଅଧ୍ୟାୟ 7 (ଶ୍ଳୋକ 21–27) ଓ 28 (ଶ୍ଳୋକ 2–6)', 'बृहत् पाराशर होरा शास्त्र, अध्याय 7 (श्लोक 21–27) और 28 (श्लोक 2–6)', 'Brihat Parashara Hora Shastra, chapters 7 (verses 21–27) and 28 (verses 2–6)'), t3('ଅନୁବାଦ ଆମେ ପଢ଼ିଛୁ', 'अनुवाद हमने पढ़ा है', 'translation read by us')],
  [t3('ଅଷ୍ଟକବର୍ଗ, 16 ବର୍ଗ', 'अष्टकवर्ग, 16 वर्ग', 'Ashtakavarga, 16 divisions'), t3('ପାରାଶରୀ ପଦ୍ଧତି', 'पाराशरी पद्धति', 'Parashari method'), RULE],
  [t3('ବର୍ଣ୍ଣ, ଗଣ, ଯୋନି, ନାଡ଼ୀ, ନାମ ଅକ୍ଷର', 'वर्ण, गण, योनि, नाड़ी, नाम अक्षर', 'Varna, Gana, Yoni, Nadi, name letters'), t3('ପ୍ରଚଳିତ ଅବକହଡ଼ା ଚକ୍ର', 'प्रचलित अवकहड़ा चक्र', 'The customary Avakahada table'), RULE],
  [t3('ଯୋଗିନୀ ଦଶା', 'योगिनी दशा', 'Yogini dasha'), t3('ପାରମ୍ପରିକ 36 ବର୍ଷର ନିୟମ', 'पारंपरिक 36 वर्ष का नियम', 'The traditional rule of 36 years'), RULE],
  [t3('ଶନି, ଗୁରୁ, ରାହୁଙ୍କ ତାରିଖ', 'शनि, गुरु, राहु की तारीखें', 'Dates of Shani, Guru, Rahu'), t3('ଖଗୋଳ ଗଣନା; NASA/JPL Horizons ସହ ମିଳାଯାଇଛି', 'खगोल गणना; NASA/JPL Horizons से मिलाई गई', 'Astronomy; compared with NASA/JPL Horizons'), RULE],
];
const LEFT_OUT: Tri[] = [
  t3('ରତ୍ନ, ଶୁଭ ରଙ୍ଗ ଓ ଶୁଭ ଅଙ୍କ: ଯେଉଁ ଅଧ୍ୟାୟ ଆମେ ପଢ଼ିଛୁ, ସେଥିରେ ଏହା ନାହିଁ।', 'रत्न, शुभ रंग और शुभ अंक: जो अध्याय हमने पढ़े, उनमें ये नहीं हैं।', 'Gems, lucky colours and lucky numbers: they are not in the chapters we read.'),
  t3('ଆୟୁ, ମୃତ୍ୟୁ, ରୋଗ, ସନ୍ତାନ ହାନି, ଏବଂ ଜାତି ବା ସ୍ତ୍ରୀମାନଙ୍କ ବିଷୟରେ କଡ଼ା କଥା: ପୁସ୍ତକରେ ଅଛି, କିନ୍ତୁ ଆମେ ଛାପୁ ନାହୁଁ (†)।', 'आयु, मृत्यु, रोग, संतान हानि, और जाति या स्त्रियों के बारे में कठोर बातें: पुस्तक में हैं, पर हम नहीं छापते (†)।', 'Lifespan, death, illness, loss of children, and harsh words on caste or women: they are in the book, but we do not print them (†).'),
  t3('ପ୍ରତିଦିନର ଭବିଷ୍ୟବାଣୀ ଓ ନିଜେ ତିଆରି କରା ନମ୍ବର: ଏହାର କୌଣସି ଆଧାର ନାହିଁ।', 'हर दिन की भविष्यवाणी और अपने बनाए नंबर: इनका कोई आधार नहीं है।', 'Day-by-day predictions and scores of our own making: they rest on nothing.'),
];

const grid = (cols: number, gap: number | string): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap, alignItems: 'start' });
const SRC: React.CSSProperties = { color: '#6b5433' };

export function buildMahaPages(c: MahaContext) {
  const { chartData: cd, language, landscape, num } = c;
  const t = (x: Tri) => num(x[language]);
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const birthMs = new Date(cd.dateTime).getTime();
  const iso = (ms: number) => new Date(ms + Math.round((cd.timezone ?? 5.5) * 3600000)).toISOString().slice(0, 10);
  const day = (ms: number) => num(dateText(iso(ms), language));
  const age = (ms: number) => num(Math.max(0, Math.floor((ms - birthMs) / YEAR + 1e-6)));
  const signOf = Object.fromEntries(GRAHA_ORDER.map((p) => [p, cd.planets[p].signIndex])) as Record<PlanetName, number>;
  const lagna = cd.ascendantSignIndex;
  const moonSign = signOf.Chandra;
  const placeWords = (p: PlanetName) => t(placeOf(p, cd.planets));
  const signName = (i: number) => c.rashi(ZODIAC_SIGNS[i]);
  const running = (a: number, b: number) => c.now >= a && c.now < b;
  const split = landscape ? grid(2, 14) : undefined;

  /** The end of a sentence. */
  const stop = language === 'en' ? '.' : '।';

  const sourceText = (ch: number, v: string, p: string) =>
    num(
      v === 'note'
        ? L(`ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ ${ch}, ଟିପ୍ପଣୀ (ସତ୍ୟାଚାର୍ଯ୍ୟଙ୍କ ମତ), ପୃଷ୍ଠା ${p}`, `बृहज्जातक, अध्याय ${ch}, टिप्पणी (सत्याचार्य का मत), पृष्ठ ${p}`, `Brihat Jataka, chapter ${ch}, note (after Satyacharya), page ${p}`)
        : L(`ବୃହଜ୍ଜାତକ, ଅଧ୍ୟାୟ ${ch}, ଶ୍ଳୋକ ${v}, ପୃଷ୍ଠା ${p}`, `बृहज्जातक, अध्याय ${ch}, श्लोक ${v}, पृष्ठ ${p}`, `Brihat Jataka, chapter ${ch}, verse ${v}, page ${p}`)
    );

  /** One reading: what it is about, the words of the book, and right below where they stand. */
  const reading = (key: string, label: string, line: BookLine, color: string, like?: { planet: PlanetName; v: string; p: string }) => (
    <div key={key} data-maha-reading style={{ border: '1px solid #e7cf9a', borderLeft: `4px solid ${color}`, borderRadius: 6, background: '#fffdf6', padding: '7px 11px 8px', margin: '7px 0' }}>
      <div style={{ fontSize: 9.6, fontWeight: 800, color: '#7c1d18', lineHeight: 1.4 }}>{label}</div>
      <div style={{ fontSize: 11.4, lineHeight: 1.5, color: '#1c1917', fontWeight: 600, marginTop: 2 }}>
        {line.harsh
          ? L('ଏହି ଶ୍ଳୋକରେ କେବଳ କଡ଼ା କଥା ଅଛି। ତାହା ଆମେ ଏଠାରେ ଲେଖୁ ନାହୁଁ।', 'इस श्लोक में केवल कठोर बातें हैं। वे हम यहाँ नहीं लिखते।', 'This verse has only harsh words. We do not print them here.')
          : `${t(line.t)}${line.cut ? ' †' : ''}`}
      </div>
      <div style={{ fontSize: 8.4, lineHeight: 1.45, fontWeight: 700, marginTop: 3, ...SRC }}>
        {L('ସ୍ରୋତ: ', 'स्रोत: ', 'Source: ')}
        {sourceText(line.ch, line.v, line.p)}
        {like && ` • ${num(L(`ଶ୍ଳୋକ ${like.v} (ପୃଷ୍ଠା ${like.p}): ଏହି ଭାବରେ ଫଳ ${c.graha(like.planet)} ପରି`, `श्लोक ${like.v} (पृष्ठ ${like.p}): इस भाव में फल ${c.graha(like.planet)} जैसा`, `verse ${like.v} (page ${like.p}): in this house as with ${c.graha(like.planet)}`))}`}
      </div>
    </div>
  );

  /** Stands on every page with readings. */
  const readingFoot = (
    <div data-maha-foot style={{ fontSize: 8.4, lineHeight: 1.45, color: '#57534e', fontWeight: 600, marginTop: 6, textAlign: 'center' }}>
      {L('ଏହା ପୁରୁଣା ପୁସ୍ତକର କଥା, ଆମ ଶବ୍ଦରେ। ଭବିଷ୍ୟବାଣୀ ନୁହେଁ। † କଡ଼ା ଅଂଶ ଛାଡ଼ି ଦିଆଯାଇଛି।', 'यह पुरानी पुस्तक का कथन है, हमारे शब्दों में। भविष्यवाणी नहीं। † कठोर अंश छोड़ा गया है।', 'This is what the old book says, in our words. It is not a prediction. † harsh parts left out.')}
    </div>
  );

  /** The twelve houses in a row; the house in question is filled. */
  const houseStrip = (on: number) => (
    <div style={{ ...grid(12, 3), margin: '8px 0' }}>
      {cd.houses.map((h) => {
        const hot = h.houseNumber === on;
        return (
          <div key={h.houseNumber} style={{ borderRadius: 5, border: `1px solid ${hot ? '#7c1d18' : '#e7cf9a'}`, background: hot ? '#7c1d18' : '#fffaf0', color: hot ? '#fff7e0' : '#78350f', textAlign: 'center', padding: '3px 1px 5px' }}>
            <div style={{ fontSize: 10, fontWeight: 800, lineHeight: 1.4 }}>{num(h.houseNumber)}</div>
            <div style={{ fontSize: landscape ? 6.6 : 7.4, fontWeight: 700, lineHeight: 1.4 }}>{language === 'en' && landscape ? c.rashi(h.sign).slice(0, 5) : c.rashi(h.sign)}</div>
          </div>
        );
      })}
    </div>
  );

  const facts = (rows: [string, React.ReactNode][]) => (
    <table className="book-table !my-0">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}><td className="k" style={{ width: '36%' }}>{k}</td><td style={{ fontWeight: 600 }}>{v}</td></tr>
        ))}
      </tbody>
    </table>
  );

  const bullets = (list: Tri[], mark: (i: number) => string) =>
    list.map((x, i) => (
      <div key={i} style={{ display: 'flex', gap: 7, fontSize: 10, lineHeight: 1.5, color: '#292524', padding: '2px 0' }}>
        <b style={{ color: '#b45309', minWidth: 12 }}>{mark(i)}</b>
        <span style={{ minWidth: 0 }}>{t(x)}</span>
      </div>
    ));

  /** When the Mahadasha and the Antardashas of one graha run. */
  const dashaTimes = (planet: PlanetName) => {
    const main = cd.dashas.find((d) => d.planet === planet);
    const rows = cd.dashas.flatMap((m) =>
      (m.subDashas ?? []).filter((s) => s.planet === planet && !s.isPreBirth).map((s) => ({ maha: m.planet, start: Math.max(s.startMs ?? 0, birthMs), end: s.endMs ?? 0 }))
    );
    const n = Math.ceil(rows.length / (landscape ? 2 : 3));
    const cols = Array.from({ length: landscape ? 2 : 3 }, (_, k) => rows.slice(n * k, n * (k + 1)));
    return (
      <>
        <div className="book-subhead">{L(`${c.graha(planet)}ଙ୍କ ଦଶା କେବେ`, `${c.graha(planet)} की दशा कब`, `When the periods of ${c.graha(planet)} run`)}</div>
        <div style={{ fontSize: 10, lineHeight: 1.5, fontWeight: 700, color: '#292524', margin: '3px 0 5px' }}>
          {main && `${L('ମହାଦଶା', 'महादशा', 'Mahadasha')}: ${day(Math.max(main.startMs ?? 0, birthMs))} – ${day(main.endMs ?? 0)} (${num(ageSpanText(birthMs, main.startMs ?? 0, main.endMs ?? 0, language))})${stop} `}
          <span style={{ fontWeight: 600 }}>{L('ତଳେ: କେଉଁ ମହାଦଶା ଭିତରେ ଏହାର ଅନ୍ତର୍ଦ୍ଦଶା କେବେ।', 'नीचे: किस महादशा के भीतर इसकी अंतर्दशा कब।', 'Below: its Antardasha inside each Mahadasha.')}</span>
        </div>
        <div style={grid(landscape ? 2 : 3, 8)}>
          {cols.map((col, i) => (
            <table key={i} className="book-table !my-0">
              <tbody>
                {col.map((r) => (
                  <tr key={r.start} className={running(r.start, r.end) ? 'row-active' : ''}>
                    <td className="k" style={{ width: '25%' }}>{c.shortGraha(r.maha)}</td>
                    <td style={{ fontSize: language === 'or' ? 8 : 8.6 }}>{day(r.start)} – {day(r.end)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </>
    );
  };

  const measure = (p: PlanetName) => {
    const pos = cd.planets[p];
    const share = goodShare(pos.dignity, pos.isCombust);
    return (
      <div className="book-note" data-maha-measure>
        <b>{L('ପୁସ୍ତକର ନିଜ ମାପ:', 'पुस्तक का अपना नाप:', "The book's own measure:")}</b>{' '}
        {share
          ? `${L('ଗ୍ରହର ଏହି ସ୍ଥିତିରେ ଭଲ ଫଳର ଅଂଶ', 'ग्रह की इस स्थिति में अच्छे फल का अंश', 'share of the good result in this state')}: ${t(SHARE_WORDS[share])}${pos.isCombust ? L(' (ଗ୍ରହ ଅସ୍ତ)', ' (ग्रह अस्त है)', ' (the planet is combust)') : ''}${stop}`
          : L('ସମ ରାଶି ପାଇଁ ଏହି ଶ୍ଳୋକରେ କୌଣସି ଅଂଶ ଲେଖା ନାହିଁ।', 'सम राशि के लिए इस श्लोक में कोई अंश नहीं लिखा।', 'the verse names no share for a neutral sign.')}{' '}
        <span style={SRC}>({sourceText(SHARE_SOURCE.ch, SHARE_SOURCE.v, SHARE_SOURCE.p)})</span>
      </div>
    );
  };

  const factRows = (p: PlanetName): [string, React.ReactNode][] => {
    const pos = cd.planets[p];
    const node = p === 'Rahu' || p === 'Ketu';
    const s = node ? undefined : cd.shadbala.planets[p];
    const state = [pos.isRetrograde && !node ? L('ବକ୍ରୀ', 'वक्री', 'retrograde') : '', pos.isCombust ? L('ଅସ୍ତ', 'अस्त', 'combust') : ''].filter(Boolean).join(', ');
    const rows: [string, React.ReactNode][] = [
      [L('ସ୍ଥାନ', 'स्थान', 'Place'), placeWords(p)],
      [L('ଅଂଶ', 'अंश', 'Degree'), num(`${pos.deg}° ${String(pos.min).padStart(2, '0')}′ ${String(pos.sec).padStart(2, '0')}″`)],
      [L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), `${c.star(pos.nakshatra)}, ${L('ପାଦ', 'पाद', 'pada')} ${num(pos.pada)}`],
      [L('ନବାଂଶ', 'नवांश', 'Navamsha'), c.rashi(pos.navamshaSign)],
    ];
    if (state) rows.push([L('ଅବସ୍ଥା', 'अवस्था', 'State'), state]);
    if (s) rows.push([L('ଷଡ଼ବଳ', 'षड्बल', 'Shadbala'), `${num(s.totalRupas)} ${L('ରୂପ', 'रूप', 'rupas')} (${L('ଆବଶ୍ୟକ', 'आवश्यक', 'needed')} ${num(s.requiredRupas)})`]);
    rows.push([L('ଏହି ଭାବର ବିଷୟ', 'इस भाव के विषय', 'This house stands for'), t(HOUSE_MATTERS[pos.house - 1])]);
    return rows;
  };
  const top = (p: PlanetName) => (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <div style={{ width: 118, flexShrink: 0, textAlign: 'center' }}>
        <GrahaPic planet={p} size={104} style={{ margin: '0 auto' }} />
        <div style={{ fontSize: 13, fontWeight: 800, color: '#7c1d18', lineHeight: 1.4, marginTop: 2 }}>{c.graha(p)}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>{facts(factRows(p))}</div>
    </div>
  );

  const inHouse = (p: PlanetName) => {
    const pos = cd.planets[p];
    const r = planetInHouse(p, pos.house, pos.signIndex);
    if (!r) return null;
    const label = pos.house === 1
      ? L(`ଲଗ୍ନରେ ${c.graha(p)}`, `लग्न में ${c.graha(p)}`, `${c.graha(p)} in the Lagna`)
      : num(L(`ଭାବ ${pos.house} ରେ ${c.graha(p)}`, `भाव ${pos.house} में ${c.graha(p)}`, `${c.graha(p)} in house ${pos.house}`));
    return reading(`h-${p}`, label, r.line, GRAHA_COLOR[p], r.like);
  };
  const inSignLabel = (p: PlanetName) => L(`${signName(signOf[p])} ରାଶିରେ ${c.graha(p)}`, `${signName(signOf[p])} राशि में ${c.graha(p)}`, `${c.graha(p)} in ${signName(signOf[p])}`);
  const pairs = pairsTogether(signOf);
  const pairLabel = (a: PlanetName, b: PlanetName) => {
    const s = signName(signOf[a]);
    return L(`${c.graha(a)} ଓ ${c.graha(b)} ଏକା ରାଶିରେ (${s})`, `${c.graha(a)} और ${c.graha(b)} एक ही राशि में (${s})`, `${c.graha(a)} and ${c.graha(b)} in one sign (${s})`);
  };

  // ── How to read this book: stands beside the contents ─────────────────────
  const howToRead = (
    <div data-testid="maha-how-to-read" style={{ border: '1.5px solid #b45309', borderRadius: 8, background: '#fffaf0', padding: '9px 13px 11px' }}>
      <div style={{ fontSize: 12, fontWeight: 900, color: '#7c1d18', textAlign: 'center', marginBottom: 5 }}>{L('ପଢ଼ିବା ପୂର୍ବରୁ', 'पढ़ने से पहले', 'Before you read')}</div>
      {bullets(HOW, (i) => num(i + 1))}
    </div>
  );
  const apart = (((cd.planets.Chandra.longitude - cd.planets.Surya.longitude) % 360) + 360) % 360;
  const lit = (1 - Math.cos((apart * Math.PI) / 180)) / 2;
  const waxing = apart < 180;
  const R = 46;
  const bulge = Math.abs(1 - 2 * lit) * R;
  const birthMoon = (
    <>
      <div className="book-subhead">{L('ଜନ୍ମ ସମୟର ଚନ୍ଦ୍ର', 'जन्म के समय का चंद्रमा', 'The Moon at the birth')}</div>
      <div data-testid="maha-birth-moon" style={{ display: 'flex', gap: 16, alignItems: 'center', background: '#fffaf0', border: '1px solid #e7cf9a', borderRadius: 8, padding: '8px 14px', margin: '6px 0' }}>
        <svg width="96" height="96" viewBox="-48 -48 96 96" style={{ flexShrink: 0 }} aria-hidden="true">
          <circle r={R} fill="#33302f" />
          <path d={`M0,${-R} A${R},${R} 0 0 ${waxing ? 1 : 0} 0,${R} A${bulge},${R} 0 0 ${waxing === lit < 0.5 ? 0 : 1} 0,${-R}Z`} fill="#fbf3dc" />
          <circle r={R} fill="none" stroke="#9b7b3a" strokeWidth="1.4" />
        </svg>
        <div style={{ flex: 1, minWidth: 0 }}>
          {facts([
            [L('ଆଲୋକିତ ଭାଗ', 'चमकता भाग', 'Lit part'), `${num(Math.round(lit * 100))}%`],
            [L('ସୂର୍ଯ୍ୟଙ୍କଠାରୁ ଦୂରତା', 'सूर्य से दूरी', 'Distance from the Sun'), num(`${apart.toFixed(1)}°`)],
            [L('ପକ୍ଷ', 'पक्ष', 'Paksha'), waxing ? L('ଶୁକ୍ଳ (ଚନ୍ଦ୍ର ବଢ଼ୁଥିଲେ)', 'शुक्ल (चंद्र बढ़ रहा था)', 'Shukla (the Moon was growing)') : L('କୃଷ୍ଣ (ଚନ୍ଦ୍ର କମୁଥିଲେ)', 'कृष्ण (चंद्र घट रहा था)', 'Krishna (the Moon was waning)')],
          ])}
        </div>
      </div>
    </>
  );
  const methodTable = (
    <>
      {birthMoon}
      <div className="book-subhead">{L('ଏହି ବହି କିପରି ଗଣନା ହୋଇଛି', 'यह किताब कैसे गिनी गई', 'How this book was worked out')}</div>
      <table className="book-table">
        <tbody>
          {METHOD.map(([k, v], i) => <tr key={i}><td className="k" style={{ width: '22%' }}>{t(k)}</td><td>{t(v)}</td></tr>)}
        </tbody>
      </table>
    </>
  );

  // ── Chapter 4: Lagna and Moon ─────────────────────────────────────────────
  const lagnaLord = SIGN_LORDS_BY_INDEX[lagna];
  const guests = cd.houses[0].planets;
  const lagnaDeg = cd.ascendantDegree % 30;
  /** Which graha rules each house, and where that graha stands. */
  const lords = (
    <>
      <div className="book-subhead">{L('୧୨ ଭାବ ଓ ସେମାନଙ୍କ ସ୍ୱାମୀ', '१२ भाव और उनके स्वामी', 'The 12 houses and their lords')}</div>
      <div style={grid(landscape ? 1 : 2, 8)}>
        {(landscape ? [0] : [0, 6]).map((from) => (
          <table key={from} className="book-table book-whole !my-0" data-maha-lords>
            <thead>
              <tr>
                <th style={{ width: '14%' }}>{L('ଭାବ', 'भाव', 'No.')}</th>
                <th style={{ width: '26%' }}>{L('ରାଶି', 'राशि', 'Sign')}</th>
                <th style={{ width: '26%' }}>{L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}</th>
                <th>{L('ସ୍ୱାମୀ କେଉଁଠି', 'स्वामी कहाँ', 'Lord stands in')}</th>
              </tr>
            </thead>
            <tbody>
              {cd.houses.slice(from, from + (landscape ? 12 : 6)).map((h) => {
                const lord = SIGN_LORDS_BY_INDEX[h.signIndex];
                return (
                  <tr key={h.houseNumber}>
                    <td className="k">{num(h.houseNumber)}</td>
                    <td>{c.rashi(h.sign)}</td>
                    <td><GrahaWord planet={lord} size={13}>{c.shortGraha(lord)}</GrahaWord></td>
                    <td>{num(L(`ଭାବ ${cd.planets[lord].house}`, `भाव ${cd.planets[lord].house}`, `${cd.planets[lord].house}`))}, {signName(signOf[lord])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
      </div>
    </>
  );
  const lagnaPage = (
    <div>
      <ChapterHead graha={lagnaLord}>{L('ଅଧ୍ୟାୟ ୪ — ଆପଣଙ୍କ ଲଗ୍ନ', 'अध्याय ४ — आपका लग्न', 'Chapter 4 — Your Lagna')}</ChapterHead>
      <div style={split}>
        <div>
          <div style={{ display: landscape ? 'block' : 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ width: landscape ? 330 : 290, flexShrink: 0, margin: landscape ? '0 auto 8px' : undefined }}>{c.chart(L('ଲଗ୍ନ କୁଣ୍ଡଳୀ', 'लग्न कुण्डली', 'Lagna chart'), cd.houses, cd.ascendantSign)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              {facts([
                [L('ଲଗ୍ନ', 'लग्न', 'Lagna'), `${signName(lagna)} ${num(`${Math.floor(lagnaDeg)}° ${String(Math.floor((lagnaDeg % 1) * 60)).padStart(2, '0')}′`)}`],
                [L('ଲଗ୍ନର ସ୍ୱାମୀ', 'लग्न का स्वामी', 'Lord of the Lagna'), placeWords(lagnaLord)],
                [L('ଲଗ୍ନରେ ଗ୍ରହ', 'लग्न में ग्रह', 'Planets in the Lagna'), guests.length ? guests.map(c.graha).join(', ') : L('କେହି ନାହିଁ', 'कोई नहीं', 'none')],
                [L('ନବାଂଶ ଲଗ୍ନ', 'नवांश लग्न', 'Navamsha Lagna'), c.rashi(cd.vargas.D9.ascendantSign)],
              ])}
            </div>
          </div>
          {houseStrip(1)}
        </div>
        <div>
          {reading('lagna', L(`${signName(lagna)} ଲଗ୍ନରେ ଜନ୍ମ`, `${signName(lagna)} लग्न में जन्म`, `Born with ${signName(lagna)} rising`), LAGNA_SIGN[lagna], GRAHA_COLOR[lagnaLord])}
          {guests.map(inHouse)}
          <div className="book-note">
            {L('ଲଗ୍ନ ହେଉଛି ଜନ୍ମ ସମୟରେ ପୂର୍ବ ଦିଗରେ ଉଠୁଥିବା ରାଶି। ପ୍ରାୟ ଦୁଇ ଘଣ୍ଟାରେ ଏହା ବଦଳେ, ତେଣୁ ଏକା ଦିନରେ ଜନ୍ମ ଦୁଇ ଜଣଙ୍କ ଲଗ୍ନ ଅଲଗା ହୋଇପାରେ।', 'लग्न वह राशि है जो जन्म के समय पूर्व दिशा में उग रही थी। यह लगभग दो घंटे में बदलती है, इसलिए एक ही दिन जन्मे दो लोगों का लग्न अलग हो सकता है।', 'The Lagna is the sign that was rising in the east at the birth. It changes about every two hours, so two people born on one day may have different ones.')}
          </div>
          {landscape && lords}
        </div>
      </div>
      {!landscape && lords}
      {readingFoot}
    </div>
  );

  const star = c.star(cd.planets.Chandra.nakshatra);
  const moonLord = SIGN_LORDS_BY_INDEX[moonSign];
  const moonPage = (
    <div>
      <ChapterHead graha="Chandra">{L('ଅଧ୍ୟାୟ ୪ — ଆପଣଙ୍କ ଚନ୍ଦ୍ର ଓ ନକ୍ଷତ୍ର', 'अध्याय ४ — आपका चंद्र और नक्षत्र', 'Chapter 4 — Your Moon and nakshatra')}</ChapterHead>
      <div style={split}>
        <div>
          {top('Chandra')}
          {houseStrip(cd.planets.Chandra.house)}
          {landscape && dashaTimes('Chandra')}
        </div>
        <div>
          {reading('nak', L(`${star} ନକ୍ଷତ୍ରରେ ଜନ୍ମ`, `${star} नक्षत्र में जन्म`, `Born in ${star}`), MOON_NAKSHATRA[cd.planets.Chandra.nakshatraIndex - 1], GRAHA_COLOR.Chandra)}
          {reading('sign', inSignLabel('Chandra'), MOON_SIGN[moonSign], GRAHA_COLOR.Chandra)}
          {inHouse('Chandra')}
          <div className="book-note">
            <b>{L('ରାଶିର ଫଳ କେବେ ପୂରା:', 'राशि का फल कब पूरा:', 'When the reading of the sign is whole:')}</b>{' '}
            {L(
              `ଚନ୍ଦ୍ର, ତାଙ୍କ ରାଶି ଓ ରାଶିର ସ୍ୱାମୀ (ଏଠାରେ ${c.graha(moonLord)}) ତିନିଟିଯାକ ବଳବାନ ଥିଲେ ପୂରା; ଦୁଇଟି ଥିଲେ କମ୍, ଗୋଟିଏ ଥିଲେ ଆହୁରି କମ୍।`,
              `चंद्र, उसकी राशि और राशि का स्वामी (यहाँ ${c.graha(moonLord)}) तीनों बलवान हों तो पूरा; दो हों तो कम, एक हो तो और कम।`,
              `when the Moon, its sign and the lord of that sign (here ${c.graha(moonLord)}) are all strong; less with two of them, still less with one.`
            )}{' '}
            <span style={SRC}>({sourceText(17, '13', '164')})</span>
          </div>
          {measure('Chandra')}
        </div>
      </div>
      {!landscape && dashaTimes('Chandra')}
      {readingFoot}
    </div>
  );

  // ── Chapter 6: the other planets, one page each ───────────────────────────
  const grahaPage = (p: PlanetName): MahaPage => {
    const line = PLANET_SIGN[p]?.[signOf[p]];
    return {
      id: `maha_${p}`,
      title: c.graha(p),
      body: (
        <div>
          <ChapterHead graha={p}>{L(`ଅଧ୍ୟାୟ ୬ — ${c.graha(p)}`, `अध्याय ६ — ${c.graha(p)}`, `Chapter 6 — ${c.graha(p)}`)}</ChapterHead>
          <div style={split}>
            <div>
              {top(p)}
              {houseStrip(cd.planets[p].house)}
              {landscape && dashaTimes(p)}
            </div>
            <div>
              {line && reading('sign', inSignLabel(p), line, GRAHA_COLOR[p])}
              {inHouse(p)}
              {p === 'Shukra' && signOf.Shukra === 11 && reading('meena', L('ମୀନରେ ଶୁକ୍ର, ଯେକୌଣସି ଭାବରେ', 'मीन में शुक्र, किसी भी भाव में', 'Venus in Pisces, in any house'), VENUS_IN_MEENA, GRAHA_COLOR.Shukra)}
              {pairs.filter((x) => x.a === p || x.b === p).map((x) => reading(x.a + x.b, pairLabel(x.a, x.b), x.line, GRAHA_COLOR[p]))}
              {measure(p)}
            </div>
          </div>
          {!landscape && dashaTimes(p)}
          {readingFoot}
        </div>
      ),
    };
  };

  const nodesPage = (
    <div>
      <ChapterHead graha="Rahu">{L('ଅଧ୍ୟାୟ ୬ — ରାହୁ ଓ କେତୁ', 'अध्याय ६ — राहु और केतु', 'Chapter 6 — Rahu and Ketu')}</ChapterHead>
      <div style={split}>
        {(['Rahu', 'Ketu'] as PlanetName[]).map((p) => (
          <div key={p} style={{ marginBottom: 10 }}>
            {top(p)}
            {dashaTimes(p)}
          </div>
        ))}
      </div>
      <div className="book-note" data-testid="maha-nodes-note">
        <b>{L('ଏଠାରେ ଫଳ କାହିଁକି ନାହିଁ:', 'यहाँ फल क्यों नहीं है:', 'Why there is no reading here:')}</b>{' '}
        {num(L('ବୃହଜ୍ଜାତକର ଯେଉଁ ଅଧ୍ୟାୟ (18 ଓ 20) ଗ୍ରହଙ୍କ ରାଶି ଓ ଭାବର ଫଳ କହେ, ସେଥିରେ ରାହୁ ଓ କେତୁଙ୍କ କଥା ନାହିଁ। ତେଣୁ ଆମେ ନିଜ ଆଡ଼ୁ କିଛି ଯୋଡ଼ି ନାହୁଁ। ସ୍ଥାନ ଓ ତାରିଖ ଗଣନାରୁ।', 'बृहज्जातक के जो अध्याय (18 और 20) ग्रहों की राशि और भाव का फल कहते हैं, उनमें राहु और केतु की बात नहीं है। इसलिए हमने अपनी तरफ से कुछ नहीं जोड़ा। स्थान और तारीखें गणना से हैं।', 'The chapters of the Brihat Jataka on planets in signs and houses (18 and 20) do not speak of Rahu and Ketu. So we added nothing of our own. Places and dates are worked out.'))}
      </div>
    </div>
  );

  // ── Chapter 7: yogas ──────────────────────────────────────────────────────
  const ly = lunarYoga(signOf);
  const lunar = LUNAR_YOGA[ly.id];
  const named = (list: PlanetName[]) => (list.length ? list.map(c.graha).join(', ') : L('କେହି ନାହିଁ', 'कोई नहीं', 'none'));
  const otherYogas = cd.yogas.filter((y) => !/kemadruma|grahan|chandal/.test(y.id)).slice(0, 8);
  const yogaPage = (
    <div>
      <ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୭ — ଆପଣଙ୍କ କୁଣ୍ଡଳୀର ଯୋଗ', 'अध्याय ७ — आपकी कुंडली के योग', 'Chapter 7 — The yogas of your chart')}</ChapterHead>
      <div style={split}>
        <div>
          <div className="book-subhead">{L('ଚନ୍ଦ୍ରରୁ ଗଣା ଯୋଗ', 'चंद्र से गिना योग', 'The yoga counted from the Moon')}</div>
          <div style={{ fontSize: 10, lineHeight: 1.5, color: '#292524', fontWeight: 600 }}>
            <b>{t(lunar.name)}</b>: {t(lunar.rule)}{stop} {ly.planets.length > 0 && `${L('ଏଠାରେ', 'यहाँ', 'Here')}: ${named(ly.planets)}${stop}`} <span style={SRC}>({sourceText(13, '3', '137')})</span>
          </div>
          <div data-maha-from-moon style={{ ...grid(12, 3), margin: '7px 0' }}>
            {Array.from({ length: 12 }, (_, i) => (moonSign + i) % 12).map((s, i) => {
              const here = GRAHA_ORDER.filter((p) => signOf[p] === s);
              const near = i === 1 || i === 11;
              return (
                <div key={s} style={{ borderRadius: 5, border: `1px solid ${near ? '#b45309' : '#e7cf9a'}`, background: i === 0 ? '#7c1d18' : near ? '#fdeec4' : '#fffaf0', color: i === 0 ? '#fff7e0' : '#78350f', textAlign: 'center', padding: '3px 1px 5px', minHeight: 62 }}>
                  <div style={{ fontSize: 9.6, fontWeight: 800, lineHeight: 1.4 }}>{num(i + 1)}</div>
                  {here.map((p) => <div key={p} style={{ fontSize: landscape ? 6.6 : 7.6, fontWeight: 700, lineHeight: 1.35 }}>{c.shortGraha(p)}</div>)}
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 8.6, lineHeight: 1.45, fontWeight: 600, color: '#57534e' }}>
            {num(L('ଚନ୍ଦ୍ରଙ୍କ ରାଶି = 1। ହଳଦିଆ: ଚନ୍ଦ୍ରଙ୍କ ଦୁଇ ପାଖର ରାଶି (2 ଓ 12); ଯୋଗ ଏଥିରୁ ଦେଖାଯାଏ।', 'चंद्र की राशि = 1। पीला: चंद्र के दोनों ओर की राशि (2 और 12); योग इन्हीं से देखा जाता है।', 'Sign of the Moon = 1. Yellow: the signs on both sides of the Moon (2 and 12), which decide the yoga.'))}
          </div>
          {reading('lunar', t(lunar.name), lunar.line, GRAHA_COLOR.Chandra)}
          {ly.planets.map((p) => YOGA_PLANET[p] && reading(`y-${p}`, L(`ଏହି ଯୋଗରେ ${c.graha(p)}`, `इस योग में ${c.graha(p)}`, `${c.graha(p)} in this yoga`), YOGA_PLANET[p]!, GRAHA_COLOR[p]))}
          <div className="book-note">
            <b>{L('ବୁଧ, ଗୁରୁ, ଶୁକ୍ର 3, 6, 10, 11 ରେ:', 'बुध, गुरु, शुक्र 3, 6, 10, 11 में:', 'Mercury, Jupiter, Venus in the 3rd, 6th, 10th or 11th:').replace(/\d+/g, (x) => num(x))}</b>{' '}
            {L('ଲଗ୍ନରୁ', 'लग्न से', 'from the Lagna')}: {named(upachayaBenefics(signOf, lagna))} • {L('ଚନ୍ଦ୍ରରୁ', 'चंद्र से', 'from the Moon')}: {named(upachayaBenefics(signOf, moonSign))}{stop}{' '}
            {L('ପୁସ୍ତକ ଏହାକୁ ଧନ ସହ ଯୋଡ଼େ; ଯେତେ ଅଧିକ ଗ୍ରହ, ସେତେ ଅଧିକ।', 'पुस्तक इसे धन से जोड़ती है; जितने अधिक ग्रह, उतना अधिक।', 'The book links this with wealth; the more planets, the more of it.')} <span style={SRC}>({sourceText(13, '9', '141')})</span>
          </div>
        </div>
        <div>
          {pairs.length > 0 && <div className="book-subhead">{L('ଏକା ରାଶିରେ ଦୁଇ ଗ୍ରହ', 'एक राशि में दो ग्रह', 'Two planets in one sign')}</div>}
          {pairs.length > 0 && pairs.length <= 3 && pairs.map((x) => reading(x.a + x.b, pairLabel(x.a, x.b), x.line, GRAHA_COLOR[x.a]))}
          {pairs.length > 3 && (
            <table className="book-table">
              <tbody>
                {pairs.map((x) => (
                  <tr key={x.a + x.b}>
                    <td className="k" style={{ width: '26%' }}>{c.graha(x.a)} + {c.graha(x.b)}</td>
                    <td>
                      {x.line.harsh ? L('କେବଳ କଡ଼ା କଥା; ଲେଖା ହୋଇ ନାହିଁ', 'केवल कठोर बातें; नहीं लिखी गईं', 'only harsh words; not printed') : `${t(x.line.t)}${x.line.cut ? ' †' : ''}`}{' '}
                      <span style={{ ...SRC, fontSize: 8.2 }}>({sourceText(x.line.ch, x.line.v, x.line.p)})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {otherYogas.length > 0 && (
            <>
              <div className="book-subhead">{L('ଅନ୍ୟ ଯୋଗ (କେବଳ ନିୟମ)', 'दूसरे योग (केवल नियम)', 'Other yogas (the rule only)')}</div>
              <table className="book-table">
                <tbody>
                  {otherYogas.map((y) => <tr key={y.id}><td className="k" style={{ width: '30%' }}>{y.name[language]}</td><td>{num(y.description[language])}</td></tr>)}
                </tbody>
              </table>
              <div className="book-note">
                {L('ଏହି ଯୋଗମାନଙ୍କ ମୂଳ ଶ୍ଳୋକ ଆମେ ଏପର୍ଯ୍ୟନ୍ତ ଦେଖି ନାହୁଁ। ତେଣୁ କେବଳ ଯୋଗ ହେବାର ନିୟମ ଲେଖାଯାଇଛି, ଫଳ ନୁହେଁ।', 'इन योगों का मूल श्लोक हमने अभी नहीं देखा है। इसलिए केवल योग बनने का नियम लिखा है, फल नहीं।', 'We have not yet seen the original verses of these yogas. So only the rule that makes them is given, not a result.')}
              </div>
            </>
          )}
        </div>
      </div>
      {readingFoot}
    </div>
  );

  // ── Chapter 8: the 16 divisional charts ───────────────────────────────────
  const vargaPages: MahaPage[] = [0, 1, 2].map((k) => ({
    id: k ? `maha_varga_${k + 1}` : 'maha_varga',
    title: L('ବର୍ଗ ଚକ୍ର', 'वर्ग चक्र', 'Divisional charts'),
    body: (
      <div>
        <ChapterHead graha="Budha">{L(`ଅଧ୍ୟାୟ ୮ — ୧୬ ବର୍ଗ ଚକ୍ର (${num(k + 1)}/${num(3)})`, `अध्याय ८ — १६ वर्ग चक्र (${num(k + 1)}/${num(3)})`, `Chapter 8 — The 16 divisional charts (${k + 1}/3)`)}</ChapterHead>
        <div style={{ ...grid(landscape ? 3 : 2, landscape ? '6px 12px' : '8px 20px'), padding: landscape || k === 2 ? undefined : '0 42px' }}>
          {VARGAS.slice(k * 6, k * 6 + 6).map((v) => {
            const g = cd.vargas[v];
            return (
              <div key={v} data-varga={v}>
                {c.chart(num(`${g.name[language]} (${v})`), g.houses, g.ascendantSign)}
                <div style={{ fontSize: 8.6, lineHeight: 1.45, color: '#57534e', fontWeight: 600, marginTop: 2 }}>
                  {num(L(`ରାଶିର ${g.division} ଭାଗ`, `राशि के ${g.division} भाग`, `A sign in ${g.division} part${g.division > 1 ? 's' : ''}`))} • {L('ବିଷୟ', 'विषय', 'looked at for')}: {t(VARGA_MATTERS[v])}
                </div>
              </div>
            );
          })}
        </div>
        {k === 2 && (
          <div className="book-note">
            {num(L('ବଡ଼ ଭାଗର ଚକ୍ର ଜନ୍ମ ସମୟ ଉପରେ ବହୁତ ନିର୍ଭର କରେ: D60 ର ଲଗ୍ନ ପ୍ରାୟ 2 ମିନିଟରେ ବଦଳେ। ଜନ୍ମ ସମୟ ଠିକ୍ ଜଣା ନ ଥିଲେ ଏହାକୁ ବେଶି ଗୁରୁତ୍ୱ ଦିଅନ୍ତୁ ନାହିଁ।', 'बड़े भागों के चक्र जन्म समय पर बहुत टिके होते हैं: D60 का लग्न लगभग 2 मिनट में बदल जाता है। जन्म समय पक्का न हो तो इन्हें अधिक महत्व न दें।', 'Charts of many parts hang on the birth time: the Lagna of D60 changes about every 2 minutes. If the time is unsure, do not lean on them.'))}
          </div>
        )}
      </div>
    ),
  }));
  const matrix = (list: VargaType[]) => (
    <table className={`book-table book-whole${language === 'en' ? ' book-tight' : ''}`} style={{ fontSize: language === 'en' ? 7.4 : 8.8 }}>
      <thead>
        <tr>
          <th style={{ width: '15%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
          {list.map((v) => <th key={v} style={{ textAlign: 'center' }}>{num(v)}</th>)}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="k">{L('ଲଗ୍ନ', 'लग्न', 'Lagna')}</td>
          {list.map((v) => <td key={v} style={{ textAlign: 'center' }}>{signName(cd.vargas[v].ascendantSignIndex)}</td>)}
        </tr>
        {GRAHA_ORDER.map((p) => (
          <tr key={p}>
            <td className="k"><GrahaWord planet={p} size={13}>{c.shortGraha(p)}</GrahaWord></td>
            {list.map((v) => {
              const h = cd.vargas[v].houses.find((x) => x.planets.includes(p));
              const same = !!h && v !== 'D1' && h.signIndex === signOf[p];
              return <td key={v} style={{ textAlign: 'center', fontWeight: same ? 800 : 500, background: same ? '#fdeec4' : undefined }}>{h ? signName(h.signIndex) : '—'}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
  vargaPages.push({
    id: 'maha_varga_table',
    title: L('ବର୍ଗ ତାଲିକା', 'वर्ग तालिका', 'Table of the divisions'),
    body: (
      <div>
        <ChapterHead graha="Budha">{L('ଅଧ୍ୟାୟ ୮ — ସବୁ ବର୍ଗରେ ପ୍ରତି ଗ୍ରହର ରାଶି', 'अध्याय ८ — हर वर्ग में हर ग्रह की राशि', 'Chapter 8 — The sign of each planet in every division')}</ChapterHead>
        <div style={split}>
          {matrix(VARGAS.slice(0, 8))}
          {matrix(VARGAS.slice(8))}
        </div>
        <div className="book-note">{num(L('ହଳଦିଆ ଘର: ଗ୍ରହ ସେହି ବର୍ଗରେ ମଧ୍ୟ ଜନ୍ମ କୁଣ୍ଡଳୀର ରାଶିରେ ଅଛି। D9 ରେ ଏହାକୁ ବର୍ଗୋତ୍ତମ କହନ୍ତି।', 'पीले घर: ग्रह उस वर्ग में भी जन्म कुंडली वाली ही राशि में है। D9 में इसे वर्गोत्तम कहते हैं।', 'Yellow: the planet keeps the sign of the birth chart in that division too. In D9 this is called Vargottama.'))}</div>
      </div>
    ),
  });

  // ── Chapters 9 and 10: the periods, a box for each ────────────────────────
  const box = (key: string | number, head: string, sub: string, active: boolean, rows: { name: string; from: number; to: number }[]) => (
    <div key={key} data-maha-box style={{ border: `1px solid ${active ? '#7c1d18' : '#d9b56a'}`, borderRadius: 6, overflow: 'hidden', background: '#fffdf8' }}>
      <div style={{ background: active ? '#7c1d18' : '#fbe9bd', color: active ? '#fff7e0' : '#78350f', padding: '3px 6px 4px' }}>
        <div style={{ fontSize: 9.8, fontWeight: 800, lineHeight: 1.4 }}>{head}</div>
        <div style={{ fontSize: 8, fontWeight: 700, lineHeight: 1.4 }}>{sub}</div>
      </div>
      <div style={{ padding: '3px 0 4px' }}>
        {rows.map((r) => (
          <div key={r.from} style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontSize: 8.8, lineHeight: 1.62, padding: '0 6px', ...(running(r.from, r.to) ? { background: '#fef08a', fontWeight: 800 } : {}) }}>
            <span style={{ fontWeight: 700 }}>{r.name}</span>
            <span>{day(Math.max(r.from, birthMs))}</span>
          </div>
        ))}
      </div>
    </div>
  );
  const boxes = grid(landscape ? 5 : 3, 7);
  const first = cd.dashas[0];
  const firstLeft = spanText((first.endMs ?? birthMs) - birthMs, language);
  const dashaRule = (
    <>
      <div className="book-subhead">{L('କେଉଁ ନକ୍ଷତ୍ରରେ ଜନ୍ମ ହେଲେ କାହା ଦଶାରୁ ଆରମ୍ଭ', 'किस नक्षत्र में जन्म से किसकी दशा शुरू', 'Which period a birth nakshatra begins with')}</div>
      <table className="book-table" data-maha-dasha-rule>
        <tbody>
          {DASHA_LORDS.map(({ planet, years }, k) => {
            const mine = planet === first.planet;
            return (
              <tr key={planet} className={mine ? 'row-active' : ''}>
                <td className="k" style={{ width: '20%' }}><GrahaWord planet={planet} size={13}>{c.shortGraha(planet)}</GrahaWord></td>
                <td style={{ width: '14%' }}>{num(years)} {L('ବର୍ଷ', 'वर्ष', 'years')}</td>
                <td>{[k, k + 9, k + 18].map((n) => NAKSHATRA_NAMES_TRILINGUAL[n][language]).join(', ')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="book-note">
        {num(L(
          `ଚନ୍ଦ୍ର ଜନ୍ମ ନକ୍ଷତ୍ରର ଯେତିକି ଭାଗ ପାର କରିସାରିଥିଲେ, ପ୍ରଥମ ଦଶାର ସେତିକି ଭାଗ ବିତିଯାଇଥାଏ। ଏଠାରେ ${c.graha(first.planet)} ଦଶାର ${firstLeft} ବାକି ଥିଲା।`,
          `चंद्र जन्म नक्षत्र का जितना भाग पार कर चुका था, पहली दशा का उतना भाग बीता माना जाता है। यहाँ ${c.graha(first.planet)} की दशा के ${firstLeft} बाकी थे।`,
          `The part of its nakshatra the Moon had already crossed is the part of the first period already spent. Here ${firstLeft} of ${c.graha(first.planet)} were left.`
        ))}
      </div>
    </>
  );
  const dashaPages: MahaPage[] = cd.dashas.map((m, i) => ({
    id: i ? `maha_dasha_${i + 1}` : 'maha_dasha',
    title: `${L('ମହାଦଶା', 'महादशा', 'Mahadasha')}: ${c.graha(m.planet)}`,
    body: (
      <div>
        <ChapterHead graha={m.planet}>{L(`ଅଧ୍ୟାୟ ୯ — ${c.graha(m.planet)} ମହାଦଶା`, `अध्याय ९ — ${c.graha(m.planet)} महादशा`, `Chapter 9 — Mahadasha of ${c.graha(m.planet)}`)}</ChapterHead>
        <div style={{ fontSize: 10, lineHeight: 1.5, fontWeight: 700, color: '#292524', marginBottom: 6 }}>
          {day(Math.max(m.startMs ?? 0, birthMs))} – {day(m.endMs ?? 0)} • {num(ageSpanText(birthMs, m.startMs ?? 0, m.endMs ?? 0, language))} • {placeWords(m.planet)}
        </div>
        <div style={boxes}>
          {(m.subDashas ?? []).filter((a) => !a.isPreBirth).map((a) =>
            box(
              a.planet,
              `${c.shortGraha(m.planet)} – ${c.shortGraha(a.planet)}`,
              `${day(Math.max(a.startMs ?? 0, birthMs))} – ${day(a.endMs ?? 0)}`,
              running(a.startMs ?? 0, a.endMs ?? 0),
              (a.subDashas ?? []).filter((p) => !p.isPreBirth).map((p) => ({ name: c.shortGraha(p.planet), from: p.startMs ?? 0, to: p.endMs ?? 0 }))
            )
          )}
        </div>
        {i === 0 && dashaRule}
        <div className="book-note">{L('ପ୍ରତି ବାକ୍ସ ଗୋଟିଏ ଅନ୍ତର୍ଦ୍ଦଶା; ଭିତରେ ପ୍ରତ୍ୟନ୍ତର୍ଦ୍ଦଶା ଆରମ୍ଭର ତାରିଖ। ପରର ତାରିଖରେ ଆଗରଟି ଶେଷ ହୁଏ।', 'हर डिब्बा एक अंतर्दशा है; भीतर प्रत्यंतर्दशा शुरू होने की तारीख। अगली तारीख पर पिछली पूरी होती है।', 'Each box is one Antardasha; inside, the day each Pratyantardasha begins. One ends where the next begins.')}</div>
      </div>
    ),
  }));

  const yogini = yoginiDashas(cd.planets.Chandra.longitude, birthMs, 24);
  const yoginiPages: MahaPage[] = [0, 1].map((k) => ({
    id: k ? `maha_yogini_${k + 1}` : 'maha_yogini',
    title: L('ଯୋଗିନୀ ଦଶା', 'योगिनी दशा', 'Yogini dasha'),
    body: (
      <div>
        <ChapterHead graha="Shukra">{L(`ଅଧ୍ୟାୟ ୧୦ — ଯୋଗିନୀ ଦଶା (${num(k + 1)}/${num(2)})`, `अध्याय १० — योगिनी दशा (${num(k + 1)}/${num(2)})`, `Chapter 10 — Yogini dasha (${k + 1}/2)`)}</ChapterHead>
        <div style={grid(landscape ? 4 : 3, 7)}>
          {yogini.slice(k * 12, (k + 1) * 12).map((m) =>
            box(
              m.startMs,
              `${t(YOGINIS[m.yogini].name)} (${c.shortGraha(YOGINIS[m.yogini].lord)})`,
              `${day(m.startMs)} – ${day(m.endMs)}`,
              running(m.startMs, m.endMs),
              m.subs.map((s) => ({ name: t(YOGINIS[s.yogini].name), from: s.startMs, to: s.endMs }))
            )
          )}
        </div>
        {k === 0 && (
          <div className="book-note">
            {num(L('ପାରମ୍ପରିକ ନିୟମ: ଜନ୍ମ ନକ୍ଷତ୍ରର ସଂଖ୍ୟାରେ 3 ଯୋଡ଼ି 8ରେ ଭାଗ, ଯାହା ବଳେ ସେହି ଯୋଗିନୀରୁ ଆରମ୍ଭ। ଆଠ ଯୋଗିନୀ ମିଶି 36 ବର୍ଷ। ନିୟମଟି ଅନେକ ପ୍ରକାଶିତ ଲେଖା ସହ ମିଳାଯାଇଛି; ମୂଳ ଶ୍ଳୋକ ଆମେ ଦେଖି ନାହୁଁ, ତେଣୁ ଫଳ ଲେଖା ନାହିଁ।', 'पारंपरिक नियम: जन्म नक्षत्र की संख्या में 3 जोड़कर 8 से भाग, जो बचे उसी योगिनी से शुरू। आठों योगिनी मिलकर 36 वर्ष। नियम कई प्रकाशित लेखों से मिलाया गया है; मूल श्लोक हमने नहीं देखा, इसलिए फल नहीं लिखा।', 'The traditional rule: add 3 to the number of the birth nakshatra and divide by 8; the remainder names the first Yogini. All eight take 36 years. The rule agrees with several published descriptions; we have not seen the original verse, so no result is given.'))}
          </div>
        )}
      </div>
    ),
  }));

  // ── Chapter 11: the slow planets through a life ───────────────────────────
  const shani = lifeSteps('saturn', birthMs, moonSign);
  const guru = lifeSteps('jupiter', birthMs, moonSign);
  const rahu = lifeSteps('rahu', birthMs, moonSign);
  const phaseWord = (s: LifeStep) => {
    const ph = phaseOf(s, moonSign);
    if (!ph) return '';
    return ph === 'kantaka' || ph === 'ashtama' ? L('ଢାୟା', 'ढैया', 'Dhaiya') : `${L('ସାଢ଼େସାତି', 'साढ़ेसाती', 'Sade Sati')} ${num(ph.slice(-1))}`;
  };
  const stepTable = (steps: LifeStep[], cols: number, extra?: { head: string; of: (s: LifeStep) => string; mark?: boolean }, next = Infinity) => {
    const n = Math.ceil(steps.length / cols);
    const td: React.CSSProperties = { padding: '2px 4px 3.5px' };
    return (
      <div style={grid(cols, 8)}>
        {Array.from({ length: cols }, (_, k) => (
          <table key={k} className="book-table book-whole !my-0" style={{ fontSize: extra && language === 'en' ? 7.8 : 8.4 }}>
            <thead>
              <tr>
                <th style={{ width: extra ? '29%' : '36%', padding: '3px 4px 4px' }}>{L('କେବେଠାରୁ', 'कब से', 'From')}</th>
                <th style={{ padding: '3px 4px 4px' }}>{L('ରାଶି', 'राशि', 'Sign')}</th>
                <th style={{ width: extra ? '15%' : '18%', padding: '3px 1px 4px', textAlign: 'center', whiteSpace: 'nowrap' }}>{L('ଚନ୍ଦ୍ରରୁ', 'चंद्र से', 'Moon')}</th>
                <th style={{ width: '12%', padding: '3px 2px 4px', textAlign: 'center', whiteSpace: 'nowrap' }}>{L('ବୟସ', 'उम्र', 'Age')}</th>
                {extra && <th style={{ width: '25%', padding: '3px 4px 4px' }}>{extra.head}</th>}
              </tr>
            </thead>
            <tbody>
              {steps.slice(k * n, (k + 1) * n).map((s, i) => {
                const word = extra?.of(s) ?? '';
                return (
                  <tr key={s.at} className={running(s.at, steps[k * n + i + 1]?.at ?? next) ? 'row-active' : ''}>
                    <td style={td}>{day(s.at)}</td>
                    <td style={{ ...td, fontWeight: 700 }}>{signName(s.sign)}{s.back ? ' *' : ''}</td>
                    <td style={{ ...td, textAlign: 'center' }}>{num(s.fromMoon)}</td>
                    <td style={{ ...td, padding: '2px 1px 3.5px', textAlign: 'center', whiteSpace: 'nowrap' }}>{age(s.at)}</td>
                    {extra && <td style={{ ...td, fontWeight: 700, color: extra.mark ? '#9a3412' : undefined, background: extra.mark && word ? '#fdeec4' : undefined }}>{word || '—'}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
      </div>
    );
  };
  const lifeNote = L(
    '* ବକ୍ରୀ ହୋଇ ପଛ ରାଶିକୁ ଫେରିଛି। ତାରିଖ ଜନ୍ମ ସ୍ଥାନର ଘଣ୍ଟା ଅନୁସାରେ; ମଧ୍ୟରାତ୍ରି ପାଖର ବଦଳ ଗୋଟିଏ ଦିନ ଆଗ ପଛ ହୋଇପାରେ।',
    '* वक्री होकर पिछली राशि में लौटा है। तारीखें जन्म स्थान की घड़ी से हैं; आधी रात के पास का बदलाव एक दिन आगे-पीछे हो सकता है।',
    '* went back into the previous sign (retrograde). Dates by the clock of the birth place; a change near midnight may be a day off.'
  );
  const shaniPage = (
    <div>
      <ChapterHead graha="Shani">{L('ଅଧ୍ୟାୟ ୧୧ — ଜୀବନସାରା ଶନି', 'अध्याय ११ — जीवन भर के शनि', 'Chapter 11 — Shani through your life')}</ChapterHead>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
        <GrahaPic planet="Shani" size={landscape ? 58 : 76} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#7c1d18', marginBottom: 3 }}>{L('ସାଢ଼େସାତିର ପର୍ଯ୍ୟାୟ', 'साढ़ेसाती के दौर', 'The rounds of Sade Sati')}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {sadeSatiRounds(shani).map((r) => (
              <span key={r.from} data-maha-sadesati style={{ border: '1px solid #b45309', borderRadius: 6, background: running(r.from, r.to ?? Infinity) ? '#fef08a' : '#fffaf0', padding: '3px 8px 4px', fontSize: 9.4, fontWeight: 700, color: '#292524' }}>
                {r.from === birthMs ? L('ଜନ୍ମରୁ', 'जन्म से', 'from birth') : day(r.from)} – {r.to ? day(r.to) : L('ତାଲିକା ପରେ', 'तालिका के बाद', 'past this table')}
              </span>
            ))}
          </div>
        </div>
      </div>
      {stepTable(shani, landscape ? 3 : 2, { head: L('ନାମ', 'नाम', 'Name'), of: phaseWord, mark: true })}
      <div className="book-note">
        {num(L('ସାଢ଼େସାତି: ଚନ୍ଦ୍ର ରାଶିରୁ 12, 1 ଓ 2 ରେ ଶନି। ଢାୟା: 4 ଓ 8 ରେ। ଏହା କେବଳ ସ୍ଥାନର ନାମ; ଏହି ବହି ଏଥିରୁ କୌଣସି ଭୟ ବା ଭବିଷ୍ୟବାଣୀ କହେ ନାହିଁ।', 'साढ़ेसाती: चंद्र राशि से 12, 1 और 2 में शनि। ढैया: 4 और 8 में। ये केवल स्थान के नाम हैं; यह किताब इनसे कोई डर या भविष्यवाणी नहीं कहती।', 'Sade Sati: Shani in the 12th, 1st and 2nd from the Moon sign. Dhaiya: in the 4th and 8th. These are only names of places; this book draws no fear and no prediction from them.'))} {lifeNote}
      </div>
    </div>
  );
  const half = Math.ceil(guru.length / 2);
  const guruPage = (k: number) => (
    <div>
      <ChapterHead graha="Guru">{L(`ଅଧ୍ୟାୟ ୧୧ — ଜୀବନସାରା ଗୁରୁ (${num(k + 1)}/${num(2)})`, `अध्याय ११ — जीवन भर के गुरु (${num(k + 1)}/${num(2)})`, `Chapter 11 — Guru through your life (${k + 1}/2)`)}</ChapterHead>
      {stepTable(k ? guru.slice(half) : guru.slice(0, half), landscape ? 4 : 3, undefined, k ? undefined : guru[half]?.at)}
      <div className="book-note">{lifeNote}</div>
    </div>
  );
  const rahuPage = (
    <div>
      <ChapterHead graha="Rahu">{L('ଅଧ୍ୟାୟ ୧୧ — ଜୀବନସାରା ରାହୁ-କେତୁ', 'अध्याय ११ — जीवन भर के राहु-केतु', 'Chapter 11 — Rahu and Ketu through your life')}</ChapterHead>
      {stepTable(rahu, landscape ? 3 : 2, { head: L('କେତୁ', 'केतु', 'Ketu'), of: (s) => signName((s.sign + 6) % 12) })}
      <div className="book-note">{L('ଏଠାରେ ରାଶି ରାହୁଙ୍କର; କେତୁ ସବୁବେଳେ ଠିକ୍ ସାମ୍ନା ରାଶିରେ। ମଧ୍ୟମ ରାହୁ ଧରାଯାଇଛି।', 'यहाँ राशि राहु की है; केतु सदा ठीक सामने की राशि में। मध्यम राहु लिया गया है।', 'The sign is that of Rahu; Ketu always stands in the sign opposite. The mean node is used.')}</div>
    </div>
  );

  // ── Chapter 12: sources ───────────────────────────────────────────────────
  const sourcesPage = (
    <div data-testid="maha-sources">
      <ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୧୨ — ସ୍ରୋତ', 'अध्याय १२ — स्रोत', 'Chapter 12 — Sources')}</ChapterHead>
      <div style={{ border: '1.5px solid #b45309', borderRadius: 8, background: '#fffaf0', padding: '8px 13px 10px', marginBottom: 8 }}>
        <div style={{ fontSize: 13.5, fontWeight: 900, color: '#7c1d18', lineHeight: 1.45 }}>{L('ବରାହମିହିରଙ୍କ ବୃହଜ୍ଜାତକ', 'वराहमिहिर का बृहज्जातक', 'The Brihat Jataka of Varaha Mihira')}</div>
        <div style={{ fontSize: 10, lineHeight: 1.55, color: '#292524', fontWeight: 600 }}>
          {num(L('ଇଂରାଜୀ ଅନୁବାଦ: ଏନ୍. ଚିଦମ୍ବରମ୍ ଆୟର, ଫଷ୍ଟର ପ୍ରେସ୍, ମାଡ୍ରାସ, 1885। ସର୍ବସାଧାରଣ ସମ୍ପତ୍ତି (Public Domain); ସ୍କାନ୍: ୱେଲକମ୍ କଲେକ୍ସନ୍, ଲଣ୍ଡନ। ଏଠାରେ ଲେଖା କଥା ଆମ ନିଜ ଶବ୍ଦରେ ସଂକ୍ଷେପ।', 'अंग्रेज़ी अनुवाद: एन. चिदंबरम अय्यर, फ़ॉस्टर प्रेस, मद्रास, 1885। सार्वजनिक संपत्ति (Public Domain); स्कैन: वेलकम कलेक्शन, लंदन। यहाँ लिखी बातें हमारे अपने शब्दों में सार हैं।', 'English translation: N. Chidambaram Iyer, Foster Press, Madras, 1885. Public domain; scan: Wellcome Collection, London. What stands here is a summary in our own words.'))}
          <br />
          <span style={SRC}>{BRIHAT_JATAKA_LINK}</span>
        </div>
      </div>
      <table className="book-table">
        <thead>
          <tr>
            <th style={{ width: '27%' }}>{L('ବିଷୟ', 'विषय', 'Part')}</th>
            <th>{L('କେଉଁଠାରୁ', 'कहाँ से', 'From')}</th>
            <th style={{ width: '23%' }}>{L('ଆମେ କିପରି ଦେଖିଛୁ', 'हमने कैसे देखा', 'How we know')}</th>
          </tr>
        </thead>
        <tbody>
          {SOURCES.map(([a, b, how], i) => (
            <tr key={i}><td className="k">{t(a)}</td><td>{t(b)}</td><td style={{ fontWeight: 700, color: how === SEEN ? '#047857' : '#78350f' }}>{t(how)}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="book-subhead">{L('କ’ଣ ଛାଡ଼ି ଦିଆଯାଇଛି, ଓ କାହିଁକି', 'क्या छोड़ा गया, और क्यों', 'What was left out, and why')}</div>
      {bullets(LEFT_OUT, () => '•')}
    </div>
  );

  const page = (id: string, title: string, body: React.ReactNode): MahaPage => ({ id, title, body });
  return {
    howToRead,
    methodTable,
    /** Chapter 4, after the present dashas. */
    readings: [
      page('maha_lagna', L('ଆପଣଙ୍କ ଲଗ୍ନ', 'आपका लग्न', 'Your Lagna'), lagnaPage),
      page('maha_moon', L('ଚନ୍ଦ୍ର ଓ ନକ୍ଷତ୍ର', 'चंद्र और नक्षत्र', 'Moon and nakshatra'), moonPage),
    ],
    /** Chapters 6 to 12, after the strengths. */
    rest: [
      ...SEVEN.filter((p) => p !== 'Chandra').map(grahaPage),
      page('maha_nodes', L('ରାହୁ ଓ କେତୁ', 'राहु और केतु', 'Rahu and Ketu'), nodesPage),
      page('maha_yogas', L('ଯୋଗ', 'योग', 'Yogas'), yogaPage),
      ...vargaPages,
      ...dashaPages,
      ...yoginiPages,
      page('maha_shani', L('ଶନି', 'शनि', 'Shani'), shaniPage),
      page('maha_guru', L('ଗୁରୁ', 'गुरु', 'Guru'), guruPage(0)),
      page('maha_guru_2', L('ଗୁରୁ', 'गुरु', 'Guru'), guruPage(1)),
      page('maha_rahu', L('ରାହୁ-କେତୁ', 'राहु-केतु', 'Rahu and Ketu'), rahuPage),
      page('maha_sources', L('ସ୍ରୋତ', 'स्रोत', 'Sources'), sourcesPage),
    ],
  };
}

/** Contents of the great book: a line and the page it opens on. */
export const MAHA_CONTENTS: { name: Tri; page: string; graha: PlanetName; about: Tri }[] = [
  { name: t3('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ ଓ ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', 'अध्याय १ — जन्म विवरण और जन्म पंचांग', 'Ch. 1 — Birth details and Panchang'), page: 'maha_ch1', graha: 'Chandra',
    about: t3('ତିଥି, ନକ୍ଷତ୍ର, ଯୋଗ, କରଣ; ଜନ୍ମର ଚନ୍ଦ୍ର; ଗଣନାର ଉପାୟ', 'तिथि, नक्षत्र, योग, करण; जन्म का चंद्र; गणना का तरीका', 'Tithi, nakshatra, yoga, karana; the Moon of the birth; how it is worked out') },
  { name: t3('ଅଧ୍ୟାୟ ୨ — ଲଗ୍ନ, ନବାଂଶ ଓ ୯ ଗ୍ରହ', 'अध्याय २ — लग्न, नवांश और ९ ग्रह', 'Ch. 2 — Lagna, Navamsha, 9 planets'), page: 'ch2', graha: 'Surya',
    about: t3('D1 ଓ D9 ଚକ୍ର, ୯ ଗ୍ରହର ସଠିକ୍ ଅଂଶ', 'D1 और D9 चक्र, ९ ग्रहों के ठीक-ठीक अंश', 'D1 and D9 charts, exact degrees of the 9 grahas') },
  { name: t3('ଅଧ୍ୟାୟ ୩ — ଏବେର ଦଶା', 'अध्याय ३ — अभी की दशा', 'Ch. 3 — The dasha now'), page: 'ch3', graha: 'Shukra',
    about: t3('ଏବେ କାହାର ଦଶା, ୧୨୦ ବର୍ଷର ଧାଡ଼ି', 'अभी किसकी दशा, १२० वर्ष की पट्टी', 'Whose period it is now, and a band of 120 years') },
  { name: t3('ଅଧ୍ୟାୟ ୪ — ଲଗ୍ନ, ଚନ୍ଦ୍ର ଓ ନକ୍ଷତ୍ର', 'अध्याय ४ — लग्न, चंद्र और नक्षत्र', 'Ch. 4 — Lagna, Moon and nakshatra'), page: 'maha_lagna', graha: 'Guru',
    about: t3('ବୃହଜ୍ଜାତକର କଥା, ଶ୍ଳୋକ ଓ ପୃଷ୍ଠା ସହ; ୧୨ ଭାବର ସ୍ୱାମୀ', 'बृहज्जातक की बात, श्लोक और पृष्ठ के साथ; १२ भावों के स्वामी', 'The Brihat Jataka, with verse and page; lords of the 12 houses') },
  { name: t3('ଅଧ୍ୟାୟ ୫ — ଷଡ଼ବଳ ଓ ଅଷ୍ଟକବର୍ଗ', 'अध्याय ५ — षड्बल और अष्टकवर्ग', 'Ch. 5 — Shadbala, Ashtakavarga'), page: 'ch5', graha: 'Mangala',
    about: t3('ଗ୍ରହଙ୍କ ବଳ ଓ ୧୨ ଭାବର ବିନ୍ଦୁ', 'ग्रहों का बल और १२ भावों के बिंदु', 'Strength of the grahas, points of the 12 houses') },
  { name: t3('ଅଧ୍ୟାୟ ୬ — ପ୍ରତି ଗ୍ରହର ନିଜ ପୃଷ୍ଠା', 'अध्याय ६ — हर ग्रह का अपना पृष्ठ', 'Ch. 6 — A page for each planet'), page: 'maha_Surya', graha: 'Surya',
    about: t3('ଫଳ, ତାହାର ସ୍ରୋତ ଓ ସେହି ଗ୍ରହର ଦଶାର ତାରିଖ', 'फल, उसका स्रोत और उस ग्रह की दशा की तारीखें', 'The reading, its source, and the dates of its periods') },
  { name: t3('ଅଧ୍ୟାୟ ୭ — ଯୋଗ', 'अध्याय ७ — योग', 'Ch. 7 — Yogas'), page: 'maha_yogas', graha: 'Guru',
    about: t3('ଚନ୍ଦ୍ରରୁ ଯୋଗ, ଏକା ରାଶିର ଗ୍ରହ, ଅନ୍ୟ ଯୋଗର ନିୟମ', 'चंद्र से योग, एक राशि के ग्रह, दूसरे योगों के नियम', 'Yogas from the Moon, grahas in one sign, rules of others') },
  { name: t3('ଅଧ୍ୟାୟ ୮ — ୧୬ ବର୍ଗ ଚକ୍ର', 'अध्याय ८ — १६ वर्ग चक्र', 'Ch. 8 — 16 divisional charts'), page: 'maha_varga', graha: 'Budha',
    about: t3('D1 ରୁ D60 ପର୍ଯ୍ୟନ୍ତ ସବୁ ଚକ୍ର ଓ ଗୋଟିଏ ତାଲିକା', 'D1 से D60 तक सभी चक्र और एक तालिका', 'Every chart from D1 to D60 and one table') },
  { name: t3('ଅଧ୍ୟାୟ ୯ — ସବୁ ମହାଦଶା, ପ୍ରତ୍ୟନ୍ତର ଯାଏଁ', 'अध्याय ९ — सभी महादशा, प्रत्यंतर तक', 'Ch. 9 — All dashas, three levels'), page: 'maha_dasha', graha: 'Rahu',
    about: t3('ମହାଦଶା, ଅନ୍ତର୍ଦ୍ଦଶା ଓ ପ୍ରତ୍ୟନ୍ତର ଆରମ୍ଭର ତାରିଖ', 'महादशा, अंतर्दशा और प्रत्यंतर शुरू होने की तारीखें', 'The day each Mahadasha, Antardasha and Pratyantar begins') },
  { name: t3('ଅଧ୍ୟାୟ ୧୦ — ଯୋଗିନୀ ଦଶା', 'अध्याय १० — योगिनी दशा', 'Ch. 10 — Yogini dasha'), page: 'maha_yogini', graha: 'Shukra',
    about: t3('୩୬ ବର୍ଷର ଚକ୍ର, ୨୪ଟି ଦଶା', '३६ वर्ष का चक्र, २४ दशाएँ', 'The cycle of 36 years, 24 periods') },
  { name: t3('ଅଧ୍ୟାୟ ୧୧ — ଜୀବନସାରା ଶନି, ଗୁରୁ, ରାହୁ', 'अध्याय ११ — जीवन भर के शनि, गुरु, राहु', 'Ch. 11 — Shani, Guru, Rahu for life'), page: 'maha_shani', graha: 'Shani',
    about: t3('ରାଶି ବଦଳର ତାରିଖ, ସାଢ଼େସାତି ଓ ଢାୟା', 'राशि बदलने की तारीखें, साढ़ेसाती और ढैया', 'Dates of each change of sign, Sade Sati and Dhaiya') },
  { name: t3('ଅଧ୍ୟାୟ ୧୨ — ସ୍ରୋତ', 'अध्याय १२ — स्रोत', 'Ch. 12 — Sources'), page: 'maha_sources', graha: 'Guru',
    about: t3('କେଉଁ କଥା କେଉଁଠାରୁ, କ’ଣ ଛାଡ଼ିଲୁ ଓ କାହିଁକି', 'कौन सी बात कहाँ से, क्या छोड़ा और क्यों', 'What came from where, what was left out and why') },
];

/** The list of contents: a picture, the chapter, what is in it, and its page. `pages` is filled in once the whole book is laid out. */
export const MahaContents: React.FC<{ language: Lang; pages: (number | null)[]; num: (v: string | number) => string }> = ({ language, pages, num }) => (
  <div data-testid="kundali-toc-pages">
    {MAHA_CONTENTS.map((c, i) => {
      const [chapter, name] = c.name[language].split(' — ');
      return (
        <div key={c.page} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 4px 5px', borderBottom: i < MAHA_CONTENTS.length - 1 ? '1px solid #f0dfb4' : undefined }}>
          <GrahaPic planet={c.graha} size={26} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#7c1d18', lineHeight: 1.4 }}>
              <span style={{ color: '#b45309' }}>{chapter}</span> • {name}
            </div>
            <div style={{ fontSize: 8.8, fontWeight: 600, color: '#57534e', lineHeight: 1.4 }}>{num(c.about[language])}</div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#7c1d18', minWidth: 26, textAlign: 'right' }}>{pages[i] ? num(pages[i] as number) : ''}</div>
        </div>
      );
    })}
  </div>
);
