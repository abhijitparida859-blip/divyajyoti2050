// What the old books say about what is seen on a hand (owner, 26 Dec 2026: "jitne bhi data mil rahi hai sare
// pothi purana grantha se … wo sab ham likhenge aur disclaimer me ye bhi likhenge ki ham ye data isi exact source
// se laya hun").
//
// Every row was written from the page of the book named beside it, in the app's own short words:
//   Brihat Samhita ch. 68 (features of men, verses 36-49) and ch. 70 (features of women, 10-12), tr. N. Chidambaram
//     Iyer, 1884; Garuda Purana ch. 63-65, tr. Manmatha Nath Dutt, 1908, pages 162-170; Cheiro, "Palmistry for All", 1916.
// A row is shown only for something the photo saw or the reader picked, and the general rows say so.
// Left out on purpose and named as left out (PALM_LEFT_OUT): lifespan, illness, death, accidents, children, poverty and
// hard words about a person's character. Add a row only after its page was read; never without a book.
import type { AnguliTip, ParvatKey, ParvatObs, RekhaKey, RekhaObs } from './palmShastra1';
import type { FingerKnots, ThumbFlex } from './palmReading';
import { bs, cheiro, CHEIRO_RULES, FINGERS_REF, gp, HASTA_REF, THUMB_REF, type PalmRef, type Tri } from './palmSources';

export interface BookSay {
  text: Tri;
  ref: PalmRef;
}
/** Something the reader can look for on the hand and tick. */
export interface PalmSign {
  id: string;
  /** What to look for. */
  cond: Tri;
  says: BookSay[];
  theme?: PalmTheme;
}
export type PalmTheme = 'mind' | 'heart' | 'work' | 'energy' | 'blessing';

const t = (or: string, hi: string, en: string): Tri => ({ or, hi, en });
const say = (ref: PalmRef, or: string, hi: string, en: string): BookSay => ({ text: { or, hi, en }, ref });
const sign = (id: string, cond: Tri, ...says: BookSay[]): PalmSign => ({ id, cond, says });

const LIFE = cheiro(1, 'III', 'The Line of Life');
const MARS_LINE = cheiro(1, 'IV', 'The Line of Mars');
const HEAD = cheiro(1, 'II', 'The Line of Head');
const HEART = cheiro(1, 'VII', 'The Line of Heart');
const FATE = cheiro(1, 'V', 'The Line of Destiny');
const SUN = cheiro(1, 'VI', 'The Line of the Sun');
const MARRIAGE = cheiro(1, 'VIII', 'Signs Relating to Marriage');
const HEALTH = cheiro(1, 'X', 'The Line of Health');
const INTUITION = cheiro(1, 'XII', 'The Line of Intuition');
const MYSTIC = cheiro(1, 'XIII', 'La Croix Mystique, the Ring of Solomon');
const TRAVEL = cheiro(1, 'XIV', 'Travels, Voyages');
const ISLAND = cheiro(1, 'XV', 'The Island, the Circle, the Spot');
const STAR = cheiro(1, 'XVI', 'The Star, the Cross, the Square');
const CLASSES = cheiro(1, 'XVII', 'Different Classes of Lines');
const SPACES = cheiro(1, 'XVIII', 'The Great Triangle and the Quadrangle');
const BRACELETS = cheiro(1, 'XI', 'The Bracelets');
const MOUNTS = cheiro(2, 'V', 'The Mounts of the Hand');

export const LINE_THEME: Record<RekhaKey, PalmTheme> = { ayu: 'energy', buddhi: 'mind', hridaya: 'heart', bhagya: 'work', surya: 'work', vivaha: 'heart', swasthya: 'mind' };
export const MOUNT_THEME: Record<ParvatKey, PalmTheme> = { guru: 'work', shani: 'mind', surya: 'work', budha: 'mind', mangalPos: 'energy', mangalNeg: 'energy', chandra: 'mind', shukra: 'heart', ketuRahu: 'blessing' };

// ---------------------------------------------------------------- lines: how they look

type LineState = `visible:${RekhaObs['visible']}` | `length:${RekhaObs['length']}` | `depth:${RekhaObs['depth']}`;

/** A faint or broken line whose own chapter says nothing special about it. */
const FAINT_ANY = say(CLASSES, 'ଫିକା ରେଖାରେ ସେହି ଗୁଣର ଜୋର୍ କମ୍ ମନେ କରାଯାଏ।', 'फीकी रेखा में उस गुण का ज़ोर कम माना जाता है।', 'A pale line shows less force in what the line stands for.');
const BROKEN_ANY = say(
  CLASSES,
  'ଯେଉଁଠି ଭାଙ୍ଗେ, ସେଠାରେ ରେଖାର ଅର୍ଥ କଟିଯାଏ। କିନ୍ତୁ ଗୋଟିଏ ଖଣ୍ଡ ସରିବା ପୂର୍ବରୁ ଅନ୍ୟଟି ଆରମ୍ଭ ହେଲେ ଗୁଣ ବଜାୟ ରହେ।',
  'जहाँ टूटी है, वहाँ रेखा का अर्थ कट जाता है। पर एक टुकड़ा खत्म होने से पहले दूसरा शुरू हो जाए तो गुण बना रहता है।',
  'A break cuts the meaning at that place. If one part starts before the other ends, the quality goes on.'
);

export const LINE_STATE: Record<RekhaKey, Partial<Record<LineState, BookSay[]>>> = {
  ayu: {
    'visible:clear': [say(LIFE, 'ସ୍ପଷ୍ଟ, ଅଭଙ୍ଗା ରେଖା: ଭରପୂର ଜୀବନୀ ଶକ୍ତି।', 'साफ़, बिना टूटी रेखा: भरपूर जीवन-शक्ति।', 'Clear and unbroken: plenty of vitality.')],
    'visible:faint': [FAINT_ANY],
    'visible:broken': [BROKEN_ANY],
    'depth:deep': [say(LIFE, 'ଗଭୀର, ସରୁ ରେଖା: ଇଚ୍ଛାଶକ୍ତିରେ ଚାଲନ୍ତି, ଚାପ ସମୟରେ ତିଷ୍ଠି ରହନ୍ତି।', 'गहरी, बारीक रेखा: इच्छा-शक्ति से चलने वाले, दबाव में भी टिके रहते हैं।', 'Deep and fine: runs on will power and holds out under strain.')],
  },
  buddhi: {
    'visible:clear': [say(HEAD, 'ସ୍ପଷ୍ଟ ରେଖା: ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି, ଗୋଟିଏ କଥାରେ ଧ୍ୟାନ ଦେବାର ଶକ୍ତି।', 'साफ़ रेखा: तेज़ बुद्धि और एक बात पर ध्यान टिकाने की शक्ति।', 'Clean and clear: a strong mind that can keep to one thing.')],
    'visible:faint': [
      say(HEAD, 'ବାମ ହାତରେ ଫିକା ଓ ଡାହାଣରେ ସ୍ପଷ୍ଟ ହେଲେ: ନିଜ ପରିଶ୍ରମରେ ବୁଦ୍ଧି ବଢ଼ାଇଛନ୍ତି। ଓଲଟା ହେଲେ: ସୁଯୋଗର ପୂରା ବ୍ୟବହାର ହୋଇନାହିଁ।', 'बाएँ हाथ में फीकी और दाएँ में साफ़ हो: अपनी मेहनत से बुद्धि बढ़ाई है। उल्टा हो: मौकों का पूरा उपयोग नहीं हुआ।', 'Faint on the left and clear on the right: a mind built by own effort. The other way round: chances not fully used.'),
    ],
    'visible:broken': [BROKEN_ANY],
    'length:long': [say(HEAD, 'ହାତର ଆରପଟ ପର୍ଯ୍ୟନ୍ତ ଯାଉଥିବା ରେଖା: ବହୁତ ଦୃଢ଼ ଇଚ୍ଛା, ଭୟ ଲୁଚାଇ ମଧ୍ୟ କର୍ତ୍ତବ୍ୟ କରନ୍ତି।', 'हथेली के पार तक जाती रेखा: बहुत पक्का इरादा, घबराहट छिपाकर भी कर्तव्य निभाते हैं।', 'Running far across the palm: a very determined person who hides nerves and does what is right.')],
    'depth:deep': [say(HEAD, 'ଗଭୀର, ସରୁ ରେଖା ବୁଦ୍ଧିର କାମ କରୁଥିବା ଲୋକଙ୍କ ହାତରେ ମିଳେ।', 'गहरी, बारीक रेखा दिमागी काम करने वालों के हाथ में मिलती है।', 'Deep and fine: usual on the hands of people who work with the mind.')],
  },
  hridaya: {
    'visible:clear': [say(HEART, 'ସ୍ପଷ୍ଟ, ଗଭୀର ଓ ଭଲ ରଙ୍ଗର ହୃଦୟ ରେଖା ହିଁ ସବୁଠାରୁ ଭଲ।', 'साफ़, गहरी और अच्छे रंग की हृदय रेखा ही सबसे अच्छी मानी गई है।', 'Clear, deep and of good colour is how the heart line should be.')],
    'visible:faint': [FAINT_ANY],
    'visible:broken': [say(HEART, 'ପ୍ରେମରେ କେବେ ବଡ଼ ଦୁଃଖ।', 'प्रेम में कभी बड़ा दुख।', 'A great sorrow in love at some time.')],
    'visible:absent': [say(HEART, 'ଭାବନା କମ୍ ଦେଖାଉଥିବା ସ୍ୱଭାବ।', 'भावनाएँ कम दिखाने वाला स्वभाव।', 'A nature that shows little feeling.')],
    'length:long': [say(HEART, 'ବହୁତ ଲମ୍ବା ରେଖା: ପ୍ରେମରେ ଈର୍ଷା ଆଡ଼କୁ ଢଳେ।', 'बहुत लंबी रेखा: प्रेम में जलन की ओर झुकाव।', 'Extremely long: a leaning to jealousy in love.')],
    'length:short': [say(HEART, 'ଯେତେ ଛୋଟ, ସ୍ନେହର ଗଭୀର ଭାବନା ସେତେ କମ୍ ଦେଖାଯାଏ।', 'जितनी छोटी, स्नेह की गहरी भावना उतनी कम दिखती है।', 'The shorter it is, the less the deeper feelings show.')],
  },
  bhagya: {
    'visible:clear': [say(FATE, 'ସ୍ପଷ୍ଟ ଭାଗ୍ୟ ରେଖା ସହ ସୂର୍ଯ୍ୟ ରେଖା ମଧ୍ୟ ଥିଲେ, ତାହା ସତରେ ଭଲ ଭାଗ୍ୟ ରେଖା।', 'साफ़ भाग्य रेखा के साथ सूर्य रेखा भी हो, तो वह सचमुच अच्छी भाग्य रेखा है।', 'Clear, with a Sun line beside it: a really good line of fate.')],
    'visible:faint': [say(FATE, 'ଭାଗ୍ୟ ଅପେକ୍ଷା ନିଜ ଉପରେ ଭରସା। ମସ୍ତିଷ୍କ ରେଖା ସ୍ପଷ୍ଟ ଥିଲେ ନିଜ ବୁଦ୍ଧିରେ ସଫଳ।', 'किस्मत से ज़्यादा अपने पर भरोसा। मस्तिष्क रेखा साफ़ हो तो अपनी बुद्धि से सफल।', 'Trusts own self more than fate. With a clear head line, wins success by the mind alone.')],
    'visible:broken': [say(FATE, 'କାମରେ ଅନେକ ବଦଳ। ଗୋଟିଏ ଖଣ୍ଡ ସରିବା ପୂର୍ବରୁ ଅନ୍ୟଟି ଆରମ୍ଭ ହୋଇ ସିଧା ଗଲେ, ସେ ବଦଳ ଉନ୍ନତି ଆଣେ।', 'काम-काज में कई बदलाव। एक टुकड़ा खत्म होने से पहले दूसरा शुरू होकर सीधा जाए, तो वह बदलाव तरक्की लाता है।', 'Many changes in work. If a new part starts before the old one ends and runs straight, the change brings a better position.')],
    'visible:absent': [say(FATE, 'ମସ୍ତିଷ୍କ ରେଖା ମଧ୍ୟ ସାଧାରଣ ହେଲେ: ଜୀବନ ବଡ଼ ଉଠାପଡ଼ା ବିନା ଚାଲେ, କୌଣସି କଥା ବେଶି ଛୁଏ ନାହିଁ।', 'मस्तिष्क रेखा भी साधारण हो तो: जीवन बिना बड़े उतार-चढ़ाव के चलता है, कोई बात ज़्यादा नहीं छूती।', 'With an ordinary head line too: a life without big ups and downs, few things touch such a person much.')],
    'length:long': [
      say(FATE, 'କଚଟିରୁ ସିଧା ଶନି ପର୍ବତ ପର୍ଯ୍ୟନ୍ତ, ଓ ସୂର୍ଯ୍ୟ ରେଖା ମଧ୍ୟ ଭଲ: ଭାଗ୍ୟର ସାଥ୍, ନାମ ଓ ସଫଳତା।', 'कलाई से सीधे शनि पर्वत तक, और सूर्य रेखा भी अच्छी हो: भाग्य का साथ, चमक और सफलता।', 'From the wrist straight up to Saturn, with a good Sun line: luck, brilliance and success.'),
      say(bs('70.12'), 'ସ୍ତ୍ରୀଙ୍କ ହାତରେ କଚଟିରୁ ମଧ୍ୟମା ପର୍ଯ୍ୟନ୍ତ ରେଖା: ରାଣୀ ହେବାର ବା ସ୍ୱାମୀ ରାଜା ହେବାର ଲକ୍ଷଣ।', 'स्त्री के हाथ में कलाई से मध्यमा तक रेखा: रानी होने या पति के राजा होने का लक्षण।', 'On a woman’s hand, a line from the wrist to the middle finger: the sign of a queen, or of a husband who becomes king.'),
    ],
    'depth:deep': [say(FATE, 'ବହୁତ ଭାରୀ ନ ହୋଇ କେବଳ ସ୍ପଷ୍ଟ ହେଲେ ଏହି ରେଖା ଭଲ।', 'यह रेखा बहुत भारी न होकर बस साफ़ हो तो अच्छी मानी जाती है।', 'This line is best when not too heavy, just clear and distinct.')],
  },
  surya: {
    'visible:clear': [say(SUN, 'ଭାଗ୍ୟର ସାଥ୍, ଲୋକଙ୍କ ଉପରେ ପ୍ରଭାବ, ନାମ, ସମ୍ମାନ ଓ ଧନ ସହଜରେ ମିଳେ। ହସଖୁସି ସ୍ୱଭାବ।', 'भाग्य का साथ, लोगों पर असर, नाम, सम्मान और धन आसानी से। खुशमिज़ाज स्वभाव।', 'Luck, influence over others, and name, honour and wealth more easily. A bright, happy nature.')],
    'visible:faint': [FAINT_ANY],
    'visible:broken': [BROKEN_ANY],
    'visible:absent': [say(SUN, 'ଯେତେ ଗୁଣୀ ହେଲେ ମଧ୍ୟ ଦୁନିଆରୁ ନାମ ପାଇବା କଷ୍ଟ।', 'कितने भी गुणी हों, दुनिया से पहचान मिलना कठिन।', 'However talented, being noticed by the world is hard.')],
    'length:long': [say(SUN, 'ଏହି ରେଖା ଯେଉଁଠୁ ଆରମ୍ଭ, ସେଇ ସମୟରୁ ଜୀବନ ବେଶି ଉଜ୍ଜ୍ୱଳ ଓ ସଫଳ।', 'यह रेखा जहाँ से शुरू हो, उसी समय से जीवन ज़्यादा उजला और सफल।', 'From where this line begins, life becomes brighter and more prosperous.')],
    'length:short': [say(SUN, 'କେବଳ ଅନାମିକା ତଳେ ଥିବା ଛୋଟ ରେଖା: ସୁଖ ଓ ସଫଳତା, କିନ୍ତୁ ଡେରିରେ।', 'सिर्फ़ अनामिका के नीचे की छोटी रेखा: सुख और सफलता, पर देर से।', 'Only a short line under the ring finger: happiness and success, but late.')],
  },
  vivaha: {
    'visible:clear': [say(MARRIAGE, 'ସିଧା, ସ୍ପଷ୍ଟ ଓ ଅଭଙ୍ଗା ରେଖା: ସୁଖୀ ବିବାହର ଲକ୍ଷଣ।', 'सीधी, साफ़ और बिना टूटी रेखा: सुखी विवाह का लक्षण।', 'Straight, clear and unbroken: the sign of a happy marriage.')],
    'visible:faint': [FAINT_ANY],
    'visible:broken': [say(MARRIAGE, 'ଭଲ ଚାଲୁଥିବା ବିବାହରେ ମଝିରେ ବାଧା।', 'अच्छे चलते विवाह में बीच में रुकावट।', 'A break in an otherwise happy marriage.')],
    'length:long': [say(MARRIAGE, 'ସ୍ପଷ୍ଟ ଲମ୍ବା ରେଖା ହିଁ ବିବାହର ରେଖା।', 'साफ़ बनी लंबी रेखा ही विवाह की रेखा है।', 'Only the clearly formed, longer line is the line of marriage.')],
    'length:short': [say(MARRIAGE, 'ଛୋଟ ରେଖା: ଗଭୀର ସ୍ନେହ, କିମ୍ବା ଏପରି ବିବାହ ଯାହାର କଥା ହେଲା କିନ୍ତୁ ହେଲା ନାହିଁ।', 'छोटी रेखा: गहरा लगाव, या ऐसा विवाह जिसकी बात हुई पर हुआ नहीं।', 'A short line: a deep affection, or a marriage thought of but not made.')],
  },
  swasthya: {
    'visible:absent': [say(HEALTH, 'ଏହି ରେଖା ନ ଥିବା ହିଁ ବହୁତ ଭଲ ଲକ୍ଷଣ।', 'इस रेखा का न होना ही बहुत अच्छा लक्षण माना गया है।', 'Not having this line at all is called an excellent sign.')],
  },
};

// ---------------------------------------------------------------- lines: where they begin, end and go

export const LINE_SIGNS: Record<RekhaKey, PalmSign[]> = {
  ayu: [
    sign('a-broad', t('ଓସାରିଆ ଓ ଅଗଭୀର', 'चौड़ी और उथली', 'Broad and shallow'), say(LIFE, 'ଓସାରିଆ, ଅଗଭୀର ରେଖା: ଇଚ୍ଛାଶକ୍ତି ଅପେକ୍ଷା ଦେହର ବଳ ବେଶି।', 'चौड़ी, उथली रेखा: इच्छा-शक्ति से ज़्यादा शरीर का बल।', 'Broad and shallow: more bodily strength than will power.')),
    sign('a-jupiter', t('ଉପରୁ, ଗୁରୁ ପର୍ବତ ପାଖରୁ ଆରମ୍ଭ', 'ऊपर, गुरु पर्वत के पास से शुरू', 'Begins high, near Jupiter'), say(LIFE, 'ନିଜ ଉପରେ ଭଲ ନିୟନ୍ତ୍ରଣ, ଆଗକୁ ବଢ଼ିବାର ଇଚ୍ଛା ଜୀବନକୁ ଚଳାଏ।', 'अपने पर अच्छा काबू, आगे बढ़ने की चाह जीवन को चलाती है।', 'Good self-control, a life led by ambition.')),
    sign('a-mars', t('ତଳୁ, ବୁଢ଼ା ଆଙ୍ଗୁଠି ପାଖରୁ ଆରମ୍ଭ', 'नीचे, अँगूठे के पास से शुरू', 'Begins low, near the thumb'), say(LIFE, 'ରାଗ ଉପରେ କମ୍ ନିୟନ୍ତ୍ରଣ, ପିଲାଦିନେ ବେଶି ଅଝଟ।', 'गुस्से पर कम काबू, बचपन में ज़्यादा ज़िद।', 'Less control over temper, more so when young.')),
    sign('a-rising', t('ଏଥିରୁ ଉପରକୁ ଉଠୁଥିବା ଛୋଟ ରେଖା', 'इससे ऊपर उठती छोटी रेखाएँ', 'Small lines rising from it'), say(LIFE, 'ବେଶି ଉତ୍ସାହ। ପ୍ରତି ରେଖା କୌଣସି ବିଶେଷ ଚେଷ୍ଟାର ଚିହ୍ନ।', 'ज़्यादा जोश। हर रेखा किसी खास कोशिश की निशानी।', 'A life of greater energy; each line is a special effort made.')),
    sign('a-rise-jupiter', t('ଉଠୁଥିବା ରେଖା ଗୁରୁ ପର୍ବତ ଆଡ଼କୁ', 'उठती रेखा गुरु पर्वत की ओर', 'A rising line goes to Jupiter'), say(LIFE, 'ଜୀବନରେ ଉପରକୁ ଉଠିବା ଓ ଦାୟିତ୍ୱ ନେବାର ଇଚ୍ଛା।', 'जीवन में ऊपर उठने और ज़िम्मेदारी संभालने की चाह।', 'The wish to rise in life and to lead others.')),
    sign('a-inner', t('ଭିତର ପଟେ ସାଥିରେ ଚାଲୁଥିବା ଆଉ ଏକ ରେଖା', 'भीतर की ओर साथ चलती दूसरी रेखा', 'A second line running inside it'), say(MARS_LINE, 'ଏହାକୁ ମଙ୍ଗଳ ରେଖା କହନ୍ତି: ବହୁତ ଜୀବନୀ ଶକ୍ତି, ଲଢ଼ୁଆ ସ୍ୱଭାବ। ସୈନିକଙ୍କ ହାତରେ ବହୁତ ଭଲ।', 'इसे मंगल रेखा कहते हैं: बहुत जीवन-शक्ति, जुझारू स्वभाव। सैनिकों के हाथ में बहुत अच्छी।', 'Called the line of Mars: great vitality and a fighting nature. Excellent on a soldier’s hand.')),
    sign('a-travel', t('ତଳେ ଗୋଟିଏ ଶାଖା ଚନ୍ଦ୍ର ପର୍ବତ ଆଡ଼କୁ', 'नीचे एक शाखा चंद्र पर्वत की ओर', 'A branch below goes to the Moon mount'), say(TRAVEL, 'ବଦଳ ଓ ଯାତ୍ରାରେ ଭରା ଜୀବନ।', 'बदलाव और यात्राओं से भरा जीवन।', 'A life full of change and travel.')),
    sign('a-home', t('ପୂରା ଅର୍ଦ୍ଧଗୋଲ, କୌଣସି ଶାଖା ବାହାରକୁ ନାହିଁ', 'पूरा आधा गोला, कोई शाखा बाहर नहीं', 'A full half circle, no branch going out'), say(TRAVEL, 'ବଦଳ ଓ ଯାତ୍ରା କମ୍, ନିଜ ଜନ୍ମଭୂମିରେ ଜୀବନ।', 'बदलाव और यात्रा कम, अपनी जन्मभूमि में जीवन।', 'Little change or travel, a life in the land of one’s birth.')),
  ],
  buddhi: [
    sign('b-broad', t('ଓସାରିଆ ଓ ଅଗଭୀର', 'चौड़ी और उथली', 'Broad and shallow'), say(HEAD, 'ଓସାରିଆ, ଅଗଭୀର ରେଖା: ଧ୍ୟାନ କମ୍ ଟିକେ, ମନ ଶୀଘ୍ର ବଦଳେ।', 'चौड़ी, उथली रेखा: ध्यान कम टिकता है, मन जल्दी बदलता है।', 'Broad and shallow: less concentration, the mind changes easily.')),
    sign('b-joined', t('ଜୀବନ ରେଖା ସହ ଯୋଡ଼ି ହୋଇ ଆରମ୍ଭ', 'जीवन रेखा से जुड़कर शुरू', 'Begins joined to the life line'), say(HEAD, 'ସମ୍ବେଦନଶୀଳ ଓ ସାବଧାନ। ନିଜ ଗୁଣକୁ କମ୍ ଆଙ୍କନ୍ତି।', 'संवेदनशील और सावधान। अपने गुणों को कम आँकते हैं।', 'Sensitive and cautious; undervalues own talents.')),
    sign('b-gap', t('ଜୀବନ ରେଖାରୁ ଟିକେ ଅଲଗା ଆରମ୍ଭ', 'जीवन रेखा से थोड़ा अलग शुरू', 'Begins a little apart from the life line'), say(HEAD, 'ସ୍ୱାଧୀନ ଚିନ୍ତା, ଶୀଘ୍ର ନିଷ୍ପତ୍ତି ଓ ମନର ସାହସ। ବହୁତ ଭଲ ଚିହ୍ନ।', 'आज़ाद सोच, झट फ़ैसला और मन का साहस। बहुत अच्छा निशान।', 'Independent thought, quick judgment and daring. An excellent mark.')),
    sign('b-wide', t('ଜୀବନ ରେଖାରୁ ବହୁତ ଦୂରରୁ ଆରମ୍ଭ', 'जीवन रेखा से बहुत दूर शुरू', 'Begins far apart from the life line'), say(HEAD, 'ସାବଧାନତା କମ୍, ତରବରିଆ, ଯୋଜନା ବାରମ୍ବାର ବଦଳେ।', 'सावधानी कम, जल्दबाज़ी, योजना बार-बार बदलती है।', 'Too little caution, hasty, plans keep changing.')),
    sign('b-jupiter', t('ଗୁରୁ ପର୍ବତରୁ ଆରମ୍ଭ', 'गुरु पर्वत से शुरू', 'Begins on the Jupiter mount'), say(HEAD, 'ସବୁଠାରୁ ଉଜ୍ଜ୍ୱଳ ଚିହ୍ନ ମଧ୍ୟରୁ ଗୋଟିଏ।', 'सबसे चमकदार निशानों में से एक।', 'One of the most brilliant marks of all.')),
    sign('b-inside', t('ଜୀବନ ରେଖାର ଭିତରୁ ଆରମ୍ଭ', 'जीवन रेखा के भीतर से शुरू', 'Begins inside the life line'), say(HEAD, 'ଛୋଟ କଥାରେ ମନ ଦୁଃଖ ବା ଚିଡ଼ିଯିବା। ଆଗକୁ ରେଖା ସିଧା ହେଲେ ବୁଦ୍ଧି ବଳରେ ଏହାକୁ ଜିତନ୍ତି।', 'छोटी बात पर बुरा लगना या चिढ़ जाना। आगे रेखा सीधी हो तो समझ से इस पर काबू पा लेते हैं।', 'Easily hurt or put out by small things. If the line straightens later, good sense overcomes it.')),
    sign('b-straight', t('ସିଧା ଆରପଟକୁ ଯାଏ', 'सीधी पार जाती है', 'Runs straight across'), say(HEAD, 'ବ୍ୟବହାରିକ ମନ, ଯାହା ଠିକ୍ କରନ୍ତି ତାହା କରି ଦେଖାନ୍ତି।', 'व्यवहारिक मन, जो ठान लेते हैं उसे कर दिखाते हैं।', 'A practical mind that carries out what it decides.')),
    sign('b-slope', t('ଧୀରେ ଚନ୍ଦ୍ର ପର୍ବତ ଆଡ଼କୁ ନଇଁଥାଏ', 'हल्की ढलान चंद्र पर्वत की ओर', 'Slopes gently towards the Moon mount'), say(HEAD, 'ଭଲ କଳ୍ପନା, ଯାହା ନିଜ ବଶରେ ଥାଏ। କଳାକାରଙ୍କ ହାତରେ ମିଳେ।', 'अच्छी कल्पना, जो अपने काबू में रहती है। कलाकारों के हाथ में मिलती है।', 'Good imagination, kept under control. Found on artists’ hands.')),
    sign('b-steep', t('ଚନ୍ଦ୍ର ପର୍ବତରେ ବହୁତ ତଳକୁ ଯାଏ', 'चंद्र पर्वत पर बहुत नीचे तक जाती है', 'Bends far down on the Moon mount'), say(HEAD, 'କଳ୍ପନା ମନକୁ ଚଳାଏ, କାମ ମୁଡ୍ ଦେଖି ହୁଏ।', 'कल्पना मन पर हावी, काम मूड देखकर होता है।', 'Imagination is the master; work is done by moods.')),
    sign('b-up', t('ଶେଷ ଭାଗ କନିଷ୍ଠା ଆଡ଼କୁ ଉପରକୁ', 'आखिरी सिरा छोटी उँगली की ओर ऊपर', 'The end turns up to the little finger'), say(HEAD, 'ବୟସ ସହ ଧନ କମାଇବାର ଇଚ୍ଛା ବଢ଼ିଚାଲେ।', 'उम्र के साथ धन कमाने की चाह बढ़ती जाती है।', 'The wish for money grows stronger with the years.')),
    sign('b-double', t('ଦୁଇଟି ମସ୍ତିଷ୍କ ରେଖା', 'दो मस्तिष्क रेखाएँ', 'Two head lines'), say(HEAD, 'ବହୁତ ମାନସିକ କାମ କରିପାରନ୍ତି: ଗୋଟିଏ ମନ ସାବଧାନ, ଅନ୍ୟଟି ଆତ୍ମବିଶ୍ୱାସୀ। ବହୁତ କମ୍ ମିଳେ।', 'बहुत मानसिक काम कर सकते हैं: मन का एक पक्ष सावधान, दूसरा आत्मविश्वासी। बहुत कम मिलता है।', 'Able to do an enormous amount of mental work; one side cautious, the other confident. Rare.')),
    sign('b-one', t('ମସ୍ତିଷ୍କ ଓ ହୃଦୟ ରେଖା ମିଶି ଗୋଟିଏ', 'मस्तिष्क और हृदय रेखा मिलकर एक', 'Head and heart lines are one line'), say(HEAD, 'ବହୁତ ତୀବ୍ର ସ୍ୱଭାବ: ଯେଉଁ କାମରେ ମନ ଦିଅନ୍ତି, ପୂରା ହୃଦୟ ଦିଅନ୍ତି। ଏକା କାମ କଲେ ବେଶି ସଫଳ।', 'बहुत गहरा स्वभाव: जिसमें मन लगाते हैं, पूरा दिल लगाते हैं। अकेले काम करके ज़्यादा सफल।', 'Great intensity: puts the whole heart into whatever the mind takes up. Does best working alone.')),
  ],
  hridaya: [
    sign('h-broad', t('ଓସାରିଆ ଓ ଅଗଭୀର', 'चौड़ी और उथली', 'Broad and shallow'), say(HEART, 'ଫିକା, ଓସାରିଆ ଓ ଅଗଭୀର ରେଖା: ସ୍ନେହରେ ଗଭୀରତା କମ୍।', 'फीकी, चौड़ी और उथली रेखा: स्नेह में गहराई कम।', 'Pale, broad and shallow: affection without much depth.')),
    sign('h-jupiter', t('ଗୁରୁ ପର୍ବତର ମଝିରୁ ଆରମ୍ଭ', 'गुरु पर्वत के बीच से शुरू', 'Begins in the middle of Jupiter'), say(HEART, 'ଦୃଢ଼ ଓ ଭରସାଯୋଗ୍ୟ ପ୍ରେମ, ଉଚ୍ଚ ଆଦର୍ଶ। ଥରେ ଭଲ ପାଇଲେ ସବୁଦିନ ପାଇଁ।', 'पक्का और भरोसे वाला प्रेम, ऊँचे आदर्श। एक बार चाहा तो हमेशा के लिए।', 'Firm, reliable love and high ideals. Once they love, they love for ever.')),
    sign('h-between', t('ତର୍ଜନୀ ଓ ମଧ୍ୟମା ମଝିରୁ ଆରମ୍ଭ', 'तर्जनी और मध्यमा के बीच से शुरू', 'Begins between the first two fingers'), say(HEART, 'ଶାନ୍ତ କିନ୍ତୁ ବହୁତ ଗଭୀର ପ୍ରେମ। ଦେଖାନ୍ତି କମ୍, ନିଜ ଲୋକଙ୍କ ପାଇଁ ବଡ଼ ତ୍ୟାଗ କରନ୍ତି।', 'शांत पर बहुत गहरा प्रेम। दिखाते कम हैं, अपनों के लिए बड़ा त्याग करते हैं।', 'Calm but very deep love. Shows little, gives up a great deal for loved ones.')),
    sign('h-saturn', t('ମଧ୍ୟମା ତଳୁ ଆରମ୍ଭ', 'मध्यमा के नीचे से शुरू', 'Begins under the middle finger'), say(HEART, 'ପ୍ରେମରେ ନିଜ ମନକୁ ଆଗ ରଖନ୍ତି, ଭାବନା କମ୍ ଦେଖାନ୍ତି।', 'प्रेम में अपने मन को पहले रखते हैं, भावना कम दिखाते हैं।', 'Puts own wishes first in love and shows little feeling.')),
    sign('h-edge', t('ଗୁରୁ ପର୍ବତର ବାହାର କଡ଼ରୁ ଆରମ୍ଭ', 'गुरु पर्वत के बाहरी किनारे से शुरू', 'Begins at the outer edge of Jupiter'), say(HEART, 'ଭଲ ପାଉଥିବା ଲୋକର କୌଣସି ଦୋଷ ଦେଖନ୍ତି ନାହିଁ, ତେଣୁ ମନ ଦୁଃଖ ମଧ୍ୟ ବେଶି।', 'जिसे चाहें उसमें कोई दोष नहीं देखते, इसलिए मन भी ज़्यादा दुखता है।', 'Sees no fault in the loved one, and so is hurt more.')),
    sign('h-fork', t('ଆରମ୍ଭରେ ଦୁଇ ଫାଙ୍କ (ଗୋଟିଏ ଗୁରୁ ପର୍ବତରେ)', 'शुरू में दो-शाखा (एक गुरु पर्वत पर)', 'Begins with a fork, one branch on Jupiter'), say(HEART, 'ସନ୍ତୁଳିତ, ଖୁସି ଓ ସ୍ନେହୀ ସ୍ୱଭାବ। ପ୍ରେମରେ ସୁଖର ଭଲ ଲକ୍ଷଣ।', 'संतुलित, खुश और स्नेही स्वभाव। प्रेम में सुख का अच्छा लक्षण।', 'A balanced, happy, affectionate nature. A good promise of happiness in love.')),
    sign('h-low', t('ମସ୍ତିଷ୍କ ରେଖାର ବହୁତ ପାଖରେ', 'मस्तिष्क रेखा के बहुत पास', 'Very close to the head line'), say(HEART, 'ଭାବନା ନିଷ୍ପତ୍ତିରେ ବାରମ୍ବାର ମିଶେ।', 'भावनाएँ फ़ैसलों में बार-बार दखल देती हैं।', 'The heart always interferes with the affairs of the head.')),
  ],
  bhagya: [
    sign('f-life', t('ଜୀବନ ରେଖାରୁ ଆରମ୍ଭ', 'जीवन रेखा से शुरू', 'Rises from the life line'), say(FATE, 'ଆରମ୍ଭର ବର୍ଷ କଷ୍ଟର, ତା’ପରେ ନିଜ ପରିଶ୍ରମ ଓ ଗୁଣରେ ସଫଳତା।', 'शुरू के साल कठिन, फिर अपनी मेहनत और गुण से सफलता।', 'Difficult early years, then success by own effort and merit.')),
    sign('f-moon', t('ଚନ୍ଦ୍ର ପର୍ବତରୁ ଆରମ୍ଭ', 'चंद्र पर्वत से शुरू', 'Rises from the Moon mount'), say(FATE, 'ଘଟଣା ଓ ବଦଳରେ ଭରା ଭାଗ୍ୟ, ଅନ୍ୟ ଲୋକଙ୍କ ଇଚ୍ଛା ଉପରେ ବେଶି ନିର୍ଭର।', 'घटनाओं और बदलाव से भरा भाग्य, दूसरों की इच्छा पर ज़्यादा निर्भर।', 'Eventful and changeable, depending much on the wishes of others.')),
    sign('f-middle', t('ହାତର ମଝିରୁ ଆରମ୍ଭ', 'हथेली के बीच से शुरू', 'Begins in the middle of the palm'), say(FATE, 'ଆରମ୍ଭ ଜୀବନ କଷ୍ଟର। ରେଖା ସ୍ପଷ୍ଟ ଉଠି ସୂର୍ଯ୍ୟ ପର୍ବତକୁ ଶାଖା ଦେଲେ ନିଜ ଭାଗ୍ୟ ନିଜେ ଗଢ଼ନ୍ତି।', 'शुरू का जीवन कठिन। रेखा साफ़ ऊपर जाए और सूर्य पर्वत को शाखा दे, तो अपना भाग्य खुद बनाते हैं।', 'A hard early life. If the line rises clearly with a branch to the Sun, such people build their own fortune.')),
    sign('f-head', t('ମସ୍ତିଷ୍କ ରେଖାରୁ ଆରମ୍ଭ', 'मस्तिष्क रेखा से शुरू', 'Rises from the head line'), say(FATE, 'ନିଜ ବୁଦ୍ଧିରେ ସଫଳତା, ଜୀବନର ପରବର୍ତ୍ତୀ ଭାଗରେ।', 'अपनी बुद्धि से सफलता, जीवन के बाद के हिस्से में।', 'Success by own brains, in the later part of life.')),
    sign('f-heart-jupiter', t('ହୃଦୟ ରେଖା ସହ ମିଶି ଗୁରୁ ପର୍ବତକୁ ଯାଏ', 'हृदय रेखा से मिलकर गुरु पर्वत को जाती है', 'Joins the heart line and goes to Jupiter'), say(FATE, 'ସ୍ନେହରୁ ସୁଖ। ପ୍ରେମ ଓ ବନ୍ଧୁତା ବଡ଼ ଲକ୍ଷ୍ୟ ପାଇବାରେ ସାହାଯ୍ୟ କରେ।', 'स्नेह से सुख। प्रेम और दोस्ती बड़ा लक्ष्य पाने में मदद करती है।', 'Happiness through affection; love and friendship help reach the highest aims.')),
    sign('f-to-jupiter', t('ଶାଖା ଗୁରୁ ପର୍ବତକୁ', 'शाखा गुरु पर्वत को', 'A branch goes to Jupiter'), say(FATE, 'ଦାୟିତ୍ୱ, ଅଧିକାର ଓ ଉଚ୍ଚ ପଦ। ସଫଳତାର ସବୁଠାରୁ ବଡ଼ ଚିହ୍ନ ମଧ୍ୟରୁ ଗୋଟିଏ।', 'ज़िम्मेदारी, अधिकार और ऊँचा पद। सफलता के सबसे बड़े निशानों में से एक।', 'Responsibility, authority and a high position. One of the best signs of success.')),
    sign('f-to-sun', t('ଶାଖା ସୂର୍ଯ୍ୟ ପର୍ବତକୁ', 'शाखा सूर्य पर्वत को', 'A branch goes to the Sun mount'), say(FATE, 'ଧନ ଓ ଲୋକଙ୍କ ମଧ୍ୟରେ ବଡ଼ ନାମ।', 'धन और लोगों के बीच बड़ा नाम।', 'Wealth and a great public name.')),
    sign('f-to-mercury', t('ଶାଖା ବୁଧ ପର୍ବତକୁ', 'शाखा बुध पर्वत को', 'A branch goes to Mercury'), say(FATE, 'ବିଜ୍ଞାନ ବା ବ୍ୟବସାୟରେ ବିଶେଷ ସଫଳତା।', 'विज्ञान या व्यापार में खास सफलता।', 'A special achievement in science or trade.')),
    sign('f-helper', t('ଚନ୍ଦ୍ର ପର୍ବତରୁ ଏକ ରେଖା ଆସି ଏଥିରେ ମିଶେ', 'चंद्र पर्वत से एक रेखा आकर इसमें मिलती है', 'A line from the Moon mount joins it'), say(FATE, 'କୌଣସି ବାହାର ଲୋକଙ୍କ ସାଥ୍ ଭାଗ୍ୟକୁ ଆଗକୁ ନିଏ।', 'किसी बाहर के व्यक्ति का साथ भाग्य को आगे बढ़ाता है।', 'Another person’s influence helps the fate along.')),
    sign('f-stop-heart', t('ହୃଦୟ ରେଖାରେ ଅଟକେ', 'हृदय रेखा पर रुक जाती है', 'Stops at the heart line'), say(FATE, 'ସ୍ନେହ ସମ୍ପର୍କର କଥା କାମରେ ବାଧା ଦିଏ।', 'स्नेह-संबंध की बातें काम में रुकावट डालती हैं।', 'Matters of the heart get in the way of work.')),
    sign('f-stop-head', t('ମସ୍ତିଷ୍କ ରେଖାରେ ଅଟକେ', 'मस्तिष्क रेखा पर रुक जाती है', 'Stops at the head line'), say(FATE, 'ନିଜର ଭୁଲ ନିଷ୍ପତ୍ତି କାମରେ ବାଧା ଦିଏ।', 'अपना ही गलत फ़ैसला काम में रुकावट डालता है।', 'An own wrong decision gets in the way of work.')),
    sign('f-double', t('ଦୁଇଟି ସ୍ପଷ୍ଟ ଭାଗ୍ୟ ରେଖା', 'दो साफ़ भाग्य रेखाएँ', 'Two clear fate lines'), say(FATE, 'ଏକା ସାଙ୍ଗରେ ଦୁଇଟି କାମ: ଗୋଟିଏ ମୁଖ୍ୟ, ଗୋଟିଏ ସଉକର।', 'एक साथ दो काम: एक मुख्य, एक शौक का।', 'Two careers at once, one perhaps as a hobby.')),
  ],
  surya: [
    sign('s-life', t('ଜୀବନ ରେଖାରୁ ଆରମ୍ଭ', 'जीवन रेखा से शुरू', 'Rises from the life line'), say(SUN, 'ଯେଉଁ କାମ କରନ୍ତି ସେଥିରେ ସଫଳତା, ଭାଗ୍ୟରୁ ନୁହେଁ, ନିଜ କାମରୁ।', 'जो भी काम करें उसमें सफलता, किस्मत से नहीं, अपने काम से।', 'Success in whatever life is led, but not from luck.')),
    sign('s-fate', t('ଭାଗ୍ୟ ରେଖାରୁ ଆରମ୍ଭ', 'भाग्य रेखा से शुरू', 'Rises from the fate line'), say(SUN, 'ନିଜ କାମରେ ନିଶ୍ଚିତ ପରିଚୟ, ନିଜ ଚେଷ୍ଟାରେ।', 'अपने काम में पहचान, अपनी कोशिश से।', 'Recognition in one’s work through own effort.')),
    sign('s-middle', t('ହାତର ମଝିରୁ ଆରମ୍ଭ', 'हथेली के बीच से शुरू', 'Begins in the middle of the palm'), say(SUN, 'କଷ୍ଟ ପରେ ସଫଳତା।', 'कठिनाइयों के बाद सफलता।', 'Success after difficulties.')),
    sign('s-moon', t('ଚନ୍ଦ୍ର ପର୍ବତରୁ ଆରମ୍ଭ', 'चंद्र पर्वत से शुरू', 'Rises from the Moon mount'), say(SUN, 'ଲୋକଙ୍କ ପ୍ରିୟ ହେବାରୁ ସଫଳତା: ଅଭିନେତା, ଗାୟକ, ବକ୍ତା, କଳାକାର।', 'लोगों का प्यारा बनकर सफलता: अभिनेता, गायक, वक्ता, कलाकार।', 'Success as a public favourite: actors, singers, speakers, artists.')),
    sign('s-head', t('ମସ୍ତିଷ୍କ ରେଖାରୁ ଆରମ୍ଭ', 'मस्तिष्क रेखा से शुरू', 'Rises from the head line'), say(SUN, 'ବୁଦ୍ଧିର କାମରୁ ସଫଳତା, ଅଧା ଜୀବନ ପରେ: ଲେଖକ, ବୈଜ୍ଞାନିକ।', 'दिमागी काम से सफलता, आधे जीवन के बाद: लेखक, वैज्ञानिक।', 'Success from work of the mind, after the middle of life: writers, scientists.')),
    sign('s-heart', t('ହୃଦୟ ରେଖାରୁ ଆରମ୍ଭ', 'हृदय रेखा से शुरू', 'Rises from the heart line'), say(SUN, 'ପରବର୍ତ୍ତୀ ଜୀବନରେ ସ୍ନେହ ସମ୍ପର୍କରୁ ସୁଖ, ଆରାମ ଓ ସଫଳତା।', 'आगे के जीवन में स्नेह के रिश्तों से सुख, आराम और सफलता।', 'Ease, happiness and success later in life, through affection.')),
    sign('s-two', t('ଦୁଇ-ତିନି ସମାନ୍ତର ରେଖା', 'दो-तीन साथ चलती रेखाएँ', 'Two or three lines side by side'), say(SUN, 'ଦୁଇ-ତିନି ପ୍ରକାର କାମରେ ସଫଳତା। ତଥାପି ଗୋଟିଏ ସ୍ପଷ୍ଟ ରେଖା ସବୁଠୁ ଭଲ।', 'दो-तीन तरह के काम में सफलता। फिर भी एक साफ़ रेखा सबसे अच्छी।', 'Success in two or three kinds of work. One clear line is still the best.')),
    sign('s-many', t('ବହୁତ ଛୋଟ ଛୋଟ ରେଖା', 'बहुत सी छोटी रेखाएँ', 'Many small lines'), say(SUN, 'କଳାପ୍ରେମୀ ମନ, କିନ୍ତୁ ବହୁତ ଲକ୍ଷ୍ୟ ଥିବାରୁ ଗୋଟିଏ ପୂରା ହୁଏ ନାହିଁ।', 'कला-प्रेमी मन, पर बहुत सारे लक्ष्य होने से एक पूरा नहीं होता।', 'An artistic nature, but too many aims to finish one.')),
  ],
  vivaha: [
    sign('v-sun', t('ଆଗକୁ ଯାଇ ସୂର୍ଯ୍ୟ ରେଖା ସହ ମିଶେ', 'आगे जाकर सूर्य रेखा से मिलती है', 'Runs on and joins the Sun line'), say(MARRIAGE, 'ଧନୀ ବା ନାମୀ ଜୀବନସାଥୀ।', 'धनी या नामी जीवनसाथी।', 'A partner of wealth or distinction.')),
    sign('v-top', t('ଉପରୁ ଏକ ରେଖା ଆସି ଏଥିରେ ପଡ଼େ', 'ऊपर से एक रेखा आकर इस पर गिरती है', 'A line from above falls on it'), say(MARRIAGE, 'ବିବାହରେ ବାଧା। ବିବାହ ରେଖା ଭଲ ଥିଲେ ସେ ବାଧା କଟିଯାଏ।', 'विवाह में अड़चनें। विवाह रेखा अच्छी हो तो वे पार हो जाती हैं।', 'Obstacles to the marriage; if the marriage line is good, they are overcome.')),
  ],
  swasthya: [
    sign('w-intuition', t('ବୁଧ ପର୍ବତରୁ ଚନ୍ଦ୍ର ପର୍ବତକୁ ଅର୍ଦ୍ଧଚନ୍ଦ୍ର ପରି ରେଖା', 'बुध पर्वत से चंद्र पर्वत तक आधे चाँद जैसी रेखा', 'A line like a half moon from Mercury to the Moon'), say(INTUITION, 'ଏହା ଅନ୍ତର୍ଜ୍ଞାନ ରେଖା: ସମ୍ବେଦନଶୀଳ ମନ, ସ୍ପଷ୍ଟ ସ୍ୱପ୍ନ, କ’ଣ କରିବା ଉଚିତ ତାହା ଭିତରୁ ବୁଝିବା।', 'यह अंतर्ज्ञान रेखा है: संवेदनशील मन, साफ़ सपने, क्या करना है यह भीतर से समझ आना।', 'The line of intuition: a sensitive nature, vivid dreams, an inner sense of what to do.')),
  ],
};

// ---------------------------------------------------------------- mounts

export const MOUNT_BASE: Record<ParvatKey, BookSay | null> = {
  guru: say(MOUNTS, 'ଆଗକୁ ବଢ଼ିବାର ଇଚ୍ଛା, ଶକ୍ତି ଓ ଅଧିକାରର ସ୍ଥାନ।', 'आगे बढ़ने की चाह, शक्ति और अधिकार की जगह।', 'The place of ambition, power and authority.'),
  shani: say(MOUNTS, 'ଗମ୍ଭୀରତା ଓ ସଂଯମର ସ୍ଥାନ।', 'गंभीरता और संयम की जगह।', 'The place of seriousness and reserve.'),
  surya: say(MOUNTS, 'ନାମ, ସଫଳତା ଓ ଫଳବନ୍ତ କାମର ସ୍ଥାନ।', 'नाम, सफलता और फलते काम की जगह।', 'The place of brilliance, fruitfulness and success.'),
  budha: say(MOUNTS, 'ବୁଦ୍ଧି, ବ୍ୟବସାୟ ଓ ବିଜ୍ଞାନର ସ୍ଥାନ।', 'बुद्धि, व्यापार और विज्ञान की जगह।', 'The place of the mind, trade and science.'),
  mangalPos: say(MOUNTS, 'ଜୀବନୀ ଶକ୍ତି ଓ ସାହସର ସ୍ଥାନ।', 'जीवन-शक्ति और साहस की जगह।', 'The place of vitality and courage.'),
  mangalNeg: say(MOUNTS, 'ଜୀବନୀ ଶକ୍ତି ଓ ସାହସର ସ୍ଥାନ।', 'जीवन-शक्ति और साहस की जगह।', 'The place of vitality and courage.'),
  chandra: say(MOUNTS, 'କଳ୍ପନା, ଭାବୁକତା ଓ ବଦଳର ସ୍ଥାନ।', 'कल्पना, भावुकता और बदलाव की जगह।', 'The place of imagination, romance and change.'),
  shukra: say(MOUNTS, 'ପ୍ରେମର ସ୍ଥାନ।', 'प्रेम की जगह।', 'The place of love.'),
  ketuRahu: null,
};

const FLAT_ANY = say(MOUNTS, 'ଉଠା ପର୍ବତ ଥିବା ଲୋକ ଭାବନାରେ ବେଶି ଚାଲନ୍ତି, ସମତଳ ହାତ ଥିବା ଲୋକ କମ୍।', 'उभरे पर्वत वाले लोग भावनाओं से ज़्यादा चलते हैं, सपाट हथेली वाले कम।', 'People with raised mounts are swayed more by feelings, people with flat palms less.');

const jupiter = cheiro(2, 'VII', 'The Mount of Jupiter');
const saturn = cheiro(2, 'VIII', 'The Mount of Saturn');
const mars = cheiro(2, 'VI', 'The Mount of Mars');
const venus = cheiro(2, 'XII', 'The Mount of Venus');

export const MOUNT_STATE: Record<ParvatKey, Partial<Record<ParvatObs['level'], BookSay[]>>> = {
  guru: {
    raised: [say(jupiter, 'ଆଗେଇ ଦାୟିତ୍ୱ ନେବା, ଲୋକଙ୍କୁ ଏକାଠି କରିବା ଓ ଲକ୍ଷ୍ୟ ପୂରା କରିବାର ଇଚ୍ଛା। ମସ୍ତିଷ୍କ ରେଖା ସ୍ପଷ୍ଟ ଓ ଲମ୍ବା ଥିଲେ ଚରିତ୍ର ବଳରେ ସଫଳତାର ଏହାଠାରୁ ବଡ଼ ଲକ୍ଷଣ ନାହିଁ।', 'आगे बढ़कर संभालने, लोगों को जोड़ने और लक्ष्य पूरा करने की चाह। मस्तिष्क रेखा साफ़ और लंबी हो तो अपने दम पर सफलता का इससे बड़ा लक्षण नहीं।', 'The wish to lead, organise and carry out an aim. With a clear, long head line there is no surer sign of success by strength of character.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  shani: {
    raised: [say(saturn, 'ଏକାନ୍ତ ଭଲ ଲାଗେ, ସାବଧାନ, ଚୁପଚାପ୍ କିନ୍ତୁ ଦୃଢ଼, ଗମ୍ଭୀର ବିଷୟ ପଢ଼ିବାର ଆଗ୍ରହ।', 'एकांत पसंद, सावधान, चुपचाप पर पक्का इरादा, गंभीर विषय पढ़ने की रुचि।', 'Likes solitude, prudent, quietly determined, drawn to serious study.')],
    flat: [say(saturn, 'ଜୀବନକୁ ହାଲୁକା ଭାବେ ନେବାର ଢଙ୍ଗ।', 'जीवन को हल्के ढंग से लेने का स्वभाव।', 'A light way of looking at life.')],
    depressed: [say(saturn, 'ଜୀବନକୁ ହାଲୁକା ଭାବେ ନେବାର ଢଙ୍ଗ।', 'जीवन को हल्के ढंग से लेने का स्वभाव।', 'A light way of looking at life.')],
  },
  surya: {
    raised: [say(cheiro(2, 'IX', 'The Mount of the Sun'), 'ନାମ ଓ ସୁନ୍ଦର ଜିନିଷର ସଉକ। ଉଦାର, ହସଖୁସି, ଆକର୍ଷଣୀୟ ଓ ଭାଗ୍ୟବାନ ବ୍ୟକ୍ତିତ୍ୱ।', 'नाम और सुंदर चीज़ों का शौक। उदार, खुशमिज़ाज, असरदार और भाग्यशाली व्यक्तित्व।', 'Love of fame and of beautiful things. Generous, sunny, forceful, a lucky personality.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  budha: {
    raised: [say(cheiro(2, 'X', 'The Mount of Mercury'), 'ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି, ଚଟାପଟ୍ ଉତ୍ତର, କହିବାର କଳା, ବ୍ୟବସାୟ ଓ ବିଜ୍ଞାନରେ ଦକ୍ଷତା। ମସ୍ତିଷ୍କ ରେଖା ଭଲ ଥିଲେ ଏହା ଆହୁରି ବଢ଼େ।', 'तेज़ दिमाग, हाज़िरजवाबी, बोलने की कला, व्यापार और विज्ञान में ढलने की क्षमता। मस्तिष्क रेखा अच्छी हो तो यह और बढ़ता है।', 'Quick brain, wit and eloquence, ability in trade and science. A good head line adds to it.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  mangalPos: {
    raised: [say(mars, 'ମନର ସାହସ: ତର୍କରେ ଶେଷ ଯାଏ ଲଢ଼ନ୍ତି, ଭଲ ଯୋଜନା କରନ୍ତି, ମତ ଲୁଚାଇ ଠିକ୍ ସମୟକୁ ଅପେକ୍ଷା କରନ୍ତି।', 'मन का साहस: बहस में अंत तक टिकते हैं, अच्छी योजना बनाते हैं, राय मन में रखकर सही समय का इंतज़ार करते हैं।', 'Courage of the mind: fights an argument to the finish, plans well, keeps opinions back until the right time.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  mangalNeg: {
    raised: [say(mars, 'ଜନ୍ମରୁ ଲଢ଼ୁଆ: ଆଗରେ ରହିବା, ଦୃଢ଼ ଇଚ୍ଛା, ନିଜ ଢଙ୍ଗରେ କାମ। ଉଦାର ମନ; ରାଗ ଶୀଘ୍ର ଆସେ ଓ ଶୀଘ୍ର ଯାଏ।', 'जन्म से जुझारू: आगे रहना, पक्का इरादा, अपने ढंग से काम। मन उदार; गुस्सा जल्दी आता है, जल्दी उतरता है।', 'A born fighter: takes the lead, firm of purpose, does things own way. Generous; temper comes and goes quickly.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  chandra: {
    raised: [say(cheiro(2, 'XI', 'The Mount of the Moon'), 'ବହୁତ କଳ୍ପନା, ଭାବୁକ କିନ୍ତୁ ଆଦର୍ଶବାଦୀ। ନୂଆ ଉପାୟ ଓ ଉଦ୍ଭାବନରେ ସଫଳ।', 'तेज़ कल्पना, भावुक पर आदर्शवादी। नए विचार और नई खोज में सफल।', 'Strong imagination, romantic but idealistic. Succeeds with new ideas and inventions.')],
    flat: [FLAT_ANY],
    depressed: [FLAT_ANY],
  },
  shukra: {
    raised: [say(venus, 'ପ୍ରେମରେ ବେଶି ଆବେଗ, ଲୋକଙ୍କୁ ଟାଣୁଥିବା ଆକର୍ଷଣ।', 'प्रेम में ज़्यादा जोश, लोगों को खींचने वाला आकर्षण।', 'More passion in love, a drawing charm.')],
    normal: [say(venus, 'ସ୍ନେହ ଓ ସାଥୀର ଇଚ୍ଛା, ଅନ୍ୟଙ୍କୁ ଖୁସି କରିବାର ମନ, ସୌନ୍ଦର୍ଯ୍ୟ ଓ ସଙ୍ଗୀତ ପ୍ରେମ। ବହୁତ ଭଲ ଚିହ୍ନ।', 'प्रेम और साथ की चाह, दूसरों को खुश रखने का मन, सुंदरता और संगीत से लगाव। बहुत अच्छा निशान।', 'Wish for love and company, the wish to please, love of beauty and music. An excellent sign.')],
    flat: [say(venus, 'ପ୍ରେମରେ ଆବେଗ କମ୍।', 'प्रेम में जोश कम।', 'Less passion in love.')],
    depressed: [say(venus, 'ପ୍ରେମରେ ଆବେଗ କମ୍।', 'प्रेम में जोश कम।', 'Less passion in love.')],
  },
  ketuRahu: {
    raised: [say(bs('68.39'), 'ଉଠା ପାପୁଲି: ଉଦାର, ଦାନୀ।', 'उठी हुई हथेली: उदार, दानी।', 'A high palm: generous.')],
    normal: [say(bs('70.11'), 'ନା ଗଭୀର ନା ଉଠା, ଭଲ ରେଖାରେ ଭରା (ସ୍ତ୍ରୀଙ୍କ ହାତ ପାଇଁ କୁହାଯାଇଛି): ଆରାମ ଓ ଧନ।', 'न गहरी न उठी, अच्छी रेखाओं वाली (स्त्री के हाथ के लिए कहा गया): आराम और धन।', 'Neither deep nor high and with good lines (said of a woman’s hand): comfort and wealth.')],
    depressed: [say(bs('68.39'), 'ଗୋଲ ଓ ଗଭୀର ପାପୁଲି: ଧନୀ। କେବଳ ଗଭୀର ହେଲେ ବାପାଙ୍କ ସମ୍ପତ୍ତି ମିଳେ ନାହିଁ।', 'गोल और गहरी हथेली: धनी। सिर्फ़ गहरी हो तो पिता की संपत्ति नहीं मिलती।', 'Round and hollow: rich. Only hollow: does not inherit the father’s property.')],
  },
};

// ---------------------------------------------------------------- marks

export const MOUNT_MARKS = ['star', 'cross', 'square', 'triangle', 'island'] as const;

const TRIANGLE = [
  say(bs('68.46'), 'ତ୍ରିଭୁଜ ଆକାରର ରେଖା: ଧନୀ।', 'त्रिकोण जैसी रेखाएँ: धनी।', 'Lines shaped like a triangle: rich.'),
  say(bs('68.49'), 'ତ୍ରିଭୁଜ: ଦାନ-ପୁଣ୍ୟ କରୁଥିବା ଲୋକ।', 'त्रिकोण: दान-पुण्य करने वाला।', 'A triangle: does acts of charity.'),
];

const MARK_ANY: Record<string, BookSay[]> = {
  island: [say(ISLAND, 'ସେହି ଗୁଣରେ ଦୁର୍ବଳତା।', 'उस गुण में कमज़ोरी।', 'A weakness in what that line or mount stands for.')],
  square: [say(STAR, 'ବଞ୍ଚାଇବାର ଚିହ୍ନ: କଷ୍ଟରୁ ବାହାରି ଆସିବା।', 'बचाव का निशान: मुश्किल से निकल आना।', 'The mark of preservation: coming safely through a difficulty.')],
  star: [say(STAR, 'ବହୁତ ଶୁଭ ଚିହ୍ନ।', 'बहुत शुभ निशान।', 'A most fortunate mark.')],
  cross: [say(STAR, 'କିଛି ବାଧା।', 'कुछ अड़चन।', 'Some hindrance.')],
  dot: [say(ISLAND, 'ସେହି ଗୁଣ କିଛି ସମୟ ପାଇଁ ଅଟକିଯାଏ।', 'वह गुण कुछ समय के लिए रुक जाता है।', 'That quality is held up for a time.')],
  chain: [say(CLASSES, 'ଜୋର୍ ଓ ଦୃଢ଼ ଇଚ୍ଛା କମ୍।', 'ज़ोर और पक्के इरादे की कमी।', 'Less force and fixity of purpose.')],
  fork: [say(CLASSES, 'ଦୁଇ ଫାଙ୍କ ସାଧାରଣତଃ ଭଲ, ସେହି ରେଖାର ଗୁଣ ବଢ଼ାଏ।', 'दो-शाखा आमतौर पर अच्छी, उस रेखा का गुण बढ़ाती है।', 'A fork is generally good and adds to the line’s quality.')],
  triangle: TRIANGLE,
};

/** `null` = the book has only illness, death or an accident there: nothing is said and the reader is told why. */
const LINE_MARK: Partial<Record<`${RekhaKey}:${string}`, BookSay[] | null>> = {
  'ayu:island': null,
  'ayu:dot': null,
  'ayu:chain': null,
  'buddhi:island': null,
  'buddhi:dot': null,
  'buddhi:cross': null,
  'buddhi:chain': null,
  'buddhi:fork': [say(HEAD, 'ଦୁଇ ପ୍ରକାର ମନ, ବ୍ୟବହାରିକ ଓ କଳ୍ପନାଶୀଳ। ନିଷ୍ପତ୍ତିରେ ଦ୍ୱିଧା ହେଲେ ମନର ପ୍ରଥମ କଥା ମାନନ୍ତୁ।', 'दो तरह का मन, व्यवहारिक और कल्पनाशील। फ़ैसले में दुविधा हो तो मन की पहली बात मानें।', 'Two minds in one, practical and imaginative. When in doubt, follow the first impulse.')],
  'hridaya:island': null,
  'hridaya:chain': [say(HEART, 'ଚଞ୍ଚଳ ପ୍ରେମ, ଲମ୍ବା ସମୟ ରହୁଥିବା ସ୍ନେହ କମ୍।', 'चंचल प्रेम, देर तक टिकने वाला लगाव कम।', 'A changeable heart, seldom a lasting affection.')],
  'hridaya:cross': null,
  'bhagya:island': [say(FATE, 'ସେ ସମୟରେ କାମରେ କଷ୍ଟ, କ୍ଷତି ଓ ଚିନ୍ତା।', 'उस समय काम में कठिनाई, हानि और चिंता।', 'A time of difficulty, loss and worry in work.')],
  'bhagya:square': [say(STAR, 'କ୍ଷତିରୁ ରକ୍ଷା।', 'हानि से बचाव।', 'Protection from loss.')],
  'bhagya:cross': null,
  'surya:star': [say(SUN, 'ସବୁଠାରୁ ଭାଗ୍ୟବାନ ଚିହ୍ନ ମଧ୍ୟରୁ ଗୋଟିଏ।', 'सबसे भाग्यशाली निशानों में से एक।', 'One of the luckiest signs to have.')],
  'surya:square': [say(SUN, 'ବିରୋଧୀଙ୍କଠାରୁ ଓ ପଦ ଉପରେ ଆସୁଥିବା ବିପଦରୁ ରକ୍ଷା।', 'विरोधियों से और पद पर आती आँच से बचाव।', 'Protection from opponents and attacks on one’s position.')],
  'surya:cross': [say(SUN, 'ନାମ ଓ ପଦରେ ବାଧା।', 'नाम और पद में अड़चन।', 'Difficulties about name or position.')],
  'surya:island': [say(SUN, 'ସେତିକି ସମୟ ପାଇଁ ପଦ ଓ ସଫଳତାରେ ବାଧା।', 'उतने समय के लिए पद और सफलता में रुकावट।', 'Position and success held back, only for that time.')],
  'vivaha:island': [say(MARRIAGE, 'ଆରମ୍ଭରେ ଥିଲେ ବିବାହରେ ଡେରି, ଅନ୍ୟ ସ୍ଥାନରେ କିଛି ସମୟର ଦୂରତା।', 'शुरू में हो तो विवाह में देर, और जगह हो तो कुछ समय की दूरी।', 'At the beginning: a delayed marriage. Elsewhere: a time of living apart.')],
  'vivaha:fork': [say(MARRIAGE, 'ଦୁହେଁ ଅଲଗା ଅଲଗା ରହିବା।', 'दोनों का अलग-अलग रहना।', 'The two live apart.')],
  'vivaha:chain': [say(MARRIAGE, 'ସମ୍ପର୍କରେ ବାରମ୍ବାର ଦୂରତା।', 'रिश्ते में बार-बार दूरी।', 'Repeated separations.')],
  'vivaha:cross': null,
  'swasthya:island': null,
  'swasthya:dot': null,
  'swasthya:chain': null,
  'swasthya:cross': null,
};

const MOUNT_MARK: Partial<Record<`${ParvatKey}:${string}`, BookSay[] | null>> = {
  'guru:star': [say(STAR, 'ସମ୍ମାନ, ଶକ୍ତି ଓ ଉଚ୍ଚ ପଦ।', 'सम्मान, शक्ति और ऊँचा पद।', 'Added honour, power and position.')],
  'guru:cross': [say(STAR, 'ଜୀବନରେ ଏକ ବହୁତ ଭାଗ୍ୟବାନ ସ୍ନେହ ସମ୍ପର୍କ।', 'जीवन में एक बहुत भाग्यशाली स्नेह-संबंध।', 'A very fortunate affection comes into the life.')],
  'shani:star': null,
  'shani:cross': null,
  'surya:star': [say(STAR, 'ଧନ ଓ ଯଶ, ଲୋକଙ୍କ ମଧ୍ୟରେ ଜୀବନ।', 'धन और यश, लोगों के बीच का जीवन।', 'Riches and glory, mostly with a public life.')],
  'surya:cross': [say(STAR, 'ଧନରେ ନିରାଶା।', 'धन के मामले में निराशा।', 'Disappointment in riches.')],
  'budha:star': [say(STAR, 'ବ୍ୟବସାୟ, ବିଜ୍ଞାନ ବା କହିବା କଳାରେ ଅସାଧାରଣ ସଫଳତା।', 'व्यापार, विज्ञान या बोलने की कला में असाधारण सफलता।', 'Unusual success in trade, science or eloquence.')],
  'budha:cross': null,
  'mangalNeg:star': [say(STAR, 'କୌଣସି ବଡ଼ ଲଢ଼େଇରୁ ବଡ଼ ନାମ।', 'किसी निर्णायक लड़ाई से बड़ा नाम।', 'Great distinction from one decisive battle.')],
  'mangalNeg:cross': null,
  'mangalPos:star': [say(STAR, 'ବୁଦ୍ଧିରେ ଜୀବନର ଲଢ଼େଇ ଜିତି ସମ୍ମାନ।', 'बुद्धि से जीवन की लड़ाई जीतकर सम्मान।', 'Honour won by the mind in the battle of life.')],
  'mangalPos:cross': [say(STAR, 'ବଡ଼ ବିରୋଧ।', 'बड़ा विरोध।', 'Great opposition.')],
  'chandra:star': [say(STAR, 'କଳ୍ପନା ବା ଉଦ୍ଭାବନରୁ ବଡ଼ ନାମ।', 'कल्पना या नई खोज से बड़ा नाम।', 'Great celebrity through imagination or invention.')],
  'chandra:cross': [say(STAR, 'ନିଜ କଳ୍ପନାରେ ନିଜେ ଭୁଲିଯିବା।', 'अपनी ही कल्पना से धोखा खाना।', 'Being deceived by one’s own imagination.')],
  'shukra:star': [say(STAR, 'ପ୍ରେମ ଓ ଆକର୍ଷଣରେ ବଡ଼ ସଫଳତା।', 'प्रेम और आकर्षण में बड़ी सफलता।', 'Great success in love and attraction.')],
  'shukra:cross': null,
};

export const lineMarkSays = (k: RekhaKey, m: string): BookSay[] | null => (LINE_MARK[`${k}:${m}`] !== undefined ? LINE_MARK[`${k}:${m}`]! : (MARK_ANY[m] ?? null));
export const mountMarkSays = (k: ParvatKey, m: string): BookSay[] | null => (MOUNT_MARK[`${k}:${m}`] !== undefined ? MOUNT_MARK[`${k}:${m}`]! : (MARK_ANY[m] ?? null));

/** Said where a book has only illness, death or an accident. */
export const MARK_LEFT_OUT: Tri = t(
  'ଏହି ସ୍ଥାନର ଚିହ୍ନ ପାଇଁ ପୁସ୍ତକରେ ରୋଗ, ଦୁର୍ଘଟଣା ବା ଡରାଉଥିବା କଥା ଅଛି। ତାହା ଆମେ ଦେଖାଉ ନାହିଁ।',
  'इस जगह के निशान के लिए किताब में बीमारी, दुर्घटना या डराने वाली बात है। उसे हम नहीं दिखाते।',
  'For a mark at this place the book speaks of illness, accidents or frightening things. We do not show that.'
);

// ---------------------------------------------------------------- thumb, fingers, wrist

export const FLEX_SAYS: Partial<Record<ThumbFlex, BookSay[]>> = {
  flexible: [say(THUMB_REF, 'ଉଦାର, ଖୋଲା ମନ, ଅନ୍ୟଙ୍କ ସହ ସହଜରେ ମିଶନ୍ତି। ଶୀଘ୍ର “ହଁ” କହନ୍ତି, ଖୋଲା ହାତରେ ଖର୍ଚ୍ଚ।', 'उदार, खुला मन, दूसरों के साथ आसानी से ढल जाते हैं। जल्दी “हाँ” कहते हैं, खुले हाथ से खर्च।', 'Generous, broad-minded, adapts to others. Quick to say yes, spends freely.')],
  stiff: [say(THUMB_REF, 'ନିଜ କଥାରେ ଦୃଢ଼, ସଂଯମୀ, ଭାବି ଉତ୍ତର ଦିଅନ୍ତି। ବନ୍ଧୁ ଡେରିରେ ହୁଅନ୍ତି।', 'अपनी बात के पक्के, संयमी, सोचकर जवाब देते हैं। दोस्त देर से बनते हैं।', 'Firm of will, reflects before answering, sticks to a decision. Slow to make friends.'), say(CHEIRO_RULES, 'ବନ୍ଧୁତା ଡେରିରେ ମିଳେ, କିନ୍ତୁ ଭରସାଯୋଗ୍ୟ।', 'दोस्ती देर से मिलती है, पर भरोसे की होती है।', 'Their friendship is hard to win but worth having.')],
};

export const TIP_SAYS: Record<AnguliTip, BookSay[]> = {
  pointed: [say(HASTA_REF, 'ସ୍ୱପ୍ନ ଓ ଆଦର୍ଶର ଦୁନିଆରେ ରହନ୍ତି। ସାଂସାରିକ କଥାରେ ମନ କମ୍।', 'सपनों और आदर्शों की दुनिया में रहते हैं। दुनियादारी में मन कम।', 'Lives in a world of dreams and ideals, little drawn to practical things.')],
  conic: [say(HASTA_REF, 'ଭାବୁକ କଳାପ୍ରେମୀ ମନ: ରଙ୍ଗ, ସଙ୍ଗୀତ ଓ ସୁନ୍ଦର ଜିନିଷ ଭଲ ଲାଗେ। ହାତ ଦୃଢ଼ ହେଲେ ଏହି ଗୁଣ କାମରେ ଲାଗେ।', 'भावुक, कला-प्रेमी मन: रंग, संगीत और सुंदर चीज़ें भाती हैं। हाथ सख्त हो तो यह हुनर काम भी आता है।', 'An artistic nature that loves colour, music and beauty. With a firm hand the talent is really used.')],
  square: [say(HASTA_REF, 'ବ୍ୟବହାରିକ, ଯୁକ୍ତିରେ ଚାଲନ୍ତି, ନିୟମରେ ପରିଶ୍ରମ। ବ୍ୟବସାୟ, ଓକିଲାତି, ଡାକ୍ତରୀ ଓ ବିଜ୍ଞାନରେ ଭଲ।', 'व्यवहारिक, तर्क से चलने वाले, नियम से मेहनत। व्यापार, वकालत, डॉक्टरी और विज्ञान में अच्छे।', 'Practical, logical, methodical workers. Do well in business, law, medicine and science.')],
  spatulate: [say(HASTA_REF, 'ନ ଥକୁଥିବା ଉତ୍ସାହ, ନୂଆ ଚିନ୍ତା, ଜିନିଷ ଗଢ଼ିବା ଓ ଖୋଜିବାର ସଉକ।', 'न थकने वाला जोश, अनोखी सोच, चीज़ें बनाने और खोजने का शौक।', 'Untiring energy, original ideas, a love of making and inventing.')],
  mixed: [say(HASTA_REF, 'ବହୁମୁଖୀ: ସବୁ କାମ ଅଳ୍ପ ଅଳ୍ପ ଜାଣନ୍ତି। ମସ୍ତିଷ୍କ ରେଖା ସ୍ପଷ୍ଟ ଓ ସିଧା ଥିଲେ ଗୋଟିଏ ଗୁଣ ଚମକେ।', 'बहुमुखी: हर काम थोड़ा-थोड़ा आता है। मस्तिष्क रेखा साफ़ और सीधी हो तो एक हुनर चमकता है।', 'Versatile, a little of everything. With a clear, straight head line one talent comes to the front.')],
};

export const KNOT_SAYS: Partial<Record<FingerKnots, BookSay[]>> = {
  smooth: [say(FINGERS_REF, 'ମନର ଡାକରେ ଚାଲନ୍ତି, ଶୀଘ୍ର ନିଷ୍ପତ୍ତି।', 'मन की प्रेरणा से चलते हैं, झट फ़ैसला।', 'Moved by impulse, quick to decide.')],
  knotted: [say(FINGERS_REF, 'ଭାବି-ଚିନ୍ତି, ସୂକ୍ଷ୍ମ ଭାବେ କାମ। ବଡ଼ ସଂଗଠକଙ୍କ ହାତରେ ଏପରି ଗଣ୍ଠି ମିଳେ।', 'सोच-समझकर, बारीकी से काम। बड़े संगठन चलाने वालों के हाथ में ऐसे जोड़ मिलते हैं।', 'Thoughtful, careful with detail. Common on the hands of great organisers.')],
};

export const BRACELET_NOTE: BookSay = say(
  BRACELETS,
  'ଗ୍ରୀକ୍ ଲୋକ ତିନି କଚଟି ରେଖାକୁ ସ୍ୱାସ୍ଥ୍ୟ, ଧନ ଓ ସୁଖର ରେଖା କହୁଥିଲେ। କାଇରୋ ଏହାକୁ ବେଶି ମହତ୍ତ୍ୱ ଦିଅନ୍ତି ନାହିଁ।',
  'यूनानी कलाई की तीन रेखाओं को सेहत, धन और सुख की रेखाएँ कहते थे। कीरो इन्हें ज़्यादा महत्व नहीं देते।',
  'The Greeks called the three wrist lines health, wealth and happiness. Cheiro gives them little weight.'
);

// ---------------------------------------------------------------- the rest of the hand, to tick

export interface HandSignGroup {
  id: string;
  title: Tri;
  signs: PalmSign[];
}
const mark = (theme: PalmTheme, s: PalmSign): PalmSign => ({ ...s, theme });

export const HAND_SIGNS: HandSignGroup[] = [
  {
    id: 'fingers',
    title: t('ଆଙ୍ଗୁଠି', 'उँगलियाँ', 'Fingers'),
    signs: [
      mark('mind', sign('x-long', t('ପାପୁଲି ତୁଳନାରେ ଲମ୍ବା ଆଙ୍ଗୁଠି', 'हथेली के हिसाब से लंबी उँगलियाँ', 'Fingers long for the palm'), say(bs('68.36'), 'ଆରାମର ଜୀବନ।', 'आराम का जीवन।', 'Lives in comfort.'), say(FINGERS_REF, 'ବୁଦ୍ଧିର କାମରେ ବେଶି ରୁଚି ଓ ଶକ୍ତି।', 'बुद्धि के काम में ज़्यादा रुचि और शक्ति।', 'Greater power of the mind.'))),
      mark('mind', sign('x-small', t('ଛୋଟ, ସରୁ ଆଙ୍ଗୁଠି', 'छोटी, पतली उँगलियाँ', 'Small, fine fingers'), say(bs('68.36'), 'ବୁଦ୍ଧିମାନ।', 'बुद्धिमान।', 'Intelligent.'), say(gp('65', '168'), 'ବୁଦ୍ଧିମାନଙ୍କ ଆଙ୍ଗୁଠି ଛୋଟ।', 'बुद्धिमानों की उँगलियाँ छोटी होती हैं।', 'The fingers of the intelligent are short.'))),
      mark('blessing', sign('x-close', t('ଯୋଡ଼ିଲେ ମଝିରେ ଫାଙ୍କ ରହେ ନାହିଁ', 'मिलाने पर बीच में जगह नहीं रहती', 'No gaps when the fingers are held together'), say(bs('68.43'), 'ବହୁତ ଧନ କମାଏ।', 'बहुत धन कमाता है।', 'Earns much money.'), say(gp('65', '169'), 'ଧନୀ ହୁଏ।', 'धनी होता है।', 'Becomes a rich man.'))),
      mark('work', sign('x-index', t('ତର୍ଜନୀ ଲମ୍ବା', 'तर्जनी लंबी', 'Index finger long'), say(FINGERS_REF, 'ଅଧିକାର ଓ ନେତୃତ୍ୱ ଭଲ ଲାଗେ।', 'अधिकार और नेतृत्व पसंद।', 'Love of power and of leading others.'), say(CHEIRO_RULES, 'ଲୋକଙ୍କୁ ସମ୍ଭାଳିବା ଓ ନିୟମ ଚଳାଇବାରେ ଭରସାଯୋଗ୍ୟ।', 'लोगों को संभालने और नियम चलाने में भरोसे लायक।', 'Can be trusted with charge of others and with making rules.'))),
      mark('mind', sign('x-middle', t('ମଧ୍ୟମା ବହୁତ ଲମ୍ବା', 'मध्यमा बहुत लंबी', 'Middle finger very long'), say(FINGERS_REF, 'ବୁଝି ଚାଲିବା, ଏକାନ୍ତ ପସନ୍ଦ, ପଢ଼ାପଢ଼ିର ମନ।', 'समझदारी, एकांत पसंद, पढ़ने वाला मन।', 'Prudence, love of solitude, a studious mind.'))),
      mark('work', sign('x-ring', t('ଅନାମିକା ଲମ୍ବା', 'अनामिका लंबी', 'Ring finger long'), say(FINGERS_REF, 'ସୌନ୍ଦର୍ଯ୍ୟ ପ୍ରେମ, ନାମ କମାଇବାର ଇଚ୍ଛା।', 'सुंदरता से प्रेम, नाम कमाने की चाह।', 'Love of the beautiful and the wish for fame.'))),
      mark('mind', sign('x-little', t('କନିଷ୍ଠା ଲମ୍ବା (ଅନାମିକାର ଉପର ଗଣ୍ଠି ପାର୍)', 'छोटी उँगली लंबी (अनामिका के ऊपरी जोड़ से आगे)', 'Little finger long (past the ring finger’s top joint)'), say(FINGERS_REF, 'ଭାଷା ଶିଖିବା ଓ କହିବାର ଭଲ ଶକ୍ତି।', 'भाषाएँ सीखने और बोलने की अच्छी शक्ति।', 'Gift for languages and for speaking.'))),
      mark('mind', sign('x-little-short', t('କନିଷ୍ଠା ଛୋଟ', 'छोटी उँगली बहुत छोटी', 'Little finger short'), say(CHEIRO_RULES, 'କହିବା ଅପେକ୍ଷା ଲେଖିବାରେ ଭଲ।', 'बोलने से बेहतर लिखते हैं।', 'Writes better than speaks.'))),
      mark('mind', sign('x-equal', t('ତର୍ଜନୀ ଓ ଅନାମିକା ସମାନ', 'तर्जनी और अनामिका बराबर', 'Index and ring fingers equal'), say(CHEIRO_RULES, 'ସନ୍ତୁଳିତ ମନର ସବୁଠାରୁ ଭଲ ଲକ୍ଷଣ। କମ୍ ମିଳେ।', 'संतुलित मन का सबसे अच्छा लक्षण। कम मिलता है।', 'The best sign of an evenly balanced mind. Rare.'))),
      mark('mind', sign('x-back', t('ଆଙ୍ଗୁଠି ସହଜରେ ପଛକୁ ନଇଁଯାଏ', 'उँगलियाँ आसानी से पीछे झुकती हैं', 'Fingers bend back easily'), say(FINGERS_REF, 'ଖୋଲା ମନ, କଥା ଶୀଘ୍ର ବୁଝନ୍ତି।', 'खुला मन, बात जल्दी समझते हैं।', 'Open-minded, quick to take in ideas.'))),
      mark('mind', sign('x-in', t('ଆଙ୍ଗୁଠି ଭିତରକୁ ବଙ୍କା', 'उँगलियाँ भीतर की ओर मुड़ी', 'Fingers curve inwards'), say(CHEIRO_RULES, 'ଧୀରେ ବୁଝନ୍ତି, କିନ୍ତୁ ମନେ ବହୁତ ଦିନ ରହେ।', 'धीरे समझते हैं, पर याद बहुत रहता है।', 'Slow to grasp but with a memory that holds.'))),
      mark('mind', sign('x-gap-1', t('ତର୍ଜନୀ-ମଧ୍ୟମା ମଝିରେ ଅଧିକ ଫାଙ୍କ', 'तर्जनी और मध्यमा के बीच ज़्यादा जगह', 'Wide space between index and middle'), say(FINGERS_REF, 'ସ୍ୱାଧୀନ ଚିନ୍ତା।', 'आज़ाद सोच।', 'Independence of thought.'))),
      mark('work', sign('x-gap-3', t('ଅନାମିକା-କନିଷ୍ଠା ମଝିରେ ଅଧିକ ଫାଙ୍କ', 'अनामिका और छोटी उँगली के बीच ज़्यादा जगह', 'Wide space between ring and little'), say(FINGERS_REF, 'ନିଜ ଇଚ୍ଛାରେ କାମ କରିବାର ସ୍ୱଭାବ।', 'अपनी मर्ज़ी से काम करने का स्वभाव।', 'Independence of action.'))),
    ],
  },
  {
    id: 'thumb',
    title: t('ବୁଢ଼ା ଆଙ୍ଗୁଠି', 'अँगूठा', 'Thumb'),
    signs: [
      mark('energy', sign('t-long', t('ଲମ୍ବା ଓ ସୁଗଢ଼', 'लंबा और सुडौल', 'Long and well made'), say(CHEIRO_RULES, 'ଦୃଢ଼ ଇଚ୍ଛାଶକ୍ତି। ଯେତେ ଲମ୍ବା, ଇଚ୍ଛାଶକ୍ତି ସେତେ କାମ ଚଳାଏ।', 'मज़बूत इच्छा-शक्ति। जितना लंबा, उतना इच्छा-शक्ति से काम।', 'Strong will. The longer the thumb, the more will rules the actions.'))),
      mark('mind', sign('t-waist', t('ମଝି ଭାଗ ସରୁ, ଅଣ୍ଟା ପରି', 'बीच का हिस्सा कमर जैसा पतला', 'Middle part slim like a waist'), say(CHEIRO_RULES, 'କୌଶଳ, କୋମଳତା ଓ ବୁଦ୍ଧିରେ କାମ ହାସଲ।', 'समझदारी, नरमी और चतुराई से काम निकालना।', 'Tact, gentleness and skill in argument.'))),
      mark('mind', sign('t-straight', t('ମଝି ଭାଗ ଉପର ଭାଗ ପରି ମୋଟା', 'बीच का हिस्सा ऊपर जितना ही मोटा', 'Middle part as full as the top'), say(THUMB_REF, 'ସିଧା କଥା, ଯୁକ୍ତି ଓ ତର୍କ ଉପରେ ଭରସା।', 'सीधी बात, तर्क और दलील पर भरोसा।', 'Speaks plainly and relies on reason and argument.'))),
      mark('energy', sign('t-gap', t('ତର୍ଜନୀଠାରୁ ବେଶ୍ ଦୂରରେ', 'तर्जनी से काफ़ी दूर', 'Wide space from the index finger'), say(FINGERS_REF, 'ନିଜ ଇଚ୍ଛାର ମାଲିକ, ନିର୍ଭୀକ।', 'अपने मन का मालिक, निडर।', 'Independence of will, fearless.'))),
      mark('blessing', sign('t-barley', t('ମଝି ଗଣ୍ଠିରେ ଯଅ ଆକାରର ରେଖା', 'बीच के जोड़ पर जौ जैसी रेखा', 'A barley-shaped line at the middle joint'), say(bs('68.42'), 'ଧନୀ।', 'धनी।', 'Rich.'), say(gp('65', '169'), 'ଧନୀ ହୁଏ।', 'धनी होता है।', 'Becomes rich.'))),
    ],
  },
  {
    id: 'palm',
    title: t('ପାପୁଲି, ନଖ ଓ କଚଟି', 'हथेली, नाखून और कलाई', 'Palm, nails and wrist'),
    signs: [
      mark('blessing', sign('p-red', t('ଲାଲ ପାପୁଲି', 'लाल हथेली', 'Red palms'), say(bs('68.40'), 'ଧନୀ।', 'धनी।', 'Rich.'), say(gp('65', '169'), 'ବହୁତ ଧନୀ।', 'बहुत धनी।', 'Very rich.'))),
      mark('blessing', sign('p-lotus', t('ପଦ୍ମ ପାଖୁଡ଼ା ପରି କୋମଳ, ଝାଳ ହୁଏ ନାହିଁ', 'कमल की पंखुड़ी जैसी कोमल, पसीना नहीं आता', 'Soft as lotus petals, not perspiring'), say(gp('63', '162'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'))),
      mark('energy', sign('p-firm', t('ହାତ ଦୃଢ଼, ଟାଣ', 'हाथ मज़बूत, कसा हुआ', 'A firm hand'), say(CHEIRO_RULES, 'ଉତ୍ସାହୀ ଓ ଭରସାଯୋଗ୍ୟ ସ୍ୱଭାବ।', 'जोश वाला और भरोसेमंद स्वभाव।', 'An energetic, reliable nature.'))),
      mark('blessing', sign('p-nails', t('ତମ୍ବା ରଙ୍ଗର ଲାଲ ନଖ', 'ताँबे जैसे लाल नाखून', 'Copper-red nails'), say(bs('68.41'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'), say(gp('65', '169'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'))),
      mark('blessing', sign('p-wrist', t('କଚଟି ଦୃଢ଼, ଗଣ୍ଠି ଦେଖାଯାଏ ନାହିଁ', 'कलाई मज़बूत, जोड़ दिखता नहीं', 'Firm wrist, the joint not seen'), say(bs('68.38'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'))),
    ],
  },
  {
    id: 'whole',
    title: t('ପୂରା ହାତର ରେଖା', 'पूरे हाथ की रेखाएँ', 'Lines of the whole hand'),
    signs: [
      mark('blessing', sign('l-deep', t('ସବୁ ରେଖା ଗଭୀର ଓ ଚିକ୍କଣ', 'सारी रेखाएँ गहरी और चिकनी', 'All lines deep and glossy'), say(bs('68.43'), 'ଧନୀ।', 'धनी।', 'Rich.'))),
      mark('blessing', sign('l-three', t('କଚଟିରୁ ତିନି ରେଖା ପାପୁଲି ମଝି ଯାଏ', 'कलाई से तीन रेखाएँ हथेली के बीच तक', 'Three lines from the wrist to mid-palm'), say(bs('68.44'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'), say(gp('65', '169'), 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.'))),
      mark('mind', sign('l-net', t('ସାରା ହାତରେ ସରୁ ରେଖାର ଜାଲ', 'पूरे हाथ पर बारीक रेखाओं का जाल', 'A net of fine lines over the whole hand'), say(CLASSES, 'ବହୁତ ସମ୍ବେଦନଶୀଳ, ଚିନ୍ତା ବେଶି, ନିଷ୍ପତ୍ତିରେ ଡେରି।', 'बहुत संवेदनशील, चिंता ज़्यादा, फ़ैसले में देर।', 'Highly strung, worries much, slow to decide.'))),
      mark('mind', sign('l-space', t('ହୃଦୟ ଓ ମସ୍ତିଷ୍କ ରେଖା ମଝିର ଜାଗା ସମାନ', 'हृदय और मस्तिष्क रेखा के बीच की जगह बराबर', 'Even space between heart and head lines'), say(SPACES, 'ସନ୍ତୁଳିତ ବିଚାର, ଥଣ୍ଡା ମୁଣ୍ଡ। ବହୁତ ଭଲ ଚିହ୍ନ।', 'संतुलित समझ, ठंडा दिमाग। बहुत अच्छा निशान।', 'Balanced judgment, level-headed. A most excellent sign.'))),
      mark('mind', sign('l-mystic', t('ସେହି ଜାଗା ମଝିରେ ଅଲଗା କ୍ରସ୍', 'उसी जगह के बीच अलग क्रॉस', 'A separate cross in the middle of that space'), say(MYSTIC, 'ଗୂଢ଼ ବିଦ୍ୟା ଓ ଆଧ୍ୟାତ୍ମିକତା ପାଇଁ ସ୍ୱାଭାବିକ ଗୁଣ।', 'गूढ़ विद्या और अध्यात्म का स्वाभाविक गुण।', 'A natural gift for mysticism and hidden learning.'))),
      mark('mind', sign('l-solomon', t('ତର୍ଜନୀ ମୂଳରେ ଅର୍ଦ୍ଧଗୋଲ ମୁଦି ପରି ରେଖା', 'तर्जनी की जड़ में अँगूठी जैसा आधा गोला', 'A half ring at the root of the index finger'), say(MYSTIC, 'ଗୂଢ଼ ବିଦ୍ୟାରେ ଗୁରୁ ସ୍ତର ଯାଏ ପହଞ୍ଚିବାର ଇଚ୍ଛା।', 'गूढ़ विद्या में गुरु के स्तर तक पहुँचने की चाह।', 'The wish to become a master of hidden learning.'))),
    ],
  },
];

// ---------------------------------------------------------------- figures

export interface PalmFigure {
  id: string;
  name: Tri;
  says: BookSay[];
}
const king = (ref: PalmRef) => say(ref, 'ରାଜା ହେବାର ଲକ୍ଷଣ।', 'राजा होने का लक्षण।', 'The mark of a king.');
const queen = (ref: PalmRef) => say(ref, 'ସ୍ତ୍ରୀଙ୍କ ହାତରେ: ରାଣୀ ହେବାର ଲକ୍ଷଣ।', 'स्त्री के हाथ में: रानी होने का लक्षण।', 'On a woman’s hand: the mark of a queen.');
const commander = (ref: PalmRef) => say(ref, 'ସେନାପତି ହେବାର ଲକ୍ଷଣ।', 'सेनापति होने का लक्षण।', 'The mark of a commander of armies.');
const treasure = (ref: PalmRef) => say(ref, 'ଧନଭଣ୍ଡାରର ରକ୍ଷକ।', 'खज़ाने का रक्षक।', 'A guardian of treasure.');
const five = (ref: PalmRef) => say(ref, 'ପଞ୍ଚ ମହାପୁରୁଷଙ୍କ ହାତ-ପାଦର ଚିହ୍ନ ମଧ୍ୟରେ ଏହାର ନାମ ଅଛି।', 'पंच महापुरुषों के हाथ-पैर के चिह्नों में इसका नाम है।', 'Named among the marks on the hands and feet of the five great men.');
const GP = gp('65', '169');

export const PALM_FIGURES: PalmFigure[] = [
  { id: 'shankha', name: t('ଶଙ୍ଖ', 'शंख', 'Conch'), says: [king(bs('68.45')), queen(bs('70.10')), king(GP)] },
  { id: 'chakra', name: t('ଚକ୍ର', 'चक्र', 'Wheel'), says: [commander(bs('68.47')), king(GP)] },
  { id: 'padma', name: t('ପଦ୍ମ', 'कमल', 'Lotus'), says: [king(bs('68.45')), queen(bs('70.10')), king(GP)] },
  { id: 'matsya', name: t('ମାଛ', 'मछली', 'Fish'), says: [say(bs('68.44'), 'ପାପୁଲି ମଝିରେ ଦୁଇଟି ମାଛ: ପ୍ରତିଦିନ ଅନେକ ଲୋକଙ୍କୁ ଖୁଆଏ।', 'हथेली के बीच दो मछलियाँ: रोज़ बहुत लोगों को खिलाता है।', 'Two fishes in mid-palm: feeds many people daily.'), queen(bs('70.10')), say(GP, 'ଦୁଇଟି ମାଛ: ବଡ଼ ଯଜ୍ଞ କରେ। ମାଛ ଲାଞ୍ଜ: ବୁଦ୍ଧି।', 'दो मछलियाँ: बड़ा यज्ञ करने वाला। मछली की पूँछ: बुद्धि।', 'Two fishes: performs great sacrifices. A fish tail: intellect.')] },
  { id: 'dhwaja', name: t('ଧ୍ୱଜା', 'ध्वज', 'Flag'), says: [say(bs('68.48'), 'ବହୁତ ଧନୀ।', 'बहुत धनी।', 'Very rich.'), queen(bs('70.10')), say(GP, 'ରତ୍ନର ମାଲିକ।', 'रत्नों का स्वामी।', 'Owns jewels.')] },
  { id: 'chhatra', name: t('ଛତ୍ର', 'छत्र', 'Umbrella'), says: [king(bs('68.45')), queen(bs('70.10')), king(GP)] },
  { id: 'kalasha', name: t('କଳସ', 'कलश', 'Pitcher'), says: [treasure(bs('68.46')), queen(bs('70.10')), say(GP, 'ରତ୍ନର ମାଲିକ।', 'रत्नों का स्वामी।', 'Owns jewels.')] },
  { id: 'ankusha', name: t('ଅଙ୍କୁଶ', 'अंकुश', 'Goad'), says: [treasure(bs('68.46')), queen(bs('70.10')), say(GP, 'ରତ୍ନର ମାଲିକ।', 'रत्नों का स्वामी।', 'Owns jewels.')] },
  { id: 'vajra', name: t('ବଜ୍ର', 'वज्र', 'Thunderbolt'), says: [say(bs('68.45'), 'ଧନୀ।', 'धनी।', 'Rich.'), say(GP, 'ଧନର ଲକ୍ଷଣ।', 'धन का लक्षण।', 'Indicates riches.')] },
  { id: 'khadga', name: t('ଖଣ୍ଡା', 'तलवार', 'Sword'), says: [commander(bs('68.47')), king(GP)] },
  { id: 'dhanush', name: t('ଧନୁ', 'धनुष', 'Bow'), says: [commander(bs('68.47')), king(GP)] },
  { id: 'trishula', name: t('ତ୍ରିଶୂଳ', 'त्रिशूल', 'Trident'), says: [five(bs('69.22'))] },
  { id: 'mandira', name: t('ମନ୍ଦିର', 'मंदिर', 'Temple'), says: [say(bs('68.49'), 'ଦାନ-ପୁଣ୍ୟ କରୁଥିବା ଲୋକ।', 'दान-पुण्य करने वाला।', 'Does acts of charity.')] },
  { id: 'swastika', name: t('ସ୍ୱସ୍ତିକ', 'स्वस्तिक', 'Swastika'), says: [king(GP)] },
  { id: 'ratha', name: t('ରଥ', 'रथ', 'Chariot'), says: [queen(bs('70.10')), five(bs('69.17'))] },
  { id: 'asana', name: t('ଆସନ', 'आसन', 'Seat'), says: [queen(bs('70.10'))] },
  { id: 'dhala', name: t('ଢାଲ', 'ढाल', 'Shield'), says: [five(bs('69.22'))] },
  { id: 'vina', name: t('ବୀଣା', 'वीणा', 'Lute'), says: [five(bs('69.22'))] },
];
