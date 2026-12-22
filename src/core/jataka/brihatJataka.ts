// ============================================================================
//  WHAT THE OLD BOOK SAYS
//  The Brihat Jataka of Varaha Mihira, translated into English by
//  N. Chidambaram Iyer (Foster Press, Madras, 1885; public domain; scan and text
//  of the Wellcome Collection, b2488442x). Chapters 13, 14, 16, 17, 18 and 20
//  were read for this file and every line below is a short summary of one verse
//  in our own words, with its verse and its page in that edition.
//
//  Left out on purpose, and marked with `cut`: death, disease and defects of the
//  body, loss of children, insults, and words about sex and caste. A verse made
//  only of such words has no text here (`harsh`). Nothing is added to a verse.
//  The book gives no reading for Rahu and Ketu in these chapters: neither do we.
// ============================================================================
import type { PlanetName } from '../../types/jataka';
import type { Tri } from './traditionWords';

export interface BookLine {
  /** Chapter of the Brihat Jataka. */
  ch: number;
  /** Verse; "note" for the translator's notes. */
  v: string;
  /** Page of the 1885 edition. */
  p: string;
  /** Harsh parts of the verse were left out. */
  cut?: boolean;
  /** The verse has nothing but harsh words: only the place is given. */
  harsh?: boolean;
  t: Tri;
}

export const BRIHAT_JATAKA_LINK = 'https://wellcomecollection.org/works/afmgm695';

type Row = readonly [v: string, p: string, hi: string, or: string, en: string, cut?: 1];
const NONE: Tri = { en: '', hi: '', or: '' };
const line = (ch: number, [v, p, hi, or, en, cut]: Row): BookLine =>
  hi ? { ch, v, p, cut: !!cut, t: { hi, or, en } } : { ch, v, p, cut: true, harsh: true, t: NONE };
const harsh = (v: string, p: string): Row => [v, p, '', '', '', 1];

// ── Chapter 16: the Moon in the 27 nakshatras (Ashwini first) ───────────────
export const MOON_NAKSHATRA: BookLine[] = ([
  ['1', '157', 'आभूषणों का शौक, सुंदर रूप, लोगों में प्रिय, काम में कुशल और बुद्धिमान', 'ଅଳଙ୍କାରର ସଉକ, ସୁନ୍ଦର ରୂପ, ଲୋକପ୍ରିୟ, କାମରେ କୁଶଳ ଓ ବୁଦ୍ଧିମାନ', 'fond of ornaments, fine looks, popular, skilled in work and intelligent'],
  ['1', '158', 'काम में सफलता, सच बोलना, निरोग, समर्थ और शोक से दूर', 'କାମରେ ସଫଳତା, ସତ କହିବା, ନୀରୋଗ, ସମର୍ଥ ଓ ଶୋକରୁ ଦୂର', 'success in work, truthful, healthy, able and free from grief'],
  ['2', '158', 'खाने का शौक, तेजस्वी रूप और दूर तक यश', 'ଖାଇବାର ସଉକ, ତେଜସ୍ୱୀ ରୂପ ଓ ଦୂର ଯାଏଁ ଯଶ', 'a great eater, bright looks and wide fame', 1],
  ['2', '158', 'सच बोलना, दूसरे के धन का लालच नहीं, साफ़ आदतें, मीठी बोली, पक्के विचार और सुंदर रूप', 'ସତ କହିବା, ପର ଧନରେ ଲୋଭ ନାହିଁ, ସଫା ଅଭ୍ୟାସ, ମିଠା କଥା, ଦୃଢ଼ ବିଚାର ଓ ସୁନ୍ଦର ରୂପ', 'truthful, no greed for what others own, clean habits, sweet speech, firm views and fine looks'],
  ['3', '158', 'विचार बदलते रहना, समर्थ, थोड़ा संकोची, अच्छी बोली, फुर्तीला और धनी', 'ବିଚାର ବଦଳୁଥିବା, ସମର୍ଥ, ଟିକିଏ ଡରୁଆ, ଭଲ କଥା, ଚଞ୍ଚଳ ଓ ଧନୀ', 'changing views, able, timid, good speech, active and rich', 1],
  ['3', '158', 'जल्दी गुस्सा आना', 'ଶୀଘ୍ର ରାଗ ଆସିବା', 'quick to anger', 1],
  ['4', '158', 'भक्ति, धीरज, सुख से रहना, भला स्वभाव, शांत और थोड़े में खुश', 'ଭକ୍ତି, ଧୈର୍ଯ୍ୟ, ସୁଖରେ ରହିବା, ଭଲ ସ୍ୱଭାବ, ଶାନ୍ତ ଓ ଅଳ୍ପରେ ଖୁସି', 'devout, patient, a comfortable life, good-natured, quiet and pleased with little', 1],
  ['5', '158', 'इच्छाओं पर वश, सबका प्रिय, शास्त्रों का ज्ञान, धनी और दान-पुण्य में रुचि', 'ଇଚ୍ଛା ଉପରେ ବଶ, ସମସ୍ତଙ୍କ ପ୍ରିୟ, ଶାସ୍ତ୍ର ଜ୍ଞାନ, ଧନୀ ଓ ଦାନ-ପୁଣ୍ୟରେ ରୁଚି', 'master of desires, liked by all, learned in the Shastras, rich and fond of charity'],
  ['5', '158', 'सब कुछ खा लेना और दूसरों के काम पर ध्यान न देना', 'ସବୁ ଖାଇଦେବା ଓ ଅନ୍ୟର କାମରେ ଧ୍ୟାନ ନ ଦେବା', 'eats everything and pays no heed to the work of others', 1],
  ['6', '158', 'बहुत से सेवक, देव और पितरों की पूजा, बड़े कामों में लगना', 'ଅନେକ ସେବକ, ଦେବ ଓ ପିତୃଙ୍କ ପୂଜା, ବଡ଼ କାମରେ ଲାଗିବା', 'many servants, worship of the gods and ancestors, engaged in important works'],
  ['6', '159', 'मीठी बोली, खुले हाथ से देना, घूमने की आदत और राजा की सेवा', 'ମିଠା କଥା, ଖୋଲା ହାତରେ ଦେବା, ବୁଲିବା ଅଭ୍ୟାସ ଓ ରାଜାଙ୍କ ସେବା', 'sweet speech, generous, fond of wandering, serves under kings'],
  ['7', '159', 'सबका प्रिय, विद्या से कमाई और सुख का जीवन', 'ସମସ୍ତଙ୍କ ପ୍ରିୟ, ବିଦ୍ୟାରୁ ରୋଜଗାର ଓ ସୁଖର ଜୀବନ', 'liked by all, earns by learning and lives in comfort'],
  ['7', '159', 'फुर्तीला और हर काम का उपाय निकालने वाला स्वभाव', 'ଚଞ୍ଚଳ ଓ ସବୁ କାମର ଉପାୟ ବାହାର କରିବା ସ୍ୱଭାବ', 'active and full of resources', 1],
  ['8', '159', 'रंग-बिरंगे वस्त्र और फूलों का शौक, सुंदर आँखें और अंग', 'ରଙ୍ଗବେରଙ୍ଗ ବସ୍ତ୍ର ଓ ଫୁଲର ସଉକ, ସୁନ୍ଦର ଆଖି ଓ ଅଙ୍ଗ', 'wears clothes and flowers of many colours, beautiful eyes and limbs'],
  ['8', '159', 'कोमल और शांत स्वभाव, मन पर वश, व्यापार में कुशल, दयालु, मीठी बोली, दान में रुचि; प्यास सहन नहीं होती', 'କୋମଳ ଓ ଶାନ୍ତ ସ୍ୱଭାବ, ମନ ଉପରେ ବଶ, ବ୍ୟବସାୟରେ କୁଶଳ, ଦୟାଳୁ, ମିଠା କଥା, ଦାନରେ ରୁଚି; ଶୋଷ ସହି ହୁଏ ନାହିଁ', 'mild and quiet, self-controlled, skilled in trade, merciful, sweet speech, fond of charity; cannot bear thirst'],
  ['9', '159', 'तेजस्वी रूप, साफ़ बोली, धन कमाने में कुशल, खर्च में कसावट', 'ତେଜସ୍ୱୀ ରୂପ, ସ୍ପଷ୍ଟ କଥା, ଧନ ରୋଜଗାରରେ କୁଶଳ, ଖର୍ଚ୍ଚରେ କସା', 'bright looks, clear speech, skilled in earning, tight with money', 1],
  ['9', '159', 'धनी, दूर देश में रहना, जगह-जगह घूमना; भूख सहन नहीं होती', 'ଧନୀ, ଦୂର ଦେଶରେ ରହିବା, ଜାଗା ଜାଗା ବୁଲିବା; ଭୋକ ସହି ହୁଏ ନାହିଁ', 'rich, lives in foreign lands, moves from place to place; cannot bear hunger'],
  ['10', '159', 'मित्र कम, खुश मिज़ाज, सदाचारी, पर गुस्सा जल्दी', 'ବନ୍ଧୁ କମ୍, ହସଖୁସି ମିଜାଜ, ସଦାଚାରୀ, କିନ୍ତୁ ରାଗ ଶୀଘ୍ର', 'few friends, very cheerful, virtuous, but quick to anger'],
  ['10', '159', 'स्वाभिमानी, धनी, सुखी, किसी को दुख न देना, पक्के विचार और ठाठ का जीवन', 'ସ୍ୱାଭିମାନୀ, ଧନୀ, ସୁଖୀ, କାହାକୁ ଦୁଃଖ ନ ଦେବା, ଦୃଢ଼ ବିଚାର ଓ ଆରାମର ଜୀବନ', 'proud, rich, happy, harms no one, firm views and a life of luxury'],
  ['11', '160', 'मन का जीवनसाथी, स्वाभिमान और मित्रों से लगाव', 'ମନ ମୁତାବକ ଜୀବନସାଥୀ, ସ୍ୱାଭିମାନ ଓ ବନ୍ଧୁଙ୍କ ସହ ସ୍ନେହ', 'an agreeable spouse, proud and attached to friends'],
  ['11', '160', 'आज्ञाकारी, धर्म के नियमों का ज्ञान, बहुत मित्र, उपकार मानना और लौटाना, सबका प्रिय', 'ଆଜ୍ଞାକାରୀ, ଧର୍ମର ନିୟମ ଜଣା, ଅନେକ ବନ୍ଧୁ, ଉପକାର ମାନିବା ଓ ଫେରାଇବା, ସମସ୍ତଙ୍କ ପ୍ରିୟ', 'obedient, knows the rules of virtue, many friends, grateful, returns favours and is liked by all'],
  ['12', '160', 'समृद्ध, विद्वान, उदार जीवनसाथी, धनी और दूर तक यश', 'ସମୃଦ୍ଧ, ବିଦ୍ୱାନ, ଉଦାର ଜୀବନସାଥୀ, ଧନୀ ଓ ଦୂର ଯାଏଁ ଯଶ', 'prosperous, learned, a liberal-minded spouse, rich and widely famous'],
  ['12', '160', 'दान देना, धनी, वीर, संगीत का प्रेम, साथ ही खर्च में कसावट', 'ଦାନ ଦେବା, ଧନୀ, ବୀର, ସଙ୍ଗୀତ ପ୍ରେମ, ସାଙ୍ଗକୁ ଖର୍ଚ୍ଚରେ କସା', 'liberal in gifts, rich, brave, fond of music, yet tight with money'],
  ['13', '160', 'कड़ी बोली, सच बोलना, शत्रु पर जीत, बिना सोचे काम में हाथ डालना और आज़ाद ढंग', 'କଡ଼ା କଥା, ସତ କହିବା, ଶତ୍ରୁ ଉପରେ ଜୟ, ନ ଭାବି କାମରେ ହାତ ଦେବା ଓ ସ୍ୱାଧୀନ ଢଙ୍ଗ', 'harsh speech, truthful, conquers enemies, begins work without thinking and goes an independent way', 1],
  ['13', '160', 'साफ़ बोली, धन कमाने में कुशल, धन जीवनसाथी के हाथ में देना, खर्च में कसावट', 'ସ୍ପଷ୍ଟ କଥା, ଧନ ରୋଜଗାରରେ କୁଶଳ, ଧନ ଜୀବନସାଥୀଙ୍କ ହାତରେ ଦେବା, ଖର୍ଚ୍ଚରେ କସା', 'clear speech, skilled in earning, leaves the money with the spouse, tight with money', 1],
  ['14', '160', 'बोलने में समर्थ, सुखी, बाल-बच्चों वाला परिवार, शत्रु पर जीत और सदाचार', 'କହିବାରେ ସମର୍ଥ, ସୁଖୀ, ପିଲାଛୁଆଙ୍କ ପରିବାର, ଶତ୍ରୁ ଉପରେ ଜୟ ଓ ସଦାଚାର', 'an able speaker, happy, with children and grandchildren, conquers enemies, virtuous'],
  ['14', '160', 'सुडौल अंग, सबका प्रिय, गहरी विद्या, दूसरे के धन का लालच नहीं और धनी', 'ସୁଗଠିତ ଅଙ୍ଗ, ସମସ୍ତଙ୍କ ପ୍ରିୟ, ଗଭୀର ବିଦ୍ୟା, ପର ଧନରେ ଲୋଭ ନାହିଁ ଓ ଧନୀ', 'perfect limbs, liked by all, deeply learned, no greed for what others own, and rich'],
] as Row[]).map((r) => line(16, r));

// ── Chapter 17: the Moon in the 12 signs (Mesha first) ──────────────────────
export const MOON_SIGN: BookLine[] = ([
  ['1', '161', 'साग-सब्ज़ी और गरम भोजन पसंद, गुस्सा आकर जल्दी उतरना, यात्रा का शौक, मित्र बनाने में कुशल, स्वाभिमानी; मन चंचल, धन टिकता नहीं और पानी से डर', 'ଶାଗ-ପନିପରିବା ଓ ଗରମ ଖାଦ୍ୟ ପସନ୍ଦ, ରାଗ ଆସି ଶୀଘ୍ର ଥମିବା, ଯାତ୍ରାର ସଉକ, ବନ୍ଧୁ କରିବାରେ କୁଶଳ, ସ୍ୱାଭିମାନୀ; ମନ ଚଞ୍ଚଳ, ଧନ ରହେ ନାହିଁ ଓ ପାଣିକୁ ଡର', 'likes vegetables and hot meals, anger that soon melts, fond of travel, skilled in making friends, proud; a changing mind, money that does not stay and a fear of water', 1],
  ['2', '161', 'सुंदर रूप और चाल, खुले हाथ से देना, कठिनाई सह लेना, बड़ा प्रभाव, मिलनसार और धीर, मित्रों से लगाव, जवानी और बुढ़ापे में सुख', 'ସୁନ୍ଦର ରୂପ ଓ ଚାଲି, ଖୋଲା ହାତରେ ଦେବା, କଷ୍ଟ ସହିବା, ବଡ଼ ପ୍ରଭାବ, ମିଳାମିଶା ଓ ଧୀର, ବନ୍ଧୁଙ୍କ ସହ ସ୍ନେହ, ଯୁବା ଓ ବୁଢ଼ା ବୟସରେ ସୁଖ', 'fine looks and gait, generous, bears misfortune, great influence, agreeable and patient, attached to friends, happy when young and when old', 1],
  ['3', '161', 'शास्त्रों का ज्ञान, तेज़ बुद्धि, हाज़िरजवाब, दूसरे का मन समझना, मीठी बोली, संगीत और नृत्य का प्रेम, खाने का शौक, संदेश पहुँचाने का काम', 'ଶାସ୍ତ୍ର ଜ୍ଞାନ, ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି, ଚଟାପଟ ଉତ୍ତର, ଅନ୍ୟର ମନ ବୁଝିବା, ମିଠା କଥା, ସଙ୍ଗୀତ ଓ ନୃତ୍ୟର ପ୍ରେମ, ଖାଇବାର ସଉକ, ବାର୍ତ୍ତା ପହଞ୍ଚାଇବା କାମ', 'learned in the Shastras, a sharp mind, witty, reads the thoughts of others, sweet speech, fond of music and dance, a great eater, carries messages', 1],
  ['4', '162', 'तेज़ चाल, एक बहुत अच्छा मित्र, ज्योतिष का ज्ञान, कई घर, चंद्र की तरह घटता-बढ़ता धन, मीठे बोल से मान जाना, पानी और वन का प्रेम', 'ଶୀଘ୍ର ଚାଲି, ଜଣେ ବହୁତ ଭଲ ବନ୍ଧୁ, ଜ୍ୟୋତିଷ ଜ୍ଞାନ, ଅନେକ ଘର, ଚନ୍ଦ୍ର ପରି ବଢ଼ୁ-କମୁ ଥିବା ଧନ, ମିଠା କଥାରେ ମାନିଯିବା, ପାଣି ଓ ବଣର ପ୍ରେମ', 'walks fast, an excellent friend, learned in astrology, many houses, wealth that grows and shrinks like the Moon, won over by kind words, fond of water and forests', 1],
  ['5', '162', 'गुस्सा जल्दी और देर तक, वन और पर्वत का प्रेम, खुले हाथ से देना, साहसी, सिद्धांत पक्के, स्वाभिमानी और माता से लगाव', 'ରାଗ ଶୀଘ୍ର ଓ ବହୁ ସମୟ, ବଣ ଓ ପାହାଡ଼ର ପ୍ରେମ, ଖୋଲା ହାତରେ ଦେବା, ସାହସୀ, ନୀତି ଦୃଢ଼, ସ୍ୱାଭିମାନୀ ଓ ମା’ଙ୍କ ସହ ସ୍ନେହ', 'quick and long anger, fond of forests and hills, generous, bold, firm principles, proud and attached to the mother', 1],
  ['6', '162', 'लज्जा से कोमल आँखें और चाल, सुख का जीवन, सच बोलना, नृत्य-संगीत-चित्रकला में कुशल, शास्त्रों का ज्ञान, सदाचारी, बुद्धिमान, मीठी बोली, दूर देश में रहना', 'ଲାଜରେ କୋମଳ ଆଖି ଓ ଚାଲି, ସୁଖର ଜୀବନ, ସତ କହିବା, ନୃତ୍ୟ-ସଙ୍ଗୀତ-ଚିତ୍ରକଳାରେ କୁଶଳ, ଶାସ୍ତ୍ର ଜ୍ଞାନ, ସଦାଚାରୀ, ବୁଦ୍ଧିମାନ, ମିଠା କଥା, ଦୂର ଦେଶରେ ରହିବା', 'eyes and gait softened by modesty, a comfortable life, truthful, skilled in dance, music and painting, learned, virtuous, intelligent, sweet speech, lives in foreign lands', 1],
  ['7', '163', 'देव, ब्राह्मण और साधुओं का आदर, बुद्धिमान, पराए धन का लालच नहीं, धार्मिक जीवन, यात्रा का शौक, धनी, व्यापारी, विद्वानों से मिली उपाधि, परिवार की रक्षा', 'ଦେବ, ବ୍ରାହ୍ମଣ ଓ ସାଧୁଙ୍କ ଆଦର, ବୁଦ୍ଧିମାନ, ପର ଧନରେ ଲୋଭ ନାହିଁ, ଧାର୍ମିକ ଜୀବନ, ଯାତ୍ରାର ସଉକ, ଧନୀ, ବ୍ୟବସାୟୀ, ବିଦ୍ୱାନଙ୍କଠାରୁ ମିଳିଥିବା ଉପାଧି, ପରିବାରର ରକ୍ଷା', 'respects the gods, Brahmins and holy men, intelligent, no greed, a religious life, fond of travel, rich, a trader, a title given by the learned, protects the family', 1],
  ['8', '163', 'बड़ी आँखें, चौड़ी छाती, राजा से मान; मन की बात सीधे न कहना', 'ବଡ଼ ଆଖି, ଚଉଡ଼ା ଛାତି, ରାଜାଙ୍କଠାରୁ ମାନ; ମନକଥା ସିଧା ନ କହିବା', 'broad eyes and chest, respected by kings; not of a straightforward nature', 1],
  ['9', '163', 'पिता की संपत्ति मिलना, खुले हाथ से देना, ग्रंथ लिखना, बोलने में बल और कौशल, बहुत से काम, शिल्प में कुशल, गहरी सूझ, दबाव से नहीं केवल प्रेम से मानना', 'ବାପାଙ୍କ ସମ୍ପତ୍ତି ମିଳିବା, ଖୋଲା ହାତରେ ଦେବା, ଗ୍ରନ୍ଥ ଲେଖିବା, କହିବାରେ ବଳ ଓ କୌଶଳ, ଅନେକ କାମ, ଶିଳ୍ପରେ କୁଶଳ, ଗଭୀର ବୁଦ୍ଧି, ଚାପରେ ନୁହେଁ କେବଳ ସ୍ନେହରେ ମାନିବା', 'inherits from the father, generous, an author, powerful and skilled in speech, many works, skilled in sculpture, a deep inventive mind, never yields to force but only to kindness', 1],
  ['10', '163', 'जीवनसाथी और बच्चों से लगाव, पुण्य के काम, सलाह मानना, मिलनसार पर काम में धीमे, घूमने का स्वभाव, बलवान, ग्रंथ लिखना, खर्च में कसावट; ठंड सहन नहीं होती', 'ଜୀବନସାଥୀ ଓ ପିଲାଙ୍କ ସହ ସ୍ନେହ, ପୁଣ୍ୟ କାମ, ପରାମର୍ଶ ମାନିବା, ମିଳାମିଶା କିନ୍ତୁ କାମରେ ଧୀର, ବୁଲିବା ସ୍ୱଭାବ, ବଳବାନ, ଗ୍ରନ୍ଥ ଲେଖିବା, ଖର୍ଚ୍ଚରେ କସା; ଥଣ୍ଡା ସହି ହୁଏ ନାହିଁ', 'attached to spouse and children, deeds of virtue, open to advice, amiable but slow at work, fond of wandering, powerful, an author, tight with money; cannot bear cold', 1],
  ['11', '164', 'ऊँचा कद, जीवन में उतार-चढ़ाव, फूल और सुगंध का शौक, मित्रों से लगाव, बिना थके चलना', 'ଡେଙ୍ଗା, ଜୀବନରେ ଉଠାପଡ଼ା, ଫୁଲ ଓ ସୁଗନ୍ଧର ସଉକ, ବନ୍ଧୁଙ୍କ ସହ ସ୍ନେହ, ନ ଥକି ଚାଲିବା', 'tall, rises and falls by turns, fond of flowers and perfumes, attached to friends, walks without tiring', 1],
  ['12', '164', 'समुद्र की उपज और दूसरी चीज़ों का व्यापार, जीवनसाथी और वस्त्रों से प्रेम, सुडौल और चमकता शरीर, सुंदर आँखें, शत्रु पर जीत, धनी, सुखी और विद्वान', 'ସମୁଦ୍ର ଜିନିଷ ଓ ଅନ୍ୟ ଜିନିଷର ବ୍ୟବସାୟ, ଜୀବନସାଥୀ ଓ ବସ୍ତ୍ରର ପ୍ରେମ, ସୁଗଠିତ ଓ ଉଜ୍ଜ୍ୱଳ ଶରୀର, ସୁନ୍ଦର ଆଖି, ଶତ୍ରୁ ଉପରେ ଜୟ, ଧନୀ, ସୁଖୀ ଓ ବିଦ୍ୱାନ', 'trades in the produce of the sea and other goods, fond of spouse and clothes, perfect limbs and a bright body, beautiful eyes, defeats enemies, rich, happy and learned', 1],
] as Row[]).map((r) => line(17, r));

// ── Chapter 18: the other planets in the signs ──────────────────────────────
const S = (rows: Row[], signs: number[][]): Record<number, BookLine> =>
  Object.fromEntries(rows.flatMap((r, i) => signs[i].map((s) => [s, line(18, r)])));

const PAIRS = [[0, 7], [1, 6], [2, 5], [3], [4], [8, 11], [9], [10]];

export const PLANET_SIGN: Partial<Record<PlanetName, Record<number, BookLine>>> = {
  Surya: S([
    ['1', '165', 'दूर तक यश, समर्थ, घूमने का स्वभाव, शस्त्र धारण, धन थोड़ा। नोट: ठीक उच्च अंश पर सूर्य हो तो बहुत धन और एक जगह टिकना', 'ଦୂର ଯାଏଁ ଯଶ, ସମର୍ଥ, ବୁଲିବା ସ୍ୱଭାବ, ଶସ୍ତ୍ର ଧାରଣ, ଧନ ଅଳ୍ପ। ଟିପ୍ପଣୀ: ଠିକ୍ ଉଚ୍ଚ ଅଂଶରେ ସୂର୍ଯ୍ୟ ଥିଲେ ବହୁତ ଧନ ଓ ଗୋଟିଏ ଜାଗାରେ ରହିବା', 'wide fame, able, fond of wandering, bears arms, small wealth. Note: with the Sun on its exact exaltation degree, very rich and settled in one place'],
    ['1', '165', 'वस्त्र, सुगंध जैसी चीज़ों का व्यापार और संगीत में कुशल', 'ବସ୍ତ୍ର, ସୁଗନ୍ଧ ପରି ଜିନିଷର ବ୍ୟବସାୟ ଓ ସଙ୍ଗୀତରେ କୁଶଳ', 'deals in clothes, perfumes and other goods, skilled in music', 1],
    ['2', '165', 'व्याकरण का ज्ञान, ज्योतिषी और धनी', 'ବ୍ୟାକରଣ ଜ୍ଞାନ, ଜ୍ୟୋତିଷୀ ଓ ଧନୀ', 'learned in grammar, an astrologer and rich'],
    ['2', '165', 'आज़ाद और तेज़ स्वभाव, धन कम, दूसरों का काम करना, पैदल यात्रा की थकान', 'ସ୍ୱାଧୀନ ଓ ତେଜ ସ୍ୱଭାବ, ଧନ କମ୍, ଅନ୍ୟର କାମ କରିବା, ପାଦଚଲା ଯାତ୍ରାର କ୍ଳାନ୍ତି', 'independent, fierce, poor, does the work of others, tired by journeys on foot'],
    ['2', '165', 'वन, पर्वत और गोशाला में रहने का प्रेम, बलवान', 'ବଣ, ପାହାଡ଼ ଓ ଗୁହାଳରେ ରହିବାର ପ୍ରେମ, ବଳବାନ', 'fond of living in forests, mountains and cow-sheds, powerful', 1],
    ['2', '165', 'लेखन, चित्रकला, साहित्य और गणित में कुशल', 'ଲେଖା, ଚିତ୍ରକଳା, ସାହିତ୍ୟ ଓ ଗଣିତରେ କୁଶଳ', 'skilled in writing, painting, literature and mathematics', 1],
    ['3', '165', 'घूमने का स्वभाव और धातु-रसायन का काम', 'ବୁଲିବା ସ୍ୱଭାବ ଓ ଧାତୁ-ରସାୟନର କାମ', 'fond of wandering, an alchemist', 1],
    ['3', '165', 'तेज़ स्वभाव, बिना सोचे काम में हाथ डालना, शस्त्र विद्या का बड़ा ज्ञान, विष से जुड़े काम से कमाई', 'ତେଜ ସ୍ୱଭାବ, ନ ଭାବି କାମରେ ହାତ ଦେବା, ଶସ୍ତ୍ର ବିଦ୍ୟାର ବଡ଼ ଜ୍ଞାନ, ବିଷ ସହ ଜଡ଼ିତ କାମରୁ ରୋଜଗାର', 'fierce, begins work without thinking, vastly learned in arms, earns by work connected with poison'],
    ['4', '166', 'साधुओं से मान, धनी, आज़ाद, चिकित्सा और शिल्प का ज्ञान', 'ସାଧୁଙ୍କଠାରୁ ମାନ, ଧନୀ, ସ୍ୱାଧୀନ, ଚିକିତ୍ସା ଓ ଶିଳ୍ପର ଜ୍ଞାନ', 'respected by sages, rich, independent, learned in medicine and sculpture'],
    ['4', '166', 'छोटी चीज़ों का व्यापार, धन थोड़ा, अपने पद से अलग काम', 'ଛୋଟ ଜିନିଷର ବ୍ୟବସାୟ, ଧନ ଅଳ୍ପ, ନିଜ ପଦରୁ ଅଲଗା କାମ', 'deals in small goods, little wealth, work unlike the station in life', 1],
    ['4', '166', 'अपने पद से अलग काम और धन कम', 'ନିଜ ପଦରୁ ଅଲଗା କାମ ଓ ଧନ କମ୍', 'work unlike the station in life, and poor', 1],
    ['4', '166', 'जल की उपज के व्यापार से धन और स्त्रियों से आदर', 'ଜଳ ଜିନିଷର ବ୍ୟବସାୟରୁ ଧନ ଓ ସ୍ତ୍ରୀମାନଙ୍କଠାରୁ ଆଦର', 'grows rich by the produce of water, respected by women'],
  ], [[0], [1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11]]),
  Mangala: S([
    ['5', '166', 'राजा से मान, घूमने का स्वभाव, सेनापति या व्यापारी, धनी', 'ରାଜାଙ୍କଠାରୁ ମାନ, ବୁଲିବା ସ୍ୱଭାବ, ସେନାପତି କିମ୍ବା ବ୍ୟବସାୟୀ, ଧନୀ', 'respected by the king, fond of wandering, a commander or a trader, rich', 1],
    ['5', '166', 'जादू के खेल का ज्ञान, सजने का शौक, संकोची, मित्रों की सलाह कम मानना', 'ଯାଦୁ ଖେଳର ଜ୍ଞାନ, ସଜେଇ ହେବାର ସଉକ, ଡରୁଆ, ବନ୍ଧୁଙ୍କ ପରାମର୍ଶ କମ୍ ମାନିବା', 'learned in games of magic, fond of dressing up, timid, seldom takes the advice of friends', 1],
    ['6', '166', 'तेजस्वी रूप, संतान, दूसरों की मदद, संगीत और युद्ध में कुशल, निडर; मित्र कम, खर्च में कसावट', 'ତେଜସ୍ୱୀ ରୂପ, ସନ୍ତାନ, ଅନ୍ୟର ସାହାଯ୍ୟ, ସଙ୍ଗୀତ ଓ ଯୁଦ୍ଧରେ କୁଶଳ, ନିର୍ଭୟ; ବନ୍ଧୁ କମ୍, ଖର୍ଚ୍ଚରେ କସା', 'bright looks, sons, helps others, skilled in music and fight, fearless; no friends, tight with money', 1],
    ['6', '166', 'धनी, समुद्र पार जाकर कमाई', 'ଧନୀ, ସମୁଦ୍ର ପାର ହୋଇ ରୋଜଗାର', 'rich, crosses the seas and earns wealth', 1],
    ['7', '167', 'धन कम, कठिनाई धीरज से सहना, वन में घूमना, निडर', 'ଧନ କମ୍, କଷ୍ଟ ଧୈର୍ଯ୍ୟରେ ସହିବା, ବଣରେ ବୁଲିବା, ନିର୍ଭୟ', 'poor, bears hardship with patience, wanders in forests, fearless', 1],
    ['7', '167', 'राजा का मंत्री, दूर तक यश, निडर; शत्रु भी बहुत', 'ରାଜାଙ୍କ ମନ୍ତ୍ରୀ, ଦୂର ଯାଏଁ ଯଶ, ନିର୍ଭୟ; ଶତ୍ରୁ ମଧ୍ୟ ଅନେକ', "a king's minister, wide fame, fearless; many enemies too", 1],
    ['7', '167', 'बहुत धन, कई पुत्र, राजा या राजा जैसा', 'ବହୁତ ଧନ, ଅନେକ ପୁତ୍ର, ରାଜା କିମ୍ବା ରାଜା ପରି', 'very rich, many sons, a king or like a king'],
    ['7', '167', 'आज़ाद स्वभाव, जगह-जगह घूमना, धन कम', 'ସ୍ୱାଧୀନ ସ୍ୱଭାବ, ଜାଗା ଜାଗା ବୁଲିବା, ଧନ କମ୍', 'independent, wanders from place to place, poor', 1],
  ], PAIRS),
  Budha: S([
    harsh('8', '167'),
    ['8', '167', 'उपदेशक, बड़ा परिवार, सदा कमाई में लगे रहना, खुले हाथ से देना और गुरु का आदर', 'ଉପଦେଶକ, ବଡ଼ ପରିବାର, ସବୁବେଳେ ରୋଜଗାରରେ ଲାଗିବା, ଖୋଲା ହାତରେ ଦେବା ଓ ଗୁରୁଙ୍କ ଆଦର', 'a preacher, a large family, always busy earning, generous, respects the teacher'],
    ['9', '167', 'बातूनी, शास्त्र, संगीत, नृत्य और चित्रकला का ज्ञान, मीठी बोली, सुख का जीवन', 'କଥାବାଗୀଶ, ଶାସ୍ତ୍ର, ସଙ୍ଗୀତ, ନୃତ୍ୟ ଓ ଚିତ୍ରକଳାର ଜ୍ଞାନ, ମିଠା କଥା, ସୁଖର ଜୀବନ', 'talkative, learned in the sciences, music, dance and painting, sweet speech, a life of comfort', 1],
    ['9', '167', 'जल से जुड़े काम से कमाई; रिश्तेदारों से कम बनना', 'ଜଳ ସହ ଜଡ଼ିତ କାମରୁ ରୋଜଗାର; ସମ୍ପର୍କୀୟଙ୍କ ସହ କମ୍ ପଟିବା', 'earns by work connected with water; disliked by relatives'],
    ['10', '167', 'जगह-जगह घूमना, धन और आराम कम', 'ଜାଗା ଜାଗା ବୁଲିବା, ଧନ ଓ ଆରାମ କମ୍', 'wanders from place to place, little wealth or comfort', 1],
    ['10', '168', 'खुले हाथ से देना, विद्वान, बहुत गुण, सुख का जीवन, धीर, सूझ वाला और निडर', 'ଖୋଲା ହାତରେ ଦେବା, ବିଦ୍ୱାନ, ଅନେକ ଗୁଣ, ସୁଖର ଜୀବନ, ଧୀର, ଉପାୟକୁଶଳ ଓ ନିର୍ଭୟ', 'generous, learned, many virtues, a life of comfort, patient, ingenious and fearless'],
    ['11', '168', 'दूसरों का काम करना, शिल्पी, धन कम, कर्ज़ और बिना मेहनताने का काम', 'ଅନ୍ୟର କାମ କରିବା, ଶିଳ୍ପୀ, ଧନ କମ୍, ଋଣ ଓ ବିନା ପାରିଶ୍ରମିକର କାମ', 'works for others, a sculptor, poor, debts and work without pay'],
    ['11', '168', 'राजा से मान, शास्त्र और कानून का ज्ञान', 'ରାଜାଙ୍କଠାରୁ ମାନ, ଶାସ୍ତ୍ର ଓ ଆଇନର ଜ୍ଞାନ', 'respected by kings, learned in the sciences and laws'],
    ['11', '168', 'मित्र बनाने में कुशल, दूसरे का विचार तुरंत समझना, हाथ की कारीगरी का ज्ञान', 'ବନ୍ଧୁ କରିବାରେ କୁଶଳ, ଅନ୍ୟର ବିଚାର ତୁରନ୍ତ ବୁଝିବା, ହସ୍ତଶିଳ୍ପର ଜ୍ଞାନ', 'skilled in making friends, quickly sees the views of others, learned in handicraft', 1],
  ], [[0, 7], [1, 6], [2], [3], [4], [5], [9, 10], [8], [11]]),
  Guru: S([
    ['12', '168', 'सेनापति, बहुत धन, बड़ा परिवार, खुले हाथ से देना, अच्छे सेवक, धीर, तेजस्वी, जीवनसाथी के साथ सुखी, बड़ा यश', 'ସେନାପତି, ବହୁତ ଧନ, ବଡ଼ ପରିବାର, ଖୋଲା ହାତରେ ଦେବା, ଭଲ ସେବକ, ଧୀର, ତେଜସ୍ୱୀ, ଜୀବନସାଥୀଙ୍କ ସହ ସୁଖୀ, ବଡ଼ ଯଶ', 'a commander, very rich, a large family, generous, good servants, patient, bright looks, happy with the spouse, great fame'],
    ['12', '168', 'निरोग, सुख का जीवन, धनी, मित्र और संतान, खुले हाथ से देना, सबका प्रिय', 'ନୀରୋଗ, ସୁଖର ଜୀବନ, ଧନୀ, ବନ୍ଧୁ ଓ ସନ୍ତାନ, ଖୋଲା ହାତରେ ଦେବା, ସମସ୍ତଙ୍କ ପ୍ରିୟ', 'healthy, a life of comfort, rich, friends and sons, generous, liked by all'],
    ['12', '168', 'बहुत वस्त्र, घर, सेवक, संतान और मित्र, मंत्री का पद, सुख का जीवन', 'ଅନେକ ବସ୍ତ୍ର, ଘର, ସେବକ, ସନ୍ତାନ ଓ ବନ୍ଧୁ, ମନ୍ତ୍ରୀ ପଦ, ସୁଖର ଜୀବନ', 'many clothes, houses, servants, sons and friends, a minister, a life of comfort'],
    ['13', '168', 'रत्न, संतान, धन, प्रभाव, बुद्धि और सुख', 'ରତ୍ନ, ସନ୍ତାନ, ଧନ, ପ୍ରଭାବ, ବୁଦ୍ଧି ଓ ସୁଖ', 'gems, sons, wealth, influence, intelligence and comfort'],
    ['13', '168', 'कर्क के गुरु जैसा ही: रत्न, संतान, धन, प्रभाव, बुद्धि और सुख; साथ में सेनापति का पद', 'କର୍କଟର ଗୁରୁ ପରି: ରତ୍ନ, ସନ୍ତାନ, ଧନ, ପ୍ରଭାବ, ବୁଦ୍ଧି ଓ ସୁଖ; ସାଙ୍ଗକୁ ସେନାପତି ପଦ', 'as with Jupiter in Cancer: gems, sons, wealth, influence, intelligence and comfort; besides, a commander'],
    ['13', '169', 'प्रांत का शासक, राजा का मंत्री, सेनापति या बहुत धनी', 'ପ୍ରଦେଶର ଶାସକ, ରାଜାଙ୍କ ମନ୍ତ୍ରୀ, ସେନାପତି କିମ୍ବା ବହୁତ ଧନୀ', "the ruler of a province, a king's minister, a commander or very rich"],
    ['13', '169', 'धन बहुत थोड़ा', 'ଧନ ବହୁତ ଅଳ୍ପ', 'very little wealth', 1],
    ['13', '169', 'पुस्तक कहती है: कर्क के चंद्र वाला फल (अध्याय १७, श्लोक ४): अच्छा मित्र, ज्योतिष का ज्ञान, कई घर, घटता-बढ़ता धन', 'ପୁସ୍ତକ କହେ: କର୍କଟର ଚନ୍ଦ୍ର ପରି ଫଳ (ଅଧ୍ୟାୟ ୧୭, ଶ୍ଳୋକ ୪): ଭଲ ବନ୍ଧୁ, ଜ୍ୟୋତିଷ ଜ୍ଞାନ, ଅନେକ ଘର, ବଢ଼ୁ-କମୁ ଥିବା ଧନ', 'the book says: as with the Moon in Cancer (chapter 17, verse 4): a good friend, learned in astrology, many houses, wealth that grows and shrinks'],
  ], PAIRS),
  Shukra: S([
    harsh('14', '169'),
    ['14', '169', 'अपने बल से धन, राजा का प्रिय, अपनों में बड़ा, यशस्वी और निडर', 'ନିଜ ବଳରେ ଧନ, ରାଜାଙ୍କ ପ୍ରିୟ, ନିଜ ଲୋକଙ୍କ ଭିତରେ ବଡ଼, ଯଶସ୍ୱୀ ଓ ନିର୍ଭୟ', 'wealth by own power, liked by the king, important among kinsmen, famous and fearless'],
    ['15', '169', 'राजकाज, धनी और संगीत का ज्ञान', 'ରାଜକାର୍ଯ୍ୟ, ଧନୀ ଓ ସଙ୍ଗୀତ ଜ୍ଞାନ', "does a king's work, rich and learned in music"],
    ['15', '169', 'कड़ी मेहनत का काम', 'କଠିନ ପରିଶ୍ରମର କାମ', 'engages in hard work'],
    ['15', '169', 'सबका प्रिय', 'ସମସ୍ତଙ୍କ ପ୍ରିୟ', 'liked by all', 1],
    ['16', '169', 'संकोची और साथ ही स्वाभिमानी; माँगकर जीने की बात', 'ଡରୁଆ ଓ ସାଙ୍ଗକୁ ସ୍ୱାଭିମାନୀ; ମାଗି ଚଳିବା କଥା', 'timid yet haughty; living by asking', 1],
    ['16', '169', 'स्त्रियों के द्वारा धन और बहुत अच्छा जीवनसाथी', 'ସ୍ତ୍ରୀମାନଙ୍କ ଦ୍ୱାରା ଧନ ଓ ବହୁତ ଭଲ ଜୀବନସାଥୀ', 'money through women and an excellent spouse', 1],
    ['16', '169', 'बहुत अच्छे गुण और धन', 'ବହୁତ ଭଲ ଗୁଣ ଓ ଧନ', 'excellent qualities and riches'],
    ['16', '170', 'विद्वान, अधिकार वाला, धनी, राजा से मान और सबका प्रिय', 'ବିଦ୍ୱାନ, ଅଧିକାର ଥିବା, ଧନୀ, ରାଜାଙ୍କଠାରୁ ମାନ ଓ ସମସ୍ତଙ୍କ ପ୍ରିୟ', 'learned, a person of authority, rich, respected by the king and liked by all'],
  ], [[0, 7], [1, 6], [2], [5], [9, 10], [3], [4], [8], [11]]),
  Shani: S([
    ['17', '170', 'जगह-जगह घूमना, सजने का शौक, मित्रों से दूरी', 'ଜାଗା ଜାଗା ବୁଲିବା, ସଜେଇ ହେବାର ସଉକ, ବନ୍ଧୁଙ୍କଠାରୁ ଦୂରତା', 'wanders from place to place, fond of dress, separated from friends', 1],
    ['17', '170', 'काम में मन कम लगना', 'କାମରେ ମନ କମ୍ ଲାଗିବା', 'indifferent to work', 1],
    ['17', '170', 'पहरेदार और मुख्य अधिकारी का काम; धन कम', 'ପହରାଦାର ଓ ମୁଖ୍ୟ ଅଧିକାରୀର କାମ; ଧନ କମ୍', 'a constable and a chief officer; poor', 1],
    ['18', '170', 'धन थोड़ा', 'ଧନ ଅଳ୍ପ', 'small wealth', 1],
    ['18', '170', 'नगर, सेना या गाँव में लोगों का मुखिया, और धनी', 'ନଗର, ସେନା କିମ୍ବା ଗାଁରେ ଲୋକଙ୍କ ମୁଖିଆ, ଓ ଧନୀ', 'chief of a party of people in a town, an army or a village, and rich'],
    ['18', '170', 'धन कम, माता से दूरी', 'ଧନ କମ୍, ମା’ଙ୍କଠାରୁ ଦୂରତା', 'poor, separated from the mother', 1],
    ['18', '170', 'बोझ उठाने का काम', 'ବୋଝ ବୋହିବା କାମ', 'carries burdens', 1],
    ['19', '170', 'राजमहल में विश्वासी अधिकारी, अच्छी संतान और अच्छा जीवनसाथी, धनी, नगर, सेना या गाँव का मुखिया', 'ରାଜମହଲରେ ବିଶ୍ୱାସୀ ଅଧିକାରୀ, ଭଲ ସନ୍ତାନ ଓ ଭଲ ଜୀବନସାଥୀ, ଧନୀ, ନଗର, ସେନା କିମ୍ବା ଗାଁର ମୁଖିଆ', "a faithful officer in the king's palace, good sons and a good spouse, wealthy, the chief of a town, an army or a village", 1],
    ['19', '170', 'नगर, गाँव या सेना का प्रमुख, टिकने वाला धन और अधिकार, अपनी कमाई का सुख', 'ନଗର, ଗାଁ କିମ୍ବା ସେନାର ପ୍ରମୁଖ, ରହୁଥିବା ଧନ ଓ ଅଧିକାର, ନିଜ ରୋଜଗାରର ସୁଖ', 'head of a town, a village or an army, lasting wealth and authority, enjoys what was earned', 1],
  ], [[0], [7], [2, 5], [1], [6], [3], [4], [8, 11], [9, 10]]),
};

// ── Chapter 18, note: the rising sign, taken by the translator from Satyacharya ──
export const LAGNA_SIGN: BookLine[] = ([
  ['note', '171', 'जल्दी गुस्सा, भाई-बंधुओं की मदद, सदाचार, दूर देश की यात्रा, मिलनसार रिश्ते, खर्च में कसावट', 'ଶୀଘ୍ର ରାଗ, ଭାଇ-ବନ୍ଧୁଙ୍କ ସାହାଯ୍ୟ, ସଦାଚାର, ଦୂର ଦେଶ ଯାତ୍ରା, ମିଳାମିଶା ସମ୍ପର୍କ, ଖର୍ଚ୍ଚରେ କସା', 'quick anger, helps brothers and kinsmen, virtuous, travels to foreign lands, friendly relations, tight with money', 1],
  ['note', '172', 'खुले हाथ से देना और बहुत खर्च, काम का शौक, बहुत कमाई, जीवनसाथी से प्रेम', 'ଖୋଲା ହାତରେ ଦେବା ଓ ବହୁତ ଖର୍ଚ୍ଚ, କାମର ସଉକ, ବହୁତ ରୋଜଗାର, ଜୀବନସାଥୀଙ୍କ ପ୍ରେମ', 'generous and a spender, fond of work, earns much, ever fond of the spouse', 1],
  ['note', '172', 'मीठी बोली, अच्छे काम, गुरु और साधुओं का प्रिय, अच्छे गुण, एक साथ कई काम का मन, बहुत कमाई और बहुत खर्च', 'ମିଠା କଥା, ଭଲ କାମ, ଗୁରୁ ଓ ସାଧୁଙ୍କ ପ୍ରିୟ, ଭଲ ଗୁଣ, ଏକାଠି ଅନେକ କାମର ମନ, ବହୁତ ରୋଜଗାର ଓ ବହୁତ ଖର୍ଚ୍ଚ', 'sweet speech, excellent works, liked by teacher and sages, good qualities, eager for many works, earns and spends much', 1],
  ['note', '172', 'संकोची, उपकार मानना, बात जल्दी समझना, दूर देश में बड़े काम, लोगों पर अधिकार और बहुतों से आदर', 'ଡରୁଆ, ଉପକାର ମାନିବା, କଥା ଶୀଘ୍ର ବୁଝିବା, ଦୂର ଦେଶରେ ବଡ଼ କାମ, ଲୋକଙ୍କ ଉପରେ ଅଧିକାର ଓ ଅନେକଙ୍କ ଆଦର', 'timid, grateful, quick to understand, important works in foreign lands, a master over others, respected by many', 1],
  ['note', '173', 'कड़ा स्वभाव, कई कामों से परिवार पालना, लोगों से प्रेम, यश, समर्थ और फुर्तीला, खर्च में कसावट', 'କଡ଼ା ସ୍ୱଭାବ, ଅନେକ କାମରେ ପରିବାର ପାଳିବା, ଲୋକଙ୍କ ପ୍ରେମ, ଯଶ, ସମର୍ଥ ଓ ଚଞ୍ଚଳ, ଖର୍ଚ୍ଚରେ କସା', 'severe, supports the family by many works, likes people, renowned, able and energetic, tight with money', 1],
  ['note', '173', 'मीठी बोली, तेजस्वी और सुंदर रूप, लंबे हाथ-पैर, धनी, अपनों से लगाव, पुण्य के काम, काम में कुशल, खर्च में कसावट', 'ମିଠା କଥା, ତେଜସ୍ୱୀ ଓ ସୁନ୍ଦର ରୂପ, ଲମ୍ବା ହାତଗୋଡ଼, ଧନୀ, ନିଜ ଲୋକଙ୍କ ସହ ସ୍ନେହ, ପୁଣ୍ୟ କାମ, କାମରେ କୁଶଳ, ଖର୍ଚ୍ଚରେ କସା', 'sweet speech, bright and beautiful, long limbs, rich, attached to kinsmen, deeds of virtue, skilled in work, tight with money', 1],
  ['note', '173', 'कड़ा स्वभाव, बिना सोचे काम शुरू करना, उपकार मानना, बहुत धन, दान से यश, पिता और भाइयों से आदर, चलने का शौक, सदाचार', 'କଡ଼ା ସ୍ୱଭାବ, ନ ଭାବି କାମ ଆରମ୍ଭ, ଉପକାର ମାନିବା, ବହୁତ ଧନ, ଦାନରୁ ଯଶ, ବାପା ଓ ଭାଇଙ୍କଠାରୁ ଆଦର, ଚାଲିବାର ସଉକ, ସଦାଚାର', 'harsh by nature, begins work without thinking, grateful, much wealth, famed for giving, respected by father and brothers, fond of walking, virtuous', 1],
  ['note', '174', 'कड़ा स्वभाव, लोगों पर अधिकार, बड़े परिवार की रक्षा, बहुत खर्च, शत्रु के आगे न झुकना', 'କଡ଼ା ସ୍ୱଭାବ, ଲୋକଙ୍କ ଉପରେ ଅଧିକାର, ବଡ଼ ପରିବାରର ରକ୍ଷା, ବହୁତ ଖର୍ଚ୍ଚ, ଶତ୍ରୁ ଆଗରେ ନ ନଇଁବା', 'harsh by nature, a master over others, protects a large family, spends much, yields nothing to enemies', 1],
  ['note', '174', 'काम में कुशल, युद्ध में साहसी, कानून का ज्ञान, बहुतों से आदर, दूर देश में काम, राजा का प्रिय', 'କାମରେ କୁଶଳ, ଯୁଦ୍ଧରେ ସାହସୀ, ଆଇନର ଜ୍ଞାନ, ଅନେକଙ୍କ ଆଦର, ଦୂର ଦେଶରେ କାମ, ରାଜାଙ୍କ ପ୍ରିୟ', 'skilled in work, bold in fight, learned in laws, respected by many, works in foreign lands, liked by the king', 1],
  ['note', '174', 'संकोची, बिना सोचे काम शुरू करना, छोटा परिवार, भरा-पूरा जीवन, अपने पराक्रम, राजा और वन से धन, व्रत-उपवास', 'ଡରୁଆ, ନ ଭାବି କାମ ଆରମ୍ଭ, ଛୋଟ ପରିବାର, ଭରପୂର ଜୀବନ, ନିଜ ପରାକ୍ରମ, ରାଜା ଓ ବଣରୁ ଧନ, ବ୍ରତ-ଉପବାସ', 'timid, begins work without thinking, a small family, lives in plenty, wealth by own valour, through the king and from the forest, keeps fasts', 1],
  ['note', '175', 'काम में धीमे, परिवार में बड़े, बहुत सेवक, बहुत संपत्ति, देवों की पूजा, दान में हाथ बंद', 'କାମରେ ଧୀର, ପରିବାରରେ ବଡ଼, ଅନେକ ସେବକ, ବହୁତ ସମ୍ପତ୍ତି, ଦେବତାଙ୍କ ପୂଜା, ଦାନରେ ହାତ ବନ୍ଦ', 'inactive, the eldest of the family, many servants, much property, worships the gods, does not spend on charity', 1],
  ['note', '175', 'साधु स्वभाव, फुर्तीला, लाभ और हानि दोनों में नाम, अच्छे सेवक और रिश्तेदार, पुण्य के काम, अच्छा जीवनसाथी, पिता की मदद', 'ସାଧୁ ସ୍ୱଭାବ, ଚଞ୍ଚଳ, ଲାଭ ଓ କ୍ଷତି ଦୁଇଟିରେ ନାମ, ଭଲ ସେବକ ଓ ସମ୍ପର୍କୀୟ, ପୁଣ୍ୟ କାମ, ଭଲ ଜୀବନସାଥୀ, ବାପାଙ୍କ ସାହାଯ୍ୟ', 'a sage, active, known for gain and for loss, good servants and kinsmen, deeds of virtue, a good spouse, helps the father', 1],
] as Row[]).map((r) => line(18, r));

// ── Chapter 20: the planets in the 12 houses ────────────────────────────────
const H = (rows: Row[]): BookLine[] => rows.map((r) => line(20, r));

const SUN_HOUSE = H([
  ['1', '181', 'युद्ध का शौक और काम में धीमे', 'ଯୁଦ୍ଧର ସଉକ ଓ କାମରେ ଧୀର', 'fond of fight and slow at work', 1],
  ['1', '181', 'बहुत धन; कुछ धन राजा ले जाए', 'ବହୁତ ଧନ; କିଛି ଧନ ରାଜା ନେଇଯାଆନ୍ତି', 'great riches; some of it taken by the king', 1],
  ['2', '181', 'बुद्धिमान और बलवान', 'ବୁଦ୍ଧିମାନ ଓ ବଳବାନ', 'intelligent and powerful'],
  ['2', '181', 'मन की चिंता', 'ମନର ଚିନ୍ତା', 'troubles of the mind', 1],
  ['2', '181', 'धन कम', 'ଧନ କମ୍', 'little wealth', 1],
  ['2', '181', 'बलवान। शत्रु के बारे में पुस्तक के दो पाठ हैं: एक में शत्रु हावी, दूसरे में शत्रु का नाश', 'ବଳବାନ। ଶତ୍ରୁ ବିଷୟରେ ପୁସ୍ତକର ଦୁଇଟି ପାଠ: ଗୋଟିଏରେ ଶତ୍ରୁ ଭାରି, ଅନ୍ୟଟିରେ ଶତ୍ରୁର ନାଶ', 'powerful. On enemies the book has two readings: in one the enemy prevails, in the other the enemies are ruined'],
  harsh('3', '181'),
  harsh('3', '181'),
  ['3', '181–182', 'संतान, धन और सुख। नोट: दूसरे पाठ में इसका उलटा लिखा है', 'ସନ୍ତାନ, ଧନ ଓ ସୁଖ। ଟିପ୍ପଣୀ: ଅନ୍ୟ ପାଠରେ ଏହାର ଓଲଟା ଲେଖା ଅଛି', 'sons, wealth and comfort. Note: another reading says the opposite'],
  ['3', '182', 'सुख का जीवन और बल', 'ସୁଖର ଜୀବନ ଓ ବଳ', 'a life of comfort, and power'],
  ['3', '182', 'बहुत धन', 'ବହୁତ ଧନ', 'great riches'],
  harsh('3', '182'),
]);

const GURU_HOUSE = H([
  ['7', '183', 'विद्वान', 'ବିଦ୍ୱାନ', 'learned'],
  ['7', '183', 'अच्छी बोली', 'ଭଲ କଥା', 'good speech'],
  ['7', '183', 'खर्च में कसावट', 'ଖର୍ଚ୍ଚରେ କସା', 'tight with money'],
  ['7', '183', 'सुख का जीवन', 'ସୁଖର ଜୀବନ', 'a life of comfort'],
  ['7', '183', 'बुद्धिमान', 'ବୁଦ୍ଧିମାନ', 'intelligent'],
  ['7', '183', 'कोई शत्रु नहीं', 'କୌଣସି ଶତ୍ରୁ ନାହିଁ', 'no enemies'],
  ['7', '183', 'पिता से बढ़कर गुण', 'ବାପାଙ୍କଠାରୁ ବଳି ଗୁଣ', 'qualities greater than those of the father'],
  ['7', '183–184', 'अपने पद से अलग काम', 'ନିଜ ପଦରୁ ଅଲଗା କାମ', 'work unlike the station in life'],
  ['7', '184', 'भक्त और तपस्वी स्वभाव', 'ଭକ୍ତ ଓ ତପସ୍ୱୀ ସ୍ୱଭାବ', 'a devotee'],
  ['7', '184', 'धनवान', 'ଧନବାନ', 'possessed of wealth'],
  ['7', '184', 'लाभ ही लाभ', 'ଲାଭ ଉପରେ ଲାଭ', 'full of gain'],
  harsh('7', '184'),
]);

const pick = (row: Row): BookLine => line(20, row);

/** Houses whose verse only says "as with another planet". */
const LIKE: Partial<Record<PlanetName, { of: 'Surya' | 'Guru'; v: string; p: string; houses: number[] }>> = {
  Mangala: { of: 'Surya', v: '6', p: '183', houses: [3, 4, 5, 6, 7, 8, 10, 11, 12] },
  Budha: { of: 'Surya', v: '6', p: '183', houses: [9, 10, 11, 12] },
  Shukra: { of: 'Guru', v: '8', p: '184', houses: [2, 3, 4, 6, 8, 9, 10, 11, 12] },
  Shani: { of: 'Surya', v: '9', p: '184', houses: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
};

const OWN_HOUSE: Partial<Record<PlanetName, Record<number, BookLine>>> = {
  Chandra: {
    1: pick(harsh('4', '182')),
    2: pick(['4', '182', 'बड़ा परिवार', 'ବଡ଼ ପରିବାର', 'a large family']),
    3: pick(harsh('4', '182')),
    4: pick(['4', '182', 'सुखी, अपने लोग और घर, विद्वान', 'ସୁଖୀ, ନିଜ ଲୋକ ଓ ଘର, ବିଦ୍ୱାନ', 'happy, with kinsmen and houses, and learned']),
    5: pick(['4', '182', 'बुद्धि, संतान और ऐसी ही बातें', 'ବୁଦ୍ଧି, ସନ୍ତାନ ଓ ଏହିପରି କଥା', 'intelligence, sons and the like']),
    6: pick(['4', '182', 'कोमल शरीर, भूख कम, काम में धीमे', 'କୋମଳ ଶରୀର, ଭୋକ କମ୍, କାମରେ ଧୀର', 'a soft body, a small appetite, slow at work', 1]),
    7: pick(['5', '182', 'दूसरे की उन्नति से जलन', 'ଅନ୍ୟର ଉନ୍ନତିରେ ଈର୍ଷା', 'envy of the prosperity of others', 1]),
    8: pick(['5', '182', 'मन चंचल', 'ମନ ଚଞ୍ଚଳ', 'a changing mind', 1]),
    9: pick(['5', '182–183', 'सबका प्रिय, संतान, अपने लोग और धन', 'ସମସ୍ତଙ୍କ ପ୍ରିୟ, ସନ୍ତାନ, ନିଜ ଲୋକ ଓ ଧନ', 'liked by all, with sons, kinsmen and wealth']),
    10: pick(['5', '183', 'हर जगह सफलता, सदाचार, धन, बुद्धि और वीरता', 'ସବୁଠି ସଫଳତା, ସଦାଚାର, ଧନ, ବୁଦ୍ଧି ଓ ବୀରତା', 'success everywhere, virtue, wealth, intelligence and valour']),
    11: pick(['5', '183', 'यश और धन का लाभ', 'ଯଶ ଓ ଧନ ଲାଭ', 'fame and the gain of wealth']),
    12: pick(harsh('5', '183')),
  },
  Mangala: {
    1: pick(harsh('6', '183')),
    2: pick(['6', '183', 'साधारण भोजन', 'ସାଧାରଣ ଭୋଜନ', 'plain, low meals']),
    9: pick(harsh('6', '183')),
  },
  Budha: {
    1: pick(['6', '183', 'विद्वान', 'ବିଦ୍ୱାନ', 'learned']),
    2: pick(['6', '183', 'धनी', 'ଧନୀ', 'wealthy']),
    3: pick(harsh('6', '183')),
    4: pick(['6', '183', 'विद्वान', 'ବିଦ୍ୱାନ', 'learned']),
    5: pick(['6', '183', 'राजा का मंत्री', 'ରାଜାଙ୍କ ମନ୍ତ୍ରୀ', 'a minister under a king']),
    6: pick(['6', '183', 'कोई शत्रु नहीं', 'କୌଣସି ଶତ୍ରୁ ନାହିଁ', 'no enemies']),
    7: pick(['6', '183', 'कानून का ज्ञान', 'ଆଇନର ଜ୍ଞାନ', 'a knowledge of law']),
    8: pick(['6', '183', 'अपने गुणों से यश', 'ନିଜ ଗୁଣରୁ ଯଶ', 'renowned for virtues']),
  },
  Shukra: {
    1: pick(['8', '184', 'प्रेम की कला में कुशल और बड़े सुख का जीवन', 'ପ୍ରେମ କଳାରେ କୁଶଳ ଓ ବଡ଼ ସୁଖର ଜୀବନ', 'skilled in love and lives in great comfort']),
    5: pick(['8', '184', 'सुख का जीवन', 'ସୁଖର ଜୀବନ', 'a life of comfort']),
    7: pick(['8', '184', 'झगड़े का शौक', 'ଝଗଡ଼ାର ସଉକ', 'fond of quarrels', 1]),
  },
  Shani: { 1: pick(harsh('9', '184')) },
};

/** Special cases of the rising sign that the same verses name. */
const LAGNA_CASES: { planet: PlanetName; signs: number[]; row: Row }[] = [
  { planet: 'Surya', signs: [0], row: ['1', '181', 'मेष लग्न में सूर्य: धनी', 'ମେଷ ଲଗ୍ନରେ ସୂର୍ଯ୍ୟ: ଧନୀ', 'the Sun rising in Aries: rich', 1] },
  { planet: 'Surya', signs: [3, 4, 6], row: harsh('1', '181') },
  { planet: 'Chandra', signs: [3], row: ['4', '182', 'कर्क लग्न में चंद्र: धनी', 'କର୍କଟ ଲଗ୍ନରେ ଚନ୍ଦ୍ର: ଧନୀ', 'the Moon rising in Cancer: rich'] },
  { planet: 'Chandra', signs: [0], row: ['4', '182', 'मेष लग्न में चंद्र: कई पुत्र', 'ମେଷ ଲଗ୍ନରେ ଚନ୍ଦ୍ର: ଅନେକ ପୁତ୍ର', 'the Moon rising in Aries: many sons'] },
  { planet: 'Chandra', signs: [1], row: ['4', '182', 'वृषभ लग्न में चंद्र: धनवान', 'ବୃଷ ଲଗ୍ନରେ ଚନ୍ଦ୍ର: ଧନବାନ', 'the Moon rising in Taurus: wealthy'] },
  { planet: 'Shani', signs: [6, 8, 9, 10, 11], row: ['9', '184', 'राजा जैसा सुख, गाँव या नगर पर अधिकार, विद्वान, सुंदर अंग', 'ରାଜା ପରି ସୁଖ, ଗାଁ କିମ୍ବା ନଗର ଉପରେ ଅଧିକାର, ବିଦ୍ୱାନ, ସୁନ୍ଦର ଅଙ୍ଗ', 'happy as a king, rules a village or a town, learned, fine limbs'] },
];

export interface HouseReading {
  line: BookLine;
  /** The verse gives no words of its own: it sends the reader to this planet. */
  like?: { planet: 'Surya' | 'Guru'; v: string; p: string };
}

/** What chapter 20 says of a planet in a house (1 to 12). Null for Rahu and Ketu. */
export function planetInHouse(planet: PlanetName, house: number, signIndex: number): HouseReading | null {
  if (planet === 'Rahu' || planet === 'Ketu') return null;
  if (house === 1) {
    const special = LAGNA_CASES.find((c) => c.planet === planet && c.signs.includes(signIndex));
    if (special) return { line: pick(special.row) };
  }
  if (planet === 'Surya') return { line: SUN_HOUSE[house - 1] };
  if (planet === 'Guru') return { line: GURU_HOUSE[house - 1] };
  const own = OWN_HOUSE[planet]?.[house];
  if (own) return { line: own };
  const like = LIKE[planet];
  if (!like || !like.houses.includes(house)) return null;
  return { line: (like.of === 'Surya' ? SUN_HOUSE : GURU_HOUSE)[house - 1], like: { planet: like.of, v: like.v, p: like.p } };
}

/** Verse 8 of chapter 20: Venus in Meena, in any house. */
export const VENUS_IN_MEENA = pick(['8', '184', 'शुक्र मीन में हो तो किसी भी भाव में: धनी', 'ଶୁକ୍ର ମୀନରେ ଥିଲେ ଯେକୌଣସି ଭାବରେ: ଧନୀ', 'Venus in Pisces, in any house: rich']);

// ── Chapter 20, verse 11 and its note: how much of a reading counts ─────────
export type ReadingShare = 'full' | 'threeQuarter' | 'half' | 'quarter' | 'less' | 'none';

/** Share of the GOOD words that comes to pass, by where the planet stands. */
export function goodShare(dignity: string, combust: boolean): ReadingShare | null {
  if (combust || dignity === 'Debilitated') return 'none';
  return ({ Exalted: 'full', Moolatrikona: 'threeQuarter', Own: 'half', Friendly: 'quarter', Enemy: 'less' } as Record<string, ReadingShare>)[dignity] ?? null;
}

export const SHARE_WORDS: Record<ReadingShare, Tri> = {
  full: { hi: 'पूरा', or: 'ପୂରା', en: 'the whole' },
  threeQuarter: { hi: 'तीन चौथाई', or: 'ତିନି ଚତୁର୍ଥାଂଶ', en: 'three quarters' },
  half: { hi: 'आधा', or: 'ଅଧା', en: 'one half' },
  quarter: { hi: 'एक चौथाई', or: 'ଏକ ଚତୁର୍ଥାଂଶ', en: 'one quarter' },
  less: { hi: 'चौथाई से कम', or: 'ଚତୁର୍ଥାଂଶରୁ କମ୍', en: 'less than a quarter' },
  none: { hi: 'नहीं', or: 'ନାହିଁ', en: 'none' },
};
export const SHARE_SOURCE = { ch: 20, v: '11', p: '185' } as const;

// ── Chapter 14: two planets together in one sign ────────────────────────────
const PAIR_ROWS: [PlanetName, PlanetName, Row][] = [
  ['Surya', 'Chandra', ['1', '142', 'यंत्र बनाना और पत्थर का काम', 'ଯନ୍ତ୍ର ତିଆରି ଓ ପଥର କାମ', 'makes engines and works in stone']],
  ['Surya', 'Mangala', harsh('1', '142')],
  ['Surya', 'Budha', ['1', '142', 'काम में कुशल, बुद्धिमान, यशस्वी, सुख का जीवन', 'କାମରେ କୁଶଳ, ବୁଦ୍ଧିମାନ, ଯଶସ୍ୱୀ, ସୁଖର ଜୀବନ', 'skilled in work, intelligent, famous, a life of comfort']],
  ['Surya', 'Guru', ['1', '142', 'दूसरों के लिए काम', 'ଅନ୍ୟଙ୍କ ପାଇଁ କାମ', 'works for others', 1]],
  ['Surya', 'Shukra', ['1', '142', 'रंगमंच-खेल और शस्त्र से कमाई', 'ରଙ୍ଗମଞ୍ଚ-ଖେଳ ଓ ଶସ୍ତ୍ରରୁ ରୋଜଗାର', 'earns by public sports and by weapons']],
  ['Surya', 'Shani', ['1', '142', 'धातु और मिट्टी के बर्तन के काम में कुशल', 'ଧାତୁ ଓ ମାଟି ପାତ୍ର କାମରେ କୁଶଳ', 'skilled in metal work and earthenware']],
  ['Chandra', 'Mangala', ['2', '142', 'कला की वस्तुओं और घड़ों के व्यापार से कमाई', 'କଳା ଜିନିଷ ଓ ମାଟିହାଣ୍ଡିର ବ୍ୟବସାୟରୁ ରୋଜଗାର', 'earns by selling works of art and pots', 1]],
  ['Chandra', 'Budha', ['2', '142', 'मीठी बोली, साहित्य का अर्थ बताने में कुशल, लोकप्रिय और यशस्वी', 'ମିଠା କଥା, ସାହିତ୍ୟର ଅର୍ଥ କହିବାରେ କୁଶଳ, ଲୋକପ୍ରିୟ ଓ ଯଶସ୍ୱୀ', 'sweet speech, skilled in explaining literature, popular and famous']],
  ['Chandra', 'Guru', ['2', '142', 'शत्रु पर जीत, परिवार में बड़ा स्थान, बहुत धन; विचार पक्के नहीं', 'ଶତ୍ରୁ ଉପରେ ଜୟ, ପରିବାରରେ ବଡ଼ ସ୍ଥାନ, ବହୁତ ଧନ; ବିଚାର ଦୃଢ଼ ନୁହେଁ', 'defeats enemies, important in the family, greatly rich; views not firm']],
  ['Chandra', 'Shukra', ['2', '142–143', 'कपड़े के काम में कुशल: बुनाई, सिलाई, रंगाई, व्यापार', 'କପଡ଼ା କାମରେ କୁଶଳ: ବୁଣା, ସିଲେଇ, ରଙ୍ଗେଇ, ବ୍ୟବସାୟ', 'skilled in cloth work: weaving, stitching, dyeing, trade']],
  ['Chandra', 'Shani', harsh('2', '143')],
  ['Mangala', 'Budha', ['3', '143', 'जड़ी-बूटी, तेल और कला की वस्तुओं का व्यापार, मल्लयुद्ध में कुशल', 'ଚେରମୂଳ, ତେଲ ଓ କଳା ଜିନିଷର ବ୍ୟବସାୟ, ମଲ୍ଲଯୁଦ୍ଧରେ କୁଶଳ', 'deals in roots, oil and works of art, skilled in duels']],
  ['Mangala', 'Guru', ['3', '143', 'नगर का मुखिया या राजा, या धन कमाने वाला ब्राह्मण', 'ନଗର ମୁଖିଆ କିମ୍ବା ରାଜା, କିମ୍ବା ଧନ ରୋଜଗାର କରୁଥିବା ବ୍ରାହ୍ମଣ', 'chief of a town or a king, gains money, or a Brahmin']],
  ['Mangala', 'Shukra', ['3', '143', 'गायों की रक्षा, मल्लयुद्ध, काम में कुशल', 'ଗାଈଙ୍କ ରକ୍ଷା, ମଲ୍ଲଯୁଦ୍ଧ, କାମରେ କୁଶଳ', 'protects cows, engages in duels, skilled in work', 1]],
  ['Mangala', 'Shani', harsh('3', '143')],
  ['Budha', 'Guru', ['4', '143', 'मल्लयुद्ध में कुशल, संगीत का प्रेम, नृत्य का ज्ञान', 'ମଲ୍ଲଯୁଦ୍ଧରେ କୁଶଳ, ସଙ୍ଗୀତ ପ୍ରେମ, ନୃତ୍ୟ ଜ୍ଞାନ', 'skilled in duels, fond of music, learned in dance']],
  ['Budha', 'Shukra', ['4', '143', 'अच्छी बोली और देश व लोगों पर शासन', 'ଭଲ କଥା ଏବଂ ଦେଶ ଓ ଲୋକଙ୍କ ଉପରେ ଶାସନ', 'good speech, a ruler over countries and people']],
  ['Budha', 'Shani', harsh('4', '143')],
  ['Guru', 'Shukra', ['4', '143', 'किसी सम्मानित विद्या का ज्ञान, धन, जीवनसाथी और बहुत से गुण', 'କୌଣସି ସମ୍ମାନିତ ବିଦ୍ୟାର ଜ୍ଞାନ, ଧନ, ଜୀବନସାଥୀ ଓ ଅନେକ ଗୁଣ', 'learned in a respected field, with wealth, a spouse and many virtues']],
  ['Guru', 'Shani', ['4', '143', 'नाई, कुम्हार या रसोइए का काम', 'ବାରିକ, କୁମ୍ଭାର କିମ୍ବା ରୋଷେୟାର କାମ', 'the work of a barber, a potter or a cook']],
  ['Shukra', 'Shani', ['5', '144', 'एक युवती की मित्रता से धन बढ़ना, लेखन और चित्रकला में कुशल', 'ଜଣେ ଯୁବତୀଙ୍କ ବନ୍ଧୁତ୍ୱରୁ ଧନ ବଢ଼ିବା, ଲେଖା ଓ ଚିତ୍ରକଳାରେ କୁଶଳ', 'wealth grows through the friendship of a young woman, skilled in writing and painting', 1]],
];

export const PLANET_PAIRS: { a: PlanetName; b: PlanetName; line: BookLine }[] = PAIR_ROWS.map(([a, b, r]) => ({ a, b, line: line(14, r) }));

// ── Chapter 13: the yogas counted from the Moon ─────────────────────────────
export type LunarYogaId = 'sunapha' | 'anapha' | 'durudhura' | 'kemadruma';

export const LUNAR_YOGA: Record<LunarYogaId, { name: Tri; rule: Tri; line: BookLine }> = {
  sunapha: {
    name: { hi: 'सुनफा योग', or: 'ସୁନଫା ଯୋଗ', en: 'Sunapha yoga' },
    rule: { hi: 'सूर्य को छोड़ कोई ग्रह चंद्र से दूसरी राशि में', or: 'ସୂର୍ଯ୍ୟଙ୍କୁ ଛାଡ଼ି କୌଣସି ଗ୍ରହ ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱିତୀୟ ରାଶିରେ', en: 'a planet other than the Sun in the 2nd sign from the Moon' },
    line: line(13, ['5', '140', 'अपनी कमाई की संपत्ति, राजा या राजा जैसा, बुद्धि, धन और यश', 'ନିଜ ରୋଜଗାରର ସମ୍ପତ୍ତି, ରାଜା କିମ୍ବା ରାଜା ପରି, ବୁଦ୍ଧି, ଧନ ଓ ଯଶ', 'self-earned property, a king or like a king, intelligence, wealth and renown']),
  },
  anapha: {
    name: { hi: 'अनफा योग', or: 'ଅନଫା ଯୋଗ', en: 'Anapha yoga' },
    rule: { hi: 'सूर्य को छोड़ कोई ग्रह चंद्र से बारहवीं राशि में', or: 'ସୂର୍ଯ୍ୟଙ୍କୁ ଛାଡ଼ି କୌଣସି ଗ୍ରହ ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱାଦଶ ରାଶିରେ', en: 'a planet other than the Sun in the 12th sign from the Moon' },
    line: line(13, ['5', '140', 'प्रभाव और अधिकार, निरोग, मन पर वश, बड़ा यश, सब तरह के सुख, साफ़ सुंदर वस्त्र, शोक से दूर', 'ପ୍ରଭାବ ଓ ଅଧିକାର, ନୀରୋଗ, ମନ ଉପରେ ବଶ, ବଡ଼ ଯଶ, ସବୁ ପ୍ରକାର ସୁଖ, ସଫା ସୁନ୍ଦର ବସ୍ତ୍ର, ଶୋକରୁ ଦୂର', 'influence and authority, healthy, self-controlled, great renown, all manner of pleasures, neat dress, free from grief']),
  },
  durudhura: {
    name: { hi: 'दुरुधुरा योग', or: 'ଦୁରୁଧୁରା ଯୋଗ', en: 'Durudhura yoga' },
    rule: { hi: 'सूर्य को छोड़ ग्रह चंद्र से दूसरी और बारहवीं दोनों राशि में', or: 'ସୂର୍ଯ୍ୟଙ୍କୁ ଛାଡ଼ି ଗ୍ରହ ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱିତୀୟ ଓ ଦ୍ୱାଦଶ ଦୁଇ ରାଶିରେ', en: 'planets other than the Sun in both the 2nd and the 12th sign from the Moon' },
    line: line(13, ['6', '140', 'सब तरह के सुख, धन और वाहन, खुले हाथ से देना, अच्छे सेवक', 'ସବୁ ପ୍ରକାର ସୁଖ, ଧନ ଓ ବାହନ, ଖୋଲା ହାତରେ ଦେବା, ଭଲ ସେବକ', 'all manner of pleasures, wealth and a chariot, generous, good servants']),
  },
  kemadruma: {
    name: { hi: 'केमद्रुम योग', or: 'କେମଦ୍ରୁମ ଯୋଗ', en: 'Kemadruma yoga' },
    rule: { hi: 'चंद्र से दूसरी और बारहवीं राशि में (सूर्य को छोड़) कोई ग्रह नहीं', or: 'ଚନ୍ଦ୍ରଙ୍କଠାରୁ ଦ୍ୱିତୀୟ ଓ ଦ୍ୱାଦଶ ରାଶିରେ (ସୂର୍ଯ୍ୟଙ୍କୁ ଛାଡ଼ି) କୌଣସି ଗ୍ରହ ନାହିଁ', en: 'no planet (the Sun excepted) in the 2nd or the 12th sign from the Moon' },
    line: line(13, ['6', '140', 'पुस्तक इसमें कठिनाई बताती है। वही अध्याय (श्लोक ९, पृष्ठ १४१) कहता है कि बुध, गुरु या शुक्र लग्न या चंद्र से ३, ६, १०, ११वें में हों तो उनका अच्छा फल इससे ऊपर रहता है', 'ପୁସ୍ତକ ଏଥିରେ କଷ୍ଟ କହେ। ସେହି ଅଧ୍ୟାୟ (ଶ୍ଳୋକ ୯, ପୃଷ୍ଠା ୧୪୧) କହେ ଯେ ବୁଧ, ଗୁରୁ କିମ୍ବା ଶୁକ୍ର ଲଗ୍ନ କିମ୍ବା ଚନ୍ଦ୍ରଙ୍କଠାରୁ ୩, ୬, ୧୦, ୧୧ ରେ ଥିଲେ ସେମାନଙ୍କ ଭଲ ଫଳ ଏହା ଉପରେ ରହେ', 'the book speaks of hardship here. The same chapter (verse 9, page 141) says that when Mercury, Jupiter or Venus stand in the 3rd, 6th, 10th or 11th from the Lagna or the Moon, their good result prevails over it', 1]),
  },
};

/** Verses 7 and 8: the planet that makes the yoga adds this. */
export const YOGA_PLANET: Partial<Record<PlanetName, BookLine>> = {
  Mangala: line(13, ['7', '140', 'फुर्तीला, युद्ध का शौक, धनी, बिना सोचे काम', 'ଚଞ୍ଚଳ, ଯୁଦ୍ଧର ସଉକ, ଧନୀ, ନ ଭାବି କାମ', 'active, fond of fight, wealthy, acts without thought']),
  Budha: line(13, ['7', '140', 'काम में कुशल, अच्छी बोली, संगीत, नृत्य, चित्र जैसी कलाओं का ज्ञान', 'କାମରେ କୁଶଳ, ଭଲ କଥା, ସଙ୍ଗୀତ, ନୃତ୍ୟ, ଚିତ୍ର ପରି କଳାର ଜ୍ଞାନ', 'skilled in work, good speech, learned in arts such as music, dance and painting']),
  Guru: line(13, ['7', '140', 'धनी, सदाचारी, सदा सुख का जीवन, राजा से मान', 'ଧନୀ, ସଦାଚାରୀ, ସବୁବେଳେ ସୁଖର ଜୀବନ, ରାଜାଙ୍କଠାରୁ ମାନ', 'wealthy, virtuous, always in comfort, respected by the king']),
  Shukra: line(13, ['7', '140–141', 'बहुत धन और सब तरह के सुख', 'ବହୁତ ଧନ ଓ ସବୁ ପ୍ରକାର ସୁଖ', 'very wealthy, with all manner of pleasures', 1]),
  Shani: line(13, ['8', '141', 'दूसरों के धन, संपत्ति और सेवकों का सुख, कई तरह के काम, लोगों के दल का मुखिया', 'ଅନ୍ୟଙ୍କ ଧନ, ସମ୍ପତ୍ତି ଓ ସେବକଙ୍କ ସୁଖ, ଅନେକ ପ୍ରକାର କାମ, ଲୋକଙ୍କ ଦଳର ମୁଖିଆ', 'enjoys the wealth, property and servants of others, many kinds of work, chief of parties of people']),
};

const FIVE: PlanetName[] = ['Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

/** The lunar yoga of a chart by verse 3, and the planets that make it. Rahu and Ketu do not count. */
export function lunarYoga(signOf: Record<PlanetName, number>): { id: LunarYogaId; planets: PlanetName[] } {
  const from = (p: PlanetName) => (signOf[p] - signOf.Chandra + 12) % 12;
  const second = FIVE.filter((p) => from(p) === 1);
  const twelfth = FIVE.filter((p) => from(p) === 11);
  const id: LunarYogaId = second.length && twelfth.length ? 'durudhura' : second.length ? 'sunapha' : twelfth.length ? 'anapha' : 'kemadruma';
  return { id, planets: [...second, ...twelfth] };
}

/** Pairs of the seven planets that share a sign, with the words of chapter 14. */
export function pairsTogether(signOf: Record<PlanetName, number>) {
  return PLANET_PAIRS.filter((x) => signOf[x.a] === signOf[x.b]);
}

/** Verse 9: how many of Mercury, Jupiter and Venus stand 3rd, 6th, 10th or 11th from a sign. */
export function upachayaBenefics(signOf: Record<PlanetName, number>, fromSign: number): PlanetName[] {
  return (['Budha', 'Guru', 'Shukra'] as PlanetName[]).filter((p) => [2, 5, 9, 10].includes((signOf[p] - fromSign + 12) % 12));
}
